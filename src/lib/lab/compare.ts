/**
 * Compare mode runs, Phase 4 Step 4.4.
 *
 * Pure maths for running two settings side by side in the gradient
 * labs: the same starting state and the same points, trained step by
 * step through the shared model module, once per learning rate. This
 * is a sandbox. It builds fresh states from the start the caller
 * passes and never touches the lab trained state, the challenge
 * loss, or saved progress, and there is no apply step that copies a
 * compare result into the lab.
 *
 * Each curve stops at the same step cap as the lab, or at the first
 * step that grows the loss, exactly like the main training run, so a
 * diverged setting is marked diverged instead of being drawn to the
 * cap. The takeaway is generated from the two runs actual numbers:
 * which diverged, which ended lower, and which was lower after the
 * first step.
 *
 * Compare mode ships in the Linear and Logistic Regression labs
 * first, because they are the labs with a step by step loss run
 * driven by one setting. KNN, Decision Tree, and K-Means do not
 * train that way: their K or depth is chosen before the run, not
 * stepped through, so a two curve loss chart would need different
 * axes and different words. That is future work, not faked here.
 */

import type { TrainStepResult } from "@/lib/models/types";

export type CompareStatus = "diverged" | "reached-cap";

/** One finished compare curve. losses[0] is the loss at step 0. */
export interface CompareRun {
  /** "A" or "B". */
  label: string;
  learningRate: number;
  /** Loss at step 0, then after each step that ran. Finite only. */
  losses: number[];
  /** Steps that ran, including a diverging step. */
  steps: number;
  /** Loss after the last step, possibly not finite if it blew up. */
  finalLoss: number;
  status: CompareStatus;
  /** Step that grew the loss, or null when the cap was reached. */
  divergedStep: number | null;
}

export interface RunCompareOptions<S extends { step: number }, P> {
  /** Fresh starting state, shared by both runs and never mutated. */
  initialState: S;
  /** Loss of the starting state on the current points. */
  initialLoss: number;
  /** One real training step through the shared model module. */
  trainStep: (
    state: S,
    learningRate: number,
  ) => TrainStepResult<P> & { state: S };
  learningRates: [number, number];
  /** Same step cap as the lab main run. */
  cap: number;
}

function runOne<S extends { step: number }, P>(
  options: RunCompareOptions<S, P>,
  label: string,
  learningRate: number,
): CompareRun {
  let state = options.initialState;
  const losses = [options.initialLoss];
  let finalLoss = options.initialLoss;
  let divergedStep: number | null = null;
  while (state.step < options.cap) {
    const result = options.trainStep(state, learningRate);
    state = result.state;
    finalLoss = result.loss;
    if (Number.isFinite(result.loss)) {
      losses.push(result.loss);
    }
    if (!Number.isFinite(result.loss) || result.loss > result.previousLoss) {
      divergedStep = state.step;
      break;
    }
  }
  return {
    label,
    learningRate,
    losses,
    steps: state.step,
    finalLoss,
    status: divergedStep === null ? "reached-cap" : "diverged",
    divergedStep,
  };
}

/** Run both learning rates from the same start, step by step. */
export function runCompare<S extends { step: number }, P>(
  options: RunCompareOptions<S, P>,
): [CompareRun, CompareRun] {
  return [
    runOne(options, "A", options.learningRates[0]),
    runOne(options, "B", options.learningRates[1]),
  ];
}

/**
 * The value of one curve at a step. A curve that already ended, by
 * diverging or reaching the cap earlier than the other, holds its
 * final value and says so, instead of pretending it kept training.
 */
export function compareValueAt(
  run: CompareRun,
  step: number,
): { value: number; ended: boolean } {
  const lastIndex = run.losses.length - 1;
  if (step <= lastIndex) {
    return { value: run.losses[step], ended: false };
  }
  return { value: run.finalLoss, ended: true };
}

/** Format a loss for compare text, honest about a blown up value. */
export function formatCompareLoss(value: number, decimals = 4): string {
  return Number.isFinite(value)
    ? value.toFixed(decimals)
    : "too large to show";
}

function named(run: CompareRun): string {
  return `${run.label} (learning rate ${run.learningRate})`;
}

function stepsWord(steps: number): string {
  return steps === 1 ? "step" : "steps";
}

/**
 * A plain English takeaway generated from the two runs numbers.
 * It only claims what the numbers show: divergence, the lower final
 * loss, and which curve was lower after step 1.
 */
export function describeCompareTakeaway(
  a: CompareRun,
  b: CompareRun,
  lossLabel: string,
): string {
  const fmt = (value: number) => formatCompareLoss(value);
  if (a.learningRate === b.learningRate) {
    return `Both settings use learning rate ${a.learningRate}, so both curves match exactly. Change one rate to see a difference.`;
  }
  const aDiverged = a.status === "diverged";
  const bDiverged = b.status === "diverged";
  if (aDiverged && bDiverged) {
    const longer = a.steps === b.steps ? null : a.steps > b.steps ? a : b;
    const longerText = longer
      ? ` ${longer.label} lasted longer before diverging.`
      : " Both diverged on the same step.";
    return `Both settings diverged: ${named(a)} at step ${a.divergedStep} with ${lossLabel} ${fmt(a.finalLoss)}, and ${named(b)} at step ${b.divergedStep} with ${lossLabel} ${fmt(b.finalLoss)}.${longerText} Both learning rates are too high for these points.`;
  }
  if (aDiverged || bDiverged) {
    const diverged = aDiverged ? a : b;
    const kept = aDiverged ? b : a;
    return `${named(diverged)} diverged at step ${diverged.divergedStep}: the ${lossLabel} grew to ${fmt(diverged.finalLoss)} instead of shrinking, so that curve stopped. ${named(kept)} kept falling and reached ${lossLabel} ${fmt(kept.finalLoss)} after ${kept.steps} ${stepsWord(kept.steps)}. The diverged rate is too high for these points.`;
  }
  const lower = a.finalLoss <= b.finalLoss ? a : b;
  const higher = lower === a ? b : a;
  const firstA = a.losses[1] ?? a.finalLoss;
  const firstB = b.losses[1] ?? b.finalLoss;
  const faster =
    firstA === firstB ? null : firstA < firstB ? a : b;
  const fasterText = faster
    ? ` ${faster.label} was already lower after step 1, so it fell faster from the start.`
    : "";
  if (Math.abs(a.finalLoss - b.finalLoss) < 0.00005) {
    return `Both settings ended at about the same ${lossLabel}, ${fmt(a.finalLoss)} for A and ${fmt(b.finalLoss)} for B after ${a.steps} ${stepsWord(a.steps)}.${fasterText}`;
  }
  return `${named(lower)} ended lower: ${lossLabel} ${fmt(lower.finalLoss)} against ${fmt(higher.finalLoss)} for ${named(higher)}, both after ${lower.steps} ${stepsWord(lower.steps)}.${fasterText}`;
}

/** One line summary of a finished curve: final loss, steps, status. */
export function describeCompareRun(
  run: CompareRun,
  lossLabel: string,
  cap: number,
): string {
  const status =
    run.status === "diverged"
      ? `${run.label} diverged at step ${run.divergedStep}`
      : `${run.label} reached the ${cap} step limit`;
  return `${run.label} final ${lossLabel} ${formatCompareLoss(run.finalLoss)} after ${run.steps} ${stepsWord(run.steps)}. ${status}.`;
}
