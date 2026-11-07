import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthError } from './authError';
import { hashPassword, randomSalt, verifyPassword } from './password';

afterEach(() => vi.unstubAllGlobals());

describe('password hashing', () => {
  it('produces a stable hash for the same password and salt', async () => {
    const salt = randomSalt();
    expect(await hashPassword('correct horse 9', salt)).toBe(await hashPassword('correct horse 9', salt));
  });

  it('never stores the password itself', async () => {
    const hash = await hashPassword('correct horse 9', randomSalt());
    expect(hash).not.toContain('correct');
    expect(hash).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  it('gives different hashes for different salts, so equal passwords do not look equal', async () => {
    const a = await hashPassword('same-password-1', randomSalt());
    const b = await hashPassword('same-password-1', randomSalt());
    expect(a).not.toBe(b);
  });

  it('gives different hashes for different passwords', async () => {
    const salt = randomSalt();
    expect(await hashPassword('password-one-1', salt)).not.toBe(await hashPassword('password-two-2', salt));
  });

  it('creates unique random salts', () => {
    expect(new Set(Array.from({ length: 20 }, randomSalt)).size).toBe(20);
  });

  it('verifies the right password and rejects the wrong one', async () => {
    const salt = randomSalt();
    const hash = await hashPassword('right-password-1', salt);
    expect(await verifyPassword('right-password-1', salt, hash)).toBe(true);
    expect(await verifyPassword('Right-password-1', salt, hash)).toBe(false);
    expect(await verifyPassword('', salt, hash)).toBe(false);
  });

  it('copes with unicode passwords', async () => {
    const salt = randomSalt();
    const hash = await hashPassword('pässwörd-₦-1', salt);
    expect(await verifyPassword('pässwörd-₦-1', salt, hash)).toBe(true);
  });

  it('explains clearly when secure crypto is unavailable', async () => {
    // Browsers only provide crypto.subtle on https and localhost.
    vi.stubGlobal('crypto', { getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) });
    await expect(hashPassword('x', 'AAAAAAAAAAAAAAAAAAAAAA==')).rejects.toMatchObject({ code: 'CRYPTO_UNAVAILABLE' });
    await expect(hashPassword('x', 'AAAAAAAAAAAAAAAAAAAAAA==')).rejects.toBeInstanceOf(AuthError);
  });
});