"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FlaskConical, Languages, Swords, ToggleLeft, ToggleRight, Lock, Eye, Send } from "lucide-react";

type Challenge = {
  id: string;
  prompt: string;
  sourceLang: string;
  weekOf: string;
  entries: { id: string; body: string; createdAt: string; user: { id: string; callSign: string; verified: boolean } }[];
};
type Debate = {
  id: string;
  title: string;
  description: string;
  cefrLevel: string;
  dayOf: string;
  entries: { id: string; body: string; character: string; createdAt: string; user: { id: string; callSign: string; verified: boolean } }[];
};
type Slang = { id: string; formal: string; slang: string; context: string | null };
type Me = { id: string; callSign: string; muted: boolean } | null;

export function LabView({
  me,
  challenge,
  hasSubmittedTranslation,
  mySubmission,
  debate,
  slang,
}: {
  me: Me;
  challenge: Challenge | null;
  hasSubmittedTranslation: boolean;
  mySubmission: string | null;
  debate: Debate | null;
  slang: Slang[];
}) {
  return (
    <div className="px-4 sm:px-6 py-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent)]">{"// "}the_lab</div>
        <h1 className="mt-1 text-2xl font-semibold flex items-center gap-2">
          <FlaskConical size={20} className="text-[color:var(--accent)]" /> The Lab
        </h1>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          Interactive challenges: translate, debate as literary characters, and toggle Formal/Slang.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TranslationCard
          me={me}
          challenge={challenge}
          hasSubmitted={hasSubmittedTranslation}
          mySubmission={mySubmission}
        />
        <DebateCard me={me} prompt={debate} />
      </div>

      <div className="mt-6">
        <SlangToggleCard items={slang} />
      </div>
    </div>
  );
}

