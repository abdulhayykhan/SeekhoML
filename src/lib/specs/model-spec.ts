/**
 * Model spec sheets, Phase 0 Step 0.4.
 *
 * One spec sheet per model, in content/specs/<id>.md, written from the
 * template in content/specs/TEMPLATE.md. A spec is the one-page plan for a
 * model lab: Dekho stages, Khelo controls, formula, train controls, quiz
 * topics, and challenges. Every section is required, in the same order.
 *
 * This module parses a spec sheet from markdown and checks it two ways:
 * structural validation (all sections present, non-empty, in order) and a
 * cross-check against the model content file (content/models/<id>.json),
 * so the numbers in a spec can never drift away from the content the lab
 * actually uses. A spec that fails either check throws a clear error
 * listing every problem.
 */

import type { ModelContent } from "../content/model-content";
import { MODEL_IDS, type ModelId } from "../models/types";

/** The required spec sections, in the order they must appear. */
export const SPEC_SECTIONS: readonly string[] = [
  "Overview",
  "Dekho stages",
  "Khelo controls",
  "Formula",
  "Train controls",
  "Quiz topics",
  "Challenges",
];

/** One Dekho animation stage from a spec. */
export interface SpecDekhoStage {
  title: string;
  durationSeconds: number;
  description: string;
}

/** One playground control from a spec. */
export interface SpecKheloControl {
  id: string;
  label: string;
  type: "slider" | "toggle" | "drag";
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number | boolean;
}

/** One quiz topic from a spec, with its correct answer. */
export interface SpecQuizItem {
  topic: string;
  question: string;
  correctAnswer: string;
}

/** One interactive challenge from a spec. */
export interface SpecChallenge {
  id: string;
  title: string;
  target: number;
  maxSteps: number;
  check: string;
}

/** One update rule for the lab method, from a spec. */
export interface SpecUpdateRule {
  parameter: string;
  plain: string;
}

/** A parsed model spec sheet. */
export interface ModelSpec {
  modelId: ModelId;
  title: string;
  tagline: string;
  sections: Record<string, string>;
  dekhoStages: SpecDekhoStage[];
  kheloControls: SpecKheloControl[];
  formulaPlain: string;
  lossFormulaPlain: string;
  liveValueKeys: string[];
  trainMethod: string;
  trainLossName: string;
  defaultLearningRate: number;
  learningRateMin: number;
  learningRateMax: number;
  trainLabControls: string[];
  updateRules: SpecUpdateRule[];
  quiz: SpecQuizItem[];
  challenges: SpecChallenge[];
}

interface ParsedSections {
  title: string;
  modelId: string;
  tagline: string;
  sections: Record<string, string>;
  order: string[];
}

/**
 * Split spec markdown into its heading, model id, tagline, and sections.
 * Returns the parts found plus one error per structural problem, so a bad
 * spec reports everything wrong with it at once.
 */
