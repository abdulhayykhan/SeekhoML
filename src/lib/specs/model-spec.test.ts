import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import linearContent from "../../../content/models/linear.json";
import logisticContent from "../../../content/models/logistic.json";
import knnContent from "../../../content/models/knn.json";
import kmeansContent from "../../../content/models/kmeans.json";
import decisionTreeContent from "../../../content/models/decision-tree.json";
import { HIDDEN_DATASET } from "../challenges/hidden-dataset";
import {
  HIDDEN_DATASET as LOGISTIC_HIDDEN_DATASET,
  computeHiddenLogLoss,
} from "../challenges/hidden-dataset-logistic";
import { parseModelContent } from "../content/model-content";
import {
  createLinearRegressionState,
  linearRegression,
} from "../models/linear";
import {
  createLogisticRegressionState,
  logisticRegression,
} from "../models/logistic";
import {
  HELD_OUT_DATASET,
  computeHeldOutAccuracy,
  computeTestPointPrediction,
} from "../challenges/held-out-knn";
import {
  LAB_DATASET as KNN_LAB_DATASET,
  createKnnState,
  euclideanDistance,
  knn,
  sortedNeighbours,
} from "../models/knn";
import {
  HELD_OUT_DATASET as TREE_HELD_OUT_DATASET,
  computeHeldOutAccuracy as computeTreeHeldOutAccuracy,
  computeTestPointPrediction as computeTreeTestPointPrediction,
  trainTreeForDepth,
} from "../challenges/held-out-decision-tree";
import {
  LAB_DATASET as KMEANS_LAB_DATASET,
  TEST_POINT as KMEANS_TEST_POINT,
  createKmeansState,
  euclideanDistance as kmeansDistance,
  kmeans,
  trainToConvergence,
} from "../models/kmeans";
import {
  LAB_DATASET as TREE_LAB_DATASET,
  bestSplit,
  candidateSplits,
  createDecisionTreeState,
  decisionTree,
  entropy,
  giniImpurity,
} from "../models/decision-tree";
import type { Dataset } from "../models/types";
import {
  SPEC_SECTIONS,
  parseModelSpec,
  validateModelSpecText,
  validateSpecAgainstContent,
} from "./model-spec";

const specsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../content/specs",
);

function readSpec(name: string): string {
  return readFileSync(path.join(specsDir, name), "utf8");
}

function removeSection(markdown: string, section: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line === `## ${section}`);
  expect(start).toBeGreaterThanOrEqual(0);
  let end = lines.findIndex(
    (line, index) => index > start && line.startsWith("## "),
  );
  if (end === -1) {
    end = lines.length;
  }
  return [...lines.slice(0, start), ...lines.slice(end)].join("\n");
}

// A perfect line, y = 2x + 1, so the correct answers are known exactly.
const PERFECT_LINE: Dataset = [
  { x: [0], y: 1 },
  { x: [1], y: 3 },
  { x: [2], y: 5 },
  { x: [3], y: 7 },
];

// The eight points of the Logistic Regression lab: class 0 for x
// below 4, class 1 for x from 4 on.
const LAB_POINTS_LOGISTIC: Dataset = [
  { x: [0], y: 0 },
  { x: [1], y: 0 },
  { x: [2], y: 0 },
  { x: [3], y: 0 },
  { x: [4], y: 1 },
  { x: [5], y: 1 },
  { x: [6], y: 1 },
  { x: [7], y: 1 },
];

describe("spec sheet template", () => {
  it("has every required section, in order, with guidance on what belongs in it", () => {
    const template = readSpec("TEMPLATE.md");
    expect(SPEC_SECTIONS).toEqual([
      "Overview",
      "Dekho stages",
      "Khelo controls",
      "Formula",
      "Train controls",
      "Quiz topics",
      "Challenges",
    ]);
    expect(validateModelSpecText(template)).toEqual([]);
    for (const section of SPEC_SECTIONS) {
      expect(template).toContain(`## ${section}`);
      expect(template).toContain("What belongs here");
    }
  });

  it("is a fill-in form, not a finished spec for a real model", () => {
    const template = readSpec("TEMPLATE.md");
    expect(() => parseModelSpec(template)).toThrow("unknown model id");
  });
});

