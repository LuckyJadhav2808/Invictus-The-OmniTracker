# 📋 Invictus `FEATURES.md` — Zero-Loss Feature Preservation Checklist

> **Mandate:** Every single feature, modal, drawer, widget, setting, shortcut, and background capability in Invictus MUST survive the UI redesign. Check off `[x]` only after visually & functionally verifying it in the new `DESIGN.md` interface.  
> **Source of Truth:** Audited directly from `src/app/**`, `src/components/**`, `src/navigation/registry.ts`, and `docs/redesign/FEATURE_LEDGER.md`.

---

## 0. Global Shell, Navigation & System Features

- [ ] **SYS-01** Desktop persistent `Sidebar` (Today, Habits, Tasks, Money, Analytics, Settings, Profile, Admin if authorized, Sign Out, Theme Toggle)
- [ ] **SYS-02** Mobile `BottomNav` floating pill (4 spaces: Today, Habits, Tasks, Money + Center `+` Quick Add)
- [ ] **SYS-03** `HalfFlowerMenu` radial quick-add trigger & `DesktopDiagonalFlowerMenu`
- [ ] **SYS-04** Global context-aware `ActionSheet` (`invictus:open-action-sheet`)
- [ ] **SYS-05** Global `QuickActionModal` (`invictus:open-quick-actions`)
- [ ] **SYS-06** Lazy-mounted `CommandPalette` (`Cmd+K` / `Ctrl+K`) with multi-intent NLP parsing
- [ ] **SYS-07** `OmniWidgetSync` background Android home-screen widget sync
- [ ] **SYS-08** `NativeBackHandler` Android back-button / modal stack handling
- [ ] **SYS-09** `AutoUpdateBanner` & `UpdateCheckModal` in-app APK updater
- [ ] **SYS-10** `GlobalAnnouncementBanner` admin broadcast banner
- [ ] **SYS-11** `OfflineStatusBanner` offline/reconnecting indicator
- [ ] **SYS-12** `SafeModeScreen` crash-loop watchdog recovery UI
- [ ] **SYS-13** `CloudSyncDrawer` manual/status cloud sync drawer
- [ ] **SYS-14** `SoundFX` audio feedback + haptic vibration toggle
- [ ] **SYS-15** `ConfettiCelebration` burst on streak/goal milestones
- [ ] **SYS-16** Scroll-to-top on re-tapping active nav tab + scroll reset on route change
- [ ] **SYS-17** `InvictusLoadingScreen` & route-level `loading.tsx` skeletons
- [ ] **SYS-18** `error.tsx` route error boundaries (`/app`, `/money`)

---

## 1. Auth & Onboarding (`/onboarding`, `/login`, `/signup`)

- [ ] **ONB-01** `OnboardingValueTour` value intro slides
- [ ] **ONB-02** `OnboardingInteractiveSetup` — starter habit selection
- [ ] **ONB-03** `OnboardingInteractiveSetup` — daily budget limit & initial cash balance
- [ ] **ONB-04** `OnboardingInteractiveSetup` — SMS auto-fetch toggle
- [ ] **ONB-05** `OnboardingInteractiveSetup` — Strobi mascot color theme & expression customization
- [ ] **ONB-06** Skip onboarding to login (`invictus_onboarded`)
- [ ] **AUTH-01** Login form (email/password + error states)
- [ ] **AUTH-02** Signup form (with onboarding handoff `?tab=signup&from=onboarding`)
- [ ] **AUTH-03** Guest mode offline-first entry (`invictus_guest_mode`)
- [ ] **AUTH-04** `AuthDoodles` & `DoodleInvictusTitle` playful artwork (restyled to warm ink/pastel stickers)

---

## 2. Today (`/today`)

