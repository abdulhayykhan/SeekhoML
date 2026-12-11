import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { PROGRESS_STORAGE_KEY, readProgress } from "@/lib/progress/progress";

import { TrainTestSplitLab } from "./TrainTestSplitLab";

describe("Train / Test Split mini-lab", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows the Dekho split visual with 16 train and 4 test", () => {
    render(<TrainTestSplitLab initialStep="dekho" />);
    expect(
      screen.getByRole("heading", { name: "Train / Test Split" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/16 train points and 4 test points/)).toBeInTheDocument();
    expect(screen.getByText(/Train score: 100%/)).toBeInTheDocument();
    expect(screen.getByText(/Test score: 50%/)).toBeInTheDocument();
  });

  it("Khelo slider changes the split counts live", () => {
    render(<TrainTestSplitLab initialStep="khelo" />);
    expect(screen.getByText(/Train: 16 points \(80%\)/)).toBeInTheDocument();
    expect(screen.getByText(/Test: 4 points \(20%\)/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Test share percent"), {
      target: { value: "30" },
    });
    expect(screen.getByText(/Train: 14 points \(70%\)/)).toBeInTheDocument();
    expect(screen.getByText(/Test: 6 points \(30%\)/)).toBeInTheDocument();
  });

  it("Samjho shows live formula numbers for the chosen split", () => {
    render(<TrainTestSplitLab initialStep="samjho" />);
    expect(screen.getByText(/test count = 20 x 20 \/ 100 = 4/)).toBeInTheDocument();
    expect(screen.getByText(/2 correct of 4 test points = 50%/)).toBeInTheDocument();
  });

  it("Train Karo steps through split, memorise, predict, score", () => {
    render(<TrainTestSplitLab initialStep="train" />);
    expect(screen.getByText(/Step 0 of 4/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText(/Split first: 16 train, 4 test/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText(/Memorised 16 train labels/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText(/guesses class 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(
      screen.getByText(/Train score 100% \(16 of 16\), test score 50% \(2 of 4\)/),
    ).toBeInTheDocument();
  });

  it("Test Karo quiz and challenge save foundation progress", async () => {
    render(<TrainTestSplitLab initialStep="test" />);
    expect(screen.getByText("Question 1 of 4")).toBeInTheDocument();
    // Default split is 20% test, so the challenge passes as shown.
    expect(screen.getByText(/Current split: 16 train \(80%\), 4 test \(20%\)/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Set the test share for a standard split",
      }),
    );
    expect(await screen.findByText("Passed")).toBeInTheDocument();
    const saved = readProgress();
    expect(saved["train-test-split"]?.challengesPassed).toEqual([
      "set-test-share-to-20-percent",
    ]);
    expect(
      window.localStorage.getItem(PROGRESS_STORAGE_KEY),
    ).toContain("train-test-split");
  });

  it("leaving Dekho through Next saves the step for the mini-lab", async () => {
    render(<TrainTestSplitLab initialStep="dekho" />);
    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/ }));
    expect(readProgress()["train-test-split"]?.completedSteps).toEqual([
      "dekho",
    ]);
  });
});