describe("linear regression spec", () => {
  it("parses with no errors and names the model", () => {
    const spec = parseModelSpec(readSpec("linear.md"));
    expect(spec.modelId).toBe("linear");
    expect(spec.title).toBe("Linear Regression");
    expect(spec.tagline).toBe("Fit one straight line through the points.");
    expect(Object.keys(spec.sections)).toEqual(SPEC_SECTIONS);
  });

  it("matches the linear content file on every section", () => {
    const content = parseModelContent(linearContent);
    const spec = parseModelSpec(readSpec("linear.md"));
    expect(validateSpecAgainstContent(spec, content)).toEqual([]);
    expect(spec.dekhoStages.map((stage) => stage.title)).toEqual(
      content.dekho.stages.map((stage) => stage.title),
    );
    expect(spec.dekhoStages.map((stage) => stage.durationSeconds)).toEqual(
      content.dekho.stages.map((stage) => stage.durationSeconds),
    );
    expect(spec.kheloControls.map((control) => control.id)).toEqual(
      content.khelo.controls.map((control) => control.id),
    );
    expect(spec.formulaPlain).toBe(content.samjho.formula.plain);
    expect(spec.lossFormulaPlain).toBe(content.samjho.lossFormula.plain);
    expect(spec.defaultLearningRate).toBe(
      content.train.defaultLearningRate,
    );
    expect(
      spec.quiz.map((item) => item.topic),
    ).toEqual(content.quiz.map((item) => item.topic));
    expect(
      spec.quiz.map((item) => item.correctAnswer),
    ).toEqual(
      content.quiz.map(
        (item) => item.options[item.correctOptionIndex],
      ),
    );
    expect(spec.challenges.map((item) => item.id)).toEqual(
      content.challenges.map((item) => item.id),
    );
    expect(spec.challenges.map((item) => item.target)).toEqual(
      content.challenges.map((item) => item.target),
    );
  });

  it("states the worked numbers the model module itself computes", () => {
    const markdown = readSpec("linear.md");
    const state = createLinearRegressionState({ slope: 2, intercept: 1 });
    expect(linearRegression.predict(state, [3])).toBe(7);
    expect(markdown).toContain("y = 7");
    const unitState = createLinearRegressionState({ slope: 1, intercept: 0 });
    const point = { x: [2], y: 5 };
    const error = (point.y ?? 0) - linearRegression.predict(unitState, point.x);
    expect(error * error).toBe(9);
    expect(markdown).toContain("squared error is 9");
    expect(linearRegression.loss(state, PERFECT_LINE)).toBe(0);
    expect(markdown).toContain("MSE is 0");

    const start = createLinearRegressionState({ slope: 0, intercept: 0 });
    const result = linearRegression.trainStep(start, PERFECT_LINE, {
      learningRate: 0.01,
    });
    expect(result.previousLoss).toBeCloseTo(21, 10);
    expect(result.gradients?.slope).toBeCloseTo(-17, 10);
    expect(result.gradients?.intercept).toBeCloseTo(-8, 10);
    expect(result.state.parameters.slope).toBeCloseTo(0.17, 10);
    expect(result.state.parameters.intercept).toBeCloseTo(0.08, 10);
    expect(result.loss).toBeCloseTo(17.61835, 4);
    expect(markdown).toContain("m = 0.17");
    expect(markdown).toContain("c = 0.08");
    expect(markdown).toContain("17.61835");
  });

  it("defines the hidden dataset and shows it is fittable in 50 steps", () => {
    const markdown = readSpec("linear.md");
    // The hidden dataset is defined in the spec, not in the content file,
    // so the learner never sees the points in the lab UI.
    expect(markdown).toContain("(0, 1), (1, 2), (2, 3), (3, 4)");
    expect(markdown).toContain("y = x + 1");
    // The dataset in code is the same dataset the spec defines, so
    // the spec and the lab can never drift apart.
    const hiddenDataset: Dataset = HIDDEN_DATASET;
    const perfect = createLinearRegressionState({ slope: 1, intercept: 1 });
    expect(linearRegression.loss(perfect, hiddenDataset)).toBe(0);
    let state = createLinearRegressionState({ slope: 0, intercept: 0 });
    let steps = 0;
    let loss = linearRegression.loss(state, hiddenDataset);
    while (loss >= 0.05 && steps < 50) {
      const result = linearRegression.trainStep(state, hiddenDataset, {
        learningRate: 0.01,
      });
      state = result.state;
      loss = result.loss;
      steps += 1;
    }
    expect(steps).toBe(40);
    expect(loss).toBeLessThan(0.05);
    expect(markdown).toContain("40 steps");
  });

  it("warns that a learning rate of 1 diverges on the same data", () => {
    const markdown = readSpec("linear.md");
    const start = createLinearRegressionState({ slope: 0, intercept: 0 });
    const result = linearRegression.trainStep(start, PERFECT_LINE, {
      learningRate: 1,
    });
    expect(result.gradients?.slope).toBeCloseTo(-17, 10);
    expect(result.gradients?.intercept).toBeCloseTo(-8, 10);
    expect(result.state.parameters.slope).toBeCloseTo(17, 10);
    expect(result.state.parameters.intercept).toBeCloseTo(8, 10);
    expect(result.loss).toBeCloseTo(1151.5, 4);
    expect(markdown).toContain("1151.5");
  });
});