function parseSections(markdown: string): {
  parsed: ParsedSections;
  errors: string[];
} {
  const errors: string[] = [];
  const lines = markdown.split("\n");
  const firstContent = lines.find((line) => line.trim().length > 0) ?? "";
  const title = firstContent.startsWith("# ")
    ? firstContent.slice(2).trim()
    : "";
  if (title.length === 0) {
    errors.push("title: must start with a level 1 heading, '# <Title> spec'");
  }

  const modelIdMatch = markdown.match(/^Model id: `([^`]+)`\s*$/m);
  if (!modelIdMatch) {
    errors.push("Model id: must have a line 'Model id: `<model-id>`'");
  }
  const taglineMatch = markdown.match(/^Tagline: (.+)$/m);
  if (!taglineMatch || taglineMatch[1].trim().length === 0) {
    errors.push("Tagline: must have a non-empty 'Tagline: ...' line");
  }

  const sections: Record<string, string> = {};
  const order: string[] = [];
  let current: string | null = null;
  const body: string[] = [];
  const flush = (): void => {
    if (current !== null) {
      sections[current] = body.join("\n").trim();
      body.length = 0;
    }
  };
  for (const line of lines) {
    const heading = line.startsWith("## ") ? line.slice(3).trim() : "";
    if (heading.length > 0) {
      flush();
      current = heading;
      if (order.includes(current)) {
        errors.push(`${current}: duplicate section`);
      } else {
        order.push(current);
      }
      continue;
    }
    if (current !== null) {
      body.push(line);
    }
  }
  flush();

  for (const section of SPEC_SECTIONS) {
    if (!(section in sections)) {
      errors.push(`${section}: missing required section`);
    } else if (sections[section].trim().length === 0) {
      errors.push(`${section}: must not be empty`);
    }
  }
  for (const section of order) {
    if (!SPEC_SECTIONS.includes(section)) {
      errors.push(`${section}: unknown section`);
    }
  }
  const expectedOrder = SPEC_SECTIONS.filter((section) =>
    order.includes(section),
  );
  const actualOrder = order.filter((section) =>
    SPEC_SECTIONS.includes(section),
  );
  if (expectedOrder.join("|") !== actualOrder.join("|")) {
    errors.push(
      `sections: must appear in the order ${SPEC_SECTIONS.join(", ")}`,
    );
  }

  return {
    parsed: {
      title,
      modelId: modelIdMatch?.[1] ?? "",
      tagline: taglineMatch?.[1].trim() ?? "",
      sections,
      order,
    },
    errors,
  };
}

function firstLineMatch(
  body: string,
  pattern: RegExp,
): RegExpMatchArray | null {
  for (const line of body.split("\n")) {
    const match = line.match(pattern);
    if (match) {
      return match;
    }
  }
  return null;
}

/**
 * Parse one Dekho stage line, for example:
 * "1. **The points** (5s): A scatter of points appears."
 * Parsed by hand instead of with one large regular expression, so
 * the accepted format stays obvious and the runtime stays linear.
 */
function parseDekhoStage(line: string): SpecDekhoStage | null {
  let rest = line.trim();
  const numbered = /^\d+\./.exec(rest);
  if (numbered) {
    rest = rest.slice(numbered[0].length).trimStart();
  } else if (rest.startsWith("-")) {
    rest = rest.slice(1).trimStart();
  } else {
    return null;
  }
  if (!rest.startsWith("**")) {
    return null;
  }
  const titleEnd = rest.indexOf("**", 2);
  if (titleEnd <= 2) {
    return null;
  }
  const title = rest.slice(2, titleEnd).trim();
  rest = rest.slice(titleEnd + 2).trimStart();
  const duration = /^\((\d+)s\):/.exec(rest);
  if (!duration) {
    return null;
  }
  const description = rest.slice(duration[0].length).trim();
  if (title.length === 0 || description.length === 0) {
    return null;
  }
  return {
    title,
    durationSeconds: Number(duration[1]),
    description,
  };
}

function parseDekho(
  body: string,
  errors: string[],
): SpecDekhoStage[] {
  const stages: SpecDekhoStage[] = [];
  for (const line of body.split("\n")) {
    const stage = parseDekhoStage(line);
    if (stage) {
      stages.push(stage);
    }
  }
  if (stages.length === 0) {
    errors.push(
      "Dekho stages: must list stages as '**<Title>** (<seconds>s): <what happens>'",
    );
  }
  return stages;
}

function parseKhelo(
  body: string,
  errors: string[],
): SpecKheloControl[] {
  const controls: SpecKheloControl[] = [];
  for (const line of body.split("\n")) {
    const match = line.match(
      /^- `([^`]+)`: \*\*(.+?)\*\*, (slider|toggle|drag)(.*)$/,
    );
    if (!match) {
      continue;
    }
    const [, id, label, type, rest] = match;
    const range = rest.match(/range (-?[\d.]+) to (-?[\d.]+)/);
    const step = rest.match(/step ([\d.]+)/);
    const defaultMatch = rest.match(/default (-?[\d.]+|off|on)/);
    if (type === "slider") {
      if (!range || !step || !defaultMatch) {
        errors.push(
          `Khelo controls: slider "${id}" needs range, step, and default`,
        );
        continue;
      }
      controls.push({
        id,
        label: label.trim(),
        type,
        min: Number(range[1]),
        max: Number(range[2]),
        step: Number(step[1]),
        defaultValue: Number(defaultMatch[1]),
      });
    } else if (type === "toggle") {
      if (!defaultMatch) {
        errors.push(
          `Khelo controls: toggle "${id}" needs a default of on or off`,
        );
        continue;
      }
      controls.push({
        id,
        label: label.trim(),
        type,
        defaultValue: defaultMatch[1] === "on",
      });
    } else {
      controls.push({ id, label: label.trim(), type: "drag" });
    }
  }
  if (controls.length === 0) {
    errors.push(
      "Khelo controls: must list controls as '`<id>`: **<Label>**, <type>, ...'",
    );
  }
  return controls;
}

