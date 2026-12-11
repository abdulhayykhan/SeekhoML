/**
 * SeekhoML landing page content, Phase 1 Step 1.1b.
 *
 * Static content for the homepage sections that sit around the model
 * map: the five lab steps, the feature grid, and the FAQ. Every claim
 * here is drawn only from what the product already does or will do in
 * Phase 1, so no numbers, users, or results are invented.
 */

import { STEP_ACCENTS, STEP_ORDER, type StepId } from "../design-tokens";

export interface HowItWorksStep {
  id: StepId;
  label: string;
  color: string;
  description: string;
  learnerDoes: string;
}

export const HOW_IT_WORKS: readonly HowItWorksStep[] = STEP_ORDER.map(
  (id) => {
    const copy: Record<
      StepId,
      { description: string; learnerDoes: string }
    > = {
      dekho: {
        description:
          "Watch the model work on real points before you touch anything.",
        learnerDoes:
          "Watch the fit change as new points appear.",
      },
      khelo: {
        description:
          "Move sliders, and drag points where the lab allows it.",
        learnerDoes:
          "Change the settings yourself and see the model react.",
      },
      samjho: {
        description: "See the formula update live as the model changes.",
        learnerDoes:
          "Read the formula and match each symbol to what you see.",
      },
      train: {
        description:
          "Run the method step by step and watch its score change.",
        learnerDoes:
          "Step through training or voting, one move at a time.",
      },
      test: {
        description:
          "Answer exam-style questions and finish interactive challenges.",
        learnerDoes:
          "Take the quiz and complete challenges to check what you learned.",
      },
    };
    return {
      id,
      label: STEP_ACCENTS[id].label,
      color: STEP_ACCENTS[id].color,
      description: copy[id].description,
      learnerDoes: copy[id].learnerDoes,
    };
  },
);

export interface LandingFeature {
  title: string;
  description: string;
}

export const FEATURES: readonly LandingFeature[] = [
  {
    title: "Interactive sliders, and drag where it fits",
    description:
      "Model labs let you drag points. Foundations mini-labs use sliders and choices instead.",
  },
  {
    title: "Live formulas",
    description:
      "The formula updates as the model changes, so the maths and the picture always match.",
  },
  {
    title: "Step by step training",
    description:
      "Run training one step at a time, so you can see what each update does.",
  },
  {
    title: "Live score charts",
    description:
      "Labs with a training loss plot it live. K-Nearest Neighbours shows a vote instead, with no training loss.",
  },
  {
    title: "Exam-style quiz",
    description:
      "Check what you learned with short questions written in the style of an exam.",
  },
  {
    title: "Interactive challenges",
    description:
      "Take on small challenges in each lab that ask you to use the model, not just read about it.",
  },
  {
    title: "Models that run in the browser",
    description:
      "Every model runs on your own device in the browser. Nothing to install, and no code to write.",
  },
  {
    title: "Progress saved in the browser",
    description:
      "Your completed steps, quiz scores, and passed challenges are saved in this browser, so you can pick up where you left off.",
  },
];

export interface FaqEntry {
  question: string;
  answer: string;
}

export const FAQS: readonly FaqEntry[] = [
  {
    question: "Is SeekhoML free?",
    answer:
      "Yes. SeekhoML is free to use, and there is no paid plan in V1.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. V1 needs no account. Open a lab and start learning right away.",
  },
  {
    question: "Do I need to know Python?",
    answer:
      "No. The models run in your browser, so you do not need Python or any setup to use the labs.",
  },
  {
    question: "Which models can I learn?",
    answer:
      "Five models: Linear Regression, Logistic Regression, Decision Tree, K-Nearest Neighbours, and K-Means. All five are available now, along with four foundations mini-labs on train and test data, overfitting, bias and variance, and loss curves.",
  },
  {
    question: "How long does one lab take?",
    answer:
      "There is no set time. Each lab has five short steps, and you can work through them at your own pace and return later.",
  },
  {
    question: "Does my progress save?",
    answer:
      "Yes. Your progress is saved in this browser only, so it stays on this device and in this browser until the saved data is cleared.",
  },
];

export const HERO_FACTS: readonly string[] = [
  "5 models",
  "5 steps per lab",
  "In-browser models",
  "Free to use",
];