describe("logistic regression spec", () => {
  it("parses with no errors and names the model", () => {
    const spec = parseModelSpec(readSpec("logistic.md"));
    expect(spec.modelId).toBe("logistic");
    expect(spec.title).toBe("Logistic Regression");
    expect(spec.tagline).toBe("Draw a boundary that separates two classes.");
    expect(Object.keys(spec.sections)).toEqual(SPEC_SECTIONS);
  });

  it("matches the logistic content file on every section", () => {
    const content = parseModelContent(logisticContent);
    const spec = parseModelSpec(readSpec("logistic.md"));
    expect(validateSpecAgainstContent(spec, content)).toEqual([]);
    expect(spec.dekhoStages.map((stage) => stage.title)).toEqual(
      content.dekho.stages.map((stage) => stage.title),
    );
    expect(spec.dekhoStages.map((stage) => stage.durationSeconds)).toEqual(
      content.dekho.stages.map((stage) => stage.durationSeconds),
    );
    expect(spec.kheloControls.map((control) => control.id)).toEqual(
      content.khelo.controls.map((control) => control.id),
    );
    expect(spec.formulaPlain).toBe(content.samjho.formula.plain);
    expect(spec.lossFormulaPlain).toBe(content.samjho.lossFormula.plain);
    expect(spec.defaultLearningRate).toBe(
      content.train.defaultLearningRate,
    );
    expect(
      spec.quiz.map((item) => item.topic),
    ).toEqual(content.quiz.map((item) => item.topic));
    expect(
      spec.quiz.map((item) => item.correctAnswer),
    ).toEqual(
      content.quiz.map(
        (item) => item.options[item.correctOptionIndex],
      ),
    );
    expect(spec.challenges.map((item) => item.id)).toEqual(
      content.challenges.map((item) => item.id),
    );
    expect(spec.challenges.map((item) => item.target)).toEqual(
      content.challenges.map((item) => item.target),
    );
  });

  it("states the worked numbers the model module itself computes", () => {
    const markdown = readSpec("logistic.md");
    const state = createLogisticRegressionState({ weight: 1, bias: -3.5 });
    expect(logisticRegression.predict(state, [4])).toBeCloseTo(0.6225, 4);
    expect(markdown).toContain("p = 0.62");
    expect(logisticRegression.loss(state, LAB_POINTS_LOGISTIC)).toBeCloseTo(
      0.196,
      3,
    );
    expect(-Math.log(0.5)).toBeCloseTo(0.69, 2);
    expect(markdown).toContain("log loss is -log(0.5) = 0.69");

    const start = createLogisticRegressionState({ weight: 0, bias: 0 });
    const result = logisticRegression.trainStep(start, LAB_POINTS_LOGISTIC, {
      learningRate: 0.5,
    });
    expect(result.previousLoss).toBeCloseTo(0.69315, 4);
    expect(result.gradients?.weight).toBeCloseTo(-1, 10);
    expect(result.gradients?.bias).toBeCloseTo(0, 10);
    expect(result.state.parameters.weight).toBeCloseTo(0.5, 10);
    expect(result.state.parameters.bias).toBeCloseTo(0, 10);
    expect(result.loss).toBeCloseTo(0.62076, 4);
    expect(markdown).toContain("w = 0.5");
    expect(markdown).toContain("b = 0");
    expect(markdown).toContain("0.62076");
  });

  it("defines the hidden dataset and shows it is fittable in 50 steps", () => {
    const markdown = readSpec("logistic.md");
    // The hidden dataset is defined in the spec, not in the content file,
    // so the learner never sees the points in the lab UI.
    expect(markdown).toContain("(0, 0), (1, 0), (2, 1), (3, 1)");
    expect(markdown).toContain("between 1 and 2");
    // The dataset in code is the same dataset the spec defines, so
    // the spec and the lab can never drift apart.
    const hiddenDataset: Dataset = LOGISTIC_HIDDEN_DATASET;
    expect(computeHiddenLogLoss(2, -3)).toBeCloseTo(0.1809, 4);
    expect(computeHiddenLogLoss(1, -3.5)).toBeCloseTo(0.696, 3);
    let state = createLogisticRegressionState({ weight: 0, bias: 0 });
    let steps = 0;
    let loss = logisticRegression.loss(state, hiddenDataset);
    while (loss >= 0.2 && steps < 50) {
      const result = logisticRegression.trainStep(state, hiddenDataset, {
        learningRate: 1,
      });
      state = result.state;
      loss = result.loss;
      steps += 1;
    }
    expect(steps).toBe(27);
    expect(loss).toBeLessThan(0.2);
    expect(markdown).toContain("27 steps");
  });

  it("warns that a learning rate of 2 diverges on the same data", () => {
    const markdown = readSpec("logistic.md");
    const start = createLogisticRegressionState({ weight: 0, bias: 0 });
    const result = logisticRegression.trainStep(start, LAB_POINTS_LOGISTIC, {
      learningRate: 2,
    });
    expect(result.gradients?.weight).toBeCloseTo(-1, 10);
    expect(result.gradients?.bias).toBeCloseTo(0, 10);
    expect(result.state.parameters.weight).toBeCloseTo(2, 10);
    expect(result.state.parameters.bias).toBeCloseTo(0, 10);
    expect(result.loss).toBeCloseTo(1.6051, 4);
    expect(markdown).toContain("1.6051");
  });
});

