export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** True only when real Supabase values are present (not empty, not the .env.example placeholders). */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!url || !key) return false;
  if (/YOUR-PROJECT|your-anon|your-project/i.test(url + key)) return false;
  try { return new URL(url).protocol.startsWith("http"); } catch { return false; }
}
