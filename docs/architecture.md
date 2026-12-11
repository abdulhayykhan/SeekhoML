# Architecture

SeekhoML is a Next.js 16 App Router app in TypeScript. All ML runs in the
browser in plain TypeScript. There is no backend ML in V1 and no database.
Progress is stored in the browser localStorage.

## Stack

- Next.js 16.5.1 (App Router), React 19.3.1, TypeScript
- Tailwind CSS 4.3.3, dark lab theme on `#0a0f1e`
- D3.js + Canvas for charts, KaTeX for formulas, Framer Motion for
  animation
- Vitest 5.1.2 + Testing Library for tests
- Vercel only for hosting. Every push to `main` auto-deploys.

## Routes

| Route | What it is |
| ----- | ---------- |
| `/` | Home page: SaaS-style landing page with the model map |
| `/design-system` | Live theme reference: tokens, step accents, buttons, cards, chart series, sliders |
| `/models/[slug]` | Lab for one model, step from the `?step=` search param. `linear`, `logistic`, `decision-tree`, `knn`, and `kmeans` have labs; other slugs are checked in `src/proxy.ts` before streaming and return the branded 404 page with a real 404 status, with `notFound()` in the page as a second guard |
| `/models/k-means` | Permanent redirect to `/models/kmeans`, defined in `next.config.ts`, so the guessed hyphenated slug opens the K-Means lab |
| `/foundations/[slug]` | Mini-lab for one foundations topic, step from the `?step=` search param. `train-test-split`, `overfitting-underfitting`, `bias-variance`, and `loss-curve` have mini-labs; unknown slugs are checked in `src/proxy.ts` before streaming and return the branded 404 page with a real 404 status, with `notFound()` in the page as a second guard |
| `/about` | About page: what SeekhoML is, the five steps, what is inside, feedback link to the repository issue tracker |
| `/sitemap.xml` | Sitemap from `src/app/sitemap.ts`: home, About, all 5 model labs, all 4 foundations mini-labs |
| `/robots.txt` | Robots rules from `src/app/robots.ts`: crawl allowed, `/design-system` kept out, sitemap named |
| `/og-image.svg` | 1200 by 630 share image from `public/og-image.svg`, five step colours on dark navy. Some platforms ignore SVG share images; a 1200 by 630 PNG render was prepared in audit group 7 but is not shipped, because the snapshot push flow cannot carry binary files. See the README Logo section for the GitHub web upload and metadata switch |
| any unmatched route | Branded 404 page from `src/app/not-found.tsx`, in the SeekhoML theme with the five step colours |
| `/icon.svg` | Site icon, from `src/app/icon.svg` |
| `/apple-icon.svg` | Apple touch icon, from `public/apple-icon.svg` |

`generateStaticParams()` in the lab route returns one param per id in
`MODEL_IDS`, so all five MVP model slugs are pre-rendered. The
foundations route does the same with `FOUNDATION_IDS` from
`src/lib/foundations/foundations.ts`.

## App Router layout

- `src/lib/site.ts` holds the shared public constants: live URL,
  repository and feedback URLs, and the model and foundations lab
  paths, so metadata, sitemap, robots, footer, and About agree.
- `src/app/layout.tsx` sets the launch metadata (canonical base,
  title template, Open Graph and Twitter cards with `/og-image.svg`),
  icons (`/icon.svg` and `/apple-icon.svg`), the Geist fonts, and the viewport
  (`device-width`, initial scale 1) for phone rendering. It imports
  `globals.css` only. KaTeX CSS lives with the lazy KaTeX chunk, so
  the home and About pages do not download it.
- `src/app/globals.css` holds the design tokens as CSS variables and the
  glassmorphism styles (`.lab-glass`), plus the neubrutalist button and
  card styles.
- `src/app/page.tsx` is the home page, a server component since
  audit group 6. Static copy renders on the server, and only the
  progress islands and FAQ toggles in
  `src/components/home/HomeProgress.tsx` are client components.
  The fade-up animation is plain CSS in `globals.css`, so the home
  and About pages download no Framer Motion. The progress island
  reads progress with `readProgress()` after mount, showing a neutral loading placeholder
  that reserves the progress panel space until then, so saved
  progress never flashes as zero. It shows the overall progress
  summary (completion ring across all 9 labs, total challenges
  passed, and day streak) derived by `overallProgress()` in
  `src/lib/home/overall-progress.ts`, and "Continue where you left
  off" for the last active lab, model or foundations, with distinct
  all labs complete and finished lab messages when no lab is partly
  done. The progress panel exports progress as JSON and resets it
  after an inline confirm. Import reads an exported JSON file,
  validates it strictly with `parseProgressImport`, rejects corrupt
  or unknown files with a clear error that leaves progress
  untouched, drops and names unknown entries, and replaces progress
  only after an explicit confirm. Blocked
  storage shows the one-time `ProgressStorageNotice`. Home and About
  start with a skip link to `#main-content`. Its
  sections (hero, how it works, features, model map, foundations, why
  SeekhoML is different, free note, FAQ, footer) draw their copy from
  `src/lib/home/landing.ts` and `src/lib/home/model-map.ts`.

## Design tokens

`src/lib/design-tokens.ts` is the single source of truth for the theme:
the five step ids and order, the locked step accents (Dekho teal
`#2dd4bf`, Khelo indigo `#818cf8`, Samjho violet `#a78bfa`, Train amber
`#fbbf24`, Test green `#4ade80`), lab colours, chart colours, fonts, and
the neubrutalism and glass tokens (border widths, hard shadows, radii,
blur, inner glow) and motion durations. The same values are mirrored as
CSS variables in `src/app/globals.css`.

## LabShell and StepNav

`src/components/lab/LabShell.tsx` is the reusable shell around every
model lab and foundations mini-lab. It knows nothing about any single
lab: it receives the title, tagline, lab id, and one panel of content
per step, and renders the five steps in the locked order with their
accent colours.

- The current step lives in the `?step=` search param and defaults to
  Dekho. Browser back to the entry URL with no step param, or an
  invalid param, returns to Dekho. Clicking the current step adds
  no duplicate history entry.
- Navigation is free backwards and to any step already visited, and
  forward only one step at a time through the Next Step button.
  Completed steps from saved progress, plus the step after the
  furthest completed one, are always reachable, so re-entering a
  lab at Dekho never locks completed steps. Locked steps carry the
  hint "Finish earlier steps to unlock" as a title and screen
  reader text.
- A step change moves focus to the step heading (tabIndex -1),
  scrolls to the top of the shell, instant under reduced motion,
  and announces "Step N of 5" plus the step label in a polite live
  region. First mount never steals focus. Labs start with a skip
  link to `#lab-content`, and home and About start with a skip link
  to `#main-content`. While Test Karo is incomplete, the shell
  states beside Finish lab that Test completes on a submitted quiz
  attempt, a passed challenge, or a given-up challenge, and the
  shell shows the one-time storage failure notice when the caller
  reports progress cannot be saved.
- `src/components/lab/lab-session.tsx` is the in-session store
  LabShell provides for one lab visit. QuizEngine and
  ChallengePanel save snapshots there on every change and restore
  them on remount, so in-progress quiz state, finished results,
  challenge attempts, and give-ups survive step changes in every
  lab. The session also carries shell step selection, so quiz
  review links switch step in page instead of reloading and
  destroying results. It is memory only: a reload starts a fresh
  quiz, while saved progress still applies.
- Leaving a step through Next, or finishing from the last step, reports
  that step through `onStepComplete` so the caller can save it to
  progress. Going back never completes a step.
- `src/components/lab/StepNav.tsx` renders the step navigation. Clicks
  to a step that has not been reached yet are blocked.
