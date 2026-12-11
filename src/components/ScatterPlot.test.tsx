import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScatterPlot } from "./ScatterPlot";

const POINTS = [
  { x: 2, y: 4 },
  { x: 5, y: 5 },
  { x: 8, y: 8 },
];

// Plot size 560 by 360, margins top 20, right 20, bottom 36, left 48
// (group 4, B10: axis labels stay inside the plot).
// x maps 0..10 onto 48..540, y maps 0..10 onto 324..20.
function pointPixel(x: number, y: number) {
  return { clientX: 48 + (x / 10) * 492, clientY: 324 - (y / 10) * 304 };
}

// A phone width render: the container reports 320px, so the plot scales
// to 320 by 206 and x maps 0..10 onto 48..300, y maps 0..10 onto 170..20.
function narrowPointPixel(x: number, y: number) {
  return { clientX: 48 + (x / 10) * 252, clientY: 170 - (y / 10) * 150 };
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
      screen.getByRole("group", { name: /Training points/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("3 points")).toBeInTheDocument();
  });

  it("calls onPointMove with new coordinates when a point is dragged", () => {
    const { onPointMove, onPointAdd } = renderPlot();
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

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
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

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
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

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

  it("draws no error lines by default, even when a line is given", () => {
    renderPlot({ line: (x) => x });
    expect(screen.queryByTestId("scatter-error-line")).not.toBeInTheDocument();
  });

  it("draws one vertical error line per point from the point to the line", () => {
    renderPlot({ line: (x) => x, showErrors: true });
    const lines = screen.getAllByTestId("scatter-error-line");
    expect(lines).toHaveLength(3);
    // Point (2, 4): x pixel 146.4, point y pixel 202.4, line y pixel 263.2.
    const first = lines[0];
    expect(parseFloat(first.getAttribute("x1") ?? "")).toBeCloseTo(146.4, 5);
    expect(parseFloat(first.getAttribute("y1") ?? "")).toBeCloseTo(202.4, 5);
    expect(parseFloat(first.getAttribute("x2") ?? "")).toBeCloseTo(146.4, 5);
    expect(parseFloat(first.getAttribute("y2") ?? "")).toBeCloseTo(263.2, 5);
    // Point (5, 5) sits exactly on the line y = x, so its error line
    // has zero length.
    const second = lines[1];
    expect(parseFloat(second.getAttribute("x1") ?? "")).toBeCloseTo(294, 5);
    expect(parseFloat(second.getAttribute("y1") ?? "")).toBeCloseTo(172, 5);
    expect(parseFloat(second.getAttribute("y2") ?? "")).toBeCloseTo(172, 5);
  });

  it("draws no error lines when no line is given", () => {
    renderPlot({ showErrors: true });
    expect(screen.queryByTestId("scatter-error-line")).not.toBeInTheDocument();
  });

  it("renders with no points and no crash", () => {
    renderPlot({ points: [] });
    expect(screen.getByText("0 points")).toBeInTheDocument();
  });

  it("maps a drag to the right data coordinates when rendered 320px wide", () => {
    const { onPointMove, onPointAdd } = renderNarrowPlot();
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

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
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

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
    expect(point.x).toBeCloseTo(6.11, 2);
  });

  it("does not add a point when a touch is cancelled before release", () => {
    const { onPointMove, onPointAdd } = renderPlot();
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

    const spot = pointPixel(1, 9);
    fireEvent.pointerDown(plot, spot);
    fireEvent.pointerCancel(plot, spot);
    fireEvent.pointerUp(plot, spot);

    expect(onPointAdd).not.toHaveBeenCalled();
    expect(onPointMove).not.toHaveBeenCalled();
  });
});

