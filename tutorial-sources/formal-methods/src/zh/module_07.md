---
title: 在 Isabelle 中使用自然演绎
part: 2
lead: 逐条应用规则，把模块 6 的纸上证明写成 Isabelle 证明脚本。读懂每一步的证明状态，并找出证明步骤失败的原因。
minutes: 240
needs: 模块 1、2、3 和 6
goals:
  - 区分 Isabelle 的元逻辑（⟹、⋀、≡）和对象逻辑 HOL（⟶、∀、=），读懂用 ⟹ 写成的规则
  - 用 `thm` 查出每条自然演绎规则在 Isabelle 中的名字和陈述
  - 用 `rule`、`erule`、`drule`、`frule`、`assumption`、`intro` 和 `elim` 反向构造证明，并用 `done` 结束证明
  - 解释图式变量、合一和固定变元，以及量词步骤为什么必须按正确的顺序进行
  - 用 `ccontr` 和 `classical` 证明经典逻辑的定律，并根据错误消息修复出错的步骤
  - 让 `blast` 自动找到这样的证明，并清楚它替你做了什么
imports: Main
---

## 一个系统中的两种逻辑 {#meta}

在[模块 6](module_06_ZH.html) 中，你在纸上构造了自然演绎（natural deduction）证明：从你想要的公式出发，选一条能得出它的规则，然后一步步向上推，直到每个分支都终止于一个假设。Isabelle 正是这样构造证明的，而且会检查每一步。在本模块中，你将在 Isabelle 中一条规则一条规则地重做模块 6 的证明，让每一棵纸上的证明树都变成一段简短的证明脚本（proof script）。

在做第一个证明之前，你需要先学会读 Isabelle 书写规则和目标所用的记法。这套记法涉及第二种逻辑：一种位于 HOL 之下、更小的逻辑。

### 元逻辑 Pure {#meta-pure}

模块 1 说过，Isabelle 是一个可以在其中定义多种逻辑的框架。这个框架有一个属于自己的小逻辑，叫作 **Isabelle/Pure**，简称 Pure。它唯一的任务是说明什么是规则、什么是证明。其他所有逻辑，包括 HOL，都是在 Pure 里面定义的。

::: definition 元逻辑与对象逻辑
**元逻辑**（meta-logic）是一种用来陈述另一种逻辑的规则和证明的逻辑，那另一种逻辑叫作**对象逻辑**（object logic）。在 Isabelle 中，元逻辑是 **Pure**，对象逻辑是 **HOL**。Pure 有三个自己的符号：⟹（读作“由……推出”）、⋀（读作“对任意的……”）以及 ≡。≡ 是 Pure 自己的相等，Isabelle 主要用它来陈述定义。
:::

每个 Pure 符号都有一个对应的 HOL 符号，你在模块 2 和模块 3 中已经认识它们了：

| Pure | 读作 | HOL | 读作 |
|---|---|---|---|
| `A ⟹ B` | 由 A 推出 B | `A ⟶ B` | A 蕴涵 B |
| `⋀x. P x` | 对任意的 x，P x 成立 | `∀x. P x` | 对所有 x，P x 成立 |
| `a ≡ b` | a 等于 b；在定义中，a 定义为 b | `a = b` | a 等于 b |

在 Isabelle/jEdit 中，输入 `==>` 得到 ⟹，输入 `!!` 得到 ⋀，输入 `==` 得到 ≡。下文还会出现括号 ⟦ 和 ⟧，它们分别用 `[|` 和 `|]` 输入。

Isabelle 为什么需要两种箭头？因为自然演绎的规则不是公式。模块 6 的规则 (∧I) 并不是说“A ∧ B 为真”，而是说“如果你已经推导出了 A，也推导出了 B，就可以写下 A ∧ B”。这是一个关于推导的陈述，模块 6 把它画成一条横线。Pure 给了 Isabelle 一种语言，用来表达这类陈述。在 Pure 中，(∧I) 写作

$$
\llbracket A;\ B \rrbracket \Imp A \land B
$$

读作“由 A 和 B 推出 A ∧ B”。公式 A、B 和 A ∧ B 属于 HOL；括号、分号和 ⟹ 属于 Pure。HOL 公式的类型是 `bool`。Pure 的陈述有自己的类型 `prop`；在需要 Pure 陈述的地方，Isabelle 会把 HOL 公式转换成 Pure 陈述，而不会显示给你看。

::: fact 有多个前提的规则
`A₁ ⟹ A₂ ⟹ … ⟹ Aₙ ⟹ C` 的意思是 `A₁ ⟹ (A₂ ⟹ … ⟹ (Aₙ ⟹ C))`，Isabelle 把它显示为 `⟦A₁; A₂; …; Aₙ⟧ ⟹ C`：由前提（premise）A₁ 到 Aₙ 推出结论 C。前提本身也可以是一条规则：在 `(A ⟹ B) ⟹ C` 中，前提 `A ⟹ B` 是 B 的一个推导，其中可以假设 A。
:::

图 7.1 展示了这两层，以及一条规则怎样同时用到这两层。

::: figure id=fig-07-1
Isabelle 的两层逻辑。HOL 公式的类型是 `bool`，用 ¬ ∧ ∨ ⟶ ∀ ∃ 和 = 书写。规则和目标是 Pure 的陈述，类型是 `prop`，由 HOL 公式通过 ⟹、⋀ 和 ≡ 构成。
:::

### 目标也用同一种箭头 {#meta-goals}

Isabelle 书写目标（goal）时也用 ⟹。比较下面两条引理：

```isabelle
lemma "A ⟹ A ∨ B"
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ⟹ A ∨ B
```

这个目标是一条规则：由 A 推出 A ∨ B。A 是你可以使用的**假设**（assumption），A ∨ B 是你必须得出的**结论**（conclusion）。模块 2 中的 `blast` 能证明它：

```isabelle
  by blast
```

```isabelle
lemma "A ⟶ A ∨ B"
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ⟶ A ∨ B
```

这里整个目标是一个 HOL 公式，还没有任何假设。它说的是同一件事，`blast` 也能证明它：

```isabelle
  by blast
```

两者的区别在于你怎样处理这两种形式。在纸上，证明 A ⟶ A ∨ B 的第一步是 (⟶I)：假设 A，再证明 A ∨ B。在 Isabelle 中，这一步把目标中的 ⟶ 变成 ⟹，之后目标就和第一条引理一模一样了。你会在第 7.3 节走这一步。

手册《Programming and Proving in Isabelle/HOL》给出了一条实用的建议：如果你以后想把一条引理当作规则来用，就把它陈述为 ⟦A₁; …; Aₙ⟧ ⟹ C，而不是 A₁ ∧ … ∧ Aₙ ⟶ C，因为 Isabelle 可以直接应用前一种形式。本模块中的引理保留模块 6 中的 ⟶ 形式，这样每个 Isabelle 证明都能一步一步地跟着它的纸上证明树走。

### 用 ≡ 写成的定义 {#meta-def}

Pure 的第三个符号 ≡ 出现在定义中。模块 6 把 ¬A 解释为 A ⟶ ⊥。HOL 也是这样定义否定的，命令 `thm` 可以显示这一点（它按名字显示一个已经存储的定理；第 7.2 节会经常用到它）：

```isabelle
thm not_def
```

```output result
¬ ?P ≡ ?P ⟶ False
```

把它读作“¬P 定义为 P ⟶ False”。Isabelle 把 ⊥ 写作 `False`。问号是什么意思，第 7.2 节会解释。

::: pitfall
⟹ 属于 Pure。它连接的是陈述，但永远不能出现在 HOL 公式内部：

```isabelle fails
lemma "(A ⟹ B) ∧ C"
```

```output
*** Inner syntax error⌂
*** at "∧ C"
*** Failed to parse prop
```

Isabelle 报告“Inner syntax error”（内层语法错误）和“Failed to parse prop”（未能解析 prop）：它把 `(A ⟹ B)` 读成了一个 Pure 陈述，接下来就无法处理 `∧ C` 了，因为 ∧ 连接的是 HOL 公式。在公式内部要写 ⟶。还要注意，⟹ 比 HOL 的任何符号结合得都弱：`A ∧ B ⟹ C` 的意思是 `(A ∧ B) ⟹ C`。
:::

## 规则就是定理 {#rules}

### 用 thm 查看规则 {#rules-thm}

在 Isabelle 中，规则本身就是定理。如果规则有前提，通常用 ⟹ 把前提和结论连接起来。用 `thm` 就能查看这条规则：

```isabelle
thm conjI
```

```output result
⟦?P; ?Q⟧ ⟹ ?P ∧ ?Q
```

把它和模块 6 画出的 (∧I) 比较一下：

```prooftree
P ∧ Q   (∧I)
  P
  Q
```

横线上方的前提变成了 ⟹ 前面的前提，横线下方的结论变成了 ⟹ 后面的结论。名字 conjI 是 **conjunction introduction**（合取引入）的缩写。

::: definition 图式变量
**图式变量**（schematic variable），又叫**未知量**（unknown），是带问号的变量，例如 `?P`。它是一个占位符：使用定理时，Isabelle 可以把它换成任何类型合适的项（term），但每一处出现都要换成同一个项。Isabelle 存储一条已经证明的引理时，会把引理中的自由变元（free variable）变成图式变量，以此记下这条引理对这些变元的所有取值都成立。
:::

所以 conjI 对任意两个公式都适用。你可以用 `of` 自己选定这两个公式，`of` 按从左到右的顺序替换图式变量：

```isabelle
thm conjI[of "door_closed" "lift_stopped"]
```

```output result
⟦door_closed; lift_stopped⟧ ⟹ door_closed ∧ lift_stopped
```

这里的 `door_closed` 和 `lift_stopped` 是类型为 `bool` 的自由变元，比如说，关于一部电梯的两个事实（门已关好，电梯已停稳）。通常你不必手工选择：Isabelle 会通过合一自己找到正确的替换（第 7.3 节）。

### 模块 6 的规则 {#rules-table}

下面是 Isabelle 所陈述的模块 6 的规则。下面每条 `thm` 命令都显示几条规则，每行一条，顺序与命令中名字的顺序相同：

```isabelle
thm conjI conjunct1 conjunct2 conjE disjI1 disjI2 disjE
```

```output result
  ⟦?P; ?Q⟧ ⟹ ?P ∧ ?Q
  ?P ∧ ?Q ⟹ ?P
  ?P ∧ ?Q ⟹ ?Q
  ⟦?P ∧ ?Q; ⟦?P; ?Q⟧ ⟹ ?R⟧ ⟹ ?R
  ?P ⟹ ?P ∨ ?Q
  ?Q ⟹ ?P ∨ ?Q
  ⟦?P ∨ ?Q; ?P ⟹ ?R; ?Q ⟹ ?R⟧ ⟹ ?R
```

```isabelle
thm impI mp impE notI notE FalseE
```

```output result
  (?P ⟹ ?Q) ⟹ ?P ⟶ ?Q
  ⟦?P ⟶ ?Q; ?P⟧ ⟹ ?Q
  ⟦?P ⟶ ?Q; ?P; ?Q ⟹ ?R⟧ ⟹ ?R
  (?P ⟹ False) ⟹ ¬ ?P
  ⟦¬ ?P; ?P⟧ ⟹ ?R
  False ⟹ ?P
```

```isabelle
thm allI spec allE exI exE
```

```output result
  (⋀x. ?P x) ⟹ ∀x. ?P x
  ∀x. ?P x ⟹ ?P ?x
  ⟦∀x. ?P x; ?P ?x ⟹ ?R⟧ ⟹ ?R
  ?P ?x ⟹ ∃x. ?P x
  ⟦∃x. ?P x; ⋀x. ?P x ⟹ ?Q⟧ ⟹ ?Q
```

