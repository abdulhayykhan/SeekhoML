/**
 * Hidden dataset for the Logistic Regression challenge
 * `fit-hidden-dataset`, Phase 3.
 *
 * The points are defined in the spec (`content/specs/logistic.md`) and
 * here in code, and nowhere the learner can see them: they are not in
 * the learner facing content file (`content/models/logistic.json`), and
 * the lab never renders them. The points are separated by a boundary
 * between 1 and 2, so a good fit has a boundary near x = 1.5.
 *
 * The hidden loss is always computed from the Khelo weight and bias,
 * through the same logistic model module as the visible loss, and
 * never from the visible loss. A boundary trained on the visible
 * points therefore cannot pass this challenge by accident: the
 * visible fit w = 1, b = -3.5 has visible log loss 0.196 but hidden
 * log loss 0.696.
 */

import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";

/** The hidden points, as (x, class) pairs. */
export const HIDDEN_DATASET_POINTS: readonly { x: number; y: number }[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 1 },
  { x: 3, y: 1 },
];

/** The hidden points in model module dataset shape. */
export const HIDDEN_DATASET: Dataset = HIDDEN_DATASET_POINTS.map(
  (point) => ({ x: [point.x], y: point.y }),
);

/**
 * Log loss of the boundary with weight w and bias b on the hidden
 * points. Computed through the logistic model module, so it can never
 * disagree with the visible loss maths.
 */
export function computeHiddenLogLoss(
  weight: number,
  bias: number,
): number {
  return logisticRegression.loss(
    createLogisticRegressionState({ weight, bias }),
    HIDDEN_DATASET,
  );
}