describe("knn spec", () => {
  it("parses with no errors and names the model", () => {
    const spec = parseModelSpec(readSpec("knn.md"));
    expect(spec.modelId).toBe("knn");
    expect(spec.title).toBe("K-Nearest Neighbours");
    expect(spec.tagline).toBe("Let the nearest points vote on the answer.");
    expect(Object.keys(spec.sections)).toEqual(SPEC_SECTIONS);
    expect(spec.dekhoStages).toHaveLength(4);
    expect(spec.kheloControls.map((control) => control.id)).toEqual([
      "k",
      "test-x",
      "test-y",
      "new-point-class",
      "add-point",
    ]);
    expect(spec.trainMethod).toBe("distance-voting");
    expect(spec.trainLossName).toBe("Classification error");
    expect(spec.defaultLearningRate).toBe(1);
    expect(spec.quiz).toHaveLength(6);
    expect(spec.challenges.map((item) => item.id)).toEqual([
      "classify-test-point-at-k3",
      "reach-accuracy-above-0-90",
    ]);
    expect(spec.challenges.map((item) => item.check)).toEqual([
      "checkPredictionCorrect",
      "checkAccuracyAboveTarget",
    ]);
  });

  it("matches the knn content file on every section", () => {
    const content = parseModelContent(knnContent);
    const spec = parseModelSpec(readSpec("knn.md"));
    expect(validateSpecAgainstContent(spec, content)).toEqual([]);
    expect(spec.dekhoStages.map((stage) => stage.title)).toEqual(
      content.dekho.stages.map((stage) => stage.title),
    );
    expect(spec.dekhoStages.map((stage) => stage.durationSeconds)).toEqual(
      content.dekho.stages.map((stage) => stage.durationSeconds),
    );
    expect(spec.kheloControls.map((control) => control.id)).toEqual(
      content.khelo.controls.map((control) => control.id),
    );
    expect(spec.formulaPlain).toBe(content.samjho.formula.plain);
    expect(spec.lossFormulaPlain).toBe(content.samjho.lossFormula.plain);
    expect(spec.defaultLearningRate).toBe(
      content.train.defaultLearningRate,
    );
    expect(spec.quiz.map((item) => item.topic)).toEqual(
      content.quiz.map((item) => item.topic),
    );
    expect(spec.quiz.map((item) => item.correctAnswer)).toEqual(
      content.quiz.map(
        (item) => item.options[item.correctOptionIndex],
      ),
    );
    expect(spec.challenges.map((item) => item.id)).toEqual(
      content.challenges.map((item) => item.id),
    );
    expect(spec.challenges.map((item) => item.target)).toEqual(
      content.challenges.map((item) => item.target),
    );
  });

  it("states the worked numbers the model module itself computes", () => {
    const markdown = readSpec("knn.md");
    expect(euclideanDistance([3, 2.5], [3, 3])).toBeCloseTo(0.5, 10);
    expect(markdown).toContain("distance 0.50");
    const neighbours = sortedNeighbours(
      createKnnState({ k: 3, trainingData: KNN_LAB_DATASET }).parameters,
      [3, 2.5],
    );
    expect(neighbours[0].distance).toBeCloseTo(0.5, 10);
    expect(neighbours[1].distance).toBeCloseTo(1.118, 3);
    expect(neighbours[2].distance).toBeCloseTo(1.5, 10);
    expect(markdown).toContain("1.118");
    expect(markdown).toContain("2 to 1 for class 0");
    expect(knn.predict(createKnnState({ k: 1, trainingData: KNN_LAB_DATASET }), [3, 2.5])).toBe(1);
    expect(knn.predict(createKnnState({ k: 3, trainingData: KNN_LAB_DATASET }), [3, 2.5])).toBe(0);
    expect(knn.loss(createKnnState({ k: 3, trainingData: KNN_LAB_DATASET }), KNN_LAB_DATASET)).toBe(0);
    expect(knn.loss(createKnnState({ k: 5, trainingData: KNN_LAB_DATASET }), KNN_LAB_DATASET)).toBeCloseTo(0.1, 10);
    expect(markdown).toContain("0.10");
    expect(markdown).toContain("7 / 8 = 0.875");
  });

  it("defines the held-out dataset and shows K = 3 reaches accuracy 0.90", () => {
    const markdown = readSpec("knn.md");
    expect(markdown).toContain("(1.5, 1.5, 0)");
    expect(markdown).toContain("(3, 2.5, 0)");
    expect(computeHeldOutAccuracy(1, KNN_LAB_DATASET)).toBeCloseTo(0.875, 10);
    expect(computeHeldOutAccuracy(3, KNN_LAB_DATASET)).toBe(1);
    expect(computeHeldOutAccuracy(3, KNN_LAB_DATASET)).toBeGreaterThanOrEqual(0.9);
    expect(computeTestPointPrediction(1, KNN_LAB_DATASET)).toBe(1);
    expect(computeTestPointPrediction(3, KNN_LAB_DATASET)).toBe(0);
    expect(markdown).toContain("0.875 at K = 1");
    expect(markdown).toContain("1.0 at K = 3");
    expect(HELD_OUT_DATASET).toHaveLength(8);
  });

  it("shows a larger K over-smooths the lone class 1 point", () => {
    const markdown = readSpec("knn.md");
    const state5 = createKnnState({ k: 5, trainingData: KNN_LAB_DATASET });
    expect(knn.predict(state5, [3, 3])).toBe(0);
    const state3 = createKnnState({ k: 3, trainingData: KNN_LAB_DATASET });
    expect(knn.predict(state3, [3, 3])).toBe(1);
    expect(markdown).toContain("rises from 0.00 to 0.10");
  });
});

