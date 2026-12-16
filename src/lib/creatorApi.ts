import { firebaseAuth } from './firebase';

const apiBase = import.meta.env.VITE_API_URL || '';

export async function creatorApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await firebaseAuth.currentUser?.getIdToken();
  const response = await fetch(`${apiBase}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    let message = 'Creator Hub request failed.';
    try { message = (await response.json()).detail || message; } catch { /* Keep the fallback message. */ }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
