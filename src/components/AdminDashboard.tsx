"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Users,
  Swords,
  History,
  Mic,
  MessageSquareX,
  BadgeCheck,
  BadgePlus,
  Volume,
  VolumeX,
  Trophy,
  Plus,
} from "lucide-react";

type Me = { id: string; role: "ADMIN" | "MODERATOR" | "USER" | string; callSign: string };

type User = {
  id: string;
  callSign: string;
  email: string;
  role: string;
  xp: number;
  verified: boolean;
  muted: boolean;
  cefrLevel: string;
  createdAt: string;
};

type Tournament = {
  id: string;
  title: string;
  description: string;
  cefrLevel: string;
  prizePool: number;
  startsAt: string;
  endsAt: string;
  status: "UPCOMING" | "LIVE" | "CLOSED" | string;
  entrants: number;
};

type ModAction = {
  id: string;
  action: string;
  note: string | null;
  actor: string;
  target: string | null;
  targetType: string | null;
  createdAt: string;
};

type PendingAudio = {
  id: string;
  title: string;
  category: string;
  fileUrl: string;
  user: string;
  createdAt: string;
};

type RecentPost = {
  id: string;
  body: string;
  author: string;
  createdAt: string;
};

const TABS = [
  { key: "users", label: "Users", icon: Users },
  { key: "tournaments", label: "Tournaments", icon: Swords },
  { key: "moderation", label: "Moderation", icon: MessageSquareX },
  { key: "logs", label: "Audit Logs", icon: History },
] as const;

export function AdminDashboard({
  me,
  users: initialUsers,
  tournaments: initialT,
  modActions: initialLogs,
  pendingAudio: initialAudio,
  recentPosts: initialPosts,
}: {
  me: Me;
  users: User[];
  tournaments: Tournament[];
  modActions: ModAction[];
  pendingAudio: PendingAudio[];
  recentPosts: RecentPost[];
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("users");
  const [users, setUsers] = useState(initialUsers);
  const [tournaments, setTournaments] = useState(initialT);
  const [logs, setLogs] = useState(initialLogs);
  const [audio, setAudio] = useState(initialAudio);
  const [posts, setPosts] = useState(initialPosts);
  const isAdmin = me.role === "ADMIN";

  return (
    <div className="px-4 sm:px-6 py-6 max-w-6xl mx-auto">
      <div className="mb-6 flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent-2)]">{"// "}admin_console</div>
          <h1 className="mt-1 text-2xl font-semibold flex items-center gap-2">
            <ShieldCheck size={20} className="text-[color:var(--accent-2)]" /> Moderator Dashboard
          </h1>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            Logged in as <span className="mono">@{me.callSign}</span> · role <span className="mono text-[color:var(--accent)]">{me.role}</span>
          </p>
        </div>
        <nav className="flex flex-wrap gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={[
                  "inline-flex items-center gap-2 rounded-md thin-border px-3 py-1.5 text-xs",
                  tab === t.key
                    ? "border-[color:var(--accent)] text-[color:var(--accent)] glow"
                    : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]",
                ].join(" ")}
              >
                <Icon size={12} />
                <span className="mono uppercase tracking-widest">{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {tab === "users" && (
        <UsersTab users={users} setUsers={setUsers} isAdmin={isAdmin} pushLog={(l) => setLogs((p) => [l, ...p])} />
      )}

      {tab === "tournaments" && (
        <TournamentsTab
          tournaments={tournaments}
          setTournaments={setTournaments}
          isAdmin={isAdmin}
          pushLog={(l) => setLogs((p) => [l, ...p])}
        />
      )}

      {tab === "moderation" && (
        <ModerationTab
          audio={audio}
          setAudio={setAudio}
          posts={posts}
          setPosts={setPosts}
          pushLog={(l) => setLogs((p) => [l, ...p])}
        />
      )}

      {tab === "logs" && <LogsTab logs={logs} />}
    </div>
  );
}

function pillCls(active: boolean) {
  return [
    "inline-flex items-center gap-1 rounded-md thin-border px-2 py-0.5 mono text-[10px] uppercase tracking-widest",
    active ? "border-[color:var(--accent)] text-[color:var(--accent)]" : "text-[color:var(--muted)]",
  ].join(" ");
}

