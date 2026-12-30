# Mathematical Foundations for Computer Science and AI

## Course syllabus

This series develops the mathematics behind programs, algorithms, data representations and machine learning. It connects definitions and proofs to hand calculations and small experiments. By the end, you should be able to explain why a method works, state its assumptions, recognise when they fail and implement a small example.

The [English course](index.html) and [Simplified Chinese course](index_ZH.html) include all 32 modules, the optional algebra refresher, an entry diagnostic, two programming primers and an optional sequence lab. This syllabus gives the study routes, module outlines, assessment guidance and production record for the curriculum first planned on 4 October 2026.

Modules 01–30 cover the foundations. Modules 31 and 32 are assessed projects in computer science (CS) and artificial intelligence (AI). Allow **328 study hours**, or **334 hours with the algebra refresher**, for the full route. These estimates include required reading, labs, exercises, quizzes and projects. Allow extra time for setup and optional extensions.

## Audience and entry requirements

The series is for CS students, engineers moving into AI and independent learners. You can start without prior university mathematics or machine learning. If you need practice with fractions, rearranging a simple equation or reading a coordinate plot, begin with [Module 00](module_00_EN.html).

You can study the theory with pencil and paper. For the labs, you need to run a Python script and work with variables, lists, loops and functions. Start with the [Python primer](python_primer_EN.html) before Module 01 if needed. The [NumPy primer](numpy_primer_EN.html) introduces array notation before Module 09. After Module 10, try the [one-hour sequence lab](numpy_batches_EN.html). Check how a batch of predictions is indexed and normalised before applying those operations to language models. The optional lab is outside the route estimates.

Both editions use the same section identifiers, examples, equations, lab outputs, exercise numbers and assessment criteria. You can switch languages in the same browser while keeping your saved progress. This syllabus uses British English, with bilingual module titles and a terminology table.

### Entry diagnostic

Allow about 30 minutes for the [entry diagnostic](diagnostic_EN.html). Try each of the twelve ungraded tasks before opening its worked solution. Use the review links to decide where to begin.

