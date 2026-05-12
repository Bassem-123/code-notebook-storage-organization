import { NextResponse } from "next/server";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logModAction } from "@/lib/mod";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireRole("ADMIN", "MODERATOR");
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Unauthorized" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const snippet = await prisma.audioSnippet.update({ where: { id }, data: { verified: true } });
  const log = await logModAction({
    actorId: me.id,
    action: "VERIFY_AUDIO",
    targetType: "audio",
    note: `verified "${snippet.title}"`,
  });
  return NextResponse.json({ ok: true, log });
}
