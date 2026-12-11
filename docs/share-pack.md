# SeekhoML share pack

Prepared in Phase 7 Step 7.3. Nothing here has been posted anywhere.
Copy, edit in your own voice, and post only when you decide to.

## Links

- Live site: https://seekhoml.vercel.app/
- About: https://seekhoml.vercel.app/about
- Code: https://github.com/abdulhayykhan/SeekhoML
- Feedback: https://github.com/abdulhayykhan/SeekhoML/issues
- Share image: https://seekhoml.vercel.app/og-image.svg
- Share image PNG: prepared at 1200 by 630, not shipped yet. Some
  platforms ignore SVG share images. To ship the PNG, upload it
  through the GitHub web interface as `public/og-image.png`
  (repository, `public` folder, Add file, Upload files), then
  switch the two `/og-image.svg` references in
  `src/app/layout.tsx` to `/og-image.png`. Until then, do not claim
  a PNG share image is live, and attach the PNG file directly to a
  post if a platform needs one.

## Facts that are safe to state

- 5 model labs: Linear Regression, Logistic Regression, Decision
  Tree, K-Nearest Neighbours (KNN), and K-Means.
- 4 foundations mini-labs: train and test split, overfitting and
  underfitting, bias and variance, and how to read a loss curve.
- Every lab follows five steps: Dekho, Khelo, Samjho, Train Karo,
  Test Karo.
- 56 quiz questions, each with feedback for every option.
- 19 interactive challenges that check the live lab state.
- Models are written in plain TypeScript and run in the browser.
  No black-box ML library, no backend ML.
- Free to use, no account. Progress is saved in the browser only,
  and can be exported as JSON and imported back after a confirm.
- Built with Next.js, React, TypeScript, Tailwind CSS, D3, KaTeX,
  and Framer Motion. Deployed on Vercel.

Do not add user counts, testimonials, or results that have not
happened. Add them here only after they are real and checked.

## One line description

SeekhoML lets you learn core machine learning by operating the
model yourself: watch it, play with it, read the live formula,
train it step by step, then test yourself.

## Portfolio entry draft

**SeekhoML, interactive machine learning labs**

Live: https://seekhoml.vercel.app/
Code: https://github.com/abdulhayykhan/SeekhoML

A visually interactive platform for learning core ML models.
Every model is one lab with the same five steps: Dekho, Khelo,
Samjho, Train Karo, Test Karo. In model labs learners drag points and move sliders.
Foundations mini-labs use sliders and choices. Formulas update
live, training or voting runs step by step, and exam-style
questions and interactive challenges finish each lab.

Built 5 model labs and 4 foundations mini-labs, 56 quiz
questions with per-option feedback, and 19 auto-checked
challenges. All models are written from scratch in plain
TypeScript and run in the browser, so the training step on
screen is the real computation, not an animation of one.
Progress, best scores, and a day streak persist in localStorage.

Stack: Next.js, React, TypeScript, Tailwind CSS, D3, KaTeX,
Framer Motion, Vitest. Deployed on Vercel.

## LinkedIn post draft

I built SeekhoML, a place to learn core machine learning by
doing, not by reading first.

Every model is a lab with five steps:

Dekho, watch the model work on real points.
Khelo, move sliders, and drag points in model labs.
Samjho, read the formula as it updates live.
Train Karo, step through training or voting.
Test Karo, answer questions and finish challenges.

Inside: Linear Regression, Logistic Regression, Decision Tree,
K-Nearest Neighbours (KNN), and K-Means, plus 4 foundations mini-labs, 56 quiz
questions with feedback on every option, and 19 interactive
challenges.

The models are written from scratch in TypeScript and run in
your browser. When the loss diverges at a high learning rate,
that is the real gradient descent diverging, not a recording.

Try it: https://seekhoml.vercel.app/
Code: https://github.com/abdulhayykhan/SeekhoML

Feedback is welcome, especially a wrong number or a confusing
sentence. The feedback link is on the site.

## Short post draft

SeekhoML is live. Learn core ML by operating the model
yourself: watch it, play with it, read the live formula, train
it step by step, test yourself. 5 model labs, 4 mini-labs, free,
no account. https://seekhoml.vercel.app/

## Screenshot shot list

Take these on the live site before posting. Desktop first, then
one phone width shot. Use the alt text below each image.

1. Home hero and model map.
   Route: https://seekhoml.vercel.app/
   Alt text: SeekhoML home page with the model map and progress.
2. Linear Regression, Khelo step, outlier toggle on.
   Route: https://seekhoml.vercel.app/models/linear?step=khelo
   Alt text: Dragging points and moving slope and intercept
   sliders, with the MSE updating live.
3. Logistic Regression, Train Karo step, loss curve mid fall.
   Route: https://seekhoml.vercel.app/models/logistic?step=train
   Alt text: Training logistic regression step by step with a
   live log loss curve.
4. Decision Tree, Dekho step, both splits shown.
   Route: https://seekhoml.vercel.app/models/decision-tree?step=dekho
   Alt text: A decision tree growing one split at a time.
5. K-Means, Khelo step, centroids and clusters coloured.
   Route: https://seekhoml.vercel.app/models/kmeans?step=khelo
   Alt text: K-Means clusters with amber centroid squares.
6. Test Karo results with topic breakdown and a Review link.
   Route: finish any lab quiz, then capture the results screen.
   Alt text: Quiz results broken down by topic, with review
   links back to the teaching step.
7. Phone width, any lab step, showing the step navigation.
   Alt text: A SeekhoML lab on a phone, with the five step
   navigation.

The README shows the logo and links the live site. Screenshots
are not committed to the repo, because the push flow carries
text files only. Attach the captures to the post or portfolio
entry directly.

## Before you post, checklist

- Open the live link and finish one lab step on your phone.
- Enable analytics in the Vercel dashboard if you want page
  view counts: project, Analytics tab, Enable.
- Optional: upload the prepared share PNG as `public/og-image.png`
  through the GitHub web interface and switch the layout metadata
  to it, so platforms that ignore SVG share images show a card.
- Pick the screenshots above and check no personal progress
  data you mind sharing is visible.
- Edit the draft into your own voice. Keep the counts as
  stated here, they match the shipped product.
