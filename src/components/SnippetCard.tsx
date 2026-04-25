import { Code2, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Snippet } from "@/lib/store";

type Props = {
  snippet: Snippet;
  notebookTitle?: string;
  onOpen: () => void;
  onDelete: () => void;
};

export function SnippetCard({ snippet, notebookTitle, onOpen, onDelete }: Props) {
  const preview = snippet.code.split("\n").slice(0, 4).join("\n");
  return (
    <Card
      onClick={onOpen}
      className="group relative cursor-pointer overflow-hidden border-border/60 bg-card transition-all hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5"
    >
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm leading-snug truncate">{snippet.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{snippet.summary}</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); if (confirm("Delete this snippet?")) onDelete(); }}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 hover:text-destructive"
            aria-label="Delete snippet"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4">
        <div className="rounded-md border bg-[hsl(var(--code-bg))] p-3 max-h-[88px] overflow-hidden font-mono text-[11px] leading-relaxed text-muted-foreground">
          <pre className="whitespace-pre-wrap break-words">{preview}{snippet.code.split("\n").length > 4 ? "\n…" : ""}</pre>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 p-4 pt-3">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <Badge variant="secondary" className="gap-1 font-mono text-[10px]">
            <Code2 className="h-3 w-3" /> {snippet.language || "text"}
          </Badge>
          {snippet.tags.slice(0, 2).map((t) => (
            <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
          ))}
        </div>
        {notebookTitle && (
          <span className="text-[10px] text-muted-foreground truncate max-w-[40%]">{notebookTitle}</span>
        )}
      </div>
    </Card>
  );
}
