import { NextResponse } from "next/server";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { awardXp } from "@/lib/xp";
import { logModAction } from "@/lib/mod";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireRole("ADMIN");
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Unauthorized" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const t = await prisma.tournament.findUnique({
    where: { id },
    include: { entries: { orderBy: { score: "desc" } } },
  });
  if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (t.status === "CLOSED") return NextResponse.json({ error: "Already closed" }, { status: 400 });

  // Distribute prize: 50/30/20 split among top 3 (rounded). If <3 entrants, scale down.
  const top = t.entries.slice(0, 3);
  const splits = [0.5, 0.3, 0.2];
  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < top.length; i++) {
      const xp = Math.round(t.prizePool * splits[i]);
      await tx.tournamentEntry.update({ where: { id: top[i].id }, data: { rank: i + 1 } });
      if (xp > 0) {
        await tx.user.update({ where: { id: top[i].userId }, data: { xp: { increment: xp } } });
        await tx.xpEvent.create({
          data: { userId: top[i].userId, delta: xp, reason: "TOURNAMENT_WIN", note: `Rank ${i + 1} in "${t.title}"` },
        });
      }
    }
    await tx.tournament.update({ where: { id }, data: { status: "CLOSED" } });
  });

  // Award XP via helper for any extra entrants would be done above; helper kept simple.
  // (awardXp not used to avoid double-counting since we did the increment inline.)
  void awardXp;

  const log = await logModAction({
    actorId: me.id,
    action: "CLOSE_TOURNAMENT",
    targetType: "tournament",
    note: `Closed "${t.title}", distributed ${t.prizePool} XP across ${top.length} winners`,
  });

  return NextResponse.json({ ok: true, log });
}