- The pure navigation rules (parse the step param, next and previous
  step, reachable steps, furthest visited step) live in
  `src/lib/lab/navigation.ts` and are tested without rendering.

## Viewport-fit layout, audit fix pass group 4

ABDI requirement: on any device size, the interactive core of a lab
step, primary visual, main controls, key live value, and step
navigation, fits one screen without scrolling to operate it. Long
reading, tables, explanations, quiz review, and secondary panels may
scroll. The contract is shared, so all 9 labs and all 5 step types
follow it:

- Shell: compact header row, one line tagline on phones, one row
  StepNav at every width with 44px targets and readable Done badges
  (finding 31), and Back and Next in a sticky bottom bar. Locked
  steps use bright muted text, never half opacity, and muted text
  and chart axes are `#a8b6c8`, AA on background, surface, and
  raised surface (B19, ratios computed in tests).
- Charts: the `lab-chart-fit` frame in `globals.css` sets width to
  the smaller of the column width and the width that makes the
  chart exactly `--chart-max-height` tall at `--chart-aspect`, so
  aspect is preserved with no letterbox bands (finding 10). Caps:
  Dekho 42dvh, ScatterPlot 38dvh, LossChart 30dvh, CostExplorer and
  CompareMode 28dvh, foundations curves 32dvh. Their svgs are
  `h-auto w-full`. ScatterPlot frames are centred and use the full
  column width up to the cap, never a left half (B19).
- Dekho: capped chart beside stage text, live loss, Play, Pause,
  Replay, Step, stage dots, speed 0.5x, 1x, 2x, and a progress bar
  on wide screens, compactly stacked on narrow ones.
- Khelo: chart, sliders side by side, live value, and resets come
  before the guide cards (B19). The guide is a collapsible
  disclosure that starts open, after the core. Draggable charts
  carry a short keyboard hint. Reset points keeps slider values
  and says so, Reset all restores points and sliders, in model
  labs and foundations alike.
- Samjho: sentences stay at most 20 words, formula panels sit side
  by side on wide screens, breakdown tables scroll inside 38dvh,
  and the layout leaves room for live inputs in a later group.
- Train Karo: compact goal with an explicit Goal met badge, rule
  chips, compact TrainControls, step mechanics in a disclosure,
  capped loss chart or compact tree, and live loss or metric.
  History, cost, and compare stay secondary below the core.
- Test Karo: question, options in two columns on wide screens with
  44px targets, compact feedback, and compact challenge cards.
  Results and review may scroll. Progress, quiz, and challenge
  behaviour are unchanged by this group.
- Classification charts (B10): Logistic, KNN, Decision Tree, and
  K-Means Dekho and Khelo use padded domains, wider margins with
  tick labels inside the plot, a visible Class 0 and Class 1 or
  Cluster 0 and Cluster 1 legend, points inside the plot, and the
  Dekho line clipped to the plot area. Linear keeps its standard
  domain.
- Glass and loading: blur is 8px, dropped on large glass panels at
  640px and below while the gradient and border stay (finding
  30). The LabLoader fallback is a skeleton in the compact shell
  shape reserving nav, chart, and controls height (finding 40).
- Verification and exception: jsdom class and style assertions in
  `src/components/lab/audit-fixes-group4.test.tsx` cover every
  step type in all 9 labs, dvh caps, compact nav, sticky step bar,
  guide order, reset scope, goal met, contrast values, and the
  loader skeleton. That is not a real browser measurement.
  Playwright is not installed in this environment, and installing
  it is a later audit group decision, so no real viewport height
  claim is made from jsdom. The core is sized for typical desktop,
  laptop, tablet, and phone heights. At 320 by 568 the chart, main
  controls, live value, and sticky Next stay reachable together,
  but stage descriptions, guides, tables, mechanics, history,
  cost, compare, and quiz review may need a short scroll in some
  steps, instead of unreadable text or targets below 44px.

`src/components/lab/LinearLab.tsx` is the Linear Regression lab. It owns
the draggable points, the slope and intercept, and the training state,
and passes one panel per step to `LabShell`. Its Dekho panel is
`src/components/lab/DekhoPlayer.tsx` (Phase 2 Step 2.2): an animated
walkthrough driven by the Dekho stages in the content file, with the
stage maths in `src/lib/lab/dekho.ts`. The first line is y = x, the
best fit is the least squares line through the lab points, and the MSE
shown is computed through the shared linear model module, so it can
never disagree with the other steps. Its Train panel is
`src/components/lab/TrainMechanics.tsx` (Phase 2 Step 2.5): the
mechanics of each gradient descent step from `src/lib/lab/train.ts`,
forward pass, loss, gradients, and parameter update, all computed
through the shared linear model module, plus a plain English loss
status and a divergence warning. Play stops by itself at 100 steps
or when a step grows the loss.

`src/components/lab/LogisticLab.tsx` is the Logistic Regression lab,
built from the Linear Regression template in Phase 3. It owns the
draggable points, the weight, bias, and threshold, and the training
state, and passes one panel per step to `LabShell`. Its Dekho panel
reuses `DekhoPlayer` with the logistic visual state from
`src/lib/lab/dekho-logistic.ts`, a sigmoid curve, and a log loss
label: the first boundary is w = 1, b = -2 at x = 2, and the fitted
boundary is w = 1, b = -3.5 at x = 3.5. Its Khelo panel uses the
shared ScatterPlot with the sigmoid curve as the line, and its Samjho
numbers come from `src/lib/lab/samjho-logistic.ts`. Its Train panel
reuses `TrainControls`, `LossChart`, and `TrainMechanics` with
variant "logistic", with the mechanics from
`src/lib/lab/train-logistic.ts`.

`src/components/lab/KnnLab.tsx` is the K-Nearest Neighbours lab,
built from the same template in Phase 3. It owns the training
points with their classes, K, the draggable test point, and the
voting state, and passes one panel per step to `LabShell`. Its
Dekho panel reuses `DekhoPlayer` with the KNN visual state from
`src/lib/lab/dekho-knn.ts`: the test point at (3, 2.5) appears as
an amber diamond and is linked to its nearest neighbours, with
the vote flipping from class 1 at K = 1 to class 0 at K = 3. Its
Khelo panel uses the shared ScatterPlot with class colours, a
draggable test point, and ringed nearest neighbours, and its
Samjho numbers come from `src/lib/lab/samjho-knn.ts`. Its Train
panel reuses `TrainControls` without a learning rate, because KNN
has no learning rate, and reveals the neighbours one by one with
a live vote tally, with the voting steps from
`src/lib/lab/train-knn.ts`. There is no `TrainMechanics` view,
because there is no gradient step to show.

`src/components/lab/DecisionTreeLab.tsx` is the Decision Tree lab,
built from the same template in Phase 3. It owns the training
points with their classes, the feature and threshold the learner
picks for a manual split, the max depth, the draggable test point,
and the training state, and passes one panel per step to
`LabShell`. Its Dekho panel reuses `DekhoPlayer` with the tree
visual state from `src/lib/lab/dekho-decision-tree.ts`: the first
split at x1 <= 3 drops the error from 0.67 to 0.17, the second
split at x2 <= 3 on the left side drops it to 0.00, and the
pruning stage shows that a deeper tree adds no split. Its Khelo
panel uses the shared ScatterPlot with class colours and a
draggable test point, plus a TreeView of the full tree at the
chosen max depth, and its Samjho numbers come from
`src/lib/lab/samjho-decision-tree.ts`. Its Train panel reuses
`TrainControls` without a learning rate, because a tree has no
learning rate, and grows the tree one split at a time with the
entropy and information gain of each split, with the steps from
`src/lib/lab/train-decision-tree.ts`, a live loss chart, a
TreeView of the trained tree, and a pruning note. There is no
`TrainMechanics` view, because there is no gradient step to show.

