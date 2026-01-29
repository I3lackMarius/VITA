const API_BASE = process.env.API_BASE_URL || 'http://localhost:3001';

type FetchOptions = {
  revalidate?: number;
};

export async function fetchDashboard<T>(path: string, options?: FetchOptions) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      cache: 'no-store',
      next: { revalidate: options?.revalidate ?? 0 }
    });

    if (!res.ok) {
      return null;
    }

    return (await res.json()) as T;
  } catch {
    return null;
  }
}