## Project contract and required artefacts {#contract}

Build a dependency planner. For well-formed acyclic inputs it returns a topological order, earliest completion times and a critical path. For a cycle it reports a closed directed walk witnessing the cycle. Malformed records instead cause a validation error. Use eight tasks with a diamond dependency and an isolated task. Assume unlimited parallel workers and no transfer delays. An edge $u\to v$ means that $v$ may start as soon as $u$ and all its other prerequisites have finished. The input lists immediate prerequisites. Tasks without prerequisites are available at time zero.

The fourteen-hour core has four stages: two hours specifying, four proving, four implementing, and four quantifying/reporting. This is a project rather than another fourteen-exercise chapter. Produce these seven artefacts; each should be inspectable independently:

1. A one-page input/output contract, including invalid and empty cases.
2. A labelled graph and a table linking its tasks to input records.
3. Standalone Python implementation and a reproducible command.
4. Written order, termination and finish-time proofs tied to the actual loops.
5. Operation counts and memory analysis with a declared arithmetic model.
6. Exact and simulated finite-duration laws, including a dependence comparison.
7. A short report, fault evidence and the rubric-based self-review.

The reference implementation and its actual outputs below are a complete worked solution. First write your own contract and predict the fixture outputs, then compare the reference. Matching one printed order is insufficient: several topological orders can be correct. Assess every edge, the recurrence, a closed cycle witness, and model assumptions.

## Stage 1 · specify and model · 2 hours {#st1}

Use a list of task dictionaries with exactly `id`, `duration`, and `requires`. IDs are unique ASCII strings matching a leading letter followed by at most 31 letters, digits or underscores. A duration is a positive finite Python int or float; Boolean values are rejected. `requires` is a list of distinct known IDs. Reject unknown prerequisites and duplicate records before graph traversal. A self-dependency is a cycle. Empty input returns an empty order, empty finish map and critical path, with makespan zero.

For this CPU reference, values accepted as finite inputs must pass math.isfinite; an integer too large for that check is rejected explicitly. Integer-only fixture timing is exact Python arithmetic. Floating durations introduce rounding, and completion overflow is a declared error rather than a valid infinity time. Proofs below describe exact real arithmetic; identify this numerical boundary in your report. Validation copies prerequisite lists so later incidental mutation does not change the stored graph during planning.

| Task | Duration | Immediate prerequisites | Intended role |
|---|---:|---|---|
| A | 2 | none | Diamond root |
| B | 3 | A | First branch |
| C | 4 | A | Longer branch |
| D | 2 | B, C | Diamond join |
| E | 1 | D | Downstream preparation |
| F | 2 | E | Downstream work |
| G | 5 | none | Isolated task |
| H | 3 | F | Final task |

The initial ready queue follows record order. Newly ready tasks join the back as their last incoming edge is removed, with siblings considered in record order. If several predecessors tie for latest finish, choose the first in that task's `requires` list. For an overall finish tie choose the first in the computed order. These rules make one result reproducible while allowing other valid topological orders.

::: figure #fig-31-1
The eight-task graph marks one longest path A→C→D→E→F→H; isolated G remains part of the makespan calculation.
:::

::: check
If both branches are ready at time 2, may B and C start together even if another task is running?
:::
::: answer
Yes. G runs until time 5, while B and C start at time 2. A worker limit would require additional scheduling decisions.
:::

**Stage gate:** reconstruct all seven edges from the table, state the empty result, and write the cycle fixture X→Y→Z→X before implementing anything.

## Stage 2 · derive and prove · 4 hours {#st2}

Maintain an indegree count equal to the number of incoming edges from vertices not yet removed. Initialise it from prerequisite lists. Place every zero-indegree vertex in the ready queue. Removing v appends it to the order and decrements each outgoing child's count once. A child enters the queue exactly when that count reaches zero. This is Kahn's algorithm with a simple-graph input contract; allowing duplicate prerequisites silently would change the counting obligation.

