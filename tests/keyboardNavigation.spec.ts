import { test, expect } from '@playwright/test';

const SITES = {
  lendinvest: 'https://lendinvest.ideyalabs.com/login',
  browserstack: 'https://bstackdemo.com',
};

function registerKeyboardNavigationTests(url: string): void {
  test('tab through interactive elements and verify visible focus', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const focusInfos: Array<{
      tagName: string | undefined;
      id: string | undefined;
      outlineWidth: string;
      boxShadow: string;
    }> = [];

    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const focusInfo = await page.evaluate(() => ({
        tagName: document.activeElement?.tagName,
        id: document.activeElement?.id,
        outlineWidth: window.getComputedStyle(document.activeElement || document.body).outlineWidth,
        boxShadow: window.getComputedStyle(document.activeElement || document.body).boxShadow,
      }));
      expect(focusInfo.tagName, `Tab ${i + 1}: an element should be focused`).toBeDefined();
      focusInfos.push(focusInfo);
    }

    const hasFocusIndicator = focusInfos.some(
      f => f.outlineWidth !== '0px' || f.boxShadow !== 'none'
    );
    expect(
      hasFocusIndicator,
      'At least one focusable element should have a visible focus indicator (outline or box-shadow)'
    ).toBe(true);
  });

  test('focus order follows DOM order', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const domOrderElements = await page.$$eval(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      els => els.map(el => el.outerHTML.slice(0, 60))
    );

    const focusOrderElements: string[] = [];
    for (let i = 0; i < domOrderElements.length; i++) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(
        () => document.activeElement?.outerHTML?.slice(0, 60) ?? ''
      );
      if (focused) focusOrderElements.push(focused);
    }

    expect(
      focusOrderElements.length,
      'Tab-visited element count should match focusable DOM element count'
    ).toBe(domOrderElements.length);
    expect(
      focusOrderElements,
      'Focus order should match DOM order'
    ).toEqual(domOrderElements);
  });

  test('Enter key submits or activates the login form', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const startUrl = page.url();

    const emailInput = page.locator('input[type="email"], input[type="text"]').first();
    if (await emailInput.count() > 0) {
      await emailInput.fill('test@example.com');
      await page.keyboard.press('Tab');
      await page.keyboard.type('password123');
      await page.keyboard.press('Enter');
    } else {
      await page.keyboard.press('Enter');
    }

    await page.waitForTimeout(2000);

    const currentUrl = page.url();
    const errorVisible = await page
      .locator('[class*="error"],[role="alert"],[class*="alert"]')
      .first()
      .isVisible()
      .catch(() => false);

    expect(
      currentUrl !== startUrl || errorVisible,
      'URL should change or an error message should be visible after Enter'
    ).toBeTruthy();
  });

  test('Space key activates focused button', async ({ page }) => {
    test.setTimeout(90000);

    const pageErrors: Error[] = [];
    page.on('pageerror', error => pageErrors.push(error));

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    let buttonFocused = false;
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab');
      const tagName = await page.evaluate(
        () => document.activeElement?.tagName?.toLowerCase()
      );
      if (tagName === 'button') {
        buttonFocused = true;
        break;
      }
    }

    if (buttonFocused) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(500);
    }

    expect(
      pageErrors,
      'No uncaught page errors should occur after pressing Space'
    ).toHaveLength(0);
  });

  test('Escape key closes any open modal or dialog', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const dialog = page.locator('[role="dialog"],[role="alertdialog"]').first();
    let isVisible = false;
    try {
      await dialog.waitFor({ state: 'visible', timeout: 2000 });
      isVisible = true;
    } catch {
      isVisible = false;
    }

    if (!isVisible) {
      test.skip(true, 'No dialog present on this page');
      return;
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
}

test.describe('Keyboard Navigation - LendInvest Login', () => {
  registerKeyboardNavigationTests(SITES.lendinvest);
});

test.describe('Keyboard Navigation - BrowserStack', () => {
  registerKeyboardNavigationTests(SITES.browserstack);
});
