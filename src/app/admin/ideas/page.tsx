import { requireStaff } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import type { Idea } from "@/types/db";
import { IdeasView } from "./ideas-view";

export const metadata = { title: "Ideas" };

export default async function IdeasPage() {
  const { supabase } = await requireStaff();
  const { data } = await supabase.from("ideas").select("*").is("deleted_at", null).order("pinned", { ascending: false }).order("created_at", { ascending: false }).returns<Idea[]>();
  return (<><PageHeader title="Ideas notebook" /><IdeasView ideas={data ?? []} /></>);
}
