import { render, screen } from "@testing-library/react";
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
    expect(screen.getByText(/Step 3/)).toBeInTheDocument();
  });

  it("marks the best loss and the current step", () => {
    render(
      <LossChart lossHistory={[4, 1, 2]} currentStep={3} bestLoss={1} />,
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

    const chart = screen.getByRole("img", {
      name: /Loss chart with 3 training steps/,
    });
    expect(chart.getAttribute("viewBox")).toBe("0 0 560 240");
    expect(chart.getAttribute("class")).toContain("max-w-full");
  });
});
