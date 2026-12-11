"use client";

/**
 * TrainControls, Phase 1 Step 1.3, uniform in Phase 4 Step 4.1.
 *
 * The transport controls for training a model, the same in every lab:
 * Step, Play, Pause, Reset to start, Jump to End, a speed control
 * (0.5x, 1x, 2x), and a learning rate slider when the caller supplies
 * one. The component holds no model logic. Play advances on a timer
 * that calls onStep at the chosen speed, Pause stops that timer, and
 * Step, Reset to start, and Jump to End call their callbacks exactly
 * once per click. The caller says where training stands with atStart
 * and atEnd, and the disabled states follow from that one rule: at
 * the start there is nothing to reset, at the end there is no next
 * step, Play is off while already playing, and Pause is only on
 * while playing. Speed stays changeable so the learner can set it
 * before pressing Play.
 *
 * Audit fix pass group 1: unmounting while playing pauses training,
 * so leaving the Train step and coming back never resumes Play by
 * itself. A polite live region announces training paused or
 * training complete, once per transition, never every step.
 */

import { useEffect, useRef, useState } from "react";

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
  onJumpToEnd: () => void;
  /** Training is at step 0, so Reset to start has nothing to undo. */
  atStart?: boolean;
  /** Training reached its end, so no further step can run. */
  atEnd?: boolean;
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
  onJumpToEnd,
  atStart = false,
  atEnd = false,
  onSpeedChange,
  onLearningRateChange,
  disabled = false,
}: TrainControlsProps) {
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });

  const playingRef = useRef(playing);
  const onPauseRef = useRef(onPause);
  useEffect(() => {
    playingRef.current = playing;
    onPauseRef.current = onPause;
  });
  // Leaving the Train step unmounts these controls. Pause then, so
  // the playing flag in the lab does not restart the timer alone
  // when the learner comes back.
  useEffect(
    () => () => {
      if (playingRef.current) {
        onPauseRef.current();
      }
    },
    [],
  );

  const [announcement, setAnnouncement] = useState("");
  const previousRef = useRef({ playing, atEnd });
  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { playing, atEnd };
    if (atEnd && !previous.atEnd) {
      setAnnouncement("Training complete");
    } else if (previous.playing && !playing) {
      setAnnouncement("Training paused");
    } else if (!atEnd && previous.atEnd) {
      setAnnouncement("");
    }
  }, [playing, atEnd]);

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

  const stepRef = useRef<HTMLButtonElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const pauseRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const jumpRef = useRef<HTMLButtonElement>(null);
  // Audit 16: a button that disables itself while focused drops
  // focus to the page. Move focus to its counterpart instead.
  useEffect(() => {
    const buttons = [stepRef, playRef, pauseRef, resetRef, jumpRef]
      .map((ref) => ref.current)
      .filter(Boolean) as HTMLButtonElement[];
    const active = document.activeElement as HTMLButtonElement | null;
    if (active && buttons.includes(active) && active.disabled) {
      const order =
        active === playRef.current
          ? [pauseRef, resetRef, stepRef]
          : active === pauseRef.current
            ? [playRef, stepRef, resetRef]
            : [resetRef, pauseRef, playRef, stepRef];
      const target = order
        .map((ref) => ref.current)
        .find((button) => button && !button.disabled);
      target?.focus();
    }
  }, [playing, atEnd, atStart, disabled]);

  const showLearningRate =
    typeof learningRate === "number" &&
    typeof onLearningRateChange === "function";

  return (
    <div className="space-y-2">
      <div
        data-testid="train-announcement"
        aria-live="polite"
        className="sr-only"
      >
        {announcement}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          accent="train"
          disabled={disabled || atEnd}
          onClick={onStep}
          ref={stepRef}
        >
          Step
        </Button>
        <Button
          variant="primary"
          accent="train"
          disabled={disabled || atEnd || playing}
          onClick={onPlay}
          ref={playRef}
        >
          Play
        </Button>
        <Button
          variant="secondary"
          accent="train"
          disabled={disabled || !playing}
          onClick={onPause}
          ref={pauseRef}
        >
          Pause
        </Button>
        <Button
          variant="secondary"
          accent="train"
          disabled={disabled || atStart}
          onClick={onReset}
          ref={resetRef}
        >
          Reset to start
        </Button>
        <Button
          variant="secondary"
          accent="train"
          disabled={disabled || atEnd}
          onClick={onJumpToEnd}
          ref={jumpRef}
        >
          Jump to End
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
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
        <div>
          <div
            role="group"
            aria-label="Learning rate presets"
            className="mb-2 flex flex-wrap gap-2"
          >
            {[0.001, 0.01, 0.05, 0.1, 0.5, 1]
              .filter(
                (preset) =>
                  preset >= learningRateMin && preset <= learningRateMax,
              )
              .map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={learningRate === preset}
                  aria-label={`Set learning rate to ${preset}`}
                  disabled={disabled}
                  onClick={() =>
                    (onLearningRateChange as (value: number) => void)(preset)
                  }
                  className={`lab-btn min-h-11 ${
                    learningRate === preset
                      ? "lab-btn-primary"
                      : "lab-btn-secondary"
                  }`}
                  style={
                    learningRate === preset
                      ? ({ "--btn-accent": "#fbbf24" } as React.CSSProperties)
                      : undefined
                  }
                >
                  {preset}
                </button>
              ))}
          </div>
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
        </div>
      ) : null}
    </div>
  );
}
