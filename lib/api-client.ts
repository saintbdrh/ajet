type ApiResponse = { ok?: boolean; error?: string };

type ApiRequestOptions = {
  cache?: RequestCache;
  fallbackError?: string;
};

export async function apiRequest<T extends object>(
  url: string,
  init?: RequestInit,
  options: ApiRequestOptions = {},
): Promise<T & ApiResponse> {
  const response = await fetch(url, {
    ...init,
    cache: init?.cache ?? options.cache,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const value = await response.json().catch(() => null) as (T & ApiResponse) | null;
  if (!response.ok || !value?.ok) {
    throw new Error(value?.error ?? options.fallbackError ?? "Request failed.");
  }
  return value;
}
