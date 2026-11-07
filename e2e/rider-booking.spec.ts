import { expect, test } from '@playwright/test';
import { chooseLocation, mockExternalServices, seedSession } from './helpers';

test.beforeEach(async ({ page }) => {
  await mockExternalServices(page);
  await seedSession(page, 'rider'); // the rider area needs an account
});

test('a signed-in rider goes straight from the home page to booking', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Book a ride');
  const book = page.getByRole('link', { name: 'Book a ride' }).first();
  await expect(book).toHaveAttribute('href', '/customer/book'); // the link adapts once the session is read
  await book.click();
  await expect(page).toHaveURL(/\/customer\/book/);
  await expect(page.getByRole('heading', { name: 'Where are you going?' })).toBeVisible();
});

test('asks for both locations before moving on', async ({ page }) => {
  await page.goto('/customer/book');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Choose a location from the suggestions')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Where are you going?' })).toBeVisible();
});

test('blocks the same pickup and destination', async ({ page }) => {
  await page.goto('/customer/book');
  await chooseLocation(page, 'Pickup location', 'Yaba', /Yaba/);
  await chooseLocation(page, 'Destination', 'Yaba', /Yaba/);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Destination must be different from pickup')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Where are you going?' })).toBeVisible();
});

test('books a ride, follows it, then cancels it', async ({ page }) => {
  await page.goto('/customer/book');

  // Step 1: route
  await chooseLocation(page, 'Pickup location', 'Yaba', /Yaba/);
  await chooseLocation(page, 'Destination', 'Lekki', /Lekki/);
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 2: schedule (the default time is valid)
  await expect(page.getByRole('heading', { name: 'When should we pick you up?' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 3: ride type
  await expect(page.getByRole('heading', { name: 'Pick your ride' })).toBeVisible();
  await page.locator('label', { hasText: 'Comfort' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 4: confirm and book
  await expect(page.getByRole('heading', { name: 'Review and confirm' })).toBeVisible();
  await expect(page.getByText('Comfort, 1 passenger')).toBeVisible();
  await page.getByRole('button', { name: 'Book ride' }).click();

  // Tracking: the simulated trip starts on demand
  await expect(page).toHaveURL(/\/customer\/tracking\/[\w-]+/, { timeout: 15_000 });
  await expect(page.getByRole('region', { name: /Map of the route from Yaba, Lagos to Lekki Phase 1, Lagos/ })).toBeVisible();
  await page.getByRole('button', { name: 'Start demo trip' }).click();
  await expect(page.getByRole('heading', { name: 'Driver assigned' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Your driver' })).toBeVisible();

  // Cancel it, with confirmation
  await page.getByRole('button', { name: 'Cancel ride' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel ride' }).click();
  await expect(page.getByRole('heading', { name: 'Ride cancelled' })).toBeVisible();

  // The change survives a full page load
  await page.goto('/customer/rides');
  await page.getByRole('tab', { name: /Cancelled/ }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Yaba, Lagos' })).toContainText('cancelled');
});

test('a saved place fills the booking form in one tap', async ({ page }) => {
  await page.goto('/customer/places');
  await page.getByLabel('Address', { exact: true }).fill('Ikeja');
  await page.getByRole('option', { name: /Ikeja/ }).first().click();
  await page.getByRole('button', { name: 'Save place' }).click();
  await expect(page.getByText('Ikeja, Lagos', { exact: false }).first()).toBeVisible();

  await page.goto('/customer/book');
  await page.getByRole('group', { name: 'Saved places for pickup' }).getByRole('button', { name: 'Home' }).click();
  await expect(page.getByLabel('Pickup location', { exact: true })).toHaveValue('Ikeja, Lagos');
});