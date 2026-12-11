"use client";

/**
 * Draggable ScatterPlot, Phase 1 Step 1.3.
 *
 * D3 builds the scales and the axes, Canvas draws the points so dragging
 * stays fast, and an SVG path draws the fitted line when one is given.
 * With showErrors, the SVG also draws one vertical dashed line per
 * point from the point down to the fitted line, so the learner sees
 * each point error and how it changes when the line moves.
 * Pointer events cover mouse and touch: dragging a point calls
 * onPointMove with the new coordinates, pressing empty space calls
 * onPointAdd. The plot never crashes when the canvas context is
 * unavailable, which is the case in the jsdom test environment.
 *
 * Responsive, Phase 1 Step 1.6: the plot measures its container with a
 * ResizeObserver and shrinks to fit a phone width, keeping its aspect
 * ratio. Pointer coordinates are scaled from the rendered size back to
 * the plot size, so a drag on a narrow screen lands on the same data
 * point it would land on at full width, and the touch hit radius stays
 * 16 rendered pixels. A cancelled touch resets the drag instead of
 * adding a point on release, and the pointer is captured on press so a
 * touch drag keeps tracking when the finger moves fast.
 *
 * Sizing fix, audit B1: the ResizeObserver watches an outer frame
 * whose CSS aspect ratio reserves the plot space, never the bordered
 * plot element the measurement sizes. Watching the plot itself fed
 * back on itself, because the reported content width excludes the
 * border, so each report shrank the plot by the border width again
 * until it collapsed to a tiny circle. Zero or tiny reports are
 * ignored, keeping the last sensible size, and a later normal report
 * restores the true size. The canvas backing store scales by
 * devicePixelRatio while drag maths stays in CSS pixels. Touch
 * scrolling stays available (pan-y) until a press grabs a point,
 * when touchAction becomes none for that drag only.
 *
 * Keyboard access, Phase 6 Step 6.4: a draggable plot is one tab stop.
 * The bracket keys choose a point, T chooses the test point, arrow
 * keys move the selected point by one fiftieth of the domain, and
 * Shift plus an arrow moves by one tenth. Moves clamp to the domain,
 * the selected point is ringed on the canvas, and the caption states
 * the selection and the keys in text. A plot with dragging off and
 * no movable test point is not a tab stop.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { axisBottom, axisLeft } from "d3-axis";
import { select } from "d3-selection";
import { line as d3Line } from "d3-shape";
import { motion } from "framer-motion";

import { CHART_COLORS, STEP_ACCENTS } from "@/lib/design-tokens";

export interface ScatterPoint {
  x: number;
  y: number;
}

export interface ScatterPlotProps {
  points: ScatterPoint[];
  xDomain: [number, number];
  yDomain: [number, number];
  line?: (x: number) => number;
  showErrors?: boolean;
  onPointMove?: (index: number, point: ScatterPoint) => void;
  onPointAdd?: (point: ScatterPoint) => void;
  draggable?: boolean;
  ariaLabel?: string;
  width?: number;
  height?: number;
  /**
   * Class of each point, 0 or 1, when the points belong to two
   * classes. The KNN lab passes the class of each point so the two
   * groups are different colours; without it every point is indigo.
   */
  pointClasses?: readonly number[];
  /** Legend labels for point classes, Class 0 and Class 1 by default. */
  classLabels?: readonly string[];
  /** A query point with no class yet, drawn as an amber diamond. */
  testPoint?: ScatterPoint | null;
  onTestPointMove?: (point: ScatterPoint) => void;
  /** Indices of the points to ring, the nearest neighbours in KNN. */
  highlightIndices?: readonly number[];
  /**
   * Centroids to draw, as amber squares, for K-Means. Absent for
   * other models.
   */
  centroids?: readonly ScatterPoint[];
}

const MARGIN = { top: 20, right: 20, bottom: 36, left: 48 };
const HIT_RADIUS_PX = 16;
const POINT_RADIUS_PX = 7;
// Below this a measured width cannot be a real plot area (a collapsed
// or not yet laid out container), so the report is ignored instead of
// shrinking the plot to nothing.
const MIN_MEASURED_WIDTH = 160;

/** Colours for point classes and clusters, class 0 sky, 1 rose, 2 violet, 3 green. */
export const CLUSTER_COLORS = ["#38bdf8", "#fb7185", "#a78bfa", "#4ade80"] as const;

