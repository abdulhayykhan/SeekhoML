import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScatterPlot } from "./ScatterPlot";

const POINTS = [
  { x: 2, y: 4 },
  { x: 5, y: 5 },
  { x: 8, y: 8 },
];

// Plot size 560 by 360, margins top 16, right 16, bottom 32, left 40.
// x maps 0..10 onto 40..544, y maps 0..10 onto 328..16.
function pointPixel(x: number, y: number) {
  return { clientX: 40 + (x / 10) * 504, clientY: 328 - (y / 10) * 312 };
}

// A phone width render: the container reports 320px, so the plot scales
// to 320 by 206 and x maps 0..10 onto 40..304, y maps 0..10 onto 174..16.
function narrowPointPixel(x: number, y: number) {
  return { clientX: 40 + (x / 10) * 264, clientY: 174 - (y / 10) * 158 };
}

// jsdom has no ResizeObserver. This mock reports a 320px wide container
// as soon as the plot starts observing it.
class MockNarrowResizeObserver {
  static callback: ResizeObserverCallback | null = null;

  constructor(callback: ResizeObserverCallback) {
    MockNarrowResizeObserver.callback = callback;
  }

  observe() {
    MockNarrowResizeObserver.callback?.(
      [
        { contentRect: { width: 320 } } as unknown as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }

  unobserve() {}

  disconnect() {}
}

function renderNarrowPlot(props: Partial<Parameters<typeof ScatterPlot>[0]> = {}) {
  const onPointMove = vi.fn();
  const onPointAdd = vi.fn();
  const previous = globalThis.ResizeObserver;
  globalThis.ResizeObserver =
    MockNarrowResizeObserver as unknown as typeof ResizeObserver;
  try {
    render(
      <ScatterPlot
        points={POINTS}
        xDomain={[0, 10]}
        yDomain={[0, 10]}
        onPointMove={onPointMove}
        onPointAdd={onPointAdd}
        {...props}
      />,
    );
  } finally {
    if (previous === undefined) {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    } else {
      globalThis.ResizeObserver = previous;
    }
  }
  return { onPointMove, onPointAdd };
}

function renderPlot(props: Partial<Parameters<typeof ScatterPlot>[0]> = {}) {
  const onPointMove = vi.fn();
  const onPointAdd = vi.fn();
  render(
    <ScatterPlot
      points={POINTS}
      xDomain={[0, 10]}
      yDomain={[0, 10]}
      onPointMove={onPointMove}
      onPointAdd={onPointAdd}
      {...props}
    />,
  );
  return { onPointMove, onPointAdd };
}

describe("ScatterPlot", () => {
  it("renders axes labels and an accessible description of the points", () => {
    renderPlot({ ariaLabel: "Training points" });
    expect(
      screen.getByRole("img", { name: /Training points/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("3 points")).toBeInTheDocument();
  });

  it("calls onPointMove with new coordinates when a point is dragged", () => {
    const { onPointMove, onPointAdd } = renderPlot();
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const start = pointPixel(5, 5);
    const end = pointPixel(6, 7);
    fireEvent.pointerDown(plot, start);
    fireEvent.pointerMove(plot, end);
    fireEvent.pointerUp(plot, end);

    expect(onPointMove).toHaveBeenCalled();
    const [index, point] = onPointMove.mock.calls.at(-1) as [
      number,
      { x: number; y: number },
    ];
    expect(index).toBe(1);
    expect(point.x).toBeCloseTo(6, 5);
    expect(point.y).toBeCloseTo(7, 5);
    expect(onPointAdd).not.toHaveBeenCalled();
  });

  it("calls onPointAdd when empty space is clicked", () => {
    const { onPointMove, onPointAdd } = renderPlot();
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const spot = pointPixel(1, 9);
    fireEvent.pointerDown(plot, spot);
    fireEvent.pointerUp(plot, spot);

    expect(onPointAdd).toHaveBeenCalledTimes(1);
    const [point] = onPointAdd.mock.calls[0] as [{ x: number; y: number }];
    expect(point.x).toBeCloseTo(1, 5);
    expect(point.y).toBeCloseTo(9, 5);
    expect(onPointMove).not.toHaveBeenCalled();
  });

  it("does not add a point when the plot is not allowed to add points", () => {
    const { onPointAdd } = renderPlot({ onPointAdd: undefined });
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const spot = pointPixel(1, 9);
    fireEvent.pointerDown(plot, spot);
    fireEvent.pointerUp(plot, spot);

    expect(onPointAdd).not.toHaveBeenCalled();
  });

  it("does not move points when dragging is disabled", () => {
    const { onPointMove } = renderPlot({ draggable: false });
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const start = pointPixel(5, 5);
    const end = pointPixel(6, 7);
    fireEvent.pointerDown(plot, start);
    fireEvent.pointerMove(plot, end);
    fireEvent.pointerUp(plot, end);

    expect(onPointMove).not.toHaveBeenCalled();
  });

  it("draws the fitted line when a line function is given", () => {
    renderPlot({ line: (x) => x });
    expect(screen.getByTestId("scatter-line")).toBeInTheDocument();
  });

  it("renders with no points and no crash", () => {
    renderPlot({ points: [] });
    expect(screen.getByText("0 points")).toBeInTheDocument();
  });

  it("maps a drag to the right data coordinates when rendered 320px wide", () => {
    const { onPointMove, onPointAdd } = renderNarrowPlot();
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const start = narrowPointPixel(5, 5);
    const end = narrowPointPixel(6, 7);
    fireEvent.pointerDown(plot, start);
    fireEvent.pointerMove(plot, end);
    fireEvent.pointerUp(plot, end);

    expect(onPointMove).toHaveBeenCalled();
    const [index, point] = onPointMove.mock.calls.at(-1) as [
      number,
      { x: number; y: number },
    ];
    expect(index).toBe(1);
    expect(point.x).toBeCloseTo(6, 5);
    expect(point.y).toBeCloseTo(7, 5);
    expect(onPointAdd).not.toHaveBeenCalled();
  });

  it("still grabs a point when the touch starts 14px away on a 320px render", () => {
    const { onPointMove } = renderNarrowPlot();
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const start = narrowPointPixel(5, 5);
    fireEvent.pointerDown(plot, {
      clientX: start.clientX + 14,
      clientY: start.clientY,
    });
    fireEvent.pointerMove(plot, {
      clientX: start.clientX + 28,
      clientY: start.clientY,
    });
    fireEvent.pointerUp(plot, {
      clientX: start.clientX + 28,
      clientY: start.clientY,
    });

    expect(onPointMove).toHaveBeenCalled();
    const [index, point] = onPointMove.mock.calls.at(-1) as [
      number,
      { x: number; y: number },
    ];
    expect(index).toBe(1);
    expect(point.x).toBeCloseTo(6.06, 2);
  });

  it("does not add a point when a touch is cancelled before release", () => {
    const { onPointMove, onPointAdd } = renderPlot();
    const plot = screen.getByRole("img", { name: /Scatter plot/ });

    const spot = pointPixel(1, 9);
    fireEvent.pointerDown(plot, spot);
    fireEvent.pointerCancel(plot, spot);
    fireEvent.pointerUp(plot, spot);

    expect(onPointAdd).not.toHaveBeenCalled();
    expect(onPointMove).not.toHaveBeenCalled();
  });
});
