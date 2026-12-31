# Accessibility Spec Explanation

> **File investigated:** `tests/accessibilty.spec.ts`  
> *(Note: the filename contains a typo — "accessibilty" instead of "accessibility")*

---

## Summary

`tests/accessibilty.spec.ts` is a single Playwright end-to-end test that performs an **automated WCAG accessibility audit** of the login page at `https://lendinvest.ideyalabs.com/login`. It uses the **axe-core** accessibility engine (via `@axe-core/playwright`) to scan the rendered page for violations against five WCAG rule sets, logs a human-readable summary of every violation to the console, and then **asserts that there are zero violations** — causing the test to fail if any are found.

The last recorded run (`test-results/.last-run.json`) shows `status: "passed"`, meaning the page currently produces no detectable axe violations.

---

## 1. What the file is testing

The test navigates a real browser to the LendInvest login page and runs an automated accessibility scan. It is not testing application logic, authentication, or UI behavior — its sole concern is **whether the page's HTML meets WCAG accessibility requirements** as interpreted by the axe-core rule engine.

The five WCAG tag sets scanned are:

| Tag | Standard |
|-----|----------|
| `wcag2a` | WCAG 2.0 Level A |
| `wcag2aa` | WCAG 2.0 Level AA |
| `wcag21a` | WCAG 2.1 Level A |
| `wcag21aa` | WCAG 2.1 Level AA |
| `wcag22aa` | WCAG 2.2 Level AA |

Together these tags cover the full current WCAG conformance ladder up to 2.2 AA — the level typically required for legal compliance in most jurisdictions.

---

## 2. Overall structure and test organization

```
test.describe('Accessibility Testing')       ← one describe block
  └── test('Verify homepage accessibility')  ← one test case
        ├── page.goto(url)                   ← navigate to target
        ├── new AxeBuilder({ page })         ← instantiate scanner
        │     .withTags([...])               ← configure rule set
        │     .analyze()                     ← run scan
        ├── console.log(violations summary)  ← debug output
        └── expect(violations).toEqual([])   ← hard assertion
```

The file is intentionally minimal: one describe group, one test, no fixtures beyond Playwright's built-in `page` object, no helper utilities, no data files. It is a complete, self-contained accessibility probe.

---

## 3. What each block does

### `test.describe('Accessibility Testing', ...)`
Groups the accessibility tests under a named suite. Currently holds only one test, but the describe wrapper makes it straightforward to add more page-level scans (e.g., post-login pages, dashboard, settings) as siblings.

### `test('Verify homepage accessibility', async ({ page }) => { ... })`

**Step 1 — Navigation**
```ts
await page.goto('https://lendinvest.ideyalabs.com/login');
```
Two earlier targets (`saucedemo.com`, `bstackdemo.com`) are commented out. The active URL is the LendInvest demo login page. No waiting beyond Playwright's default load event is specified — axe will scan whatever DOM state the page is in at that point.

**Step 2 — Scan configuration and execution**
```ts
const accessibilityScan = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze();
```
`AxeBuilder` wraps the axe-core library for Playwright. `.withTags()` limits the scan to rules associated with the specified WCAG conformance levels. `.analyze()` injects axe-core into the page, runs the analysis, and returns a results object containing `violations`, `passes`, `incomplete`, and `inapplicable` arrays.

**Step 3 — Console reporting**
```ts
console.log('Accessibility violations:', accessibilityScan.violations.length);
for (const violation of accessibilityScan.violations) {
  console.log('Rule:', violation.id);
  console.log('Impact:', violation.impact);
  console.log('Description:', violation.description);
  console.log('Affected elements:', violation.nodes.length);
}
```
Before asserting, the test prints a readable summary of every violation. Each violation object exposes:
- `id` — the axe rule identifier (e.g., `color-contrast`, `label`)
- `impact` — severity: `critical`, `serious`, `moderate`, or `minor`
- `description` — a human-readable explanation of the rule
- `nodes` — the DOM elements that violated the rule

This is a useful debug aid: when the assertion fails, the console output tells you exactly which rules were violated and how many elements were affected, without needing to open the axe report UI.

**Step 4 — Hard assertion**
```ts
expect(
  accessibilityScan.violations,
  'Accessibility violations found'
).toEqual([]);
```
The second argument to `expect()` is a custom failure message. If any violations are found, Playwright will print "Accessibility violations found" alongside the diff, making CI output immediately actionable.

---

## 4. Notable patterns, helpers, and utilities

