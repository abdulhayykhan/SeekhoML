import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { KnnLab } from "./KnnLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

const CORRECT_ANSWERS = [
  "The majority class of its K nearest neighbours",
  "0.5",
  "Class 0, because the three nearest neighbours vote 2 to 1 for class 0",
  "Nothing is learned, the points are stored and the vote happens at prediction time",
  "0.10",
  "0.875",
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

describe("KnnLab wiring, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the ScatterPlot, the test point, and the live vote in the Khelo panel", () => {
    render(<KnnLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByText("10 points")).toBeInTheDocument();
    expect(
      screen.getByText(/Test point at \(3.0, 2.5\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Test point \(3.0, 2.5\) prediction: class 0 at K = 3/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Vote at K = 3: class 0 has 2, class 1 has 1/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.00/),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    expect(
      screen.getByText(
        /Test point \(3.0, 2.5\) prediction: class 1 at K = 1/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Vote at K = 1: class 0 has 0, class 1 has 1/),
    ).toBeInTheDocument();
  });

  it("snaps an added point to the toggled class and resets the points", () => {
    render(<KnnLab initialStep={"khelo" as StepId} />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "New point class is 1" }),
    );
    const plot = screen.getByTestId("scatter-plot");
    fireEvent.pointerDown(plot, { clientX: 100, clientY: 100 });
    fireEvent.pointerUp(plot, { clientX: 100, clientY: 100 });
    expect(screen.getByText("11 points")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset points" }));

    expect(screen.getByText("10 points")).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.00/),
    ).toBeInTheDocument();
  });

  it("shows live formula values in the Samjho panel", () => {
    render(<KnnLab initialStep={"samjho" as StepId} />);

    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
    expect(
      screen.getByText("d = sqrt((x1 - a1) ^ 2 + (x2 - a2) ^ 2)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Classification error = (1 / n) * sum(prediction != y)",
      ),
    ).toBeInTheDocument();
  });

  it("shows a distance table sorted nearest first with a live vote", () => {
    render(<KnnLab initialStep={"samjho" as StepId} />);

    const table = screen.getByRole("table");
    // Header row and ten point rows.
    expect(within(table).getAllByRole("row")).toHaveLength(11);
    expect(
      screen.getByRole("columnheader", { name: "Distance" }),
    ).toBeInTheDocument();
    const rows = within(table).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("0.50");
    expect(rows[2]).toHaveTextContent("1.12");
    expect(rows[3]).toHaveTextContent("1.50");
    expect(
      screen.getByText(
        "Vote at K = 3: class 0 has 2, class 1 has 1, so the prediction is class 0.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("K = 5: classification error 0.10"),
    ).toBeInTheDocument();
  });

  it("updates the vote and the error by K when K changes", () => {
    render(<KnnLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));

    expect(
      screen.getByText(
        "Vote at K = 5: class 0 has 3, class 1 has 2, so the prediction is class 0.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("K = 5: classification error 0.10"),
    ).toBeInTheDocument();
  });

  it("keeps the 4 sentences and the two formula panels", () => {
    render(<KnnLab initialStep={"samjho" as StepId} />);

    expect(
      screen.getByText(
        "K-nearest neighbours lets the nearest stored points vote on a new point.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "KNN stores the points and votes at prediction time, it does not train.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
  });

  it("shows the animated Dekho player with the test point and the vote flip", () => {
    render(<KnnLab initialStep={"dekho" as StepId} />);

    expect(
      screen.getByText("Watch the nearest points vote"),
    ).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-chart")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-point")).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Step forward" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Current Classification error: No vote yet/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(
      screen.getByText("A new point with no class yet"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("dekho-test-point")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(
      screen.getByText("The nearest neighbour votes"),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-link")).toHaveLength(1);
    expect(
      screen.getByText(/Current Classification error: 0.00/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("A larger K flips the vote")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-link")).toHaveLength(3);
  });

  it("reveals the neighbours one by one in the Train panel", () => {
    render(<KnnLab initialStep={"train" as StepId} />);

    expect(
      screen.getByText(/Step 0 of 3. Press Step or Play/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(
      screen.getByText(/Step 1: \(3, 3\) class 1, distance 0.50/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Vote: class 0 has 0, class 1 has 1. Prediction: class 1./,
      ),
    ).toBeInTheDocument();
  });
});

describe("KnnLab progress saving, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("saves the best quiz score and the test step when the quiz finishes", () => {
    render(<KnnLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();

    expect(screen.getByText("6 out of 6 correct")).toBeInTheDocument();
    expect(savedProgress().knn).toEqual({
      completedSteps: ["test"],
      bestQuizScore: 100,
      challengesPassed: [],
    });
  });

  it("keeps the best quiz score when a later retake scores lower", () => {
    render(<KnnLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that predicts a number",
      }),
    );
    expect(screen.getByText("Incorrect")).toBeInTheDocument();

    expect(savedProgress().knn?.bestQuizScore).toBe(100);
  });

  it("marks the step left as complete when Next moves to the next step", () => {
    render(<KnnLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));

    expect(savedProgress().knn?.completedSteps).toEqual(["dekho"]);
  });

  it("shows saved progress on the home page after a refresh", async () => {
    const { unmount } = render(<KnnLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(savedProgress().knn?.completedSteps).toEqual(["dekho"]);

    unmount();
    const { default: Home } = await import("../../app/page");
    render(<Home />);

    await screen.findByText("Continue where you left off");
    expect(
      screen.getByRole("link", { name: /Continue/i }),
    ).toHaveAttribute("href", "/models/knn?step=khelo");
  });
});

describe("KnnLab on a phone width, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
    window.innerWidth = 375;
  });

  it("renders all five steps at 375 pixels wide", () => {
    const steps: { step: StepId; text: string }[] = [
      { step: "dekho", text: "Watch the nearest points vote" },
      { step: "khelo", text: "Move K and the test point yourself" },
      { step: "samjho", text: "Distance and the vote in one formula" },
      { step: "train", text: "Vote, one neighbour at a time" },
      { step: "test", text: "Test what you learned" },
    ];
    for (const { step, text } of steps) {
      const { unmount } = render(<KnnLab initialStep={step} />);
      expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it("shows the ScatterPlot and the K slider at 375 pixels wide", () => {
    render(<KnnLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "K" })).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Test point x" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Classification error: 0.00/),
    ).toBeInTheDocument();
  });
});
