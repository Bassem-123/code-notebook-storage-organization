import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const t = await prisma.tournament.findUnique({ where: { id } });
  if (!t || t.status === "CLOSED") {
    return NextResponse.json({ error: "Unavailable" }, { status: 404 });
  }
  await prisma.tournamentEntry.upsert({
    where: { tournamentId_userId: { tournamentId: id, userId: me.id } },
    create: { tournamentId: id, userId: me.id },
    update: {},
  });
  return NextResponse.json({ ok: true });
}
