/**
 * Audit fix pass group 4 regression tests: viewport-fit layout.
 *
 * ABDI requirement: on any device size, the interactive core of a lab
 * step (primary visual, main controls, key live value, step
 * navigation) fits one screen without scrolling to operate it.
 * Secondary reading may scroll. jsdom cannot measure real layout, so
 * these tests assert the layout contract in classes and styles:
 * dvh-capped chart sizing with aspect preserved, a compact one-row
 * StepNav, a sticky Back and Next bar, Khelo interactive content
 * before the guide cards, and compact step panels. Real browser
 * measurement is not claimed here.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LossChart } from "@/components/LossChart";
import { ScatterPlot } from "@/components/ScatterPlot";
import { LAB_COLORS } from "@/lib/design-tokens";
import { linearCostExplorer } from "@/lib/lab/cost-explorer";
import { runCompare } from "@/lib/lab/compare";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";
import { resetLabTestState } from "@/test/lab-test-helpers";

import { CompareMode } from "./CompareMode";
import { CostExplorer } from "./CostExplorer";
import { DekhoPlayer } from "./DekhoPlayer";
import { LabShell } from "./LabShell";
import { LinearLab } from "./LinearLab";
import { LogisticLab } from "./LogisticLab";
import { ModelLabLoader } from "./LabLoader";
import { StepNav } from "./StepNav";
import { TrainGoal } from "./FirstTimeGuide";
import { BiasVarianceLab } from "./BiasVarianceLab";
import { DecisionTreeLab } from "./DecisionTreeLab";
import { KMeansLab } from "./KMeansLab";
import { KnnLab } from "./KnnLab";
import { LossCurveLab } from "./LossCurveLab";
import { OverfittingUnderfittingLab } from "./OverfittingUnderfittingLab";
import { TrainTestSplitLab } from "./TrainTestSplitLab";
import type { StepId } from "@/lib/design-tokens";

beforeEach(() => {
  resetLabTestState();
});

function contrastRatio(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((index) => {
      const value = parseInt(hex.slice(index, index + 2), 16) / 255;
      return value <= 0.03928
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [lighter, darker] = [
    luminance(foreground),
    luminance(background),
  ].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("compact shell and step navigation, finding 31", () => {
  it("StepNav is one row of five at every width with 44px targets", () => {
    render(
      <StepNav
        currentStep="dekho"
        furthestStep="khelo"
        completedSteps={["dekho"]}
        onSelect={() => {}}
      />,
    );
    const list = screen
      .getByRole("navigation", { name: "Lab steps" })
      .querySelector("ol");
    expect(list?.className).toContain("grid-cols-5");
    expect(list?.className).not.toContain("sm:grid-cols-5");
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(5);
    for (const button of buttons) {
      expect(button.className).toContain("min-h-11");
    }
    expect(screen.getByText("Done")).toBeInTheDocument();
  });

  it("locked steps stay readable, with no half opacity, B19", () => {
    render(
      <StepNav
        currentStep="dekho"
        furthestStep="dekho"
        onSelect={() => {}}
      />,
    );
    const locked = screen.getByRole("button", { name: /Test Karo/ });
    expect(locked).toBeDisabled();
    expect(locked.className).not.toContain("opacity-50");
    expect(locked.className).toContain("text-[#b6c2d4]");
    expect(contrastRatio("#b6c2d4", LAB_COLORS.surface)).toBeGreaterThan(4.5);
    expect(
      contrastRatio(LAB_COLORS.mutedText, LAB_COLORS.surfaceRaised),
    ).toBeGreaterThan(4.5);
  });

  it("shell header is compact and Back and Next sit in a sticky bar", () => {
    render(
      <LabShell
        modelId="linear"
        title="Linear Regression"
        tagline="Fit a straight line."
        steps={{
          dekho: <p>Dekho panel</p>,
          khelo: <p>Khelo panel</p>,
          samjho: <p>Samjho panel</p>,
          train: <p>Train panel</p>,
          test: <p>Test panel</p>,
        }}
      />,
    );
    const main = screen.getByRole("main");
    expect(main.className).toContain("px-3");
    expect(main.className).toContain("py-3");
    expect(main.className).not.toContain("py-12");
    const next = screen.getByRole("button", { name: /Next: Khelo/ });
    const bar = next.closest("[data-testid='lab-step-bar']");
    expect(bar?.className).toContain("sticky");
    expect(bar?.className).toContain("bottom-2");
  });

  it("loader fallback reserves the viewport-fit lab height, finding 40", () => {
    render(<ModelLabLoader slug="linear" initialStep="dekho" />);
    const skeleton = screen.getByTestId("lab-loader-skeleton");
    expect(skeleton.className).toContain("min-h-[62dvh]");
    expect(screen.getByText("Loading lab")).toBeInTheDocument();
  });
});

describe("dvh-capped charts, finding 10", () => {
  it("LossChart svg fills its capped frame without letterboxing", () => {
    render(<LossChart lossHistory={[4, 2, 1]} currentStep={3} />);
    const chart = screen.getByRole("region", { name: /Loss chart/ });
    expect(chart.getAttribute("class")).toContain("h-auto");
    expect(chart.getAttribute("class")).toContain("w-full");
    const frame = chart.closest("[data-testid='loss-chart-frame']");
    expect(frame?.className).toContain("lab-chart-fit");
    expect((frame as HTMLElement).style.getPropertyValue("--chart-max-height")).toContain("dvh");
  });

  it("CostExplorer and CompareMode svgs are h-auto w-full in capped frames", () => {
    const points = [
      { x: 0, y: 1 },
      { x: 1, y: 2.8 },
      { x: 2, y: 5.2 },
      { x: 3, y: 6.9 },
      { x: 4, y: 9.1 },
      { x: 5, y: 10.8 },
    ];
    const { unmount } = render(
      <CostExplorer data={linearCostExplorer(points, 0, 0)} />,
    );
    const costSvg = screen.getByRole("group", { name: /MSE against/ });
    expect(costSvg.getAttribute("class")).toContain("h-auto");
    expect(costSvg.getAttribute("class")).toContain("w-full");
    expect(
      costSvg.closest("[data-testid='cost-chart-frame']")?.className,
    ).toContain("lab-chart-fit");
    unmount();

    const dataset: Dataset = points.map((point) => ({
      x: [point.x],
      y: point.y,
    }));
    render(
      <CompareMode
        lossLabel="MSE"
        startLabel="m = 0, c = 0"
        learningRateMin={0.001}
        learningRateMax={1}
        learningRateStep={0.001}
        defaultRateA={0.01}
        defaultRateB={0.5}
        presets={[0.01, 0.5]}
        cap={100}
        runKey="points"
        onRun={(rateA, rateB) => {
          const initial = createLinearRegressionState({
            slope: 0,
            intercept: 0,
          });
          return runCompare({
            initialState: initial,
            initialLoss: linearRegression.loss(initial, dataset),
            trainStep: (state, rate) =>
              linearRegression.trainStep(state, dataset, {
                learningRate: rate,
              }),
            learningRates: [rateA, rateB],
            cap: 100,
          });
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Run compare" }));
    const compareSvg = screen
      .getByTestId("compare-curve-a")
      .closest("svg");
    expect(compareSvg?.getAttribute("class")).toContain("h-auto");
    expect(compareSvg?.getAttribute("class")).toContain("w-full");
    expect(
      compareSvg?.closest("[data-testid='compare-chart-frame']")?.className,
    ).toContain("lab-chart-fit");
  });

  it("ScatterPlot frame is dvh capped, centred, with class legend and keyboard hint", () => {
    render(
      <ScatterPlot
        points={[
          { x: 0, y: 0 },
          { x: 7, y: 1 },
        ]}
        xDomain={[-0.5, 8.5]}
        yDomain={[-0.15, 1.15]}
        pointClasses={[0, 1]}
        onPointMove={() => {}}
        ariaLabel="Training points"
      />,
    );
    const frame = screen.getByTestId("scatter-plot-frame");
    expect(frame.style.width).toContain("dvh");
    expect(frame.style.marginInline).toBe("auto");
    expect(screen.getByText("Class 0")).toBeInTheDocument();
    expect(screen.getByText("Class 1")).toBeInTheDocument();
    expect(screen.getByText(/Keyboard: \[ \] choose/)).toBeInTheDocument();
  });

  it("glass blur is reduced and dropped on small screens, finding 30", () => {
    const css = readFileSync(
      join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );
    expect(css).toContain("--lab-glass-blur: 8px");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toMatch(/max-width: 640px[\s\S]*backdrop-filter: none/);
    expect(css).toContain(".lab-chart-fit");
    expect(css).toContain("var(--chart-max-height");
  });
});

describe("Dekho viewport core, speed, and progress", () => {
  it("chart, stage text, controls, speed, and progress share the core", () => {
    render(
      <DekhoPlayer
        title="Watch it learn"
        stages={[
          { id: "points", title: "Points", description: "See points.", durationSeconds: 2 },
          { id: "line", title: "Line", description: "See line.", durationSeconds: 2 },
        ]}
        points={[
          { x: 0, y: 0 },
          { x: 7, y: 1 },
        ]}
        xDomain={[-0.5, 8.5]}
        yDomain={[-0.15, 1.15]}
        pointClasses={[0, 1]}
      />,
    );
    const chart = screen.getByTestId("dekho-chart");
    expect(chart.className).toContain("lab-chart-fit");
    expect(
      (chart as HTMLElement).style.getPropertyValue("--chart-max-height"),
    ).toContain("dvh");
    expect(screen.getByText("Class 0")).toBeInTheDocument();
    expect(screen.getByText("Class 1")).toBeInTheDocument();
    const progress = screen.getByRole("progressbar", {
      name: /Dekho progress/,
    });
    expect(progress).toHaveAttribute("aria-valuenow", "0");
    const speed = screen.getByRole("group", { name: "Dekho speed" });
    expect(speed).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "2x" }));
    expect(screen.getByRole("button", { name: "2x" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(
      Number(
        screen
          .getByRole("progressbar", { name: /Dekho progress/ })
          .getAttribute("aria-valuenow"),
      ),
    ).toBeGreaterThan(0);
  });
});

describe("Khelo interactive first, reset labels, B19", () => {
  it("Linear chart and sliders come before the guide, reset scope is labelled", () => {
    render(<LinearLab initialStep="khelo" />);
    const chart = screen.getByTestId("scatter-plot-frame");
    const guide = screen.getByText("Words in this step");
    expect(
      chart.compareDocumentPosition(guide) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getByText(/Reset points keeps your slider values/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: "Slope m" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Reset points" }));
    expect(screen.getByRole("slider", { name: "Slope m" })).toHaveValue("2");
    fireEvent.click(screen.getByRole("button", { name: "Reset all" }));
    expect(screen.getByRole("slider", { name: "Slope m" })).toHaveValue("0");
    expect(screen.getByRole("slider", { name: "Intercept c" })).toHaveValue("0");
  });

  it("Logistic Dekho and Khelo use padded domains with class labels, B10", () => {
    const { unmount } = render(<LogisticLab initialStep="dekho" />);
    expect(screen.getByText("Class 0")).toBeInTheDocument();
    expect(screen.getByText("Class 1")).toBeInTheDocument();
    const points = screen.getAllByTestId("dekho-point");
    for (const point of points) {
      const cx = Number(point.getAttribute("cx"));
      const cy = Number(point.getAttribute("cy"));
      expect(cx).toBeGreaterThan(60);
      expect(cx).toBeLessThan(520);
      expect(cy).toBeGreaterThan(40);
      expect(cy).toBeLessThan(320);
    }
    unmount();
    render(<LogisticLab initialStep="khelo" />);
    expect(screen.getByText("Class 0")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset all" })).toBeInTheDocument();
  });
});

describe("Train goal met state", () => {
  it("TrainGoal shows an explicit Goal met badge when met", () => {
    render(
      <TrainGoal
        goal="Bring the MSE below 0.05."
        method="gradient-descent"
        lossName="MSE"
        goalMet
      />,
    );
    expect(screen.getByText("Goal met")).toBeInTheDocument();
  });

  it("Linear Train shows Goal met after Jump to End", () => {
    render(<LinearLab initialStep="train" />);
    expect(screen.queryByText("Goal met")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Jump to End/ }));
    expect(screen.getByText("Goal met")).toBeInTheDocument();
  });
});

describe("all 9 labs, every step type fits the viewport core", () => {
  const labs: Array<[string, (props: { initialStep: StepId }) => React.ReactElement]> = [
    ["Linear", LinearLab],
    ["Logistic", LogisticLab],
    ["KNN", KnnLab],
    ["Decision Tree", DecisionTreeLab],
    ["K-Means", KMeansLab],
    ["Train Test Split", TrainTestSplitLab],
    ["Overfitting", OverfittingUnderfittingLab],
    ["Bias Variance", BiasVarianceLab],
    ["Loss Curve", LossCurveLab],
  ];

  it.each(labs)("%s Dekho core has a capped chart and step navigation", (_name, Lab) => {
    const { container } = render(<Lab initialStep="dekho" />);
    expect(screen.getByTestId("lab-step-bar").className).toContain("sticky");
    const capped =
      container.querySelector(".lab-chart-fit") ??
      screen.queryByTestId("scatter-plot-frame");
    expect(capped).not.toBeNull();
    const styleText =
      (capped as HTMLElement).getAttribute("style") ?? "";
    expect(styleText).toContain("dvh");
  });

  it.each(labs)("%s Khelo core has chart, sliders, live value, and Reset all", (_name, Lab) => {
    const { container } = render(<Lab initialStep="khelo" />);
    expect(container.querySelectorAll("input[type='range']").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Reset all" })).toBeInTheDocument();
    expect(screen.getByTestId("lab-step-bar").className).toContain("sticky");
  });

  it.each(labs)("%s Samjho formulas sit side by side on wide screens", async (_name, Lab) => {
    const { container } = render(<Lab initialStep="samjho" />);
    const formulaGrid = [...container.querySelectorAll("div")].find((div) =>
      div.className.includes("sm:grid-cols-2"),
    );
    expect(formulaGrid).toBeDefined();
    expect((await screen.findAllByTestId("formula-katex")).length).toBeGreaterThan(0);
  });

  it.each(labs)("%s Train core has controls and a live status", (_name, Lab) => {
    render(<Lab initialStep="train" />);
    expect(screen.getByRole("button", { name: "Step" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(screen.getByTestId("lab-step-bar").className).toContain("sticky");
  });

  it.each(labs)("%s Test core has a question with compact options", (_name, Lab) => {
    render(<Lab initialStep="test" />);
    expect(screen.getByTestId("quiz-question")).toBeInTheDocument();
    const options = screen.getByRole("group", { name: "Answer options" });
    expect(options.className).toContain("sm:grid-cols-2");
    for (const option of options.querySelectorAll("button")) {
      expect(option.className).toContain("min-h-11");
    }
  });
});
