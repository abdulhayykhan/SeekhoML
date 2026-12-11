import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CostExplorer } from "./CostExplorer";
import {
  linearCostExplorer,
  logisticCostExplorer,
} from "@/lib/lab/cost-explorer";

const LINEAR_POINTS = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

const LOGISTIC_POINTS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 3, y: 0 },
  { x: 4, y: 1 },
  { x: 5, y: 1 },
  { x: 6, y: 1 },
  { x: 7, y: 1 },
];

describe("CostExplorer", () => {
  it("marks where the trained linear model sits and the slice best", () => {
    render(
      <CostExplorer data={linearCostExplorer(LINEAR_POINTS, 0, 0)} />,
    );
    expect(screen.getByTestId("cost-current-marker")).toBeInTheDocument();
    expect(screen.getByTestId("cost-best-marker")).toBeInTheDocument();
    expect(screen.getByTestId("cost-curve")).toBeInTheDocument();
    expect(screen.getByText(/You are here: m = 0.00, c = 0.00/)).toBeInTheDocument();
    expect(screen.getAllByText(/MSE = 47.1567/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Lowest on this slice/).length).toBeGreaterThan(0);
    expect(screen.getByText(/least squares/)).toBeInTheDocument();
  });

  it("inspects exact values with the keyboard slider", () => {
    const data = linearCostExplorer(LINEAR_POINTS, 2, 1);
    render(<CostExplorer data={data} />);
    const slider = screen.getByLabelText(/Inspect slope/);
    fireEvent.change(slider, { target: { value: "2" } });
    // m = 2 holding c = 1 is the known MSE 0.0233 on these points.
    expect(screen.getByTestId("cost-readout")).toHaveTextContent(
      "m = 2.00, MSE = 0.0233",
    );
  });

  it("inspects a point on hover and switches parameter", () => {
    render(
      <CostExplorer data={logisticCostExplorer(LOGISTIC_POINTS, 0, 0)} />,
    );
    const points = screen.getAllByTestId("cost-point");
    expect(points.length).toBeGreaterThan(3);
    fireEvent.mouseEnter(points[points.length - 1]);
    expect(screen.getByTestId("cost-readout")).toHaveTextContent(/w =/);
    fireEvent.click(screen.getByRole("button", { name: /Bias/ }));
    expect(screen.getByLabelText(/Inspect bias/)).toBeInTheDocument();
    expect(screen.getByTestId("cost-readout")).toHaveTextContent(
      "b = 0.00, log loss = 0.6931",
    );
    expect(screen.getByText(/no finite best/)).toBeInTheDocument();
    expect(screen.getAllByText(/grid/).length).toBeGreaterThan(0);
  });

  it("follows the current values when training or reset changes them", () => {
    const { rerender } = render(
      <CostExplorer data={linearCostExplorer(LINEAR_POINTS, 2, 1)} />,
    );
    expect(screen.getByText(/You are here: m = 2.00/)).toBeInTheDocument();
    rerender(
      <CostExplorer data={linearCostExplorer(LINEAR_POINTS, 0, 0)} />,
    );
    expect(screen.getByText(/You are here: m = 0.00, c = 0.00/)).toBeInTheDocument();
    expect(screen.getByTestId("cost-readout")).toHaveTextContent(
      "m = 0.00, MSE = 47.1567",
    );
  });

  it("says when the chart top is capped", () => {
    render(
      <CostExplorer data={linearCostExplorer(LINEAR_POINTS, 0, 0)} />,
    );
    expect(screen.getByText(/top of this chart is capped/)).toBeInTheDocument();
    expect(screen.getByText(/Exact values are in the readout/)).toBeInTheDocument();
  });
});
