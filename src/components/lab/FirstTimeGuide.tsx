"use client";

import type { CSSProperties } from "react";

/**
 * FirstTimeGuide, Phase 6 Step 6.3.
 *
 * Small shared panels that fix what a simulated first-time
 * walkthrough found confusing. KheloGuide defines the words on the
 * Khelo controls in plain English and says which choices carry into
 * the later steps, so the link from Khelo to Train Karo and Test
 * Karo is never silent. TrainGoal states the goal of Train Karo up
 * front and names the training method in plain words, never as the
 * raw method id from the content file. No real users were observed
 * for this step, the walkthrough was simulated.
 */

export interface KheloTerm {
  term: string;
  meaning: string;
}

export interface KheloGuideProps {
  terms: readonly KheloTerm[];
  carryOver: string;
}

export function KheloGuide({ terms, carryOver }: KheloGuideProps) {
  // Group 4 viewport fit: the guide sits after the interactive core
  // in every Khelo step and can be collapsed, so chart, sliders, and
  // live value come first on one screen. It starts open, so the
  // words are never hidden from a first-time learner who scrolls.
  return (
    <details open className="lab-disclosure mt-4">
      <summary>Words in this step and what carries over</summary>
    <div className="mt-2 grid gap-3 sm:grid-cols-2">
      <section
        aria-label="Words in this step"
        className="lab-glass border-2 px-3 py-3"
        style={{ borderColor: "#818cf8" }}
      >
        <h3 className="text-base font-semibold text-foreground">
          Words in this step
        </h3>
        <dl className="mt-2 space-y-2 text-sm leading-6 text-muted">
          {terms.map(({ term, meaning }) => (
            <div key={term}>
              <dt className="inline font-semibold text-foreground">
                {term}:{" "}
              </dt>
              <dd className="inline">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section
        aria-label="What carries over"
        className="lab-glass border-2 px-3 py-3"
        style={{ borderColor: "#818cf8" }}
      >
        <h3 className="text-base font-semibold text-foreground">
          What carries over
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">{carryOver}</p>
      </section>
    </div>
    </details>
  );
}

const PLAIN_METHODS: Record<string, string> = {
  "gradient-descent":
    "gradient descent, which takes small steps that lower the loss",
  "greedy-splitting":
    "greedy splitting, which picks the best split it can see now",
  "distance-voting":
    "distance voting, which lets the nearest points vote",
  "lloyds-iterations":
    "Lloyd iterations, which repeat two moves: assign each point to its nearest centre, then move each centre to the mean of its points",
};

/** The training method in plain words, never the raw content id. */
export function plainMethodName(method: string): string {
  return PLAIN_METHODS[method] ?? method.replaceAll("-", " ");
}

export interface TrainGoalProps {
  goal: string;
  method: string;
  lossName: string;
  detail?: string;
  /**
   * Set when the points carried over from Khelo make the goal
   * impossible (audit B2). Shown as an alert with a reset action,
   * so the learner is never trapped by a goal they cannot reach.
   */
  warning?: string;
  /** Full method sentence override, for labs with no training phase. */
  methodLine?: string;
  onResetPoints?: () => void;
  /** True when the trained model has reached the goal, group 4. */
  goalMet?: boolean;
}

export function TrainGoal({
  goal,
  method,
  lossName,
  detail,
  warning,
  methodLine,
  onResetPoints,
  goalMet = false,
}: TrainGoalProps) {
  return (
    <div
      className="lab-glass mt-2 border-2 px-3 py-3"
      style={{ borderColor: goalMet ? "#4ade80" : "#fbbf24" }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold text-foreground">Your goal</h3>
        {goalMet ? <GoalMetBadge /> : null}
      </div>
      <p className="mt-1 text-sm leading-6 text-foreground sm:text-base">{goal}</p>
      <p className="mt-1 text-sm leading-6 text-muted">
        {methodLine ?? `Training uses ${plainMethodName(method)} on ${lossName}.`}
        {detail ? ` ${detail}` : ""}
      </p>
      {warning ? (
        <div
          role="alert"
          className="mt-2 rounded-lg border-2 border-[#f87171] bg-[#f87171]/10 px-3 py-2"
        >
          <p className="text-sm leading-6 text-foreground sm:text-base">{warning}</p>
          {onResetPoints ? (
            <button
              type="button"
              onClick={onResetPoints}
              className="mt-2 min-h-11 rounded-lg border-2 border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground"
            >
              Reset points to the starting set
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Explicit Goal met badge, shared by model and foundations Train steps. */
export function GoalMetBadge() {
  return (
    <span className="rounded-full bg-[#4ade80] px-2.5 py-0.5 text-xs font-bold text-[#0a0f1e]">
      Goal met
    </span>
  );
}

/**
 * Reset controls with clear scope, group 4. Reset points keeps
 * slider values, Reset all restores points and sliders. Foundations
 * mini-labs have no points to reset, so they pass only onResetAll.
 */
export function KheloResetControls({
  onResetPoints,
  onResetAll,
}: {
  onResetPoints?: () => void;
  onResetAll: () => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {onResetPoints ? (
        <button
          type="button"
          onClick={onResetPoints}
          className="lab-btn lab-btn-secondary"
          style={{ "--btn-accent": "#818cf8" } as CSSProperties}
        >
          Reset points
        </button>
      ) : null}
      <button
        type="button"
        onClick={onResetAll}
        className="lab-btn lab-btn-secondary"
          style={{ "--btn-accent": "#818cf8" } as CSSProperties}
      >
        Reset all
      </button>
      <span className="text-sm text-muted">
        {onResetPoints
          ? "Reset points keeps your slider values. Reset all restores points and sliders."
          : "Reset all restores the starting slider values."}
      </span>
    </div>
  );
}
