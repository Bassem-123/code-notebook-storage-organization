"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, Square, Upload, BadgeCheck, AudioLines, Send } from "lucide-react";

type Snippet = {
  id: string;
  title: string;
  category: string;
  fileUrl: string;
  verified: boolean;
  createdAt: string;
  user: { id: string; callSign: string; verified: boolean };
};
type Me = { id: string; callSign: string; muted: boolean } | null;

export function AudioHub({
  me,
  categories,
  snippets: initial,
}: {
  me: Me;
  categories: string[];
  snippets: Snippet[];
}) {
  const [snippets, setSnippets] = useState(initial);
  const [filter, setFilter] = useState<string>("All");

  const filtered = filter === "All" ? snippets : snippets.filter((s) => s.category === filter);

  return (
    <div className="px-4 sm:px-6 py-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent)]">{"// "}audio_hub</div>
        <h1 className="mt-1 text-2xl font-semibold flex items-center gap-2">
          <Mic size={20} className="text-[color:var(--accent)]" /> Audio Hub
        </h1>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          Practice listening. Upload your own snippets and earn XP.
        </p>
      </div>

      {me && (
        <Recorder
          categories={categories}
          onUploaded={(s) => setSnippets((prev) => [s, ...prev])}
          muted={me.muted}
        />
      )}

      <div className="mt-6 flex flex-wrap gap-1.5">
        {["All", ...categories].map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={[
              "mono text-[10px] uppercase tracking-widest rounded-full px-3 py-1 thin-border",
              filter === c
                ? "border-[color:var(--accent)] text-[color:var(--accent)] glow"
                : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]",
            ].join(" ")}
          >
            {c}
          </button>
        ))}
      </div>

      <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((s) => (
          <motion.li
            key={s.id}
            layout
            className="rounded-xl thin-border bg-[color:var(--surface)] p-4 flex flex-col"
          >
            <div className="flex items-center justify-between">
              <span className="mono text-[10px] uppercase tracking-widest text-[color:var(--accent)]">
                {s.category}
              </span>
              {s.verified && (
                <span className="inline-flex items-center gap-1 mono text-[10px] text-[color:var(--accent)]">
                  <BadgeCheck size={12} /> verified
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <AudioLines size={14} className="text-[color:var(--muted)] shrink-0" />
              <div className="text-sm font-medium truncate">{s.title}</div>
            </div>
            <div className="mt-1 mono text-[10px] text-[color:var(--muted)]">
              @{s.user.callSign} · {s.createdAt.slice(0, 10)}
            </div>
            <audio controls src={s.fileUrl} className="mt-3 w-full" />
          </motion.li>
        ))}
        {filtered.length === 0 && (
          <li className="md:col-span-2 lg:col-span-3 rounded-xl thin-border bg-[color:var(--surface)] p-8 text-center text-sm text-[color:var(--muted)]">
            No snippets in this category yet.
          </li>
        )}
      </ul>
    </div>
  );
}

function Recorder({
  categories,
  onUploaded,
  muted,
}: {
  categories: string[];
  onUploaded: (s: Snippet) => void;
  muted: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRef.current && mediaRef.current.state !== "inactive") {
        mediaRef.current.stop();
      }
    };
  }, []);

  async function start() {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const b = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        setBlob(b);
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      mediaRef.current = rec;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setErr("Microphone access denied.");
    }
  }

  function stop() {
    mediaRef.current?.stop();
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }

  async function upload(file?: File) {
    if (muted) {
      setErr("You are muted");
      return;
    }
    const data = file ?? (blob ? new File([blob], "snippet.webm", { type: blob.type }) : null);
    if (!data) {
      setErr("No recording");
      return;
    }
    if (!title.trim()) {
      setErr("Title required");
      return;
    }
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    fd.append("title", title);
    fd.append("category", category);
    fd.append("file", data);
    const res = await fetch("/api/audio", { method: "POST", body: fd });
    const j = await res.json();
    if (!res.ok) {
      setErr(j.error ?? "Upload failed");
    } else {
      onUploaded(j.snippet);
      setBlob(null);
      setTitle("");
      setSeconds(0);
    }
    setBusy(false);
  }

  return (
    <section className="rounded-xl thin-border bg-[color:var(--surface)] p-5">
      <div className="flex items-center gap-2 mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
        {"// recorder"}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            onClick={start}
            disabled={muted || busy}
            className="inline-flex items-center gap-2 rounded-full thin-border bg-[color:var(--surface-2)] px-4 py-2 text-sm hover:bg-[color:var(--surface)] disabled:opacity-50 glow"
          >
            <Mic size={14} className="text-[color:var(--accent)]" /> Record
          </button>
        ) : (
          <button
            onClick={stop}
            className="inline-flex items-center gap-2 rounded-full thin-border border-[color:var(--danger)]/60 bg-[color:var(--danger)]/10 px-4 py-2 text-sm text-[color:var(--danger)]"
          >
            <Square size={12} fill="currentColor" /> Stop · {seconds}s
          </button>
        )}

        <label className="inline-flex items-center gap-2 mono text-[11px] text-[color:var(--muted)] cursor-pointer hover:text-[color:var(--accent)]">
          <Upload size={14} /> or upload file
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
            }}
          />
        </label>

        {blob && !recording && (
          <audio controls src={URL.createObjectURL(blob)} className="h-8 max-w-[220px]" />
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Snippet title"
          maxLength={80}
          className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="mono rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          disabled={busy || !blob || !title.trim()}
          onClick={() => upload()}
          className="inline-flex items-center justify-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm hover:bg-[color:var(--surface)] disabled:opacity-40 glow"
        >
          <Send size={14} /> <span className="mono">upload</span>
        </button>
      </div>

      {err && <div className="mt-2 text-xs text-[color:var(--danger)]">{err}</div>}
    </section>
  );
}
