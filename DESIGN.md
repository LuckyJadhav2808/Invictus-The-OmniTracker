# 🎨 Invictus `DESIGN.md` — Warm Minimal Tactile Edition

> **Design North Star:** *Calm paper, chunky stickers, bold display type, human warmth.*  
> **Reference Aesthetic:** Inspired by *Often Enough* — blending flat matte pastel surfaces, die-cut sticker illustrations, ultra-heavy condensed display headlines, generous whitespace, dashed inviting empty slots, and warm conversational copy.  
> **Zero-Compromise Mandate:** Every single Invictus feature (Scratchpad, Muscle Anatomy, Wallet Card Deck, Thermal Receipt, SMS Auto-Fetch, Cmd+K, Kanban, Eisenhower Matrix, Nutrition, Water, Sleep, Streaks, Cryo-Shields, Cloud Sync, Settings, Admin) stays 100% intact. We are redesigning **the visual language, hierarchy, copy, navigation, and modal ergonomics** — not cutting capabilities.

---

## 1. Audit: Why the Current UI Feels Mixed Up

A codebase audit of `src/app/globals.css`, `src/app/layout.tsx`, `src/components/shared/*`, and 27 App Router pages revealed four core mismatches:

| Problem | Current Codebase State | New `DESIGN.md` Direction |
| :--- | :--- | :--- |
| **Style Split-Personality** | Mixes soft SaaS hairlines (`#E8E5DF`), Tailwind drop shadows (`--shadow-md`), cyberpunk neon lime (`#CEF431`), heavy `2px` black borders, and `2.5px`–`4px` hard drop shadows on the same screen. | **One unified voice — zero neobrutalism:** 100% flat warm cream paper + borderless matte pastel hero cards + crisp white grouped list cards + die-cut sticker accents. All heavy black borders and hard offset drop shadows are completely eliminated across the entire app (including Scratchpad and Receipt). |
| **Font Soup (6 Fonts)** | Loads `Inter`, `Space Grotesk`, `JetBrains Mono`, `Caveat`, `Permanent Marker`, and `Architects Daughter`. | **3 purposeful fonts:** `Barlow Condensed` (900) / `Anton` (display titles & big hero numbers), `Plus Jakarta Sans` (calm warm UI body & labels), `JetBrains Mono` (tabular money/telemetry alignment). `Caveat` only inside the Sticky Scratchpad. |
| **Neon Fatigue & Chrome Density** | Bottom bar is black with neon lime (`#CEF431`); headers pack theme toggle, sync badge, XP, shields, bell, avatar, and sub-nav into tight mobile chrome. | **Maximum calm top bar:** 2 circular `44×44px` buttons (`⚙`/`<` left, `+`/`⋯` right). Everything secondary lives cleanly inside `Settings`, `⋯` overflow, or tap-to-open bottom sheets. |
| **Corporate / Sci-Fi Jargon** | Labels like *"Telemetry Cockpit"*, *"Execution Velocity"*, *"Cryo-Shield Protocol"*, *"Ambient Safe Pace"*, *"All systems healthy"*. | **Human, friendly copy:** Short, reassuring, conversational sentences like *"First up, Gym, anytime."*, *"Done without the app? It still counts."*, *"On days it's hard to start, we'll remind you of this."* |

---

## 2. Color System (Warm Paper + Sunlit Matte Pastels)

Zero pure black (`#000000`), zero neon lime (`#CEF431`), zero cold slate grays. Every neutral has a whisper of warm sand/espresso undertone.

