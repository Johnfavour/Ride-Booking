import { AuthError } from '@/lib/authError';
import { hashPassword, randomSalt, verifyPassword } from '@/lib/password';
import type { Role, StoredUser } from '@/types/auth';
import { readGlobal, removeGlobal, wait, writeGlobal } from './storage';

export const USERS_KEY = 'ridein:auth:users:v1';
export const SESSION_KEY = 'ridein:auth:session:v1';

export interface NewAccount {
  name: string;
  email: string;
  phone: string;
  role: Role;
  password: string;
}

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

const users = () => readGlobal<StoredUser[]>(USERS_KEY, []);

// Used to do the same amount of work when an email is unknown, so timing doesn't reveal which emails exist.
const DUMMY_SALT = 'AAAAAAAAAAAAAAAAAAAAAA==';
const DUMMY_HASH = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

/**
 * Mock auth API. Accounts and the session live in this browser only, so this is a demo of the
 * sign-up and sign-in experience, not real security. A real backend would replace this file.
 */
export const authApi = {
  users,

  async register(input: NewAccount): Promise<StoredUser> {
    const email = normaliseEmail(input.email);
    if (users().some((u) => u.email === email)) throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists.');

    const salt = randomSalt();
    const user: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      role: input.role,
      salt,
      hash: await hashPassword(input.password, salt),
      createdAt: new Date().toISOString(),
    };

    // Check again: another tab may have taken the email while the password was being hashed.
    if (users().some((u) => u.email === email)) throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists.');
    writeGlobal(USERS_KEY, [...users(), user]); // persist first, then simulate network latency
    await wait(400);
    return user;
  },

  async login(emailInput: string, password: string): Promise<StoredUser> {
    const email = normaliseEmail(emailInput);
    const user = users().find((u) => u.email === email);
    const ok = await verifyPassword(password, user?.salt ?? DUMMY_SALT, user?.hash ?? DUMMY_HASH);
    await wait(300);
    // One message for "no such account" and "wrong password", so it can't be used to discover who has an account.
    if (!user || !ok) throw new AuthError('INVALID_CREDENTIALS', 'Incorrect email or password.');
    return user;
  },

  getSession: () => readGlobal<{ userId: string } | null>(SESSION_KEY, null),
  setSession: (userId: string) => writeGlobal(SESSION_KEY, { userId }),
  clearSession: () => removeGlobal(SESSION_KEY),
};