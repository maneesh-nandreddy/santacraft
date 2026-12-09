"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

type R = { ok: true } | { ok: false; error: string };

/** Run a server action with a pending flag, toast and router refresh. */
export function useAction() {
  const [pending, start] = useTransition();
  const router = useRouter();
  function run<T extends R>(fn: () => Promise<T>, opts?: { success?: string; onDone?: (r: Extract<T, { ok: true }>) => void }) {
    start(async () => {
      const r = await fn();
      if (r.ok) {
        if (opts?.success) toast.success(opts.success);
        opts?.onDone?.(r as Extract<T, { ok: true }>);
        router.refresh();
      } else toast.error(r.error);
    });
  }
  return { pending, run };
}
