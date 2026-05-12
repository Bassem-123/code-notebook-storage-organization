import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeText } from "@/lib/sanitize";

const Schema = z.object({
  character: z.string().min(1).max(40),
  body: z.string().min(1).max(1500),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (me.muted) return NextResponse.json({ error: "You are muted" }, { status: 403 });

  const { id: promptId } = await ctx.params;
  const prompt = await prisma.debatePrompt.findUnique({ where: { id: promptId } });
  if (!prompt) return NextResponse.json({ error: "Prompt not found" }, { status: 404 });

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const character = sanitizeText(parsed.data.character, 40);
  const body = sanitizeText(parsed.data.body, 1500);
  if (!character || !body) return NextResponse.json({ error: "Empty" }, { status: 400 });

  const entry = await prisma.debateEntry.create({
    data: { promptId, userId: me.id, character, body },
    include: { user: { select: { id: true, callSign: true, verified: true } } },
  });

  await prisma.user.update({
    where: { id: me.id },
    data: { speaking: { increment: 1 } },
  }).catch(() => {});

  return NextResponse.json({
    ok: true,
    entry: {
      id: entry.id,
      body: entry.body,
      character: entry.character,
      createdAt: entry.createdAt.toISOString(),
      user: entry.user,
    },
  });
}