### 2.1 Light Mode Foundation (Default)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--canvas` | `#FAF7F2` | App background — warm cream paper |
| `--surface` | `#FFFFFF` | Grouped settings cards, stat tiles, white icon circles on pastel screens |
| `--surface-recessed` | `#EFECE6` | Circular top-bar icon buttons on cream, dropdown pills, search inputs, disabled chips |
| `--divider` | `#F0ECE6` | `1px` internal row dividers *inside* grouped white cards |
| `--ink` | `#1B1917` | Primary text, display headlines, primary pill CTAs, active underline tabs |
| `--ink-muted` | `#6F6A62` | Subtitles, secondary descriptions, inactive tabs, metadata |
| `--ink-tertiary` | `#A39D94` | Placeholders, version footers, helper captions |
| `--accent-dot` | `#E85A34` | Tiny live date dot (`● 19 Dec`) and subtle attention dots |
| `--danger` | `#B83B3B` | Destructive text (`Delete my data`, delete confirmations) |

### 2.2 Domain & Routine Pastel Card Palette

Each major domain (and every user-created routine/habit) owns **one** matte pastel fill. **Zero border. Zero drop shadow.** When a user taps into a routine/habit or domain detail screen, that exact pastel floods the full top/screen background.

| Name | Token | Hex (Surface) | Ink | Paired Domains / Stickers |
| :--- | :--- | :--- | :--- | :--- |
| **Honey Gold** | `--pastel-gold` | `#E6BA62` | `#1B1917` | Gym & Strength, Morning Routine, Energy |
| **Blush Coral** | `--pastel-coral` | `#F2A79A` | `#1B1917` | Tasks, Reading, Focus, Study |
| **Sky Mist** | `--pastel-sky` | `#67C7E4` | `#1B1917` | Water / Hydration, Skincare, Care |
| **Sage Mint** | `--pastel-mint` | `#8FD1A2` | `#1B1917` | Habits Overview, Money Safe Pace, Growth |
| **Warm Lavender** | `--pastel-lavender` | `#C5B4E3` | `#1B1917` | Recovery, Sleep, Mood Journal, Reflection |
| **Soft Butter** | `--pastel-butter` | `#F3D87B` | `#1B1917` | Nutrition / Meals, Sticky Scratchpad |
| **Rose Petal** | `--pastel-rose` | `#EFA8C4` | `#1B1917` | IOUs / Split Bills, Subscriptions, Alerts |

### 2.3 Dark Mode (Warm Espresso Obsidian)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--canvas` | `#171513` | Warm dark charcoal background |
| `--surface` | `#221F1C` | Elevated cards & bottom sheets |
| `--surface-recessed` | `#2D2925` | Pills, icon buttons, search fields |
| `--divider` | `#322E2A` | Subtle `1px` internal row lines |
| `--ink` | `#FAF7F2` | Primary cream ink & active pill buttons |
| `--ink-muted` | `#A9A298` | Secondary warm stone text |
| `--pastel-*` | `20%–26% opacity tint` over `#221F1C` | Keeps domain color identity calm and eye-safe at night |

> **Contrast Rule:** Every text/background pairing must pass WCAG AA (`≥ 4.5:1` for body text, `≥ 3:1` for large `≥ 24px` display type). `#1B1917` on all 7 light pastels easily clears `6.5:1–10.5:1`.

---

## 3. Typography System

Replace the 6-font stack with a tight, iconic **3-font editorial pairing** (plus `Caveat` strictly scoped to the Sticky Scratchpad).

| Role | Font Family | Weight | Size / Line-Height | Tracking | Example |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Title** | `Anton` (or `Barlow Condensed`) | `400` / `900` | `44–52px` / `0.95` | `-0.02em` | `"Today"`, `"Gym"`, `"Settings"`, `"No routines yet."` |
| **Card Hero Stat** | `Anton` (or `Barlow Condensed`) | `400` / `900` | `32–44px` / `1.0` | `-0.01em` | `"0"`, `"New"`, `"₹1,240"`, `"78%"` |
| **Section Heading** | `Plus Jakarta Sans` | `600` (SemiBold) | `20–22px` / `1.2` | `-0.015em` | `"Recent days"`, `"Each task"`, `"Jars"` |
| **Card Title / Row** | `Plus Jakarta Sans` | `500–600` | `16–17px` / `1.3` | `-0.01em` | `"Save your routines"`, `"Add a day you did it"` |
| **Body / Lead Copy** | `Plus Jakarta Sans` | `400–500` | `15–16px` / `1.45` | `0` | `"First up, Gym, anytime."`, `"Done without the app? It still counts."` |
| **Meta / Caption** | `Plus Jakarta Sans` | `500` | `13px` / `1.35` | `0` | `"Every day · Anytime"`, `"usual time after 3 runs"` |
| **Numeric Telemetry** | `JetBrains Mono` | `600` | `12–14px` | `tabular-nums` | Money amounts, timers, set/rep tables, dates |
| **Handwritten Note** | `Caveat` | `600` | `18–22px` / `1.3` | `0` | *Strictly inside `RetroStickyScratchpad`* |

