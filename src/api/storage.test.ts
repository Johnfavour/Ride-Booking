import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getStorageScope, read, readGlobal, remove, setStorageScope, write, writeGlobal } from './storage';

const memory = new Map<string, string>();
vi.stubGlobal('window', {});
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});

beforeEach(() => { memory.clear(); setStorageScope(''); });
afterEach(() => setStorageScope(''));

describe('per-account storage', () => {
  it('uses plain keys when nobody is signed in', () => {
    write('rides', [1]);
    expect([...memory.keys()]).toEqual(['rides']);
  });

  it('keeps each account’s data separate', () => {
    setStorageScope('alice');
    write('rides', ['alice-ride']);
    setStorageScope('bob');
    expect(read('rides', [])).toEqual([]); // bob cannot see alice's rides
    write('rides', ['bob-ride']);

    setStorageScope('alice');
    expect(read('rides', [])).toEqual(['alice-ride']);
    expect([...memory.keys()].sort()).toEqual(['rides:alice', 'rides:bob']);
  });

  it('removes only the current account’s copy', () => {
    setStorageScope('alice'); write('rides', [1]);
    setStorageScope('bob'); write('rides', [2]);
    remove('rides');
    setStorageScope('alice');
    expect(read('rides', [])).toEqual([1]);
  });

  it('remembers the current scope', () => {
    setStorageScope('alice');
    expect(getStorageScope()).toBe('alice');
  });
});

describe('platform-wide storage', () => {
  it('is the same for every account', () => {
    setStorageScope('alice');
    writeGlobal('platform', { open: true });
    setStorageScope('bob');
    expect(readGlobal('platform', null)).toEqual({ open: true });
    expect([...memory.keys()]).toEqual(['platform']);
  });

  it('falls back when nothing is stored or the data is corrupt', () => {
    expect(readGlobal('missing', 'fallback')).toBe('fallback');
    memory.set('bad', '{not json');
    expect(readGlobal('bad', 'fallback')).toBe('fallback');
  });
});