/**
 * TreeView, Phase 3 Decision Tree.
 *
 * Renders a decision tree as nested boxes, so the learner can see
 * the tree grow: a split node shows its feature and threshold with
 * its left and right children below it, and a leaf shows its
 * predicted class, how many points reached it, and the class mix
 * there. The component holds no model logic: it only renders the
 * tree node it is given, which comes from the Decision Tree model
 * module, so the view can never disagree with the lab.
 */

import type { DecisionTreeNode } from "@/lib/models/decision-tree";

export interface TreeViewProps {
  tree: DecisionTreeNode;
  /** Names for feature 0 and feature 1, x1 and x2 by default. */
  featureNames?: readonly [string, string];
}

function TreeNodeView({
  node,
  featureNames,
}: {
  node: DecisionTreeNode;
  featureNames: readonly [string, string];
}) {
  if (node.feature === undefined) {
    return (
      <div
        data-testid="tree-node"
        className="rounded-lg border-2 border-[#4ade80] bg-surface-raised px-2 py-1.5"
      >
        <p className="font-medium text-foreground">
          {`Leaf: class ${node.prediction}`}
        </p>
        <p className="mt-1 font-mono text-sm text-foreground">
          {`${node.samples} points, ${node.classCounts[0]} of class 0 and ${node.classCounts[1]} of class 1`}
        </p>
      </div>
    );
  }
  const featureName = featureNames[node.feature] ?? `x${node.feature + 1}`;
  return (
    <div
      data-testid="tree-node"
      className="rounded-lg border-2 border-[#fbbf24] bg-surface px-2 py-1.5"
    >
      <p className="font-medium text-foreground">
        {`${featureName} <= ${node.threshold}`}
      </p>
      <p className="mt-1 font-mono text-sm text-foreground">
        {`${node.samples} points, entropy ${node.entropy.toFixed(2)}`}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div>
          <p className="mb-1 text-sm font-semibold text-muted">Left</p>
          {node.left ? (
            <TreeNodeView node={node.left} featureNames={featureNames} />
          ) : null}
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold text-muted">Right</p>
          {node.right ? (
            <TreeNodeView node={node.right} featureNames={featureNames} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function TreeView({ tree, featureNames = ["x1", "x2"] }: TreeViewProps) {
  return (
    <div data-testid="tree-view" role="region" aria-label="Decision tree">
      <TreeNodeView node={tree} featureNames={featureNames} />
    </div>
  );
}
