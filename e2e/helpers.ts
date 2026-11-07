import type { Page } from '@playwright/test';

/** A transparent 1x1 PNG, used in place of map tiles. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

export const PLACES = [
  { display_name: 'Yaba, Lagos, Nigeria', lat: '6.5095', lon: '3.3711' },
  { display_name: 'Lekki Phase 1, Lagos, Nigeria', lat: '6.4478', lon: '3.4723' },
  { display_name: 'Ikeja, Lagos, Nigeria', lat: '6.6018', lon: '3.3515' },
];

/**
 * Replaces every third-party service with a fast, predictable fake, so the tests never
 * depend on someone else's uptime, rate limits or API keys.
 */
export async function mockExternalServices(page: Page, options: { tiles?: boolean; routing?: boolean } = {}) {
  const { tiles = true, routing = true } = options;

  // Place search: return whichever fake places match what was typed.
  await page.route('https://nominatim.openstreetmap.org/**', (route) => {
    const q = (new URL(route.request().url()).searchParams.get('q') ?? '').toLowerCase();
    return route.fulfill({ json: PLACES.filter((p) => p.display_name.toLowerCase().includes(q)) });
  });

  // Our own weather route: a plain forecast for the next few days.
  await page.route('**/api/weather**', (route) => {
    const now = Math.floor(Date.now() / 1000);
    const slots = Array.from({ length: 40 }, (_, i) => ({ dt: now + i * 10_800, tempC: 28, main: 'Clouds', description: 'broken clouds' }));
    return route.fulfill({ json: { slots } });
  });

  if (routing) await page.route('https://router.project-osrm.org/**', (route) => route.abort()); // the map falls back to a straight line
  if (tiles) await page.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: PNG }));
}

export type E2eRole = 'rider' | 'driver';

const account = (id: string, name: string, email: string, role: E2eRole) =>
  ({ id, name, email, phone: '+2348012345678', role, salt: '', hash: '', createdAt: '2026-01-01T00:00:00.000Z' });

export const E2E_USERS = {
  rider: account('u-e2e-rider', 'E2E Rider', 'rider@e2e.test', 'rider'),
  driver: account('u-e2e-driver', 'E2E Driver', 'driver@e2e.test', 'driver'),
};

/**
 * Starts the test already signed in, so it can go straight to the page under test.
 * `data` pre-fills that account's personal storage (keyed the way the app keys it: base key + account id).
 */
export async function seedSession(page: Page, role: E2eRole, data: Record<string, unknown> = {}) {
  await page.addInitScript(
    ({ user, data }) => {
      localStorage.setItem('ridein:auth:users:v1', JSON.stringify([user]));
      localStorage.setItem('ridein:auth:session:v1', JSON.stringify({ userId: user.id }));
      for (const [key, value] of Object.entries(data)) {
        if (!localStorage.getItem(`${key}:${user.id}`)) localStorage.setItem(`${key}:${user.id}`, JSON.stringify(value));
      }
    },
    { user: E2E_USERS[role], data },
  );
}

/** Types into a location field and picks the first matching suggestion. */
export async function chooseLocation(page: Page, label: string, query: string, option: RegExp) {
  await page.getByLabel(label, { exact: true }).fill(query);
  await page.getByRole('option', { name: option }).first().click();
}