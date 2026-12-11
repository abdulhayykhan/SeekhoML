"use client";

/**
 * FirstTimeGuide, Phase 6 Step 6.3.
 *
 * Small shared panels that fix what a simulated first-time
 * walkthrough found confusing. KheloGuide defines the words on the
 * Khelo controls in plain English and says which choices carry into
 * the later steps, so the link from Khelo to Train Karo and Test
 * Karo is never silent. TrainGoal states the goal of Train Karo up
 * front and names the training method in plain words, never as the
 * raw method id from the content file. No real users were observed
 * for this step, the walkthrough was simulated.
 */

export interface KheloTerm {
  term: string;
  meaning: string;
}

export interface KheloGuideProps {
  terms: readonly KheloTerm[];
  carryOver: string;
}

export function KheloGuide({ terms, carryOver }: KheloGuideProps) {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <section
        aria-label="Words in this step"
        className="lab-glass border-2 px-4 py-4"
        style={{ borderColor: "#818cf8" }}
      >
        <h3 className="text-base font-semibold text-foreground">
          Words in this step
        </h3>
        <dl className="mt-2 space-y-2 text-sm leading-6 text-muted">
          {terms.map(({ term, meaning }) => (
            <div key={term}>
              <dt className="inline font-semibold text-foreground">
                {term}:{" "}
              </dt>
              <dd className="inline">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section
        aria-label="What carries over"
        className="lab-glass border-2 px-4 py-4"
        style={{ borderColor: "#818cf8" }}
      >
        <h3 className="text-base font-semibold text-foreground">
          What carries over
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">{carryOver}</p>
      </section>
    </div>
  );
}

const PLAIN_METHODS: Record<string, string> = {
  "gradient-descent":
    "gradient descent, which takes small steps that lower the loss",
  "greedy-splitting":
    "greedy splitting, which picks the best split it can see now",
  "distance-voting":
    "distance voting, which lets the nearest points vote",
  "lloyds-iterations":
    "Lloyd iterations, which repeat two moves: assign each point to its nearest centre, then move each centre to the mean of its points",
};

/** The training method in plain words, never the raw content id. */
export function plainMethodName(method: string): string {
  return PLAIN_METHODS[method] ?? method.replaceAll("-", " ");
}

export interface TrainGoalProps {
  goal: string;
  method: string;
  lossName: string;
  detail?: string;
  /**
   * Set when the points carried over from Khelo make the goal
   * impossible (audit B2). Shown as an alert with a reset action,
   * so the learner is never trapped by a goal they cannot reach.
   */
  warning?: string;
  onResetPoints?: () => void;
}

export function TrainGoal({
  goal,
  method,
  lossName,
  detail,
  warning,
  onResetPoints,
}: TrainGoalProps) {
  return (
    <div
      className="lab-glass mt-3 border-2 px-4 py-4"
      style={{ borderColor: "#fbbf24" }}
    >
      <h3 className="text-base font-semibold text-foreground">Your goal</h3>
      <p className="mt-1 text-base leading-7 text-foreground">{goal}</p>
      <p className="mt-2 text-base leading-7 text-muted">
        {`Training uses ${plainMethodName(method)} on ${lossName}.`}
        {detail ? ` ${detail}` : ""}
      </p>
      {warning ? (
        <div
          role="alert"
          className="mt-3 rounded-lg border-2 border-[#f87171] bg-[#f87171]/10 px-4 py-3"
        >
          <p className="text-base leading-7 text-foreground">{warning}</p>
          {onResetPoints ? (
            <button
              type="button"
              onClick={onResetPoints}
              className="mt-3 rounded-lg border-2 border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground"
            >
              Reset points to the starting set
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
