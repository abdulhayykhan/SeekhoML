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
 *
 * Audit fix pass group 4, findings 31 and B19: the five steps are
 * one compact row at every width, never five stacked rows on a
 * phone, with 44px touch targets and readable Done badges. Locked
 * steps use bright muted text on the surface colour instead of half
 * opacity, so their labels keep AA contrast.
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
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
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
                className={`lab-step-nav flex min-h-11 w-full flex-col items-start gap-0.5 rounded-lg border-2 px-1.5 py-1.5 text-left disabled:cursor-not-allowed sm:gap-1 sm:px-3 sm:py-2 ${reachable ? "" : "text-[#b6c2d4]"}`}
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
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold sm:h-6 sm:w-6 sm:text-xs"
                    style={{
                      background: accent.color,
                      color: "var(--lab-background)",
                    }}
                  >
                    {index + 1}
                  </span>
                  {isDone ? (
                    <span className="rounded-full bg-test px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-background sm:px-2 sm:text-[11px]">
                      Done
                    </span>
                  ) : null}
                </span>
                <span className="text-[11px] font-semibold leading-tight sm:text-sm sm:leading-5">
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
