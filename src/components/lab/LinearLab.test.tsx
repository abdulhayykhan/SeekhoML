import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LinearLab } from "./LinearLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

const CORRECT_ANSWERS = [
  "One straight line that best fits the points",
  "7",
  "9",
  "0",
  "m increases",
  "The loss grows and the line diverges",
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

describe("LinearLab wiring, Step 1.3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });
  it("shows the ScatterPlot and live MSE in the Khelo panel", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByText(/Current MSE: 47.16/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "Slope m" }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Intercept c" }), {
      target: { value: "1" },
    });
    expect(screen.getByText(/Current MSE: 0.02/)).toBeInTheDocument();
  });

  it("shows live formula values in the Samjho panel", () => {
    render(<LinearLab initialStep={"samjho" as StepId} />);

    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
    expect(screen.getByText("y = m * x + c")).toBeInTheDocument();
    expect(screen.getByText("MSE = (1 / n) * sum((y - prediction) ^ 2)")).toBeInTheDocument();
  });

  it("trains one step and draws the loss chart in the Train panel", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    expect(screen.getByText("No training data yet.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(screen.getByTestId("loss-line")).toBeInTheDocument();
    expect(screen.getByText(/Step 1, MSE/)).toBeInTheDocument();
  });

  it("shows the real quiz and challenges in the Test panel", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    expect(screen.getByText("Test what you learned")).toBeInTheDocument();
    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
    expect(
      screen.getByText("What does linear regression learn from the data?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Reach MSE below 0.05")).toBeInTheDocument();
    expect(screen.getByText("Fit the hidden dataset")).toBeInTheDocument();
    expect(screen.getAllByText(/Current loss/).length).toBeGreaterThan(0);
  });

  it("answers the first real quiz question in the Test panel", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that best fits the points",
      }),
    );

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeInTheDocument();
  });

  it("shows the animated Dekho player with the first stage", () => {
    render(<LinearLab initialStep={"dekho" as StepId} />);

    expect(screen.getByText("Watch a line learn to fit")).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-chart")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-point")).toHaveLength(6);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Step forward" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/arrives in Phase 2/)).not.toBeInTheDocument();
  });
});

describe("LinearLab Khelo playground, Step 2.3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows one vertical error line per point in the Khelo panel", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    expect(screen.getAllByTestId("scatter-error-line")).toHaveLength(6);
  });

  it("shows the MSE with and without the outlier, and explains the sensitivity", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "Slope m" }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Intercept c" }), {
      target: { value: "1" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Add an outlier point" }),
    );

    // Six points give MSE 0.02 at m = 2, c = 1. The outlier (5.5, 2)
    // is 10 away from the line, so it adds 100 to the squared error
    // sum: (0.14 + 100) / 7 = 14.31.
    expect(screen.getByText(/MSE with outlier: 14.31/)).toBeInTheDocument();
    expect(screen.getByText(/MSE without outlier: 0.02/)).toBeInTheDocument();
    expect(
      screen.getByText(
        "One far away point pulls the line and raises the error.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("scatter-error-line")).toHaveLength(7);
  });

  it("shows a single current MSE when the outlier is off", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    expect(screen.getByText(/Current MSE: 47.16/)).toBeInTheDocument();
    expect(screen.queryByText(/MSE with outlier/)).not.toBeInTheDocument();
  });

  it("resets the points to the original six after adding a point", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    const plot = screen.getByTestId("scatter-plot");
    fireEvent.pointerDown(plot, { clientX: 100, clientY: 100 });
    fireEvent.pointerUp(plot, { clientX: 100, clientY: 100 });
    expect(screen.getByText("7 points")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset points" }));

    expect(screen.getByText("6 points")).toBeInTheDocument();
    expect(screen.getByText(/Current MSE: 47.16/)).toBeInTheDocument();
    expect(screen.getAllByTestId("scatter-error-line")).toHaveLength(6);
  });

  it("updates the MSE when a point is dragged", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    const plot = screen.getByTestId("scatter-plot");
    // Point (5, 10.8) sits at pixel (460, 47.2). Dragging it down to
    // y = 6, pixel y 172, changes the squared error sum from 282.94
    // to 202.30, so the MSE at slope 0 and intercept 0 becomes 33.72.
    fireEvent.pointerDown(plot, { clientX: 460, clientY: 47.2 });
    fireEvent.pointerMove(plot, { clientX: 460, clientY: 172 });
    fireEvent.pointerUp(plot, { clientX: 460, clientY: 172 });

    expect(screen.getByText(/Current MSE: 33.72/)).toBeInTheDocument();
  });
});

describe("LinearLab progress saving, Step 1.5", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("saves the best quiz score and the test step when the quiz finishes", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();

    expect(screen.getByText("6 out of 6 correct")).toBeInTheDocument();
    expect(savedProgress().linear).toEqual({
      completedSteps: ["test"],
      bestQuizScore: 100,
      challengesPassed: [],
    });
  });

  it("keeps the best quiz score when a later retake scores lower", () => {
    render(<LinearLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "One curved boundary between two classes",
      }),
    );
    expect(screen.getByText("Incorrect")).toBeInTheDocument();

    expect(savedProgress().linear?.bestQuizScore).toBe(100);
  });

  it("saves a passed challenge and the test step to progress", () => {
    render(<LinearLab initialStep={"train" as StepId} />);

    fireEvent.change(
      screen.getByRole("slider", { name: "Learning rate" }),
      { target: { value: "0.05" } },
    );
    const stepButton = screen.getByRole("button", { name: "Step" });
    for (let index = 0; index < 50; index += 1) {
      fireEvent.click(stepButton);
    }
    fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Fit the hidden dataset",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "fit-hidden-dataset",
    ]);
    expect(savedProgress().linear?.completedSteps).toContain("test");
  });

  it("marks the step left as complete when Next moves to the next step", () => {
    render(<LinearLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));

    expect(savedProgress().linear?.completedSteps).toEqual(["dekho"]);
  });

  it("shows saved progress on the home page after a refresh", async () => {
    const { unmount } = render(<LinearLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(savedProgress().linear?.completedSteps).toEqual(["dekho"]);

    unmount();
    const { default: Home } = await import("../../app/page");
    render(<Home />);

    await screen.findByText("Continue where you left off");
    expect(
      screen.getByRole("link", { name: /Continue/i }),
    ).toHaveAttribute("href", "/models/linear?step=khelo");
  });
});
