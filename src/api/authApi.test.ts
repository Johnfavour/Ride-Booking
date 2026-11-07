import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi, USERS_KEY, SESSION_KEY } from './authApi';

vi.mock('./storage', async (original) => ({ ...(await original<typeof import('./storage')>()), wait: () => Promise.resolve() }));

const memory = new Map<string, string>();
vi.stubGlobal('window', {});
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});

const ada = { name: 'Ada Obi', email: 'ada@example.com', phone: '+234 801 234 5678', role: 'rider' as const, password: 'secret-pass-1' };

beforeEach(() => memory.clear());

describe('register', () => {
  it('creates an account without keeping the password', async () => {
    const user = await authApi.register(ada);
    expect(user).toMatchObject({ name: 'Ada Obi', email: 'ada@example.com', role: 'rider' });
    const raw = memory.get(USERS_KEY)!;
    expect(raw).not.toContain('secret-pass-1');
    expect(JSON.parse(raw)[0].hash).toBeTruthy();
    expect(JSON.parse(raw)[0].salt).toBeTruthy();
  });

  it('treats emails as case-insensitive and ignores stray spaces', async () => {
    await authApi.register(ada);
    await expect(authApi.register({ ...ada, email: '  ADA@Example.com ' })).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
    expect(authApi.users()).toHaveLength(1);
  });

  it('allows different emails, and stores the email normalised', async () => {
    await authApi.register(ada);
    await authApi.register({ ...ada, email: 'Bola@Example.com', role: 'driver' });
    expect(authApi.users().map((u) => u.email)).toEqual(['ada@example.com', 'bola@example.com']);
  });

  it('gives accounts with the same password different hashes', async () => {
    await authApi.register(ada);
    await authApi.register({ ...ada, email: 'other@example.com' });
    const [a, b] = authApi.users();
    expect(a.hash).not.toBe(b.hash);
  });
});

describe('login', () => {
  beforeEach(async () => { await authApi.register(ada); });

  it('accepts the right password, whatever the email’s case', async () => {
    expect((await authApi.login('ADA@example.com', 'secret-pass-1')).email).toBe('ada@example.com');
  });

  it('rejects a wrong password', async () => {
    await expect(authApi.login('ada@example.com', 'wrong-pass-1')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('gives the same message for an unknown email as for a wrong password', async () => {
    const wrong = await authApi.login('ada@example.com', 'nope-nope-1').catch((e) => e);
    const unknown = await authApi.login('nobody@example.com', 'nope-nope-1').catch((e) => e);
    expect(unknown.message).toBe(wrong.message);
    expect(unknown.code).toBe(wrong.code);
  });
});

describe('session', () => {
  it('stores, reads and clears the session', () => {
    expect(authApi.getSession()).toBeNull();
    authApi.setSession('u1');
    expect(authApi.getSession()).toEqual({ userId: 'u1' });
    expect(memory.has(SESSION_KEY)).toBe(true);
    authApi.clearSession();
    expect(authApi.getSession()).toBeNull();
  });
});