- [ ] **TOD-01** `TodayHeroPager` / Dynamic focus deck (next up habit, top tasks, safe-to-spend)
- [ ] **TOD-02** `HorizonWeekStrip` 7-day interactive day switcher
- [ ] **TOD-03** `TodayTopHabitsMomentum` quick habit check-offs with streak counts
- [ ] **TOD-04** `TodayChronologicalAgenda` combined timeline of habits, tasks, meals, workouts
- [ ] **TOD-05** `TodayDoorTileRow` quick portal tiles
- [ ] **TOD-06** `TodayQuickExpenseModal` fast expense logging from Today
- [ ] **TOD-07** `RetroStickyScratchpad` & `RetroStickyScratchpadDrawer` — handwritten note capture + NLP parsing into habits/tasks/expenses
- [ ] **TOD-08** `GladiatorCloseoutCard` & `EveningCloseoutDrawer` — evening review, mood, journal reflection
- [ ] **TOD-09** `QuickThoughtsWidget` quick thought capture
- [ ] **TOD-10** `useTodayCockpitViewModel` data aggregation preserved verbatim
- [ ] **TOD-11** Empty state (`No routines yet.` + `[Make a routine]`)
- [ ] **TOD-12** Standalone `/quick-log` route for instant mobile capture

---

## 3. Habits & Body Space (`/goals/*`)

### 3.1 Habits Main (`/goals`) & All Habits (`/goals/habits`)
- [ ] **HAB-01** Sub-nav tabs: `Habits | Gym | Diet | Stats`
- [ ] **HAB-02** `HabitsHeroPager` / `BeadedAmphitheaterArcGauge` (completion %, 7-day velocity, active streak)
- [ ] **HAB-03** XP / Level chip & Cryo-Shield (Streak Savers) inventory + vault drawer
- [ ] **HAB-04** `HabitsDateStrip` 7-day scrubber with jump-to-today
- [ ] **HAB-05** Filter chips (`All | Due | Done`) + reps counter
- [ ] **HAB-06** `HabitListRow` — 44px checkbox, streak flame, reminder time, swipe-right complete, swipe-left edit/delete
- [ ] **HAB-07** Row tap expand drawer (7-day dots, Skip, Edit, Delete, View Analytics link)
- [ ] **HAB-08** List capping + `"See all N habits"` progressive reveal → `/goals/habits`
- [ ] **HAB-09** Overflow menu: `"Check All Due"`, Density toggle (Cards/Compact/Grid), Sound toggle
- [ ] **HAB-10** `HabitChoiceModal` (Template Vault vs. Custom) + `TemplateSelectionModal`
- [ ] **HAB-11** `NewHabitForm` (Create & Edit habit — emoji/sticker picker, "Why this routine?", Repeat, Reminder, Tasks/sub-steps)
- [ ] **HAB-12** `DeleteConfirmationModal` for habit deletion + Undo toast on delete
- [ ] **HAB-13** `DoorTileRow` 4 sheets: Water (`QuickWaterModal`), Body Profile, Reminders (`ReminderManagerModal`), Sleep & Mood (`Recovery` sheet)
- [ ] **HAB-14** `WaterTracker` — +250ml / +500ml quick add, custom amount, daily target setting
- [ ] **HAB-15** `StrobiPartnerStage` / `HabitCompanionSprite` buddy integration (restyled sticker Strobi)

### 3.2 Habit / Routine Detail (`/goals/[habitId]`)
- [ ] **HDT-01** Full-bleed pastel color canvas matching the habit's assigned color
- [ ] **HDT-02** Back `<` circle + Overflow `⋯` circle (Edit, Pause/Skip, Archive, Delete)
- [ ] **HDT-03** Large `Anton` title + corner die-cut sticker + dashed `+ Add your why` slot + schedule caption
- [ ] **HDT-04** Inline underline tabs: `Today | History`
- [ ] **HDT-05** `Today` tab: task/sub-step checklist, quick completion, timer if configured
- [ ] **HDT-06** `History` tab: `"Add a day you did it"` backfill action, `times done` & `usual time after 3 runs` stat tiles, per-task duration breakdown, visual **Jars** progress fill

