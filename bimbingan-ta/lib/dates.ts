import type { Status, Submission } from "./types";

const TZ = "Asia/Jayapura";

/** Tanggal hari ini (YYYY-MM-DD) dalam WIT. */
export function todayWIT(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

export function addDays(isoDate: string, n: number): string {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Selisih hari: negatif berarti sudah lewat. */
export function daysUntil(isoDate: string, today = todayWIT()): number {
  return Math.round((Date.parse(isoDate + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
}

export function fmtDate(iso: string | null): string {
  if (!iso) return "–";
  const d = iso.length === 10 ? new Date(iso + "T00:00:00Z") : new Date(iso);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "short", year: "numeric",
    timeZone: iso.length === 10 ? "UTC" : TZ,
  }).format(d);
}

export const STATUS_LABEL: Record<Status, string> = {
  menunggu_review: "Menunggu review",
  perlu_revisi: "Perlu revisi",
  revisi_dikirim: "Revisi dikirim",
  disetujui: "Disetujui",
};

/** Tenggat yang sedang berjalan dan siapa penanggungnya. */
export function activeDeadline(s: Submission): { due: string; who: "dosen" | "mahasiswa" } | null {
  if (s.status === "menunggu_review" && s.review_due) return { due: s.review_due, who: "dosen" };
  if (s.status === "perlu_revisi" && s.revision_due) return { due: s.revision_due, who: "mahasiswa" };
  return null;
}

export function deadlineText(s: Submission): { text: string; tone: "ok" | "warn" | "late" | "none" } {
  const d = activeDeadline(s);
  if (!d) return { text: "–", tone: "none" };
  const n = daysUntil(d.due);
  const label = d.who === "dosen" ? "review" : "revisi";
  if (n < 0) return { text: `Tenggat ${label} lewat ${-n} hari`, tone: "late" };
  if (n === 0) return { text: `Tenggat ${label} hari ini`, tone: "warn" };
  if (n <= 2) return { text: `${n} hari lagi (${fmtDate(d.due)})`, tone: "warn" };
  return { text: `${fmtDate(d.due)}`, tone: "ok" };
}
