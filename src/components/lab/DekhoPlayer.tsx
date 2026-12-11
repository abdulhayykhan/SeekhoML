"use client";

/**
 * DekhoPlayer, Phase 2 Step 2.2.
 *
 * The animated Dekho walkthrough for a model lab. It is driven entirely
 * by the Dekho stages from the model content file: stage titles,
 * descriptions, and durations all come from props, never from hardcoded
 * strings in this component. The chart is a plain SVG so the points, the
 * line, and the vertical error lines are all in the document and easy
 * to check, on a phone width as well as on desktop.
 *
 * Playback: Play advances one second at a time through each stage for
 * its content duration. In the last stage the line moves in ten small
 * steps from the first line toward the best fit, and the error lines
 * get shorter as the mean squared error falls. Step forward and Step
 * back move one stage at a time, and inside the last stage they move
 * one shrink step at a time. Replay returns to the first stage.
 *
 * Reduced motion: when the user prefers reduced motion, Play is
 * disabled, nothing advances on its own, and the learner steps through
 * the stages manually with the same controls.
 */

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { Button } from "@/components/ui/Button";
import { CLUSTER_COLORS } from "@/components/ScatterPlot";
import type { DekhoStage } from "@/lib/content/model-content";
import { STEP_ACCENTS } from "@/lib/design-tokens";
import {
  SHRINK_STEPS,
  dekhoVisualState,
  type DekhoLine,
  type DekhoPoint,
  type DekhoVisualState,
} from "@/lib/lab/dekho";

export interface DekhoPlayerProps {
  title: string;
  stages: DekhoStage[];
  points: DekhoPoint[];
  xDomain?: [number, number];
  yDomain?: [number, number];
  /**
   * Label for the loss shown under the chart, "MSE" for Linear
   * Regression and "Log loss" for Logistic Regression.
   */
  lossLabel?: string;
  /**
   * Visual state for one stage. Defaults to the linear Dekho maths;
   * the logistic lab passes its own logistic visual state.
   */
  visualState?: (
    points: DekhoPoint[],
    stageId: string,
    shrinkProgress: number,
  ) => DekhoVisualState;
  /**
   * Curve for the line, when the line is not straight. The logistic
   * lab passes the sigmoid curve for its boundary.
   */
  curve?: (line: DekhoLine) => (x: number) => number;
  /** How to describe the line in the readout, when it is not y = mx + c. */
  formatLine?: (line: DekhoLine) => string;
  /**
   * Class of each point, 0 or 1, when the points belong to two
   * classes. The KNN lab passes the class of each point so the two
   * groups are different colours; without it every point is teal.
   */
  pointClasses?: readonly number[];
  /**
   * Text shown when there is no loss yet. "No line yet" for the
   * line labs, "No vote yet" for KNN, which has no line.
   */
  lossEmptyText?: string;
}

const PLOT_WIDTH = 560;
const PLOT_HEIGHT = 360;
const MARGIN = { top: 16, right: 16, bottom: 32, left: 40 };
const TICK_MS = 1000;

interface PlaybackProgress {
  stageIndex: number;
  shrinkStep: number;
  secondsInStage: number;
}

const INITIAL_PROGRESS: PlaybackProgress = {
  stageIndex: 0,
  shrinkStep: 0,
  secondsInStage: 0,
};

/**
 * One second of playback from a progress value. Functional updates
 * chain correctly even when several timer ticks fire before React
 * re-renders, which a ref mirror would not.
 */
function advanceProgress(
  previous: PlaybackProgress,
  stages: DekhoStage[],
): PlaybackProgress {
  const stage = stages[previous.stageIndex];
  if (!stage) {
    return previous;
  }
  if (stage.id === "errors-shrink") {
    if (previous.shrinkStep < SHRINK_STEPS) {
      return { ...previous, shrinkStep: previous.shrinkStep + 1 };
    }
    return previous;
  }
  if (previous.secondsInStage + 1 >= stage.durationSeconds) {
    if (previous.stageIndex < stages.length - 1) {
      return { stageIndex: previous.stageIndex + 1, shrinkStep: 0, secondsInStage: 0 };
    }
    return previous;
  }
  return { ...previous, secondsInStage: previous.secondsInStage + 1 };
}

