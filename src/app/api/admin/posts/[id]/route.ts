import { NextResponse } from "next/server";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logModAction } from "@/lib/mod";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireRole("ADMIN", "MODERATOR");
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Unauthorized" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await prisma.post.update({ where: { id }, data: { deleted: true } });
  const log = await logModAction({
    actorId: me.id,
    action: "DELETE_POST",
    targetType: "post",
    note: id,
  });
  return NextResponse.json({ ok: true, log });
}