/** Colours for the two classes, class 0 sky and class 1 rose. */
export const CLASS_COLORS = ["#38bdf8", "#fb7185"] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ScatterPlot({
  points,
  xDomain,
  yDomain,
  line,
  showErrors = false,
  onPointMove,
  onPointAdd,
  draggable = true,
  ariaLabel = "Scatter plot",
  width = 560,
  height = 360,
  pointClasses,
  classLabels = ["Class 0", "Class 1"],
  testPoint = null,
  onTestPointMove,
  highlightIndices,
  centroids,
}: ScatterPlotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const xAxisRef = useRef<SVGGElement>(null);
  const yAxisRef = useRef<SVGGElement>(null);
  const dragRef = useRef<{
    index: number | null;
    testPoint: boolean;
    moved: boolean;
    pendingAdd: ScatterPoint | null;
  }>({ index: null, testPoint: false, moved: false, pendingAdd: null });

  // The width the container actually has, measured after mount. Null
  // before the first measurement, and in environments without a
  // ResizeObserver, so the plot falls back to its full width there.
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const keyboardEnabled =
    (draggable && Boolean(onPointMove) && points.length > 0) ||
    Boolean(testPoint && onTestPointMove);
  // Keyboard selection, Step 6.4: which point the arrow keys move.
  const [keyboardSelection, setKeyboardSelection] = useState<
    { kind: "point"; index: number } | { kind: "test" }
  >({ kind: "point", index: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }
    if (container.clientWidth >= MIN_MEASURED_WIDTH) {
      setMeasuredWidth(container.clientWidth);
    }
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver((entries) => {
      const entryWidth = entries[0]?.contentRect.width;
      if (
        typeof entryWidth === "number" &&
        Number.isFinite(entryWidth) &&
        entryWidth >= MIN_MEASURED_WIDTH
      ) {
        setMeasuredWidth(Math.round(entryWidth));
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Shrink to the measured width on a narrow screen, keeping the aspect
  // ratio, but never grow past the requested width.
  const effectiveWidth =
    measuredWidth === null ? width : Math.min(width, measuredWidth);
  const effectiveHeight = Math.max(
    1,
    Math.round((height * effectiveWidth) / width),
  );

  const innerWidth = effectiveWidth - MARGIN.left - MARGIN.right;
  const innerHeight = effectiveHeight - MARGIN.top - MARGIN.bottom;

  const xScale = useMemo(
    () =>
      scaleLinear()
        .domain(xDomain)
        .range([MARGIN.left, MARGIN.left + innerWidth]),
    [xDomain, innerWidth],
  );
  const yScale = useMemo(
    () =>
      scaleLinear()
        .domain(yDomain)
        .range([MARGIN.top + innerHeight, MARGIN.top]),
    [yDomain, innerHeight],
  );

  useEffect(() => {
    if (xAxisRef.current) {
      select(xAxisRef.current).call(axisBottom(xScale).ticks(5));
    }
    if (yAxisRef.current) {
      select(yAxisRef.current).call(axisLeft(yScale).ticks(5));
    }
  }, [xScale, yScale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }
    const pixelRatio = Math.min(
      3,
      Math.max(1, globalThis.devicePixelRatio || 1),
    );
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, effectiveWidth, effectiveHeight);
    for (const [index, point] of points.entries()) {
      const px = xScale(point.x);
      const py = yScale(point.y);
      context.beginPath();
      context.arc(px, py, POINT_RADIUS_PX, 0, Math.PI * 2);
      context.fillStyle =
        pointClasses === undefined
          ? STEP_ACCENTS.khelo.color
          : (CLUSTER_COLORS[pointClasses[index]] ?? STEP_ACCENTS.khelo.color);
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = "#ffffff";
      context.stroke();
      if (highlightIndices?.includes(index)) {
        context.beginPath();
        context.arc(px, py, POINT_RADIUS_PX + 4, 0, Math.PI * 2);
        context.lineWidth = 3;
        context.strokeStyle = "#fbbf24";
        context.stroke();
      }
    }
    if (centroids) {
      for (const centroid of centroids) {
        const px = xScale(centroid.x);
        const py = yScale(centroid.y);
        const half = 9;
        context.beginPath();
        context.rect(px - half, py - half, half * 2, half * 2);
        context.fillStyle = "#fbbf24";
        context.fill();
        context.lineWidth = 2;
        context.strokeStyle = "#ffffff";
        context.stroke();
      }
    }
    if (keyboardEnabled && keyboardSelection.kind === "point") {
      const selected = points[Math.min(keyboardSelection.index, points.length - 1)];
      if (selected) {
        context.beginPath();
        context.arc(xScale(selected.x), yScale(selected.y), POINT_RADIUS_PX + 5, 0, Math.PI * 2);
        context.lineWidth = 3;
        context.strokeStyle = "#ffffff";
        context.stroke();
      }
    }
    if (testPoint) {
      const px = xScale(testPoint.x);
      const py = yScale(testPoint.y);
      const size = 10;
      context.beginPath();
      context.moveTo(px, py - size);
      context.lineTo(px + size, py);
      context.lineTo(px, py + size);
      context.lineTo(px - size, py);
      context.closePath();
      context.fillStyle = "#fbbf24";
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = "#ffffff";
      context.stroke();
    }
  }, [points, xScale, yScale, effectiveWidth, effectiveHeight, pointClasses, testPoint, highlightIndices, centroids, keyboardEnabled, keyboardSelection]);

  const linePath = useMemo(() => {
    if (!line) {
      return null;
    }
    const samples: { x: number; y: number }[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i += 1) {
      const x = xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / steps;
      samples.push({ x, y: line(x) });
    }
    const generator = d3Line<{ x: number; y: number }>()
      .x((d) => xScale(d.x))
      .y((d) => yScale(d.y));
    return generator(samples) ?? null;
  }, [line, xDomain, xScale, yScale]);

  /**
   * How many plot pixels one rendered pixel covers, per axis. One when
   * the plot renders at its own size, more than one when the browser
   * shows it smaller than the plot size, so a touch at a rendered
   * position maps back to the right data point.
   */
  function renderScale(): { x: number; y: number } {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: 1, y: 1 };
    }
    return {
      x: effectiveWidth / rect.width,
      y: effectiveHeight / rect.height,
    };
  }

  function toData(clientX: number, clientY: number): ScatterPoint {
    const rect = containerRef.current?.getBoundingClientRect();
    const left = rect && rect.width > 0 ? rect.left : 0;
    const top = rect && rect.height > 0 ? rect.top : 0;
    const scale = renderScale();
    return {
      x: clamp(
        xScale.invert((clientX - left) * scale.x),
        xDomain[0],
        xDomain[1],
      ),
      y: clamp(
        yScale.invert((clientY - top) * scale.y),
        yDomain[0],
        yDomain[1],
      ),
    };
  }

  function nearestPointIndex(point: ScatterPoint): number | null {
    // Keep the touch target at 16 rendered pixels even when the plot is
    // shown smaller than its own size.
    const scale = renderScale();
    const hitRadius = HIT_RADIUS_PX / Math.min(scale.x, scale.y);
    let best: number | null = null;
    let bestDistance = hitRadius;
    points.forEach((candidate, index) => {
      const dx = xScale(candidate.x) - xScale(point.x);
      const dy = yScale(candidate.y) - yScale(point.y);
      const distance = Math.hypot(dx, dy);
      if (distance <= bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    return best;
  }

  /** Distance in plot pixels from a data point to the test point. */
  function testPointDistance(point: ScatterPoint): number | null {
    if (!testPoint) {
      return null;
    }
    const dx = xScale(testPoint.x) - xScale(point.x);
    const dy = yScale(testPoint.y) - yScale(point.y);
    return Math.hypot(dx, dy);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const point = toData(event.clientX, event.clientY);
    const index = nearestPointIndex(point);
    const scale = renderScale();
    const hitRadius = HIT_RADIUS_PX / Math.min(scale.x, scale.y);
    const testDistance = testPointDistance(point);
    // The test point wins the press when it is closer than the
    // nearest training point and inside the touch hit radius.
    if (
      testPoint &&
      onTestPointMove &&
      testDistance !== null &&
      testDistance <= hitRadius &&
      (index === null ||
        testDistance <=
          Math.hypot(
            xScale(points[index].x) - xScale(point.x),
            yScale(points[index].y) - yScale(point.y),
          ))
    ) {
      setKeyboardSelection({ kind: "test" });
      dragRef.current = {
        index: null,
        testPoint: true,
        moved: false,
        pendingAdd: null,
      };
    } else if (draggable && index !== null) {
      setKeyboardSelection({ kind: "point", index });
      dragRef.current = {
        index,
        testPoint: false,
        moved: false,
        pendingAdd: null,
      };
    } else {
      dragRef.current = {
        index: null,
        testPoint: false,
        moved: false,
        pendingAdd: point,
      };
    }
    setDragging(dragRef.current.index !== null || dragRef.current.testPoint);
    // Keep the drag tracking on touch when the finger moves fast or
    // leaves the plot area for a moment.
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture is unavailable in some environments; dragging
      // still works through the pointer move handler.
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag.testPoint) {
      drag.moved = true;
      const point = toData(event.clientX, event.clientY);
      onTestPointMove?.(point);
      return;
    }
    if (drag.index === null) {
      drag.moved = true;
      return;
    }
    drag.moved = true;
    const point = toData(event.clientX, event.clientY);
    onPointMove?.(drag.index, point);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    setDragging(false);
    const drag = dragRef.current;
    dragRef.current = {
      index: null,
      testPoint: false,
      moved: false,
      pendingAdd: null,
    };
    if (drag.index !== null || drag.testPoint) {
      return;
    }
    if (!drag.moved && drag.pendingAdd && onPointAdd) {
      const point = toData(event.clientX, event.clientY);
      onPointAdd(point);
    }
  }

  function handlePointerCancel() {
    setDragging(false);
    // A cancelled touch, for example when the browser takes over the
    // gesture, must not add a point or leave a drag behind.
    dragRef.current = {
      index: null,
      testPoint: false,
      moved: false,
      pendingAdd: null,
    };
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!keyboardEnabled) {
      return;
    }
    const selectedIndex =
      points.length === 0
        ? 0
        : Math.min(
            keyboardSelection.kind === "point" ? keyboardSelection.index : 0,
            points.length - 1,
          );
    if (event.key === "]" || event.key === "[") {
      if (points.length === 0) return;
      event.preventDefault();
      const delta = event.key === "]" ? 1 : -1;
      const next =
        keyboardSelection.kind === "test"
          ? delta === 1
            ? 0
            : points.length - 1
          : (selectedIndex + delta + points.length) % points.length;
      setKeyboardSelection({ kind: "point", index: next });
      return;
    }
    if ((event.key === "t" || event.key === "T") && testPoint && onTestPointMove) {
      event.preventDefault();
      setKeyboardSelection({ kind: "test" });
      return;
    }
    const directions: Record<string, { x: number; y: number }> = {
      ArrowRight: { x: 1, y: 0 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowUp: { x: 0, y: 1 },
      ArrowDown: { x: 0, y: -1 },
    };
    const direction = directions[event.key];
    if (!direction) {
      return;
    }
    event.preventDefault();
    const fraction = event.shiftKey ? 0.1 : 0.02;
    const stepX = (xDomain[1] - xDomain[0]) * fraction * direction.x;
    const stepY = (yDomain[1] - yDomain[0]) * fraction * direction.y;
    const moved = (point: ScatterPoint): ScatterPoint => ({
      x: Math.round(clamp(point.x + stepX, xDomain[0], xDomain[1]) * 10000) / 10000,
      y: Math.round(clamp(point.y + stepY, yDomain[0], yDomain[1]) * 10000) / 10000,
    });
    if (keyboardSelection.kind === "test" && testPoint && onTestPointMove) {
      onTestPointMove(moved(testPoint));
    } else if (draggable && onPointMove && points[selectedIndex]) {
      onPointMove(selectedIndex, moved(points[selectedIndex]));
    }
  }

  const selectedPointIndex =
    points.length === 0
      ? 0
      : Math.min(
          keyboardSelection.kind === "point" ? keyboardSelection.index : 0,
          points.length - 1,
        );
  const selectedPoint = points[selectedPointIndex];
  const pixelRatio = Math.min(
    3,
    Math.max(1, globalThis.devicePixelRatio || 1),
  );


  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div
        ref={containerRef}
        data-testid="scatter-plot-frame"
        style={{
          position: "relative",
          // Viewport fit, group 4: the frame is as wide as its
          // column, but never taller than 38dvh at this aspect
          // ratio, and centred when the cap makes it narrower.
          width: `min(100%, ${width}px, calc(38dvh * ${width / height}))`,
          marginInline: "auto",
          aspectRatio: `${width} / ${height}`,
        }}
      >
      <div
        role={keyboardEnabled ? "group" : "img"}
        tabIndex={keyboardEnabled ? 0 : undefined}
        onKeyDown={handleKeyDown}
        aria-label={`${ariaLabel}, ${points.length} points${centroids ? `, ${centroids.length} centroids` : ""}${testPoint ? ", plus a test point" : ""}${keyboardEnabled ? ". Keyboard: bracket keys choose a point, arrow keys move it" : ""}`}
        data-testid="scatter-plot"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          touchAction: dragging ? "none" : "pan-y",
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}
        className="overflow-hidden rounded-lg border border-border bg-surface"
      >
        <svg
          width={effectiveWidth}
          height={effectiveHeight}
          className="block"
          style={{ color: CHART_COLORS.axis, width: "100%", height: "100%" }}
          aria-hidden="true"
        >
          <g
            ref={xAxisRef}
            transform={`translate(0, ${MARGIN.top + innerHeight})`}
          />
          <g ref={yAxisRef} transform={`translate(${MARGIN.left}, 0)`} />
          {linePath ? (
            <path
              data-testid="scatter-line"
              d={linePath}
              fill="none"
              stroke={STEP_ACCENTS.khelo.color}
              strokeWidth={2}
            />
          ) : null}
          {showErrors && line
            ? points.map((point) => (
                <line
                  key={`${point.x},${point.y}`}
                  data-testid="scatter-error-line"
                  x1={xScale(point.x)}
                  y1={yScale(point.y)}
                  x2={xScale(point.x)}
                  y2={yScale(line(point.x))}
                  stroke={CHART_COLORS.series[5]}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
              ))
            : null}
          <text
            x={MARGIN.left + innerWidth / 2}
            y={effectiveHeight - 6}
            textAnchor="middle"
            fontSize={12}
            fill={CHART_COLORS.axis}
          >
            x
          </text>
          <text
            x={14}
            y={MARGIN.top + innerHeight / 2}
            textAnchor="middle"
            fontSize={12}
            fill={CHART_COLORS.axis}
            transform={`rotate(-90 14 ${MARGIN.top + innerHeight / 2})`}
          >
            y
          </text>
        </svg>
        <canvas
          ref={canvasRef}
          width={Math.round(effectiveWidth * pixelRatio)}
          height={Math.round(effectiveHeight * pixelRatio)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />
      </div>
      </div>
      {pointClasses ? (
        <ul
          aria-label="Point classes"
          className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground"
        >
          {[...new Set(pointClasses)].sort((a, b) => a - b).map((classIndex) => (
            <li key={classIndex} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-full border border-white"
                style={{
                  background:
                    CLUSTER_COLORS[classIndex] ?? CLUSTER_COLORS[0],
                }}
              />
              <span>{classLabels[classIndex] ?? `Class ${classIndex}`}</span>
            </li>
          ))}
          {testPoint ? (
            <li className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rotate-45 border border-white bg-[#fbbf24]"
              />
              <span>Test point</span>
            </li>
          ) : null}
        </ul>
      ) : null}
      <p className="mt-1 text-sm leading-5 text-muted">
        <span className="font-medium text-foreground">{`${points.length} points`}</span>
        {centroids
          ? `, ${centroids.length} centroids, drawn as amber squares.`
          : "."}
        {testPoint
          ? ` Test point at (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}), drag the amber diamond.`
          : ""}
        {draggable
          ? " Drag a point, or tap empty space to add one."
          : " Dragging is off."}{" "}
        {keyboardEnabled ? (
          <span role="status">
            {keyboardSelection.kind === "test" && testPoint
              ? `Keyboard: [ ] choose point, test point selected at (${testPoint.x.toFixed(1)}, ${testPoint.y.toFixed(1)}), arrows move it, Shift+arrow is bigger.`
              : selectedPoint
                ? `Keyboard: [ ] choose, point ${selectedPointIndex + 1} of ${points.length} selected at (${selectedPoint.x.toFixed(1)}, ${selectedPoint.y.toFixed(1)}), arrows move it, Shift+arrow is bigger.${testPoint && onTestPointMove ? " T selects the test point." : ""}`
                : ""}
          </span>
        ) : null}
      </p>
    </motion.div>
  );
}
