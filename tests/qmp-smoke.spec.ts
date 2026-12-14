import { test, expect } from '@playwright/test';

test('QMP login page loads', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveTitle(/QA|Login/i);
});