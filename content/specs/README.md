# Spec sheets

One spec sheet per model, the one-page plan for that model lab, written
before any lab UI is built.

- `TEMPLATE.md` is the blank form. Copy it to `<model-id>.md` and fill in
  every section. Every section is required, in the same order: Overview,
  Dekho stages, Khelo controls, Formula, Train controls, Quiz topics,
  Challenges.
- `linear.md` is the completed spec for Linear Regression. It is the
  reference example for every later model.

## Rules

- A spec never invents numbers. Every stage, control, formula, learning
  rate, quiz answer, and challenge target must match the model content
  file in `content/models/<model-id>.json` and the model module in
  `src/lib/models/<model-id>.ts`. Worked numbers in a spec are checked
  against the model module in tests.
- A spec missing a required section, or with an empty section, fails
  validation. A spec whose numbers disagree with its content file fails
  the cross-check.

## Validation

The parser and checks live in `src/lib/specs/model-spec.ts`:

- `validateModelSpecText(markdown)` checks the structure: heading, model
  id, tagline, and all seven sections present, non-empty, and in order.
- `parseModelSpec(markdown)` parses a spec into a typed `ModelSpec`, and
  throws an error listing every problem when it does not match the format.
- `validateSpecAgainstContent(spec, content)` checks a parsed spec
  against its model content file and returns one error per mismatch.

Run the checks with `npm test`. The spec tests in
`src/lib/specs/model-spec.test.ts` cover the template, the completed
Linear Regression spec, and the failure cases.
