import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

export default async function Dasbor() {
  const { profile } = await requireProfile();
  redirect(profile.role === "dosen" ? "/dosen" : "/mahasiswa");
}
