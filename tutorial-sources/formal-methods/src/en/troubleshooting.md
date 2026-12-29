---
title: Troubleshooting
lead: Find a few words from an Isabelle message with Ctrl+F (Cmd+F on a Mac). Each entry explains the example, what went wrong and how to check the fix.
---

## Before anything else {#first}

1. **Start at the first error.** Put the cursor in the underlined command and read the whole message in
   the **Output** panel. Later errors may disappear when you fix this one.
2. **Read the remaining goal.** Compare its assumptions and conclusion with what you expected. If a term
   looks unfamiliar, check its spelling and type.
3. **Tick Proof state** in the Output panel. Move the cursor between commands to compare their effects
   ([Section 1.6](module_01_EN.html#tour)).
4. **Test the claim.** A failed method alone cannot tell you whether the statement is true. Try
   `quickcheck` and `nitpick`. Check that a proposed counterexample satisfies all the assumptions and
   violates the conclusion ([Section 9.9](module_09_EN.html#strategy)).
5. **Wait for checking to finish.** A line starting with `theorem` above an error does not certify a
   proof. Check that the final proof command succeeded. Read warnings too, especially about missing cases.
   Neither `oops` (abandoning a proof) nor `sorry` (admitting a result) completes a proof
   ([Section 1.7.5](module_01_EN.html#first-refute)).

The examples below show messages from Isabelle2026. Your goal, variable names and line breaks may differ.
In Isabelle/jEdit, ⌂ links to the position associated with the message. If you need help, the
[Isabelle website](https://isabelle.in.tum.de/) lists community channels. Include your Isabelle version,
imports and a small example that reproduces the error.

## Theories and files {#theory}

### Bad theory name {#bad-theory-name}

```text
Bad theory name "First" for file "Scratch.thy"⌂
```

The name after `theory` must match the file name without the `.thy` extension. Save this theory as
`First.thy`, or keep `Scratch.thy` and change its header to `theory Scratch`
([Section 1.7.1](module_01_EN.html#first-file)).

### Bad context for command {#bad-context}

```text
Bad context for command "lemma"⌂
```

Isabelle received a command in the wrong context. Look back to the preceding proof steps.

- **An `apply` script without `done`.** Isabelle rejects the next `lemma`. If no subgoals remain, add
  `done` after the last `apply`. Otherwise finish the remaining subgoals first, or abandon the proof with
  `oops` ([Section 7.8.4](module_07_EN.html#errors-forget)).
- **A numbered case name without quotes.** In an Isar proof by computation induction, `3.IH` is not read as
  one name, and Isabelle reports a confusing error, for example `Bad context for command "qed"`. Write
  `"3.IH"` ([Section 11.5.3](module_11_EN.html#f-induct)).

If the unfinished proof is the last one in the theory, `end` is refused instead, with
[Illegal application of proof command in "prove" mode](#illegal-prove).

### Outer syntax error {#outer-syntax}

```text
Outer syntax error⌂: name expected,
but keyword file⌂ was found
```

In `typedecl file`, Isabelle expects a type name but sees the command keyword `file`. Choose an unused
name such as `doc` and update its uses in your theory ([Section 3.8](module_03_EN.html#types)).

## Syntax and types {#syntax}

### Inner syntax error {#inner-syntax}

```text
Inner syntax error⌂
at "∧ C"
Failed to parse prop
```

The command is recognisable, but Isabelle cannot parse the proposition in quotes. In `(A ⟹ B) ∧ C` it
stops at `∧ C`. The connective `∧` expects two HOL formulas of type `bool`. The Pure rule `A ⟹ B` has type
`prop`. Use `(A ⟶ B) ∧ C` to conjoin a HOL implication with `C`. Keep `⟹` for rules such as `A ∧ B ⟹ C`
([Section 7.1.3](module_07_EN.html#meta-def)).

### Clash of types: incompatible operand type {#type-clash}

```text
Type unification failed: Clash of types "bool" and "nat"

Type error in application: incompatible operand type

Operator:  Suc :: nat ⇒ nat
Operand:   True :: bool
```

Read the **Operator** line first. Here `Suc :: nat ⇒ nat` requires a natural number. The **Operand** line
shows that `True` has type `bool`. These types cannot unify
([Section 8.1.4](module_08_EN.html#type-errors)).

- **Wrong type or order.** Try `Suc 0` in place of `Suc True`. If two arguments are swapped, inspect the
  function with `term`. In Module 3, `term "owns"` shows that the user comes first. Write
  `owns alice report` in place of `owns report alice` ([Section 3.8](module_03_EN.html#types)).
- **Missing parentheses.** Application groups to the left, so `Suc Suc 0` means `(Suc Suc) 0`. Write
  `Suc (Suc 0)` ([Section 8.2.2](module_08_EN.html#currying)).
- **Element or subset?** The elements of `{1, 2 :: nat}` are numbers, so `{1} ∈ {1, 2 :: nat}` is
  ill-typed. Write `{1} ⊆ {1, 2 :: nat}` for inclusion or `1 ∈ {1, 2 :: nat}` for membership
  ([Section 4.1.4](module_04_EN.html#sets-isabelle)).
- **Book notation for sets.** In `{x | x < (5::nat)}`, Isabelle reads `|` as disjunction and needs `x` to
  be both a Boolean and a natural number. Write `{x. x < (5::nat)}`. To enumerate the elements with
  `value`, see [Wellsortedness error](#wellsortedness) ([Section 4.1.4](module_04_EN.html#sets-isabelle)).

### Clash of types: operator not of function type {#not-function}

```text
Type unification failed: Clash of types "_ ⇒ _" and "_ list"

Type error in application: operator not of function type

Operator:  rev [1, 2] :: nat list
Operand:   [3::??'a] :: ??'a list
```

Isabelle expected some function type `_ ⇒ _`, but found a list. Here `??'a` is a type it has yet to
determine ([Section 8.1.4](module_08_EN.html#type-errors)).

- **Too many arguments.** In `rev [1, 2::nat] [3]` the first application already returns a list. The extra
  `[3]` would require that list to be a function. To reverse all three numbers, write
  `rev [1, 2, 3::nat]`.
- **Inconsistent uses of a predicate.** In `P x ⟶ P x y` the left side requires `P x` to be a Boolean,
  while the right side applies it to `y`. Decide what arguments `P` takes and supply them wherever a truth
  value is required ([Section 3.8](module_03_EN.html#types)).

### No type arity {#no-type-arity}

```text
Type unification failed: No type arity light :: numeral

Type error in application: incompatible operand type

Operator:  next_light :: light ⇒ light
Operand:   3::??'a :: ??'a
```

Here `next_light` expects a value of type `light`. The type has no instance of the class `numeral`, so `3`
cannot denote a light. The missing arity is the class membership Isabelle would need for this type. Use a
constructor such as `Red` ([Section 8.6.2](module_08_EN.html#classes)).

### Variable not of sort {#not-of-sort}

```text
Type unification failed: Variable 'a::type not of sort ord

Type error in application: incompatible operand type

Operator:  (≤) :: ??'a ⇒ ??'a ⇒ bool
Operand:   x :: 'a
```

The signature allows any type for `'a`, but `≤` requires the class `ord`. That class supplies comparisons.
The sorting proof also needs the laws of a linear order, so use `'a::linorder` in the signature
([Section 12.2.1](module_12_EN.html#isort-program)).

### Wellsortedness error {#wellsortedness}

```text
Wellsortedness error:
Type 'a not of sort term_of
Cannot derive subsort relation numeral < term_of
```

For `value "2 + 2"` the inferred type is only constrained to `numeral`. To print the computed result,
`value` needs to turn it back into a term. Membership of `numeral` does not guarantee the required
`term_of` operation ([Section 8.6.2](module_08_EN.html#classes)).

- **A numeral without a type annotation.** Choose the intended type. For example, `value "2 + 2 :: nat"`
  returns `4` ([Section 1.7.2](module_01_EN.html#first-compute)).
- **A set comprehension over an infinite domain.** The set `{x. x < (5::nat)}` has only five elements, but
  `value` has no finite range to enumerate here and reports `not of sort enum`. Specify the range
  explicitly, as in `{x ∈ {0..10::nat}. x < 5}` ([Section 4.1.4](module_04_EN.html#sets-isabelle)).
- **Generating code for a quantifier over `nat`.** With `export_code`, the direct translation of
  `∀n::nat. n < k` would have to enumerate all natural numbers. At `n = k` the inequality is false, so you
  can instead prove a code equation returning `False` for every `k`
  ([Section 8.8](module_08_EN.html#codegen)).

### Undefined type name {#undefined-type}

```text
Undefined type name: "lights"
```

Check the type signature and imports. Here `lights` is a misspelling of `light`. Check that the
declaration of `light` occurs earlier and has been accepted ([Section 8.4.4](module_08_EN.html#names)).

### Error in record input {#record-input}

```text
exception TERM raised⌂:
  Error in record input: expecting more fields
  ??.cars = Amber::<position>
```

With `=`, Isabelle reads `⦇cars = Amber⦈` as a new record. The crossing record also needs `peds` and
`req`. To change only one field of `start`, write `start⦇cars := Amber⦈`. The other fields keep their
values ([Section 13.4.1](module_13_EN.html#records)).

### value gives your term back {#value-unevaluated}

```text
"lenght [1, 2]"
  :: "'a"
```

Here `lenght` is undeclared, so Isabelle reads it as a free variable. It has no definition to evaluate.
The unconstrained result type `'a` is a clue, but polymorphism alone is harmless. Compare `term "lenght"`
with `term "length"` and correct the spelling. The length of this list is `2`
([Section 8.1.3](module_08_EN.html#value)).

### Isabelle reads the formula differently {#reading}

```text
proof (prove)
goal (1 subgoal):
 1. (A = B ∧ C) = (A = (B ∧ C))
```

Inspect the goal to see how Isabelle grouped the terms. Try `A = False`, `B = True` and `C = False`. On
the left, the conjunction is false because `C` is false. On the right, `B ∧ C` is false, so it equals `A`.

- **Equality or equivalence?** For Booleans, `=` and `⟷` mean the same thing, and Isabelle prints both as
  `=`. They group differently. In `A = B ∧ C` the equality binds first. In `A ⟷ B ∧ C` the conjunction
  binds first ([Section 3.6](module_03_EN.html#equality)).
- **Negation and implication.** `¬A ∧ B` means `(¬A) ∧ B`. The connectives `⟶` and `⟷` have equal
  priority. Add parentheses when you mix them ([Section 2.2.2](module_02_EN.html#priorities)).
- **Quantifier scope.** A quantifier reaches as far to the right as possible. Thus `∀x. P x ⟶ Q x` means
  `∀x. (P x ⟶ Q x)` ([Section 3.2.4](module_03_EN.html#scope)).

## Definitions and termination {#definitions}

### Could not find lexicographic termination order {#termination}

```text
consts
  bad :: "nat ⇒ nat"

Unfinished subgoals:
(a, 1, <):
 1. False
Calls:
  a) n ~> n
Measures:
  1) size
Result matrix:
    1
a:  <=

Could not find lexicographic termination order.
```

`fun` rejected the definition because the termination proof failed. The initial `consts` announcement does
not give you a usable definition. In **Calls**, `n ~> n` shows that the function calls itself with the
same argument. **Measures** lists only `size`. The **Result matrix** shows `<=`, so the size does not
grow, but the strict decrease required here is missing. The **Unfinished subgoals** entry `(a, 1, <)` asks
for that decrease. It simplifies to `False`.

In larger reports, read one row per call and one column per measure. Look for `<` (strict decrease), `<=`
(no increase), `?` (neither comparison proved) or `F` (even the non-increase test simplified to false). A
failed search alone does not establish nontermination
([Section 8.7.2](module_08_EN.html#termination-messages),
[functions manual, section 4](https://isabelle.in.tum.de/doc/functions.pdf)).

- **The equations are inconsistent.** For a natural-valued function, `bad n = bad n + 1` would make a
  number equal to its successor. No such function exists. Check what each recursive call should compute
  ([Section 5.7.1](module_05_EN.html#why-terminate)).
- **A missing base case.** `sum_down n = sum_down (n - 1) + n` calls itself for ever at 0, because
  `0 - 1 = 0` on `nat`. Use the patterns `0` and `Suc n` ([Section 5.7.3](module_05_EN.html#no-measure)).
- **The automatic measures miss a terminating recursion.** In `wait` every light has size 0, even though
  each step towards green reduces the number of changes still needed. Rewrite the function using a bounded
  trace, or use `function` and prove termination with a suitable measure
  ([Section 8.7.3](module_08_EN.html#termination-help)).

### Missing patterns in function definition {#missing-patterns}

```text
Missing patterns in function definition:
top_value Empty = undefined
```

This warning means the patterns leave some inputs uncovered. Here `fun` completes the definition with
`top_value Empty = undefined`. In HOL the result still exists, but its value is unspecified. The generated
code has no matching clause for this input, so evaluating it can give
[exception Match raised](#exception-match). Supply a case for `Empty`, or change the result type to an
option and return `None` for an empty stack and `Some x` for a top element `x`
([Section 8.4.3](module_08_EN.html#patterns)). The corresponding `primrec` warning is
`No equation for constructor "Empty"`.

### exception Match raised {#exception-match}

```text
exception Match raised⌂
```

The generated program could not match an input. Here `value` tried to compute a result left unspecified in
HOL. For `top_value Empty` handle the empty stack. Before using `hd xs`, check that `xs` is non-empty. For
`xs ! n`, check `n < length xs`. Indexing starts at 0, so even `n = length xs` is out of range. Here ⌂
points into the generated program ([Section 8.4.3](module_08_EN.html#patterns),
[Section 8.5.2](module_08_EN.html#comprehension)).

### Equation is redundant {#redundant}

```text
Equation is redundant (covered by preceding clauses):
is_red2 Red =
True
```

`fun` uses the first matching equation. A catch-all such as `is_red2 l = False` already covers `Red`, so a
later equation for `Red` can never apply. Put the equation for `Red` first
([Section 8.4.3](module_08_EN.html#patterns)).

### Constructor pattern missing {#constructor-pattern}

```text
Constructor pattern missing in left-hand side at
  is_red3 l =
  False
```

For the argument being analysed, `primrec` expects a constructor pattern such as `Red` or `Push x xs`. A
variable like `l` cannot serve as a catch-all there. Give each constructor its own equation to cover all
cases, or use `fun` for a final catch-all ([Section 8.4.3](module_08_EN.html#patterns)).

### Variable occurs on right hand side only {#rhs-only}

```text
Variable "duraton" occurs on right hand side only:
⋀l ls duraton.
   cycle_time (l # ls) =
   duraton l +
   cycle_time
    ls
```

Here `duraton` is a free variable on the right-hand side. The arguments on the left do not fix its value.
Check for a missing parameter or a misspelt constant. Here the function is called `duration`
([Section 8.4.4](module_08_EN.html#names)).

### Bad arguments on lhs {#bad-lhs}

```text
Bad arguments on lhs: "(a, b)"
The error(s) above occurred in definition:
"safe2 (a, b) ≡
 a = Red ∨
 b =
 Red"
```

In a `definition` the arguments on the left must be distinct variables. Replace `safe2 (a, b)` by
`safe2 p` and use `fst p` and `snd p` on the right. Alternatively, unpack `p` with `case` or use `fun` for
pattern matching ([Section 8.4.1](module_08_EN.html#definition)).

### Proof failed for an inductive definition {#inductive-mono}

```text
Proof failed.
 1. ⋀x y xa n. x (?x10 x y xa n) ⟶ y (?x10 x y xa n) ⟹ y n ⟶ x n
The error(s) above occurred for the goal statement⌂:
mono (λp x. ∃n. x = Suc n ∧ ¬ p n)
```

The goal `mono (…)` requires the defining operator to be monotone. Adding facts to `p` must preserve every
conclusion of the rules. Here it can remove one. If `p 0` is false, `¬ p 0` puts `Suc 0` in the result.
Add `0` to `p` and that conclusion disappears. This operator fails the monotonicity requirement.
Reformulate the rule, or use recursion on the number if each step needs the previous truth value
([Section 11.6.4](module_11_EN.html#versus),
[Isar reference, section 11.1](https://isabelle.in.tum.de/doc/isar-ref.pdf)).

### No code equations {#no-code-equations}

```text
No code equations for ev,
requested by dependencies
```

An `inductive` declaration gives you logical rules. For `ev` here, it supplies no executable code
equations by default, so `value` and Quickcheck cannot run the predicate directly. Use `ev.intros` in a
proof or try Nitpick for counterexamples. To compute, define a recursive test and prove it equivalent to
`ev` ([Section 11.6.4](module_11_EN.html#versus), [Section 13.5.1](module_13_EN.html#fails)).

## Proofs that fail {#proofs}

### Failed to apply initial proof method {#initial-method}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. ((A ⟶ B) ⟶ A) ⟶ A
```

The initial method failed, so you see the original goal. Here `simp` leaves Peirce's law unchanged, but
`by blast` proves it in classical HOL. Some methods, including `blast` and `linarith`, can fail without
showing any intermediate steps ([Section 2.4](module_02_EN.html#classify),
[Section 9.2.4](module_09_EN.html#modifiers), [Section 9.5](module_09_EN.html#arith)).

- **A definition is not unfolded.** By default, `definition` does not register its equation as a simp
  rule. Try `simp add: safe_def` ([Section 8.4.1](module_08_EN.html#definition)).
- **The method does not suit the goal.** For logic try `blast` or `auto`. Try `fastforce` if the search
  needs rewriting. For linear arithmetic on natural numbers or integers, try `presburger` or `arith`
  ([Section 9.4](module_09_EN.html#classical), [Section 9.5](module_09_EN.html#arith)).
- **A lemma is missing.** Find it with `find_theorems` and pass it with `simp add:`, or let Sledgehammer
  look for it ([Section 9.6](module_09_EN.html#find), [Section 9.8](module_09_EN.html#sledgehammer)).
- **A numeral meets a `Suc` pattern.** `simp` does not match `2` against `Suc n`; add `numeral_eq_Suc`
  ([Section 8.6.2](module_08_EN.html#classes)).
- **The type is too general.** In `x + 0 = x` the type provides `+` and `0`, but their names alone do not
  imply an identity law. For natural numbers write `x + 0 = (x::nat)`
  ([Section 8.6.2](module_08_EN.html#classes)).
- **The claim is false.** Test it with `quickcheck` and `nitpick` ([Section 9.7](module_09_EN.html#refute)).

### Failed to finish proof {#finish-proof}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. n + n = n * n
```

The attempted proof left subgoals open. Here `simp` unfolded `double n`, leaving the equation shown. At
`done` the message lists the subgoals that the preceding `apply` steps left open
([Section 1.7.5](module_01_EN.html#first-refute), [Section 7.8.3](module_07_EN.html#errors-done)).

- **The claim is false.** At `n = 1`, `n + n = 2` but `n * n = 1`. Correct the statement, or replace the
  failed proof with `oops` to abandon the claim.
- **A fact is not passed to the method.** Methods do not automatically use all local facts
  ([Section 10.3.3](module_10_EN.html#facts-visible)), and see [the entry below](#not-passed).
- **An equation in the other direction.** A rewrite rule for `u` needs to match `u`. Check which side of
  the equality occurs in the goal. If necessary, supply the reversed equality with `simp flip: name`
  ([Section 9.2.3](module_09_EN.html#simp-rules)).
- **A conditional in an assumption.** For a `case` on an option, try `simp split: option.splits`. For
  `if`, try `simp split: if_splits` ([Section 9.3.3](module_09_EN.html#splits)).
- **A recursive function applied to a variable**, such as `sum_upto n`: the defining equations cannot
  match until the constructor of `n` is known. Try induction
  ([Section 5.4.1](module_05_EN.html#simp-not-enough)).
- **`done` with subgoals left.** `done` proves nothing itself; add the missing steps.

### An induction leaves a goal {#induction-stuck}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ⋀a xs. sumacc xs 0 = sum_list xs ⟹ sumacc xs a = a + sum_list xs
```

Here the step case is stuck. Compare the induction hypothesis on the left of `⟹` with the conclusion. The
hypothesis talks about `sumacc xs 0`, but the conclusion needs `sumacc xs a` for any `a`
([Section 11.1.2](module_11_EN.html#stuck-isabelle)). See the [cheat sheet](cheatsheet_EN.html#induction)
for a table of remedies.

- **Induction on the wrong variable.** Induct on the argument that the function takes apart
  ([Section 5.5.1](module_05_EN.html#list-induction)).
- **A missing lemma.** If an expression resists rewriting, look for a lemma about it. You may need to
  prove one first. Supply it with `simp add:` or, for a rule suitable for routine rewriting, mark it
  `[simp]` ([Section 5.5.3](module_05_EN.html#lemmas), [Section 11.3](module_11_EN.html#lemmas)).
- **A fixed starting value.** First state `sumacc xs acc = acc + sum_list xs`, changing both sides. Then
  use `induction xs arbitrary: acc` so the hypothesis applies to the new accumulator. Set `acc` to 0
  afterwards to recover the original result ([Section 11.2](module_11_EN.html#generalise)).
- **A weak hypothesis.** If you need all smaller cases, consider strong induction
  ([Section 5.6](module_05_EN.html#strong)). If the step needs more information in each case, strengthen
  the claim itself ([Section 11.2.3](module_11_EN.html#strengthen)).
- **The calls skip or combine cases.** For a recursive function `f` defined with `fun`, use computation
  induction with its generated rule `f.induct` to follow the recursive calls
  ([Section 11.5](module_11_EN.html#computation)).

### Failed to apply proof method {#apply-method}

```text
Failed to apply proof method⌂:
goal (1 subgoal):
 1. A ∧ B ⟶ B ∧ A
```

The method in this `apply` command failed. The message shows the goal before the step. Read the main
connective of the conclusion and check which assumptions are available
([Section 7.8.1](module_07_EN.html#errors-apply)).

- **The rule does not fit.** With `rule`, the rule's conclusion must unify with the subgoal's conclusion.
  Check types and structure with `thm`. For instance, `disjI1` concludes a disjunction and cannot directly
  prove a conjunction.
- **The assumption is still inside the goal.** For `A ∧ B ⟶ B ∧ A`, first use `apply (rule impI)` to
  introduce `A ∧ B` as an assumption. Then `apply (erule conjE)` gives separate assumptions `A` and `B`.
- **Expecting `assumption` to look inside a formula.** It tries to unify a whole assumption with the
  conclusion. Here use `apply (rule conjI)` to split `B ∧ A`, use `apply assumption` twice, then close the
  proof with `done`.
- **A numeral against a `Suc` pattern.** The conclusion of `ev_SS` does not match `ev 4` directly. Use
  `by (simp add: ev.intros numeral_eq_Suc)` to expose the constructors and apply the rules
  ([Section 11.6.1](module_11_EN.html#ev)).

### A schematic witness cannot use a later variable {#unknowns}

```text
Failed to apply proof method⌂:
goal (1 subgoal):
 1. ⋀y x. R x (?y8 y x) ⟹ R (?x4 y) y
```

The witness `?x4 y` can depend on `y`. When `exI` introduced it, `exE` had yet to fix `x`. Unification
cannot now replace the witness with this local `x`, as `assumption` would require. For this proof, return
to the quantifier steps and apply `exE` before `exI`
([Section 7.6.3](module_07_EN.html#quantifiers-order)).

If you see `?n + ?n = 6` after `apply (rule exI)`, replace that step with `apply (rule_tac x = 3 in exI)`
to choose the witness explicitly ([Section 7.6.4](module_07_EN.html#quantifiers-inst)).

### Undefined fact {#undefined-fact}

```text
Undefined fact: "conjl"⌂
```

No fact with that name is visible here. Check the spelling and whether you imported the right theory.
Compare `conjl` (lower-case l) with `conjI` (capital I) ([Section 7.8.2](module_07_EN.html#errors-name)),
or `duraton.simps` with `duration.simps` ([Section 8.4.4](module_08_EN.html#names)). For a function `f`,
look for `f_def` after a standard `definition` and `f.simps` after `fun`. Use
`find_theorems name: duration` to search for facts with `duration` in their names
([Section 9.6](module_09_EN.html#find)).

### SAT solver found a countermodel {#sat-countermodel}

```text
exception THM 0 raised⌂: SAT solver found a countermodel:
A: true, B: true, C: false
```

In the propositional example `A ⟶ B ⟶ A ∧ B ∧ C`, both premises are true under the displayed assignment
but the conjunction is false. This refutes the formula. If your goal contains arithmetic or other
predicates, check whether the solver's truth assignment to those atoms can actually occur
([Section 2.8](module_02_EN.html#sat)).

### exception THM: infer_instantiate_types {#thm-instantiate}

```text
exception THM 0 raised⌂:
  infer_instantiate_types: type ?'a of variable ?a
  cannot be unified with type 'a of term n
  (⋀x. (⋀y. y < x ⟹ ?P y) ⟹ ?P x) ⟹
  ?P ?a
```

The rule `less_induct` requires a well-order. The inferred constraints on `'a` in this example do not
guarantee one. If the intended domain is the natural numbers, state `0 < (n::nat)`. For other types, check
whether the proposed order supports this induction rule ([Section 11.8](module_11_EN.html#complete)).

### Rule induction leaves a goal that makes no sense {#rule-induction-pattern}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. m ⟹ d = Closed
```

The goal `m ⟹ d = Closed` still mentions the original door position `d` and motion flag `m`, even in the
base case where the lift starts closed and stationary. In `lreach (d, m)`, the induction rule expects one
state variable. Express the property on the whole state as `lreach s ⟹ lift_ok s`
([Section 13.3](module_13_EN.html#invariants)). For a fixed starting point such as `Done`, introduce a
variable and keep the constraint, as in `steps move a s ⟹ a = Done ⟹ s = Done`
([Section 11.7.2](module_11_EN.html#constants)).

### Rule induction on the wrong premise {#rule-induction-premise}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ⋀aa b c.
       ⟦r aa b; steps r b c; steps r a b ⟹ steps r a c; steps r a aa⟧
       ⟹ steps r a c
```

Here `induction rule: steps.induct` selects the first matching premise. The rule peels a step off the
front of a path. For transitivity, start with the path from `a` to `b`, then append the path from `b` to
`c`. State `steps r a b ⟹ steps r b c ⟹ steps r a c` or explicitly pass the first path to the induction
method ([Section 11.7.1](module_11_EN.html#closure)).

### The step case of an invariant fails {#invariant-step}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ⟦reach s; e = ToGreen; cars s = Red; ¬ req s; peds s = Walk⟧ ⟹ False
```

The goal asks you to derive a contradiction. Ignore `reach s` for a moment. With the cars on red,
pedestrians walking and no pending request, `safe s` holds and `ToGreen` is enabled. The next state
violates safety. So `safe` alone is too weak for a proof over arbitrary states.

The premise `reach s` still matters. In the original model, walking implies a pending request. Prove the
stronger invariant `peds s = Walk ⟶ cars s = Red ∧ req s` to exclude this state
([Section 13.5](module_13_EN.html#strengthen)). In the faulty model the request is cleared too early.
Search for a trace from `start` and replay it to check reachability. A failed search cannot establish
unreachability ([Section 13.6](module_13_EN.html#traces)).

## Isar proofs {#isar}

### Failed to apply initial proof method at proof {#proof-start}

```text
Failed to apply initial proof method:
goal (1 subgoal):
 1. False
```

Without an explicit method, `proof` tries a standard rule step. With no chained facts, that can fail on
`False` or a numerical equation. Start with `proof -` to keep the goal unchanged, or specify a suitable
rule with `proof (rule r)`. For `False` you still need to derive a contradiction
([Section 10.2.6](module_10_EN.html#shape-start)).

### Failed to refine any pending goal {#refine}

```text
Failed to refine any pending goal
```

A fact established by `show` must solve a pending goal when exported from its local context. Check the
assumptions that become premises of the exported fact. Isabelle/jEdit may warn “Local statement fails to
refine any pending goal” even before you finish the proof ([Section 10.8](module_10_EN.html#errors)).

- **The claim differs from the goal.** Compare the statement with `?thesis` or `?case`. Temporarily
  replacing `show` with `have` lets you test the local proof independently. A successful `have` still
  leaves the pending goal open.
- **A missing `next`** between cases: the assumption of the first case stays in force in the second
  ([Section 10.5.2](module_10_EN.html#cases-datatype)).
- **An `assume` that is not a premise of the goal** ([Section 10.2.1](module_10_EN.html#shape-blocks)).

### Illegal application of proof command in "prove" mode {#illegal-prove}

```text
Illegal application of proof command in "prove" mode
```

A claim (`have`, `show`, `lemma`) has no proof, so the next command comes too early. Give the claim a
proof, `by …` or `proof … qed` ([Section 10.8](module_10_EN.html#errors)). At `end`, the same message means
that the last proof of the theory is unfinished ([Section 7.8.4](module_07_EN.html#errors-forget)).

### Undefined case {#undefined-case}

```text
Undefined case: "Empty"⌂
```

Case names depend on the chosen rule. In these examples, lists use `Nil` and `Cons`, natural numbers use
`0` and `Suc`, and `less_induct` uses `less`. Rule induction can use the rule names, while computation
induction often has numbered cases. Check `print_cases` or the proof outline in Isabelle/jEdit. Use
`case Nil` for the empty list here ([Section 10.6.2](module_10_EN.html#induction-names)).

### show ?thesis in an induction {#thesis-in-induction}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. mysum (xs @ ys) = mysum xs + mysum ys
```

In this induction, `?thesis` still refers to the original claim about an arbitrary list. After `case Nil`
you need the claim for the empty list. Use `show ?case` in each named induction case to refer to its own
goal ([Section 10.6.2](module_10_EN.html#induction-names)).

### A fact is not passed {#not-passed}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. hi < x ⟶ ¬ x < lo ⟶ lo ≤ hi
```

Methods use the subgoal's premises, configured context rules and facts you pass with `then`, `from`,
`with` or `using`. They do not automatically use all local facts. In this example, pass the assumption
`lo ≤ hi` with `using assms by simp` ([Section 10.3.3](module_10_EN.html#facts-visible)). If the remaining
goal matches the induction hypothesis, try `show ?case using Cons.IH by simp`. Immediately after the
`Cons` case command, `then show ?case by simp` passes the current case facts
([Section 10.6.2](module_10_EN.html#induction-names)).

### The induction hypothesis does not fit {#ih-not-fit}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. sumacc xs (acc + x) = acc + x + sum_list xs
```

The step needs the hypothesis for another value (here `acc + x`), but the hypothesis is about the fixed
`acc` of the claim, so `rule Cons.IH` does not fit. Generalise the variable: `induction xs arbitrary: acc`
([Section 11.2.2](module_11_EN.html#arbitrary)). The compiler proof of Module 14 needs `arbitrary: stk` for
the same reason ([Section 14.5.4](module_14_EN.html#isar)).

### A chain proves something stronger {#calc-strict}

```text
Failed to apply initial proof method:
using this:
  x < z
goal (1 subgoal):
 1. x ≤ z
```

Here `finally` supplies `x < z`. The single dot `.` tries to solve the goal by a fact directly. It cannot
weaken `x < z` to `x ≤ z`. Keep the original goal and write `finally show "x ≤ z" by simp`. To finish with
`.` instead, the pending goal itself must also match the stronger claim
([Section 10.4.2](module_10_EN.html#calc-ineq)).

### Vacuous calculation result {#vacuous}

```text
Vacuous calculation result: (⋀x y. x ≤ y ⟹ a ≤ a) ⟹ b ≤ a
derived as projection (1) from:
    b ≤ a
    c ≤ a
```

Isabelle reads `a ≥ b` as `b ≤ a`, so the ellipsis `…` picks up `a`. The next line `… ≥ c` therefore gives
`c ≤ a`. Both facts end at `a`, so they do not form a transitive chain. Start with `c ≤ b`, continue with
`… ≤ a` and conclude `c ≤ a` ([Section 10.4.2](module_10_EN.html#calc-ineq)).

### obtain cannot be proved {#obtain}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. (⋀a. admin a ⟹ thesis) ⟹ thesis
```

To introduce `a` with `admin a`, use the assumption `∃u. admin u`. If that fact is called `ex`, write
`obtain a where "admin a" using ex by blast`. If you stated the assumption on the preceding line, use
`then obtain a where "admin a" by blast`. This supplies the existence fact needed for the displayed goal
([Section 10.3.4](module_10_EN.html#facts-obtain)).

### A case hides a rule of the same name {#case-hides-rule}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ev (Suc (Suc (k + n)))
```

Inside `case ev_SS`, the name `ev_SS` means the facts of the case, not the rule. Use the qualified name of
the rule, `ev.ev_SS` ([Section 11.6.2](module_11_EN.html#rule-induction)).

## Automatic tools {#tools}

### Quickcheck found a counterexample {#quickcheck-found}

```text
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  n = 1
Evaluated terms:
  double n = 2
  n * n = 1
```

Substitute `n = 1` in `double n = n * n`. The sides give `2` and `1`. Correct the statement, or use `oops`
to abandon the claim. In the default setup, Auto Quickcheck can mark a new lemma with a blue **i** when it
finds a counterexample ([Section 1.7.5](module_01_EN.html#first-refute),
[Section 9.7.1](module_09_EN.html#quickcheck)). In examples with a type variable, labels such as `a₁` and
`a₂` denote distinct test values of that type.

### Quickcheck found no counterexample {#quickcheck-none}

```text
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found no counterexample.
```

Quickcheck found nothing within its test bounds. A size bound of 5 does not guarantee that every
five-element list was tested ([Section 9.7.1](module_09_EN.html#quickcheck)). In the faulty crossing
model, replace the variable `es` in `safe (run_early es start)` with `[e1, e2, e3, e4, e5]`. Quickcheck
now chooses only the events, and finds a counterexample of that length
([Section 13.6](module_13_EN.html#traces)). For a timeout such as “Quickcheck ran out of time” on a claim
about functions, try `quickcheck [size = 3]`. A smaller search may miss more cases. Neither result proves
the claim ([Section 14.4.3](module_14_EN.html#testing)).

### Nitpick found a counterexample {#nitpick-found}

```text
Nitpicking formula...

Nitpick found a counterexample:
  Free variables:
    A = True
    B = True
    C = False
```

Here the three Boolean values falsify the claim ([Section 2.4](module_02_EN.html#classify)). A report such
as `card 'a = 2` gives the domain size chosen for `'a`. A **Skolem constant** can show a witness for a
quantified variable in the search for a counterexample ([Section 3.4](module_03_EN.html#validity)).

Treat “potentially spurious” as a warning. A finite approximation may admit an example that fails for the
original formula. Check the proposed values against the definitions
([Section 9.7.2](module_09_EN.html#nitpick)). The option `[card 'a = 2]` targets a particular type. The
option `[card = 6]` sets a default search scope. It leaves the crossing record's 12 possible states
unchanged. Neither option guarantees the same counterexample on each run
([Section 13.6](module_13_EN.html#traces),
[Nitpick manual, section 5.2](https://isabelle.in.tum.de/doc/nitpick.pdf)).

### Nitpick found no counterexample {#nitpick-none}

```text
Nitpicking formula...

Nitpick found no counterexample
```

Nitpick found no counterexample in the finite scopes it searched. Larger scopes may reveal one. Some
invalid formulas have only infinite countermodels. For example, every injection from a finite set to
itself is surjective, but `Suc` on `nat` misses 0. To establish validity you still need a proof
([Section 3.4](module_03_EN.html#validity), [Section 3.9](module_03_EN.html#decidability)).

### Hint: Maybe you forgot a type constraint? {#type-constraint}

```text
Hint: Maybe you forgot a type constraint?
```

In `A - (B - C) = A - B - C` the operator `-` is overloaded. The counterexample could be for a different
type. If you meant sets, annotate `C` as `(C :: 'a set)` and test again. Even for sets the equation is
false. With `A`, `B` and `C` all equal to `{0}`, the left side is `{0}` and the right side is `{}`
([Section 4.1.4](module_04_EN.html#sets-isabelle)).

### Reading Sledgehammer's answer {#sledgehammer}

```text
Sledgehammering...

metis found a proof...

metis: Try this: by (metis mult_le_mono mult_le_mono1) (82 ms)
```

A prover reports a candidate with “found a proof...”. Look for “Try this:” and a proof command. Here
`82 ms` is the reported time for checking that suggestion, which can vary. “Duplicate proof” signals that
a prover found an earlier suggestion again and “Done” ends the search. Replace the `sledgehammer` line
with a short suggestion and check that Isabelle accepts the resulting proof in your theory
([Section 9.8](module_09_EN.html#sledgehammer),
[Sledgehammer manual](https://isabelle.in.tum.de/doc/sledgehammer.pdf)).

- **No prover finds a proof.** The goal may be false (try `quickcheck` and `nitpick`), may need induction,
  or a lemma that is not in the library. Or give the provers more time: `sledgehammer [timeout = 120]`.
- **The suggested `metis` call fails or runs for a long time.** Try another suggestion.

### Tracing paused {#tracing-paused}

```text
Tracing paused. Stop, or continue with next 100, 1000, 10000 messages?
```

By default, Isabelle/jEdit pauses after displaying 1000 trace messages for a command. If this happens
with a small goal, suspect a rule that loops. Remove `using [[simp_trace]]` when you are done
([Section 9.3.5](module_09_EN.html#tracing)).

### The simplifier never stops {#simp-loops}

Two simplification rules may undo each other. A single assumption can also loop. Rewriting `f a` with
`∀x. f x = g (f (g x))` produces `g (f (g a))`, whose subterm `f (g a)` matches again. Try
`simp del: name` to omit a named rule or `simp flip: name` to reverse it for one call
([Section 9.3.4](module_09_EN.html#loops)). Use `simp (no_asm)` to test whether assumptions are causing
the loop ([Section 9.3.2](module_09_EN.html#assumptions)).

### A blue i next to a new lemma {#auto-tools}

```text
Auto solve_direct: the current goal can be solved directly with List.rev_rev_ident: rev (rev ?xs) = ?xs
```

The blue **i** marks information. Read the message. In the default setup Auto solve_direct can point out
an existing fact, here `List.rev_rev_ident`. You can use it directly. Auto Quickcheck can instead report
“Auto Quickcheck found a counterexample:”. Inspect those values before looking for a proof
([Section 1.7.3](module_01_EN.html#first-prove), [Section 1.7.5](module_01_EN.html#first-refute)).

## Installation and the editor {#install}

### Windows protected your PC {#windows-protected}

Windows may flag the unsigned Isabelle2026 installer. Check that you obtained `Isabelle2026.exe` from the
[official distribution](https://isabelle.in.tum.de/website-Isabelle2026/installation.html). Use
**More info** to inspect the warning. Only consider **Run anyway** if offered for an unrecognised app
whose source and integrity you have verified. If Windows identifies a threat, or a managed device blocks
the app, stop and ask your administrator ([Section 1.5](module_01_EN.html#install)).

### macOS: there is no Open Anyway button {#macos-open-anyway}

For an unidentified-developer warning, dismiss the alert after trying to open `Isabelle2026.app`. Then
look under **System Settings → Privacy & Security**. Only use **Open Anyway** if you have verified the
download and trust its source. If macOS reports damage or malware, stop. See
[Apple's guidance](https://support.apple.com/en-us/102445) and [Section 1.5](module_01_EN.html#install).

### Linux: Isabelle/jEdit does not start {#linux-desktop}

Isabelle/jEdit needs a desktop session with Java graphics support. From the directory containing the
unpacked `Isabelle2026` folder, run `Isabelle2026/Isabelle2026`. For command-line tools use
`Isabelle2026/bin/isabelle` ([Section 1.5](module_01_EN.html#install)).

### Isabelle is very slow, or runs out of memory {#memory}

Close other memory-intensive programs. The [Isabelle website](https://isabelle.in.tum.de/) lists 4 GB of
memory and 2 CPU cores for small experiments, and 8 GB and 4 cores for medium-sized applications
([Section 1.5](module_01_EN.html#install)). If a single command stalls, also check for
[looping simplification rules](#simp-loops).

### A prover fails to run on Windows {#windows-defender}

Microsoft Defender can block an external prover used by Sledgehammer or `smt`. Compare the error and file
path with the entries in
[Windows Security → Protection history](https://support.microsoft.com/en-us/windows/security/windows-security/protection-history-in-the-windows-security-app).
Keep protection enabled. If a file was blocked, verify the installation and consult your administrator
before making any exception ([Section 1.5](module_01_EN.html#install),
[Section 9.8](module_09_EN.html#sledgehammer)).

### Nothing is checked yet {#prover-ready}

With the default settings, Isabelle/jEdit starts the HOL session. Wait for **Prover: ready** in the
**Theories** panel. If no commands are being checked, make sure **Continuous checking** is ticked and look
for an error in the theory header ([Section 1.5](module_01_EN.html#install)). Imports outside the current
session image, such as `"HOL-Library.Multiset"` in the course setup, may still take time. The panel shows
their progress ([Section 12.2.1](module_12_EN.html#isort-program)).

### The proof state does not show {#proof-state}

Open **Output** at the bottom of the default layout and tick **Proof state**. Put the cursor inside a
proof command where goals are still open. If the display is stale, check **Auto update** or click
**Update** ([Section 1.6](module_01_EN.html#tour), [Section 5.4.3](module_05_EN.html#by-induction)). You
can also open the separate **State** panel to see goals alongside the messages in **Output**
([Isabelle/jEdit manual, section 3.3](https://isabelle.in.tum.de/doc/jedit.pdf)).

### A symbol is not accepted {#symbol}

For HOL equivalence `⟷`, type `<-->`. The shorter `<->` may also suggest `↔`, which HOL does not accept
here. In the default configuration, accept a completion with <kbd>Tab</kbd>. The <kbd>Return</kbd> key
does not select it. See the [symbol table](cheatsheet_EN.html#symbols).

### Where is the generated code? {#theory-exports}

```text
See theory exports
```

With the `export_code` commands used here, Isabelle stores generated files as theory exports. In
Isabelle/jEdit, click *theory exports* in the message. The **File Browser** opens a virtual folder whose
name starts with `isabelle-export:`. In the traffic light example look for `Traffic.hs` under `export1`
([Section 8.8](module_08_EN.html#codegen), [Section 12.7](module_12_EN.html#export)).
