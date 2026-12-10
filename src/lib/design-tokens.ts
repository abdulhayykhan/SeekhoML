/**
 * SeekhoML design tokens, Phase 0 Step 0.2.
 *
 * Single source of truth for the dark lab theme. The same values are
 * mirrored as CSS variables in src/app/globals.css so Tailwind utilities
 * (bg-background, text-muted, bg-dekho, and so on) stay in sync.
 */

export type StepId = "dekho" | "khelo" | "samjho" | "train" | "test";

export const STEP_ORDER: StepId[] = [
  "dekho",
  "khelo",
  "samjho",
  "train",
  "test",
];

export interface StepAccent {
  label: string;
  color: string;
}

export const STEP_ACCENTS: Record<StepId, StepAccent> = {
  dekho: { label: "Dekho", color: "#2dd4bf" },
  khelo: { label: "Khelo", color: "#818cf8" },
  samjho: { label: "Samjho", color: "#a78bfa" },
  train: { label: "Train Karo", color: "#fbbf24" },
  test: { label: "Test Karo", color: "#4ade80" },
};

export interface LabColors {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  mutedText: string;
}

export const LAB_COLORS: LabColors = {
  background: "#0a0f1e",
  surface: "#111a2e",
  surfaceRaised: "#16223c",
  border: "#243349",
  text: "#eef2f8",
  mutedText: "#94a3b8",
};

export interface ChartColors {
  series: string[];
  loss: string;
  grid: string;
  axis: string;
}

export const CHART_COLORS: ChartColors = {
  series: ["#2dd4bf", "#818cf8", "#a78bfa", "#fbbf24", "#4ade80", "#fb7185"],
  loss: "#fbbf24",
  grid: "#243349",
  axis: "#64748b",
};

export interface Fonts {
  sans: string;
  mono: string;
}

export const FONTS: Fonts = {
  sans: "Geist, Arial, Helvetica, sans-serif",
  mono: "Geist Mono, ui-monospace, monospace",
};
