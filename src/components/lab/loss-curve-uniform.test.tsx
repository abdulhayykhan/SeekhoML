/**
 * Phase 4 Step 4.2: loss curve upgrade in every lab that plots one.
 *
 * Each lab below plots a loss history in Train Karo, so each one
 * gets the same reading tools from the shared LossChart: hover or
 * tap a point for its exact step and value, a labelled best marker
 * for the minimum of the current history, and a plain English
 * status line. KNN and Train / Test Split plot no loss curve, KNN
 * reveals neighbours and the split lab counts revealed points, so
 * they get no fake curve and are asserted separately.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { ComponentType } from "react";

import type { StepId } from "@/lib/design-tokens";
import { resetLabTestState } from "@/test/lab-test-helpers";

import { BiasVarianceLab } from "./BiasVarianceLab";
import { DecisionTreeLab } from "./DecisionTreeLab";
import { KMeansLab } from "./KMeansLab";
import { KnnLab } from "./KnnLab";
import { LinearLab } from "./LinearLab";
import { LogisticLab } from "./LogisticLab";
import { LossCurveLab } from "./LossCurveLab";
import { OverfittingUnderfittingLab } from "./OverfittingUnderfittingLab";
import { TrainTestSplitLab } from "./TrainTestSplitLab";

interface CurveCase {
  name: string;
  Lab: ComponentType<{ initialStep: StepId }>;
  /** Readout after hovering the first plotted point. */
  firstReadout: RegExp;
  /** Best marker label after two steps. */
  bestText: RegExp;
  /** Status line after two steps. */
  statusText: RegExp;
}

const CURVE_LABS: CurveCase[] = [
  {
    name: "Linear Regression",
    Lab: LinearLab,
    // First gradient step from m = 0, c = 0 at learning rate 0.01
    // lands at MSE 30.4005, worked out in the train tests.
    firstReadout: /Step 1: MSE 30\.4005/,
    bestText: /Best MSE: .* at step 2/,
    statusText: /MSE is falling well/,
  },
  {
    name: "Logistic Regression",
    Lab: LogisticLab,
    firstReadout: /Step 1: Log loss \d+\.\d{4}/,
    bestText: /Best Log loss: .* at step 2/,
    statusText: /Log loss is falling/,
  },
  {
    name: "Decision Tree",
    Lab: DecisionTreeLab,
    firstReadout: /Step 1: Classification error \d+\.\d{4}/,
    bestText: /Best Classification error: .* at step \d/,
    statusText: /Classification error (is falling|has stopped improving|has reached zero)/,
  },
  {
    name: "K-Means",
    Lab: KMeansLab,
    // WCSS is 26 before training and 11 after one Lloyd iteration
    // at K = 2, and the second iteration confirms convergence at
    // the same WCSS, so the best stays at step 1.
    firstReadout: /Step 1: WCSS 11\.00/,
    bestText: /Best WCSS: 11\.00 at step 1/,
    statusText: /WCSS has stopped improving/,
  },
  {
    name: "Overfitting vs Underfitting",
    Lab: OverfittingUnderfittingLab,
    firstReadout: /Degree 0: Test MSE \d+\.\d{4}/,
    // Test MSE is lowest at degree 2 with 0.0179.
    bestText: /Best Test MSE: 0\.0179 at degree 2/,
    statusText: /Test MSE is falling well/,
  },
  {
    name: "Bias and Variance",
    Lab: BiasVarianceLab,
    firstReadout: /Training set 1: Running total \d+\.\d{4}/,
    bestText: /Lowest running total so far: .* at training set \d/,
    statusText: /Running total is settling/,
  },
  {
    name: "How to Read a Loss Curve",
    Lab: LossCurveLab,
    // Falling curve train loss is 0.10 + 1.90 x 0.70^e, so epoch 0
    // is exactly 2.0000 and epoch 2 is the best so far.
    firstReadout: /Epoch 0: Train loss 2\.0000/,
    bestText: /Best Train loss: .* at epoch 2/,
    statusText: /Train loss is falling well/,
  },
];

describe("loss curve upgrade, Phase 4 Step 4.2", () => {
  beforeEach(() => {
    resetLabTestState();
  });

  it.each(CURVE_LABS)(
    "$name: hover readout, labelled best marker, and status line",
    ({ Lab, firstReadout, bestText, statusText }) => {
      render(<Lab initialStep="train" />);
      fireEvent.click(screen.getByRole("button", { name: "Step" }));
      fireEvent.click(screen.getByRole("button", { name: "Step" }));

      expect(screen.getByTestId("best-loss-marker")).toBeInTheDocument();
      expect(screen.getByText(bestText)).toBeInTheDocument();
      expect(screen.getByTestId("loss-status")).toHaveTextContent(statusText);

      fireEvent.mouseEnter(screen.getAllByTestId("loss-point")[0]);
      expect(screen.getByTestId("loss-readout")).toHaveTextContent(
        firstReadout,
      );
    },
  );

  it.each([
    { name: "K-Nearest Neighbours", Lab: KnnLab },
    { name: "Train / Test Split", Lab: TrainTestSplitLab },
  ])("$name: no loss curve is faked where none exists", ({ Lab }) => {
    render(<Lab initialStep="train" />);
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.queryByTestId("loss-line")).not.toBeInTheDocument();
    expect(screen.queryByTestId("loss-readout")).not.toBeInTheDocument();
  });
});
