/**
 * Challenge ids per lab, Phase 5 Step 5.5.
 *
 * The home overall progress summary needs the known challenge ids for
 * every lab so passed totals count only real challenges for that lab
 * and cap at the true total. The ids live here as shared constants,
 * in content order, instead of importing every model content file and
 * foundations module into the home page bundle. A data-driven test in
 * src/lib/home/overall-progress.test.ts cross-checks this list
 * against the five content files and the four foundations challenge
 * constants, so adding or renaming a challenge fails that test until
 * this list is updated with it.
 *
 * One id, fit-hidden-dataset, exists in both the Linear and Logistic
 * labs, so ids are only unique within a lab, never across labs.
 */

import type { LabId } from "../progress/progress";

export const LAB_CHALLENGE_IDS: Readonly<Record<LabId, readonly string[]>> = {
  linear: ["reach-mse-below-0-05", "fit-hidden-dataset", "reach-mse-below-0-03"],
  logistic: [
    "reach-log-loss-below-0-20",
    "fit-hidden-dataset",
    "reach-log-loss-below-0-15",
  ],
  "decision-tree": [
    "classify-test-point-at-depth-2",
    "reach-tree-accuracy-above-0-90",
    "reach-tree-held-out-accuracy-1-0",
  ],
  knn: [
    "classify-test-point-at-k3",
    "reach-accuracy-above-0-90",
    "reach-held-out-accuracy-1-0",
  ],
  kmeans: [
    "reach-wcss-below-12",
    "assign-test-point-to-cluster-1",
    "reach-wcss-below-12-in-1-step",
  ],
  "train-test-split": ["set-test-share-to-20-percent"],
  "overfitting-underfitting": ["choose-degree-with-lowest-test-error"],
  "bias-variance": ["choose-flexibility-with-lowest-total-error"],
  "loss-curve": ["choose-epoch-with-lowest-validation-loss"],
};
