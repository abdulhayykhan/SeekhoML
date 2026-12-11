/**
 * Home page model map data, Phase 1 Step 1.1.
 *
 * The five MVP models in map order, plus the four foundations mini-labs.
 * Linear Regression, Logistic Regression, Decision Tree, and
 * K-Nearest Neighbours are marked available, and only they link to
 * a lab page, at /models/linear, /models/logistic,
 * /models/decision-tree, and /models/knn. The other model stays
 * Coming soon until its lab is built.
 */

import type { ModelId } from "../models/types";

export type ModelType = "Regression" | "Classification" | "Clustering";

export interface ModelMapEntry {
  id: ModelId;
  title: string;
  tagline: string;
  type: ModelType;
  available: boolean;
}

export const MODEL_MAP: readonly ModelMapEntry[] = [
  {
    id: "linear",
    title: "Linear Regression",
    tagline: "Fit one straight line through the points.",
    type: "Regression",
    available: true,
  },
  {
    id: "logistic",
    title: "Logistic Regression",
    tagline: "Draw a boundary that separates two classes.",
    type: "Classification",
    available: true,
  },
  {
    id: "decision-tree",
    title: "Decision Tree",
    tagline: "Split the data with a short series of yes or no questions.",
    type: "Classification",
    available: true,
  },
  {
    id: "knn",
    title: "K-Nearest Neighbours",
    tagline: "Let the nearest points vote on the answer.",
    type: "Classification",
    available: true,
  },
  {
    id: "kmeans",
    title: "K-Means",
    tagline: "Group points around shared centres.",
    type: "Clustering",
    available: false,
  },
];

export interface FoundationEntry {
  id: string;
  title: string;
  description: string;
}

export const FOUNDATIONS: readonly FoundationEntry[] = [
  {
    id: "train-test-split",
    title: "Train / Test Split",
    description:
      "Split data before training, so a score measures new data, not memorised data.",
  },
  {
    id: "overfitting-underfitting",
    title: "Overfitting vs Underfitting",
    description:
      "Spot a model that memorises the training data and one that misses the pattern.",
  },
  {
    id: "bias-variance",
    title: "Bias and Variance",
    description:
      "See the trade-off between a model that is too simple and one that is too jumpy.",
  },
  {
    id: "loss-curve",
    title: "How to Read a Loss Curve",
    description:
      "Read a falling, flat, or rising loss curve and know what to change next.",
  },
];