`src/components/lab/KMeansLab.tsx` is the K-Means lab, built from
the same template in Phase 3. It owns the training points, K, the
draggable test point, and the training state, and passes one panel
per step to `LabShell`. Its Dekho panel reuses `DekhoPlayer` with
the K-Means visual state from `src/lib/lab/dekho-kmeans.ts`: the
starting centroids at (1, 1) and (6, 7) appear as amber squares,
the points are coloured by cluster, and the WCSS falls from 26
to 11 when the centroids move to (1.5, 2) and (5.5, 6). Its Khelo
panel uses the shared ScatterPlot with cluster colours, amber
square centroids, and a draggable test point, and its Samjho
numbers come from `src/lib/lab/samjho-kmeans.ts`. Its Train panel
reuses `TrainControls` without a learning rate, because K-Means
has no learning rate, and runs one Lloyd iteration at a time with
the centroids before and after each step, with the steps from
`src/lib/lab/train-kmeans.ts` and a live WCSS chart. There is no
`TrainMechanics` view, because there is no gradient step to show.

## Shared lab components

In `src/components/`, each component covers one lab concern and is used
by the lab panels:

- `ScatterPlot.tsx`: draggable points, touch aware (pointer events with
  pointer capture, 16 rendered pixel touch hit radius, cancelled touch
  resets the drag), sized by a `ResizeObserver` on an outer aspect
  ratio frame, never on the bordered plot it sizes, so the measurement
  cannot feed back and collapse the chart (audit B1). Zero or tiny
  measured widths are ignored and a later normal width restores the
  size. The canvas backing store scales by devicePixelRatio, and
  touchAction is pan-y until a press grabs a point, then none for
  that drag. With `showErrors` it
  draws one vertical dashed line per point from the point to the
  fitted line, so the learner sees each point error. With
  `pointClasses` it draws the points in cluster colours (up to four
  clusters), with `centroids` it draws amber squares for the K-Means
  centroids, with `testPoint` it draws a draggable amber diamond, and
  with `highlightIndices` it rings the nearest neighbours in amber.
- `src/components/lab/DekhoPlayer.tsx`: the Dekho animated walkthrough.
  Play, Pause, Replay, Step forward, Step back, and a stage indicator.
  The chart is a plain SVG with points, the line, and vertical error
  lines; reduced motion disables autoplay and steps manually. With
  `pointClasses` it colours the points by class, and a visual state
  with a test point draws the amber diamond and links to its
  nearest neighbours. A visual state with `centroids` draws amber
  crosses for the K-Means centroids, and a visual state with its own
  `pointClasses` colours the points by cluster for that stage only.
- `LossChart.tsx`: the live loss curve from one plotted history,
  upgraded in Phase 4 Step 4.2. Hover, tap, or click a point to
  read its exact step and value, or use the inspect slider below
  the chart, one keyboard stop instead of one per point. The green
  ring is the minimum of the current history, labelled with step
  and value in the legend, and a status line reads the trend in
  plain English. Callers name the value and the step (MSE, log
  loss, classification error, WCSS, test MSE by degree, running
  total by training set, train loss by epoch) and the step number
  of the first history entry, 1 for model labs that record the loss
  after each step and 0 for epoch and degree histories. The best
  point and the status come from `src/lib/lab/loss-status.ts`,
  which reads the exact plotted array: more than 1 percent better
  on the last step is falling well, 0.1 to 1 percent is falling
  slowly, within 0.1 percent has stopped improving, more than
  0.1 percent worse is diverging, one point claims no trend, and
  reaching zero is converged. Callers can override the trend words
  where they would mislead, test MSE rising again as the
  overfitting signal and a running total settling as sets arrive.
  The two line chart in `LossCurveLab.tsx` uses the same helpers
  for its best validation marker, epoch readout, and validation
  status. KNN and Train / Test Split plot no loss curve, so they
  have no LossChart and no faked curve.
- `src/components/lab/CostExplorer.tsx` and
  `src/lib/lab/cost-explorer.ts`: the cost function explorer,
  Phase 4 Step 4.3, in the Linear Regression and Logistic
  Regression Train steps. The helper builds one dimensional slices
  through the cost surface from the shared model module `loss()` on
  the current points: slope or intercept holding the other trained
  value fixed, and weight or bias the same way. The component marks
  the current trained values with an amber dot and the slice best
  with a green ring. Linear slice bests are exact conditional
  minima and the note names the joint least squares line computed
  from the points, or says no single best line exists when every x
  is the same. Logistic slice bests are grid search results over
  the shown range and are labelled as such, and separable points
  carry the note that no finite best weight and bias exist.
  Inspecting by hover, tap, or slider reads exact losses from the
  helper. A training step, a reset, or changed points rebuild the
  slice and clear the inspected value. The chart top is capped
  when far values would flatten the bowl, and the cap is stated in
  text under the chart.
- `src/components/lab/CompareMode.tsx` and
  `src/lib/lab/compare.ts`: compare mode, Phase 4 Step 4.4, in the
  Linear Regression and Logistic Regression Train steps. The
  learner picks two learning rates with sliders or presets and
  runs both side by side from the same start (m = 0, c = 0 or
  w = 0, b = 0) on the current points, step by step through the
  shared model module, to the same 100 step cap as the main run
  or the first step that grows the loss, which marks that curve
  diverged. Two labelled curves share one chart with a legend, a
  summary line per setting (final loss, steps run, status), and a
  takeaway generated from the actual numbers. Hover, tap, or the
  inspect slider reads both values at a step; an ended curve holds
  its final value and is labelled ended. It is a sandbox: fresh
  states only, no write to the trained state, challenge loss, or
  progress, and no apply step. Changing a rate or the points
  clears the run. The chart top is capped at the lower of the two
  peaks when a diverged curve would flatten the other, and the
  cap is stated. Only the gradient labs have compare mode for
  now, because they are the labs with a step by step loss run
  driven by one setting; KNN, Decision Tree, and K-Means choose K
  or depth before the run, so a compare view there needs
  different axes and words and is future work, not faked.
- `src/components/lab/HistoryStrip.tsx` and
  `src/lib/lab/history-strip.ts`: the history strip, Phase 4 Step
  4.5, in every Train Karo step with a real step history: the five
  model labs, Overfitting vs Underfitting, Bias and Variance, and
  How to Read a Loss Curve. One shared accessible table shows the
  last five rows, a window chosen so the trend and the exact
  change each recent step made stay readable on a phone, scrolling
  sideways inside a keyboard focusable region on narrow screens.
  Columns are the step as row header, the parameters or their
  honest equivalent after the step, how they changed, the loss,
  and the signed change in loss, all in one four decimal format
  with no negative zero and exponential form for diverged values.
  Callers build the full row list from the exact state they
  already show and only the display is windowed, so the first
  shown row keeps its change against the step before it. Linear
  and Logistic Regression record every gradient step as it runs,
  including each step inside Jump to End through the history
  `runGradientDescentToEnd` now returns, so the strip is the run
  itself and a diverged step remains the last row. Reset clears
  the recorded entries, and compare mode runs fresh sandbox
  states that never write to them. KNN shows the revealed
  neighbour, vote tally, prediction, and vote margin labelled not
  a loss, because it trains no parameters. Decision Tree shows
  each split with its depth and information gain against
  classification error, with the first change measured from the
  untrained stump error from the shared model module. K-Means
  shows centroids, cluster sizes, the exact centroid move, and
  WCSS, with convergence labelled at zero change. Foundations
  rows come from the degree table, the running decomposition
  prefixes, and the curve series, sliced to the current counter,
  so reset and Jump to End follow the counter exactly. Train /
  Test Split is the documented exception: split, memorise,
  predict, score is a procedure order with no evolving parameters
  or loss per step, so no history is faked for it.
