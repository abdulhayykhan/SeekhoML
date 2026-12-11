# Decision Tree spec

Model id: `decision-tree`
Tagline: Split the data with a short series of yes or no questions.

## Overview

A decision tree predicts a new point by asking a short series of
yes or no questions about its features, following one split at a
time from the root to a leaf, and predicting the majority class of
that leaf. After this lab the learner can compute entropy and Gini
impurity for a node, compare candidate splits by information gain,
grow a tree one split at a time, and explain why a deeper tree is
not always better. The lab uses twelve points in two features,
four of class 0 and eight of class 1, with two class 1 points low
on the left at (1, 4) and (2, 5) that a stump gets wrong. The
model parameters are the learned tree and the max depth, and the
loss is the classification error, the share of points predicted
wrong.

## Dekho stages

1. **The points** (8s): Twelve points appear, four of class 0 low on the left at low x2 and eight of class 1, two on the left at high x2 and six on the right.
2. **First split** (10s): A split at x1 <= 3 separates six points on the left, four of class 0 and two of class 1, from six class 1 points on the right, and the classification error falls from 0.33 to 0.17.
3. **Second split** (12s): A split at x2 <= 3 on the left side separates the four class 0 points from the two class 1 points, both leaves are pure, and the classification error falls to 0.00.
4. **Depth and pruning** (10s): A stump at depth 1 has error 0.17, the depth 2 tree has error 0.00, and a deeper tree adds no split because every leaf is pure, so pruning the extra depth changes nothing.

## Khelo controls

- `feature`: **Feature**, slider, range 0 to 1, step 1, default 0
- `threshold`: **Threshold**, slider, range 1.5 to 4.5, step 0.5, default 3
- `max-depth`: **Max depth**, slider, range 1 to 3, step 1, default 2
- `test-x`: **Test point x**, slider, range 0 to 6, step 0.5, default 1.5
- `test-y`: **Test point y**, slider, range 0 to 6, step 0.5, default 4.5
- `new-point-class`: **New point class is 1**, toggle, default off.
- `add-point`: **Add a point by dragging**, drag.

## Formula

- Formula: `H = -sum(p * log2(p))`
- Formula (plain): `H = -sum(p * log2(p))`
- Formula (KaTeX): `H = -\sum p \log_2 p`
- Loss formula: `Classification error = (1 / n) * sum(prediction != y)`
- Loss formula (KaTeX): `Classification\ error = \frac{1}{n} \sum [prediction \ne y]`
- Live values: depth (Depth), error (Classification error).

## Train controls

- Method: greedy-splitting
- Loss: Classification error
- Default learning rate: 1
- Learning rate range: 0 to 2
- Lab controls: Step, Play, Speed, Reset.
- Update rules:
  - tree: `tree = split the leaf with the best information gain, one split per step`
  - maxDepth: `maxDepth = chosen by the learner with the Max depth slider, no update rule`

A decision tree has no learning rate and no gradient step. The
content format requires a learning rate value, so it is set to 1
and the lab never shows a learning rate slider. Each step grows
the tree by one split: the leaf with the best information gain,
within the max depth, is split, and the loss is recomputed from
the new tree.

Worked step: the first training step grows the root split
x1 <= 3. Before the step one majority leaf holds all 12 points
and predicts class 1, so the 4 class 0 points are wrong and
the classification error is 4 / 12 = 0.3333. After the step the left leaf predicts class 0
and the right leaf predicts class 1, so only the two class 1
points on the left, (1, 4) and (2, 5), are wrong and the error is
2 / 12 = 0.1667. The second step grows the left child split
x2 <= 3, both new leaves are pure, and the error falls to 0.00.
A third step changes nothing, because every leaf is pure.

Caution: a tree that is too deep memorises the training data. On
this lab data a max depth of 3 adds no split at all, because the
depth 2 tree already has pure leaves, so the extra depth changes
nothing and the error stays 0.00. A stump at depth 1 is the
opposite failure: it has error 0.1667 on the lab points and
held-out accuracy 0.75, because it cannot separate the two class
1 points on the left from the class 0 points beside them.

## Quiz topics

