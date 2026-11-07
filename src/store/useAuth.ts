import { create } from 'zustand';
import { accountApi } from '@/api/accountApi';
import { authApi } from '@/api/authApi';
import { driverApi } from '@/api/driverApi';
import { setStorageScope } from '@/api/storage';
import { AuthError, type AuthErrorCode } from '@/lib/authError';
import { DEMO_ACCOUNTS } from '@/lib/auth';
import type { Role, SessionUser, StoredUser } from '@/types/auth';

export interface SignUpInput {
  role: Role;
  name: string;
  email: string;
  phone: string;
  password: string;
  /** Drivers only */
  vehicle?: string;
  color?: string;
  plate?: string;
}

export type AuthResult = { ok: true; user: SessionUser } | { ok: false; error: string; code?: AuthErrorCode };

interface AuthState {
  /** False until the saved session has been read (it can only be read in the browser). */
  ready: boolean;
  user: SessionUser | null;
  init: () => void;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInDemo: (role: Role) => Promise<AuthResult>;
  signOut: () => void;
}

const toSession = ({ id, name, email, role }: StoredUser): SessionUser => ({ id, name, email, role });

const failure = (e: unknown): AuthResult =>
  e instanceof AuthError ? { ok: false, error: e.message, code: e.code } : { ok: false, error: 'Something went wrong. Please try again.' };

/** Fills in the new account's profile from what they typed at sign-up, so they don't have to type it twice. */
async function prefillProfile(user: StoredUser, input: SignUpInput) {
  try {
    if (user.role === 'driver') {
      const data = await driverApi.load();
      await driverApi.save({
        ...data,
        profile: {
          ...data.profile, name: user.name, phone: user.phone, email: user.email,
          vehicle: input.vehicle?.trim() ?? '', color: input.color?.trim() ?? '', plate: (input.plate ?? '').trim().toUpperCase(),
        },
      });
    } else {
      const data = await accountApi.load();
      await accountApi.save({ ...data, profile: { ...data.profile, name: user.name, email: user.email, phone: user.phone } });
    }
  } catch {
    // The account exists either way. The profile page lets them fill this in later.
  }
}

export const useAuth = create<AuthState>((set, get) => {
  /** Make `user` the active account: point personal storage at them and remember the session. */
  const start = (user: StoredUser): AuthResult => {
    setStorageScope(user.id);
    authApi.setSession(user.id);
    const session = toSession(user);
    set({ ready: true, user: session });
    return { ok: true, user: session };
  };

  return {
    ready: false,
    user: null,

    init() {
      if (get().ready) return;
      const session = authApi.getSession();
      const found = session ? authApi.users().find((u) => u.id === session.userId) : undefined;
      if (found) setStorageScope(found.id);
      else if (session) authApi.clearSession(); // the account it pointed at no longer exists
      set({ ready: true, user: found ? toSession(found) : null });
    },

    async signUp(input) {
      try {
        const stored = await authApi.register(input);
        setStorageScope(stored.id); // before prefilling, so the profile lands in the new account's own storage
        await prefillProfile(stored, input);
        return start(stored);
      } catch (e) {
        return failure(e);
      }
    },

    async signIn(email, password) {
      try {
        return start(await authApi.login(email, password));
      } catch (e) {
        return failure(e);
      }
    },

    async signInDemo(role) {
      const demo = DEMO_ACCOUNTS[role];
      if (authApi.users().some((u) => u.email === demo.email)) return get().signIn(demo.email, demo.password);
      return get().signUp({ ...demo, role });
    },

    /** Ends the session, then reloads the home page so nothing from the account stays in memory. */
    // signOut() {
    //   authApi.clearSession();
    //   setStorageScope('');
    //   // In a browser, leave by reloading the home page. The state is deliberately not cleared first,
    //   // so the access gate never sees "signed out" and starts its own redirect to the sign-in page.
    //   if (typeof window !== 'undefined' && typeof window.location?.assign === 'function') {
    //     window.location.assign('/');
    //     return;
    //   }
    //   set({ user: null });
    // },

    signOut() {
        authApi.clearSession();
        setStorageScope('');
        set({ user: null, ready: true });
    },
  };
});