/**
 * Accessibility and performance structure checks, Phase 6 Step 6.4.
 *
 * These tests prove the keyboard paths, focus moves, contrast ratios,
 * focus-visible and reduced-motion CSS, and the per slug dynamic
 * import structure. They run in jsdom, so they do not prove screen
 * reader behaviour, real phone browser behaviour, or Lighthouse
 * scores. Those limits are stated in the docs for this step.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ChallengePanel } from "./ChallengePanel";
import { QuizEngine } from "./QuizEngine";
import { ScatterPlot } from "./ScatterPlot";
import { Slider } from "./ui/Slider";
import type { Challenge, QuizQuestion } from "@/lib/content/model-content";
import { CHART_COLORS, LAB_COLORS, STEP_ACCENTS } from "@/lib/design-tokens";

function readSource(relative: string): string {
  return readFileSync(path.join(process.cwd(), relative), "utf8");
}

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

const POINTS = [
  { x: 2, y: 4 },
  { x: 5, y: 5 },
  { x: 8, y: 8 },
];

describe("ScatterPlot keyboard access, Step 6.4", () => {
  it("is focusable and arrow keys move the selected point", () => {
    const onPointMove = vi.fn();
    render(
      <ScatterPlot
        points={POINTS}
        xDomain={[0, 10]}
        yDomain={[0, 10]}
        onPointMove={onPointMove}
      />,
    );
    const plot = screen.getByTestId("scatter-plot");
    expect(plot).toHaveAttribute("tabindex", "0");
    plot.focus();
    expect(plot).toHaveFocus();

    // One press moves by one fiftieth of the domain, 0.2 on 0 to 10.
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(onPointMove).toHaveBeenLastCalledWith(0, { x: 2.2, y: 4 });
    fireEvent.keyDown(plot, { key: "ArrowUp" });
    expect(onPointMove).toHaveBeenLastCalledWith(0, { x: 2, y: 4.2 });
  });

  it("bracket keys choose the point and shift makes a bigger move", () => {
    const onPointMove = vi.fn();
    render(
      <ScatterPlot
        points={POINTS}
        xDomain={[0, 10]}
        yDomain={[0, 10]}
        onPointMove={onPointMove}
      />,
    );
    const plot = screen.getByTestId("scatter-plot");
    plot.focus();
    fireEvent.keyDown(plot, { key: "]" });
    expect(screen.getByText(/point 2 of 3 selected/i)).toBeInTheDocument();
    fireEvent.keyDown(plot, { key: "ArrowDown", shiftKey: true });
    // Shift moves by one tenth of the domain, 1 on 0 to 10.
    expect(onPointMove).toHaveBeenLastCalledWith(1, { x: 5, y: 4 });
    fireEvent.keyDown(plot, { key: "[" });
    expect(screen.getByText(/point 1 of 3 selected/i)).toBeInTheDocument();
  });

  it("the T key selects the test point and arrows move it, clamped", () => {
    const onTestPointMove = vi.fn();
    render(
      <ScatterPlot
        points={POINTS}
        xDomain={[0, 10]}
        yDomain={[0, 10]}
        testPoint={{ x: 0.1, y: 3 }}
        onTestPointMove={onTestPointMove}
        onPointMove={vi.fn()}
      />,
    );
    const plot = screen.getByTestId("scatter-plot");
    plot.focus();
    fireEvent.keyDown(plot, { key: "t" });
    expect(screen.getByText(/test point selected/i)).toBeInTheDocument();
    fireEvent.keyDown(plot, { key: "ArrowLeft" });
    // 0.1 minus 0.2 clamps to the domain edge, 0.
    expect(onTestPointMove).toHaveBeenLastCalledWith({ x: 0, y: 3 });
  });

  it("a plot with dragging off is not a keyboard stop", () => {
    const onPointMove = vi.fn();
    render(
      <ScatterPlot
        points={POINTS}
        xDomain={[0, 10]}
        yDomain={[0, 10]}
        draggable={false}
        onPointMove={onPointMove}
      />,
    );
    const plot = screen.getByTestId("scatter-plot");
    expect(plot).not.toHaveAttribute("tabindex");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(onPointMove).not.toHaveBeenCalled();
  });
});

describe("colour contrast, Step 6.4", () => {
  it("axis and muted text meet AA 4.5 to 1 on every lab surface", () => {
    for (const background of [
      LAB_COLORS.background,
      LAB_COLORS.surface,
      LAB_COLORS.surfaceRaised,
    ]) {
      expect(contrastRatio(CHART_COLORS.axis, background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(LAB_COLORS.mutedText, background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(LAB_COLORS.text, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("step accents meet AA 4.5 to 1 on the surface colour", () => {
    for (const accent of Object.values(STEP_ACCENTS)) {
      expect(contrastRatio(accent.color, LAB_COLORS.surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio("#fb7185", LAB_COLORS.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it("the CSS axis variable matches the token and the old axis grey is gone", () => {
    const css = readSource("src/app/globals.css");
    expect(css).toContain(`--lab-chart-axis: ${CHART_COLORS.axis}`);
    for (const file of [
      "src/lib/design-tokens.ts",
      "src/app/globals.css",
      "src/components/lab/DekhoPlayer.tsx",
      "src/components/lab/LossCurveLab.tsx",
      "src/components/lab/BiasVarianceLab.tsx",
    ]) {
      expect(readSource(file)).not.toContain("#64748b");
    }
  });
});

describe("global focus and reduced motion CSS, Step 6.4", () => {
  it("has a global focus-visible outline, not only per class rules", () => {
    const css = readSource("src/app/globals.css");
    expect(css).toMatch(/(^|\n)\s*:focus-visible\s*\{[^}]*outline:/);
  });

  it("reduced motion turns off CSS animation and transitions globally", () => {
    const css = readSource("src/app/globals.css");
    const block = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(block).toContain("animation-duration: 0.01ms !important");
    expect(block).toContain("transition-duration: 0.01ms !important");
  });

  it("the root layout wraps the app in MotionConfig reducedMotion user", () => {
    const layout = readSource("src/app/layout.tsx");
    expect(layout).toContain("MotionProvider");
    const provider = readSource("src/components/MotionProvider.tsx");
    expect(provider).toContain('reducedMotion="user"');
  });
});

const QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    topic: "Topic one",
    question: "First question?",
    options: ["Right", "Wrong A", "Wrong B", "Wrong C"],
    correctOptionIndex: 0,
    explanation: "Because right.",
    optionFeedback: ["Yes.", "No A.", "No B.", "No C."],
  },
  {
    id: "q2",
    topic: "Topic two",
    question: "Second question?",
    options: ["Wrong A", "Right", "Wrong B", "Wrong C"],
    correctOptionIndex: 1,
    explanation: "Because right again.",
    optionFeedback: ["No A.", "Yes.", "No B.", "No C."],
  },
];

describe("quiz focus management, Step 6.4", () => {
  it("focus moves to Next after answering, then to the next question", () => {
    render(<QuizEngine questions={QUESTIONS} />);
    const option = screen.getByRole("button", { name: "Right" });
    option.focus();
    fireEvent.click(option);
    // The picked option is now disabled, so focus must not be lost.
    expect(screen.getByRole("button", { name: "Next question" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(screen.getByTestId("quiz-question")).toHaveFocus();
    expect(screen.getByTestId("quiz-question")).toHaveTextContent("Second question?");
  });

  it("focus moves to See results, then to the results heading, then back on retake", () => {
    render(<QuizEngine questions={QUESTIONS} />);
    fireEvent.click(screen.getByRole("button", { name: "Right" }));
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    fireEvent.click(screen.getByRole("button", { name: "Right" }));
    expect(screen.getByRole("button", { name: "See results" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    expect(screen.getByRole("heading", { name: "Quiz results" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    expect(screen.getByTestId("quiz-question")).toHaveFocus();
  });

  it("options are native buttons, so keyboard activation works", () => {
    render(<QuizEngine questions={QUESTIONS} />);
    for (const option of screen.getAllByRole("button")) {
      expect(option.tagName).toBe("BUTTON");
      expect(option).toHaveAttribute("type", "button");
    }
  });
});

const CHALLENGE: Challenge = {
  id: "reach-mse-below-0-05",
  title: "Reach MSE below 0.05",
  description: "Train the line.",
  target: 0.05,
  targetLabel: "MSE below 0.05",
  maxSteps: 100,
  check: "checkLossBelowTarget",
  hint: "Use Step.",
};

describe("challenge focus management, Step 6.4", () => {
  it("focus moves to the result message after a failed check", () => {
    render(
      <ChallengePanel
        challenges={[CHALLENGE]}
        labState={{ loss: 2.5, stepCount: 3 }}
      />,
    );
    const check = screen.getByRole("button", { name: "Check Reach MSE below 0.05" });
    check.focus();
    fireEvent.click(check);
    expect(screen.getByRole("status")).toHaveFocus();
  });

  it("focus moves to the result message after a pass, not to the body", () => {
    render(
      <ChallengePanel
        challenges={[CHALLENGE]}
        labState={{ loss: 0.01, stepCount: 10 }}
      />,
    );
    const check = screen.getByRole("button", { name: "Check Reach MSE below 0.05" });
    check.focus();
    fireEvent.click(check);
    expect(check).toBeDisabled();
    expect(screen.getByRole("status")).toHaveFocus();
    expect(document.body).not.toHaveFocus();
  });

  it("focus moves to the solution after giving up", () => {
    render(
      <ChallengePanel
        challenges={[CHALLENGE]}
        labState={{ loss: 2.5, stepCount: 3 }}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Give up on Reach MSE below 0.05" }),
    );
    expect(screen.getByTestId("challenge-solution")).toHaveFocus();
  });
});

describe("slider keyboard access, Step 6.4", () => {
  it("is a native range input with a label, focusable and changeable", () => {
    const onChange = vi.fn();
    render(
      <Slider label="Slope" min={0} max={3} step={0.1} value={1} onChange={onChange} />,
    );
    const slider = screen.getByLabelText("Slope");
    expect(slider).toHaveAttribute("type", "range");
    slider.focus();
    expect(slider).toHaveFocus();
    fireEvent.change(slider, { target: { value: "1.1" } });
    expect(onChange).toHaveBeenCalledWith(1.1);
  });
});

describe("per slug dynamic imports, Step 6.4", () => {
  it("route pages do not statically import lab components", () => {
    const models = readSource("src/app/models/[slug]/page.tsx");
    const foundations = readSource("src/app/foundations/[slug]/page.tsx");
    for (const lab of [
      "LinearLab",
      "LogisticLab",
      "DecisionTreeLab",
      "KnnLab",
      "KMeansLab",
    ]) {
      expect(models).not.toContain(`import { ${lab} }`);
    }
    for (const lab of [
      "TrainTestSplitLab",
      "OverfittingUnderfittingLab",
      "BiasVarianceLab",
      "LossCurveLab",
    ]) {
      expect(foundations).not.toContain(`import { ${lab} }`);
    }
    expect(models).toContain("ModelLabLoader");
    expect(foundations).toContain("FoundationLabLoader");
  });

  it("the loader dynamically imports every lab with a loading fallback", () => {
    const loader = readSource("src/components/lab/LabLoader.tsx");
    expect(loader).toContain('"use client"');
    expect(loader).toContain("next/dynamic");
    for (const lab of [
      "LinearLab",
      "LogisticLab",
      "DecisionTreeLab",
      "KnnLab",
      "KMeansLab",
      "TrainTestSplitLab",
      "OverfittingUnderfittingLab",
      "BiasVarianceLab",
      "LossCurveLab",
    ]) {
      expect(loader).toContain(`import("./${lab}")`);
    }
    expect(loader).toContain("loading:");
    expect(loader).toContain("Loading lab");
  });
});
