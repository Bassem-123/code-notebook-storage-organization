import { prisma } from "./db";
import type { ModActionType } from "@/generated/prisma";

export async function logModAction(params: {
  actorId: string;
  action: ModActionType;
  targetId?: string | null;
  targetType?: string | null;
  note?: string | null;
}) {
  const entry = await prisma.modAction.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      targetId: params.targetId ?? null,
      targetType: params.targetType ?? null,
      note: params.note ?? null,
    },
    include: {
      actor: { select: { callSign: true } },
      target: { select: { callSign: true } },
    },
  });
  return {
    id: entry.id,
    action: entry.action,
    note: entry.note,
    actor: entry.actor.callSign,
    target: entry.target?.callSign ?? null,
    targetType: entry.targetType,
    createdAt: entry.createdAt.toISOString(),
  };
}
