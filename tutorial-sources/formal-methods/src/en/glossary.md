---
title: Glossary
lead: Every term the series defines, in alphabetical order, with a short definition, its Chinese equivalent and the sections that explain it.
---

A term with two meanings lists both. Symbols and notation are in the [cheat sheet](cheatsheet_EN.html#notation), and Isabelle's messages in [Troubleshooting](troubleshooting_EN.html). The numbers in the last column are sections of the modules: 7.2.1 is Module 7, Section 7.2.1.

[A](#g-a) · [B](#g-b) · [C](#g-c) · [D](#g-d) · [E](#g-e) · [F](#g-f) · [G](#g-g) · [H](#g-h) · [I](#g-i) · [K](#g-k) · [L](#g-l) · [M](#g-m) · [N](#g-n) · [O](#g-o) · [P](#g-p) · [Q](#g-q) · [R](#g-r) · [S](#g-s) · [T](#g-t) · [U](#g-u) · [V](#g-v) · [W](#g-w)

## Terms from A to Z {#terms}

<div class="section-anchor" id="g-a"></div>

### A

| Term | Meaning | Section |
|---|---|---|
| **abstract syntax**<br>抽象语法 | The structure of a program without details such as spaces and redundant parentheses. In Module 14 a datatype represents expressions as trees with constants and variables at the leaves. | [14.2.1](module_14_EN.html#syntax) |
| **abstraction function**<br>抽象函数 | A function that maps each concrete value or state to the abstract one it represents, such as `set_of` from search trees to sets. | [12.5.1](module_12_EN.html#bst-trees), [13.7.1](module_13_EN.html#two-models) |
| **accumulator**<br>累加器 | An argument that carries a partial result through recursive calls. In an induction, `arbitrary:` lets the induction hypothesis cover a changed accumulator. | [11.1.1](module_11_EN.html#running-total) |
| **affirming the consequent**<br>肯定后件 | Inferring A from A ⟶ B and B. This fails when A is false and B is true. | [2.6](module_02_EN.html#consequence) |
| **α-equivalent**<br>α 等价的 | Two formulas are α-equivalent if they differ only by consistent renaming of bound variables without capture. For example, ∃y. R x y and ∃z. R x z have the same meaning. | [3.5.2](module_03_EN.html#substitution) |
| **antecedent**<br>前件 | In A ⟶ B, the formula A; B is the consequent. | [2.1](module_02_EN.html#connectives) |
| **antisymmetric**<br>反对称的 | A relation R is antisymmetric if (x, y) ∈ R and (y, x) ∈ R imply x = y. | [4.2.3](module_04_EN.html#rel-props) |
| **application**<br>函数应用 | Applying a function f to an argument a, written `f a`. Application groups to the left, so `f x y` means `(f x) y`. Group a compound argument with parentheses, as in `f (g x)`. | [8.2.1](module_08_EN.html#lambda) |
| **apply script**<br>apply 脚本 | A proof written as a sequence of `apply` steps that ends with `done`. | [5.4.2](module_05_EN.html#induction-state) |
| **Archive of Formal Proofs**<br>形式化证明档案库 | An online library of checked Isabelle developments. | [1.4](module_01_EN.html#trust) |
| **argument**<br>论证 | Premises together with a conclusion. An argument is valid if its conclusion is a logical consequence of its premises. | [2.6](module_02_EN.html#consequence) |
| **arity**<br>元数 | (1) The number of arguments of a symbol. (2) An Isabelle type arity says which class a constructed type belongs to when its arguments meet specified constraints. `No type arity light :: numeral` means `light` is missing the required class membership. | [3.2](module_03_EN.html#language), [8.6.2](module_08_EN.html#classes) |
| **assignment**<br>赋值 | A choice of a domain element for each variable. In a fixed structure, the truth of an open formula can depend on the values assigned to its free variables. | [3.3](module_03_EN.html#structures) |
| **assumption**<br>假设 | A formula you may use without proving it: a leaf of a derivation, or a formula before ⟹ in a subgoal. | [6.2](module_06_EN.html#systems), [7.1.2](module_07_EN.html#meta-goals) |
| **atom (atomic proposition)**<br>原子命题（原子） | A proposition that is not built from other propositions, written as a name such as A or `fire`. | [2.1](module_02_EN.html#connectives) |
| **atomic formula**<br>原子公式 | In predicate logic, a predicate applied to terms, P t₁ … tₙ, or an equation t₁ = t₂ between terms. | [3.2.2](module_03_EN.html#atoms) |
| **auxiliary lemma**<br>辅助引理 | A lemma that supplies a fact needed in a larger proof. A remaining subgoal often suggests which fact to prove first. | [11.3](module_11_EN.html#lemmas), [14.5.1](module_14_EN.html#paper) |
| **axiom**<br>公理 | An inference rule without premises. | [6.2](module_06_EN.html#systems) |

<div class="section-anchor" id="g-b"></div>

### B

| Term | Meaning | Section |
|---|---|---|
| **backward search**<br>反向搜索 | Looking for a proof from the goal backwards. Choose a rule whose conclusion matches the goal and make its premises the new subgoals. Isabelle also supports forward reasoning. | [6.7](module_06_EN.html#search) |
| **bad row**<br>坏行 | A row of a truth table in which every premise is true and the conclusion false. An argument is valid exactly when it has no bad row. | [2.6](module_02_EN.html#consequence) |
| **base case**<br>基础情形 | The case of a recursive definition or an induction that does not use the function or the hypothesis, such as 0 or the empty list. | [5.1.2](module_05_EN.html#nat-functions), [5.3.1](module_05_EN.html#principle) |
| **base type**<br>基本类型 | A type that takes no type arguments, such as `bool`, `nat` or `int`. | [8.1.1](module_08_EN.html#types) |
| **β-reduction**<br>β 归约 | Applying `λx. t` to a gives t with a substituted for each free occurrence of x, avoiding variable capture. | [8.2.1](module_08_EN.html#lambda) |
| **biconditional**<br>双条件 | A ⟷ B, read "A if and only if B": true when A and B have the same truth value. Module 2 calls it equivalence; Isabelle prints it as `=`. | [2.1](module_02_EN.html#connectives) |
| **bijective**<br>双射的 | Both injective and surjective: the function pairs the elements of two sets one to one. Isabelle writes `bij f`. | [4.6.2](module_04_EN.html#inj-surj) |
| **binary search tree**<br>二叉搜索树 | A binary tree that stores keys so that the keys in the left subtree of a node are smaller than the node's key and those in the right subtree larger; its operations must preserve this invariant. | [12.5](module_12_EN.html#bst) |
| **binary tree**<br>二叉树 | Either empty, or a node that holds an element and two smaller trees, its left and right subtrees. | [5.2.2](module_05_EN.html#trees) |
| **bound variable**<br>约束变元 | A variable occurrence governed by a binder, such as a quantifier. Consistently renaming the binder and the occurrences it binds to a fresh name preserves meaning. | [3.2.4](module_03_EN.html#scope) |
| **bounded quantifier**<br>有界量词 | A quantifier restricted to a set. ∀x ∈ A. P x abbreviates ∀x. x ∈ A ⟶ P x, whereas ∃x ∈ A. P x abbreviates ∃x. x ∈ A ∧ P x. | [4.2.3](module_04_EN.html#rel-props) |

<div class="section-anchor" id="g-c"></div>

### C

| Term | Meaning | Section |
|---|---|---|
| **calculation**<br>计算推理 | In Isar, a chain of proved steps combined by transitivity rules, often using `also` and `finally`. For example, x = y and y ≤ z give x ≤ z. | [10.4.1](module_10_EN.html#calc-eq) |
| **call by value**<br>传值调用 | An order of evaluation that evaluates the arguments of a call before the call itself. | [5.1.3](module_05_EN.html#rewriting) |
| **Cantor's theorem**<br>康托尔定理 | No function maps a set onto its power set, so some sets are larger than others. The proof is the diagonal argument. | [4.7.4](module_04_EN.html#cantor) |
| **cardinality**<br>基数 | The size of a set A, written \|A\|. For finite A, Isabelle’s `card A` counts its elements. For infinite A, `card A` returns 0 by convention. | [4.7.1](module_04_EN.html#finite) |
| **Cartesian product**<br>笛卡儿积 | A × B, the set of all pairs (a, b) with a ∈ A and b ∈ B. | [4.2.1](module_04_EN.html#products) |
| **case analysis**<br>情形分析 | A proof that splits into cases that together cover every possibility, and proves the claim in each. | [6.1](module_06_EN.html#informal), [10.5](module_10_EN.html#cases) |
| **case expression**<br>case 表达式 | A term that takes a value apart by matching it against patterns, with one branch per pattern, such as a `case` on an option with branches for `None` and `Some x`. | [8.3.4](module_08_EN.html#case) |
| **case split**<br>情形拆分 | Reasoning separately about the branches of an `if` or `case` expression. By default `simp` can split an `if` in the conclusion. For a datatype, supply the relevant split rule with `split:`. | [9.3.3](module_09_EN.html#splits) |
| **CDCL (conflict-driven clause learning)**<br>冲突驱动子句学习（CDCL） | A SAT solver analyses a conflict and learns a clause implied by the original formula. While retained, the clause rules out the conflicting combination of assignments. | [2.8](module_02_EN.html#sat) |
| **classical logic**<br>经典逻辑 | The logic in which A ∨ ¬A holds for every A. Natural deduction needs (RAA), or an equivalent rule, to derive it. | [6.5](module_06_EN.html#classical) |
| **classical reasoner**<br>经典推理器 | Isabelle’s proof search machinery for classical logic. Methods such as `blast`, `auto`, `force` and `fastforce` use it with different search strategies and amounts of simplification. | [7.9](module_07_EN.html#blast), [9.4](module_09_EN.html#classical) |
| **clause**<br>子句 | A disjunction of literals, such as ¬A ∨ B ∨ ¬C; a single literal counts as a clause too. | [2.7](module_02_EN.html#normal-forms) |
| **closure**<br>闭包 | The smallest relation that contains R and has a given property: reflexive, symmetric or transitive. | [4.5.1](module_04_EN.html#closure-def) |
| **code generation**<br>代码生成 | Translating executable HOL definitions into Standard ML, OCaml, Haskell or Scala with `export_code`. The `value` command can use this machinery to evaluate terms. | [8.8](module_08_EN.html#codegen) |
| **codomain**<br>陪域 | For a function f : A → B, the set B. | [4.6.1](module_04_EN.html#fun-def) |
| **compiler**<br>编译器 | A program that translates programs of one language into another, here arithmetic expressions into code for a stack machine. | [14.4](module_14_EN.html#compiler) |
| **compiler correctness**<br>编译器正确性 | Running the compiled code agrees with the meaning of the source: here, `exec (compile e) s stk = eval e s # stk`. | [14.4.2](module_14_EN.html#correct) |
| **complement**<br>补集 | −A, the elements of the type that are not in A. Isabelle writes `- A`. | [4.1.2](module_04_EN.html#sets-ops) |
| **complete**<br>完备的 | A proof system is complete if it derives every logical consequence. A proof method is complete for a logic if, given unlimited time, it proves every valid formula of it. | [6.3](module_06_EN.html#soundness), [9.4.1](module_09_EN.html#blast) |
| **complete induction**<br>完全归纳法 | Another name for strong induction: the step may use the claim for every smaller value. In Isabelle, `rule: less_induct`. | [5.6](module_05_EN.html#strong), [11.8](module_11_EN.html#complete) |
| **completeness theorem**<br>完备性定理 | Gödel's theorem (1929/1930) that every valid first-order formula can be proved. | [3.9](module_03_EN.html#decidability) |
| **composition**<br>复合 | R O S takes an R-step followed by an S-step. For functions, (g ∘ f) x = g (f x), read "g after f". | [4.2.4](module_04_EN.html#rel-ops), [4.6.3](module_04_EN.html#inverse) |
| **compositional**<br>组合式的 | A semantics is compositional when the meaning of a compound expression depends only on its constructor and the meanings of its immediate parts. | [14.2.2](module_14_EN.html#eval) |
| **computation induction**<br>计算归纳 | Induction following a function’s recursive calls. The `rule: f.induct` option gives cases for the defining patterns after overlaps are resolved and hypotheses for recursive calls. | [11.5.3](module_11_EN.html#f-induct) |
| **conclusion**<br>结论 | The formula reached by an argument, rule or derivation. In a subgoal with premises it follows the last outer ⟹. | [2.6](module_02_EN.html#consequence), [6.2](module_06_EN.html#systems) |
| **concrete syntax**<br>具体语法 | The text of a program, with its parentheses and spaces, as opposed to its abstract syntax. | [14.2.1](module_14_EN.html#syntax) |
| **conditional rewrite rule**<br>条件重写规则 | A rule H ⟹ l = r, which the simplifier uses only after it has proved the condition H by simplification. | [9.3.1](module_09_EN.html#conditional) |
| **conjunction**<br>合取 | A ∧ B, read "A and B": true when both are true. | [2.1](module_02_EN.html#connectives) |
| **conjunctive normal form (CNF)**<br>合取范式 | A conjunction of clauses, such as (A ∨ ¬B) ∧ (¬A ∨ C ∨ D) ∧ ¬C. SAT solvers work on it. | [2.7.2](module_02_EN.html#cnf-dnf) |
| **connective**<br>联结词 | A symbol that builds a larger formula from smaller ones: ¬, ∧, ∨, ⟶ and ⟷. | [2.1](module_02_EN.html#connectives) |
| **consequent**<br>后件 | In A ⟶ B, the formula B. | [2.1](module_02_EN.html#connectives) |
| **consistent**<br>一致的 | A set of requirements is consistent if their conjunction is satisfiable: some valuation makes all of them true. | [2.9](module_02_EN.html#requirements) |
| **constant**<br>常量 | A symbol that names a single object, such as `alice` or 0. In Isabelle, a name that has been defined or declared, as opposed to a variable. | [3.2](module_03_EN.html#language) |
| **constant folding**<br>常量折叠 | An optimisation that evaluates constant subexpressions at compile time. The pass in Module 14 also performs a separate algebraic simplification, replacing x + 0 by x. | [14.6.1](module_14_EN.html#folding) |
| **constructor**<br>构造子 | A symbol used to build values of a datatype. List constructors are `[]` and `#`. A constructor with no arguments, such as `Red`, is itself a value. | [5.2.2](module_05_EN.html#trees), [8.3.1](module_08_EN.html#enumerations) |
| **contingent**<br>可满足但非有效的 | A formula that is satisfiable but not a tautology: true in some rows of its truth table and false in others. | [2.4](module_02_EN.html#classify) |
| **contradiction**<br>矛盾式 | A formula that is true under no valuation; also called unsatisfiable. | [2.4](module_02_EN.html#classify) |
| **contrapositive**<br>逆否命题 | The contrapositive of A ⟶ B is ¬B ⟶ ¬A. The two are equivalent in classical logic. | [6.1](module_06_EN.html#informal) |
| **converse (of a relation)**<br>逆关系 | R⁻¹, which reverses every pair of R. Isabelle writes `r¯`. | [4.2.4](module_04_EN.html#rel-ops) |
| **converse (of an implication)**<br>逆命题 | The converse of A ⟶ B is B ⟶ A. They are not equivalent in general. Proving the converse by mistake is a common error. | [6.1](module_06_EN.html#informal) |
| **corollary**<br>推论 | A fact that follows directly from a theorem. In Isabelle the command `corollary` means the same as `lemma`; the name only tells the reader. | [11.7.3](module_11_EN.html#grammar), [14.5.4](module_14_EN.html#isar) |
| **correctness theorem**<br>正确性定理 | A theorem stating how an implementation meets its specification for every input satisfying the stated preconditions. | [12.1](module_12_EN.html#verify) |
| **countable**<br>可数的 | A set is countable if there is an injective function from it to ℕ: it is finite, or its elements can be listed as a₀, a₁, a₂, … | [4.7.3](module_04_EN.html#countable) |
| **counterexample**<br>反例 | A case that refutes a claim, such as a valuation, values of the free variables or a run reaching a bad state. | [2.4](module_02_EN.html#classify), [13.3](module_13_EN.html#invariants) |
| **counterexample to induction**<br>归纳反例 | A state satisfying a candidate invariant and an enabled step leading to a state that violates it. This refutes the induction step. The starting state might be unreachable. | [13.5.1](module_13_EN.html#fails) |
| **counterexample trace**<br>反例轨迹 | A run, written as a list of events, from an initial state to a state that violates a property. | [4.5.2](module_04_EN.html#reachability), [13.6](module_13_EN.html#traces) |
| **countermodel**<br>反模型 | A structure, with an assignment for the free variables, in which a formula is false. One countermodel refutes validity. | [3.4](module_03_EN.html#validity) |
| **Curry–Howard correspondence**<br>柯里–霍华德对应 | Intuitionistic proofs can be read as programs: a proof of A ⟶ B is a function from evidence for A to evidence for B. Rocq and Lean are built on this idea. | [6.5.1](module_06_EN.html#intuitionistic) |
| **currying**<br>柯里化 | Writing a function of several arguments as a function that takes the first argument and returns a function of the rest, after the logician Haskell Curry. | [8.2.2](module_08_EN.html#currying) |

<div class="section-anchor" id="g-d"></div>

### D

| Term | Meaning | Section |
|---|---|---|
| **data refinement**<br>数据精化 | Showing that a concrete representation implements an abstract model. Establish the representation invariant initially, then show that each operation preserves it and agrees with the abstract operation under the abstraction function. | [12.6.1](module_12_EN.html#refine-pattern) |
| **datatype**<br>数据类型 | A type whose values are built from constructors; values built differently are different. It is defined with the command `datatype`. | [5.2.2](module_05_EN.html#trees), [8.3.1](module_08_EN.html#enumerations) |
| **De Morgan's laws**<br>德摩根律 | ¬(A ∧ B) ≡ ¬A ∨ ¬B and ¬(A ∨ B) ≡ ¬A ∧ ¬B. | [2.5](module_02_EN.html#equivalence) |
| **decidable**<br>可判定的 | A question is decidable if some algorithm answers it correctly for every input and always terminates. | [3.9](module_03_EN.html#decidability) |
| **decision problem**<br>判定问题 | A yes-or-no question about inputs, such as whether a number is prime. With inputs encoded as natural numbers, the yes-instances form a subset of ℕ. | [4.7.4](module_04_EN.html#cantor) |
| **decision procedure**<br>判定过程 | An algorithm that terminates with a correct answer for every input in its class. Isabelle’s `presburger` method handles validity in Presburger arithmetic. | [9.5](module_09_EN.html#arith) |
| **denying the antecedent**<br>否定前件 | Concluding ¬B from A ⟶ B and ¬A: an invalid argument form. | [2.6](module_02_EN.html#consequence) |
| **derivable**<br>可推导的 | Γ ⊢ A, "A is derivable from Γ": some derivation has the conclusion A and all its open assumptions in Γ. | [6.2](module_06_EN.html#systems) |
| **derivation**<br>推导 | A tree of formulas in which every formula is an assumption or follows from the formulas directly above it by a rule. | [6.2](module_06_EN.html#systems), [11.6.1](module_11_EN.html#ev) |
| **destruction rule**<br>析构规则 | A rule that derives a part or instance of its major premise, as in `conjunct1`, `mp` or `spec`. In Isabelle, `drule` consumes the selected assumption and `frule` keeps it. | [7.2.3](module_07_EN.html#rules-shapes) |
| **diagonal argument**<br>对角线论证 | For f mapping A into its power set, let D contain precisely those x ∈ A with x ∉ f x. For each x ∈ A, D and f x disagree at x, so f misses D. | [4.7.4](module_04_EN.html#cantor) |
| **difference**<br>差集 | A − B, the elements of A that are not in B. | [4.1.2](module_04_EN.html#sets-ops) |
| **discharge**<br>解除（假设） | A rule such as (⟶I) discharges an assumption: the conclusion no longer depends on it. A discharged assumption is written [A]¹. | [6.4.2](module_06_EN.html#imp) |
| **disjoint**<br>不相交的 | Two sets are disjoint if they have no element in common: A ∩ B = ∅. | [4.1.2](module_04_EN.html#sets-ops) |
| **disjunction**<br>析取 | A ∨ B, read "A or B": true when at least one of them is true. | [2.1](module_02_EN.html#connectives) |
| **disjunctive normal form (DNF)**<br>析取范式 | A disjunction of conjunctions of literals, such as (A ∧ ¬B) ∨ (¬A ∧ C) ∨ D. | [2.7.2](module_02_EN.html#cnf-dnf) |
| **disjunctive syllogism**<br>析取三段论 | From A ∨ B and ¬A, conclude B: a valid argument form. | [2.6](module_02_EN.html#consequence) |
| **domain (of a function)**<br>定义域 | For a function f : A → B, the set A. | [4.6.1](module_04_EN.html#fun-def) |
| **domain (of a structure)**<br>论域 | The non-empty set of objects over which the variables range. | [3.3](module_03_EN.html#structures) |
| **DPLL procedure**<br>DPLL 算法 | A search procedure underlying many SAT solvers. It uses unit propagation and decisions. After a conflict it backtracks to the latest decision with an untried alternative, if one exists. | [2.8](module_02_EN.html#sat) |
| **dual**<br>对偶 | For an identity in the set laws of Module 4, interchange ∪ with ∩ and ∅ with UNIV, keeping complements unchanged. The resulting identity is valid too. | [4.1.3](module_04_EN.html#sets-laws) |

<div class="section-anchor" id="g-e"></div>

### E

| Term | Meaning | Section |
|---|---|---|
| **effect**<br>效果 | How an event changes the state of a state machine. | [13.1](module_13_EN.html#machines) |
| **eigenvariable**<br>本征变元 | The name a in the rules (∀I) and (∃E). It must be fresh: this is the eigenvariable condition. | [6.6](module_06_EN.html#quantifiers) |
| **element**<br>元素 | A member of a set: x ∈ A means that x is an element of A. | [4.1.1](module_04_EN.html#sets-notation) |
| **elimination rule**<br>消去规则 | A rule for using a formula headed by a connective or quantifier. In Isabelle, `erule` can match a rule such as `disjE` against an assumption and leave the corresponding cases to prove. | [6.4](module_06_EN.html#connectives), [7.2.3](module_07_EN.html#rules-shapes) |
| **empty set**<br>空集 | ∅, the set without elements. Isabelle writes `{}`. | [4.1.1](module_04_EN.html#sets-notation) |
| **enumeration**<br>枚举类型 | A datatype whose constructors take no arguments, such as the four states of a traffic light. | [8.3.1](module_08_EN.html#enumerations) |
| **equisatisfiable**<br>等可满足的 | Two formulas are equisatisfiable if one is satisfiable exactly when the other is. | [2.7.2](module_02_EN.html#cnf-dnf) |
| **equivalence class**<br>等价类 | The set of the elements related to x by an equivalence relation, written [x]. | [4.3](module_04_EN.html#equivalence) |
| **equivalence relation**<br>等价关系 | A relation that is reflexive, symmetric and transitive. Its equivalence classes form a partition. | [4.3](module_04_EN.html#equivalence) |
| **evaluation**<br>求值 | Computing the result of an expression. In the examples on rewriting, evaluation uses defining equations to reduce a closed expression to a value. | [5.1.3](module_05_EN.html#rewriting) |
| **event**<br>事件 | A kind of state-machine step, such as pressing a button. Its guard determines when it is enabled and its effect describes the resulting state. | [13.1](module_13_EN.html#machines) |
| **existential quantifier**<br>存在量词 | ∃: ∃x. φ says that φ holds for at least one x. | [3.2.3](module_03_EN.html#quantifiers) |
| **extensionality**<br>外延性 | Two sets are equal when they have the same elements. | [4.1.1](module_04_EN.html#sets-notation) |

<div class="section-anchor" id="g-f"></div>

### F

| Term | Meaning | Section |
|---|---|---|
| **fact**<br>事实 | In Isar, a statement available to a proof, such as an assumption, the result of `have` or `show`, or a lemma. | [10.3.1](module_10_EN.html#facts-then) |
| **fairness**<br>公平性 | A restriction on the runs we consider. For example, weak fairness for an event requires that if the event stays enabled, it must eventually occur. Liveness proofs often use such assumptions. | [13.8.1](module_13_EN.html#liveness) |
| **falsum (⊥)**<br>恒假（⊥） | ⊥, read "bottom" or "falsum": the formula that is false in every valuation and every structure. Isabelle writes `False`. | [6.4.5](module_06_EN.html#not) |
| **finite model**<br>有限模型 | A first-order model with a finite domain. Nitpick tries finite domains for type variables when seeking counterexamples. Infinite types may require approximation. | [9.7.2](module_09_EN.html#nitpick) |
| **fixed variable**<br>固定变元 | A variable bound by ⋀ in a subgoal, or introduced by `fix` in Isar. It stands for an arbitrary value, and unification never replaces it. Isabelle also calls it a parameter. | [7.6.1](module_07_EN.html#quantifiers-all), [10.2.4](module_10_EN.html#shape-fix) |
| **formal language**<br>形式语言 | A language whose well-formed expressions are specified by precise rules. An unambiguous grammar gives each expression a unique parse. | [1.2](module_01_EN.html#formal) |
| **formal method**<br>形式化方法 | A way of specifying or verifying a system in a language with a precise mathematical meaning, so that claims about the system can be checked by calculation or proof. | [1.2](module_01_EN.html#formal) |
| **formal specification**<br>形式化规约 | A specification written in a formal language. | [1.2](module_01_EN.html#formal) |
| **formula**<br>公式 | An expression built by the formation rules: from atoms (or atomic formulas), `True` and `False`, with the connectives and, in predicate logic, the quantifiers. | [2.2.1](module_02_EN.html#formation), [3.2.3](module_03_EN.html#quantifiers) |
| **forward chaining**<br>正向链接 | In Isar, passing facts to the next claim, whose proof method then receives them; `then`, `from` and `with` do it. | [10.3.1](module_10_EN.html#facts-then) |
| **free variable**<br>自由变元 | An occurrence of a variable outside the scope of any binder for it. In a standalone Isabelle lemma, a free variable such as x normally stands for an arbitrary value of its type. | [3.2.4](module_03_EN.html#scope), [8.1.2](module_08_EN.html#terms) |
| **fresh**<br>新的 | A name is fresh if it does not occur free where the rule forbids it, such as in the conclusion or open assumptions. In (∃E) it may occur in the temporary witness assumption that the rule discharges. | [6.6](module_06_EN.html#quantifiers) |
| **function**<br>函数 | In set theory, a relation assigning exactly one element of the codomain to each element of the domain. In HOL, functions are values of a function type. | [4.6.1](module_04_EN.html#fun-def) |
| **function symbol**<br>函数符号 | A symbol that names an operation whose result is an object, such as `owner` or +. | [3.2](module_03_EN.html#language) |
| **functional correctness**<br>功能正确性 | Correctness about which result a program computes, not about how long it takes or how much memory it uses. | [12.1](module_12_EN.html#verify) |

<div class="section-anchor" id="g-g"></div>

### G

| Term | Meaning | Section |
|---|---|---|
| **generalise**<br>推广 | To prove a claim for all values of a variable at once, so that the induction hypothesis can be used with other values. `arbitrary:` does this. | [11.2](module_11_EN.html#generalise), [14.5.1](module_14_EN.html#paper) |
| **genuine**<br>真实的（反例） | A genuine Nitpick counterexample falsifies the claim in the intended logic. A potentially spurious one may be an artefact of approximating an infinite type by a finite one. | [9.7.2](module_09_EN.html#nitpick) |
| **goal**<br>目标 | The statement still to be proved. | [1.7.3](module_01_EN.html#first-prove) |
| **guard**<br>守卫 | (1) A predicate such as `user` that says which kind an object is, in a domain with several kinds (Module 3). (2) The condition under which an event of a state machine can happen (Module 13). | [3.7](module_03_EN.html#specifications), [13.1](module_13_EN.html#machines) |

<div class="section-anchor" id="g-h"></div>

### H

| Term | Meaning | Section |
|---|---|---|
| **Hasse diagram**<br>哈斯图 | A diagram of a finite partial order. Draw smaller elements lower and connect distinct comparable elements exactly when no element lies strictly between them. | [4.4.2](module_04_EN.html#hasse) |
| **head**<br>头部 | The first element x of a list x # xs. | [5.2.1](module_05_EN.html#lists) |
| **higher-order logic (HOL)**<br>高阶逻辑 | A typed logic in which functions and predicates are values, so variables and quantifiers may range over them. It is the logic of Isabelle/HOL. | [1.4](module_01_EN.html#trust), [3.8](module_03_EN.html#types) |
| **hypothetical syllogism**<br>假言三段论 | From A ⟶ B and B ⟶ C, conclude A ⟶ C; also called chaining. A valid argument form. | [2.6](module_02_EN.html#consequence) |

<div class="section-anchor" id="g-i"></div>

### I

| Term | Meaning | Section |
|---|---|---|
| **identity relation**<br>恒等关系 | Equality on a set A: the relation {(x, x). x ∈ A}. | [4.2.2](module_04_EN.html#rel-def) |
| **image**<br>像 | The image of S under R consists of the elements y such that (x, y) ∈ R for some x ∈ S. Under a function f it consists of the values of f on S. Isabelle writes ```r `` S``` and `` f ` S ``. | [4.2.4](module_04_EN.html#rel-ops), [4.6.1](module_04_EN.html#fun-def) |
| **implementation**<br>实现 | The program that does the work: it says how to compute the result. | [12.1](module_12_EN.html#verify) |
| **implication**<br>蕴涵 | A ⟶ B, read "A implies B" or "if A then B": false only when A is true and B false. | [2.1](module_02_EN.html#connectives) |
| **inclusion–exclusion**<br>容斥原理 | For finite sets, \|A ∪ B\| = \|A\| + \|B\| − \|A ∩ B\|. The sum counts the common elements twice. | [4.7.1](module_04_EN.html#finite) |
| **incomparable**<br>不可比较的 | Two elements of a partial order are incomparable if neither is below the other, such as {1} and {2} under ⊆. | [4.4.1](module_04_EN.html#partial-orders) |
| **incompleteness theorems**<br>不完备性定理 | Gödel’s results (1931) apply, for example, to a sound extension of first-order Peano arithmetic with effectively enumerable axioms. It cannot prove all arithmetic truths or establish its own consistency using the standard proof predicate. | [3.9](module_03_EN.html#decidability) |
| **induction**<br>归纳 | Proving a claim for every value by proving it for the smallest values and showing that it passes from smaller values to larger ones. Mathematical, structural, strong and rule induction are kinds of it. | [5.3.1](module_05_EN.html#principle) |
| **induction hypothesis (IH)**<br>归纳假设 | An assumption that the claim holds for a smaller case. A step may have several such hypotheses, for example one per subtree. In a named Isar induction case `c`, they are typically available as `c.IH`. | [5.3.1](module_05_EN.html#principle) |
| **induction step**<br>归纳步骤 | The part of an induction that proves the claim for n + 1, or for a larger value, from the induction hypothesis. | [5.3.1](module_05_EN.html#principle) |
| **inductive definition**<br>归纳定义 | A definition of a predicate as the least predicate closed under its introduction rules. For the rules here, the predicate holds exactly when there is a finite derivation. | [11.6](module_11_EN.html#inductive) |
| **inductive invariant**<br>归纳不变式 | A property that holds in every initial state and survives every allowed step from any state satisfying it, even an unreachable one. It follows that every reachable state satisfies it. | [13.3](module_13_EN.html#invariants) |
| **inference rule**<br>推理规则 | A rule with zero or more premises and one conclusion, which says what may be derived from what. | [6.2](module_06_EN.html#systems) |
| **initial method**<br>初始方法 | The method after `proof`, which turns the goal into the pending goals of the block. | [10.2.1](module_10_EN.html#shape-blocks) |
| **initial state**<br>初始状态 | A state in which a state machine may start. | [13.1](module_13_EN.html#machines) |
| **injective**<br>单射的 | Different inputs give different outputs: f x = f y implies x = y. Isabelle writes `inj f`. | [4.6.2](module_04_EN.html#inj-surj) |
| **inner syntax**<br>内层语法 | Isabelle’s language of terms and types. Commands often enclose these expressions in quotation marks. | [1.7.2](module_01_EN.html#first-compute) |
| **instance**<br>实例 | A type that belongs to a type class: `nat` and `int` are instances of the class `plus`. | [8.6.2](module_08_EN.html#classes) |
| **interactive theorem proving**<br>交互式定理证明 | Writing definitions, theorems and their proofs in an expressive logic, with a program that checks every step and automation that helps. | [1.3](module_01_EN.html#landscape) |
| **interpretation**<br>解释 | What a structure makes each constant, function symbol and predicate symbol mean. | [3.3](module_03_EN.html#structures) |
| **intersection**<br>交集 | A ∩ B, the elements that are in both A and B. | [4.1.2](module_04_EN.html#sets-ops) |
| **introduction rule**<br>引入规则 | A rule that says how to prove a formula with a given connective; it is used with `rule`. For an inductive definition, one of its defining rules. | [6.4](module_06_EN.html#connectives), [7.2.3](module_07_EN.html#rules-shapes), [11.6](module_11_EN.html#inductive) |
| **intuitionistic logic**<br>直觉主义逻辑 | In the system used here, natural deduction without (RAA). Neither A ∨ ¬A nor ¬¬A ⟶ A is derivable as a general law. Proofs have a computational interpretation. | [6.5.1](module_06_EN.html#intuitionistic) |
| **invariant**<br>不变式 | A property that keeps holding. In Module 5, one that holds initially and is preserved by every step; in Module 13, one that holds in every reachable state; for a data structure, one that every value built by its operations has. | [5.8](module_05_EN.html#invariants), [12.5.3](module_12_EN.html#bst-invariant), [13.3](module_13_EN.html#invariants) |
| **inventor's paradox**<br>发明者悖论 | Pólya's observation that a more ambitious claim can be easier to prove. In an induction, a stronger claim gives a stronger induction hypothesis. | [11.2.3](module_11_EN.html#strengthen) |
| **inverse**<br>逆函数 | For f : A → B, a two-sided inverse g : B → A satisfies g (f a) = a and f (g b) = b for all a ∈ A and b ∈ B. Isabelle defines `inv f` for every function. It is a two-sided inverse exactly when f is bijective. | [4.6.3](module_04_EN.html#inverse) |
| **irreflexive**<br>反自反的 | A relation is irreflexive on A if no element of A is related to itself. | [4.2.3](module_04_EN.html#rel-props) |
| **Isabelle/HOL**<br>Isabelle/HOL | Isabelle with higher-order logic, the proof assistant this series uses. | [1.4](module_01_EN.html#trust) |
| **Isabelle/jEdit**<br>Isabelle/jEdit | Isabelle's prover IDE: an editor in which Isabelle checks the text as you type. | [1.6](module_01_EN.html#tour) |
| **Isabelle/Pure**<br>Isabelle/Pure | Pure, Isabelle's meta-logic: rules and goals are written in it with ⟹, ⋀ and ≡, and HOL is defined inside it. | [7.1.1](module_07_EN.html#meta-pure) |
| **Isar**<br>Isar | Isabelle's language of structured proofs, short for "Intelligible semi-automated reasoning": each step states a fact, and Isabelle checks it. | [10.1](module_10_EN.html#why) |

<div class="section-anchor" id="g-k"></div>

### K

| Term | Meaning | Section |
|---|---|---|
| **kernel**<br>内核 | The small part of an LCF-style prover that implements the inference rules. Every theorem is built by it. | [1.4](module_01_EN.html#trust) |

<div class="section-anchor" id="g-l"></div>

### L

| Term | Meaning | Section |
|---|---|---|
| **λ-abstraction**<br>λ 抽象 | `λx. t`, the function without a name that maps each x to t. | [8.2.1](module_08_EN.html#lambda) |
| **law of excluded middle**<br>排中律 | A ∨ ¬A. Every proposition is true or false. In the natural deduction system of this series, deriving this law requires (RAA) or an equivalent classical rule. | [2.4](module_02_EN.html#classify), [6.5](module_06_EN.html#classical) |
| **LCF approach**<br>LCF 方法 | Proof tools must build theorem values through a kernel’s operations. This protects against mistakes in proof search, assuming a sound kernel and trusted environment. Axioms, admissions and oracles require separate scrutiny. | [1.4](module_01_EN.html#trust) |
| **least element**<br>最小元素 | An element m of a partial order with m ≤ x for every element x. A greatest element g satisfies x ≤ g for every x. | [4.4.2](module_04_EN.html#hasse) |
| **lemma**<br>引理 | A statement to be proved, in Isabelle stated with `lemma`. `theorem` and `corollary` mean the same. | [1.7.3](module_01_EN.html#first-prove) |
| **lexicographic order**<br>字典序 | The order of a dictionary on pairs: compare the first components, and only if they are equal, the second ones. | [5.7.2](module_05_EN.html#measures) |
| **linear arithmetic**<br>线性算术 | Arithmetic using addition, subtraction, comparisons and multiplication by fixed numbers. Multiplying two variables falls outside this fragment. `linarith` proves many such goals but is incomplete for `nat` and `int`. | [9.5](module_09_EN.html#arith) |
| **list**<br>列表 | Either the empty list `[]` or `x # xs`, a head x in front of a tail xs. All elements of a list have the same type. | [5.2.1](module_05_EN.html#lists) |
| **list comprehension**<br>列表推导式 | `[e. x ← xs, P x]`, the list of the values of e for the elements x of xs that satisfy P x. | [8.5.2](module_08_EN.html#comprehension) |
| **listing**<br>列举法 | Describing a set by naming its elements between braces, as in {2, 3, 5, 7}. | [4.1.1](module_04_EN.html#sets-notation) |
| **literal**<br>文字 | An atom or a negated atom, such as A or ¬A. | [2.7](module_02_EN.html#normal-forms) |
| **liveness property**<br>活性性质 | A requirement for eventual progress, such as every request eventually being served. A state invariant alone generally cannot establish it. | [13.8.1](module_13_EN.html#liveness) |
| **logical consequence**<br>逻辑推论 | ψ follows logically from φ₁, …, φₙ, written φ₁, …, φₙ ⊨ ψ, if every valuation that makes all the φᵢ true makes ψ true. For predicate logic, consider every structure and assignment. | [2.6](module_02_EN.html#consequence), [3.4](module_03_EN.html#validity) |
| **logical equivalence**<br>逻辑等价 | φ ≡ ψ means that the two formulas have the same truth value under every valuation. In predicate logic they must agree in every structure under every assignment. | [2.5](module_02_EN.html#equivalence) |

<div class="section-anchor" id="g-m"></div>

### M

| Term | Meaning | Section |
|---|---|---|
| **main connective**<br>主联结词 | The outermost connective of a compound formula built with connectives. It sits at the root of the parse tree and guides the choice of introduction rule. An atom has no main connective. | [2.2.1](module_02_EN.html#formation), [6.4](module_06_EN.html#connectives) |
| **major premise**<br>主前提 | In the rules here, the first premise of an elimination or destruction rule. It contains the formula being analysed, for example a conjunction in `conjE` or `False` in `FalseE`. | [7.2.3](module_07_EN.html#rules-shapes) |
| **many-sorted logic**<br>多类别逻辑 | A typed logic: every argument and result of a symbol has a sort, and each variable ranges over the domain of one sort. | [3.8](module_03_EN.html#types) |
| **matching**<br>匹配 | Finding terms for the variables of an equation that make its left side identical to a part of the goal: unification in one direction only. | [9.2.1](module_09_EN.html#rewriting) |
| **mathematical induction**<br>数学归纳法 | Prove P(0), and P(n) ⟶ P(n + 1) for an arbitrary n; then P(n) holds for every natural number n. | [5.3.1](module_05_EN.html#principle) |
| **measure**<br>度量 | A function from the arguments of a recursive function to the natural numbers that gets smaller at every recursive call. It proves that the recursion terminates. | [5.7.2](module_05_EN.html#measures), [8.7.2](module_08_EN.html#termination-messages) |
| **meta-logic**<br>元逻辑 | A logic for stating rules and proofs about another logic, the object logic. In Isabelle it is Pure. | [7.1.1](module_07_EN.html#meta-pure) |
| **minimal element**<br>极小元素 | An element of a partial order with no element strictly below it. A maximal element has none strictly above it. A partial order can have several of each. | [4.4.2](module_04_EN.html#hasse) |
| **mode**<br>模式 | The stage of an Isar proof shown in the proof state. Typical modes are `proof (prove)` after a claim, `proof (state)` between statements and `proof (chain)` after selecting facts for the next step. | [10.2.1](module_10_EN.html#shape-blocks) |
| **model**<br>模型 | In propositional logic, a valuation that makes a formula true. In predicate logic, a structure in which the formula is true, with an assignment for any free variables. | [2.4](module_02_EN.html#classify), [3.3](module_03_EN.html#structures) |
| **model checking**<br>模型检测 | Automatically checking a property of a model. For finite-state safety checks, a tool such as SPIN or TLC can explore reachable states until it finds a violation or exhausts the search. | [1.3](module_01_EN.html#landscape), [13.1](module_13_EN.html#machines) |
| **modus ponens**<br>肯定前件式 | From A ⟶ B and A, conclude B: the rule (⟶E), `mp` in Isabelle. | [2.6](module_02_EN.html#consequence), [6.4.2](module_06_EN.html#imp) |
| **modus tollens**<br>否定后件式 | From A ⟶ B and ¬B, conclude ¬A: a valid argument form. | [2.6](module_02_EN.html#consequence) |
| **monotone**<br>单调的 | An inductive definition must be monotone. Adding facts about the predicate must preserve all previously derivable conclusions. A negated occurrence of that predicate in a premise can break monotonicity. | [11.6.4](module_11_EN.html#versus) |
| **multiset**<br>多重集 | A collection in which order is irrelevant but multiplicity matters. `mset xs` records how many times each element occurs in the list xs. | [12.2.2](module_12_EN.html#isort-spec) |

<div class="section-anchor" id="g-n"></div>

### N

| Term | Meaning | Section |
|---|---|---|
| **named case**<br>命名情形 | In Isar, a case of `cases` or `induction`, entered with `case c` or `case (c x y …)`; it assumes the facts of the case and, in an induction, sets `?case`. | [10.6.1](module_10_EN.html#induction-skeleton) |
| **natural deduction**<br>自然演绎 | A proof system organised around rules for introducing and using connectives and quantifiers. A proof can make temporary assumptions and discharge them. Isabelle supports this style. | [6.4](module_06_EN.html#connectives) |
| **natural numbers**<br>自然数 | 0, 1, 2, …, built from 0 and the successor `Suc`; the type `nat`. | [5.1.1](module_05_EN.html#peano) |
| **negation**<br>否定 | ¬A, read "not A": true when A is false. | [2.1](module_02_EN.html#connectives) |
| **negation normal form (NNF)**<br>否定范式 | A formula with only ¬, ∧ and ∨, in which every ¬ stands directly in front of an atom. | [2.7.1](module_02_EN.html#nnf) |
| **Nitpick**<br>Nitpick | Isabelle's counterexample finder: it searches with a SAT solver for a finite model that makes a claim false. | [2.4](module_02_EN.html#classify), [9.7.2](module_09_EN.html#nitpick) |
| **normal form**<br>范式 | (1) A standard shape of formula: NNF, CNF or DNF. (2) In rewriting, a term that no rule can rewrite any further. | [2.7](module_02_EN.html#normal-forms), [9.2.1](module_09_EN.html#rewriting) |
| **NP-complete**<br>NP 完全的 | A decision problem in NP to which every NP problem reduces by a polynomial-time transformation preserving yes and no answers. SAT was the first problem shown to be NP-complete (Cook, 1971). | [2.8](module_02_EN.html#sat) |

<div class="section-anchor" id="g-o"></div>

### O

| Term | Meaning | Section |
|---|---|---|
| **object logic**<br>对象逻辑 | The logic in which formulas are written; in Isabelle/HOL, HOL, with ¬ ∧ ∨ ⟶ ∀ ∃ and =. | [7.1.1](module_07_EN.html#meta-pure) |
| **open assumption**<br>未解除的假设 | An assumption that no rule below it discharges. The conclusion of a derivation depends only on its open assumptions. | [6.4.2](module_06_EN.html#imp) |
| **option type**<br>选项类型 | `'a option`, with the values `None` and `Some x`: the type of results that may be missing. | [8.3.3](module_08_EN.html#options) |
| **outer syntax**<br>外层语法 | The language of commands such as `value` and `lemma`, which stay outside the quotation marks. | [1.7.2](module_01_EN.html#first-compute) |
| **overlapping equations**<br>重叠的等式 | Equations of `fun` whose patterns can match the same argument. `fun` uses the first one that matches. | [8.4.3](module_08_EN.html#patterns) |
| **overloading**<br>重载 | One name with several meanings, chosen by the type, such as + on `nat` and on `int`. Isabelle organises it with type classes. | [8.6.2](module_08_EN.html#classes) |

<div class="section-anchor" id="g-p"></div>

### P

| Term | Meaning | Section |
|---|---|---|
| **pair**<br>有序对 | (a, b), with first component a and second component b; (a, b) = (c, d) when a = c and b = d. `fst` and `snd` return the components. | [4.2.1](module_04_EN.html#products), [8.3.3](module_08_EN.html#options) |
| **parse tree**<br>语法树 | A tree showing how a formula is built. For a formula formed with a connective, the outermost connective is at the root. An atom gives a single leaf. | [2.2.1](module_02_EN.html#formation) |
| **parser**<br>语法分析器 | The program that turns the text of a program into its abstract syntax. | [14.2.1](module_14_EN.html#syntax) |
| **partial application**<br>部分应用 | Applying a curried function to fewer arguments than it can take. The result is a function, such as `(+) 3`. | [8.2.2](module_08_EN.html#currying) |
| **partial correctness**<br>部分正确性 | For inputs meeting the precondition, every returned result meets the specification. For generated code here, this means agreement with the HOL result under the stated assumptions. It does not guarantee termination. | [8.8](module_08_EN.html#codegen), [12.7.1](module_12_EN.html#guarantee) |
| **partial function**<br>部分函数 | A mapping that assigns at most one output to each input. In HOL one can represent it by a total function with an `option` result, using `None` for an input with no output. | [4.6.1](module_04_EN.html#fun-def) |
| **partial order**<br>偏序 | A relation that is reflexive, antisymmetric and transitive, such as ⊆ on sets or divisibility on the positive integers. | [4.4.1](module_04_EN.html#partial-orders) |
| **partition**<br>划分 | A set of non-empty subsets of A, its blocks, such that every element of A is in exactly one block. | [4.3](module_04_EN.html#equivalence) |
| **pattern matching**<br>模式匹配 | Choosing an equation by the shape of the argument: the left-hand side of each equation contains a pattern, such as `Red` or `x # xs`. | [8.3.1](module_08_EN.html#enumerations) |
| **pending goal**<br>待证目标 | A goal still open in an Isar proof block. A `show` step can discharge it, or a final method at `qed` may solve it. | [10.2.1](module_10_EN.html#shape-blocks) |
| **permutation**<br>排列 | A list ys is a permutation of xs if it has the same elements, each as often: `mset ys = mset xs`. | [12.2.2](module_12_EN.html#isort-spec) |
| **permutative rule**<br>置换规则 | A rewrite rule whose two sides are the same up to the order of the variables, such as commutativity. The simplifier uses it only to put terms into a fixed order. | [9.3.4](module_09_EN.html#loops) |
| **pigeonhole principle**<br>鸽巢原理 | There is no injective function from a finite set into a smaller one. | [4.7.2](module_04_EN.html#pigeonhole) |
| **polymorphic**<br>多态的 | A polymorphic function such as `rev :: 'a list ⇒ 'a list` works at many types. Each type argument must meet any class constraints on its type variable. | [8.1.1](module_08_EN.html#types) |
| **postfix notation**<br>后缀表示法 | Writing the operands before the operator, as the code for a stack machine does; also called reverse Polish notation. | [14.4.1](module_14_EN.html#compiling) |
| **power set**<br>幂集 | The set of all subsets of A. Isabelle writes `Pow A`; a set of n elements has 2ⁿ subsets. | [4.1.2](module_04_EN.html#sets-ops) |
| **predicate**<br>谓词 | A property or relation that holds or does not hold of objects. In Isabelle it is a function returning `bool`, such as `P :: 'a ⇒ bool`. | [3.1](module_03_EN.html#beyond), [3.8](module_03_EN.html#types) |
| **predicate logic**<br>谓词逻辑 | Here, first-order logic. It extends propositional logic with terms, predicates and the quantifiers ∀ and ∃ over individual objects. | [3.1](module_03_EN.html#beyond) |
| **predicate symbol**<br>谓词符号 | A symbol that names a property or a relation, such as `admin` or <. | [3.2](module_03_EN.html#language) |
| **premise**<br>前提 | A formula that an argument or a rule starts from. In Isabelle, a premise of a rule stands before ⟹. | [2.6](module_02_EN.html#consequence), [6.2](module_06_EN.html#systems) |
| **Presburger arithmetic**<br>Presburger 算术 | Linear arithmetic over integers and natural numbers, with quantifiers, divisibility by fixed numbers, and `div` and `mod` by fixed numbers. It is decidable, and `presburger` decides it. | [9.5](module_09_EN.html#arith) |
| **prime number**<br>素数 | A natural number p ≥ 2 whose only divisors are 1 and p. | [5.6](module_05_EN.html#strong) |
| **primitive recursion**<br>原始递归 | On the datatypes here, a definition by constructor with recursive calls only on immediate recursive components. For example, `primrec` on a list allows a recursive call on its tail. | [8.4.2](module_08_EN.html#fun-primrec) |
| **principle of explosion**<br>爆炸原理 | From inconsistent premises, or from ⊥, anything follows; in Latin, ex falso quodlibet. | [2.6](module_02_EN.html#consequence) |
| **priority**<br>优先级 | How tightly a connective binds. Of these Isabelle connectives, ¬ binds most tightly, followed by ∧, then ∨. Both ⟶ and ⟷ have the same lowest priority and group to the right. | [2.2.2](module_02_EN.html#priorities) |
| **proof**<br>证明 | A chain of steps, each justified by a rule, from the assumptions to the conclusion. | [6.1](module_06_EN.html#informal) |
| **proof assistant**<br>证明助手 | A program that checks proofs written in a formal logic and helps you find them; also called an interactive theorem prover. | [1.4](module_01_EN.html#trust) |
| **proof block**<br>证明块 | `proof m … qed`: proves the goal stated directly before it. The steps inside establish facts and solve the pending goals. | [10.2.1](module_10_EN.html#shape-blocks) |
| **proof by contradiction**<br>反证法 | To prove A, assume ¬A and derive a contradiction: the rule (RAA), `ccontr` in Isabelle. | [6.1](module_06_EN.html#informal), [6.5](module_06_EN.html#classical) |
| **proof method**<br>证明方法 | A step that Isabelle applies to a goal, such as `simp`, `auto`, `blast`, `rule` or `induction`. | [5.4.2](module_05_EN.html#induction-state) |
| **proof outline**<br>证明大纲 | The skeleton of the cases that Isabelle/jEdit shows after `proof (cases …)` or `proof (induction …)`; click it to insert it. | [10.5.1](module_10_EN.html#cases-bool) |
| **proof state**<br>证明状态 | The current stage of a proof, including its outstanding subgoals. When no subgoals remain, the current goal can be closed, for example with `done` in an apply script. | [7.3.2](module_07_EN.html#backward-rule) |
| **proof system**<br>证明系统 | A language of formulas with inference rules for deriving statements step by step, so simple that a computer can check every step. | [1.2](module_01_EN.html#formal), [6.2](module_06_EN.html#systems) |
| **proper subset**<br>真子集 | A ⊂ B: A ⊆ B and A ≠ B. | [4.1.1](module_04_EN.html#sets-notation) |
| **proposition**<br>命题 | A statement that is either true or false. | [2.1](module_02_EN.html#connectives) |
| **propositional logic**<br>命题逻辑 | The logic of the connectives not, and, or, implies and if and only if, applied to propositions. | [2.1](module_02_EN.html#connectives) |
| **prover IDE**<br>证明器集成开发环境 | An editor in which the prover checks the text continuously, as you type; Isabelle/jEdit is one. | [1.6](module_01_EN.html#tour) |
| **pure function**<br>纯函数 | A function whose result depends only on its arguments and whose evaluation has no side effects. Every function in HOL is pure. | [6.8](module_06_EN.html#equality) |

<div class="section-anchor" id="g-q"></div>

### Q

| Term | Meaning | Section |
|---|---|---|
| **quantifier**<br>量词 | ∀ ("for all") or ∃ ("there exists"); it binds a variable in its scope. | [3.2.3](module_03_EN.html#quantifiers) |
| **queue**<br>队列 | A first-in, first-out collection. Elements enter at the back and leave from the front. | [12.6.2](module_12_EN.html#queue) |
| **Quickcheck**<br>Quickcheck | Isabelle’s testing tool. It tries concrete values for free variables and reports a counterexample if it finds one. Passing the tests does not establish the claim. | [1.7.5](module_01_EN.html#first-refute), [9.7.1](module_09_EN.html#quickcheck) |

<div class="section-anchor" id="g-r"></div>

### R

| Term | Meaning | Section |
|---|---|---|
| **RAA (reductio ad absurdum)**<br>归谬法（RAA） | The rule: to prove A, assume ¬A and derive ⊥. It makes natural deduction classical; in Isabelle it is `ccontr`. | [6.5](module_06_EN.html#classical) |
| **range**<br>值域 | The image of the whole domain: all values of f. Isabelle writes `range f`. | [4.6.1](module_04_EN.html#fun-def) |
| **reachable state**<br>可达状态 | A state reached from an initial state in zero or more steps. Every initial state is reachable. | [4.5.2](module_04_EN.html#reachability), [13.1](module_13_EN.html#machines) |
| **record**<br>记录 | A tuple whose components, its fields, have names. `cars s` selects a field and `s⦇cars := Amber⦈` updates it. | [13.4.1](module_13_EN.html#records) |
| **recursive case**<br>递归情形 | A case of a recursive definition that calls the function on smaller arguments. | [5.1.2](module_05_EN.html#nat-functions) |
| **recursive datatype**<br>递归数据类型 | A datatype that refers to itself in its definition, such as lists, stacks and trees. | [8.3.2](module_08_EN.html#recursive) |
| **recursive definition**<br>递归定义 | A definition that refers to the function being defined. For the recursive functions here, termination follows by showing that calls decrease in a well-founded order. | [5.1.2](module_05_EN.html#nat-functions) |
| **refinement**<br>精化 | In Module 13, an abstraction function maps concrete initial states to abstract initial states. Each concrete step maps to an abstract step or leaves the abstract state unchanged. An abstract invariant then holds of the image of every reachable concrete state. | [12.6.1](module_12_EN.html#refine-pattern), [13.7.1](module_13_EN.html#two-models) |
| **reflexive**<br>自反的 | A relation is reflexive on A if every element of A is related to itself. | [4.2.3](module_04_EN.html#rel-props) |
| **reflexive–transitive closure**<br>自反传递闭包 | R*, the pairs joined by zero or more R-steps. Isabelle’s `r⇧*` (type `r^*`) includes every pair (x, x) on the whole element type. | [4.5.1](module_04_EN.html#closure-def) |
| **relation**<br>关系 | A set of pairs: a relation from A to B is a subset of A × B. | [4.2.2](module_04_EN.html#rel-def) |
| **rewrite rule**<br>重写规则 | An equation oriented for use in one direction. A rewrite rule l = r replaces a matching instance of l by the corresponding instance of r. | [5.1.3](module_05_EN.html#rewriting), [9.2.1](module_09_EN.html#rewriting) |
| **rewriting**<br>重写 | Replacing a matching subterm according to a rewrite rule. For example, applying x + 0 = x to f y + 0 gives f y. | [5.1.3](module_05_EN.html#rewriting), [9.2.1](module_09_EN.html#rewriting) |
| **rule induction**<br>规则归纳 | Proving a property of everything an inductive definition derives: one case per rule, with an induction hypothesis for each premise about the predicate. In Isabelle, `rule: I.induct`. | [11.6.2](module_11_EN.html#rule-induction) |
| **rule inversion**<br>规则反演 | Reasoning backwards from a fact I t. Each rule whose conclusion can match I t gives a possible case. In that case the corresponding premises hold. | [11.6.3](module_11_EN.html#inversion) |
| **run**<br>运行 | A sequence of states that starts in an initial state and follows the transition relation. | [13.1](module_13_EN.html#machines) |

<div class="section-anchor" id="g-s"></div>

### S

| Term | Meaning | Section |
|---|---|---|
| **safe rule**<br>安全规则 | A safe proof-search step leaves only provable subgoals when applied to a provable goal. `conjI` and `impI` are safe. A poor choice with `disjI1` or `allE` can leave an unprovable subgoal. | [6.7](module_06_EN.html#search), [9.4](module_09_EN.html#classical) |
| **safety property**<br>安全性质 | A property for which any violation can be witnessed by a finite prefix of a run, no matter how the run continues. For state invariants, reaching a bad state suffices. | [4.5.2](module_04_EN.html#reachability), [13.3](module_13_EN.html#invariants) |
| **SAT (satisfiability problem)**<br>可满足性问题（SAT） | Given a propositional formula, usually in CNF, is it satisfiable? | [2.8](module_02_EN.html#sat) |
| **SAT solver**<br>SAT 求解器 | A program for deciding whether a propositional formula is satisfiable. It can often also provide a satisfying valuation when one exists. | [2.8](module_02_EN.html#sat) |
| **satisfiable**<br>可满足的 | True under some valuation in propositional logic, or in some structure under some assignment in predicate logic. | [2.4](module_02_EN.html#classify), [3.4](module_03_EN.html#validity) |
| **schematic variable**<br>图式变量 | An unknown such as `?P` that Isabelle can instantiate during unification, subject to type and scope constraints. | [7.2.1](module_07_EN.html#rules-thm) |
| **scope**<br>辖域 | The part of a formula governed by a quantifier. In Isabelle it extends as far to the right as the surrounding syntax allows. An inner binder of the same name hides the outer one within its scope. | [3.2.4](module_03_EN.html#scope) |
| **semantics**<br>语义 | A precise mathematical definition of what each statement or program of a language means; the second ingredient of a formal method. | [1.2](module_01_EN.html#formal), [14.2.2](module_14_EN.html#eval) |
| **semantics-preserving**<br>保持语义的 | An optimisation is semantics-preserving, or correct, if the optimised program has the same meaning as the original in every state. | [14.6.1](module_14_EN.html#folding) |
| **semi-decidable**<br>半可判定的 | Some algorithm eventually answers “yes” on every yes-instance and never answers “yes” on a no-instance. On a no-instance it may answer “no” or run for ever. Validity in predicate logic is semi-decidable. | [3.9](module_03_EN.html#decidability) |
| **sentence**<br>语句 | A formula with no free variables; also called a closed formula. | [3.2.4](module_03_EN.html#scope) |
| **set**<br>集合 | A collection of elements, determined by its elements alone. In Isabelle every set has an element type, as in `nat set`. | [4.1.1](module_04_EN.html#sets-notation) |
| **set-builder notation**<br>描述法 | {x. P x}, the set of all x for which P x holds. | [4.1.1](module_04_EN.html#sets-notation) |
| **side condition**<br>附加条件 | An extra condition of a rule, such as the eigenvariable condition, or a premise of an introduction rule that does not mention the predicate being defined. | [6.6](module_06_EN.html#quantifiers), [11.6](module_11_EN.html#inductive) |
| **simp rule**<br>化简规则 | A theorem used for simplification. Registering a lemma with `[simp]` makes it available by default in the current context. | [5.5.3](module_05_EN.html#lemmas), [9.2.3](module_09_EN.html#simp-rules) |
| **simp set**<br>化简规则集 | The simplification rules active in the current context. They typically include equations from `fun` and `primrec`, selected datatype facts and lemmas marked `[simp]`. The equation from `definition` is not registered by default. | [9.2.3](module_09_EN.html#simp-rules) |
| **simplifier**<br>化简器 | Isabelle’s engine for rewriting terms and simplifying goals. The method `simp` invokes it. Simplification can leave a goal open, and badly chosen rules can cause loops. | [1.7.3](module_01_EN.html#first-prove), [9.2.1](module_09_EN.html#rewriting) |
| **size**<br>大小 | A natural-number measure that `fun` can use in a termination proof. The size of a natural number is the number itself, and the size of a list is its length. Other datatypes have their own size equations. | [8.7.2](module_08_EN.html#termination-messages) |
| **Skolem constant**<br>斯科伦常量 | In Nitpick's answer, a value it chose for a bound variable, such as the element at which a ∀ fails. | [3.4](module_03_EN.html#validity) |
| **Sledgehammer**<br>Sledgehammer | A tool that sends a goal and selected facts to external provers, then tries to reconstruct a proof in Isabelle. Check that the suggested command succeeds in the original proof context. | [9.8](module_09_EN.html#sledgehammer) |
| **SMT solver**<br>SMT 求解器 | A solver for satisfiability modulo theories. It checks whether a formula can hold under the rules of theories such as arithmetic or arrays. Examples include Z3 and cvc5. | [1.3](module_01_EN.html#landscape), [2.8](module_02_EN.html#sat) |
| **sort (in Isabelle)**<br>类型类约束 | A set of type classes, written {c₁, …, cₙ}. A type variable can be restricted to a sort, as in `'a::{one, plus}`. | [8.6.2](module_08_EN.html#classes) |
| **sort (in many-sorted logic)**<br>类别（多类别逻辑中） | In a many-sorted logic, another word for type: each symbol's arguments and results have one. | [3.8](module_03_EN.html#types) |
| **soundness**<br>可靠性 | A proof system is sound if everything it derives is a logical consequence: Γ ⊢ A implies Γ ⊨ A. | [6.3](module_06_EN.html#soundness) |
| **specification**<br>规约 | A precise statement of what a system must do, without saying how. | [1.2](module_01_EN.html#formal), [12.1](module_12_EN.html#verify) |
| **stack**<br>栈 | A last-in, first-out collection. Its operations add and remove values at the top. The stack machine here represents it by a list. | [14.3](module_14_EN.html#machine) |
| **stack machine**<br>栈机 | A machine whose instructions take their operands from the top of a stack and leave their result there. | [14.3](module_14_EN.html#machine) |
| **stack underflow**<br>栈下溢 | The condition in which the stack contains fewer operands than an instruction requires. | [14.3](module_14_EN.html#machine) |
| **standard rule**<br>标准规则 | The rule that `proof` with no method applies, chosen by the main connective of the goal, or an elimination rule for the facts passed to it. | [10.2.6](module_10_EN.html#shape-start) |
| **state**<br>状态 | What a system holds at one moment. For expressions, a function from variable names to values. | [13.1](module_13_EN.html#machines), [14.2.1](module_14_EN.html#syntax) |
| **state machine**<br>状态机 | A set of states, a set of initial states and a transition relation; also called a transition system. | [4.5.2](module_04_EN.html#reachability), [13.1](module_13_EN.html#machines) |
| **strengthen**<br>加强 | To prove a stronger claim, or invariant, than the one you want, so that the induction step goes through. | [11.2.3](module_11_EN.html#strengthen), [13.5.2](module_13_EN.html#strengthen-invar) |
| **strict order**<br>严格序 | A relation that is irreflexive and transitive, such as <. | [4.4.1](module_04_EN.html#partial-orders) |
| **strong induction**<br>强归纳法 | Induction in which the step may assume the claim for every smaller value; also called complete or course-of-values induction. | [5.6](module_05_EN.html#strong) |
| **structural induction**<br>结构归纳法 | Induction following a datatype’s constructors. In the examples, each constructor gives a case and each immediate recursive component gives an induction hypothesis. | [5.5](module_05_EN.html#structural) |
| **structure**<br>结构 | In first-order logic, a non-empty domain with an interpretation of each non-logical symbol. A structure is a model of a sentence if that sentence is true in it. | [3.3](module_03_EN.html#structures) |
| **structured proof**<br>结构化证明 | A proof written as a text of statements, each checked by Isabelle, that can be read without running it; in Isabelle, written in Isar. | [10.1](module_10_EN.html#why) |
| **stutter step**<br>停顿步 | A concrete step whose source and target map to the same abstract state. | [13.7.1](module_13_EN.html#two-models) |
| **sub-formula**<br>子公式 | A formula at a node of another formula's parse tree, the formula itself included. | [2.2.1](module_02_EN.html#formation) |
| **subgoal**<br>子目标 | One of the goals a proof still has to prove, of the form `⋀x₁ … xₖ. ⟦H₁; …; Hₙ⟧ ⟹ C`. | [5.4.2](module_05_EN.html#induction-state), [7.3.2](module_07_EN.html#backward-rule) |
| **subset**<br>子集 | A ⊆ B: every element of A is an element of B. | [4.1.1](module_04_EN.html#sets-notation) |
| **substitution**<br>代入 | φ[t/x] replaces each free occurrence of x in φ by t, renaming bound variables when needed to avoid capture. Also the rule (=E), which replaces equals by equals. | [3.5.2](module_03_EN.html#substitution), [6.8](module_06_EN.html#equality) |
| **successor**<br>后继 | `Suc n`, the number n + 1. | [5.1.1](module_05_EN.html#peano) |
| **surjective**<br>满射的 | A function f : A → B is surjective if for every b ∈ B there is some a ∈ A with f a = b. Isabelle writes `surj f` for surjectivity onto the whole target type. | [4.6.2](module_04_EN.html#inj-surj) |
| **symmetric**<br>对称的 | A relation R is symmetric if (x, y) ∈ R implies (y, x) ∈ R. | [4.2.3](module_04_EN.html#rel-props) |

<div class="section-anchor" id="g-t"></div>

### T

| Term | Meaning | Section |
|---|---|---|
| **tail**<br>尾部 | The rest xs of a list x # xs, after its head. | [5.2.1](module_05_EN.html#lists) |
| **tail-recursive**<br>尾递归的 | A function is tail-recursive when the recursive call is the last thing it does, so that it can run as a loop. | [11.1.1](module_11_EN.html#running-total) |
| **tautology**<br>重言式 | A formula true under every valuation; also called valid. | [2.4](module_02_EN.html#classify) |
| **temporal logic**<br>时序逻辑 | A logic for properties of runs over time. For example, □ P means “always P” and ◇ P means “eventually P”. Model checkers can check such properties. | [13.8.1](module_13_EN.html#liveness) |
| **term**<br>项 | An expression that names an object: a variable, a constant, or a function applied to terms. In HOL every expression is a term, formulas included. | [3.2.1](module_03_EN.html#terms), [8.1.2](module_08_EN.html#terms) |
| **termination**<br>终止性 | Every evaluation of a function stops. Before accepting a recursive definition, `fun` proves termination using a decreasing measure or a lexicographic combination of measures. | [5.7.1](module_05_EN.html#why-terminate) |
| **termination order**<br>终止序 | The measure, or lexicographic combination of measures, that `fun` reports after proving termination, such as `size <*mlex*> {}`. | [5.7.2](module_05_EN.html#measures), [8.7.2](module_08_EN.html#termination-messages) |
| **theorem**<br>定理 | A formula derivable without open assumptions. In Isabelle a theorem can state a conditional claim, with its premises explicit. Check what axioms or admissions the derivation depends on. | [6.2](module_06_EN.html#systems) |
| **theory**<br>理论 | An Isabelle file of definitions, statements and proofs, like a module in a programming language. Theory T lives in the file T.thy. | [1.7](module_01_EN.html#first) |
| **theory exports**<br>理论导出 | Files that belong to a theory, such as the code that `export_code` generates. The File Browser shows them under `isabelle-export:`. | [8.8](module_08_EN.html#codegen), [12.7](module_12_EN.html#export) |
| **this**<br>this | In Isar, the fact produced by the last step; `then` passes it to the next claim. | [10.3.1](module_10_EN.html#facts-then) |
| **topological sort**<br>拓扑排序 | A listing of every element of a finite partial order exactly once, with x before y whenever x is strictly below y. A task schedule respecting prerequisites is an example. | [4.4.2](module_04_EN.html#hasse) |
| **total (function)**<br>全函数 | A function is total if it has a value for every argument. Every HOL function is total. | [4.6.1](module_04_EN.html#fun-def), [5.7.1](module_05_EN.html#why-terminate) |
| **total (relation)**<br>完全的（关系） | A relation is total on A if any two different elements of A are related one way or the other. | [4.2.3](module_04_EN.html#rel-props) |
| **total order**<br>全序 | A partial order that is also total; also called a linear order (`linorder` in Isabelle). | [4.4.1](module_04_EN.html#partial-orders) |
| **trace**<br>轨迹 | A record of a run showing events in order and, when needed, the states visited. A known starting state and deterministic event effects let us recover the states from an event list. | [13.1](module_13_EN.html#machines) |
| **trace (of the simplifier)**<br>化简跟踪 | The rewriting steps of the simplifier, one by one, as `using [[simp_trace]]` shows them. | [9.3.5](module_09_EN.html#tracing) |
| **transition relation**<br>迁移关系 | The relation containing exactly those pairs of states (s, t) for which the machine can move from s to t in one step. | [4.5.2](module_04_EN.html#reachability), [13.1](module_13_EN.html#machines) |
| **transitive**<br>传递的 | A relation R is transitive if (x, y) ∈ R and (y, z) ∈ R imply (x, z) ∈ R. | [4.2.3](module_04_EN.html#rel-props) |
| **transitive closure**<br>传递闭包 | R⁺, the pairs joined by one or more R-steps. In Isabelle, type `r^+` for `r⇧+`. | [4.5.1](module_04_EN.html#closure-def) |
| **truncated subtraction**<br>截断减法 | Subtraction on `nat`: m − n is 0 whenever m ≤ n. | [8.6.1](module_08_EN.html#nat-int) |
| **trusted base**<br>可信基 | The trusted computing base consists of the hardware and software that must work correctly for proof checking to be reliable. Applying the theorem to a running system may require further assumptions about the compiler, hardware and environment. | [1.2](module_01_EN.html#formal) |
| **truth table**<br>真值表 | A table giving the truth value of a formula under each valuation of its atoms. With n distinct atoms there are 2ⁿ rows. | [2.3](module_02_EN.html#truth-tables) |
| **Tseitin transformation**<br>Tseitin 变换 | A linear-size, equisatisfiable CNF encoding. Give compound sub-formulas fresh atoms, add clauses defining them and require the atom for the whole formula to be true. | [2.7.2](module_02_EN.html#cnf-dnf) |
| **tuple**<br>元组 | An ordered collection (d₁, …, dₙ) with a fixed number of components. A 2-tuple is a pair. In HOL, tuple components can have different types. | [3.3](module_03_EN.html#structures) |
| **type**<br>类型 | The kind of value a term denotes, such as `nat` or `'a list ⇒ nat`. Isabelle checks that a term is well typed before reasoning about it. | [8.1.1](module_08_EN.html#types) |
| **type annotation**<br>类型标注 | `t :: τ` tells Isabelle that t has type τ, as in `value "2 + 3 :: nat"`. | [1.7.2](module_01_EN.html#first-compute), [8.1.2](module_08_EN.html#terms) |
| **type class**<br>类型类 | A named collection of types that provide certain operations, sometimes with laws, such as `plus`, `numeral` and `linorder`. | [8.6.2](module_08_EN.html#classes) |
| **type constructor**<br>类型构造子 | A name such as `list` or `option` that builds a type from other types; it is written after its arguments, as in `nat list`. | [8.1.1](module_08_EN.html#types) |
| **type inference**<br>类型推断 | Determining the types of terms and subterms from their use, declarations, annotations and surrounding context. | [8.1.2](module_08_EN.html#terms) |
| **type unification**<br>类型合一 | Finding substitutions for type variables that make two types identical. On failure Isabelle reports “Type unification failed”. | [8.1.4](module_08_EN.html#type-errors) |
| **type variable**<br>类型变量 | A variable such as `'a`, read “alpha”, ranging over types that meet its class constraints. Without extra constraints it can stand for any HOL type. | [3.4](module_03_EN.html#validity), [8.1.1](module_08_EN.html#types) |

<div class="section-anchor" id="g-u"></div>

### U

| Term | Meaning | Section |
|---|---|---|
| **uncountable**<br>不可数的 | Not countable, such as the set of all sets of natural numbers, by Cantor's diagonal argument. | [4.7.4](module_04_EN.html#cantor) |
| **undecidable**<br>不可判定的 | No algorithm terminates with the correct answer for every input. Validity in unrestricted first-order logic is undecidable (Church and Turing, 1936). | [3.9](module_03_EN.html#decidability) |
| **unification**<br>合一 | Finding substitutions for schematic variables that make two terms agree. Isabelle uses unification, for example, to fit the conclusion of a rule to a goal. | [7.3.4](module_07_EN.html#backward-unification) |
| **uninterpreted**<br>未解释的 | Declared without fixing a meaning by definition, as with `consts`. A theorem about such a symbol must hold under every interpretation allowed by its type, the axioms and the theorem’s assumptions. | [3.8](module_03_EN.html#types) |
| **union**<br>并集 | A ∪ B, the elements that are in A or in B. | [4.1.2](module_04_EN.html#sets-ops) |
| **unit propagation**<br>单元传播 | In DPLL, if a clause has exactly one unassigned literal and all its other literals are false, assign the remaining literal so that it is true. | [2.8](module_02_EN.html#sat) |
| **universal quantifier**<br>全称量词 | ∀: ∀x. φ says that φ holds whichever object x stands for. | [3.2.3](module_03_EN.html#quantifiers) |
| **universe**<br>全集 | The set of every element of a type. Isabelle calls it `UNIV`. | [4.1.1](module_04_EN.html#sets-notation) |
| **unsatisfiable**<br>不可满足的 | False under every valuation in propositional logic, or in every structure under every assignment in predicate logic. | [2.4](module_02_EN.html#classify), [3.4](module_03_EN.html#validity) |
| **unspecified**<br>未指定的 | A result that exists in HOL but whose particular value the specification leaves open, as for `hd []`. Trying to compute it with `value` can raise an exception. | [8.4.3](module_08_EN.html#patterns) |

<div class="section-anchor" id="g-v"></div>

### V

| Term | Meaning | Section |
|---|---|---|
| **vacuously true**<br>空真 | An implication whose antecedent is false is true whatever its consequent is: it is vacuously true. | [2.3](module_02_EN.html#truth-tables) |
| **valid**<br>有效的 | True in every structure under every assignment; for a propositional formula, a tautology. | [2.4](module_02_EN.html#classify), [3.4](module_03_EN.html#validity) |
| **validation**<br>确认 | Checking that the specification describes what is actually wanted. “Are we building the right product?” | [1.2](module_01_EN.html#formal) |
| **valuation**<br>赋值 | An assignment of a truth value, T or F, to each atom. | [2.3](module_02_EN.html#truth-tables) |
| **value**<br>值 | The result of evaluating an expression, such as a numeral or a list of values. A term that is stuck because it contains an unknown input need not be a computed value. | [5.1.3](module_05_EN.html#rewriting) |
| **variable capture**<br>变元捕获 | When a free variable in an inserted term becomes bound by a surrounding quantifier or other binder. This can change the meaning. Rename bound variables to fresh names before substitution when necessary. | [3.5.2](module_03_EN.html#substitution) |
| **variant**<br>变式 | A measure for a loop that strictly decreases at every iteration in a well-founded order. It rules out infinitely many iterations. | [5.8.1](module_05_EN.html#loop-invariant) |
| **verification**<br>验证 | Showing that an implementation meets its specification. “Are we building the product right?” | [1.2](module_01_EN.html#formal) |
| **verified**<br>经过验证的 | A program is verified against a specification when the corresponding correctness theorem has been proved under stated assumptions. The choice of specification still needs validation. | [12.1](module_12_EN.html#verify) |
| **vocabulary**<br>词汇表 | The non-logical symbols of a language, each with its arity: constants, function symbols and predicate symbols; also called a signature. | [3.2](module_03_EN.html#language) |

<div class="section-anchor" id="g-w"></div>

### W

| Term | Meaning | Section |
|---|---|---|
| **well-founded**<br>良基的 | A relation is well-founded if it has no infinite descending chain. Isabelle writes `wf r`. | [4.4.3](module_04_EN.html#well-founded) |
| **well-founded induction**<br>良基归纳法 | To establish a property on a well-founded relation, prove it for an arbitrary x assuming it for all predecessors of x. Structural and strong induction are special cases. | [5.6](module_05_EN.html#strong) |
| **well-order**<br>良序 | A linear order with no infinite strictly descending chain, such as ≤ on `nat`. The rule `less_induct` uses the associated strict order. | [11.8](module_11_EN.html#complete) |
| **witness**<br>见证 | An element that makes an ∃ true, or that shows that a ∀-property fails. | [3.3](module_03_EN.html#structures), [4.2.3](module_04_EN.html#rel-props) |
