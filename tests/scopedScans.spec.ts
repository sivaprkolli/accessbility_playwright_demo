import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SITES = {
  lendinvest: 'https://lendinvest.ideyalabs.com/login',
  browserstack: 'https://bstackdemo.com',
};

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function registerScopedScanTests(url: string): void {
  test('form component accessibility scan', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    let formCount = 0;
    try {
      await page.locator('form').first().waitFor({ state: 'attached', timeout: 3000 });
      formCount = await page.locator('form').count();
    } catch {
      formCount = 0;
    }

    if (formCount === 0) {
      test.skip(true, 'No form element found');
      return;
    }

    const scan = await new AxeBuilder({ page })
      .include('form')
      .withTags(WCAG_TAGS)
      .analyze();

    console.log('Form component violations:', scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `form component — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });

  test('navigation/header component accessibility scan', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    let foundSelector: string | null = null;

    try {
      await page.locator('nav').first().waitFor({ state: 'attached', timeout: 3000 });
      const navCount = await page.locator('nav').count();
      if (navCount > 0) foundSelector = 'nav';
    } catch {
      // nav not found, try header
    }

    if (!foundSelector) {
      try {
        await page.locator('header').first().waitFor({ state: 'attached', timeout: 3000 });
        const headerCount = await page.locator('header').count();
        if (headerCount > 0) foundSelector = 'header';
      } catch {
        // header not found
      }
    }

    if (!foundSelector) {
      test.skip(true, 'No nav or header element found');
      return;
    }

    const scan = await new AxeBuilder({ page })
      .include(foundSelector)
      .withTags(WCAG_TAGS)
      .analyze();

    console.log(`${foundSelector} component violations:`, scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `${foundSelector} component — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });

  test('footer component accessibility scan', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    let footerCount = 0;
    try {
      await page.locator('footer').first().waitFor({ state: 'attached', timeout: 3000 });
      footerCount = await page.locator('footer').count();
    } catch {
      footerCount = 0;
    }

    if (footerCount === 0) {
      test.skip(true, 'No footer element found');
      return;
    }

    const scan = await new AxeBuilder({ page })
      .include('footer')
      .withTags(WCAG_TAGS)
      .analyze();

    console.log('Footer component violations:', scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `footer component — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });

  test('dialog/modal component accessibility scan', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const isDialogVisible = await page
      .locator('[role="dialog"],[role="alertdialog"]')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    if (!isDialogVisible) {
      test.skip(true, 'No visible dialog found');
      return;
    }

    const scan = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(WCAG_TAGS)
      .analyze();

    console.log('Dialog component violations:', scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `dialog component — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });
}

test.describe('Scoped Scans - LendInvest Login', () => {
  registerScopedScanTests(SITES.lendinvest);
});

test.describe('Scoped Scans - BrowserStack', () => {
  registerScopedScanTests(SITES.browserstack);
});
