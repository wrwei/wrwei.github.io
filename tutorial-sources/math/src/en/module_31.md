## Project contract and required artefacts {#contract}

Build a dependency planner. Each task needs one worker for its full duration. Assume unlimited workers and no transfer delays. An edge $u\to v$ means that $u$ is an immediate prerequisite of $v$. A task can start as soon as all its prerequisites have finished. Tasks without prerequisites can start at time zero.

Reject malformed records before traversing the graph. For a valid directed acyclic graph (DAG), return a topological order, each task’s earliest finish time, a critical path and the minimum makespan, subject to the numerical limits in Stage 1. For a graph with a cycle, report one directed cycle. Its list of vertices must follow at least one edge and repeat the first vertex at the end, with no other repetition. A self-loop qualifies. Use eight tasks for the main example, including a diamond dependency and an isolated task.

The 14-hour project takes the place of the usual exercises. Allow two hours to specify the model, four to prove the main results, four to implement and test the planner and four to quantify uncertainty and report your findings. Submit seven artefacts that a reviewer can check independently.

1. A one-page description of the inputs and outputs, including invalid and empty cases.
2. A labelled graph and a table linking its tasks to input records.
3. A standalone Python implementation and the command to run it.
4. Proofs of ordering, termination and earliest finish times, with references to the relevant loops.
5. Operation counts and memory analysis with a declared arithmetic model.
6. Exact and simulated distributions of completion times under two assumptions about dependence.
7. A short report, evidence from fault tests and a self-assessment using the rubric.

Write your own specification and predict the results for the example before inspecting the reference solution. Several topological orders can be valid. Check each edge, the timing recurrence and the assumptions behind it. For cyclic inputs, verify that every step of the reported cycle follows an edge in the graph.

## Stage 1 · specify and model · 2 hours {#st1}

Supply a list of task dictionaries with exactly three keys, `id`, `duration` and `requires`. Each ID must be unique and begin with an ASCII letter followed by at most 31 ASCII letters, digits or underscores. A duration must be a positive Python `int` or `float` for which `math.isfinite` returns true. Boolean values are invalid. The `requires` list must contain distinct IDs defined anywhere in the input, including in later records. Reject duplicate IDs and unknown prerequisites before traversing the graph. A self-dependency counts as a cycle. For empty input, return an empty order, an empty map of finish times, an empty critical path and a makespan of zero.

The proofs assume exact real arithmetic. The reference rejects integers too large for `math.isfinite` to check. With accepted integer durations, Python computes finish times exactly. For floating-point inputs, treat computed times and the resulting path as approximations. The planner reports an arithmetic error if a sum overflows or if `finish[v] <= start`. A positive duration must advance time.

