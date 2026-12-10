import { fireEvent, render, screen, within } from "@testing-library/react";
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
    // Before any training there is no trained loss yet, so the Test
    // step says so instead of showing the Khelo line loss as the
    // current loss. The hidden loss is still shown live.
    expect(screen.getByText(/No trained loss yet/)).toBeInTheDocument();
    expect(
      screen.getByText(/Hidden dataset loss \(MSE\): 7.5000/),
    ).toBeInTheDocument();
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

describe("LinearLab Samjho live numbers, Step 2.4", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows a per-point breakdown table with a live MSE total for the current line", () => {
    render(<LinearLab initialStep={"samjho" as StepId} />);

    const table = screen.getByRole("table");
    // Header row, six point rows, and one total row.
    expect(within(table).getAllByRole("row")).toHaveLength(8);
    expect(
      screen.getByRole("columnheader", { name: "Squared error" }),
    ).toBeInTheDocument();
    // At m = 0, c = 0 every prediction is 0, so the last point (5, 10.8)
    // has squared error 116.64 and the total is 282.94.
    const rows = within(table).getAllByRole("row");
    expect(rows[6]).toHaveTextContent("10.80");
    expect(rows[6]).toHaveTextContent("116.64");
    expect(rows[7]).toHaveTextContent("Total");
    expect(rows[7]).toHaveTextContent("282.94");
    expect(
      screen.getByText("MSE is the mean of the squared errors: 282.94 / 6 = 47.16."),
    ).toBeInTheDocument();
  });

  it("updates the breakdown, gradients, and one-step preview when the line moves", () => {
    render(<LinearLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "Slope m" }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Intercept c" }), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));

    // Predictions 1, 3, 5, 7, 9, 11. Squared errors 0, 0.04, 0.04,
    // 0.01, 0.01, 0.04. Total 0.14, MSE 0.02.
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("0.00");
    expect(rows[2]).toHaveTextContent("0.04");
    expect(rows[7]).toHaveTextContent("0.14");
    expect(
      screen.getByText("MSE is the mean of the squared errors: 0.14 / 6 = 0.02."),
    ).toBeInTheDocument();
    expect(screen.getByText("Gradient for m: 0.23")).toBeInTheDocument();
    expect(screen.getByText("Gradient for c: 0.07")).toBeInTheDocument();
    expect(
      screen.getByText(
        "After one step at learning rate 0.01: m = 1.9977, c = 0.9993.",
      ),
    ).toBeInTheDocument();
  });

  it("shows gradients and a one-step preview for the starting line", () => {
    render(<LinearLab initialStep={"samjho" as StepId} />);

    // Gradients at m = 0, c = 0 are -41.43 for m and -11.93 for c,
    // so one step at learning rate 0.01 gives m = 0.4143, c = 0.1193.
    expect(screen.getByText("Gradient for m: -41.43")).toBeInTheDocument();
    expect(screen.getByText("Gradient for c: -11.93")).toBeInTheDocument();
    expect(
      screen.getByText(
        "After one step at learning rate 0.01: m = 0.4143, c = 0.1193.",
      ),
    ).toBeInTheDocument();
  });

  it("keeps the 4 sentences and the two formula panels", () => {
    render(<LinearLab initialStep={"samjho" as StepId} />);

    expect(
      screen.getByText(
        "Linear regression fits one straight line through the points.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Training moves m and c a little at a time to lower the mean squared error.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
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

  it("saves a passed visible challenge and the test step to progress", () => {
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
        name: "Check Reach MSE below 0.05",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed).toEqual([
      "reach-mse-below-0-05",
    ]);
    expect(savedProgress().linear?.completedSteps).toContain("test");
  });

  it("does not pass the hidden challenge on a line trained on the visible points", () => {
    // Training on the visible points at learning rate 0.05 for 50
    // steps fits them well, but the trained line misses the hidden
    // points, so the hidden challenge must fail until the Khelo line
    // is fitted to the hidden dataset.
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

    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().linear?.challengesPassed ?? []).toEqual([]);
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