function parseFormula(
  body: string,
  errors: string[],
): {
  formulaPlain: string;
  lossFormulaPlain: string;
  liveValueKeys: string[];
} {
  const formula = firstLineMatch(body, /^- Formula \(plain\): `([^`]+)`/);
  const loss = firstLineMatch(body, /^- Loss formula: `([^`]+)`/);
  const live = firstLineMatch(body, /^- Live values: (.+)$/);
  if (!formula) {
    errors.push("Formula: must have a 'Formula (plain): `...`' line");
  }
  if (!loss) {
    errors.push("Formula: must have a 'Loss formula: `...`' line");
  }
  const liveValueKeys: string[] = [];
  if (live) {
    for (const part of live[1].split(",")) {
      const key = part.trim().split(" ")[0];
      if (key.length > 0) {
        liveValueKeys.push(key);
      }
    }
  }
  if (liveValueKeys.length === 0) {
    errors.push("Formula: must have a 'Live values: ...' line");
  }
  return {
    formulaPlain: formula?.[1] ?? "",
    lossFormulaPlain: loss?.[1] ?? "",
    liveValueKeys,
  };
}

function parseTrain(
  body: string,
  errors: string[],
): {
  method: string;
  lossName: string;
  defaultLearningRate: number;
  learningRateMin: number;
  learningRateMax: number;
  labControls: string[];
  updateRules: SpecUpdateRule[];
} {
  const method = firstLineMatch(body, /^- Method: (.+)$/);
  const loss = firstLineMatch(body, /^- Loss: (.+)$/);
  const rate = firstLineMatch(body, /^- Default learning rate: ([\d.]+)$/);
  const range = firstLineMatch(
    body,
    /^- Learning rate range: ([\d.]+) to ([\d.]+)$/,
  );
  const lab = firstLineMatch(body, /^- Lab controls: (.+)$/);
  if (!method) {
    errors.push("Train controls: must have a 'Method: ...' line");
  }
  if (!loss) {
    errors.push("Train controls: must have a 'Loss: ...' line");
  }
  if (!rate) {
    errors.push(
      "Train controls: must have a 'Default learning rate: ...' line",
    );
  }
  if (!range) {
    errors.push(
      "Train controls: must have a 'Learning rate range: ... to ...' line",
    );
  }
  if (!lab) {
    errors.push("Train controls: must have a 'Lab controls: ...' line");
  }
  const labControls = lab
    ? lab[1]
        .split(",")
        .map((item) => item.trim().replace(/\.$/, ""))
        .filter((item) => item.length > 0)
    : [];
  const updateRules: SpecUpdateRule[] = [];
  for (const line of body.split("\n")) {
    const match = line.match(/^\s+- ([A-Za-z]+): `([^`]+)`/);
    if (match) {
      updateRules.push({ parameter: match[1], plain: match[2] });
    }
  }
  if (updateRules.length === 0) {
    errors.push(
      "Train controls: must list at least one update rule as '- <parameter>: `<rule>`'",
    );
  }
  return {
    method: method?.[1].trim() ?? "",
    lossName: loss?.[1].trim() ?? "",
    defaultLearningRate: rate ? Number(rate[1]) : Number.NaN,
    learningRateMin: range ? Number(range[1]) : Number.NaN,
    learningRateMax: range ? Number(range[2]) : Number.NaN,
    labControls,
    updateRules,
  };
}

function parseQuiz(body: string, errors: string[]): SpecQuizItem[] {
  const items: SpecQuizItem[] = [];
  for (const line of body.split("\n")) {
    const match = line.match(
      /^- \*\*(.+?)\*\*: (.+?) Correct answer: "([^"]+)"\.?$/,
    );
    if (match) {
      items.push({
        topic: match[1].trim(),
        question: match[2].trim(),
        correctAnswer: match[3],
      });
    }
  }
  if (items.length === 0) {
    errors.push(
      "Quiz topics: must list topics as '- **<Topic>**: <question> Correct answer: \"<answer>\"'",
    );
  }
  return items;
}

function parseChallenges(
  body: string,
  errors: string[],
): SpecChallenge[] {
  const challenges: SpecChallenge[] = [];
  for (const line of body.split("\n")) {
    const match = line.match(
      /^- `([^`]+)`: \*\*(.+?)\*\*, target ([\d.]+), max (\d+) steps, check ([A-Za-z]+)/,
    );
    if (match) {
      challenges.push({
        id: match[1],
        title: match[2].trim(),
        target: Number(match[3]),
        maxSteps: Number(match[4]),
        check: match[5],
      });
    }
  }
  if (challenges.length === 0) {
    errors.push(
      "Challenges: must list challenges as '`<id>`: **<Title>**, target <number>, max <n> steps, check <name>'",
    );
  }
  return challenges;
}

