import fs from 'node:fs';
import { expect, test } from '@playwright/test';

test('approving a driver is recorded on the dashboard', async ({ page }) => {
  await page.goto('/admin/drivers');
  const approve = page.getByRole('button', { name: /^Approve/ }).first();
  await expect(approve).toBeVisible(); // pending applications are listed first
  await approve.click();
  await expect(page.getByText(/approved$/)).toBeVisible(); // the confirmation toast

  await page.goto('/admin/dashboard');
  await expect(page.getByText(/Approved or reactivated driver/)).toBeVisible();
});

test('refunds a paid payment after confirmation', async ({ page }) => {
  await page.goto('/admin/payments');
  await page.getByRole('button', { name: /^Refund/ }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Refund' }).click();
  await expect(page.getByText(/P-\d+ refunded/)).toBeVisible();
});

test('rejects a duplicate promotion code', async ({ page }) => {
  await page.goto('/admin/promotions');
  await page.getByRole('button', { name: 'New promotion' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Code', { exact: true }).fill('welcome10');
  await dialog.getByLabel('Description', { exact: true }).fill('Duplicate on purpose');
  await dialog.getByRole('button', { name: 'Create promotion' }).click();
  await expect(dialog.getByText(/already in use/)).toBeVisible();
});

test('creates a promotion and shows it as active', async ({ page }) => {
  await page.goto('/admin/promotions');
  await page.getByRole('button', { name: 'New promotion' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Code', { exact: true }).fill('e2etest');
  await dialog.getByLabel('Description', { exact: true }).fill('Created by an end-to-end test');
  await dialog.getByRole('button', { name: 'Create promotion' }).click();
  const row = page.getByRole('row').filter({ hasText: 'E2ETEST' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('active');
});

test('exports rides as a CSV file', async ({ page }) => {
  await page.goto('/admin/reports');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /^Rides, last 30 days/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^ridein-rides-30d-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = fs.readFileSync(await download.path(), 'utf8').replace(/^\uFEFF/, '');
  expect(csv.split('\r\n')[0]).toContain('Ride ID,Date and time,Rider,Driver');
});
