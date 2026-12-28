type Mail = { to: string; subject: string; text: string };

/**
 * Mengirim email melalui Resend (https://resend.com).
 * Tanpa RESEND_API_KEY, email hanya dicatat di log agar aplikasi tetap jalan saat uji coba.
 */
export async function sendEmail({ to, subject, text }: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Bimbingan TA <onboarding@resend.dev>";
  if (!key) {
    console.log(`[email belum dikonfigurasi] ke=${to} subjek=${subject}`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text }),
  });
  if (!res.ok) console.error("Gagal kirim email", res.status, await res.text());
  return res.ok;
}

export function appUrl(path = ""): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return base.replace(/\/$/, "") + path;
}
