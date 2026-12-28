import { redirect } from "next/navigation";
import { listBab } from "@/lib/panduan";

export default function PanduanIndex() {
  redirect(`/panduan/${listBab()[0].slug}`);
}
