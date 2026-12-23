import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:3000";
const OUT_ROOT = path.resolve(process.cwd(), "screenshots/redesign-baseline");
const LAPTOP_DIR = path.join(OUT_ROOT, "laptop");
const MOBILE_DIR = path.join(OUT_ROOT, "mobile");

fs.mkdirSync(LAPTOP_DIR, { recursive: true });
fs.mkdirSync(MOBILE_DIR, { recursive: true });

const AUTH_PAGES = [
  { name: "01_onboarding", route: "/onboarding" },
  { name: "02_login", route: "/login" },
  { name: "03_signup", route: "/signup" },
];

const APP_PAGES = [
  { name: "04_today", route: "/today" },
  { name: "05_goals", route: "/goals" },
  { name: "06_goals_habits", route: "/goals/habits" },
  { name: "07_goals_gym", route: "/goals/gym" },
  { name: "08_goals_nutrition", route: "/goals/nutrition" },
  { name: "09_goals_recovery", route: "/goals/recovery" },
  { name: "10_goals_analytics", route: "/goals/analytics" },
  { name: "11_tasks", route: "/tasks" },
  { name: "12_tasks_kanban", route: "/tasks/kanban" },
  { name: "13_tasks_matrix", route: "/tasks/matrix" },
  { name: "14_tasks_projects", route: "/tasks/projects" },
  { name: "15_tasks_archive", route: "/tasks/archive" },
  { name: "16_money", route: "/money" },
  { name: "17_money_budgets", route: "/money/budgets" },
  { name: "18_money_categories", route: "/money/categories" },
  { name: "19_money_subscriptions", route: "/money/subscriptions" },
  { name: "20_money_analytics", route: "/money/analytics" },
  { name: "21_analytics", route: "/analytics" },
  { name: "22_profile", route: "/profile" },
  { name: "23_settings", route: "/settings" },
  { name: "24_quick_log", route: "/quick-log" },
];

async function waitForServer(maxTries = 40) {
  for (let i = 0; i < maxTries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/login`);
      if (res.ok || res.status === 200) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error("Dev server did not become ready in time.");
}

async function captureSuite(browser, mode, viewport, isMobile, outDir) {
  console.log(`\n=== Capturing ${mode} (${viewport.width}x${viewport.height}) ===`);
  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
    deviceScaleFactor: 1.5,
    colorScheme: "light",
  });
  const page = await context.newPage();

  // Ensure light mode
  await page.addInitScript(() => {
    try {
      localStorage.setItem("theme", "light");
      document.documentElement.classList.remove("dark");
    } catch {}
  });

  // 1. Auth pages (no guest mode needed)
  for (const item of AUTH_PAGES) {
    try {
      await page.goto(`${BASE_URL}${item.route}`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await page.waitForTimeout(1400);
      await page.screenshot({
        path: path.join(outDir, `${item.name}.png`),
        fullPage: true,
      });
      console.log(`  [ok] ${mode}/${item.name}.png`);
    } catch (err) {
      console.log(`  [err] ${mode}/${item.name}: ${err.message}`);
    }
  }

  // Enable guest mode for app routes
  await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.setItem("invictus_guest_mode", "true");
    localStorage.setItem("invictus_guest_name", "Alex Vance");
    localStorage.setItem("sq_dev_guest", "true");
    localStorage.setItem("invictus_onboarded", "true");
    localStorage.setItem("theme", "light");
    document.documentElement.classList.remove("dark");
  });

  // 2. App pages
  for (const item of APP_PAGES) {
    try {
      await page.goto(`${BASE_URL}${item.route}`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await page.waitForTimeout(2200);
      await page.screenshot({
        path: path.join(outDir, `${item.name}.png`),
        fullPage: true,
      });
      console.log(`  [ok] ${mode}/${item.name}.png`);
    } catch (err) {
      console.log(`  [err] ${mode}/${item.name}: ${err.message}`);
    }
  }

  await context.close();
}

async function run() {
  console.log("Waiting for http://localhost:3000 ...");
  await waitForServer();
  console.log("Server is ready! Launching browser...");

  const browser = await chromium.launch({
    channel: "msedge",
    headless: true,
  });

  try {
    await captureSuite(
      browser,
      "laptop",
      { width: 1440, height: 900 },
      false,
      LAPTOP_DIR
    );
    await captureSuite(
      browser,
      "mobile",
      { width: 390, height: 844 },
      true,
      MOBILE_DIR
    );
  } finally {
    await browser.close();
  }

  console.log(`\nDone! Saved to ${OUT_ROOT}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
