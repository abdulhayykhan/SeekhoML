import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { KMeansLab } from "./KMeansLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

const CORRECT_ANSWERS = [
  "K centres called centroids, one per cluster",
  "0.5",
  "(1.5, 2)",
  "11",
  "It falls, with smaller gains each time",
  "K = 2",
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

describe("KMeansLab wiring, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the ScatterPlot, the centroids, and the live assignment in the Khelo panel", () => {
    render(<KMeansLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByText("12 points")).toBeInTheDocument();
    expect(screen.getByText(/2 centroids, drawn as amber squares/)).toBeInTheDocument();
    expect(
      screen.getByText(/Test point at \(5.5, 6.5\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Test point \(5.5, 6.5\) assignment: cluster 1 at K = 2/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/WCSS: 11.00 at K = 2/)).toBeInTheDocument();
    expect(
      screen.getByText("Cluster 0 has 6 points, Cluster 1 has 6 points"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    expect(
      screen.getByText(
        /Test point \(5.5, 6.5\) assignment: cluster 0 at K = 1/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/WCSS: 107.00 at K = 1/)).toBeInTheDocument();
    expect(screen.getByText("Cluster 0 has 12 points")).toBeInTheDocument();
  });

  it("adds a point by dragging and resets the points", () => {
    render(<KMeansLab initialStep={"khelo" as StepId} />);

    const plot = screen.getByTestId("scatter-plot");
    fireEvent.pointerDown(plot, { clientX: 100, clientY: 100 });
    fireEvent.pointerUp(plot, { clientX: 100, clientY: 100 });
    expect(screen.getByText("13 points")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset points" }));

    expect(screen.getByText("12 points")).toBeInTheDocument();
    expect(screen.getByText(/WCSS: 11.00 at K = 2/)).toBeInTheDocument();
  });

  it("shows live formula values in the Samjho panel", () => {
    render(<KMeansLab initialStep={"samjho" as StepId} />);

    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
    expect(
      screen.getByText("cluster = argmin(distance to centroid)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("WCSS = sum(distance(point, centroid) ^ 2)"),
    ).toBeInTheDocument();
  });

  it("shows an assignment table with the distance to each centroid", () => {
    render(<KMeansLab initialStep={"samjho" as StepId} />);

    const table = screen.getByRole("table");
    // Header row and twelve point rows.
    expect(within(table).getAllByRole("row")).toHaveLength(13);
    expect(
      screen.getByRole("columnheader", { name: "Distance to centroid" }),
    ).toBeInTheDocument();
    const rows = within(table).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("1.12");
    expect(rows[2]).toHaveTextContent("0.50");
    expect(rows[3]).toHaveTextContent("1.12");
    expect(
      screen.getByText(
        "Test point (5.5, 6.5) is assigned to cluster 1, distance 0.50 from its centroid.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("K = 1: WCSS 107.00")).toBeInTheDocument();
    expect(screen.getByText("K = 2: WCSS 11.00")).toBeInTheDocument();
    expect(screen.getByText("K = 3: WCSS 8.17")).toBeInTheDocument();
    expect(screen.getByText("K = 4: WCSS 5.33")).toBeInTheDocument();
  });

  it("keeps the 4 sentences and the two formula panels", () => {
    render(<KMeansLab initialStep={"samjho" as StepId} />);

    expect(
      screen.getByText(
        "K-Means groups points around K centres called centroids.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "More clusters always lower the WCSS, so pick K at the elbow, where the fall slows down.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("formula-katex")).toHaveLength(2);
  });

  it("shows the animated Dekho player with the centroids moving", () => {
    render(<KMeansLab initialStep={"dekho" as StepId} />);

    expect(
      screen.getByText("Watch the centroids find the groups"),
    ).toBeInTheDocument();
    expect(screen.getByText("The points")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-chart")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-point")).toHaveLength(12);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Step forward" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Current WCSS: No centroids yet/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("First centroids")).toBeInTheDocument();
    expect(screen.getAllByTestId("dekho-centroid")).toHaveLength(2);
    expect(screen.getByText(/Current WCSS: 26.00/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("Centroids move")).toBeInTheDocument();
    expect(screen.getByText(/Current WCSS: 11.00/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByText("No more moves")).toBeInTheDocument();
    expect(screen.getByTestId("dekho-test-point")).toBeInTheDocument();
    expect(screen.getByText(/Current WCSS: 11.00/)).toBeInTheDocument();
  });

  it("moves the centroids one step at a time in the Train panel", () => {
    render(<KMeansLab initialStep={"train" as StepId} />);

    expect(
      screen.getByText(/Step 0 of 2. Press Step or Play/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(
      screen.getByText(
        /Step 1: centroids \(1, 1\), \(6, 7\) move to \(1.5, 2\), \(5.5, 6\)/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Cluster sizes: 6 and 6. WCSS 26.00 to 11.00./),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Step" }));

    expect(
      screen.getByText(/Training converged at step 2/),
    ).toBeInTheDocument();
  });
});

describe("KMeansLab progress saving, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("saves the best quiz score and the test step when the quiz finishes", () => {
    render(<KMeansLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();

    expect(screen.getByText("6 out of 6 correct")).toBeInTheDocument();
    expect(savedProgress().kmeans).toEqual({
      completedSteps: ["test"],
      bestQuizScore: 100,
      challengesPassed: [],
    });
  });

  it("keeps the best quiz score when a later retake scores lower", () => {
    render(<KMeansLab initialStep={"test" as StepId} />);

    answerQuizCorrectly();
    fireEvent.click(screen.getByRole("button", { name: "Retake quiz" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "One straight line that predicts a number",
      }),
    );
    expect(screen.getByText("Incorrect")).toBeInTheDocument();

    expect(savedProgress().kmeans?.bestQuizScore).toBe(100);
  });

  it("marks the step left as complete when Next moves to the next step", () => {
    render(<KMeansLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));

    expect(savedProgress().kmeans?.completedSteps).toEqual(["dekho"]);
  });

  it("shows saved progress on the home page after a refresh", async () => {
    const { unmount } = render(<KMeansLab initialStep={"dekho" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: /Next: Khelo/i }));
    expect(savedProgress().kmeans?.completedSteps).toEqual(["dekho"]);

    unmount();
    const { default: Home } = await import("../../app/page");
    render(<Home />);

    await screen.findByText("Continue where you left off");
    expect(
      screen.getByRole("link", { name: /Continue/i }),
    ).toHaveAttribute("href", "/models/kmeans?step=khelo");
  });
});

describe("KMeansLab on a phone width, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
    window.innerWidth = 375;
  });

  it("renders all five steps at 375 pixels wide", () => {
    const steps: { step: StepId; text: string }[] = [
      { step: "dekho", text: "Watch the centroids find the groups" },
      { step: "khelo", text: "Move K and the test point yourself" },
      { step: "samjho", text: "Assignment and WCSS in one formula" },
      { step: "train", text: "Move the centroids, one step at a time" },
      { step: "test", text: "Test what you learned" },
    ];
    for (const { step, text } of steps) {
      const { unmount } = render(<KMeansLab initialStep={step} />);
      expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it("shows the ScatterPlot and the K slider at 375 pixels wide", () => {
    render(<KMeansLab initialStep={"khelo" as StepId} />);

    expect(screen.getByTestId("scatter-plot")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "K" })).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Test point x" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/WCSS: 11.00 at K = 2/)).toBeInTheDocument();
  });
});
