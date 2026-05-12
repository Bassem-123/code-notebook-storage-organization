"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, MessageSquare, Pencil, BadgeCheck, ImagePlus, Send } from "lucide-react";

type Author = { id: string; callSign: string; verified: boolean; role?: string };
type Comment = {
  id: string;
  body: string;
  isCorrection: boolean;
  createdAt: string;
  author: { id: string; callSign: string; verified: boolean };
};
type Post = {
  id: string;
  body: string;
  imageUrl: string | null;
  hashtags: string[];
  createdAt: string;
  author: Author;
  comments: Comment[];
  likeCount: number;
  likedByMe: boolean;
};
type Me = { id: string; callSign: string; muted: boolean; role: string } | null;

export function Feed({ me, initialPosts }: { me: Me; initialPosts: Post[] }) {
  const [posts, setPosts] = useState(initialPosts);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  async function createPost(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("body", body);
      if (imageFile) fd.append("image", imageFile);
      const res = await fetch("/api/posts", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "Failed");
      } else {
        setPosts([data.post, ...posts]);
        setBody("");
        setImageFile(null);
      }
    } catch {
      setErr("Network error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(postId: string) {
    if (!me) return;
    const res = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setPosts((ps) =>
      ps.map((p) => (p.id === postId ? { ...p, likedByMe: data.liked, likeCount: data.count } : p)),
    );
  }

  async function addComment(postId: string, body: string, isCorrection: boolean) {
    const res = await fetch(`/api/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, isCorrection }),
    });
    const data = await res.json();
    if (!res.ok) return null;
    setPosts((ps) =>
      ps.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p)),
    );
    return data.comment as Comment;
  }

  return (
    <div className="space-y-4">
      {me && !me.muted && (
        <form
          onSubmit={createPost}
          className="rounded-xl thin-border bg-[color:var(--surface)] p-4"
        >
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share an English insight, ask for corrections... use #hashtags."
            rows={3}
            maxLength={1500}
            className="w-full bg-transparent text-sm outline-none resize-none placeholder:text-[color:var(--muted)]"
          />
          <div className="mt-2 flex items-center justify-between">
            <label className="inline-flex items-center gap-2 mono text-[11px] text-[color:var(--muted)] cursor-pointer hover:text-[color:var(--accent)]">
              <ImagePlus size={14} />
              {imageFile ? imageFile.name.slice(0, 24) : "attach image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <button
              disabled={busy || !body.trim()}
              className="inline-flex items-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-xs hover:bg-[color:var(--surface)] disabled:opacity-40 glow"
            >
              <Send size={12} />
              <span className="mono">post</span>
            </button>
          </div>
          {err && <div className="mt-2 text-xs text-[color:var(--danger)]">{err}</div>}
        </form>
      )}
      {me?.muted && (
        <div className="rounded-md thin-border border-[color:var(--danger)]/40 bg-[color:var(--danger)]/10 p-3 text-sm text-[color:var(--danger)]">
          You are currently muted. You cannot post or comment.
        </div>
      )}

      <AnimatePresence initial={false}>
        {posts.map((p) => (
          <motion.article
            key={p.id}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-xl thin-border bg-[color:var(--surface)] p-4"
          >
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="grid place-items-center w-8 h-8 rounded-md bg-[color:var(--surface-2)] thin-border mono text-[10px] font-semibold text-[color:var(--accent)]">
                  {p.author.callSign.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="mono text-sm truncate">@{p.author.callSign}</span>
                    {p.author.verified && (
                      <BadgeCheck size={14} className="text-[color:var(--accent)] shrink-0" />
                    )}
                  </div>
                  <div className="mono text-[10px] text-[color:var(--muted)]">
                    {new Date(p.createdAt).toISOString().slice(0, 16).replace("T", " ")} UTC
                  </div>
                </div>
              </div>
            </header>
            <div className="mt-3 text-sm whitespace-pre-wrap leading-relaxed">{p.body}</div>
            {p.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.imageUrl}
                alt="post"
                className="mt-3 rounded-lg thin-border max-h-96 object-cover w-full"
              />
            )}
            {p.hashtags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.hashtags.map((t) => (
                  <span
                    key={t}
                    className="mono text-[10px] uppercase tracking-widest text-[color:var(--accent)] thin-border rounded-full px-2 py-0.5"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
            <footer className="mt-3 flex items-center gap-4 text-[color:var(--muted)]">
              <button
                disabled={!me}
                onClick={() => toggleLike(p.id)}
                className={[
                  "inline-flex items-center gap-1.5 text-xs transition",
                  p.likedByMe ? "text-[color:var(--danger)]" : "hover:text-[color:var(--foreground)]",
                  !me && "opacity-50 cursor-not-allowed",
                ].join(" ")}
              >
                <Heart size={14} fill={p.likedByMe ? "currentColor" : "none"} />
                <span className="mono">{p.likeCount}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs">
                <MessageSquare size={14} />
                <span className="mono">{p.comments.length}</span>
              </span>
            </footer>

            <CommentList post={p} onAdd={addComment} canPost={!!me && !me.muted} />
          </motion.article>
        ))}
      </AnimatePresence>

      {posts.length === 0 && (
        <div className="rounded-xl thin-border bg-[color:var(--surface)] p-8 text-center text-sm text-[color:var(--muted)]">
          No posts yet. Be the first to write something.
        </div>
      )}
    </div>
  );
}

function CommentList({
  post,
  onAdd,
  canPost,
}: {
  post: Post;
  onAdd: (postId: string, body: string, isCorrection: boolean) => Promise<Comment | null>;
  canPost: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [mode, setMode] = useState<"comment" | "correct">("comment");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!body.trim() || busy) return;
    setBusy(true);
    const c = await onAdd(post.id, body, mode === "correct");
    if (c) {
      setBody("");
      setMode("comment");
    }
    setBusy(false);
  }

  return (
    <div className="mt-3">
      {post.comments.length > 0 && (
        <button
          className="mono text-[11px] text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "− hide" : `+ show ${post.comments.length} replies`}
        </button>
      )}
      {(open || post.comments.length === 0) && (
        <ul className="mt-2 space-y-2">
          {post.comments.map((c) => (
            <li
              key={c.id}
              className={[
                "rounded-md thin-border p-3 text-sm",
                c.isCorrection
                  ? "border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5"
                  : "bg-[color:var(--surface-2)]",
              ].join(" ")}
            >
              <div className="flex items-center gap-2 mono text-[10px] text-[color:var(--muted)]">
                <span>@{c.author.callSign}</span>
                {c.author.verified && <BadgeCheck size={11} className="text-[color:var(--accent)]" />}
                {c.isCorrection && (
                  <span className="px-1.5 py-0.5 rounded thin-border text-[color:var(--accent)] uppercase tracking-widest">
                    correction
                  </span>
                )}
                <span className="ml-auto">
                  {new Date(c.createdAt).toISOString().slice(11, 16)}
                </span>
              </div>
              <div className="mt-1 whitespace-pre-wrap">{c.body}</div>
            </li>
          ))}
        </ul>
      )}
      {canPost && (
        <div className="mt-3 flex items-start gap-2">
          <textarea
            placeholder={
              mode === "correct"
                ? "Suggest a correction (be specific)..."
                : "Reply to this post..."
            }
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            maxLength={1000}
            className="flex-1 bg-[color:var(--surface-2)] thin-border rounded-md p-2 text-sm resize-none outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
          />
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => setMode((m) => (m === "correct" ? "comment" : "correct"))}
              title="Toggle 'Correct This' mode"
              className={[
                "inline-flex items-center gap-1 rounded-md thin-border px-2 py-1 mono text-[10px] uppercase tracking-widest",
                mode === "correct"
                  ? "border-[color:var(--accent)] text-[color:var(--accent)] glow"
                  : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]",
              ].join(" ")}
            >
              <Pencil size={11} />
              correct
            </button>
            <button
              onClick={submit}
              disabled={busy || !body.trim()}
              className="inline-flex items-center justify-center gap-1 rounded-md thin-border px-2 py-1 mono text-[10px] uppercase tracking-widest hover:bg-[color:var(--surface)] disabled:opacity-40"
            >
              <Send size={11} /> send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
