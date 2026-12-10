/**
 * Hidden dataset for the Linear Regression challenge
 * `fit-hidden-dataset`, Phase 2 Step 2.6.
 *
 * The points are defined in the spec (`content/specs/linear.md`) and
 * here in code, and nowhere the learner can see them: they are not in
 * the learner facing content file (`content/models/linear.json`), and
 * the lab never renders them. The points lie on y = x + 1, so a
 * perfect fit has MSE 0.
 *
 * The hidden loss is always computed from the Khelo slope and
 * intercept, through the same linear model module as the visible
 * loss, and never from the visible loss. A line trained on the
 * visible points therefore cannot pass this challenge by accident:
 * the visible fit m = 2, c = 1 has visible MSE 0.02 but hidden
 * MSE 3.5.
 */

import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";

/** The hidden points, as (x, y) pairs. */
export const HIDDEN_DATASET_POINTS: readonly { x: number; y: number }[] = [
  { x: 0, y: 1 },
  { x: 1, y: 2 },
  { x: 2, y: 3 },
  { x: 3, y: 4 },
];

/** The hidden points in model module dataset shape. */
export const HIDDEN_DATASET: Dataset = HIDDEN_DATASET_POINTS.map(
  (point) => ({ x: [point.x], y: point.y }),
);

/**
 * Mean squared error of the line y = slope * x + intercept on the
 * hidden points. Computed through the linear model module, so it can
 * never disagree with the visible loss maths.
 */
export function computeHiddenLoss(
  slope: number,
  intercept: number,
): number {
  return linearRegression.loss(
    createLinearRegressionState({ slope, intercept }),
    HIDDEN_DATASET,
  );
}
