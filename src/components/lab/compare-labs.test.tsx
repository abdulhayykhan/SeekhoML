import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LinearLab } from "./LinearLab";
import { LogisticLab } from "./LogisticLab";
import type { StepId } from "@/lib/design-tokens";
import { PROGRESS_STORAGE_KEY } from "@/lib/progress/progress";

describe("compare mode in the Train steps, Step 4.4", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("linear compare is a sandbox that leaves training untouched", () => {
    render(<LinearLab initialStep={"train" as StepId} />);
    expect(
      screen.getByText("Compare two learning rates"),
    ).toBeInTheDocument();
    // Train one real step first, so there is trained state to protect.
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText("Current step: 1")).toBeInTheDocument();
    const progressBefore = window.localStorage.getItem(
      PROGRESS_STORAGE_KEY,
    );
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    // Default A 0.01 against B 0.5: B diverges, A reaches the cap.
    expect(screen.getByTestId("compare-curve-a")).toBeInTheDocument();
    expect(screen.getByTestId("compare-curve-b")).toBeInTheDocument();
    expect(
      screen.getByText(/B final MSE 3705\.3948 after 1 step/),
    ).toBeInTheDocument();
    // The main trained state and saved progress did not move.
    expect(screen.getByText("Current step: 1")).toBeInTheDocument();
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(
      progressBefore,
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset compare" }));
    expect(screen.queryByTestId("compare-curve-a")).not.toBeInTheDocument();
    expect(screen.getByText("Current step: 1")).toBeInTheDocument();
  });

  it("logistic compare runs 0.01 against 0.5 on log loss", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);
    expect(
      screen.getByText("Compare two learning rates"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    expect(
      screen.getByText(/A final log loss 0\.5412 after 100 steps/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/B final log loss 0\.1684 after 100 steps/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("compare-takeaway")).toHaveTextContent(
      /B \(learning rate 0\.5\) ended lower/,
    );
    // No main training happened, so there is still no trained step.
    expect(screen.queryByText(/Current step: [1-9]/)).not.toBeInTheDocument();
  });
});