function TranslationCard({
  me,
  challenge,
  hasSubmitted,
  mySubmission,
}: {
  me: Me;
  challenge: Challenge | null;
  hasSubmitted: boolean;
  mySubmission: string | null;
}) {
  const [submitted, setSubmitted] = useState(hasSubmitted);
  const [reveal, setReveal] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [entries, setEntries] = useState(challenge?.entries ?? []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!me || !challenge) return;
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/lab/translation/${challenge.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error ?? "Failed");
    } else {
      setSubmitted(true);
      setEntries((es) => [data.entry, ...es]);
      setReveal(true);
    }
    setBusy(false);
  }

  return (
    <section className="rounded-xl thin-border bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Languages size={16} className="text-[color:var(--accent)]" />
          <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
            {"// weekly_translation"}
          </h2>
        </div>
        {challenge && (
          <span className="mono text-[10px] text-[color:var(--muted)]">
            week_of {challenge.weekOf.slice(0, 10)} · src={challenge.sourceLang}
          </span>
        )}
      </div>

      {!challenge ? (
        <p className="mt-3 text-sm text-[color:var(--muted)]">No active challenge yet.</p>
      ) : (
        <>
          <div className="mt-3 rounded-md thin-border bg-[color:var(--surface-2)] p-4">
            <div className="mono text-[10px] uppercase tracking-widest text-[color:var(--muted)] mb-1">
              source ({challenge.sourceLang})
            </div>
            <div className="text-sm whitespace-pre-wrap">{challenge.prompt}</div>
          </div>

          {submitted ? (
            <>
              {mySubmission && (
                <div className="mt-3 rounded-md thin-border border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5 p-3">
                  <div className="mono text-[10px] uppercase tracking-widest text-[color:var(--accent)]">
                    your submission
                  </div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{mySubmission}</div>
                </div>
              )}
              <button
                onClick={() => setReveal((r) => !r)}
                className="mt-3 inline-flex items-center gap-2 mono text-[11px] uppercase tracking-widest text-[color:var(--muted)] hover:text-[color:var(--accent)]"
              >
                <Eye size={12} />
                {reveal ? "hide" : `reveal ${entries.length} peer translations`}
              </button>
              {reveal && (
                <ul className="mt-3 space-y-2">
                  {entries.map((en) => (
                    <li key={en.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
                      <div className="mono text-[10px] text-[color:var(--muted)] uppercase tracking-widest">
                        @{en.user.callSign} · {en.createdAt.slice(11, 16)}
                      </div>
                      <div className="mt-1 text-sm whitespace-pre-wrap">{en.body}</div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : me ? (
            <form onSubmit={submit} className="mt-3">
              <div className="rounded-md thin-border bg-[color:var(--surface-2)]/40 p-3 flex items-center gap-2 mono text-[10px] text-[color:var(--muted)]">
                <Lock size={12} />
                Peer entries hidden until you submit.
              </div>
              <textarea
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your translation..."
                className="mt-2 w-full rounded-md thin-border bg-[color:var(--surface-2)] p-3 text-sm outline-none focus:ring-1 focus:ring-[color:var(--accent)] resize-none"
                maxLength={2000}
                required
              />
              {err && <div className="mt-2 text-xs text-[color:var(--danger)]">{err}</div>}
              <button
                disabled={busy || !body.trim()}
                className="mt-3 inline-flex items-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-xs hover:bg-[color:var(--surface)] disabled:opacity-50 glow"
              >
                <Send size={12} /> <span className="mono">submit translation</span>
              </button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-[color:var(--muted)]">Sign in to submit your translation.</p>
          )}
        </>
      )}
    </section>
  );
}

function DebateCard({ me, prompt }: { me: Me; prompt: Debate | null }) {
  const [character, setCharacter] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [entries, setEntries] = useState(prompt?.entries ?? []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!me || !prompt) return;
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/lab/debate/${prompt.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ character, body }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error ?? "Failed");
    } else {
      setEntries((es) => [data.entry, ...es]);
      setBody("");
    }
    setBusy(false);
  }

  return (
    <section className="rounded-xl thin-border bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Swords size={16} className="text-[color:var(--accent-2)]" />
          <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
            {"// daily_debate"}
          </h2>
        </div>
        {prompt && (
          <span className="mono text-[10px] text-[color:var(--muted)]">
            CEFR {prompt.cefrLevel} · {prompt.dayOf.slice(0, 10)}
          </span>
        )}
      </div>

      {!prompt ? (
        <p className="mt-3 text-sm text-[color:var(--muted)]">No debate prompt today.</p>
      ) : (
        <>
          <div className="mt-3">
            <div className="mono text-lg">{prompt.title}</div>
            <p className="mt-1 text-sm text-[color:var(--muted)]">{prompt.description}</p>
          </div>

          {me && (
            <form onSubmit={submit} className="mt-3 grid gap-2">
              <input
                value={character}
                onChange={(e) => setCharacter(e.target.value)}
                placeholder="Character to roleplay as (e.g. Hamlet)"
                maxLength={40}
                required
                className="mono rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[color:var(--accent-2)]"
              />
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Your argument in character..."
                rows={3}
                maxLength={1500}
                required
                className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[color:var(--accent-2)] resize-none"
              />
              {err && <div className="text-xs text-[color:var(--danger)]">{err}</div>}
              <button
                disabled={busy || !body.trim() || !character.trim()}
                className="self-start inline-flex items-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-1.5 text-xs hover:bg-[color:var(--surface)] disabled:opacity-50 glow-violet"
              >
                <Send size={12} /> <span className="mono">enter debate</span>
              </button>
            </form>
          )}

          <ul className="mt-4 space-y-2 max-h-72 overflow-auto pr-1">
            <AnimatePresence initial={false}>
              {entries.map((e) => (
                <motion.li
                  key={e.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-md thin-border bg-[color:var(--surface-2)] p-3"
                >
                  <div className="mono text-[10px] uppercase tracking-widest text-[color:var(--muted)]">
                    @{e.user.callSign} · as <span className="text-[color:var(--accent-2)]">{e.character}</span>
                  </div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{e.body}</div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}
    </section>
  );
}

function SlangToggleCard({ items }: { items: Slang[] }) {
  const [slangOn, setSlangOn] = useState(false);
  return (
    <section className="rounded-xl thin-border bg-[color:var(--surface)] p-5">
      <div className="flex items-center justify-between">
        <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">
          {"// slang_toggle"}
        </h2>
        <button
          onClick={() => setSlangOn((s) => !s)}
          className="inline-flex items-center gap-2 mono text-[11px] uppercase tracking-widest"
        >
          <span className={slangOn ? "text-[color:var(--muted)]" : "text-[color:var(--accent)]"}>formal</span>
          {slangOn ? (
            <ToggleRight size={20} className="text-[color:var(--accent-2)]" />
          ) : (
            <ToggleLeft size={20} className="text-[color:var(--accent)]" />
          )}
          <span className={slangOn ? "text-[color:var(--accent-2)]" : "text-[color:var(--muted)]"}>slang</span>
        </button>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 text-sm text-[color:var(--muted)]">No phrases yet.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
          {items.map((s) => (
            <li key={s.id} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
              <div className="text-sm whitespace-pre-wrap">{slangOn ? s.slang : s.formal}</div>
              {s.context && <div className="mt-1 mono text-[10px] text-[color:var(--muted)]">{"// "}{s.context}</div>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
