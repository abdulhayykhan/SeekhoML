import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LinearLab } from "./LinearLab";
import type { StepId } from "@/lib/design-tokens";

function renderTrainLab() {
  render(<LinearLab initialStep={"train" as StepId} />);
}

function setLearningRate(value: string) {
  fireEvent.change(screen.getByRole("slider", { name: "Learning rate" }), {
    target: { value },
  });
}

function clickStep() {
  fireEvent.click(screen.getByRole("button", { name: "Step" }));
}

describe("LinearLab Train Karo, Step 2.5", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the mechanics preview before any step, with no stage marked as just run", () => {
    renderTrainLab();

    expect(
      screen.getByText("What the next step will do"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Just ran")).not.toBeInTheDocument();
    // Forward pass from m = 0, c = 0: every prediction is 0, so the
    // last point has error 10.80 and squared error 116.64.
    expect(screen.getByText("Gradient for m: -41.43")).toBeInTheDocument();
    expect(screen.getByText("Gradient for c: -11.93")).toBeInTheDocument();
    expect(screen.getByText(/MSE before the step: 47.16/)).toBeInTheDocument();
  });

  it("advances exactly one step per Step click, with the model module numbers", () => {
    renderTrainLab();

    clickStep();

    expect(screen.getByText(/Step 1, MSE 30.4005/)).toBeInTheDocument();
    expect(screen.getByText("Current step: 1")).toBeInTheDocument();

    clickStep();

    expect(screen.getByText(/Step 2, MSE/)).toBeInTheDocument();
    expect(screen.getByText("Current step: 2")).toBeInTheDocument();
  });

  it("shows the mechanics of the step that just ran, with the update highlighted", () => {
    renderTrainLab();

    clickStep();

    expect(
      screen.getByText("Step 1: what just happened"),
    ).toBeInTheDocument();
    expect(screen.getByText("Just ran")).toBeInTheDocument();
    expect(screen.getByText(/MSE before the step: 47.16/)).toBeInTheDocument();
    expect(screen.getByText(/MSE after the step: 30.40/)).toBeInTheDocument();
    expect(
      screen.getByText(/m = 0.0000 - 0.01 x \(-41.43\) = 0.4143/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/c = 0.0000 - 0.01 x \(-11.93\) = 0.1193/),
    ).toBeInTheDocument();
  });

  it("says the loss is falling well after a good step", () => {
    renderTrainLab();

    expect(screen.getByText(/No training yet/)).toBeInTheDocument();

    clickStep();

    expect(
      screen.getByText(/Loss is falling well: from 47.16 down to 30.40/),
    ).toBeInTheDocument();
  });

  it("Play advances over time and Pause stops it", () => {
    renderTrainLab();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    // One step every 600 ms at 1x speed, so 2000 ms runs 3 steps.
    expect(screen.getByText(/Step 3, MSE/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText(/Step 3, MSE/)).toBeInTheDocument();
  });

  it("Reset restores the start, with an empty loss history", () => {
    renderTrainLab();

    clickStep();
    clickStep();
    expect(screen.getByText(/Step 2, MSE/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset to start" }));

    expect(screen.getByText("No training data yet.")).toBeInTheDocument();
    expect(
      screen.getByText("What the next step will do"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Just ran")).not.toBeInTheDocument();
    expect(screen.getByText(/No training yet/)).toBeInTheDocument();
  });

  it("shows the divergence warning when a too-high learning rate grows the loss", () => {
    renderTrainLab();

    setLearningRate("1");
    clickStep();

    const warning = screen.getByRole("alert");
    expect(warning).toHaveTextContent(/overshot the best line/);
    expect(screen.getByText(/MSE after the step: 16539.23/)).toBeInTheDocument();
  });

  it("Play stops by itself when the learning rate is too high", () => {
    renderTrainLab();

    setLearningRate("1");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    // The first step diverges, so Play stops after that one step
    // instead of running away.
    expect(screen.getByText(/Step 1, MSE 16539.2346/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /overshot the best line/,
    );
  });

  it("Play stops by itself at the 100 step cap", () => {
    renderTrainLab();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(70000);
    });

    expect(screen.getByText(/Step 100, MSE/)).toBeInTheDocument();
    expect(
      screen.getByText(/Reached the 100 step limit/),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(screen.getByText(/Step 100, MSE/)).toBeInTheDocument();
  });
});
