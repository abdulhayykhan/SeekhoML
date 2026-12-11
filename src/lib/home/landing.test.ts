import { describe, expect, it } from "vitest";

import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";

import { FAQS, FEATURES, HERO_FACTS, HOW_IT_WORKS } from "./landing";

describe("landing content", () => {
  it("lists the five lab steps in order with their Phase 0 accents", () => {
    expect(HOW_IT_WORKS.map((step) => step.id)).toEqual(STEP_ORDER);
    for (const step of HOW_IT_WORKS) {
      expect(step.label).toBe(STEP_ACCENTS[step.id].label);
      expect(step.color).toBe(STEP_ACCENTS[step.id].color);
      expect(step.description.length).toBeGreaterThan(0);
      expect(step.learnerDoes.length).toBeGreaterThan(0);
    }
  });

  it("lists at least six features with a title and description", () => {
    expect(FEATURES.length).toBeGreaterThanOrEqual(6);
    for (const feature of FEATURES) {
      expect(feature.title.length).toBeGreaterThan(0);
      expect(feature.description.length).toBeGreaterThan(0);
    }
    const titles = FEATURES.map((feature) => feature.title);
    expect(titles).toContain("Live score charts");
    expect(titles).toContain("Exam-style quiz");
    expect(titles).toContain("Models that run in the browser");
    expect(titles).toContain("Progress saved in the browser");
  });

  it("answers the six required FAQ questions", () => {
    expect(FAQS.map((faq) => faq.question)).toEqual([
      "Is SeekhoML free?",
      "Do I need an account?",
      "Do I need to know Python?",
      "Which models can I learn?",
      "How long does one lab take?",
      "Does my progress save?",
    ]);
    for (const faq of FAQS) {
      expect(faq.answer.length).toBeGreaterThan(0);
    }
  });

  it("says all five models are available now, with no stale coming soon claim", () => {
    const answer = FAQS.find(
      (faq) => faq.question === "Which models can I learn?",
    )?.answer;

    expect(answer).toMatch(/All five are available now/);
    expect(answer).toMatch(/four foundations mini-labs/);
    expect(answer).not.toMatch(/coming soon/i);
  });

  it("lists only honest hero facts", () => {
    expect(HERO_FACTS).toEqual([
      "5 models",
      "5 steps per lab",
      "In-browser models",
      "Free to use",
    ]);
  });
});
