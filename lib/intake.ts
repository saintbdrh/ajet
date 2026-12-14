// What every public form route (quote, inquiry, shop order, careers) does with an anonymous request before trusting it:
// read the body without letting it grow past a limit, then check Cloudflare Turnstile. Rate limits are lib/rate-limit.ts.

/**
 * The request body, read up to `maxBytes`. null when it is larger, whatever Content-Length claims: a chunked body has
 * no Content-Length at all, so the bytes are counted while they arrive and reading stops at the limit.
 */
export async function readBody(request: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return null;
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/** A JSON body of at most `maxBytes`: "too_large" or "bad_json" instead of throwing. */
export async function readJson(request: Request, maxBytes: number): Promise<{ value: unknown } | { error: "too_large" | "bad_json" }> {
  const body = await readBody(request, maxBytes);
  if (!body) return { error: "too_large" };
  try {
    return { value: JSON.parse(new TextDecoder().decode(body)) };
  } catch {
    return { error: "bad_json" };
  }
}

/**
 * Cloudflare Turnstile, the one check every public form uses.
 *
 * true  = passed (or no secret in development, so local forms work without it)
 * false = failed, missing token, solved on another host, or the check could not be reached
 * null  = production without a secret: the caller must refuse, because a form with no protection would be open to spam
 *
 * `hostname` is the host the request came to; in production a token solved on any other site is refused.
 */
export async function verifyTurnstile(token: string | undefined, ip: string, secret: string | undefined, hostname: string): Promise<boolean | null> {
  if (!secret) return process.env.NODE_ENV === "production" ? null : true;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    const result = (await response.json()) as { success?: boolean; hostname?: string };
    // Cloudflare's test keys answer with hostname "example.com", so the host is only enforced in production.
    return result.success === true && (result.hostname === hostname || process.env.NODE_ENV !== "production");
  } catch {
    return false;
  }
}
