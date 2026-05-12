"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  User,
  FlaskConical,
  Mic,
  Trophy,
  Swords,
  ShieldCheck,
  LogIn,
  LogOut,
  Sparkles,
} from "lucide-react";
import type { CurrentUser } from "@/lib/auth";
import { rankForXp } from "@/lib/ranks";

const NAV: { label: string; href: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { label: "Feed", href: "/", icon: Home },
  { label: "Profile", href: "/profile", icon: User },
  { label: "The Lab", href: "/lab", icon: FlaskConical },
  { label: "Audio Hub", href: "/audio", icon: Mic },
  { label: "Leaderboard", href: "/leaderboard", icon: Trophy },
  { label: "Tournaments", href: "/tournaments", icon: Swords },
];

export function Sidebar({ user }: { user: CurrentUser | null }) {
  const pathname = usePathname();
  const rank = user ? rankForXp(user.xp) : null;
  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <aside className="hidden sm:flex w-64 shrink-0 flex-col gap-4 border-r border-[color:var(--border)] bg-[color:var(--surface)]/60 backdrop-blur-sm px-4 py-6 scanlines">
      <div className="px-2">
        <Link href="/" className="flex items-center gap-2 group">
          <span className="grid place-items-center w-9 h-9 rounded-md bg-[color:var(--surface-2)] thin-border text-[color:var(--accent)] glow">
            <Sparkles size={18} />
          </span>
          <div className="leading-tight">
            <div className="mono text-[15px] font-semibold">English_Hub</div>
            <div className="mono text-[10px] text-[color:var(--muted)] tracking-widest">{"// "}v0.1</div>
          </div>
        </Link>
      </div>

      <nav className="mt-2 flex flex-col gap-1">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm thin-border transition-colors",
                active
                  ? "bg-[color:var(--surface-2)] text-[color:var(--accent)] glow border-transparent"
                  : "border-transparent text-[color:var(--foreground)]/80 hover:bg-[color:var(--surface-2)] hover:text-[color:var(--foreground)]",
              ].join(" ")}
            >
              <Icon size={16} className={active ? "text-[color:var(--accent)]" : "text-[color:var(--muted)]"} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user && (user.role === "ADMIN" || user.role === "MODERATOR") && (
          <Link
            href="/admin"
            className={[
              "mt-2 flex items-center gap-3 rounded-md px-3 py-2 text-sm thin-border transition-colors",
              isAdminRoute
                ? "bg-[color:var(--surface-2)] text-[color:var(--accent-2)] glow-violet border-transparent"
                : "border-transparent text-[color:var(--foreground)]/80 hover:bg-[color:var(--surface-2)]",
            ].join(" ")}
          >
            <ShieldCheck size={16} className={isAdminRoute ? "text-[color:var(--accent-2)]" : "text-[color:var(--muted)]"} />
            <span>Admin</span>
            <span className="ml-auto mono text-[10px] uppercase tracking-widest text-[color:var(--muted)]">
              {user.role}
            </span>
          </Link>
        )}
      </nav>

      <div className="mt-auto">
        {user ? (
          <div className="rounded-md thin-border bg-[color:var(--surface-2)]/70 p-3">
            <div className="flex items-center gap-2">
              <div
                className="grid place-items-center w-8 h-8 rounded-full mono text-xs"
                style={{ background: rank?.color ?? "#333", color: "#000" }}
              >
                {user.callSign.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="mono text-[13px] truncate">@{user.callSign}</div>
                <div className="mono text-[10px] text-[color:var(--muted)]">
                  {rank?.name} · {user.xp} XP
                </div>
              </div>
            </div>
            <form action="/api/auth/logout" method="post" className="mt-3">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-md thin-border px-3 py-1.5 text-xs hover:bg-[color:var(--surface)] transition"
              >
                <LogOut size={12} /> Sign out
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm hover:bg-[color:var(--surface)] glow"
          >
            <LogIn size={14} /> <span className="mono">Sign in</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