- `src/components/lab/FirstTimeGuide.tsx`: the first-time user
  panels, Phase 6 Step 6.3, from a simulated walkthrough with no
  real users observed. `KheloGuide` defines the Khelo control
  words in plain English and states what carries over into
  Samjho, Train Karo, and Test Karo, per lab, so the state link
  between steps is never silent. `TrainGoal` states the Train
  Karo goal up front and names the training method in plain
  words, mapping the raw content ids gradient-descent,
  greedy-splitting, distance-voting, and lloyds-iterations to
  plain names, with unknown ids de-hyphenated. Audit group 3
  (B2, B7): every model Train goal is written from the current
  carried-over setup, point count and outlier, K, max depth, and
  test point, never the starting setup alone. When those points
  make the goal impossible, `TrainGoal` shows an alert with the
  exact floor from `src/lib/lab/train-goal.ts` (least squares MSE
  floor, best possible log loss, full tree error, or converged
  WCSS) and a Reset points to the starting set action in Train.
  The Dekho player
  shows a press Play hint while paused, or a press Step forward
  hint under reduced motion, and hides it while playing. The
  home FAQ in `src/lib/home/landing.ts` says all five models and
  the four foundations mini-labs are available now.
- `FormulaPanel.tsx`: lazy KaTeX formula with live values. It shows
  the plain text and live values at once from `FormulaPanelView.tsx`,
  then loads `FormulaPanelKatex.tsx`, the only module importing KaTeX
  and its CSS, with React.lazy when a Samjho panel mounts. The
  typeset HTML is memoized on the latex string. Plain text fallback
  when KaTeX cannot parse. Model content JSON is parsed once at
  module scope in each model lab, not on every render.
- `TrainControls.tsx`: the uniform training transport, Phase 4
  Step 4.1, used by every Train Karo step in the five model labs and
  the four Foundations mini-labs. Step, Play, Pause, Reset to start,
  Jump to End, speed 0.5x, 1x, 2x, and the learning rate when the
  caller supplies one. Play advances on a timer that calls the step
  callback at the chosen speed. The caller reports `atStart` and
  `atEnd`, and the disabled states follow one rule: Reset to start is
  disabled at the start, Step, Play, and Jump to End are disabled at
  the end, Play is disabled while playing, and Pause is enabled only
  while playing. Jump to End is the caller running its shared model
  steps to the defined end: `runGradientDescentToEnd` in
  `src/lib/lab/train.ts` for the gradient labs (100 step cap, stopping
  at the step that grows the loss), repeated `trainStep` calls for
  Decision Tree and K-Means, the final vote for KNN, and the final
  counter for each Foundations mini-lab. No final parameters are
  hardcoded, so the trained loss and challenge checks read exactly
  what stepping there would have produced. Unmounting while playing
  pauses training, so leaving the Train step and coming back never
  resumes Play by itself. A polite live region announces training
  paused or training complete once per transition, not every step.
- `src/components/lab/TrainMechanics.tsx`: the step-by-step view of one
  gradient descent step, in order, with the parameter update
  highlighted when the step just ran.
- `src/components/lab/TreeView.tsx`: renders a decision tree as nested boxes, a split node with its feature and threshold and its left and right children, and a leaf with its predicted class, point count, and class mix.
- `QuizEngine.tsx`: exam-style quiz with per-option feedback, keeps
  the best score. After answering it shows feedback on the picked
  option above the explanation, and the review screen repeats that
  feedback for wrong answers. The results screen also groups answers
  by topic with a correct count per topic, marks missed topics, and
  gives every missed question a Review link to the lab step that
  teaches its topic (Phase 5 Step 5.4). The mapping lives in
  `src/lib/content/quiz-review.ts`, keyed by lab and question id and
  resolved from the current pathname, so no lab component passes its
  id in and no question content carries a review step. A
  data-driven test proves all 56 questions map to exactly one step
  with no stale entries, and a perfect score shows no missed topics
  and no review links. Inside a LabShell, review links are buttons
  that switch step in page through the lab session, and the quiz
  snapshot in the session keeps in-progress and finished state
  across step changes. Standalone, review links stay plain anchors.
- `ChallengePanel.tsx`: interactive challenges with a named check
  function, run against the live lab state. The header summarises
  the passed count. The hint appears only after two failed
  attempts. The solution view, with the target and the
  challenge-specific proved route from `challengeSolution` in
  `src/lib/challenges/challenge-checks.ts`, is reachable only after
  the challenge is passed, including a pass seeded from saved
  progress, through a View solution toggle that never re-reports
  the pass, or after giving up, which shows it straight away.
  Audit B6: checkers enforce an exact setup stated in challenge
  text through `labState.setup` (K, max depth, test point), and
  every challenge description states its checked values. Audit
  B15: cards show attempts used, and Try again after giving up
  clears the saved give-up through `recordChallengeRetry`, hides
  the solution, and keeps attempts.
- `Logo.tsx`: the SeekhoML mark and wordmark.
- `src/components/ui/`: `Button`, `Card`, `Slider`.

## Progress module

`src/lib/progress/progress.ts` reads and writes the progress store in
localStorage under the key `seekhoml-progress-v1`. Per lab it stores
completed steps, the best quiz score, an optional last quiz score
(audit group 5, additive, absent in old data), passed challenge ids, and an
optional `challengesGivenUp` list added by the audit fix pass, and
an optional `trainedState` snapshot (audit B3): trained loss, step
count, and the essential parameters each lab challenge reads, so a
reload or deep link to Test Karo restores the trained model. The
snapshot is additive, old data reads as before, corrupt values are
dropped on read, and points, loss history, and history rows stay
session-only, which the Test step states when it restores one.
Writes go through `handleTrainedState` in the shared lab progress
hook, the same read-modify-write path as every other event, and
saving a snapshot never stamps a streak day or completes Test. The
list is absent in data saved before it existed and absent when
empty, so old data reads exactly as before, and corrupt ids are
dropped on read. The store is keyed by lab id (`LabId`): a model id
or a foundations mini-lab id from `src/lib/foundations/foundations.ts`,
in the one store object. Beside the lab entries, an optional
`activityDates` list holds local calendar dates as YYYY-MM-DD
strings, and an optional `lastActive` entry holds the last lab and
step the learner was active in. Both are additive: data saved before
either existed reads exactly as before. A corrupt `lastActive` is
dropped on read. The shared write functions stamp today into
`activityDates`, with an injectable date for tests, so every lab
records activity for the home day streak with no lab change.
Recording `lastActive` on a step change never stamps an activity
day. Unknown lab ids are ignored and corrupt activity dates are
dropped on read. `findContinueTarget` follows `lastActive` when
that lab is not complete, across models and foundations, pointing
at the step the learner left unless that step is already complete,
when it points at the first incomplete step. Old data with no
`lastActive` falls back to the first partial lab in map order,
models then foundations. It returns null when no lab is partly
done, including when every lab is complete, so home can show a
distinct all labs complete message. `currentStreak` counts
consecutive activity days ending today, or ending yesterday when
today has no activity yet. The home summary in
`src/lib/home/overall-progress.ts` derives its totals from the lab
id lists, the step order, and the shared challenge ids in
`src/lib/challenges/challenge-ids.ts`, which a test cross-checks
against the model content files and the foundations challenge
constants. Home cards count passed challenges through those known
ids only, so unknown saved ids never inflate a card.

