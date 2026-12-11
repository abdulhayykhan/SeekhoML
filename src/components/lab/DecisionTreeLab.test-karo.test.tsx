import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { DecisionTreeLab } from "./DecisionTreeLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

function trainTwoSteps() {
  const stepButton = screen.getByRole("button", { name: "Step" });
  fireEvent.click(stepButton);
  fireEvent.click(stepButton);
}

function goToTestFromTrain() {
  fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
}

describe("DecisionTreeLab Train Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("has no learning rate slider, because a tree has no gradient step", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    expect(
      screen.queryByRole("slider", { name: "Learning rate" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/There is no learning rate to tune/),
    ).toBeInTheDocument();
  });

  it("resets the tree so it can grow again", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(
      screen.getByText(/Step 0 of 2. Press Step or Play/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Step 1: split x1 <= 3/),
    ).not.toBeInTheDocument();
  });

  it("shows the loss chart after a step", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(screen.getByTestId("loss-line")).toBeInTheDocument();
    expect(screen.getByText(/Current step: 1/)).toBeInTheDocument();
  });
});

describe("DecisionTreeLab Test Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the real quiz and challenges in the Test panel", () => {
    render(<DecisionTreeLab initialStep={"test" as StepId} />);

    expect(screen.getByText("Test what you learned")).toBeInTheDocument();
    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
    expect(
      screen.getByText("What does a decision tree use to predict a new point?"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Classify the test point at depth 2"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Reach accuracy above 0.90 on the held-out set"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No trained tree yet. Train in the Train step/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Held-out accuracy: no trained tree yet/),
    ).toBeInTheDocument();
  });

  it("answers the first real quiz question in the Test panel", () => {
    render(<DecisionTreeLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "It follows yes or no splits from the root to a leaf, then predicts the leaf class",
      }),
    );

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeInTheDocument();
  });

  it("shows the trained loss, prediction, and held-out accuracy after two steps", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    trainTwoSteps();
    goToTestFromTrain();

    expect(
      screen.getByText(
        /Current loss \(classification error\): 0.0000 after 2 training steps/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Test point \(1.5, 4.5\) prediction: class 1 at depth 2. Its true class is 1/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Held-out accuracy: 1.00 \(8 of 8\) at depth 2/),
    ).toBeInTheDocument();
  });

  it("passes the prediction challenge after two steps and saves it to progress", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    trainTwoSteps();
    goToTestFromTrain();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Classify the test point at depth 2",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress()["decision-tree"]?.challengesPassed).toEqual([
      "classify-test-point-at-depth-2",
    ]);
    expect(savedProgress()["decision-tree"]?.completedSteps).toContain("test");
  });

  it("fails the prediction challenge after one step", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    goToTestFromTrain();

    expect(
      screen.getByText(
        /Test point \(1.5, 4.5\) prediction: class 0 at depth 2. Its true class is 1/,
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Classify the test point at depth 2",
      }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress()["decision-tree"]?.challengesPassed ?? []).toEqual([]);
  });

  it("fails the prediction challenge with no trained tree", () => {
    render(<DecisionTreeLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Classify the test point at depth 2",
      }),
    );

    expect(screen.getByText(/No prediction yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
  });

  it("passes the accuracy challenge after two steps and saves it to progress", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    trainTwoSteps();
    goToTestFromTrain();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach accuracy above 0.90 on the held-out set",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress()["decision-tree"]?.challengesPassed).toEqual([
      "reach-tree-accuracy-above-0-90",
    ]);
  });

  it("fails the accuracy challenge after one step", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    goToTestFromTrain();

    expect(
      screen.getByText(/Held-out accuracy: 0.75 \(6 of 8\) at depth 2/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach accuracy above 0.90 on the held-out set",
      }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress()["decision-tree"]?.challengesPassed ?? []).toEqual([]);
  });
});