describe("decision tree spec", () => {
  it("parses with no errors and names the model", () => {
    const spec = parseModelSpec(readSpec("decision-tree.md"));
    expect(spec.modelId).toBe("decision-tree");
    expect(spec.title).toBe("Decision Tree");
    expect(spec.tagline).toBe(
      "Split the data with a short series of yes or no questions.",
    );
    expect(Object.keys(spec.sections)).toEqual(SPEC_SECTIONS);
    expect(spec.dekhoStages).toHaveLength(4);
    expect(spec.kheloControls.map((control) => control.id)).toEqual([
      "feature",
      "threshold",
      "max-depth",
      "test-x",
      "test-y",
      "new-point-class",
      "add-point",
    ]);
    expect(spec.trainMethod).toBe("greedy-splitting");
    expect(spec.trainLossName).toBe("Classification error");
    expect(spec.defaultLearningRate).toBe(1);
    expect(spec.quiz).toHaveLength(6);
    expect(spec.challenges.map((item) => item.id)).toEqual([
      "classify-test-point-at-depth-2",
      "reach-tree-accuracy-above-0-90",
    ]);
    expect(spec.challenges.map((item) => item.check)).toEqual([
      "checkPredictionCorrect",
      "checkAccuracyAboveTarget",
    ]);
  });

  it("states the worked numbers the model module itself computes", () => {
    const markdown = readSpec("decision-tree.md");
    expect(entropy([4, 8])).toBeCloseTo(0.9183, 4);
    expect(giniImpurity([4, 8])).toBeCloseTo(0.4444, 4);
    expect(entropy([4, 2])).toBeCloseTo(0.9183, 4);
    expect(markdown).toContain("0.9183");
    expect(markdown).toContain("0.4444");
    const splits = candidateSplits(TREE_LAB_DATASET);
    expect(splits[0].feature).toBe(0);
    expect(splits[0].threshold).toBe(3);
    expect(splits[0].informationGain).toBeCloseTo(0.4591, 4);
    const worse = splits.find(
      (split) => split.feature === 1 && split.threshold === 3,
    );
    expect(worse?.informationGain).toBeCloseTo(0.2516, 4);
    expect(bestSplit(TREE_LAB_DATASET)?.informationGain).toBeCloseTo(
      0.4591,
      4,
    );
    expect(markdown).toContain("0.4591");
    expect(markdown).toContain("0.2516");
    // First step: error falls from 0.6667 to 0.1667, second to 0.
    const state = createDecisionTreeState({ maxDepth: 2 });
    const first = decisionTree.trainStep(state, TREE_LAB_DATASET);
    expect(first.previousLoss).toBeCloseTo(0.6667, 4);
    expect(first.loss).toBeCloseTo(0.1667, 4);
    const second = decisionTree.trainStep(first.state, TREE_LAB_DATASET);
    expect(second.loss).toBe(0);
    expect(markdown).toContain("0.6667");
    expect(markdown).toContain("0.1667");
    expect(markdown).toContain("2 / 12 = 0.1667");
  });

  it("defines the held-out dataset and shows depth 2 reaches accuracy 0.90", () => {
    const markdown = readSpec("decision-tree.md");
    expect(markdown).toContain("(1.5, 1.5, 0)");
    expect(markdown).toContain("(1.5, 4.5, 1)");
    expect(markdown).toContain("(4.5, 4.5, 1)");
    expect(computeTreeHeldOutAccuracy(trainTreeForDepth(1, TREE_LAB_DATASET))).toBeCloseTo(0.75, 10);
    expect(computeTreeHeldOutAccuracy(trainTreeForDepth(2, TREE_LAB_DATASET))).toBe(1);
    expect(computeTreeHeldOutAccuracy(trainTreeForDepth(2, TREE_LAB_DATASET))).toBeGreaterThanOrEqual(0.9);
    expect(computeTreeTestPointPrediction(trainTreeForDepth(1, TREE_LAB_DATASET))).toBe(0);
    expect(computeTreeTestPointPrediction(trainTreeForDepth(2, TREE_LAB_DATASET))).toBe(1);
    expect(markdown).toContain("0.75 at depth 1");
    expect(markdown).toContain("1.0 at depth 2");
    expect(TREE_HELD_OUT_DATASET).toHaveLength(8);
  });

  it("shows a stump is too shallow and a deeper tree adds nothing", () => {
    const markdown = readSpec("decision-tree.md");
    const stump = trainTreeForDepth(1, TREE_LAB_DATASET);
    expect(decisionTree.loss(stump, TREE_LAB_DATASET)).toBeCloseTo(0.1667, 4);
    const deep = trainTreeForDepth(3, TREE_LAB_DATASET);
    expect(decisionTree.loss(deep, TREE_LAB_DATASET)).toBe(0);
    expect(markdown).toContain("adds no split");
  });
});