Test Karo completion rule, audit fix pass group 2: the Test step
completes only when the learner submits a quiz attempt
(`recordQuizScore`), passes a challenge
(`recordChallengePassed`), or gives up on a challenge
(`recordChallengeGivenUp`). Clicking through to Test or clicking
Finish lab alone calls `completeStep` for the test step, which
without quiz or challenge evidence completes nothing and stamps no
activity day, so completion and the streak cannot be earned by
clicking alone. Earlier steps complete on Next exactly as before.
A Test step already saved as complete stays complete, even with no
evidence, so old progress is never taken away. The learner is never
trapped: the quiz can always be attempted and a challenge can
always be given up.

Every lab writes progress through
`src/components/lab/use-lab-progress.ts`, the one shared hook for
all 9 labs. Each event reads the saved store fresh, merges in any
in-memory progress storage could not save, applies the update, and
writes back, so two open tabs cannot erase each other from a stale
mount snapshot. A storage event from another tab refreshes the
lab and home views, including a reset. A failed write, or a failed
storage probe on mount, sets a flag that shows
`src/components/ProgressStorageNotice.tsx` once, dismissible, on
home and in labs, instead of swallowing the failure. The home
progress panel exports the store as JSON in exactly the saved
shape through `exportProgressJson` and resets it through
`resetProgress` after an inline confirm. Import, audit group 7,
parses a picked file with `parseProgressImport`: only the export
shape is accepted, corrupt JSON, unknown shapes, and corrupt lab
entries are rejected with a clear error and nothing changes,
unknown top-level entries are dropped and reported, and the parsed
store replaces current progress only after the learner confirms.
The foundations Khelo values persist in the same trained state
snapshot `value` field, with `curve` for the loss curve lab, so a
reload restores test share, degree, flexibility, and curve with
epoch; old progress without a snapshot opens at the defaults.
Functions: `readProgress`, `writeProgress`, `applyProgressUpdate`,
`mergeProgressStores`, `completeStep`, `hasTestEvidence`,
`recordLastActive`, `recordQuizScore`, `recordChallengePassed`,
`recordChallengeGivenUp`, `updateProgress`, `checkProgressStorage`,
`resetProgress`, `exportProgressJson`, `parseProgressImport`,
`getLabProgress`,
`completedStepCount`, `nextIncompleteStep`, `findContinueTarget`,
`localDateKey`, `normalizeActivityDates`, `normalizeLastActive`,
`currentStreak`. Every function tolerates missing or corrupt data
and never throws for a storage failure.

## Foundations mini-labs

`src/lib/foundations/foundations.ts` names the four mini-lab ids.
`src/components/lab/TrainTestSplitLab.tsx` is the first mini-lab, at
`/foundations/train-test-split`, reusing `LabShell`, `ScatterPlot`,
`Slider`, `FormulaPanel`, `TrainControls`, `QuizEngine`, and
`ChallengePanel` in short form. Its maths and content live in
`src/lib/foundations/train-test-split.ts`: 20 labelled points (11 of
class 1, 9 of class 0), test share stops at 10, 20, 30, 40, and 50
percent with evenly spaced test indices, so 80/20 is 16 train and 4
test. The example model is a memorising lookup: 100% on the train
points it stored, 50% on the held out test points at every stop,
because on new points it guesses the most common train label (class
1) and exactly half of each test set is class 1. The challenge
`set-test-share-to-20-percent` is checked by `checkValueEqualsTarget`
against the live test share and passes only at exactly 0.20. The home
foundations card links to the mini-lab and shows its progress.

`src/components/lab/OverfittingUnderfittingLab.tsx` is the second
mini-lab, at `/foundations/overfitting-underfitting`, reusing
`LabShell`, `ScatterPlot`, `Slider`, `FormulaPanel`, `LossChart`,
`TrainControls`, `QuizEngine`, and `ChallengePanel` in short form.
Its maths and content live in
`src/lib/foundations/overfitting-underfitting.ts`: least squares
polynomial fits (Householder QR of the Vandermonde matrix) of
degree 0 to 7 to 8 train points, (0, 8), (1, 3), (2, 3), (3, 1),
(4, 1), (5, 3), (6, 4), (7, 7), scored on 7 held out test points
between them. Train MSE falls at every degree, from 5.6875 at
degree 0 to exactly 0 at degree 7, where 8 coefficients pass
through all 8 train points. Test MSE makes a U: 3.5625 at degree
0 and 3.5648 at degree 1 (underfitting), lowest at degree 2 with
0.0179 (good fit, exact coefficients 22/3 - (74/21) x + (1/2)
x^2), then rising at every higher degree to 1.1021 at degree 7
(overfitting). The challenge
`choose-degree-with-lowest-test-error` is checked by
`checkValueEqualsTarget` against the live degree and passes only
at degree 2. The home foundations card links to the mini-lab and
shows its progress.

`src/components/lab/BiasVarianceLab.tsx` is the third mini-lab, at
`/foundations/bias-variance`, reusing `LabShell`, `ScatterPlot`,
`Slider`, `FormulaPanel`, `LossChart`, `TrainControls`,
`QuizEngine`, and `ChallengePanel` in short form, with prediction
dots and a stacked bias squared, variance, and noise bar drawn
from the computed decomposition. Its maths and content live in
`src/lib/foundations/bias-variance.ts`: true pattern f(x) = x / 2,
fixed test input x = 0 with true value 0, and 8 training sets of
5 points at x = 1 to 5, each the true value plus +2 or -2 noise
in balanced, orthogonal patterns. The model predicts at x = 0 by
averaging the k nearest points, and flexibility 1 to 5 moves k
from 5 down to 1. Mean prediction falls from 1.5 to 0.5, so bias
squared falls from 2.25 to 0.25, while prediction variance rises
from 0.8 to 4 (exactly 4/k) and irreducible noise stays 4.
Expected squared error equals bias squared plus variance plus
noise exactly at every flexibility: 7.05, 6.5625, 6.3333
(lowest, flexibility 3, balanced), 6.5625, 8.25. Train Karo steps
through the 8 training sets and the running decomposition settles
on the exact total. The challenge
`choose-flexibility-with-lowest-total-error` is checked by
`checkValueEqualsTarget` against the live flexibility and passes
only at flexibility 3. The home foundations card links to the
mini-lab and shows its progress.

`src/components/lab/LossCurveLab.tsx` is the fourth mini-lab, at
`/foundations/loss-curve`, reusing `LabShell`, `Slider`,
`FormulaPanel`, `LossChart`, `TrainControls`, `QuizEngine`, and
`ChallengePanel` in short form, with a two line train and
validation chart drawn from the computed series. Its maths and
content live in `src/lib/foundations/loss-curve.ts`: four curve
shapes over epochs 0 to 10, each from an explicit formula.
Falling well: train 0.10 + 1.90 x 0.70^e and validation
0.12 + 1.88 x 0.72^e, both from 2.0000 to train 0.1537 and
validation 0.1904 at epoch 10, train down about 92.32 percent.
Flat or plateau: train 1.18 + 0.02 x 0.90^e and validation
1.20 + 0.02 x 0.90^e, train moving only from 1.2000 to 1.1870,
about 1.09 percent, with no epoch moving either loss by 0.01.
Rising or diverging: train 0.50 x 1.35^e and validation
0.55 x 1.35^e, each epoch multiplying the loss by exactly 1.35,
train reaching 10.0533 at epoch 10, up about 1910.66 percent.
Train falling, validation rising: train 0.08 + 1.92 x 0.75^e
falls every epoch from 2.0000 to 0.1881, while validation
0.50 + 0.06 x (e - 5)^2 falls to its lowest value 0.5000 at
epoch 5, then rises back to 2.0000 at epoch 10, a rise of 1.50
or 300 percent from the minimum. Khelo switches curve type and
scrubs the epoch, showing train loss, validation loss, change
from the previous epoch, the gap, and a diagnosis with what to
change next. Train Karo steps through epochs 0 to 10 on the
chosen curve with the diagnosis updating. The challenge
`choose-epoch-with-lowest-validation-loss` is checked by
`checkValueEqualsTarget` against the live epoch, which only
counts on the overfitting curve, and passes only at epoch 5.
The home foundations card links to the mini-lab and shows its
progress. All four Foundations mini-labs are now built; the
Phase 3 gate passed, with all five model labs and all four
mini-labs verified through all five steps.

