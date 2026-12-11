/**
 * Model content format, Phase 0 Step 0.3.
 *
 * One JSON file per model, in content/models/<id>.json, with the same shape
 * for every model. Code stays generic and content stays editable without
 * touching components: Dekho stages, Samjho sentences, a formula template
 * with live value keys, quiz questions, and challenge rules.
 */

import { MODEL_IDS, type ModelId } from "../models/types";

export type { ModelId };

/** One Dekho animation stage. durationSeconds is the stage length. */
export interface DekhoStage {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
}

/**
 * One live value inside a formula. key is the symbol shown in the formula,
 * source says where the live value comes from, and parameterKey names the
 * model parameter when the source is a parameter.
 */
export interface FormulaLiveValue {
  key: string;
  label: string;
  source: "parameter" | "loss" | "input";
  parameterKey?: string;
}

export const FORMULA_LIVE_VALUE_SOURCES: readonly FormulaLiveValue["source"][] =
  ["parameter", "loss", "input"];

/** A formula with KaTeX text and plain text, plus its live values. */
export interface FormulaTemplate {
  id: string;
  latex: string;
  plain: string;
  liveValues: FormulaLiveValue[];
}

/** One playground control in the Khelo step. */
export interface KheloControl {
  id: string;
  label: string;
  type: "slider" | "toggle" | "drag";
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number | boolean;
}

/** One update rule for the lab method, shown in the Train step. Gradient descent for Linear and Logistic Regression, voting, splitting, or Lloyd assignment and mean rules for the other labs. */
export interface TrainUpdateRule {
  parameter: string;
  latex: string;
  plain: string;
}

/** Training settings for a model, shown in the Train step. */
export interface TrainContent {
  method: string;
  lossName: string;
  defaultLearningRate: number;
  learningRateMin: number;
  learningRateMax: number;
  updateRules: TrainUpdateRule[];
}

/**
 * One exam-style quiz question with exactly four options.
 * optionFeedback holds exactly one feedback string per option, in
 * option order: each wrong option names the mistake behind it and
 * the correct option confirms why it is right.
 */
export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  optionFeedback: string[];
}

/** Names of the challenge checker functions the lab shell can run. */
export const CHALLENGE_CHECKS = [
  "checkLossBelowTarget",
  "checkFitHiddenDataset",
  "checkAccuracyAboveTarget",
  "checkPredictionCorrect",
  "checkValueEqualsTarget",
] as const;

export type ChallengeCheck = (typeof CHALLENGE_CHECKS)[number];

/**
 * One interactive challenge. target is the number to reach, targetLabel
 * explains it in words, maxSteps is the step limit, and check names the
 * checker function that decides pass or fail from live lab state.
 */
export interface Challenge {
  id: string;
  title: string;
  description: string;
  target: number;
  targetLabel: string;
  /**
   * Exact answer label shown only in the solution view, audit group 5.
   * targetLabel stays neutral before a pass or give-up when naming the
   * exact value would give the answer away.
   */
  solutionTargetLabel?: string;
  maxSteps: number;
  check: ChallengeCheck;
  hint: string;
}

