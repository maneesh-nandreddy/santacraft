"use client";
import { useState } from "react";
import { Copy, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/field";
import { SectionCard } from "@/components/section-card";
import { useAction } from "@/components/use-action";
import { buildGiftNote, type NoteInput } from "@/lib/notes";
import { saveGiftNote } from "@/actions/orders";
import type { MessageTemplate } from "@/types/db";

export function GiftNote({ orderId, note, templates, input }: { orderId: string; note: string | null; templates: MessageTemplate[]; input: NoteInput }) {
  const { pending, run } = useAction();
  const [text, setText] = useState(note ?? "");
  const [tid, setTid] = useState(templates[0]?.id ?? "");
  const generate = () => {
    const t = templates.find((x) => x.id === tid) ?? templates[0];
    if (t) setText(buildGiftNote(t.body, input));
  };
  return (
    <SectionCard title="Gift note (for the buyer to sign)">
      <div className="mb-2 flex gap-2">
        <NativeSelect aria-label="Note style" value={tid} onChange={(e) => setTid(e.target.value)}>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </NativeSelect>
        <Button type="button" variant="outline" onClick={generate}><Wand2 /> Draft</Button>
      </div>
      <Textarea aria-label="Gift note" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Press Draft to generate a note from the colleague's details" />
      <div className="mt-2 flex gap-2">
        <Button disabled={pending} onClick={() => run(() => saveGiftNote(orderId, text), { success: "Note saved" })}>Save note</Button>
        <Button variant="ghost" onClick={async () => { await navigator.clipboard.writeText(text); toast.success("Copied"); }}><Copy /> Copy</Button>
      </div>
    </SectionCard>
  );
}
