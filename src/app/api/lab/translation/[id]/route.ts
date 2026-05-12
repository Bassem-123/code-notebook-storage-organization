import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeText } from "@/lib/sanitize";

const Schema = z.object({ body: z.string().min(1).max(2000) });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (me.muted) return NextResponse.json({ error: "You are muted" }, { status: 403 });

  const { id: challengeId } = await ctx.params;
  const challenge = await prisma.translationChallenge.findUnique({ where: { id: challengeId } });
  if (!challenge || !challenge.active) {
    return NextResponse.json({ error: "Challenge unavailable" }, { status: 404 });
  }

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const body = sanitizeText(parsed.data.body, 2000);
  if (!body) return NextResponse.json({ error: "Empty" }, { status: 400 });

  // upsert ensures one entry per user per challenge
  const entry = await prisma.translationEntry.upsert({
    where: { challengeId_userId: { challengeId, userId: me.id } },
    create: { challengeId, userId: me.id, body },
    update: { body },
    include: { user: { select: { id: true, callSign: true, verified: true } } },
  });

  // Reading/writing skill bump
  await prisma.user.update({
    where: { id: me.id },
    data: { reading: { increment: 1 }, writing: { increment: 1 } },
  }).catch(() => {});

  return NextResponse.json({
    ok: true,
    entry: {
      id: entry.id,
      body: entry.body,
      createdAt: entry.createdAt.toISOString(),
      user: entry.user,
    },
  });
}