describe("decision tree spec cross-check", () => {
  it("matches the decision tree content file on every section", () => {
    const content = parseModelContent(decisionTreeContent);
    const spec = parseModelSpec(readSpec("decision-tree.md"));
    expect(validateSpecAgainstContent(spec, content)).toEqual([]);
    expect(spec.dekhoStages.map((stage) => stage.title)).toEqual(
      content.dekho.stages.map((stage) => stage.title),
    );
    expect(spec.dekhoStages.map((stage) => stage.durationSeconds)).toEqual(
      content.dekho.stages.map((stage) => stage.durationSeconds),
    );
    expect(spec.kheloControls.map((control) => control.id)).toEqual(
      content.khelo.controls.map((control) => control.id),
    );
    expect(spec.formulaPlain).toBe(content.samjho.formula.plain);
    expect(spec.lossFormulaPlain).toBe(content.samjho.lossFormula.plain);
    expect(spec.defaultLearningRate).toBe(
      content.train.defaultLearningRate,
    );
    expect(spec.quiz.map((item) => item.topic)).toEqual(
      content.quiz.map((item) => item.topic),
    );
    expect(spec.quiz.map((item) => item.correctAnswer)).toEqual(
      content.quiz.map(
        (item) => item.options[item.correctOptionIndex],
      ),
    );
    expect(spec.challenges.map((item) => item.id)).toEqual(
      content.challenges.map((item) => item.id),
    );
    expect(spec.challenges.map((item) => item.target)).toEqual(
      content.challenges.map((item) => item.target),
    );
  });
});

