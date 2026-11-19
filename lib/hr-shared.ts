// Human-resources rules shared by the API, the public Careers page and the admin screen. Pure and dependency-free.

export const applicationStatuses = ["new", "reviewing", "interview", "offer", "hired", "rejected"] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

export const employmentTypes = ["full_time", "part_time", "contract", "internship"] as const;
export type EmploymentType = (typeof employmentTypes)[number];

export const jobStatuses = ["draft", "open", "closed"] as const;
export type JobStatus = (typeof jobStatuses)[number];

/** A CV is one PDF of at most 3 MB. */
export const MAX_CV_BYTES = 3 * 1024 * 1024;

/** The first bytes of a PDF file: "%PDF-". The declared type is not trusted. */
export function looksLikePdf(bytes: Uint8Array): boolean {
  return bytes.length > 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
}

/** A file name that is safe to put in a download header: no path, no control or quote characters, at most 120 characters. */
export function safeFilename(input: string): string {
  const base = input.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f"<>|:*?\\]/g, "").trim().slice(0, 120);
  return cleaned && /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned.replace(/\.+$/, "") || "cv"}.pdf`;
}

/** The posting a visitor may see and apply to: open, and not past its deadline (the deadline day itself is still open). */
export function jobIsOpen(job: { status: string; closesOn: string | null }, today: string): boolean {
  return job.status === "open" && (!job.closesOn || job.closesOn >= today);
}

/** Days from `today` until `date` (both YYYY-MM-DD); negative once it has passed. null for no date. */
export function daysUntil(date: string | null, today: string): number | null {
  if (!date) return null;
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** A licence needs attention when it has expired or runs out within 60 days. */
export function licenceNeedsAttention(expiresOn: string | null, today: string): boolean {
  const days = daysUntil(expiresOn, today);
  return days !== null && days <= 60;
}
