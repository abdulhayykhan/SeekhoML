"use client";

/**
 * TrainControls, Phase 1 Step 1.3.
 *
 * The transport controls for training a model: Step, Play, Pause, Reset,
 * a speed control, and a learning rate slider when the caller supplies
 * one. The component holds no model logic. Play advances on a timer that
 * calls onStep, Pause stops that timer, and Reset and Step call their
 * callbacks exactly once per click.
 */

import { useEffect, useRef } from "react";

import { Button } from "./ui/Button";
import { Slider } from "./ui/Slider";

export type TrainSpeed = 0.5 | 1 | 2;

export interface TrainControlsProps {
  playing: boolean;
  speed: TrainSpeed;
  learningRate?: number;
  learningRateMin?: number;
  learningRateMax?: number;
  learningRateStep?: number;
  onStep: () => void;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: TrainSpeed) => void;
  onLearningRateChange?: (value: number) => void;
  disabled?: boolean;
}

const SPEEDS: TrainSpeed[] = [0.5, 1, 2];
const BASE_INTERVAL_MS = 600;

export function TrainControls({
  playing,
  speed,
  learningRate,
  learningRateMin = 0.001,
  learningRateMax = 1,
  learningRateStep = 0.001,
  onStep,
  onPlay,
  onPause,
  onReset,
  onSpeedChange,
  onLearningRateChange,
  disabled = false,
}: TrainControlsProps) {
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });

  useEffect(() => {
    if (!playing || disabled) {
      return undefined;
    }
    const timer = window.setInterval(
      () => onStepRef.current(),
      BASE_INTERVAL_MS / speed,
    );
    return () => window.clearInterval(timer);
  }, [playing, speed, disabled]);

  const showLearningRate =
    typeof learningRate === "number" &&
    typeof onLearningRateChange === "function";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Button
          variant="primary"
          accent="train"
          disabled={disabled}
          onClick={onStep}
        >
          Step
        </Button>
        <Button
          variant="primary"
          accent="train"
          disabled={disabled}
          onClick={onPlay}
        >
          Play
        </Button>
        <Button
          variant="secondary"
          accent="train"
          disabled={disabled}
          onClick={onPause}
        >
          Pause
        </Button>
        <Button
          variant="secondary"
          accent="train"
          disabled={disabled}
          onClick={onReset}
        >
          Reset
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-foreground">Speed</span>
        <div
          role="group"
          aria-label="Training speed"
          className="flex gap-2"
        >
          {SPEEDS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={speed === option}
              aria-label={`${option}x`}
              disabled={disabled}
              onClick={() => onSpeedChange(option)}
              className={`lab-btn ${
                speed === option ? "lab-btn-primary" : "lab-btn-secondary"
              }`}
              style={
                speed === option
                  ? ({ "--btn-accent": "#fbbf24" } as React.CSSProperties)
                  : undefined
              }
            >
              {`${option}x`}
            </button>
          ))}
        </div>
      </div>
      {showLearningRate ? (
        <Slider
          label="Learning rate"
          min={learningRateMin}
          max={learningRateMax}
          step={learningRateStep}
          value={learningRate as number}
          accent="train"
          disabled={disabled}
          onChange={onLearningRateChange as (value: number) => void}
        />
      ) : null}
    </div>
  );
}
