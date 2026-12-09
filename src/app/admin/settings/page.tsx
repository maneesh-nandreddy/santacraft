import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import type { MessageTemplate, Profile } from "@/types/db";
import { SettingsView } from "./settings-view";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const [settings, templates, invites, profiles] = await Promise.all([
    getSettings(supabase),
    supabase.from("message_templates").select("*").order("kind").order("sort").returns<MessageTemplate[]>(),
    supabase.from("staff_invites").select("id,email,role").order("created_at").returns<{ id: string; email: string; role: string }[]>(),
    supabase.from("profiles").select("id,email,role").returns<Profile[]>(),
  ]);
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsView settings={settings!} templates={templates.data ?? []} invites={invites.data ?? []} team={profiles.data ?? []} />
    </>
  );
}
