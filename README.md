# SeekhoML

<img src="public/seekhoml-logo.svg" alt="SeekhoML logo" width="640">

Learn core machine learning by seeing it, playing with it, and training it
yourself.

Live site: https://seekhoml.vercel.app/ ·
About: https://seekhoml.vercel.app/about ·
Feedback: https://github.com/abdulhayykhan/SeekhoML/issues ·
Share pack: [docs/share-pack.md](docs/share-pack.md)

SeekhoML is a visually interactive learning platform for core ML models.
Every model is taught through the same five steps: **Dekho, Khelo, Samjho, Train
Karo, Test Karo**, with animated diagrams, sliders and drag-and-drop, live
formulas, step-by-step training or voting, live score charts where a loss exists, and exam-style tests
with interactive challenges.


## Status

- **Phase 0: done.** Next.js app, design system, model interface, content
  format, spec sheet template.
- **Phase 1: done, gate passed.** Lab shell, home page model map, shared lab
  components, quiz and challenges, progress saved in localStorage, responsive
  and touch pass, logo and site icon. 220 tests in 23 files, all passing.
- **Phase 2: done, gate passed.** Linear Regression lab, built step by step from
  its audited spec. Step 2.1 done: the spec is checked against the model
  module with real arithmetic, and the hidden dataset is defined
  (points (0, 1), (1, 2), (2, 3), (3, 4) on y = x + 1, MSE below 0.05
  in 40 steps at learning rate 0.01, inside the 50 step limit). Step 2.2
  done: the Dekho panel is an animated player driven by the content
  stages, with Play, Pause, Replay, Step forward, Step back, a stage
  indicator, live MSE, and reduced motion support. Step 2.3 done: the
  Khelo panel is a complete playground, with vertical error lines on
  the shared ScatterPlot, drag and add points, slope and intercept
  sliders, an outlier toggle that shows the MSE with and without the
  outlier, and a Reset points control. Step 2.4 done: the Samjho panel
  now shows live numbers from the learner's own line and points, with
  a per-point breakdown table (x, y, prediction, error, squared error),
  the MSE as the mean of the squared errors, live gradients for m and
  c, and a one-step preview of m and c after one gradient descent step
  at the current learning rate. Step 2.5 done: the Train Karo panel is
  complete, with Step and Play that train through the model module
  (Play stops by itself at 100 steps or when the loss diverges), a
  step-by-step mechanics view of the forward pass, loss, gradients,
  and parameter update with live numbers, a plain English loss status
  line, and a warning when a too-high learning rate overshoots the
  best line. Step 2.6 done: the Test Karo panel is complete, with the
  6 quiz questions, the first challenge checked against the trained
  loss, and the hidden challenge now checked against a real hidden
  loss: the MSE of the Khelo line on the hidden points (0, 1), (1, 2),
  (2, 3), (3, 4), shown live in the Test step and computed through
  the linear model module, never from the visible loss. A line that
  fits the visible points (m = 2, c = 1, visible MSE 0.02) has hidden
  MSE 3.5 and fails, while m = 1, c = 1 has hidden MSE 0 and passes.
  Step 2.7 done: the template review of the full Linear Regression
  lab. The first challenge now reads only the trained loss, which is
  null before any training step, so fitting the Khelo line by hand can
  no longer pass it, and the Test step says there is no trained loss
  yet instead of showing the Khelo loss as the current loss. The
  hidden challenge hint now says to move the sliders, because training
  does not change the hidden loss. The ChallengePanel seeds its passed
  state from the saved progress, so both Passed badges survive leaving
  the Test step and coming back. Both challenge targets were
  re-verified: the visible challenge first passes at 52 steps at
  learning rate 0.01, and the hidden dataset reaches below 0.05 in 40
  steps, with the visible fit failing the hidden challenge at hidden
  MSE 3.5.
- **Phase 3: done, gate passed.** Logistic Regression spec and model module
  done: the spec is checked against the model module with real
  arithmetic, and the hidden dataset is defined (points (0, 0),
  (1, 0), (2, 1), (3, 1), separated between 1 and 2, log loss below
  0.20 in 27 steps at learning rate 1, inside the 50 step limit). The
  lab dataset is eight points, class 0 for x below 4 and class 1 for
  x from 4 on, trained by gradient descent on log loss from w = 0,
  b = 0 at learning rate 0.5, reaching log loss below 0.20 in 69
  steps, inside the 100 step limit. The lab is built from that spec:
  the Dekho player shows the sigmoid curve moving its boundary from
  x = 2 to x = 3.5, Khelo has weight, bias, and threshold sliders
  with the sigmoid curve and a live log loss, Samjho shows a
  per-point breakdown with score, probability, predicted class, and
  log loss, Train Karo trains through the logistic model module with
  a step-by-step mechanics view, and Test Karo has the 6 quiz
  questions and 2 challenges, with the hidden challenge checked
  against the hidden log loss of the Khelo boundary.

  KNN spec and model module done: the spec is checked against the
  model module with real arithmetic, and the held-out dataset is
  defined (eight points, accuracy 0.875 at K = 1 and 1.0 at K = 3).
  The lab dataset is ten points in two features, five of class 0
  and five of class 1, one of them at (3, 3) on its own.
  The test point (3, 2.5) is class 0: it is predicted class 1 at
  K = 1 and class 0 at K = 3, when its three nearest neighbours
  vote 2 to 1 for class 0. KNN has no training phase: trainStep
  returns the same parameters with the current classification
  error, which is 0.00 at K = 3 and 0.10 at K = 5. The lab is built
  from that spec: the Dekho player shows the test point (3, 2.5)
  and its nearest neighbours, with the vote flipping from class 1
  at K = 1 to class 0 at K = 3, Khelo has a K slider, test point
  sliders, and a draggable amber test point with the K nearest
  neighbours ringed, Samjho shows a distance table sorted nearest
  first and the error at K = 1, 3, 5, 7, 9, Train Karo reveals the
  neighbours one by one with a live vote tally and no learning
  rate, and Test Karo has the 6 quiz questions and 2 challenges,
  with the prediction challenge checked against the test point
  prediction and the accuracy challenge checked against the
  held-out accuracy at the current K.

  Decision Tree spec and model module done: the spec is checked
  against the model module with real arithmetic, and the held-out
  dataset is defined (eight points, accuracy 0.75 at depth 1 and
  1.0 at depth 2). The lab dataset is twelve points in two
  features, four of class 0 and eight of class 1, with two class 1
  points low on the left at (1, 4) and (2, 5). The root split is
  x1 <= 3 with information gain 0.4591, ahead of x2 <= 3 with
  0.2516, and the left child split is x2 <= 3, which makes both
  leaves pure. The tree grows one split per step: the error falls
  from 0.3333 (4/12, the majority leaf baseline) to 0.1667 after the first split and to 0.00 after
  the second, and a third step changes nothing. The test point
  (1.5, 4.5) is class 1: it is predicted class 0 at depth 1 and
  class 1 at depth 2. The lab is built from that spec: the Dekho
  player shows the two splits and the pruning stage, Khelo has a
  feature and threshold picker, a max depth slider, and a TreeView
  of the full tree, Samjho shows a candidate split table sorted by
  information gain and the error by depth, Train Karo grows the
  tree one split at a time with the entropy and information gain
  of each split and a pruning note, and Test Karo has the 6 quiz
  questions and 2 challenges, with both challenges checked
  against the trained tree.

  K-Means spec and model module done: the spec is checked against
  the model module with real arithmetic, and the WCSS by K is
  defined (107 at K = 1, 11 at K = 2, 8.17 at K = 3, 5.33 at
  K = 4, so the elbow is K = 2). The lab dataset is twelve points
  in two features, six low on the left and six high on the right.
  The starting centroids come from farthest point init, (1, 1)
  and (6, 7), and the first Lloyd iteration moves them to (1.5, 2)
  and (5.5, 6), so the WCSS falls from 26 to 11, and a second
  step changes nothing. The test point (5.5, 6.5) belongs to
  cluster 1: it is 0.5 from the right centroid after training,
  and assigned to cluster 0 at K = 1. The lab is built from that
  spec: the Dekho player shows the starting centroids, the move
  to the cluster means, and the converged stage with the test
  point, Khelo has a K slider, test point sliders, and a
  draggable test point with the centroids drawn as amber squares
  and the points coloured by cluster, Samjho shows an assignment
  table with the distance to each centroid and the WCSS by K,
  Train Karo runs one Lloyd iteration at a time with the
  centroids before and after each step and a live WCSS chart,
  and Test Karo has the 6 quiz questions and 2 challenges, with
  both challenges checked against the trained centroids.

  Foundations mini-lab 1, Train / Test Split, is done: the shared
  `/foundations/[slug]` route, progress generalised to lab ids in the
  same `seekhoml-progress-v1` store, and a short five-step mini-lab
  on 20 points where a memorising lookup scores 100% on train and
  50% on test at every test share stop (10 to 50 percent). The home
  card links to `/foundations/train-test-split` and shows progress.

  Foundations mini-lab 2, Overfitting vs Underfitting, is done: a
  short five-step mini-lab at `/foundations/overfitting-underfitting`
  where a polynomial degree slider (0 to 7) fits 8 train points by
  least squares and is scored on 7 held out test points. Train MSE
  falls at every degree, from 5.6875 at degree 0 to exactly 0 at
  degree 7, while test MSE makes a U: 3.5625 at degree 0, 3.5648
  at degree 1 (underfitting), lowest at degree 2 with 0.0179 (good
  fit), then rising at every higher degree to 1.1021 at degree 7
  (overfitting, memorising the train points). The home card links
  to the mini-lab and shows progress.

  Foundations mini-lab 3, Bias and Variance, is done: a short
  five-step mini-lab at `/foundations/bias-variance` built on one
  true pattern, f(x) = x / 2, a fixed test input x = 0, and 8
  possible training sets of 5 noisy points each. The model averages
  the k nearest points, and the flexibility slider (1 to 5) moves
  from averaging all 5 points to using only the nearest one.
  Expected squared error equals bias squared plus variance plus
  irreducible noise exactly: 7.05 at flexibility 1 (bias squared
  2.25, variance 0.8, noise 4), lowest at flexibility 3 with
  6.3333 (1 + 1.3333 + 4, balanced), and 8.25 at flexibility 5
  (bias squared 0.25, variance 4, noise 4). The home card links to
  the mini-lab and shows progress.

  Foundations mini-lab 4, How to Read a Loss Curve, is done: a
  short five-step mini-lab at `/foundations/loss-curve` with four
  curve shapes over epochs 0 to 10, each generated from an
  explicit formula. Falling well: train 0.10 + 1.90 x 0.70^e and
  validation 0.12 + 1.88 x 0.72^e, both from 2.0000 down to train
  0.1537 and validation 0.1904. Flat or plateau: train
  1.18 + 0.02 x 0.90^e moves only from 1.2000 to 1.1870, about
  1.09 percent in 10 epochs. Rising or diverging: train
  0.50 x 1.35^e climbs to 10.0533, a rise of about 1910.66
  percent. Train falling, validation rising: train
  0.08 + 1.92 x 0.75^e falls to 0.1881 while validation
  0.50 + 0.06 x (e - 5)^2 bottoms out at epoch 5 with 0.5000
  and rises back to 2.0000, a 300 percent rise from its minimum,
  the overfitting signal. The home card links to the mini-lab
  and shows progress. All four Foundations mini-labs are now
  built. The Phase 3 gate passed: all five MVP model labs and all
  four Foundations mini-labs verified through all five steps,
  progress persistence verified, and 646 tests in 68 files passing
  with typecheck, lint, and build. SonarCloud analyses every push to
  `main` and its quality gate must pass, with duplication on new code
  at 3 percent or less and reliability rating A. Test files are
  excluded from duplication detection only, in
  `.sonarcloud.properties`; they are still analysed for reliability,
  and no production file is excluded. See `docs/contributing.md`.
