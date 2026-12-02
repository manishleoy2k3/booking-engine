import { test, expect } from '@playwright/test';

test('widget renders availability search form', async ({ page }) => {
  await page.goto('http://localhost:5174');
  await expect(page.getByText('Check Availability')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Search Rooms' })).toBeVisible();
});
