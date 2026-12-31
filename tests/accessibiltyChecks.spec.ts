import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility Testing', () => {

  test('Verify homepage accessibility @accessibilityTest', async ({ page }) => {

    await page.goto('https://bstackdemo.com/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    const accessibilityScan = await new AxeBuilder({ page })
      .withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
        'wcag22aa',
      ])
      .analyze();

    console.log(
      'Accessibility violations:',
      accessibilityScan.violations.length
    );

    for (const violation of accessibilityScan.violations) {
      console.log('Rule:', violation.id);
      console.log('Impact:', violation.impact);
      console.log('Description:', violation.description);
      console.log('Affected elements:', violation.nodes.length);
    }

    const failedRules = accessibilityScan.violations.map(v => v.id).join(', ');
    expect(
      accessibilityScan.violations,
      `Accessibility violations found — failed rules: ${failedRules || 'none'}`
    ).toEqual([]);
  });

});
