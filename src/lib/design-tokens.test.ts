import { describe, expect, it } from "vitest";

import {
  CHART_COLORS,
  FONTS,
  LAB_COLORS,
  STEP_ACCENTS,
  STEP_ORDER,
  type StepId,
} from "./design-tokens";

const HEX = /^#[0-9a-f]{6}$/i;

describe("design tokens", () => {
  it("defines the dark lab theme colours", () => {
    expect(LAB_COLORS.background).toMatch(HEX);
    expect(LAB_COLORS.surface).toMatch(HEX);
    expect(LAB_COLORS.surfaceRaised).toMatch(HEX);
    expect(LAB_COLORS.border).toMatch(HEX);
    expect(LAB_COLORS.text).toMatch(HEX);
    expect(LAB_COLORS.mutedText).toMatch(HEX);
    expect(LAB_COLORS.background).not.toBe(LAB_COLORS.surface);
    expect(LAB_COLORS.text).not.toBe(LAB_COLORS.mutedText);
  });

  it("defines one accent per lab step, in lab order", () => {
    expect(STEP_ORDER).toEqual([
      "dekho",
      "khelo",
      "samjho",
      "train",
      "test",
    ]);

    const labels: Record<StepId, string> = {
      dekho: "Dekho",
      khelo: "Khelo",
      samjho: "Samjho",
      train: "Train Karo",
      test: "Test Karo",
    };

    for (const step of STEP_ORDER) {
      expect(STEP_ACCENTS[step].label).toBe(labels[step]);
      expect(STEP_ACCENTS[step].color).toMatch(HEX);
    }

    const colors = STEP_ORDER.map((step) => STEP_ACCENTS[step].color);
    expect(new Set(colors).size).toBe(5);
  });

  it("uses the locked accent hues per step", () => {
    expect(STEP_ACCENTS.dekho.color).toBe("#2dd4bf");
    expect(STEP_ACCENTS.khelo.color).toBe("#818cf8");
    expect(STEP_ACCENTS.samjho.color).toBe("#a78bfa");
    expect(STEP_ACCENTS.train.color).toBe("#fbbf24");
    expect(STEP_ACCENTS.test.color).toBe("#4ade80");
  });

  it("defines chart colours for series, grid, and axis", () => {
    expect(CHART_COLORS.series.length).toBeGreaterThanOrEqual(5);
    for (const color of CHART_COLORS.series) {
      expect(color).toMatch(HEX);
    }
    expect(CHART_COLORS.grid).toMatch(HEX);
    expect(CHART_COLORS.axis).toMatch(HEX);
    expect(CHART_COLORS.loss).toMatch(HEX);
  });

  it("defines the sans and mono font tokens", () => {
    expect(FONTS.sans).toContain("Geist");
    expect(FONTS.mono).toContain("Geist Mono");
  });
});
