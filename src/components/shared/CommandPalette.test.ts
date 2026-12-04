import { describe, it, expect } from "vitest";
import { CommandPalette } from "./CommandPalette";

describe("CommandPalette", () => {
  it("exports a valid CommandPalette component", () => {
    expect(typeof CommandPalette).toBe("function");
  });
});