/**
 * Check spec markdown against the format. Returns one error per problem,
 * or an empty list when the spec is structurally valid.
 */
export function validateModelSpecText(markdown: string): string[] {
  return parseSections(markdown).errors;
}

/**
 * Parse spec markdown into a ModelSpec. Throws an Error listing every
 * problem when the spec does not match the format.
 */
export function parseModelSpec(markdown: string): ModelSpec {
  const { parsed, errors } = parseSections(markdown);
  const allErrors = [...errors];

  let modelId: ModelId | null = null;
  if (parsed.modelId.length > 0) {
    if ((MODEL_IDS as readonly string[]).includes(parsed.modelId)) {
      modelId = parsed.modelId as ModelId;
    } else {
      allErrors.push(`Model id: unknown model id "${parsed.modelId}"`);
    }
  }

  const dekhoStages = parsed.sections["Dekho stages"]
    ? parseDekho(parsed.sections["Dekho stages"], allErrors)
    : [];
  const kheloControls = parsed.sections["Khelo controls"]
    ? parseKhelo(parsed.sections["Khelo controls"], allErrors)
    : [];
  const formula = parsed.sections["Formula"]
    ? parseFormula(parsed.sections["Formula"], allErrors)
    : { formulaPlain: "", lossFormulaPlain: "", liveValueKeys: [] };
  const train = parsed.sections["Train controls"]
    ? parseTrain(parsed.sections["Train controls"], allErrors)
    : {
        method: "",
        lossName: "",
        defaultLearningRate: Number.NaN,
        learningRateMin: Number.NaN,
        learningRateMax: Number.NaN,
        labControls: [],
        updateRules: [],
      };
  const quiz = parsed.sections["Quiz topics"]
    ? parseQuiz(parsed.sections["Quiz topics"], allErrors)
    : [];
  const challenges = parsed.sections["Challenges"]
    ? parseChallenges(parsed.sections["Challenges"], allErrors)
    : [];

  if (allErrors.length > 0 || modelId === null) {
    throw new Error(`Invalid model spec: ${allErrors.join("; ")}`);
  }

  return {
    modelId,
    title: parsed.title.replace(/ spec$/, ""),
    tagline: parsed.tagline,
    sections: parsed.sections,
    dekhoStages,
    kheloControls,
    formulaPlain: formula.formulaPlain,
    lossFormulaPlain: formula.lossFormulaPlain,
    liveValueKeys: formula.liveValueKeys,
    trainMethod: train.method,
    trainLossName: train.lossName,
    defaultLearningRate: train.defaultLearningRate,
    learningRateMin: train.learningRateMin,
    learningRateMax: train.learningRateMax,
    trainLabControls: train.labControls,
    updateRules: train.updateRules,
    quiz,
    challenges,
  };
}

