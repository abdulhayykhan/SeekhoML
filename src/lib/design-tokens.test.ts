import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  CHART_COLORS,
  FONTS,
  GLASS_TOKENS,
  LAB_COLORS,
  MOTION_TOKENS,
  NEUBRUTALISM_TOKENS,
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

  it("defines neubrutalism tokens with bold borders and hard shadows", () => {
    expect(NEUBRUTALISM_TOKENS.borderWidth).toBe("2px");
    expect(NEUBRUTALISM_TOKENS.borderWidthThick).toBe("3px");
    expect(NEUBRUTALISM_TOKENS.shadowColor).toMatch(HEX);
    expect(NEUBRUTALISM_TOKENS.shadow).toContain("4px 4px 0 0");
    expect(NEUBRUTALISM_TOKENS.shadowSmall).toContain("3px 3px 0 0");
    expect(NEUBRUTALISM_TOKENS.shadowLarge).toContain("6px 6px 0 0");
    expect(NEUBRUTALISM_TOKENS.shadow).toContain(
      NEUBRUTALISM_TOKENS.shadowColor,
    );
    expect(NEUBRUTALISM_TOKENS.radiusCard).toBe("0.75rem");
    expect(NEUBRUTALISM_TOKENS.radiusButton).toBe("0.5rem");
  });

  it("defines realistic glassmorphism tokens", () => {
    expect(GLASS_TOKENS.background).toContain("rgba(");
    expect(GLASS_TOKENS.backgroundStrong).toContain("rgba(");
    expect(GLASS_TOKENS.border).toContain("rgba(");
    expect(GLASS_TOKENS.highlight).toContain("rgba(");
    expect(GLASS_TOKENS.blur).toBe("16px");
    expect(GLASS_TOKENS.innerGlow).toContain("inset 0 1px 0");
  });

  it("defines motion tokens with short, smooth durations", () => {
    expect(MOTION_TOKENS.durationFast).toBe("0.15s");
    expect(MOTION_TOKENS.durationBase).toBe("0.25s");
    expect(MOTION_TOKENS.durationSlow).toBe("0.4s");
    expect(MOTION_TOKENS.ease).toContain("cubic-bezier");
  });

  it("keeps the new tokens in sync with the CSS variables in globals.css", () => {
    const css = readFileSync(
      path.join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    const values = [
      ...Object.values(NEUBRUTALISM_TOKENS),
      ...Object.values(GLASS_TOKENS),
      ...Object.values(MOTION_TOKENS),
    ];
    for (const value of values) {
      expect(css).toContain(value);
    }
    for (const variable of [
      "--lab-border-width",
      "--lab-border-width-thick",
      "--lab-shadow",
      "--lab-shadow-small",
      "--lab-shadow-large",
      "--lab-shadow-color",
      "--lab-glass-background",
      "--lab-glass-background-strong",
      "--lab-glass-border",
      "--lab-glass-highlight",
      "--lab-glass-blur",
      "--lab-glass-inner-glow",
      "--lab-motion-fast",
      "--lab-motion-base",
      "--lab-motion-slow",
      "--lab-motion-ease",
    ]) {
      expect(css).toContain(variable);
    }
  });
});