function UsersTab({
  users,
  setUsers,
  isAdmin,
  pushLog,
}: {
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  isAdmin: boolean;
  pushLog: (l: ModAction) => void;
}) {
  async function action(
    user: User,
    op: "mute" | "unmute" | "verify" | "unverify" | "award_xp" | "set_role",
    extra?: Record<string, unknown>,
  ) {
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, ...extra }),
    });
    const j = await res.json();
    if (!res.ok) {
      alert(j.error ?? "Failed");
      return;
    }
    setUsers((us) => us.map((u) => (u.id === user.id ? { ...u, ...j.user } : u)));
    if (j.log) pushLog(j.log);
  }

  return (
    <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl thin-border bg-[color:var(--surface)] p-4 overflow-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="mono text-[10px] uppercase tracking-widest text-[color:var(--muted)] border-b border-[color:var(--border)]">
            <th className="text-left p-2">Call Sign</th>
            <th className="text-left p-2">Email</th>
            <th className="text-left p-2">Role</th>
            <th className="text-left p-2">XP</th>
            <th className="text-left p-2">CEFR</th>
            <th className="text-left p-2">Status</th>
            <th className="text-right p-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-[color:var(--border)]/50 last:border-0">
              <td className="p-2 mono">@{u.callSign}</td>
              <td className="p-2 text-[color:var(--muted)] truncate max-w-[180px]">{u.email}</td>
              <td className="p-2">
                {isAdmin ? (
                  <select
                    value={u.role}
                    onChange={(e) => action(u, "set_role", { role: e.target.value })}
                    className="mono text-xs bg-[color:var(--surface-2)] thin-border rounded px-1 py-0.5"
                  >
                    <option value="USER">USER</option>
                    <option value="MODERATOR">MODERATOR</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                ) : (
                  <span className="mono text-[11px]">{u.role}</span>
                )}
              </td>
              <td className="p-2 mono">{u.xp}</td>
              <td className="p-2 mono text-[11px]">{u.cefrLevel}</td>
              <td className="p-2">
                <div className="flex flex-wrap gap-1">
                  <span className={pillCls(u.verified)}>
                    <BadgeCheck size={10} /> {u.verified ? "verified" : "unverified"}
                  </span>
                  {u.muted && <span className={pillCls(false)}><VolumeX size={10} /> muted</span>}
                </div>
              </td>
              <td className="p-2">
                <div className="flex flex-wrap justify-end gap-1.5">
                  <button
                    onClick={() => action(u, u.verified ? "unverify" : "verify")}
                    className="inline-flex items-center gap-1 thin-border rounded px-2 py-0.5 mono text-[10px] uppercase tracking-widest hover:bg-[color:var(--surface-2)]"
                  >
                    {u.verified ? "unverify" : "verify"}
                  </button>
                  <button
                    onClick={() => action(u, u.muted ? "unmute" : "mute")}
                    className="inline-flex items-center gap-1 thin-border rounded px-2 py-0.5 mono text-[10px] uppercase tracking-widest hover:bg-[color:var(--surface-2)]"
                  >
                    {u.muted ? <Volume size={10} /> : <VolumeX size={10} />}
                    {u.muted ? "unmute" : "mute"}
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        const amt = prompt("XP delta (positive or negative integer):");
                        if (!amt) return;
                        const n = Number(amt);
                        if (!Number.isFinite(n) || !Number.isInteger(n)) {
                          alert("Invalid number");
                          return;
                        }
                        action(u, "award_xp", { delta: n });
                      }}
                      className="inline-flex items-center gap-1 thin-border rounded px-2 py-0.5 mono text-[10px] uppercase tracking-widest hover:bg-[color:var(--surface-2)] text-[color:var(--accent)]"
                    >
                      <BadgePlus size={10} /> xp
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </motion.section>
  );
}

