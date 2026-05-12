import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LabView } from "@/components/LabView";

export const dynamic = "force-dynamic";

export default async function LabPage() {
  const me = await getCurrentUser();

  // active translation challenge = most recent active
  const challenge = await prisma.translationChallenge.findFirst({
    where: { active: true },
    orderBy: { weekOf: "desc" },
    include: {
      entries: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, callSign: true, verified: true } } },
      },
    },
  });

  // user's translation entry if any
  const myEntry = me && challenge
    ? await prisma.translationEntry.findUnique({
        where: { challengeId_userId: { challengeId: challenge.id, userId: me.id } },
      })
    : null;

  // daily debate prompt
  const prompt = await prisma.debatePrompt.findFirst({
    orderBy: { dayOf: "desc" },
    include: {
      entries: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, callSign: true, verified: true } } },
        take: 20,
      },
    },
  });

  const slangPhrases = await prisma.slangPhrase.findMany({
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  return (
    <LabView
      me={me ? { id: me.id, callSign: me.callSign, muted: me.muted } : null}
      challenge={
        challenge && {
          id: challenge.id,
          prompt: challenge.prompt,
          sourceLang: challenge.sourceLang,
          weekOf: challenge.weekOf.toISOString(),
          entries: challenge.entries.map((e) => ({
            id: e.id,
            body: e.body,
            createdAt: e.createdAt.toISOString(),
            user: e.user,
          })),
        }
      }
      hasSubmittedTranslation={!!myEntry}
      mySubmission={myEntry?.body ?? null}
      debate={
        prompt && {
          id: prompt.id,
          title: prompt.title,
          description: prompt.description,
          cefrLevel: prompt.cefrLevel,
          dayOf: prompt.dayOf.toISOString(),
          entries: prompt.entries.map((e) => ({
            id: e.id,
            body: e.body,
            character: e.character,
            createdAt: e.createdAt.toISOString(),
            user: e.user,
          })),
        }
      }
      slang={slangPhrases.map((s) => ({
        id: s.id,
        formal: s.formal,
        slang: s.slang,
        context: s.context,
      }))}
    />
  );
}
