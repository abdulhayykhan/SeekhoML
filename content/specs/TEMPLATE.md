# <Model title> spec

Model id: `<model-id>`
Tagline: <One sentence that says what the learner will be able to do.>

## Overview

What belongs here: a short paragraph that says what the model does, what
the learner will be able to do after the lab, and what data the lab uses.
Name the model parameters and the loss in plain words. Keep it to three
or four sentences, and do not repeat the formula here, that lives in the
Formula section.

<Write the overview here.>

## Dekho stages

What belongs here: the animated walkthrough the learner watches first.
List 3 to 6 stages, in the order they play, one line each, in this exact
format, with the stage length in seconds and one sentence on what the
learner sees:

1. **<Stage title>** (<seconds>s): <What the learner sees in this stage.>
2. **<Stage title>** (<seconds>s): <What the learner sees in this stage.>
3. **<Stage title>** (<seconds>s): <What the learner sees in this stage.>

Every stage needs a short title, a duration from 1 to 60 seconds, and a
description. The stages must match the Dekho stages in the model content
file, `content/models/<model-id>.json`.

## Khelo controls

What belongs here: every control the learner can move in the playground,
one line each, in this exact format. A slider needs its range, step, and
default. A toggle needs its default, on or off. A drag control needs no
numbers:

- `<control-id>`: **<Label>**, slider, range <min> to <max>, step <step>, default <value>.
- `<control-id>`: **<Label>**, toggle, default off.
- `<control-id>`: **<Label>**, drag.

List at least 2 controls. The control ids, types, ranges, steps, and
defaults must match the Khelo controls in the model content file.

## Formula

What belongs here: the model formula and the loss formula, each once in
plain text and once in KaTeX, plus every live value the formula panel
shows. Use this exact format:

- Formula: `<formula as shown, for example y = mx + c>`
- Formula (plain): `<same formula in plain text, for example y = m * x + c>`
- Formula (KaTeX): `<same formula in KaTeX, for example y = mx + c>`
- Loss formula: `<loss in plain text, for example MSE = (1 / n) * sum((y - prediction) ^ 2)>`
- Loss formula (KaTeX): `<loss in KaTeX>`
- Live values: <key> (<Label>), <key> (<Label>).

The plain formulas and the live value keys must match the Samjho formula
and loss formula in the model content file.

## Train controls

What belongs here: how training works and what the learner controls while
it runs. Use this exact format:

- Method: <training method, for example gradient-descent>
- Loss: <loss name, for example MSE>
- Default learning rate: <number>
- Learning rate range: <min> to <max>
- Lab controls: Step, Play, Speed, Reset.
- Update rules:
  - <parameter>: `<update rule in plain text>`
  - <parameter>: `<update rule in plain text>`

Then add one worked training step with numbers checked against the model
module, and one caution about what goes wrong when a setting is far too
large or too small. The method, loss, learning rate, range, and update
rules must match the Train settings in the model content file.

## Quiz topics

What belongs here: one line per quiz question, 5 to 8 lines, one per
topic, in the order the questions appear, in this exact format:

- **<Topic>**: <Question in full.> Correct answer: "<Correct option text>".

Then add a short "Worked checks" paragraph that shows the arithmetic
behind every question that has a worked number, so a reviewer can check
each answer without running the lab. The topics and correct answers must
match the quiz questions in the model content file.

Worked checks: <Show each worked number here.>

## Challenges

What belongs here: the interactive challenges, 2 to 3 of them, one line
each, in this exact format, with the target number, the step limit, and
the checker function that decides pass or fail:

- `<challenge-id>`: **<Title>**, target <number>, max <steps> steps, check <check function name>.

Add one sentence after each line if the challenge needs a hint about how
to approach it. The ids, targets, step limits, and check names must match
the challenges in the model content file.
