import type { AdminData } from '@/types/admin';
import { generatePlatform } from '@/lib/adminSeed';
import { makeRng } from '@/lib/driver';
import { readGlobal, wait, writeGlobal } from './storage';

const KEY = 'ridein:admin:v1';

/** Mock admin API. */
export const adminApi = {
  async load(): Promise<AdminData> {
    await wait(300);
    const stored = readGlobal<AdminData | null>(KEY, null);
    if (stored) return stored;
    const fresh = generatePlatform(makeRng(2026), new Date());
    writeGlobal(KEY, fresh);
    return fresh;
  },
  async save(data: AdminData): Promise<void> {
    writeGlobal(KEY, data); 
    await wait(150);
  },
  /** Throws away every change and generates a new platform relative to today. */
  async reset(): Promise<AdminData> {
    const fresh = generatePlatform(makeRng(Date.now()), new Date());
    writeGlobal(KEY, fresh);
    await wait(300);
    return fresh;
  },
};