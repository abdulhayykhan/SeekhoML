import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { formatNumber, stepCountLabel } from "./format-number";
import { normalizeModelProgress, recordQuizScore } from "../progress/progress";

describe("audit group 5 formatting, B18", () => {
  it("shows integers as integers and rounds raw floats", () => {
    expect(formatNumber(3)).toBe("3");
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(0.30000000000000004)).toBe("0.3");
    expect(formatNumber(4.905465)).toBe("4.9055");
    expect(formatNumber(2.5, 2)).toBe("2.5");
    expect(stepCountLabel(1)).toBe("1 step");
    expect(stepCountLabel(2)).toBe("2 steps");
  });

  it("has no raw learning rate or coordinate interpolation left", () => {
    const files = [
      "src/components/lab/LinearLab.tsx",
      "src/components/lab/LogisticLab.tsx",
      "src/components/lab/TrainMechanics.tsx",
      "src/components/lab/CompareMode.tsx",
      "src/components/lab/KnnLab.tsx",
      "src/components/ui/Slider.tsx",
      "src/components/FormulaPanel.tsx",
    ];
    for (const file of files) {
      const text = readFileSync(join(process.cwd(), file), "utf8");
      expect(text, file).not.toMatch(/\$\{learningRate\}|\$\{mechanics\.learningRate\}|\$\{run\.learningRate\}|\$\{step\.neighbour\.point\.x\[\d\]\}/);
      expect(text, file).not.toContain("item.value.toFixed(2)");
    }
  });

  it("last quiz score is additive and old data reads as before, B16", () => {
    const old = normalizeModelProgress({
      completedSteps: ["test"],
      bestQuizScore: 80,
      challengesPassed: [],
    });
    expect(old.lastQuizScore).toBeUndefined();
    const recorded = recordQuizScore({}, "linear", 60);
    expect(recorded.linear?.bestQuizScore).toBe(60);
    expect(recorded.linear?.lastQuizScore).toBe(60);
    const again = recordQuizScore(recorded, "linear", 40);
    expect(again.linear?.bestQuizScore).toBe(60);
    expect(again.linear?.lastQuizScore).toBe(40);
  });
});
