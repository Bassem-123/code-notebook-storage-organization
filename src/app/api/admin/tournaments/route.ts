import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeText } from "@/lib/sanitize";
import { logModAction } from "@/lib/mod";

const Schema = z.object({
  title: z.string().min(1).max(80),
  description: z.string().min(1).max(800),
  cefrLevel: z.string().min(1).max(8),
  prizePool: z.number().int().min(0).max(100000),
  startsAt: z.string(),
  endsAt: z.string(),
});

export async function POST(req: Request) {
  let me;
  try {
    me = await requireRole("ADMIN");
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Unauthorized" }, { status: 403 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const data = parsed.data;
  const starts = new Date(data.startsAt);
  const ends = new Date(data.endsAt);
  if (Number.isNaN(starts.getTime()) || Number.isNaN(ends.getTime()) || ends <= starts) {
    return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  }

  const t = await prisma.tournament.create({
    data: {
      title: sanitizeText(data.title, 80),
      description: sanitizeText(data.description, 800),
      cefrLevel: data.cefrLevel.toUpperCase(),
      prizePool: data.prizePool,
      startsAt: starts,
      endsAt: ends,
      status: starts <= new Date() ? "LIVE" : "UPCOMING",
    },
  });

  const log = await logModAction({
    actorId: me.id,
    action: "CREATE_TOURNAMENT",
    targetType: "tournament",
    note: `created tournament "${t.title}"`,
  });

  return NextResponse.json({
    ok: true,
    tournament: {
      id: t.id,
      title: t.title,
      description: t.description,
      cefrLevel: t.cefrLevel,
      prizePool: t.prizePool,
      startsAt: t.startsAt.toISOString(),
      endsAt: t.endsAt.toISOString(),
      status: t.status,
      entrants: 0,
    },
    log,
  });
}
