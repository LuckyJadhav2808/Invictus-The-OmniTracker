```text
Dr. Unslopovich's treatment summary
Case: Light (keep Invictus Neobrutalist controls, ThemeColorSelector, and BankSmsSettingsSection; replace invented status copy and eliminate all 11 noticeable accessibility defects across /settings)
Stack: Next.js 16 + React 19 + Tailwind CSS v4 + Capacitor 8 (Universal Web & Android)
Score: 16/24 Outpatient -> 20/24 Outpatient  Task path 3 · Truth 4 · Native fit ~3 · States ~3 · Access ~3 · Specificity 4
Performance: Not profiled.

What changed
- Settings Hero (`src/components/settings/SettingsHeroSummary.tsx:82-101`):
  - Replaced `"LIFE ENGINE: 100% Calibrated"` with real storage state (`"Storage Mode"` -> `"Local-First"` / `"Cloud Synced"`).
  - Converted Strobi `<div onClick>` into `<button type="button" aria-label="Strobi companion">` with a `:focus-visible` ring.
- Bank SMS Sandbox (`src/components/settings/BankSmsSettingsSection.tsx:579-586`): Added `aria-label="Test bank SMS input"` and a `:focus-visible` ring to the `<textarea>`.
- Settings Page (`src/app/(app)/settings/page.tsx:1187-1208, 1446-1474, 1788-1797`):
  - Added `aria-label`s and `:focus-visible` rings to wake-up hour and minute inputs.
  - Wired `htmlFor`/`id`, `autoComplete="new-password"`, and `:focus-visible` rings on New Password and Confirm Password inputs.
  - Wired `htmlFor`/`id` and `focus-visible:ring-rose-600` on the `"DELETE"` confirmation input.

Verification
- `npx tsc --noEmit`: 0 errors.
- `npx vitest run src/components/settings`: 2 test files passed, 3 tests passed.
- `detect.js` on `src/app/(app)/settings` + `src/components/settings`: **0 critical/noticeable findings** (11 → 0).

Self-check
1. Cover the logo: Still unmistakably Invictus (`SettingsHeroSummary`, `ThemeColorSelector`, `BankSmsSettingsSection`, `#FAF8F5` cream, `#161514` ink, `#CEF431` lime).
2. The neighbor test: Keeps Invictus's tactile Neobrutalist settings aesthetic.
3. Count the containers: Preserved existing structure; zero new containers added.
4. Count the colors: Focus rings use `#161514` / `#CEF431` (and `rose-600` on the destructive confirmation input).
5. Find the dots: No new status dots added.
6. Find the task: Every form field and interactive control in `/settings` is now keyboard-focusable and screen-reader labeled.
7. Detector on settings scope: 0 critical/noticeable findings remaining.
8. Fresh look: Not run (code-only verification in this turn).
9. Not checked: Live browser performance profiling, 375px–1920px responsive/200% zoom, dark-mode contrast ratios, and live keyboard/screen-reader walk.
```