describe("ScatterPlot test point, Phase 3 KNN", () => {
  it("calls onTestPointMove when the test point diamond is dragged", () => {
    const onTestPointMove = vi.fn();
    const onPointMove = vi.fn();
    render(
      <ScatterPlot
        points={POINTS}
        xDomain={[0, 10]}
        yDomain={[0, 10]}
        testPoint={{ x: 3, y: 3 }}
        onTestPointMove={onTestPointMove}
        onPointMove={onPointMove}
      />,
    );
    const plot = screen.getByRole("group", { name: /plus a test point/ });
    expect(screen.getByText(/Test point at \(3.0, 3.0\)/)).toBeInTheDocument();

    fireEvent.pointerDown(plot, pointPixel(3, 3));
    fireEvent.pointerMove(plot, pointPixel(4, 4));
    fireEvent.pointerUp(plot, pointPixel(4, 4));

    expect(onTestPointMove).toHaveBeenCalled();
    const point = onTestPointMove.mock.calls.at(-1)?.[0] as {
      x: number;
      y: number;
    };
    expect(point.x).toBeCloseTo(4, 5);
    expect(point.y).toBeCloseTo(4, 5);
    expect(onPointMove).not.toHaveBeenCalled();
  });

  it("keeps dragging a training point when the test point is far away", () => {
    const onTestPointMove = vi.fn();
    const { onPointMove } = renderPlot({
      testPoint: { x: 9, y: 9 },
      onTestPointMove,
    });
    const plot = screen.getByRole("group", { name: /Scatter plot/ });

    fireEvent.pointerDown(plot, pointPixel(5, 5));
    fireEvent.pointerMove(plot, pointPixel(6, 7));
    fireEvent.pointerUp(plot, pointPixel(6, 7));

    expect(onPointMove).toHaveBeenCalled();
    expect(onTestPointMove).not.toHaveBeenCalled();
  });
});

describe("ScatterPlot sizing, audit B1", () => {
  class ControllableResizeObserver {
    static callback: ResizeObserverCallback | null = null;
    static observed: Element[] = [];
    constructor(callback: ResizeObserverCallback) {
      ControllableResizeObserver.callback = callback;
    }
    observe(target: Element) {
      ControllableResizeObserver.observed.push(target);
    }
    unobserve() {}
    disconnect() {}
    static report(width: number) {
      ControllableResizeObserver.callback?.(
        [{ contentRect: { width } } as unknown as ResizeObserverEntry],
        {} as ResizeObserver,
      );
    }
  }

  function renderWithObserver() {
    ControllableResizeObserver.observed = [];
    const previous = globalThis.ResizeObserver;
    globalThis.ResizeObserver =
      ControllableResizeObserver as unknown as typeof ResizeObserver;
    try {
      renderPlot();
    } finally {
      if (previous === undefined) {
        delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
      } else {
        globalThis.ResizeObserver = previous;
      }
    }
    return screen.getByTestId("scatter-plot");
  }

  it("observes the aspect ratio frame, not the bordered plot it sizes", () => {
    const plot = renderWithObserver();
    const frame = screen.getByTestId("scatter-plot-frame");
    expect(frame.style.aspectRatio).toBe("560 / 360");
    expect(frame.style.width).toContain("dvh");
    expect(ControllableResizeObserver.observed).toEqual([frame]);
    expect(ControllableResizeObserver.observed).not.toContain(plot);
  });

  it("ignores zero and tiny measured widths and recovers to a normal width", async () => {
    const { act } = await import("@testing-library/react");
    const plot = renderWithObserver();
    const svg = plot.querySelector("svg");
    act(() => ControllableResizeObserver.report(0));
    expect(svg?.getAttribute("width")).toBe("560");
    act(() => ControllableResizeObserver.report(2));
    expect(svg?.getAttribute("width")).toBe("560");
    act(() => ControllableResizeObserver.report(480));
    expect(svg?.getAttribute("width")).toBe("480");
    // A later collapsed report must not shrink a good size away.
    act(() => ControllableResizeObserver.report(4));
    expect(svg?.getAttribute("width")).toBe("480");
    act(() => ControllableResizeObserver.report(320));
    expect(svg?.getAttribute("width")).toBe("320");
  });

  it("scales the canvas backing store by devicePixelRatio", () => {
    const previous = window.devicePixelRatio;
    Object.defineProperty(window, "devicePixelRatio", {
      value: 2,
      configurable: true,
    });
    try {
      const plot = renderWithObserver();
      const canvas = plot.querySelector("canvas");
      expect(canvas?.getAttribute("width")).toBe("1120");
      expect(canvas?.getAttribute("height")).toBe("720");
      expect(canvas?.style.width).toBe("100%");
      expect(canvas?.style.height).toBe("100%");
    } finally {
      Object.defineProperty(window, "devicePixelRatio", {
        value: previous,
        configurable: true,
      });
    }
  });

  it("allows vertical page scroll until a point drag starts", () => {
    renderPlot();
    const plot = screen.getByTestId("scatter-plot");
    expect(plot.style.touchAction).toBe("pan-y");
    const start = pointPixel(5, 5);
    fireEvent.pointerDown(plot, start);
    expect(plot.style.touchAction).toBe("none");
    fireEvent.pointerUp(plot, start);
    expect(plot.style.touchAction).toBe("pan-y");
    const empty = pointPixel(1, 9);
    fireEvent.pointerDown(plot, empty);
    expect(plot.style.touchAction).toBe("pan-y");
    fireEvent.pointerUp(plot, empty);
  });
});
