import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { DecisionTreeLab } from "./DecisionTreeLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

const CORRECT_ANSWERS = [
  "It follows yes or no splits from the root to a leaf, then predicts the leaf class",
  "0.92",
  "x1 <= 3, information gain 0.46",
  "0.44",
  "0.17",
  "1.0",
];

function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

function answerQuizCorrectly() {
  for (const answer of CORRECT_ANSWERS) {
    fireEvent.click(screen.getByRole("button", { name: answer }));
    const nextButton = screen.getByRole("button", {
      name: /Next question|See results/i,
    });
    fireEvent.click(nextButton);
  }
}

describe("DecisionTreeLab wiring, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the ScatterPlot, the test point, and the manual split in the Khelo panel", () => {
    render(<DecisionTreeLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByText("12 points")).toBeInTheDocument();
    expect(
      screen.getByText(/Test point at \(1.5, 4.5\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Manual split x1 <= 3: left 4 of class 0 and 2 of class 1, right 0 of class 0 and 6 of class 1, information gain 0.46/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Best split x1 <= 3, information gain 0.46/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Test point \(1.5, 4.5\) prediction: class 1 at depth 2/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.00 at depth 2/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("tree-view")).toBeInTheDocument();
    expect(screen.getByText("x1 <= 3")).toBeInTheDocument();
    expect(screen.getByText("x2 <= 3")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "Max depth" }), {
      target: { value: "1" },
    });
    expect(
      screen.getByText(
        /Test point \(1.5, 4.5\) prediction: class 0 at depth 1/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.17 at depth 1/),
    ).toBeInTheDocument();
  });

  it("snaps an added point to the toggled class and resets the points", () => {
    render(<DecisionTreeLab initialStep={"khelo" as StepId} />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "New point class is 1" }),
    );
    const plot = screen.getByTestId("scatter-plot");
    fireEvent.pointerDown(plot, { clientX: 100, clientY: 100 });
    fireEvent.pointerUp(plot, { clientX: 100, clientY: 100 });
    expect(screen.getByText("13 points")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset points" }));

    expect(screen.getByText("12 points")).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.00 at depth 2/),
    ).toBeInTheDocument();
  });

  it("shows live formula values in the Samjho panel", () => {
    render(<DecisionTreeLab initialStep={"samjho" as StepId} />);

    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
    expect(screen.getByText("H = -sum(p * log2(p))")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Classification error = (1 / n) * sum(prediction != y)",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Root: 4 of class 0 and 8 of class 1, entropy 0.92, Gini 0.44/,
      ),
    ).toBeInTheDocument();
  });

  it("shows a candidate split table sorted best first with the error by depth", () => {
    render(<DecisionTreeLab initialStep={"samjho" as StepId} />);

    const table = screen.getByRole("table");
    // Header row and six candidate split rows.
    expect(within(table).getAllByRole("row")).toHaveLength(7);
    expect(
      screen.getByRole("columnheader", { name: "Information gain" }),
    ).toBeInTheDocument();
    const rows = within(table).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("x1 <= 3");
    expect(rows[1]).toHaveTextContent("0.46");
    expect(rows[2]).toHaveTextContent("x2 <= 3");
    expect(rows[2]).toHaveTextContent("0.25");
    expect(
      screen.getByText(
        /The left child split is x2 <= 3, with information gain 0.92/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Depth 1: classification error 0.17"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Depth 2: classification error 0.00"),
    ).toBeInTheDocument();
  });

  it("keeps the 4 sentences and the two formula panels", () => {
    render(<DecisionTreeLab initialStep={"samjho" as StepId} />);

    expect(
      screen.getByText(
        "A decision tree asks yes or no questions about the features, one split at a time.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "A deeper tree can fit more, but a leaf that is already pure needs no more splits.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
  });

  it("shows the animated Dekho player with the two splits", () => {
    render(<DecisionTreeLab initialStep={"dekho" as StepId} />);

    expect(
      screen.getByText("Watch the tree grow, one split at a time"),
    ).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-chart")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-point")).toHaveLength(12);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Step forward" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Current Classification error: No split yet/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("First split")).toBeInTheDocument();
    expect(
      screen.getByText(/Current Classification error: 0.17/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("Second split")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-test-point")).toBeInTheDocument();
    expect(
      screen.getByText(/Current Classification error: 0.00/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("Depth and pruning")).toBeInTheDocument();
  });

  it("grows the tree one split at a time in the Train panel", () => {
    render(<DecisionTreeLab initialStep={"train" as StepId} />);

    expect(
      screen.getByText(/Step 0 of 2. Press Step or Play/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("slider", { name: "Learning rate" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(
      screen.getByText(
        /Step 1: split x1 <= 3 at depth 0, entropy 0.92, information gain 0.46/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error 0.17/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(
      screen.getByText(
        /Step 2: split x2 <= 3 at depth 1, entropy 0.92, information gain 0.92/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Tree complete at depth 2/)).toBeInTheDocument();
    expect(screen.getByText(/Pruning note/)).toBeInTheDocument();
  });
});

describe("DecisionTreeLab progress saving, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("saves the best quiz score and the test step when the quiz finishes", () => {
    render(<DecisionTreeLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();

    expect(screen.getByText("6 out of 6 correct")).toBeInTheDocument();
    expect(savedProgress()["decision-tree"]).toEqual({
      completedSteps: ["test"],
      bestQuizScore: 100,
      challengesPassed: [],
    });
  });

  it("keeps the best quiz score when a later retake scores lower", () => {
    render(<DecisionTreeLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that predicts a number",
      }),
    );
    expect(screen.getByText("Incorrect")).toBeInTheDocument();

    expect(savedProgress()["decision-tree"]?.bestQuizScore).toBe(100);
  });

  it("marks the step left as complete when Next moves to the next step", () => {
    render(<DecisionTreeLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));

    expect(savedProgress()["decision-tree"]?.completedSteps).toEqual([
      "dekho",
    ]);
  });

  it("shows saved progress on the home page after a refresh", async () => {
    const { unmount } = render(
      <DecisionTreeLab initialStep={"dekho" as StepId} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(savedProgress()["decision-tree"]?.completedSteps).toEqual([
      "dekho",
    ]);

    unmount();
    const { default: Home } = await import("../../app/page");
    render(<Home />);

    await screen.findByText("Continue where you left off");
    expect(
      screen.getByRole("link", { name: /Continue/i }),
    ).toHaveAttribute("href", "/models/decision-tree?step=khelo");
  });
});

describe("DecisionTreeLab on a phone width, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
    window.innerWidth = 375;
  });

  it("renders all five steps at 375 pixels wide", () => {
    const steps: { step: StepId; text: string }[] = [
      { step: "dekho", text: "Watch the tree grow, one split at a time" },
      { step: "khelo", text: "Pick a split and watch the tree grow" },
      { step: "samjho", text: "Entropy and Gini in one formula" },
      { step: "train", text: "Grow the tree, one split at a time" },
      { step: "test", text: "Test what you learned" },
    ];
    for (const { step, text } of steps) {
      const { unmount } = render(<DecisionTreeLab initialStep={step} />);
      expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it("shows the ScatterPlot and the Feature slider at 375 pixels wide", () => {
    render(<DecisionTreeLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Feature" })).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.00 at depth 2/),
    ).toBeInTheDocument();
  });
});
