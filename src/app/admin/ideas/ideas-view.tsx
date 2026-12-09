"use client";
import { useMemo, useRef, useState } from "react";
import { Pin, PinOff, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { EmptyState } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { IDEA_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { deleteIdea, patchIdea, quickAddIdea, saveIdea } from "@/actions/ideas";
import type { Idea } from "@/types/db";

const STATUS_STYLE: Record<string, string> = { IDEA: "bg-amber-100 text-amber-900", TRYING: "bg-sky-100 text-sky-900", DONE: "bg-green-100 text-green-900", DROPPED: "bg-zinc-200 text-zinc-600" };

export function IdeasView({ ideas }: { ideas: Idea[] }) {
  const { pending, run } = useAction();
  const [title, setTitle] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [tag, setTag] = useState("");
  const [editing, setEditing] = useState<Idea | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const tags = useMemo(() => [...new Set(ideas.flatMap((i) => i.tags))].sort(), [ideas]);
  const shown = ideas.filter((i) => (!status || i.status === status) && (!tag || i.tags.includes(tag)) && (!q || `${i.title} ${i.details ?? ""}`.toLowerCase().includes(q.toLowerCase())));

  function add() {
    const t = title.trim();
    if (!t) return;
    run(() => quickAddIdea(t), { success: "Idea saved", onDone: () => { setTitle(""); input.current?.focus(); } });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-2">
        <Input ref={input} aria-label="Quick idea" autoFocus placeholder="Jot down an idea… (Enter to save)" value={title} onChange={(e) => setTitle(e.target.value)} className="h-11 text-base" maxLength={150} />
        <Button type="submit" size="lg" className="h-11" disabled={pending || !title.trim()}><Plus /> Add</Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-40 flex-1"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input aria-label="Search ideas" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 pl-8" /></div>
        <NativeSelect aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-32"><option value="">All status</option>{IDEA_STATUSES.map((s) => <option key={s}>{s}</option>)}</NativeSelect>
        {tags.length > 0 && <NativeSelect aria-label="Tag" value={tag} onChange={(e) => setTag(e.target.value)} className="w-32"><option value="">All tags</option>{tags.map((t) => <option key={t}>{t}</option>)}</NativeSelect>}
      </div>

      {ideas.length === 0 ? <EmptyState title="Your notebook is empty" hint="Type above and press Enter. Takes 2 seconds." /> : shown.length === 0 ? <EmptyState title="No ideas match" /> : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {shown.map((i) => (
            <li key={i.id} className={cn("rounded-xl border bg-card p-3", i.pinned && "border-amber-300 bg-amber-50/60")}>
              <div className="flex items-start justify-between gap-2">
                <button className="min-w-0 text-left" onClick={() => setEditing(i)}>
                  <p className={cn("font-medium", i.status === "DROPPED" && "text-muted-foreground line-through")}>{i.title}</p>
                  {i.details && <p className="line-clamp-2 text-sm text-muted-foreground">{i.details}</p>}
                </button>
                <Button size="icon-sm" variant="ghost" aria-label={i.pinned ? "Unpin" : "Pin"} onClick={() => run(() => patchIdea(i.id, { pinned: !i.pinned }))}>{i.pinned ? <PinOff /> : <Pin />}</Button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <select aria-label="Idea status" value={i.status} onChange={(e) => run(() => patchIdea(i.id, { status: e.target.value }))} className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLE[i.status])}>{IDEA_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                {i.tags.map((t) => <button key={t} onClick={() => setTag(t)} className="rounded-full bg-muted px-2 py-0.5 text-xs">#{t}</button>)}
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <IdeaDialog key={editing.id} idea={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function IdeaDialog({ idea, onClose }: { idea: Idea; onClose: () => void }) {
  const { pending, run } = useAction();
  const [f, setF] = useState({ title: idea.title, details: idea.details ?? "", tags: idea.tags.join(", "), status: idea.status, pinned: idea.pinned });
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title="Edit idea">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => saveIdea(idea.id, f), { success: "Saved", onDone: onClose }); }}>
        <Field label="Title" htmlFor="idea-t"><Input id="idea-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Details" htmlFor="idea-d"><Textarea id="idea-d" rows={4} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></Field>
        <Field label="Tags (comma separated)" htmlFor="idea-g"><Input id="idea-g" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="packaging, pricing" /></Field>
        <Field label="Status" htmlFor="idea-s"><NativeSelect id="idea-s" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{IDEA_STATUSES.map((s) => <option key={s}>{s}</option>)}</NativeSelect></Field>
        <div className="flex items-center justify-between">
          <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => { if (confirm("Delete this idea?")) run(() => deleteIdea(idea.id), { success: "Deleted", onDone: onClose }); }}><Trash2 /> Delete</Button>
          <SubmitButton pending={pending}>Save</SubmitButton>
        </div>
      </form>
    </FormDialog>
  );
}
