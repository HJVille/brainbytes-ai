const { test, expect } = require('@playwright/test');

test('homepage loads and shows the study hub heading', async ({ page }) => {
  const response = await page.goto('/');
  expect(response.ok()).toBeTruthy();

  await expect(page.locator('h1')).toHaveText(/Easy-to-use AI study hub for Filipino learners/i);
  await expect(page.getByText('AI Tutoring Platform')).toBeVisible();
});
