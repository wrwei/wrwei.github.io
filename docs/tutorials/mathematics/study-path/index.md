# A path through mathematics

[Mathematics](../index.md) · [Mathematics by topic](../../maths-topics/index.md) · [中文版](zh/index.md){ hreflang=zh-CN }

Begin with a problem you can solve on paper. Try the question below without looking at the answer, then write down which step took the most thought. If you are already comfortable with proofs, [choose a direction](#directions) by trying one of the problems there.

**Where should I begin?** A student divides x² = x by x and gets x = 1. Is that the full set of real solutions? How does the solution set change for the inequality x² ≤ x?

<details class="rw-path-check" markdown="1">
<summary>Check your reasoning and choose a starting point</summary>

Division requires x ≠ 0. Factoring gives x(x − 1) = 0, so both 0 and 1 work. For the inequality the product must be nonpositive. It vanishes at the endpoints, is negative between them and is positive outside. The solution is the closed interval [0, 1].

- If you missed an endpoint, practise [equations and inequalities](../../precalculus/module_01_EN.html).
- If you got the set but found it hard to justify, start with [proofs](../../mathematical-proof/module_01_EN.html).
- If you justified every case, try to prove the corresponding result for x² ≤ ax with any real a. The endpoints are 0 and a. Which one comes first? Study [calculus](../../calculus/index.html) and [linear algebra](../../linear-algebra/index.html) alongside proof.

</details>

## 1. Learn to reason from definitions

- **School mathematics.** Use [Precalculus](../../precalculus/index.html) to review algebra, inequalities, functions,
  coordinate geometry, trigonometry, exponentials and logarithms. Try the [entry diagnostic](../../math/diagnostic_EN.html) to decide
  where to start.
- **Plane geometry.** In [Euclidean Geometry](../../euclidean-geometry/index.html), prove the angle sum and the Pythagorean theorem. Then use similarity to measure a tree.
- **Mathematical language.** Learn to use [quantifiers](../../math/module_02_EN.html),
  [sets, relations and functions](../../math/module_03_EN.html). Practise negating a statement precisely.
- **Proof.** Work through [Mathematical Reasoning and Proof](../../mathematical-proof/index.html).
  Write direct proofs, practise induction and find counterexamples when a claim is false.
- **Finding a proof.** When you can follow a proof but have trouble starting one, try [Mathematical Problem Solving](../../problem-solving/index.html). Work out why some patterns of lamps are impossible and which four lamps reveal the obstruction.
- **Foundations.** In [Set Theory and Mathematical Logic](../../set-theory-logic/index.html),
  compare infinite sets and explain why valid deductions preserve truth.

**Keep a proof journal.** After each lesson, close the page and state one result with all its assumptions. Draw a small example, reconstruct the argument and record the first step you cannot justify. Look up just that step. A day later, try the argument again on a different example.

## 2. Build a broad foundation

- **Calculus.** Study limits, derivatives, integrals and series, then functions of several variables
  and vector fields. Start with [Calculus](../../calculus/index.html).
- **Linear algebra.** Study vector spaces, bases, linear maps, eigenvalues and inner products.
  In [Linear Algebra](../../linear-algebra/index.html), ask how a change of basis affects a matrix.
- **Discrete mathematics.** Learn to count, solve recurrences and reason about graphs in
  [Discrete Mathematics and Combinatorics](../../discrete-mathematics/index.html).
- **Number theory.** Study divisibility, primes and congruences in [Number Theory](../../number-theory/index.html).
  Try classifying [integer right triangles](../../number-theory/module_08_EN.html) from first principles.
- **Probability and statistics.** Work from [conditional probability](../../probability-statistics/module_01_EN.html)
  through random variables, expectation and limit theorems to [statistical inference](../../probability-statistics/module_06_EN.html).
- **Applied mathematics.** Model change with [Differential Equations](../../differential-equations/index.html).
  Study [gradient descent](../../math/module_19_EN.html), prove optimality in
  [Optimisation](../../optimisation/index.html) and learn how to estimate [numerical error](../../numerical-analysis/index.html).

## 3. Move into proof-based courses

You can study these two courses in parallel. For each theorem, try to explain why the
hypotheses matter and work out which step breaks if one is dropped.

- [**Real Analysis**](../../real-analysis/index.html) builds on calculus. Prove results about completeness, convergence, continuity,
  differentiation and integration. Investigate when a limit of continuous functions is continuous.
- [**Abstract Algebra**](../../abstract-algebra/index.html) builds on linear algebra and modular arithmetic. Study groups, rings, fields,
  homomorphisms and quotients. Find the symmetries of a square and prove that they form a group.

Next, explore [Geometry and Topology](../../geometry-topology/index.html) through transformations,
curves, metric spaces and surfaces. After Real Analysis, study [Measure Theory](../../measure-theory/index.html)
to understand the Lebesgue integral, or explore [Complex Analysis](../../complex-analysis/index.html)
through holomorphic functions, contour integrals and residues. Combine real analysis with linear
algebra in [Functional Analysis](../../functional-analysis/index.html) to study infinite-dimensional spaces.

Learn when a change of coordinates can be reversed locally in [Multivariable Analysis](../../multivariable-analysis/index.html). Use the inverse function theorem to explain how [two distances](../../multivariable-analysis/module_08_EN.html#model) can identify a nearby point even when there is another solution farther away.

<span id="directions"></span>

## 4. Choose a direction

Take one route at a time. Try the question before opening the solution. Use the linked courses to work towards the project, then explain one result to someone who has read none of the lessons.

- **Proof and structure** · [Logic](#logic) · [Graphs](#graphs) · [Integers](#integers) · [Symmetry](#symmetry) · [Algebraic geometry](#structure)
- **Space and change** · [Geometry](#space) · [Analysis](#limits) · [Equations](#fields) · [Motion](#motion)
- **Data and computation** · [Probability](#randomness) · [Statistics](#inference) · [Computation](#computation) · [Optimisation](#learning)

### Logic and computability { #logic }

After [sets and logic](../../set-theory-logic/index.html), compare a proof with a procedure that checks it in [Proof Theory](../../proof-theory/index.html). In [Computability](../../computability/index.html), build a [simulator that explains when it can stop](../../computability/module_08_EN.html).

A deterministic machine visits the same internal state twice. Can you conclude that it will run forever?

<details class="rw-path-check" markdown="1">
<summary>What has to repeat?</summary>

A scanner can stay in one state while moving right across five marks and then halt at a blank. The head position changed at every step. If the entire configuration repeats after a positive number of steps, including the tape and head position, determinism forces the intervening steps to repeat forever.

</details>

### Combinatorics and graphs { #graphs }

Learn double counting in [Discrete Mathematics and Combinatorics](../../discrete-mathematics/index.html). Use [Graph Theory](../../graph-theory/index.html) to plan a [shortest round trip that inspects every street](../../graph-theory/module_08_EN.html).

In a finite undirected network, could exactly three junctions have an odd number of incident street ends?

<details class="rw-path-check" markdown="1">
<summary>Count the ends in two ways</summary>

Each street has two ends, even if both are at one junction. The sum over junctions is twice the number of streets. Three odd terms and any number of even terms give an odd sum, which is impossible. A closed inspection walk pairs arrivals and departures, so any odd junction must gain at least one extra end from repeated travel.

</details>

### Integers and factorisation { #integers }

Study primes and divisibility in [Number Theory](../../number-theory/index.html) and rings in [Abstract Algebra](../../abstract-algebra/index.html). [Algebraic Number Theory](../../algebraic-number-theory/index.html) asks what becomes of unique factorisation when we allow new numbers. Finish by [computing a class number](../../algebraic-number-theory/module_08_EN.html#classnumber).

In the ring of numbers a + b√(−5) with integer a and b, how can we tell that 2 cannot be written as a product of two nonunits?

<details class="rw-path-check" markdown="1">
<summary>Multiply by the conjugate</summary>

The norm a² + 5b² is multiplicative because conjugation preserves products. Norm 1 gives a unit since the conjugate is an inverse. For two nonunit factors of 2, their positive integer norms would multiply to 4, forcing both to be 2. But b ≠ 0 gives at least 5, and a² cannot be 2. Try the same test on 1 + √(−5), whose norm is 6.

</details>

### Symmetry and equations { #symmetry }

After group actions in [Abstract Algebra](../../abstract-algebra/index.html), study how symmetries act on vector spaces in [representations of finite groups](../../group-representations/index.html). Follow [Field Extensions and Galois Theory](../../galois-theory/index.html) to [decide what a straightedge and compass can construct](../../galois-theory/module_08_EN.html).

The eight symmetries of a square permute its four vertices. How many of them fix one specified vertex?

<details class="rw-path-check" markdown="1">
<summary>Group the movements by destination</summary>

The identity and reflection in the diagonal through that vertex fix it. Every other destination has just as many maps, because composing with a suitable rotation gives a bijection between destination classes. Thus 8 = 4 × 2. This is the orbit–stabiliser formula in a case you can draw.

</details>

### Algebraic geometry and structure { #structure }

From ideals in [Commutative Algebra](../../commutative-algebra/index.html), move to [Algebraic Geometry](../../algebraic-geometry/index.html) and [count intersections on a conic](../../algebraic-geometry/module_08_EN.html). For another way to compare mathematical structures, study [Category Theory](../../category-theory/index.html) and [test a museum catalogue migration](../../category-theory/module_08_EN.html#comparison).

The equations y = 0 and y² = 0 describe the same real points. What survives in the second quotient ring that vanishes in the first?

<details class="rw-path-check" markdown="1">
<summary>Test the class of y</summary>

In ℝ[x, y] modulo (y), the class of y is zero. Modulo (y²) it is nonzero since no polynomial multiple of y² equals y. Its square is zero. The common set of points alone cannot reveal this nonzero nilpotent element.

</details>

### Curved spaces and holes { #space }

Start with [Geometry and Topology](../../geometry-topology/index.html). For distances and curvature, compare [a triangle on a sphere](../../differential-geometry/module_08_EN.html) in [Differential Geometry](../../differential-geometry/index.html) with a Euclidean one. For maps between spaces, learn [Smooth Manifolds](../../smooth-manifolds/index.html) and then study [Matrix Lie Groups](../../lie-groups/index.html). To investigate holes, pair [Algebraic Topology](../../algebraic-topology/index.html) with [differential forms and integration](../../differential-forms/index.html).

Walk from the North Pole to the equator along one meridian, a quarter of the way round the equator and back to the pole along another meridian. How large are the angles inside your triangle?

<details class="rw-path-check" markdown="1">
<summary>Compare tangent directions at each corner</summary>

Each meridian meets the equator at a right angle. The meridians differ by 90° of longitude, so their tangent directions at the pole also make a right angle. The sum is 270°. On a sphere these sides lie along great circles. The region is one eighth of the surface, as you can check by cutting along the three great circles.

</details>

### Limits and integration { #limits }

Learn to control errors uniformly in [Real Analysis](../../real-analysis/index.html). Study integrable bounds in [Measure Theory](../../measure-theory/index.html) and norms in [Functional Analysis](../../functional-analysis/index.html). Then use [Fourier Analysis](../../fourier-analysis/index.html) to ask which notion of convergence describes how a signal is reconstructed. For integration along paths, follow [Complex Analysis](../../complex-analysis/index.html).

On [0, 1] let fₙ equal n on (0, 1/n) and zero elsewhere, for each positive integer n. What happens to fₙ at a fixed point? What happens to its integral?

<details class="rw-path-check" markdown="1">
<summary>Keep the point fixed while the peak narrows</summary>

At 0 the value is always zero. At any fixed x &gt; 0 it is zero once n &gt; 1/x. Yet the area of every rectangle is n × (1/n) = 1. The integral of the pointwise limit is zero. In particular, no single integrable function can dominate the sequence, since dominated convergence would then give equal limits.

</details>

### Fields, energy and differential equations { #fields }

Build on [Differential Equations](../../differential-equations/index.html) and multivariable calculus to study [Partial Differential Equations](../../partial-differential-equations/index.html). With functional analysis, use the [Calculus of Variations](../../calculus-of-variations/index.html) to estimate a string’s frequency. Study [Distributions and Sobolev Spaces](../../distributions-sobolev/index.html) to see how [a point heat source](../../distributions-sobolev/module_08_EN.html#exact) changes a solution.

A wire joins heights 0 and 1 over a horizontal interval of length 1. Its cost is the integral of the slope squared. Can any continuously differentiable profile beat the straight line?

<details class="rw-path-check" markdown="1">
<summary>Subtract the constant slope</summary>

The slope s integrates to 1 by the fundamental theorem of calculus. Expanding (s − 1)² and integrating therefore gives the cost minus 1. The square is nonnegative. It integrates to zero only when s = 1 everywhere, by continuity. The straight line uniquely attains cost 1.

</details>

### Randomness and waiting times { #randomness }

Start with [Probability and Mathematical Statistics](../../probability-statistics/index.html). Use [Stochastic Processes](../../stochastic-processes/index.html) to [choose the capacity of a queue](../../stochastic-processes/module_08_EN.html). After measure theory, study [Measure-Theoretic Probability](../../measure-probability/index.html) to justify limits and conditional expectations.

Toss a fair coin independently until two heads occur in a row. How many tosses do you expect to make?

<details class="rw-path-check" markdown="1">
<summary>Remember whether the last toss was heads</summary>

Write A for the expected number still needed from a fresh start and B for the number expected after a single head. These are finite. Even if we only inspect disjoint pairs, success has probability 1/4 per pair, with mean wait four pairs. Looking at the next toss gives A = 1 + (A + B)/2 and B = 1 + A/2. Hence A = 2 + B and A = 6. This is less than the eight tosses expected when checking only disjoint pairs, since two consecutive heads can straddle a block boundary.

</details>

### Inference and prediction { #inference }

In [Statistical Inference](../../statistical-inference/index.html), reconstruct the observation rule before analysing failure times. In [Linear Models and Experimental Design](../../linear-models/index.html), compare [different pressing conditions](../../linear-models/module_08_EN.html#brief) within the same roll of material to separate their effects from variation between rolls. Use [Bayesian Statistics](../../bayesian-statistics/index.html) to [predict defects in a new batch](../../bayesian-statistics/module_08_EN.html). For data ordered in time, learn to [compare forecasts](../../time-series/module_08_EN.html) in [Time Series](../../time-series/index.html) without using future observations.

One machine made 10 items, of which 1 was defective. Another made 30 items, of which 9 were defective. What fraction of these 40 items is defective? What quantity would averaging the two rates estimate?

<details class="rw-path-check" markdown="1">
<summary>Specify what you sample first</summary>

A uniformly selected item among the 40 is defective with probability 10/40 = 25%. Choosing a machine with equal probability and then a uniform item from its output gives (10% + 30%)/2 = 20%. The second rule gives every item from the smaller batch three times as much weight. Decide which sampling rule describes the prediction you need.

</details>

### Motion and feedback { #motion }

After differential equations, follow an orbit in [Classical Mechanics](../../classical-mechanics/index.html), then compare its [conservation and timing errors](../../classical-mechanics/module_08_EN.html). Use [Dynamical Systems](../../dynamical-systems/index.html) to study stability and [Control Theory](../../control/index.html) to change it through feedback.

A machine doubles its current error x at each step. You can subtract kx from the new value. Which gains k drive every initial error to zero?

<details class="rw-path-check" markdown="1">
<summary>Check both ends of the interval</summary>

Each update multiplies the old error by 2 − k. Its powers tend to zero exactly when −1 &lt; 2 − k &lt; 1, or 1 &lt; k &lt; 3. With k = 1 the error never changes. With k = 3 a nonzero error alternates sign forever. With k = 2 one step suffices in this exact model.

</details>

### Models and numerical error { #computation }

Decide what to measure in [Mathematical Modelling](../../mathematical-modelling/index.html). Use [Numerical Analysis](../../numerical-analysis/index.html) to distinguish an unstable algorithm from a sensitive question. In [Scientific Computing](../../scientific-computing/index.html), [recover a heat source](../../scientific-computing/module_08_EN.html) from noisy temperature readings.

Two unknowns satisfy x + y = 2 and x + 1.01y = 2.01. Keep the first reading fixed and increase the second by 0.01. How far does the solution move?

<details class="rw-path-check" markdown="1">
<summary>Subtract the two equations before rounding</summary>

The difference gives 0.01y = 0.01 at first and 0.01y = 0.02 afterwards. The solution moves from (1, 1) to (0, 2), a Euclidean distance of √2. Each pair fits its own readings exactly. A small residual by itself tells you little about the error in the recovered variables here.

</details>

### Optimisation and machine learning { #learning }

Combine [Mathematical Foundations for Computer Science and AI](../../math/index.html) with [Optimisation](../../optimisation/index.html). First [certify a transport plan](../../optimisation/module_08_EN.html). Then use [Maths for AI and LLMs](../../ai-maths/index.html) to study [learning rates](../../ai-maths/module_05_EN.html) and [compare models on paired test data](../../ai-maths/module_18_EN.html).

A model must give one number to predict three observations, 0, 0 and 9. Would you choose the same number under squared error and absolute error?

<details class="rw-path-check" markdown="1">
<summary>Find the best constant for each loss</summary>

The sum of squared errors is 2x² + (x − 9)² = 3(x − 3)² + 54, minimised at 3. For absolute error, |x| + |x − 9| ≥ 9 by the triangle inequality. The third term |x| gives a total of at least 9, attained only at 0. The training objective changes what the prediction means.

</details>

## 5. Practise research

Read a proof, reconstruct it in your own words and see what happens if you drop an assumption.
For example, every finite tree with *n* vertices has *n* − 1 edges. Is every simple undirected
graph with *n* vertices and *n* − 1 edges a tree? Try drawing a triangle and an isolated vertex.
What changes if you require the graph to be connected? Compare your proof with
[the network project](../../mathematical-proof/module_08_EN.html).

In [Mathematical Research and Writing](../../mathematical-research/index.html), investigate how the number of leaves limits a tree’s diameter. Test small cases, read a published result and construct a proof. Finish with a [short paper and seminar talk](../../mathematical-research/module_08_EN.html#project), then revise your argument in response to a reader’s questions.

For examples of how universities sequence these subjects, compare
[Cambridge's undergraduate courses](https://www.maths.cam.ac.uk/undergrad/full-list-undergraduate-courses)
with [MIT's mathematics roadmaps](https://math.mit.edu/academics/undergrad/roadmaps.html).