| Task | What to show | Review |
|---|---|---|
| Compute `3/4 − 2/3` | Common denominator and answer `1/12` | [Module 00 fractions](module_00_EN.html#s1) |
| Evaluate `−3²` and `(−3)²` | Distinguish `−9` from `9` | [Module 00 order of operations](module_00_EN.html#s1) |
| Solve `3x + 5 = 17` | Reversible steps giving `x = 4` | [Module 00 equations](module_00_EN.html#s3) |
| Expand `(x + 2)(x − 3)` | `x² − x − 6` | [Module 00 polynomials](module_00_EN.html#s4) |
| Solve `2^x = 8` | Use a base-two logarithm to obtain `x = 3` | [Module 00 exponents](module_00_EN.html#s5) |
| Explain the domain of `1/(x − 2)` | Exclude `x = 2` | [Module 01 functions](module_01_EN.html#s3) |
| Read `Σᵢ₌₁⁴ i` | Expand to `1 + 2 + 3 + 4 = 10` | [Module 01 notation](module_01_EN.html#s5) |
| Negate “every item is valid” | “At least one item is invalid” | [Module 02 quantifiers](module_02_EN.html#s4) |
| Does `f(a + b) = f(a) + f(b)` hold for all real-valued functions on the reals? | Give a counterexample, such as `f(x) = x²` with `a = 2` and `b = 3` | [Module 01 claims](module_01_EN.html#s6) |
| Trace the three-line Python loop | Predict `0, 0, 1, 1, 2, 4` on separate lines | [Python primer](python_primer_EN.html#notation) |
| Write a function that returns a square | Show that calling it with `−3` returns `9` | [Python primer](python_primer_EN.html#functions) |
| Run the orientation script | Explain why catching `ZeroDivisionError` allows the script to finish | [Python error guide](python_primer_EN.html#errors) |

If you cannot explain any one of Tasks 1–5, review that topic in Module 00. Tasks 6–9 preview the main course. Tasks 10–12 check Python readiness. If you already know a module’s content, try its entry check and exit task before deciding whether to skip it.

## Learning design

### Mathematical depth

Use the following distinctions when planning your study.

1. **Core** material covers the definitions, assumptions, derivations and computations needed later on your route.
2. **Proofs** include induction, correctness arguments, rank–nullity, least-squares orthogonality and selected convergence results. Check the hypotheses carefully when applying a result whose proof is deferred.
3. **Extensions** give extra practice or introduce deeper results. You can omit them without losing prerequisites for the core route.

The aim is mathematical fluency for CS and AI. Full real analysis, abstract algebra, cryptography, causal inference, and graduate statistical learning theory remain follow-on subjects. The core still includes enough explanation of conditions to prevent formulas becoming recipes.

### What each taught module contains

This outline applies to Modules 01–30. Each capstone has a separate project brief, three reference scripts, four figures, a written defence and an assessment rubric.

| Component | What to expect |
|---|---|
| Opening problem | A concrete CS or AI question that motivates the mathematics |
| Prerequisites | Prior modules, assumed skills and a short readiness check |
| Learning outcomes | Skills you can demonstrate by deriving, proving, computing, diagnosing, implementing or interpreting a result |
| Study plan | Four sessions whose activities add up to the published hours |
| Concept lessons | Six main sections with explanations, examples and checks |
| Worked examples | At least six, including a small hand calculation, an application, and a failure case |
| Labs | Three CPU-only investigations with downloadable scripts and results from running them |
| Exercises | Twelve required problems covering fluency, derivation or proof, application and diagnosis, plus two optional extensions |
| Solutions | Full reasoning, intermediate steps, assumptions, and an alternative method when instructive |
| Quiz | Nine multiple-choice questions with feedback and one written response for self-assessment |
| Visual material | Four original figures and an interactive demonstration |
| Failure analysis | Common misconceptions or failures, their causes and how to correct them |
| Reading | Guided selections with questions or tasks to focus your reading |
| Review | A notation summary, bilingual terms and an exit task |

The numbered lists in the module briefs give the sequence of the six main topics. Each module opens with a separate introduction. The assessment prompts below suggest ways to practise. Follow the linked lesson for its full exercises, quiz and exit task.

### Session budgets

Each taught module has four sessions of equal length. The table gives the total minutes for each activity across all four sessions. The study plan in each lesson shows how to divide those minutes between sessions.

| Modules | Sessions (min) | Lessons and examples (min) | Labs (min) | Exercises (min) | Quiz and review (min) | Guided reading (min) |
|---|---|---|---|---|---|---|
| 01 | 4 × 90 | 140 | 90 | 80 | 25 | 25 |
| 02–03, 05 | 4 × 120 | 180 | 120 | 110 | 35 | 35 |
| 04, 06 | 4 × 150 | 220 | 150 | 140 | 45 | 45 |
| 07–08 | 4 × 120 | 185 | 135 | 112 | 28 | 20 |
| 09, 15 | 4 × 120 | 143 | 130 | 112 | 55 | 40 |
| 10 | 4 × 150 | 245 | 150 | 140 | 35 | 30 |
| 11 | 4 × 150 | 191 | 150 | 140 | 78 | 41 |
| 12–14 | 4 × 150 | 192 | 150 | 140 | 78 | 40 |
| 16–17 | 4 × 150 | 204 | 150 | 116 | 90 | 40 |
| 18 | 4 × 180 | 237 | 205 | 133 | 105 | 40 |
| 19–20 | 4 × 180 | 269 | 195 | 133 | 83 | 40 |
| 21–24, 27 | 4 × 150 | 218 | 155 | 116 | 81 | 30 |
| 25–26, 28–30 | 4 × 180 | 289 | 160 | 133 | 98 | 40 |

You can split a long session into shorter study periods. Allow one extra hour for optional Python setup. The CS capstone has one two-hour stage and three four-hour stages. The AI capstone has four four-hour stages.

### Assessment and progression

For a suggested self-assessment out of 100, give the required exercises 60 marks, the three lab explanations 30 and the quiz 10. Count each correct multiple-choice answer for one mark and assess the written response against its model answer for the tenth. Aim for at least 80 overall, including at least 36/60 on written reasoning, 18/30 on labs and 7/10 on the quiz. These targets guide study. Before moving on, check that you can explain each exit task after feedback.

A proof earns credit for stating assumptions, a valid argument, and an explicit conclusion. A computation earns credit for intermediate steps, units or dimensions where relevant, and a reasonableness check. A lab earns credit for predicting behaviour, explaining observed results, and diagnosing a deliberately introduced fault. Producing the expected plot alone is insufficient.

After Modules 04, 08, 14, 18, 20, 24, 26 and 30, use some of the scheduled review time to apply two earlier ideas in a new context. For extra practice, revisit the question a week later and again a month later.

## Curriculum overview

Each brief lists direct prerequisites. You also need the prerequisites of those modules. You can skip earlier modules outside your chosen route. Module 00 is optional, and the Python primer supports all labs.

| Part | Modules | Purpose | Hours |
|---|---|---|---|
| A Mathematical language and reasoning | 01–04 | Read statements, define objects, and prove claims | 32 |
| B Discrete mathematics for CS | 05–08 | Count possibilities, analyse growth, and reason about discrete structures | 34 |
| C Linear algebra and geometry | 09–14 | Represent data and understand linear transformations and decompositions | 58 |
| D Calculus and change | 15–18 | Understand limits, approximation, accumulation, and derivatives through programs | 40 |
| E Optimisation | 19–20 | Formulate and solve smooth and constrained objectives | 24 |
| F Probability and statistics | 21–26 | Model uncertainty, estimate parameters, and assess evidence | 64 |
| G Information and learning | 27–30 | Connect objectives, stochastic training, numerical reliability, and generalisation | 46 |
| H Integrated projects | 31–32 | Build, evaluate and explain a dependency planner and a classifier | 30 |

### Recommended routes

Choose a route by the skills you need. Each sequence includes the prerequisites for its selected branches.

| Route | Module sequence | Hours | Intended result |
|---|---|---|---|
| Full foundation | 01–32 | 328 | Both discrete and continuous foundations with both capstones |
| CS core | 01–08 → 21–24 → 31 | 120 | Correctness, algorithm analysis, graphs, number theory, and discrete uncertainty |
| AI foundation | 01–06 → 09–19 → 21–30 → 32 | 286 | Linear algebra, calculus, probability, statistics, and learning mathematics |
| Preparation for the existing AI series | 01–05 → 09–13 → 15–19 → 21–25 | 192 | The mathematical entry skills for AI Module 01 |

The CS route uses discrete probability in Modules 22–24. The other routes include the continuous branch and therefore cover Module 17 first. Route totals use the full time budget for every listed module, so the discrete route may take less time. Add six hours for Module 00 if needed.

On the shorter AI route, add Module 06 for algorithm analysis, Module 14 for principal component analysis (PCA), Module 26 for experimental evaluation, Module 27 for information theory and Module 28 for stochastic optimisation as needed. The AI series also develops some of these topics.

### Dependency map

| Branch | Main dependencies | Joins |
|---|---|---|
| Reasoning | 01 → 02, then 01 + 02 → 03 and 02 + 03 → 04 | Required for proofs and discrete analysis |
| Discrete structures | 03 + 04 → 05, 01 + 04 → 06 and 08, 03 + 04 + 06 → 07 | Probability uses 05. The CS capstone uses 07 and 08. |
| Linear algebra | 01 + 03 → 09 → 10, then 04 + 10 → 11 → 12 → 13 → 14 | Multivariable calculus, optimisation and covariance |
| Calculus | 01 + 04 → 15 → 16 → 17, and 10 + 16 → 18 | Continuous probability uses 17. Optimisation uses 13 + 18. |
| Optimisation | 13 + 18 → 19 → 20 | Stochastic optimisation also needs 23 and 25 |
| Probability | 03 + 05 → 21 → 22 → 23, then 04 + 23 → 24 | Continuous probability adds 17. Covariance geometry adds 12. |
| Statistics | 16 + 17 + 23 + 24 → 25, then 12 + 19 + 25 → 26 | Regression draws on least squares and optimisation. |
| Learning | 16 + 23 + 25 → 27, 19 + 23 + 25 → 28, 14 + 18 + 19 → 29, 12 + 24 + 26 + 27 → 30 | The AI capstone uses 14 + 18 + 26–30. The duality extension in Module 30 also requires 20. |

The plus sign joins prerequisites. For example, Module 11 requires both 04 and 10. Module 30 introduces enough constrained optimisation for the AI route. Complete Module 20 before attempting the optional dual derivation for support vector machines (SVMs).

## Module 00 Optional algebra refresher

**Time:** 6 hours for the algebra refresher; the optional one-hour Python setup is separate. **Prerequisites:** arithmetic with whole numbers. **Chinese title:** 可选代数复习与 Python 入门. [Open Module 00](module_00_EN.html)

**Outcomes:** work with fractions and signs, preserve solutions when rearranging equations, check domains for powers and logarithms, and read a graph.

**Lesson sequence:** fractions, signs and the order of operations, followed by ratios, percentages and scientific notation. Then work through equations and inequalities, polynomials and factorisation, powers and logarithms, and finally coordinates, slopes and graphs. The trigonometry preview introduces radians, sine and cosine.

**Worked examples:** compare `−3²` with `(−3)²`; solve `3x + 5 = 17`; simplify `log₂(8)`; find the slope through `(1, 2)` and `(3, 6)`; identify the illegal step in dividing by an expression that might be zero.

**Practice:** six hand calculations, two graph interpretations, and repairs of two invalid manipulations. The exit task is to solve and explain the first five diagnostic tasks without guessing.

**Optional Python orientation**

The [Python primer](python_primer_EN.html) explains how to locate Python, run a script, call a function, inspect a list and read a traceback. You can complete the labs in Modules 01–08 using only the standard library.

## Part A Mathematical language and reasoning

### Module 01 Mathematical language, numbers, and functions

**Time:** 6 hours. **Prerequisites:** entry algebra skills or Module 00. **Chinese title:** 数学语言、数与函数. [Open Module 01](module_01_EN.html)

**Outcomes:** distinguish definitions from claims; track free and bound symbols; state a function's domain and codomain; expand a finite sum or product; translate an expression into a small program.

**Lesson sequence:**

1. Mathematical objects and number systems: natural numbers with an explicit zero convention, integers, rationals, reals, and a preview of complex numbers.
2. Symbols, equality, inequalities, indexed notation, intervals, absolute value, and the difference between an assignment and an equation.
3. Functions as mappings: domain, codomain, image, composition, inverse functions, and piecewise definitions.
4. Powers and logarithms: domains, inverse relationships, growth comparisons, and logarithm base changes.
5. Finite sums and products: indices, empty sums/products, double sums, and avoiding variable capture.
6. Reading a mathematical specification: inputs, outputs, assumptions, and checking a proposed identity.

**Worked examples:** evaluate a piecewise function at its boundary, compose `f(x) = 2x + 1` and `g(x) = x²` in both orders, expand `Σᵢ₌₀³ (2i + 1) = 16` and find the domain of `ln(x − 1)`.

**Labs:** [Lab 1 · Expand and trace a finite sum](module_01_EN.html#lab1) · [Lab 2 · Compare functions and their domains](module_01_EN.html#lab2) · [Lab 3 · Diagnose invalid translations and identities](module_01_EN.html#lab3)

**Assessment:** specify and implement a piecewise function, explain all symbols in a double sum, and reject `log(a + b) = log a + log b` with a valid counterexample. **Visual:** function composition explorer with domain warnings. **Transfer:** program contracts and indexed AI losses. **Pitfall:** treating a codomain as the set of values actually attained. **Reading:** R1 definitions and functions; R6 introductory notation.

### Module 02 Logic, quantifiers, and specifications

**Time:** 8 hours. **Prerequisites:** 01. **Chinese title:** 逻辑、量词与规格说明. [Open Module 02](module_02_EN.html)

**Outcomes:** construct truth tables; distinguish implication from its converse; negate quantified statements; translate requirements into predicates; identify vacuous truth and scope errors.

**Lesson sequence:**

1. Propositions and Boolean connectives, with truth-table semantics.
2. Implication, equivalence, necessary/sufficient conditions, converse, inverse, and contrapositive.
3. Predicates, universal and existential quantifiers, and finite versus infinite domains.
4. Quantifier scope, nested order, and negation using De Morgan's laws.
5. Preconditions, postconditions, and assertions for simple programs.
6. Satisfiability, validity, and finite model checking; explain what enumeration can establish.

**Worked examples:** compare `∀r ∃v R(r,v)` with `∃v ∀r R(r,v)` using requests and reviewers, derive the contrapositive of “divisible by four implies even” and check a search contract on a list with duplicates.

**Labs:** [Lab 1 · Build truth tables](module_02_EN.html#lab1) · [Lab 2 · Test quantified statements on finite catalogues](module_02_EN.html#lab2) · [Lab 3 · Diagnose an access rule](module_02_EN.html#lab3)

**Assessment:** translate three requirements with explicit domains, prove two truth-table equivalences, and explain why a finite search is insufficient for a universal claim over all integers. **Visual:** a table of requests and reviewers showing how quantifier order changes the claim. **Transfer:** branching logic, verification, and the assumptions behind universal AI claims. **Pitfall:** confusing “if” with “if and only if”. **Reading:** R1 propositions and predicate logic.

### Module 03 Sets, relations, and discrete structures

**Time:** 8 hours. **Prerequisites:** 01 and 02. **Chinese title:** 集合、关系与离散结构. [Open Module 03](module_03_EN.html)

**Outcomes:** compute set operations; represent and classify relations; build equivalence classes; distinguish an order from an equivalence; test injectivity and surjectivity.

**Lesson sequence:**

1. Membership, subsets, power sets, complements relative to a universe, and Cartesian products.
2. Set identities and their proof by membership or logical equivalence.
3. Binary relations and reflexive, symmetric, antisymmetric, and transitive properties.
4. Equivalence relations, partitions, and quotient sets through concrete examples.
5. Partial and total orders, Hasse diagrams, and incomparable elements.
6. Functions as relations, injective and surjective maps, bijections and inverse functions.

**Worked examples:** prove a distributive law by membership, partition the integers by parity, order sets by inclusion and show how a change of codomain can affect surjectivity.

**Labs:** [Lab 1 · Test set identities by enumeration](module_03_EN.html#lab1) · [Lab 2 · Classify finite relations](module_03_EN.html#lab2) · [Lab 3 · Diagnose a grouping rule](module_03_EN.html#lab3)

**Assessment:** prove one set identity, give a counterexample for each failed relation property, and construct a Hasse diagram. **Visual:** relation explorer with highlighted failing pairs/triples. **Transfer:** databases, dependency orders, equivalence of representations, and data labels. **Pitfall:** interpreting antisymmetric as “never symmetric”. **Reading:** R1 sets, relations, and mappings.

### Module 04 Proof methods, induction, and invariants

**Time:** 10 hours. **Prerequisites:** 02 and 03. **Chinese title:** 证明方法、归纳法与不变式. [Open Module 04](module_04_EN.html)

**Outcomes:** choose an appropriate proof method; write complete induction arguments; disprove a universal claim with a counterexample; prove partial correctness and termination separately; state a loop invariant at the correct program point.

**Lesson sequence:**

1. Theorems, hypotheses, conclusions, lemmas, and the role of definitions.
2. Direct proof, cases, contrapositive, and contradiction.
3. Existence and uniqueness proofs; constructive arguments and counterexamples.
4. Weak and strong induction, base cases, induction hypotheses, and well-ordering.
5. Recursive definitions and structural induction over lists and trees.
6. Loop invariants, initialisation, preservation, postconditions, and decreasing termination measures.

**Worked examples:** prove a sum formula; prove a parity claim by contrapositive; prove a length formula for concatenated lists by structural induction; verify linear search returns the first matching position; explain why its invariant alone does not prove termination.

**Labs:** [Lab 1 · Compare evidence with proof](module_04_EN.html#lab1) · [Lab 2 · Check a search invariant during execution](module_04_EN.html#lab2) · [Lab 3 · Expose two faulty arguments](module_04_EN.html#lab3)

**Assessment:** submit one direct proof, one induction proof, and one correctness/termination argument with separate obligations. **Visual:** execution trace with invariant and variant annotations. **Transfer:** algorithm correctness, recursive definitions, and reading mathematical AI derivations. **Pitfall:** assuming the conclusion without establishing it. **Reading:** R1 proof methods, induction, and state machines.

## Part B Discrete mathematics for CS

### Module 05 Counting, combinatorics, and finite probability

**Time:** 8 hours. **Prerequisites:** 03 and 04. **Chinese title:** 计数、组合数学与有限概率. [Open Module 05](module_05_EN.html)

**Outcomes:** choose sum/product rules correctly; count ordered and unordered selections; apply inclusion–exclusion and the pigeonhole principle; decide when a ratio of counts gives an event probability.

**Lesson sequence:**

1. Addition and multiplication rules, decision trees, and disjointness assumptions.
2. Permutations with and without repeated objects.
3. Combinations, binomial coefficients, Pascal's identity, and the binomial theorem.
4. Counting with repetition, stars and bars, and constraints on selections.
5. Inclusion–exclusion, complementary counting, and the pigeonhole principle.
6. Finite sample spaces, equally likely outcomes, and a preview of probability versus counting.

**Worked examples:** count length-four binary strings; choose three records from ten; distribute five identical tasks across three named workers; count records matching either of two labels; compute the probability of at least one collision in a small hash space with independent uniform draws.

**Labs:** [Lab 1 · Enumerate selections](module_05_EN.html#lab1) · [Lab 2 · Exact and simulated collisions](module_05_EN.html#lab2) · [Lab 3 · Repeated labels and unequal observed weights](module_05_EN.html#lab3)

**Assessment:** explain the modelling assumptions before each count; prove Pascal's identity combinatorially; calculate a collision probability without confusing it with a guarantee. **Visual:** ordered and unordered selections with and without repetition. **Transfer:** search spaces, hash collisions, and dataset splits. **Pitfall:** assuming a finite sample space is automatically uniform. **Reading:** R1 counting and combinatorial probability.

### Module 06 Sequences, sums, asymptotics, and recurrences

**Time:** 10 hours. **Prerequisites:** 01 and 04. **Chinese title:** 数列、求和、渐近分析与递推关系. [Open Module 06](module_06_EN.html)

**Outcomes:** evaluate common finite sums; prove Big O and Theta statements from definitions; solve simple recurrences; distinguish exact operation counts from asymptotic growth and elapsed time.

**Lesson sequence:**

1. Arithmetic and geometric sequences, finite sums, and telescoping.
2. Growth rates, logarithm bases, and comparison of polynomials and exponentials.
3. Big O, Omega, Theta, little o, quantified definitions, and witnesses.
4. Operation counts for loops, nested loops, and input-dependent branches.
5. Recurrences solved by expansion, recursion trees, and induction/substitution.
6. Conditions for applying the master theorem and an introduction to aggregate amortised analysis.

**Worked examples:** count the iterations of a triangular loop, prove `3n² + 7n + 2 = Θ(n²)`, solve `T(n) = 2T(n/2) + n` for powers of two with `T(1) = 1` and count the copies made when an array doubles its capacity.

**Labs:** [Lab 1 · Count three loop bodies](module_06_EN.html#lab1) · [Lab 2 · Verify recurrence solutions](module_06_EN.html#lab2) · [Lab 3 · Timing errors and the limits of the master theorem](module_06_EN.html#lab3)

**Assessment:** provide explicit constants for a Big O proof, solve and verify a recurrence, and distinguish worst-case from amortised cost. **Visual:** a recursion tree showing level costs and leaf counts. **Transfer:** algorithm analysis and the cost of matrix-based AI computation. **Pitfall:** interpreting Big O as an exact time or a tight bound. **Reading:** R1 sums, asymptotics, and recurrences.

### Module 07 Graphs, trees, and state transitions

**Time:** 8 hours. **Prerequisites:** 03, 04, and 06. **Chinese title:** 图、树与状态转移. [Open Module 07](module_07_EN.html)

**Outcomes:** choose a graph model; prove a basic graph property; explain BFS and DFS invariants; identify DAGs and valid topological orders; relate a state-transition graph to reachability.

**Lesson sequence:**

1. Directed/undirected graphs, vertices, edges, degrees, paths, walks, and representations.
2. Degree sums, connectivity, cycles, and simple counting arguments.
3. Trees, rooted trees, leaves, height, and the edge-count theorem.
4. Breadth-first search (BFS), depth-first search (DFS), reachability and shortest paths in unweighted graphs.
5. Directed acyclic graphs (DAGs), topological ordering, dependency scheduling, and induction over a graph.
6. Finite-state machines, safety properties, invariants, and limits of exhaustive exploration.

**Worked examples:** prove a finite tree with `n` vertices has `n − 1` edges; explain a BFS distance certificate; find a cycle in prerequisites; analyse a protocol that mistakes a timeout for an acknowledgement.

**Labs:** [Lab A · Lists, matrices and invalid graph inputs](module_07_EN.html#lab1) · [Lab B · Traversals and topological certificates](module_07_EN.html#lab2) · [Lab C · A bounded protocol repair](module_07_EN.html#lab3)

**Assessment:** prove the tree theorem, construct a topological order or a cycle witness, and explain BFS correctness in an unweighted graph. **Visual:** a breadth-first search showing the queue, distances and parent links. **Transfer:** dependency systems, automata, computation graphs, and graph data. **Pitfall:** expecting BFS to solve arbitrary weighted shortest-path problems. **Reading:** R1 graphs and state machines.

### Module 08 Modular arithmetic and algebra for computing

**Time:** 8 hours. **Prerequisites:** 01 and 04. **Chinese title:** 模运算与计算中的代数. [Open Module 08](module_08_EN.html)

**Outcomes:** work with divisibility and congruence; compute greatest common divisors (gcds) and modular inverses; explain when cancellation is valid; distinguish integers, modular rings, and prime finite fields.

**Lesson sequence:**

1. Divisibility, primes, factorisation, and the division algorithm.
2. Euclid's algorithm and its invariant; extended Euclid and Bézout coefficients.
3. Congruence, modular addition/multiplication, and representative choices.
4. Modular inverses, solvability of a linear congruence, and zero divisors.
5. Fast modular exponentiation; Fermat's little theorem with conditions; a small Chinese remainder example.
6. Groups, rings, and fields through examples; binary arithmetic, checksums and their limitations.

**Worked examples:** compute `gcd(252, 105) = 21`; find the inverse of `3 mod 7`; explain why `2 mod 6` has no inverse; solve a pair of congruences with coprime moduli; calculate a small exponent by repeated squaring.

**Labs:** [Lab A · Euclid and extended Euclid](module_08_EN.html#lab1) · [Lab B · Repeated squaring and operation counts](module_08_EN.html#lab2) · [Lab C · Illegal division and checksum collisions](module_08_EN.html#lab3)

**Assessment:** prove gcd preservation, justify an inverse using gcd, and explain how a checksum differs from a cryptographic security claim. **Visual:** a modular multiplication map, inverse checks and a trace of Euclid’s algorithm. **Transfer:** arithmetic representations, checksums, hashes, and later finite-field study. **Pitfall:** dividing by a non-zero residue that is not invertible. **Reading:** R1 number theory.

## Part C Linear algebra and geometry

### Module 09 Vectors, geometry, and array notation

**Time:** 8 hours. **Prerequisites:** 01 and 03. **Chinese title:** 向量、几何与数组记法. [Open Module 09](module_09_EN.html)

**Outcomes:** compute vector operations and distances; interpret a dot product geometrically; choose and explain a norm; distinguish vectors from their coordinate arrays; track shapes in simple data operations.

**Lesson sequence:**

1. Scalars, vectors, coordinates, features, and points versus displacements.
2. Addition, scalar multiplication, linear combinations, lines, and affine combinations.
3. Dot products, lengths, angles, orthogonality, and Cauchy–Schwarz.
4. Euclidean, Manhattan, and maximum norms; metric axioms and feature scales.
5. Unit vectors, normalisation, cosine similarity, and the zero-vector exception.
6. NumPy shape notation, row/column conventions, broadcasting, and higher-order arrays as a preview.

**Worked examples:** calculate the Euclidean distance between `(1, 2)` and `(4, 6)`; normalise `(3, 4)`; project `(2, 3)` onto a coordinate direction; show how changing a feature's units changes a nearest neighbour.

**Labs:** [Lab A · Loop calculations and NumPy checks](module_09_EN.html#lab1) · [Lab B · Units and neighbour rankings](module_09_EN.html#lab2) · [Lab C · Wrong pairing and undefined cosine](module_09_EN.html#lab3)

**Assessment:** justify a norm calculation, check all array shapes, and explain when two data vectors being close is meaningful. **Visual:** draggable two-dimensional vectors with angle and norm displays. **Transfer:** graphics, embeddings, nearest neighbours, and attention scores. **Pitfall:** treating similarity as a probability or assuming all feature units are interchangeable. **Reading:** R2 geometric introductions; R6 analytic geometry.

### Module 10 Matrices, linear maps, and linear systems

**Time:** 10 hours. **Prerequisites:** 09. **Chinese title:** 矩阵、线性映射与线性方程组. [Open Module 10](module_10_EN.html)

**Outcomes:** multiply compatible matrices; interpret composition of linear maps; solve small systems by elimination; classify a system as having zero, one or infinitely many real solutions; use a solver instead of explicitly forming an inverse.

**Lesson sequence:**

1. Matrices as linear transformations and data tables; columns as images of basis vectors.
2. Products, transpose, identity, diagonal and block matrices, and non-commutativity.
3. Linear systems, augmented matrices, elementary row operations, and pivots.
4. Gaussian elimination, row-echelon forms, consistency, and free variables.
5. Invertibility, determinants as signed volume scaling, and why determinant-based solving is unsuitable as a default numerical method.
6. Batched linear models, affine maps with bias, and shape-safe implementation.

**Worked examples:** compose a shear and a scale in both orders; solve a two-equation system; construct a system with no solution and another with infinitely many solutions; explain a `batch × features` matrix multiplied by `features × outputs` weights.

**Labs:** [Lab A · Matrix products and an affine batch](module_10_EN.html#lab1) · [Lab B · Exact pivoted elimination](module_10_EN.html#lab2) · [Lab C · Solvers, singularity and sensitivity](module_10_EN.html#lab3)

**Assessment:** solve and classify three systems, predict a transformed grid, and annotate every dimension in a batched affine layer. **Visual:** matrix transformation explorer. **Transfer:** constraint systems, image transforms, dense layers, and attention products. **Pitfall:** assuming matrix multiplication commutes. **Reading:** R2 systems and matrix multiplication; R6 linear algebra.

### Module 11 Vector spaces, bases, rank, and identifiability

**Time:** 10 hours. **Prerequisites:** 04 and 10. **Chinese title:** 向量空间、基、秩与可辨识性. [Open Module 11](module_11_EN.html)

**Outcomes:** test linear independence; find a basis and coordinates; compute rank and nullity; explain the four fundamental subspaces; relate non-unique parameters to null-space directions.

**Lesson sequence:**

1. Vector spaces and subspaces; closure and examples involving functions or polynomials.
2. Span, dependence, independence, and redundant representations.
3. Bases, dimension, coordinate changes, and uniqueness of coordinates.
4. Column space, row space, null space, and left null space.
5. Rank–nullity with a complete finite-dimensional argument; system solvability revisited.
6. Identifiability: duplicate features, one-hot columns with an intercept, and equivalent parameter settings.

**Worked examples:** find a basis for the span of three vectors in two dimensions; compute a null space by elimination; show why Celsius and Fahrenheit columns plus an intercept are dependent; exhibit different weights with identical predictions.

**Labs:** [Lab A · Exact bases and consistency checks](module_11_EN.html#lab1) · [Lab B · Identical predictions with different weights](module_11_EN.html#lab2) · [Lab C · Exact versus numerical rank](module_11_EN.html#lab3)

**Assessment:** prove a set is a subspace, compute a basis for a null space, and explain the difference between unique predictions and unique parameters. **Visual:** span and dependence explorer. **Transfer:** constraint solving, feature redundancy, and parameter identifiability. **Pitfall:** treating a nearly dependent matrix as exactly dependent without discussing precision. **Reading:** R2 vector spaces and fundamental subspaces; R6 linear algebra.

### Module 12 Orthogonality, projections, and least squares

**Time:** 10 hours. **Prerequisites:** 11. **Chinese title:** 正交性、投影与最小二乘. [Open Module 12](module_12_EN.html)

**Outcomes:** compute an orthogonal projection; construct an orthonormal basis; derive normal equations geometrically; solve least squares with QR; explain residual orthogonality and rank-deficient solutions.

**Lesson sequence:**

1. Inner products and orthogonality; weighted inner products as an extension.
2. Projection onto the line spanned by a nonzero vector and onto a subspace.
3. Orthonormal bases, Gram–Schmidt, and its numerical limitations.
4. QR factorisation and a stable least-squares solve.
5. Derivation of `Xᵀ(Xw − y) = 0` by projection and conditions for uniqueness.
6. Minimum-norm solutions and the geometric role of a pseudoinverse, preparing for SVD.

**Worked examples:** project `(3, 2)` onto the line spanned by `(1, 1)`; fit a line to three points; verify `Xᵀr = 0`; show why normal equations can magnify conditioning problems.

**Labs:** [Lab A · Projections and orthonormalisation](module_12_EN.html#lab1) · [Lab B · QR fitting and the minimum-norm family](module_12_EN.html#lab2) · [Lab C · Gram rounding and target sensitivity](module_12_EN.html#lab3)

**Assessment:** derive the normal equations without differentiation, explain every term's shape, and give conditions for a unique minimiser. **Visual:** orthogonal projections and residuals under two inner products. **Transfer:** approximation, regression, and linear model baselines. **Pitfall:** concluding a small residual guarantees reliable coefficients or extrapolation. **Reading:** R2 orthogonality and least squares; R6 analytic geometry and regression.

### Module 13 Eigenvalues, spectral geometry, and quadratic forms

**Time:** 10 hours. **Prerequisites:** 12. **Chinese title:** 特征值、谱几何与二次型. [Open Module 13](module_13_EN.html)

**Outcomes:** compute eigenpairs in small cases; distinguish diagonalisation from the symmetric spectral theorem; classify a symmetric quadratic form; interpret repeated linear transformations; connect spectra with conditioning.

**Lesson sequence:**

1. Eigenvectors as invariant directions; characteristic equations in two dimensions.
2. Diagonalisation, defective matrices, and the role of complex eigenvalues.
3. Real symmetric spectral theorem and orthonormal eigenbases.
4. Quadratic forms, positive semidefinite/definite matrices, and level-set geometry.
5. Powers, spectral radius, and stability of a discrete linear iteration.
6. Rayleigh quotients, principal directions, and condition numbers for symmetric positive-definite matrices.

**Worked examples:** diagonalise a symmetric `2 × 2` matrix; show that a repeated eigenvalue may have just one linearly independent eigenvector; draw an ellipse from a positive-definite quadratic; predict convergence of `eₖ₊₁ = Beₖ`.

**Labs:** [Lab A · Symmetric eigenpairs and reconstruction](module_13_EN.html#lab1) · [Lab B · Linear iterations and scope of stability](module_13_EN.html#lab2) · [Lab C · Signs, defects and solver assumptions](module_13_EN.html#lab3)

**Assessment:** verify an eigenpair, classify three quadratic forms, and explain stability using the relevant spectral condition and matrix assumptions. **Visual:** eigenvector and quadratic-contour explorer. **Transfer:** dynamical systems, graph spectra, optimisation curvature, and covariance geometry. **Pitfall:** assuming every matrix has a real orthonormal eigenbasis. **Reading:** R2 eigenvalues and positive-definite matrices; R6 matrix decompositions.

### Module 14 SVD, low-rank approximation, and PCA

**Time:** 10 hours. **Prerequisites:** 13. **Chinese title:** 奇异值分解、低秩近似与主成分分析. [Open Module 14](module_14_EN.html)

**Outcomes:** interpret the shapes and geometry of an SVD; compute a truncated approximation; explain a pseudoinverse; carry out centred PCA; distinguish reconstruction error from predictive usefulness.

**Lesson sequence:**

1. Singular values, left/right singular vectors, and full, reduced and compact singular value decompositions (SVDs).
2. Orthogonal changes of coordinates and scaling between spaces of different dimensions.
3. Rank, pseudoinverse, minimum-norm solutions, and small singular values.
4. Truncation and the best approximation of rank at most k, with a worked error calculation.
5. PCA by centring a data matrix and taking its SVD; sample scatter/covariance introduced algebraically.
6. Explained variance, scaling choices, sign ambiguity, and leakage from fitting transformations on test data.

**Worked examples:** write the SVD shapes for a `5 × 3` data matrix; reconstruct a rank-one approximation; relate squared singular values to centred scatter eigenvalues; compare PCA before and after changing feature units.

**Labs:** [Lab A · Compressing a generated matrix](module_14_EN.html#lab1) · [Lab B · Training-centred PCA](module_14_EN.html#lab2) · [Lab C · Centring, leakage, scaling and small singular values](module_14_EN.html#lab3)

**Assessment:** derive the squared Frobenius reconstruction error from discarded singular values and explain the centring/scaling choices. **Visual:** rank slider with reconstruction and error. **Transfer:** compression, dimensionality reduction, embeddings, and low-rank adaptation. **Pitfall:** interpreting high explained variance as evidence of good classification. **Reading:** R2 SVD; R6 matrix decompositions and PCA. Module 23 revisits PCA from a probability perspective.

## Part D Calculus and change

### Module 15 Limits, continuity, and convergence

**Time:** 8 hours. **Prerequisites:** 01 and 04. **Chinese title:** 极限、连续性与收敛. [Open Module 15](module_15_EN.html)

**Outcomes:** reason about finite/infinite limits; distinguish a sequence from its limit; explain continuity; identify divergent behaviour; use convergence conditions rather than relying on a plot.

**Lesson sequence:**

1. Sequences, convergence, boundedness, and monotone convergence examples.
2. Function limits, one-sided limits, and algebraic limit laws with conditions.
3. Epsilon–delta meaning through a linear example; separate intuition from proof.
4. Continuity, composition, discontinuities, and intermediate/extreme value theorems on appropriate domains.
5. Infinite geometric series and a small selection of comparison/ratio tests.
6. Convergence of an iteration, tolerances, and what a finite numerical trace cannot establish.

**Worked examples:** evaluate a limit at a removable singularity; establish when a geometric series with a nonzero first term converges; contrast `1/n` with `(-1)^n`; explain why a discontinuous threshold function has no derivative at its jump.

**Labs:** [Lab 1 · Samples, exact sums and different tails](module_15_EN.html#lab1) · [Lab 2 · One-sided limits and stored floating-point inputs](module_15_EN.html#lab2) · [Lab 3 · A missed bump and a false stop](module_15_EN.html#lab3)

**Assessment:** justify one limit with inequalities, state a theorem's hypotheses, and identify three failures of convergence. **Visual:** limit and tolerance explorer. **Transfer:** iterative algorithms, approximation, and later optimisation convergence. **Pitfall:** treating “very close” as equal or assuming boundedness implies convergence. **Reading:** R3 limits and infinite processes.

### Module 16 Derivatives, Taylor approximation, and sensitivity

**Time:** 10 hours. **Prerequisites:** 15. **Chinese title:** 导数、泰勒近似与敏感性. [Open Module 16](module_16_EN.html)

**Outcomes:** derive a derivative from a difference quotient; use product/quotient/chain rules; interpret local sensitivity; construct a Taylor approximation with an error statement; classify simple stationary points.

**Lesson sequence:**

1. Derivatives as local linear approximations and rates of change.
2. Derivatives of powers, exponentials, logarithms, sine, and cosine, with domains.
3. Product, quotient, chain, and inverse-function rules.
4. First/second derivatives, stationary points, mean value theorem, and local versus global extrema.
5. Taylor polynomials, remainder conditions, and approximation error.
6. Finite differences and the trade-off between truncation and rounding errors, including the failure of differentiability at zero for absolute value and ReLU.

**Worked examples:** differentiate a nested exponential; approximate `ln(1 + x)` near zero; show a stationary point need not be a minimum; calculate a central difference at several step sizes.

**Labs:** [Lab 1 · Analytic derivatives and forward and central differences](module_16_EN.html#lab1) · [Lab 2 · Moving a Taylor centre](module_16_EN.html#lab2) · [Lab 3 · Kinks and erased increments](module_16_EN.html#lab3)

**Assessment:** derive and explain a chain-rule calculation, bound a small Taylor remainder under stated conditions, and classify a stationary point. **Visual:** a Taylor polynomial for the logarithm, its error and a remainder bound. **Transfer:** sensitivity, root finding, and scalar training objectives. **Pitfall:** assuming every useful function is differentiable everywhere. **Reading:** R3 differentiation and Taylor series; R6 vector calculus introduction.

### Module 17 Integration, accumulation, and simple differential equations

**Time:** 10 hours. **Prerequisites:** 16. **Chinese title:** 积分、累积与简单微分方程. [Open Module 17](module_17_EN.html)

**Outcomes:** interpret a definite integral; apply the fundamental theorem of calculus with conditions; normalise a simple density; approximate an integral numerically; solve and discretise a simple first-order ODE.

**Lesson sequence:**

1. Riemann sums, signed area, accumulation, and the distinction between a definite integral and an antiderivative.
2. Fundamental theorem of calculus and basic antiderivatives.
3. Substitution and integration by parts through selected examples.
4. Improper integrals, normalisation, and integration for continuous probability.
5. Trapezoidal/Simpson quadrature and error behaviour on smooth functions.
6. Separable first-order ODEs, exponential growth/decay, and Euler discretisation with stability warnings.

**Worked examples:** compute an accumulated rate; normalise `p(x) = c x` on `[0, 1]`; find its mean; solve `dx/dt = −ax` for `a > 0`; compare continuous decay with discrete Euler updates.

**Labs:** [Lab 1 · Quadrature rates and analytic bounds](module_17_EN.html#lab1) · [Lab 2 · Density heights, normalisation and improper integrals](module_17_EN.html#lab2) · [Lab 3 · Decay stability and fixed-time refinement](module_17_EN.html#lab3)

**Assessment:** compute an integral with a justified substitution, explain density normalisation, and state when an Euler simulation disagrees with a stable differential equation. **Visual:** area partitions and decay-step explorer. **Transfer:** continuous uncertainty, numerical simulation, and dynamics used in later AI study. **Pitfall:** treating density height as probability. **Reading:** R3 integration and differential equations.

### Module 18 Multivariable derivatives, matrix calculus, and automatic differentiation

**Time:** 12 hours. **Prerequisites:** 10 and 16. **Chinese title:** 多元微分、矩阵微积分与自动微分. [Open Module 18](module_18_EN.html)

**Outcomes:** compute partial/directional derivatives; distinguish a gradient, Jacobian, and Hessian; propagate derivatives through a computation graph; derive matrix gradients with shapes; verify a manual backward pass.

**Lesson sequence:**

1. Functions of several variables, partial derivatives, level sets, and directional derivatives.
2. Total differentials and gradients; differentiability versus existence of partial derivatives.
3. Jacobians, composition, and the multivariable chain rule.
4. Hessians, second-order Taylor expansions, and mixed-partial conditions.
5. Derive gradients of dot products, quadratic forms, and least-squares losses using differentials.
6. Forward and reverse automatic differentiation, vector–Jacobian products, shared nodes and conventions at points of non-differentiability.

**Worked examples:** derive `∇_w ‖Xw − y‖² = 2Xᵀ(Xw − y)`; calculate a two-input nonlinear Jacobian; backpropagate through a repeated variable; compare gradients for the sum and the mean of a batch of losses.

**Labs:** [Lab 1 · Vector derivatives and a counterexample involving partial derivatives](module_18_EN.html#lab1) · [Lab 2 · A minimal reverse-mode engine](module_18_EN.html#lab2) · [Lab 3 · Checking every parameter gradient in a two-layer network](module_18_EN.html#lab3)

**Assessment:** annotate every derivative's shape, derive a quadratic gradient, and trace one vector–Jacobian product by hand. **Visual:** computation graph with forward values and reverse adjoints. **Transfer:** backpropagation, differentiable programs, and sensitivity analysis. **Pitfall:** assuming automatic differentiation is finite differencing or silently choosing a row-gradient convention. **Reading:** R4 partial derivatives and chain rules; R6 vector calculus.

## Part E Optimisation

### Module 19 Convexity, gradient methods, and unconstrained optimisation

**Time:** 12 hours. **Prerequisites:** 13 and 18. **Chinese title:** 凸性、梯度方法与无约束优化. [Open Module 19](module_19_EN.html)

**Outcomes:** distinguish convexity from smoothness; classify stationary points; derive gradient descent on a quadratic; state convergence assumptions; compare gradient, Newton, and coordinate methods.

**Lesson sequence:**

1. Objectives, feasible domains, minimisers, infima, and local/global optima.
2. Convex sets/functions, Jensen's inequality, and first/second-order characterisations where applicable.
3. Stationary conditions and Hessian classification; saddle points and flat directions.
4. Gradient descent, learning rates, line search, and descent under a Lipschitz-gradient condition.
5. Gradient descent on a positive-definite quadratic, including eigenmodes, conditioning and the convergence interval `0 < η < 2/λmax` for all starting points.
6. Newton and coordinate descent; solve the Newton system rather than invert a Hessian; failure cases for nonconvex problems.

**Worked examples:** prove a squared norm is convex; calculate the full step-size interval for a two-dimensional positive-definite quadratic; exhibit a saddle point with zero gradient; compare an exact quadratic Newton step with gradient descent.

**Labs:** [Lab 1 · Exact quadratic modes and a Newton solve](module_19_EN.html#lab1) · [Lab 2 · Curvature, conditioning and coordinates](module_19_EN.html#lab2) · [Lab 3 · Singular Hessians, non-descent directions and stopping errors](module_19_EN.html#lab3)

**Assessment:** derive the quadratic error recurrence, justify an admissible step size, and distinguish a theorem for convex objectives from a heuristic for neural networks. **Visual:** contour paths with curvature and learning-rate controls. **Transfer:** optimisation, parameter fitting, and training diagnostics. **Pitfall:** treating a zero gradient as a certificate of a global optimum. **Reading:** R7 convex functions and unconstrained minimisation.

### Module 20 Constrained optimisation, Lagrange multipliers, and duality

**Time:** 12 hours. **Prerequisites:** 19. **Chinese title:** 约束优化、拉格朗日乘子与对偶性. [Open Module 20](module_20_EN.html)

**Outcomes:** formulate constraints precisely; derive a Lagrangian; interpret multipliers; write KKT conditions; state when the KKT conditions are necessary or sufficient and distinguish weak from strong duality.

**Lesson sequence:**

1. Equality/inequality constraints, feasible sets, active constraints, and projection.
2. Equality-constrained extrema and Lagrange multipliers, including constraint-qualification caveats.
3. Inequality constraints and the Karush–Kuhn–Tucker (KKT) conditions of stationarity, primal/dual feasibility, and complementary slackness.
4. Lagrange dual functions, weak duality, and dual bounds.
5. Convex problems, Slater's condition in its appropriate form, and strong duality.
6. Projected gradients, penalties versus exact constraints, and a small quadratic programme.

**Worked examples:** minimise a quadratic subject to a line constraint; allocate a non-negative resource budget; solve a bound-constrained scalar problem; relate a multiplier to the derivative of the optimal value when that derivative exists.

**Labs:** [Lab 1 · Box and simplex projections](module_20_EN.html#lab1) · [Lab 2 · Feasible projected-gradient descent](module_20_EN.html#lab2) · [Lab 3 · KKT conditions, duality and penalty errors](module_20_EN.html#lab3)

**Assessment:** solve one equality-constrained and one inequality-constrained example with all KKT conditions, then state the assumptions making the solution globally optimal. **Visual:** projection onto a simplex with checks on candidate solutions and multipliers. **Transfer:** scheduling, constrained learning, support vector machines, and later reinforcement-learning constraints. **Pitfall:** treating KKT conditions as an unconditional global certificate. **Reading:** R7 duality and constrained optimisation.

## Part F Probability and statistics

### Module 21 Probability models, conditioning, and Bayes' rule

**Time:** 10 hours. **Prerequisites:** 03 and 05. **Chinese title:** 概率模型、条件概率与贝叶斯法则. [Open Module 21](module_21_EN.html)

**Outcomes:** define a sample space and events; apply probability axioms; calculate conditional probabilities; distinguish independence from disjointness; explain a base-rate effect using Bayes' rule.

**Lesson sequence:**

1. Probability models, events, axioms, complements, and countable additivity at an introductory level.
2. Uniform versus non-uniform outcomes; union bounds and event inclusion–exclusion.
3. Conditional probability, chain rules, and tree/table representations.
4. Total probability and Bayes' rule; likelihood ratios and odds.
5. Pairwise/mutual independence and conditional independence with explicit examples.
6. Base rates, selection effects, and distinguishing a model's assumptions from observed frequencies.

**Worked examples:** compute a posterior with prevalence 1%, sensitivity 90%, and false-positive rate 5%, obtaining `0.009 / 0.0585 = 2/13 ≈ 15.38%`; compare independent and disjoint events; construct three pairwise-independent events that are not mutually independent.

**Labs:** [Lab 1 · Exact weighted events and independence](module_21_EN.html#lab1) · [Lab 2 · Synthetic base-rate simulation](module_21_EN.html#lab2) · [Lab 3 · Reversed conditioning and selected populations](module_21_EN.html#lab3)

**Assessment:** specify a complete finite probability model, solve a conditional-probability tree, and explain each term in Bayes' rule in words. **Visual:** base-rate table with population counts. **Transfer:** reliability, false alarms, probabilistic classifiers, and diagnostic reasoning. **Pitfall:** assuming `P(A|B) = P(B|A)`. **Reading:** R5 probability models and conditioning; R1 discrete probability.

### Module 22 Random variables, distributions, and transformations

**Time:** 10 hours. **Prerequisites:** 21; 17 for the continuous branch. **Chinese title:** 随机变量、分布与变换. [Open Module 22](module_22_EN.html)

**Outcomes:** distinguish a random variable from an outcome or observation; use PMFs, PDFs, and CDFs correctly; select a distribution with stated assumptions; compute probabilities after simple transformations.

**Lesson sequence:**

1. Random variables as functions on a sample space; support and distribution.
2. Discrete PMFs and CDFs; Bernoulli, categorical, binomial, geometric, and Poisson models.
3. Continuous densities/CDFs; uniform, exponential, Gaussian, and Laplace models, requiring Module 17.
4. Quantiles, inverse-CDF sampling, and the distinction between mass and density.
5. Transformations of discrete variables; a differentiable change of variables with a differentiable inverse and the absolute Jacobian factor.
6. Model selection from the data-generating story; parameter conventions and support checks.

**Worked examples:** calculate a binomial tail for a small trial count; derive a geometric waiting-time PMF; transform a uniform variable; explain why a single point has probability zero under a continuous distribution even when its density is positive.

**Labs:** [Lab 1 · Discrete masses, distribution functions and infinite tails](module_22_EN.html#lab1) · [Lab 2 · Samples and empirical CDFs](module_22_EN.html#lab2) · [Lab 3 · Transformation and support faults](module_22_EN.html#lab3)

**Assessment:** derive one PMF from an experiment, calculate an event via a CDF, and justify the assumptions of a chosen distribution. **Visual:** probability masses or densities alongside cumulative probabilities. **Transfer:** randomised algorithms, noise models, and classification likelihoods. **Pitfall:** treating the density at a point as the probability of that exact value. **Reading:** R5 random variables; R6 probability and distributions.

### Module 23 Expectation, joint distributions, covariance, and dependence

**Time:** 10 hours. **Prerequisites:** 22; 17 for continuous integrals; 12 for the vector covariance extension. **Chinese title:** 期望、联合分布、协方差与依赖关系. [Open Module 23](module_23_EN.html)

**Outcomes:** compute moments and conditional expectations; use linearity without assuming independence; distinguish uncorrelated from independent; apply total expectation/variance; interpret a covariance matrix when following the AI branch.

**Lesson sequence:**

1. Expectation as a weighted sum or integral; expectation of a function.
2. Variance, standard deviation, moments, and existence conditions.
3. Joint/marginal distributions, dependence, and factorisation under independence.
4. Covariance/correlation, variance of sums, and examples of dependence with zero covariance.
5. Conditional expectation and the laws of total expectation and total variance.
6. Optional extension for the AI route covering covariance matrices, positive semidefiniteness, multivariate Gaussians, and the probability interpretation of PCA.

**Worked examples:** compute a joint table's marginals; prove expectation is linear; use `Y = X²` with `X` uniform on `{−1, 0, 1}` to demonstrate dependence with zero covariance; calculate an expected search cost under a specified position distribution.

**Labs:** [Lab 1 · Exact joint moments and conditional decomposition](module_23_EN.html#lab1) · [Lab 2 · Zero covariance and nonlinear dependence](module_23_EN.html#lab2) · [Lab 3 · Variance errors and covariance geometry](module_23_EN.html#lab3)

**Assessment:** derive a variance formula with covariance terms and solve a conditional-expectation problem. **Visual:** a joint distribution with fixed marginals, conditional means and changing covariance. **Transfer:** average algorithm cost, uncertainty propagation, feature dependence, and model noise. **Pitfall:** equating zero correlation with independence outside special cases. **Reading:** R5 expectation, joint variables, and conditioning; R6 distributions.

### Module 24 Limit theorems, concentration, and Monte Carlo

**Time:** 10 hours. **Prerequisites:** 04 and 23; 17 for continuous integration examples. **Chinese title:** 极限定理、集中不等式与蒙特卡洛方法. [Open Module 24](module_24_EN.html)

**Outcomes:** state useful forms of the law of large numbers and central limit theorem; calculate a Monte Carlo standard error; apply a basic concentration bound; distinguish statistical error from deterministic numerical error.

**Lesson sequence:**

1. Sampling assumptions, independence, identical distribution, and what changes under dependence.
2. Markov/Chebyshev inequalities and a complete elementary proof of Chebyshev.
3. Weak law of large numbers via the variance of an average of independent, identically distributed (i.i.d.) observations with finite variance.
4. The central limit theorem for i.i.d. observations with finite, positive variance, standardisation, and limits of the approximation.
5. Hoeffding's inequality for bounded independent variables; sample-size calculations and union bounds.
6. Monte Carlo estimation, standard error, seed management, and how common random numbers can reduce the variance of a paired difference.

**Worked examples:** bound a Bernoulli sample mean's deviation; calculate how quadrupling samples changes standard error; compare CLT behaviour for a fair coin and a highly skewed finite-variance variable; expose a dependent sample that gives misleading error bars.

**Labs:** [Lab 1 · Repeated means and finite-sample shapes](module_24_EN.html#lab1) · [Lab 2 · Reporting uncertainty in Monte Carlo estimates](module_24_EN.html#lab2) · [Lab 3 · Repeated seeds, copied clusters and common random numbers](module_24_EN.html#lab3)

**Assessment:** derive the variance of the mean of independent observations with finite variances, compute a valid concentration bound, and report an estimate with its assumptions and uncertainty. **Visual:** sampling-distribution explorer. **Transfer:** randomised algorithms, benchmark uncertainty, and stochastic training experiments. **Pitfall:** believing the CLT says the original observations become Gaussian. **Reading:** R5 laws of large numbers and inference; R1 concentration topics.

### Module 25 Estimation, likelihood, and Bayesian updating

**Time:** 12 hours. **Prerequisites:** 16, 17, 23, and 24. **Chinese title:** 参数估计、似然与贝叶斯更新. [Open Module 25](module_25_EN.html)

**Outcomes:** distinguish a parameter from an estimator and estimate; derive a maximum-likelihood estimator; compare bias, variance, and mean squared error; perform a conjugate Bayesian update; explain the assumptions behind MAP regularisation.

**Lesson sequence:**

1. Statistical models, parameters, samples, estimators, and identifiability.
2. The likelihood as a function of the parameter for fixed data, the log-likelihood and factorisation for independent observations.
3. Maximum likelihood for Bernoulli and Gaussian models; boundaries and finite-sample issues.
4. Bias, consistency, variance, mean squared error, and the sample-variance denominator.
5. Bayesian updating with a beta–Bernoulli model; posterior mean, predictive probability, and credible intervals.
6. MAP estimates, priors, Gaussian/Laplace noise, and the route from a probabilistic model to a loss or penalty.

**Worked examples:** derive the maximum likelihood estimate (MLE) of a Bernoulli success probability; derive a Gaussian mean estimate; update a `Beta(2, 2)` prior after eight successes and two failures; contrast posterior mode, mean, and a boundary MLE.

**Labs:** [Lab 1 · Likelihood and a normalised beta update](module_25_EN.html#lab1) · [Lab 2 · Bias, variance and mean squared error over repeated samples](module_25_EN.html#lab2) · [Lab 3 · Numerical and modelling repairs](module_25_EN.html#lab3)

**Assessment:** derive two estimators, explain their model assumptions, and separate frequentist sampling uncertainty from posterior uncertainty. **Visual:** likelihood and posterior explorer. **Transfer:** parameter fitting, loss construction, and regularisation. **Pitfall:** mistaking a likelihood for a posterior distribution over parameters. **Reading:** R5 inference; R6 models meeting data and regression; R8 introductory estimation.

### Module 26 Statistical inference, experiments, and regression

**Time:** 12 hours. **Prerequisites:** 12, 19, and 25. **Chinese title:** 统计推断、实验设计与回归. [Open Module 26](module_26_EN.html)

**Outcomes:** interpret confidence intervals and p-values correctly; design a comparison with an appropriate unit of analysis; derive basic regression fits from likelihoods; distinguish fit, prediction, and causal interpretation; diagnose leakage and repeated testing.

**Lesson sequence:**

1. Sampling distributions, standard errors, confidence intervals, and coverage by repeated sampling.
2. Null hypotheses, test statistics, significance, power, effect sizes, and p-value interpretation.
3. Randomisation, pairing, confounding, sampling units, and limits of observational conclusions.
4. Independence assumptions for a simple bootstrap and exchangeability under the null for a permutation test.
5. Linear/logistic regression as probabilistic models; residual checks and uncertainty conditions.
6. Train/validation/test separation, cross-validation, multiple comparisons, and selecting models without using test outcomes.

**Worked examples:** simulate nominal interval coverage; compare paired and unpaired model results; derive logistic negative log-likelihood; show how a small effect can yield a small p-value in a large sample; identify preprocessing leakage.

**Labs:** [Lab 1 · Bootstrap and exact permutation](module_26_EN.html#lab1) · [Lab 2 · Regression residuals and probability calibration](module_26_EN.html#lab2) · [Lab 3 · Coverage, selection and independent units](module_26_EN.html#lab3)

**Assessment:** write an experimental protocol before seeing results, report an effect and uncertainty, and explain why an interval or p-value does not establish a causal mechanism. **Visual:** coverage of Wald and Hoeffding intervals in a binomial model. **Transfer:** model evaluation, A/B comparisons, and reproducible empirical claims. **Pitfall:** interpreting a p-value as the probability the null hypothesis is true. **Reading:** R8 regression, resampling, and multiple testing.

## Part G Information and learning

### Module 27 Information theory, entropy, and probabilistic objectives

**Time:** 10 hours. **Prerequisites:** 16, 23, and 25. **Chinese title:** 信息论、熵与概率目标函数. [Open Module 27](module_27_EN.html)

**Outcomes:** compute discrete entropy and cross-entropy; explain KL divergence's direction and support conditions; derive cross-entropy from likelihood; interpret mutual information; calculate perplexity with a stated log base and token unit.

**Lesson sequence:**

1. Surprisal, coding intuition, logarithm bases, and units of bits/nats.
2. Discrete entropy, conditional entropy, and chain rules.
3. Cross-entropy and its relationship to expected code length and negative log-likelihood.
4. KL divergence, non-negativity using a stated inequality, asymmetry, and support mismatches.
5. Mutual information, dependence and the data-processing inequality for a Markov chain.
6. Perplexity, sequence factorisation, and a preview of differential entropy and its different properties.

**Worked examples:** compare the entropies of a fair coin and a biased coin; calculate cross-entropy for two categorical distributions; obtain infinite KL divergence when the model assigns zero mass to an event of positive source probability; convert a mean token loss in nats into perplexity.

**Labs:** [Lab 1 · Entropy, the direction of KL divergence and information](module_27_EN.html#lab1) · [Lab 2 · A tiny held-out frequency model](module_27_EN.html#lab2) · [Lab 3 · Correcting errors in units, support and scoring](module_27_EN.html#lab3)

**Assessment:** derive categorical cross-entropy from independent observations, prove a discrete KL non-negativity statement with its conditions, and interpret perplexity without claiming it measures all aspects of quality. **Visual:** entropy, cross-entropy and both directions of KL divergence for categorical distributions. **Transfer:** compression, classification losses, and language-model objectives. **Pitfall:** describing KL divergence as a symmetric metric. **Reading:** R9 entropy, relative entropy, and mutual information; R6 likelihood-based classification.

### Module 28 Stochastic optimisation and regularisation

**Time:** 12 hours. **Prerequisites:** 19, 23, and 25. **Chinese title:** 随机优化、正则化与训练动态. [Open Module 28](module_28_EN.html)

**Outcomes:** derive a mini-batch gradient estimator; state when it is unbiased; explain batch variance and sampling assumptions; distinguish regularisation methods; diagnose noisy, ill-conditioned, and unstable training.

**Lesson sequence:**

1. Expected risk versus empirical risk, finite dataset objectives, and stochastic gradient estimates.
2. Sampling with/without replacement, batch size, gradient variance, and correlation.
3. Stochastic gradient descent (SGD), learning rate schedules, momentum and Adam.
4. Ridge/lasso geometry, MAP connections, and non-smooth penalties/subgradient conventions.
5. Early stopping, explicit penalties, and when weight decay coincides with a penalty gradient.
6. Conditioning, clipping, validation curves, stochastic stopping, and seed-to-seed variability.

**Worked examples:** derive `E[g_batch] = ∇L` at a fixed parameter using a uniform batch and a mean loss; calculate gradient variance for a small dataset; compare ridge coefficients with unregularised ones; show why Adam-style decoupled weight decay differs from adding an L2 gradient.

**Labs:** [Lab 1 · Exact batches and equal evaluation counts](module_28_EN.html#lab1) · [Lab 2 · Training-only scaling and regularisation](module_28_EN.html#lab2) · [Lab 3 · Learning rates, correlation, weight decay and model selection](module_28_EN.html#lab3)

**Assessment:** identify the source of randomness, derive an unbiased gradient estimate under explicit assumptions, and report training/evaluation variation across seeds. **Visual:** noisy gradient trajectories with adjustable curvature, learning rate and penalty. **Transfer:** neural-network training and reliable optimiser comparisons. **Pitfall:** interpreting lower training loss as proof of better generalisation. **Reading:** R6 optimisation and regression; R10 stochastic gradient descent.

### Module 29 Numerical computation, conditioning, and reliable experiments

**Time:** 12 hours. **Prerequisites:** 14, 18, and 19. **Chinese title:** 数值计算、条件数与可靠实验. [Open Module 29](module_29_EN.html)

**Outcomes:** distinguish conditioning from algorithmic stability; explain rounding/cancellation; implement stable probability calculations; choose a suitable linear solver; report approximation error and reproducibility limits.

**Lesson sequence:**

1. Floating-point representation, rounding, machine epsilon, overflow/underflow, and representable spacing.
2. Absolute/relative error, catastrophic cancellation, stable summation, and safe comparisons.
3. Condition numbers, perturbation sensitivity, forward/backward error, and stable algorithms.
4. Linear solves, QR/SVD, iterative methods, and why normal equations square the two-norm condition number for full-column-rank matrices.
5. Stable sigmoid, softmax, log-sum-exp, log probabilities, and gradient checking away from kinks.
6. Precision versus memory/cost, operation counts, random seeds, tolerance-based regression checks, and reproducible reports.

**Worked examples:** explain the representation error in `0.1 + 0.2`; compare two algebraically equivalent expressions near cancellation; compute softmax stably for logits `[1000, 1001, 1002]`; perturb an ill-conditioned system and distinguish a small residual from small solution error.

**Labs:** [Lab A · Rounding, reduction, and rationalisation](module_29_EN.html#lab1) · [Lab B · Sensitivity, residuals, and solvers](module_29_EN.html#lab2) · [Lab C · Stable loss and a derivative sweep](module_29_EN.html#lab3)

**Assessment:** provide a numerical error diagnosis with a proposed repair, compute and interpret a condition estimate, and justify tolerances from scale and precision. **Visual:** precision and conditioning explorer. **Transfer:** robust scientific code, mixed-precision awareness, and AI serving calculations. **Pitfall:** assuming that a small residual guarantees a small solution error in an ill-conditioned system. **Reading:** R11 and R12 numerical linear algebra documentation; R2 decomposition lectures.

### Module 30 Generalisation, kernels, and mathematical learning theory

**Time:** 12 hours. **Prerequisites:** 12, 24, 26, and 27; 20 for the full SVM duality extension. **Chinese title:** 泛化、核方法与数学学习理论. [Open Module 30](module_30_EN.html)

**Outcomes:** distinguish empirical from population risk; explain why repeated model selection affects evaluation; derive a finite-class uniform bound under assumptions; verify a small positive-semidefinite kernel matrix; connect capacity and regularisation without overclaiming.

**Lesson sequence:**

1. Hypothesis classes, empirical/population risk, and the i.i.d. sampling assumption.
2. A fixed-model bound and a uniform bound for a finite class, using Hoeffding’s inequality and a union bound.
3. Bias–variance decomposition for squared loss with the randomness and target specified.
4. Capacity, VC-dimension intuition, distribution shift, and the limits of introductory bounds for modern networks.
5. Feature maps, kernels, Gram matrices, positive semidefiniteness, and kernel ridge regression.
6. Margins and an introductory SVM formulation, with an optional dual derivation for learners who have completed Module 20.

**Worked examples:** bound risk error for a finite set of candidate classifiers; derive a kernel from a two-dimensional feature map; show that a symmetric matrix need not be a valid kernel matrix; compare training and prediction errors for two polynomial fits.

**Labs:** [Lab A · Selected optimism with known population risk](module_30_EN.html#lab1) · [Lab B · A kernel-ridge solve and frozen comparison](module_30_EN.html#lab2) · [Lab C · Similarity, shift, and interpolation](module_30_EN.html#lab3)

**Assessment:** derive a finite-class risk bound with explicit sample-size, independence, loss-range, and confidence assumptions; prove a feature-map Gram matrix is PSD; explain what the result does and does not predict about a neural network. **Visual:** a finite-class risk bound and tests for positive semidefiniteness of a Gram matrix. **Transfer:** model selection, kernel methods, and critical reading of learning claims. **Pitfall:** treating a loose sufficient bound as an exact practical sample-size requirement. **Reading:** R10 uniform convergence and kernels; R6 support vector machines; R8 model assessment.

## Part H Integrated projects

### Module 31 CS capstone: a verified dependency planner

**Time:** 14 hours. **Prerequisites:** 04, 06, 07, 08, 21, and 24. **Chinese title:** 计算机科学综合项目：可验证的依赖规划器. [Open Module 31](module_31_EN.html)

**Problem:** build a planner that validates task records. For a directed acyclic graph, return a topological order, earliest finish times and a critical path. If the graph contains a cycle, exhibit one. Assume unlimited workers and no transfer delays. Investigate how uncertain durations affect the completion time.

**Required artefacts:** an input and output contract, a labelled graph and task table, runnable Python code, correctness and termination proofs, time and space analysis, exact and simulated completion times, and a report documenting faults and limitations.

**Project stages:**

1. **Specify and model, 2 hours:** use the eight-task example with a diamond dependency and an isolated task. Specify unique IDs, positive finite durations, immediate prerequisites, invalid records and the result for an empty input. Include a separate cyclic case.
2. **Derive and prove, 4 hours:** prove that the order respects every edge. For the immediate predecessors `u` of each task `v`, derive `F(v) = duration(v) + max F(u)`, taking the maximum to be zero when there are no predecessors. Prove the recurrence by induction. Justify the `O(V + E)` graph passes under the stated cost model.
3. **Implement and challenge, 4 hours:** implement cycle detection, topological sorting and critical-path calculations. Test duplicate IDs, missing prerequisites, empty input and corrupted data. Show why the example modular checksum can miss a change.
4. **Quantify and report, 4 hours:** use the four-task diamond to compare independent branch durations with a shared delay. Enumerate both completion-time distributions exactly, simulate each model and report the Monte Carlo error in the estimated mean.

**Exit assessment:** defend the proofs and explain why `E[max(X, Y)]` can exceed `max(E[X], E[Y])`. Distinguish operation counts from random task durations. Demonstrate a cycle witness and show how two different inputs can have the same checksum.

**Rubric:** modelling/contract 20%; correctness and termination arguments 25%; implementation and fault diagnosis 20%; complexity and uncertainty analysis 20%; communication and reproducibility 15%. Recommend 80% overall, with no missing proof or uncertainty explanation. **Visual:** dependency graph with the critical path and completion-time distribution. **Transfer:** build systems, workflow planning, and formal reasoning about a small application.

**Optional extension:** impose a worker limit, give a feasible schedule and explain why the critical-path calculation now gives only a lower bound in general. After Module 20, formulate an optimisation problem with precedence and capacity constraints.

### Module 32 AI capstone: a learning pipeline with mathematical checks

**Time:** 16 hours. **Prerequisites:** 14, 18, 26, 27, 28, 29, and 30. **Chinese title:** 人工智能综合项目：用数学方法检验机器学习流程. [Open Module 32](module_32_EN.html)

**Problem:** implement and explain a binary classifier from data generation to final evaluation. Predict how poorly scaled and nearly dependent features affect the fit, then test your predictions and correct the problems. The project runs on a CPU with synthetic data.

**Dataset specification:** generate 1,000 independent examples with NumPy’s `default_rng` and seed 7. Draw a `1000 × 5` matrix of independent standard normal values with columns `z1, z2, z3, e1, e2`. Use features `(z1, 100z2, z1 + 0.02e1, z3, e2)`. Draw one uniform value per row to generate a Bernoulli label with success probability `sigmoid(1.5z1 − 2z2 + 0.5z3)`. With a separate generator seeded at 11, split the rows into training, validation and test sets of 600, 200 and 200, keeping class proportions as close as integer counts allow. Record the generator, draw order and package versions.

**Project stages:**

1. **Define and inspect, 4 hours:** state the model assumptions. Split the data before fitting transformations, estimate scaling parameters on the training set alone and inspect singular values. Derive the Bernoulli negative log-likelihood and specify the L2 penalty on the slopes.
2. **Derive and implement, 4 hours:** implement logistic regression in NumPy with stable sigmoid and log-loss calculations. Derive the gradient, checking dimensions and dividing the sum of data gradients by the batch size for the mean loss. Verify it numerically and compare fits before and after feature scaling.
3. **Select and diagnose, 4 hours:** select from the fixed grid of learning rates, penalties and PCA configurations using validation mean log loss. Include a constant baseline using the training positive fraction. Diagnose preprocessing leakage, overflow in the loss for extreme logits, a missing gradient factor and misleading accuracy when class prevalence changes.
4. **Evaluate and explain, 4 hours:** freeze the models and evaluation rules before testing. Report mean log loss, accuracy at threshold 0.5, confusion counts, Brier score and calibration in five bins. Explain the limits of the stratified bootstrap intervals and the effects of changing seeds. Trace one prediction and one update.

**Required mathematical appendix:** give the generative model, likelihood, objective and gradient, with array shapes. Explain Hessian curvature, feature scaling and rank. Fit the PCA basis on training data alone and select the number of components using validation data. Distinguish empirical and population risk.

**Exit assessment:** explain how to diagnose a mismatch between analytic and numerical gradients, why preprocessing uses training data alone and how regularisation changes the objective. State what the test results estimate and which sources of uncertainty they omit. Include your own outputs and three diagnostic plots.

**Rubric:** model/assumptions 15%; derivations and gradient verification 25%; numerical implementation 20%; experimental design and evaluation 25%; reproducibility and explanation 15%. Recommend 80% overall, with all leakage and derivative faults correctly diagnosed. **Visual:** pipeline diagram, training curves, calibration plot, and singular-value plot.

**Optional extension:** build a two-layer network or a three-token attention calculation; derive its backward pass and contrast its numerical behaviour with the linear model. Keep this outside the sixteen-hour core.

## Connections to the CS and AI tutorials

The [CS series](../cs/index.html) uses mathematical reasoning to study programs, algorithms and systems. The [AI series](../ai/index.html) draws on calculus, linear algebra and probability from its first module. Use the table to find relevant background and check what you can already do.

| Existing tutorial topic | Mathematics modules | Readiness evidence |
|---|---|---|
| CS computation and contracts | 01–04 | State a predicate and prove a small search invariant |
| CS binary and numeric representation | 01, 08, 29 | Explain arithmetic conventions and rounding limits |
| CS mathematical foundations | 01–05, 21–23 | Read a proof, count a finite sample space, and calculate expectation |
| CS algorithm efficiency and design | 04–07, 24 | Prove correctness, derive operation counts and state the assumptions behind a randomised algorithm |
| CS trees and graphs | 03, 04, 07 | Use induction on a tree and provide a traversal certificate |
| CS architecture and Boolean gates | 02, 08 | Build a truth table and reason about arithmetic representations |
| CS databases | 02, 03 | Explain predicates, relations and equivalence classes, and how a key identifies a record |
| CS language limits and computability | 02, 04, 06, 07 | Use quantified claims, contradiction, growth comparisons, and state machines |
| AI machine learning foundations | 09–13, 16–19, 21–26, 28 | Derive least squares, calculate a gradient, construct a likelihood, and evaluate a split |
| AI neural networks and backpropagation | 09, 10, 16, 18, 19, 28, 29 | Track tensor shapes, propagate derivatives, and diagnose a failed update |
| AI convolutional networks | 09, 10, 18 | Treat filtering as a linear map and derive shared-weight gradients; convolution notation is introduced in the AI lesson |
| AI recurrent networks | 06, 13, 18, 28 | Trace an unrolled graph and relate repeated Jacobian products to a spectral example |
| AI autoencoders and low-rank models | 12–14, 19 | Explain linear reconstruction and rank constraints |
| AI diffusion and physics-informed models | 17, 18, 21–25 | Relate simple differential equations and continuous distributions to derivative-based objectives. Specialised stochastic processes require further study. |
| AI graph networks | 07, 09, 10, 13 | Represent adjacency, aggregate vectors, and interpret graph-derived matrices |
| AI transformers and attention | 09, 10, 18, 27, 29 | Explain dot-product scores, matrix shapes, softmax, gradients, and stable evaluation |
| AI language-model pretraining | 21–29 | Derive sequence likelihood, cross-entropy, and stochastic updates |
| AI post-training objectives | 18–20, 21–28 | Differentiate objectives and reason about probabilities and constraints. Policy gradients require additional study of reinforcement learning. |
| AI inference and serving | 06, 10, 14, 29 | Count matrix operations and explain the trade-offs involved in reducing rank or numerical precision |

### Follow-on subjects

These specialised topics extend the core curriculum. Allow extra study time for them.

| Subject | Foundation required | Specific next topics |
|---|---|---|
| Complex numbers and Fourier methods | 10, 13, 16, 17, 29 | Complex arithmetic, orthogonal frequency bases, discrete Fourier transform, convolution theorem, and aliasing for signals and CNN analysis |
| Markov processes and reinforcement learning | 07, 13, 19, 21–25 | Transition matrices, stationary distributions, Markov decision processes, Bellman equations, discounted returns, and policy-gradient assumptions |
| Stochastic processes for diffusion models | 17, 18, 21–25 | Brownian motion, stochastic differential equations, score functions, and forward/reverse process conditions |
| Measure theory and advanced probability | 03, 04, 15, 17, 21–24 | Sigma algebras, measurable functions, expectation as integration, and conditions for exchanging limits and expectations |
| Advanced statistical learning and causal inference | 20, 24–30 | Rademacher complexity, PAC-Bayes, identifiability of causal effects, interventions, and assumptions for observational inference |
| Numerical PDEs and scientific machine learning | 10–13, 17–20, 29 | Boundary conditions, discretisation consistency/stability/convergence, sparse systems, and differential-equation residual objectives |

## Recurring examples and lab environment

### Examples used across modules

These examples illustrate how one problem can connect different branches of mathematics.

| Example | Early appearance | Later use |
|---|---|---|
| Library catalogue | Functions, predicates, relations, counting, and search invariants | Expected search cost and discrete probability |
| Task dependency graph | Relations, induction, recurrences, and graph traversal | CS capstone with duration uncertainty |
| Synthetic data table | Vectors, rank, least squares and PCA | Gradients, likelihood, inference and the AI capstone |

When comparing results, check the units, scale and data-generation assumptions. Distinguish synthetic examples from measurements of a real system.

### Lab requirements

You need Python, a text editor and a browser. The tested baseline is CPython 3.11.8 on Windows with NumPy 1.26.4 for numerical work. Modules 01–08 use only the Python standard library. Follow the [NumPy primer](numpy_primer_EN.html) before Module 09. The required labs run as standalone CPU scripts without SciPy, Matplotlib, Jupyter or a GPU.

Work through a small example by hand before comparing your result with a library implementation. The [Python primer](python_primer_EN.html) shows how to run the orientation script and interpret errors.

For a reproducible lab report, record the environment, sampling seed if applicable, expected behaviour and a numerical check with a tolerance appropriate to the scale. Run the script, explain its output and test a failure case. Distinguish a violated mathematical assumption from a software error.

### Notation policy

| Object | Convention | Notes |
|---|---|---|
| Scalar | `a`, `x`, or `θ` | Declare units/domain when relevant |
| Vector | bold lowercase, column-vector mathematical convention | Explain NumPy one-dimensional arrays separately |
| Matrix | bold uppercase; `X ∈ R^(n×d)` | Rows are examples and columns are features unless stated |
| Index | Mathematical `i = 1, …, n`; Python `i = 0, …, n−1` | Show translation explicitly at first use |
| Norm | Subscript identifies the norm; default Euclidean for vectors | State matrix norms explicitly |
| Gradient | Column gradient of a scalar function | Jacobian entry is output index then input index |
| Random variable | Uppercase `X`; realised value lowercase `x` | Separate random design matrices from fixed observed ones in context |
| Probability | `P(A)` for events; `p(x)` with PMF/PDF identified | Conditioning domain must be clear |
| Expectation | `E[X]` or `E[g(X)]` | State existence and the probability law |
| Logarithm | `ln` or `log` for natural log; `log₂` for bits | Never silently change the base |
| Loss/objective | State sum versus mean and penalty scaling | Different conventions lead to different gradients |
| Asymptotics | State variable, input model, and worst/average/amortised case | Big O need not be tight |

### Starter English and Chinese terminology

| English | Simplified Chinese |
|---|---|
| Proposition / predicate / quantifier | 命题 / 谓词 / 量词 |
| Set / relation / equivalence class | 集合 / 关系 / 等价类 |
| Induction / invariant | 归纳法 / 不变式 |
| Permutation / combination | 排列 / 组合 |
| Recurrence / asymptotic bound | 递推关系 / 渐近界 |
| Vector space / basis / rank | 向量空间 / 基 / 秩 |
| Null space / column space | 零空间 / 列空间 |
| Orthogonality / projection | 正交性 / 投影 |
| Eigenvalue / singular value | 特征值 / 奇异值 |
| Gradient / Jacobian / Hessian | 梯度 / 雅可比矩阵 / 海森矩阵 |
| Convexity / duality | 凸性 / 对偶性 |
| Random variable / expectation | 随机变量 / 期望 |
| Covariance / conditional independence | 协方差 / 条件独立 |
| Likelihood / posterior | 似然 / 后验 |
| Confidence interval / credible interval | 置信区间 / 可信区间 |
| Entropy / cross-entropy | 熵 / 交叉熵 |
| Conditioning / numerical stability | 条件性 / 数值稳定性 |
| Regularisation / generalisation | 正则化 / 泛化 |

Use the bilingual terms to match the lessons to English documentation and papers. Take particular care with terms that refer to different statistical claims, such as confidence intervals and credible intervals.

## Reading catalogue

The catalogue records sources selected when the syllabus was prepared on 4 October 2026. The reading keys in the module outlines refer to these sources. For specific selections, additional references and questions, follow the guided reading in the lesson. You can study the series without completing the external courses.

| Key | Primary source | Topics |
|---|---|---|
| R1 | [MIT Mathematics for Computer Science](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/) | Discrete definitions, proofs, structures, counting, and probability in 01–08 and 21–24 |
| R2 | [MIT Linear Algebra](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/) | Systems, spaces, projections, eigenvalues, and decompositions in 09–14 |
| R3 | [MIT Single Variable Calculus](https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/) | Derivatives, integration, approximation, and infinite processes in 15–17 |
| R4 | [MIT Multivariable Calculus](https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/) | Partial derivatives, chain rules, and multivariable geometry in 18 |
| R5 | [MIT Probabilistic Systems Analysis and Applied Probability](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/) | Probability, random variables, expectation, limit theorems, and inference in 21–25 |
| R6 | [Mathematics for Machine Learning by Deisenroth, Faisal and Ong](https://mml-book.com/) | Connections among linear algebra, vector calculus, probability, optimisation, regression, PCA, and SVMs |
| R7 | [Convex Optimization by Boyd and Vandenberghe](https://web.stanford.edu/~boyd/cvxbook/) | Convexity, duality, and optimisation in 19–20 |
| R8 | [An Introduction to Statistical Learning](https://www.statlearning.com/) | Regression, resampling, model assessment, and statistical practice in 25–26 and 30 |
| R9 | [Stanford EE376A Information Theory course outline](https://web.stanford.edu/class/ee376a/outline.html) | Entropy, relative entropy, mutual information, and coding foundations in 27 |
| R10 | [Understanding Machine Learning by Shalev-Shwartz and Ben-David](https://www.cambridge.org/core/books/understanding-machine-learning/3059695661405D25673058E43C8BE2A6) | Uniform convergence, model selection, SGD, and kernels in 28 and 30; publisher page with chapter catalogue |
| R11 | [NumPy linear algebra reference](https://numpy.org/doc/stable/reference/routines.linalg.html) | API and shape checks for linear algebra labs, especially 09–14 and 29 |
| R12 | [SciPy linear algebra tutorial](https://docs.scipy.org/doc/scipy/tutorial/linalg.html) | Reference solver behaviour and implementation comparisons in 12 and 29 |

The mathematical content and exercise design should be original. Link to external readings and identify borrowed results; follow each source's reuse terms for any reproduced figure or excerpt. Match the existing tutorial series' Ran Wei attribution and CC BY 4.0 licence for original lesson material.

## Course files and maintenance

### Published files

| File | Role |
|---|---|
| [index.html](index.html) | English course overview with all 32 completed lesson links |
| [index_ZH.html](index_ZH.html) | Matching Simplified Chinese course overview |
| [roadmap.md](roadmap.md) | Short guide to the study routes and module topics |
| [PLAN.md](PLAN.md) | Detailed curriculum, lesson briefs, routes, assessments, capstones, and delivery requirements |
| [plan.json](plan.json) | Machine-readable module titles, hours, prerequisites, routes, outlines, and current status |

Keep `PLAN.md` and `plan.json` aligned with the lesson sources. The builder updates availability from the bilingual modules while preserving the curriculum outlines. The repository’s `tutorial-sources/math/README.md` describes the build workflow.

### Source and publication layout

Each module has one Markdown source per language. The command `node tutorial-sources/math/build.mjs` renders the mathematics, runs the labs and builds the published pages.

```text
tutorial-sources/math/
  README.md                  Authoring and build instructions
  plan/module_NN.json        Full per-module authoring contracts
  src/en/module_NN.md        Complete English module sources
  src/zh/module_NN.md        Chinese sources with matching section identifiers
  src/figures/en/            Original labelled figures
  src/figures/zh/            Translated figures
  assets/widgets.js          Accessible interactive demonstrations and saved reviews
  assets/style.css           Course styles over the established tutorial base
  labs/module_NN/            Standalone executable Python labs
  build.mjs                  Reproducible HTML, executed labs and asset generation
  validate.mjs               Content, links, maths, output and browser checks
  tools/figures*.mjs         Bilingual SVG generators
  artifacts/                 Captured lab outputs, plots and build record
docs/tutorials/math/
  roadmap.md                 Study routes and module topics
  PLAN.md                    Published curriculum specification
  plan.json                  Roadmap metadata
  index.html                 English lesson overview
  index_ZH.html              Chinese lesson overview
  module_NN_EN.html          Completed English lesson
  module_NN_ZH.html          Completed Chinese lesson
  assets/                    Styles, scripts, maths rendering, and figures
  labs/module_NN/            Downloadable copies of validated lab scripts
```

MkDocs publishes `roadmap.md` separately from the course overview in `index.html`. To revise a lesson, edit its source Markdown and metadata, then rebuild the HTML.

Both editions share navigation, study checklists, collapsible solutions and quiz feedback. The course uses KaTeX for mathematics and stores progress in the browser. When maintaining an interactive demonstration, check keyboard access, text descriptions and the worked example available without JavaScript.

## Production roadmap

These milestones record the production sequence. All module groups and both capstones are available. The estimated hours refer to learner study time.

| Milestone | Work | Completion evidence |
|---|---|---|
| 0 Curriculum and editorial baseline | Finalise scope, dependency records, notation, routes, diagnostic, and terminology | Every route satisfies its prerequisites; module counts and hours reconcile |
| 1 First complete bilingual module | Implement source/build structure, Module 00 resources, Python primer, and Module 01 | English and Chinese Module 01, three executed labs, solutions, quiz, and accessible widget |
| 2 Mathematical reasoning | Complete 02–04 | Logic, relation, and proof exit tasks form a coherent prerequisite checkpoint |
| 3 Discrete CS branch | Complete 05–08 | Counts, recurrences, graphs, and modular examples all have valid arguments and small executable checks |
| 4 Linear algebra | Complete 09–14 | Shape conventions consistent; numerical solves/decompositions verified; PCA fits transformations on training data |
| 5 Calculus and optimisation | Complete 15–20 | Assumptions and differentiability conditions stated; gradient checks and convergence/failure examples executed |
| 6 Probability and statistics | Complete 21–26 | Discrete/continuous branches explicit; sampling assumptions and uncertainty interpretations checked |
| 7 Information and learning | Complete 27–30 | Stable objectives, stochastic updates, numerical failures, and introductory learning claims verified |
| 8 Capstones and whole-series review | Complete 31–32 and audit both language routes | Proofs, reproducible scripts, reports, bilingual parity, cross-links, and final site build |

### Per-module authoring checklist

1. Write the complete module contract: outcomes, direct/conditional prerequisites, six lesson sections, exact session activities and minutes, worked examples, lab specifications, exercises, quiz, figure briefs, and reading selections.
2. Draft the English exposition, including derivations and selected full proofs. Check dimensions, signs, domains, normalisation constants, and the difference between a theorem and an intuition.
3. Implement and run the three labs in the chosen environment; capture actual outputs and plots. Include deterministic small checks and meaningful failure variations.
4. Produce original figures and the interactive demonstration; provide keyboard operation, labels, text descriptions, and a worked example that remains usable without scripting.
5. Write all exercises and solutions; check each outcome has at least one written assessment and the exit task directly tests the next prerequisite skill.
6. Review mathematical correctness and teaching order. Audit each named theorem's assumptions and each probabilistic conclusion's sampling model.
7. Translate into Simplified Chinese, preserving identifiers, code, numbers, maths, and semantics; review terminology and layout independently.
8. Build both pages, check local links/anchors and maths rendering, exercise quiz/progress controls, inspect mobile/desktop layouts, and complete the MkDocs build.
9. Check that the published status, navigation and overview agree with the available language editions and downloadable labs.

### Series totals and release checks

Across Modules 01–30, the course contains **180 main sections, 90 labs, 360 required exercises, 60 optional extension exercises and 300 quiz questions**. Each module has at least six worked examples and four original figures in both languages. These counts exclude the refresher and preparation pages. The two capstones add six reference scripts, eight figures in each language, diagnostic plots, project briefs, mathematical appendices and assessment rubrics.

When revising a release, check for prerequisite cycles, missing prerequisites on each route and broken lesson links. Verify that the distributed scripts reproduce the reported lab results. Compare mathematical claims and examples across languages, and check both capstone reports against their assessment criteria.

**All 32 modules are available.** Study times remain estimates. Optional extensions fall outside the core budgets.
