import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import decisionTreeContent from "../../content/models/decision-tree.json";
import kmeansContent from "../../content/models/kmeans.json";
import knnContent from "../../content/models/knn.json";
import linearContent from "../../content/models/linear.json";
import logisticContent from "../../content/models/logistic.json";
import { ChallengePanel } from "./ChallengePanel";
import {
  challengeSolution,
  type ChallengeLabState,
} from "@/lib/challenges/challenge-checks";
import { computeHiddenLoss } from "@/lib/challenges/hidden-dataset";
import { computeHiddenLogLoss } from "@/lib/challenges/hidden-dataset-logistic";
import {
  computeHeldOutAccuracy as treeAccuracy,
  computeTestPointPrediction as treePrediction,
  trainTreeForDepth,
} from "@/lib/challenges/held-out-decision-tree";
import {
  computeHeldOutAccuracy as knnAccuracy,
  computeTestPointPrediction as knnPrediction,
} from "@/lib/challenges/held-out-knn";
import {
  parseModelContent,
  type Challenge,
} from "@/lib/content/model-content";
import { BIAS_VARIANCE_CHALLENGE } from "@/lib/foundations/bias-variance";
import { LOSS_CURVE_CHALLENGE } from "@/lib/foundations/loss-curve";
import { OVERFITTING_CHALLENGE } from "@/lib/foundations/overfitting-underfitting";
import { TRAIN_TEST_CHALLENGE } from "@/lib/foundations/train-test-split";
import { LAB_DATASET as TREE_DATASET } from "@/lib/models/decision-tree";
import {
  LAB_DATASET as KMEANS_DATASET,
  TEST_POINT as KMEANS_TEST_POINT,
  createKmeansState,
  kmeans,
  nearestCentroidIndex,
} from "@/lib/models/kmeans";
import { LAB_DATASET as KNN_DATASET } from "@/lib/models/knn";

/**
 * Phase 5 Step 5.3: every challenge, data driven.
 *
 * One row per challenge in the five model labs and the four
 * Foundations mini-labs, 19 in total. Passing and failing live
 * states come from the proved routes: the hidden and held-out
 * helpers and the model modules where they exist, and the proved
 * loss values from the model suites for the trained-loss
 * challenges. Each row proves the checker passes and fails from
 * live state, the hint appears only after the second failed
 * attempt, and the specific solution is reachable after a pass
 * (including a seeded pass) and after giving up, but not before
 * either.
 */

function modelChallenges(content: unknown): Challenge[] {
  return parseModelContent(content).challenges;
}

const [linearMse, linearHidden, linearMseStrict] =
  modelChallenges(linearContent);
const [logisticLoss, logisticHidden, logisticLossStrict] =
  modelChallenges(logisticContent);
const [knnPredictionChallenge, knnAccuracyChallenge, knnPerfectChallenge] =
  modelChallenges(knnContent);
const [treePredictionChallenge, treeAccuracyChallenge, treePerfectChallenge] =
  modelChallenges(decisionTreeContent);
const [kmeansWcss, kmeansCluster, kmeansWcssOneStep] =
  modelChallenges(kmeansContent);

const stump = trainTreeForDepth(1, TREE_DATASET);
const depthTwoTree = trainTreeForDepth(2, TREE_DATASET);
const kmeansStart = createKmeansState({ k: 2 });
const kmeansOneStep = kmeans.trainStep(kmeansStart, KMEANS_DATASET);

interface ChallengeCase {
  lab: string;
  challenge: Challenge;
  passState: ChallengeLabState;
  failState: ChallengeLabState;
  solution: RegExp;
}

