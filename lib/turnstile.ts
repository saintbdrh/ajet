// Cloudflare Turnstile check shared by the public forms (flight requests, shop orders).
//
// true  = passed (or no secret in development, so local forms work without it)
// false = failed, missing token, or the check could not be reached
// null  = production without a secret: the caller must refuse, because a form with no protection would be open to spam

export async function verifyTurnstile(token: string | undefined, ip: string, secret?: string): Promise<boolean | null> {
  if (!secret) return process.env.NODE_ENV === "production" ? null : true;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    return ((await response.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}