- **Phase 4 Step 4.1: done.** Uniform TrainControls in every Train
  Karo step, all five model labs and all four Foundations mini-labs:
  Step, Play, Pause, Reset to start, Jump to End, and speed 0.5x, 1x,
  2x, with the same labels and disabled states everywhere. At the
  start Reset to start and Pause are disabled; at the end Step, Play,
  and Jump to End are disabled. Jump to End runs the shared model
  steps to the defined end, never a hardcoded final answer: gradient
  descent to the 100 step cap or the step that diverges for Linear
  and Logistic Regression, the final vote with all K neighbours
  revealed for KNN, the complete tree for Decision Tree, convergence
  for K-Means, and the final counter for each Foundations mini-lab
  (step 4 of 4, degree 7, all 8 training sets, epoch 10). 665 tests
  in 69 files passing with typecheck, lint, and build. The SonarCloud
  quality gate is checked after the push, as for every push to
  `main`.
- **Phase 4 Step 4.2: done.** Loss curve upgrade in every lab that
  plots a loss: Linear Regression (MSE), Logistic Regression (log
  loss), Decision Tree (classification error), K-Means (WCSS),
  Overfitting vs Underfitting (test MSE by degree), Bias and
  Variance (running total by training set), and How to Read a Loss
  Curve (train loss by epoch, plus the two line train and
  validation chart). Hovering, tapping, or clicking a point reads
  its exact step and value, and an inspect slider below each chart
  does the same for keyboard and touch without one tab stop per
  point. The green ring marks the minimum of the current history,
  labelled with its step and value, and it moves or clears on reset
  and on a new run. A plain English status line reads the trend:
  falling well, falling slowly, stopped improving, or diverging,
  with honest wording where those words would mislead, test MSE
  rising again as the overfitting signal and a running total
  settling as sets arrive, and no trend claimed from one point.
  The thresholds and the best point come from one shared helper,
  `src/lib/lab/loss-status.ts`, reading the exact plotted history.
  KNN and Train / Test Split plot no loss curve, so none was faked
  for them. 694 tests in 71 files passing with typecheck, lint,
  and build. The SonarCloud quality gate is checked after the
  push, as for every push to `main`.
- **Phase 4 Step 4.3: done.** Cost function explorer in the Linear
  Regression and Logistic Regression Train steps. One shared
  component and helper draw a slice through the cost surface: slope
  or intercept for MSE, weight or bias for log loss, with the other
  value fixed at its trained value. Every loss on the curve comes
  from the shared model module `loss()` on the current points,
  including the outlier when it is shown. The amber dot marks where
  the trained model sits, so it moves with each training step and
  returns to the start on reset. The green ring is the exact lowest
  point on a linear slice, with the joint least squares line named
  in the note, and the lowest point found by grid search on a
  logistic slice, labelled as a grid result. Separable logistic
  points get the honest note that no finite best weight and bias
  exist. Hover, tap, or the inspect slider reads exact values. When
  far values would flatten the bowl, the chart top is capped and
  the cap is stated. 710 tests in 74 files passing with typecheck,
  lint, and build. The SonarCloud quality gate is checked after the
  push, as for every push to `main`.
- **Phase 4 Step 4.4: done.** Compare mode in the Linear Regression
  and Logistic Regression Train steps. Pick two learning rates with
  sliders or presets, for example 0.01 against 0.5, and run both
  side by side from the same start on the current points, step by
  step through the shared model module, to the same 100 step limit
  as the main run or the step that diverges. Two labelled curves
  share one chart with a legend, a final loss, step count, and
  status per setting, and a plain English takeaway generated from
  the actual numbers: which diverged, which ended lower, and which
  fell faster. Hover, tap, or the inspect slider reads both values
  at any step, with an ended curve held at its final value and
  labelled. It is a separate sandbox run: it never changes the
  trained model, the challenge trained loss, or saved progress,
  and there is no apply button. Changing a rate or the points
  clears the old run. When a diverged curve would flatten the
  chart, the chart top is capped and the cap is stated. Compare
  mode starts with the gradient labs because they are the labs
  with a step by step loss run driven by one setting; KNN,
  Decision Tree, and K-Means choose K or depth before the run
  instead of stepping through it, so their compare view needs
  different axes and words and is not faked here. 725 tests in 77
  files passing with typecheck, lint, and build. The SonarCloud
  quality gate is checked after the push, as for every push to
  `main`.
- **Phase 4 Step 4.5: done.** History strip in every Train Karo
  step that has a real step history: all five model labs plus
  Overfitting vs Underfitting, Bias and Variance, and How to Read
  a Loss Curve. One shared table shows the last five steps, enough
  to see the trend on a phone, with the step, the parameters or
  their honest equivalent, how they changed, the loss, and the
  exact change in loss that step made. Linear and Logistic
  Regression record each gradient step as it runs, including every
  step inside Jump to End, so slope and intercept or weight and
  bias before and after are the run itself, and a diverged step
  stays as the last row with a positive loss change. KNN has no
  trained parameters or training loss, so its strip shows the
  revealed neighbour, the vote tally, and the vote margin labelled
  as not a loss. Decision Tree shows each split, its depth, and
  the classification error change. K-Means shows the centroids,
  the exact centroid move, and the WCSS change, with the
  confirming converged step at zero change. Foundations show
  degree and test MSE, training set and running total, and epoch
  with train and validation loss. Reset clears the strip, Jump to
  End fills it with the real last steps, and compare mode is a
  sandbox that never writes to the main history. Train / Test
  Split has no strip: its four steps are a procedure order, split,
  memorise, predict, score, with no evolving parameters or loss
  per step and the test score held back until the end, so a
  history table there would be faked. The table has a caption,
  column headers, the step as row header, the latest row marked
  in text, and a keyboard focusable sideways scroll region on
  narrow screens. 742 tests in 80 files passing with typecheck,
  lint, and build. The SonarCloud quality gate is checked after
  the push, as for every push to `main`.
- **Phase 4: done, gate passed.** All five model labs and all four
  Foundations mini-labs verified through all five steps, progress
  persistence and every challenge re-checked, uniform TrainControls,
  the loss curve upgrade, the cost explorer, compare mode, and the
  history strip verified in place. 742 tests in 80 files passing
  with typecheck, lint, and build. The gate set a 20 second Vitest
  test timeout, because the heaviest jsdom lab tests take over 4
  seconds when workers share a small CPU and the 5 second default
  flaked under parallel load.
- **Phase 5 Step 5.1: done.** The full question bank: every model
  lab now has 8 quiz questions and 3 challenges in Test Karo, up
  from 6 and 2. Each model gained one numerical question and one
  common-mistake question, named as such in their topics, and a
  third challenge that reuses an existing checker and the lab
  state the lab already supplies, so no lab wiring changed. Linear
  Regression: MSE below 0.03 within 100 steps, first reached at
  step 31 at learning rate 0.05, while the default 0.01 only
  reaches 0.0377 in 100 steps. Logistic Regression: log loss
  below 0.15 within 100 steps, first reached at step 64 at
  learning rate 1, while the default 0.5 only reaches 0.1684.
  KNN: held-out accuracy at least 1.0, failing at K = 1 with
  0.875 and passing at K = 3. Decision Tree: held-out accuracy
  at least 1.0, failing at depth 1 with 0.75 and passing at
  depth 2. K-Means: WCSS below 12 in at most 1 training step,
  passing at step 1 with WCSS 11 and failing before training at
  26, after a second step over the limit, and at K = 1 with 107.
  Every new answer and every pass and fail boundary is proved in
  `src/lib/content/question-bank.test.ts` by independent
  arithmetic or by running the shared model modules, and each
  spec sheet in `content/specs/` carries the new questions,
  worked checks, and challenge. The Foundations mini-labs keep
  their 4 questions and 1 challenge in this step. 760 tests in
  81 files passing with typecheck, lint, and build. The
  SonarCloud quality gate is checked after the push, as for
  every push to `main`.
- **Phase 5 Step 5.2: done.** Per-option quiz feedback: every one
  of the 56 quiz questions (8 per model lab, 4 per Foundations
  mini-lab) now carries one feedback string per option, 224 in
  total. Each wrong option feedback names the specific mistake or
  misconception behind that option and states the correct idea,
  and the correct option feedback confirms why it is right, so no
  answer gets a bare Correct or Incorrect. `QuizQuestion` requires
  `optionFeedback` with exactly 4 non-empty strings and the content
  validator enforces it. `QuizEngine` shows the selected option
  feedback under a Feedback on your answer label, above the
  existing explanation, and the review screen repeats it for wrong
  answers. No question, option, correct index, or explanation
  changed, and scoring, retake, and progress callbacks are
  unchanged. Data-driven tests in
  `src/lib/content/quiz-feedback.test.ts` loop over all 56
  questions asserting 4 distinct, non-generic feedback strings per
  question. 766 tests in 82 files passing with typecheck, lint,
  and build. The SonarCloud quality gate is checked after the
  push, as for every push to `main`.
- **Phase 5 Step 5.3: done.** The challenge checker, completed:
  every challenge is still checked automatically against the live
  playground state, the hint still appears only after two failed
  attempts and never after the first, and the solution view is now
  reachable after a challenge is passed as well as after giving up.
  A passed challenge, including one seeded from saved progress on
  remount, shows a View solution toggle that reveals the target and
  the proved route to reach it without re-reporting the pass, and
  the panel header summarises the passed count, for example 2 of 3
  challenges passed. Every solution is now specific to its
  challenge and states the proved route with the values that pass
  and the nearby values that fail, for all 15 model challenges and
  all 4 Foundations challenges, including the two hidden challenges
  that share one id: the Linear hidden fit is slope 1, intercept 1
  with hidden MSE 0, and the Logistic hidden fit is weight 2, bias
  -3 with hidden log loss 0.1809. No challenge target, checker
  boundary, question, or progress format changed. Data-driven tests
  in `src/components/ChallengePanel.all-challenges.test.tsx` cover
  all 19 challenges, proving a passing live state passes, a failing
  live state fails, hint timing, and solution reachability after
  pass, after a seeded pass, and after giving up, but not before
  either. 788 tests in 83 files passing with typecheck, lint, and
  build. The SonarCloud quality gate is checked after the push, as
  for every push to `main`.
- **Phase 5 Step 5.4: done.** Quiz results with a topic breakdown:
  the results screen still shows the score, percentage, and time
  taken, and now groups answers by topic with a correct count per
  topic. Missed topics are marked in rose, all-correct topics in
  green, and a perfect score shows no missed topics. Every missed
  question carries a Review link that jumps back to the exact lab
  step that teaches its topic, preserving the current lab path and
  setting only the step search param, for example
  `/models/linear?step=samjho` or
  `/foundations/bias-variance?step=train`. The topic to step mapping
  lives in `src/lib/content/quiz-review.ts`, keyed by lab and
  question id, so no lab component and no question content changed.
  Data-driven tests in `src/lib/content/quiz-review.test.ts` prove
  all 56 questions across the 5 model labs and 4 Foundations
  mini-labs map to exactly one of dekho, khelo, samjho, train, or
  test with no stale entries, and pin the review step for
  representative questions from every lab. Score, time, retake, and
  progress callbacks are unchanged. 818 tests in 84 files passing
  with typecheck, lint, and build. The SonarCloud quality gate is
  checked after the push, as for every push to `main`.

