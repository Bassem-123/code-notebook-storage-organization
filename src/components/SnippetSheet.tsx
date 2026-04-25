import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Copy, Check, Code2, Lightbulb, BookText, Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CodeBlock } from "@/components/CodeBlock";
import { AITutorPanel } from "@/components/AITutorPanel";
import type { Snippet } from "@/lib/store";

type Props = {
  snippet: Snippet | null;
  onClose: () => void;
  onUpdated: (s: Snippet) => void;
};

export function SnippetSheet({ snippet, onClose, onUpdated }: Props) {
  const [copied, setCopied] = useState(false);

  if (!snippet) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy. Select the code manually.");
    }
  };

  return (
    <Sheet open={!!snippet} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl overflow-y-auto scrollbar-thin p-0"
      >
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
          <SheetHeader className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <SheetTitle className="text-base leading-snug">{snippet.title}</SheetTitle>
                <p className="text-sm text-muted-foreground mt-1">{snippet.summary}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <Badge variant="secondary" className="gap-1 font-mono text-[10px]">
                    <Code2 className="h-3 w-3" /> {snippet.language}
                  </Badge>
                  {snippet.tags.map((t) => (
                    <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                  ))}
                </div>
              </div>
              <Button onClick={copy} size="sm" variant="outline" className="gap-1.5 shrink-0">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy code"}
              </Button>
            </div>
          </SheetHeader>
        </div>

        <div className="p-5 space-y-5">
          <CodeBlock code={snippet.code} language={snippet.language} />

          {snippet.notes && (
            <div className="rounded-lg border bg-accent/30 p-3 text-sm">
              <div className="text-xs font-medium text-accent-foreground mb-1">Author notes</div>
              <p className="text-muted-foreground whitespace-pre-wrap">{snippet.notes}</p>
            </div>
          )}

          <Tabs defaultValue="breakdown">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="breakdown" className="gap-1.5"><BookText className="h-3.5 w-3.5" />Breakdown</TabsTrigger>
              <TabsTrigger value="useCases" className="gap-1.5"><Lightbulb className="h-3.5 w-3.5" />Uses</TabsTrigger>
              <TabsTrigger value="example" className="gap-1.5"><Code2 className="h-3.5 w-3.5" />Example</TabsTrigger>
              <TabsTrigger value="tutor" className="gap-1.5"><Sparkles className="h-3.5 w-3.5" />Tutor</TabsTrigger>
            </TabsList>

            <TabsContent value="breakdown" className="mt-4">
              <div className="prose prose-sm dark:prose-invert max-w-none prose-pre:bg-[hsl(var(--code-bg))] prose-pre:border">
                <ReactMarkdown>{snippet.breakdown || "_No breakdown yet._"}</ReactMarkdown>
              </div>
            </TabsContent>

            <TabsContent value="useCases" className="mt-4">
              {snippet.useCases.length === 0 ? (
                <p className="text-sm text-muted-foreground">No use cases.</p>
              ) : (
                <ul className="space-y-2">
                  {snippet.useCases.map((u, i) => (
                    <li key={i} className="flex gap-2 text-sm">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{u}</span>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="example" className="mt-4">
              <div className="prose prose-sm dark:prose-invert max-w-none prose-pre:bg-[hsl(var(--code-bg))] prose-pre:border">
                <ReactMarkdown>{snippet.example || "_No example yet._"}</ReactMarkdown>
              </div>
            </TabsContent>

            <TabsContent value="tutor" className="mt-4">
              <AITutorPanel snippet={snippet} onUpdated={onUpdated} />
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