const CASES: ChallengeCase[] = [
  {
    lab: "linear",
    challenge: linearMse,
    passState: { loss: 0.0498, stepCount: 52 },
    failState: { loss: 2.5, stepCount: 3 },
    solution: /learning rate of 0\.01.*step 52/,
  },
  {
    lab: "linear",
    challenge: linearHidden,
    passState: { loss: 2.5, hiddenLoss: computeHiddenLoss(1, 1), stepCount: 0 },
    failState: { loss: 0.02, hiddenLoss: computeHiddenLoss(2, 1), stepCount: 0 },
    solution: /slope slider to 1 and the intercept slider to 1.*hidden MSE 0/,
  },
  {
    lab: "linear",
    challenge: linearMseStrict,
    passState: { loss: 0.029, stepCount: 31 },
    failState: { loss: 0.0377, stepCount: 100 },
    solution: /learning rate of 0\.05.*step 31/,
  },
  {
    lab: "logistic",
    challenge: logisticLoss,
    passState: { loss: 0.199, stepCount: 69 },
    failState: { loss: 0.5, stepCount: 3 },
    solution: /learning rate of 0\.5.*step 69/,
  },
  {
    lab: "logistic",
    challenge: logisticHidden,
    passState: {
      loss: 0.5,
      hiddenLoss: computeHiddenLogLoss(2, -3),
      stepCount: 0,
    },
    failState: {
      loss: 0.196,
      hiddenLoss: computeHiddenLogLoss(1, -3.5),
      stepCount: 0,
    },
    solution: /weight slider to 2 and the bias slider to -3.*0\.1809/,
  },
  {
    lab: "logistic",
    challenge: logisticLossStrict,
    passState: { loss: 0.149, stepCount: 64 },
    failState: { loss: 0.1684, stepCount: 100 },
    solution: /learning rate of 1.*step 64/,
  },
  {
    lab: "knn",
    challenge: knnPredictionChallenge,
    passState: {
      loss: 0,
      prediction: knnPrediction(3, KNN_DATASET),
      stepCount: 0,
      setup: { k: 3, testPoint: { x: 3, y: 2.5 } },
    },
    failState: {
      loss: 0,
      prediction: knnPrediction(1, KNN_DATASET),
      stepCount: 0,
      setup: { k: 1, testPoint: { x: 3, y: 2.5 } },
    },
    solution: /K = 3.*vote 2 to 1 for class 0/,
  },
  {
    lab: "knn",
    challenge: knnAccuracyChallenge,
    passState: { loss: 0, accuracy: knnAccuracy(3, KNN_DATASET), stepCount: 0 },
    failState: { loss: 0, accuracy: knnAccuracy(1, KNN_DATASET), stepCount: 0 },
    solution: /K = 3.*accuracy is 1\.0.*K = 1.*0\.875/,
  },
  {
    lab: "knn",
    challenge: knnPerfectChallenge,
    passState: { loss: 0, accuracy: knnAccuracy(3, KNN_DATASET), stepCount: 0 },
    failState: { loss: 0, accuracy: knnAccuracy(1, KNN_DATASET), stepCount: 0 },
    solution: /K = 3.*0\.875/,
  },
  {
    lab: "decision-tree",
    challenge: treePredictionChallenge,
    passState: { loss: 0, prediction: treePrediction(depthTwoTree), stepCount: 2, setup: { maxDepth: 2, testPoint: { x: 1.5, y: 4.5 } } },
    failState: { loss: 0.1667, prediction: treePrediction(stump), stepCount: 1, setup: { maxDepth: 2, testPoint: { x: 1.5, y: 4.5 } } },
    solution: /stump predicts class 0.*depth 2 the tree predicts class 1/,
  },
  {
    lab: "decision-tree",
    challenge: treeAccuracyChallenge,
    passState: { loss: 0, accuracy: treeAccuracy(depthTwoTree), stepCount: 2, setup: { maxDepth: 2 } },
    failState: { loss: 0.1667, accuracy: treeAccuracy(stump), stepCount: 1, setup: { maxDepth: 2 } },
    solution: /depth 2 tree gets 1\.0/,
  },
  {
    lab: "decision-tree",
    challenge: treePerfectChallenge,
    passState: { loss: 0, accuracy: treeAccuracy(depthTwoTree), stepCount: 2, setup: { maxDepth: 2 } },
    failState: { loss: 0.1667, accuracy: treeAccuracy(stump), stepCount: 1, setup: { maxDepth: 2 } },
    solution: /depth 2.*0\.75/,
  },
  {
    lab: "kmeans",
    challenge: kmeansWcss,
    passState: { loss: kmeansOneStep.loss, stepCount: 1, setup: { k: 2 } },
    failState: { loss: kmeans.loss(kmeansStart, KMEANS_DATASET), stepCount: 0, setup: { k: 2 } },
    solution: /26 to 11/,
  },
  {
    lab: "kmeans",
    challenge: kmeansCluster,
    passState: {
      loss: kmeansOneStep.loss,
      prediction: nearestCentroidIndex(
        kmeansOneStep.state.parameters.centroids,
        [KMEANS_TEST_POINT.x, KMEANS_TEST_POINT.y],
      ),
      stepCount: 1,
      setup: { k: 2, testPoint: { x: 5.5, y: 6.5 } },
    },
    failState: { loss: 107, prediction: 0, stepCount: 1, setup: { k: 1, testPoint: { x: 5.5, y: 6.5 } } },
    solution: /\(5\.5, 6\.5\).*cluster 0/,
  },
  {
    lab: "kmeans",
    challenge: kmeansWcssOneStep,
    passState: { loss: kmeansOneStep.loss, stepCount: 1, setup: { k: 2 } },
    failState: { loss: kmeansOneStep.loss, stepCount: 2, setup: { k: 2 } },
    solution: /exactly one step.*26 to 11/,
  },
  {
    lab: "train-test-split",
    challenge: TRAIN_TEST_CHALLENGE,
    passState: { loss: 0, value: 0.2, stepCount: 0 },
    failState: { loss: 0, value: 0.25, stepCount: 0 },
    solution: /Test share slider.*80\/20 split, while 30 percent/,
  },
  {
    lab: "overfitting-underfitting",
    challenge: OVERFITTING_CHALLENGE,
    passState: { loss: 0.0179, value: 2, stepCount: 0 },
    failState: { loss: 3.5648, value: 1, stepCount: 0 },
    solution: /degree slider.*2.*0\.0179/,
  },
  {
    lab: "bias-variance",
    challenge: BIAS_VARIANCE_CHALLENGE,
    passState: { loss: 6.3333, value: 3, stepCount: 0 },
    failState: { loss: 7.05, value: 1, stepCount: 0 },
    solution: /Flexibility slider.*3.*6\.3333/,
  },
  {
    lab: "loss-curve",
    challenge: LOSS_CURVE_CHALLENGE,
    passState: { loss: 0.5, value: 5, stepCount: 0 },
    failState: { loss: 2, value: 10, stepCount: 0 },
    solution: /Epoch slider to 5.*0\.5000/,
  },
];

