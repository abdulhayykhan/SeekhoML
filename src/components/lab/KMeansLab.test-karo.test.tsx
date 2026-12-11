import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { KMeansLab } from "./KMeansLab";
import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStore,
} from "@/lib/progress/progress";

function savedProgress(): ProgressStore {
  const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as ProgressStore) : {};
}

function goToTestFromTrain() {
  fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
}

function goToTestFromKhelo() {
  fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Test Karo/i }));
}

describe("KMeansLab Train Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("falls from WCSS 26 to 11 in the first step and converges in the second", () => {
    render(<KMeansLab initialStep={"train" as StepId} />);

    const stepButton = screen.getByRole("button", { name: "Step" });
    fireEvent.click(stepButton);
    expect(
      screen.getByText(/Step 1 of 2, WCSS 11.00/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Centroids \(1.5, 2\), \(5.5, 6\)/),
    ).toBeInTheDocument();
    fireEvent.click(stepButton);

    expect(
      screen.getByText(/Training converged at step 2/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/The centroids stopped moving and the WCSS stays 11.00/),
    ).toBeInTheDocument();
  });

  it("has no learning rate slider, because K-Means has no gradient step", () => {
    render(<KMeansLab initialStep={"train" as StepId} />);

    expect(
      screen.queryByRole("slider", { name: "Learning rate" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/There is no learning rate to tune/),
    ).toBeInTheDocument();
  });

  it("resets the training so it can run again", () => {
    render(<KMeansLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(
      screen.getByText(/Step 0 of 2. Press Step or Play/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Step 1: centroids/),
    ).not.toBeInTheDocument();
  });
});

describe("KMeansLab Test Karo, Phase 3", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("shows the real quiz and challenges in the Test panel", () => {
    render(<KMeansLab initialStep={"test" as StepId} />);

    expect(screen.getByText("Test what you learned")).toBeInTheDocument();
    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
    expect(
      screen.getByText("What does K-Means use to group points?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Reach WCSS below 12")).toBeInTheDocument();
    expect(
      screen.getByText("Assign the test point to cluster 1"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No trained model yet. Train in the Train step/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Test point \(5.5, 6.5\) assignment: no trained model yet. Its true cluster is 1./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /WCSS by K: 107.00 at K = 1, 11.00 at K = 2, 8.17 at K = 3, 5.33 at K = 4./,
      ),
    ).toBeInTheDocument();
  });

  it("answers the first real quiz question in the Test panel", () => {
    render(<KMeansLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "K centres called centroids, one per cluster",
      }),
    );

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeInTheDocument();
  });

  it("fails the WCSS challenge with no trained model", () => {
    render(<KMeansLab initialStep={"test" as StepId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach WCSS below 12",
      }),
    );

    expect(
      screen.getByText(
        /Train at least one step in the Train step, then try again/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
    expect(savedProgress().kmeans?.challengesPassed ?? []).toEqual([]);
  });

  it("passes the WCSS challenge after one training step and saves it to progress", () => {
    render(<KMeansLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    goToTestFromTrain();

    expect(
      screen.getByText(/Current loss \(WCSS\): 11.0000 after 1 training steps/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach WCSS below 12",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().kmeans?.challengesPassed).toEqual([
      "reach-wcss-below-12",
    ]);
    expect(savedProgress().kmeans?.completedSteps).toContain("test");
  });

  it("passes the test point challenge after one training step and saves it to progress", () => {
    render(<KMeansLab initialStep={"train" as StepId} />);

    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    goToTestFromTrain();

    expect(
      screen.getByText(
        /Test point \(5.5, 6.5\) assignment: cluster 1 at K = 2. Its true cluster is 1./,
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Assign the test point to cluster 1",
      }),
    );

    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(savedProgress().kmeans?.challengesPassed).toEqual([
      "assign-test-point-to-cluster-1",
    ]);
  });

  it("fails the test point challenge at K = 1", () => {
    render(<KMeansLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    goToTestFromKhelo();

    expect(
      screen.getByText(
        /Test point \(5.5, 6.5\) assignment: no trained model yet. Its true cluster is 1./,
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Assign the test point to cluster 1",
      }),
    );

    expect(screen.getByText(/No prediction yet/)).toBeInTheDocument();
    expect(screen.queryByText("Passed")).not.toBeInTheDocument();
  });

  it("fails both challenges after training at K = 1", () => {
    render(<KMeansLab initialStep={"khelo" as StepId} />);

    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
    fireEvent.click(screen.getByRole("button", { name: "Step" }));
    goToTestFromTrain();

    expect(
      screen.getByText(/Current loss \(WCSS\): 107.0000 after 1 training steps/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Test point \(5.5, 6.5\) assignment: cluster 0 at K = 1. Its true cluster is 1./,
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Reach WCSS below 12",
      }),
    );
    expect(
      screen.getByText(/Current loss 107.0000 is above the target 12/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Assign the test point to cluster 1",
      }),
    );
    expect(
      screen.getByText(/assigned to cluster 0, but its true cluster is 1/),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Not yet/)).toHaveLength(2);
    expect(savedProgress().kmeans?.challengesPassed ?? []).toEqual([]);
  });
});
