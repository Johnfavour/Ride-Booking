import { expect, test } from '@playwright/test';
import { mockExternalServices, seedSession } from './helpers';

const ROUTES = [
  '/', '/about', '/safety', '/help',
  '/customer/dashboard', '/customer/book', '/customer/rides', '/customer/scheduled', '/customer/places',
  '/customer/payments', '/customer/notifications', '/customer/profile', '/customer/settings', '/customer/tracking',
  '/driver/dashboard', '/driver/incoming', '/driver/trip', '/driver/history', '/driver/earnings', '/driver/ratings', '/driver/profile',
  '/admin/dashboard', '/admin/users', '/admin/drivers', '/admin/rides', '/admin/payments', '/admin/promotions', '/admin/reports', '/admin/settings',
];

test.beforeEach(async ({ page }) => {
  await mockExternalServices(page);
});

for (const route of ROUTES) {
  test(`${route} loads without errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    if (route.startsWith('/customer')) await seedSession(page, 'rider');
    if (route.startsWith('/driver')) await seedSession(page, 'driver');
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('an unknown address shows the friendly 404 page', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await expect(page.getByRole('heading', { name: 'This page took a wrong turn' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page).toHaveURL('/');
});

test('help search narrows the answers', async ({ page }) => {
  await page.goto('/help');
  await page.getByLabel('Search help articles').fill('cancel');
  await expect(page.getByRole('status').filter({ hasText: /\d+ results?/ })).toBeVisible();
  await expect(page.getByText('How do I change or cancel a ride?')).toBeVisible();
  await expect(page.getByText('How do I become a driver?')).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('the menu opens, navigates and closes', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about/);
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible(); // closed again after navigating
  });
});