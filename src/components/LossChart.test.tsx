import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LossChart } from "./LossChart";

describe("LossChart", () => {
  it("handles an empty history without crashing", () => {
    render(<LossChart lossHistory={[]} status="No training yet." />);

    expect(screen.getByText("No training yet.")).toBeInTheDocument();
    expect(screen.getByText(/No training data yet/)).toBeInTheDocument();
    expect(screen.queryByTestId("loss-line")).not.toBeInTheDocument();
  });

  it("renders the loss line and the plain text status for a populated history", () => {
    render(
      <LossChart
        lossHistory={[4, 2, 1]}
        currentStep={3}
        status="Step 3, loss falling."
      />,
    );

    expect(screen.getByTestId("loss-line")).toBeInTheDocument();
    expect(screen.getByText("Step 3, loss falling.")).toBeInTheDocument();
    expect(screen.getByText(/Best loss: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Current step: 3/)).toBeInTheDocument();
  });

  it("marks the best loss and the current step", () => {
    render(
      <LossChart lossHistory={[4, 1, 2]} currentStep={3} />,
    );

    expect(screen.getByTestId("best-loss-marker")).toBeInTheDocument();
    expect(screen.getByTestId("current-step-marker")).toBeInTheDocument();
  });

  it("computes the best loss from the history when no best loss is given", () => {
    render(<LossChart lossHistory={[3, 0.5, 2]} />);
    expect(screen.getByText(/Best loss: 0.5/)).toBeInTheDocument();
  });

  it("handles a single loss value", () => {
    render(<LossChart lossHistory={[2.5]} currentStep={1} />);
    expect(screen.getByTestId("loss-line")).toBeInTheDocument();
    expect(screen.getByText(/Best loss: 2.5/)).toBeInTheDocument();
  });

  it("scales to a narrow screen through its viewBox instead of a fixed width", () => {
    render(<LossChart lossHistory={[4, 2, 1]} currentStep={3} />);

    const chart = screen.getByRole("region", {
      name: /Loss chart with 3 points/,
    });
    expect(chart.getAttribute("viewBox")).toBe("0 0 560 240");
    expect(chart.getAttribute("class")).toContain("max-w-full");
  });

  it("labels the best marker with its step and value", () => {
    render(
      <LossChart lossHistory={[4, 1, 2]} currentStep={3} lossLabel="MSE" />,
    );
    // Minimum is 1 at index 1, which is step 2 when history starts
    // at step 1.
    expect(screen.getByText(/Best MSE: 1\.0000 at step 2/)).toBeInTheDocument();
  });

  it("shows a plain English status line from the history", () => {
    render(<LossChart lossHistory={[4, 2, 1]} lossLabel="MSE" />);
    expect(screen.getByTestId("loss-status")).toHaveTextContent(
      /MSE is falling well/,
    );
  });

  it("reads any point on hover, with its exact step and loss", () => {
    render(<LossChart lossHistory={[4, 2.5, 1]} lossLabel="MSE" />);
    const points = screen.getAllByTestId("loss-point");
    expect(points).toHaveLength(3);
    fireEvent.mouseEnter(points[1]);
    expect(screen.getByTestId("loss-readout")).toHaveTextContent(
      "Step 2: MSE 2.5000",
    );
  });

  it("reads any point by touch or click and by the keyboard slider", () => {
    render(
      <LossChart
        lossHistory={[2, 1.4, 0.98]}
        lossLabel="Train loss"
        stepLabel="Epoch"
        firstStep={0}
      />,
    );
    fireEvent.click(screen.getAllByTestId("loss-point")[0]);
    expect(screen.getByTestId("loss-readout")).toHaveTextContent(
      "Epoch 0: Train loss 2.0000",
    );
    fireEvent.change(
      screen.getByRole("slider", { name: /Inspect epoch/ }),
      { target: { value: "2" } },
    );
    expect(screen.getByTestId("loss-readout")).toHaveTextContent(
      "Epoch 2: Train loss 0.9800",
    );
  });

  it("updates the best marker and readout when a new run replaces the history", () => {
    const { rerender } = render(
      <LossChart lossHistory={[4, 1, 2]} lossLabel="MSE" />,
    );
    fireEvent.mouseEnter(screen.getAllByTestId("loss-point")[1]);
    expect(screen.getByTestId("loss-readout")).toHaveTextContent("Step 2");

    rerender(<LossChart lossHistory={[9]} lossLabel="MSE" />);
    expect(screen.getByText(/Best MSE: 9\.0000 at step 1/)).toBeInTheDocument();
    expect(screen.getByTestId("loss-readout")).toHaveTextContent(
      "Step 1: MSE 9.0000",
    );
    expect(screen.getByTestId("loss-status")).toHaveTextContent(
      /cannot show a trend/,
    );
  });
});
