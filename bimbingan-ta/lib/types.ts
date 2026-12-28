export type Role = "mahasiswa" | "dosen";
export type Status = "menunggu_review" | "perlu_revisi" | "revisi_dikirim" | "disetujui";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  nim: string | null;
  role: Role;
  supervisor_id: string | null;
};

export type Submission = {
  id: string;
  student_id: string;
  lecturer_id: string;
  parent_id: string | null;
  version: number;
  stage: string;
  section: string;
  file_path: string | null;
  doc_url: string | null;
  changes: string | null;
  questions: string[];
  next_target: string | null;
  ai_usage: string | null;
  status: Status;
  submitted_at: string;
  review_due: string | null;
  reviewed_at: string | null;
  answers: string[];
  review_notes: string | null;
  review_suggestions: string | null;
  review_file_url: string | null;
  revision_due: string | null;
  revised_at: string | null;
};

export const STAGES = ["Seminar Proposal", "Seminar Hasil", "Sidang Tutup", "Naskah Final"] as const;
