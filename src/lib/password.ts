import { AuthError } from './authError';

const ITERATIONS = 100_000;
const enc = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function subtle(): SubtleCrypto {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    // Browsers only offer the Web Crypto API on https and on localhost.
    throw new AuthError('CRYPTO_UNAVAILABLE', 'Sign-in needs a secure connection (https or localhost).');
  }
  return crypto.subtle;
}

export const randomSalt = () => toBase64(crypto.getRandomValues(new Uint8Array(16)));

/** PBKDF2-SHA256 with a per-account salt. Returns base64. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await subtle().importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: ITERATIONS }, key, 256);
  return toBase64(new Uint8Array(bits));
}

/** Compares without stopping at the first difference. */
function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  return sameString(await hashPassword(password, salt), expectedHash);
}