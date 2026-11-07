import { expect, test } from '@playwright/test';
import { mockExternalServices, seedSession } from './helpers';

test('a driver goes online, accepts a ride and completes the trip', async ({ page }) => {
  await mockExternalServices(page);
  await seedSession(page, 'driver'); 
  await page.goto('/driver/dashboard');

  const availabilitySwitch = page.getByRole('switch', {
    name: 'Driver availability',
  });

  await expect(availabilitySwitch).toBeEnabled({ timeout: 15_000 });
  await expect(availabilitySwitch).toHaveAttribute('aria-checked', 'false');

  await availabilitySwitch.click();

  await expect(availabilitySwitch).toHaveAttribute('aria-checked', 'true');

  // The simulated dispatch sends a request within a few seconds.
  await page.getByRole('link', { name: 'View request' }).first().click({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/driver\/incoming/);
  await page.getByRole('button', { name: 'Accept ride' }).click();
  await expect(page).toHaveURL(/\/driver\/trip/);

  // The buttons unlock only once the car has actually driven there.
  const arrived = page.getByRole('button', { name: /arrived at pickup/ });
  await expect(arrived).toBeDisabled();
  await expect(arrived).toBeEnabled({ timeout: 20_000 });
  await arrived.click();

  await page.getByRole('button', { name: 'Start trip' }).click();
  const complete = page.getByRole('button', { name: 'Complete trip' });
  await expect(complete).toBeEnabled({ timeout: 25_000 });
  await complete.click();

  await expect(page.getByRole('heading', { name: 'Trip completed' })).toBeVisible();
  await page.getByRole('link', { name: 'View earnings' }).click();
  await expect(page.getByText('Net earnings, last 7 days')).toBeVisible();
});

test('sample data fills the driver dashboard', async ({ page }) => {
  await seedSession(page, 'driver');
  await page.goto('/driver/dashboard');
  
  await page.getByRole('button', { name: 'Load sample trips' }).click();
  await expect(page.getByRole('heading', { name: 'Last 7 days' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recent trips' })).toBeVisible();
});