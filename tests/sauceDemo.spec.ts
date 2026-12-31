import { test, expect} from '@playwright/test';
import { checkAccessibility } from '../utils/accessibility';

test('Login page accessibility @sauceAccess', async ({ page }) => {

  await page.goto('https://www.saucedemo.com/');
  await page.getByPlaceholder("Username").fill("standard_user");
  await page.getByLabel("Password").fill("secret_sauce");
  await page.locator("#login-button").click();
  await expect(page.getByText("Products")).toBeVisible();

  await checkAccessibility(page);

});