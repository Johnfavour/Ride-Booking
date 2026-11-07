import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { chooseLocation, mockExternalServices, seedSession } from './helpers';

/** Regenerates docs/screenshots for the README. Run with `npm run screenshots` (it needs internet for map tiles). */
const OUT = path.join(__dirname, '..', 'docs', 'screenshots');
const shot = (page: Page, name: string) => page.screenshot({ path: path.join(OUT, `${name}.png`) });

const place = (label: string, lat: number, lon: number) => ({ label, address: `${label}, Nigeria`, lat, lon });
const YABA = place('Yaba, Lagos', 6.5095, 3.3711);
const LEKKI = place('Lekki Phase 1, Lagos', 6.4478, 3.4723);
const IKEJA = place('Ikeja, Lagos', 6.6018, 3.3515);
const VI = place('Victoria Island, Lagos', 6.4281, 3.4219);

function seededBookings() {
  const at = (days: number, hour: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(hour)}:00` };
  };
  const ride = (i: number, from: typeof YABA, to: typeof YABA, days: number, hour: number, fare: number, status: 'scheduled' | 'cancelled' = 'scheduled') => ({
    id: `seed-${i}`, pickup: from, destination: to, ...at(days, hour), tier: 'comfort', passengers: 1, notes: '',
    distanceKm: 14.2, fare, status, createdAt: new Date().toISOString(),
  });
  return [
    ride(1, YABA, LEKKI, 2, 9, 4400),
    ride(2, IKEJA, VI, 4, 18, 5200),
    ride(3, VI, YABA, -2, 8, 3900),
    ride(4, LEKKI, IKEJA, -5, 17, 6100),
    ride(5, YABA, VI, -9, 13, 3300),
    ride(6, IKEJA, YABA, -3, 10, 2800, 'cancelled'),
  ];
}

const riderData = () => ({
  'ridein:bookings:v2': seededBookings(),
  'ridein:account:v1': {
    profile: { name: 'Chidera Okeke', email: 'chidera@example.com', phone: '+234 801 234 5678', emergencyName: '', emergencyPhone: '' },
    notifications: [
      { id: 'n1', kind: 'ride', title: 'Ride booked', body: 'Yaba, Lagos to Lekki Phase 1, Lagos.', createdAt: new Date().toISOString(), read: false },
      { id: 'n2', kind: 'weather', title: 'Rain expected for your ride', body: 'Ikeja, Lagos. Allow extra time.', createdAt: new Date().toISOString(), read: false },
    ],
  },
});

test.beforeEach(async ({ page }) => {
  // Real tiles and routes for the maps; fake place search and weather so the run is predictable.
  await mockExternalServices(page, { tiles: false, routing: false });
});

test('public and rider screens', async ({ page }) => {
  // Signed out first: the home page and the sign-up form.
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await shot(page, 'home');

  await page.goto('/signup?role=rider');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await shot(page, 'sign-up');

  // Then sign in as a rider who already has rides. The session applies to every page loaded after this.
  await seedSession(page, 'rider', riderData());

  await page.goto('/customer/dashboard');
  await expect(page.getByRole('heading', { name: 'Next ride' })).toBeVisible();
  await shot(page, 'rider-dashboard');

  await page.goto('/customer/rides');
  await expect(page.getByRole('listitem').first()).toBeVisible();
  await shot(page, 'rider-rides');

  await page.goto('/customer/book');
  await chooseLocation(page, 'Pickup location', 'Yaba', /Yaba/);
  await chooseLocation(page, 'Destination', 'Lekki', /Lekki/);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Pick your ride' })).toBeVisible();
  await page.waitForTimeout(2500); // let the map tiles load
  await shot(page, 'rider-booking');

  await page.goto('/customer/tracking/seed-1');
  await page.getByRole('button', { name: 'Start demo trip' }).click();
  await expect(page.getByRole('heading', { name: 'Your driver is on the way' })).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(3000);
  await shot(page, 'rider-tracking');
});

test('driver screens', async ({ page }) => {
  await seedSession(page, 'driver');

  await page.goto('/driver/dashboard');
  await page.getByRole('button', { name: 'Load sample trips' }).click();
  await expect(page.getByRole('heading', { name: 'Last 7 days' })).toBeVisible();
  await shot(page, 'driver-dashboard');

  await page.goto('/driver/earnings');
  await expect(page.getByRole('heading', { name: 'Daily earnings' })).toBeVisible();
  await shot(page, 'driver-earnings');
});

test('admin screens', async ({ page }) => {
  await page.goto('/admin/dashboard');
  await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
  await shot(page, 'admin-dashboard');

  await page.goto('/admin/drivers');
  await expect(page.getByRole('table', { name: 'Drivers' })).toBeVisible();
  await shot(page, 'admin-drivers');

  await page.goto('/admin/reports');
  await expect(page.getByRole('heading', { name: 'Export data' })).toBeVisible();
  await shot(page, 'admin-reports');
});