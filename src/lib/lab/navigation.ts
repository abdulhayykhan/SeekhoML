/**
 * Lab navigation helpers, Phase 1 Step 1.2.
 *
 * Pure functions for the five-step lab flow, so the rules can be tested
 * without rendering anything. Navigation is free backwards and to any step
 * already visited, and forward only through the Next Step button, which
 * advances one step at a time. The furthest visited step is the gate:
 * a step is reachable when it is at or before that step in STEP_ORDER.
 */

import { STEP_ORDER, type StepId } from "../design-tokens";
import type { FoundationId } from "../foundations/foundations";
import type { ModelId } from "../models/types";

export function stepIndex(step: StepId): number {
  return STEP_ORDER.indexOf(step);
}

/** Parse a ?step= search param value. Returns null for anything invalid. */
export function parseStepParam(
  value: string | string[] | undefined,
): StepId | null {
  if (typeof value !== "string") {
    return null;
  }
  return (STEP_ORDER as readonly string[]).includes(value)
    ? (value as StepId)
    : null;
}

/** The next step in order, or null on the last step. */
export function nextStep(step: StepId): StepId | null {
  const index = stepIndex(step);
  return index >= 0 && index < STEP_ORDER.length - 1
    ? STEP_ORDER[index + 1]
    : null;
}

/** The previous step in order, or null on the first step. */
export function previousStep(step: StepId): StepId | null {
  const index = stepIndex(step);
  return index > 0 ? STEP_ORDER[index - 1] : null;
}

/** Every step from the start up to and including the furthest visited step. */
export function reachableSteps(furthest: StepId): StepId[] {
  return STEP_ORDER.slice(0, stepIndex(furthest) + 1);
}

/** True when the step is at or before the furthest visited step. */
export function isStepReachable(step: StepId, furthest: StepId): boolean {
  return stepIndex(step) <= stepIndex(furthest);
}

/**
 * The furthest visited step after moving to a step: it advances when the
 * new step is further along, and never moves backwards.
 */
export function furthestVisitedAfter(
  step: StepId,
  previousFurthest: StepId,
): StepId {
  return stepIndex(step) > stepIndex(previousFurthest)
    ? step
    : previousFurthest;
}

/** Link to one lab step, with the step carried as a search param. */
export function labStepHref(modelId: ModelId, step: StepId): string {
  return `/models/${modelId}?step=${step}`;
}

/** Link to one foundations mini-lab step, with the step as a search param. */
export function foundationStepHref(
  foundationId: FoundationId,
  step: StepId,
): string {
  return `/foundations/${foundationId}?step=${step}`;
}
