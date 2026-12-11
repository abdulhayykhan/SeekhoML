import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { KnnLab } from "./KnnLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

function goToTestFromKhelo() {
  fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
}

describe("KnnLab Train Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("flips the prediction to class 0 when the third neighbour is revealed", () => {
    render(<KnnLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    fireEvent.click(stepButton);
    expect(
      screen.getByText(/Revealed 1 of 3 neighbours/),
    ).toBeInTheDocument();
    fireEvent.click(stepButton);
    expect(
      screen.getByText(/Step 2: \(2, 2\) class 0, distance 1.12/),
    ).toBeInTheDocument();
    fireEvent.click(stepButton);

    expect(
      screen.getByText(/Step 3: \(3, 1\) class 0, distance 1.50/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/All 3 neighbours revealed. Final prediction: class 0./),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error at K = 3: 0.00/),
    ).toBeInTheDocument();
  });

  it("has no learning rate slider, because KNN has no training phase", () => {
    render(<KnnLab initialStep={"train" as StepId} />);

    expect(
      screen.queryByRole("slider", { name: "Learning rate" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/KNN has no training phase/),
    ).toBeInTheDocument();
  });

  it("resets the vote so it can run again", () => {
    render(<KnnLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(
      screen.getByText(/Step 0 of 3. Press Step or Play/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Step 1: \(3, 3\)/),
    ).not.toBeInTheDocument();
  });
});

describe("KnnLab Test Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the real quiz and challenges in the Test panel", () => {
    render(<KnnLab initialStep={"test" as StepId} />);

    expect(screen.getByText("Test what you learned")).toBeInTheDocument();
    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
    expect(
      screen.getByText("What does KNN use to predict a new point?"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Classify the test point at K = 3"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Reach accuracy above 0.90 on the held-out set"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error on the ten lab points: 0.0000 at K = 3/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Test point \(3.0, 2.5\) prediction: class 0 at K = 3/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Held-out accuracy: 1.00 \(8 of 8\) at K = 3/),
    ).toBeInTheDocument();
  });

  it("answers the first real quiz question in the Test panel", () => {
    render(<KnnLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "The majority class of its K nearest neighbours",
      }),
    );

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeInTheDocument();
  });

  it("passes the prediction challenge at K = 3 and saves it to progress", () => {
    render(<KnnLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Classify the test point at K = 3",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().knn?.challengesPassed).toEqual([
      "classify-test-point-at-k3",
    ]);
    expect(savedProgress().knn?.completedSteps).toContain("test");
  });

  it("fails the prediction challenge at K = 1", () => {
    render(<KnnLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    goToTestFromKhelo();

    expect(
      screen.getByText(/Test point \(3.0, 2.5\) prediction: class 1 at K = 1/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Classify the test point at K = 3",
      }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().knn?.challengesPassed ?? []).toEqual([]);
  });

  it("passes the accuracy challenge at K = 3 and saves it to progress", () => {
    render(<KnnLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach accuracy above 0.90 on the held-out set",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().knn?.challengesPassed).toEqual([
      "reach-accuracy-above-0-90",
    ]);
  });

  it("fails the accuracy challenge at K = 1", () => {
    render(<KnnLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    goToTestFromKhelo();

    expect(
      screen.getByText(/Held-out accuracy: 0.88 \(7 of 8\) at K = 1/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach accuracy above 0.90 on the held-out set",
      }),
    );

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().knn?.challengesPassed ?? []).toEqual([]);
  });
});
