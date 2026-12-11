# K-Means spec

Model id: `kmeans`
Tagline: Group points around shared centres.

## Overview

K-Means groups points around K centres called centroids, with no
labels at all: every point joins its nearest centroid, and each
centroid moves to the mean of the points in its cluster. After
this lab the learner can run the assignment step and the centroid
update by hand, compute the within cluster sum of squares (WCSS),
train the model one Lloyd iteration at a time, and pick K at the
elbow instead of chasing the smallest WCSS. The lab uses twelve
points in two features, six low on the left and six high on the
right, in two loose groups. The model parameters are K and the
centroids, and the loss is the WCSS, the sum of the squared
distance from every point to its centroid.

## Dekho stages

1. **The points** (8s): Twelve points appear in two loose groups, six low on the left and six high on the right, with no labels yet.
2. **First centroids** (10s): Two starting centroids appear at (1, 1) and (6, 7), and every point joins its nearest centroid, six points to each.
3. **Centroids move** (12s): The centroids move to the mean of their points, (1.5, 2) and (5.5, 6), and the WCSS falls from 26 to 11.
4. **No more moves** (10s): A second step changes nothing, the points stay in their clusters, and the WCSS stays 11, so the model has converged.

## Khelo controls

- `k`: **K**, slider, range 1 to 4, step 1, default 2
- `test-x`: **Test point x**, slider, range 0 to 7, step 0.5, default 5.5
- `test-y`: **Test point y**, slider, range 0 to 7, step 0.5, default 6.5
- `add-point`: **Add a point by dragging**, drag.

## Formula

- Formula: `cluster = nearest centroid`
- Formula (plain): `cluster = argmin(distance to centroid)`
- Formula (KaTeX): `\text{cluster} = \arg\min_k \|x - \mu_k\|`
- Loss formula: `WCSS = sum(distance(point, centroid) ^ 2)`
- Loss formula (KaTeX): `WCSS = \sum \|x - \mu\|^2`
- Live values: k (K), wcss (WCSS).

## Train controls

- Method: lloyds-iterations
- Loss: WCSS
- Default learning rate: 1
- Learning rate range: 0 to 2
- Lab controls: Step, Play, Speed, Reset.
- Update rules:
  - assignment: `assignment = each point joins its nearest centroid`
  - centroids: `centroids = mean of the points in each cluster`

K-Means has no learning rate and no gradient step. The content
format requires a learning rate value, so it is set to 1 and the
lab never shows a learning rate slider. Each step runs one Lloyd
iteration: first the assignment step, where every point joins its
nearest centroid, then the update step, where each centroid moves
to the mean of the points in its cluster, and the WCSS is
recomputed from the new centroids.

Worked step: the first training step at K = 2 starts from the
centroids (1, 1) and (6, 7). The assignment step puts the six
left points in cluster 0 and the six right points in cluster 1,
so the WCSS before the update is 26. The update step moves the
centroids to the mean of their points, (1.5, 2) and (5.5, 6),
and the WCSS falls to 11, which is 5.5 in each cluster. The
second step changes nothing: the assignment is the same, the
centroids stay where they are, and the WCSS stays 11, so the
model has converged in two steps.

Caution: a K that is too large splits real groups in half. At
K = 4 the WCSS falls to 5.33, but each cluster is only half a
real group, so the smaller WCSS does not mean a better model. A
K of 1 is the opposite failure: the single centroid ends at the
overall mean (3.5, 4), in the empty middle between the groups,
and the WCSS is 107. Pick K at the elbow, where the fall slows
down: the WCSS is 107 at K = 1, 11 at K = 2, 8.17 at K = 3, and
5.33 at K = 4, so the big fall of 96 ends at K = 2, and the fall
from K = 2 to K = 3 is only 2.83.

## Quiz topics

- **What K-Means does**: What does K-Means use to group points? Correct answer: "K centres called centroids, one per cluster".
- **Distance to a centroid**: What is the distance from (2, 2) to the centroid (1.5, 2)? Correct answer: "0.5".
- **New centroid**: After the first update, what is the centroid of the left cluster? Correct answer: "(1.5, 2)".
- **WCSS after one step**: What is the WCSS after the first training step at K = 2? Correct answer: "11".
- **More clusters**: What happens to the WCSS when K grows? Correct answer: "It never rises, and the big fall ends early".
- **Elbow**: Which K is the elbow for the lab data? Correct answer: "K = 2".

- **Numerical: one point in the WCSS**: What does the point (2, 3) add to the WCSS when its centroid is (1.5, 2)? Correct answer: "1.25".
- **Common mistake: what K means in K-Means**: A learner says K = 2 in K-Means means the 2 nearest neighbours vote, like KNN. What does K = 2 really mean here? Correct answer: "K is the number of clusters, so there are 2 centroids".

Worked checks: the distance from (2, 2) to (1.5, 2) is
sqrt((2 - 1.5) ^ 2 + (2 - 2) ^ 2) = sqrt(0.25) = 0.5. The left
cluster holds (1, 1), (1, 2), (1, 3), (2, 1), (2, 2), (2, 3),
so its mean is (9 / 6, 12 / 6) = (1.5, 2). The WCSS before the
first update is 26, and after it is 11, which is 5.5 in each
cluster. The WCSS by K is 107 at K = 1, 11 at K = 2, 8.17 at
K = 3, and 5.33 at K = 4, so the fall from K = 1 to K = 2 is
96, the fall from K = 2 to K = 3 is 11 - 8.17 = 2.83, and the
elbow is K = 2.
 Phase 5 Step 5.1 adds two questions. The point (2, 3) adds (2 - 1.5) ^ 2 + (3 - 2) ^ 2 = 0.25 + 1 = 1.25 to the WCSS of centroid (1.5, 2). K is the number of clusters, so K = 2 means 2 centroids, and the twelve lab points split six and six between them after one step.

## Challenges

- `reach-wcss-below-12`: **Reach WCSS below 12**, target 12, max 10 steps, check checkLossBelowTarget. Train one step at K = 2, then check the trained WCSS.
- `assign-test-point-to-cluster-1`: **Assign the test point to its true cluster**, target 1, max 5 steps, check checkPredictionCorrect. Train one step at K = 2, then check the assignment of the test point (5.5, 6.5).
- `reach-wcss-below-12-in-1-step`: **Reach WCSS below 12 in one step**, target 12, max 1 steps, check checkLossBelowTarget. Reset training, set K = 2, and train exactly one step in the Train step. The WCSS falls from 26 to 11 in that first step, and a second step breaks the limit.

The test point (5.5, 6.5) belongs to cluster 1: after one
training step at K = 2 the centroids are (1.5, 2) and (5.5, 6),
so the test point is 0.5 from the right centroid and 6.02 from
the left one, and it is assigned to cluster 1. At K = 1 the
single centroid takes every point, so the test point is
assigned to cluster 0 and the challenge fails. The prediction
challenge reads only the trained centroids, which are null
before any training step, so it fails with no trained model at
all. Wired into the lab in the Test Karo step, where the trained
WCSS and the test point assignment of the trained centroids are
shown live.

Phase 5 Step 5.1 third challenge: one training step at K = 2 moves the WCSS from 26 to 11, below 12 at step 1, so it passes. Before training the WCSS is 26 and it fails, a second step keeps the WCSS at 11 but breaks the 1 step limit and fails, and one step at K = 1 lands at WCSS 107 and fails. It reads the same trained WCSS and step count the lab already supplies, so no lab wiring changed.
