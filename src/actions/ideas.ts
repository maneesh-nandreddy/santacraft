"use server";
import { z } from "zod";
import { IDEA_STATUSES } from "@/lib/constants";
import { ideaSchema } from "@/schemas";
import { asStaff, dbErr, done, fail, parse, type Result } from "./_util";

const uuid = z.string().uuid();
const toTags = (s?: string) => [...new Set((s ?? "").split(",").map((t) => t.trim().toLowerCase().replace(/^#/, "")).filter(Boolean))].slice(0, 10);

/** One-tap capture: just a title. */
export async function quickAddIdea(title: string): Promise<Result> {
  const t = z.string().trim().min(1).max(150).safeParse(title);
  if (!t.success) return fail("Write something first");
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("ideas").insert({ title: t.data })).error) ?? done());
}

export async function saveIdea(id: string, raw: unknown): Promise<Result> {
  const p = parse(ideaSchema, raw);
  if (!p.ok || !uuid.safeParse(id).success) return fail(p.ok ? "Invalid request" : p.error);
  const v = p.data;
  return asStaff("staff", async ({ supabase }) =>
    dbErr((await supabase.from("ideas").update({ title: v.title, details: v.details || null, tags: toTags(v.tags), status: v.status, pinned: v.pinned }).eq("id", id)).error) ?? done());
}

export async function patchIdea(id: string, patch: { pinned?: boolean; status?: string }): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  const clean: Record<string, unknown> = {};
  if (typeof patch.pinned === "boolean") clean.pinned = patch.pinned;
  if (patch.status && (IDEA_STATUSES as readonly string[]).includes(patch.status)) clean.status = patch.status;
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("ideas").update(clean).eq("id", id)).error) ?? done());
}

export async function deleteIdea(id: string): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("ideas").update({ deleted_at: new Date().toISOString() }).eq("id", id)).error) ?? done());
}
