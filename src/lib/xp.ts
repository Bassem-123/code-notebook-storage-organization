import { prisma } from "./db";
import type { XpReason } from "@/generated/prisma";

export const XP_VALUES: Record<XpReason, number> = {
  POST: 5,
  CORRECT: 10,
  AUDIO: 15,
  TOURNAMENT_WIN: 50,
  ADMIN_ADJUST: 0,
};

export async function awardXp(
  userId: string,
  reason: XpReason,
  customDelta?: number,
  note?: string,
) {
  const delta = customDelta ?? XP_VALUES[reason];
  if (delta === 0) return;
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: delta } },
    }),
    prisma.xpEvent.create({
      data: { userId, delta, reason, note: note ?? null },
    }),
  ]);
}
