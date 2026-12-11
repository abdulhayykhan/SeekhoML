# K-Nearest Neighbours spec

Model id: `knn`
Tagline: Let the nearest points vote on the answer.

## Overview

K-nearest neighbours answers a new point by letting its nearest
stored points vote: it measures the distance to every stored point,
takes the K nearest, and predicts the majority class among them.
After this lab the learner can measure a Euclidean distance, run a
majority vote at K = 1, K = 3, and K = 5, explain why KNN has no
training phase, and choose a K that raises held-out accuracy. The
lab uses ten points in two features, five of class 0 low on the
left and four of class 1 high on the right, and one class 1 point
at (3, 3) on its own between the two groups. The model has one
parameter, K, plus the stored points, and the loss is the
classification error, the share of points predicted wrong.

## Dekho stages

1. **The points** (8s): Two groups of points appear, five of class 0 low on the left, four of class 1 high on the right, and one class 1 point at (3, 3) on its own.
2. **A new point with no class yet** (10s): A new point at (3, 2.5) appears with no class yet, between the two groups.
3. **The nearest neighbour votes** (12s): A line joins the test point to its nearest neighbour, (3, 3) class 1 at distance 0.50, so K = 1 predicts class 1.
4. **A larger K flips the vote** (10s): Lines join the test point to its three nearest neighbours, the vote is 2 to 1 for class 0, so K = 3 predicts class 0, and the classification error stays 0.00.

## Khelo controls

- `k`: **K**, slider, range 1 to 9, step 2, default 3
- `test-x`: **Test point x**, slider, range 0 to 6, step 0.5, default 3
- `test-y`: **Test point y**, slider, range 0 to 6, step 0.5, default 2.5
- `new-point-class`: **New point class is 1**, toggle, default off
- `add-point`: **Add a point by dragging**, drag

## Formula

- Formula: `d = sqrt((x1 - a1) ^ 2 + (x2 - a2) ^ 2)`
- Formula (plain): `d = sqrt((x1 - a1) ^ 2 + (x2 - a2) ^ 2)`
- Formula (KaTeX): `d = \sqrt{(x_1 - a_1)^2 + (x_2 - a_2)^2}`
- Loss formula: `Classification error = (1 / n) * sum(prediction != y)`
- Loss formula (KaTeX): `Classification\ error = \frac{1}{n} \sum [prediction \ne y]`
- Live values: k (K), error (Classification error).

## Train controls

- Method: distance-voting
- Loss: Classification error
- Default learning rate: 1
- Learning rate range: 0 to 2
- Lab controls: Step, Play, Speed, Reset.
- Update rules:
  - prediction: `prediction = majority vote of the K nearest neighbours`
  - k: `k = chosen by the learner with the K slider, no update rule`

KNN has no learning rate and no gradient step. The content format
requires a learning rate value, so it is set to 1 and the lab never
shows a learning rate slider. There is nothing to train: the lab
stores the points, and Step reveals the nearest neighbours one by
one while the vote tally updates live.

Worked step: for the test point (3, 2.5), the three nearest
neighbours are (3, 3) class 1 at distance 0.50, (2, 2) class 0 at
distance 1.118, and (3, 1) class 0 at distance 1.5, so the vote is
2 to 1 for class 0 and the prediction is class 0. The full distance
table, nearest first, is (3, 3) 0.50, (2, 2) 1.118, (3, 1) 1.5,
(2, 1) 1.8028, (4, 4) 1.8028, (1, 2) 2.0616, (1, 1) 2.5,
(5, 4) 2.5, (4, 5) 2.6926, (5, 5) 3.2016. At K = 1 the
prediction is class 1, at K = 3 and K = 5 it is class 0, and the
classification error on the ten lab points is 0.00 at K = 1 and
K = 3.

Caution: a K that is far too large over-smooths the data. At K = 5
the lone class 1 point (3, 3) is outvoted 3 to 2 by class 0
neighbours, so it is predicted class 0 and the classification
error on the ten lab points rises from 0.00 to 0.10. A K of 1 is
the opposite failure: it follows one neighbour only, so the
held-out accuracy is 0.875 at K = 1 and 1.0 at K = 3.

## Quiz topics

