import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getRecentPicks, recordRecentPick } from "./recent-picks";

const KEY = "invictus_test_recents";

describe("recent-picks", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns empty array when nothing recorded yet", () => {
    expect(getRecentPicks(KEY)).toEqual([]);
  });

  it("records most-recent first, deduplicates case-insensitively, and caps length", () => {
    recordRecentPick(KEY, "Bench Press", 4);
    recordRecentPick(KEY, "Squat", 4);
    recordRecentPick(KEY, "Deadlift", 4);
    recordRecentPick(KEY, "bench press", 4);
    recordRecentPick(KEY, "Pull-Up", 4);
    recordRecentPick(KEY, "Lat Pulldown", 4);

    const picks = getRecentPicks(KEY);
    expect(picks.length).toBe(4);
    expect(picks[0]).toBe("Lat Pulldown");
    expect(picks[1]).toBe("Pull-Up");
    expect(picks[2].toLowerCase()).toBe("bench press");
    expect(picks[3]).toBe("Deadlift");
  });

  it("ignores blank strings safely", () => {
    recordRecentPick(KEY, "   ");
    recordRecentPick(KEY, "");
    expect(getRecentPicks(KEY)).toEqual([]);
  });
});
