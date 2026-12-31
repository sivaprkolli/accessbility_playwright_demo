import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SITES = {
  lendinvest: 'https://lendinvest.ideyalabs.com/login',
  browserstack: 'https://bstackdemo.com',
};

function registerExtendedRulesTests(url: string): void {
  test('extended axe rule sets scan (best-practice, section508, ACT)', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const scan = await new AxeBuilder({ page })
      .withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
        'wcag22aa',
        'best-practice',
        'section508',
        'ACT',
      ])
      .analyze();

    console.log('Accessibility violations:', scan.violations.length);

    for (const violation of scan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = scan.violations.map(v => v.id).join(', ');
    expect(
      scan.violations,
      `Accessibility violations found — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });
}

test.describe('Extended Rules - LendInvest Login', () => {
  registerExtendedRulesTests(SITES.lendinvest);
});

test.describe('Extended Rules - BrowserStack', () => {
  registerExtendedRulesTests(SITES.browserstack);
});
