import { NextResponse } from "next/server";

/**
 * Wraps an API route handler so an unexpected failure (a database error, a bug) is logged and
 * answered with the same JSON shape every client of this API already reads:
 * `{ ok: false, error, code: "unavailable" }` with status 500, instead of an empty error page.
 *
 * Database calls throw on failure (lib/db.ts), so handlers do not need to check each result.
 */
export function apiRoute<Args extends unknown[]>(
  name: string,
  handler: (request: Request, ...args: Args) => Promise<Response>,
) {
  return async (request: Request, ...args: Args): Promise<Response> => {
    try {
      return await handler(request, ...args);
    } catch (error) {
      console.error(`[api] ${name} failed.`, error);
      return NextResponse.json(
        { ok: false, error: "The server could not complete this request. Please try again.", code: "unavailable" },
        { status: 500, headers: { "Cache-Control": "private, no-store, max-age=0" } },
      );
    }
  };
}
