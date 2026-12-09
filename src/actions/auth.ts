"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";
import { fail, type Result } from "./_util";

export async function sendMagicLink(email: string): Promise<Result> {
  const p = z.string().trim().toLowerCase().email().safeParse(email);
  if (!p.success) return fail("Enter a valid email");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: p.data, options: { emailRedirectTo: `${siteUrl()}/auth/callback` } });
  if (error) return fail(error.message);
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