### 3.3 Gym & Routines (`/goals/gym`)
- [ ] **GYM-01** `DynamicIslandDock` live rest timer countdown + duration controls
- [ ] **GYM-02** Day-of-week routine scrubber (Mon–Sun)
- [ ] **GYM-03** `GymRoutineTracker` — exercise rows, progressive overload sets/reps/weight, 44px set checkboxes
- [ ] **GYM-04** `GymChoiceModal` — workout presets & searchable exercise library (with `VList` virtual scroll)
- [ ] **GYM-05** `QuickWorkoutModal` — fast workout session logging
- [ ] **GYM-06** `ExerciseGuideModal` — form cues, target muscles, instructions
- [ ] **GYM-07** `HumanMuscleAnatomy` — interactive front/back muscle load visualization (L2 sheet/screen)
- [ ] **GYM-08** Delete routine confirmation dialog

### 3.4 Nutrition (`/goals/nutrition`)
- [ ] **NUT-01** Macro targets hero (Calories, Protein, Carbs, Fat)
- [ ] **NUT-02** `MealTracker` — Breakfast, Lunch, Dinner, Snack grouped accordion slots
- [ ] **NUT-03** `NutritionChoiceModal` & `QuickMealModal` — food search (Indian food dataset) + custom macro logging
- [ ] **NUT-04** Water glance & quick-add sheet access

### 3.5 Recovery (`/goals/recovery`)
- [ ] **REC-01** `SleepAndActiveWidgets` — sleep duration & active burn tracking
- [ ] **REC-02** `MoodJournalWidget` — daily mood picker + reflection notes journal

### 3.6 Habits Analytics (`/goals/analytics`)
- [ ] **HAN-01** 30-day completion heatmap matrix
- [ ] **HAN-02** 7D / 30D / 90D completion rate bar chart (`LiquidPillBarChart`)
- [ ] **HAN-03** Active streaks summary & trophies
- [ ] **HAN-04** `WeeklyVelocityAndHabitMatrix` comparison table
- [ ] **HAN-05** `WeeklyOverviewWidget`

---

## 4. Tasks Space (`/tasks/*`)

- [ ] **TSK-01** Sub-nav tabs: `List | Board | Matrix | Projects` (+ Archive link)
- [ ] **TSK-02** `TasksHeroPager` summary focus card
- [ ] **TSK-03** `TasksPrimaryList` — grouped task rows, priority indicators, due dates, complete/swipe/edit
- [ ] **TSK-04** `TasksDoorTileRow` quick links (Projects, Archive, Matrix, Filters)
- [ ] **TSK-05** `NewTaskModal` — full-screen create/edit sheet (title, notes, priority, due date/time, project, tags, subtasks)
- [ ] **TSK-06** `NeobrutalistDateTimePicker` & `NeobrutalistDateTimePickerModal` & `NeobrutalistTimeInput`
- [ ] **TSK-07** `TaskKanbanBoard` (`/tasks/kanban`) — multi-column drag-and-drop board with Lexorank ordering
- [ ] **TSK-08** `EisenhowerMatrixWidget` (`/tasks/matrix`) — 2×2 quadrant prioritization grid
- [ ] **TSK-09** Projects management (`/tasks/projects`)
- [ ] **TSK-10** Completed/archived tasks vault (`/tasks/archive`) with restore

---

## 5. Money Space (`/money/*`)

### 5.1 Money Overview (`/money`)
- [ ] **MON-01** Sub-nav tabs: `Overview | Budgets | IOUs | Vault`
- [ ] **MON-02** `WalletCardDeck` — 3D card deck, balance privacy toggle, Cash/Digital balances, squircle quick launchers (Scan, Add, Calc, Refill), Cash Till Refill
- [ ] **MON-03** `FinancialSummaryCockpit` / safe-to-spend daily pace + burn forecast
- [ ] **MON-04** `MoneyDoorTileRow` 4 sheets/views: Limits (`AllowanceSettingsModal`), Analytics (`AnalyticsTabView`), Calculator (`NeobrutalistCalculator`), Export PDF (`PDFExportModal`)
- [ ] **MON-05** `AmbientQuickLogCard` & `QuickCashEntryModal` + `MechanicalNumpad`
- [ ] **MON-06** `RecentAccountFeed` (capped 5 recent `BelanjeTransactionRow` items) + duplicate/edit/delete
- [ ] **MON-07** `PendingSmsTransactionsBanner` & `SmsSyncControlBanner` & `SmsDateFilterModal`
- [ ] **MON-08** Full `LedgerTabView` Bottom Sheet — search, `CategoryChipFilterRail`, payment method filter, monthly statement summary
- [ ] **MON-09** `TransactionFormModal` (Add/Edit expense & income, `InlineMathInput` arithmetic support)
- [ ] **MON-10** `TransactionDetailModal` + `ThermalReceiptSlip` physical receipt artifact
- [ ] **MON-11** `BulkExpenseModal` — multi-item paste / OCR expense scanner (`ocr-expense-parser`)
- [ ] **MON-12** `MoveMoneyModal` (Digital ↔ Cash transfer) & `SendMoneyModal`
- [ ] **MON-13** `MoneyQuickActionsSheet`
- [ ] **MON-14** `NeobrutalistPDFStatement` & CSV export (`vector-pdf-engine`)
- [ ] **MON-15** `LearnedMerchantDictionaryModal` self-learning merchant categorization rules
- [ ] **MON-16** `DeleteConfirmationModal` for transactions