- **Phase 5 Step 5.5: done.** Overall progress on the home page: a
  completion ring across all 9 labs (the 5 model labs and the 4
  Foundations mini-labs, 5 steps each, 45 steps in total), the total
  challenges passed out of the 19 available (15 model challenges and
  4 foundations challenges), and a simple day streak. The summary is
  derived in `src/lib/home/overall-progress.ts` from the lab lists,
  the step order, and the shared challenge ids in
  `src/lib/challenges/challenge-ids.ts`, which a data-driven test
  cross-checks against the five content files and the four
  foundations challenge constants, so no total is hardcoded in the
  home component. Only known unique steps and known challenge ids for
  that lab are counted, so stale saved ids never push a total past
  its cap. The streak stamps local calendar dates into an optional
  `activityDates` list beside the lab entries in the same
  `seekhoml-progress-v1` store, through the shared write functions
  `completeStep`, `recordQuizScore`, and `recordChallengePassed`, so
  every lab records activity with no lab change. Data saved before
  this step has no dates, reads exactly as before with a streak of
  0, and loses no steps, quiz scores, or passed challenges. The
  streak counts consecutive days ending today, or ending yesterday
  when today has no activity yet. The ring carries a progressbar role
  and a visible percent and step count, so it has a text equivalent,
  and the summary stacks on phone widths. 837 tests in 85 files
  passing with typecheck, lint, and build. The SonarCloud quality
  gate is checked after the push, as for every push to `main`.
- **Phase 5: done, gate passed.** All five model labs and all four
  Foundations mini-labs verified through all five steps. The question
  bank holds 56 questions in total, 8 per model lab and 4 per
  Foundations mini-lab, each with a checked answer and specific
  per-option feedback, 224 feedback strings in total. All 19
  challenges, 15 model challenges and 4 Foundations challenges,
  auto-check against the live lab state, with the hint after two
  failed attempts and the solution view after passing or giving up.
  Quiz results break down by topic, and every missed question has a
  Review link that jumps to the lab step that teaches its topic.
  Progress saved before the day streak existed, with no activity
  dates, still reads back with its steps, best quiz scores, and
  passed challenges intact, and the home page shows the overall
  progress ring, the challenge total out of 19, and the day streak.
  837 tests in 85 files passing with typecheck, lint, and build.
- **Phase 6 Step 6.1: done.** Accuracy audit of every formula,
  worked number, quiz answer, feedback string, challenge boundary,
  and diagram label in all 9 labs, recomputed from the datasets.
  No quiz correct answer was wrong. The audit fixed the wording
  that was: the K-Means point (3.5, 4) is the mean of all twelve
  points, not the right centroid, and the converged WCSS falls
  96, then 2.83, then 2.83 again, so it never rises but the gains
  are not smaller each time. The KNN groups now read five, four,
  and one, adding up to the ten lab points. Log loss is written
  with ln, the natural log its values use, and the threshold rule
  states at or above. Accuracy challenge titles say at least
  0.90, matching the checker. A loss exactly at its target now
  reads as not below the target. The max steps label only shows
  on challenges whose checker enforces it. The Decision Tree
  Samjho panel explains why its depth 0 majority leaf error,
  0.33, differs from the untrained starting leaf error, 0.67.
  Proofs live in `src/lib/content/accuracy-audit.test.ts`.
  842 tests in 86 files passing with typecheck, lint, and build.
  The SonarCloud quality gate is checked after the push, as for
  every push to `main`.
- **Phase 6 Step 6.2: done.** Language pass on Samjho text:
  short, direct, easy English, one idea per sentence. Every
  Samjho sentence in the five model labs is now 20 words or
  fewer, proved in `src/lib/content/samjho-language.test.ts`,
  and new terms are defined where a beginner first meets them:
  threshold as the cut off probability, features, split, leaf,
  and pure node, K as how many neighbours vote, assignment, and
  WCSS spelled out as within cluster sum of squares. The
  gradient gets one plain line in the Linear and Logistic
  Samjho panels, epoch and held out data are defined in How to
  Read a Loss Curve, and the longest foundations feedback
  sentences were split so each carries one idea. No number,
  answer, or challenge changed. 844 tests in 87 files passing
  with typecheck, lint, and build. The SonarCloud quality gate
  is checked after the push, as for every push to `main`.
- **Phase 6 Step 6.3: done.** First-time user fixes from a
  simulated walkthrough. No real users were observed for this
  step, so this is not a real user test. The top five issues
  found were fixed, and only those five: (1) the home FAQ no
  longer says four models are coming soon, all five models and
  the four foundations mini-labs are available now, (2) every
  model Khelo step now has a What carries over note that says
  which points and settings are used again in Samjho, Train
  Karo, and Test Karo, and which ones do not carry, such as the
  Khelo line not being the training start, (3) every model
  Train Karo step states its goal up front, for example MSE
  below 0.05 within 100 steps, and names the method in plain
  words such as gradient descent, never as a raw id such as
  gradient-descent, (4) Dekho tells a first-time learner to
  press Play to watch, or to press Step forward when reduced
  motion is on, and the hint hides while playing, and (5) every
  model Khelo step defines its control words in plain English,
  such as slope, threshold, feature, max depth, K, cluster,
  and centroid, in a Words in this step panel. The shared
  panels live in `src/components/lab/FirstTimeGuide.tsx`, and
  `src/components/lab/first-time-labs.test.tsx` checks the
  Khelo, Train Karo, and Dekho fixes in all five model labs.
  No quiz answer, challenge target, or saved progress format
  changed. 867 tests in 89 files passing with typecheck, lint,
  and build. The SonarCloud quality gate is checked after the
  push, as for every push to `main`.

- **Phase 6 Step 6.4: done.** Performance and accessibility.
  A draggable scatter plot is now one keyboard tab stop: bracket
  keys choose a point, T chooses the test point, arrow keys move
  the selected point, and Shift plus arrow moves further, with the
  selection stated in the caption. Sliders stay native range
  inputs and quiz options stay native buttons. The chart axis
  colour rose from `#64748b` to `#94a3b8`, from 3.64 to 1 to
  6.76 to 1 against the surface colour, so axis and muted text
  meet AA 4.5 to 1 on every lab surface, proved by contrast
  ratios computed in the test. One global focus-visible outline
  now covers links, buttons, sliders, quiz options, and the plot.
  Focus moves to Next after a quiz answer, to the new question,
  to the results heading, to the challenge result message after
  a check, and to the solution after giving up, instead of being
  lost when a button disables or disappears. Reduced motion is
  respected app wide through MotionConfig in the root layout,
  global CSS that stops animation and transitions, and the Dekho
  player autoplay ban. Labs load through per slug dynamic
  imports in `src/components/lab/LabLoader.tsx`, so a route loads
  only the lab its slug names. Bundle check from the production
  build manifests, counting the client JS and CSS a route
  references plus the async lab chunks, raw bytes with gzip sums
  in brackets: model lab pages went from 1,209,918 bytes
  (346,983 gzip) for every model to 1,080,676 to 1,107,561 bytes
  (319,827 to 327,469 gzip) depending on the model, and
  foundations pages from 1,109,497 bytes (323,467 gzip) to
  1,046,218 to 1,063,668 bytes (308,146 to 313,976 gzip). The
  saving is modest because shared chunks dominate. Honest
  limits: no Lighthouse run was possible in the build
  environment, which has no Lighthouse or Chrome binary, so no
  Lighthouse score is claimed. No screen reader and no real
  phone browser were used; keyboard, focus, contrast, and
  structure are proved in jsdom tests in
  `src/components/accessibility.test.tsx`. No quiz answer,
  challenge target, or saved progress format changed. 886 tests
  in 90 files passing with typecheck, lint, and build. The
  SonarCloud quality gate is checked after the push, as for
  every push to `main`.
- **Phase 6 gate: PASS.** Content hardening and QA is complete:
  accuracy audit with no wrong quiz answer, Samjho language pass,
  top five first-time user fixes from a simulated walkthrough with
  no real users observed, and performance and accessibility fixes
  with honest limits, no Lighthouse score claimed, no screen
  reader or real phone browser used. Gate verification: 886 tests
  in 90 files, typecheck, lint, and build passing with 16 static
  pages, banned checks 0, home plus all 9 labs at all 5 steps
  returning HTTP 200 on the live site, 46 of 46 URLs. The plan
  done line about a first-time user finishing a lab unaided is
  not claimed as proven, because no real user was observed.
- **Phase 7 Step 7.1: done.** Launch readiness for the production
  site at https://seekhoml.vercel.app/ : shared site constants in
  `src/lib/site.ts` (live URL, repository, feedback route, lab
  paths), launch metadata in the root layout (canonical base, title
  template, Open Graph and Twitter share cards), a 1200 by 630 share
  image at `public/og-image.svg` in the locked step colours, a
  sitemap listing the home page, all 5 model labs, and all 4
  foundations mini-labs, and robots rules that allow crawling,
  keep the design system reference out of search results, and name
  the sitemap. Checks live in `src/app/launch-metadata.test.ts`.
  No lab content, quiz answer, challenge target, or saved progress
  format changed. 891 tests in 91 files passing with typecheck,
  lint, and build. The SonarCloud quality gate is checked after
  the push, as for every push to `main`.
- **Phase 7 Step 7.2: done.** Analytics, feedback, and About.
  Vercel Web Analytics is wired in the root layout through
  `@vercel/analytics`, page views only, no custom events and no
  paid plan. Collection needs analytics enabled for the project
  in the Vercel dashboard, Analytics tab, Enable, so analytics is
  not claimed live until that is done and data is seen. The About
  page at `/about` states what SeekhoML is, the five steps, and
  what is inside, 5 model labs, 4 foundations mini-labs, 56 quiz
  questions, and 19 challenges, with no invented users or results.
  Feedback links in the home footer, the About page, and the home
  navigation About entry point to the repository issue tracker,
  https://github.com/abdulhayykhan/SeekhoML/issues , an existing
  public channel. The sitemap now lists 11 URLs including
  `/about`. Checks live in `src/app/about/page.test.tsx` and
  `src/app/launch-metadata.test.ts`. No lab content, quiz answer,
  challenge target, or saved progress format changed. 896 tests
  in 92 files passing with typecheck, lint, and build. The
  SonarCloud quality gate is checked after the push, as for every
  push to `main`.
- **Phase 7 Step 7.3: done.** Share pack prepared, nothing
  posted. `docs/share-pack.md` holds the checked facts, a one
  line description, a portfolio entry draft, a LinkedIn post
  draft, a short post draft, a screenshot shot list with exact
  live routes and alt text, and a before you post checklist.
  The README now opens with the logo, the live, About, and
  feedback links, and a link to the share pack. Screenshots are
  captured from the live site and attached to a post directly,
  they are not committed, because the push flow carries text
  files only. Posting and portfolio publishing stay with ABDI.
  No lab content, quiz answer, challenge target, or saved
  progress format changed. 898 tests in 92 files passing with
  typecheck, lint, and build. The SonarCloud quality gate is
  checked after the push, as for every push to `main`.
