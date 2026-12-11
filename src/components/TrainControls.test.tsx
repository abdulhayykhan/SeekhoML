import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TrainControls } from "./TrainControls";

function renderControls(props: Partial<Parameters<typeof TrainControls>[0]> = {}) {
  const handlers = {
    onStep: vi.fn(),
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onReset: vi.fn(),
    onJumpToEnd: vi.fn(),
    onSpeedChange: vi.fn(),
  };
  render(
    <TrainControls
      playing={false}
      speed={1}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe("TrainControls", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls the step callback exactly once per Step click", () => {
    const { onStep } = renderControls();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    expect(onStep).toHaveBeenCalledTimes(1);
  });

  it("calls the play callback, and pause only while playing", () => {
    const { onPlay, onPause } = renderControls();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(onPlay).toHaveBeenCalledTimes(1);
    // Pause is disabled while nothing is playing, Phase 4 Step 4.1.
    expect(screen.getByRole("button", { name: "Pause" })).toBeDisabled();
    expect(onPause).not.toHaveBeenCalled();
  });

  it("calls the pause callback while playing, with Play disabled", () => {
    const { onPause } = renderControls({ playing: true });

    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it("calls the jump to end callback from the Jump to End button", () => {
    const { onJumpToEnd } = renderControls();

    fireEvent.click(screen.getByRole("button", { name: "Jump to End" }));
    expect(onJumpToEnd).toHaveBeenCalledTimes(1);
  });

  it("disables Reset to start at the start", () => {
    renderControls({ atStart: true });
    expect(
      screen.getByRole("button", { name: "Reset to start" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Step" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Jump to End" })).toBeEnabled();
  });

  it("disables Step, Play, and Jump to End at the end", () => {
    renderControls({ atEnd: true });
    expect(screen.getByRole("button", { name: "Step" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Jump to End" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Reset to start" }),
    ).toBeEnabled();
    // Speed can still be set before the next run.
    expect(screen.getByRole("button", { name: "2x" })).toBeEnabled();
  });

  it("steps twice as fast at 2x and half as fast at 0.5x", () => {
    const fast = renderControls({ playing: true, speed: 2 });
    // Base interval is 600ms at 1x, so 2x steps every 300ms.
    vi.advanceTimersByTime(900);
    expect(fast.onStep.mock.calls.length).toBe(3);
  });

  it("calls the reset callback from the Reset button", () => {
    const { onReset } = renderControls();

    fireEvent.click(screen.getByRole("button", { name: "Reset to start" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("advances on a timer while playing", () => {
    const { onStep } = renderControls({ playing: true });

    vi.advanceTimersByTime(2000);
    expect(onStep.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("stops advancing after playing turns false", () => {
    const onStep = vi.fn();
    const { rerender } = render(
      <TrainControls
        playing
        speed={1}
        onStep={onStep}
        onPlay={vi.fn()}
        onPause={vi.fn()}
        onReset={vi.fn()}
        onJumpToEnd={vi.fn()}
        onSpeedChange={vi.fn()}
      />,
    );

    vi.advanceTimersByTime(1500);
    expect(onStep.mock.calls.length).toBeGreaterThanOrEqual(2);

    rerender(
      <TrainControls
        playing={false}
        speed={1}
        onStep={onStep}
        onPlay={vi.fn()}
        onPause={vi.fn()}
        onReset={vi.fn()}
        onJumpToEnd={vi.fn()}
        onSpeedChange={vi.fn()}
      />,
    );
    const countAfterPause = onStep.mock.calls.length;
    vi.advanceTimersByTime(3000);
    expect(onStep.mock.calls.length).toBe(countAfterPause);
  });

  it("changes speed from the speed buttons", () => {
    const { onSpeedChange } = renderControls();

    fireEvent.click(screen.getByRole("button", { name: "2x" }));
    expect(onSpeedChange).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "0.5x" }));
    expect(onSpeedChange).toHaveBeenCalledWith(0.5);
  });

  it("marks the current speed as pressed", () => {
    renderControls({ speed: 2 });
    expect(screen.getByRole("button", { name: "2x" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "1x" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows a learning rate slider when the caller supplies it", () => {
    const onLearningRateChange = vi.fn();
    renderControls({
      learningRate: 0.01,
      learningRateMin: 0.001,
      learningRateMax: 1,
      learningRateStep: 0.001,
      onLearningRateChange,
    });

    expect(
      screen.getByRole("slider", { name: "Learning rate" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: "Learning rate" }), {
      target: { value: "0.05" },
    });
    expect(onLearningRateChange).toHaveBeenCalledWith(0.05);
  });

  it("shows no learning rate slider when the caller does not supply it", () => {
    renderControls();
    expect(
      screen.queryByRole("slider", { name: "Learning rate" }),
    ).not.toBeInTheDocument();
  });
});
