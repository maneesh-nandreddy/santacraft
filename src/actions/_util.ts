import "server-only";
import { revalidatePath } from "next/cache";
import type { ZodType } from "zod";
import { getSession } from "@/lib/auth";

export type Result<T = undefined> = ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T })) | { ok: false; error: string };

export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
export const done = <T,>(data?: T) => ({ ok: true as const, data: data as T });

export function firstIssue(err: { issues: { message: string; path: PropertyKey[] }[] }) {
  const i = err.issues[0];
  return i ? (i.path.length ? `${String(i.path[0])}: ${i.message}` : i.message) : "Invalid input";
}

export function parse<T>(schema: ZodType<T>, raw: unknown): { ok: true; data: T } | { ok: false; error: string } {
  const r = schema.safeParse(raw);
  return r.success ? { ok: true, data: r.data } : { ok: false, error: firstIssue(r.error) };
}

/** Runs a mutation as the signed-in staff member (RLS enforced). `role: "admin"` restricts to admins. */
export async function asStaff<T>(
  role: "staff" | "admin",
  fn: (ctx: { supabase: Awaited<ReturnType<typeof getSession>>["supabase"]; userId: string }) => Promise<Result<T>>,
): Promise<Result<T>> {
  try {
    const s = await getSession();
    if (!s.user || !s.profile) return fail("Please sign in again");
    if (role === "admin" && s.profile.role !== "admin") return fail("Admins only");
    const res = await fn({ supabase: s.supabase, userId: s.user.id });
    if (res.ok) revalidatePath("/admin", "layout");
    return res;
  } catch (e) {
    console.error(e);
    return fail(e instanceof Error ? e.message : "Something went wrong");
  }
}

export const dbErr = (e: { message: string } | null) => (e ? fail(e.message) : null);