For example, let A last `2**53 + 1` units and B follow A for `0.5` units. In [mixed arithmetic](https://docs.python.org/3.12/library/stdtypes.html#numeric-types-int-float-complex), the integer is converted to a float. With [53 bits of precision](https://docs.python.org/3.12/tutorial/floatingpoint.html), the adjacent representable numbers here are $2^{53}$ and $2^{53}+2$. A’s finish is halfway between them. Rounding ties to an even last bit selects $2^{53}$. Adding half a unit still gives $2^{53}$. Without the check, B would appear to finish **before** A. The check catches this case but cannot detect every rounding error, such as a change in which branch wins a close comparison.

During validation the planner copies each prerequisite list. Later changes to the original lists do not alter the stored graph.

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

Initially, put all ready tasks in the queue in input order. As you remove a task’s outgoing edges, visit its children in input order. Append each child to the queue as soon as it loses its last incoming edge. If several predecessors tie for the latest finish, choose the first in the task’s `requires` list. If several tasks tie for the overall latest finish, choose the first in the computed order. These rules make the result reproducible even when several orders are valid.

::: figure #fig-31-1
The longest path runs from A through C, D, E and F to H. The isolated task G also contributes a finish time to the calculation of the makespan.
:::

::: check
If both branches are ready at time 2, may B and C start together even if another task is running?
:::
::: answer
Yes. G runs until time 5, while B and C start at time 2. A worker limit would require additional scheduling decisions.
:::

**Before moving on**, reconstruct the seven edges from the table, state the result for an empty input and write the records for the cycle X → Y → Z → X.

## Stage 2 · derive and prove · 4 hours {#st2}

Use Kahn’s algorithm. At the start of each queue iteration, the indegree of each remaining vertex counts the incoming edges from vertices still in the graph. Initialise the counts from the prerequisite lists and put all vertices with zero indegree in the queue. When you remove $v$ from the queue, append it to the order and decrement the count of each child once. A child enters the queue exactly when its count reaches zero. Each edge contributes one to the initial count and causes one decrement if its source is removed. On a cyclic input, the vertices on a cycle remain, so their outgoing edges cause no decrements. Our contract excludes duplicate prerequisites so that a prerequisite pair represents exactly one edge.

When $v$ leaves the queue, all its predecessors have already appeared. By induction on the number of removals, every edge $u\to v$ ending at an emitted vertex satisfies $\operatorname{pos}(u)<\operatorname{pos}(v)$. Each vertex enters the queue at most once and each iteration removes a new vertex. The procedure terminates on a finite graph. On a DAG it removes every vertex because [every nonempty finite DAG has a source](module_07_EN.html#s5).

If removal stops early, every remaining vertex has a predecessor among the remaining vertices. Following predecessors must eventually revisit a vertex because the graph is finite. This proves that a directed cycle exists. Some remaining vertices may simply lie downstream of that cycle, so the list of remaining vertices alone does not identify it.

The reference finds a cycle with an iterative depth-first search (DFS). It records which vertices are active and where they appear on the current path. An edge to an active vertex closes a segment of that path into a directed cycle. To see why the search must find such an edge, suppose it never does. Every edge then leads to a vertex whose DFS visit ends before the visit to its source ends. A newly discovered child finishes before the search returns to its parent, and a previously finished child already satisfies this ordering. DFS finish times cannot decrease strictly around a cycle. The script checks that the witness uses at least one edge, starts and ends at the same vertex, repeats no other vertex and follows the direction of every edge.

### Proof obligations and timing recurrence {#proofs}

Process tasks in topological order to calculate their start times. A task starts when the last of its prerequisites finishes, or at zero if it has none. The example gives finish times $(2,5,6,8,9,11,5,14)$ for A through H respectively. One valid processing order is A, G, B, C, D, E, F, H. Processing G before B does not mean B must wait for G. The finish times are the same for every valid order. Write $d(v)$ for the duration of $v$, $F(v)$ for its earliest finish and $T$ for the makespan of this schedule. Take each maximum over an empty set to be zero in the following recurrence.

$$F(v)=d(v)+\max_{u\in\operatorname{pred}(v)}F(u),\qquad T=\max_{v\in V}F(v).$$

Prove the recurrence by induction over the order. Each source can start at zero. For a task $v$ with predecessors, assume that the computed finish times for earlier tasks are the earliest possible and can all be attained together. Every feasible schedule must wait for each predecessor to finish before starting $v$. Unlimited workers let us start $v$ at the latest of these predecessor finish times without delaying any other task. The recurrence therefore gives an attainable lower bound on the finish time. Taking the maximum over all tasks gives the minimum possible makespan.

To certify the critical path, record a predecessor attaining each nonempty maximum. Start at a task with $F(v)=T$, follow the recorded predecessors backwards to a source and reverse the list. Repeated substitution in the recurrence shows that the durations along this path sum to $T$. Any feasible schedule must take at least that long, since these tasks must run in sequence. If several paths tie, return one. For empty input, return the empty path directly because there is no maximising vertex.

::: figure #fig-31-2
The indegree invariant proves the order; finish-time induction and a longest-path certificate prove the timing result.
:::

**Before moving on**, write the proofs in your own words. Identify the lines of code that initialise, preserve and use each invariant, and explain how your edge convention determines the indegree counts.

## Stage 3 · implement and challenge · 4 hours {#st3}

### Reference planner and contract cases {#lab1}

Use Python 3.11 or later for all three scripts. Run `python lab1_verified_dependency_planner.py` in the download folder. Leave assertions enabled. The scripts stop if you use `-O` or `-OO`, since optimisation [removes assertions](https://docs.python.org/3.12/reference/simple_stmts.html#the-assert-statement).

Check every finish time, the critical path, ties and the empty case. The script reports eleven fault tests. Eight reject invalid records, one catches overflow and two detect a computed finish equal to or earlier than the start. It catches `CycleError` before `ValueError` because the former is a subclass of the latter. A cycle diagnosis for an invalid record would fail the test. When calling the planner, handle these exceptions in the same order.

There are $2^9=512$ directed graphs on three labelled vertices if self-loops are allowed. For each graph, the script calls `plan` once and independently considers all six vertex permutations to find the valid orders. On the 25 acyclic graphs it enumerates simple paths to check the finish times and critical path. On the other 487 graphs it checks the reported cycle. A separate 2,000-edge cycle tests the iterative search at greater depth. Explain why even a long acyclic chain would never trigger that search.

{{LAB:lab1}}

### Operation counts and memory {#complexity}

Assume unit-cost arithmetic and expected constant-time map operations. For $V$ vertices and $E$ edges, building the adjacency lists takes $O(V+E)$ time. On a DAG, Kahn's pass removes $V$ vertices and visits $E$ edges. The finish pass inspects every prerequisite once. Tracing a critical path uses at most $V$ vertices. For a cyclic input the search also takes at most $O(V+E)$ time, including the edge membership checks because each source vertex on the simple cycle occurs once. Storage is $O(V+E)$ for the graph plus $O(V)$ traversal state. The exhaustive test harness is separate from this cost per call to `plan`.

The cost of parsing IDs, performing arithmetic on large integers, hashing keys and serialising input depends on the representation. The unit-cost model is useful for bounded IDs and small durations. For large integers, consider how many bits each operation processes. Account separately for sorting records and prerequisites when computing the checksum. Lab 3 counts removals and edge inspections on chains of three different lengths. Explain the counts from the loops themselves.

### Educational checksum and required fault diagnoses {#lab3}

Sort records by ID and sort each prerequisite list. Serialise the records as compact JSON with sorted keys, then sum the ASCII bytes modulo 257 using the [modular arithmetic from Module 08](module_08_EN.html#s6). Reordering the input records can change the queue order while leaving this checksum unchanged. Check the input and the scheduling certificates independently.

Lab 3 uses two tasks with no edges. Increasing A’s duration from 1 to 2 changes the checksum from 132 to 133. Then decreasing B’s duration from 2 to 1 restores the checksum to 132 even though both records now differ from the originals. This is a collision. More generally, the pigeonhole principle guarantees a collision among any 258 distinct inputs because there are only 257 possible residues.

Run `python lab3_checksum_counts_and_worker_limits.py`. Its final example is part of the required discussion. Three independent tasks are ready at zero and each needs one worker for two uninterrupted time units. For $n$ such tasks and $w$ workers, with $n,w$ positive integers, some worker must take at least $\lceil n/w\rceil$ tasks. Run $w$ tasks per round until only a partial round remains, if any. This attains the bound, so the minimum makespan is $2\lceil n/w\rceil$. With three tasks it is 2 for unlimited workers, 6 for one worker and 4 for two. The critical path still takes only 2. Explain why the unlimited-worker proof no longer guarantees an attainable schedule.

{{LAB:lab3}}

::: figure #fig-31-3
The checksum sums the bytes of the sorted records modulo 257. Two changes that cancel in the sum leave the checksum unchanged.
:::

**Before moving on**, show the output for the empty case, a cycle witness and the results of the invalid-input tests. Explain the checksum collision and state which operations your complexity analysis covers.

## Stage 4 · quantify and report · 4 hours {#st4}

### Exact and simulated duration models {#lab2}

Use a four-task diamond with edges $A\to B$, $A\to C$, $B\to D$ and $C\to D$. Set $d(A)=d(D)=1$ and let $B,C$ also denote the two random branch durations. Each is 1 or 3 with equal probability. If they are independent, the four pairs are equally likely. Since $T=2+\max(B,C)$, only $(1,1)$ finishes at time 3. Thus $P(T=3)=1/4$ and $P(T=5)=3/4$. We get $\mathbb E[T]=9/2$ and $\operatorname{Var}(T)=(3^2+3\cdot5^2)/4-(9/2)^2=3/4$. Use `Fraction` for exact enumeration.

In the shared-delay model, draw one duration, 1 or 3 with equal probability, and assign it to both $B$ and $C$. Each branch has the same marginal distribution as before. The only possible pairs are now $(1,1)$ and $(3,3)$, each with probability $1/2$. The makespan $T$ is 3 or 5 with equal probability, so its mean is 4 and its variance is 1. The dependence between branches changes the distribution of the maximum. Other dependence structures need not change the mean in the same direction.

Evaluating the recurrence at the two marginal means gives $1+\max(2,2)+1=4$. Under independence the expected makespan is $4.5$. In general $\mathbb E[\max(B,C)]\ge\max(\mathbb E[B],\mathbb E[C])$ for integrable durations, since the maximum dominates each argument. Here the inequality is strict under independence and becomes equality under a shared delay.

Run `python lab2_exact_and_simulated_durations.py`. To also save the exact probability mass functions (PMFs) as a plot, add `--output completion-pmf.svg`. The script simulates $N=20{,}000$ independent projects per model, using seed 31031 for independent branches and 31032 for the shared delay. A fixed seed reproduces one sample for a given implementation. The sampling unit is a whole project. Its branches can still share a delay.

Divide the number of projects finishing at each time by $N$ to get the empirical PMF. For independent branches, 5,143 projects finish at time 3 and 14,857 at time 5 in this run. The mean is $3(0.25715)+5(0.74285)=4.4857$. Its signed error is $4.4857-4.5=-0.0143$. Compare the two models.

| Model | Empirical $P(T=3)$ | Empirical $P(T=5)$ | Sample mean | Signed error | Standard error |
|---|---:|---:|---:|---:|---:|
| Independent | 0.25715 | 0.74285 | 4.4857 | −0.0143 | 0.006124 |
| Shared delay | 0.50525 | 0.49475 | 3.9895 | −0.0105 | 0.007071 |

The standard error (SE) of the sample mean is $\sqrt{\operatorname{Var}(T)/N}$. It measures the spread of sample means across repeated simulations. Here we can use the exact variance for the SE and the exact mean for the error of this particular run.

Since $3\le T\le5$, [Hoeffding’s inequality](module_24_EN.html#s5) gives a radius of $2\sqrt{\log(40)/(2N)}\approx0.019206$ around each sample mean for coverage of at least 95% per model. The script checks whether each interval contains the exact mean. Even a correct simulator can produce an interval that misses. For at least 95% simultaneous coverage, assign a failure probability bound of $0.025$ to each model and replace 40 by 80 in the formula. The radius is then about 0.020933. By the union bound the total probability of a miss is at most $0.025+0.025=0.05$. The two Hoeffding bounds assume independent project replicates within each model. The union bound does not require independence between the two coverage events.

{{LAB:lab2}}

::: figure #fig-31-4
At times 3 and 5 the completion probabilities are 0.25 and 0.75 for independent branches, and 0.5 and 0.5 for a shared delay.
:::

**Before moving on**, report both exact and empirical distributions, sample means and signed errors. Identify the sampling unit and interpret each standard error and probability bound. Explain why changing durations on a fixed DAG leaves the number of removals and edge inspections in Kahn’s pass unchanged.

## Submission appendix and defence {#appendix}

Write a report of roughly 1,200–1,800 words in English or the equivalent in Chinese, plus code, figures and tables. Include the input rules, the eight-task example and the direction of each edge. Explain the arithmetic assumptions, invariants and operation counts. Trace a critical path and show the results for malformed and cyclic inputs. Document the checksum collision, the exact joint distributions, the Monte Carlo results and the consequences of limiting workers. Record the Python version, commands, seeds and any changes to the example. Run your own version to obtain the results you report.

For an oral or written defence, explain why zero indegree certifies that every predecessor has been removed. Why must the remaining graph contain a cycle if the queue empties early? Can some remaining vertices lie outside that cycle? Why does a join use a maximum, and what schedule attains it? What does the checksum collision demonstrate? When can $\mathbb E[\max(B,C)]$ exceed $\max(\mathbb E[B],\mathbb E[C])$? What changes with one or two workers?

## Assessment rubric and exit criteria {#rubric}

| Criterion | Weight | Evidence required for full credit |
|---|---:|---|
| Modelling and contract | 20% | Edge direction, unlimited workers, valid and invalid inputs, the empty case and the eight-task example. |
| Correctness and termination | 25% | The indegree invariant, proofs of ordering and termination, a cycle witness and an induction proof for finish times. |
| Implementation and diagnosis | 20% | Runnable code, output from the fault tests and a demonstrated checksum collision. |
| Complexity and uncertainty | 20% | Justify the $O(V+E)$ graph passes. Give the exact joint probabilities and both exact and empirical completion distributions. Explain simulation error and the effect of dependence. |
| Communication and reproducibility | 15% | Mathematical trace, versions, commands, seeds and stated limits. |

Score each criterion up to its stated weight and cite the supporting artefact. The recommended target is 80/100 overall. Regardless of the total, **the correctness proofs and the uncertainty explanation are both mandatory**. Use the reference implementation to check your own submission.

## Saved defence report and optional extension {#assessment}

<div class="free-response" data-free-response data-key="math-series:m31:report">
<label for="q10-response">Defence report: state your invariant, critical-path argument, cycle witness, checksum counterexample and exact-versus-simulated uncertainty conclusion.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="8" placeholder="Link each claim to an artefact and distinguish model limits from implementation faults."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I proved ordering, termination and earliest finish times, justified the critical path and explained how dependence affects uncertainty.</label>
</div>

::: answer
The remaining indegree counts prerequisites still present. Removing only vertices with zero indegree respects every edge, and each removal reduces the number left. A source remains available in every nonempty DAG. In the cyclic case, X → Y → Z → X would require X to precede itself. For a DAG, each computed finish is a lower bound since the task must wait for every predecessor. Unlimited workers let us attain these bounds together by starting each task as soon as it is ready. A → C → D → E → F → H takes $2+4+2+1+2+3=14$ time units, equalling the largest finish. In Lab 3, changing the durations from (1, 2) to (2, 1) leaves the checksum at 132.

In the four-task diamond the marginal means predict 4 if substituted into the recurrence. With independent branches, either branch can be longer, so taking the maximum before averaging gives 4.5. With a shared delay the durations coincide and the mean is 4. At times 3 and 5, the empirical probabilities are (0.25715, 0.74285) for independent branches and (0.50525, 0.49475) for a shared delay. The simulated means 4.4857 and 3.9895 have signed errors −0.0143 and −0.0105. The SEs 0.006124 and 0.007071 describe variability across runs. In both models Kahn’s pass removes four vertices and inspects four edges because only the durations change.
:::

The worker example in Lab 3 is part of the report. For an optional extension beyond the fourteen-hour core, impose a worker limit on the eight-task graph and construct a feasible schedule. Explain why the critical path still gives a lower bound but may no longer determine the makespan. After Module 20, formulate the precedence and capacity constraints. If you use a heuristic, state what evidence you have for any claim of optimality.

## Reading and next step {#reading}

Review [induction](module_04_EN.html), [complexity](module_06_EN.html), [graphs](module_07_EN.html), [modular arithmetic](module_08_EN.html), [probability](module_21_EN.html) and [Monte Carlo bounds](module_24_EN.html). Return to the [course overview](index.html) or see the [AI project](module_32_EN.html).