describe("kmeans spec", () => {
  it("parses with no errors and names the model", () => {
    const spec = parseModelSpec(readSpec("kmeans.md"));
    expect(spec.modelId).toBe("kmeans");
    expect(spec.title).toBe("K-Means");
    expect(spec.tagline).toBe("Group points around shared centres.");
    expect(Object.keys(spec.sections)).toEqual(SPEC_SECTIONS);
    expect(spec.dekhoStages).toHaveLength(4);
    expect(spec.kheloControls.map((control) => control.id)).toEqual([
      "k",
      "test-x",
      "test-y",
      "add-point",
    ]);
    expect(spec.trainMethod).toBe("lloyds-iterations");
    expect(spec.trainLossName).toBe("WCSS");
    expect(spec.defaultLearningRate).toBe(1);
    expect(spec.quiz).toHaveLength(6);
    expect(spec.challenges.map((item) => item.id)).toEqual([
      "reach-wcss-below-12",
      "assign-test-point-to-cluster-1",
    ]);
    expect(spec.challenges.map((item) => item.check)).toEqual([
      "checkLossBelowTarget",
      "checkPredictionCorrect",
    ]);
  });

  it("matches the kmeans content file on every section", () => {
    const content = parseModelContent(kmeansContent);
    const spec = parseModelSpec(readSpec("kmeans.md"));
    expect(validateSpecAgainstContent(spec, content)).toEqual([]);
    expect(spec.dekhoStages.map((stage) => stage.title)).toEqual(
      content.dekho.stages.map((stage) => stage.title),
    );
    expect(spec.dekhoStages.map((stage) => stage.durationSeconds)).toEqual(
      content.dekho.stages.map((stage) => stage.durationSeconds),
    );
    expect(spec.kheloControls.map((control) => control.id)).toEqual(
      content.khelo.controls.map((control) => control.id),
    );
    expect(spec.formulaPlain).toBe(content.samjho.formula.plain);
    expect(spec.lossFormulaPlain).toBe(content.samjho.lossFormula.plain);
    expect(spec.defaultLearningRate).toBe(
      content.train.defaultLearningRate,
    );
    expect(spec.quiz.map((item) => item.topic)).toEqual(
      content.quiz.map((item) => item.topic),
    );
    expect(spec.quiz.map((item) => item.correctAnswer)).toEqual(
      content.quiz.map(
        (item) => item.options[item.correctOptionIndex],
      ),
    );
    expect(spec.challenges.map((item) => item.id)).toEqual(
      content.challenges.map((item) => item.id),
    );
    expect(spec.challenges.map((item) => item.target)).toEqual(
      content.challenges.map((item) => item.target),
    );
  });

  it("states the worked numbers the model module itself computes", () => {
    const markdown = readSpec("kmeans.md");
    expect(kmeansDistance([2, 2], [1.5, 2])).toBeCloseTo(0.5, 10);
    expect(markdown).toContain("sqrt(0.25) = 0.5");
    // First step: WCSS falls from 26 to 11, second step stays 11.
    const start = createKmeansState();
    expect(kmeans.loss(start, KMEANS_LAB_DATASET)).toBe(26);
    const first = kmeans.trainStep(start, KMEANS_LAB_DATASET);
    expect(first.previousLoss).toBe(26);
    expect(first.loss).toBe(11);
    expect(first.state.parameters.centroids).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    const second = kmeans.trainStep(first.state, KMEANS_LAB_DATASET);
    expect(second.loss).toBe(11);
    expect(second.state.parameters.centroids).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(markdown).toContain("26");
    expect(markdown).toContain("5.5 in each cluster");
    // WCSS by K: 107, 11, 8.17, 5.33, so the elbow is K = 2.
    expect(kmeans.loss(trainToConvergence(KMEANS_LAB_DATASET, 1), KMEANS_LAB_DATASET)).toBe(107);
    expect(kmeans.loss(trainToConvergence(KMEANS_LAB_DATASET, 2), KMEANS_LAB_DATASET)).toBe(11);
    expect(kmeans.loss(trainToConvergence(KMEANS_LAB_DATASET, 3), KMEANS_LAB_DATASET)).toBeCloseTo(8.1667, 4);
    expect(kmeans.loss(trainToConvergence(KMEANS_LAB_DATASET, 4), KMEANS_LAB_DATASET)).toBeCloseTo(5.3333, 4);
    expect(markdown).toContain("8.17 at K = 3");
    expect(markdown).toContain("5.33 at K = 4");
    expect(markdown).toContain("only 2.83");
  });

  it("defines challenges that pass after one training step at K = 2", () => {
    const markdown = readSpec("kmeans.md");
    expect(markdown).toContain("(5.5, 6.5)");
    expect(markdown).toContain("0.5 from the right centroid");
    const start = createKmeansState();
    const first = kmeans.trainStep(start, KMEANS_LAB_DATASET);
    expect(first.loss).toBeLessThan(12);
    expect(first.state.step).toBeLessThanOrEqual(10);
    expect(
      kmeans.predict(first.state, [KMEANS_TEST_POINT.x, KMEANS_TEST_POINT.y]),
    ).toBe(KMEANS_TEST_POINT.expectedCluster);
    expect(KMEANS_TEST_POINT.expectedCluster).toBe(1);
    const one = trainToConvergence(KMEANS_LAB_DATASET, 1);
    expect(
      kmeans.predict(one, [KMEANS_TEST_POINT.x, KMEANS_TEST_POINT.y]),
    ).toBe(0);
    expect(markdown).toContain("At K = 1");
  });

  it("shows K = 1 is too shallow and K = 4 splits real groups", () => {
    const markdown = readSpec("kmeans.md");
    const one = trainToConvergence(KMEANS_LAB_DATASET, 1);
    expect(one.parameters.centroids).toEqual([[3.5, 4]]);
    expect(kmeans.loss(one, KMEANS_LAB_DATASET)).toBe(107);
    const four = trainToConvergence(KMEANS_LAB_DATASET, 4);
    expect(kmeans.loss(four, KMEANS_LAB_DATASET)).toBeCloseTo(5.3333, 4);
    expect(markdown).toContain("(3.5, 4)");
    expect(markdown).toContain("only half a");
  });
});

