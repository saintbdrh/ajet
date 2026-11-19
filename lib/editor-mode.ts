// The cookie that switches the on-site editor on.
//
// It is only a display switch: every save still goes through /api/admin/* and its requireAdmin()
// check. The layout verifies the admin session again before rendering the editor, so a forged
// cookie shows nothing.
export const EDIT_MODE_COOKIE = "ajet_edit";
export const EDIT_MODE_MAX_AGE_SECONDS = 60 * 60 * 8;

/** Only local paths: the edit-mode route redirects here, so reject protocol-relative and absolute URLs. */
export function editModeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/mn";
  return value;
}