function progressAtEnd(
  progress: PlaybackProgress,
  stages: DekhoStage[],
): boolean {
  const stage = stages[progress.stageIndex];
  if (!stage) {
    return true;
  }
  if (progress.stageIndex < stages.length - 1) {
    return false;
  }
  if (stage.id === "errors-shrink") {
    return progress.shrinkStep >= SHRINK_STEPS;
  }
  return true;
}

function formatLine(line: DekhoLine): string {
  const { slope, intercept } = line;
  const slopeText = `${slope.toFixed(2)}x`;
  const interceptText =
    intercept < 0
      ? ` - ${Math.abs(intercept).toFixed(2)}`
      : ` + ${intercept.toFixed(2)}`;
  return `y = ${slopeText}${interceptText}`;
}

export function DekhoPlayer({
  title,
  stages,
  points,
  xDomain = [0, 6],
  yDomain = [0, 12],
  lossLabel = "MSE",
  visualState = dekhoVisualState,
  curve,
  formatLine: formatLineProp,
  pointClasses,
  lossEmptyText = "No line yet",
}: DekhoPlayerProps) {
  const framerReducedMotion = useReducedMotion();
  const [mediaReducedMotion, setMediaReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const reducedMotion =
    framerReducedMotion === true || mediaReducedMotion;

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return undefined;
    }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMediaReducedMotion(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  const [progress, setProgress] = useState<PlaybackProgress>(
    INITIAL_PROGRESS,
  );
  const [playing, setPlaying] = useState(false);
  const { stageIndex, shrinkStep } = progress;

  // Playing only counts while there is somewhere to go: reduced motion
  // and the end of the walkthrough both stop the timer without any
  // state update inside an effect.
  const atEnd = progressAtEnd(progress, stages);
  const effectivePlaying = playing && !reducedMotion && !atEnd;

  useEffect(() => {
    if (!effectivePlaying) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setProgress((previous) => advanceProgress(previous, stages));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [effectivePlaying, stages]);

  const stage = stages[stageIndex];
  if (!stage) {
    return null;
  }
  const isAtEnd = atEnd;
  const visual = visualState(
    points,
    stage.id,
    shrinkStep / SHRINK_STEPS,
  );

  function goToStage(index: number): void {
    setProgress({ stageIndex: index, shrinkStep: 0, secondsInStage: 0 });
  }

  function stepForward(): void {
    if (stage.id === "errors-shrink" && shrinkStep < SHRINK_STEPS) {
      setProgress((previous) => ({
        ...previous,
        shrinkStep: previous.shrinkStep + 1,
      }));
      return;
    }
    if (stageIndex < stages.length - 1) {
      goToStage(stageIndex + 1);
    }
  }

  function stepBack(): void {
    if (stage.id === "errors-shrink" && shrinkStep > 0) {
      setProgress((previous) => ({
        ...previous,
        shrinkStep: previous.shrinkStep - 1,
      }));
      return;
    }
    if (stageIndex > 0) {
      goToStage(stageIndex - 1);
    }
  }

  function handleReplay(): void {
    goToStage(0);
    setPlaying(!reducedMotion);
  }

  function handlePlay(): void {
    if (isAtEnd) {
      goToStage(0);
    }
    setPlaying(true);
  }

  const innerWidth = PLOT_WIDTH - MARGIN.left - MARGIN.right;
  const innerHeight = PLOT_HEIGHT - MARGIN.top - MARGIN.bottom;
  function xToPx(x: number): number {
    return (
      MARGIN.left + ((x - xDomain[0]) / (xDomain[1] - xDomain[0])) * innerWidth
    );
  }
  function yToPx(y: number): number {
    return (
      MARGIN.top +
      innerHeight -
      ((y - yDomain[0]) / (yDomain[1] - yDomain[0])) * innerHeight
    );
  }

  // A straight line runs from one end of the plot to the other. A
  // curve, such as the logistic sigmoid, is sampled across the plot
  // instead, so the player can draw it without knowing its shape.
  const linePath =
    visual.showLine && visual.line
      ? curve
        ? (() => {
            const fn = curve(visual.line);
            const samples: string[] = [];
            const steps = 40;
            for (let i = 0; i <= steps; i += 1) {
              const x =
                xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / steps;
              samples.push(
                `${i === 0 ? "M" : "L"} ${xToPx(x)} ${yToPx(fn(x))}`,
              );
            }
            return samples.join(" ");
          })()
        : `M ${xToPx(xDomain[0])} ${yToPx(visual.line.slope * xDomain[0] + visual.line.intercept)} ` +
          `L ${xToPx(xDomain[1])} ${yToPx(visual.line.slope * xDomain[1] + visual.line.intercept)}`
      : null;
  const errorLine = visual.showErrors ? visual.line : null;
  // Error lines join a point to the curve, so they use the curve
  // when one is given and the straight line otherwise.
  const errorValue = (point: DekhoPoint): number =>
    errorLine === null
      ? 0
      : curve
        ? curve(errorLine)(point.x)
        : errorLine.slope * point.x + errorLine.intercept;

  return (
    <div>
      <h2 className="text-xl font-semibold">{title}</h2>

      <div
        data-testid="dekho-chart"
        role="img"
        aria-label={`${title}, stage ${stageIndex + 1} of ${stages.length}: ${stage.title}`}
        className="mt-4 w-full max-w-full overflow-hidden rounded-lg border border-border bg-surface"
      >
        <svg
          viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`}
          width={PLOT_WIDTH}
          height={PLOT_HEIGHT}
          className="block h-auto w-full max-w-full"
          aria-hidden="true"
        >
          {errorLine
            ? points.map((point) => (
                <motion.line
                  key={`error-${point.x}-${point.y}`}
                  data-testid="dekho-error-line"
                  x1={xToPx(point.x)}
                  y1={yToPx(point.y)}
                  x2={xToPx(point.x)}
                  y2={yToPx(errorValue(point))}
                  stroke="#fb7185"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.3 }}
                />
              ))
            : null}
          {linePath ? (
            <motion.path
              key={`line-${stage.id}-${shrinkStep}`}
              data-testid="dekho-line"
              d={linePath}
              fill="none"
              stroke={STEP_ACCENTS.dekho.color}
              strokeWidth={3}
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reducedMotion ? 0 : 0.4 }}
            />
          ) : null}
          {visual.showPoints
            ? points.map((point, index) => (
                <motion.circle
                  key={`point-${point.x}-${point.y}`}
                  data-testid="dekho-point"
                  cx={xToPx(point.x)}
                  cy={yToPx(point.y)}
                  r={7}
                  fill={
                    (visual.pointClasses ?? pointClasses) === undefined
                      ? STEP_ACCENTS.dekho.color
                      : (CLUSTER_COLORS[
                          (visual.pointClasses ?? pointClasses)?.[index] ?? 0
                        ] ?? STEP_ACCENTS.dekho.color)
                  }
                  stroke="#ffffff"
                  strokeWidth={2}
                  initial={
                    reducedMotion ? false : { opacity: 0, scale: 0 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.3,
                    delay: reducedMotion ? 0 : index * 0.12,
                  }}
                />
              ))
            : null}
          {visual.centroids
            ? visual.centroids.map((centroid, index) => (
                <g
                  key={`centroid-${centroid.x}-${centroid.y}`}
                  data-testid="dekho-centroid"
                  aria-label={`Centroid ${index + 1} at (${centroid.x}, ${centroid.y})`}
                >
                  <line
                    x1={xToPx(centroid.x) - 9}
                    y1={yToPx(centroid.y) - 9}
                    x2={xToPx(centroid.x) + 9}
                    y2={yToPx(centroid.y) + 9}
                    stroke="#fbbf24"
                    strokeWidth={3}
                  />
                  <line
                    x1={xToPx(centroid.x) - 9}
                    y1={yToPx(centroid.y) + 9}
                    x2={xToPx(centroid.x) + 9}
                    y2={yToPx(centroid.y) - 9}
                    stroke="#fbbf24"
                    strokeWidth={3}
                  />
                </g>
              ))
            : null}
          {visual.testPoint && visual.linkIndices
            ? visual.linkIndices.map((pointIndex) => {
                const linked = points[pointIndex];
                if (!linked || !visual.testPoint) {
                  return null;
                }
                return (
                  <line
                    key={`link-${pointIndex}`}
                    data-testid="dekho-link"
                    x1={xToPx(visual.testPoint.x)}
                    y1={yToPx(visual.testPoint.y)}
                    x2={xToPx(linked.x)}
                    y2={yToPx(linked.y)}
                    stroke="#fbbf24"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                );
              })
            : null}
          {visual.testPoint ? (
            <polygon
              data-testid="dekho-test-point"
              points={`${xToPx(visual.testPoint.x)},${yToPx(visual.testPoint.y) - 9} ${xToPx(visual.testPoint.x) + 9},${yToPx(visual.testPoint.y)} ${xToPx(visual.testPoint.x)},${yToPx(visual.testPoint.y) + 9} ${xToPx(visual.testPoint.x) - 9},${yToPx(visual.testPoint.y)}`}
              fill="#fbbf24"
              stroke="#ffffff"
              strokeWidth={2}
            />
          ) : null}
          <text
            x={MARGIN.left + innerWidth / 2}
            y={PLOT_HEIGHT - 4}
            textAnchor="middle"
            fontSize={12}
            fill="#64748b"
          >
            x
          </text>
          <text
            x={12}
            y={MARGIN.top + innerHeight / 2}
            textAnchor="middle"
            fontSize={12}
            fill="#64748b"
            transform={`rotate(-90 12 ${MARGIN.top + innerHeight / 2})`}
          >
            y
          </text>
        </svg>
      </div>

      {!effectivePlaying && !isAtEnd ? (
        <p
          role="status"
          className="lab-glass mt-4 border-2 px-4 py-3 text-base font-medium leading-7 text-foreground"
          style={{ borderColor: STEP_ACCENTS.dekho.color }}
        >
          {reducedMotion
            ? "Press Step forward to move through the walkthrough one stage at a time."
            : stageIndex === 0 && shrinkStep === 0
              ? "Press Play to watch the model work, stage by stage. You can pause, step back, or step forward at any time."
              : "Press Play to keep watching, or use Step forward and Step back to move one stage at a time."}
        </p>
      ) : null}

      <h3 className="mt-4 text-lg font-semibold">{stage.title}</h3>
      <p className="mt-1 text-base leading-7 text-muted">
        {stage.description}
      </p>
      <p
        data-testid="dekho-mse"
        className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 font-mono text-sm text-foreground"
      >
        {visual.mse === null
          ? `Current ${lossLabel}: ${lossEmptyText}`
          : `Current ${lossLabel}: ${visual.mse.toFixed(2)}` +
            (visual.line
              ? `, line ${(formatLineProp ?? formatLine)(visual.line)}`
              : "")}
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          variant="primary"
          accent="dekho"
          disabled={reducedMotion || effectivePlaying}
          onClick={handlePlay}
        >
          Play
        </Button>
        <Button
          variant="secondary"
          accent="dekho"
          disabled={!effectivePlaying}
          onClick={() => setPlaying(false)}
        >
          Pause
        </Button>
        <Button variant="secondary" accent="dekho" onClick={handleReplay}>
          Replay
        </Button>
        <Button
          variant="secondary"
          accent="dekho"
          disabled={stageIndex === 0 && shrinkStep === 0}
          onClick={stepBack}
        >
          Step back
        </Button>
        <Button
          variant="secondary"
          accent="dekho"
          disabled={isAtEnd}
          onClick={stepForward}
        >
          Step forward
        </Button>
      </div>

      <div
        role="group"
        aria-label="Dekho stages"
        className="mt-4 flex flex-wrap items-center gap-2"
      >
        {stages.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Go to stage ${index + 1}: ${item.title}`}
            aria-current={index === stageIndex}
            onClick={() => goToStage(index)}
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 px-3 py-2 text-sm font-semibold ${
              index === stageIndex
                ? "border-black bg-[#2dd4bf] text-[#0a0f1e]"
                : "border-border bg-surface-raised text-foreground"
            }`}
          >
            {index + 1}
          </button>
        ))}
        <span className="ml-1 text-sm text-muted">
          {`Stage ${stageIndex + 1} of ${stages.length}`}
        </span>
      </div>

      {reducedMotion ? (
        <p className="mt-3 text-sm leading-6 text-muted">
          Reduced motion is on, so the walkthrough does not play by itself.
          Use Step forward and Step back to move through the stages.
        </p>
      ) : null}
    </div>
  );
}
