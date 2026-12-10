import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LinearLab } from "./LinearLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

const CORRECT_ANSWERS = [
  "One straight line that best fits the points",
  "7",
  "9",
  "0",
  "m increases",
  "The loss grows and the line diverges",
];

function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

function answerQuizCorrectly() {
  for (const answer of CORRECT_ANSWERS) {
    fireEvent.click(screen.getByRole("button", { name: answer }));
    const nextButton = screen.getByRole("button", {
      name: /Next question|See results/i,
    });
    fireEvent.click(nextButton);
  }
}

function goBackToKhelo() {
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(
    screen.getByRole("slider", { name: "Slope m" }),
  ).toBeInTheDocument();
}

function goForwardToTest() {
  fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
  expect(screen.getByText("Test what you learned")).toBeInTheDocument();
}

function setKheloLine(slope: string, intercept: string) {
  fireEvent.change(screen.getByRole("slider", { name: "Slope m" }), {
    target: { value: slope },
  });
  fireEvent.change(screen.getByRole("slider", { name: "Intercept c" }), {
    target: { value: intercept },
  });
}

function checkChallenge(title: string) {
  fireEvent.click(
    screen.getByRole("button", { name: `Check ${title}` }),
  );
}

describe("LinearLab Test Karo, Step 2.6", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("fails the hidden challenge on the visible fit and passes it on m = 1, c = 1", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    goBackToKhelo();
    setKheloLine("2", "1");
    goForwardToTest();

    // The visible fit has MSE 0.02 on the visible points, but its
    // hidden loss is 3.5, so the hidden challenge must fail.
    expect(
      screen.getByText(/Hidden dataset loss \(MSE\): 3.5000/),
    ).toBeInTheDocument();
    checkChallenge("Fit the hidden dataset");
    expect(screen.getByText(/Current loss 3.5000/)).toBeInTheDocument();
    expect(screen.getByText(/above the target/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed ?? []).toEqual([]);

    goBackToKhelo();
    setKheloLine("1", "1");
    goForwardToTest();

    expect(
      screen.getByText(/Hidden dataset loss \(MSE\): 0.0000/),
    ).toBeInTheDocument();
    checkChallenge("Fit the hidden dataset");
    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "fit-hidden-dataset",
    ]);
    expect(savedProgress().linear?.completedSteps).toContain("test");
  });

  it("passes both challenges in sequence: train first, then fit the hidden dataset", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 52; index += 1) {
      fireEvent.click(stepButton);
    }
    expect(screen.getByText(/Step 52, MSE 0.0498/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    answerQuizCorrectly();
    expect(screen.getByText("6 out of 6 correct")).toBeInTheDocument();

    checkChallenge("Reach MSE below 0.05");
    expect(screen.getAllByText("Passed")).toHaveLength(1);
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "reach-mse-below-0-05",
    ]);

    // The trained line fits the visible points, so its hidden loss is
    // 3.1451. Fitting the hidden dataset means moving the Khelo line
    // to m = 1, c = 1, not training more on the visible points.
    expect(
      screen.getByText(/Hidden dataset loss \(MSE\): 7.5000/),
    ).toBeInTheDocument();
    goBackToKhelo();
    setKheloLine("1", "1");
    goForwardToTest();

    expect(
      screen.getByText(/Hidden dataset loss \(MSE\): 0.0000/),
    ).toBeInTheDocument();
    checkChallenge("Fit the hidden dataset");
    // The panel remounts when the learner leaves the Test step, but
    // it seeds its passed state from the saved progress, so the first
    // challenge still shows its Passed badge on return.
    expect(screen.getAllByText("Passed")).toHaveLength(2);
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "reach-mse-below-0-05",
      "fit-hidden-dataset",
    ]);
    expect(savedProgress().linear?.bestQuizScore).toBe(100);
    expect(savedProgress().linear?.completedSteps).toContain("test");
  });

  it("keeps both Passed badges when the learner leaves Test and comes back", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 52; index += 1) {
      fireEvent.click(stepButton);
    }
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    checkChallenge("Reach MSE below 0.05");
    expect(screen.getByText("Passed")).toBeInTheDocument();

    goBackToKhelo();
    setKheloLine("1", "1");
    goForwardToTest();
    checkChallenge("Fit the hidden dataset");
    expect(screen.getAllByText("Passed")).toHaveLength(2);

    // Leave Test for Train and come back: both badges must survive
    // the remount because they are seeded from saved progress.
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Train the line")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    expect(screen.getByText("Test what you learned")).toBeInTheDocument();
    expect(screen.getAllByText("Passed")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Check Fit the hidden dataset" }),
    ).toBeDisabled();
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "reach-mse-below-0-05",
      "fit-hidden-dataset",
    ]);
  });

  it("does not pass the visible challenge on the Khelo line without training", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    goBackToKhelo();
    setKheloLine("2", "1");
    goForwardToTest();

    // The Khelo line fits the visible points with MSE 0.02, but the
    // first challenge is about training, so it needs a trained loss.
    expect(
      screen.getByText(/No trained loss yet/),
    ).toBeInTheDocument();
    checkChallenge("Reach MSE below 0.05");
    expect(screen.getByText(/Train at least one step/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed ?? []).toEqual([]);
  });

  it("needs 52 steps at learning rate 0.01: fails at 51, passes at 52", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 51; index += 1) {
      fireEvent.click(stepButton);
    }
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    checkChallenge("Reach MSE below 0.05");
    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    const stepButtonAgain = screen.getByRole("button", { name: "Step" });
    fireEvent.click(stepButtonAgain);
    expect(screen.getByText(/Step 52, MSE 0.0498/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    checkChallenge("Reach MSE below 0.05");
    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "reach-mse-below-0-05",
    ]);
  });

  it("shows the hidden hint after two failed attempts in the lab", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    checkChallenge("Fit the hidden dataset");
    expect(
      screen.queryByText(/until the hidden loss falls below 0.05/),
    ).not.toBeInTheDocument();
    checkChallenge("Fit the hidden dataset");
    expect(
      screen.getByText(/until the hidden loss falls below 0.05/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Training does not change the hidden loss/),
    ).toBeInTheDocument();
  });

  it("shows the hidden loss from the Khelo line, not the trained loss", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 10; index += 1) {
      fireEvent.click(stepButton);
    }
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));

    // After 10 training steps the visible loss has fallen, but the
    // Khelo line is still m = 0, c = 0, so the hidden loss is 7.5.
    expect(screen.getByText(/Current loss \(MSE\): /)).toBeInTheDocument();
    expect(
      screen.getByText(/Hidden dataset loss \(MSE\): 7.5000/),
    ).toBeInTheDocument();
  });
});