## Model interface

`src/lib/models/types.ts` defines `ModelModule`: `createInitialState()`,
`trainStep()`, `predict()`, and `loss()`. `trainStep()` returns a new
state and never mutates the state it was given. `loss()` is computed from
the same predictions `predict()` returns, so the chart, the formula, and
the loss value can never disagree. `MODEL_IDS` lists the five MVP model
ids: `linear`, `logistic`, `decision-tree`, `knn`, `kmeans`.

`src/lib/models/linear.ts` is the reference module: Linear Regression,
`y = mx + c`, full-batch gradient descent on MSE, starting at m = 0,
c = 0, default learning rate 0.01.

`src/lib/models/logistic.ts` is the second module, Phase 3: Logistic
Regression, `p = 1 / (1 + exp(-(w * x + b)))`, class 1 when p is at or
above 0.5, full-batch gradient descent on log loss, starting at w = 0,
b = 0, default learning rate 0.5. Its lab dataset is eight points,
class 0 for x below 4 and class 1 for x from 4 on.

`src/lib/models/knn.ts` is the third module, Phase 3: K-Nearest
Neighbours, Euclidean distance to every stored point and a majority
vote of the K nearest, with K default 3. There is no training phase:
`trainStep()` returns the same parameters with the current
classification error. Its lab dataset is ten points in two features,
five of class 0 and five of class 1, one of them at
(3, 3) on its own. The parameters hold K and the stored training
points, because `predict()` needs the stored points to vote with.

`src/lib/models/decision-tree.ts` is the fourth module, Phase 3:
Decision Tree, greedy splitting on information gain, with max
depth default 2. `trainStep()` grows the tree one split at a time:
it splits the impure leaf with the best information gain, within
the max depth, and returns the new tree with the current
classification error. Its lab dataset is twelve points in two
features, four of class 0 and eight of class 1, with two class 1
points low on the left at (1, 4) and (2, 5). The root split is
x1 <= 3 with information gain 0.4591, and the left child split is
x2 <= 3, which makes both leaves pure. The parameters hold the
max depth and the learned tree, because `predict()` walks the
tree from the root to a leaf.

`src/lib/models/kmeans.ts` is the fifth module, Phase 3: K-Means,
the first unsupervised model, Lloyd iterations on the within
cluster sum of squares (WCSS), with K default 2. `trainStep()`
runs one Lloyd iteration: every point joins its nearest centroid,
then each centroid moves to the mean of its points. The starting
centroids come from farthest point init, (1, 1) and (6, 7) at
K = 2. Its lab dataset is twelve points in two features, six low
on the left and six high on the right. The first step moves the
centroids to (1.5, 2) and (5.5, 6) and the WCSS falls from 26 to
11, and a second step changes nothing. The WCSS by K is 107 at
K = 1, 11 at K = 2, 8.17 at K = 3, and 5.33 at K = 4, so the
elbow is K = 2. The parameters hold K and the centroids, because
`predict()` assigns a point to its nearest centroid.

## Content format

`src/lib/content/model-content.ts` defines the content file shape for
`content/models/<id>.json`: Dekho stages, Khelo controls, Samjho
sentences, a formula template with live value keys, train settings with update
rules for that lab method (gradient descent for Linear and Logistic
Regression, voting, splitting, or Lloyd rules for the other labs),
quiz questions, and challenge rules with a
named check function. Each quiz question carries `optionFeedback`, exactly
one feedback string per option in option order, and the validator rejects
missing, short, or empty feedback. The Foundations mini-lab quizzes use
the same `QuizQuestion` type, so all 56 questions carry per-option
feedback. `parseModelContent()` throws a clear error listing every
problem when a file does not match the format.

## Spec cross-check

`src/lib/specs/model-spec.ts` parses a spec sheet from
`content/specs/<id>.md` and checks it two ways: structural validation
(all seven sections present, non-empty, in order) and a cross-check
against the model content file, so the numbers in a spec can never drift
away from the content the lab actually uses. The spec template is
`content/specs/TEMPLATE.md` and the rules are in `content/specs/README.md`.

## Challenges

`src/lib/challenges/challenge-checks.ts` holds the named check functions
referenced by challenge rules, for example `checkLossBelowTarget` and
`checkFitHiddenDataset`. Phase 5 Step 5.1 expanded the question bank:
every model lab has 8 quiz questions and 3 challenges, with one
numerical question and one common-mistake question per model, named
as such in their topics. The third challenge of each model reuses an
existing checker and the lab state the lab already supplies, so no
lab wiring changed; only the check messages and solutions name the
new challenge ids, so the proved route to each target is the one
shown. Every new answer and every pass and fail boundary is proved
in `src/lib/content/question-bank.test.ts` by independent arithmetic
or by running the shared model modules. The Foundations mini-labs
keep 4 questions and 1 challenge in this step. The Linear Regression challenge
`reach-mse-below-0-05` targets MSE below 0.05 in at most 100 steps; the
least squares fit of the six lab points has MSE 0.02184, so the target is
reachable and a target below 0.02184 would not be. The hidden dataset
for `fit-hidden-dataset` is defined in `content/specs/linear.md` and in
code in `src/lib/challenges/hidden-dataset.ts`: the points (0, 1),
(1, 2), (2, 3), (3, 4) on y = x + 1, which reach MSE below 0.05 in
40 steps at learning rate 0.01, inside the 50 step limit. The lab
computes the hidden loss from the Khelo slope and intercept through the
linear model module, shows it live in the Test step, and
`checkFitHiddenDataset` reads only that hidden loss, never the visible
loss. The visible fit m = 2, c = 1 has hidden MSE 3.5 and fails, while
m = 1, c = 1 has hidden MSE 0 and passes. The hidden fit is made with
the sliders, so the visible training step count does not gate it. The
hidden points are not in the learner facing content file, and the lab
never renders them. Phase 5 Step 5.1 adds `reach-mse-below-0-03`, MSE below 0.03 in at
most 100 steps: at learning rate 0.05 it is first reached at step
31 (step 30 is 0.0304, step 31 is 0.0299), while the default rate
0.01 only reaches 0.0377 in 100 steps. The first and third
challenges read only the trained loss,
which is null before any training step, so fitting the Khelo line by
hand cannot pass it: the lab passes the trained loss, never the Khelo
line loss, and the Test step says there is no trained loss yet until
one exists. The hidden challenge hint says to move the sliders,
because training does not change the hidden loss. The ChallengePanel
seeds its passed state from the saved progress, so a passed challenge
still shows Passed after the learner leaves the Test step and comes
back, and a seeded pass is never reported twice.

The Logistic Regression challenges follow the same pattern, Phase 3.
The visible challenge `reach-log-loss-below-0-20` targets log loss
below 0.20 in at most 100 steps at learning rate 0.5, first reached
in 69 steps. The hidden dataset
for `fit-hidden-dataset` is defined in `content/specs/logistic.md`
and in code in `src/lib/challenges/hidden-dataset-logistic.ts`: the
points (0, 0), (1, 0), (2, 1), (3, 1), separated between 1 and 2,
which reach log loss below 0.20 in 27 steps at learning rate 1,
inside the 50 step limit. The lab computes the hidden log loss from
the Khelo weight and bias through the logistic model module, shows
it live in the Test step, and `checkFitHiddenDataset` reads only
that hidden loss, never the visible loss. The visible fit w = 1,
b = -3.5 has hidden log loss 0.696 and fails, while w = 2, b = -3
has hidden log loss 0.1809 and passes. Phase 5 Step 5.1 adds
`reach-log-loss-below-0-15`, log loss below 0.15 in at most 100
steps: at learning rate 1 it is first reached at step 64 (step 63
is 0.1506, step 64 is 0.1495), while the default rate 0.5 only
reaches 0.1684 in 100 steps.