/** The full content file for one model. */
export interface ModelContent {
  id: ModelId;
  title: string;
  tagline: string;
  dekho: {
    title: string;
    stages: DekhoStage[];
  };
  khelo: {
    title: string;
    controls: KheloControl[];
  };
  samjho: {
    title: string;
    sentences: string[];
    formula: FormulaTemplate;
    lossFormula: FormulaTemplate;
  };
  train: TrainContent;
  quiz: QuizQuestion[];
  challenges: Challenge[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function checkString(
  errors: string[],
  value: unknown,
  path: string,
): void {
  if (!isNonEmptyString(value)) {
    errors.push(`${path}: must be a non-empty string`);
  }
}

function checkIdList(errors: string[], ids: string[], path: string): void {
  const seen = new Set<string>();
  ids.forEach((id, index) => {
    if (!isNonEmptyString(id)) {
      errors.push(`${path}[${index}].id: must be a non-empty string`);
    } else if (seen.has(id)) {
      errors.push(`${path}[${index}].id: duplicate id "${id}"`);
    } else {
      seen.add(id);
    }
  });
}

function checkFormula(
  errors: string[],
  value: unknown,
  path: string,
): void {
  if (!isRecord(value)) {
    errors.push(`${path}: must be an object`);
    return;
  }
  checkString(errors, value.id, `${path}.id`);
  checkString(errors, value.latex, `${path}.latex`);
  checkString(errors, value.plain, `${path}.plain`);
  if (!Array.isArray(value.liveValues)) {
    errors.push(`${path}.liveValues: must be an array`);
    return;
  }
  if (value.liveValues.length < 1 || value.liveValues.length > 6) {
    errors.push(
      `${path}.liveValues: expected 1 to 6 live values, got ${value.liveValues.length}`,
    );
  }
  const keys = new Set<string>();
  value.liveValues.forEach((liveValue: unknown, index: number) => {
    const itemPath = `${path}.liveValues[${index}]`;
    if (!isRecord(liveValue)) {
      errors.push(`${itemPath}: must be an object`);
      return;
    }
    if (!isNonEmptyString(liveValue.key)) {
      errors.push(`${itemPath}.key: must be a non-empty string`);
    } else if (keys.has(liveValue.key)) {
      errors.push(`${itemPath}.key: duplicate key "${liveValue.key}"`);
    } else {
      keys.add(liveValue.key);
    }
    checkString(errors, liveValue.label, `${itemPath}.label`);
    if (
      typeof liveValue.source !== "string" ||
      !(
        FORMULA_LIVE_VALUE_SOURCES as readonly string[]
      ).includes(liveValue.source)
    ) {
      errors.push(`${itemPath}.source: unknown live value source`);
    } else if (liveValue.source === "parameter") {
      checkString(errors, liveValue.parameterKey, `${itemPath}.parameterKey`);
    }
  });
}

/**
 * Check a parsed JSON value against the content format. Returns one error
 * message per problem, with the field path first, or an empty list when
 * the content is valid.
 */
export function validateModelContent(value: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(value)) {
    return ["content must be an object"];
  }

  if (
    typeof value.id !== "string" ||
    !(MODEL_IDS as readonly string[]).includes(value.id)
  ) {
    errors.push("id: unknown model id");
  }
  checkString(errors, value.title, "title");
  checkString(errors, value.tagline, "tagline");

  if (!isRecord(value.dekho)) {
    errors.push("dekho: must be an object");
  } else {
    checkString(errors, value.dekho.title, "dekho.title");
    if (!Array.isArray(value.dekho.stages)) {
      errors.push("dekho.stages: must be an array");
    } else {
      if (value.dekho.stages.length < 3 || value.dekho.stages.length > 6) {
        errors.push(
          `dekho.stages: expected 3 to 6 stages, got ${value.dekho.stages.length}`,
        );
      }
      checkIdList(
        errors,
        value.dekho.stages.map((stage) =>
          isRecord(stage) ? String(stage.id ?? "") : "",
        ),
        "dekho.stages",
      );
      value.dekho.stages.forEach((stage: unknown, index: number) => {
        const stagePath = `dekho.stages[${index}]`;
        if (!isRecord(stage)) {
          errors.push(`${stagePath}: must be an object`);
          return;
        }
        checkString(errors, stage.title, `${stagePath}.title`);
        checkString(errors, stage.description, `${stagePath}.description`);
        if (
          typeof stage.durationSeconds !== "number" ||
          !Number.isFinite(stage.durationSeconds) ||
          stage.durationSeconds <= 0 ||
          stage.durationSeconds > 60
        ) {
          errors.push(
            `${stagePath}.durationSeconds: must be a number from 1 to 60`,
          );
        }
      });
    }
  }

  if (!isRecord(value.khelo)) {
    errors.push("khelo: must be an object");
  } else {
    checkString(errors, value.khelo.title, "khelo.title");
    if (!Array.isArray(value.khelo.controls)) {
      errors.push("khelo.controls: must be an array");
    } else {
      if (value.khelo.controls.length < 2) {
        errors.push(
          `khelo.controls: expected at least 2 controls, got ${value.khelo.controls.length}`,
        );
      }
      checkIdList(
        errors,
        value.khelo.controls.map((control) =>
          isRecord(control) ? String(control.id ?? "") : "",
        ),
        "khelo.controls",
      );
      value.khelo.controls.forEach((control: unknown, index: number) => {
        const controlPath = `khelo.controls[${index}]`;
        if (!isRecord(control)) {
          errors.push(`${controlPath}: must be an object`);
          return;
        }
        checkString(errors, control.label, `${controlPath}.label`);
        if (
          control.type !== "slider" &&
          control.type !== "toggle" &&
          control.type !== "drag"
        ) {
          errors.push(`${controlPath}.type: unknown control type`);
        } else if (control.type === "slider") {
          if (
            typeof control.min !== "number" ||
            typeof control.max !== "number" ||
            typeof control.step !== "number" ||
            !(control.min < control.max) ||
            control.step <= 0
          ) {
            errors.push(
              `${controlPath}: slider needs min below max and step above 0`,
            );
          }
        }
      });
    }
  }

  if (!isRecord(value.samjho)) {
    errors.push("samjho: must be an object");
  } else {
    checkString(errors, value.samjho.title, "samjho.title");
    if (!Array.isArray(value.samjho.sentences)) {
      errors.push("samjho.sentences: must be an array");
    } else {
      if (
        value.samjho.sentences.length < 3 ||
        value.samjho.sentences.length > 5
      ) {
        errors.push(
          `samjho.sentences: expected 3 to 5 sentences, got ${value.samjho.sentences.length}`,
        );
      }
      value.samjho.sentences.forEach((sentence: unknown, index: number) => {
        if (!isNonEmptyString(sentence)) {
          errors.push(
            `samjho.sentences[${index}]: must be a non-empty string`,
          );
        } else if (sentence.length > 240) {
          errors.push(
            `samjho.sentences[${index}]: must be at most 240 characters`,
          );
        }
      });
    }
    checkFormula(errors, value.samjho.formula, "samjho.formula");
    checkFormula(errors, value.samjho.lossFormula, "samjho.lossFormula");
  }

  if (!isRecord(value.train)) {
    errors.push("train: must be an object");
  } else {
    checkString(errors, value.train.method, "train.method");
    checkString(errors, value.train.lossName, "train.lossName");
    const { defaultLearningRate, learningRateMin, learningRateMax } =
      value.train;
    if (
      typeof defaultLearningRate !== "number" ||
      !Number.isFinite(defaultLearningRate) ||
      defaultLearningRate <= 0
    ) {
      errors.push("train.defaultLearningRate: must be a number above 0");
    }
    if (
      typeof learningRateMin !== "number" ||
      typeof learningRateMax !== "number" ||
      !Number.isFinite(learningRateMin) ||
      !Number.isFinite(learningRateMax) ||
      learningRateMin < 0 ||
      !(learningRateMin < learningRateMax)
    ) {
      errors.push(
        "train.learningRateMin: must be at least 0 and below learningRateMax",
      );
    }
    if (
      typeof defaultLearningRate === "number" &&
      typeof learningRateMin === "number" &&
      typeof learningRateMax === "number" &&
      (defaultLearningRate < learningRateMin ||
        defaultLearningRate > learningRateMax)
    ) {
      errors.push(
        "train.defaultLearningRate: must be within the learning rate range",
      );
    }
    if (!Array.isArray(value.train.updateRules)) {
      errors.push("train.updateRules: must be an array");
    } else {
      if (value.train.updateRules.length < 1) {
        errors.push("train.updateRules: expected at least 1 update rule");
      }
      value.train.updateRules.forEach((rule: unknown, index: number) => {
        const rulePath = `train.updateRules[${index}]`;
        if (!isRecord(rule)) {
          errors.push(`${rulePath}: must be an object`);
          return;
        }
        checkString(errors, rule.parameter, `${rulePath}.parameter`);
        checkString(errors, rule.latex, `${rulePath}.latex`);
        checkString(errors, rule.plain, `${rulePath}.plain`);
      });
    }
  }

  if (!Array.isArray(value.quiz)) {
    errors.push("quiz: must be an array");
  } else {
    if (value.quiz.length < 5 || value.quiz.length > 8) {
      errors.push(
        `quiz: expected 5 to 8 questions, got ${value.quiz.length}`,
      );
    }
    checkIdList(
      errors,
      value.quiz.map((question) =>
        isRecord(question) ? String(question.id ?? "") : "",
      ),
      "quiz",
    );
    value.quiz.forEach((question: unknown, index: number) => {
      const questionPath = `quiz[${index}]`;
      if (!isRecord(question)) {
        errors.push(`${questionPath}: must be an object`);
        return;
      }
      checkString(errors, question.topic, `${questionPath}.topic`);
      checkString(errors, question.question, `${questionPath}.question`);
      checkString(errors, question.explanation, `${questionPath}.explanation`);
      if (
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some((option) => !isNonEmptyString(option))
      ) {
        errors.push(
          `${questionPath}.options: must be an array of 4 non-empty strings`,
        );
      }
      if (
        !Array.isArray(question.optionFeedback) ||
        question.optionFeedback.length !== 4 ||
        question.optionFeedback.some((feedback) => !isNonEmptyString(feedback))
      ) {
        errors.push(
          `${questionPath}.optionFeedback: must be an array of 4 non-empty strings`,
        );
      }
      if (
        typeof question.correctOptionIndex !== "number" ||
        !Number.isInteger(question.correctOptionIndex) ||
        question.correctOptionIndex < 0 ||
        question.correctOptionIndex > 3
      ) {
        errors.push(
          `${questionPath}.correctOptionIndex: must be between 0 and 3`,
        );
      }
    });
  }

  if (!Array.isArray(value.challenges)) {
    errors.push("challenges: must be an array");
  } else {
    if (value.challenges.length < 2 || value.challenges.length > 3) {
      errors.push(
        `challenges: expected 2 to 3 challenges, got ${value.challenges.length}`,
      );
    }
    checkIdList(
      errors,
      value.challenges.map((challenge) =>
        isRecord(challenge) ? String(challenge.id ?? "") : "",
      ),
      "challenges",
    );
    value.challenges.forEach((challenge: unknown, index: number) => {
      const challengePath = `challenges[${index}]`;
      if (!isRecord(challenge)) {
        errors.push(`${challengePath}: must be an object`);
        return;
      }
      checkString(errors, challenge.title, `${challengePath}.title`);
      checkString(errors, challenge.description, `${challengePath}.description`);
      checkString(errors, challenge.targetLabel, `${challengePath}.targetLabel`);
      if (challenge.solutionTargetLabel !== undefined) {
        checkString(
          errors,
          challenge.solutionTargetLabel,
          `${challengePath}.solutionTargetLabel`,
        );
      }
      checkString(errors, challenge.hint, `${challengePath}.hint`);
      if (
        typeof challenge.target !== "number" ||
        !Number.isFinite(challenge.target) ||
        challenge.target < 0
      ) {
        errors.push(`${challengePath}.target: must be a number at least 0`);
      }
      if (
        typeof challenge.maxSteps !== "number" ||
        !Number.isInteger(challenge.maxSteps) ||
        challenge.maxSteps <= 0
      ) {
        errors.push(
          `${challengePath}.maxSteps: must be a positive whole number`,
        );
      }
      if (
        typeof challenge.check !== "string" ||
        !(CHALLENGE_CHECKS as readonly string[]).includes(challenge.check)
      ) {
        errors.push(`${challengePath}.check: unknown check function name`);
      }
    });
  }

  return errors;
}

/**
 * Parse a parsed JSON value into model content. Throws an Error listing
 * every problem when the value does not match the format, so a bad content
 * file fails clearly instead of breaking a lab at runtime.
 */
export function parseModelContent(value: unknown): ModelContent {
  const errors = validateModelContent(value);
  if (errors.length > 0) {
    throw new Error(`Invalid model content: ${errors.join("; ")}`);
  }
  return value as ModelContent;
}
