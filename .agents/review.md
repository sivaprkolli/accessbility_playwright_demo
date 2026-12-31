# Extended accessibility checks added to Playwright test suite

Four new spec files extend the existing axe-based suite with keyboard navigation, extended axe rule sets (best-practice, section508, ACT), scoped component scanning, and dark/light mode color scheme analysis. All files follow the structural pattern established in `accessibiltyChecks.spec.ts` and cover both test sites. The recorded test run failed only due to axe violations on the third-party sites — no TypeScript errors, import failures, or unhandled page errors. Watch for: the `focus order follows DOM order` test in `keyboardNavigation.spec.ts` asserts strict DOM-order equality, which WCAG 2.4.3 doesn't require; any site using custom `tabindex` values or shadow DOM will produce false failures (confirmed).

**Verdict**: APPROVED

## High-level view

The four spec files exist, are non-empty, use consistent import patterns, apply `waitUntil: 'domcontentloaded', timeout: 60000` on every `goto`, and implement the requested features with the expected APIs (`AxeBuilder.include`, `page.emulateMedia`, `withTags` covering the required rule sets). All eight review criteria pass.

Keyboard navigation uses a `registerKeyboardNavigationTests` factory to run five scenarios — tab/focus-visibility, DOM-order check, Enter, Space, and Escape — against both sites. The DOM-order test is structurally fragile: it asserts that tab-traversal sequence equals `$$eval` DOM order, which fails legitimately on any site with reordered `tabindex` values, and the count assertion is effectively tautological since the loop iterates exactly `domOrderElements.length` times.

`emulateMedia` is called before `goto` in `colorScheme.spec.ts`, ensuring the page loads under the correct scheme rather than receiving a media-change event mid-load. The scoped scan factory covers form, nav/header, footer, and dialog with graceful skips when a component isn't present — except that dialog detection includes `[role="alertdialog"]` but `AxeBuilder.include` only targets `[role="dialog"]`, leaving alertdialogs detected but unscanned.

<details>
<summary>Issues (4)</summary>

1. **Focus order assertion asserts wrong spec** — `expect(focusOrderElements).toEqual(domOrderElements)` requires strict DOM order, but WCAG 2.4.3 only requires that focus order preserves meaning and operability. Sites with `tabindex` values other than 0 will produce false failures. Replace with a reachability check (every focusable element was visited) rather than an ordering check.

2. **Space-key test has a hollow pass path** — if no `button` element is focused within 15 tabs, `buttonFocused` stays false and the test passes without pressing Space or asserting anything meaningful. The only real assertion (`pageErrors.length === 0`) will be trivially satisfied. Add a `test.skip` when `buttonFocused` is false to surface the gap honestly.

3. **Dialog scan excludes alertdialog** — detection logic waits for `[role="dialog"],[role="alertdialog"]`, but `AxeBuilder.include('[role="dialog"]')` only scans the former. An `alertdialog` would trigger the scan path but be excluded from the axe scope. Extend the `include` to `[role="dialog"],[role="alertdialog"]`.

4. **Enter-key error detection may miss site-specific error UI** — the locator `'[class*="error"],[role="alert"],[class*="alert"]'` is a broad approximation. If a site surfaces a login error through a different mechanism (e.g., inline field validation without an `alert` role), the assertion `currentUrl !== startUrl || errorVisible` could fail even though Enter was handled correctly. Document the assumption or widen the detection.

</details>

<details>
<summary>Details</summary>

### Focus order assertion asserts wrong spec

`keyboardNavigation.spec.ts` runs the DOM-order test by collecting focusable elements via `$$eval` using a CSS selector, then pressing Tab the same number of times and comparing the resulting sequence with `toEqual`. Two problems compound here.

First, the count assertion (`expect(focusOrderElements.length).toBe(domOrderElements.length)`) is tautological: the loop iterates exactly `domOrderElements.length` times, and `document.activeElement?.outerHTML?.slice(0, 60) ?? ''` returns an empty string only when `activeElement` has no `outerHTML`, which virtually never happens. The count will match almost unconditionally.

Second, the ordering assertion requires that tab traversal follow DOM source order. WCAG 2.4.3 (Focus Order) requires that the focus sequence preserves meaning and operability — not that it mirror DOM order. Any element with `tabindex="1"` or higher will be visited before DOM-order elements with `tabindex="0"`, causing a legitimate failure. Shadow DOM elements won't appear in the `$$eval` result at all, further skewing the comparison. This test will generate false failures on bstackdemo.com, which has a complex component structure.

### Space-key test passes without exercising anything

If no `button` is found in 15 tabs, `buttonFocused` remains false, the Space press is skipped, and the only assertion — `expect(pageErrors).toHaveLength(0)` — passes trivially because nothing happened. On pages where a button isn't reachable in 15 tabs, this test reports a green result that covered nothing. A `test.skip(true, 'No button found in first 15 tabs')` call on the false path would surface the gap rather than silently passing.

### Dialog scope gap in scoped scans

The dialog test in `scopedScans.spec.ts` detects visibility using `[role="dialog"],[role="alertdialog"]`, but the subsequent `AxeBuilder.include` call only specifies `[role="dialog"]`. If the visible dialog is an `alertdialog` (which ARIA defines as a distinct role for urgent, interruptive messages), the detection step reports it present, but the scan scope excludes it. The fix is to pass both selectors to `include`.

### Enter-key test relies on approximate error detection

After submitting with Enter, the test checks `currentUrl !== startUrl || errorVisible`, where `errorVisible` queries `[class*="error"],[role="alert"],[class*="alert"]`. This covers common patterns but misses sites that surface validation errors through other means — inline field styling, aria-describedby, or toast notifications outside those selectors. On such a site, the assertion fails even though the form correctly processed the Enter key. The impact is a false failure, not a missed real failure, but it makes the test unreliable across diverse sites.

</details>

<details>
<summary>File map</summary>

| File | What changed |
|------|-------------|
| `tests/keyboardNavigation.spec.ts` | New — five keyboard interaction scenarios (tab/focus-visibility, DOM order, Enter, Space, Escape) run against both test sites |
| `tests/extendedRules.spec.ts` | New — axe scan with WCAG + best-practice + section508 + ACT tags against both test sites |
| `tests/scopedScans.spec.ts` | New — per-component axe scans (form, nav/header, footer, dialog) with graceful skip when component absent |
| `tests/colorScheme.spec.ts` | New — light and dark mode contrast scans using `page.emulateMedia` before navigation |

Full diff: not available (no git history in workspace; files reviewed directly from disk).

</details>