```isabelle
thm ccontr classical refl subst ssubst iffI iffD1 iffD2
```

```output result
  (¬ ?P ⟹ False) ⟹ ?P
  (¬ ?P ⟹ ?P) ⟹ ?P
  ?t = ?t
  ⟦?s = ?t; ?P ?s⟧ ⟹ ?P ?t
  ⟦?t = ?s; ?P ?s⟧ ⟹ ?P ?t
  ⟦?P ⟹ ?Q; ?Q ⟹ ?P⟧ ⟹ ?P = ?Q
  ⟦?Q = ?P; ?Q⟧ ⟹ ?P
  ⟦?P = ?Q; ?Q⟧ ⟹ ?P
```

下表把每条规则和它对应的纸上规则并排列出：

| 纸上规则（模块 6） | Isabelle 中的名字 | `thm` 显示的陈述 |
|---|---|---|
| (∧I) | `conjI` | `⟦?P; ?Q⟧ ⟹ ?P ∧ ?Q` |
| (∧E₁) | `conjunct1` | `?P ∧ ?Q ⟹ ?P` |
| (∧E₂) | `conjunct2` | `?P ∧ ?Q ⟹ ?Q` |
| (∧E₁) 和 (∧E₂) 合在一起 | `conjE` | `⟦?P ∧ ?Q; ⟦?P; ?Q⟧ ⟹ ?R⟧ ⟹ ?R` |
| (∨I₁) | `disjI1` | `?P ⟹ ?P ∨ ?Q` |
| (∨I₂) | `disjI2` | `?Q ⟹ ?P ∨ ?Q` |
| (∨E) | `disjE` | `⟦?P ∨ ?Q; ?P ⟹ ?R; ?Q ⟹ ?R⟧ ⟹ ?R` |
| (⟶I) | `impI` | `(?P ⟹ ?Q) ⟹ ?P ⟶ ?Q` |
| (⟶E) | `mp` | `⟦?P ⟶ ?Q; ?P⟧ ⟹ ?Q` |
| (⟶E)，消去形式 | `impE` | `⟦?P ⟶ ?Q; ?P; ?Q ⟹ ?R⟧ ⟹ ?R` |
| (¬I) | `notI` | `(?P ⟹ False) ⟹ ¬ ?P` |
| (¬E)，?R 取 ⊥ | `notE` | `⟦¬ ?P; ?P⟧ ⟹ ?R` |
| (⊥E) | `FalseE` | `False ⟹ ?P` |
| (∀I) | `allI` | `(⋀x. ?P x) ⟹ ∀x. ?P x` |
| (∀E) | `spec` | `∀x. ?P x ⟹ ?P ?x` |
| (∀E)，消去形式 | `allE` | `⟦∀x. ?P x; ?P ?x ⟹ ?R⟧ ⟹ ?R` |
| (∃I) | `exI` | `?P ?x ⟹ ∃x. ?P x` |
| (∃E) | `exE` | `⟦∃x. ?P x; ⋀x. ?P x ⟹ ?Q⟧ ⟹ ?Q` |
| (RAA) | `ccontr` | `(¬ ?P ⟹ False) ⟹ ?P` |
| (RAA)，变体 | `classical` | `(¬ ?P ⟹ ?P) ⟹ ?P` |
| (=I) | `refl` | `?t = ?t` |
| (=E) | `subst` | `⟦?s = ?t; ?P ?s⟧ ⟹ ?P ?t` |
| (=E)，从右到左 | `ssubst` | `⟦?t = ?s; ?P ?s⟧ ⟹ ?P ?t` |
| 无 | `iffI` | `⟦?P ⟹ ?Q; ?Q ⟹ ?P⟧ ⟹ ?P = ?Q` |
| 无 | `iffD1` | `⟦?Q = ?P; ?Q⟧ ⟹ ?P` |
| 无 | `iffD2` | `⟦?P = ?Q; ?Q⟧ ⟹ ?P` |

有几点值得注意：

- 名字遵循一种规律：`I` 表示引入（introduction），`E` 表示消去（elimination），`D` 表示析构（destruction，下文解释），`1` 和 `2` 表示一条规则的两个版本。`mp` 是 **modus ponens**（肯定前件式），`spec` 是 **specialisation**（特化），`refl` 是 **reflexivity**（自反性）。
- ⊥ 就是 `False`。Isabelle 显示 ¬ 时在后面加一个空格：`¬ ?P`。
- `notE` 的结论是任意公式 `?R`。取 `?R` 为 `False` 时，它就是 (¬E)，由 ¬P 和 P 推导出 ⊥。取 `?R` 为其他公式时，它相当于先用 (¬E) 再用 (⊥E)，而 (⊥E) 由 ⊥ 可以推导出任何公式。
- `ccontr` 恰好就是 (RAA)：如果假设 ¬P 会导致 ⊥，那么 P 成立。第 7.7 节会解释 `classical`。
- 对于公式，Isabelle 把 ⟷ 显示为 `=`（模块 3），所以 `iffI` 中的 `?P = ?Q` 就是 ?P ⟷ ?Q。模块 6 列出的规则中没有关于 ⟷ 的：`iffI` 由两个方向的蕴涵证明一个等价式，`iffD1` 和 `iffD2` 则按两个方向中的一个使用已有的等价式。

### 规则的三种形状 {#rules-shapes}

表中的大多数规则都属于三种形状之一。形状决定了你怎样使用一条规则（第 7.3 节和第 7.4 节），所以值得学会辨认它。

::: definition 引入规则、消去规则与析构规则
- **引入规则**（introduction rule）的联结词出现在结论中：`conjI`、`disjI1`、`disjI2`、`impI`、`notI`、`allI`、`exI`、`iffI`。
- **消去规则**（elimination rule）的联结词（或者 `False`）出现在第一个前提中，这个前提叫作**主前提**（major premise）；它的结论是一个任意的公式，即一个像 `?R` 这样的图式变量。它的其他前提说明在证明这个公式时可以假设什么：`conjE`、`disjE`、`impE`、`notE`、`FalseE`、`allE`、`exE`。
- **析构规则**（destruction rule）的联结词出现在主前提中，结论则是主前提的一部分或它的一个实例：`conjunct1`、`conjunct2`、`mp`、`spec`、`iffD1`、`iffD2`。
:::

对同一条纸上规则，Isabelle 常常提供两个版本：一条读起来和纸上规则一样的析构规则（`conjunct1`、`mp`、`spec`），以及一条做同样的工作、但形式更适合对假设进行推理的消去规则（`conjE`、`impE`、`allE`）。第 7.4 节会说明第二种形式好在哪里。

那些解除（discharge）假设或者需要本征变元（eigenvariable）的规则值得仔细看一看，因为 Pure 不用任何文字就表达了它们的附加条件（side condition）。

::: fact Pure 怎样表达解除和本征变元
- 在 `impI`，即 `(?P ⟹ ?Q) ⟹ ?P ⟶ ?Q` 中，前提 `?P ⟹ ?Q` 是 ?Q 的一个推导，其中可以使用假设 ?P：这就是模块 6 中的 [A]¹。这个假设恰好在该前提内部可用，所以不需要用编号来标记解除。
- 在 `disjE` 中，前提 `?P ⟹ ?R` 和 `?Q ⟹ ?R` 是两种情形，各有自己的假设。
- 在 `allI`，即 `(⋀x. ?P x) ⟹ ∀x. ?P x` 中，前提说的是“对任意的 x，?P x 成立”。变元 x 局限于这个前提之内，所以它不可能出现在外面的任何假设中。这正是 (∀I) 的本征变元条件。
- 在 `exE`，即 `⟦∃x. ?P x; ⋀x. ?P x ⟹ ?Q⟧ ⟹ ?Q` 中，第二个前提说的是“对任意一个满足 ?P x 的 x，推导出 ?Q”。?Q 位于 ⋀x 的辖域（scope）之外，所以不能依赖这个局部的 x。这正是 (∃E) 的附加条件：本征变元不能在结论中自由出现。
:::

## 反向证明：rule 与 assumption {#backward}

### 证明思路 {#backward-plan}

