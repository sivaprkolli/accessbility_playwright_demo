import { Page, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export async function checkAccessibility(page: Page) {

  const results = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa'
    ])
    .analyze();

  console.log(
    `Total accessibility violations: ${results.violations.length}`
  );

  for (const violation of results.violations) {
    console.log({
      rule: violation.id,
      impact: violation.impact,
      description: violation.description,
      help: violation.help,
      affectedElements: violation.nodes.map(node => node.target)
    });
  }

  expect.soft(results.violations).toEqual([]);
}