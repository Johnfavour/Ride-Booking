import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accountApi } from '@/api/accountApi';
import { authApi } from '@/api/authApi';
import { driverApi } from '@/api/driverApi';
import { bookingApi } from '@/api/bookingApi';
import { getStorageScope, setStorageScope } from '@/api/storage';
import { useAuth } from './useAuth';

vi.mock('@/api/storage', async (original) => ({ ...(await original<typeof import('@/api/storage')>()), wait: () => Promise.resolve() }));

const memory = new Map<string, string>();
vi.stubGlobal('window', {});
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});

const ada = { role: 'rider' as const, name: 'Ada Obi', email: 'ada@example.com', phone: '+234 801 234 5678', password: 'secret-pass-1' };
const bola = { role: 'driver' as const, name: 'Bola Ade', email: 'bola@example.com', phone: '+234 801 111 2222', password: 'secret-pass-2', vehicle: 'Toyota Corolla', color: 'Silver', plate: 'abc-123de' };

beforeEach(() => {
  memory.clear();
  setStorageScope('');
  useAuth.setState({ ready: false, user: null });
});

describe('init', () => {
  it('is signed out when there is no session', () => {
    useAuth.getState().init();
    expect(useAuth.getState()).toMatchObject({ ready: true, user: null });
  });

  it('restores a saved session and points storage at that account', async () => {
    const r = await useAuth.getState().signUp(ada);
    expect(r.ok).toBe(true);
    const id = useAuth.getState().user!.id;

    setStorageScope('');
    useAuth.setState({ ready: false, user: null }); // like a page reload
    useAuth.getState().init();
    expect(useAuth.getState().user).toMatchObject({ id, email: 'ada@example.com', role: 'rider' });
    expect(getStorageScope()).toBe(id);
  });

  it('drops a session whose account no longer exists', () => {
    authApi.setSession('ghost');
    useAuth.getState().init();
    expect(useAuth.getState().user).toBeNull();
    expect(authApi.getSession()).toBeNull();
  });

  it('never exposes password data', async () => {
    await useAuth.getState().signUp(ada);
    expect(Object.keys(useAuth.getState().user!).sort()).toEqual(['email', 'id', 'name', 'role']);
  });
});

describe('signUp', () => {
  it('signs a rider in and fills in their profile', async () => {
    const r = await useAuth.getState().signUp(ada);
    expect(r).toMatchObject({ ok: true, user: { role: 'rider' } });
    expect(authApi.getSession()?.userId).toBe(useAuth.getState().user!.id);

    const account = await accountApi.load();
    expect(account.profile).toMatchObject({ name: 'Ada Obi', email: 'ada@example.com', phone: '+234 801 234 5678' });
  });

  it('signs a driver in and fills in their vehicle', async () => {
    await useAuth.getState().signUp(bola);
    const driver = await driverApi.load();
    expect(driver.profile).toMatchObject({ name: 'Bola Ade', email: 'bola@example.com', vehicle: 'Toyota Corolla', color: 'Silver', plate: 'ABC-123DE' });
  });

  it('refuses a second account with the same email and leaves the first signed in state alone', async () => {
    await useAuth.getState().signUp(ada);
    useAuth.setState({ user: null });
    const again = await useAuth.getState().signUp({ ...ada, name: 'Impostor' });
    expect(again).toMatchObject({ ok: false, code: 'EMAIL_TAKEN' });
    expect(authApi.users()).toHaveLength(1);
    expect(authApi.users()[0].name).toBe('Ada Obi');
  });
});

describe('signIn', () => {
  beforeEach(async () => {
    await useAuth.getState().signUp(ada);
    setStorageScope('');
    useAuth.setState({ user: null });
  });

  it('signs in with the right password', async () => {
    const r = await useAuth.getState().signIn('ADA@example.com', 'secret-pass-1');
    expect(r.ok).toBe(true);
    expect(useAuth.getState().user?.email).toBe('ada@example.com');
  });

  it('rejects a wrong password without signing in', async () => {
    const r = await useAuth.getState().signIn('ada@example.com', 'wrong-pass-1');
    expect(r).toMatchObject({ ok: false, code: 'INVALID_CREDENTIALS', error: 'Incorrect email or password.' });
    expect(useAuth.getState().user).toBeNull();
    expect(getStorageScope()).toBe('');
  });

  it('gives the same answer for an email that has no account', async () => {
    const r = await useAuth.getState().signIn('nobody@example.com', 'whatever-1');
    expect(r).toMatchObject({ ok: false, error: 'Incorrect email or password.' });
  });
});

describe('signOut', () => {
  it('ends the session and clears the account scope', async () => {
    await useAuth.getState().signUp(ada);
    useAuth.getState().signOut();
    expect(useAuth.getState().user).toBeNull();
    expect(authApi.getSession()).toBeNull();
    expect(getStorageScope()).toBe('');
  });
});

describe('demo accounts', () => {
  it('creates the demo rider on first use and reuses it after', async () => {
    const first = await useAuth.getState().signInDemo('rider');
    expect(first).toMatchObject({ ok: true, user: { role: 'rider' } });
    setStorageScope(''); useAuth.setState({ user: null });
    const second = await useAuth.getState().signInDemo('rider');
    expect(second.ok && first.ok && second.user.id).toBe(first.ok && first.user.id);
    expect(authApi.users()).toHaveLength(1);
  });

  it('creates a driver with a vehicle', async () => {
    await useAuth.getState().signInDemo('driver');
    expect((await driverApi.load()).profile.vehicle).toBe('Toyota Corolla');
  });
});

describe('each account keeps its own data', () => {
  it('does not show one account’s rides to another', async () => {
    await useAuth.getState().signUp(ada);
    const place = { label: 'Yaba', lat: 6.5, lon: 3.4 };
    await bookingApi.create({ pickup: place, destination: { ...place, label: 'Lekki' }, date: '2030-01-01', time: '10:00', tier: 'economy', passengers: 1, notes: '', distanceKm: 5, fare: 1500 });
    expect(await bookingApi.list()).toHaveLength(1);

    setStorageScope(''); useAuth.setState({ user: null });
    await useAuth.getState().signUp({ ...ada, email: 'someone.else@example.com', name: 'Someone Else' });
    expect(await bookingApi.list()).toEqual([]);

    setStorageScope(''); useAuth.setState({ user: null });
    await useAuth.getState().signIn('ada@example.com', 'secret-pass-1');
    expect(await bookingApi.list()).toHaveLength(1);
  });
});