describe("spec validation failures", () => {
  it("fails when a required section is missing", () => {
    const markdown = removeSection(readSpec("linear.md"), "Challenges");
    const errors = validateModelSpecText(markdown);
    expect(errors.join(" ")).toContain("Challenges");
    expect(errors.join(" ")).toContain("missing");
    expect(() => parseModelSpec(markdown)).toThrow("Challenges");
  });

  it("fails when a required section is empty", () => {
    const markdown = readSpec("linear.md").replace(
      /## Quiz topics\n[\s\S]*?\n## Challenges/,
      "## Quiz topics\n\n## Challenges",
    );
    const errors = validateModelSpecText(markdown);
    expect(errors.join(" ")).toContain("Quiz topics");
    expect(errors.join(" ")).toContain("empty");
    expect(() => parseModelSpec(markdown)).toThrow("Quiz topics");
  });

  it("fails on a duplicate section", () => {
    const markdown = `${readSpec("linear.md")}\n\n## Challenges\n\nExtra copy.\n`;
    const errors = validateModelSpecText(markdown);
    expect(errors.join(" ")).toContain("duplicate");
    expect(() => parseModelSpec(markdown)).toThrow("duplicate");
  });

  it("fails when sections are out of order", () => {
    const markdown = readSpec("linear.md");
    const challenges = removeSection(markdown, "Challenges");
    const block = markdown.slice(markdown.indexOf("## Challenges"));
    const reordered = `${block}\n\n${challenges}`;
    expect(validateModelSpecText(reordered).join(" ")).toContain("order");
  });

  it("fails when the model id line is missing", () => {
    const markdown = readSpec("linear.md").replace(
      /^Model id: `linear`\n/m,
      "",
    );
    expect(validateModelSpecText(markdown).join(" ")).toContain("Model id");
  });

  it("fails the cross-check when a number in the spec is tampered with", () => {
    const content = parseModelContent(linearContent);
    const tamperedTarget = parseModelSpec(
      readSpec("linear.md").replace("target 0.05,", "target 0.02,"),
    );
    expect(validateSpecAgainstContent(tamperedTarget, content)).toContain(
      "challenges[0].target: spec says 0.02 but content says 0.05",
    );
    const tamperedRate = parseModelSpec(
      readSpec("linear.md").replace(
        "Default learning rate: 0.01",
        "Default learning rate: 0.02",
      ),
    );
    expect(validateSpecAgainstContent(tamperedRate, content)).toContain(
      "train.defaultLearningRate: spec says 0.02 but content says 0.01",
    );
    const tamperedAnswer = parseModelSpec(
      readSpec("linear.md").replace(
        'Correct answer: "7"',
        'Correct answer: "8"',
      ),
    );
    expect(
      validateSpecAgainstContent(tamperedAnswer, content).join(" "),
    ).toContain("quiz[1].correctAnswer");
  });
});
