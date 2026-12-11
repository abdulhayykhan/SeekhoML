import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import type { StepId } from "@/lib/design-tokens";
import { resetLabTestState } from "@/test/lab-test-helpers";

import { DecisionTreeLab } from "./DecisionTreeLab";
import { KMeansLab } from "./KMeansLab";
import { KnnLab } from "./KnnLab";
import { LinearLab } from "./LinearLab";
import { LogisticLab } from "./LogisticLab";

/**
 * Phase 6 Step 6.3: the five fixes from a simulated first-time
 * walkthrough, checked in every model lab. No real users were
 * observed for this step.
 */
const LABS = [
  {
    name: "Linear Regression",
    Lab: LinearLab,
    kheloWords: [/how steep the line is/i, /far from the other points/i],
    carryOver: /Training itself starts from m = 0, c = 0/i,
    goal: /MSE below 0.05 within 100 steps/i,
    rawMethod: "gradient-descent",
  },
  {
    name: "Logistic Regression",
    Lab: LogisticLab,
    kheloWords: [/cut off probability/i, /label the model must predict/i],
    carryOver: /Training itself starts from w = 0, b = 0/i,
    goal: /log loss below 0.20 within 100 steps/i,
    rawMethod: "gradient-descent",
  },
  {
    name: "Decision Tree",
    Lab: DecisionTreeLab,
    kheloWords: [/one input measurement/i, /most split levels/i],
    carryOver: /manual split is only for exploring/i,
    goal: /current max depth of 2/i,
    rawMethod: "greedy-splitting",
  },
  {
    name: "K-Nearest Neighbours",
    Lab: KnnLab,
    kheloWords: [/how many neighbours vote/i, /new point with no label yet/i],
    carryOver: /in the Train Karo vote, and in the Test Karo challenges/i,
    goal: /current setup at K = 3/i,
    rawMethod: "distance-voting",
  },
  {
    name: "K-Means",
    Lab: KMeansLab,
    kheloWords: [/centre of a cluster/i, /how many clusters/i],
    carryOver: /changing them resets the trained centroids/i,
    goal: /current K = 2, bring the WCSS below 12/i,
    rawMethod: "lloyds-iterations",
  },
] as const;

describe("first-time user fixes in every model lab, Phase 6 Step 6.3", () => {
  beforeEach(resetLabTestState);

  it.each(LABS)(
    "$name Khelo defines its words and says what carries over",
    ({ Lab, kheloWords, carryOver }) => {
      render(<Lab initialStep={"khelo" as StepId} />);

      expect(screen.getByText("Words in this step")).toBeInTheDocument();
      for (const word of kheloWords) {
        expect(screen.getAllByText(word).length).toBeGreaterThan(0);
      }
      expect(screen.getByText("What carries over")).toBeInTheDocument();
      expect(screen.getByText(carryOver)).toBeInTheDocument();
    },
  );

  it.each(LABS)(
    "$name Train Karo states a goal and no raw method id",
    ({ Lab, goal, rawMethod }) => {
      const { container } = render(<Lab initialStep={"train" as StepId} />);

      expect(screen.getByText("Your goal")).toBeInTheDocument();
      expect(screen.getByText(goal)).toBeInTheDocument();
      expect(container.textContent).not.toContain(rawMethod);
    },
  );

  it.each(LABS)("$name Dekho tells a first-time learner to press Play", ({ Lab }) => {
    render(<Lab initialStep={"dekho" as StepId} />);

    expect(screen.getByText(/Press Play to watch/i)).toBeInTheDocument();
  });
});
