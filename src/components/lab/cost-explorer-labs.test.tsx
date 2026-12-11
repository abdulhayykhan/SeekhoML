import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LinearLab } from "./LinearLab";
import { LogisticLab } from "./LogisticLab";
import type { StepId } from "@/lib/design-tokens";

describe("cost explorer in the Train steps, Step 4.3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("tracks the trained line and clears back on reset", () => {
    render(<LinearLab initialStep={"train" as StepId} />);
    expect(screen.getByText("Cost function explorer")).toBeInTheDocument();
    expect(
      screen.getByText(/You are here: m = 0.00, c = 0.00, MSE = 47.1567/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(
      screen.queryByText(/You are here: m = 0.00, c = 0.00/),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/You are here: m = 0.41/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Reset to start" }),
    );
    expect(
      screen.getByText(/You are here: m = 0.00, c = 0.00, MSE = 47.1567/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("cost-readout")).toHaveTextContent(
      "m = 0.00, MSE = 47.1567",
    );
  });

  it("tracks the trained boundary and clears back on reset", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);
    expect(screen.getByText("Cost function explorer")).toBeInTheDocument();
    expect(
      screen.getByText(/You are here: w = 0.00, b = 0.00, log loss = 0.6931/),
    ).toBeInTheDocument();
    expect(screen.getByText(/no finite best/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(
      screen.queryByText(/You are here: w = 0.00, b = 0.00/),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Reset to start" }),
    );
    expect(
      screen.getByText(/You are here: w = 0.00, b = 0.00, log loss = 0.6931/),
    ).toBeInTheDocument();
  });
});
