import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LogisticLab } from "./LogisticLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

describe("LogisticLab Train Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the mechanics of the first step before it runs", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);

    expect(screen.getByText("What the next step will do")).toBeInTheDocument();
    expect(
      screen.getByText(/Log loss terms add up to 5.55/),
    ).toBeInTheDocument();
    expect(screen.getByText("Gradient for w: -1.00")).toBeInTheDocument();
    expect(screen.getByText("Gradient for b: 0.00")).toBeInTheDocument();
  });

  it("warns and stops when a learning rate of 2 grows the loss", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);

    fireEvent.change(
      screen.getByRole("slider", { name: "Learning rate" }),
      { target: { value: "2" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      /The loss grew instead of shrinking/,
    );
    expect(screen.getByText(/Step 1, log loss 1.6051/)).toBeInTheDocument();
  });

  it("reaches log loss below 0.20 in 69 steps at the default learning rate 0.5", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 69; index += 1) {
      fireEvent.click(stepButton);
    }

    expect(screen.getByText(/Step 69, log loss 0.1996/)).toBeInTheDocument();
  });
});

describe("LogisticLab Test Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the real quiz and challenges in the Test panel", () => {
    render(<LogisticLab initialStep={"test" as StepId} />);

    expect(screen.getByText("Test what you learned")).toBeInTheDocument();
    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
    expect(
      screen.getByText("What does logistic regression learn from the data?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Reach log loss below 0.20")).toBeInTheDocument();
    expect(screen.getByText("Fit the hidden dataset")).toBeInTheDocument();
    // Before any training there is no trained loss yet, so the Test
    // step says so instead of showing the Khelo line loss as the
    // current loss. The hidden loss is still shown live.
    expect(screen.getByText(/No trained loss yet/)).toBeInTheDocument();
    expect(
      screen.getByText(/Hidden dataset loss \(log loss\): 0.6931/),
    ).toBeInTheDocument();
  });

  it("answers the first real quiz question in the Test panel", () => {
    render(<LogisticLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "A boundary that separates two classes",
      }),
    );

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeInTheDocument();
  });

  it("saves a passed visible challenge and the test step to progress", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);

    // The default learning rate is 0.5, and log loss first falls
    // below 0.20 at step 69.
    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 69; index += 1) {
      fireEvent.click(stepButton);
    }
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach log loss below 0.20",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().logistic?.challengesPassed).toEqual([
      "reach-log-loss-below-0-20",
    ]);
    expect(savedProgress().logistic?.completedSteps).toContain("test");
  });

  it("does not pass the hidden challenge on a boundary trained on the visible points", () => {
    // Training on the visible points at learning rate 0.5 for 69
    // steps fits them well, but the trained boundary misses the hidden
    // points, so the hidden challenge must fail until the Khelo
    // boundary is fitted to the hidden dataset.
    render(<LogisticLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 69; index += 1) {
      fireEvent.click(stepButton);
    }
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Fit the hidden dataset",
      }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().logistic?.challengesPassed ?? []).toEqual([]);
  });

  it("passes the hidden challenge after fitting the Khelo boundary to it", () => {
    render(<LogisticLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "Weight w" }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Bias b" }), {
      target: { value: "-3" },
    });
    // The visible loss is high for this boundary, because it fits
    // the hidden classes, not the visible ones, but the hidden loss
    // is what the challenge reads.
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));

    expect(
      screen.getByText(/Hidden dataset loss \(log loss\): 0.1809/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Fit the hidden dataset",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().logistic?.challengesPassed).toEqual([
      "fit-hidden-dataset",
    ]);
  });
});
