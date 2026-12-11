import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DekhoPlayer } from "./DekhoPlayer";
import { parseModelContent } from "@/lib/content/model-content";
import type { DekhoPoint } from "@/lib/lab/dekho";

import linearContentJson from "../../../content/models/linear.json";

const LAB_POINTS: DekhoPoint[] = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

const content = parseModelContent(linearContentJson);
const stages = content.dekho.stages;

function renderPlayer() {
  render(
    <DekhoPlayer
      title={content.dekho.title}
      stages={stages}
      points={LAB_POINTS}
    />,
  );
}

function mseText(): string {
  const element = screen.getByTestId("dekho-mse");
  return element.textContent ?? "";
}

function errorLineLengths(): number[] {
  return screen
    .getAllByTestId("dekho-error-line")
    .map((element) => {
      const y1 = Number(element.getAttribute("y1"));
      const y2 = Number(element.getAttribute("y2"));
      return Math.abs(y2 - y1);
    });
}

function mockReducedMotion(matches: boolean) {
  const original = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: matches && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  return original;
}

describe("DekhoPlayer stages", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows the first stage from the content file, with points and no line yet", () => {
    renderPlayer();

    expect(screen.getByText(content.dekho.title)).toBeInTheDocument();
    expect(screen.getByText(stages[0].title)).toBeInTheDocument();
    expect(screen.getByText(stages[0].description)).toBeInTheDocument();
    expect(screen.getByText("Stage 1 of 4")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-point")).toHaveLength(6);
    expect(screen.queryByTestId("dekho-line")).not.toBeInTheDocument();
    expect(screen.queryByTestId("dekho-error-line")).not.toBeInTheDocument();
    expect(mseText()).toMatch(/No line yet/);
  });

  it("steps forward through the stages in content order", () => {
    renderPlayer();
    const next = screen.getByRole("button", { name: "Step forward" });

    for (let index = 1; index < stages.length; index += 1) {
      fireEvent.click(next);
      expect(screen.getByText(stages[index].title)).toBeInTheDocument();
      expect(screen.getByText(stages[index].description)).toBeInTheDocument();
      expect(
        screen.getByText(`Stage ${index + 1} of 4`),
      ).toBeInTheDocument();
    }
  });

  it("shows the first line in stage 2, and the error lines in stage 3", () => {
    renderPlayer();
    const next = screen.getByRole("button", { name: "Step forward" });

    fireEvent.click(next);
    expect(screen.getByTestId("dekho-line")).toBeInTheDocument();
    expect(screen.queryByTestId("dekho-error-line")).not.toBeInTheDocument();
    expect(mseText()).toMatch(/Current MSE: 14\.89/);

    fireEvent.click(next);
    expect(screen.getAllByTestId("dekho-error-line")).toHaveLength(6);
    expect(mseText()).toMatch(/Current MSE: 14\.89/);
  });

  it("steps back to the previous stage", () => {
    renderPlayer();
    const next = screen.getByRole("button", { name: "Step forward" });
    const back = screen.getByRole("button", { name: "Step back" });

    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByText(stages[2].title)).toBeInTheDocument();

    fireEvent.click(back);
    expect(screen.getByText(stages[1].title)).toBeInTheDocument();
    expect(screen.queryByTestId("dekho-error-line")).not.toBeInTheDocument();
  });

  it("returns to the first stage on Replay", () => {
    renderPlayer();
    const next = screen.getByRole("button", { name: "Step forward" });

    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByText(stages[2].title)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Replay" }));
    expect(screen.getByText(stages[0].title)).toBeInTheDocument();
    expect(screen.queryByTestId("dekho-line")).not.toBeInTheDocument();
    expect(screen.getByText("Stage 1 of 4")).toBeInTheDocument();
  });

  it("jumps to a stage from the stage indicator", () => {
    renderPlayer();

    fireEvent.click(
      screen.getByRole("button", { name: /Go to stage 3/ }),
    );
    expect(screen.getByText(stages[2].title)).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-error-line")).toHaveLength(6);
  });

  it("shrinks the errors and lowers the MSE in the last stage", () => {
    renderPlayer();
    const next = screen.getByRole("button", { name: "Step forward" });

    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByText(stages[3].title)).toBeInTheDocument();
    expect(mseText()).toMatch(/Current MSE: 14\.89/);
    const startLengths = errorLineLengths();
    expect(startLengths.some((length) => length > 0)).toBe(true);

    for (let step = 0; step < 10; step += 1) {
      fireEvent.click(next);
    }
    expect(mseText()).toMatch(/Current MSE: 0\.02/);
    const endLengths = errorLineLengths();
    endLengths.forEach((length, index) => {
      expect(length).toBeLessThanOrEqual(startLengths[index]);
    });
    expect(
      endLengths.reduce((total, length) => total + length, 0),
    ).toBeLessThan(startLengths.reduce((total, length) => total + length, 0));
  });

  it("plays through the stages on the timer and stops at the end", () => {
    renderPlayer();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText(stages[1].title)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText(stages[2].title)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(screen.getByText(stages[3].title)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(mseText()).toMatch(/Current MSE: 0\.02/);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText(stages[3].title)).toBeInTheDocument();
    expect(mseText()).toMatch(/Current MSE: 0\.02/);
  });

  it("pauses the timer so the stage stops changing", () => {
    renderPlayer();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText(stages[1].title)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(screen.getByText(stages[1].title)).toBeInTheDocument();
  });
});

