import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeText } from "@/lib/sanitize";
import { awardXp } from "@/lib/xp";

const Schema = z.object({
  body: z.string().min(1).max(1000),
  isCorrection: z.boolean().optional().default(false),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (me.muted) return NextResponse.json({ error: "You are muted" }, { status: 403 });

  const { id: postId } = await ctx.params;
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const body = sanitizeText(parsed.data.body, 1000);
  if (!body) return NextResponse.json({ error: "Empty comment" }, { status: 400 });

  const comment = await prisma.comment.create({
    data: {
      postId,
      authorId: me.id,
      body,
      isCorrection: parsed.data.isCorrection,
    },
    include: {
      author: { select: { id: true, callSign: true, verified: true } },
    },
  });

  if (parsed.data.isCorrection) {
    await awardXp(me.id, "CORRECT", undefined, comment.id);
  }

  return NextResponse.json({
    ok: true,
    comment: {
      id: comment.id,
      body: comment.body,
      isCorrection: comment.isCorrection,
      createdAt: comment.createdAt.toISOString(),
      author: comment.author,
    },
  });
}