- **Phase 7 gate: PASS.** Vercel launch is complete: production
  metadata, sitemap, and robots live, About page and feedback
  links live, analytics wired, and the share pack prepared in
  `docs/share-pack.md` with nothing posted. Gate verification:
  898 tests in 92 files, typecheck, lint, and build passing with
  19 static pages, banned checks 0, and 53 of 53 live URLs
  returning HTTP 200, home, About, sitemap, robots, share image,
  icons, and all 9 labs at all 5 steps. Honest limits: the plan
  done line about a week of stable real use is not claimed yet,
  that week starts at launch. Portfolio publishing and posting
  stay with ABDI, the drafts are ready in the share pack.
  Analytics collection needs analytics enabled for the project
  in the Vercel dashboard before page view data is claimed.
  Load timing was measured from the build environment, not on
  mobile data or a real phone browser.
- **Audit fix pass, group 1: done.** Lab navigation and state fixes
  from the post-launch audit. Browser back to the entry URL with no
  step param, or an invalid one, now returns to Dekho. Completed
  steps saved in progress stay reachable when a lab is re-entered
  at Dekho, together with the step after the furthest completed
  one, and locked steps say "Finish earlier steps to unlock".
  Clicking the current step adds no duplicate history entry. A
  step change moves focus to the step heading, scrolls to the top
  of the shell (instantly under reduced motion), and announces the
  step politely, without stealing focus on first mount, and labs
  start with a skip link to the lab content. The home page has no
  skip link yet, because the shared layout has no single main
  target across home, About, and labs. In-progress quiz state,
  finished results, challenge attempts, and challenge give-ups
  survive leaving the Test step and coming back, through the lab
  session in `src/components/lab/lab-session.tsx`. Quiz review
  links switch step in page instead of reloading, so results are
  kept. Giving up on a challenge is saved in the same
  `seekhoml-progress-v1` store as an optional `challengesGivenUp`
  list per lab, so the solution view survives a reload, and data
  saved before this fix reads exactly as before. Training Play
  pauses when the learner leaves the Train step and never resumes
  by itself on return, and a polite live region announces training
  paused or complete once, not every step. 913 tests in 93 files
  passing with typecheck, lint, and build. The SonarCloud quality
  gate is checked after the push, as for every push to `main`.

- **Audit fix pass, group 2: done.** Progress integrity fixes from
  the post-launch audit. Every progress event in all 9 labs now
  reads the saved store fresh and writes back through the shared
  lab progress hook, so two open tabs no longer erase each other
  from a stale mount snapshot, and a storage event refreshes the
  other tab. Continue where you left off follows an additive
  `lastActive` lab and step in the same `seekhoml-progress-v1`
  store, across model labs and foundations mini-labs, with old data
  reading exactly as before and falling back to the first partial
  lab. A foundations-only partial lab gets a continue card, a
  learner who finished every lab sees an all labs complete message,
  and a finished lab with none partly done no longer reads as no
  progress yet. The home progress panel shows a neutral loading
  placeholder that reserves its space until saved progress loads,
  so there is no false zero-progress flash. Blocked storage shows
  one dismissible notice on home and in labs that progress will not
  be saved, instead of failing silently. Test Karo completes only
  when the learner submits a quiz attempt, passes a challenge, or
  gives up on a challenge: clicking through to Test or clicking
  Finish lab alone completes nothing and stamps no streak day,
  earlier steps are unchanged, and a Test step already saved as
  complete stays complete. Home model and foundations cards count
  only known challenge ids for that lab. The home progress panel
  can export progress as a JSON download in the saved shape and
  reset all progress after an inline confirm. Import is not
  available yet, so the export is a backup record, not a restore
  file. Home and About start with a skip link to the main content.
  950 tests in 94 files passing with typecheck, lint,
  and build. The SonarCloud quality gate is checked after the push,
  as for every push to `main`.

- **Audit fix pass, group 3 (part 1, B1): done.** The Khelo scatter
  chart no longer collapses to a tiny circle. The plot was observing
  its own bordered box, and the reported content width excludes the
  border, so every measurement shrank the plot by the border width
  again until it vanished. It now observes an outer frame whose CSS
  aspect ratio reserves the space, ignores zero or tiny measured
  widths and recovers when a normal width returns, scales the canvas
  backing store by devicePixelRatio with drag maths unchanged, and
  allows vertical page scroll over the plot until a press grabs a
  point. 954 tests in 94 files passing with typecheck, lint, and
  build. The SonarCloud quality gate is checked after the push, as
  for every push to `main`.

- **Audit fix pass, group 3 (part 2, B2 and B7): done.** Train Karo
  goals now reflect the setup carried over from Khelo in all five
  model labs: current point count and outlier in Linear, current
  points in Logistic, current K and test point in KNN, current max
  depth, points, and test point in Decision Tree, and current K,
  points, and converged WCSS in K-Means. When the carried-over
  points make the goal impossible, for example the Linear outlier
  with a best possible MSE of 8.40 against a goal below 0.05,
  overlapping Logistic classes, a Decision Tree that cannot reach
  error 0 at the current depth, or K-Means at K = 1 with converged
  WCSS 107, Train Karo warns with the exact floor and offers Reset
  points to the starting set in Train itself. 959 tests in 95 files
  passing with typecheck, lint, and build. The SonarCloud quality
  gate is checked after the push, as for every push to `main`.

- **Audit fix pass, group 3 (part 3, B3): done.** Trained state
  survives a reload and a deep link straight to Test Karo. Each
  model lab saves an additive `trainedState` snapshot in the same
  `seekhoml-progress-v1` store through the shared read-modify-write
  path: trained loss and step count, plus the essential parameters
  its challenges read, slope and intercept and trained line,
  weight and bias and trained boundary, K and test point, max
  depth, test point, prediction and held-out accuracy, or K, test
  point, and centroids. Data saved before this fix reads exactly
  as before, and a corrupt snapshot is dropped without touching
  the rest of the progress. Points moved in Khelo, the loss
  history, and history strip rows are session only, and the Test
  step says so when it restores a trained result. 965 tests in
  95 files passing with typecheck, lint, and build. The
  SonarCloud quality gate is checked after the push, as for every
  push to `main`.

- **Audit fix pass, group 3 (part 4, B6 and B15): done.** Challenge
  checkers now enforce the exact setup their text states. The KNN
  prediction challenge fails at a different K or a moved test
  point, the Decision Tree challenges fail at max depth 3 or a
  moved test point, and the K-Means challenges fail at K = 3 or a
  moved test point, each naming the stated setup. All 19
  challenges were audited: every model challenge description now
  states its checked values, and challenges that allow any
  setting, such as KNN held-out accuracy at any K, say so. The
  foundations challenges state their exact checked value too.
  Challenge cards show attempts used, and Try again after giving
  up clears the saved give-up, hides the solution again, and
  keeps the attempt count. 970 tests in 95 files passing with
  typecheck, lint, and build. The SonarCloud quality gate is
  checked after the push, as for every push to `main`.

- **Audit fix pass, group 4, viewport fit: done.** ABDI asked that
  everything adjust on one screen on any device size, because the
  Linear Dekho chart filled the whole viewport and Play, the stage
  text, and Next sat below the fold. The lab shell is now compact:
  one header row, a one line tagline on phones, the five steps in
  one compact row at every width instead of five stacked rows
  (finding 31, about 380px before), and Back and Next in a sticky
  bar that stays visible at the bottom of the viewport. Locked
  steps keep AA contrast with bright muted text instead of half
  opacity, and muted text and chart axes moved to `#a8b6c8`
  (finding B19). Every chart is capped in dvh with its aspect
  ratio preserved through the shared `lab-chart-fit` frame, so a
  chart is never taller than its share of the screen and never
  letterboxes: Dekho 42dvh, scatter 38dvh, loss 30dvh, cost and
  compare 28dvh, foundations curves 32dvh, and LossChart,
  CostExplorer, and CompareMode svgs are `h-auto w-full` inside
  those frames (finding 10). Before and after, per step type, in
  all 9 labs: Dekho before was a full width chart, then hint,
  stage text, loss, and controls stacked below it, after is the
  capped chart beside stage text, live loss, Play, Pause, Replay,
  Step, stage dots, a new 0.5x, 1x, 2x speed control, and a
  progress bar on wide screens, compactly stacked on narrow ones.
  Khelo before put two guide cards above the chart, after puts
  chart, sliders side by side, live value, and resets first, with
  the guide after the core in a collapsible card that starts open
  (B19), a short keyboard hint beside draggable charts, and Reset
  all beside Reset points, labelled so it is clear Reset points
  keeps slider values and Reset all restores points and sliders.
  Samjho before stacked two formula panels and a long table,
  after puts the formulas side by side on wide screens with the
  breakdown table scrolling inside a 38dvh box, ready for live
  inputs in a later group. Train Karo before stacked goal, rules,
  controls, mechanics, and chart, after has a compact goal with
  an explicit Goal met badge, rule chips, compact controls, step
  mechanics in a disclosure, and the capped loss chart or tree
  with the live metric. Test Karo before stacked tall options,
  after has options in two columns on wide screens with 44px
  targets, compact feedback, and compact challenge cards, while
  results and review may scroll. Classification Dekho and Khelo
  charts use padded domains, wider margins with tick labels
  inside the plot, and a visible Class 0 and Class 1 legend, so
  points sit inside the plot instead of on its edge (B10).
  Glass blur is 8px instead of 16px and is dropped on the large
  shell panel on small screens, keeping the glass gradient and
  border (finding 30). The lab loading fallback is a skeleton in
  the same compact shell shape, reserving nav, chart, and
  controls height (finding 40). Honest limit: layout is proved
  by jsdom class and style assertions for every step type in all
  9 labs in `src/components/lab/audit-fixes-group4.test.tsx`, not
  by a real browser measurement, because Playwright is not
  installed in this environment and that decision belongs to a
  later audit group. The core is sized for typical desktop,
  laptop, tablet, and phone heights. On a very small phone such
  as 320 by 568, the chart, main controls, live value, and the
  sticky Next bar stay reachable together, but stage
  descriptions, guide cards, tables, mechanics, history, cost,
  compare, and quiz review are secondary and may need a short
  scroll in some steps, rather than shrinking text below readable
  size or touch targets below 44px. 1028 tests in 96
  files passing with typecheck, lint, and build. The SonarCloud
  quality gate is checked after the push, as for every push to
  `main`.

- **Audit fix pass, group 5 (part 1, content): done.** Foundations
  exact-value challenges and model prediction challenges no longer
  reveal the exact answer in title, description, target label, or
  hint before a pass or give-up. The exact value is in
  `solutionTargetLabel` and the proved solution, shown only after
  passing or giving up. Checkers, targets, and boundaries are
  unchanged, and setup values the learner must reproduce stay
  stated. Decision Tree Samjho defines Gini and p, Logistic log
  loss uses ln in both terms, and notation where clauses define
  entropy p, K-Means argmin and mu k, Linear y-hat, and Bias and
  Variance expectation and sigma squared. Samjho sentences stay at
  most 20 words in model labs and foundations mini-labs, proved in
  `src/lib/content/samjho-language.test.ts`. Home, About, and the
  share pack qualify universal step claims: foundations have no
  drag, K-Nearest Neighbours has no training loss and its Train
  panel says prediction uses distance voting, and Train and Test
  Split scores accuracy. The logistic decision boundary follows
  the threshold, with the p = 0.5 boundary also shown. The Linear
  outlier caption is conditional on the current line. The Decision
  Tree Train initial leaf holds all 12 points and predicts the
  majority class 1, so the baseline error is 4/12, about 0.33, and
  history is consistent with that. Loss Curve epoch 0 says not
  enough points yet. Centroids are amber squares in Dekho, Khelo,
  and Train, matching the glossary. Naming choice: exam-style is
  hyphenated, K-Nearest Neighbours is the full name with KNN as
  the short label after first mention, and every Samjho heading
  is "<topic> in one formula". 1033 tests in 97 files passing
  with typecheck, lint, and build. The SonarCloud quality gate is
  checked after the push, as for every push to `main`.