describe("DekhoPlayer first-time hint, Phase 6 Step 6.3", () => {
  it("tells a first-time learner to press Play, then hides the hint while playing", () => {
    renderPlayer();

    expect(screen.getByText(/Press Play to watch/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(screen.queryByText(/Press Play to watch/i)).not.toBeInTheDocument();
  });
});

describe("DekhoPlayer reduced motion", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("disables Play and still lets the learner step through manually", () => {
    const original = mockReducedMotion(true);
    try {
      renderPlayer();

      expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
      expect(screen.queryByText(/Press Play to watch/i)).not.toBeInTheDocument();
      expect(
        screen.getByText(/Press Step forward to move through/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Reduced motion is on/),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
      expect(screen.getByText(stages[1].title)).toBeInTheDocument();
      expect(screen.getByTestId("dekho-line")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
      expect(screen.getAllByTestId("dekho-error-line")).toHaveLength(6);
      expect(mseText()).toMatch(/Current MSE: 14\.89/);
    } finally {
      window.matchMedia = original;
    }
  });

  it("does not auto-advance when reduced motion is on", () => {
    vi.useFakeTimers();
    const original = mockReducedMotion(true);
    try {
      renderPlayer();

      act(() => {
        vi.advanceTimersByTime(40000);
      });
      expect(screen.getByText(stages[0].title)).toBeInTheDocument();
    } finally {
      window.matchMedia = original;
    }
  });
});

describe("DekhoPlayer test point and links, Phase 3 KNN", () => {
  it("draws a test point and one link in the nearest neighbour stage", () => {
    const stages = [
      { id: "points", title: "The points", description: "Two groups appear.", durationSeconds: 8 },
      { id: "test-point", title: "A new point", description: "A new point appears.", durationSeconds: 10 },
      { id: "nearest-neighbour", title: "The nearest neighbour votes", description: "One neighbour votes.", durationSeconds: 12 },
    ];
    const points: DekhoPoint[] = [
      { x: 1, y: 1 },
      { x: 3, y: 3 },
    ];
    render(
      <DekhoPlayer
        title="Watch the nearest points vote"
        stages={stages}
        points={points}
        xDomain={[0, 6]}
        yDomain={[0, 6]}
        lossLabel="Classification error"
        lossEmptyText="No vote yet"
        pointClasses={[0, 1]}
        visualState={(_pts, stageId) => {
          if (stageId === "test-point") {
            return { showPoints: true, showLine: false, showErrors: false, line: null, mse: null, testPoint: { x: 3, y: 2.5 } };
          }
          if (stageId === "nearest-neighbour") {
            return { showPoints: true, showLine: false, showErrors: false, line: null, mse: 0, testPoint: { x: 3, y: 2.5 }, linkIndices: [1] };
          }
          return { showPoints: true, showLine: false, showErrors: false, line: null, mse: null };
        }}
      />,
    );

    expect(screen.getByText(/Current Classification error: No vote yet/)).toBeInTheDocument();
    expect(screen.queryByTestId("dekho-test-point")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByTestId("dekho-test-point")).toBeInTheDocument();
    expect(screen.queryByTestId("dekho-link")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getAllByTestId("dekho-link")).toHaveLength(1);
    expect(screen.getByText(/Current Classification error: 0.00/)).toBeInTheDocument();
  });
});
