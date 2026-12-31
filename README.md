# Accessibility Testing with Playwright and axe-core

Automated accessibility scanning of web pages using Playwright and axe-core. Tests run against [bstackdemo.com](https://bstackdemo.com/), a third-party demo e-commerce site, and check for WCAG violations using the axe engine.

---

## Tech Stack

| Tool | Purpose |
|---|---|
| [Playwright](https://playwright.dev/) | Browser automation and test runner |
| [@axe-core/playwright](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright) | Axe accessibility engine integration |
| Node.js | Runtime |

**WCAG standards covered:** 2.0 A/AA · 2.1 A/AA · 2.2 AA

---

## Prerequisites and Installation

- **Node.js LTS ≥ 18** is required.

```bash
npm install
npx playwright install chromium
```

---

## Running Tests

**Run all tests:**

```bash
npx playwright test
```

**Run a specific spec file:**

```bash
npx playwright test tests/accessibiltyChecks.spec.ts
```

> Note: `accessibiltyChecks.spec.ts` has a typo in the filename — this is intentional; use the name exactly as shown.

```bash
npx playwright test tests/browserStack.spec.ts
```

**Run by tag:**

```bash
# Homepage accessibility scan only
npx playwright test --grep @accessibilityTest

# Login flow accessibility scan only
npx playwright test --grep @bsstack
```

---

## Project Structure

```
Accessibiltiy_Testing/
├── tests/
│   ├── accessibiltyChecks.spec.ts   # Single-page homepage scan (strict)
│   └── browserStack.spec.ts         # Pre- and post-login scan (soft)
├── utils/
│   └── accessibility.ts             # Shared axe helper with soft assertions
├── playwright.config.ts
├── package.json
└── README.md
```

---

## Test Files

### `tests/accessibiltyChecks.spec.ts`

Tag: `@accessibilityTest`

Navigates to `https://bstackdemo.com/` (waits for `domcontentloaded`, 60 s timeout) and runs a full axe scan with the WCAG tag set. Logs each violation's rule ID, impact, description, and affected element count to the console. Uses a **strict assertion** — the test fails immediately if any violations are found, and the failure message lists the failing rule IDs.

### `tests/browserStack.spec.ts`

Tag: `@bsstack`  
Timeout: 90 s

A two-phase scan of the login flow:

1. Navigate to `https://bstackdemo.com/` and call `checkAccessibility(page)` on the homepage.
2. Sign in via the UI: click **Sign In**, select username `demouser`, select password `testingisfun99`, click **Log In**, wait 3 s.
3. Call `checkAccessibility(page)` again on the authenticated page.

Both scans use **soft assertions** (from the shared utility), so violations are logged but the test continues and only fails if other hard assertions fail.

### `utils/accessibility.ts`

Shared helper used by `browserStack.spec.ts`. Runs AxeBuilder with the same WCAG tag set (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`). Logs the total violation count and per-violation detail (rule ID, impact, description, help text, and affected element targets). Uses `expect.soft(...)` so a violation is recorded in the test report without halting execution.

---

## Interpreting Results

| Result | Meaning |
|---|---|
| **Passed** | Zero WCAG violations found on the scanned page state. |
| **Failed** | One or more violations found. The failure message in `accessibiltyChecks.spec.ts` names the failing rule IDs (e.g., `color-contrast`, `label`). |
| **Soft-fail** | Violations were logged to the console and recorded in the report, but the test kept running. The test is marked failing only if another hard assertion also failed. Used in `browserStack.spec.ts`. |

---

## Viewing the HTML Report

After any test run:

```bash
npx playwright show-report
```

The report opens automatically in your browser after a failed run. It shows each test, its pass/fail status, console output (including logged violations), and traces for retried tests.

---

## Known Issues

`bstackdemo.com` is a third-party demo site not under this project's control. It is known to have WCAG violations, which means **`accessibiltyChecks.spec.ts` will currently fail**. The violations are issues on that site, not in this test framework.

`browserStack.spec.ts` uses soft assertions specifically because violations on the demo site are expected — the goal there is to observe and log accessibility state before and after login, not to gate on a clean result.
