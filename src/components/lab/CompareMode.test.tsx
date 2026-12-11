import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CompareMode } from "./CompareMode";
import { runCompare } from "@/lib/lab/compare";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";

const POINTS: Dataset = [
  { x: [0], y: 1 },
  { x: [1], y: 2.8 },
  { x: [2], y: 5.2 },
  { x: [3], y: 6.9 },
  { x: [4], y: 9.1 },
  { x: [5], y: 10.8 },
];

function renderCompare(runKey = "points-v1") {
  return render(
    <CompareMode
      lossLabel="MSE"
      startLabel="m = 0, c = 0"
      learningRateMin={0.001}
      learningRateMax={1}
      learningRateStep={0.001}
      defaultRateA={0.01}
      defaultRateB={0.5}
      presets={[0.01, 0.05, 0.5]}
      cap={100}
      runKey={runKey}
      onRun={(rateA, rateB) => {
        const initial = createLinearRegressionState({
          slope: 0,
          intercept: 0,
        });
        return runCompare({
          initialState: initial,
          initialLoss: linearRegression.loss(initial, POINTS),
          trainStep: (state, learningRate) =>
            linearRegression.trainStep(state, POINTS, { learningRate }),
          learningRates: [rateA, rateB],
          cap: 100,
        });
      }}
    />,
  );
}

describe("CompareMode, Step 4.4", () => {
  it("runs two settings side by side on one chart with a legend", () => {
    renderCompare();
    expect(screen.getByText("Compare two learning rates")).toBeInTheDocument();
    expect(
      screen.getByText(/separate sandbox run/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not change your trained model/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    expect(screen.getByTestId("compare-curve-a")).toBeInTheDocument();
    expect(screen.getByTestId("compare-curve-b")).toBeInTheDocument();
    expect(
      screen.getByText("A: learning rate 0.01"),
    ).toBeInTheDocument();
    expect(screen.getByText("B: learning rate 0.5")).toBeInTheDocument();
    // Final loss, steps, and status per setting.
    expect(
      screen.getByText(/A final MSE 0\.0377 after 100 steps/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/B final MSE 3705\.3948 after 1 step/),
    ).toBeInTheDocument();
    expect(screen.getByText(/B diverged at step 1/)).toBeInTheDocument();
    // The diverged curve would flatten the chart, so the cap is stated.
    expect(screen.getByText(/chart top is capped/)).toBeInTheDocument();
    // Takeaway from the actual numbers.
    expect(screen.getByTestId("compare-takeaway")).toHaveTextContent(
      /diverged at step 1/,
    );
  });

  it("inspects both values at a step with the slider", () => {
    renderCompare();
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    const slider = screen.getByLabelText("Inspect compare step");
    fireEvent.change(slider, { target: { value: "1" } });
    expect(screen.getByTestId("compare-readout")).toHaveTextContent(
      "Step 1: A MSE 30.4005, B MSE 3705.3948",
    );
    fireEvent.change(slider, { target: { value: "50" } });
    // B ended at step 1, so its held value is labelled as ended.
    expect(screen.getByTestId("compare-readout")).toHaveTextContent(
      /B MSE 3705\.3948 \(ended at step 1\)/,
    );
  });

  it("presets set a rate and reset clears the run", () => {
    renderCompare();
    fireEvent.click(
      screen.getByRole("button", { name: "Set B to 0.05" }),
    );
    expect(screen.getByLabelText("Compare learning rate B")).toHaveValue(
      "0.05",
    );
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    expect(screen.getByTestId("compare-curve-a")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset compare" }));
    expect(screen.queryByTestId("compare-curve-a")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Pick two learning rates, then press Run compare/),
    ).toBeInTheDocument();
  });

  it("clears a stale run when the points change", () => {
    const { rerender } = renderCompare("points-v1");
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    expect(screen.getByTestId("compare-curve-a")).toBeInTheDocument();
    rerender(
      <CompareMode
        lossLabel="MSE"
        startLabel="m = 0, c = 0"
        learningRateMin={0.001}
        learningRateMax={1}
        learningRateStep={0.001}
        defaultRateA={0.01}
        defaultRateB={0.5}
        presets={[0.01, 0.05, 0.5]}
        cap={100}
        runKey="points-v2"
        onRun={() => {
          throw new Error("not run in this test");
        }}
      />,
    );
    expect(screen.queryByTestId("compare-curve-a")).not.toBeInTheDocument();
  });
});