- **Audit fix pass, group 5 (part 2, quiz and formatting): done.**
  The hidden dataset challenges now have slope and intercept, or
  weight and bias, sliders in Test Karo beside the hidden loss,
  with blind search explained and the hidden points still hidden.
  Quiz best and last scores show on the Test page and results.
  Last score is an additive `lastQuizScore` in the same progress
  store, so old data reads exactly as before. After answering,
  the correct option carries a Correct answer label and the picked
  wrong option carries Your answer, not colour alone, and retake
  clears both. Lab page titles no longer duplicate the brand
  through the title template. Number formatting is shared in
  `src/lib/lab/format-number.ts`: K, depth, and epoch show as
  integers, raw floats are rounded and trimmed, 1 step grammar is
  correct, and slider ids use useId with no redundant aria-label.
  1039 tests in 99 files passing with typecheck, lint, and build.
  The SonarCloud quality gate is checked after the push, as for
  every push to `main`.

- **Audit fix pass, group 5 (part 3, accessibility): done.**
  Play, Pause, Step, Reset, and Jump to End in TrainControls, and
  Play, Pause, Replay, Step back, and Step forward in DekhoPlayer,
  move focus to the counterpart button when the focused button
  disables itself. TreeView and LossChart use plain labelled
  regions instead of invalid tree and image roles. Slider ids use
  useId with no spaces and no redundant aria-label. Header, footer,
  Back to model map, and quiz review links have 44 pixel minimum
  touch targets. Samjho tables are focusable labelled scroll
  regions. FormulaPanel hides the visual KaTeX from assistive
  technology and keeps the plain text. The main learning rate
  control has preset chips for 0.001, 0.01, 0.05, 0.1, 0.5, and 1
  where the lab limits allow them, beside the accessible slider.
  1044 tests in 100 files passing with typecheck, lint, and build.
  The SonarCloud quality gate is checked after the push, as for
  every push to `main`.

- **Audit fix pass, group 5 (part 4, guides and live inputs): done.**
  All four foundations mini-labs now have the model lab KheloGuide
  Words panel after the interactive core and a TrainGoal panel in
  Train Karo, with honest method lines and no fake training loss.
  Every Samjho step has small live inputs on Samjho itself, Try it
  here, reusing the Khelo state so the formula numbers update at
  once. K-Nearest Neighbours Samjho states that a stored point
  votes for itself when it is scored. About secondary links use
  the secondary button variant. The hero primary action is neutral
  Start learning before progress loads, then Continue the next
  unfinished lab, Start with Linear Regression for a new learner,
  or Review the labs at 100 percent, with no false start flash.
  1048 tests in 101 files passing with typecheck, lint, and build.
  The SonarCloud quality gate is checked after the push, as for
  every push to `main`.

- **Audit fix pass, group 6 (part 1, lazy KaTeX): done.** KaTeX and
  its CSS load only when a Samjho panel mounts, through React.lazy
  into `FormulaPanelKatex.tsx`. The plain formula and live values
  show at once while that chunk loads, and the typeset HTML is
  memoized on the latex string. Model content is parsed once at
  module scope in the five model labs. Measured from the local
  production build manifests before and after: global CSS fell from
  62,285 to 37,902 bytes raw, home page assets from 805,548 to
  781,165 bytes raw (243,142 to 239,365 gzip), and the largest
  chunk from 361,146 to 263,435 bytes raw. Samjho still downloads
  the KaTeX chunk itself, 263,435 bytes raw and 75,807 gzip plus
  24,383 bytes of KaTeX CSS, but no other route or step does.

- **Audit fix pass, group 6 (part 2, home islands): done.** The
  home page is now a server component. Static copy renders on the
  server, and only the progress provider, hero action, progress
  and continue panels, model and foundations cards, and FAQ
  toggles are client islands in
  `src/components/home/HomeProgress.tsx`. The fade-up animation is
  plain CSS, scroll-driven where supported and simply visible
  where not, and the root layout no longer wraps every route in
  Framer Motion, so the home and About pages download none of it.
  The SaaS sections, progress placeholder, export, reset, and hero
  continue copy are unchanged. Measured from the local production
  build manifests: home page assets fell from 781,165 to 649,254
  bytes raw (239,365 to 196,818 gzip) in this step, and from
  805,548 raw (243,142 gzip) before group 6. About fell from
  649,088 raw (193,859 gzip) before group 6 to 622,909 raw
  (189,177 gzip), with no Framer Motion chunk in either route.

- **Audit fix pass, group 6 (part 3, dead code and render tests):**
  done. The unused direct dependencies `d3` and `d3-array` are
  removed from `package.json` and the lockfile, 26 packages
  pruned. Only the used subpackages stay: `d3-axis`, `d3-scale`,
  `d3-selection`, and `d3-shape`, with `d3-array` remaining only
  as a transitive dependency of `d3-scale`. The unused
  `CLASS_COLORS` export is removed. `foundationStepHref` stays,
  because the home progress island uses it for continue links.
  Source-string tests for the lab loader and motion provider are
  replaced with real render tests in
  `src/components/audit-group6-render.test.tsx`, which also adds
  the first direct CheckboxField tests. The leftover starter
  files `public/file.svg`, `public/globe.svg`, `public/next.svg`,
  `public/vercel.svg`, and `public/window.svg` have no references,
  but the snapshot push flow cannot delete files, so they stay
  until a deletion-capable push removes them.

- **Audit fix pass, group 6 (part 4, browser smoke test): done.**
  `e2e/smoke.mjs` drives a real headless Chromium over the
  DevTools protocol with no new dependency, because Playwright is
  not installed here and would be a large dev dependency. Run
  `npm run build`, then `node e2e/smoke.mjs`, with `CHROME_PATH`
  set if Chromium is not at a known install path. It checks home and About
  for horizontal scroll at 320x568, 390x844, 768x1024, 1280x720,
  and 1366x768, all 9 labs for horizontal scroll and chart aspect
  at 320 and 390 widths, the Dekho step bar inside the viewport
  for every lab at phone, tablet, laptop, and desktop sizes, and
  the lazy KaTeX formula rendering in Samjho. First real run:
  119 of 119 checks passed in chrome-headless-shell 159 against
  the local production server, no overflow found. This is a
  headless Chromium check, not a real phone browser or a screen
  reader pass.

- **Audit fix pass, group 7 (final polish): done.** Unknown model
  and foundations slugs now call `notFound()` and return the
  branded 404 page in `src/app/not-found.tsx`, in the SeekhoML
  theme with the five step colours, with a real 404 status instead
  of a streamed 200. The slug is checked before streaming in
  `src/proxy.ts`, because Cache Components streaming would
  otherwise fix the status at 200. Valid routes are
  unaffected. Progress import is implemented on the home page:
  pick an exported JSON file, it is validated strictly by
  `parseProgressImport`, corrupt or unknown files are rejected
  with a clear error and current progress is untouched, unknown
  entries in a valid file are dropped and named, and progress is
  replaced only after an explicit confirm. A valid export
  round-trips exactly. The Khelo value in all four foundations
  mini-labs now persists across a reload in the trained state
  snapshot, test share, degree, flexibility, and curve with epoch,
  with old progress opening at the defaults as before. The README
  project tree was refreshed to the actual shipped tree, and the
  content format claim now states update rules per lab method
  instead of calling every rule gradient descent. The share image
  SVG text was resized so nothing clips, and a 1200 by 630 PNG
  render was prepared outside the repo; it is not shipped, because
  the push flow cannot carry binary files, and the Logo section
  above states how to add it through the GitHub web upload and
  switch the metadata. The FAQ lab duration answer was left as
  no set time, because there is no real timing basis for a minute
  count. 1069 tests in 105 files passing with typecheck, lint,
  and build. The SonarCloud quality gate is checked after the
  push, as for every push to `main`.

- **Audit fix pass: complete.** Groups 1 to 7 are done. Group 1
  fixed navigation, session state, focus, and announcements.
  Group 2 fixed progress write safety, continue targets, and the
  Test completion rule. Group 3 fixed trained state persistence
  for the model labs and related audit items. Group 4 made every
  lab step viewport fit. Group 5 fixed content honesty, quiz
  feedback and scores, accessibility, guides, and live Samjho
  inputs. Group 6 made KaTeX lazy, split the home page into server
  copy and client islands, removed dead dependencies and code, and
  added the headless Chromium browser smoke test. Group 7 added
  the branded 404, progress import, foundations Khelo
  persistence, the README tree and claims audit, and the prepared
  share PNG. Shipped counts: 5 model labs, 4 foundations
  mini-labs, 45 steps, 56 quiz questions, 19 challenges. Honest
  limits that remain: no real phone browser check, no screen
  reader pass, Vercel Web Analytics still needs enabling in the
  Vercel dashboard before collection is proven, the five unused
  starter SVGs in `public/` still need a deletion-capable push,
  and the prepared 1200 by 630 share PNG is not shipped until it
  is uploaded through the GitHub web interface and the metadata
  is switched to it.

## The five steps

Every lab follows the same five steps, in this order, each with a locked
accent colour:

| Step | What the learner does | Accent |
| ---- | --------------------- | ------ |
| Dekho | Watch the model work on real points before touching anything | teal `#2dd4bf` |
| Khelo | Move sliders, and drag points in model labs | indigo `#818cf8` |
| Samjho | Read the formula as it updates live with the model | violet `#a78bfa` |
| Train Karo | Step through training or voting and watch the score | amber `#fbbf24` |
| Test Karo | Answer exam-style questions and finish interactive challenges | green `#4ade80` |

Navigation is free backwards and to any step already visited or already
completed in saved progress, plus the step after the furthest completed
one, and forward only one step at a time through the Next Step button.
The current step lives in the `?step=` search param, so the browser back
button moves between visited steps, back to the entry URL with no param
returns to Dekho, and a lab link can open directly on a later step.

## Models

The MVP set is five models. All five models have labs.

| Model | Lab |
| ----- | --- |
| Linear Regression | Live at `/models/linear` |
| Logistic Regression | Live at `/models/logistic` |
| Decision Tree | Live at `/models/decision-tree` |
| K-Nearest Neighbours | Live at `/models/knn` |
| K-Means | Live at `/models/kmeans` |

The guessed hyphenated URL `/models/k-means` permanently redirects to
`/models/kmeans`, so it never lands on the 404 page.