function renderCase(
  challengeCase: ChallengeCase,
  labState: ChallengeLabState,
  passedChallengeIds: string[] = [],
) {
  const handlers = {
    onChallengeComplete: vi.fn(),
    onAttempt: vi.fn(),
  };
  render(
    <ChallengePanel
      challenges={[challengeCase.challenge]}
      labState={labState}
      passedChallengeIds={passedChallengeIds}
      {...handlers}
    />,
  );
  return handlers;
}

describe("every challenge, Phase 5 Step 5.3", () => {
  it("covers all 15 model challenges and 4 foundations challenges", () => {
    expect(CASES).toHaveLength(19);
    expect(new Set(CASES.map((row) => row.lab)).size).toBe(9);
  });

  it("gives every challenge a distinct, specific solution", () => {
    const solutions = CASES.map((row) => challengeSolution(row.challenge));
    expect(new Set(solutions).size).toBe(CASES.length);
    for (const [index, row] of CASES.entries()) {
      expect(solutions[index], `${row.lab} ${row.challenge.id}`).toMatch(
        row.solution,
      );
      expect(solutions[index].length).toBeGreaterThan(80);
    }
  });

  it.each(CASES)(
    "$lab $challenge.id: fail, hint timing, give up, pass, seeded pass",
    (row) => {
      const { challenge } = row;
      const checkName = `Check ${challenge.title}`;
      const viewName = `View solution for ${challenge.title}`;

      // Failing live state: no solution before pass or give up, hint
      // only after the second failed attempt, then give up reveals
      // the specific solution.
      const failing = renderCase(row, row.failState);
      expect(screen.getByText("0 of 1 challenge passed")).toBeInTheDocument();
      expect(screen.queryByText("Solution")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: viewName }),
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: checkName }));
      expect(screen.queryByText("Passed")).not.toBeInTheDocument();
      expect(screen.queryByText(challenge.hint)).not.toBeInTheDocument();
      expect(screen.queryByText("Solution")).not.toBeInTheDocument();
      expect(failing.onAttempt).toHaveBeenLastCalledWith(
        challenge.id,
        false,
        expect.any(String),
      );
      expect(failing.onChallengeComplete).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: checkName }));
      expect(screen.getByText(challenge.hint)).toBeInTheDocument();
      expect(screen.queryByText("Solution")).not.toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", { name: `Give up on ${challenge.title}` }),
      );
      expect(screen.getByText("Solution")).toBeInTheDocument();
      expect(screen.getByText(row.solution)).toBeInTheDocument();
      expect(screen.getByText("0 of 1 challenge passed")).toBeInTheDocument();
      cleanup();

      // Passing live state: solution stays hidden until asked for,
      // toggling it never re-reports the pass.
      const passing = renderCase(row, row.passState);
      fireEvent.click(screen.getByRole("button", { name: checkName }));
      expect(screen.getByText("Passed")).toBeInTheDocument();
      expect(screen.getByText("1 of 1 challenge passed")).toBeInTheDocument();
      expect(screen.queryByText("Solution")).not.toBeInTheDocument();
      expect(passing.onChallengeComplete).toHaveBeenCalledTimes(1);
      expect(passing.onChallengeComplete).toHaveBeenCalledWith(
        challenge.id,
        true,
      );

      fireEvent.click(screen.getByRole("button", { name: viewName }));
      expect(screen.getByText("Solution")).toBeInTheDocument();
      expect(screen.getByText(row.solution)).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", {
          name: `Hide solution for ${challenge.title}`,
        }),
      );
      expect(screen.queryByText("Solution")).not.toBeInTheDocument();
      expect(passing.onChallengeComplete).toHaveBeenCalledTimes(1);
      cleanup();

      // Seeded pass from saved progress: solution is reachable and
      // nothing is reported again.
      const seeded = renderCase(row, row.failState, [challenge.id]);
      expect(screen.getByText("Passed")).toBeInTheDocument();
      expect(screen.getByText("1 of 1 challenge passed")).toBeInTheDocument();
      expect(screen.queryByText("Solution")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: viewName }));
      expect(screen.getByText("Solution")).toBeInTheDocument();
      expect(screen.getByText(row.solution)).toBeInTheDocument();
      expect(seeded.onChallengeComplete).not.toHaveBeenCalled();
      expect(seeded.onAttempt).not.toHaveBeenCalled();
      cleanup();
    },
  );

  it("summarises the passed count across a model lab panel", () => {
    render(
      <ChallengePanel
        challenges={modelChallenges(linearContent)}
        labState={{ loss: 2.5, stepCount: 3 }}
        passedChallengeIds={[linearMse.id, linearHidden.id]}
      />,
    );
    expect(screen.getByText("2 of 3 challenges passed")).toBeInTheDocument();
    expect(screen.getAllByText("Passed")).toHaveLength(2);
  });
});