The K-Nearest Neighbours challenges follow a different pattern,
Phase 3, because there is no loss to train down. The prediction
challenge `classify-test-point-at-k3` targets class 0 for the test
point (3, 2.5), checked by `checkPredictionCorrect` against the
prediction at the current K: it passes at K = 3 and fails at K = 1.
The accuracy challenge `reach-accuracy-above-0-90` targets held-out
accuracy at least 0.90, checked by `checkAccuracyAboveTarget`
against the accuracy on the eight held-out points in
`src/lib/challenges/held-out-knn.ts`, computed through the KNN
model module from the current K and shown live in the Test step.
The accuracy is 0.875 at K = 1 and 1.0 at K = 3, so the challenge
fails at K = 1 and passes at K = 3. Phase 5 Step 5.1 adds
`reach-held-out-accuracy-1-0`, perfect held-out accuracy with
target 1, on the same checker and the same held-out accuracy: it
fails at K = 1 with 0.875 and passes at K = 3 with 1.0. None of
the challenges gates on the step count, because choosing K is not
training.

The Decision Tree challenges follow a different pattern, Phase 3,
because all read the trained tree, not a slider. The prediction
challenge `classify-test-point-at-depth-2` targets class 1 for
the test point (1.5, 4.5), checked by `checkPredictionCorrect`
against the prediction of the trained tree: it is null before any
training step, class 0 after one step, and class 1 after two
steps at max depth 2. The accuracy challenge
`reach-tree-accuracy-above-0-90` targets held-out accuracy at
least 0.90, checked by `checkAccuracyAboveTarget` against the
accuracy of the trained tree on the eight held-out points in
`src/lib/challenges/held-out-decision-tree.ts`, computed through
the Decision Tree model module and shown live in the Test step.
The accuracy is 0.75 after one step and 1.0 after two steps, so
the challenges fail after one step and pass after two. Phase 5
Step 5.1 adds `reach-tree-held-out-accuracy-1-0`, perfect held-out
accuracy with target 1, on the same checker and the same held-out
accuracy: it fails at depth 1 with 0.75 and passes at depth 2
with 1.0. The check messages for the tree challenge ids talk
about training the tree to depth 2 instead of choosing K.

The K-Means challenges follow a different pattern, Phase 3,
because all read the trained centroids, not a slider. The WCSS
challenge `reach-wcss-below-12` targets WCSS below 12, checked
by `checkLossBelowTarget` against the trained WCSS: it is null
before any training step, 26 before the first step, and 11 after
one step at K = 2, inside the 10 step limit. The prediction
challenge `assign-test-point-to-cluster-1` targets cluster 1 for
the test point (5.5, 6.5), checked by `checkPredictionCorrect`
against the assignment of the trained centroids: it is null
before any training step, cluster 0 at K = 1, and cluster 1
after one step at K = 2. Phase 5 Step 5.1 adds
`reach-wcss-below-12-in-1-step`, WCSS below 12 with a 1 step
limit, on the same checker and the same trained WCSS and step
count: it passes at step 1 with WCSS 11, fails before training
at 26, fails after a second step that keeps the WCSS at 11 but
breaks the limit, and fails at K = 1 with WCSS 107. The check
messages for the K-Means challenge ids talk about training one
step at K = 2, and about clusters instead of classes.


## Naming and challenge wording, audit fix pass group 5

Naming choice: "exam-style" is hyphenated everywhere. The model is
"K-Nearest Neighbours" in titles and lists, with "(KNN)" at first
mention in prose lists, and "KNN" only as the short label after
that. Every Samjho heading uses one form, "<topic> in one
formula", in model labs and foundations mini-labs alike.
Centroids are amber squares in Dekho, Khelo, and Train, and the
glossary says amber square.

Challenge wording: foundations exact-value challenges and model
prediction challenges keep title, description, target label, and
hint neutral before a pass or give-up, so the exact answer is not
given away. The exact value lives in `solutionTargetLabel` and in
the proved solution text, shown only after passing or giving up.
Checkers, targets, and boundaries are unchanged. This reconciles
the group 3 exact-setup text: setup values that the learner must
reproduce, such as K = 3 or max depth 2, stay stated, while the
answer value itself stays hidden until the solution.

## Performance and accessibility, Phase 6 Step 6.4

- `src/components/lab/LabLoader.tsx` is a client component that
  dynamically imports each of the five model labs and four
  foundations mini-labs with `next/dynamic` and a plain Loading
  lab fallback. It is a client component on purpose: the lazy
  loading guide in this Next.js version says automatic code
  splitting for a dynamically imported client component is not
  supported from a server component, so the two slug route pages
  render `ModelLabLoader` or `FoundationLabLoader` and never
  import a lab statically. Server rendering stays on, only the
  code is split per slug.
- Bundle check, measured from the production build manifests
  before and after this step, counting the client JS and CSS a
  route references plus the async lab chunks for one lab, raw
  bytes with per file gzip sums in brackets. Next.js 16 build
  output prints no route sizes, so these numbers come from the
  build and loadable manifests, not from a size table. Model lab
  pages: 1,209,918 bytes (346,983 gzip) before, for every model,
  and 1,080,676 to 1,107,561 bytes (319,827 to 327,469 gzip)
  after, depending on the model. Foundations pages: 1,109,497
  bytes (323,467 gzip) before, and 1,046,218 to 1,063,668 bytes
  (308,146 to 313,976 gzip) after. Home: 674,704 bytes (198,383
  gzip) before and 675,435 bytes (198,676 gzip) after, the small
  rise being the app wide motion provider. The lab saving is
  modest because shared chunks, KaTeX, Framer Motion, and D3,
  dominate every lab page.
- ScatterPlot keyboard access: a draggable plot, or a plot with a
  movable test point, is one tab stop with a group role. Bracket
  keys choose a training point, T chooses the test point, arrow
  keys move the selected point by one fiftieth of the domain,
  Shift plus arrow by one tenth, clamped to the domain. The
  selected point is ringed on the canvas and the caption states
  the selection and keys in a status span. A plot with dragging
  off and no movable test point keeps the img role and is not a
  tab stop. Sliders are native range inputs and quiz options are
  native buttons, so their keyboard behaviour is the platform
  behaviour.
- Contrast: the chart axis colour is `#94a3b8`, the muted text
  colour, up from `#64748b`. Against the surface colour that is
  6.76 to 1, up from 3.64 to 1, and axis, muted, and body text
  all meet AA 4.5 to 1 on the background, surface, and raised
  surface colours. The test computes the WCAG ratios from the
  tokens. Hardcoded axis greys in DekhoPlayer, LossCurveLab, and
  BiasVarianceLab were raised to the same colour, keeping the
  dark navy look.
- Focus: one global `:focus-visible` outline in `globals.css`
  covers every focusable element. QuizEngine moves focus to the
  Next or See results button after answering, to the question
  text on the next question and on retake, and to the results
  heading on finishing. ChallengePanel moves focus to the result
  message after a check and to the solution after giving up.
  Both matter because answering disables the option buttons, a
  pass disables Check, and giving up removes its buttons, so
  focus would otherwise fall to the page body.