- **What a decision tree does**: What does a decision tree use to predict a new point? Correct answer: "It follows yes or no splits from the root to a leaf, then predicts the leaf class".
- **Entropy**: What is the entropy of a node with 4 points of class 0 and 2 of class 1? Correct answer: "0.92".
- **Best first split**: Which split has the highest information gain at the root? Correct answer: "x1 <= 3, information gain 0.46".
- **Gini**: What is the Gini impurity of the root, with 4 points of class 0 and 8 of class 1? Correct answer: "0.44".
- **Depth**: A stump at depth 1 has what classification error on the twelve lab points? Correct answer: "0.17".
- **Held-out accuracy**: What is the held-out accuracy of the depth 2 tree? Correct answer: "1.0".

- **Numerical: information gain of the second split**: The left node after the root split holds 4 points of class 0 and 2 of class 1. The next split makes both children pure. What is the information gain of that split? Correct answer: "0.92".
- **Common mistake: testing the wrong feature**: The root split is x1 <= 3. A learner sends the point (4, 1) to the left because its second value, 1, is below 3. Where does the tree really send it? Correct answer: "Right, because the root tests x1 and 4 is above 3".

Worked checks: the root has 4 points of class 0 and 8 of class
1, so its entropy is -(1/3) log2(1/3) - (2/3) log2(2/3) =
0.5283 + 0.3900 = 0.9183, which rounds to 0.92, and its Gini is
1 - (1/3) ^ 2 - (2/3) ^ 2 = 1 - 0.1111 - 0.4444 = 0.4444, which
rounds to 0.44. A node with 4 of class 0 and 2 of class 1 has the
same mix the other way round, so its entropy is also 0.9183,
which rounds to 0.92. The root split x1 <= 3 has weighted
entropy 0.4591, so its information gain is 0.9183 - 0.4591 =
0.4591, which rounds to 0.46, ahead of x2 <= 3 with information
gain 0.2516. The stump predicts class 0 on the left, so the two
class 1 points at (1, 4) and (2, 5) are wrong, and the error is
2 / 12 = 0.1667, which rounds to 0.17. The depth 2 tree gets all
8 held-out points right, so its held-out accuracy is 8 / 8 = 1.0.
 Phase 5 Step 5.1 adds two questions. The left node with 4 of class 0 and 2 of class 1 has entropy 0.9183, both children of the next split are pure with entropy 0, so the information gain is 0.9183, which rounds to 0.92. The root split tests x1, so the point (4, 1) goes right because x1 = 4 is above 3, even though x2 = 1 is below 3.

## Challenges

- `classify-test-point-at-depth-2`: **Classify the test point at depth 2**, target 1, max 5 steps, check checkPredictionCorrect. Train two steps at max depth 2, then check the prediction of the test point (1.5, 4.5).
- `reach-tree-accuracy-above-0-90`: **Reach accuracy of at least 0.90 on the held-out set**, target 0.9, max 10 steps, check checkAccuracyAboveTarget. Train two steps at max depth 2 until the held-out accuracy reaches 0.90. Training step count does not gate this challenge.
- `reach-tree-held-out-accuracy-1-0`: **Reach perfect held-out accuracy**, target 1, max 10 steps, check checkAccuracyAboveTarget. Train two steps at max depth 2 until the held-out accuracy reaches 1.0. A stump at depth 1 only reaches 0.75. Training step count does not gate this challenge.

Held-out dataset: the points (1.5, 1.5, 0), (2.5, 1.5, 0),
(1.5, 4.5, 1), (2.5, 4.5, 1), (3.5, 1.5, 1), (4.5, 1.5, 1),
(3.5, 4.5, 1), (4.5, 4.5, 1), which the learner never sees. The
held-out accuracy is 0.75 before training, because the single
majority leaf predicts class 1 for every point and the six
class 1 points are right, 0.75 at depth 1, because only the two class 1
points at high x2 on the left are wrong, and 1.0 at depth 2 and
depth 3, because every held-out point is right. The test point
(1.5, 4.5) has true class 1: the majority leaf already
predicts class 1 before training, the stump predicts class 0
at depth 1, and the depth 2 tree predicts class 1, so the
prediction challenge passes only after the second training step
at max depth 2. Wired into the lab in the Test Karo step, where
the held-out accuracy and the test point prediction of the
trained tree are shown live.

Phase 5 Step 5.1 third challenge: the held-out accuracy is 0.75 for the stump at depth 1, so the perfect accuracy challenge fails there, and 1.0 for the depth 2 tree, so it passes there. It reads the same held-out accuracy the lab already supplies from the trained tree, and the training step count does not gate it. No lab wiring changed.