function TournamentsTab({
  tournaments,
  setTournaments,
  isAdmin,
  pushLog,
}: {
  tournaments: Tournament[];
  setTournaments: React.Dispatch<React.SetStateAction<Tournament[]>>;
  isAdmin: boolean;
  pushLog: (l: ModAction) => void;
}) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    cefrLevel: "B2",
    prizePool: 100,
    startsAt: "",
    endsAt: "",
  });
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/tournaments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const j = await res.json();
    setBusy(false);
    if (!res.ok) {
      alert(j.error ?? "Failed");
      return;
    }
    setTournaments((ts) => [j.tournament, ...ts]);
    if (j.log) pushLog(j.log);
    setForm({ title: "", description: "", cefrLevel: "B2", prizePool: 100, startsAt: "", endsAt: "" });
  }

  async function close(id: string) {
    if (!confirm("Close this tournament and distribute XP?")) return;
    const res = await fetch(`/api/admin/tournaments/${id}/close`, { method: "POST" });
    const j = await res.json();
    if (!res.ok) {
      alert(j.error ?? "Failed");
      return;
    }
    setTournaments((ts) => ts.map((t) => (t.id === id ? { ...t, status: "CLOSED" } : t)));
    if (j.log) pushLog(j.log);
  }

  return (
    <div className="grid gap-4">
      {isAdmin && (
        <form onSubmit={create} className="rounded-xl thin-border bg-[color:var(--surface)] p-4 grid grid-cols-1 md:grid-cols-2 gap-2">
          <div className="md:col-span-2 mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">{"// "}create_tournament</div>
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm" />
          <select value={form.cefrLevel} onChange={(e) => setForm({ ...form, cefrLevel: e.target.value })} className="mono rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm">
            {["A1","A2","B1","B2","C1","C2","ALL"].map((l) => <option key={l}>{l}</option>)}
          </select>
          <textarea required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="md:col-span-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm resize-none" rows={2} />
          <label className="text-xs text-[color:var(--muted)] mono">
            starts_at
            <input required type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className="block w-full mt-1 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-sm" />
          </label>
          <label className="text-xs text-[color:var(--muted)] mono">
            ends_at
            <input required type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} className="block w-full mt-1 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-sm" />
          </label>
          <label className="text-xs text-[color:var(--muted)] mono">
            prize_pool
            <input required type="number" min={0} value={form.prizePool} onChange={(e) => setForm({ ...form, prizePool: Number(e.target.value) })} className="block w-full mt-1 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-sm" />
          </label>
          <div className="md:col-span-2">
            <button disabled={busy} className="inline-flex items-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-xs hover:bg-[color:var(--surface)] disabled:opacity-50 glow">
              <Plus size={12} /> <span className="mono">launch</span>
            </button>
          </div>
        </form>
      )}

      <ul className="space-y-2">
        {tournaments.map((t) => (
          <li key={t.id} className="rounded-xl thin-border bg-[color:var(--surface)] p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={pillCls(t.status === "LIVE")}>{t.status}</span>
                  <span className="mono text-[10px] text-[color:var(--muted)]">CEFR {t.cefrLevel}</span>
                  <span className="mono text-[10px] text-[color:var(--muted)] inline-flex items-center gap-1">
                    <Users size={11} /> {t.entrants}
                  </span>
                </div>
                <div className="mt-1 font-medium">{t.title}</div>
                <div className="text-xs text-[color:var(--muted)] mt-0.5">
                  {t.startsAt.slice(0, 16).replace("T", " ")} → {t.endsAt.slice(0, 16).replace("T", " ")}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 mono text-[11px] text-[color:var(--accent)]">
                  <Trophy size={12} /> {t.prizePool} XP
                </div>
              </div>
              {isAdmin && t.status !== "CLOSED" && (
                <button
                  onClick={() => close(t.id)}
                  className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 mono text-[11px] uppercase tracking-widest hover:bg-[color:var(--surface)] glow-violet"
                >
                  close & distribute
                </button>
              )}
            </div>
          </li>
        ))}
        {tournaments.length === 0 && (
          <li className="rounded-xl thin-border bg-[color:var(--surface)] p-8 text-center text-sm text-[color:var(--muted)]">
            No tournaments. {isAdmin ? "Create one above." : ""}
          </li>
        )}
      </ul>
    </div>
  );
}

