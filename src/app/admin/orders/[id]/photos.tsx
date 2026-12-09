"use client";
import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/section-card";
import { useAction } from "@/components/use-action";
import { photoUrl, uploadPhoto } from "@/lib/photos";
import { addOrderPhoto } from "@/actions/orders";

export function Photos({ orderId, paths }: { orderId: string; paths: string[] }) {
  const { run } = useAction();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onPick(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const path = await uploadPhoto(f, `orders/${orderId}`);
      run(() => addOrderPhoto(orderId, path), { success: "Photo added" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <SectionCard title="Finished gift photos" actions={
      <>
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onPick(e.target.files?.[0])} />
        <Button size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Camera />} Add photo</Button>
      </>
    }>
      {paths.length === 0 ? <p className="text-sm text-muted-foreground">No photos yet.</p> : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {paths.map((p) => (
            <a key={p} href={photoUrl(p)} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(p)} alt="Finished gift" className="aspect-square w-full rounded-lg border object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
