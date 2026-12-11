import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TreeView } from "./TreeView";
import {
  LAB_DATASET,
  buildTree,
  createDecisionTreeState,
} from "@/lib/models/decision-tree";

describe("TreeView", () => {
  it("renders a single leaf before training", () => {
    const state = createDecisionTreeState({ maxDepth: 2 });
    render(<TreeView tree={state.parameters.tree} />);

    expect(screen.getByTestId("tree-view")).toBeInTheDocument();
    expect(screen.getAllByTestId("tree-node")).toHaveLength(1);
    expect(screen.getByText("Leaf: class 0")).toBeInTheDocument();
    expect(screen.getByText("0 points, 0 of class 0 and 0 of class 1")).toBeInTheDocument();
  });

  it("renders the root split, the left child split, and three leaves at depth 2", () => {
    const tree = buildTree(LAB_DATASET, 2);
    render(<TreeView tree={tree} />);

    // Two split nodes and three leaves.
    expect(screen.getAllByTestId("tree-node")).toHaveLength(5);
    expect(screen.getByText("x1 <= 3")).toBeInTheDocument();
    expect(screen.getByText("x2 <= 3")).toBeInTheDocument();
    expect(screen.getByText("12 points, entropy 0.92")).toBeInTheDocument();
    expect(screen.getByText("Leaf: class 0")).toBeInTheDocument();
    expect(
      screen.getByText("4 points, 4 of class 0 and 0 of class 1"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2 points, 0 of class 0 and 2 of class 1"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("6 points, 0 of class 0 and 6 of class 1"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Left")).toHaveLength(2);
    expect(screen.getAllByText("Right")).toHaveLength(2);
  });

  it("renders a stump with one split and two leaves at depth 1", () => {
    const tree = buildTree(LAB_DATASET, 1);
    render(<TreeView tree={tree} />);

    expect(screen.getAllByTestId("tree-node")).toHaveLength(3);
    expect(screen.getByText("x1 <= 3")).toBeInTheDocument();
    expect(screen.queryByText("x2 <= 3")).not.toBeInTheDocument();
  });
});
