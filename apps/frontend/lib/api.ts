const API_BASE = process.env.API_BASE_URL || 'http://localhost:3001';

type FetchOptions = {
  revalidate?: number;
};

type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: { message: string } };

export async function fetchDashboard<T>(path: string, options?: FetchOptions) {
  try {
    const apiKey = process.env.API_KEY;
    const res = await fetch(`${API_BASE}${path}`, {
      cache: 'no-store',
      next: { revalidate: options?.revalidate ?? 0 },
      headers: apiKey ? { 'x-api-key': apiKey } : undefined
    });

    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as ApiResponse<T> | T;
    if (payload && typeof payload === 'object' && 'ok' in payload) {
      return (payload as ApiResponse<T>).ok ? (payload as ApiResponse<T>).data : null;
    }
    return payload as T;
  } catch {
    return null;
  }
}
