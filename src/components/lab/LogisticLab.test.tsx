import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LogisticLab } from "./LogisticLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

const CORRECT_ANSWERS = [
  "A boundary that separates two classes",
  "0.5",
  "Class 1, because p is 0.62 and above the threshold",
  "0.69",
  "w increases",
  "The loss grows and the boundary swings",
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

describe("LogisticLab wiring, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the ScatterPlot, the sigmoid curve, and the live log loss in the Khelo panel", () => {
    render(<LogisticLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByTestId("scatter-line")).toBeInTheDocument();
    expect(screen.getByText(/Current log loss: 0.69/)).toBeInTheDocument();
    expect(
      screen.getByText(/Accuracy at threshold 0.50: 50%/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Decision boundary: none yet/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "Weight w" }), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Bias b" }), {
      target: { value: "-3.5" },
    });
    expect(screen.getByText(/Current log loss: 0.20/)).toBeInTheDocument();
    expect(
      screen.getByText(/Accuracy at threshold 0.50: 100%/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Decision boundary: x = 3.50/),
    ).toBeInTheDocument();
  });

  it("shows one vertical error line per point in the Khelo panel", () => {
    render(<LogisticLab initialStep={"khelo" as StepId} />);

    expect(screen.getAllByTestId("scatter-error-line")).toHaveLength(8);
  });

  it("snaps an added point to a class and resets the points", () => {
    render(<LogisticLab initialStep={"khelo" as StepId} />);

    const plot = screen.getByTestId("scatter-plot");
    fireEvent.pointerDown(plot, { clientX: 100, clientY: 100 });
    fireEvent.pointerUp(plot, { clientX: 100, clientY: 100 });
    expect(screen.getByText("9 points")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset points" }));

    expect(screen.getByText("8 points")).toBeInTheDocument();
    expect(screen.getByText(/Current log loss: 0.69/)).toBeInTheDocument();
    expect(screen.getAllByTestId("scatter-error-line")).toHaveLength(8);
  });

  it("shows live formula values in the Samjho panel", () => {
    render(<LogisticLab initialStep={"samjho" as StepId} />);

    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
    expect(
      screen.getByText("p = 1 / (1 + exp(-(w * x + b)))"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Log loss = -(1 / n) * sum(y * log(p) + (1 - y) * log(1 - p))",
      ),
    ).toBeInTheDocument();
  });

  it("shows a per-point breakdown table with a live log loss total", () => {
    render(<LogisticLab initialStep={"samjho" as StepId} />);

    const table = screen.getByRole("table");
    // Header row, eight point rows, and one total row.
    expect(within(table).getAllByRole("row")).toHaveLength(10);
    expect(
      screen.getByRole("columnheader", { name: "Probability p" }),
    ).toBeInTheDocument();
    // At w = 0, b = 0 every probability is 0.5, so every log loss
    // term is 0.69 and the total is 5.55.
    const rows = within(table).getAllByRole("row");
    expect(rows[8]).toHaveTextContent("0.50");
    expect(rows[8]).toHaveTextContent("0.69");
    expect(rows[9]).toHaveTextContent("Total");
    expect(rows[9]).toHaveTextContent("5.55");
    expect(
      screen.getByText(
        "Log loss is the mean of the log loss terms: 5.55 / 8 = 0.69.",
      ),
    ).toBeInTheDocument();
  });

  it("updates the breakdown, gradients, and one-step preview when the boundary moves", () => {
    render(<LogisticLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "Weight w" }), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Bias b" }), {
      target: { value: "-3.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));

    // Probabilities 0.03, 0.08, 0.18, 0.38, 0.62, 0.82, 0.92, 0.97.
    // Log loss terms total 1.57, mean 0.20.
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("0.03");
    expect(rows[5]).toHaveTextContent("0.62");
    expect(rows[9]).toHaveTextContent("1.57");
    expect(
      screen.getByText(
        "Log loss is the mean of the log loss terms: 1.57 / 8 = 0.20.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Gradient for w: -0.19")).toBeInTheDocument();
    expect(screen.getByText("Gradient for b: 0.00")).toBeInTheDocument();
    expect(
      screen.getByText(
        "After one step at learning rate 0.5: w = 1.0943, b = -3.5000.",
      ),
    ).toBeInTheDocument();
  });

  it("shows gradients and a one-step preview for the starting boundary", () => {
    render(<LogisticLab initialStep={"samjho" as StepId} />);

    // Gradients at w = 0, b = 0 are -1 for w and 0 for b, so one step
    // at learning rate 0.5 gives w = 0.5, b = 0.
    expect(screen.getByText("Gradient for w: -1.00")).toBeInTheDocument();
    expect(screen.getByText("Gradient for b: 0.00")).toBeInTheDocument();
    expect(
      screen.getByText(
        "After one step at learning rate 0.5: w = 0.5000, b = 0.0000.",
      ),
    ).toBeInTheDocument();
  });

  it("keeps the 4 sentences and the two formula panels", () => {
    render(<LogisticLab initialStep={"samjho" as StepId} />);

    expect(
      screen.getByText(
        "Logistic regression draws a boundary that separates two classes.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Training moves w and b a little at a time to lower the log loss.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
  });

  it("shows the animated Dekho player with the first stage and log loss", () => {
    render(<LogisticLab initialStep={"dekho" as StepId} />);

    expect(
      screen.getByText("Watch a boundary learn to separate"),
    ).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-chart")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-point")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Step forward" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Current Log loss: No line yet/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("A first boundary tries to separate")).toBeInTheDocument();
    expect(
      screen.getByText(/Current Log loss: 0.33, line w = 1.00, b = -2.00, boundary x = 2.00/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("dekho-line")).toBeInTheDocument();
  });

  it("trains one step and draws the loss chart in the Train panel", () => {
    render(<LogisticLab initialStep={"train" as StepId} />);

    expect(screen.getByText("No training data yet.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(screen.getByTestId("loss-line")).toBeInTheDocument();
    expect(screen.getByText(/Step 1, log loss/)).toBeInTheDocument();
    expect(
      screen.getByText("Step 1: what just happened"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Probabilities from the boundary before the step/),
    ).toBeInTheDocument();
  });
});

describe("LogisticLab progress saving, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("saves the best quiz score and the test step when the quiz finishes", () => {
    render(<LogisticLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();

    expect(screen.getByText("6 out of 6 correct")).toBeInTheDocument();
    expect(savedProgress().logistic).toEqual({
      completedSteps: ["test"],
      bestQuizScore: 100,
      challengesPassed: [],
    });
  });

  it("keeps the best quiz score when a later retake scores lower", () => {
    render(<LogisticLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that predicts a number",
      }),
    );
    expect(screen.getByText("Incorrect")).toBeInTheDocument();

    expect(savedProgress().logistic?.bestQuizScore).toBe(100);
  });

  it("marks the step left as complete when Next moves to the next step", () => {
    render(<LogisticLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));

    expect(savedProgress().logistic?.completedSteps).toEqual(["dekho"]);
  });

  it("shows saved progress on the home page after a refresh", async () => {
    const { unmount } = render(<LogisticLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(savedProgress().logistic?.completedSteps).toEqual(["dekho"]);

    unmount();
    const { default: Home } = await import("../../app/page");
    render(<Home />);

    await screen.findByText("Continue where you left off");
    expect(
      screen.getByRole("link", { name: /Continue/i }),
    ).toHaveAttribute("href", "/models/logistic?step=khelo");
  });
});

describe("LogisticLab on a phone width, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
    window.innerWidth = 375;
  });

  it("renders all five steps at 375 pixels wide", () => {
    const steps: { step: StepId; text: string }[] = [
      { step: "dekho", text: "Watch a boundary learn to separate" },
      { step: "khelo", text: "Move the boundary yourself" },
      { step: "samjho", text: "The boundary in one formula" },
      { step: "train", text: "Train the boundary" },
      { step: "test", text: "Test what you learned" },
    ];
    for (const { step, text } of steps) {
      const { unmount } = render(<LogisticLab initialStep={step} />);
      expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it("shows the ScatterPlot and the sliders at 375 pixels wide", () => {
    render(<LogisticLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Weight w" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Threshold" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Current log loss: 0.69/)).toBeInTheDocument();
  });
});
