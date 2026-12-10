/**
 * SeekhoML design tokens, Phase 0 Step 0.2, restyled with neubrutalism
 * and realistic glassmorphism.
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

export interface NeubrutalismTokens {
  borderWidth: string;
  borderWidthThick: string;
  shadowColor: string;
  shadow: string;
  shadowSmall: string;
  shadowLarge: string;
  radiusCard: string;
  radiusButton: string;
}

export const NEUBRUTALISM_TOKENS: NeubrutalismTokens = {
  borderWidth: "2px",
  borderWidthThick: "3px",
  shadowColor: "#000000",
  shadow: "4px 4px 0 0 #000000",
  shadowSmall: "3px 3px 0 0 #000000",
  shadowLarge: "6px 6px 0 0 #000000",
  radiusCard: "0.75rem",
  radiusButton: "0.5rem",
};

export interface GlassTokens {
  background: string;
  backgroundStrong: string;
  border: string;
  highlight: string;
  blur: string;
  innerGlow: string;
}

export const GLASS_TOKENS: GlassTokens = {
  background: "rgba(255, 255, 255, 0.06)",
  backgroundStrong: "rgba(255, 255, 255, 0.09)",
  border: "rgba(255, 255, 255, 0.18)",
  highlight: "rgba(255, 255, 255, 0.28)",
  blur: "16px",
  innerGlow:
    "inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 0 24px rgba(255, 255, 255, 0.04)",
};

export interface MotionTokens {
  durationFast: string;
  durationBase: string;
  durationSlow: string;
  ease: string;
}

export const MOTION_TOKENS: MotionTokens = {
  durationFast: "0.15s",
  durationBase: "0.25s",
  durationSlow: "0.4s",
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
};
