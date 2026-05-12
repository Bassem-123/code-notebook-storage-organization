import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AudioHub } from "@/components/AudioHub";

export const dynamic = "force-dynamic";

const CATEGORIES = ["Poetry", "News", "Daily Talk", "Lecture", "Debate", "Other"];

export default async function AudioPage() {
  const me = await getCurrentUser();
  const snippets = await prisma.audioSnippet.findMany({
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      user: { select: { id: true, callSign: true, verified: true } },
    },
  });

  return (
    <AudioHub
      me={me ? { id: me.id, callSign: me.callSign, muted: me.muted } : null}
      categories={CATEGORIES}
      snippets={snippets.map((s) => ({
        id: s.id,
        title: s.title,
        category: s.category,
        fileUrl: s.fileUrl,
        verified: s.verified,
        createdAt: s.createdAt.toISOString(),
        user: s.user,
      }))}
    />
  );
}
