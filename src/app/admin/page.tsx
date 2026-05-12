import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (me.role !== "ADMIN" && me.role !== "MODERATOR") {
    redirect("/");
  }

  const [users, tournaments, modActions, pendingAudio, recentPosts] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        callSign: true,
        email: true,
        role: true,
        xp: true,
        verified: true,
        muted: true,
        cefrLevel: true,
        createdAt: true,
      },
      take: 100,
    }),
    prisma.tournament.findMany({
      orderBy: { startsAt: "desc" },
      take: 50,
      include: { _count: { select: { entries: true } } },
    }),
    prisma.modAction.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { actor: { select: { callSign: true } }, target: { select: { callSign: true } } },
    }),
    prisma.audioSnippet.findMany({
      where: { verified: false },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { callSign: true } } },
    }),
    prisma.post.findMany({
      where: { deleted: false },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { author: { select: { callSign: true } } },
    }),
  ]);

  return (
    <AdminDashboard
      me={{ id: me.id, role: me.role, callSign: me.callSign }}
      users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
      tournaments={tournaments.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        cefrLevel: t.cefrLevel,
        prizePool: t.prizePool,
        startsAt: t.startsAt.toISOString(),
        endsAt: t.endsAt.toISOString(),
        status: t.status,
        entrants: t._count.entries,
      }))}
      modActions={modActions.map((m) => ({
        id: m.id,
        action: m.action,
        note: m.note,
        actor: m.actor.callSign,
        target: m.target?.callSign ?? null,
        targetType: m.targetType,
        createdAt: m.createdAt.toISOString(),
      }))}
      pendingAudio={pendingAudio.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        fileUrl: a.fileUrl,
        user: a.user.callSign,
        createdAt: a.createdAt.toISOString(),
      }))}
      recentPosts={recentPosts.map((p) => ({
        id: p.id,
        body: p.body,
        author: p.author.callSign,
        createdAt: p.createdAt.toISOString(),
      }))}
    />
  );
}
