import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { awardXp } from "@/lib/xp";
import { sanitizeText } from "@/lib/sanitize";
import { logModAction } from "@/lib/mod";

const Schema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("mute"), note: z.string().max(200).optional() }),
  z.object({ op: z.literal("unmute") }),
  z.object({ op: z.literal("verify") }),
  z.object({ op: z.literal("unverify") }),
  z.object({ op: z.literal("award_xp"), delta: z.number().int(), note: z.string().max(200).optional() }),
  z.object({ op: z.literal("set_role"), role: z.enum(["USER", "MODERATOR", "ADMIN"]) }),
]);

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let me;
  try {
    me = await requireRole("ADMIN", "MODERATOR");
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof AuthError ? e.message : "Unauthorized" },
      { status: 403 },
    );
  }

  const { id } = await ctx.params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const op = parsed.data;

  // Admin-only operations
  if ((op.op === "award_xp" || op.op === "set_role") && me.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  // Don't let mods/admins demote/mute themselves accidentally
  if (target.id === me.id && (op.op === "mute" || op.op === "set_role")) {
    return NextResponse.json({ error: "Cannot apply to yourself" }, { status: 400 });
  }

  let updatedFields: Record<string, unknown> = {};
  let logAction: Parameters<typeof logModAction>[0]["action"];
  let note: string | undefined;

  switch (op.op) {
    case "mute":
      updatedFields = { muted: true, mutedReason: sanitizeText(op.note ?? "", 200) || null };
      logAction = "MUTE_USER";
      note = op.note;
      break;
    case "unmute":
      updatedFields = { muted: false, mutedReason: null };
      logAction = "UNMUTE_USER";
      break;
    case "verify":
      updatedFields = { verified: true };
      logAction = "VERIFY_USER";
      break;
    case "unverify":
      updatedFields = { verified: false };
      logAction = "UNVERIFY_USER";
      break;
    case "award_xp":
      await awardXp(target.id, "ADMIN_ADJUST", op.delta, op.note);
      logAction = "AWARD_XP";
      note = `${op.delta > 0 ? "+" : ""}${op.delta}${op.note ? ` (${op.note})` : ""}`;
      break;
    case "set_role":
      updatedFields = { role: op.role };
      logAction = "SET_ROLE";
      note = `role → ${op.role}`;
      break;
  }

  const updated = Object.keys(updatedFields).length
    ? await prisma.user.update({ where: { id: target.id }, data: updatedFields })
    : await prisma.user.findUnique({ where: { id: target.id } });

  const log = await logModAction({
    actorId: me.id,
    action: logAction,
    targetId: target.id,
    targetType: "user",
    note,
  });

  return NextResponse.json({
    ok: true,
    user: updated && {
      id: updated.id,
      callSign: updated.callSign,
      email: updated.email,
      role: updated.role,
      xp: updated.xp,
      verified: updated.verified,
      muted: updated.muted,
      cefrLevel: updated.cefrLevel,
    },
    log,
  });
}
