import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { EDIT_MODE_COOKIE, EDIT_MODE_MAX_AGE_SECONDS, editModeRedirect } from "@/lib/editor-mode";

export const runtime = "nodejs";

/**
 * Turns the on-site editor on (`/api/edit-mode?to=/mn`) or off (`?on=0`).
 *
 * A plain GET with a redirect keeps the entry point a normal link from the dashboard and the exit
 * a normal link from the toolbar. Nothing changes in the database here; the cookie only tells the
 * layout to render the editor for a verified admin.
 */
export async function GET(request: Request) {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;

  const url = new URL(request.url);
  const on = url.searchParams.get("on") !== "0";
  const response = NextResponse.redirect(new URL(editModeRedirect(url.searchParams.get("to")), url.origin));
  response.cookies.set(EDIT_MODE_COOKIE, on ? "1" : "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: on ? EDIT_MODE_MAX_AGE_SECONDS : 0,
    secure: url.protocol === "https:",
  });
  return response;
}