When $v$ leaves the queue, all its predecessors have already appeared. Induction on the number of removals gives $\operatorname{pos}(u)<\operatorname{pos}(v)$ for every edge $u\to v$ ending at an emitted vertex. Each vertex enters the queue at most once and each iteration removes a new vertex. The procedure terminates on a finite graph. On a DAG it removes every vertex because [every nonempty finite DAG has a source](module_07_EN.html#s5).

If removal stops early, every remaining vertex has a remaining predecessor. Following such predecessors eventually repeats a vertex in the finite graph, proving a directed cycle exists. A remaining vertex may merely be downstream of that cycle, so returning the entire leftover list is not a cycle witness. The reference performs an iterative colour DFS, keeping an active path and positions. An edge to an active vertex closes the path segment into a genuine directed cycle. Such an edge must occur on a cyclic input. Otherwise each edge would lead to a vertex that finishes its DFS visit before its source finishes. A newly discovered child finishes before the search returns to its parent, and a previously finished child already satisfies this ordering. Strictly decreasing finish times around a cycle are impossible. The returned witness repeats its start at the end and every adjacent pair is checked against the graph.

### Proof obligations and timing recurrence {#proofs}

In a topological order, the earliest start of $v$ is the latest finish of its predecessors, or zero for a source. The branches can overlap. For the fixture the finish times in alphabetical order are $(2,5,6,8,9,11,5,14)$. One valid processing order is A, G, B, C, D, E, F, H. Every valid order gives the same finish times. With $d(v)$ the duration, use the following recurrence and set both empty maxima to zero by convention.

$$F(v)=d(v)+\max_{u\in\operatorname{pred}(v)}F(u),\qquad T=\max_{v\in V}F(v).$$

Prove the recurrence by induction over the order. Base vertices have no prerequisites and can start at zero. For an inductive vertex, no feasible schedule can start it before its latest predecessor finishes. The previously computed predecessor times attain their lower bounds, and unlimited workers allow v to start at their maximum without delaying another task. Therefore the recurrence both lower-bounds and attains the earliest finish. The maximum finish is the earliest overall makespan under this model.

For a critical-path certificate, remember a predecessor achieving each maximum, then follow parents backwards from a vertex achieving the overall maximum. Reverse that list. It is a directed path, and its durations sum to T by repeated substitution of the recurrence. Every feasible schedule must take at least the duration of any dependency path, so this path supplies a makespan lower-bound certificate. Ties may create several valid critical paths; returning one is sufficient. Zero-task input needs its separately defined empty path rather than an argmax of an empty set.

::: figure #fig-31-2
The indegree invariant proves the order; finish-time induction and a longest-path certificate prove the timing result.
:::

**Stage gate:** submit these proofs in your own words and identify which lines of your code initialise, preserve and use each invariant. A statement that "Kahn is standard" does not replace the proof tied to your edge convention.

## Stage 3 · implement and challenge · 4 hours {#st3}

### Reference planner and contract cases {#lab1}

Run the downloaded file with `python lab1_verified_dependency_planner.py` using Python 3.11 or later. The script checks every finish time, the critical path and the empty case. Nine tests cover invalid records or arithmetic overflow. To check the graph logic independently, it tries all $2^9=512$ directed graphs on three labelled vertices, allowing loops. It enumerates all six permutations and all simple paths to check the planner's answers. This small test includes self-loops and cycles with downstream tails. A 2,000-edge cycle checks the iterative search at greater depth. Explain why testing a long acyclic chain alone would never run that search.

{{LAB:lab1}}

### Operation counts and memory {#complexity}

Under unit-cost arithmetic and expected constant-time map operations, building the adjacency lists takes $O(V+E)$ time for $V$ vertices and $E$ edges. On a DAG, Kahn's pass removes $V$ vertices and visits $E$ edges. The finish pass inspects every prerequisite once. Tracing a critical path uses at most $V$ vertices. For a cyclic input the search also takes at most $O(V+E)$ time, including the edge membership checks because each source vertex on the simple cycle occurs once. Storage is $O(V+E)$ for the graph plus $O(V)$ traversal state. The exhaustive test harness is separate from this cost per call to `plan`.

ID parsing, numeric bit lengths, hashing pathological cases and input serialisation are not automatically unit-cost. For bounded IDs and ordinary small durations the model is useful; arbitrary large integer arithmetic requires bit-cost analysis. Canonical checksum sorting is additional work and must not be hidden inside a blanket linear claim. Lab 3 counts removals and inspected edges exactly on chains; it does not mistake one measured runtime for an asymptotic proof.

### Educational checksum and required fault diagnoses {#lab3}

Sort records by ID and sort each prerequisite list before serialising with a fixed key order. Sum the ASCII bytes modulo 257, using the [modular arithmetic from Module 8](module_08_EN.html#s6). Reordering the input records can change the queue order even though this educational checksum stays the same. Verify input validity and the returned scheduling certificates independently.

Lab 3 uses a separate two-task example with no edges. It changes A's duration 1→2, detecting a checksum change, then changes B's duration 2→1, restoring the original checksum despite different records. Both changes are valid durations. This is a concrete collision, not merely an abstract warning. Check input validity and mathematical output certificates independently. With a finite residue range and more possible inputs, collisions must also exist by the pigeonhole principle.

{{LAB:lab3}}

::: figure #fig-31-3
Canonical bytes connect to the modular sum; a compensating change leaves the residue unchanged.
:::

**Stage gate:** give actual evidence for the empty case, a cycle witness and each requested input fault, then explain the checksum collision and the scope of your operation count.

## Stage 4 · quantify and report · 4 hours {#st4}

### Exact and simulated duration models {#lab2}

Use a four-task diamond with edges $A\to B$, $A\to C$, $B\to D$ and $C\to D$. Set $d(A)=d(D)=1$ and let $B,C$ also denote the two random branch durations. Each is 1 or 3 with equal probability. If they are independent, the four pairs are equally likely. Since $T=2+\max(B,C)$, only $(1,1)$ finishes at time 3. Thus $P(T=3)=1/4$ and $P(T=5)=3/4$. We get $\mathbb E[T]=9/2$ and $\operatorname{Var}(T)=(3^2+3\cdot5^2)/4-(9/2)^2=3/4$. Use `Fraction` for exact enumeration.

In the shared-delay model, draw one fair duration and set B=C to it. Their marginal distributions are unchanged, but joint outcomes become (1,1) and (3,3), each one-half. Now T has equal mass at 3 and 5, mean four and variance one. This example demonstrates why dependence must be modelled, without asserting that every possible dependence changes a maximum in the same direction.

Evaluating the recurrence at the two marginal means gives $1+\max(2,2)+1=4$. Under independence the expected makespan is $4.5$. In general $\mathbb E[\max(B,C)]\ge\max(\mathbb E[B],\mathbb E[C])$ for integrable durations, since the maximum dominates each argument. Here the inequality is strict under independence and becomes equality under a shared delay.

Simulate $N=20{,}000$ independent projects per model with seeds 31031 and 31032. The known-law standard error $\sqrt{\operatorname{Var}(T)/N}$ measures the sampling variability of the estimated mean. Since $3\le T\le5$, Hoeffding's inequality gives the per-model 95% radius $2\sqrt{\log(40)/(2N)}\approx0.019206$. The script reports whether each realised interval covers the exact mean. A miss is possible even with a correct simulator. For simultaneous coverage of at least 95%, allocate a failure probability of $0.025$ to each model and replace 40 by 80. The probability statements assume independent replicates within each model. The seeded runs reproduce two particular samples.

{{LAB:lab2}}

::: figure #fig-31-4
Same duration marginals, different completion laws: independent mass .25/.75 versus shared mass .5/.5.
:::

**Stage gate:** report both exact laws, simulated means, sampling units, SE and bound interpretations. Explain why random duration does not change the deterministic graph-pass operation count. If the graph itself changes, that is a different input model.

## Submission appendix and defence {#appendix}

Use a report of roughly 1,200–1,800 words plus code, figures and tables. Include the input schema and fixture, edge direction, real-arithmetic proof boundary, algorithm invariants, one critical-path trace, invalid/cyclic outputs, complexity model, canonical checksum collision, exact joint-law enumeration, Monte Carlo evidence and worker limitation. Record Python version, command, seeds and any changed fixture. If you alter the reference, regenerate outputs instead of copying its numbers.

For oral or written defence, answer: why does the ready count certify predecessors are already removed? Why do leftovers imply some cycle but not that every leftover is on it? Why is max rather than sum used at a join? Which schedule attains the recurrence? Why does a checksum collision invalidate an integrity guarantee? Why are E[max] and max(E) different? What changes with one or two workers?

## Assessment rubric and exit criteria {#rubric}

| Criterion | Weight | Evidence required for full credit |
|---|---:|---|
| Modelling and contract | 20% | Edge direction, unlimited workers, valid/invalid/empty schema and eight-task fixture. |
| Correctness and termination | 25% | Indegree preservation, order proof, actual cycle certificate and finish induction. |
| Implementation and diagnosis | 20% | Runnable outputs, required faults and a demonstrated checksum collision. |
| Complexity and uncertainty | 20% | Relevant O(V+E) passes, exact joint PMFs, simulation error and dependence explanation. |
| Communication and reproducibility | 15% | Mathematical trace, versions, commands, seeds and stated limits. |

Score each criterion from zero to its weight and cite its artefact. Recommended pass is at least 80/100, **with no missing correctness proof or uncertainty explanation**. A high total does not compensate for those missing obligations. The reference is evidence to compare with, not a completed learner submission merely because it executes.

## Saved defence report and optional extension {#assessment}

<div class="free-response" data-free-response data-key="math-series:m31:report">
<label for="q10-response">Defence report: state your invariant, critical-path argument, cycle witness, checksum counterexample and exact-versus-simulated uncertainty conclusion.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="8" placeholder="Link each claim to an artefact and distinguish model limits from implementation faults."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I supplied both required proofs and the joint-duration uncertainty explanation.</label>
</div>

::: answer
A complete defence links the remaining-predecessor indegree invariant to every output edge, gives a closed real cycle, proves earliest finishes by induction and unlimited-worker attainability, and traces the path summing to 14. The modular collision proves matching checksums insufficient. Exact independent/shared laws give means 4.5/4, while simulation SE measures mean-estimation error. Finite workers require additional scheduling constraints.
:::

The optional extension adds a worker limit and a feasible scheduling policy, then explains why the previous critical-path recurrence remains a lower bound but no longer determines the whole schedule. Three independent two-unit tasks finish at time two with unlimited workers, six with one worker, and four with two. After Module 20, formulate precedence and capacity constraints; label heuristic output separately from any claim of optimality. This extension is outside the fourteen-hour core.

## Reading and next step {#reading}

Review [induction](module_04_EN.html), [complexity](module_06_EN.html), [graphs](module_07_EN.html), [modular arithmetic](module_08_EN.html), [probability](module_21_EN.html) and [Monte Carlo bounds](module_24_EN.html). Return to the [course overview](index.html) or see the [AI project](module_32_EN.html).
