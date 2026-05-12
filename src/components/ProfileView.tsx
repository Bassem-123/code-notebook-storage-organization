"use client";

import { motion } from "framer-motion";
import { Award, BadgeCheck, Mic, Languages, Sparkles } from "lucide-react";
import { SkillRadar } from "./SkillRadar";
import { RankBadge } from "./RankBadge";

type UserModel = {
  id: string;
  callSign: string;
  displayName: string | null;
  bio: string | null;
  cefrLevel: string;
  verified: boolean;
  role: string;
  xp: number;
  reading: number;
  writing: number;
  listening: number;
  speaking: number;
  createdAt: Date;
};

type AudioModel = {
  id: string;
  title: string;
  category: string;
  fileUrl: string;
  createdAt: Date;
};

type TranslationModel = {
  id: string;
  body: string;
  createdAt: Date;
  challenge: { id: string; prompt: string; sourceLang: string };
};

type BadgeModel = {
  id: string;
  awardedAt: Date;
  badge: { id: string; slug: string; name: string; description: string; icon: string };
};

type PostModel = {
  id: string;
  body: string;
  createdAt: Date;
};

export function ProfileView({
  user,
  audio,
  translations,
  badges,
  latestPosts,
}: {
  user: UserModel;
  audio: AudioModel[];
  translations: TranslationModel[];
  badges: BadgeModel[];
  latestPosts: PostModel[];
}) {
  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="rounded-xl thin-border bg-[color:var(--surface)] p-6 grid-bg relative overflow-hidden"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid place-items-center w-16 h-16 rounded-md thin-border bg-[color:var(--surface-2)] glow mono text-2xl font-bold text-[color:var(--accent)]">
              {user.callSign.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="mono text-2xl font-bold">@{user.callSign}</h1>
                {user.verified && (
                  <span
                    title="Verified Expert"
                    className="inline-flex items-center gap-1 mono text-[10px] uppercase tracking-widest text-[color:var(--accent)]"
                  >
                    <BadgeCheck size={14} /> VERIFIED
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 mono text-[11px] text-[color:var(--muted)]">
                <span className="px-2 py-0.5 rounded thin-border">CEFR · {user.cefrLevel}</span>
                <span className="px-2 py-0.5 rounded thin-border">ROLE · {user.role}</span>
                <span className="px-2 py-0.5 rounded thin-border">
                  JOINED · {new Date(user.createdAt).toISOString().slice(0, 10)}
                </span>
              </div>
              {user.bio && <p className="mt-2 text-sm text-[color:var(--muted)] max-w-xl">{user.bio}</p>}
              {user.displayName && !user.bio && (
                <p className="mt-2 text-sm text-[color:var(--muted)]">{user.displayName}</p>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* Skill + Rank */}
      <section className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl thin-border bg-[color:var(--surface)] p-5">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} className="text-[color:var(--accent)]" />
            <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">{"// "}skill_dashboard</h2>
          </div>
          <SkillRadar
            skills={{
              reading: user.reading,
              writing: user.writing,
              listening: user.listening,
              speaking: user.speaking,
            }}
          />
        </div>
        <div className="flex flex-col gap-4">
          <RankBadge xp={user.xp} />
          <div className="rounded-xl thin-border bg-[color:var(--surface)] p-4">
            <div className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
              {"// badges"}
            </div>
            {badges.length === 0 ? (
              <div className="mt-3 text-sm text-[color:var(--muted)]">
                No badges yet. Post, correct peers, and upload audio to earn them.
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    title={`${b.badge.name} — ${b.badge.description}`}
                    className="aspect-square rounded-md thin-border bg-[color:var(--surface-2)] grid place-items-center"
                  >
                    <Award size={18} className="text-[color:var(--accent-2)]" />
                    <div className="mono text-[9px] mt-1 text-center px-1 leading-tight">
                      {b.badge.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Portfolio */}
      <section className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl thin-border bg-[color:var(--surface)] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Mic size={14} className="text-[color:var(--accent)]" />
            <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
              {"// audio_snippets"}
            </h2>
          </div>
          {audio.length === 0 ? (
            <p className="text-sm text-[color:var(--muted)]">
              You haven&apos;t uploaded any audio snippets yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {audio.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm truncate">{a.title}</div>
                    <div className="mono text-[10px] text-[color:var(--muted)]">
                      {a.category} · {new Date(a.createdAt).toISOString().slice(0, 10)}
                    </div>
                  </div>
                  <audio controls src={a.fileUrl} className="h-8 max-w-[160px]" />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl thin-border bg-[color:var(--surface)] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Languages size={14} className="text-[color:var(--accent-2)]" />
            <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
              {"// translation_lab"}
            </h2>
          </div>
          {translations.length === 0 ? (
            <p className="text-sm text-[color:var(--muted)]">
              No translations yet. Visit{" "}
              <a href="/lab" className="text-[color:var(--accent)]">
                The Lab
              </a>{" "}
              to participate in the weekly challenge.
            </p>
          ) : (
            <ul className="space-y-3">
              {translations.map((t) => (
                <li key={t.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
                  <div className="mono text-[10px] text-[color:var(--muted)] uppercase tracking-widest">
                    {t.challenge.sourceLang} · {new Date(t.createdAt).toISOString().slice(0, 10)}
                  </div>
                  <div className="text-xs text-[color:var(--muted)] mt-1 line-clamp-2">
                    Prompt: {t.challenge.prompt}
                  </div>
                  <div className="text-sm mt-2 line-clamp-3 whitespace-pre-wrap">{t.body}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Latest posts */}
      <section className="mt-6 rounded-xl thin-border bg-[color:var(--surface)] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={14} className="text-[color:var(--accent)]" />
          <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
            {"// recent_posts"}
          </h2>
        </div>
        {latestPosts.length === 0 ? (
          <p className="text-sm text-[color:var(--muted)]">No posts yet.</p>
        ) : (
          <ul className="space-y-2">
            {latestPosts.map((p) => (
              <li key={p.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
                <div className="mono text-[10px] text-[color:var(--muted)]">
                  {new Date(p.createdAt).toISOString().slice(0, 16).replace("T", " ")}
                </div>
                <div className="text-sm mt-1 whitespace-pre-wrap">{p.body}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