- **What KNN does**: What does KNN use to predict a new point? Correct answer: "The majority class of its K nearest neighbours".
- **Distance**: What is the distance between (3, 2.5) and (3, 3)? Correct answer: "0.5".
- **Vote flips with K**: The test point (3, 2.5) is predicted class 1 at K = 1. What is it predicted at K = 3? Correct answer: "Class 0, because the three nearest neighbours vote 2 to 1 for class 0".
- **No training phase**: What happens when KNN trains? Correct answer: "Nothing is learned, the points are stored and the vote happens at prediction time".
- **Larger K**: At K = 5, what is the classification error on the ten lab points? Correct answer: "0.10".
- **Held-out accuracy**: At K = 1, what is the accuracy on the eight held-out points? Correct answer: "0.875".

- **Numerical: distance between two points**: What is the distance between (1, 1) and (4, 5)? Correct answer: "5".
- **Common mistake: an even K tie**: At K = 2 the two nearest neighbours of a point are (1, 0) of class 1 and (2, 0) of class 0, and the point is at (0, 0). A learner says the tied vote means no prediction. What does this lab predict? Correct answer: "Class 1, because the nearest neighbour breaks the tie".

Worked checks: the distance from (3, 2.5) to (3, 3) is
sqrt((3 - 3) ^ 2 + (3 - 2.5) ^ 2) = sqrt(0.25) = 0.5. The three
nearest neighbours of (3, 2.5) are (3, 3) class 1 at 0.50,
(2, 2) class 0 at 1.118, and (3, 1) class 0 at 1.5, so the vote
is 2 to 1 for class 0. At K = 5 the point (3, 3) is predicted
class 0, so 1 of 10 lab points is wrong and the classification
error is 1 / 10 = 0.10. At K = 1 only the held-out point
(3, 2.5) is wrong, so the accuracy is 7 / 8 = 0.875.
 Phase 5 Step 5.1 adds two questions. The distance from (1, 1) to (4, 5) is sqrt(3 ^ 2 + 4 ^ 2) = sqrt(25) = 5. At K = 2 with neighbours (1, 0) of class 1 at distance 1 and (2, 0) of class 0 at distance 2 from (0, 0), the vote is tied 1 to 1 and the nearest neighbour breaks the tie, so the prediction is class 1.

## Challenges

- `classify-test-point-at-k3`: **Classify the test point at K = 3**, target 0, max 5 steps, check checkPredictionCorrect. Set K to 3 with the test point at (3, 2.5) and check the prediction.
- `reach-accuracy-above-0-90`: **Reach accuracy of at least 0.90 on the held-out set**, target 0.9, max 10 steps, check checkAccuracyAboveTarget. Try another K until the held-out accuracy reaches 0.90. Choosing K is not training, so the step count does not gate this challenge.
- `reach-held-out-accuracy-1-0`: **Reach perfect held-out accuracy**, target 1, max 10 steps, check checkAccuracyAboveTarget. Try K = 3 in the Khelo step. At K = 1 one held-out point is wrong, so the accuracy is only 0.875. Choosing K is not training, so the step count does not gate this challenge.

Held-out dataset: the points (1.5, 1.5, 0), (2.5, 1.5, 0),
(1, 3, 0), (4.5, 4.5, 1), (3.5, 4.5, 1), (2.5, 2.5, 0),
(3.5, 3.5, 1), (3, 2.5, 0), which the learner never sees. The
held-out accuracy is 0.875 at K = 1, because only (3, 2.5) is
wrong, and 1.0 at K = 3, K = 5, and K = 7, because every
held-out point is right. The test point (3, 2.5) has true class
0: it is predicted class 1 at K = 1 and class 0 at K = 3 and
K = 5, so the prediction challenge passes at K = 3 and fails at
K = 1. Wired into the lab in the Test Karo step, where the
held-out accuracy and the test point prediction are shown live
from the K slider.

Phase 5 Step 5.1 third challenge: the held-out accuracy is 0.875 at K = 1, so the perfect accuracy challenge fails there, and 1.0 at K = 3, so it passes there. It reads the same held-out accuracy the lab already supplies from the K slider, and choosing K is not training, so the step count does not gate it. No lab wiring changed.
