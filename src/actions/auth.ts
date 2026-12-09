"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import { fail, type Result } from "./_util";

export async function sendMagicLink(email: string): Promise<Result> {
  const p = z.string().trim().toLowerCase().email().safeParse(email);
  if (!p.success) return fail("Enter a valid email");
  if (!isSupabaseConfigured()) return fail("Supabase is not configured yet. See the README.");
  const supabase = await createClient();
  try {
    const { error } = await supabase.auth.signInWithOtp({ email: p.data, options: { emailRedirectTo: `${siteUrl()}/auth/callback` } });
    if (error) return fail(error.message);
    return { ok: true };
  } catch {
    return fail("Can't reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL in .env.local, make sure the project isn't paused, then restart npm run dev.");
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