---

## 4. Shape, Spacing, Borders & Elevation

### 4.1 Spacing Grid (4px base, generous breathing room)
- **Screen horizontal padding:** `20px` (`px-5`) mobile, `32px` desktop.
- **Vertical section gap:** `24px–28px` (`space-y-6` / `space-y-7`).
- **Card internal padding:** `20px` (`p-5`) for hero pastel cards, `16px–20px` (`p-4`/`p-5`) for white stat tiles, `14px 16px` for grouped list rows.
- **Bottom clearance:** `calc(5.5rem + env(safe-area-inset-bottom, 0px))` on mobile.

### 4.2 Radius Scale
| Element | Radius |
| :--- | :--- |
| Full-screen sheet modal | `rounded-t-[32px]` |
| Hero pastel routine/domain card | `rounded-[28px]` |
| Grouped white settings/form card | `rounded-[24px]` |
| Small 2-up white stat tile | `rounded-[22px]` |
| Dashed empty/add slot | `rounded-[20px]` (square sticker picker: `rounded-[24px]`) |
| Primary CTA / Dropdown pill / Circle button | `rounded-full` |

### 4.3 Elevation Rules (Zero Neobrutalism, Zero Mixed Shadows)
- **Flat by default:** Cards on `#FAF7F2` cream sit **completely flat** with `#FFFFFF` fill or pastel tint — **zero dark borders, zero hard offset drop shadows**.
- **Die-cut Stickers ONLY:** `filter: drop-shadow(0 4px 8px rgba(27, 25, 23, 0.12))` + crisp `4px` white SVG/outline border.
- **Floating Bottom Nav Pill:** Soft ambient float `shadow-[0_8px_28px_rgba(27,25,23,0.12)]` on light cream/white glass (`bg-white/95`).
- **Scratchpad & Receipt:** Restyled into warm soft paper surfaces (`#F3D87B` butter note & crisp `#FFFFFF` perforated receipt) with **gentle ambient elevation** (`0 6px 20px rgba(27,25,23,0.08)`), zero black ink borders, zero offset shadows.

---

## 5. Signature Playful Elements: Stickers, Doodles & Strobi Redesign

### 5.1 Die-Cut Sticker Icon System
- Every domain tile, routine card, and empty-state hero uses a **die-cut sticker** (chunky white outer outline, gentle `-6°` to `+8°` playful tilt).
- On pastel cards, the sticker **breaks the top-right corner boundary** (`-top-6 -right-2`), giving the card instant tactile personality.
- Built as a reusable `<StickerBadge />` component supporting emoji, custom SVG icons, and Strobi sprites with unified white die-cut framing.