- Reduced motion: `src/components/MotionProvider.tsx` wraps each
  lab in MotionConfig with reducedMotion user from LabShell, so
  Framer Motion transform animation stops in the labs. The home
  page fade-up is CSS and stops under the reduced motion block,
  and the About page has no motion. The reduced motion
  CSS block stops CSS animation and transitions on every
  element. Dekho already disabled autoplay and its stage
  animation under reduced motion, and still does. Opacity fades
  may remain, which is the Framer Motion reduced motion
  behaviour.
- Honest limits: no Lighthouse run was possible in the build
  environment, which has no Lighthouse or Chrome binary, so no
  Lighthouse score is claimed anywhere for this step. No screen
  reader and no real phone browser were used. Keyboard moves,
  focus moves, contrast ratios, focus-visible and reduced
  motion CSS, and the dynamic import structure are proved in
  `src/components/accessibility.test.tsx` under jsdom.


## Testing

Tests use Vitest + Testing Library and live next to the code they cover
(`*.test.ts` / `*.test.tsx`). Phase 1 closed with 220 tests in 23 files,
Phase 3 closed with 646 tests in 68 files, Phase 4 Step 4.1
closed with 665 tests in 69 files, Phase 4 Step 4.2 closed
with 694 tests in 71 files, Phase 4 Step 4.3 closed with 710
tests in 74 files, Phase 4 Step 4.4 closed with 725 tests in
77 files, and Phase 4 Step 4.5 closed with 742 tests in 80
files, all passing. Phase 5 Step 5.1 closed with 760 tests in
81 files, Phase 5 Step 5.2 closed with 766 tests in 82 files,
Phase 5 Step 5.3 closed with 788 tests in 83 files, Phase 5
Step 5.4 closed with 818 tests in 84 files, and Phase 5 Step 5.5
closed with 837 tests in 85 files. The Phase 5 gate passed with
the same 837 tests in 85 files: 56 quiz questions in total, 8 per
model lab and 4 per Foundations mini-lab, each with checked answers
and 4 specific per-option feedback strings, 224 in total, and 19
challenges in total, 15 model challenges and 4 Foundations
challenges, each auto-checked with hint timing and solution view
covered, plus the results topic breakdown, review links to the
teaching step, saved progress including old data with no activity
dates, the overall progress ring, the challenge total out of 19,
and the day streak. The Phase 4 gate passed with the same 742
tests in 80 files, and set `testTimeout: 20000` in
`vitest.config.mts`: the heaviest jsdom lab tests click through
dozens of training steps and take over 4 seconds when workers
share a small CPU, so the 5 second default flaked under parallel
load. Phase 6 Step 6.1 closed with 842 tests in 86 files: the
accuracy audit recomputed every formula, worked number, quiz
answer, and challenge boundary in all 9 labs and fixed the
wording that disagreed with the arithmetic, with proofs in
`src/lib/content/accuracy-audit.test.ts`. Phase 6 Step 6.2 closed with
844 tests in 87 files: Samjho sentences are at most 20 words,
proved in `src/lib/content/samjho-language.test.ts`, with new
terms defined at first use. Phase 6 Step 6.3 closed with 867
tests in 89 files: the five first-time user fixes from a
simulated walkthrough, with no real users observed, checked in
all five model labs in
`src/components/lab/first-time-labs.test.tsx` and in
`src/components/lab/FirstTimeGuide.test.tsx`, plus the home FAQ
and Dekho hint tests. Phase 6 Step 6.4 closed with 886 tests in
90 files: scatter plot keyboard moves, computed contrast ratios,
global focus-visible and reduced motion CSS, quiz and challenge
focus moves, native slider and quiz controls, and the per slug
dynamic import structure, in
`src/components/accessibility.test.tsx`. The Phase 6 gate passed
with the same 886 tests in 90 files, typecheck, lint, and build
passing, banned checks 0, and home plus all 9 labs at all 5
steps returning HTTP 200 live, 46 of 46 URLs. No real user was
observed in Phase 6, so a first-time user finishing a lab
unaided is not claimed as proven. Phase 7 Step 7.1 closed with
891 tests in 91 files: launch metadata, sitemap, robots, share
image, and shared site constants, in
`src/app/launch-metadata.test.ts`. Phase 7 Step 7.2 closed with
896 tests in 92 files: the About page, feedback links to the
repository issue tracker, and Vercel Web Analytics wiring in the
root layout, in `src/app/about/page.test.tsx`. Analytics
collection needs the project analytics enabled in the Vercel
dashboard, so it is not claimed live from code alone. Phase 7
Step 7.3 closed with 898 tests in 92 files: the share pack in
`docs/share-pack.md`, checked for live links, shipped counts,
and banned terms in `src/app/launch-metadata.test.ts`. Nothing
in the share pack has been posted. The Phase 7 gate passed
with 898 tests in 92 files, typecheck, lint, and build passing
with 19 static pages, banned checks 0, and 53 of 53 live URLs
returning HTTP 200. A week of stable real use, portfolio
publishing, posting, analytics data collection, and mobile
data timing are not claimed, for the reasons in the README
Phase 7 gate note. The audit fix pass group 1 closed with 913
tests in 93 files: back to a no-param URL, completed steps
reachable on re-entry, quiz and challenge state across step
changes, saved give-ups with old data reading as before, in-page
review links keeping results, step change focus, scroll, and
announcement, no duplicate history entry for the current step,
the lab skip link and locked step hint, and training pausing on
leaving the Train step with pause and completion announcements,
in `src/components/lab/audit-fixes-group1.test.tsx` and
`src/lib/progress/progress.test.ts`. The audit fix pass group 2
closed with 950 tests in 94 files: read-modify-write progress in
all 9 labs preserving an external tab write, last-active continue
across models and foundations with all-complete and finished-lab
states, the home loading placeholder, one storage failure notice
on home and in labs, Test completion only by quiz submission,
challenge pass, or give-up with old completed Test steps kept,
known challenge counts on home cards, reset after confirm, export
JSON shape, and home and About skip links, in
`src/components/lab/audit-fixes-group2.test.tsx` and
`src/lib/progress/progress.test.ts`. The audit fix pass group 3
closed with 970 tests in 95 files. The audit fix pass group 4,
viewport fit, closed with 1028 tests in 96 files: dvh-capped
charts with aspect preserved, compact one row StepNav, sticky Back
and Next, Khelo interactive content before the guide, reset scope
labels and Reset all, Dekho speed and progress, Train Goal met,
classification legends and padded domains, reduced glass blur,
and the loader skeleton, for every step type in all 9 labs, in
`src/components/lab/audit-fixes-group4.test.tsx`. Those are jsdom
class and style assertions, not real browser viewport
measurements. The audit fix pass group 5 closed with 1048 tests in
101 files: content honesty and notation, quiz best and last scores
with answer labels, accessibility focus and touch targets, and
foundations guides with live Samjho inputs. Group 6 closed with
1052 tests in 102 files: lazy KaTeX, home server copy with client
progress islands, dead dependency and code removal, and
`e2e/smoke.mjs`, a headless Chromium browser smoke test with no new
dependency. Group 7, final polish, closed with 1066 tests in 104
files: branded 404 with real 404 status for unknown slugs, strict
progress import with confirm before replace, foundations Khelo
persistence across reload, the README tree and claims audit, and a
prepared 1200 by 630 share PNG that is not shipped because the push
flow cannot carry binary files. The audit fix pass is complete.
Remaining honest limits: no real phone browser check, no screen
reader pass, analytics collection needs enabling in the Vercel
dashboard, the five unused starter SVGs in `public/` need a
deletion-capable push, and the share PNG needs a GitHub web upload
plus a metadata switch. Run the tests with `npm test`. Typecheck
with `npm run typecheck`, lint with `npm run lint`, build with
`npm run build`. All four must pass before a push. See
`docs/contributing.md`.
