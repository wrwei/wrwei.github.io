# Isabelle exercises

[Formal Methods with Isabelle](../index.html) · [Project guide](index.md) · [Quick reference](reference.md) · [Download examples](../../isabelle/examples/isabelle-tutorial.zip) · [简体中文](zh/exercises.md){ hreflang=zh-CN }

Try each exercise before opening its answer. The download contains two theories. `Exercise_Answers.thy` imports `Isabelle_Tutorial.thy`, so the tutorial's definitions and theorems are available throughout the answers. Exercise 6 is already in the tutorial. The other seven solutions are in the answers file.

**Set up a practice copy**

1. Unpack the ZIP and keep the original directory intact. Copy the whole directory for practice so that the two theory files stay together.
2. In [Isabelle/jEdit](index.md#start-isabelle-and-open-a-theory), close any original theories you have open. Open `Exercise_Answers.thy` in the practice directory. Keep the header through `begin` and the final `end`. Clear just the material between them.
3. Write your solutions before `end`. You can try the exercises in any order. Define each name once. To try a different proof, replace the proof of the existing lemma. For Exercise 6, read the imported declarations without repeating them.

Use the [proof methods](reference.md#proof-methods) as a reminder. If you get an error, inspect the first failing command before changing later lines.

## Exercise 1 Change the angle limit

Define `angle_ok_60` to accept integer angles from 0 to 60 degrees, including both endpoints. Prove that every accepted angle is at most 60. Predict what happens at 60 and 90, then evaluate both cases.

<details markdown="1"><summary>Show the definition and proof</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
definition angle_ok_60 :: "int ⇒ bool" where
  "angle_ok_60 a ⟷ 0 ≤ a ∧ a ≤ 60"

lemma sixty_degree_guard_sound:
  "angle_ok_60 a ⟹ a ≤ 60"
  by (simp add: angle_ok_60_def)
```

After the definition, try `value "angle_ok_60 60"` and `value "angle_ok_60 90"` on separate lines. The first returns `True` because the upper bound is inclusive. The second returns `False` because 90 exceeds the new limit.

Unfolding `angle_ok_60_def` gives `0 ≤ a ∧ a ≤ 60`. The lemma needs only the second part. A predicate that also accepted negative angles could pass this proof. To check both bounds, strengthen the conclusion to `0 ≤ a ∧ a ≤ 60` and try `value "angle_ok_60 (-1)"` as a boundary test. Expect `False`.

</details>

## Exercise 2 Extract a guard condition

Prove that if `may_open s target` holds, the lid is unlatched in the starting state `s`. Use the [guard definition](index.md#define-state-and-an-operation-contract) without adding a separate assumption about the target.

<details markdown="1"><summary>Show the proof</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma admitted_open_starts_unlatched:
  "may_open s target ⟹ ¬ lid_latched s"
  by (simp add: may_open_def)
```

Unfold `may_open_def`. The premise is a conjunction, and `¬ lid_latched s` is one of its parts. This proves a necessary condition. An unlatched lid alone still leaves the current angle, support and target angle to check.

</details>

## Exercise 3 Require a stationary object

Use a Boolean parameter `moving` to say whether the object is moving. Define `stationary_open` to require both `may_open s target` and a stationary object. Prove that the new guard implies `¬ moving`. Then use `opening_preserves_invariant` to prove that the update preserves the lid invariant under this guard.

<details markdown="1"><summary>Show the definition and both proofs</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
definition stationary_open :: "lid_state ⇒ int ⇒ bool ⇒ bool" where
  "stationary_open s target moving ⟷ may_open s target ∧ ¬ moving"

lemma stationary_guard_requires_stop:
  "stationary_open s target moving ⟹ ¬ moving"
  by (simp add: stationary_open_def)

lemma stationary_open_preserves_invariant:
  "stationary_open s target moving ⟹ lid_invariant (set_lid_angle s target)"
  using opening_preserves_invariant
  by (auto simp: stationary_open_def)
```

Each proof uses a different part of the conjunction. The second part gives `¬ moving` directly. The first gives `may_open s target`, exactly the premise of `opening_preserves_invariant`. Strengthening the guard leaves the update unchanged, so the old theorem still applies.

Here `moving` is an observation supplied to the guard. The proofs say nothing about how it was measured or whether the object stays still while the lid opens.

</details>

## Exercise 4 Withhold permission unless supported { #exercise-4-withhold-unresolved-evidence }

For the datatype `check_result`, prove that any result other than `Supported` withholds permission. Reuse `permission_requires_support` so you do not have to split the proof into cases again.

<details markdown="1"><summary>Show the proof</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma non_supported_withholds:
  "result ≠ Supported ⟹ ¬ permitted result"
  by (simp add: permission_requires_support)
```

The equivalence `permission_requires_support` lets `simp` rewrite `permitted result` as `result = Supported`. The premise rules out exactly that equality. Both `Unsupported` and `Unknown` therefore withhold permission. Here `Unknown` means the evidence is unresolved. It does not establish that the requirement is false.

</details>

## Exercise 5 Find a missing guard condition

Predict what happens if `may_open` stops checking the target angle. Start with `demo_lid` and use 120 as the target. Which parts of the guard still hold? Does the updated state satisfy the invariant? Explain what this means for the preservation proof.

To try the change, edit only the practice copy of `Isabelle_Tutorial.thy`. Remove the entire final `∧ angle_ok target` from `may_open`, including the conjunction sign. Find the existing `value "may_open demo_lid 120"` just before the first preservation lemma. Compare its result before and after the edit. Then restore the original guard before continuing.

<details markdown="1"><summary>Show the concrete counterexample</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma unguarded_counterexample:
  "lid_invariant demo_lid ∧ ¬ lid_latched demo_lid ∧ lid_supported demo_lid ∧
    ¬ lid_invariant (set_lid_angle demo_lid 120)"
  by (simp add: demo_lid_def lid_invariant_def angle_ok_def set_lid_angle_def)
```

The angle starts at 0, the lid is unlatched and the container has support. Removing the target check changes the guard's result from `False` to `True`. The update writes 120 into the angle field. The upper bound `120 ≤ 90` is false, so the invariant fails.

This counterexample disproves both `opening_preserves_invariant` and `admitted_target_is_in_range` for the weakened guard. Trying a stronger proof method cannot make those statements true. The lemma above uses only the remaining starting conditions and the update, so it works with the original tutorial unchanged.

</details>

## Exercise 6 Find an invalid translation

Read `bad_lower` in [the tutorial's translation example](index.md#prove-that-a-translation-preserves-meaning). It swaps the angle and limit. For a source angle of 120 and a limit of 90, evaluate `source_ok` on the source and `checker_accepts` on the translated record. How can a checker apply its rule correctly yet admit an invalid source?

<details markdown="1"><summary>Show the faulty mapping and counterexample</summary>

Both declarations below are already in `Isabelle_Tutorial.thy`. To practise the proof, copy only the lemma into your practice answers file and give it a fresh name.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
definition bad_lower :: "source_lid ⇒ checker_lid" where
  "bad_lower m = ⦇checker_angle = source_limit m, checker_limit = source_angle m⦈"

lemma swapped_fields_can_admit_invalid_source:
  "¬ source_ok ⦇source_angle = 120, source_limit = 90⦈ ∧
    checker_accepts (bad_lower ⦇source_angle = 120, source_limit = 90⦈)"
  by (simp add: source_ok_def checker_accepts_def bad_lower_def)
```

For the source, `0 ≤ 120 ∧ 120 ≤ 90` is false. The checker receives angle 90 and limit 120, so `0 ≤ 90 ∧ 90 ≤ 120` is true. The checker correctly tests the numbers it receives. The translation took those numbers from the wrong fields.

The theorem `lower_preserves_satisfaction` relates the source predicate to the specific mapping `lower`. This one example rules out the same equivalence for `bad_lower`.

</details>

## Exercise 7 Use a preservation theorem

Prove the soundness direction for the correct translation. If the checker accepts `lower m`, then `source_ok m` holds. Use the equivalence already proved in the tutorial.

<details markdown="1"><summary>Show the proof</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma translated_acceptance_is_source_valid:
  "checker_accepts (lower m) ⟹ source_ok m"
  by (simp add: lower_preserves_satisfaction)
```

The theorem rewrites the premise `checker_accepts (lower m)` to `source_ok m`, which is the goal. This direction rules out the false acceptance in Exercise 6. The converse would rule out rejecting a valid source. The tutorial proves both directions, but this lemma asks for only the first.

</details>

## Exercise 8 Practise induction

Prove by induction that reversing a list preserves `step_count`. In the inductive step, use `step_count_append` to count the two parts of the reversed list.

<details markdown="1"><summary>Show the proof</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma step_count_reverse:
  "step_count (rev xs) = step_count xs"
  by (induction xs) (simp_all add: step_count_append)
```

For the empty list, both sides simplify to 0. For `x # xs`, reversing moves the first element to the end, giving `rev xs @ [x]`.

1. Apply `step_count_append` to get `step_count (rev xs) + step_count [x]`.
2. The induction hypothesis replaces `step_count (rev xs)` with `step_count xs`. The singleton `[x]` contributes 1.
3. The result `step_count xs + 1` equals `Suc (step_count xs)`, exactly what the definition gives for `step_count (x # xs)`.

</details>

## Check all answers

To check your work, restore the original guard from Exercise 5 if necessary and save the practice files. To check **all supplied answers**, use the untouched directory from the ZIP. In either case, open a terminal in the chosen directory containing `ROOT`. Replace `/path/to/isabelle` with the path to your Isabelle command.

```bash
/path/to/isabelle build -D .
```

The `Isabelle_Web_Tutorial` session checks both theories in that directory. The build checks what you saved. It cannot detect a missing exercise. A statement admitted with `sorry` still needs a proof, even if the build succeeds.

[Supplied proof-check record for Isabelle2025-2](../../isabelle/examples/proof-status.json) · [Return to the guide](index.md#check-the-complete-example-session)

## Trace lab · What happened between the first and last readings? { #trace-lab }

Start with an unlatched, supported lid at 0°. Request 60°, 120°, 30° and 30° in order. An observer sees only the angles. Can they tell which request was rejected? Can a proof about one update tell us that **every** reading in a run lies in range?

This optional lab uses the guard from the guide and the list induction from Exercise 8. Allow about 30 minutes. [Download the trace lab](../../isabelle/lid-traces.zip) and extract it into its own folder. In Isabelle2026, close any other copy of `Isabelle_Tutorial.thy` before opening `Lid_Traces.thy`. The ZIP includes both files. You can check the `Lid_Trace_Lab` session from that folder with `isabelle build -D .`.

### 1. Decide what a rejection does { #trace-step }

`may_open` returns a Boolean. A caller still has to decide what to do when the result is `False`. We keep the old state and continue processing later requests. Stopping at the first rejection would give a different trace.

<!-- checked: Lid_Traces.thy -->

```isabelle
definition request_angle :: "lid_state ⇒ int ⇒ lid_state" where
  "request_angle s t = (if may_open s t then set_lid_angle s t else s)"
```

The original preservation lemma covers an **accepted** request. For a rejected one the state is unchanged, so we need the invariant at the start. Watch how the following proof brings those two facts together.

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma request_preserves:
  assumes "lid_invariant s"
  shows "lid_invariant (request_angle s t)"
  using assms opening_preserves_invariant
  by (auto simp: request_angle_def)
```

### 2. Predict the whole trace { #trace-run }

For an empty request list, we record the starting state once. For a non-empty list, record that state, deal with the first request `t`, then pass the resulting state to the remaining requests `ts`.

<!-- checked: Lid_Traces.thy -->

```isabelle
fun lid_trace :: "lid_state ⇒ int list ⇒ lid_state list" where
  "lid_trace s [] = [s]" |
  "lid_trace s (t # ts) = s # lid_trace (request_angle s t) ts"
```

Write your prediction before evaluating the next line. In the [guard explorer](index.md#explore-a-concrete-guard), reset once, change only the target, and submit each request. Compare the four rows with the five angles from `map lid_angle`.

<!-- checked: Lid_Traces.thy -->

```isabelle
value "map lid_angle (lid_trace demo_lid [60, 120, 30, 30])"
```

<details markdown="1"><summary>Compare the decisions with the readings</summary>

| Start | Target | Guard | End |
|---:|---:|:---:|---:|
| 0 | 60 | `True` | 60 |
| 60 | 120 | `False` | 60 |
| 60 | 30 | `True` | 30 |
| 30 | 30 | `True` | 30 |

The trace includes the initial state, so the angles are `[0, 60, 60, 30, 30]`. The second and fourth requests both leave the angle unchanged. One fails the upper bound. The other asks for the current angle and passes every check. Now reset and try `[60, 60, 30, 120]`. You get exactly the same five angles, but this time the **fourth** request is rejected. A log of the angles alone loses that distinction. If an audit needs the decision, record it alongside the request.

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma example_trace:
  "map lid_angle (lid_trace demo_lid [60, 120, 30, 30]) = [0, 60, 60, 30, 30]"
  by (simp add: demo_lid_def request_angle_def may_open_def
      lid_invariant_def angle_ok_def set_lid_angle_def)
```

</details>

### 3. Prove that every recorded state is in range { #trace-proof }

Checking only the final angle could miss a bad intermediate reading. A faulty caller that bypasses the guard twice could write 120° and then 30°. The predicate `list_all lid_invariant` checks the initial state and every subsequent state in the list.

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma every_state_in_range:
  assumes "lid_invariant s"
  shows "list_all lid_invariant (lid_trace s ts)"
  using assms
proof (induction ts arbitrary: s)
  case Nil
  then show ?case by simp
next
  case (Cons t ts)
  have next_ok: "lid_invariant (request_angle s t)"
    using Cons.prems by (rule request_preserves)
  have rest: "list_all lid_invariant (lid_trace (request_angle s t) ts)"
    using next_ok by (rule Cons.IH)
  from Cons.prems rest show ?case by simp
qed
```

- **Empty list.** The only state is `s`. The assumption supplies its invariant.
- **First request.** `Cons.prems` gives the invariant at `s`. The lemma from step 1 gives it at `request_angle s t`.
- **Remaining requests.** The induction hypothesis applies to a shorter list with a **possibly different starting state**. The option [`arbitrary: s`](../module_11_EN.html#arbitrary) generalises `s` so the hypothesis applies at that new state. The final step combines the invariant at the head with `rest`.

Try removing `arbitrary: s` in a copy. Look at the state in the induction hypothesis and compare it with the state needed for `rest`. Restore the proof before rebuilding.

### 4. Check what the theorem leaves open { #trace-questions }

1. For `n` requests, how many readings do you get if every request is rejected?
2. Can an unchanged angle establish that the request was rejected?
3. If the initial angle is 120° and the first request is 30°, does the model repair the angle?

<details markdown="1"><summary>Check the answers and two more proofs</summary>

**1.** There are `n + 1` readings. Each request adds one state, even when it repeats the preceding one.

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma trace_length:
  "length (lid_trace s ts) = Suc (length ts)"
  by (induction ts arbitrary: s) simp_all
```

**2.** No. Here are the decisions behind the two repeated readings in our run.

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma repeated_angle_different_decisions:
  "(¬ may_open (set_lid_angle demo_lid 60) 120) ∧
    may_open (set_lid_angle demo_lid 30) 30"
  by (simp add: demo_lid_def may_open_def lid_invariant_def angle_ok_def set_lid_angle_def)
```

**3.** No. The starting state fails the invariant, so the guard rejects the request and the angle stays at 120°. This also shows why we cannot drop the initial assumption. The theorem covers finite lists of instantaneous requests. It gives no guarantee about motion between readings or eventual progress.

</details>

Return to [state machines and invariants](../module_13_EN.html#invariants) to see how to express a similar argument when several different events can occur.
