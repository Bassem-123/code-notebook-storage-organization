import { useRef, useState } from "react";
import { Upload, FileText, Sparkles, Code2, FileStack, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { extractCodeBlocks, langFromFilename } from "@/lib/parseMixed";
import { store, type Notebook, type Snippet } from "@/lib/store";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notebooks: Notebook[];
  activeNotebookId: string | null;
  onCreated: (snippets: Snippet[]) => void;
};

type Pending = { code: string; notes?: string; languageHint?: string; sourceName?: string };

export function AddSnippetDialog({ open, onOpenChange, notebooks, activeNotebookId, onCreated }: Props) {
  const [tab, setTab] = useState<"paste" | "upload" | "mixed">("paste");
  const [pasteCode, setPasteCode] = useState("");
  const [mixedText, setMixedText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [targetNotebook, setTargetNotebook] = useState<string>(activeNotebookId ?? "__new__");
  const [newNotebookTitle, setNewNotebookTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const fileInput = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPasteCode(""); setMixedText(""); setFiles([]); setBusy(false);
    setProgress({ done: 0, total: 0 }); setNewNotebookTitle("");
  };

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles(Array.from(list));
  };

  const resolveNotebookId = (): string | null => {
    if (targetNotebook === "__new__") {
      const title = newNotebookTitle.trim() || "My snippets";
      const existing = notebooks.find((n) => n.title.toLowerCase() === title.toLowerCase());
      if (existing) return existing.id;
      return store.createNotebook(title).id;
    }
    return targetNotebook;
  };

  const collectPending = async (): Promise<Pending[]> => {
    if (tab === "paste") {
      const code = pasteCode.trim();
      return code ? [{ code }] : [];
    }
    if (tab === "mixed") {
      return extractCodeBlocks(mixedText).map((b) => ({
        code: b.code, notes: b.notes, languageHint: b.language,
      }));
    }
    // upload
    const out: Pending[] = [];
    for (const f of files) {
      const text = await f.text();
      if (!text.trim()) continue;
      out.push({ code: text, languageHint: langFromFilename(f.name), sourceName: f.name });
    }
    return out;
  };

  const submit = async () => {
    const pending = await collectPending();
    if (pending.length === 0) {
      toast.error("Nothing to parse — add some code first.");
      return;
    }
    const notebookId = resolveNotebookId();
    if (!notebookId) { toast.error("Pick or create a notebook."); return; }

    setBusy(true);
    setProgress({ done: 0, total: pending.length });
    const created: Snippet[] = [];

    for (let i = 0; i < pending.length; i++) {
      const p = pending[i];
      try {
        const { data, error } = await supabase.functions.invoke("parse-snippet", {
          body: { code: p.code, notes: p.notes, languageHint: p.languageHint },
        });
        if (error) throw error;
        if ((data as any)?.error) throw new Error((data as any).error);

        const snip = store.createSnippet({
          notebookId,
          title: data.title || p.sourceName || "Untitled snippet",
          language: (data.language || p.languageHint || "text").toLowerCase(),
          code: p.code,
          notes: p.notes,
          tags: Array.isArray(data.tags) ? data.tags.slice(0, 6) : [],
          summary: data.summary || "",
          breakdown: data.breakdown || "",
          useCases: Array.isArray(data.useCases) ? data.useCases : [],
          example: data.example || "",
        });
        created.push(snip);
      } catch (e: any) {
        const msg = e?.message || "Failed to parse snippet";
        if (msg.includes("Rate")) toast.error("Rate limit reached. Slow down a bit.");
        else if (msg.includes("credits")) toast.error("AI credits exhausted. Add credits to continue.");
        else toast.error(msg);
      }
      setProgress({ done: i + 1, total: pending.length });
    }

    setBusy(false);
    if (created.length) {
      toast.success(`Added ${created.length} snippet${created.length > 1 ? "s" : ""}.`);
      onCreated(created);
      onOpenChange(false);
      reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Add snippet with Smart Parsing
          </DialogTitle>
          <DialogDescription>
            AI will detect the language and generate a breakdown, use cases, and an example.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="paste"><Code2 className="h-3.5 w-3.5 mr-1.5" /> Paste code</TabsTrigger>
            <TabsTrigger value="upload"><Upload className="h-3.5 w-3.5 mr-1.5" /> Upload files</TabsTrigger>
            <TabsTrigger value="mixed"><FileStack className="h-3.5 w-3.5 mr-1.5" /> Mixed text</TabsTrigger>
          </TabsList>

          <TabsContent value="paste" className="mt-3">
            <Textarea
              value={pasteCode}
              onChange={(e) => setPasteCode(e.target.value)}
              placeholder="// paste raw code here…"
              className="font-mono text-xs min-h-[220px]"
            />
          </TabsContent>

          <TabsContent value="upload" className="mt-3">
            <div
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
              className="cursor-pointer rounded-lg border-2 border-dashed border-border p-8 text-center hover:border-primary/50 hover:bg-accent/30 transition-colors"
            >
              <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm">
                <span className="font-medium text-foreground">Click to upload</span> or drag files
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                .txt, .js, .ts, .py, .go, .rs, .java, .sql, .sh, .json, .yml, .html, .css, .md, …
              </p>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept=".txt,.js,.jsx,.ts,.tsx,.py,.rb,.go,.rs,.java,.cs,.cpp,.c,.php,.swift,.kt,.sql,.sh,.json,.yml,.yaml,.html,.css,.md"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
            {files.length > 0 && (
              <ul className="mt-3 space-y-1 max-h-32 overflow-auto scrollbar-thin">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FileText className="h-3.5 w-3.5" /> {f.name}
                    <span className="ml-auto">{(f.size / 1024).toFixed(1)} KB</span>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="mixed" className="mt-3">
            <Textarea
              value={mixedText}
              onChange={(e) => setMixedText(e.target.value)}
              placeholder={"Paste an article or notes containing code blocks…\n\nE.g.\nHere's how to debounce a function:\n\n```js\nconst debounce = (fn, ms) => { /* … */ }\n```\n\nUse it like:\n```js\nwindow.addEventListener('resize', debounce(handler, 200));\n```"}
              className="font-mono text-xs min-h-[220px]"
            />
            <p className="text-[11px] text-muted-foreground mt-2">
              Each fenced ``` block becomes its own snippet. Surrounding text is saved as notes.
            </p>
          </TabsContent>
        </Tabs>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Save to notebook</label>
            <Select value={targetNotebook} onValueChange={setTargetNotebook}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__new__">+ New notebook…</SelectItem>
                {notebooks.map((n) => <SelectItem key={n.id} value={n.id}>{n.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {targetNotebook === "__new__" && (
            <div>
              <label className="text-xs font-medium text-muted-foreground">New notebook title</label>
              <input
                value={newNotebookTitle}
                onChange={(e) => setNewNotebookTitle(e.target.value)}
                placeholder="My snippets"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-muted-foreground">
            {busy ? `Parsing ${progress.done}/${progress.total}…` : "Smart Parsing powered by AI"}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
            <Button onClick={submit} disabled={busy} className="gap-1.5">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {busy ? "Parsing" : "Parse & Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
