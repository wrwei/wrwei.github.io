# Isabelle for model verification

[Formal Methods with Isabelle](../index.html) · [Exercises](exercises.md) · [Quick reference](reference.md) · [Download all examples](../../isabelle/examples/isabelle-tutorial.zip) · [简体中文](zh/index.md){ hreflang=zh-CN }

When may a controller set a lid to 60°? What can we prove about every permitted update? In Isabelle/HOL we will define an angle limit, specify when the controller may act, and prove that each admitted update keeps the angle within bounds. Finally we will check whether a translation preserves an angle constraint across two representations.

This project applies the guarded operations and invariants from [Module 13](../module_13_EN.html#invariants). The translation proof follows the pattern of the compiler correctness theorem in [Module 14](../module_14_EN.html#proof).

Basic programming experience is enough to start, even if you have never used a theorem prover. You can learn the logical notation as you go. Work through the sections in order the first time, then use the [quick reference](reference.md) to look up notation and proof methods.

## Start Isabelle and open a theory

You can use the **Isabelle2026** installation from [Module 1](../module_01_EN.html#install). Both theories also pass unchanged on **Isabelle2025-2**. The [archived installation instructions](https://isabelle.in.tum.de/website-Isabelle2025-2/installation.html) and the [original proof record](../../isabelle/examples/proof-status.json) refer to that earlier release.

1. Download and unpack the [example ZIP](../../isabelle/examples/isabelle-tutorial.zip).
2. Open `Isabelle_Tutorial.thy` in Isabelle/jEdit.
3. Open the **Output** panel and enable **Proof state**. See the [editor tour](../module_01_EN.html#tour) for the panel layout.
4. Put the cursor on a `value` command to read its result. Move to a `lemma` statement to see what remains to prove.

The ZIP also contains the solutions in `Exercise_Answers.thy` and a `ROOT` file defining a session for [checking both theories together](#check-the-complete-example-session). For now, keep `Isabelle_Tutorial.thy` open in Isabelle/jEdit so the prover checks each command as you edit.

A **theory** groups definitions and proofs. The header of a `.thy` file names the theory and its imports. Its declarations go between `begin` and `end`.

```isabelle
theory Isabelle_Tutorial
  imports Main
begin

(* Definitions and proofs belong here. *)

end
```

The theory name determines the file name, `Isabelle_Tutorial.thy`. `Main` supplies the HOL foundations used here. The file already contains the examples below. Locate them by name, and put any new experiments before the final `end` in a working copy.

If you see several errors, start with the earliest failing command. A rejected definition can cause every later use of its name to fail. The [Isabelle2025-2 introduction](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/prog-prove.pdf) explains theory structure and proof states.

## Define a property and evaluate examples

A **predicate** is a function that returns a truth value. Our first predicate accepts integer angles from 0° to 90°, including both endpoints.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
definition angle_ok :: "int ⇒ bool" where
  "angle_ok a ⟷ 0 ≤ a ∧ a ≤ 90"

value "angle_ok 60"
value "angle_ok 120"
value "angle_ok (-10)"
```
`int ⇒ bool` is the type of a function from integers to truth values. `angle_ok a` applies the function to `a`. The formula after `⟷` states exactly when the result is true. We interpret each integer as a number of degrees. The type `int` alone cannot enforce that choice of unit.

In order, the three `value` commands give `True`, `False` and `False`. The angle 60° lies within bounds, 120° exceeds the upper limit and −10° falls below zero. These calculations cover three inputs. A theorem can cover every input that satisfies its premises.

| Notation | Read it as |
|---|---|
| `x :: int` | `x` has integer type |
| `int ⇒ bool` | A function from integers to Booleans |
| `f x` | Apply `f` to `x` |
| `P ∧ Q`, `P ∨ Q`, `¬ P` | And, or, not |
| `P ⟷ Q` | `P` holds exactly when `Q` holds |
| `P ⟹ Q` | From assumption `P`, conclude `Q` |
| `∀x. P x`, `∃x. P x` | For every `x`, `P x` holds. For at least one `x`, `P x` holds. |

The natural numbers (`nat`) include zero. Subtraction on `nat` truncates at zero. If we modelled a 10° decrease from zero this way, `(0 :: nat) - 10` would give `0`, hiding the violation. The same subtraction on `int` gives `-10`, which our predicate rejects.

For a model using `real`, import `Complex_Main`. The `real` type represents mathematical real numbers, distinct from machine floating-point values. [The `Main` import alone omits this type](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/library/HOL/HOL/Main.html).

The downloaded `.thy` file stores symbols as escape sequences. For example, Isabelle/jEdit displays `\<le>` as `≤`.

## Prove a statement for every admitted angle

The `lemma` command states a proposition to prove. Here the desired conclusion follows directly from the definition.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma angle_guard_sound:
  assumes "angle_ok a"
  shows "0 ≤ a ∧ a ≤ 90"
  using assms
  unfolding angle_ok_def
  by simp
```
The variable `a` is arbitrary. The result covers every integer for which the assumption holds.

- `assumes` introduces a premise.
- `shows` gives the required conclusion.
- `using assms` makes the premises available to the proof.
- `unfolding angle_ok_def` replaces the named predicate with its defining expression.
- `by simp` finishes by simplification.

The definition of `angle_ok` generates a theorem called `angle_ok_def`. Unfolding it turns the premise into the very conjunction we need to prove. This explains why simplification finishes the proof.

The file also proves one particular instance.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma sixty_is_allowed:
  "angle_ok 60"
  by (simp add: angle_ok_def)
```
Here `simp` uses `angle_ok_def` to reduce the goal to two numerical comparisons. The proof checks the chosen bounds. Deciding whether those bounds suit a real lid is a separate modelling decision. In [Exercise 1](exercises.md#exercise-1-change-the-angle-limit), try a 60° limit and predict what happens at 90°.

## Define state and an operation contract

A **record** groups related values in named, typed fields. Here we record the lid angle, whether the lid is latched and whether the container has support.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
record lid_state =
  lid_angle :: int
  lid_latched :: bool
  lid_supported :: bool

definition lid_invariant :: "lid_state ⇒ bool" where
  "lid_invariant s ⟷ angle_ok (lid_angle s)"

definition may_open :: "lid_state ⇒ int ⇒ bool" where
  "may_open s target ⟷
    lid_invariant s ∧ ¬ lid_latched s ∧
    lid_supported s ∧ angle_ok target"

definition set_lid_angle :: "lid_state ⇒ int ⇒ lid_state" where
  "set_lid_angle s target = s⦇lid_angle := target⦈"
```
An **invariant** is a property we require in every reachable state. Here `lid_invariant s` says only that the angle in state `s` is in range. The **guard** `may_open s target` determines when we allow the operation. It requires the invariant to hold initially, the lid to be unlatched, the container to have support and the target to be in range.

`set_lid_angle s target` returns a record with `lid_angle` set to `target`. The update `s⦇lid_angle := target⦈` retains the other fields. It is defined even when the guard is false, so a program implementing this contract must check the guard before applying the update.

When the starting conditions hold, `may_open` allows any target in range, including a smaller angle. From 60° it permits 30° and even 60° itself. In the latter case the resulting record equals the original. To require a strict increase, we would need another condition, `lid_angle s < target`.

We can now state exactly what the guard guarantees about the result.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma opening_preserves_invariant:
  assumes "may_open s target"
  shows "lid_invariant (set_lid_angle s target)"
  using assms
  by (auto simp: may_open_def lid_invariant_def set_lid_angle_def)
```
Read the conclusion backwards. Expanding `lid_invariant` gives `angle_ok (lid_angle (set_lid_angle s target))`. Reading the field we just assigned reduces this to `angle_ok target`, the last conjunct of the guard. That conjunct alone proves the new angle is in range. The other conditions still matter for permission to act. Try [extracting the latch condition](exercises.md#exercise-2-extract-a-guard-condition) and [adding a stationary condition](exercises.md#exercise-3-require-a-stationary-object).

This theorem covers one instantaneous update. To claim that an actual lid stays within bounds throughout its motion, we would also need to connect the model to the correct physical lid, describe its trajectory and show that the controller follows it.

### Explore a concrete guard

Start with the default inputs. The downloaded theory calls this initial state `demo_lid`. Its angle is 0°, the lid is unlatched and the container has support. The 60° target makes the guard true, so we have at least one case in which the theorem applies.

<link rel="stylesheet" href="assets/guard.css">
<div class="isabelle-explorer" data-isabelle-explorer>
  <p class="isabelle-explorer-intro"><strong>Angle range: 0° to 90°.</strong> This browser illustration calculates concrete cases of the lesson’s guard. Isabelle checks the general theorem in the downloadable theory.</p>
  <form data-guard-form hidden>
    <div class="isabelle-inputs">
      <label>Current angle in degrees <input name="current" type="number" min="-180" max="180" step="1" value="0" required></label>
      <label>Target angle in degrees <input name="target" type="number" min="-180" max="180" step="1" value="60" required></label>
    </div>
    <div class="isabelle-flags">
      <label><input name="latched" type="checkbox"> Lid is latched</label>
      <label><input name="supported" type="checkbox" checked> Container has support</label>
    </div>
    <div class="isabelle-actions"><button type="submit">Submit request</button><button type="button" data-guard-reset>Reset example</button></div>
  </form>
  <div class="isabelle-result" aria-live="polite" aria-atomic="true">
    <p data-guard-summary>Try the command below in Isabelle. The lid starts at 0°, unlatched and supported, so the guard returns True for 60°. Enable JavaScript to vary the inputs here.</p>
    <ul data-guard-checks></ul>
    <p data-guard-effect></p>
  </div>
  <div data-guard-history hidden>
    <table class="isabelle-trace"><caption>Last 8 requests</caption><thead><tr><th scope="col">Start</th><th scope="col">Target</th><th scope="col">Guard</th><th scope="col">End</th></tr></thead>
    <tbody></tbody></table>
    <p>Editing the current angle, latch or support starts a new trace. Change only the target to continue.</p>
  </div>
  <p>Isabelle command for this guard check</p>
  <pre><code data-guard-expression>value "may_open demo_lid 60"</code></pre>
</div>
<script src="assets/guard.js" defer></script>

**Try a sequence.** Reset, then submit 60°, 120°, 30° and 30° in that order, changing only the target. Which two requests leave the angle unchanged? Are both rejected? Check your prediction in the [trace lab](exercises.md#trace-lab) and prove that every intermediate state satisfies the angle invariant.

To repeat a trial in Isabelle/jEdit, paste the displayed `value` command into `Isabelle_Tutorial.thy` after the complete `demo_lid` definition and before the final `end`. Put the cursor on the command and read **Output**. The expression tests the inputs you submitted, even when the update succeeds.

Reset between trials and change one input at a time. Try a target of 120°, latch the lid or remove support. Each change makes a different part of the guard false. In [Exercise 5](exercises.md#exercise-5-find-a-missing-guard-condition), see why removing the target check invalidates the proof.

## Read a structured proof

**Isar** lets us name assumptions and prove intermediate facts. Here we want to show that the target meets both bounds. First extract `angle_ok target` from the guard, then unfold the angle predicate.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma admitted_target_is_in_range:
  assumes guard: "may_open s target"
  shows "0 ≤ target ∧ target ≤ 90"
proof -
  have target_allowed: "angle_ok target"
    using guard
    by (auto simp: may_open_def)
  from target_allowed show ?thesis
    by (simp add: angle_ok_def)
qed
```
`guard` names the assumption. `proof -` begins the structured proof without applying an initial rule. `have` establishes the intermediate fact `target_allowed`. In `from target_allowed show ?thesis`, `from` selects that fact and `show` uses it to address the conclusion denoted by `?thesis`. `qed` closes the proof. The [Isar reference manual](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/isar-ref.pdf) explains the commands and proof contexts in detail.

For a longer proof, sketch the argument in ordinary language. Give each useful intermediate claim a name and prove it in Isar. A single `by` command often suffices for a short argument.

## Use datatypes and induction

A datatype lets us list distinct alternatives. Suppose a check can find evidence for a requirement, find evidence against it or leave the question open. We can distinguish the three outcomes even if only one permits action.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
datatype check_result = Supported | Unsupported | Unknown

fun permitted :: "check_result ⇒ bool" where
  "permitted Supported = True" |
  "permitted Unsupported = False" |
  "permitted Unknown = False"

lemma unknown_withholds:
  "¬ permitted Unknown"
  by simp

lemma permission_requires_support:
  "permitted result ⟷ result = Supported"
  by (cases result) simp_all
```
The `fun` command defines `permitted` by cases. `Unknown` withholds permission while leaving the truth of the requirement unresolved. In the second proof, `cases result` creates one goal per constructor. `simp_all` simplifies each goal using the corresponding equation. [Exercise 4](exercises.md#exercise-4-withhold-unresolved-evidence) asks you to use this equivalence to show that every result other than `Supported` withholds permission.

Lists have a recursive structure, so we can use induction to prove a result for every finite length. The type `'a list` allows any element type. The function `step_count` counts elements without inspecting their values.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
fun step_count :: "'a list ⇒ nat" where
  "step_count [] = 0" |
  "step_count (x # xs) = Suc (step_count xs)"

lemma step_count_append:
  "step_count (xs @ ys) = step_count xs + step_count ys"
  by (induction xs) auto
```
`[]` is the empty list, `x # xs` adds `x` at the front, `Suc` adds one and `@` appends two lists. The lemma `step_count_append` says that the length of the concatenation is the sum of the two lengths.

- **Base case.** Appending `ys` to `[]` gives `ys`. The right side counts zero plus the length of `ys`.
- **Inductive step.** Assume the equation holds for `xs`. Adding `x` at the front increases both sides by one, so the equation also holds for `x # xs`.

[Exercise 8](exercises.md#exercise-8-practise-induction) uses this lemma to prove that reversal preserves length. To prove an invariant for a sequence of robot operations, we would instead specify the initial states and the transitions, establish the invariant initially and show that every permitted step preserves it.

## Prove that a translation preserves meaning

Suppose an engineering tool exports data to a separate checker. This time the angle limit travels with each model, so it can vary. We need to know whether the checker accepts exactly the valid source models. Define validity on the source record independently of the translation, then specify the field mapping and the checker.

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
record source_lid =
  source_angle :: int
  source_limit :: int

record checker_lid =
  checker_angle :: int
  checker_limit :: int

definition source_ok :: "source_lid ⇒ bool" where
  "source_ok m ⟷
    0 ≤ source_angle m ∧ source_angle m ≤ source_limit m"

definition lower :: "source_lid ⇒ checker_lid" where
  "lower m = ⦇checker_angle = source_angle m, checker_limit = source_limit m⦈"

definition checker_accepts :: "checker_lid ⇒ bool" where
  "checker_accepts c ⟷
    0 ≤ checker_angle c ∧ checker_angle c ≤ checker_limit c"

theorem lower_preserves_satisfaction:
  "checker_accepts (lower m) ⟷ source_ok m"
  by (simp add: checker_accepts_def lower_def source_ok_def)
```
`lower` copies the angle into `checker_angle` and the limit into `checker_limit`. Expand `checker_accepts (lower m)` and read those fields. The two inequalities are exactly the ones in `source_ok m`. This proves both directions of `⟷` for these predicates and this mapping.

- **Soundness.** If the checker accepts the translation, the source satisfies the property. This rules out false acceptance. [Exercise 7](exercises.md#exercise-7-use-a-preservation-theorem) proves this direction alone.
- **Completeness.** If the source satisfies the property, the checker accepts the translation. This rules out false rejection.

What if we swap the fields? For an angle of 120° and a limit of 90°, the source fails because `120 ≤ 90` is false. The faulty `bad_lower` sends the checker an angle of 90° and a limit of 120°. The checker correctly accepts its input because `0 ≤ 90 ∧ 90 ≤ 120`. This counterexample refutes soundness for that mapping. See [Exercise 6](exercises.md#exercise-6-find-an-invalid-translation).

The theorem starts with a `source_lid` record. If a parser or database adapter builds that record, we still have to justify how it chose the object, the model revision and the units. For example, a value in radians can satisfy the same numeric bounds while representing a very different angle. A larger translation may also need to preserve participant roles, coordinate frames and assumptions about the evidence.

## Place Isabelle UTP in the picture

**Isabelle/UTP** builds on Isabelle/HOL to provide reusable semantic theories for programs and modelling languages. It supports reasoning about relations between observations, contracts, composition and refinement. See the [Isabelle/UTP project](https://isabelle-utp.york.ac.uk/home) and its [Archive of Formal Proofs entry](https://isa-afp.org/entries/UTP.html).

The proof of `lower_preserves_satisfaction` uses HOL alone. For a larger development, UTP offers laws for composing models and reasoning about refinement. To state a refinement claim, identify the specification, the implementation and the observable behaviour of each. Explain which set of behaviours must be included in the other under the chosen relation. Applying the result to a physical system still requires evidence linking those observations to the system.

The [HOL exercises](exercises.md) need no UTP installation. Practise stating assumptions, choosing types and proving small reusable lemmas before taking on a larger model.

## Check the complete example session

In a terminal, go to the unpacked directory containing `ROOT`. Replace `/path/to/isabelle` with the path to the `isabelle` command on your system. The dot selects the current directory.

```bash
/path/to/isabelle build -D .
```

`ROOT` defines the session `Isabelle_Web_Tutorial`. The build checks both `Isabelle_Tutorial.thy` and `Exercise_Answers.thy`. Save your changes before rerunning it. The [Isabelle2025-2 proof record](../../isabelle/examples/proof-status.json) identifies the original files by their hashes. It covers that version of the files only.

A failed proof method leaves a question open. Look for a counterexample, then inspect the goal, the types and the available assumptions. Check which definitions need unfolding. The [quick reference](reference.md) covers [proof methods](reference.md#proof-methods) and [common problems](reference.md#common-problems). Return to the [exercises](exercises.md) to test a revised argument.

## Further reading

- [Programming and Proving in Isabelle/HOL](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/prog-prove.pdf) covers types, definitions, simplification, induction, logic and structured proofs.
- The [Isabelle/Isar Reference Manual](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/isar-ref.pdf) documents commands and the proof language.
- The [Isabelle2025-2 documentation](https://isabelle.in.tum.de/website-Isabelle2025-2/documentation.html) collects manuals for the earlier release. For manuals matching your installation, open **Documentation** in Isabelle/jEdit.
- [Isabelle/UTP](https://isabelle-utp.york.ac.uk/home) presents tools for developing semantic theories on top of HOL.
