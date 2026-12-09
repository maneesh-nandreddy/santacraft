import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile } from "@/types/db";

export async function getSession() {
  if (!isSupabaseConfigured()) redirect("/setup");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, profile: null as Profile | null };
  const { data: profile } = await supabase.from("profiles").select("id,email,role").eq("id", data.user.id).maybeSingle();
  return { supabase, user: data.user, profile: (profile as Profile | null) ?? null };
}

/** For pages: redirects to /login or /no-access. */
export async function requireStaff() {
  const s = await getSession();
  if (!s.user) redirect("/login");
  if (!s.profile) redirect("/no-access");
  return { supabase: s.supabase, user: s.user, profile: s.profile };
}
export async function requireAdmin() {
  const s = await requireStaff();
  if (s.profile.role !== "admin") redirect("/admin/orders");
  return s;
}
