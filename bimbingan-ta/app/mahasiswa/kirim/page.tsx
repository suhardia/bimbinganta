import { requireProfile } from "@/lib/auth";
import SubmitForm from "@/components/SubmitForm";
import type { Submission } from "@/lib/types";
import { redirect } from "next/navigation";

export const metadata = { title: "Kirim naskah | Bimbingan TA" };

export default async function KirimPage({ searchParams }: { searchParams: Promise<{ revisi?: string }> }) {
  const { supabase, profile } = await requireProfile("mahasiswa");
  if (!profile.supervisor_id) redirect("/profil");
  const { revisi } = await searchParams;
  let parent: Submission | null = null;
  if (revisi) {
    const { data } = await supabase.from("submissions").select("*").eq("id", revisi).eq("status", "perlu_revisi").single();
    parent = data as Submission | null;
  }
  return <SubmitForm userId={profile.id} parent={parent} />;
}
