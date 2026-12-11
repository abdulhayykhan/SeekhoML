import { describe, expect, it } from "vitest";

import linearContent from "../../../content/models/linear.json";
import kmeansContent from "../../../content/models/kmeans.json";
import {
  parseModelContent,
  validateModelContent,
  type ModelContent,
} from "./model-content";

function validContent(): ModelContent {
  return structuredClone(linearContent) as ModelContent;
}

describe("model content format", () => {
  it("parses the linear regression sample content", () => {
    const content = parseModelContent(linearContent);
    expect(content.id).toBe("linear");
    expect(content.title).toBe("Linear Regression");
    expect(content.dekho.stages.length).toBe(4);
    expect(content.samjho.sentences.length).toBe(4);
    expect(content.samjho.formula.latex).toContain("y = mx + c");
    expect(content.samjho.formula.liveValues.map((value) => value.key)).toEqual(
      ["m", "c"],
    );
    expect(content.quiz.length).toBe(8);
    expect(content.challenges.length).toBe(3);
  });

  it("keeps quiz answers inside the options and ids unique", () => {
    const content = parseModelContent(linearContent);
    const quizIds = new Set<string>();
    for (const question of content.quiz) {
      expect(question.options.length).toBe(4);
      expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctOptionIndex).toBeLessThan(4);
      expect(question.explanation.length).toBeGreaterThan(0);
      expect(quizIds.has(question.id)).toBe(false);
      quizIds.add(question.id);
    }
    const challengeIds = new Set(content.challenges.map((item) => item.id));
    expect(challengeIds.size).toBe(content.challenges.length);
  });

  it("checks the worked numbers in the sample quiz", () => {
    const content = parseModelContent(linearContent);
    const byId = new Map(content.quiz.map((item) => [item.id, item]));
    // m = 2, c = 1, x = 3 gives y = 7.
    expect(byId.get("formula-use")?.options[2]).toBe("7");
    expect(byId.get("formula-use")?.correctOptionIndex).toBe(2);
    // m = 1, c = 0, point (2, 5): prediction 2, error 3, squared error 9.
    expect(byId.get("squared-error")?.options[1]).toBe("9");
    expect(byId.get("squared-error")?.correctOptionIndex).toBe(1);
    // Points (0, 1), (1, 3), (2, 5) lie exactly on y = 2x + 1, so MSE is 0.
    expect(byId.get("perfect-fit-mse")?.options[0]).toBe("0");
    expect(byId.get("perfect-fit-mse")?.correctOptionIndex).toBe(0);
  });

  it("returns no errors for valid content", () => {
    expect(validateModelContent(validContent())).toEqual([]);
  });

  it("fails when the model id is unknown", () => {
    const bad = validContent();
    (bad as unknown as Record<string, unknown>).id = "not-a-model";
    expect(validateModelContent(bad)).toContain("id: unknown model id");
    expect(() => parseModelContent(bad)).toThrow("id: unknown model id");
  });

  it("fails when Samjho has too few or too many sentences", () => {
    const tooFew = validContent();
    tooFew.samjho.sentences = ["Only one sentence."];
    expect(validateModelContent(tooFew).join(" ")).toContain(
      "samjho.sentences",
    );
    expect(() => parseModelContent(tooFew)).toThrow("samjho.sentences");

    const tooMany = validContent();
    tooMany.samjho.sentences = Array.from(
      { length: 6 },
      (_, index) => `Sentence ${index + 1}.`,
    );
    expect(validateModelContent(tooMany).join(" ")).toContain(
      "samjho.sentences",
    );
  });

  it("fails when the quiz is missing or an answer is out of range", () => {
    const missing = validContent();
    (missing as unknown as Record<string, unknown>).quiz = undefined;
    expect(() => parseModelContent(missing)).toThrow("quiz");

    const outOfRange = validContent();
    outOfRange.quiz[0].correctOptionIndex = 4;
    expect(validateModelContent(outOfRange).join(" ")).toContain(
      "quiz[0].correctOptionIndex",
    );
    expect(() => parseModelContent(outOfRange)).toThrow(
      "quiz[0].correctOptionIndex",
    );
  });

  it("fails when a challenge has an unknown check function name", () => {
    const bad = validContent();
    (bad.challenges[0] as unknown as Record<string, unknown>).check =
      "checkSomethingElse";
    expect(validateModelContent(bad).join(" ")).toContain(
      "challenges[0].check",
    );
    expect(() => parseModelContent(bad)).toThrow("challenges[0].check");
  });

  it("fails when a formula live value has no key or a bad source", () => {
    const bad = validContent();
    bad.samjho.formula.liveValues[0].key = "";
    expect(validateModelContent(bad).join(" ")).toContain(
      "samjho.formula.liveValues[0].key",
    );

    const badSource = validContent();
    (badSource.samjho.formula.liveValues[0] as unknown as Record<
      string,
      unknown
    >).source = "somewhere-else";
    expect(validateModelContent(badSource).join(" ")).toContain(
      "samjho.formula.liveValues[0].source",
    );
  });

  it("parses the k-means content file", () => {
    const content = parseModelContent(kmeansContent);
    expect(content.id).toBe("kmeans");
    expect(content.title).toBe("K-Means");
    expect(content.dekho.stages.length).toBe(4);
    expect(content.samjho.sentences.length).toBe(4);
    expect(content.samjho.formula.plain).toBe(
      "cluster = argmin(distance to centroid)",
    );
    expect(content.train.method).toBe("lloyds-iterations");
    expect(content.train.lossName).toBe("WCSS");
    expect(content.quiz.length).toBe(8);
    expect(content.challenges.map((item) => item.id)).toEqual([
      "reach-wcss-below-12",
      "assign-test-point-to-cluster-1",
      "reach-wcss-below-12-in-1-step",
    ]);
    expect(validateModelContent(kmeansContent)).toEqual([]);
  });

  it("fails for a non-object value and for duplicate quiz ids", () => {
    expect(validateModelContent(null)).toContain(
      "content must be an object",
    );
    expect(validateModelContent([])).toContain("content must be an object");
    expect(() => parseModelContent("linear")).toThrow(
      "content must be an object",
    );

    const duplicate = validContent();
    duplicate.quiz[1].id = duplicate.quiz[0].id;
    expect(validateModelContent(duplicate).join(" ")).toContain(
      "quiz[1].id",
    );
  });
});
