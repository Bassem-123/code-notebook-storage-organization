import { useState } from "react";
import { Notebook, Plus, Pencil, Trash2, BookOpen, Layers } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Notebook as NotebookT } from "@/lib/store";

type Props = {
  notebooks: NotebookT[];
  activeId: string | null;
  countByNotebook: Record<string, number>;
  totalCount: number;
  onSelect: (id: string | null) => void;
  onCreate: (title: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
};

export function AppSidebar({
  notebooks, activeId, countByNotebook, totalCount,
  onSelect, onCreate, onRename, onDelete,
}: Props) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [editing, setEditing] = useState<NotebookT | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const submitCreate = () => {
    if (!newTitle.trim()) return;
    onCreate(newTitle.trim());
    setNewTitle("");
    setCreating(false);
  };
  const submitRename = () => {
    if (!editing || !editTitle.trim()) return;
    onRename(editing.id, editTitle.trim());
    setEditing(null);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md gradient-primary text-white shadow-glow">
            <BookOpen className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="font-semibold text-sm">Codex</div>
              <div className="text-[11px] text-muted-foreground">Smart Code Notebook</div>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="scrollbar-thin">
        <SidebarGroup>
          <SidebarGroupLabel>Library</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeId === null}
                  onClick={() => onSelect(null)}
                  tooltip="All snippets"
                >
                  <Layers className="h-4 w-4" />
                  {!collapsed && (
                    <>
                      <span>All snippets</span>
                      <span className="ml-auto text-xs text-muted-foreground">{totalCount}</span>
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center justify-between pr-2">
            <span>Notebooks</span>
            {!collapsed && (
              <button
                onClick={() => setCreating(true)}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="New notebook"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {notebooks.length === 0 && !collapsed && (
                <div className="px-2 py-1 text-xs text-muted-foreground">No notebooks yet.</div>
              )}
              {notebooks.map((nb) => (
                <SidebarMenuItem key={nb.id}>
                  <SidebarMenuButton
                    isActive={activeId === nb.id}
                    onClick={() => onSelect(nb.id)}
                    tooltip={nb.title}
                    className="group/item"
                  >
                    <Notebook className="h-4 w-4" />
                    {!collapsed && (
                      <>
                        <span className="truncate">{nb.title}</span>
                        <span className="ml-auto flex items-center gap-1">
                          <span className="text-xs text-muted-foreground group-hover/item:hidden">
                            {countByNotebook[nb.id] ?? 0}
                          </span>
                          <span className="hidden group-hover/item:flex items-center gap-0.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditing(nb);
                                setEditTitle(nb.title);
                              }}
                              className="p-1 rounded hover:bg-sidebar-accent"
                              aria-label="Rename"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Delete notebook "${nb.title}" and all its snippets?`)) onDelete(nb.id);
                              }}
                              className="p-1 rounded hover:bg-destructive/10 hover:text-destructive"
                              aria-label="Delete"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </span>
                        </span>
                      </>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
            {!collapsed && (
              <div className="px-2 pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-muted-foreground hover:text-foreground"
                  onClick={() => setCreating(true)}
                >
                  <Plus className="h-3.5 w-3.5 mr-2" /> New notebook
                </Button>
              </div>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader><DialogTitle>New notebook</DialogTitle></DialogHeader>
          <Input
            placeholder="e.g. Algorithms, React patterns…"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitCreate()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={submitCreate}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Rename notebook</DialogTitle></DialogHeader>
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitRename()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={submitRename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sidebar>
  );
}
