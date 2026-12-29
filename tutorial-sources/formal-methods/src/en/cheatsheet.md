---
title: Cheat sheet
lead: Look up Isabelle notation, commands, proof methods, natural-deduction rules, Isar, induction and editor shortcuts. The section links lead to worked examples.
---

For unfamiliar messages, see [Troubleshooting](troubleshooting_EN.html). For definitions, see
the [Glossary](glossary_EN.html). A link labelled 7.2.2 takes you to Section 7.2.2 of Module 7.
The tables mix paper notation, command patterns and excerpts from the checked examples.
Run an excerpt with the imports and earlier definitions of its module.

## Typing symbols {#symbols}

In Isabelle/jEdit, type a symbol's abbreviation or a backslash followed by its name.
Some completions are immediate. If a list appears, select the symbol and press <kbd>Tab</kbd>.
By default <kbd>Return</kbd> does not accept a completion. You can also click a symbol in the
**Symbols** panel or paste a symbol from this page.

| Symbol | Type | Or | Meaning | Section |
|---|---|---|---|---|
| ¬ | `~` | `\not` | not | [2.1](module_02_EN.html#connectives) |
| ∧ | `&` or `/\` | `\and` | and | [1.6](module_01_EN.html#tour) |
| ∨ | <code>&#124;</code> or `\/` | `\or` | or | [1.6](module_01_EN.html#tour) |
| ⟶ | `-->` | `\longrightarrow` | implies | [2.1](module_02_EN.html#connectives) |
| ⟷ | `<-->` | `\longleftrightarrow` | if and only if | [2.1](module_02_EN.html#connectives) |
| ∀ | `!` | `\forall` | for all | [3.2.3](module_03_EN.html#quantifiers) |
| ∃ | `?` | `\exists` | there exists | [3.2.3](module_03_EN.html#quantifiers) |
| ∃! | ∃ then `!` | | there is exactly one | [3.6](module_03_EN.html#equality) |
| ∄ | `~?` | | there is no | [4.4.3](module_04_EN.html#well-founded) |
| ≠ | `~=` | `\noteq` | not equal | [1.6](module_01_EN.html#tour) |
| ≤ | `<=` | | less than or equal | [1.6](module_01_EN.html#tour) |
| ⇒ | `=>` | `\Rightarrow` | function types and `case` branches | [1.6](module_01_EN.html#tour) |
| λ | `%` | `\lambda` | a function without a name | [8.2.1](module_08_EN.html#lambda) |
| ⟹ | `==>` | `\Longrightarrow` | from … infer (Pure) | [7.1.1](module_07_EN.html#meta-pure) |
| ⋀ | `!!` | `\And` | for an arbitrary … (Pure) | [7.1.1](module_07_EN.html#meta-pure) |
| ≡ | `==` | `\equiv` | meta-equality, read as “is defined as” in definitions (Pure) | [7.1.1](module_07_EN.html#meta-pure) |
| ⟦ ⟧ | `[\|` and `\|]` | | the premises of a rule | [7.1.1](module_07_EN.html#meta-pure) |
| ∈ | `:` | `\in` | is an element of | [4.1.4](module_04_EN.html#sets-isabelle) |
| ∉ | `~:` | `\notin` | is not an element of | [4.1.4](module_04_EN.html#sets-isabelle) |
| ⊆ | `(=` | `\subseteq` | is a subset of | [4.1.4](module_04_EN.html#sets-isabelle) |
| ∪ | `Un` | `\union` | union | [4.1.4](module_04_EN.html#sets-isabelle) |
| ∩ | `Int` | `\inter` | intersection | [4.1.4](module_04_EN.html#sets-isabelle) |
| × | `<*>`, or write `*` in a type | `\times` | product types and Cartesian products | [8.1.1](module_08_EN.html#types) |
| ∘ | | `\circ` | composition of functions | [4.6.3](module_04_EN.html#inverse) |
| ¯ | `^-1` | | converse of a relation | [4.2.4](module_04_EN.html#rel-ops) |
| ⇧+, ⇧* | `^+`, `^*` | | transitive, reflexive–transitive closure | [4.5.1](module_04_EN.html#closure-def) |
| ← | `<-` | | generator in a list comprehension | [8.5.2](module_08_EN.html#comprehension) |
| ⦇ ⦈ | `(\|` and `\|)` | | record values and updates | [13.4.1](module_13_EN.html#records) |
| ‹ › | a back-quote, then the completion | | a fact named by its statement | [10.3.2](module_10_EN.html#facts-names) |
| … | `...` | | the previous right-hand side in a calculation | [10.4.1](module_10_EN.html#calc-eq) |

::: pitfall
Type ⟷ as `<-->`. The shorter `<->` can also complete to ↔. Check the selected
symbol before accepting it. HOL uses ⟷ for logical equivalence.
:::

## Reading the notation aloud {#notation}

| Notation | Read it as | Section |
|---|---|---|
| ¬A | "not A" | [2.1](module_02_EN.html#connectives) |
| A ∧ B | "A and B" | [2.1](module_02_EN.html#connectives) |
| A ∨ B | "A or B" | [2.1](module_02_EN.html#connectives) |
| A ⟶ B | "A implies B", "if A then B" | [2.1](module_02_EN.html#connectives) |
| A ⟷ B | "A if and only if B". Isabelle prints this as Boolean equality `=` | [2.2.2](module_02_EN.html#priorities) |
| φ ≡ ψ | "φ and ψ are logically equivalent" in the paper notation of Module 2 | [2.5](module_02_EN.html#equivalence) |
| φ₁, …, φₙ ⊨ ψ | "φ₁, …, φₙ entail ψ" | [2.6](module_02_EN.html#consequence) |
| ∀x. φ | "for all x, φ" | [3.2.3](module_03_EN.html#quantifiers) |
| ∃x. φ | "there exists an x such that φ" | [3.2.3](module_03_EN.html#quantifiers) |
| ∃!x. P x | "there is exactly one x such that P x" | [3.6](module_03_EN.html#equality) |
| $\mathcal M \models \varphi$ | "the sentence φ is true in $\mathcal M$". Free variables require an assignment | [3.3](module_03_EN.html#structures) |
| $\varphi[t/x]$ | "substitute t for the free occurrences of x in φ", avoiding variable capture | [3.5.2](module_03_EN.html#substitution) |
| x ∈ A | "x is an element of A", "x is in A" | [4.1.1](module_04_EN.html#sets-notation) |
| {x. P x} | "the set of all x such that P x" | [4.1.1](module_04_EN.html#sets-notation) |
| A ∪ B, A ∩ B, A − B, −A | "A union B", "A intersect B", "A minus B", "the complement of A" | [4.1.2](module_04_EN.html#sets-ops) |
| x R y | "x is related to y by R" | [4.2.2](module_04_EN.html#rel-def) |
| g ∘ f | "g after f", so apply f first | [4.6.3](module_04_EN.html#inverse) |
| `Suc n` | "successor of n" | [5.1.1](module_05_EN.html#peano) |
| `x # xs` | "x cons xs" | [5.2.1](module_05_EN.html#lists) |
| `'a list` | "a list of elements of type α" | [5.2.1](module_05_EN.html#lists) |
| ∀m < n. P(m) | "for all m less than n, P of m" | [5.6](module_05_EN.html#strong) |
| Γ ⊢ A | "Γ derives A", "A is derivable from Γ" | [6.2](module_06_EN.html#systems) |
| ⊥ | "bottom" or "falsum". In HOL, use `False` | [6.4.5](module_06_EN.html#not) |
| `A ⟹ B` | "from A, infer B" | [7.1.1](module_07_EN.html#meta-pure) |
| `⟦A₁; A₂; …; Aₙ⟧ ⟹ C` | "from the premises A₁ to Aₙ, infer the conclusion C" | [7.1.1](module_07_EN.html#meta-pure) |
| `⋀x. P x` | "for an arbitrary x, P x" | [7.1.1](module_07_EN.html#meta-pure) |
| `a ≡ b` | "a equals b" in Pure, or "a is defined as b" in a definition | [7.1.1](module_07_EN.html#meta-pure) |
| `?P` | a schematic variable that can be instantiated by a term of the right type and permitted scope | [7.2.1](module_07_EN.html#rules-thm) |
| `t :: τ` | "t has type τ" | [8.1.1](module_08_EN.html#types) |
| `λx. x + 1` | "lambda x, x plus 1" | [8.2.1](module_08_EN.html#lambda) |
| `?thesis` | "the thesis", the statement being proved | [10.2.5](module_10_EN.html#shape-assms) |
| `?case` | "the case", the claim of the current case | [10.6.1](module_10_EN.html#induction-skeleton) |
| `‹A›` | "the fact A", referenced by its statement | [10.3.2](module_10_EN.html#facts-names) |
| `'a::linorder` | "any type 'a in the class linorder" | [12.2.1](module_12_EN.html#isort-program) |
| `∀y∈set ys. P y` | "for every y in ys, P of y" | [12.2.2](module_12_EN.html#isort-spec) |

In Isabelle/HOL, `=` binds more tightly than ¬, which binds more tightly than ∧, then ∨.
The weakest of these connectives are ⟶ and ⟷, with equal priority. The connectives ∧, ∨, ⟶ and ⟷
group to the right. A quantifier's scope extends as far to the right as possible. Use
parentheses when mixing ⟶ and ⟷ ([2.2.2](module_02_EN.html#priorities), [3.2.4](module_03_EN.html#scope),
[3.6](module_03_EN.html#equality)). For example, `¬ x = y` means `¬ (x = y)`.

## Theories {#theory}

Write declarations and proofs inside a theory. Save the theory `First` in `First.thy`
([1.7.1](module_01_EN.html#first-file)).

```text
theory First
  imports Main
begin

end
```

A theory that needs a library theory outside `Main` names it after `imports`
([12.2.1](module_12_EN.html#isort-program)).

```text
theory Verify
  imports Main "HOL-Library.Multiset"
begin

end
```

- Put the body of a theory between `begin` and `end`. Isabelle/jEdit checks it as you type.
- Put compound terms and types in double quotes (inner syntax). Commands such as `value` and `lemma` stay
  outside (outer syntax) ([1.7.2](module_01_EN.html#first-compute)).
- For a HOL string such as `''alice''`, type two single quotes at each end ([4.2.4](module_04_EN.html#rel-ops)).
- The 14 modules and their exercise solutions are in [formal-methods-theories.zip](formal-methods-theories.zip).

## Types and terms {#hol}

### Types {#hol-types}

The variables `'a` and `'b` stand for types. Each example uses a suitable instance of the
type in the first column. For example, `Suc` has type `nat ⇒ nat`.

| Type | Values, for example | Section |
|---|---|---|
| `bool` | `True`, `False` | [8.1.1](module_08_EN.html#types) |
| `nat` | `0`, `Suc 0`, `42` | [8.1.1](module_08_EN.html#types) |
| `int` | `-3`, `7` | [8.1.1](module_08_EN.html#types) |
| `'a list` | `[]`, `[1, 2, 3]` | [8.1.1](module_08_EN.html#types) |
| `'a × 'b` | `(3, True)` | [8.1.1](module_08_EN.html#types) |
| `'a option` | `None`, `Some 5` | [8.1.1](module_08_EN.html#types) |
| `'a ⇒ 'b` | `Suc`, `rev` | [8.1.1](module_08_EN.html#types) |
| `'a set` | `{1, 2, 3}`, `{x. x < 5}`, `{}`, `UNIV` | [4.1.4](module_04_EN.html#sets-isabelle) |
| `string` | `''x''`. The type is an alias for `char list` | [14.2.1](module_14_EN.html#syntax) |

- Use a type annotation to fix the type, as in `value "2 + 3 :: nat"` ([1.7.2](module_01_EN.html#first-compute),
  [8.1.2](module_08_EN.html#terms)).
- Subtraction on `nat` stops at zero, so `(2::nat) - 3` is `0` ([8.6.1](module_08_EN.html#nat-int)).
- For every natural number or integer `a`, we have `a div 0 = 0` and `a mod 0 = a` ([8.6.1](module_08_EN.html#nat-int)).
- Isabelle can display a negative number with a space after the minus sign, as in `- 1`
  ([8.6.1](module_08_EN.html#nat-int)).

### Sets, relations and functions {#hol-sets}

| You write | Meaning | Section |
|---|---|---|
| `{x ∈ {0..10}. x mod 3 = (0::nat)}` | the multiples of 3 from 0 through 10, namely `{0, 3, 6, 9}` | [4.1.4](module_04_EN.html#sets-isabelle) |
| `Pow A`, `card A`, `finite A` | power set, number of elements (0 for infinite sets), finiteness | [4.7.1](module_04_EN.html#finite) |
| `r O s`, `r¯` | composition (an r-step followed by an s-step) and converse (reverse each pair) | [4.2.4](module_04_EN.html#rel-ops) |
| ```r `` S``` | the image of the set S under r | [4.2.4](module_04_EN.html#rel-ops) |
| `refl_on A r`, `sym r`, `trans r` | reflexive on A, symmetric on the whole type, transitive on the whole type | [4.2.4](module_04_EN.html#rel-ops) |
| `equiv A r`, `A // r` | r is an equivalence relation on A, and the quotient set of its classes | [4.3](module_04_EN.html#equivalence) |
| `wf r` | r is well-founded. It admits no infinite descending chain, where `(y, x) ∈ r` makes y a predecessor of x | [4.4.3](module_04_EN.html#well-founded) |
| `r⇧+`, `r⇧*` | transitive closure (one or more steps) and reflexive–transitive closure (zero or more). The latter includes `(x, x)` for every x of the element type | [4.5.1](module_04_EN.html#closure-def) |
| `inj f`, `surj f`, `bij f`, `inv f` | injective, surjective, bijective. `inv f` always denotes a function. A bijection guarantees both inverse laws | [4.6.3](module_04_EN.html#inverse) |
| `inj_on f A`, `bij_betw f A B` | injective on A, bijective from A to B | [4.6.3](module_04_EN.html#inverse) |
| `g ∘ f`, `range f` | apply f then g, and the set of all outputs of f | [4.6.3](module_04_EN.html#inverse), [4.7.4](module_04_EN.html#cantor) |
| `f(a := v)` | a function mapping a to v and agreeing with f everywhere else. The original f is unchanged | [14.2.2](module_14_EN.html#eval) |

### Lists {#hol-lists}

| Function | What it computes | Section |
|---|---|---|
| `x # xs`, `xs @ ys` | x in front of xs; xs followed by ys | [5.2.1](module_05_EN.html#lists) |
| `length xs`, `rev xs`, `sum_list xs` | length, reverse, sum | [5.2.1](module_05_EN.html#lists) |
| `map f xs`, `filter P xs` | f applied to every element; the elements that satisfy P | [8.5.1](module_08_EN.html#library) |
| `foldr f xs e` | fold from the right with starting value e. On `[a, b]` the result is `f a (f b e)` | [8.5.1](module_08_EN.html#library) |
| `zip xs ys` | pairs of corresponding elements, stopping when either list ends | [8.5.1](module_08_EN.html#library) |
| `take n xs`, `drop n xs` | the first n elements (or all if fewer), and the remainder | [8.5.1](module_08_EN.html#library) |
| `xs ! n`, `[m..<n]` | the element at index n, counting from 0, and the list of natural numbers from m up to but excluding n | [8.5.1](module_08_EN.html#library) |
| `[e. x ← xs, P x]` | list comprehension | [8.5.2](module_08_EN.html#comprehension) |
| `set xs` | the elements of xs as a set, forgetting order and repetitions | [10.6.2](module_10_EN.html#induction-names) |
| `sorted xs`, `mset xs` | xs is in nondecreasing order, and its multiset (with `HOL-Library.Multiset` imported) | [12.2.2](module_12_EN.html#isort-spec) |

HOL leaves `hd []` and `xs ! n` with `length xs ≤ n` unspecified. Computing either with `value` can raise an exception
([8.5.2](module_08_EN.html#comprehension)).

## Commands {#commands}

### Look and compute {#commands-look}

| Command | Example | What it does | Section |
|---|---|---|---|
| `value` | `value "rev [1, 2, 3 :: nat]"` | evaluates an executable term and prints the result and its type | [1.7.2](module_01_EN.html#first-compute) |
| `term` | `term "x + (1::nat)"` | prints a term with its type, without evaluating it | [8.1.2](module_08_EN.html#terms) |
| `typ` | `typ "nat ⇒ bool list"` | checks a type and prints it | [8.1.1](module_08_EN.html#types) |
| `thm` | `thm conjI` | shows a theorem by its name | [7.2.1](module_07_EN.html#rules-thm) |
| `of` | `thm conjI[of "door_closed" "lift_stopped"]` | an attribute that instantiates schematic term variables in order of first occurrence | [7.2.1](module_07_EN.html#rules-thm) |
| `find_theorems` | `find_theorems "rev (rev _)"` | searches the available facts for a matching pattern | [9.6](module_09_EN.html#find) |
| `find_consts` | `find_consts "'a list ⇒ 'a set"` | finds constants whose type or part of it matches the pattern | [9.6](module_09_EN.html#find) |
| `print_cases` | `print_cases` | lists the cases available at this point in the proof | [10.6.2](module_10_EN.html#induction-names) |
| `declare` | `declare [[show_sorts]]` | here it makes sort constraints visible in the output | [8.6.2](module_08_EN.html#classes) |

`find_theorems` returns facts that match all the criteria you give ([9.6](module_09_EN.html#find)).

| Criterion | Finds theorems |
|---|---|
| `"pattern"` | that contain the pattern. Use `_` to match any term |
| `name: s` | whose qualified name matches `s`. For example, `name: mono` finds names containing `mono`. You can also use `*` as a wildcard |
| `simp: "term"` | whose rewrite rule has a left-hand side matching the term, even outside the current simp set |
| `intro`, `elim`, `dest` | that could be applied as such a rule to the current goal |
| `-` before a criterion | that do not meet it |

### Definitions {#commands-define}

| Command | Defines | You get | Section |
|---|---|---|---|
| `datatype` | a type and its constructors | distinctness and injectivity as simp rules | [5.2.2](module_05_EN.html#trees), [8.3.1](module_08_EN.html#enumerations) |
| `fun` | a function by pattern matching. Isabelle must prove termination automatically for this command to succeed | `f.simps` (simp rules), `f.induct` | [5.1.2](module_05_EN.html#nat-functions), [8.4.2](module_08_EN.html#fun-primrec) |
| `primrec` | primitive recursion, normally one equation per constructor | `f.simps` | [8.4.2](module_08_EN.html#fun-primrec) |
| `definition` | a non-recursive constant, one equation | `f_def`. Use `simp add: f_def` to unfold it locally | [8.4.1](module_08_EN.html#definition) |
| `inductive` | the least predicate closed under the given rules. The operator must be monotone | for `ev` below, `ev.intros`, `ev.induct`, `ev.cases` | [11.6.1](module_11_EN.html#ev) |
| `inductive_cases` | an inversion rule for an inductive fact of a given form | an elimination rule | [11.6.3](module_11_EN.html#inversion) |
| `record` | a tuple with named fields | field selectors and updates. `s⦇cars := Amber⦈` returns a record with that field set to Amber, leaving s unchanged | [13.4.1](module_13_EN.html#records) |
| `type_synonym` | a new name for an existing type | an abbreviation for the same type | [14.2.1](module_14_EN.html#syntax) |
| `typedecl`, `consts` | declarations of a nonempty type and typed constants, respectively, without definitions | uninterpreted symbols | [3.8](module_03_EN.html#types) |

These are separate examples. The definition of `safe` uses the earlier declaration
`datatype light = Red | RedAmber | Green | Amber` from Module 8. In a fresh theory,
put that declaration before `safe`. When using a module's theory, reuse its existing names
and avoid declaring them a second time.

```text
datatype 'a tree2 = Tip | Node "'a tree2" 'a "'a tree2"

fun mirror :: "'a tree2 ⇒ 'a tree2" where
  "mirror Tip = Tip"
| "mirror (Node l x r) = Node (mirror r) x (mirror l)"

definition safe :: "light × light ⇒ bool" where
  "safe p = (fst p = Red ∨ snd p = Red)"

inductive ev :: "nat ⇒ bool" where
  ev_0: "ev 0"
| ev_SS: "ev n ⟹ ev (Suc (Suc n))"
```

### Statements and proofs {#commands-prove}

| Command | What it does | Section |
|---|---|---|
| `lemma name: "…"` | states a claim. `theorem` and `corollary` have the same logical status | [1.7.3](module_01_EN.html#first-prove) |
| `lemma name [simp]: "…"` | also makes the proved lemma a simp rule | [5.5.3](module_05_EN.html#lemmas) |
| `assumes "…"` `shows "…"` | state premises and a conclusion. `assms` collects the premises, even without individual names | [10.2.5](module_10_EN.html#shape-assms) |
| `fixes i n :: nat` | declares the lemma's variables with their type | [10.4.2](module_10_EN.html#calc-ineq) |
| `by m`, `by m₁ m₂` | finish with one or two methods. Remaining subgoals must close by assumption | [5.4.3](module_05_EN.html#by-induction) |
| `apply m` … `done` | run the methods step by step. `done` checks that no goals remain | [5.4.2](module_05_EN.html#induction-state) |
| `proof m` … `qed` | an Isar proof block | [10.2.1](module_10_EN.html#shape-blocks) |
| `oops` | abandons the proof without recording a theorem | [1.7.5](module_01_EN.html#first-refute) |
| `sorry` | admits a claim without proof during interactive work. Replace every `sorry` with an actual proof before relying on the result | [10.5.1](module_10_EN.html#cases-bool) |
| `declare name [simp]` | adds a proved lemma to the simp set. `[simp del]` removes it from that set | [9.2.3](module_09_EN.html#simp-rules) |
| `using [[simp_trace]] by simp` | traces the simplifier for this call. Long traces may pause in jEdit | [9.3.5](module_09_EN.html#tracing) |

### Testing {#commands-test}

By default Isabelle/jEdit tries Quickcheck automatically on new goals. Call Nitpick
and Sledgehammer explicitly. A bounded search that finds no counterexample leaves the
proof open. Check any result that Nitpick marks as potentially spurious.

| Command | Options, for example | What it does | Section |
|---|---|---|---|
| `quickcheck` | `[random]`, `[size = 5]`, `[timeout = 30]`, `[expect = counterexample]` | tests the claim on small inputs when executable | [1.7.5](module_01_EN.html#first-refute), [9.7.1](module_09_EN.html#quickcheck) |
| `nitpick` | `[card 'a = 2]`, `[card = 6]`, `[satisfy]` | uses SAT to search bounded scopes for countermodels. `[satisfy]` asks for a model instead. `show_consts` displays constant values | [2.4](module_02_EN.html#classify), [3.8](module_03_EN.html#types), [9.7.2](module_09_EN.html#nitpick) |
| `sledgehammer` | `[timeout = 60]` | searches for a proof. Replace the command with a suggestion and check that Isabelle accepts it | [9.8](module_09_EN.html#sledgehammer) |

### Code {#commands-code}

| Command | What it does | Section |
|---|---|---|
| `export_code next_light duration trace in Haskell module_name Traffic` | translates functions, and what they need, into Haskell | [8.8](module_08_EN.html#codegen) |
| `in SML`, `in OCaml`, `in Scala` | the other target languages | [8.8](module_08_EN.html#codegen) |
| `export_code open …` | in the Haskell example, also exposes classes and constructors, allowing callers to bypass the interface | [12.7](module_12_EN.html#export) |
| `imports Main "HOL-Library.Code_Target_Nat"` | in the Haskell example, represents `nat` using the target's arbitrary-precision integers | [8.8](module_08_EN.html#codegen) |

The code appears as *theory exports*. Click the message link to open it in the File Browser.
The proofs concern the logical equations. Correct execution also depends on the generator,
its configuration and the target runtime.

## Proof methods {#methods}

### The simplifier {#methods-simp}

| Method | Uses | Section |
|---|---|---|
| `simp` | the simp set and the assumptions of the first subgoal | [9.2.4](module_09_EN.html#modifiers) |
| `simp add: a b` | the simp set, plus the theorems `a` and `b` | [9.2.4](module_09_EN.html#modifiers) |
| `simp del: a` | the simp set without `a` | [9.2.4](module_09_EN.html#modifiers) |
| `simp only: a b` | replaces the ordinary rewrite rules with `a` and `b`. Assumptions and implicit solvers (including some arithmetic) still apply | [9.2.4](module_09_EN.html#modifiers) |
| `simp split: option.split` | splits an option `case` in the conclusion. To split in assumptions too, use `option.splits` for options or `if_splits` for conditionals | [9.3.3](module_09_EN.html#splits) |
| `simp flip: name` | uses the rule `name` from right to left, for this call | [9.3.4](module_09_EN.html#loops) |
| `simp (no_asm)` | ignores the assumptions of the subgoal | [9.3.2](module_09_EN.html#assumptions) |
| `simp_all` | like `simp`, on every subgoal | [9.2.4](module_09_EN.html#modifiers) |

By default the simp set includes the equations of `fun` and `primrec`, facts such as distinctness and injectivity from `datatype`, and lemmas marked
`[simp]`. Equations from `definition` are not added automatically. Unfold them with `simp add: f_def` ([9.2.3](module_09_EN.html#simp-rules)).

### Logic, sets and search {#methods-search}

| Method | Works on | If the proof is incomplete | Section |
|---|---|---|---|
| `auto` | simplification, safe rules and limited search on all subgoals | leaves unsolved subgoals, or fails if nothing changes | [9.4.2](module_09_EN.html#auto) |
| `blast` | first-order search on the first subgoal, including sets and relations | fails without returning a partial proof | [9.4.1](module_09_EN.html#blast) |
| `force`, `fastforce` | search combined with simplification on the first subgoal | fail without returning a partial proof | [9.4.3](module_09_EN.html#force) |
| `clarsimp` | simplification and safe clarification on the first subgoal. This can solve it outright | often leaves a simpler goal for the next method | [9.4.4](module_09_EN.html#clarsimp) |
| `metis` | first-order search using the facts you supply and local assumptions | fails, or runs for a long time | [9.8](module_09_EN.html#sledgehammer) |
| `sat` | propositional tautologies via a SAT solver | a countermodel for the propositional abstraction may ignore relations between atoms | [2.8](module_02_EN.html#sat) |

`auto`, `force`, `fastforce` and `clarsimp` take the simplifier's modifiers, written `simp add:`, `simp del:`
and `split:`. They also accept `intro:`, `elim:` and `dest:` to guide search. `blast` takes these search rules but does no simplification. Compare
`auto simp add: grant_def`, `auto split: if_splits`, `auto intro: step`, `auto elim: ev_SSE ev_1E` and
`blast intro: move.intros step stay` ([9.4.4](module_09_EN.html#clarsimp)). Modules 4 and 11 to 13 also
write `auto simp: trans_def`: `simp:` is short for `simp add:`.

### Arithmetic {#methods-arith}

| Method | Proves | Section |
|---|---|---|
| `linarith` | linear arithmetic over `nat`, `int` and `real` (incomplete on `nat` and `int`). For `real` import `Complex_Main` | [9.5](module_09_EN.html#arith) |
| `presburger` | linear arithmetic on natural numbers and integers, with quantifiers, divisibility by constants, and `div` and `mod` by constants | [9.5](module_09_EN.html#arith) |
| `arith` | `linarith` first, then `presburger` | [9.5](module_09_EN.html#arith) |

Goals involving products of variables, such as `x * x ≤ y * y`, generally need other tools. Look for a library lemma
([9.6](module_09_EN.html#find)).

### Rules by hand {#methods-rules}

| Situation | Method | Example | Section |
|---|---|---|---|
| Match a rule’s conclusion to the goal and prove its premises | `rule` | `apply (rule conjI)` | [7.3.2](module_07_EN.html#backward-rule) |
| The conclusion is one of the assumptions | `assumption` | `apply assumption` | [7.3.3](module_07_EN.html#backward-assumption) |
| An assumption has a connective to take apart | `erule` | `apply (erule disjE)` | [7.4.1](module_07_EN.html#assumptions-erule) |
| Derive a new fact from an assumption | `drule` consumes the assumption, `frule` keeps it | `apply (drule mp)` | [7.4.3](module_07_EN.html#assumptions-drule) |
| Many steps of one kind | `intro`, `elim` | `apply (intro impI conjI)` | [7.4.4](module_07_EN.html#assumptions-intro) |
| You must choose the instance yourself | `rule_tac`, or `of` | `apply (rule_tac x = 3 in exI)` | [7.6.4](module_07_EN.html#quantifiers-inst) |

Where the goal permits, fix first and guess later. Apply `allI` and `exE`, which fix variables, before `exI`, `allE` and `spec`, which
can leave schematic variables to instantiate ([7.6.3](module_07_EN.html#quantifiers-order)).

### Induction and cases {#methods-induction}

| Method | What it does | Section |
|---|---|---|
| `induction n` | induction on `n`, following its datatype | [5.4.2](module_05_EN.html#induction-state) |
| `induction xs arbitrary: acc` | the same, for every value of `acc` at once | [11.2.2](module_11_EN.html#arbitrary) |
| `induction xs ys rule: merge.induct` | computation induction, following the recursion of `merge` | [11.5.3](module_11_EN.html#f-induct) |
| `induction rule: ev.induct` | in the examples, rule induction on the first matching `ev` premise | [11.6.2](module_11_EN.html#rule-induction) |
| `induction n rule: less_induct` | complete induction | [11.8](module_11_EN.html#complete) |
| `cases l` | one case per constructor | [8.3.1](module_08_EN.html#enumerations) |
| `cases "x < lo"` | the condition holds, or it does not | [10.5.1](module_10_EN.html#cases-bool) |
| `cases` | invert an inductive fact `I t` passed to it using the predicate’s cases rule | [11.6.3](module_11_EN.html#inversion) |

## Natural-deduction rules {#rules}

The rules of Module 6 and their names in Isabelle, with the statements as `thm` prints them
([7.2.2](module_07_EN.html#rules-table)). Question marks mark schematic variables.

| Rule | In words | Isabelle | Statement |
|---|---|---|---|
| [(∧I)](module_06_EN.html#and) | to prove A ∧ B, prove A and prove B | `conjI` | `⟦?P; ?Q⟧ ⟹ ?P ∧ ?Q` |
| [(∧E₁)](module_06_EN.html#and) | from A ∧ B, conclude A | `conjunct1` | `?P ∧ ?Q ⟹ ?P` |
| [(∧E₂)](module_06_EN.html#and) | from A ∧ B, conclude B | `conjunct2` | `?P ∧ ?Q ⟹ ?Q` |
| (∧E₁) and (∧E₂) at once | given A ∧ B, prove the goal with A and B as separate assumptions | `conjE` | `⟦?P ∧ ?Q; ⟦?P; ?Q⟧ ⟹ ?R⟧ ⟹ ?R` |
| [(∨I₁)](module_06_EN.html#or) | to prove A ∨ B, prove A | `disjI1` | `?P ⟹ ?P ∨ ?Q` |
| [(∨I₂)](module_06_EN.html#or) | to prove A ∨ B, prove B | `disjI2` | `?Q ⟹ ?P ∨ ?Q` |
| [(∨E)](module_06_EN.html#or) | prove the goal from A, and from B | `disjE` | `⟦?P ∨ ?Q; ?P ⟹ ?R; ?Q ⟹ ?R⟧ ⟹ ?R` |
| [(⟶I)](module_06_EN.html#imp) | assume A, prove B | `impI` | `(?P ⟹ ?Q) ⟹ ?P ⟶ ?Q` |
| [(⟶E)](module_06_EN.html#imp) | modus ponens: from A ⟶ B and A, conclude B | `mp` | `⟦?P ⟶ ?Q; ?P⟧ ⟹ ?Q` |
| (⟶E), elimination form | given A ⟶ B, prove A and then prove the goal assuming B | `impE` | `⟦?P ⟶ ?Q; ?P; ?Q ⟹ ?R⟧ ⟹ ?R` |
| [(¬I)](module_06_EN.html#not) | assume A, prove ⊥ | `notI` | `(?P ⟹ False) ⟹ ¬ ?P` |
| [(¬E)](module_06_EN.html#not) | from ¬A and A, conclude any formula, including ⊥ | `notE` | `⟦¬ ?P; ?P⟧ ⟹ ?R` |
| [(⊥E)](module_06_EN.html#not) | from ⊥, conclude any formula | `FalseE` | `False ⟹ ?P` |
| [(∀I)](module_06_EN.html#quantifiers) | prove P a for an arbitrary element with a fresh name a | `allI` | `(⋀x. ?P x) ⟹ ∀x. ?P x` |
| [(∀E)](module_06_EN.html#quantifiers) | from ∀x. P x, conclude P t for any term t of the right type | `spec` | `∀x. ?P x ⟹ ?P ?x` |
| (∀E), elimination form | given ∀x. P x, prove the goal assuming one instance P t | `allE` | `⟦∀x. ?P x; ?P ?x ⟹ ?R⟧ ⟹ ?R` |
| [(∃I)](module_06_EN.html#quantifiers) | from P t, conclude ∃x. P x | `exI` | `?P ?x ⟹ ∃x. ?P x` |
| [(∃E)](module_06_EN.html#quantifiers) | give a witness a fresh name a, assume P a and prove a goal that does not mention a | `exE` | `⟦∃x. ?P x; ⋀x. ?P x ⟹ ?Q⟧ ⟹ ?Q` |
| [(RAA)](module_06_EN.html#classical) | assume ¬A, prove ⊥ | `ccontr` | `(¬ ?P ⟹ False) ⟹ ?P` |
| (RAA), variant | assume ¬A, prove A | `classical` | `(¬ ?P ⟹ ?P) ⟹ ?P` |
| [(=I)](module_06_EN.html#equality) | reflexivity: t = t | `refl` | `?t = ?t` |
| [(=E)](module_06_EN.html#equality) | given s = t and P s, conclude P t | `subst` | `⟦?s = ?t; ?P ?s⟧ ⟹ ?P ?t` |
| (=E), right to left | the same, with the equation reversed | `ssubst` | `⟦?t = ?s; ?P ?s⟧ ⟹ ?P ?t` |
| no separate rule in Module 6 | prove A ⟷ B from both implications | `iffI` | `⟦?P ⟹ ?Q; ?Q ⟹ ?P⟧ ⟹ ?P = ?Q` |
| no separate rule in Module 6 | use A ⟷ B from left to right or from right to left, respectively | `iffD1`, `iffD2` | `⟦?Q = ?P; ?Q⟧ ⟹ ?P`, `⟦?P = ?Q; ?Q⟧ ⟹ ?P` |

Compare the same reasoning in apply scripts and Isar proofs ([10.7.2](module_10_EN.html#translate-rules)).
`ab`, `imp`, `a`, `b`, `na`, `all`, `pa` and `ex` are the names of facts A ∧ B, A ⟶ B, A, B, ¬ A, ∀x. P x,
P a and ∃x. P x. In `from a`, `a` names a fact. In `"P a"`, the same letter denotes a term.

| Rule | Apply step | Isar |
|---|---|---|
| (⟶I) | `rule impI` | `assume "A"` … `show "B"` |
| (⟶E) | `erule impE` | `from imp a have "B" by (rule mp)` |
| (∧I) | `rule conjI` | `from a b have "A ∧ B" by (rule conjI)` |
| (∧E₁), (∧E₂) | `erule conjE` | `from ab have "A" by (rule conjunct1)` or `from ab have "B" by (rule conjunct2)` |
| (∨I₁) | `rule disjI1` | `from a have "A ∨ B" by (rule disjI1)` |
| (∨E) | `erule disjE` | `from ‹A ∨ B› show "C" proof` … `next` … `qed` |
| (¬I) | `rule notI` | `assume "A"` … `show False` |
| (¬E) | `erule notE` | `from na a show False by (rule notE)` |
| (∀I) | `rule allI` | `fix x` … `show "P x"` |
| (∀E) | `erule allE` | `from all have "P a" by (rule spec)` |
| (∃I) | `rule exI` | `from pa have "∃x. P x" by (rule exI)` |
| (∃E) | `erule exE` | `from ex obtain a where "P a" by blast` |
| (RAA) | `rule ccontr` | `proof (rule ccontr)` `assume "¬ A"` … `show False` |

## Isar {#isar}

The first proof from Module 10 uses forward natural deduction. The second uses a chain of equations
in the induction step. It assumes that `mysum :: "nat list ⇒ nat"` has been defined as in Section 10.6.

```text
lemma "A ∧ B ⟶ B ∧ A"
proof (rule impI)
  assume ab: "A ∧ B"
  have b: "B" using ab by blast
  have a: "A" using ab by blast
  show "B ∧ A" using b a by blast
qed
```

```text
lemma "mysum (xs @ ys) = mysum xs + mysum ys"
proof (induction xs)
  case Nil
  show ?case by simp
next
  case (Cons x xs)
  have "mysum ((x # xs) @ ys) = x + mysum (xs @ ys)" by simp
  also have "… = x + (mysum xs + mysum ys)" using Cons.IH by simp
  also have "… = mysum (x # xs) + mysum ys" by simp
  finally show ?case .
qed
```

| Element | What it does | Section |
|---|---|---|
| `proof (rule r)` | starts a block by applying the rule r | [10.2.6](module_10_EN.html#shape-start) |
| `proof` | starts with the standard method, which takes the goal and any chained facts into account | [10.2.6](module_10_EN.html#shape-start) |
| `proof -` | starts a block without applying a rule | [10.2.5](module_10_EN.html#shape-assms) |
| `qed` | finishes remaining goals by assumption and closes the block. A proved `show` must also fit a pending goal | [10.2.1](module_10_EN.html#shape-blocks) |
| `assume ab: "A ∧ B"` | assumes a premise of the goal, under a name | [10.2.1](module_10_EN.html#shape-blocks) |
| `fix x` | takes an arbitrary value x | [10.2.4](module_10_EN.html#shape-fix) |
| `have b: "B"` | states an intermediate claim to prove separately | [10.2.2](module_10_EN.html#shape-have) |
| `show "B ∧ A"` | states a claim to prove in order to solve a pending goal | [10.2.1](module_10_EN.html#shape-blocks) |
| `next` | separates the proofs of different goals or cases | [10.2.3](module_10_EN.html#shape-nested) |
| `then` | passes `this`, the last fact, to the next claim (`from this`) | [10.3.1](module_10_EN.html#facts-then) |
| `from a`, `with a`, `using a` | pass the facts before the claim with `from` or after it with `using`. `with a` means `from a this` | [10.3.2](module_10_EN.html#facts-names) |
| `note both = b a` | collects facts under a name | [10.3.2](module_10_EN.html#facts-names) |
| `hence`, `thus` | old forms of `then have` and `then show` | [10.3.2](module_10_EN.html#facts-names) |
| `obtain a where "admin a"` | introduces a witness for an existential fact (∃E) | [10.3.4](module_10_EN.html#facts-obtain) |
| `moreover` … `ultimately` | collects facts, then passes them all | [10.3.5](module_10_EN.html#facts-moreover) |
| `also` … `finally` | chains equations or inequalities by transitivity. `…` stands for the previous right-hand side | [10.4.1](module_10_EN.html#calc-eq) |
| `.`, `..` | `by this` uses the supplied facts directly. `by standard` tries one standard step | [10.4.1](module_10_EN.html#calc-eq), [10.7.1](module_10_EN.html#translate-nd) |
| `assms`, `assms(i)` | all the lemma’s `assumes` facts, or the i-th one (numbered from 1) | [10.2.5](module_10_EN.html#shape-assms) |
| `proof (cases "x < lo")` | `case True` … `next` `case False` | [10.5.1](module_10_EN.html#cases-bool) |
| `proof (cases xs)` | `case Nil` … `next` `case (Cons z zs)` | [10.5.2](module_10_EN.html#cases-datatype) |
| `consider (below) "x < lo"` … | your own cases, then `proof cases` and `case below` | [10.5.4](module_10_EN.html#cases-consider) |
| `proof (induction xs)` | `case Nil`, `case (Cons x xs)`, with `?case` | [10.6.1](module_10_EN.html#induction-skeleton) |
| `Cons.IH`, `Cons.prems` | the induction hypothesis; the premises of the claim | [10.6.2](module_10_EN.html#induction-names) |
| `ev_SS.hyps`, `"3.IH"(1)` | the premise of rule `ev_SS`, and the first induction hypothesis of case 3 (quote the entire fact name) | [11.6.2](module_11_EN.html#rule-induction), [11.5.3](module_11_EN.html#f-induct) |

With no chained facts, `proof` normally chooses an introduction rule for these goals. If no rule fits, try `proof -` or specify the rule ([10.2.6](module_10_EN.html#shape-start)):

| Goal | Standard rule | Inside the block |
|---|---|---|
| `A ⟶ B` | `impI` | `assume "A"` … `show "B"` |
| `A ∧ B` | `conjI` | `show "A"` … `next` … `show "B"` |
| `A ⟷ B` | `iffI` | `assume "A"` … `show "B"` `next` `assume "B"` … `show "A"` |
| `¬ A` | `notI` | `assume "A"` … `show False` |
| `∀x. P x` | `allI` | `fix x` … `show "P x"` |
| `∃x. P x` | `exI` | `show "P t"` for a witness t of your choice |

## Induction {#induction}

Choose the induction from the shape of the goal ([11.9](module_11_EN.html#choose)):

| The goal is about | Use | In Isabelle | Section |
|---|---|---|---|
| a function defined by one equation per constructor | structural induction | `induction xs` | [5.5](module_05_EN.html#structural) |
| a function whose recursion changes another argument | structural induction, generalised | `induction xs arbitrary: acc` | [11.2.2](module_11_EN.html#arbitrary) |
| a function with its own pattern of recursion | computation induction | `induction xs ys rule: f.induct` | [11.5.3](module_11_EN.html#f-induct) |
| a premise `I x` with `I` defined by `inductive` | rule induction | `induction rule: I.induct` | [11.6.2](module_11_EN.html#rule-induction) |
| the possible last rules deriving an inductive fact `I t` | rule inversion | `cases`, `inductive_cases` | [11.6.3](module_11_EN.html#inversion) |
| a step that needs some smaller value | complete induction | `induction n rule: less_induct` | [11.8](module_11_EN.html#complete) |

- First try `by (induction xs) auto`, on the argument that the function takes apart
  ([5.4.3](module_05_EN.html#by-induction), [5.5.1](module_05_EN.html#list-induction)).
- Read `⋀n.` as “for an arbitrary n”. In a simple induction step, look for the induction hypothesis (IH) to the left of
  `⟹` ([5.4.2](module_05_EN.html#induction-state)).
- Here, without explicit arguments or chained facts, rule induction uses the first matching premise. Use variables for the arguments you induct over. For constants, retain their values with equations or supply the terms explicitly to `induction`
  ([11.7.1](module_11_EN.html#closure), [11.7.2](module_11_EN.html#constants)).
- The cases are named after the constructors (`Nil`, `Cons`, `0`, `Suc`), the rules (`ev_0`, `ev_SS`), the
  equations (`1`, `2`, `3`), or `less` for `less_induct` ([10.6.1](module_10_EN.html#induction-skeleton),
  [11.8](module_11_EN.html#complete)).

When the induction gets stuck, read the goal that is left and compare the induction hypothesis with the
conclusion ([11.9](module_11_EN.html#choose)):

| The stuck goal shows | Remedy | Section |
|---|---|---|
| a term that no equation can rewrite | prove the missing lemma first and mark it `[simp]` only if suitable for automatic rewriting | [5.5.3](module_05_EN.html#lemmas), [11.3](module_11_EN.html#lemmas) |
| the IH fixes an argument (`0`, `[]`, `acc`) that the conclusion needs with another value | replace a constant by a variable in the claim if needed. Generalise the free variable with `arbitrary:` | [11.2](module_11_EN.html#generalise) |
| an IH that is true but says too little | strengthen the claim | [11.2.3](module_11_EN.html#strengthen), [5.6](module_05_EN.html#strong) |
| an IH about the wrong argument | induction on another variable, or computation induction | [5.5.1](module_05_EN.html#list-induction), [11.5](module_11_EN.html#computation) |
| goals that make no sense after rule induction | use variables and equations to retain the constraints, or use `induction t rule: …` | [11.7.2](module_11_EN.html#constants) |
| an inductive fact whose argument starts with a constructor | rule inversion | [11.6.3](module_11_EN.html#inversion) |

## Isabelle/jEdit {#jedit}

### Panels {#jedit-panels}

| Panel | Default location | What it shows | Section |
|---|---|---|---|
| **Output** | bottom | the messages of the command at the cursor; tick **Proof state** to see goals there | [1.6](module_01_EN.html#tour) |
| **State** | right | the proof state, independently of the **Proof state** checkbox in the Output panel | – |
| **Theories** | right | **Prover: ready**, and the progress of each open theory | [1.6](module_01_EN.html#tour) |
| **Documentation** | left | the manuals; **prog-prove** is the tutorial Part III follows | [1.6](module_01_EN.html#tour) |
| **Symbols** | bottom | a palette of symbols to click and insert | [1.6](module_01_EN.html#tour) |
| **Query** | bottom | the **Find Theorems** tab, with a **Find:** field and an **Apply** button | [9.6](module_09_EN.html#find) |
| **Sledgehammer** | bottom | **Apply** runs the provers, **Cancel** stops them; click a proof to insert it | [9.8](module_09_EN.html#sledgehammer) |
| **File Browser** | left | generated code, under `isabelle-export:` | [8.8](module_08_EN.html#codegen) |

### Keys and mouse {#jedit-keys}

| Keys | Action | Section |
|---|---|---|
| hover over underlined text | shows its message | [1.6](module_01_EN.html#tour) |
| <kbd>Ctrl</kbd> and hover over a name | shows details such as the type. Click to jump to the definition when linked | [1.6](module_01_EN.html#tour) |
| <kbd>Tab</kbd> | accepts a completion, such as a symbol | [1.6](module_01_EN.html#tour) |
| <kbd>Ctrl</kbd>+<kbd>S</kbd> | saves the theory | [1.7.5](module_01_EN.html#first-refute) |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> | shows the tooltip at the cursor | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> | shows the message at the cursor | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd> | lists the messages of the current line | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> | jumps to the first error, the last error | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd>, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> | jumps to the next error, the previous error | – |

On macOS, use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd>.

### Signs to read {#jedit-signs}

| You see | It means | Section |
|---|---|---|
| a blue **i** in the gutter | information, for example from Auto Quickcheck or Auto solve_direct | [1.7.5](module_01_EN.html#first-refute) |
| a red **!** and a red underline | an error in that command | [1.7.5](module_01_EN.html#first-refute) |
| ⌂ in a message | a link to the position the message is about | [1.7.5](module_01_EN.html#first-refute) |
| a blue variable name in a term (default colours) | a free variable, perhaps a misspelt constant | [8.1.2](module_08_EN.html#terms) |
| a line starting with `theorem` above a failed proof | the statement was printed even though the proof failed. Inspect the first error | [1.7.5](module_01_EN.html#first-refute) |
| **Proof outline with cases:** | a skeleton for the proof; click it to insert it | [10.5.1](module_10_EN.html#cases-bool) |
