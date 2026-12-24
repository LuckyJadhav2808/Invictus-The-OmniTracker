import { describe, it, expect, vi } from "vitest";
import React from "react";
import { OnboardingValueTour } from "./OnboardingValueTour";
import { OnboardingInteractiveSetup } from "./OnboardingInteractiveSetup";

describe("Onboarding Components & Flow", () => {
  it("exports OnboardingValueTour as a valid functional component", () => {
    expect(typeof OnboardingValueTour).toBe("function");
    const elem = React.createElement(OnboardingValueTour, {
      onStartSetup: vi.fn(),
      onSkipToLogin: vi.fn(),
    });
    expect(elem).toBeDefined();
  });

  it("exports OnboardingInteractiveSetup as a valid functional component", () => {
    expect(typeof OnboardingInteractiveSetup).toBe("function");
    const elem = React.createElement(OnboardingInteractiveSetup, {
      onComplete: vi.fn(),
      onBackToTour: vi.fn(),
      onSkipToLogin: vi.fn(),
    });
    expect(elem).toBeDefined();
  });
});