以模块 6 用自然演绎推导出的第一个定理 A ∧ B ⟶ B ∧ A 为例（[第 6.4 节](module_06_ZH.html#connectives)）。下面是它的证明树：

```prooftree
A ∧ B ⟶ B ∧ A   (⟶I¹)
  B ∧ A   (∧I)
    B   (∧E₂)
      [A ∧ B]¹
    A   (∧E₁)
      [A ∧ B]¹
```

按你当初找到它的方式，从下往上读。这个公式是一个蕴涵，所以最后一步是 (⟶I)：假设 A ∧ B，证明 B ∧ A。B ∧ A 是一个合取，所以上面一步是 (∧I)，它留下 B 和 A。两者都可以从假设中得出，分别用 (∧E₂) 和 (∧E₁)。在 Isabelle 中，你按同样的顺序走同样的步骤。每一步说出一条规则的名字；Isabelle 把这条规则应用到目标上，并告诉你还剩下什么。

### 应用一条规则 {#backward-rule}

先陈述引理。有了名字 `swap_and`，以后就可以引用它：

```isabelle
lemma swap_and: "A ∧ B ⟶ B ∧ A"
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∧ B ⟶ B ∧ A
```

`proof (prove)` 表示 Isabelle 正在等待证明步骤。它下面列出了仍有待证明的**子目标**（subgoal），并带有编号。一开始只有一个子目标：整个陈述。

::: definition 子目标与证明状态
**子目标**的形式是 `⋀x₁ … xₖ. ⟦H₁; …; Hₙ⟧ ⟹ C`：对变元 x₁ … xₖ 的任意取值（第 7.6 节），在**假设** H₁ … Hₙ 之下，证明**结论** C。变元和假设都可以没有。**证明状态**（proof state）是子目标的列表。列表为空时，证明就完成了。
:::

子目标就是模块 6 反向搜索中的目标 Γ ⊢ C（[第 6.7 节](module_06_ZH.html#search)），只不过是用 Pure 写的：假设 Γ 写在 ⟹ 前面，结论 C 写在它后面。

::: definition 证明方法 rule
`apply (rule r)` 把规则 r 反向应用到子目标 1 上。它把 r 的结论与子目标的结论合一（见下文的“合一”），然后把这个子目标换成若干个新的子目标，r 的每个前提对应一个。每个新的子目标都保留原来那个子目标的假设；形如 `P ⟹ Q` 的前提还会把 P 加入这些假设。
:::

第一步是 (⟶I)：

```isabelle
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∧ B ⟹ B ∧ A
```

`impI` 是 `(?P ⟹ ?Q) ⟹ ?P ⟶ ?Q`。取 ?P = A ∧ B、?Q = B ∧ A，它的结论 `?P ⟶ ?Q` 就与目标相匹配，所以新的子目标就是它的前提，即 `A ∧ B ⟹ B ∧ A`。现在 A ∧ B 是一个假设。它在这个子目标中可用，在由这个子目标衍生出的每个子目标中也都可用，正像证明树中未解除的假设（open assumption）[A ∧ B]¹ 一样。

接下来是 (∧I)：

```isabelle
  apply (rule conjI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ∧ B ⟹ B
 2. A ∧ B ⟹ A
```

`conjI` 有两个前提，所以现在有两个子目标，分别对应证明树的两个分支。它们都保留了假设 A ∧ B。这里的 `rule` 和 `assumption` 步骤只作用于子目标 1，子目标 2 要等一等。其他方法，如 `auto` 和 `simp_all`，可以作用于所有子目标（模块 5）。

现在反向使用 (∧E₂)：

```isabelle
  apply (rule conjunct2)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ∧ B ⟹ ?P5 ∧ B
 2. A ∧ B ⟹ A
```

`conjunct2` 是 `?P ∧ ?Q ⟹ ?Q`。它的结论 ?Q 与 B 相匹配，所以它的前提变成一个合取式：右半部分是 B，左半部分还不知道。Isabelle 在新的子目标中把这个左半部分保留为一个图式变量 `?P5`：它是变量 `?P` 加上数字 5，这个数字叫作它的**索引**（index），作用是避免与其他变量冲突（索引没有别的含义）。在纸上，你会看一眼假设，马上写下 A ∧ B。Isabelle 则把这个选择推迟，直到后面的某一步把它确定下来。

### 用假设关闭子目标 {#backward-assumption}

::: definition 证明方法 assumption
如果子目标 1 的结论能与它的某个假设合一，`apply assumption` 就证明了这个子目标。结论中的图式变量会按需要被实例化（instantiate），而且是在整个证明状态中处处实例化。
:::

```isabelle
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∧ B ⟹ A
```

把 `?P5 ∧ B` 与假设 `A ∧ B` 合一，就把 ?P5 定为 A，于是这个子目标被关闭了：这就是左边分支的叶子 [A ∧ B]¹。右边的分支用 `conjunct1` 以同样的方式处理，它的前提变成一个左边是 A 的合取式：

```isabelle
  apply (rule conjunct1)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∧ B ⟹ A ∧ ?Q7
```

```isabelle
  apply assumption
```

```output state
proof (prove)
goal:
No subgoals!
```

Isabelle 显示“No subgoals!”（没有子目标了！）：已经没有剩下的子目标了。`done` 结束这个证明：

```isabelle
  done
```

::: definition 命令 done
`done` 在没有剩下子目标时结束一个证明。它自己不证明任何东西：只要还剩下子目标，`done` 就会失败（第 7.8 节）。
:::

现在 Isabelle 已经用这条引理的名字把它存储起来了：

```isabelle
thm swap_and
```

```output result
?A ∧ ?B ⟶ ?B ∧ ?A
```

自由变元 A 和 B 变成了图式变量。`swap_and` 对任意两个公式都成立，你可以像使用 `conjI` 那样把它当作规则来用。图 7.2 把证明树和证明脚本并排放在一起。

::: figure id=fig-07-2
A ∧ B ⟶ B ∧ A 的证明树和它的证明脚本。从根部开始，每个 `rule` 步骤给证明树添加一步推理；每个 `assumption` 步骤关闭一个叶子。每一步之后的目标列出了仍未关闭的分支。
:::

::: analogy
证明状态是一个待办事项列表。在这些逐条规则的脚本中，`apply` 将第一项替换为所选步骤的子目标；`done` 检查列表是否为空。
:::

### 合一 {#backward-unification}

::: definition 合一
**合一**（unification）就是给图式变量选择合适的值，使两个项变得相同。Isabelle 每次应用规则时都会用到合一。`rule` 把规则的结论与子目标的结论合一，`assumption` 把子目标的结论与某个假设合一。如果怎样取值都不能使两个项相同，这一步就无法成功。合一必须遵守类型和变元辖域的限制。比较两个项时，Isabelle 允许约束变元改名和 λ 转换，但不会在合一过程中去证明任意的算术恒等式。高阶合一没有通用的判定算法，搜索也未必能找到所有可行的实例化方式。
:::

| 项 1 | 项 2 | 合一的结果 |
|---|---|---|
| `?P ⟶ ?Q` | `A ∧ B ⟶ B ∧ A` | ?P = A ∧ B，?Q = B ∧ A |
| `?P5 ∧ B` | `A ∧ B` | ?P5 = A |
| `?P ∧ ?Q` | `A ∧ (B ∨ C)` | ?P = A，?Q = B ∨ C |
| `?P ∨ ?Q` | `B ∧ A` | 不可能：∨ 不是 ∧ |
| `A ∧ ?Q` | `B ∧ A` | 不可能：A 不是 B |

最后一行很重要。目标中的 A 和 B 不是图式变量：它们是自由变元，代表固定但任意的公式，合一永远不会替换它们。正因为如此，这个证明对每个 A 和 B 都成立：它从未用到关于它们的任何信息。

::: keyidea
在 Isabelle 中证明，就是从根部向上构造纸上的证明树。`rule` 在一个未关闭的分支顶端添加一步推理，`assumption` 在一个未解除的假设处关闭一个分支，而图式变量是证明树中你还没有填上的部分。
:::

## 使用假设：erule、drule 与 frule {#assumptions}

在第 7.3 节中，合取式 A ∧ B 就在假设当中，你却是从 B 和 A 出发反向推理，才得到它的两部分的，途中还要让 Isabelle 去猜 ?P5。在纸上，你的思路正好相反：你有 A ∧ B，所以把它拆开。消去规则和析构规则就是为此而设的，Isabelle 有三个证明方法，专门把它们应用到假设上。

### erule：拆开一个假设 {#assumptions-erule}

::: definition 证明方法 erule
`apply (erule r)` 把消去规则 r 应用到子目标 1 的某个假设上。它把 r 的主前提与一个假设合一，并把 r 的结论与子目标的结论合一。然后它删去那个假设，并为 r 的其余每个前提各产生一个新的子目标。
:::

用 `conjE`，即 `⟦?P ∧ ?Q; ⟦?P; ?Q⟧ ⟹ ?R⟧ ⟹ ?R`，效果是把一个假设 P ∧ Q 换成两个假设 P 和 Q。这样，交换 A 与 B 的那个证明就更短了：

```isabelle
lemma "A ∧ B ⟶ B ∧ A"
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∧ B ⟹ B ∧ A
```

```isabelle
  apply (erule conjE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦A; B⟧ ⟹ B ∧ A
```

```isabelle
  apply (rule conjI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦A; B⟧ ⟹ B
 2. ⟦A; B⟧ ⟹ A
```

```isabelle
  apply assumption
  apply assumption
  done
```

`erule conjE` 之后，A 和 B 是两个独立的假设，所以 B ∧ A 的每一半都由 `assumption` 关闭，什么也不用猜。这是使用已有合取式的常规做法。

### 分情形证明：disjE {#assumptions-cases}

析取消去 (∨E) 就是情形分析（case analysis）：要使用 A ∨ B，就先在假设 A 的情况下证明一次目标，再在假设 B 的情况下证明一次。下面是模块 6 中的 A ∨ B ⟶ B ∨ A：

```prooftree
A ∨ B ⟶ B ∨ A   (⟶I¹)
  B ∨ A   (∨E²)
    [A ∨ B]¹
    B ∨ A   (∨I₂)
      [A]²
    B ∨ A   (∨I₁)
      [B]²
```

```isabelle
lemma swap_or: "A ∨ B ⟶ B ∨ A"
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∨ B ⟹ B ∨ A
```

```isabelle
  apply (erule disjE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ⟹ B ∨ A
 2. B ⟹ B ∨ A
```

`disjE` 是 `⟦?P ∨ ?Q; ?P ⟹ ?R; ?Q ⟹ ?R⟧ ⟹ ?R`。`erule` 把它的主前提与假设 A ∨ B 匹配，并删去了这个假设。另外两个前提变成了两种情形，各有自己的假设，也就是证明树中的 [A]² 和 [B]²。在第一种情形中，B ∨ A 由 A 通过 (∨I₂) 得出：

```isabelle
  apply (rule disjI2)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ⟹ A
 2. B ⟹ B ∨ A
```

```isabelle
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. B ⟹ B ∨ A
```

第二种情形用 (∨I₁)：

```isabelle
  apply (rule disjI1)
```

```output state
proof (prove)
goal (1 subgoal):
 1. B ⟹ B
```

```isabelle
  apply assumption
  done
```

### drule 与 frule：正向推理 {#assumptions-drule}

::: definition 证明方法 drule 与 frule
`apply (drule r)` 正向应用析构规则 r。它把 r 的主前提与子目标 1 的某个假设合一，并删去那个假设。r 的其余每个前提都成为一个新的子目标，排在它们后面的是原来的子目标，只是多了 r 的结论作为新的假设。`apply (frule r)` 做的事情相同，但会保留它用过的那个假设。
:::

肯定前件式是典型的析构规则。模块 6 用三步 (⟶I) 和两步 (⟶E) 证明了 (A ⟶ B) ⟶ (B ⟶ C) ⟶ (A ⟶ C)：

```prooftree
(A ⟶ B) ⟶ (B ⟶ C) ⟶ (A ⟶ C)   (⟶I¹)
  (B ⟶ C) ⟶ (A ⟶ C)   (⟶I²)
    A ⟶ C   (⟶I³)
      C   (⟶E)
        [B ⟶ C]²
        B   (⟶E)
          [A ⟶ B]¹
          [A]³
```

在 Isabelle 中，这三个蕴涵变成了三个假设，证明树中的每个 (⟶I) 对应一步 `rule impI`：

```isabelle
lemma imp_chain: "(A ⟶ B) ⟶ (B ⟶ C) ⟶ (A ⟶ C)"
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ⟶ B ⟹ (B ⟶ C) ⟶ A ⟶ C
```

```isabelle
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦A ⟶ B; B ⟶ C⟧ ⟹ A ⟶ C
```

```isabelle
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦A ⟶ B; B ⟶ C; A⟧ ⟹ C
```

假设出现的顺序与解除编号的顺序一致：[A ⟶ B]¹、[B ⟶ C]² 和 [A]³。Isabelle 去掉了 A ⟶ C 两边的括号，因为 ⟶ 向右结合（模块 2）。现在从证明树的叶子出发正向推理：由 A 和 A ⟶ B 得到 B。

```isabelle
  apply (drule mp)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦B ⟶ C; A⟧ ⟹ A
 2. ⟦B ⟶ C; A; B⟧ ⟹ C
```

`mp` 是 `⟦?P ⟶ ?Q; ?P⟧ ⟹ ?Q`。`drule` 把它的主前提与假设中的第一个蕴涵 A ⟶ B 匹配，并删去了这个假设。`mp` 的第二个前提，这里是 A，变成了子目标 1：要使用 A ⟶ B，你必须证明 A。子目标 2 是原来的目标，只是假设中多了结论 B。

```isabelle
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦B ⟶ C; A; B⟧ ⟹ C
```

再用 B ⟶ C 重复一遍：

```isabelle
  apply (drule mp)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦A; B⟧ ⟹ B
 2. ⟦A; B; C⟧ ⟹ C
```

```isabelle
  apply assumption
  apply assumption
  done
```

`erule impE` 和 `drule mp` 做的工作相同，因为 `impE` 是 `mp` 的消去形式；用哪一个，全凭个人喜好。

如果一个假设用过之后还需要再用，`frule` 就派上用场了。下面是一个小小的演示：`frule conjunct1` 加入了 A，但保留了 A ∧ B，所以 `drule conjunct2` 还能从中取出 B。

```isabelle
lemma "A ∧ B ⟶ B ∧ A"
  apply (rule impI)
  apply (frule conjunct1)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦A ∧ B; A⟧ ⟹ B ∧ A
```

```isabelle
  apply (drule conjunct2)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦A; B⟧ ⟹ B ∧ A
```

```isabelle
  apply (rule conjI)
  apply assumption
  apply assumption
  done
```

第 7.6 节有一个适合用 `frule` 的例子，其中一个带量词的假设需要用两次。

### 一次走多步：intro 与 elim {#assumptions-intro}

::: definition 证明方法 intro 与 elim
`apply (intro r₁ … rₙ)` 把给定的引入规则应用到子目标 1 上，然后再应用到由此产生的子目标上，只要其中还有规则适用，就一直这样做下去。`apply (elim r₁ … rₙ)` 对假设应用消去规则，做法相同。
:::

```isabelle
lemma "A ∧ B ⟶ B ∧ A"
  apply (intro impI conjI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ∧ B ⟹ B
 2. A ∧ B ⟹ A
```

```isabelle
  apply (elim conjE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦A; B⟧ ⟹ B
 2. A ∧ B ⟹ A
```

```isabelle
  apply assumption
  apply (elim conjE)
  apply assumption
  done
```

`intro` 先应用了 `impI`，再应用了 `conjI`，把目标一分为二；`elim` 只拆开了子目标 1 中的合取式。在上面的 `imp_chain` 中，一步 `apply (intro impI)` 就可以代替三步 `rule impI`。

### 什么时候用哪个方法 {#assumptions-which}

| 情况 | 规则的种类 | 证明方法 | 例子 |
|---|---|---|---|
| 结论中有一个要拆开的联结词 | 引入规则 | `rule` | `apply (rule conjI)` |
| 某个假设中有一个要拆开的联结词 | 消去规则 | `erule` | `apply (erule disjE)` |
| 由某个假设可以得到一个新事实 | 析构规则 | `drule`；要保留这个假设就用 `frule` | `apply (drule mp)` |
| 结论就是某个假设 | 无 | `assumption` | `apply assumption` |
| 同一类的许多步骤 | 引入规则或消去规则 | `intro`、`elim` | `apply (intro impI conjI)` |

表中列的是常见搭配，方法名并不限制你只能使用哪类规则。`rule` 也可以反向应用消去规则或析构规则，前面的 `rule conjunct2` 就是一个例子。同样，只要定理的第一个前提和结论都能匹配相应的假设和目标，`erule` 就能使用这条定理，例如 `mp`。这些方法的区别在于怎样将定理与子目标及其假设进行归结。

::: tip
先看子目标，再找规则。如果你想处理结论的主联结词（main connective），就用 `rule` 应用它的引入规则。如果你想使用某个假设，就用 `erule` 应用这个假设的联结词的消去规则。第 7.8 节会说明把两者弄混时会发生什么。
:::

## 否定与恒假 {#negation}

第 7.1 节说明了，HOL 和模块 6 一样，把 ¬A 定义为 A ⟶ False。否定的规则都由这个定义得出：

- `notI`，即 `(?P ⟹ False) ⟹ ¬ ?P`，就是 (¬I)：要证明 ¬A，就假设 A 并推导出 False。
- `notE`，即 `⟦¬ ?P; ?P⟧ ⟹ ?R`，在 ?R 为 False 时就是 (¬E)，否则就是先用 (¬E) 再用 (⊥E)：由 ¬A 和 A 可以得出任何公式。
- `FalseE`，即 `False ⟹ ?P`，就是 (⊥E)。

这里把 `notE` 和 `erule` 一起用，它的效果值得记住：**要使用假设 ¬A，就去证明 A**。`erule notE` 删去 ¬A，并且不管原来的结论是什么，都把它变成 A。下面是模块 6 中的 ¬(A ∨ B) ⟶ ¬A ∧ ¬B：

```prooftree
¬(A ∨ B) ⟶ ¬A ∧ ¬B   (⟶I¹)
  ¬A ∧ ¬B   (∧I)
    ¬A   (¬I²)
      ⊥   (¬E)
        [¬(A ∨ B)]¹
        A ∨ B   (∨I₁)
          [A]²
    ¬B   (¬I³)
      ⊥   (¬E)
        [¬(A ∨ B)]¹
        A ∨ B   (∨I₂)
          [B]³
```

```isabelle
lemma "¬ (A ∨ B) ⟶ ¬ A ∧ ¬ B"
  apply (rule impI)
  apply (rule conjI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ¬ (A ∨ B) ⟹ ¬ A
 2. ¬ (A ∨ B) ⟹ ¬ B
```

要证明 ¬A，就假设 A 并推导出 False，即 (¬I²)：

```isabelle
  apply (rule notI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦¬ (A ∨ B); A⟧ ⟹ False
 2. ¬ (A ∨ B) ⟹ ¬ B
```

只要证明了 A ∨ B，就能由 ¬(A ∨ B) 得出 False，即 (¬E)：

```isabelle
  apply (erule notE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ⟹ A ∨ B
 2. ¬ (A ∨ B) ⟹ ¬ B
```

```isabelle
  apply (rule disjI1)
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ¬ (A ∨ B) ⟹ ¬ B
```

后一半也一样，只是改用 `disjI2`：

```isabelle
  apply (rule notI)
  apply (erule notE)
  apply (rule disjI2)
  apply assumption
  done
```

当 False 本身就在假设中时，`erule FalseE` 会立即关闭这个子目标，因为 `FalseE` 没有其他前提：

```isabelle
lemma "False ⟶ A"
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. False ⟹ A
```

```isabelle
  apply (erule FalseE)
  done
```

::: pitfall
`erule` 使用第一个合适的假设。如果有好几个否定形式的假设，`erule notE` 会取第一个，而它未必是你想要的那个。第 7.7 节有一个证明，其中第一个恰好就是对的；第 7.6 节则说明怎样指定你想要的公式（练习 7.5 需要用到）。
:::

## 量词与固定变元 {#quantifiers}

### ∀ 与固定变元 {#quantifiers-all}

模块 6 证明过：一个全称量化的合取式能给出两个全称量化的公式：

```prooftree
(∀x. P x ∧ Q x) ⟶ (∀x. P x) ∧ (∀x. Q x)   (⟶I¹)
  (∀x. P x) ∧ (∀x. Q x)   (∧I)
    ∀x. P x   (∀I)
      P a   (∧E₁)
        P a ∧ Q a   (∀E)
          [∀x. P x ∧ Q x]¹
    ∀x. Q x   (∀I)
      Q a   (∧E₂)
        P a ∧ Q a   (∀E)
          [∀x. P x ∧ Q x]¹
```

::: pitfall
有些书把这个公式写成 ∀x.(P x ∧ Q x) ⟶ (∀x. P x) ∧ (∀x. Q x)，让量词只作用于紧跟在它后面的括号。在 Isabelle 中，和模块 3、模块 6 一样，∀x 的辖域尽可能向右延伸，所以 `∀x. (P x ∧ Q x) ⟶ …` 会把整个蕴涵都放进量词里面。应该把括号加在量词外面：`(∀x. P x ∧ Q x) ⟶ …`。
:::

```isabelle
lemma "(∀x. P x ∧ Q x) ⟶ (∀x. P x) ∧ (∀x. Q x)"
  apply (rule impI)
  apply (rule conjI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ∀x. P x ∧ Q x ⟹ ∀x. P x
 2. ∀x. P x ∧ Q x ⟹ ∀x. Q x
```

子目标 1 要求证明 ∀x. P x，所以下一步是 (∀I)：

```isabelle
  apply (rule allI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⋀x. ∀x. P x ∧ Q x ⟹ P x
 2. ∀x. P x ∧ Q x ⟹ ∀x. Q x
```

`allI`，即 `(⋀x. ?P x) ⟹ ∀x. ?P x`，把 HOL 的量词 ∀x 换成了 Pure 的量词 ⋀x。现在这个子目标读作：对任意的 x，假设 ∀x. P x ∧ Q x，证明 P x。假设里的 x 被它自己的 ∀ 约束，是另一个碰巧同名的变元。⋀ 后面的 x 才是那个任意的 x；纸上的证明树把它叫作 a。

::: definition 固定变元
在子目标最前面由 ⋀ 约束的变元叫作**固定变元**（fixed variable）；Isabelle 也把它叫作**参数**（parameter）。它代表一个任意的值：它只属于自己所在的子目标，合一永远不会替换它。`allI` 会产生一个固定变元，并借此保证了 (∀I) 的本征变元条件。
:::

现在用 (∀E) 的消去形式 `allE` 来使用这个假设：

```isabelle
  apply (erule allE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⋀x. P (?x7 x) ∧ Q (?x7 x) ⟹ P x
 2. ∀x. P x ∧ Q x ⟹ ∀x. Q x
```

`allE`，即 `⟦∀x. ?P x; ?P ?x ⟹ ?R⟧ ⟹ ?R`，把假设 ∀x. P x ∧ Q x 换成了它的一个实例（instance）P t ∧ Q t，其中的项 t 还没有选定。Isabelle 把这个项写成 `?x7 x`：一个作用于固定变元 x 的图式变量。这样写记下了一点：这个项可以由 x 构造出来，因为 x 在这个未知量产生之前就已经固定了。

```isabelle
  apply (erule conjE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⋀x. ⟦P (?x7 x); Q (?x7 x)⟧ ⟹ P x
 2. ∀x. P x ∧ Q x ⟹ ∀x. Q x
```

```isabelle
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ∀x. P x ∧ Q x ⟹ ∀x. Q x
```

`assumption` 把 P (?x7 x) 与 P x 合一，于是这个项就是 x 本身：为 (∀E) 选定的实例正是那个任意的 x，就像证明树在两处都用 a 一样。后一半的做法相同，只是这一次通过 `drule` 使用 (∀E) 的析构形式 `spec`：

```isabelle
  apply (rule allI)
  apply (drule spec)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀x. P (?x13 x) ∧ Q (?x13 x) ⟹ Q x
```

```isabelle
  apply (erule conjE)
  apply assumption
  done
```

::: pitfall
⟹ 比 ∀ 结合得弱。所以 `∀x. P x ⟹ P x` 并不是关于同一个 x 的陈述：它的意思是 (∀x. P x) ⟹ P x，结论中的 x 是一个自由变元，与约束的那个 x 毫无关系。存储下来的定理表明了这一点：

```isabelle
lemma all_inst: "∀x. P x ⟹ P x"
  apply (erule allE)
  apply assumption
  done

thm all_inst
```

```output result
∀x. ?P x ⟹ ?P ?x
```

结论中的 x 变成了 `?x`，一个单独的图式变量。在这里这并无害处，因为这条引理本身就是 (∀E)。但如果你想表达的是“对每个 x，P x 蕴涵 P x”，就要写成 `⋀x. P x ⟹ P x` 或 `∀x. P x ⟶ P x`。
:::

### ∃ 与步骤的顺序 {#quantifiers-ex}

`exI`，即 `?P ?x ⟹ ∃x. ?P x`，就是 (∃I)：要证明 ∃x. P x，就对某个项 t 证明 P t，t 就是见证（witness）。反向使用时，它把见证留作一个未知量，以后再由合一确定。`exE`，即 `⟦∃x. ?P x; ⋀x. ?P x ⟹ ?Q⟧ ⟹ ?Q`，就是 (∃E)：要使用 ∃x. P x，就取一个使 P x 成立的新的 x。和 `erule` 一起用时，它把假设 ∃x. P x 变成一个固定变元 x 和一个假设 P x。

模块 6 的例子交换了 ∃x. ∀y. R x y 中的两个量词。把 R x y 读作“钥匙 x 能打开门 y”：一把万能钥匙能打开每扇门，所以每扇门都有一把钥匙。

```prooftree
(∃x. ∀y. R x y) ⟶ (∀y. ∃x. R x y)   (⟶I¹)
  ∀y. ∃x. R x y   (∀I)
    ∃x. R x b   (∃E²)
      [∃x. ∀y. R x y]¹
      ∃x. R x b   (∃I)
        R a b   (∀E)
          [∀y. R a y]²
```

从下往上读：先是 (⟶I)，然后是本征变元为 b 的 (∀I)，然后是本征变元为 a 的 (∃E)，然后是以 a 为见证的 (∃I)，最后是以 b 为实例的 (∀E)。在 Isabelle 中：

```isabelle
lemma ex_all: "(∃x. ∀y. R x y) ⟶ (∀y. ∃x. R x y)"
  apply (rule impI)
  apply (rule allI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y. ∃x. ∀y. R x y ⟹ ∃x. R x y
```

```isabelle
  apply (erule exE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y x. ∀y. R x y ⟹ ∃x. R x y
```

现在有两个固定变元：y 由 `allI` 固定（即证明树中的 b），x 由 `exE` 固定（即 a）。

```isabelle
  apply (rule exI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y x. ∀y. R x y ⟹ R (?x6 y x) y
```

见证是一个作用于两个固定变元的未知量：它可以由 y 和 x 构造出来。

```isabelle
  apply (erule allE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y x. R x (?y8 y x) ⟹ R (?x6 y x) y
```

```isabelle
  apply assumption
  done
```

`assumption` 取 x 作为见证、y 作为 ∀y 的实例，使 ⟹ 的两边完全相同。

### 先固定，后猜测 {#quantifiers-order}

如果在消去另一个量词之前就引入存在量词，会怎样？在 `exE` 之前应用 `exI`：

```isabelle
lemma "(∃x. ∀y. R x y) ⟶ (∀y. ∃x. R x y)"
  apply (rule impI)
  apply (rule allI)
  apply (rule exI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y. ∃x. ∀y. R x y ⟹ R (?x4 y) y
```

```isabelle
  apply (erule exE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y x. ∀y. R x y ⟹ R (?x4 y) y
```

```isabelle
  apply (erule allE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y x. R x (?y8 y x) ⟹ R (?x4 y) y
```

现在见证是 `?x4 y`。它产生的时候只有 y 已经固定，所以它可以由 y 构造，却不能由 x 构造，因为 x 是 `exE` 后来才固定的。要关闭这个子目标，Isabelle 必须使 ⟹ 的两边完全相同，而这需要见证就是 x。合一不允许这样做，所以 `assumption` 失败了，Isabelle 报告“Failed to apply proof method”（未能应用证明方法）：

```isabelle fails
  apply assumption
  done
```

```output
*** Failed to apply proof method⌂:
*** goal (1 subgoal):
***  1. ⋀y x. R x (?y8 y x) ⟹ R (?x4 y) y
```

按这个顺序应用规则，原本打算用的 `assumption` 就行不通了。先用 `oops` 放弃这次尝试。重新证明时，先用 `exE` 再用 `exI`，让见证可以依赖已经命名的万能钥匙：

```isabelle
  oops
```

在纸上的推导树中，这种做法相当于在 (∃E) 的辖域之外，把本征变元 a 当作存在量词的见证，违反了附加条件。Isabelle 不允许用后来才固定的 x 实例化 `?x4 y`，正是为了遵守同样的辖域限制。这并不意味着 HOL 中没有任何方法能解决这个仍含图式变量的目标。借助 HOL 的选择算子，无须引用这个局部名字也能表示一把万能钥匙。这里要看清的是，按上面的方法逐条应用规则时，见证需要依赖哪些变元。

::: keyidea
**先固定，后猜测。**`rule allI` 和 `erule exE` 固定变元，`rule exI`、`erule allE` 和 `drule spec` 引入未知量。一个未知量能依赖哪些局部变元，取决于引入它之前已经固定了哪些变元。子目标中这个未知量所带的参数记录了这种依赖关系。上下文中的参数和常量也仍然可用。先固定变元是这类证明的一种实用策略，其他 HOL 证明未必需要这样做。第 6.7 节建议先拆开带存在量词的假设，再选择实例和见证。Isabelle 对未知量的处理说明了这个策略为什么有效。
:::

如果一个陈述不是有效的（valid），那么什么顺序都不行。逆命题（converse）(∀y. ∃x. R x y) ⟶ (∃x. ∀y. R x y) 说的是：如果每扇门都有钥匙，那么存在一把万能钥匙。[第 6.6 节](module_06_ZH.html#quantifiers)给出了一个反模型（countermodel），练习 7.9 则让你亲眼看着证明的尝试卡住。

### 自己选定实例 {#quantifiers-inst}

只有当目标显示出见证必须是什么时，合一才能找到它。下面这个目标就没有显示出来：

```isabelle
lemma "∃n::nat. n + n = 6"
  apply (rule exI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ?n + ?n = 6
```

没有哪个假设能确定 `?n` 的值，`simp`（模块 1）也不会靠搜索数值见证来求解这个等式：

```isabelle fails
  apply simp
  done
```

```output
*** Failed to apply proof method⌂:
*** goal (1 subgoal):
***  1. ?n + ?n = 6
```

```isabelle
  oops
```

自己说出见证：

```isabelle
lemma "∃n::nat. n + n = 6"
  apply (rule_tac x = 3 in exI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. 3 + 3 = 6
```

```isabelle
  apply simp
  done
```

::: definition 证明方法 rule_tac、erule_tac、drule_tac 与 frule_tac
`apply (rule_tac x = t in r)` 先把规则 r 的图式变量 `?x` 换成项 t，再像 `rule` 那样应用 r。变量名按 `thm r` 显示的那样写，但不带问号；除非 t 是单个名字或数字，否则要给它加上引号；几个实例化之间用 `and` 隔开。`erule_tac`、`drule_tac` 和 `frule_tac` 的用法相同。另一种做法是用 `of`（第 7.2 节）实例化规则，再应用得到的结果：`apply (rule exI[of _ 3])`，其中 `_` 跳过 ?P。
:::

合一也可能选错。下面是一个小小的不变式（invariant）论证：如果从一个安全状态出发的每一步都通向一个安全状态，并且 s 是安全的，那么从 s 出发走两步，到达的也是一个安全状态。

```isabelle
lemma "⟦∀x. safe x ⟶ safe (step x); safe s⟧ ⟹ safe (step (step s))"
  apply (frule spec)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦∀x. safe x ⟶ safe (step x); safe s; safe ?x ⟶ safe (step ?x)⟧
    ⟹ safe (step (step s))
```

带量词的假设要用两次，每一步用一次，所以 `frule spec` 在加入一个带未知量 `?x` 的实例的同时保留了它。`erule impE` 使用这个实例；它的前提 `safe ?x` 变成子目标 1，`assumption` 取 ?x = s 关闭了这个子目标：

```isabelle
  apply (erule impE)
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦∀x. safe x ⟶ safe (step x); safe s; safe (step s)⟧
    ⟹ safe (step (step s))
```

第二步也分三步来做。这次无须再保留全称假设，所以把 `frule spec` 换成 `erule allE`：

```isabelle
  apply (erule allE)
  apply (erule impE)
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦safe s; safe (step s); safe (step s)⟧ ⟹ safe (step (step s))
```

这一次，`assumption` 有两个候选的假设可以与 `safe ?x` 合一：safe s 和 safe (step s)。它取了第一个，于是未知量又变成了 s，证明就卡住了：没有哪个假设说 safe (step (step s))。

```isabelle
  oops
```

告诉 Isabelle 你想要哪个实例：

```isabelle
lemma safe_twice: "⟦∀x. safe x ⟶ safe (step x); safe s⟧ ⟹ safe (step (step s))"
  apply (frule spec)
  apply (erule impE)
  apply assumption
  apply (erule_tac x = "step s" in allE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦safe s; safe (step s); safe (step s) ⟶ safe (step (step s))⟧
    ⟹ safe (step (step s))
```

```isabelle
  apply (erule impE)
  apply assumption
  apply assumption
  done
```

这类关于系统所能到达的每个状态的论证，会在模块 13 中再次出现。

## 经典推理与相等 {#classical}

### 反证法 {#classical-raa}

到目前为止，我们明确使用的自然演绎规则在直觉主义逻辑中都有对应规则，还没有用过 (RAA)。这并不意味着底层的 HOL 理论属于直觉主义逻辑，也不意味着自动证明方法用到的库中事实都有构造性证明。模块 6 的[第 6.5 节](module_06_ZH.html#classical)讲过，不用 (RAA) 就推导不出某些重言式（tautology）。排中律（law of excluded middle）A ∨ ¬A 是典型的例子。先试试不用 (RAA) 来证明它：

```isabelle
lemma "A ∨ ¬ A"
  apply (rule disjI1)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A
```

A 是不可证的：关于 A，什么也不知道。`disjI2` 会留下 ¬A，也好不到哪里去。放弃这次尝试：

```isabelle
  oops
```

出路是 (RAA)，它在 Isabelle 中就是 `ccontr`。下面是第 6.5 节中的推导：

```prooftree
A ∨ ¬A   (RAA¹)
  ⊥   (¬E)
    [¬(A ∨ ¬A)]¹
    A ∨ ¬A   (∨I₂)
      ¬A   (¬I²)
        ⊥   (¬E)
          [¬(A ∨ ¬A)]¹
          A ∨ ¬A   (∨I₁)
            [A]²
```

```isabelle
lemma "A ∨ ¬ A"
  apply (rule ccontr)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ¬ (A ∨ ¬ A) ⟹ False
```

这就是 (RAA¹)：假设目标的否定，推导出 False。下一步是证明树底部的那个 (¬E)，反向使用：

```isabelle
  apply (rule notE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ¬ (A ∨ ¬ A) ⟹ ¬ ?P2
 2. ¬ (A ∨ ¬ A) ⟹ ?P2
```

要推导出 False，就要找一个公式 `?P2`，使 ¬?P2 和 ?P2 都成立。这一步用的是 `rule notE`，而不是 `erule notE`，因为在证明树中更靠上的地方还要再用到假设 ¬(A ∨ ¬A)，而 `erule` 会把它删去。

```isabelle
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ¬ (A ∨ ¬ A) ⟹ A ∨ ¬ A
```

子目标 1 与假设合一，这把 ?P2 定为 A ∨ ¬A：这就是叶子 [¬(A ∨ ¬A)]¹。剩下的步骤沿着证明树走：(∨I₂)、(¬I²)、(¬E) 和 (∨I₁)。

```isabelle
  apply (rule disjI2)
  apply (rule notI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦¬ (A ∨ ¬ A); A⟧ ⟹ False
```

```isabelle
  apply (erule notE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ⟹ A ∨ ¬ A
```

```isabelle
  apply (rule disjI1)
  apply assumption
  done
```

前三步，即 `rule ccontr`、`rule notE` 和 `assumption`，合起来完成的工作相当于一条规则 `classical`，即 `(¬ ?P ⟹ ?P) ⟹ ?P`：假设目标的否定，然后证明目标本身。

```isabelle
lemma "A ∨ ¬ A"
  apply (rule classical)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ¬ (A ∨ ¬ A) ⟹ A ∨ ¬ A
```

```isabelle
  apply (rule disjI2)
  apply (rule notI)
  apply (erule notE)
  apply (rule disjI1)
  apply assumption
  done
```

库中已经有这条定律，只是两个析取项的顺序相反：

```isabelle
thm excluded_middle
```

```output result
¬ ?P ∨ ?P
```

### 一条德摩根律 {#classical-demorgan}

第 6.5 节指出，德摩根律（De Morgan’s laws）的四个方向中只有一个需要 (RAA)：¬(A ∧ B) ⟶ ¬A ∨ ¬B。思路：假设 ¬A ∨ ¬B 为假。那么 A 必须成立，否则 ¬A ∨ ¬B 将成立；同理 B 也成立。但 A ∧ B 与 ¬(A ∧ B) 矛盾。

```prooftree
¬(A ∧ B) ⟶ ¬A ∨ ¬B   (⟶I¹)
  ¬A ∨ ¬B   (RAA²)
    ⊥   (¬E)
      [¬(A ∧ B)]¹
      A ∧ B   (∧I)
        A   (RAA³)
          ⊥   (¬E)
            [¬(¬A ∨ ¬B)]²
            ¬A ∨ ¬B   (∨I₁)
              [¬A]³
        B   (RAA⁴)
          ⊥   (¬E)
            [¬(¬A ∨ ¬B)]²
            ¬A ∨ ¬B   (∨I₂)
              [¬B]⁴
```

```isabelle
lemma de_morgan_and: "¬ (A ∧ B) ⟶ ¬ A ∨ ¬ B"
  apply (rule impI)
  apply (rule ccontr)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦¬ (A ∧ B); ¬ (¬ A ∨ ¬ B)⟧ ⟹ False
```

```isabelle
  apply (erule notE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ¬ (¬ A ∨ ¬ B) ⟹ A ∧ B
```

`erule notE` 取了第一个否定形式的假设 ¬(A ∧ B)，留下它的反面 A ∧ B 有待证明：这就是证明树底部的那个 (¬E)，它的第一个前提是 [¬(A ∧ B)]¹。A ∧ B 的每一半又各是一次反证法（proof by contradiction）：

```isabelle
  apply (rule conjI)
  apply (rule ccontr)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦¬ (¬ A ∨ ¬ B); ¬ A⟧ ⟹ False
 2. ¬ (¬ A ∨ ¬ B) ⟹ B
```

```isabelle
  apply (erule notE)
  apply (rule disjI1)
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ¬ (¬ A ∨ ¬ B) ⟹ B
```

```isabelle
  apply (rule ccontr)
  apply (erule notE)
  apply (rule disjI2)
  apply assumption
  done
```

德摩根律的另外三个方向都不需要经典规则；练习 7.5 要你证明其中的两个。

### 相等 {#classical-eq}

`refl`，即 `?t = ?t`，就是 (=I)；`subst`，即 `⟦?s = ?t; ?P ?s⟧ ⟹ ?P ?t`，就是 (=E)：如果 s = t，并且某个性质对 s 成立，那么它对 t 也成立。性质 `?P` 是一个函数类型的图式变量，合一会用一个函数来填充它。模块 6 由这两条规则推导出了对称性（[第 6.8 节](module_06_ZH.html#equality)），其中取 P x 为 x = s。写成一条由 s = t 得出 t = s 的规则，推导就是：

```prooftree
t = s   (=E)
  s = t
  s = s   (=I)
```

这里 (=E) 用的是性质“等于 s”：它对 s 成立，所以对 t 也成立。

```isabelle
lemma "s = t ⟹ t = s"
  apply (erule subst)
```

```output state
proof (prove)
goal (1 subgoal):
 1. s = s
```

`erule` 把主前提 `?s = ?t` 与假设 s = t 合一，又把结论 `?P t` 与 t = s 合一。对于后者，Isabelle 必须找到一个性质 ?P，使 ?P t 就是 t = s。新的子目标显示了它选的是哪一个：性质“等于 s”，因为剩下的前提 ?P s 变成了 s = s。`refl` 能证明它：

```isabelle
  apply (rule refl)
  done
```

在日常的证明中，你很少手工使用 `subst`，因为化简器（simplifier）会自动用等式进行重写（rewriting，模块 9）。但在自然演绎中，这种重写的含义正是 `subst`。

### 等价 {#classical-iff}

对于 ⟷，`iffI` 把一个目标变成两个蕴涵。注意 Isabelle 是怎样显示这个目标的：

```isabelle
lemma "A ∧ B ⟷ B ∧ A"
```

```output state
proof (prove)
goal (1 subgoal):
 1. (A ∧ B) = (B ∧ A)
```

对于公式，⟷ 和 = 是一回事，Isabelle 把两者都显示为 =。`iffI` 给出两个方向：

```isabelle
  apply (rule iffI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ∧ B ⟹ B ∧ A
 2. B ∧ A ⟹ A ∧ B
```

两个子目标都是前面交换引理的形式，只是原来 HOL 蕴涵的前件已经成为假设：

```isabelle
  apply (erule conjE)
  apply (rule conjI)
  apply assumption
  apply assumption
  apply (erule conjE)
  apply (rule conjI)
  apply assumption
  apply assumption
  done
```

要使用一个已有的等价式，`iffD1` 和 `iffD2` 的作用就像两个方向上的 `mp`。

## 当步骤失败时 {#errors}

证明的任何一步都可能失败，而 Isabelle 的提示往往很简短。本节列出几条常见的提示，解释原因并说明怎样改正。Isabelle 会标出失败的步骤，并显示执行这一步之前的证明状态。前面的步骤不受影响，所以你可以只替换出错的那一步。

### 应用证明方法失败 {#errors-apply}

最常见的提示是“Failed to apply proof method”（未能应用证明方法）。它表示这个方法没法处理子目标 1。对 `rule` 来说，规则的结论无法与子目标的结论合一。对 `erule` 来说，可能是同样的原因，也可能没有假设与规则的主前提匹配。对 `drule` 和 `frule` 来说，没有假设与主前提匹配。对 `assumption` 来说，没有假设与结论合一。Isabelle 会显示执行这一步之前的证明状态。下面试试模块 6 第 6.4 节提醒过的错误做法：过早选择析取式的一边，然后指望 `assumption` 完成证明。

```isabelle fails
lemma "A ∨ ¬ A"
  apply (rule disjI1)
  apply assumption
  done
```

```output
*** Failed to apply proof method⌂:
*** goal (1 subgoal):
***  1. A
```

`disjI1` 留下了子目标 A，它根本没有假设，所以 `assumption` 找不到可以合一的对象。下面还有三种常见的原因。每种都会产生同样的消息，后面跟着失败步骤之前的证明状态。

**过早拆解假设。**在目标 A ∧ B ⟶ B ∧ A 中，合取式 A ∧ B 仍是蕴涵式的一部分，还没有成为假设，所以 `erule conjE` 找不到可用的假设：

```isabelle fails
lemma "A ∧ B ⟶ B ∧ A"
  apply (erule conjE)
  done
```

```output
*** Failed to apply proof method⌂:
*** goal (1 subgoal):
***  1. A ∧ B ⟶ B ∧ A
```

首先应用 `impI`：它将 A ∧ B 移入假设。

**指望 `assumption` 能拆开公式。** 在 `impI` 和 `conjI` 之后，子目标 1 为 A ∧ B ⟹ B。B 是假设的一部分，但并非假设本身，因此 `assumption` 失败：

```isabelle fails
lemma "A ∧ B ⟶ B ∧ A"
  apply (rule impI)
  apply (rule conjI)
  apply assumption
  done
```

```output
*** Failed to apply proof method⌂:
*** goal (2 subgoals):
***  1. A ∧ B ⟹ B
***  2. A ∧ B ⟹ A
```

`assumption` 仅对完整公式进行合一。首先使用 `erule conjE` 分解假设。

**用错了联结词的规则。**`disjI1` 的结论是析取式，但子目标 A ∧ B ⟹ B ∧ A 的结论是合取式：

```isabelle fails
lemma "A ∧ B ⟶ B ∧ A"
  apply (rule impI)
  apply (rule disjI1)
  done
```

```output
*** Failed to apply proof method⌂:
*** goal (1 subgoal):
***  1. A ∧ B ⟹ B ∧ A
```

拿不准时，用 `thm` 查看规则。使用 `rule` 时，规则的结论必须能与子目标的结论合一。规则中固定的联结词必须匹配，但如果结论是 `?P` 这样的图式变量，就可以匹配多种形式。因此在实例化之前，规则中未必已经出现了目标的联结词。

### 未定义的事实 {#errors-name}

拼错规则名会得到另一条提示：“Undefined fact”（未定义的事实）。许多规则名以大写字母 I 结尾，它看上去很像小写字母 l：

```isabelle fails
lemma "A ∧ B ⟶ B ∧ A"
  apply (rule impI)
  apply (rule conjl)
  done
```

```output
*** Undefined fact: "conjl"⌂
```

### 未能完成证明 {#errors-done}

如果还有未证明的子目标，`done` 就会报告“Failed to finish proof”（未能完成证明），并列出剩下的子目标。像上面那样过早选择析取式的一边，然后马上写 `done`：

```isabelle fails
lemma "A ∨ ¬ A"
  apply (rule disjI1)
  done
```

```output
*** Failed to finish proof:
*** goal (1 subgoal):
***  1. A
```

`done` 本身不做任何证明，即使子目标的结论恰好是它的一个假设，也不会替你证明。请补上缺少的步骤。如果剩下的子目标像这里这样不可证，就退回去另作选择。（`by m` 这样的一行证明，例如 `by blast`，做法略有不同。应用方法 m 后，它还会尝试用假设关闭剩下的子目标。如果仍有子目标，才会报告“Failed to finish proof”。）

### 忘了写 done {#errors-forget}

漏掉 `done` 时，前一个证明还没有结束。如果接下来就写另一条引理，Isabelle 会拒绝它：

```isabelle fails
lemma "A ⟶ A"
  apply (rule impI)
  apply assumption

lemma "B ⟶ B"
```

```output
*** Bad context for command "lemma"⌂
```

证明尚未结束时不能另起一条引理，所以 Isabelle 报告“Bad context for command "lemma"”（当前上下文不能使用 `lemma` 命令）。在最后一个 `apply` 后面补上 `done` 即可。如果没有结束的是理论中的最后一个证明，Isabelle 就会拒绝 `end`，并提示“Illegal application of proof command in "prove" mode”（在 prove 模式下非法使用证明命令）。

### 用 rule 代替 erule 会绕远路 {#errors-rule}

有些步骤不会触发报错，却会产生奇怪的证明状态。常见的例子是本来可以用 `erule`，却用 `rule` 来应用消去规则：

```isabelle
lemma "A ∨ B ⟶ B ∨ A"
  apply (rule impI)
  apply (rule disjE)
```

```output state
proof (prove)
goal (3 subgoals):
 1. A ∨ B ⟹ ?P2 ∨ ?Q2
 2. ⟦A ∨ B; ?P2⟧ ⟹ B ∨ A
 3. ⟦A ∨ B; ?Q2⟧ ⟹ B ∨ A
```

`rule` 只把 `disjE` 的结论 ?R 与 B ∨ A 合一。主前提变成了子目标 1，所以 Isabelle 要你证明一个尚未确定的析取式，两个分支里的假设也还是未知的公式。这时用 `apply assumption` 就可以把未知的析取式与 A ∨ B 合一。结果与用 `erule` 时类似，只是两个分支中都保留了假设 A ∨ B。这里一开始就用 `erule` 更省事。

```isabelle
  oops
```

::: trouble
- **Failed to apply proof method**：规则不适用于子目标 1，或者没有假设与它的主前提匹配。检查主联结词。若要拆开蕴涵的前件，先用 `impI` 使它成为假设。用 `thm` 查看规则。
- **Undefined fact**：规则名拼错了，例如把 `conjI` 误写成 `conjl`。
- **Failed to finish proof**：执行 `done` 时仍有子目标，Isabelle 会列出它们。
- **Bad context for command "lemma"**：前一个证明漏写了 `done`。
- **Inner syntax error … Failed to parse prop**：陈述本身有误，例如在 HOL 公式内部使用了 ⟹（第 7.1 节）。
- **子目标含有 `?x4 y` 这样的未知量，无法关闭**：过早使用了量词规则。先固定变元，再引入未知量（第 7.6 节）。
:::

## 让 Isabelle 进行搜索：blast 与 auto {#blast}

[第 6.9 节](module_06_ZH.html#isabelle)在模块 6 末尾让 `blast` 证明了纸上推导的公式。你刚才手动做的事，正是 `blast` 自动完成的工作。`blast` 属于 Isabelle 的**经典推理器**（classical reasoner），这是一组基于自然演绎规则的证明方法。它使用的引入规则和消去规则与本模块中见到的类似。第 6.7 节介绍的安全规则可以直接应用，其他规则则要作出选择。如果一条路走不通，它可以在搜索范围内回溯，尝试其他选择。它可能找到完整的证明，也可能失败或耗尽可用的资源。下面每个例子只需调用一次 `blast`：

```isabelle
lemma "¬ (A ∧ B) ⟶ ¬ A ∨ ¬ B"
  by blast

lemma "(∃x. ∀y. R x y) ⟶ (∀y. ∃x. R x y)"
  by blast

lemma "⟦∀x. safe x ⟶ safe (step x); safe s⟧ ⟹ safe (step (step s))"
  by blast
```

第 7.6 节中，单靠合一选错了实例，而 `blast` 找到了正确的实例 step s。一个选择失败后，它会尝试另一个。无论 `blast` 找到了什么证明，定理都由 Isabelle 的内核根据逻辑规则构造。如模块 1 所述，这一保证适用于按常规方式重构的证明，前提是接受理论的公理并信任底层系统。跳过证明或使用预言机方法得到的结果需要另行审查。

如果陈述无效，`blast` 就无法证明它。第 6.9 节的万能钥匙就是一例：

```isabelle fails
lemma "(∀y. ∃x. R x y) ⟶ (∃x. ∀y. R x y)"
  by blast
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. (∀y. ∃x. R x y) ⟶ (∃x. ∀y. R x y)
```

使用 `by` 时，Isabelle 把所用的方法称作**初始**证明方法。因此，“Failed to apply initial proof method”（未能应用初始证明方法）只说明 `blast` 没找到证明。你无法从这条消息判断是陈述为假，还是对 `blast` 来说太难。可以用 `nitpick`（模块 2 和 3）寻找反例。`auto` 的做法不同，它会尽可能推进证明，再显示剩下的子目标。

```isabelle
lemma "(∀y. ∃x. R x y) ⟶ (∃x. ∀y. R x y)"
  apply auto
```

```output state
proof (prove)
goal (1 subgoal):
 1. ∀y. ∃x. R x y ⟹ ∃x. ∀y. R x y
```

```isabelle
  oops
```

`auto` 把蕴涵式的前件变成了假设，随后就停下了。`auto` 把经典推理与化简器结合起来，保留未能证明的子目标。模块 9 会详细介绍它。`blast` 不调用化简器，处理等式的能力也有限，但《Programming and Proving in Isabelle/HOL》称它为“复杂逻辑目标的首选方法”。

那么该选哪一个呢？常规的逻辑问题用 `blast` 或 `auto` 即可。但目标过大或陈述有误时，自动化方法经常会失败。这时手动证明就能帮你查明原因。先手动应用几条规则，看看子目标，再对各个部分调用 `blast`。你也许会发现其中一部分无法证明。这就是本模块一开始让你手动完成每一步的原因。

::: tip
如果 `blast` 失败了，不妨用 `intro` 应用显然适用的引入规则（`impI`、`allI`、`conjI` 等），再用 `elim` 拆开容易处理的假设（用 `conjE`、`exE` 等）。然后对每个子目标试用 `blast`。如果某个子目标看起来为假，整个陈述也有可能为假。试试对原引理使用 `nitpick`。
:::

## 小结 {#summary}

- Isabelle 有两层逻辑。用元逻辑 **Pure** 的 ⟹、⋀ 和 ≡ 书写规则和目标，用对象逻辑 **HOL** 的 ¬、∧、∨、⟶、∀、∃ 和 = 书写公式。
- 规则就是定理。`thm conjI` 显示 `⟦?P; ?Q⟧ ⟹ ?P ∧ ?Q`。像 `?P` 这样的**图式变量**可以用类型正确、变元依赖关系符合要求的项来实例化。Isabelle 可以通过**合一**自动完成这一步，你也可以用 `of` 和 `rule_tac` 手动指定。
- 模块 6 的每条规则在 Isabelle 中都有相应的名字：`conjI`、`conjunct1`、`conjunct2`、`conjE`、`disjI1`、`disjI2`、`disjE`、`impI`、`mp`、`impE`、`notI`、`notE`、`FalseE`、`allI`、`spec`、`allE`、`exI`、`exE`、`ccontr`、`classical`、`refl` 和 `subst`。
- 证明脚本从根结点开始构造纸上的证明树。`rule` 把规则的结论与目标匹配，`erule`、`drule` 和 `frule` 以不同方式把规则应用到假设上。`assumption` 关闭分支，`intro` 和 `elim` 反复应用规则，`done` 检查是否还剩下子目标。
- `allI` 和 `exE` 引入**固定变元**（⋀x），从而保证本征变元条件得到满足。`exI`、`allE` 和 `spec` 引入未知量。先固定，后猜测。
- 经典证明可以用 `ccontr`，即 (RAA)，也可以用 `classical`。
- 常见的提示有 Failed to apply proof method、Undefined fact、Failed to finish proof 和 Bad context for command。
- `blast` 用同样的规则搜索证明，要么成功，要么失败。`auto` 则会显示未能证明的子目标。

## 练习 {#exercises}

:::: exercise 读懂一条规则 {#ex-7-1} ★
`thm impE` 打印 `⟦?P ⟶ ?Q; ?P; ?Q ⟹ ?R⟧ ⟹ ?R`。

1. 哪个前提是主前提？
2. 哪个前提有自己的假设？这个假设是什么？
3. 仿照模块 6 的写法，在纸上画出这条规则。
4. 通常用哪种方法应用 `impE`？它怎样处理子目标 ⟦A ⟶ B; A⟧ ⟹ C？

::: solution
1. `?P ⟶ ?Q`，因为其中有这条规则要消去的联结词。
2. 第三条，`?Q ⟹ ?R`：在证明 ?R 时，你可以假设 ?Q。
3. 在纸上画出规则，标明解除的假设：

   $$
   \dfrac{\begin{matrix}\\ \\ P \imp Q\end{matrix} \qquad \begin{matrix}\\ \\ P\end{matrix} \qquad \begin{matrix}[Q]^1\\ \vdots\\ R\end{matrix}}{R}\;(\mathrm{impE}^1)
   $$

4. 用 `erule`。它删去假设 A ⟶ B，留下两个子目标。先证明 A，再以 B 为额外假设证明 C。

   ```isabelle
   lemma "⟦A ⟶ B; A⟧ ⟹ C"
     apply (erule impE)
   ```

   ```output state
   proof (prove)
   goal (2 subgoals):
    1. A ⟹ A
    2. ⟦A; B⟧ ⟹ C
   ```

   第一个子目标由 `assumption` 关闭；第二个子目标无法证明，因为 C 与 A 和 B 无关，因此放弃尝试：

   ```isabelle
     oops
   ```
:::
::::

:::: exercise 从树到脚本 {#ex-7-2} ★
编写一个 apply 脚本，按此树逐步执行，说明哪个命令关闭哪个叶结点，然后在 Isabelle 中验证该脚本。

```prooftree
A ⟶ B ⟶ A ∧ B   (⟶I¹)
  B ⟶ A ∧ B   (⟶I²)
    A ∧ B   (∧I)
      [A]¹
      [B]²
```

::: solution
两步 `impI` 对应 (⟶I¹) 和 (⟶I²)，一步 `conjI` 对应 (∧I)，再对每个叶结点各用一次 `assumption`：

```isabelle
lemma "A ⟶ B ⟶ A ∧ B"
  apply (rule impI)
  apply (rule impI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦A; B⟧ ⟹ A ∧ B
```

```isabelle
  apply (rule conjI)
  apply assumption
  apply assumption
  done
```

第一个 `assumption` 关闭叶结点 [A]¹（子目标 1 是 A），第二个关闭 [B]²。
:::
::::

:::: exercise 采用哪种方法？ {#ex-7-3} ★
针对每个子目标，写出你会采取的第一步（方法和规则），说明这一步结束后还剩什么。然后在 Isabelle 中完成各个证明。

1. `⟦A; B⟧ ⟹ B ∧ A`
2. `A ∧ B ⟹ B`
3. `¬ A ⟹ A ⟶ B`
4. `∀x. P x ⟹ P c`
5. `P c ⟹ ∃x. P x`

::: solution
1. `rule conjI` 留下 B 和 A 两个子目标，分别用 `assumption` 完成。
2. `erule conjE` 留下 ⟦A; B⟧ ⟹ B，用 `assumption` 完成。
3. `rule impI` 留下 ⟦¬ A; A⟧ ⟹ B。再用 `erule notE` 把目标化为 A，最后用 `assumption` 完成。
4. `erule allE` 用实例 P t 替换假设，其中 t 是未知量。`assumption` 将 t 实例化为 c。（用 `drule spec` 也可以。）
5. `rule exI` 留下待证的 P t，其中见证 t 未知。`assumption` 将 t 实例化为 c。

```isabelle
lemma "⟦A; B⟧ ⟹ B ∧ A"
  apply (rule conjI)
  apply assumption
  apply assumption
  done

lemma "A ∧ B ⟹ B"
  apply (erule conjE)
  apply assumption
  done

lemma "¬ A ⟹ A ⟶ B"
  apply (rule impI)
  apply (erule notE)
  apply assumption
  done

lemma "∀x. P x ⟹ P c"
  apply (erule allE)
  apply assumption
  done

lemma "P c ⟹ ∃x. P x"
  apply (rule exI)
  apply assumption
  done
```
:::
::::

:::: exercise 柯里化 {#ex-7-4} ★★
练习 6.4 在纸上推导了这两个公式。请使用 `rule`、`erule`、`drule` 和 `assumption` 在 Isabelle 中证明它们：

1. `(A ⟶ B ⟶ C) ⟶ (A ∧ B ⟶ C)`
2. `(A ∧ B ⟶ C) ⟶ (A ⟶ B ⟶ C)`

::: solution
证明第一个公式时，先拆开合取式，再用两次 `drule mp` 逐层利用嵌套的蕴涵：

```isabelle
lemma "(A ⟶ B ⟶ C) ⟶ (A ∧ B ⟶ C)"
  apply (rule impI)
  apply (rule impI)
  apply (erule conjE)
  apply (drule mp)
  apply assumption
  apply (drule mp)
  apply assumption
  apply assumption
  done
```

证明第二个公式时，`erule impE` 要你证明 A ∧ B，用 `conjI` 就可以把这个目标拆开：

```isabelle
lemma "(A ∧ B ⟶ C) ⟶ (A ⟶ B ⟶ C)"
  apply (rule impI)
  apply (rule impI)
  apply (rule impI)
  apply (erule impE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦A; B⟧ ⟹ A ∧ B
 2. ⟦A; B; C⟧ ⟹ C
```

```isabelle
  apply (rule conjI)
  apply assumption
  apply assumption
  apply assumption
  done
```
:::
::::

:::: exercise 不用 RAA 证明两条德摩根律 {#ex-7-5} ★★
练习 6.5 和第 6.5 节 在纸上推导了 `¬ A ∨ ¬ B ⟶ ¬ (A ∧ B)` 和 `¬ A ∧ ¬ B ⟶ ¬ (A ∨ B)`。在 Isabelle 中证明两者，不使用 `ccontr` 或 `classical`。在第二个证明中，你将遇到 第 7.5 节中的陷阱：`erule notE` 会选取第一个形如否定式的假设。用 `erule_tac P = B in notE` 指定你想用的那个假设（`notE` 的变量名为 P）。

::: solution
```isabelle
lemma "¬ A ∨ ¬ B ⟶ ¬ (A ∧ B)"
  apply (rule impI)
  apply (rule notI)
  apply (erule conjE)
  apply (erule disjE)
  apply (erule notE)
  apply assumption
  apply (erule notE)
  apply assumption
  done
```

证明第二条定律时，分情形讨论会留下两个子目标，各自的假设都含有 ¬A 和 ¬B：

```isabelle
lemma "¬ A ∧ ¬ B ⟶ ¬ (A ∨ B)"
  apply (rule impI)
  apply (erule conjE)
  apply (rule notI)
  apply (erule disjE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⟦¬ A; ¬ B; A⟧ ⟹ False
 2. ⟦¬ A; ¬ B; B⟧ ⟹ False
```

在第一种情形中，我们需要的 ¬A 正好排在最前面。在第二种情形中，`erule notE` 又会选中 ¬A，留下目标 A。这时不能直接用 `assumption` 完成证明，但仍能从 ¬B 和 B 推出 A。更直接的做法是一开始就选 ¬B：

```isabelle
  apply (erule notE)
  apply assumption
  apply (erule_tac P = B in notE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦¬ A; B⟧ ⟹ B
```

```isabelle
  apply assumption
  done
```
:::
::::

:::: exercise 写入权限 {#ex-7-6} ★★
某项访问控制策略规定，每位管理员都有写入权限。请证明，没有写入权限的人都不是管理员：

`(∀u. admin u ⟶ can_write u) ⟶ (∀u. ¬ can_write u ⟶ ¬ admin u)`

先安排好应用量词规则的顺序。哪条规则固定变元，哪条规则引入未知量？

::: solution
`allI` 固定结论中的 u，`allE` 引入假设的一个含未知量的实例。先固定变元：

```isabelle
lemma "(∀u. admin u ⟶ can_write u) ⟶ (∀u. ¬ can_write u ⟶ ¬ admin u)"
  apply (rule impI)
  apply (rule allI)
  apply (rule impI)
  apply (rule notI)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀u. ⟦∀u. admin u ⟶ can_write u; ¬ can_write u; admin u⟧ ⟹ False
```

```isabelle
  apply (erule allE)
  apply (erule impE)
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀u. ⟦¬ can_write u; admin u; can_write u⟧ ⟹ False
```

`assumption` 能把未知量实例化为固定变元 u，正是因为我们先固定了 u。

```isabelle
  apply (erule notE)
  apply assumption
  done
```
:::
::::

:::: exercise 存在量词拆分 {#ex-7-7} ★★
请证明练习 6.6 在纸上推导出的 `(∃x. P x ∧ Q x) ⟶ (∃x. P x) ∧ (∃x. Q x)`。然后从固定变元和未知量的角度，用一两句话解释为什么无法证明逆命题 `(∃x. P x) ∧ (∃x. Q x) ⟶ (∃x. P x ∧ Q x)`。

::: solution
```isabelle
lemma "(∃x. P x ∧ Q x) ⟶ (∃x. P x) ∧ (∃x. Q x)"
  apply (rule impI)
  apply (erule exE)
  apply (erule conjE)
  apply (rule conjI)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⋀x. ⟦P x; Q x⟧ ⟹ ∃x. P x
 2. ⋀x. ⟦P x; Q x⟧ ⟹ ∃x. Q x
```

```isabelle
  apply (rule exI)
  apply assumption
  apply (rule exI)
  apply assumption
  done
```

逆命题无效。例如在自然数上，令 P 表示“是偶数”，Q 表示“是奇数”。二者都有见证，但没有一个数既是偶数又是奇数。尝试证明时，两步 `exE` 固定了两个不同的变元，一个满足 P，一个满足 Q。`exI` 引入的唯一一个未知见证不可能同时实例化为这两个变元，因为合一不会把两个不同的固定变元等同起来。名字不同并不意味着取值不同，只是我们没有等式能说明这两个任意的见证相等。这正是练习 6.6 中违反本征变元条件的错误在 Isabelle 中的表现。
:::
::::

:::: exercise 皮尔士定律 {#ex-7-8} ★★★
练习 6.8 在纸上用归谬法 (RAA) 推导了皮尔士定律 ((A ⟶ B) ⟶ A) ⟶ A。请用 `ccontr` 一步步照着推导树写出 apply 脚本，并指出哪一步起到了 (⊥E) 的作用。然后用 `classical` 缩短脚本。

::: solution
练习 6.8 的推导树底部有 (⟶I¹)、(RAA²) 和 (¬E)，其中 (¬E) 的前提是 [¬A]² 和 A。和第 7.7 节一样，`rule ccontr`、`rule notE` 和 `assumption` 完成后两步，留下目标 A：

```isabelle
lemma "((A ⟶ B) ⟶ A) ⟶ A"
  apply (rule impI)
  apply (rule ccontr)
  apply (rule notE)
  apply assumption
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦(A ⟶ B) ⟶ A; ¬ A⟧ ⟹ A
```

A 由 (A ⟶ B) ⟶ A 经 (⟶E) 得到，这需要 A ⟶ B：

```isabelle
  apply (erule impE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. ¬ A ⟹ A ⟶ B
 2. ⟦¬ A; A⟧ ⟹ A
```

要证明 A ⟶ B，假设 A（⟶I³）。目标变为 B，而 `erule notE` 利用 ¬A 将其转化为 A。

```isabelle
  apply (rule impI)
  apply (erule notE)
```

```output state
proof (prove)
goal (2 subgoals):
 1. A ⟹ A
 2. ⟦¬ A; A⟧ ⟹ A
```

这一步 `erule notE` 同时起到了树中 (¬E) 和 (⊥E) 的作用，因为 `notE` 的结论可以是任意公式，这里是 B。剩下的两个子目标都已在各自的假设中：

```isabelle
  apply assumption
  apply assumption
  done
```

用 `classical` 就能把 `impI` 后面的三步合并为一步：

```isabelle
lemma "((A ⟶ B) ⟶ A) ⟶ A"
  apply (rule impI)
  apply (rule classical)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⟦(A ⟶ B) ⟶ A; ¬ A⟧ ⟹ A
```

```isabelle
  apply (erule impE)
  apply (rule impI)
  apply (erule notE)
  apply assumption
  apply assumption
  done
```
:::
::::

:::: exercise 一个必须失败的证明 {#ex-7-9} ★★★
第 6.7 节说明了为什么对 (∀y. ∃x. R x y) ⟶ (∃x. ∀y. R x y) 的反向搜索永远无法完成证明。现在用 Isabelle 观察这个过程。按你认为最好的顺序应用量词规则，展示证明卡住时的状态。然后从固定变元和未知量的角度解释为什么任何顺序都行不通。

::: solution
直接用 `exI` 引入结论中的 ∃x，就会在固定任何变元之前引入未知的见证：

```isabelle
lemma "(∀y. ∃x. R x y) ⟶ (∃x. ∀y. R x y)"
  apply (rule impI)
  apply (rule exI)
  apply (rule allI)
  apply (erule allE)
  apply (erule exE)
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y x. R x (?y6 y) ⟹ R ?x2 y
```

```isabelle
  oops
```

为关闭子目标，R x (?y6 y) 与 R ?x2 y 必须完全相同。实例 ?y6 y 可化为 y，因为 `allI` 在 `allE` 创建 ?y6 之前固定了 y。但见证 ?x2 必须化为 x，而 `exE` 在 `exI` 创建 ?x2 之后才固定 x，这是不允许的。先分解假设仅转移问题：`erule allE` 和 `erule exE` 在创建见证前固定 x，使见证可化为 x，但 ∀y 的实例在 `allI` 固定 y 前创建，故无法化为 y。总有一个未知量创建过早。结论中的 y 只能在见证创建后固定，因其 ∀y 位于 ∃x 内部；假设中的 x 只能在实例创建后固定，因其 ∃x 位于 ∀y 内部。

这就是第 6.7 节中无休止的搜索在 Isabelle 中的表现。每扇新门都需要一把新钥匙。这个公式无效（第 6.6 节给出了反模型），因此换什么顺序都行不通。正是促使 Isabelle 拒绝这些合一的条件保证了证明的可靠性。
:::
::::

## 自测题 {#quiz}

```quiz
? 在子目标 `⟦A ⟶ B; A⟧ ⟹ B` 中，⟹ 表示什么？
- [ ] 公式 (A ⟶ B) ∧ A ⟶ B 已被证明
- [x] 必须证明 B，且 A ⟶ B 和 A 可用作假设
- [ ] A ⟶ B 和 A 是该子目标的结论
- [ ] 与 ⟶ 的含义相同，只是 Isabelle 显示时用了不同的箭头
> ⟹ 是 Pure 的“从 … 推断”。其左侧为子目标的假设，右侧为仍需证明的结论。

? `thm exI` 打印 `?P ?x ⟹ ∃x. ?P x`。`?x` 中的问号是什么意思？
- [ ] x 可有可无
- [ ] x 是当前子目标的固定变元
- [x] ?x 是图式变量，可以用类型正确且在允许的作用域内的项来实例化
- [ ] x 尚未定义
> 图式变量是受类型和作用域限制的占位符。Isabelle 可以通过合一来填入合适的项，你也可以用 `of` 或 `rule_tac` 手动指定。后引入的局部变元不能通过先前引入的未知量跑到自己的作用域之外。

? 子目标是 `A ∨ B ⟹ B ∨ A`。哪一步对假设执行了 (∨E)，给每种情形各留下一个子目标？
- [ ] `apply (rule disjI1)`
- [ ] `apply (rule disjE)`
- [ ] `apply (drule disjI2)`
- [x] `apply (erule disjE)`
> `erule` 将主前提 A ∨ B 与假设进行合一，并留下两个分支。`rule disjE` 留下三个带有未知公式的子目标。

? 执行 `apply (rule allI)` 后，子目标是 `⋀x. ∀x. P x ∧ Q x ⟹ P x`。⋀ 后的 x 是什么？
- [x] 固定变元，代表任意值，合一不会替换它
- [ ] 稍后通过合一来实例化的图式变量
- [ ] 与假设中由 ∀ 约束的 x 是同一个变元
- [ ] Isabelle 库中的一个常量
> `allI` 将 HOL 的全称量词转化为 Pure 的 ⋀。这个固定变元就是模块 6 所说的本征变元。

? 证明在 `⋀y x. R x (?y8 y x) ⟹ R (?x4 y) y` 处卡住了，`apply assumption` 失败了。为什么？
- [ ] 关系 R 必须具有自反性
- [x] 在 x 被固定之前创建了未知量 ?x4，因此它不能成为 x
- [ ] `assumption` 无法处理两个固定变元
- [ ] 所证明的陈述为假
> 该命题有效（即 `ex_all`），但 `exI` 出现在 `exE` 之前。先固定，后猜测。

? `by blast` 报告“Failed to apply initial proof method”。由此能得出什么结论？
- [ ] 该命题为假
- [ ] `blast` 需要在其后跟随 `done`
- [x] `blast` 未找到证明；该命题可能为假，或对 `blast` 而言过于困难
- [ ] 内核拒绝了 `blast` 找到的证明
> `blast` 要么找到完整证明，要么失败。失败对真值不作任何断言；使用 `nitpick` 来寻找反例，或手动应用某些规则。
```
