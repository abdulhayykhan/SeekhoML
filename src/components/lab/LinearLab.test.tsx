import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LinearLab } from "./LinearLab";
import type { StepId } from "@/lib/design-tokens";

describe("LinearLab wiring, Step 1.3", () => {
  it("shows the ScatterPlot and live MSE in the Khelo panel", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByText(/Current MSE: 47.16/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "Slope m" }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Intercept c" }), {
      target: { value: "1" },
    });
    expect(screen.getByText(/Current MSE: 0.02/)).toBeInTheDocument();
  });

  it("shows live formula values in the Samjho panel", () => {
    render(<LinearLab initialStep={"samjho" as StepId} />);

    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
    expect(screen.getByText("y = m * x + c")).toBeInTheDocument();
    expect(screen.getByText("MSE = (1 / n) * sum((y - prediction) ^ 2)")).toBeInTheDocument();
  });

  it("trains one step and draws the loss chart in the Train panel", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    expect(screen.getByText("No training data yet.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(screen.getByTestId("loss-line")).toBeInTheDocument();
    expect(screen.getByText(/Step 1, MSE/)).toBeInTheDocument();
  });

  it("keeps the Dekho stage list with the Phase 2 animation note", () => {
    render(<LinearLab initialStep={"dekho" as StepId} />);

    expect(screen.getByText("Watch a line learn to fit")).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(screen.getByText(/arrives in Phase 2/)).toBeInTheDocument();
  });
});
