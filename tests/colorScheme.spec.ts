import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SITES = {
  lendinvest: 'https://lendinvest.ideyalabs.com/login',
  browserstack: 'https://bstackdemo.com',
};

function registerColorSchemeTests(url: string): void {
  test('light mode accessibility scan', async ({ page }) => {
    test.setTimeout(90000);

    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const scan = await new AxeBuilder({ page })
      .withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
        'wcag22aa',
        'best-practice',
      ])
      .analyze();

    console.log('Light mode violations:', scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `[light mode] Accessibility violations found — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });

  test('dark mode accessibility scan', async ({ page }) => {
    test.setTimeout(90000);

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const scan = await new AxeBuilder({ page })
      .withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
        'wcag22aa',
        'best-practice',
      ])
      .analyze();

    console.log('Dark mode violations:', scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `[dark mode] Accessibility violations found — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });
}

test.describe('Color Scheme - LendInvest Login', () => {
  registerColorSchemeTests(SITES.lendinvest);
});

test.describe('Color Scheme - BrowserStack', () => {
  registerColorSchemeTests(SITES.browserstack);
});
