import { requireProfile } from "@/lib/auth";
import ProfileForm from "@/components/ProfileForm";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Profil | Bimbingan TA" };

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const { supabase, profile } = await requireProfile();
  const { data: lecturers } = await supabase.from("profiles").select("*").eq("role", "dosen").order("full_name");
  const baru = (await searchParams).baru;
  return (
    <>
      {baru && profile.role === "mahasiswa" && !profile.supervisor_id && (
        <div className="alert ok">Email terkonfirmasi. Pilih dosen pembimbing agar dapat mengirim naskah.</div>
      )}
      <ProfileForm profile={profile} lecturers={(lecturers ?? []) as Profile[]} />
    </>
  );
}
