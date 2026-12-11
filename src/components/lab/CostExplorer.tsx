"use client";

/**
 * CostExplorer, Phase 4 Step 4.3.
 *
 * Shared cost function explorer for the Linear Regression and
 * Logistic Regression Train steps. It draws one slice through the
 * cost surface at a time, built by src/lib/lab/cost-explorer.ts
 * from the shared model module loss() on the current points. The
 * amber marker is where the trained model sits now, so it moves
 * with every training step and returns to the start on reset. The
 * green ring is the best point on the slice, labelled with honest
 * wording from the helper. Hovering, tapping, or clicking a point
 * reads its exact value, and an inspect slider does the same job
 * for keyboard and touch users. When far values would flatten the
 * bowl, the chart top is capped and the cap is stated in plain
 * text. Exact values always come from the readout, never from
 * reading pixels.
 */

import { useId, useMemo, useState } from "react";
import { chartFitStyle } from "./chart-fit";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";

import { CHART_COLORS } from "@/lib/design-tokens";
import {
  sampleCostSlice,
  type CostExplorerData,
} from "@/lib/lab/cost-explorer";

const WIDTH = 560;
const HEIGHT = 240;
const MARGIN = { top: 16, right: 16, bottom: 32, left: 56 };

export function CostExplorer({ data }: { data: CostExplorerData }) {
  const sliderId = useId();
  const [parameterId, setParameterId] = useState(data.parameters[0]?.id);
  const [inspectValue, setInspectValue] = useState<number | null>(null);

  const parameter =
    data.parameters.find((item) => item.id === parameterId) ??
    data.parameters[0];

  // A training step, a reset, or new points change the slice. Drop
  // any inspected value then, so the readout follows the current
  // model instead of pointing at a stale place on an old curve.
  const sliceKey = parameter
    ? `${parameter.id}|${parameter.current}|${parameter.min}|${parameter.max}`
    : "";
  const [seenSliceKey, setSeenSliceKey] = useState(sliceKey);
  if (sliceKey !== seenSliceKey) {
    setSeenSliceKey(sliceKey);
    setInspectValue(null);
  }

  const chart = useMemo(() => {
    if (!parameter) {
      return null;
    }
    const samples = sampleCostSlice(
      parameter.lossAt,
      parameter.min,
      parameter.max,
    );
    const sortedLosses = samples
      .map((sample) => sample.loss)
      .sort((a, b) => a - b);
    const percentileCap =
      sortedLosses[Math.floor(0.7 * (sortedLosses.length - 1))];
    const bestLoss = parameter.best?.loss ?? sortedLosses[0];
    const yMax = Math.max(percentileCap, bestLoss * 1.2 + 0.05);
    const capped =
      sortedLosses[sortedLosses.length - 1] > yMax ||
      parameter.lossAt(parameter.current) > yMax;
    const innerWidth = WIDTH - MARGIN.left - MARGIN.right;
    const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
    const xScale = scaleLinear()
      .domain([parameter.min, parameter.max])
      .range([MARGIN.left, MARGIN.left + innerWidth]);
    const yScale = scaleLinear()
      .domain([0, yMax])
      .range([MARGIN.top + innerHeight, MARGIN.top]);
    const clampY = (loss: number) => yScale(Math.min(loss, yMax));
    const generator = d3Line<{ value: number; loss: number }>()
      .x((sample) => xScale(sample.value))
      .y((sample) => clampY(sample.loss));
    return {
      samples,
      // Hover targets are every sixth sample. The slider reads
      // any exact value, so the chart needs no dense DOM points.
      hoverSamples: samples.filter(
        (_, index) => index % 6 === 0 || index === samples.length - 1,
      ),
      yMax,
      capped,
      xScale,
      clampY,
      path: generator(samples) ?? "",
    };
  }, [parameter]);

  if (!parameter || !chart) {
    return null;
  }

  const fmt = (value: number) => value.toFixed(4);
  const currentLoss = parameter.lossAt(parameter.current);
  const readValue = inspectValue ?? parameter.current;
  const readLoss = parameter.lossAt(readValue);
  const best = parameter.best;

  function selectParameter(id: string) {
    setParameterId(id);
    setInspectValue(null);
  }

  return (
    <section
      aria-label={data.title}
      className="rounded-lg border border-border bg-surface px-3 py-3"
    >
      <h3 className="text-lg font-semibold">{data.title}</h3>
      <p className="mt-1 text-base leading-7 text-muted">
        {data.explanation.join(" ")}
      </p>
      <p className="mt-2 font-mono text-sm text-foreground">
        {data.currentSummary}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {data.parameters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === parameter.id}
            onClick={() => selectParameter(item.id)}
            className={
              item.id === parameter.id
                ? "min-h-11 rounded-lg border-2 border-foreground bg-surface-raised px-4 py-2 text-sm font-semibold text-foreground"
                : "min-h-11 rounded-lg border border-border bg-surface px-4 py-2 text-sm text-muted"
            }
          >
            {`${item.label} (${item.symbol})`}
          </button>
        ))}
      </div>
      <div
        data-testid="cost-chart-frame"
        className="lab-chart-fit mt-3"
        style={chartFitStyle("28dvh", WIDTH, HEIGHT)}
      >
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block h-auto w-full max-w-full rounded-lg border border-border bg-surface"
        role="group"
        aria-label={`${data.lossLabel} against ${parameter.label.toLowerCase()} ${parameter.symbol}. Current ${parameter.symbol} is ${parameter.current.toFixed(2)} with ${data.lossLabel} ${fmt(currentLoss)}. Hover or tap a point, or use the inspect slider, to read exact values.`}
      >
        <line
          x1={MARGIN.left}
          y1={HEIGHT - MARGIN.bottom}
          x2={WIDTH - MARGIN.right}
          y2={HEIGHT - MARGIN.bottom}
          stroke={CHART_COLORS.grid}
        />
        <line
          x1={MARGIN.left}
          y1={MARGIN.top}
          x2={MARGIN.left}
          y2={HEIGHT - MARGIN.bottom}
          stroke={CHART_COLORS.grid}
        />
        <path
          data-testid="cost-curve"
          d={chart.path}
          fill="none"
          stroke={CHART_COLORS.series[2]}
          strokeWidth={2}
        />
        {chart.hoverSamples.map((sample) => (
          <circle
            key={sample.value}
            data-testid="cost-point"
            cx={chart.xScale(sample.value)}
            cy={chart.clampY(sample.loss)}
            r={5}
            fill={CHART_COLORS.series[2]}
            stroke="#0a0f1e"
            strokeWidth={2}
            className="cursor-pointer"
            onMouseEnter={() => setInspectValue(sample.value)}
            onClick={() => setInspectValue(sample.value)}
          />
        ))}
        {best ? (
          <circle
            data-testid="cost-best-marker"
            cx={chart.xScale(best.value)}
            cy={chart.clampY(best.loss)}
            r={9}
            fill="none"
            stroke={CHART_COLORS.series[4]}
            strokeWidth={3}
            pointerEvents="none"
          />
        ) : null}
        <circle
          data-testid="cost-current-marker"
          cx={chart.xScale(parameter.current)}
          cy={chart.clampY(currentLoss)}
          r={7}
          fill={CHART_COLORS.loss}
          stroke="#0a0f1e"
          strokeWidth={2}
          pointerEvents="none"
        >
          <title>
            {`Current ${parameter.symbol} = ${parameter.current.toFixed(2)}, ${data.lossLabel} = ${fmt(currentLoss)}`}
          </title>
        </circle>
        <text
          x={MARGIN.left + (WIDTH - MARGIN.left - MARGIN.right) / 2}
          y={HEIGHT - 6}
          textAnchor="middle"
          fontSize={12}
          fill={CHART_COLORS.axis}
        >
          {`${parameter.label} (${parameter.symbol})`}
        </text>
        <text
          x={14}
          y={MARGIN.top + (HEIGHT - MARGIN.top - MARGIN.bottom) / 2}
          textAnchor="middle"
          fontSize={12}
          fill={CHART_COLORS.axis}
          transform={`rotate(-90 14 ${MARGIN.top + (HEIGHT - MARGIN.top - MARGIN.bottom) / 2})`}
        >
          {data.lossLabel}
        </text>
      </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>
          {`Current ${parameter.symbol} = ${parameter.current.toFixed(2)}, ${data.lossLabel} = ${fmt(currentLoss)} (amber dot)`}
        </span>
        {best ? (
          <span>
            {`${best.label}: ${parameter.symbol} = ${best.value.toFixed(2)}, ${data.lossLabel} = ${fmt(best.loss)} (green ring)`}
          </span>
        ) : null}
      </div>
      {chart.capped ? (
        <p className="mt-1 text-sm text-muted">
          {`The top of this chart is capped at ${data.lossLabel} = ${fmt(chart.yMax)} so the bowl stays visible. Exact values are in the readout below.`}
        </p>
      ) : null}
      <p
        className="mt-2 font-mono text-sm text-foreground"
        data-testid="cost-readout"
        aria-live="polite"
      >
        {`${parameter.symbol} = ${readValue.toFixed(2)}, ${data.lossLabel} = ${fmt(readLoss)}`}
      </p>
      <div className="mt-1 flex items-center gap-3">
        <label htmlFor={sliderId} className="text-sm text-muted">
          {`Inspect ${parameter.label.toLowerCase()} (${parameter.symbol})`}
        </label>
        <input
          id={sliderId}
          type="range"
          min={parameter.min}
          max={parameter.max}
          step={(parameter.max - parameter.min) / 200}
          value={readValue}
          onChange={(event) => setInspectValue(Number(event.target.value))}
          className="min-h-11 flex-1 accent-amber-400"
        />
      </div>
      {inspectValue !== null ? (
        <button
          type="button"
          onClick={() => setInspectValue(null)}
          className="mt-1 min-h-11 rounded-lg border border-border bg-surface px-4 py-2 text-sm text-muted"
        >
          Back to current value
        </button>
      ) : null}
      <p className="mt-2 text-base leading-7 text-muted">{data.note}</p>
    </section>
  );
}
