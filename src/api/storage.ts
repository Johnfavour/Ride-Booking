/** Tiny localStorage helpers shared by the mock API modules. Client-side only. */
export const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const write = <T,>(key: string, value: T) => localStorage.setItem(key, JSON.stringify(value));
export const remove = (key: string) => localStorage.removeItem(key);
