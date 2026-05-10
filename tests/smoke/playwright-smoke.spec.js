const { test, expect } = require('@playwright/test');

test('home page responds', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toBeVisible();
});
