import { test } from '@playwright/test';
import { checkAccessibility } from '../utils/accessibility';

test('Login page accessibility @bsstack', async ({ page }) => {
  test.setTimeout(90000);

  await page.goto('https://bstackdemo.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await checkAccessibility(page);
  await page.getByRole('link', { name: 'Sign In' }).click();
  await page.getByText('Select Username').click();
  await page.getByText('demouser', { exact: true }).click();
  await page.getByText('Select Password').click();
  await page.getByText('testingisfun99', { exact: true }).click();
  await page.getByRole('button', { name: 'Log In' }).click();
  await page.waitForTimeout(3000);
  await checkAccessibility(page);
});
