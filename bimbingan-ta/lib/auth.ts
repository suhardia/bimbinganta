import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

/** Ambil pengguna yang login beserta profilnya; arahkan ke login bila belum. */
export async function requireProfile(role?: Role) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile) redirect("/login");
  if (role && profile.role !== role) redirect(profile.role === "dosen" ? "/dosen" : "/mahasiswa");
  return { supabase, profile };
}