The home page also lists four foundations mini-labs: Train / Test Split,
Overfitting vs Underfitting, Bias and Variance, and How to Read a Loss Curve.
Train / Test Split is live at `/foundations/train-test-split`: a short
five-step mini-lab on 20 labelled points (11 of class 1, 9 of class 0).
The test share slider stops at 10, 20, 30, 40, and 50 percent, so an
80/20 split holds out 4 test points and trains on 16. The example model
is a memorising lookup: it scores 100% on the train points it stored and
50% on the held out test points at every slider stop, because on new
points it can only guess the most common train label. Test Karo has a
4 question quiz and one challenge, set the test share to exactly 20
percent. Overfitting vs Underfitting is live at
`/foundations/overfitting-underfitting`: a short five-step mini-lab
that fits polynomials of degree 0 to 7 to 8 train points,
(0, 8), (1, 3), (2, 3), (3, 1), (4, 1), (5, 3), (6, 4), (7, 7), by
least squares and scores each fit on 7 held out test points between
them. Degree 0 and 1 underfit (test MSE 3.5625 and 3.5648), degree
2 is the good fit with the lowest test MSE, 0.0179, and degree 3
and above overfit, up to degree 7 with train MSE exactly 0 and
test MSE 1.1021. Test Karo has a 4 question quiz and one challenge,
choose the degree with the lowest test error. Bias and Variance is
live at `/foundations/bias-variance`: a short five-step mini-lab
where 8 training sets are sampled from the true pattern f(x) = x / 2
with +2 or -2 noise, the model predicts at x = 0 by averaging the
nearest points, and the flexibility slider runs from averaging all
5 points (flexibility 1, high bias) to using only the nearest point
(flexibility 5, high variance). Bias squared falls from 2.25 to
0.25 while variance rises from 0.8 to 4, irreducible noise stays 4,
and the total expected squared error is lowest at flexibility 3
with 6.3333, against 7.05 at flexibility 1 and 8.25 at flexibility
5. Test Karo has a 4 question quiz and one challenge, choose the
flexibility with the lowest total error. How to Read a Loss
Curve is live at `/foundations/loss-curve`: a short five-step
mini-lab with four formula generated curve shapes over epochs 0
to 10. Falling well takes train loss from 2.0000 to 0.1537 with
validation close behind at 0.1904, the plateau barely moves
train loss from 1.2000 to 1.1870, diverging multiplies the loss
by 1.35 every epoch up to 10.0533, and the overfitting curve
has train loss falling to 0.1881 while validation loss bottoms
out at epoch 5 with 0.5000 and rises back to 2.0000. Khelo
switches curve type and scrubs the epoch with live train and
validation loss, change from the previous epoch, and a plain
English diagnosis with what to change next. Test Karo has a 4
question quiz and one challenge, choose the epoch with the
lowest validation loss. All four foundations cards are linked
and show progress. Any unknown model or foundations slug returns
the branded 404 page with a real 404 status, not a Coming soon
page with a 200 status.

## Home page

The home page is a SaaS-style landing page: hero, how it works, features,
model map with progress per model, foundations, why SeekhoML is different,
a free to use note, FAQ, and footer. Under the hero, the overall progress
summary shows a completion ring across all 9 labs, the total challenges
passed, and the current day streak, after a neutral loading placeholder
that reserves its space so saved progress never flashes as zero. When a
lab is partly done, the home page shows "Continue where you left off"
for the last active lab, model or foundations, at the step the learner
left. Finishing every lab shows an all labs complete message instead.
The progress panel can export progress as JSON, import an exported
JSON file after a confirm, and reset progress after a confirm.
Import validates the file strictly first: corrupt JSON or a file
that is not a SeekhoML export is rejected with a clear error and
current progress is untouched, and unknown entries in a valid file
are dropped and named in the confirm.

## Logo and site icon

The logo is a neubrutalist rounded square on dark navy `#0a0f1e`, with five
scatter dots in the five step accent colours rising from bottom left to top
right, and a bold white regression line with an arrowhead. No text lives
inside the mark, so it stays readable at small sizes. The wordmark reads
Seekho in white with ML in teal.

Files:

- `src/app/icon.svg`: the site icon served at `/icon.svg`
- `public/apple-icon.svg`: the Apple touch icon
- `public/seekhoml-logo.svg`: the standalone logo file
- `src/components/Logo.tsx`: the `Logo` component used in the home page
  header and the lab shell

Share image: `public/og-image.svg` is the shipped 1200 by 630 Open
Graph and Twitter image, wired in `src/app/layout.tsx`. Some
platforms ignore SVG share images, so a PNG render at exactly
1200 by 630 was prepared in audit group 7, but it is not shipped:
the snapshot push flow carries text files only and cannot push a
binary PNG. To ship it, upload the prepared PNG through the GitHub
web interface as `public/og-image.png` (repository, `public`
folder, Add file, Upload files), then switch the two
`/og-image.svg` references in `src/app/layout.tsx` to
`/og-image.png` and push that text change. A text-only Next.js
`opengraph-image` route with `ImageResponse` could generate a PNG
at request time instead; it was evaluated in group 7 and not
adopted, because it adds a runtime image route and changes share
metadata without a platform preview check, while the prepared PNG
plus web upload keeps the current static setup.

## Stack

- **Framework:** Next.js 16.5.1 (App Router) + TypeScript + React 19.3.1
- **Styling:** Tailwind CSS 4.3.3, dark lab theme on `#0a0f1e`
- **Design:** Neubrutalism with a realistic glassmorphism effect and
  animations (Framer Motion). Tokens live in `src/lib/design-tokens.ts` and
  are mirrored as CSS variables in `src/app/globals.css`. The live theme
  reference is at `/design-system`.
- **Visuals:** D3.js + Canvas, KaTeX, Framer Motion
- **ML:** Models written in plain TypeScript and run in the browser, no
  black-box libraries, no backend ML in V1
- **Tests:** Vitest 5.1.2 + Testing Library
- **Analytics:** Vercel Web Analytics through `@vercel/analytics`, page views only. Collection needs analytics enabled for the project in the Vercel dashboard.
- **Deployment:** Vercel only (free tier). No custom build config needed.
  Every push to `main` auto-deploys.

## Project structure

Test files (`*.test.ts` and `*.test.tsx`) sit beside the code they
test and are not listed one by one. The tree below is the shipped
non-test source, refreshed in audit group 7.

```text
SeekhoML
├── README.md
├── AGENTS.md
├── package.json / package-lock.json
├── next.config.ts / next-env.d.ts / tsconfig.json
├── eslint.config.mjs / vitest.config.mts / vitest.setup.ts
├── .sonarcloud.properties / sonar-project.properties
├── docs/
│   ├── architecture.md
│   ├── contributing.md
│   └── share-pack.md
├── e2e/
│   └── smoke.mjs               # Headless Chromium browser smoke test
├── content/
│   ├── models/                 # linear, logistic, decision-tree, knn, kmeans .json
│   └── specs/                  # TEMPLATE, README, one spec per model
├── public/
│   ├── apple-icon.svg
│   ├── og-image.svg            # 1200 by 630 share image, shipped
│   ├── seekhoml-logo.svg
│   └── file.svg, globe.svg, next.svg, vercel.svg, window.svg
│                               # Unused starter files, deletion pending
└── src/
    ├── proxy.ts                # Unknown lab slug 404 check
    ├── app/
    │   ├── page.tsx            # Home page, server component
    │   ├── layout.tsx          # Root layout, metadata, viewport
    │   ├── not-found.tsx       # Branded 404 page
    │   ├── icon.svg            # Site icon
    │   ├── globals.css         # Design tokens and glass styles
    │   ├── robots.ts / sitemap.ts
    │   ├── about/page.tsx
    │   ├── design-system/page.tsx
    │   ├── models/[slug]/page.tsx       # Lab route, 404 for unknown slugs
    │   └── foundations/[slug]/page.tsx  # Mini-lab route, 404 for unknown slugs
    ├── components/
    │   ├── Logo.tsx
    │   ├── ScatterPlot.tsx     # Draggable points, touch and keyboard
    │   ├── LossChart.tsx
    │   ├── FormulaPanel.tsx / FormulaPanelView.tsx
    │   ├── FormulaPanelKatex.tsx  # Lazy KaTeX chunk
    │   ├── TrainControls.tsx
    │   ├── QuizEngine.tsx
    │   ├── ChallengePanel.tsx
    │   ├── MotionProvider.tsx  # Reduced motion config for labs
    │   ├── ProgressStorageNotice.tsx
    │   ├── home/HomeProgress.tsx  # Home progress and FAQ client islands
    │   ├── lab/
    │   │   ├── LabShell.tsx / StepNav.tsx / LabLoader.tsx
    │   │   ├── lab-session.tsx / use-lab-progress.ts
    │   │   ├── DekhoPlayer.tsx / FirstTimeGuide.tsx / HistoryStrip.tsx
    │   │   ├── CompareMode.tsx / CostExplorer.tsx / CheckboxField.tsx
    │   │   ├── LinearLab.tsx / LogisticLab.tsx / DecisionTreeLab.tsx
    │   │   ├── KnnLab.tsx / KMeansLab.tsx / TreeView.tsx
    │   │   ├── TrainMechanics.tsx / chart-fit.ts
    │   │   ├── TrainTestSplitLab.tsx / OverfittingUnderfittingLab.tsx
    │   │   └── BiasVarianceLab.tsx / LossCurveLab.tsx
    │   └── ui/                 # Button, Card, Slider
    ├── lib/
    │   ├── design-tokens.ts    # Step accents, colours, glass, motion
    │   ├── site.ts             # Live URL, repo, lab paths
    │   ├── models/             # types plus one module per model
    │   ├── content/            # model-content parser, quiz-review
    │   ├── specs/model-spec.ts # Spec parser and cross-check
    │   ├── home/               # model-map, landing, overall-progress
    │   ├── foundations/        # ids plus one maths module per mini-lab
    │   ├── lab/                # navigation, dekho, samjho, train helpers
    │   ├── progress/progress.ts  # localStorage progress, export, import
    │   └── challenges/         # checks, ids, hidden and held-out sets
    └── test/lab-test-helpers.ts
```

## Model interface and content format

Every model is a pure TypeScript module that implements the same interface
in `src/lib/models/types.ts`: `createInitialState()`, `trainStep()`,
`predict()`, and `loss()`. `trainStep()` returns a new state and never
mutates the state it was given, and `loss()` is computed from the same
predictions `predict()` returns.

Every model has one content file in `content/models/<id>.json` with the same
shape, defined in `src/lib/content/model-content.ts`: Dekho stages, Khelo
controls, Samjho sentences, a formula template with live value keys, train
settings with update rules for that lab method (gradient descent
for Linear and Logistic Regression, majority voting for K-Nearest
Neighbours, best information gain splits for Decision Tree, and
Lloyd assignment and mean updates for K-Means), quiz questions with
per-option feedback, and challenge rules with a named check function. Use `parseModelContent()` to load a
content file; it throws a clear error listing every problem when a file
does not match the format. Linear Regression is the reference model
(`src/lib/models/linear.ts`, `content/models/linear.json`).

## Spec sheets

Every model has one spec sheet in `content/specs/<id>.md`, written from
`content/specs/TEMPLATE.md`: Overview, Dekho stages, Khelo controls,
Formula, Train controls, Quiz topics, and Challenges. Every section is
required, and every number in a spec must match the model content file
and the model module. The parser and cross-check live in
`src/lib/specs/model-spec.ts`; Linear Regression (`content/specs/linear.md`)
is the completed reference spec. See `content/specs/README.md` for the
spec rules.

## Linear Regression lab

The reference lab, at `/models/linear`:

