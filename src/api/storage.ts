// /** Tiny localStorage helpers shared by the mock API modules. Client-side only. */
// export const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));

// export function read<T>(key: string, fallback: T): T {
//   if (typeof window === 'undefined') return fallback;
//   try {
//     const raw = localStorage.getItem(key);
//     return raw ? (JSON.parse(raw) as T) : fallback;
//   } catch {
//     return fallback;
//   }
// }

// export const write = <T,>(key: string, value: T) => localStorage.setItem(key, JSON.stringify(value));
// export const remove = (key: string) => localStorage.removeItem(key);


/** Tiny localStorage helpers shared by the mock API modules. Client-side only. */
export const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));

/**
 * Personal data (rides, profile, trips) is stored per account: the signed-in account's id is
 * appended to every key. With no one signed in the keys are plain, which is how the tests run.
 */
let scope = '';
export const setStorageScope = (id: string) => { scope = id; };
export const getStorageScope = () => scope;
const scoped = (key: string) => (scope ? `${key}:${scope}` : key);

function readKey<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** The signed-in account's own data. */
export const read = <T>(key: string, fallback: T): T => readKey(scoped(key), fallback);
export const write = <T>(key: string, value: T) => localStorage.setItem(scoped(key), JSON.stringify(value));
export const remove = (key: string) => localStorage.removeItem(scoped(key));

/** Data shared by everyone in this browser: the account list, the session, the admin console. */
export const readGlobal = <T>(key: string, fallback: T): T => readKey(key, fallback);
export const writeGlobal = <T>(key: string, value: T) => localStorage.setItem(key, JSON.stringify(value));
export const removeGlobal = (key: string) => localStorage.removeItem(key);