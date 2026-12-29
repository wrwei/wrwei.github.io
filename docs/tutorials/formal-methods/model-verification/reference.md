# Isabelle quick reference

[Formal Methods with Isabelle](../index.html) · [Project guide](index.md) · [Exercises](exercises.md) · [Download examples](../../isabelle/examples/isabelle-tutorial.zip) · [简体中文](zh/reference.md){ hreflang=zh-CN }

Use this page beside Isabelle/jEdit. The [guide](index.md) develops the lid model in `Isabelle_Tutorial.thy`. The [exercise solutions](exercises.md) in `Exercise_Answers.thy` import that theory and reuse its definitions.

## Files and commands

| Item | Purpose |
|---|---|
| `Name.thy` | A theory file headed `theory Name`. Put declarations between `begin` and `end` |
| `imports Main` | Import the standard HOL theories used by the lid model |
| `ROOT` | Describe sessions and the theories they check |
| `definition` | Introduce a constant or function with a defining equation |
| `fun` | Define a function by equations. Isabelle [checks the patterns and tries to prove termination](https://isabelle.in.tum.de/library/Doc/Functions/Functions.html) automatically |
| `datatype` | Define a type by its constructors |
| `record` | Define a type with named fields |
| `lemma`, `theorem` | State a proposition and start its proof |
| `value "angle_ok 60"` | Evaluate an executable expression. Here the result is `True` |
| `thm angle_ok_def` | Display the defining equation of `angle_ok` |
| `term "angle_ok"` | Inspect a term and its inferred type, here `int ⇒ bool` |

You can use the [Isabelle2026 installation from Module 1](../module_01_EN.html#install). Unpack the examples and open a Bash terminal in the directory containing `ROOT`. Replace `/path/to/isabelle` with the path to your installation's `bin/isabelle` script. Quote the path if it contains spaces. This command checks both saved theories in the `Isabelle_Web_Tutorial` session.

```bash
/path/to/isabelle build -D .
```

To open the first theory in Isabelle/jEdit, run this command from the same directory.

```bash
/path/to/isabelle jedit Isabelle_Tutorial.thy
```

You can also open the file from the Isabelle application. Keep shell commands in the terminal. Try the last three commands in the table in a working copy of the theory. Put them after the definition of `angle_ok` and before the final `end`. Place the cursor on a command to see its result in the [Output panel](../module_01_EN.html#tour).

## Types and logical notation

| Notation | Meaning |
|---|---|
| `bool` | The truth values `True` and `False` |
| `nat` | Natural numbers including zero |
| `int` | Mathematical integers. The model uses these for angles in whole degrees |
| `real` | Mathematical real numbers. [`Main`](https://isabelle.in.tum.de/library/HOL/HOL/Main.html) excludes them. For a theory that needs them, use [`imports Complex_Main`](https://isabelle.in.tum.de/library/HOL/HOL/Complex_Main.html) |
| `'a list` | Lists with element type `'a` |
| `'a set` | Sets with element type `'a` |
| `'a ⇒ 'b` | Functions from `'a` to `'b` |
| `x :: int` | A type annotation for `x` |
| `P ∧ Q`, `P ∨ Q`, `¬ P` | Conjunction, disjunction and negation |
| `P ⟶ Q` | Implication within a HOL formula |
| `P ⟹ Q` | Isabelle rule implication. Given premise `P`, establish conclusion `Q` |
| `P ⟷ Q` | Logical equivalence. Each side implies the other |
| `∀x. P x`, `∃x. P x` | The first says `P x` holds for every `x`. The second says it holds for at least one `x` |
| `x ∈ A` | `x` belongs to the set `A` |
| `[]`, `x # xs`, `xs @ ys` | Empty list, prepend an element, concatenate two lists |
| `s⦇lid_angle := target⦈` | Return a record with the new angle. All other fields keep their values and `s` is unchanged |

The downloaded source uses symbol escapes. For instance, Isabelle/jEdit displays `\<le>` as `≤`. Use double quotes around a compound expression or type where a command expects Isabelle's inner syntax. A type annotation such as `(0 :: int)` can resolve an ambiguous numeral.

**Function application groups to the left, type arrows to the right.** Read `f x y` as `(f x) y` and `f :: 'a ⇒ 'b ⇒ 'c` as `f :: 'a ⇒ ('b ⇒ 'c)`. For `x :: 'a` and `y :: 'b`, the intermediate result `f x` has type `'b ⇒ 'c` and the final result has type `'c`. In the model, `may_open demo_lid` has type `int ⇒ bool`, so `may_open demo_lid 60` is a Boolean.

## Proof vocabulary

| Command | Purpose |
|---|---|
| `assumes a: "P"` | Introduce a premise and name it `a` |
| `shows "Q"` | State the conclusion of the lemma |
| `using a` | Pass fact `a` to the next proof method |
| `unfolding angle_ok_def` | Expand the definition of `angle_ok` |
| `have h: "P"` | State an intermediate claim. Once proved, it is available as `h` |
| `from h show "Q"` | Supply `h` for the proof of a claim intended to solve a pending goal |
| `show ?thesis` | State the current conclusion as the claim to prove next |
| `proof -` … `qed` | Start a structured proof without changing the initial goal, then close the proof |
| `by simp` | Finish the proof if simplification solves the goal |

In a lemma with `assumes`, `assms` collects the stated assumptions. In the [structured proof](index.md#read-a-structured-proof) of `admitted_target_is_in_range`, the premise also has the name `guard`. The proof first derives `angle_ok target`, then unfolds the angle test to obtain the two bounds.

A proved conditional theorem guarantees its conclusion whenever its premises hold. For example, `opening_preserves_invariant` assumes `may_open s target`. The update function `set_lid_angle` itself never tests the guard. Replacing a proof with `sorry` admits the claim without proof. Neither example theory uses it.

## Proof methods

| Method or tool | When to use it |
|---|---|
| `simp` | Rewrite and simplify the first subgoal |
| `by (simp add: angle_ok_def)` | Include a specific defining equation in this simplification |
| `simp_all` | Simplify every subgoal |
| `auto` | Combine simplification with logical reasoning |
| `by (cases result) simp_all` | Split on each constructor of `check_result` and simplify all three cases |
| `by (induction xs) auto` | Prove `step_count_append` by list induction. Automation solves the base and step cases here |
| `linarith` | Combine linear equalities and inequalities. It can miss valid goals over `nat` and `int` |
| `sledgehammer` | Run a separate search command at an open goal to find facts and suggest a proof |

In the [datatype example](index.md#use-datatypes-and-induction), `fun` generates the equations `permitted.simps`. Inspect them with `thm permitted.simps`. The equations are already simplification rules. For a plain `definition` such as `angle_ok`, supply the defining equation explicitly when needed.

In [Exercise 8](exercises.md#exercise-8-practise-induction), the induction step of `step_count_reverse` produces `rev xs @ [x]`. The proof `by (induction xs) (simp_all add: step_count_append)` gives the simplifier the earlier lemma so it can count the two parts of that list separately.

If a method fails, check the statement, premises and available facts. A failed attempt alone cannot tell you whether the claim is false. When [Sledgehammer](../module_09_EN.html#sledgehammer) suggests a proof, replace the search command with the suggestion and check that Isabelle accepts it and closes the goal. See [Programming and Proving in Isabelle/HOL](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/prog-prove.pdf) for more examples.

## Common problems

| Symptom | What to check |
|---|---|
| [Theory name does not match filename](../troubleshooting_EN.html#bad-theory-name) | Match `theory Name` with `Name.thy`, including capitalisation |
| Unknown constant or type | Check the earliest error, spelling, imports and declaration order |
| [Type unification fails](../troubleshooting_EN.html#type-clash) | Inspect the inferred type with `term`. Check the number types and the order of function arguments |
| A definition stays folded | Use the defining fact from `definition` in a simplification step, as in `by (simp add: angle_ok_def)` |
| [The proof has remaining goals](../troubleshooting_EN.html#finish-proof) | Read each subgoal. If you need a [local fact](../troubleshooting_EN.html#not-passed), pass it explicitly with `using` |
| Arithmetic behaves unexpectedly | `(0 :: nat) - 10` gives `0`, while `(0 :: int) - 10` gives `-10`. The lid model needs to distinguish these angles |
| A proposed property fails for one case | Check whether the case satisfies the premises. An [unguarded update](exercises.md#exercise-5-find-a-missing-guard-condition) to `120` breaks the invariant. Since `may_open demo_lid 120` is false, the preservation theorem does not apply |
| A `value` command works but a lemma fails | A concrete calculation gives the result of one expression. A general lemma must cover every input allowed by its premises |

For specific messages, see [troubleshooting](../troubleshooting_EN.html). The [Isar manual](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/isar-ref.pdf) describes the commands in detail. The [original proof-check record](../../isabelle/examples/proof-status.json) documents the Isabelle2025-2 build of both theories, including the [exercise answers](exercises.md). It records 19 lemmas and theorems in total, all proved without admissions.