- **Data:** six points: (0, 1), (1, 2.8), (2, 5.2), (3, 6.9), (4, 9.1),
  (5, 10.8). The model is `y = mx + c`, trained by full-batch gradient
  descent on mean squared error (MSE), starting at m = 0, c = 0, with
  default learning rate 0.01 and range 0.001 to 1.
- **Dekho:** 4 stages in an animated player (`DekhoPlayer`, with the
  stage maths in `src/lib/lab/dekho.ts`): the points appear, a first
  line y = x (MSE 14.89) misses most of them, vertical error lines join
  each point to the line, then the line moves in ten small steps to the
  least squares fit (MSE 0.02) as the error lines get shorter. Controls
  are Play, Pause, Replay, Step forward, Step back, and a stage
  indicator. With reduced motion on, autoplay is off and the learner
  steps through manually. **Khelo:** 4 controls: slope slider, intercept
  slider, outlier toggle, drag to add a point.
- **Samjho:** the two live formulas (y = mx + c and MSE) plus a
  per-point breakdown table (x, y, prediction, error, squared error)
  with the MSE as the mean of the squared errors, live gradients for m
  and c, and a one-step preview of m and c after one gradient descent
  step at the current learning rate. All numbers come from the same
  shared state and the same model module as Khelo and Train, so the
  panels can never disagree.
- **Train Karo:** Step, Play, Pause, Reset, a speed control, and a
  learning rate slider (0.001 to 1), a live MSE loss curve, a
  step-by-step mechanics view (forward pass, loss, gradients,
  parameter update) with live numbers from the model module, a plain
  English loss status line, and a warning plus an automatic stop when
  a too-high learning rate makes the loss grow. Play stops by itself
  at 100 steps. A learning rate of 1 grows the loss from 47.16 to
  16539.23 in one step, because the step overshoots the best line.
- **Quiz:** 8 questions with four options each, in `QuizEngine`,
  including one numerical question and one common-mistake question.
  Every option has its own feedback string, shown for the option
  the learner picked.
- **Challenges:** `reach-mse-below-0-05` (reach MSE below 0.05, max 100
  steps, learning rate 0.01), `fit-hidden-dataset` (fit a hidden
  dataset to MSE below 0.05, max 50 steps), and
  `reach-mse-below-0-03` (reach MSE below 0.03, max 100 steps,
  learning rate 0.05). The hidden challenge is
  checked against the hidden loss: the MSE of the Khelo line on the
  hidden points (0, 1), (1, 2), (2, 3), (3, 4), shown live in the Test
  step and computed through the linear model module in
  `src/lib/challenges/hidden-dataset.ts`, never from the visible loss.
  The visible fit m = 2, c = 1 has hidden MSE 3.5 and fails, while
  m = 1, c = 1 has hidden MSE 0 and passes. The hidden fit is made
  with the slope and intercept sliders, so the visible training step
  count does not gate it.
- **Challenge target note:** the least squares fit of the six lab points
  has MSE 0.02184, so a target below that can never pass. The 0.05 target
  is reachable: with learning rate 0.01, MSE falls below 0.05 in 52 steps.
  The stricter 0.03 target is first reached at step 31 with learning
  rate 0.05, while rate 0.01 only reaches 0.0377 in 100 steps.

## Logistic Regression lab

The second lab, at `/models/logistic`, built from the Linear Regression
template with logistic maths:

- **Data:** eight points: (0, 0), (1, 0), (2, 0), (3, 0), (4, 1),
  (5, 1), (6, 1), (7, 1). The model is `p = 1 / (1 + exp(-(w * x + b)))`,
  with class 1 predicted when p is at or above the threshold 0.5,
  trained by full-batch gradient descent on log loss, starting at
  w = 0, b = 0, with default learning rate 0.5 and range 0.01 to 2.
- **Dekho:** 4 stages in the shared animated player (`DekhoPlayer`,
  with the stage maths in `src/lib/lab/dekho-logistic.ts`): the points
  appear, a first sigmoid boundary at x = 2 (log loss 0.33) tries to
  separate them, vertical error lines join each point to the curve,
  then the boundary moves in ten small steps to x = 3.5 (log loss
  0.20). Class 0 error lines get shorter and class 1 error lines get
  longer, while the total log loss falls. Controls are Play, Pause,
  Replay, Step forward, Step back, and a stage indicator. With
  reduced motion on, autoplay is off and the learner steps through
  manually. **Khelo:** 4 controls: weight slider, bias slider,
  threshold slider, drag to add a point (a dragged point snaps to
  class 0 or 1). The shared ScatterPlot draws the sigmoid curve with
  vertical error lines, and the panel shows the live log loss, the
  accuracy at the current threshold, and the decision boundary.
- **Samjho:** the two live formulas (sigmoid and log loss) plus a
  per-point breakdown table (x, class y, score z, probability p,
  predicted class, log loss) with the log loss as the mean of the
  log loss terms, live gradients for w and b, and a one-step preview
  of w and b after one gradient descent step at the current learning
  rate. All numbers come from the same shared state and the same
  model module as Khelo and Train, so the panels can never disagree.
- **Train Karo:** Step, Play, Pause, Reset, a speed control, and a
  learning rate slider (0.01 to 2), a live log loss curve, a
  step-by-step mechanics view (forward pass, loss, gradients,
  parameter update) with live numbers from the model module, a plain
  English loss status line, and a warning plus an automatic stop when
  a too-high learning rate makes the loss grow. Play stops by itself
  at 100 steps. A learning rate of 2 grows the loss from 0.69 to
  1.61 in one step, because the step overshoots the best boundary.
- **Quiz:** 8 questions with four options each, in `QuizEngine`,
  including one numerical question and one common-mistake question.
  Every option has its own feedback string, shown for the option
  the learner picked.
- **Challenges:** `reach-log-loss-below-0-20` (reach log loss below
  0.20, max 100 steps, learning rate 0.5), `fit-hidden-dataset`
  (fit a hidden dataset to log loss below 0.20, max 50 steps), and
  `reach-log-loss-below-0-15` (reach log loss below 0.15, max 100
  steps, learning rate 1). The
  hidden challenge is checked against the hidden loss: the log loss
  of the Khelo boundary on the hidden points (0, 0), (1, 0), (2, 1),
  (3, 1), shown live in the Test step and computed through the
  logistic model module in
  `src/lib/challenges/hidden-dataset-logistic.ts`, never from the
  visible loss. A boundary that fits the visible points (w = 1,
  b = -3.5, visible log loss 0.20) has hidden log loss 0.70 and
  fails, while w = 2, b = -3 has hidden log loss 0.18 and passes.
  The hidden fit is made with the weight and bias sliders, so the
  visible training step count does not gate it.
- **Challenge target note:** the eight lab points are perfectly
  separable, so the log loss has no floor above 0, it keeps falling
  as the boundary steepens. The 0.20 target is reachable: with
  learning rate 0.5, log loss falls below 0.20 in 69 steps. The
  stricter 0.15 target is first reached at step 64 with learning
  rate 1, while rate 0.5 only reaches 0.1684 in 100 steps.

## K-Nearest Neighbours lab

The third lab, at `/models/knn`, built from the Linear Regression
template with KNN maths:

- **Data:** ten points in two features: (1, 1), (1, 2), (2, 1),
  (2, 2), (3, 1) of class 0, and (3, 3), (4, 4), (4, 5), (5, 4),
  (5, 5) of class 1. The model stores the points and predicts by
  majority vote of the K nearest neighbours by Euclidean distance,
  with K default 3, range 1 to 9 in odd steps. There is no training
  phase: trainStep returns the same parameters with the current
  classification error, which is 0.00 at K = 1 and K = 3 and 0.10
  at K = 5, K = 7, and K = 9.
- **Dekho:** 4 stages in the shared animated player (`DekhoPlayer`,
  with the stage maths in `src/lib/lab/dekho-knn.ts`): the two
  groups of points appear, the test point (3, 2.5) appears with no
  class yet, a line joins it to its nearest neighbour (3, 3) class
  1 at distance 0.50, so K = 1 predicts class 1, then lines join
  it to its three nearest neighbours, which vote 2 to 1 for class
  0, so K = 3 predicts class 0. The player draws the two classes
  in different colours, the test point as an amber diamond, and
  the neighbour links in amber.
- **Khelo:** 5 controls: K slider, test point x and y sliders, a
  toggle for the class of a new point, drag to add a point. The
  shared ScatterPlot draws the points in class colours, the test
  point as a draggable amber diamond, and the K nearest neighbours
  ringed in amber. The panel shows the live prediction, the vote
  tally, and the classification error.
- **Samjho:** the two live formulas (Euclidean distance and
  classification error) plus a distance table sorted nearest first
  (rank, x, y, class, distance, votes), the vote at the current K,
  and the classification error at K = 1, 3, 5, 7, 9. All numbers
  come from the same shared state and the same model module as
  Khelo and Train, so the panels can never disagree.
- **Train Karo:** Step, Play, Pause, Reset, and a speed control,
  with no learning rate slider, because there is no learning rate
  in KNN. Step reveals the nearest neighbours one by one, in
  distance order, with the vote tally live after each step, until
  all K are revealed. At K = 3 the prediction flips from class 1
  after step 1 to class 0 after step 3.
- **Quiz:** 8 questions with four options each, in `QuizEngine`,
  including one numerical question and one common-mistake question.
  Every option has its own feedback string, shown for the option
  the learner picked.
- **Challenges:** `classify-test-point-at-k3` (predict the test
  point (3, 2.5) correctly at K = 3, target class 0, max 5 steps),
  `reach-accuracy-above-0-90` (reach held-out accuracy at
  least 0.90, target 0.9, max 10 steps), and
  `reach-held-out-accuracy-1-0` (reach perfect held-out accuracy,
  target 1, max 10 steps). The prediction challenge
  is checked against the test point prediction at the current K,
  and the accuracy challenges against the held-out accuracy at the
  current K, both computed through the KNN model module in
  `src/lib/challenges/held-out-knn.ts`. The held-out set is eight
  points, shown live in the Test step but never rendered: accuracy
  is 0.875 (7 of 8) at K = 1 and 1.0 (8 of 8) at K = 3, so the
  accuracy challenge fails at K = 1 and passes at K = 3, and the
  prediction challenge does the same.
- **Challenge target note:** the test point is class 0, predicted
  class 1 at K = 1 and class 0 at K = 3 and K = 5, so all three
  challenges are provably passable at K = 3 and provably fail at
  K = 1, where the held-out accuracy is 0.875. A larger K is not always better: at K = 5 the lone class
  1 point (3, 3) is outvoted and the training error rises to 0.10.

## Decision Tree lab

The fourth lab, at `/models/decision-tree`, built from the Linear
Regression template with Decision Tree maths:

- **Data:** twelve points in two features: (1, 1), (1, 2), (2, 1),
  (2, 2) of class 0, (1, 4), (2, 5) of class 1, (4, 1), (4, 2),
  (5, 1), (5, 2), (4, 4), (5, 5) of class 1. The model is a tree
  grown by greedy splitting on information gain, with max depth
  default 2, range 1 to 3. There is no learning rate: trainStep
  splits the leaf with the best information gain, one split per
  step, starting from a single leaf that predicts class 0.
- **Dekho:** 4 stages in the shared animated player (`DekhoPlayer`,
  with the stage maths in `src/lib/lab/dekho-decision-tree.ts`):
  the twelve points appear, a first split at x1 <= 3 drops the
  error from 0.67 to 0.17, a second split at x2 <= 3 on the left
  side makes both leaves pure and drops the error to 0.00, then a
  pruning stage shows that a deeper tree adds no split. The player
  draws the two classes in different colours and the test point
  (1.5, 4.5) as an amber diamond once the tree is complete.