### 5.2 Money Sub-Pages
- [ ] **MON-17** `BudgetTabView` (`/money/budgets`) — `CategoryEnvelopesModal`, rollover surplus display, template packs
- [ ] **MON-18** Categories manager (`/money/categories`) — `CategoryFormModal`
- [ ] **MON-19** `WhoOwesWhoTabView` (`?tab=debts`) — `WhoOwesWhoModal` split bills & IOU tracking
- [ ] **MON-20** `VaultTabView` (`?tab=vault`) — `SavingsGoals` (visual filling Jars!) & lockups
- [ ] **MON-21** `SubscriptionsTracker` (`/money/subscriptions`) — recurring bills detector & due alerts
- [ ] **MON-22** `AnalyticsTabView` (`/money/analytics`) — cashflow charts, spend by category, trends

---

## 6. Settings, Profile, Analytics Hub & Admin

- [ ] **SET-01** Account & Cloud Sync row (`Save your routines` / signed-in status)
- [ ] **SET-02** Reminders & Alarms row (`ReminderManagerModal` + count of disabled settings)
- [ ] **SET-03** `ThemeColorSelector` (Light/Dark + Pastel persona theme selector) & Strobi mascot customizer
- [ ] **SET-04** Sounds & haptics toggle
- [ ] **SET-05** `BankSmsSettingsSection` (SMS auto-fetch, notification listener, merchant rules, SMS cleanup)
- [ ] **SET-06** `ReportIssueModal` (Contact / Feedback / Bug report)
- [ ] **SET-07** `UpdateCheckModal` (Check for new APK release)
- [ ] **SET-08** `InAppDiagnosticsModal` (runtime logs & health inspection)
- [ ] **SET-09** `DeveloperInfoCard` & open-source licenses / privacy policy links
- [ ] **SET-10** Destructive **`Delete my data`** confirmation flow (`/api/account/delete` & `/api/account/purge`)
- [ ] **PRO-01** `/profile` — user card, Strobi avatar, `YearlyActivityMatrix`, achievements
- [ ] **ANA-01** `/analytics` — unified cross-domain insights hub
- [ ] **ADM-01** `/admin` — Announcements, Issue Reports, Users list, `InAppCicdPanel`

---

## 7. Shared Form & Data Primitives to Preserve

- [ ] **PRM-01** `AdaptiveDrawerDialog` (sheet on mobile, dialog on desktop)
- [ ] **PRM-02** `BottomSheet` (Vaul) & `ResponsiveFormContainer`
- [ ] **PRM-03** `NeobrutalistCalculator` & `InlineMathInput`
- [ ] **PRM-04** `NeobrutalistSelect` & `NeobrutalistCloseButton`
- [ ] **PRM-05** `TactileHoldButton`, `TactileStepper`, `TactileThermalGauge`, `GladiatorPulseBadge`
- [ ] **PRM-06** `number-ticker`, `ProgressRing`, `spending-ring`, `liquid-slider`, `telemetry-marquee`
- [ ] **PRM-07** `DraggableDashboardGrid`
- [ ] **PRM-08** `EmptyState` & `NeobrutalistEmptyCard` (restyled to tilted pastel stickers + bold condensed headline)
