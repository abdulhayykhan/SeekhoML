import { describe, expect, it } from "vitest";

import { MODEL_IDS } from "../models/types";
import { FOUNDATIONS, MODEL_MAP } from "./model-map";

describe("home model map", () => {
  it("lists the five MVP models in order", () => {
    expect(MODEL_MAP.map((model) => model.id)).toEqual([...MODEL_IDS]);
    expect(MODEL_MAP.map((model) => model.title)).toEqual([
      "Linear Regression",
      "Logistic Regression",
      "Decision Tree",
      "K-Nearest Neighbours",
      "K-Means",
    ]);
  });

  it("gives every model a tagline and a type", () => {
    for (const model of MODEL_MAP) {
      expect(model.tagline.trim().length).toBeGreaterThan(0);
      expect(["Regression", "Classification", "Clustering"]).toContain(
        model.type,
      );
    }
    expect(MODEL_MAP.map((model) => model.type)).toEqual([
      "Regression",
      "Classification",
      "Classification",
      "Classification",
      "Clustering",
    ]);
  });

  it("marks all five MVP models as available", () => {
    expect(MODEL_MAP.filter((model) => model.available)).toEqual([
      expect.objectContaining({ id: "linear" }),
      expect.objectContaining({ id: "logistic" }),
      expect.objectContaining({ id: "decision-tree" }),
      expect.objectContaining({ id: "knn" }),
      expect.objectContaining({ id: "kmeans" }),
    ]);
    for (const model of MODEL_MAP.filter(
      (item) =>
        item.id !== "linear" &&
        item.id !== "logistic" &&
        item.id !== "decision-tree" &&
        item.id !== "knn" &&
        item.id !== "kmeans",
    )) {
      expect(model.available).toBe(false);
    }
  });

  it("lists the four foundations mini-labs with unique ids", () => {
    expect(FOUNDATIONS.map((item) => item.title)).toEqual([
      "Train / Test Split",
      "Overfitting vs Underfitting",
      "Bias and Variance",
      "How to Read a Loss Curve",
    ]);
    const ids = FOUNDATIONS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of FOUNDATIONS) {
      expect(item.description.trim().length).toBeGreaterThan(0);
    }
    expect(FOUNDATIONS.map((item) => item.available)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
});
