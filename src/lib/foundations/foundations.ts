/**
 * Foundations mini-lab ids, Phase 3.
 *
 * The four short mini-labs share the /foundations/[slug] route and the
 * same progress store as the model labs. This module only names them,
 * so progress, the home page, and the route can agree on the ids
 * without importing each other.
 */

export type FoundationId =
  | "train-test-split"
  | "overfitting-underfitting"
  | "bias-variance"
  | "loss-curve";

export const FOUNDATION_IDS: readonly FoundationId[] = [
  "train-test-split",
  "overfitting-underfitting",
  "bias-variance",
  "loss-curve",
];
