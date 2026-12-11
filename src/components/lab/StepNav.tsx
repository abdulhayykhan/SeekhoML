"use client";

/**
 * StepNav, Phase 1 Step 1.2.
 *
 * The five lab steps in the locked order, each with its Phase 0 accent
 * colour, label, and step number. The current step is highlighted, steps
 * already completed are marked Done, and steps beyond the furthest visited
 * step are disabled, so the user cannot jump forward by clicking. Going
 * back to any earlier or already visited step is always allowed. A
 * disabled step carries the reason as a title hint and screen reader
 * text: finish earlier steps to unlock.
 */

import type { CSSProperties } from "react";

import { STEP_ACCENTS, STEP_ORDER, type StepId } from "@/lib/design-tokens";
import { isStepReachable } from "@/lib/lab/navigation";

export interface StepNavProps {
  currentStep: StepId;
  furthestStep: StepId;
  completedSteps?: StepId[];
  onSelect: (step: StepId) => void;
}

export function StepNav({
  currentStep,
  furthestStep,
  completedSteps = [],
  onSelect,
}: StepNavProps) {
  return (
    <nav aria-label="Lab steps" className="w-full">
      <ol className="grid gap-2 sm:grid-cols-5">
        {STEP_ORDER.map((step, index) => {
          const accent = STEP_ACCENTS[step];
          const isCurrent = step === currentStep;
          const isDone = completedSteps.includes(step);
          const reachable = isStepReachable(step, furthestStep);
          return (
            <li key={step}>
              <button
                type="button"
                disabled={!reachable}
                title={
                  reachable ? undefined : "Finish earlier steps to unlock"
                }
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => onSelect(step)}
                className="lab-step-nav flex min-h-11 w-full flex-col items-start gap-1 rounded-lg border-2 px-3 py-3 text-left disabled:cursor-not-allowed disabled:opacity-50"
                style={
                  {
                    borderColor: isCurrent ? accent.color : "var(--lab-border)",
                    background: isCurrent
                      ? "var(--lab-surface-raised)"
                      : "var(--lab-surface)",
                    borderWidth: "2px",
                    boxShadow: isCurrent
                      ? "4px 4px 0 0 #000000"
                      : "3px 3px 0 0 #000000",
                    "--step-accent": accent.color,
                  } as CSSProperties
                }
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      background: accent.color,
                      color: "var(--lab-background)",
                    }}
                  >
                    {index + 1}
                  </span>
                  {isDone ? (
                    <span className="rounded-full bg-test px-2 py-0.5 text-[11px] font-semibold text-background">
                      Done
                    </span>
                  ) : null}
                </span>
                <span className="text-sm font-semibold leading-5">
                  {accent.label}
                </span>
                {reachable ? null : (
                  <span className="sr-only">
                    Finish earlier steps to unlock
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="h-1 w-full rounded-full"
                  style={{
                    background: isCurrent
                      ? accent.color
                      : "var(--lab-border)",
                  }}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