function ModerationTab({
  audio,
  setAudio,
  posts,
  setPosts,
  pushLog,
}: {
  audio: PendingAudio[];
  setAudio: React.Dispatch<React.SetStateAction<PendingAudio[]>>;
  posts: RecentPost[];
  setPosts: React.Dispatch<React.SetStateAction<RecentPost[]>>;
  pushLog: (l: ModAction) => void;
}) {
  async function verifyAudio(id: string) {
    const res = await fetch(`/api/admin/audio/${id}/verify`, { method: "POST" });
    const j = await res.json();
    if (!res.ok) {
      alert(j.error ?? "Failed");
      return;
    }
    setAudio((a) => a.filter((x) => x.id !== id));
    if (j.log) pushLog(j.log);
  }

  async function deletePost(id: string) {
    if (!confirm("Delete this post?")) return;
    const res = await fetch(`/api/admin/posts/${id}`, { method: "DELETE" });
    const j = await res.json();
    if (!res.ok) {
      alert(j.error ?? "Failed");
      return;
    }
    setPosts((p) => p.filter((x) => x.id !== id));
    if (j.log) pushLog(j.log);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="rounded-xl thin-border bg-[color:var(--surface)] p-4">
        <div className="flex items-center gap-2 mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
          <Mic size={12} /> {"// pending_audio_verification"}
        </div>
        {audio.length === 0 ? (
          <p className="mt-2 text-sm text-[color:var(--muted)]">No pending audio.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {audio.map((a) => (
              <li key={a.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{a.title}</div>
                    <div className="mono text-[10px] text-[color:var(--muted)]">{a.category} · @{a.user}</div>
                  </div>
                  <button onClick={() => verifyAudio(a.id)} className="rounded thin-border px-2 py-1 mono text-[10px] uppercase tracking-widest hover:bg-[color:var(--surface)] text-[color:var(--accent)]">
                    <BadgeCheck size={10} className="inline mr-1" /> verify
                  </button>
                </div>
                <audio controls src={a.fileUrl} className="mt-2 w-full" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl thin-border bg-[color:var(--surface)] p-4">
        <div className="flex items-center gap-2 mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
          <MessageSquareX size={12} /> {"// recent_posts"}
        </div>
        {posts.length === 0 ? (
          <p className="mt-2 text-sm text-[color:var(--muted)]">Nothing to moderate.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {posts.map((p) => (
              <li key={p.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
                <div className="mono text-[10px] text-[color:var(--muted)]">
                  @{p.author} · {p.createdAt.slice(0, 16).replace("T", " ")}
                </div>
                <div className="mt-1 text-sm line-clamp-3 whitespace-pre-wrap">{p.body}</div>
                <button onClick={() => deletePost(p.id)} className="mt-2 rounded thin-border px-2 py-1 mono text-[10px] uppercase tracking-widest hover:bg-[color:var(--surface)] text-[color:var(--danger)]">
                  delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LogsTab({ logs }: { logs: ModAction[] }) {
  return (
    <section className="rounded-xl thin-border bg-[color:var(--surface)] p-4 overflow-auto">
      <div className="flex items-center gap-2 mono text-[11px] uppercase tracking-widest text-[color:var(--muted)] mb-3">
        <History size={12} /> {"// moderator_audit_log"}
      </div>
      <ul className="space-y-1.5">
        {logs.map((l) => (
          <li key={l.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-2 text-sm flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="mono text-[10px] text-[color:var(--muted)]">{l.createdAt.slice(0, 19).replace("T", " ")}</span>
              <span className="mono text-[11px] text-[color:var(--accent)]">@{l.actor}</span>
              <span className="mono text-[11px] text-[color:var(--accent-2)]">{l.action}</span>
              {l.target && <span className="mono text-[11px] text-[color:var(--muted)]">→ @{l.target}</span>}
              {l.targetType && !l.target && (
                <span className="mono text-[11px] text-[color:var(--muted)]">on {l.targetType}</span>
              )}
            </div>
            {l.note && <span className="text-xs text-[color:var(--muted)]">{l.note}</span>}
          </li>
        ))}
        {logs.length === 0 && (
          <li className="rounded-md thin-border bg-[color:var(--surface-2)] p-8 text-center text-sm text-[color:var(--muted)]">
            No moderator actions logged yet.
          </li>
        )}
      </ul>
    </section>
  );
}
