/**
 * Phase 4 Step 4.1: uniform TrainControls in every Train Karo step.
 *
 * Every lab, the 5 models and the 4 Foundations mini-labs, shows the
 * same controls with the same labels and disabled states: Step, Play,
 * Pause, Reset to start, Jump to End, and speed 0.5x, 1x, 2x. Jump to
 * End runs the shared model steps to the defined end of that lab, so
 * the end numbers below are the trained numbers, checked against
 * independent arithmetic where a number is asserted.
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

interface LabCase {
  name: string;
  Lab: ComponentType<{ initialStep: StepId }>;
  /** Text that only shows once training has reached its defined end. */
  endText: RegExp;
  /** Text that shows again after Reset to start. */
  startText: RegExp;
}

const LABS: LabCase[] = [
  {
    name: "Linear Regression",
    Lab: LinearLab,
    // 100 gradient steps at learning rate 0.01 from m = 0, c = 0 on
    // the 6 lab points end near m = 2.0513, c = 0.7725, MSE 0.0377,
    // worked out step by step outside the model module.
    endText: /Step 100, MSE 0\.0377/,
    startText: /Step 0\. Press Step or Play/,
  },
  {
    name: "Logistic Regression",
    Lab: LogisticLab,
    // 100 gradient steps at learning rate 0.5 from w = 0, b = 0 on
    // the 8 lab points end near w = 1.2152, b = -3.8797, log loss
    // 0.1684, worked out step by step outside the model module.
    endText: /Step 100, log loss 0\.1684/,
    startText: /Step 0\. Press Step or Play/,
  },
  {
    name: "K-Nearest Neighbours",
    Lab: KnnLab,
    // KNN does not train parameters, so the end is the final vote:
    // all K = 3 neighbours revealed.
    endText: /All 3 neighbours revealed\. Final prediction: class 0\./,
    startText: /Step 0 of 3/,
  },
  {
    name: "Decision Tree",
    Lab: DecisionTreeLab,
    endText: /Tree complete at depth 2/,
    startText: /Step 0 of 2/,
  },
  {
    name: "K-Means",
    Lab: KMeansLab,
    endText: /Training converged at step 2/,
    startText: /Step 0 of 2/,
  },
  {
    name: "Train / Test Split",
    Lab: TrainTestSplitLab,
    endText: /The gap is/,
    startText: /Step 0 of 4/,
  },
  {
    name: "Overfitting vs Underfitting",
    Lab: OverfittingUnderfittingLab,
    endText: /Step 7 of 7/,
    startText: /Step 0 of 7/,
  },
  {
    name: "Bias and Variance",
    Lab: BiasVarianceLab,
    endText: /Step 8 of 8/,
    startText: /Step 0 of 8/,
  },
  {
    name: "How to Read a Loss Curve",
    Lab: LossCurveLab,
    endText: /Epoch 10 of 10/,
    startText: /Epoch 0 of 10/,
  },
];

function button(name: string) {
  return screen.getByRole("button", { name });
}

describe("uniform TrainControls, Phase 4 Step 4.1", () => {
  beforeEach(() => {
    resetLabTestState();
  });

  it.each(LABS)(
    "$name: same labels, Jump to End reaches the end, Reset to start returns",
    ({ Lab, endText, startText }) => {
      render(<Lab initialStep="train" />);

      for (const label of [
        "Step",
        "Play",
        "Pause",
        "Reset to start",
        "Jump to End",
        "0.5x",
        "1x",
        "2x",
      ]) {
        expect(button(label)).toBeInTheDocument();
      }
      // At the start there is nothing to reset and nothing to pause.
      expect(button("Reset to start")).toBeDisabled();
      expect(button("Pause")).toBeDisabled();
      expect(button("Step")).toBeEnabled();
      expect(button("Play")).toBeEnabled();
      expect(button("Jump to End")).toBeEnabled();

      fireEvent.click(button("Jump to End"));

      expect(screen.getAllByText(endText).length).toBeGreaterThan(0);
      // At the end, stepping further is not offered.
      expect(button("Step")).toBeDisabled();
      expect(button("Play")).toBeDisabled();
      expect(button("Jump to End")).toBeDisabled();
      expect(button("Pause")).toBeDisabled();
      expect(button("Reset to start")).toBeEnabled();

      fireEvent.click(button("Reset to start"));

      expect(screen.getAllByText(startText).length).toBeGreaterThan(0);
      expect(button("Reset to start")).toBeDisabled();
      expect(button("Step")).toBeEnabled();
      expect(button("Jump to End")).toBeEnabled();
    },
  );

  it("Linear Regression: Jump to End from part way runs the remaining steps", () => {
    render(<LinearLab initialStep="train" />);

    fireEvent.click(button("Step"));
    fireEvent.click(button("Step"));
    expect(screen.getByText(/Step 2, MSE/)).toBeInTheDocument();

    fireEvent.click(button("Jump to End"));

    expect(screen.getByText(/Step 100, MSE 0\.0377/)).toBeInTheDocument();
    expect(screen.getByText(/Reached the 100 step limit/)).toBeInTheDocument();
  });

  it("Linear Regression: Jump to End stops at divergence, like Play", () => {
    render(<LinearLab initialStep="train" />);

    fireEvent.change(screen.getByRole("slider", { name: "Learning rate" }), {
      target: { value: "1" },
    });
    fireEvent.click(button("Jump to End"));

    // One step at learning rate 1 grows the loss from 47.16 to
    // 16539.23, so the jump stops there instead of running to 100.
    expect(screen.getByText(/Step 1, MSE 16539\.23/)).toBeInTheDocument();
    expect(button("Step")).toBeDisabled();
    expect(button("Jump to End")).toBeDisabled();
    expect(button("Reset to start")).toBeEnabled();
  });
});