/**
 * Check a parsed spec against its model content file. Returns one error
 * per mismatch, or an empty list when the spec and the content agree.
 */
export function validateSpecAgainstContent(
  spec: ModelSpec,
  content: ModelContent,
): string[] {
  const errors: string[] = [];
  if (spec.modelId !== content.id) {
    errors.push(
      `id: spec says ${spec.modelId} but content says ${content.id}`,
    );
  }
  if (spec.title !== content.title) {
    errors.push(
      `title: spec says "${spec.title}" but content says "${content.title}"`,
    );
  }
  if (spec.tagline !== content.tagline) {
    errors.push("tagline: spec and content disagree");
  }

  const contentStages = content.dekho.stages;
  if (spec.dekhoStages.length !== contentStages.length) {
    errors.push(
      `dekho.stages: spec lists ${spec.dekhoStages.length} stages but content lists ${contentStages.length}`,
    );
  }
  spec.dekhoStages.forEach((stage, index) => {
    const expected = contentStages[index];
    if (!expected) {
      return;
    }
    if (stage.title !== expected.title) {
      errors.push(
        `dekho.stages[${index}].title: spec says "${stage.title}" but content says "${expected.title}"`,
      );
    }
    if (stage.durationSeconds !== expected.durationSeconds) {
      errors.push(
        `dekho.stages[${index}].durationSeconds: spec says ${stage.durationSeconds} but content says ${expected.durationSeconds}`,
      );
    }
  });

  const contentControls = content.khelo.controls;
  if (spec.kheloControls.length !== contentControls.length) {
    errors.push(
      `khelo.controls: spec lists ${spec.kheloControls.length} controls but content lists ${contentControls.length}`,
    );
  }
  spec.kheloControls.forEach((control, index) => {
    const expected = contentControls[index];
    if (!expected) {
      return;
    }
    const path = `khelo.controls[${index}]`;
    if (control.id !== expected.id) {
      errors.push(
        `${path}.id: spec says "${control.id}" but content says "${expected.id}"`,
      );
    }
    if (control.type !== expected.type) {
      errors.push(
        `${path}.type: spec says "${control.type}" but content says "${expected.type}"`,
      );
    }
    if (control.type === "slider") {
      if (control.min !== expected.min) {
        errors.push(
          `${path}.min: spec says ${control.min} but content says ${expected.min}`,
        );
      }
      if (control.max !== expected.max) {
        errors.push(
          `${path}.max: spec says ${control.max} but content says ${expected.max}`,
        );
      }
      if (control.step !== expected.step) {
        errors.push(
          `${path}.step: spec says ${control.step} but content says ${expected.step}`,
        );
      }
    }
    if (control.defaultValue !== expected.defaultValue) {
      errors.push(
        `${path}.defaultValue: spec says ${String(control.defaultValue)} but content says ${String(expected.defaultValue)}`,
      );
    }
  });

  if (spec.formulaPlain !== content.samjho.formula.plain) {
    errors.push(
      `samjho.formula.plain: spec says "${spec.formulaPlain}" but content says "${content.samjho.formula.plain}"`,
    );
  }
  if (spec.lossFormulaPlain !== content.samjho.lossFormula.plain) {
    errors.push(
      `samjho.lossFormula.plain: spec says "${spec.lossFormulaPlain}" but content says "${content.samjho.lossFormula.plain}"`,
    );
  }
  const contentLiveKeys = content.samjho.formula.liveValues.map(
    (value) => value.key,
  );
  const contentLossKeys = content.samjho.lossFormula.liveValues.map(
    (value) => value.key,
  );
  const expectedLiveKeys = [...contentLiveKeys, ...contentLossKeys];
  if (spec.liveValueKeys.join(",") !== expectedLiveKeys.join(",")) {
    errors.push(
      `formula.liveValues: spec lists ${spec.liveValueKeys.join(", ")} but content lists ${expectedLiveKeys.join(", ")}`,
    );
  }

  if (spec.trainMethod !== content.train.method) {
    errors.push(
      `train.method: spec says "${spec.trainMethod}" but content says "${content.train.method}"`,
    );
  }
  if (spec.trainLossName !== content.train.lossName) {
    errors.push(
      `train.lossName: spec says "${spec.trainLossName}" but content says "${content.train.lossName}"`,
    );
  }
  if (spec.defaultLearningRate !== content.train.defaultLearningRate) {
    errors.push(
      `train.defaultLearningRate: spec says ${spec.defaultLearningRate} but content says ${content.train.defaultLearningRate}`,
    );
  }
  if (spec.learningRateMin !== content.train.learningRateMin) {
    errors.push(
      `train.learningRateMin: spec says ${spec.learningRateMin} but content says ${content.train.learningRateMin}`,
    );
  }
  if (spec.learningRateMax !== content.train.learningRateMax) {
    errors.push(
      `train.learningRateMax: spec says ${spec.learningRateMax} but content says ${content.train.learningRateMax}`,
    );
  }
  spec.updateRules.forEach((rule, index) => {
    const expected = content.train.updateRules[index];
    if (!expected) {
      return;
    }
    if (rule.parameter !== expected.parameter) {
      errors.push(
        `train.updateRules[${index}].parameter: spec says "${rule.parameter}" but content says "${expected.parameter}"`,
      );
    }
    if (rule.plain !== expected.plain) {
      errors.push(
        `train.updateRules[${index}].plain: spec says "${rule.plain}" but content says "${expected.plain}"`,
      );
    }
  });
  if (spec.updateRules.length !== content.train.updateRules.length) {
    errors.push(
      `train.updateRules: spec lists ${spec.updateRules.length} rules but content lists ${content.train.updateRules.length}`,
    );
  }

  if (spec.quiz.length !== content.quiz.length) {
    errors.push(
      `quiz: spec lists ${spec.quiz.length} topics but content lists ${content.quiz.length} questions`,
    );
  }
  spec.quiz.forEach((item, index) => {
    const expected = content.quiz[index];
    if (!expected) {
      return;
    }
    if (item.topic !== expected.topic) {
      errors.push(
        `quiz[${index}].topic: spec says "${item.topic}" but content says "${expected.topic}"`,
      );
    }
    const expectedAnswer = expected.options[expected.correctOptionIndex];
    if (item.correctAnswer !== expectedAnswer) {
      errors.push(
        `quiz[${index}].correctAnswer: spec says "${item.correctAnswer}" but content says "${expectedAnswer}"`,
      );
    }
  });

  if (spec.challenges.length !== content.challenges.length) {
    errors.push(
      `challenges: spec lists ${spec.challenges.length} challenges but content lists ${content.challenges.length}`,
    );
  }
  spec.challenges.forEach((challenge, index) => {
    const expected = content.challenges[index];
    if (!expected) {
      return;
    }
    const path = `challenges[${index}]`;
    if (challenge.id !== expected.id) {
      errors.push(
        `${path}.id: spec says "${challenge.id}" but content says "${expected.id}"`,
      );
    }
    if (challenge.title !== expected.title) {
      errors.push(
        `${path}.title: spec says "${challenge.title}" but content says "${expected.title}"`,
      );
    }
    if (challenge.target !== expected.target) {
      errors.push(
        `${path}.target: spec says ${challenge.target} but content says ${expected.target}`,
      );
    }
    if (challenge.maxSteps !== expected.maxSteps) {
      errors.push(
        `${path}.maxSteps: spec says ${challenge.maxSteps} but content says ${expected.maxSteps}`,
      );
    }
    if (challenge.check !== expected.check) {
      errors.push(
        `${path}.check: spec says "${challenge.check}" but content says "${expected.check}"`,
      );
    }
  });

  return errors;
}
