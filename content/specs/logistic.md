# Logistic Regression spec

Model id: `logistic`
Tagline: Draw a boundary that separates two classes.

## Overview

Logistic regression draws a boundary that separates two classes, using
the sigmoid of a score to turn an input into a probability. After this
lab the learner can read a probability off the sigmoid, apply a
threshold to predict a class, explain log loss, and train the boundary
with gradient descent. The lab uses eight points with one input x and
a class y of 0 or 1: class 0 for x below 4 and class 1 for x from 4
on, so the boundary sits between 3 and 4. The model has two
parameters, the weight w and the bias b, and training lowers the log
loss.

## Dekho stages

1. **The points** (8s): Two groups of points appear. Each point is one example with an input x and a class, 0 or 1.
2. **A first boundary tries to separate** (10s): A sigmoid curve appears and draws a boundary between the classes. At first the boundary sits in the wrong place, at x = 2.
3. **Probabilities become visible** (12s): Vertical lines join each point to the curve. A long line means the curve gives a low probability to the true class for that point.
4. **The boundary moves** (10s): The curve moves a little at a time. The boundary moves from x = 2 to x = 3.5 and the log loss falls from 0.33 to 0.20.

## Khelo controls

- `weight`: **Weight w**, slider, range -5 to 5, step 0.1, default 0.
- `bias`: **Bias b**, slider, range -5 to 5, step 0.1, default 0.
- `threshold`: **Threshold**, slider, range 0.1 to 0.9, step 0.05, default 0.5
- `add-point`: **Add a point by dragging**, drag.

## Formula

- Formula: `p = 1 / (1 + exp(-(w * x + b)))`
- Formula (plain): `p = 1 / (1 + exp(-(w * x + b)))`
- Formula (KaTeX): `p = \frac{1}{1 + e^{-(wx + b)}}`
- Loss formula: `Log loss = -(1 / n) * sum(y * log(p) + (1 - y) * log(1 - p))`
- Loss formula (KaTeX): `Log\ loss = -\frac{1}{n} \sum (y \log p + (1 - y) \log (1 - p))`
- Live values: w (Weight), b (Bias), logloss (Log loss).

## Train controls

- Method: gradient-descent
- Loss: Log loss
- Default learning rate: 0.5
- Learning rate range: 0.01 to 2
- Lab controls: Step, Play, Speed, Reset.
- Update rules:
  - w: `w = w - learningRate * gradientW`
  - b: `b = b - learningRate * gradientB`

Worked step: from w = 0, b = 0, one gradient descent step at learning
rate 0.5 on the eight lab points gives w = 0.5, b = 0, and loss
0.62076, down from 0.69315. The gradients in that step are -1 for w
and 0 for b, so each parameter moves against its gradient: 0 minus
0.5 times -1 is 0.5, and 0 minus 0.5 times 0 is 0.

Caution: a learning rate of 2 on the same data overshoots. After one
step the loss grows to 1.6051 instead of falling, and w jumps to 2,
because the step overshoots the best boundary.

## Quiz topics

- **What logistic regression does**: What does logistic regression learn from the data? Correct answer: "A boundary that separates two classes".
- **Sigmoid value at zero**: What is the sigmoid of 0? Correct answer: "0.5".
- **Sigmoid and threshold**: With w = 1 and b = -3.5, x = 4 gives p = 0.62. With threshold 0.5, which class is predicted? Correct answer: "Class 1, because p is 0.62 and above the threshold".
- **Log loss for one point**: A point has true class 1 and predicted probability 0.5. What is its log loss? Correct answer: "0.69".
- **Gradient descent update**: In the update w := w - learningRate * gradientW, the gradient for w is negative. What happens to w? Correct answer: "w increases".
- **Learning rate**: What happens when the learning rate is far too high? Correct answer: "The loss grows and the boundary swings".

- **Numerical: decision boundary**: With w = 2 and b = -7, at what x does the decision boundary sit, where p = 0.5? Correct answer: "3.5".
- **Common mistake: log loss is capped at 1**: A learner says log loss can never pass 1. A point has true class 1 and predicted probability 0.1. What is its log loss? Correct answer: "2.30, because log loss is not capped at 1".

Worked checks: the sigmoid of 0 is 1 / (1 + 1) = 0.5. With w = 1
and b = -3.5, x = 4 gives z = 0.5 and the sigmoid of 0.5 is 0.62,
which is above the threshold 0.5, so the predicted class is 1. For
a true class 1 with p = 0.5, the log loss is -log(0.5) = 0.69.
 Phase 5 Step 5.1 adds two questions. With w = 2 and b = -7, the decision boundary is where 2x - 7 = 0, so x = 7 / 2 = 3.5. A true class 1 point with p = 0.1 has log loss -log(0.1) = 2.3026, which rounds to 2.30, so log loss is not capped at 1.

## Challenges

- `reach-log-loss-below-0-20`: **Reach log loss below 0.20**, target 0.2, max 100 steps, check checkLossBelowTarget. Start with a learning rate of 0.5 and use Step to watch the loss fall.
- `fit-hidden-dataset`: **Fit the hidden dataset**, target 0.2, max 50 steps, check checkFitHiddenDataset. Move the weight and bias sliders in Khelo until the hidden loss falls below 0.20. Training does not change the hidden loss.
- `reach-log-loss-below-0-15`: **Reach log loss below 0.15**, target 0.15, max 100 steps, check checkLossBelowTarget. Use a learning rate of 1 and train in the Train step. The default rate of 0.5 is too slow to reach 0.15 within 100 steps.

Hidden dataset: the points (0, 0), (1, 0), (2, 1), (3, 1), which are
separated by a boundary between 1 and 2, so a good fit has a boundary
near x = 1.5. The learner never sees these points. The hidden loss
is the log loss of the Khelo boundary, from the weight and bias
sliders, on these points, computed through the logistic model module
and shown live in the Test step. The hidden challenge reads only
that hidden loss, never the visible loss, and the visible training
step count does not gate it, because the fit is made with the
sliders. From w = 0, b = 0 at learning rate 1, training on the
hidden dataset reaches log loss below 0.20 in 27 steps, inside the
50 step limit. A slider fit of w = 2, b = -3 has hidden log loss
0.1809 and passes, while the visible fit w = 1, b = -3.5 has hidden
log loss 0.696 and fails, and the visible line trained for 100 steps
at learning rate 0.5 has hidden log loss 0.6413 and fails. Wired
into the lab in the Test Karo step.

Phase 5 Step 5.1 third challenge: from w = 0, b = 0 on the eight lab points at learning rate 1, the log loss first falls below 0.15 at step 64, with step 63 at 0.1506 and step 64 at 0.1495, inside the 100 step limit. At the default rate of 0.5 the log loss is still 0.1684 after 100 steps, so that rate fails, which is why the hint names 1. The challenge reads the same trained loss and step count the lab already supplies, so no lab wiring changed.