### 5.2 Hand-Drawn Doodle System
Minimal warm-ink line doodles (`stroke="#1B1917"`, `1.75px` rounded stroke, zero glow):
- **Progress Jars ("Jars" metaphor):** Visual mason jar that fills with glowing pastel marbles/pills for every completed session/day (seen on Habit Detail & Savings Vault!).
- **Empty State Trios:** 3 overlapping tilted pastel squircle stickers (like the reference's sun / books / bubbles) above bold centered/left-aligned condensed copy.
- **Onboarding Arrows & Sparkles:** Subtle guiding doodles pointing to interactive controls.
- **Dashed Invite Slots:** `border-2 border-dashed border-[#1B1917]/25` for `+ Add your why`, `+ Add the first task`, and sticker picker squares.

### 5.3 Strobi Mascot Redesign ("Sticker Strobi")
Retire the neon/cyberpunk robot aesthetic. Redesign `StrobiCompanion` as a **chunky die-cut matte vinyl sticker**:
- **Silhouette:** Soft rounded squircle pebble head/body wrapped in a crisp `3.5px` white sticker border (zero blur aura, zero neon glow).
- **Face:** Minimal expressive dot/arc eyes + warm curved smile (keeps GPU pointer-follow eye glance and CSS idle blink).
- **Palette Themes:** Matches the 7 matte pastel domain colors (`Honey Gold`, `Blush Coral`, `Sky Mist`, `Sage Mint`, `Warm Lavender`, `Soft Butter`, `Rose Petal`).
- **Domain Props (removable mini-stickers):**
  - `gym`: Tiny retro sweatband
  - `habits`: Little green sprout leaf
  - `tasks`: Tiny yellow pencil tucked by ear
  - `money`: Mini coin/piggy badge
  - `recovery`: Sleepy crescent nightcap
  - `study`: Tiny round glasses
- **Usage:** Appears playfully in Onboarding, Empty States, Milestone Toasts, and as a subtle `32px` tappable buddy in the Today/Habits header corner. Never overlaps metrics or gauges!

---

## 6. Component Grammar: Buttons, Tabs, Nav & Containers

### 6.1 Button Hierarchy (Exactly 4 Tiers)
1. **Primary Pill CTA:** Solid charcoal `bg-[#1B1917] text-[#FAF7F2] rounded-full h-14 px-8 font-semibold text-[16px] active:scale-[0.98]`. Used for *one* main action per screen/sheet (`"Make a routine"`, `"Save"`, `"Upgrade"`).
2. **Circular Top-Bar Button:** `size-11 (44px) rounded-full flex items-center justify-center`.
   - On cream root pages: `bg-[#EFECE6] text-[#1B1917]` (Settings `⚙`) and `bg-[#1B1917] text-[#FAF7F2]` (Add `+`).
   - On pastel detail pages / sheets: `bg-white text-[#1B1917]` (`<` back, `⋯` overflow, `✕` close).
3. **Dashed Invite Button:** `border-2 border-dashed border-[#1B1917]/25 rounded-[20px] px-4 py-3.5 text-[15px] font-medium text-[#1B1917] hover:border-[#1B1917]/45`. Used for `+ Add your why`, `+ Add the first task`, empty sticker slot.
4. **Compact Dropdown Pill:** `bg-[#EFECE6] rounded-full px-3.5 py-2 text-[14px] font-medium flex items-center gap-1.5` (e.g., `Every day ⌄`, `Off ⌄`).

### 6.2 Inline Underline Tabs (Sub-Navigation)
Replace noisy boxed tab bars with clean **inline underline tabs** on detail pages and domain sub-views:
- Inactive: `#1B1917/45` medium text
- Active: `#1B1917` semibold text + `3px` tall rounded `#1B1917` bottom bar (smooth `layoutId` slide, 180ms ease-out).
- Example: `Today | History` on Habit/Routine detail; `Habits | Gym | Diet | Stats` on `/goals`; `Overview | Budgets | IOUs | Vault` on `/money`.

### 6.3 Navigation Shell
- **Mobile Bottom Nav (Floating Warm Pill):**
  - `bg-white/95 dark:bg-[#221F1C]/95` (no more black+neon bar!), soft shadow, subtle `1px` border `#E8E3DA`.
  - 4 clean spaces: **Today**, **Habits**, **Tasks**, **Money**.
  - Center **solid charcoal `+` circle** (`#1B1917` with white `+`) opens the context-aware Quick Add sheet (and keeps long-press / swipe Half-Flower quick radial menu!).
  - Active tab: solid `#1B1917` icon + tiny warm dot underneath (zero neon lime).
- **Desktop Sidebar:**
  - Warm cream `#FAF7F2` with crisp `1px` `#EAE5DC` right divider.
  - Invictus logo + sticker mark at top, solid charcoal `Quick Log  ⌘K` pill button, 4 Core Spaces + `Analytics` & `Settings`, profile & theme toggle at bottom.

### 6.4 Production-Level Modal vs. Page Architecture

> **The 1-Second Rule:**  
> - **Modal / Sheet** = **Entry, Picker, Quick Action, or Confirmation** (focused task you finish in 5–30 seconds and return right back to where you were).  
> - **New Page** = **Whole New Feature, Browseable History, or Deep Multi-View Workspace** (something you spend minutes in, bookmark, link to, or navigate back from).

This mirrors how top production apps (Apple iOS, Things 3, Linear, Hevy, Often Enough) keep apps feeling calm, fast, and predictable:

| Container | When Production Apps Use It | Header Chrome | Invictus Examples |
| :--- | :--- | :--- | :--- |
| **Root Tab Page** *(New Page)* | Top-level daily spaces anchored in Bottom Nav / Sidebar. | `⚙` left, `+` right, huge `Anton` title + `● Date`. | `/today`, `/goals`, `/tasks`, `/money`, `/settings` |
| **Feature / Sub-Page** *(New Page)* | A **whole new feature** with its own layout, search, charts, or sub-views (deep-linkable, supports back stack). | `<` back circle left, title or `⋯` right, optional underline tabs. | `/goals/gym`, `/goals/nutrition`, `/goals/recovery`, `/goals/analytics`, `/goals/habits` (full vault), `/tasks/kanban`, `/tasks/matrix`, `/tasks/projects`, `/tasks/archive`, `/money/budgets`, `/money/categories`, `/money/subscriptions`, `/money/analytics`, `/profile`, `/analytics`, `/admin` |
| **Color-Flood Detail Page** *(New Page)* | Inspecting a single item's rich history, stats, tasks, and progress jars. | Full-bleed domain pastel, white `<` left, white `⋯` right, giant title + corner sticker, `Today \| History` tabs. | `/goals/[habitId]`, Muscle Activation Anatomy viewer |
| **Full-Screen Sheet Modal** *(Entry Modal)* | **Creating or editing** a multi-field object without losing scroll/tab context behind it. | `✕` circle left, centered muted title, `Save` charcoal pill right. | New/Edit Habit or Routine, New/Edit Task, New Workout Routine, Add/Edit Expense or Income, Bulk Expense / OCR Scan, Body Profile editor |
| **Vaul Bottom Sheet** *(Quick Modal)* | Fast **single-step pickers, filters, quick-logs, or contextual menus** within thumb reach. | Drag handle, short title + `✕` right. Dismisses with swipe down. | Emoji/Sticker picker (`Fits "Gym"`), Repeat/Reminder pickers, Quick Water (`+250ml`), Quick Meal log, Sticky Scratchpad drawer, Evening Closeout drawer, Filters, Calculator, PDF Export options, Transaction Receipt detail, Full Ledger quick-drawer |
| **Centered Alert Dialog** *(Confirm Modal)* | **Irreversible destructive actions ONLY** — forces deliberate tap. | Compact white `rounded-[28px]` card, clear headline + Cancel/Delete pills. | `Delete my data`, Delete habit, Delete workout routine, Delete transaction |

**Modal vs. Page Anti-Patterns (Never Do These):**
- ❌ Never open a **full new page** just to pick a date, emoji, category, reminder time, or log a glass of water.
- ❌ Never trap a **whole multi-tab feature** (like Kanban, Budget Envelopes, Analytics, or Subscriptions) inside a modal or tiny drawer.
- ❌ Never stack **modal on top of modal on top of modal** (max 1 parent sheet + 1 compact picker sheet).
- ❌ Never use a **centered popup dialog** for forms — forms always use a Full-Screen Sheet (multi-field) or Bottom Sheet (1–3 fields).

---

## 7. Copywriting & Tone Guide

| Avoid (Old Jargon) | Use Instead (Human & Warm) |
| :--- | :--- |
| `"Execution Matrix"` | `"Today's plan"` |
| `"Telemetry Cockpit"` | `"Your summary"` |
| `"Ambient Daily Safe Pace"` | `"Safe to spend today"` |
| `"Cryo-Shield Vault (2/2)"` | `"Streak savers (2 left)"` |
| `"Habit Analytics & Completion Rate"` | `"Recent days"` / `"0 times done"` / `"usual time after 3 runs"` |
| `"No records match active query"` | `"Nothing here yet."` + clear button |
| `"Configure motivation anchor"` | `"Why this routine?"` → *"On days it's hard to start, we'll remind you of this."* |
| `"Log offline execution"` | `"Add a day you did it"` → *"Done without the app? It still counts."* |
| `"0 active routines configured"` | `"No routines yet."` → `[Make a routine]` |

---

## 8. Page-by-Page Redesign Blueprint (Every Route)

### 8.1 Auth & Onboarding
- **`/onboarding`** — Warm cream paper canvas. Phase 1: Strobi sticker + 3 playful tilted floating stickers + bold `Anton` value headline + `[Get started]` charcoal pill. Phase 2: Interactive setup in clean grouped white cards (pick starter habits with stickers, pick daily spending limit, pick cash balance, toggle SMS auto-fetch, customize Strobi pastel color & face).
- **`/login` & `/signup`** — Centered clean white grouped card on warm cream `#FAF7F2`, sticker Strobi peeking above top edge, subtle hand-drawn doodles in corners, single charcoal pill CTA, clean Guest Mode link below.

### 8.2 Today (`/today`)
- **Top Bar:** `⚙` (links to `/settings`) left · `+` charcoal circle right. (Desktop keeps `⌘K` Quick Log.)
- **Hero Header:** Huge `Anton` `"Today"` on left, `● 19 Dec / Saturday` on right.
- **Friendly Lead Line:** `"First up, [sticker] Gym, anytime."` (dynamic based on next due habit/task).
- **Focus Deck (Pastel Cards):** Horizontal/vertical stack of **borderless pastel cards** with corner-popping die-cut stickers:
  - Next Routine/Habit card (Honey Gold `#E6BA62`) — shows title, schedule, `"New · not done yet"` or streak count.
  - Today's Top Tasks card (Blush Coral `#F2A79A`) — compact tappable checkboxes.
  - Safe to Spend card (Sage Mint `#8FD1A2`) — today's safe spend number + quick `+` expense.
- **Agenda Strip:** Clean `HorizonWeekStrip` (subtle pills, active day charcoal).
- **Chronological Agenda & Evening Closeout:** Grouped white card list of today's timeline + warm `"Wrap up your day"` pill opening `EveningCloseoutDrawer` (mood + reflection + tomorrow preview).
- **Retro Sticky Scratchpad:** Preserved! Triggered by a playful tilted yellow butter-sticky peek tab (`#F3D87B`) that opens `RetroStickyScratchpadDrawer` with `Caveat` handwriting & smart NLP auto-parsing (habits/tasks/expenses!).
- **Empty State:** 3 tilted pastel squircle stickers + `"No routines yet."` + `[Make a routine]` charcoal pill.

### 8.3 Habits & Body Space (`/goals/*`)
- **`/goals` (Habits Main):**
  - Top bar `⚙`/`+`, huge `"Habits"` title + `● Date`, underline tabs `Habits | Gym | Diet | Stats`.
  - Clean Hero Card (Sage Mint `#8FD1A2`): dominant `Anton` completion % + minimal arc/dot gauge + compact streak saver chip (`2 savers`).
  - 7-day horizontal date scrubber.
  - Clean filter pills (`All | Due | Done`) + grouped white card list of habit rows (`44px` checkboxes, swipe actions, tap to expand 7-day strip / edit / analytics).
  - 4 Pastel Sticker Door Tiles (compact 2×2 or horizontal row): **Water** (`#67C7E4`), **Body** (`#E6BA62`), **Alerts** (`#EFA8C4`), **Sleep & Mood** (`#C5B4E3`) — each opens its dedicated Bottom Sheet!
- **`/goals/[habitId]` (Routine/Habit Detail — THE SIGNATURE REFERENCE SCREEN):**
  - **Full-bleed pastel background** matching the habit's color!
  - Top bar: white `<` circle left, white `⋯` circle right.
  - Giant `Anton` title + big white-outlined sticker popping on right + dashed `+ Add your why` pill (turns into quote once set) + `"Every day · Anytime"` caption.
  - Inline underline tabs: `Today | History`.
  - `Today` tab: Routine checklist tasks with `+ Add a task` dashed button, active timer if timed.
  - `History` tab: `"Recent days"` heading → white pill row `⊕ Add a day you did it` (*"Done without the app? It still counts."*) → 2-up white stat tiles (`0 times done`, `— usual time after 3 runs`) → `"Each task · usually takes"` breakdown → **Visual `"Jars"` mason jar filling with pastel marbles**!
- **`/goals/habits`** — Full uncapped Habits Vault list with search & archive toggle.
- **`/goals/gym`** — Honey Gold `#E6BA62` hero banner, live rest timer Dynamic Island pill, horizontal day-of-week scrubber, grouped white exercise rows with `44px` set checkboxes, `"Inspect muscles"` tile opening **interactive `HumanMuscleAnatomy`**, exercise form guide sheet (`ExerciseGuideModal`).
- **`/goals/nutrition`** — Soft Butter `#F3D87B` macro summary hero card (Cal, Protein, Carbs, Fat), grouped white meal accordion rows (`Breakfast`, `Lunch`, `Dinner`, `Snack`), water quick-add chip opening Water sheet.
- **`/goals/recovery`** — Warm Lavender `#C5B4E3` hero, sleep duration + active burn tiles, `MoodJournalWidget` daily reflection card with sticker mood selector.
- **`/goals/analytics`** — Clean heatmap matrix (pastel intensity ramp, zero neon), 7D/30D/90D bar chart card, streaks & milestone trophies.

### 8.4 Tasks Space (`/tasks/*`)
- **`/tasks` (Primary List):** Huge `"Tasks"` title, underline tabs `List | Board | Matrix | Projects`. Blush Coral `#F2A79A` focus summary card, grouped white task rows with crisp priority dots, swipe-to-complete, tap-to-edit full sheet.
- **`/tasks/kanban`** — Calm warm columns on cream canvas, clean white draggable cards with subtle pastel category pills (no harsh double borders).
- **`/tasks/matrix`** — 2×2 Eisenhower grid rendered in 4 distinct matte pastel cards (`Do First` Coral, `Schedule` Sky, `Delegate` Butter, `Later` Recessed Cream).
- **`/tasks/projects`** — Project cards with corner stickers, progress pill bars, task counts.
- **`/tasks/archive`** — Calm searchable history of finished tasks with 1-tap restore.

### 8.5 Money Space (`/money/*`)
- **`/money` (Overview):** Huge `"Money"` title, underline tabs `Overview | Budgets | IOUs | Vault`.
  - **Preserved `WalletCardDeck`** restyled gently in warm matte obsidian/cream/sage (privacy eye toggle, Scan/Add/Calc/Refill squircles, Cash Till Refill intact!).
  - Clean `"Safe to spend today"` Sage Mint ribbon with Strobi coin sticker.
  - 4 Pastel Door Tiles: **Limits** (`#E6BA62`), **Analytics** (`#67C7E4`), **Calculator** (`#F3D87B`), **Export PDF** (`#EFA8C4`).
  - **Recent Activity Glance** (5-row white grouped card) + `"See all"` pill opening the Full Ledger Bottom Sheet (with search, category chip rail, payment method filters, SMS pending banner).
  - **Thermal Receipt Slip** preserved as a tactile physical artifact inside transaction inspection (`TransactionDetailModal`).
- **`/money/budgets`** — Grouped white category envelope rows with soft pastel progress bars + template pack picker modal.
- **`/money/categories`** — Category manager with pastel color picker & sticker/emoji picker sheet.
- **`/money/subscriptions`** — Clean recurring bills cards with due-date dots & monthly total hero card.
- **`/money/analytics`** — Warm pastel Recharts cashflow & spend breakdown with 7D/30D/90D switcher.
- **IOUs (`?tab=debts`) & Vault (`?tab=vault`)** — Rose Petal `#EFA8C4` IOU summary + clean friend rows; Sage Mint `#8FD1A2` savings jars (**visual filling Jar doodle** for every savings goal!).

### 8.6 Settings, Profile, Analytics Hub, Quick-Log & Admin
- **`/settings` — MATCHES THE REFERENCE SCREEN 1:1:**
  - Huge `Anton` `"Settings"` headline on `#FAF7F2` cream.
  - Stacked **borderless white rounded-[24px] grouped cards** with subtle `1px` `#F0ECE6` row dividers, `36px` soft-tinted icon circles, right chevrons `>`:
    - Card 1: **Save your routines / Account & Cloud Sync** (`Not signed in · on this phone only` or synced status)
    - Card 2: **Reminders and alarms** (badge showing off settings count)
    - Card 3: **Appearance & Mascot** (`Theme · Pastel · Strobi buddy`) + **Sounds** (`Sound effects on`)
    - Card 4: **Bank SMS Auto-Fetch & Merchant Rules**
    - Card 5: **Send feedback / Report issue**, **Check for updates**, **Diagnostics**, **Privacy policy**
    - Card 6: Centered destructive red text row: **`Delete my data`**
    - Footer: `Version 1.8.11` · `Open-source licences`
- **`/profile`** — Sticker Strobi avatar hero, yearly activity matrix (warm pastel ramp), achievement badges.
- **`/analytics`** — Unified cross-domain overview (Habits + Tasks + Money) in calm pastel summary cards.
- **`/quick-log`** — Ultra-fast standalone capture page for mobile home-screen shortcut (1-tap expense, habit, task, water, note).
- **`/admin`** — Clean operational console using the same grouped white card system (Announcements, Issue Reports, Users, In-App CI/CD).

---

## 9. Motion Rules (Tactile & Calm)
- **Animate only `transform` and `opacity`** (60fps mobile GPU friendly).
- **Never scale from 0:** Use `scale(0.95) → scale(1)` with spring `{ stiffness: 420, damping: 32 }`.
- **Durations:** Tap press `120ms`, sheet/modal slide `220ms–280ms`, tab underline slide `180ms`.
- **Stickers:** Gentle playful wobble on tap/mount only — zero idle infinite bouncing loops.
- **Always respect `prefers-reduced-motion`.**

---

## 10. Implementation Sequence (Safe, Zero-Regression Phases)
1. **Foundation Tokens & Fonts** — Update `layout.tsx` (`Anton` + `Plus Jakarta Sans` + `JetBrains Mono` + `Caveat`) and `globals.css` warm cream + matte pastel tokens.
2. **Core Primitives & Sticker System** — `<StickerBadge />`, `<PastelCard />`, `<GroupedListCard />`, `<UnderlineTabs />`, `<ProgressJar />`, redesigned `StrobiCompanion`, updated `BottomNav` & `Sidebar`.
3. **Settings & Habit Detail Proof-of-Craft** — Redesign `/settings` and `/goals/[habitId]` first (1:1 match to reference to lock quality bar).
4. **Core Daily Loop** — `/today` (with Sticky Scratchpad restyled) → `/goals` → `/tasks` → `/money`.
5. **Sub-Pages & Modals** — Gym/Anatomy, Nutrition, Recovery, Budgets, IOUs, Vault, Onboarding/Login, Profile, Admin, all Create/Edit sheets.
6. **Verification** — `npx tsc --noEmit`, `npx vitest run src`, and visual QA against every item in `FEATURES.md`.
