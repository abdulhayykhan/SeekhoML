/**
 * Audit fix pass group 3 regression tests.
 *
 * B2 and B7: Train goals reflect the setup carried over from Khelo,
 * and a goal the current points make impossible says so and offers
 * a reset in Train instead of trapping the learner.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { resetLabTestState } from "@/test/lab-test-helpers";

import { PROGRESS_STORAGE_KEY, readProgress } from "@/lib/progress/progress";
import { runChallengeCheck } from "@/lib/challenges/challenge-checks";
import { parseModelContent } from "@/lib/content/model-content";
import linearJson from "../../../content/models/linear.json";
import logisticJson from "../../../content/models/logistic.json";
import knnJson from "../../../content/models/knn.json";
import decisionTreeJson from "../../../content/models/decision-tree.json";
import kmeansJson from "../../../content/models/kmeans.json";

import { DecisionTreeLab } from "./DecisionTreeLab";
import { LogisticLab } from "./LogisticLab";
import { KMeansLab } from "./KMeansLab";
import { KnnLab } from "./KnnLab";
import { LinearLab } from "./LinearLab";

beforeEach(() => {
  resetLabTestState();
});

function goToTrainFromKhelo() {
  fireEvent.click(screen.getByRole("button", { name: /Next: Samjho/i }));
  fireEvent.click(screen.getByRole("button", { name: /Next: Train Karo/i }));
}

describe("Train goal with carried Khelo state, B2 and B7", () => {
  it("Linear warns the outlier makes MSE below 0.05 impossible and resets points in Train", () => {
    render(<LinearLab initialStep="khelo" />);
    fireEvent.click(screen.getByLabelText(/Add an outlier point/i));
    goToTrainFromKhelo();
    expect(
      screen.getByText(/current 7 points, including the outlier/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /cannot be reached on the current points/i,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/8\.40/);
    fireEvent.click(
      screen.getByRole("button", { name: /Reset points to the starting set/i }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText(/current 6 points/i)).toBeInTheDocument();
  });

  it("KNN goal names the current K and test point, not K = 3", () => {
    render(<KnnLab initialStep="khelo" />);
    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "7" },
    });
    goToTrainFromKhelo();
    expect(
      screen.getByText(/current setup at K = 7/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/starting setup at K = 3/i)).not.toBeInTheDocument();
  });

  it("Decision Tree goal names the current max depth", () => {
    render(<DecisionTreeLab initialStep="khelo" />);
    fireEvent.change(screen.getByRole("slider", { name: "Max depth" }), {
      target: { value: "3" },
    });
    goToTrainFromKhelo();
    expect(
      screen.getByText(/current max depth of 3/i),
    ).toBeInTheDocument();
  });

  it("K-Means goal names the current K and warns at K = 1", () => {
    render(<KMeansLab initialStep="khelo" />);
    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "3" },
    });
    goToTrainFromKhelo();
    expect(screen.getByText(/current K = 3/i)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("K-Means warns WCSS below 12 is impossible at K = 1 and resets", () => {
    render(<KMeansLab initialStep="khelo" />);
    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "1" },
    });
    goToTrainFromKhelo();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /cannot be reached/i,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Reset points to the starting set/i }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText(/current K = 2/i)).toBeInTheDocument();
  });
});

describe("trained state survives reload, B3", () => {
  it("Linear trained loss is restored on a deep link to Test and passes the challenge", async () => {
    const first = render(<LinearLab initialStep="train" />);
    fireEvent.click(screen.getByRole("button", { name: /Jump to End/i }));
    expect(readProgress().linear?.trainedState?.loss).toBeLessThan(0.05);
    expect(readProgress().linear?.trainedState?.stepCount).toBe(100);
    first.unmount();
    render(<LinearLab initialStep="test" />);
    expect(
      await screen.findByText(/Current loss \(MSE\): 0\.0/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    );
    expect(screen.getByText(/Passed\. Current loss/)).toBeInTheDocument();
  });

  it("Logistic Khelo weight and bias are restored for the hidden challenge", async () => {
    const first = render(<LogisticLab initialStep="khelo" />);
    fireEvent.change(screen.getByRole("slider", { name: /Weight/i }), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByRole("slider", { name: /Bias/i }), {
      target: { value: "-3" },
    });
    first.unmount();
    render(<LogisticLab initialStep="test" />);
    expect(
      await screen.findByText(/Hidden dataset loss \(log loss\): 0\.1809/),
    ).toBeInTheDocument();
  });

  it("Decision Tree trained prediction and accuracy are restored", async () => {
    const first = render(<DecisionTreeLab initialStep="train" />);
    fireEvent.click(screen.getByRole("button", { name: /^Step$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Step$/i }));
    first.unmount();
    render(<DecisionTreeLab initialStep="test" />);
    expect(
      await screen.findByText(/prediction: class 1 at depth 2/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Check Classify the test point at depth 2",
      }),
    );
    expect(screen.getByText(/Passed\. The test point/)).toBeInTheDocument();
  });

  it("K-Means trained WCSS and centroids are restored", async () => {
    const first = render(<KMeansLab initialStep="train" />);
    fireEvent.click(screen.getByRole("button", { name: /^Step$/i }));
    expect(readProgress().kmeans?.trainedState?.centroids).toHaveLength(2);
    first.unmount();
    render(<KMeansLab initialStep="test" />);
    expect(
      await screen.findByText(/Current loss \(WCSS\): 11\.0000/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Check Reach WCSS below 12" }),
    );
    expect(screen.getByText(/Passed\. Current loss/)).toBeInTheDocument();
  });

  it("KNN K and test point are restored", async () => {
    const first = render(<KnnLab initialStep="khelo" />);
    fireEvent.change(screen.getByRole("slider", { name: "K" }), {
      target: { value: "7" },
    });
    first.unmount();
    render(<KnnLab initialStep="test" />);
    expect((await screen.findAllByText(/at K = 7/)).length).toBeGreaterThan(0);
  });

  it("corrupt trained state is dropped and old progress still reads", async () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        linear: {
          completedSteps: ["dekho"],
          bestQuizScore: null,
          challengesPassed: [],
          trainedState: { loss: "bad", stepCount: -3, slope: "x" },
        },
      }),
    );
    expect(readProgress().linear?.completedSteps).toEqual(["dekho"]);
    expect(readProgress().linear?.trainedState).toBeUndefined();
    render(<LinearLab initialStep="test" />);
    expect(
      await screen.findByText(/No trained loss yet/),
    ).toBeInTheDocument();
  });
});

describe("challenge setup enforcement, B6", () => {
  const challenges = [
    linearJson,
    logisticJson,
    knnJson,
    decisionTreeJson,
    kmeansJson,
  ].flatMap((json) => parseModelContent(json).challenges);
  const byId = (id: string) => {
    const challenge = challenges.find((entry) => entry.id === id);
    if (!challenge) throw new Error(`missing ${id}`);
    return challenge;
  };

  it("every model challenge states its checked values", () => {
    expect(challenges).toHaveLength(15);
    for (const challenge of challenges) {
      expect(challenge.description).toContain("Checked values:");
    }
  });

  it("KNN prediction fails at a different K or test point and passes at the stated setup", () => {
    const challenge = byId("classify-test-point-at-k3");
    const base = { loss: 0, prediction: 0, stepCount: 3 };
    expect(
      runChallengeCheck(challenge, {
        ...base,
        setup: { k: 7, testPoint: { x: 3, y: 2.5 } },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(challenge, {
        ...base,
        setup: { k: 3, testPoint: { x: 1, y: 1 } },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(challenge, {
        ...base,
        setup: { k: 3, testPoint: { x: 3, y: 2.5 } },
      }).passed,
    ).toBe(true);
  });

  it("Decision Tree fails at depth 3 or a moved test point and passes at depth 2", () => {
    const prediction = byId("classify-test-point-at-depth-2");
    const base = { loss: 0, prediction: 1, stepCount: 2 };
    expect(
      runChallengeCheck(prediction, {
        ...base,
        setup: { maxDepth: 3, testPoint: { x: 1.5, y: 4.5 } },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(prediction, {
        ...base,
        setup: { maxDepth: 2, testPoint: { x: 5, y: 5 } },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(prediction, {
        ...base,
        setup: { maxDepth: 2, testPoint: { x: 1.5, y: 4.5 } },
      }).passed,
    ).toBe(true);
    const accuracy = byId("reach-tree-held-out-accuracy-1-0");
    expect(
      runChallengeCheck(accuracy, {
        loss: 0,
        accuracy: 1,
        stepCount: 3,
        setup: { maxDepth: 3 },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(accuracy, {
        loss: 0,
        accuracy: 1,
        stepCount: 2,
        setup: { maxDepth: 2 },
      }).passed,
    ).toBe(true);
  });

  it("K-Means fails at K = 3 or a moved test point and passes at K = 2", () => {
    const wcss = byId("reach-wcss-below-12");
    expect(
      runChallengeCheck(wcss, {
        loss: 8.17,
        stepCount: 2,
        setup: { k: 3 },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(wcss, { loss: 11, stepCount: 1, setup: { k: 2 } })
        .passed,
    ).toBe(true);
    const assign = byId("assign-test-point-to-cluster-1");
    expect(
      runChallengeCheck(assign, {
        loss: 11,
        prediction: 1,
        stepCount: 1,
        setup: { k: 2, testPoint: { x: 1, y: 1 } },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(assign, {
        loss: 11,
        prediction: 1,
        stepCount: 1,
        setup: { k: 2, testPoint: { x: 5.5, y: 6.5 } },
      }).passed,
    ).toBe(true);
  });
});

describe("challenge try again and attempts, B15", () => {
  it("shows attempts, and Try again after giving up hides the solution and clears the saved give-up", async () => {
    render(<LinearLab initialStep="test" />);
    const check = await screen.findByRole("button", {
      name: "Check Reach MSE below 0.05",
    });
    fireEvent.click(check);
    expect(screen.getByText(/Attempts used: 1/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Give up on Reach MSE below 0.05" }),
    );
    expect(screen.getByTestId("challenge-solution")).toBeInTheDocument();
    expect(readProgress().linear?.challengesGivenUp).toContain(
      "reach-mse-below-0-05",
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Try again.*Reach MSE below 0.05/i }),
    );
    expect(screen.queryByTestId("challenge-solution")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check Reach MSE below 0.05" }),
    ).toBeInTheDocument();
    expect(readProgress().linear?.challengesGivenUp ?? []).not.toContain(
      "reach-mse-below-0-05",
    );
    expect(screen.getByText(/Attempts used: 1/)).toBeInTheDocument();
  });
});
