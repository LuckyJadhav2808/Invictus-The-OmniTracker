# Invictus — Unslop Chart

## Product & Stack
- **Product:** Invictus — Personal Life, Habits, Tasks & Money OS (offline-first, student/daily-use productivity).
- **Platforms:** Universal Web + Android APK (`Next.js 16` + `React 19` + `Tailwind CSS v4` + `Capacitor 8`).
- **Top tasks:** Daily check-in & conquest score (`/today`), rapid expense/SMS logging & ledger (`/money`), habit streaks & gym/nutrition tracking (`/goals`), task capture & prioritization (`/tasks`).

## Brand & Theme Decisions (Do Not Flag as Slop)
- **Aesthetic:** Tactile Neobrutalism + Artifact Skeuomorphism (`ThermalReceiptSlip`, `RetroStickyScratchpad`, `MechanicalNumpad`, `WalletCardDeck`).
- **Palette:**
  - Canvas: `#FAF8F5` cream (light) / `#161514` obsidian ink (dark)
  - Ink border: `#161514` (light) / `#383531`–`#4A4640` (dark)
  - Primary accent: `#CEF431` electric lime
  - Positive / streak accent: `#03D26F` malachite emerald
  - Secondary accents: `#C084FC` lavender, `#F59E0B` amber, `#F43F5E` rose
- **Typography:** `Space Grotesk` (`font-heading font-black`) for display headings + `JetBrains Mono` (`font-mono tabular-nums`) for telemetry + `Inter` (`font-sans`) for body.
- **Mascot:** Strobi (`StrobiCompanion`) — playful pixel/vector companion with gear states (`gladiator`, `fitness`, `tasks`, `money`).

## Hierarchy Rule for Shadows & Borders
- **Hard ink borders (`2px solid #161514`) + hard shadows (`2.5px–4px` zero-blur):** Reserved for interactive buttons (`.neo-btn`), primary hero/cockpit anchors, and physical artifacts.
- **Quiet hairlines (`.neo-surface-quiet`, `1px solid #E8E5DF` / `#2A2724`, no hard shadow):** Used for dense repeating list rows (ledger transactions, habit rows, settings sections) so primary controls stay visually prominent.
- **No cyber/glassmorphism:** No neon glow shadows or decorative `backdrop-filter: blur()` on content cards (blur is only allowed on modal/sheet backdrops).

## Accepted Exceptions
- `tracked-caps-label`: Small uppercase monospace telemetry labels (`font-mono uppercase tracking-wider`) are intentional for Invictus's cockpit/receipt data aesthetic.
- `icon-tile`: Squircle category badges in `BelanjeTransactionRow` and `MoneyQuickActionsSheet` are intentional for fast visual category scanning, provided rows stay on quiet hairlines.