### `@axe-core/playwright` integration pattern
The test uses the official Deque `@axe-core/playwright` adapter (v4.14.1). The pattern — `new AxeBuilder({ page }).withTags([...]).analyze()` — is the idiomatic way to run axe inside Playwright. The builder follows a fluent API; additional methods like `.exclude(selector)`, `.include(selector)`, `.disableRules([...])`, and `.withOutput()` can be chained if needed.

### Zero-violation assertion as a gate
Using `toEqual([])` treats accessibility as a hard CI gate: the test fails on any violation. This is aggressive but correct for a login page — accessibility on authentication flows has direct legal and inclusivity implications. A softer alternative would be filtering by impact level (e.g., only fail on `critical` and `serious`).

### Commented-out URLs
The two commented `page.goto()` lines indicate the test was originally written against demo sites (`saucedemo.com`, `bstackdemo.com`) and later redirected to the real target. These are dead code and can be removed.

### No authentication or interaction
The scan runs on the page as loaded, with no login interaction performed. This means it only scans the **unauthenticated login view**. Authenticated pages (dashboard, forms, modals) are not covered.

---

## 5. Accessibility standards and tooling referenced

| Tool / Standard | Role |
|-----------------|------|
| **axe-core** | The accessibility rules engine. Maintained by Deque Systems. Industry standard for automated a11y testing. |
| **@axe-core/playwright** | Official Playwright adapter for axe-core (devDependency v4.14.1). |
| **WCAG 2.0 A/AA** (`wcag2a`, `wcag2aa`) | Web Content Accessibility Guidelines 2.0 — the foundational standard. |
| **WCAG 2.1 A/AA** (`wcag21a`, `wcag21aa`) | Adds mobile accessibility, low vision, and cognitive disability criteria. |
| **WCAG 2.2 AA** (`wcag22aa`) | Latest published standard; adds focus appearance, dragging alternatives, and more. |

The combined tag set covers essentially everything axe-core can automatically verify up to WCAG 2.2 AA — the most comprehensive automated check currently possible with this toolchain.

---

## Infrastructure and CI

**`playwright.config.ts`**
- `testDir: './tests'` — picks up `accessibilty.spec.ts`
- Runs in Chromium only (`Desktop Chrome` device preset); mobile and other browsers are commented out
- `reporter: 'html'` — generates the `playwright-report/` HTML report
- On CI: retries 2×, single worker, `forbidOnly` enforced

**`.github/workflows/playwright.yml`**
The test runs automatically on every push and pull request to `main`/`master`. The HTML report is uploaded as a GitHub Actions artifact (retained 30 days), so violation details are always available after a CI run.

**Last run result:** `passed` — no violations detected on the login page as of the most recent local execution.

---

## Conclusions

The test is well-structured for its purpose: a simple, automated WCAG compliance gate on a login page. It correctly uses the axe-core/Playwright integration with a comprehensive tag set and provides useful console output for debugging.

## Recommendations

1. **Fix the filename typo.** The file is named `accessibilty.spec.ts` — it should be `accessibility.spec.ts`. This is a cosmetic issue but causes confusion (the workspace folder itself has the same typo: `Accessibiltiy_Testing`).

2. **Remove dead code.** Delete the two commented-out `page.goto()` lines. They add noise and no value.

3. **Extend coverage beyond the login page.** The test only scans the unauthenticated login view. Consider adding tests for authenticated routes (dashboard, settings, forms) by using Playwright's `storageState` / `page.goto()` after login to scan pages that real users spend the most time on.

4. **Consider impact-based filtering for non-critical pages.** The zero-tolerance assertion is appropriate for the login page. For pages with more complex third-party widgets, you may want to filter to `critical`/`serious` violations only to avoid flakiness from minor third-party issues:
   ```ts
   const severeViolations = accessibilityScan.violations.filter(
     v => v.impact === 'critical' || v.impact === 'serious'
   );
   expect(severeViolations).toEqual([]);
   ```

5. **Add multi-browser coverage.** The config runs Chromium only. Axe results can differ across browsers; enabling at minimum Firefox would increase confidence.

6. **Wait for full page load / dynamic content.** Currently there is no explicit wait after `page.goto()`. If the login page renders content asynchronously (e.g., a React SPA), axe may scan an incomplete DOM. Adding `await page.waitForLoadState('networkidle')` or waiting for a specific element before scanning would make the test more reliable.

7. **Capture the full axe report on failure.** The current logging covers violations but not `incomplete` (needs-review items). Logging `accessibilityScan.incomplete.length` as well would surface potential issues that axe could not automatically determine.