- **Khelo:** 7 controls: feature slider, threshold slider, max
  depth slider, test point x and y sliders, a toggle for the class
  of a new point, drag to add a point. The shared ScatterPlot draws
  the points in class colours and the test point as a draggable
  amber diamond, and a TreeView shows the full tree at the chosen
  max depth. The panel shows the manual split the learner picked
  with its information gain, the best split for comparison, the
  test point prediction, and the classification error.
- **Samjho:** the two live formulas (entropy and classification
  error) plus a candidate split table sorted best first (split,
  left and right class counts, information gain, Gini gain), the
  left child split, and the classification error at depths 0, 1,
  2, and 3. All numbers come from the same shared state and the
  same model module as Khelo and Train, so the panels can never
  disagree.
- **Train Karo:** Step, Play, Pause, Reset, and a speed control,
  with no learning rate slider, because there is no learning rate
  in a decision tree. Step grows the tree by one split, showing
  the feature, threshold, depth, entropy, information gain, Gini
  gain, and the error after the split, with a live loss curve, a
  TreeView of the trained tree, and a pruning note. At max depth
  2 the first split is x1 <= 3 with information gain 0.46 and the
  second is x2 <= 3 with information gain 0.92, and the error
  falls from 0.67 to 0.17 to 0.00.
- **Quiz:** 8 questions with four options each, in `QuizEngine`,
  including one numerical question and one common-mistake question.
  Every option has its own feedback string, shown for the option
  the learner picked.
- **Challenges:** `classify-test-point-at-depth-2` (predict the
  test point (1.5, 4.5) correctly at depth 2, target class 1, max
  5 steps), `reach-tree-accuracy-above-0-90` (reach held-out
  accuracy at least 0.90, target 0.9, max 10 steps), and
  `reach-tree-held-out-accuracy-1-0` (reach perfect held-out
  accuracy, target 1, max 10 steps). All three are
  checked against the trained tree, computed through the Decision
  Tree model module in
  `src/lib/challenges/held-out-decision-tree.ts`. The held-out set
  is eight points, shown live in the Test step but never rendered:
  accuracy is 0.75 (6 of 8) at depth 1 and 1.0 (8 of 8) at depth
  2, so all three challenges fail after one training step and pass
  after two, and fail with no trained tree at all.
- **Challenge target note:** the test point is class 1, predicted
  class 0 at depth 1 and class 1 at depth 2, so all three challenges
  are provably passable after two training steps at max depth 2
  and provably fail after one step. A deeper tree is not always
  better: at max depth 3 no new split is added, because every leaf
  is already pure.

## K-Means lab

The fifth lab, at `/models/kmeans`, built from the Linear
Regression template with K-Means maths:

- **Data:** twelve points in two features: (1, 1), (1, 2), (1, 3),
  (2, 1), (2, 2), (2, 3) low on the left, and (5, 5), (5, 6),
  (5, 7), (6, 5), (6, 6), (6, 7) high on the right. The model is
  K centroids, with K default 2, range 1 to 4. There is no
  learning rate: trainStep runs one Lloyd iteration, every point
  joins its nearest centroid, then each centroid moves to the mean
  of its points. The starting centroids come from farthest point
  init, (1, 1) and (6, 7) at K = 2.
- **Dekho:** 4 stages in the shared animated player (`DekhoPlayer`,
  with the stage maths in `src/lib/lab/dekho-kmeans.ts`):
  the twelve points appear, two starting centroids appear at
  (1, 1) and (6, 7) and every point joins its nearest centroid,
  the centroids move to the cluster means (1.5, 2) and (5.5, 6)
  and the WCSS falls from 26 to 11, then a second step changes
  nothing and the WCSS stays 11. The player draws the centroids
  as amber squares, the points coloured by cluster, and the test
  point (5.5, 6.5) as an amber diamond once the model has
  converged.
- **Khelo:** 4 controls: K slider, test point x and y sliders,
  drag to add a point. The shared ScatterPlot draws the points
  in cluster colours, the centroids as amber squares, and the
  test point as a draggable amber diamond. The panel shows the
  test point assignment at the current K, the WCSS, and the
  number of points in each cluster.
- **Samjho:** the two live formulas (assignment and WCSS) plus an
  assignment table (x, y, cluster, distance to centroid), the
  starting and trained centroids with the WCSS before and after
  training, and the WCSS at K = 1, 2, 3, and 4. All numbers come
  from the same shared state and the same model module as Khelo
  and Train, so the panels can never disagree.
- **Train Karo:** Step, Play, Pause, Reset, and a speed control,
  with no learning rate slider, because there is no learning rate
  in K-Means. Step runs one Lloyd iteration, showing the
  centroids before and after the step, the cluster sizes, and
  the WCSS before and after, with a live WCSS chart. At K = 2
  the first step moves the centroids from (1, 1) and (6, 7) to
  (1.5, 2) and (5.5, 6), the WCSS falls from 26 to 11, and the
  second step changes nothing, so the model has converged.
- **Quiz:** 8 questions with four options each, in `QuizEngine`,
  including one numerical question and one common-mistake question.
  Every option has its own feedback string, shown for the option
  the learner picked.
- **Challenges:** `reach-wcss-below-12` (reach WCSS below 12,
  target 12, max 10 steps), `assign-test-point-to-cluster-1`
  (assign the test point (5.5, 6.5) to cluster 1, target 1, max
  5 steps), and `reach-wcss-below-12-in-1-step` (reach WCSS below
  12 in at most 1 training step, target 12, max 1 step). All
  three are checked against the trained centroids,
  computed through the K-Means model module in
  `src/lib/lab/train-kmeans.ts`, and fail with no trained model
  at all. The WCSS challenge passes after one training step at
  K = 2, and the test point challenge passes after one training
  step at K = 2 and fails at K = 1, where the single centroid
  takes every point.
- **Challenge target note:** the WCSS challenge target 12 sits
  between the starting WCSS 26 and the trained WCSS 11, so one
  training step at K = 2 passes it and no training fails it. The
  one-step challenge also fails after a second step, which keeps
  the WCSS at 11 but breaks its 1 step limit, and at K = 1, where
  one step lands at WCSS 107. A
  larger K is not always better: at K = 4 the WCSS falls to
  5.33, but each cluster is only half a real group, so the WCSS
  alone cannot pick K. The elbow is K = 2, where the WCSS is 11,
  after a fall of 96 from K = 1 and before a fall of only 2.83
  to K = 3.

## Progress

Progress is saved in localStorage under the key `seekhoml-progress-v1`
(`src/lib/progress/progress.ts`). For each lab, model or foundations
mini-lab, it stores completed steps, the best quiz score, and the ids of
passed challenges, keyed by lab id in the one store object. Beside the
lab entries, an optional `activityDates` list holds local calendar
dates (YYYY-MM-DD) stamped by the shared write functions whenever a
step is completed, a quiz score is recorded, or a challenge is passed,
and the home page turns it into a day streak of consecutive days
ending today or yesterday. Data saved before the mini-labs, or before
activity dates, existed reads exactly as before, with a streak of 0
when there are no dates. An optional `lastActive` lab and step beside
the lab entries records where the learner was last active, without
stamping a streak day, and "Continue where you left off" follows it
across model labs and foundations mini-labs. Corrupt activity dates
and a corrupt `lastActive` are dropped on read without touching the
lab progress. Every progress event reads the saved store fresh and
writes back, so two tabs cannot erase each other. The home model and
foundations cards show progress including passed challenges counted
through the known challenge ids for that lab, and the home overall
progress summary shows the completion ring, challenge total, and
streak across all 9 labs. Test Karo completes only on a submitted
quiz attempt, a passed challenge, or a given-up challenge, never by
clicking through to it or clicking Finish lab alone, and a Test step
already saved as complete stays complete. The best and most recent
quiz scores are kept. Each lab also keeps a small trained state
snapshot of the values its challenges read, including the Khelo
value in every foundations mini-lab (test share, degree,
flexibility, and curve with epoch), so a reload restores them.
Progress saved before snapshots existed has none and opens at the
lab defaults, exactly as before. Reading and writing never throw: missing, corrupt, or
blocked storage returns an empty store instead of breaking the page,
and blocked storage shows one notice that progress will not be
saved. The home progress panel exports progress as JSON in the saved
shape, imports an exported file, and resets progress after a
confirm. Import is strict: `parseProgressImport` accepts only the
export shape, rejects corrupt JSON, unknown shapes, and corrupt lab
entries with a clear error that leaves current progress untouched,
drops and reports unknown top-level entries such as a lab id from a
newer version, and replaces current progress only after the learner
confirms. A valid export round-trips exactly.

## Responsive and touch

The lab works on phone widths: the root viewport is `device-width` with
initial scale 1, and `ScatterPlot` measures its container with a
`ResizeObserver` so it shrinks to fit. Touch drag uses pointer events with
pointer capture, a 16 rendered pixel touch hit radius, and a cancelled
touch resets the drag instead of adding a point on release. Every lab
step is viewport fit: the interactive core, primary visual, main
controls, key live value, and step navigation, is sized to one screen
with dvh-capped charts, a compact one row step nav, and a sticky Back
and Next bar, while long reading, tables, and review may scroll. See
the group 4 note in Status for the per step before and after and the
320 by 568 exception.

## How to add a model

Use Linear Regression as the template. One model needs all four parts,
and the spec must be written before the lab UI:

1. **Model module:** `src/lib/models/<id>.ts` implementing `ModelModule`
   from `src/lib/models/types.ts`, with tests in
   `src/lib/models/<id>.test.ts`.
2. **Content file:** `content/models/<id>.json`, validated by
   `parseModelContent()` in `src/lib/content/model-content.ts`.
3. **Spec sheet:** `content/specs/<id>.md` copied from
   `content/specs/TEMPLATE.md`, with every number matching the content
   file and the model module. The cross-check in
   `src/lib/specs/model-spec.ts` enforces this.
4. **Lab UI:** a lab component like `src/components/lab/LinearLab.tsx`
   that renders the five step panels through `LabShell`, wired into
   `src/app/models/[slug]/page.tsx`. Until the lab id is added to
   `MODEL_IDS` and wired in, the slug returns the branded 404 page.
   Add the model to `MODEL_MAP` in
   `src/lib/home/model-map.ts` with `available: true` only when its lab
   is live.

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | What it does |
| ------ | ------------ |
| `npm run dev` | Start the development server |
| `npm run build` | Production build (must pass before push) |
| `npm run start` | Run the production build locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `node e2e/smoke.mjs` | Browser smoke test in headless Chromium, after `npm run build` |

## Deploy on Vercel

1. In Vercel, choose **Add New → Project → Import Git Repository**.
2. Select `abdulhayykhan/SeekhoML`.
3. Keep the defaults (Framework: Next.js, Build Command: `next build`) and
   click **Deploy**. Every push to `main` auto-deploys.

## Workflow

Test-driven and step-by-step: every step is written, then verified
(`npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, page
renders), and only then pushed to `main`. One step at a time, no step is
started before the previous one is verified and pushed. At the end of a
phase, the whole phase is verified before the next phase starts. See
`docs/contributing.md` for the full workflow, and `docs/architecture.md`
for how the code fits together.

README and docs are updated in the same commit as any user facing change,
never left behind a code change.
