import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProfileView } from "@/components/ProfileView";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");

  const [user, audio, translations, badges, latestPosts] = await Promise.all([
    prisma.user.findUnique({ where: { id: me.id } }),
    prisma.audioSnippet.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.translationEntry.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { challenge: true },
    }),
    prisma.userBadge.findMany({
      where: { userId: me.id },
      include: { badge: true },
      orderBy: { awardedAt: "desc" },
    }),
    prisma.post.findMany({
      where: { authorId: me.id, deleted: false },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  if (!user) redirect("/login");

  return (
    <ProfileView
      user={user}
      audio={audio}
      translations={translations}
      badges={badges}
      latestPosts={latestPosts}
    />
  );
}
