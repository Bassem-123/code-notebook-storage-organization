import { useState } from "react";
import { Sparkles, Loader2, Lightbulb, AlertTriangle, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { store, type Snippet } from "@/lib/store";

type Props = {
  snippet: Snippet;
  onUpdated: (s: Snippet) => void;
};

export function AITutorPanel({ snippet, onUpdated }: Props) {
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("tutor-snippet", {
        body: { code: snippet.code, language: snippet.language },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const tutor = {
        tips: Array.isArray(data.tips) ? data.tips : [],
        pitfalls: Array.isArray(data.pitfalls) ? data.pitfalls : [],
        learn: Array.isArray(data.learn) ? data.learn : [],
      };
      store.updateSnippet(snippet.id, { tutor });
      onUpdated({ ...snippet, tutor });
    } catch (e: any) {
      const msg = e?.message || "Failed to load tutor";
      if (msg.includes("Rate")) toast.error("Rate limit reached. Try again shortly.");
      else if (msg.includes("credits")) toast.error("AI credits exhausted.");
      else toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const t = snippet.tutor;

  if (!t) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12 px-4">
        <div className="h-12 w-12 rounded-full gradient-primary flex items-center justify-center text-white shadow-glow mb-4">
          <GraduationCap className="h-6 w-6" />
        </div>
        <h3 className="font-semibold">AI Tutor</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
          Get optimization tips, common pitfalls, and concepts to learn next — tailored to this snippet.
        </p>
        <Button className="mt-4 gap-1.5" onClick={generate} disabled={loading}>
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {loading ? "Thinking…" : "Generate tutor"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-primary" /> AI Tutor
        </h3>
        <Button variant="ghost" size="sm" onClick={generate} disabled={loading} className="gap-1.5 text-xs">
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
          Regenerate
        </Button>
      </div>

      <Section icon={<Lightbulb className="h-4 w-4 text-primary" />} title="Optimization tips" items={t.tips} />
      <Section icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} title="Common pitfalls" items={t.pitfalls} />
      <Section icon={<GraduationCap className="h-4 w-4 text-primary" />} title="Learn next" items={t.learn} />
    </div>
  );
}

function Section({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-medium mb-2">{icon}{title}</div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="text-sm text-muted-foreground pl-4 relative leading-relaxed">
            <span className="absolute left-0 top-2 h-1 w-1 rounded-full bg-primary/60" />
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}
