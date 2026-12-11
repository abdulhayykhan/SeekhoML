# Linear Regression spec

Model id: `linear`
Tagline: Fit one straight line through the points.

## Overview

Linear regression fits one straight line through a scatter of points.
After this lab the learner can read the slope and intercept off a line,
predict y for a new x, explain mean squared error, and train the line
with gradient descent. The lab uses small two-column datasets with one
input x and one target y. The line has two parameters, the slope m and
the intercept c, and training lowers the mean squared error (MSE).

## Dekho stages

1. **The points** (8s): A scatter of points appears. Each point is one example with an input x and a target y.
2. **A first line tries to fit** (10s): A straight line appears through the points. At first it misses most of them.
3. **Errors become visible** (12s): Vertical lines join each point to the line. A long line means a large error for that point.
4. **The errors shrink** (10s): The line moves a little at a time. The vertical lines get shorter as the line fits better.

## Khelo controls

- `slope`: **Slope m**, slider, range -5 to 5, step 0.1, default 0.
- `intercept`: **Intercept c**, slider, range -5 to 5, step 0.1, default 0.
- `outlier`: **Add an outlier point**, toggle, default off.
- `add-point`: **Add a point by dragging**, drag.

## Formula

- Formula: `y = mx + c`
- Formula (plain): `y = m * x + c`
- Formula (KaTeX): `y = mx + c`
- Loss formula: `MSE = (1 / n) * sum((y - prediction) ^ 2)`
- Loss formula (KaTeX): `MSE = \frac{1}{n} \sum (y - \hat{y})^2`
- Live values: m (Slope), c (Intercept), mse (Mean squared error).

## Train controls

- Method: gradient-descent
- Loss: MSE
- Default learning rate: 0.01
- Learning rate range: 0.001 to 1
- Lab controls: Step, Play, Speed, Reset.
- Update rules:
  - m: `m = m - learningRate * gradientM`
  - c: `c = c - learningRate * gradientC`

Worked step: from m = 0, c = 0, one gradient descent step at learning
rate 0.01 on the points (0, 1), (1, 3), (2, 5), (3, 7), which lie on
y = 2x + 1, gives m = 0.17, c = 0.08, and loss 17.61835, down from 21.
The gradients in that step are -17 for m and -8 for c, so each parameter
moves against its gradient: 0 minus 0.01 times -17 is 0.17, and
0 minus 0.01 times -8 is 0.08.

Caution: a learning rate of 1 on the same data diverges. After one step
the loss grows to 1151.5 instead of falling, because the step overshoots
the best line.

## Quiz topics

- **What linear regression does**: What does linear regression learn from the data? Correct answer: "One straight line that best fits the points".
- **Using y = mx + c**: With m = 2 and c = 1, what is y when x = 3? Correct answer: "7".
- **Squared error**: With m = 1 and c = 0, what is the squared error for the point (2, 5)? Correct answer: "9".
- **Mean squared error**: The points (0, 1), (1, 3), and (2, 5) lie on y = 2x + 1. What is the MSE? Correct answer: "0".
- **Gradient descent update**: In the update m := m - learningRate * gradientM, the gradient for m is negative. What happens to m? Correct answer: "m increases".
- **Learning rate**: What happens when the learning rate is far too high? Correct answer: "The loss grows and the line diverges".

- **Numerical: MSE from three points**: With m = 2 and c = 0, what is the MSE on the points (1, 3), (2, 5), and (3, 7)? Correct answer: "1".
- **Common mistake: doubling the error**: A learner says doubling one error from 2 to 4 doubles its contribution to the squared error sum, from 4 to 8. What really happens? Correct answer: "It grows to 16, four times as large".

Worked checks: m = 2, c = 1, x = 3 gives y = 7. With m = 1 and c = 0,
the point (2, 5) has prediction 2, error 3, and squared error is 9.
For points that lie exactly on y = 2x + 1, the MSE is 0.
 Phase 5 Step 5.1 adds two questions. With m = 2 and c = 0 on (1, 3), (2, 5), and (3, 7), the predictions are 2, 4, and 6, every error is 1, and the MSE is (1 + 1 + 1) / 3 = 1. Doubling an error from 2 to 4 grows its squared contribution from 4 to 16, four times as large, not twice.

## Challenges

- `reach-mse-below-0-05`: **Reach MSE below 0.05**, target 0.05, max 100 steps, check checkLossBelowTarget. Start with a learning rate of 0.01 and use Step to watch the loss fall.
- `fit-hidden-dataset`: **Fit the hidden dataset**, target 0.05, max 50 steps, check checkFitHiddenDataset. Move the slope and intercept sliders in Khelo until the hidden loss falls below 0.05. Training does not change the hidden loss.
- `reach-mse-below-0-03`: **Reach MSE below 0.03**, target 0.03, max 100 steps, check checkLossBelowTarget. Use a learning rate of 0.05 and train in the Train step. The default rate of 0.01 is too slow to reach 0.03 within 100 steps.

Hidden dataset: the points (0, 1), (1, 2), (2, 3), (3, 4), which lie on
y = x + 1, so a perfect fit has MSE 0. The learner never sees these
points. The hidden loss is the MSE of the Khelo line, from the slope
and intercept sliders, on these points, computed through the linear
model module and shown live in the Test step. The hidden challenge
reads only that hidden loss, never the visible loss, and the visible
training step count does not gate it, because the fit is made with
the sliders. From m = 0, c = 0 at learning rate 0.01, training on the
hidden dataset reaches MSE below 0.05 in 40 steps, inside the 50 step
limit. Wired into the lab in Step 2.6, Test Karo.

Phase 5 Step 5.1 third challenge: from m = 0, c = 0 on the six lab points at learning rate 0.05, the MSE first falls below 0.03 at step 31, with step 30 at 0.0304 and step 31 at 0.0299, inside the 100 step limit. At the default rate of 0.01 the MSE is still 0.0377 after 100 steps, so that rate fails, which is why the hint names 0.05. The challenge reads the same trained loss and step count the lab already supplies, so no lab wiring changed.
