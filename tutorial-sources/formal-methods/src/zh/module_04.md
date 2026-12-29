---
title: 集合、关系与函数
part: 1
lead: 用集合描述对象的汇集，用关系表示元素之间的联系，找出系统可达的状态，用函数比较集合的大小。通过 Isabelle 检查过的例子和证明，理解为什么有些无限集比另一些更大。
minutes: 210
needs: 模块 1–3
goals:
  - 用列举法和描述法表示集合，并把集合定律转化为命题逻辑来证明它们
  - 判断一个关系是否自反、对称、反对称、传递或完全，并在性质不成立时给出见证
  - 认出等价关系及其划分、偏序及其哈斯图，以及良基关系
  - 计算关系的闭包，并用闭包找出一个系统能够到达的状态
  - 判断函数是单射、满射还是双射，并用函数比较集合的大小
  - 解释鸽巢原理和康托尔的对角线论证，并在 Isabelle 中检验两者
imports: Main
---

## 集合 {#sets}

规约时时刻刻都在谈论一组组的事物：可以读某个文件的用户，系统能够到达的状态，正在传输中的消息。数学用一个概念涵盖了所有这些，这就是**集合**（set）；许多规约语言都建立在它之上：Z 和 B 建立在集合论之上，Alloy 建立在关系之上，TLA+ 建立在集合和函数之上。本模块一层一层地搭建这套词汇：先是集合，然后是把元素联系起来的**关系**（relation），再是**函数**（function），最后是集合的大小。一切都建立在模块 2 和模块 3 的逻辑之上；你会看到，集合的定律其实是改头换面的逻辑定律。想在数学上多做些练习，请参阅数学基础系列中的[集合、关系与离散结构](../math/module_03_ZH.html)。

### 元素与描述法 {#sets-notation}

**集合**由一些称为**元素**（element）的对象组成。哪些元素属于这个集合，就完全决定了这个集合。$x \in A$ 读作“x 是 A 的元素”或“x 在 A 中”。$x \notin A$ 读作“x 不在 A 中”，是 $\lnot (x \in A)$ 的缩写。

描述一个集合有两种方式。**列举法**（listing）在花括号中列出它的元素：$\{2, 3, 5, 7\}$。**描述法**（set-builder notation）用一个性质来描述它的元素：$\{x.\; P\,x\}$ 读作“所有使 P x 成立的 x 组成的集合”。小于 10 的素数组成集合 $\{x.\; x \text{ 是素数} \land x < 10\}$，它也就是 $\{2, 3, 5, 7\}$。许多书写作 $\{x \mid P(x)\}$；本系列和 Isabelle 一样，写作 $\{x.\; P\,x\}$。一种常见的变体从一个给定的集合中取元素：$\{x \in A.\; P\,x\}$ 的意思是 $\{x.\; x \in A \land P\,x\}$。

描述法把集合和模块 3 的谓词（predicate）联系了起来。一个东西属于 $\{x.\; P\,x\}$，恰好是在它具有性质 $P$ 的时候：

$$
a \in \{x.\; P\,x\} \iff P\,a
$$

所以，一个集合和一个谓词携带的是同样的信息。在 Isabelle/HOL 中，由某个类型的元素组成的集合，实际上就是这个类型上的一个谓词。

::: definition 集合
**集合**是由元素组成的整体；$x \in A$ 表示 $x$ 是 $A$ 的元素。集合可以用**列举法**给出，例如 $\{1, 2, 3\}$；也可以用**描述法** $\{x.\; P\,x\}$ 给出，它表示所有使 $P\,x$ 成立的 $x$ 组成的集合。在 Isabelle/HOL 中，每个集合都有一个元素类型：自然数集合的类型是 `nat set`，它的元素全都是自然数。
:::

两个集合什么时候相等？在它们有相同的元素时。别的都不算数：既不看你按什么顺序列出元素，也不看你怎样描述它们。

::: definition 外延性
两个集合有相同的元素时，它们就**相等**：

$$
A = B \iff (\forall x.\; x \in A \iff x \in B)
$$
:::

所以 $\{1, 2, 3\} = \{3, 1, 2\} = \{1, 1, 2, 3\}$，并且 $\{x.\; x \in \Z \land x^2 = 1\} = \{-1, 1\}$。

::: definition 子集、空集、全集
如果 $A$ 的每个元素都是 $B$ 的元素，即 $\forall x.\; x \in A \imp x \in B$，就说 $A$ 是 $B$ 的**子集**（subset），记作 $A \subseteq B$。如果还有 $A \neq B$，$A$ 就是 $B$ 的**真子集**（proper subset），记作 $A \subset B$。**空集**（empty set）$\emptyset$ 没有元素；Isabelle 把它写作 `{}`。**全集**（universe）包含该类型的每一个元素；Isabelle 把它叫做 `UNIV`。
:::

::: fact 子集与相等
对所有集合 $A$ 和 $B$：

1. $\emptyset \subseteq A$，并且 $A \subseteq A$。
2. $A = B \iff A \subseteq B \land B \subseteq A$。
:::

先看第一条。对每个 $x$，$x \in \emptyset$ 都为假，所以 $x \in \emptyset \imp x \in A$ 是空真的（vacuously true，见模块 2）；本模块还会再遇到空真。而无论 $x$ 是什么，$x \in A \imp x \in A$ 都成立。第二条把外延性（extensionality）和定律 $(p \iff q) \iff (p \imp q) \land (q \imp p)$ 结合了起来。它也是证明两个集合相等的常用方法：证明每一个都是另一个的子集。

由于 HOL 是有类型的（模块 3），全集总是某一个类型的全集：`UNIV :: bool set` 是 $\{\mathit{True}, \mathit{False}\}$，而 `UNIV :: nat set` 包含所有自然数。不存在包含一切东西的集合，第 4.7 节会说明这为什么是件好事。

::: example 谁能做什么
一台文件服务器有用户 alice、bob、carol 和 dave。能读某个文件的用户组成集合 $R = \{\mathit{alice}, \mathit{bob}, \mathit{carol}\}$，能写这个文件的用户组成 $W = \{\mathit{bob}, \mathit{dave}\}$，管理员组成 $D = \{\mathit{bob}\}$。于是 $D \subseteq W$ 成立：每个管理员都能写。策略“能写的人必须也能读”就是陈述 $W \subseteq R$，而它被违反了，见证（witness）是 dave：$\mathit{dave} \in W$，但 $\mathit{dave} \notin R$。
:::

::: pitfall
分清 $\in$ 和 $\subseteq$。$1 \in \{1, 2\}$ 说的是一个元素，$\{1\} \subseteq \{1, 2\}$ 说的是一个集合，两者都为真。在 HOL 中，$\{1\} \in \{1, 2\}$ 甚至谈不上为假：它是一个类型错误，因为 $\{1, 2\}$ 的元素是数，而 $\{1\}$ 是一个集合。同样，$\emptyset$ 和 $\{\emptyset\}$ 也不相同：前者没有元素，后者有一个元素。
:::

### 集合的运算 {#sets-ops}

集合的每一种运算，都是把某个逻辑联结词用在元素的属于关系上。

::: definition 并集、交集、差集、补集
$$
\begin{aligned}
A \cup B &= \{x.\; x \in A \lor x \in B\} && \text{并集}\\
A \cap B &= \{x.\; x \in A \land x \in B\} && \text{交集}\\
A - B &= \{x.\; x \in A \land x \notin B\} && \text{差集}\\
-A &= \{x.\; x \notin A\} && \text{补集}
\end{aligned}
$$

当 $A \cap B = \emptyset$ 时，称 $A$ 和 $B$ **不相交**（disjoint）。Isabelle 写作 `A ∪ B`、`A ∩ B`、`A - B` 和 `- A`。
:::

这四种运算分别是**并集**（union）、**交集**（intersection）、**差集**（difference）和**补集**（complement），读作“A 并 B”“A 交 B”“A 减 B”和“A 的补集”。补集包含该类型中不属于 $A$ 的一切元素。图 4.1 画出了这四种运算。

::: figure id=fig-04-1
用维恩图（Venn diagram）表示的四种运算。矩形是全集，每个圆是一个集合，阴影区域是运算的结果。每个图下面写着这个区域所代表的、关于 $x$ 的条件。
:::

在那台文件服务器上，$R \cap W = \{\mathit{bob}\}$ 是既能读又能写的用户集合。$R - W$ 中的 alice 和 carol 只能读。$W - R = \{\mathit{dave}\}$ 恰好包含那位违反策略的用户。

::: definition 幂集
集合 $A$ 的**幂集**（power set）$\pow(A)$ 是由 $A$ 的所有子集组成的集合：$\pow(A) = \{B.\; B \subseteq A\}$。Isabelle 写作 `Pow A`。
:::

$\pow(\{1, 2, 3\})$ 有八个元素：$\emptyset$、$\{1\}$、$\{2\}$、$\{3\}$、$\{1, 2\}$、$\{1, 3\}$、$\{2, 3\}$ 和 $\{1, 2, 3\}$。选出一个子集，就是对每个元素决定它是选进来还是留在外面，所以 $n$ 个元素的集合有 $2^n$ 个子集。幂集增长得很快：一个有四十个可开可关的功能开关（feature flag）的程序有 $2^{40}$ 种配置，超过一万亿种，每一种对应这些开关的一个子集。

### 从逻辑定律到集合定律 {#sets-laws}

这些集合运算都能用联结词定义，所以模块 2 中每条联结词的定律都对应一条集合定律。将下表中的 $\cup$ 和 $\cap$ 互换，同时将 $\emptyset$ 和 $\mathit{UNIV}$ 互换，就得到各条定律的**对偶**（dual），它们也都成立。

| 名称 | 集合律 | 背后的逻辑定律 |
|---|---|---|
| 交换律 | $A \cup B = B \cup A$ | $p \lor q \iff q \lor p$ |
| 结合律 | $A \cap (B \cap C) = (A \cap B) \cap C$ | $p \land (q \land r) \iff (p \land q) \land r$ |
| 分配律 | $A \cap (B \cup C) = (A \cap B) \cup (A \cap C)$ | $p \land (q \lor r) \iff (p \land q) \lor (p \land r)$ |
| 德摩根律 | $-(A \cup B) = -A \cap -B$ | $\lnot (p \lor q) \iff \lnot p \land \lnot q$ |
| 同一律 | $A \cup \emptyset = A$ | $p \lor \mathit{False} \iff p$ |
| 互补律 | $A \cup -A = \mathit{UNIV}$ | $p \lor \lnot p \iff \mathit{True}$ |
| 双重补集律 | $-(-A) = A$ | $\lnot \lnot p \iff p$ |
| 吸收律 | $A \cup (A \cap B) = A$ | $p \lor (p \land q) \iff p$ |

::: fact 由命题定律推导集合定律
由 $\cup$、$\cap$、$-$ 和补集运算写成的集合等式可以化为命题逻辑问题。把每个集合 $A$ 换成表示“$x \in A$”的命题 $p_A$，把 $\cup$ 换成 $\lor$，把 $\cap$ 换成 $\land$，把 $A - B$ 换成 $p_A \land \lnot p_B$，把取补集换成 $\lnot$，把 $\emptyset$ 换成 $\mathit{False}$，把 $\mathit{UNIV}$ 换成 $\mathit{True}$。原等式对所有集合成立，当且仅当得到的两个公式逻辑等价，也就是它们的双条件式是重言式。
:::

如果公式等价，那么对任意 $x$，它属于等号左边的集合当且仅当它也属于右边的集合，由外延性可知两个集合相等。如果公式不等价，真值表中就有一行使两者的真值不同。只取一个元素 $x$，把它放进该行中对应命题为真的那些集合，其他集合留空。这样，$x$ 就只属于等号一边的集合。这一行便给出了一个只用一个元素构成的反例。

::: example 逐步证明分配律
为证明 $A \cap (B \cup C) = (A \cap B) \cup (A \cap C)$，任取 $x$，改写它属于左边集合的条件。

$$
\begin{aligned}
x \in A \cap (B \cup C)
  &\iff x \in A \land (x \in B \lor x \in C) && \text{definitions of } \cap \text{ and } \cup\\
  &\iff (x \in A \land x \in B) \lor (x \in A \land x \in C) && \text{distributivity of } \land \text{ over } \lor\\
  &\iff x \in (A \cap B) \cup (A \cap C) && \text{definitions of } \cap \text{ and } \cup
\end{aligned}
$$

这一推导对每个 $x$ 都成立，由外延性可知两个集合相等。关键只有中间一步，它完全属于命题逻辑。用 $A$、$B$ 和 $C$ 分别表示“$x \in A$”“$x \in B$”和“$x \in C$”，构建页面时生成的真值表就能检验这一步。

```truthtable
A ∧ (B ∨ C) ⟷ A ∧ B ∨ A ∧ C
A ∧ (B ∨ C)
A ∧ B ∨ A ∧ C
```

维恩图中的每个区域都对应真值表中的一行。例如，$A$ 和 $C$ 为真、$B$ 为假的那一行，代表既属于 $A$ 又属于 $C$ 而不属于 $B$ 的元素所在的区域。双条件式是重言式，说明等号两边在每个区域上都一致。
:::

::: example 一条不成立的“定律”
$A - (B - C) = (A - B) - C$ 成立吗？分别写出等号两边的含义：

```truthtable
A ∧ ¬(B ∧ ¬C) ⟷ A ∧ ¬B ∧ ¬C
A ∧ ¬(B ∧ ¬C)
A ∧ ¬B ∧ ¬C
```

在 $A$ 和 $C$ 都为真的两行中，两个公式的真值不同。取其中 $B$ 为假的一行，让元素 $x$ 属于 $A$ 和 $C$，但不属于 $B$。取 $A = \{x\}$、$B = \emptyset$ 和 $C = \{x\}$，等号左边为 $\{x\} - (\emptyset - \{x\}) = \{x\}$，右边为 $(\{x\} - \emptyset) - \{x\} = \emptyset$。集合的差和数的减法一样，都不满足结合律。
:::

### Isabelle 中的集合 {#sets-isabelle}

::: isabelle
使用反斜杠后跟符号名称，或表格中的缩写输入新符号。差集与补集使用普通减号 `-`。

| 符号 | 输入 | 含义 |
|---|---|---|
| ∈ | `\in` 或 `:` | 属于 |
| ∉ | `\notin` 或 `~:` | 不属于 |
| ⊆ | `\subseteq` 或 `(=` | 是……的子集 |
| ∪ | `\union` 或 `Un` | 并集 |
| ∩ | `\inter` 或 `Int` | 交集 |

像模块 1 中那样使用 `value`，这次计算有限集。

```isabelle
value "{1, 2, 3} ∪ {3, 4 :: nat}"
```

```output
"{2, 1, 3, 4}"
  :: "nat set"
```

一处 `:: nat` 标注就确定了整个表达式中元素的类型。Isabelle 按计算产生的顺序列出元素，由外延性可知，顺序并不重要。如果元素取自有限集，也可以用描述法计算。`{0..10}` 是从 0 到 10 的自然数组成的集合，`mod` 给出余数。

```isabelle
value "{x ∈ {0..10}. x mod 3 = (0::nat)}"
```

```output
"{0, 3, 6, 9}"
  :: "nat set"
```

数字集合的幂集是数字集合的集合，一个 `nat set set`：

```isabelle
value "Pow {1, 2, 3 :: nat}"
```

```output
"{{2, 3}, {2}, {}, {3}, {1, 3}, {1}, {1, 2}, {1, 2, 3}}"
  :: "nat set set"
```

混淆 $\in$ 和 $\subseteq$ 是一个类型错误，正如上述陷阱所述：

```isabelle fails
value "{1} ∈ {1, 2 :: nat}"
```

```output
*** Type unification failed: Clash of types "nat" and "_ set"
***
*** Type error in application: incompatible operand type
***
*** Operator:  (∈) {1} :: ??'a set set ⇒ bool
*** Operand:   {1, 2} :: nat set
***
```

运算符 `(∈) {1}`（“{1} 是否为 … 的元素”）需要一个集合的集合 `??'a set set`；操作数是一个数字集合。根据含义写出 `{1} ⊆ {1, 2}` 或 `1 ∈ {1, 2}`。

现在证明一条定律。陈述它：

```isabelle
lemma "A ∩ (B ∪ C) = A ∩ B ∪ A ∩ C"
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∩ (B ∪ C) = A ∩ B ∪ A ∩ C
```

Isabelle 输出 `A ∩ B ∪ A ∩ C` 时不加括号，因为 $\cap$ 比 $\cup$ 结合得更紧，正如 $\land$ 比 $\lor$ 结合得更紧。`A`、`B` 和 `C` 是自由变元，所以这条引理断言定律对所有集合都成立（见模块 3）。现在证明它。

```isabelle
  by auto
```

`auto` 做的事和纸上的证明相同。它应用外延性，按定义展开每个元素的归属条件，再用命题逻辑推理完成证明。`blast` 也能证完。两者都是证明集合性质的常用工具。

```isabelle
lemma "- (A ∪ B) = - A ∩ - B"
  by auto

lemma "x ∈ {y. P y} ⟷ P x"
  by simp
```

错误的定律无法证明，但模块 2 介绍的 Nitpick 能找出反例。选项 `card 'a = 1` 让它在只有一个元素的论域上搜索。前面已经看到，一个元素就够了。

```isabelle
lemma "A - (B - C) = (A - B) - (C :: 'a set)"
  nitpick [card 'a = 1]
  oops
```

```output result
Nitpicking formula...

Nitpick found a counterexample for card 'a = 1:
  Free variables:
    A = {a⇩1}
    B = {}
    C = {a⇩1}
```

反例是上述真值表的行：a₁ 在 `A` 和 `C` 中但不在 `B` 中。Isabelle/jEdit 的自动 Quickcheck 可能在你输入该引理时立即标记它。
:::

::: pitfall
这里的类型注解 `(C :: 'a set)` 很重要。上述运算中，只有 `-` 也用于其他类型。省略注解后，Isabelle 会把这个引理理解为关于一般减法的命题。Nitpick 找到了一个反例，其中 `A`、`B` 和 `C` 都不是集合，并指出了可能的原因：

```isabelle
lemma "A - (B - C) = A - B - C"
  nitpick [card 'a = 2]
  oops
```

```output result
Nitpicking formula...

Nitpick found a counterexample for card 'a = 2:
  Free variables:
    A = a⇩1
    B = a⇩1
    C = a⇩1

Hint: Maybe you forgot a type constraint?
```

`∪`、`∩`、`⊆` 和 `∈` 仅适用于集合，因此使用其中之一的引理无需注解。
:::

::: trouble
- **使用描述法时出现 `Clash of types "nat" and "bool"`（类型 nat 与 bool 冲突）。** 在 Isabelle 中，`|` 会输入 $\lor$，因此不能照搬书中的写法 $\{x \mid x < 5\}$。

  ```isabelle fails
  value "{x | x < (5::nat)}"
  ```

  ```output
  *** Type unification failed: Clash of types "nat" and "bool"
  ***
  *** Type error in application: incompatible operand type
  ***
  *** Operator:  (<) x :: bool ⇒ bool
  *** Operand:   5 :: nat
  ***
  ```

  Isabelle 读取了仅含元素 `x ∨ x < 5` 的集合，因此 `x` 必须同时是布尔值和数值。请写作 `{x. x < 5}`，并加上句点。
- **`value` 报告 `Wellsortedness error` … `not of sort enum`（类型类约束错误，不满足 `enum` 约束）。** 用 `{x. x < (5::nat)}` 这种写法时，`value` 没有可供搜索的有限列表，无法求值。可以像 `{x ∈ {0..10}. x < 5}` 那样把取值限制在有限集上。这里的限制来自可执行的表示方式和代码等式。我们仍然能对无限集做推理。例如，有些无限集虽然无法穷举，但能通过计算判定某个元素是否属于它们。
:::

## 关系 {#relations}

集合说明存在哪些事物。一个**关系**说明它们如何连接：哪个用户拥有哪个角色，哪个函数调用哪个，系统的哪个状态可以跟随哪个状态。

### 对与积 {#products}

一个**有序对** $(a, b)$ 具有第一个分量 $a$ 和第二个分量 $b$。与集合不同，对具有顺序：$(1, 2) \neq (2, 1)$，尽管 $\{1, 2\} = \{2, 1\}$。当它们的分量相同时，两个对相等：$(a, b) = (c, d) \iff a = c \land b = d$。在 Isabelle 中，对 `(a, b)` 具有类型，例如 `nat × string`，读作“nat times string”。

::: definition 笛卡儿积
集合 $A$ 和 $B$ 的**笛卡儿积**（Cartesian product）由所有第一分量属于 $A$、第二分量属于 $B$ 的有序对组成。

$$
A \times B = \{(a, b).\; a \in A \land b \in B\}
$$
:::

例如，$\{1, 2\} \times \{x, y\} = \{(1, x), (1, y), (2, x), (2, y)\}$。有限集的笛卡儿积有 $|A| \cdot |B|$ 个元素，其中 $|A|$ 是 $A$ 的元素数量。具有 name 和 age 列的数据库表是 $\mathit{Names} \times \mathit{Ages}$ 的子集。

### 关系作为有序对的集合 {#rel-def}

::: definition 关系
从 $A$ 到 $B$ 的**二元关系**（binary relation）是笛卡儿积的一个子集 $R \subseteq A \times B$。$A$ **上的关系**是 $A \times A$ 的子集。$(x, y) \in R$ 也可写作 $x \mathrel{R} y$，读作“x 与 y 有关系 R”。在 Isabelle 中，类型 `'a` 上的关系具有类型 `'a rel`，这是 `('a × 'a) set` 的缩写。
:::

关系就是所有相关的有序对组成的集合。例如，$\{1, 2, 3\}$ 上的小于关系 $<$ 是集合 $\{(1, 2), (1, 3), (2, 3)\}$。$A$ 上的相等关系就是**恒等关系**（identity relation）$\mathit{Id}_A = \{(x, x).\; x \in A\}$。“函数 $f$ 调用函数 $g$”这个关系给出程序的**调用图**。“系统能从状态 $s$ 一步迁移到状态 $t$”这个关系是系统的**迁移关系**（见第 4.5 节）。

小型有限集上的关系可画为**有向图**。对每个有序对 $(x, y)$，从 $x$ 向 $y$ 画一条箭头，对 $(x, x)$ 则在 $x$ 处画自环。也可用**矩阵**表示，在每对元素对应的第 $x$ 行、第 $y$ 列作标记。下面的交互演示展示这两种表示。

### 关系性质 {#rel-props}

以下六种性质经常出现。它们用到**有界量词**（bounded quantifier）。$\forall x \in A.\; P\,x$ 读作“对所有属于 A 的 x，P x 成立”，意思是 $\forall x.\; x \in A \imp P\,x$。

::: definition 关系性质
$A$ 上关系 $R$ 的六种性质分别由以下条件定义。

$$
\begin{aligned}
&\textbf{在 } A \textbf{ 上自反} && \text{当且仅当 } \forall x \in A.\; (x, x) \in R\\
&\textbf{在 } A \textbf{ 上反自反} && \text{当且仅当 } \forall x \in A.\; (x, x) \notin R\\
&\textbf{对称} && \text{当且仅当 } \forall x\, y.\; (x, y) \in R \imp (y, x) \in R\\
&\textbf{反对称} && \text{当且仅当 } \forall x\, y.\; (x, y) \in R \land (y, x) \in R \imp x = y\\
&\textbf{传递} && \text{当且仅当 } \forall x\, y\, z.\; (x, y) \in R \land (y, z) \in R \imp (x, z) \in R\\
&\textbf{在 } A \textbf{ 上完全} && \text{当且仅当 } \forall x \in A.\; \forall y \in A.\; x \neq y \imp (x, y) \in R \lor (y, x) \in R
\end{aligned}
$$
:::

在图中，每个性质都有一个形状，你可以通过目视检查来验证：

| 性质 | 在图中 |
|---|---|
| 自反（reflexive） | 每个结点上都有自环 |
| 反自反（irreflexive） | 任何结点上都没有自环 |
| 对称（symmetric） | 每条箭头都有一条反向箭头 |
| 反对称（antisymmetric） | 不同结点之间不能同时有两个方向的箭头 |
| 传递（transitive） | 每条两步路径 $x \to y \to z$ 都有一条直达的箭头 $x \to z$ |
| 完全（total） | 任意两个不同结点之间至少有一个方向的箭头 |

有些书在定义完全性时要求 $x = y$ 时也满足条件。本系列遵循 Isabelle 的约定，只要求不同元素之间满足这个条件，因此 $<$ 也算完全关系。证明某个性质成立，要检查所有情况。要证明它不成立，一个**见证**就够了。每条性质都是一个 $\forall$ 语句。由模块 3 的定律 $\lnot (\forall x.\; P\,x) \iff (\exists x.\; \lnot P\,x)$，只要有一个实例不成立，整个性质就不成立。例如，传递性不成立的见证是一个三元组 $x, y, z$，使得 $(x, y)$ 和 $(y, z)$ 都属于 $R$，但 $(x, z)$ 不属于 $R$。

::: example {1, 2, 3} 上的三个关系
1. $\le$，即 $\{(1,1),\allowbreak (2,2),\allowbreak (3,3),\allowbreak (1,2),\allowbreak (1,3),\allowbreak (2,3)\}$，是自反、反对称、传递且完全的。它不对称，因为 $(1, 2)$ 在其中，$(2, 1)$ 却不在。
2. “比……小一”，即 $\{(1, 2), (2, 3)\}$，是反自反且反对称的。它不传递，因为 $(1, 2)$ 和 $(2, 3)$ 都在其中，$(1, 3)$ 却不在。它也不完全，因为 $(1, 3)$ 和 $(3, 1)$ 都不在其中。
3. “奇偶性相同”，即 $\{(1,1), (2,2), (3,3), (1,3), (3,1)\}$，是自反、对称且传递的。它不满足反对称性，因为 $(1, 3)$ 和 $(3, 1)$ 都在其中，但 $1 \neq 3$。
:::

::: pitfall
- **反对称与不对称是两回事。** 相等关系既对称又反对称，而 $\{(1, 2), (2, 1), (1, 3)\}$ 既不对称也不反对称。类似地，$\{1, 2\}$ 上的关系 $\{(1, 1)\}$ 既不满足自反性，也不满足反自反性。
- **空真。** 空关系是对称、反对称且传递的，因为这些性质都用蕴涵式表示，而相应的前件永远不成立。
- **传递性也要考虑 $x = z$ 的情形。** $\{(1, 2), (2, 1)\}$ 不传递，因为有了 $(1, 2)$ 和 $(2, 1)$，传递性就要求关系中也有 $(1, 1)$。
:::

::: widget name=relation-explorer
点击网格中的格子，添加或删除有序对。图和各项性质会随之更新，每个不成立的性质都会给出一个见证。选择**环**，看看哪些性质不成立，为什么？再点击**传递闭包**（第 4.5 节），看看增加了哪些有序对。你能构造一个既对称又反对称的非空关系吗？
:::

### 复合与逆 {#rel-ops}

::: definition 逆、复合与像
$R$ 的**逆关系**（converse，也称 inverse）把每个有序对反过来，即 $R^{-1} = \{(y, x).\; (x, y) \in R\}$。$R$ 与 $S$ 的**复合**（composition）表示先沿 $R$ 走一步，再沿 $S$ 走一步。

$$
R \mathbin{O} S = \{(x, z).\; \exists y.\; (x, y) \in R \land (y, z) \in S\}
$$

集合 $X$ 在关系 $R$ 下的**像**（image）是 $R[X] = \{y.\; \exists x \in X.\; (x, y) \in R\}$，即从 $X$ 中某个元素沿 $R$ 走一步能到达的所有元素组成的集合。在 Isabelle 中，逆关系写作 `r¯`（输入 `^-1`），复合写作 `r O s`，像写作 ```r `` X```，中间有两个反引号。
:::

$<$ 的逆关系是 $>$，“是……的父母”的逆关系是“是……的子女”。在图上，求逆关系就是把每条箭头反向。“是……的父母”与自身复合就得到“是……的祖父母或外祖父母”。有些书把复合写作 $R \mathbin{;} S$，也有些书仿照函数复合（第 4.6 节）写作 $S \circ R$，把书写顺序反过来。Isabelle 的 $R \mathbin{O} S$ 从左向右读。

::: example 角色与权限
许多系统把角色分配给用户，再把权限分配给角色，这叫做**基于角色的访问控制**（role-based access control）。设用户与角色的关系、角色与权限的关系分别为

$$
\begin{aligned}
\mathit{UR} &= \{(\mathit{alice}, \mathit{admin}), (\mathit{bob}, \mathit{guest})\}\\
\mathit{RP} &= \{(\mathit{admin}, \mathit{read}), (\mathit{admin}, \mathit{write}), (\mathit{guest}, \mathit{read})\}
\end{aligned}
$$

则用户与权限的关系是复合关系 $\mathit{UR} \mathbin{O} \mathit{RP}$。其中 alice 有读、写两种权限，bob 只有读权限。
:::

::: fact 性质作为等式
对于关系 $R$、$S$ 和 $T$：

1. $(R \mathbin{O} S) \mathbin{O} T = R \mathbin{O} (S \mathbin{O} T)$，且 $(R \mathbin{O} S)^{-1} = S^{-1} \mathbin{O} R^{-1}$。
2. $R$ 当且仅当 $R^{-1} = R$ 时是对称的。
3. $R$ 当且仅当 $R \mathbin{O} R \subseteq R$ 时具有传递性。
4. $R$ 在 $A$ 上自反当且仅当 $\mathit{Id}_A \subseteq R$。
:::

以第三条为例。$R \mathbin{O} R \subseteq R$ 表示，只要存在一个 $y$ 使 $(x, y) \in R$ 和 $(y, z) \in R$，就有 $(x, z) \in R$。用模块 3 的定律 $((\exists y.\; P\,y) \imp Q) \iff (\forall y.\; P\,y \imp Q)$ 把前件里的 $\exists y$ 移到外面，就得到传递性的定义。这里结论不含自由变元 $y$。

::: isabelle
Isabelle 用两对单引号括住字符串，例如 `''alice''`。它的类型显示为 `char list`，即字符列表。乘积用 `×` 表示，输入 `\times` 或 `<*>` 即可。

```isabelle
value "{1, 2 :: nat} × {''x'', ''y''}"
```

```output
"{(1, ''x''), (1, ''y''), (2, ''x''), (2, ''y'')}"
  :: "(nat × char list) set"
```

Isabelle 将六个性质命名为 `refl_on A r`, `irrefl_on A r`, `sym_on A r`, `antisym_on A r`, `trans_on A r` 和 `total_on A r`，其中 `A` 是关系所在的集合。若如 `refl r`, `sym r` 和 `trans r` 所示，缺少 `_on` 和该集合，则它们针对整个类型进行论述。对于有限关系，`value` 可判定它们：

```isabelle
value "refl_on {1, 2, 3} {(1::nat, 1), (2, 2), (1, 2)}"
value "trans_on {1, 2, 3} {(1::nat, 2), (2, 3)}"
value "trans_on {1, 2, 3} {(1::nat, 2), (2, 3), (1, 3)}"
```

```output all
"False"
  :: "bool"

"False"
  :: "bool"

"True"
  :: "bool"
```

第一个关系缺少 `(3, 3)`，第二个关系缺少第三个关系中的捷径 `(1, 3)`。Isabelle 也可以计算关系的复合，引号内可以换行：

```isabelle
value "{(''alice'', ''admin''), (''bob'', ''guest'')}
     O {(''admin'', ''read''), (''admin'', ''write''), (''guest'', ''read'')}"
```

```output
"{(''alice'', ''read''), (''alice'', ''write''), (''bob'', ''read'')}"
  :: "(char list × char list) set"
```

要证明上述性质对任意关系都成立，`auto` 需要看到 `trans` 和 `sym` 的定义。它不会自行用 `trans r` 的定义替换这个符号。库中分别用定理 `trans_def` 和 `sym_def` 表达定义。`auto simp: trans_def` 把其中一个交给 `auto`，于是它把 `trans r` 重写成定义中的全称公式，再像前面那样完成其余证明。模块 9 会详解这个过程。

```isabelle
lemma "trans r ⟷ r O r ⊆ r"
  by (auto simp: trans_def)

lemma "sym r ⟷ r¯ = r"
  by (auto simp: sym_def)

lemma "(r O s)¯ = s¯ O r¯"
  by auto
```
:::

## 等价关系与划分 {#equivalence}

规约常常忽略某些细节。例如，两个账号可能属于同一位客户，两种输入可能需要同样处理，两个时刻的钟面指针位置可能相同。这些表示“某一方面相同”的关系都有以下三种性质。

::: definition 等价关系与等价类
$A$ 上的关系如果自反、对称且传递，就是 $A$ 上的**等价关系**（equivalence relation）。元素 $x \in A$ 的**等价类**（equivalence class）是所有与它相关的元素组成的集合，即 $\{x\}$ 的像。

$$
[x] = R[\{x\}] = \{y.\; (x, y) \in R\}
$$
:::

::: example 余数
在 $\{0, 1, \dots, 8\}$ 上，当 $x \bmod 3 = y \bmod 3$ 时定义 $x \sim y$。这表示 $x$ 和 $y$ 除以 3 的余数相同。每个数与自身的余数相同，「相同」不分先后，而且两个相等关系可接续，因此这是一种等价关系。它的等价类为

$$
[0] = \{0, 3, 6\} \qquad [1] = \{1, 4, 7\} \qquad [2] = \{2, 5, 8\}
$$

一个类有许多名称，$[4] = [1] = [7]$：类的任何元素都可以**表示**它。
:::

这些类互不重叠，且共同覆盖该集合。这并非偶然。

::: definition 划分
集合 $A$ 的一个**划分**（partition）由 $A$ 的若干非空子集组成，这些子集称为**块**。$A$ 的每个元素恰好属于一块。也就是说，各块两两不交，其并集为 $A$。
:::

::: fact 等价关系与划分
$A$ 上一个等价关系的所有等价类构成 $A$ 的一个划分。反过来，$A$ 的每个划分都定义了一个等价关系“属于同一块”，它的等价类恰好就是这些块。
:::

以下是前半部分的证明。类是 $A$ 的子集，因为 $R$ 是定义在 $A$ 上的关系。自反性将每个 $x$ 放入其自身的类中，因此类是非空的且覆盖 $A$。剩下的工作是证明两个相交的类相等。假设 $z$ 既在 $[x]$ 中又在 $[y]$ 中，这意味着 $(x, z) \in R$ 和 $(y, z) \in R$。由对称性得 $(z, y) \in R$，由传递性得 $(x, y) \in R$。现在，对于任意 $w \in [y]$，传递性将 $(x, y)$ 和 $(y, w)$ 转化为 $(x, w)$，从而得到 $w \in [x]$。因此有 $[y] \subseteq [x]$；将 $x$ 和 $y$ 交换后的相同论证给出 $[x] \subseteq [y]$，且事实 4.1 给出 $[x] = [y]$。对于后半部分：每个元素都在某个块中（自反性），表述是对称的，且共享一个元素的两个块是同一个块（传递性）。

每当软件忽略某个细节时，往往就会出现等价关系。**等价类划分**是设计测试的一种常用方法。先把程序应当同样处理的输入划到一类，例如把包裹分成不超过 1 千克、超过 1 千克但不超过 5 千克、超过 5 千克三类，再从每类选一个代表值进行测试，并测试各个边界。对任意函数 $f$，“经 $f$ 映射后取值相同”都是一种等价关系。在模块 12 中，$f$ 是抽象函数，它把每个数据结构映射到它所表示的抽象值。表示同一抽象值的两个数据结构就是等价的。

::: isabelle
Isabelle 用 `equiv A r` 表示“r 是 A 上的等价关系”，用 ```r `` {x}``` 表示 `x` 的等价类，用 `A // r`（读作“A 模 r”）表示所有等价类组成的集合，也就是划分。下面仍用刚才的例子，在笛卡儿积上用描述法定义关系。

```isabelle
value "{(x, y) ∈ {0..8::nat} × {0..8}. x mod 3 = y mod 3} `` {4}"
```

```output
"{1, 4, 7}"
  :: "nat set"
```

```isabelle
value "{0..8::nat} // {(x, y) ∈ {0..8} × {0..8}. x mod 3 = y mod 3}"
```

```output
"{{2, 5, 8}, {1, 4, 7}, {0, 3, 6}}"
  :: "nat set set"
```

对于所有自然数，该关系是一个等价关系；证明展开定义：

```isabelle
lemma "equiv UNIV {(x, y). x mod 3 = (y::nat) mod 3}"
  by (auto simp: equiv_def refl_on_def sym_def trans_def)
```

库中的定理 `quotient_disj` 已经证明了本节的一个主要结论，即两个等价类要么相等，要么不相交。用 `simp add:` 就可以把这条定理交给化简器。

```isabelle
lemma "equiv A r ⟶ X ∈ A // r ⟶ Y ∈ A // r ⟶ X = Y ∨ X ∩ Y = {}"
  by (simp add: quotient_disj)
```
:::

## 序与良基性 {#orders}

序关系可以用来比较版本号、优先级和截止日期，也可以表达调度中的“必须先于……发生”。有些序关系能比较任意两个元素，另一些则不能。

### 偏序与全序 {#partial-orders}

::: definition 偏序、全序与严格序
$A$ 上自反、反对称且传递的关系叫做**偏序**（partial order）。若这个偏序在 $A$ 上还满足完全性，就叫做**全序**（total order），也称线性序。反自反且传递的关系叫做**严格序**（strict order）。
:::

偏序通常记为 $\le$，严格序记为 $<$，二者可以相互定义，即 $x < y \iff x \le y \land x \neq y$，以及 $x \le y \iff x < y \lor x = y$。严格序具有**非对称性**（asymmetry）。如果 $x < y$ 和 $y < x$ 同时成立，由传递性可得 $x < x$，这与反自反性矛盾。

::: example 序，全序与偏序
- $\le$ 在数字上是全序。
- $\subseteq$ 是 $\pow(A)$ 上的偏序。如果 $A$ 至少包含两个不同的元素，这个偏序就不是全序。例如，当 $1, 2 \in A$ 时，$\{1\}$ 和 $\{2\}$ **不可比**（incomparable），因为谁都不是对方的子集。如果 $A$ 至多有一个元素，它的所有子集就按包含关系构成全序。
- 在正整数上，若存在整数 $k$ 使 $b = k \cdot a$，就记作 $a \mid b$。这个整除关系是偏序关系，且 2 和 3 不可比。
:::

### 哈斯图 {#hasse}

偏序关系的图有许多箭头：每个结点都有自环，每条路径的首尾之间都有一条直接的边。有限集上偏序的**哈斯图**省略了从偏序的性质就能推知的边。较小的元素放在下方，不画自环和箭头，只有从 $x$ 到 $y$ 构成覆盖关系，即 $y$ **覆盖** $x$ 时才画一条向上的线。此时 $x < y$，而两者之间没有其他元素。于是 $x \le y$ 当且仅当存在从 $x$ 到 $y$ 的向上路径。若 $x = y$，路径可以没有边。

::: figure id=fig-04-2
两个哈斯图。左图是 $\{1, 2, 3\}$ 的所有子集，按 $\subseteq$ 排序。右图是 12 的正因数，按整除关系排序。每条线从一个元素向上连接到覆盖它的元素。
:::

在偏序中，若没有元素严格小于 $m$，它就是**极小元素**。若它小于等于每个元素，它就是**最小元素**。反转次序便得到**极大元素**和**最大元素**。图 4.2 中，$\emptyset$ 和 1 各为所在偏序的最小元素，$\{1, 2, 3\}$ 和 12 各为最大元素。一个偏序可以有多个极小元素，却没有最小元素。例如 $\{2, 3, 4, 6\}$ 按整除关系排序，2 和 3 是极小元素，4 和 6 是极大元素。在没有环状依赖的项目计划中，“是……的前提条件”构成严格序，加上相等关系便构成偏序。极小任务没有尚未完成的先决任务。按照依赖关系给任务排序叫作**拓扑排序**，得到的是满足依赖关系的顺序。工期和资源约束是进一步的调度问题。

### 良基关系 {#well-founded}

在自然数上，从 $n$ 开始的每条严格下降链 $n > m > k > \dots$ 最多经过 $n$ 步就会停止。在整数上，$0 > -1 > -2 > \dots$ 永远不会停止。这一区别是理解归纳法和终止性证明的关键。

::: definition 良基关系
把 $(y, x) \in R$ 读作“$y$ 小于 $x$”。如果不存在无限下降链，就称 $R$ 是**良基的**（well-founded）。也就是说，不存在一个无限序列 $x_0, x_1, x_2, \dots$ 使得对每个 $i$ 都有 $(x_{i+1}, x_i) \in R$。
:::

一个等价的说法是，每个非空集合 $S$ 都有一个关于 $R$ 的**极小元素**，即某个 $m \in S$，使得不存在 $y \in S$ 满足 $(y, m) \in R$。本系列直接使用这一等价性，不作证明。

- $<$ 在 $\N$ 上是良基的，在 $\Z$ 上却不是。它在非负有理数上也不是良基的，因为 $1 > \tfrac{1}{2} > \tfrac{1}{4} > \dots$ 永不停止。
- 良基关系必定反自反，因为一旦有 $(x, x) \in R$，就能构造无限下降链 $x, x, x, \dots$。因此，在 $\N$ 上，$<$ 是良基的，而 $\le$ 不是。
- 有限集上的关系是良基的，当且仅当它没有环。库中的定理 `wf_iff_acyclic_if_finite` 证明了这一点。

::: keyidea
良基关系是程序终止和归纳法有效性的原因。

- **终止性。** 如果循环的每次迭代或每次递归调用都使某个值在一个良基关系下严格变小，并且相邻两次下降之间的计算也能终止，那么整个计算就会终止。否则，无限计算会给出一条无限下降链。欧几里得算法在 $n = 0$ 时返回 $m$，否则递归调用 `gcd n (m mod n)`。每当 $n > 0$ 时，都有 $m \bmod n < n$，所以第二个参数严格变小。用 `fun` 定义函数时，Isabelle 会寻找这样的关系，这正是模块 1 中它报告的“终止序”。
- **归纳法。** 要证明 $P\,x$ 对所有 $x$ 成立，只需对任意 $x$，假设 $P$ 对所有小于 $x$ 的元素都成立，再证明 $P\,x$。这就是归纳步骤。假如 $P$ 并非处处成立，反例集合就有一个极小元素 $m$。此时 $P$ 对所有小于 $m$ 的元素都成立，由归纳步骤就能证明 $P\,m$，与 $m$ 是反例矛盾。

模块 5 将以良基关系为基础进一步讲解这两个思想。
:::

::: isabelle
Isabelle 用 `wf r` 表示“r 是良基的”，约定和这里一样，`(y, x) ∈ r` 表示 `y` 更小。库中的定理 `wf_less` 证明了自然数上的 `<` 是良基的。

```isabelle
lemma "wf {(x, y). x < (y::nat)}"
  by (simp add: wf_less)
```

命令 `thm` 可以按名称显示库中的定理。下面这条定理表明，良基性与“不存在无限下降链”等价。

```isabelle
thm wf_iff_no_infinite_down_chain
```

```output result
wf ?r = (∄f. ∀i. (f (Suc i), f i) ∈ ?r)
```

链是定义在自然数上的函数 `f`，`f 0`、`f 1`、`f 2`…，且 `Suc i` 是 `i + 1`。`∄` 读作“不存在”，`=` 在两个真值之间表示 $\iff$（模块 3）。`?r` 中的问号标记了定理的变量，可以是任意关系；模块 7 有更多说明。最后，两个不可比集合表明 $\subseteq$ 不是全序的：

```isabelle
value "{1::nat} ⊆ {2} ∨ {2} ⊆ {1::nat}"
```

```output
"False"
  :: "bool"
```
:::

## 闭包与可达性 {#closures}

一个关系未必具备你想要的性质。例如，“直接调用”不一定传递，但“直接或间接调用”是传递的。“一步可达”不一定传递，但“可达”是传递的。**闭包**（closure）只补上获得所需性质而缺少的有序对。

### 闭包 {#closure-def}

::: definition 闭包
关系的**自反**、**对称**或**传递闭包**，若原关系为 $R$，就是包含 $R$ 且具有相应性质的最小关系。这里的“最小”指它包含于每一个符合条件的关系中。在纸笔定义中，取 $R \subseteq A \times A$，并让闭包保留在选定的载体 $A$ 上。

- $A$ 上的自反闭包：$R \cup \mathit{Id}_A$。对称闭包：$R \cup R^{-1}$。
- 传递闭包：$R^+ = R \cup (R \mathbin{O} R) \cup (R \mathbin{O} R \mathbin{O} R) \cup \dots$，因此，$(x, y) \in R^+$ 当且仅当存在一条由一个或多个 $R$-步骤组成的路径，从 $x$ 到达 $y$。
- $A$ 上的**自反传递闭包**（reflexive transitive closure）为 $R^* = \mathit{Id}_A \cup R^+$，对应走零步或更多步的路径。

Isabelle 将两种闭包写作 `r⇧+` 和 `r⇧*`（分别输入 `r^+` 和 `r^*`），名称分别为 `trancl` 和 `rtrancl`。
:::

Isabelle 的 `r⇧*` 使用整个元素类型作为其载体，因此即使对于被抽取的有限集之外的值，它也包含 `(x, x)`。要将其限制在 $A$ 内，需取其与 $A \times A$ 的交集。对于从 $A$ 中的初始状态可达性，包含在 $A \times A$ 中的关系不会离开 $A$，因此这一区别不改变可达状态。

::: example 一条链及其闭包
对于 $R = \{(1, 2), (2, 3), (3, 4)\}$，两步路径给出 $R \mathbin{O} R = \{(1, 3), (2, 4)\}$，三步路径给出 $\{(1, 4)\}$，没有更长的路径。因此

$$
R^+ = \{(1, 2), (2, 3), (3, 4), (1, 3), (2, 4), (1, 4)\}
$$

这就是 $\{1, 2, 3, 4\}$ 上的 $<$ 关系。$R^*$ 在此基础上补入所有 $(x, x)$，得到 $\le$ 关系。图 4.3 左侧画出了 $R$ 以及求 $R^+$ 时增加的有序对。
:::

在有 $n$ 个元素的集合上，每对可达的端点之间都有长度至多为 $n$ 的路径。若端点不同，去掉路径中的环就能把长度缩短到至多 $n-1$。若 $R^+$ 中某个有序对的两个端点相同，就保留最短的非空环，其长度至多为 $n$。零步路径不足以说明这对端点属于 $R^+$。因此可以从 $R$ 出发，依次加入 $R \mathbin{O} R$、$R \mathbin{O} R \mathbin{O} R$ 等关系中的有序对，直到不再出现新的有序对，得到的就是 $R^+$。第 4.2 节交互演示中的**传递闭包**按钮计算的正是这个关系。

::: pitfall
- **$R^*$ 允许走零步。** 因此，对每个 $x$ 都有 $(x, x) \in R^*$，即使 $R$ 中没有经过 $x$ 的环。只有存在经过 $x$ 的环时，$R^+$ 才包含 $(x, x)$。
- **求闭包的顺序很重要。** 包含 $R$ 的最小等价关系是 $(R \cup R^{-1})^*$，即先求对称闭包，再求自反传递闭包。例如 $R = \{(1, 3), (2, 3)\}$ 时，沿 $1 \to 3 \to 2$ 可以看出这个等价关系把 1 和 2 联系起来，但 $R^* \cup (R^*)^{-1}$ 不包含这对元素。
:::

### 状态机中的可达性 {#reachability}

模块 1 描述了模型检测器，其探索系统的每个可达状态。可达性是自反传递闭包。

::: definition 状态机与可达性
**状态机**由一组**状态**、一组**初始**状态 $I$ 和一个**迁移关系** $T$ 组成。$(s, t) \in T$ 表示系统能从 $s$ 一步迁移到 $t$。若对某个 $s \in I$ 有 $(s, t) \in T^*$，则状态 $t$ 是**可达**的，也就是像 $T^*[I]$ 中的元素。**安全性质**要求坏状态不可达。
:::

::: example 一把带锁的门
门可以打开或关闭，门锁可以锁定或解锁。共有四种状态，CL（门关闭、锁定）、CU（门关闭、解锁）、OU（门打开、解锁）和 OL（门打开、锁定）。OL 是坏状态，因为门开着时伸出的锁舌可能损坏门框。初始状态是 CL。四种迁移分别是解锁（从 CL 到 CU）、锁定（从 CU 到 CL）、开门（从 CU 到 OU）和关门（从 OU 到 CU）。

从 CL 只能到 CU，从 CU 可到 CL 或 OU，从 OU 只能回到 CU。因此可达状态为 CL、CU 和 OU，安全性质“门不会同时处于打开和锁定状态”成立。假如设计者让锁定按钮在所有状态下都生效，就会增加一条从 OU 到 OL 的迁移。这样一来，沿 CL、CU、OU、OL 就能到达坏状态。这是一条**反例轨迹**（counterexample trace），模型检测器在性质不成立时就会给出这样的答案。
:::

::: figure id=fig-04-3
左图为关系 $\{(1, 2), (2, 3), (3, 4)\}$（实线）及其传递闭包增加的有序对（虚线）。右图为门的状态机。绿色状态从 CL 可达。添加红色虚线所示的迁移后，坏状态 OL 也变得可达。
:::

真实系统可能有数十亿个甚至无穷多个状态。因此模型检测器要借助计算机计算可达性，而模块 13 会用不变式证明安全性质。

::: isabelle
用 `definition` 给门的迁移关系命名。它和模块 1 中的 `fun` 一样，用类型和定义等式引入一个新常量。不过，它不允许递归，而逐个列出有序对的集合也用不到递归。模块 8 会进一步介绍这两个命令。

```isabelle
definition door :: "(string × string) set" where
  "door = {(''CL'', ''CU''), (''CU'', ''CL''), (''CU'', ''OU''), (''OU'', ''CU'')}"
```

```output
consts
  door :: "(char list × char list) set"
```

可达状态是初始状态在自反传递闭包下的像：

```isabelle
value "door⇧* `` {''CL''}"
```

```output
"{''OU'', ''CU'', ''CL''}"
  :: "char list set"
```

坏状态在添加额外迁移之前是不可达的：

```isabelle
value "''OL'' ∈ door⇧* `` {''CL''}"
value "''OL'' ∈ (door ∪ {(''OU'', ''OL'')})⇧* `` {''CL''}"
```

```output all
"False"
  :: "bool"

"True"
  :: "bool"
```

链的传递闭包：

```isabelle
value "{(1::nat, 2), (2, 3), (3, 4)}⇧+"
```

```output
"{(1, 2), (2, 3), (3, 4), (2, 4), (1, 3), (1, 4)}"
  :: "(nat × nat) set"
```

对于所有关系，$R^+$ 包含 $R$ 且具有传递性，且对自反传递闭包进行两次操作不会增加任何内容：

```isabelle
lemma "r ⊆ r⇧+"
  by auto

lemma "trans (r⇧+)"
  by simp

lemma "(r⇧*)⇧* = r⇧*"
  by simp
```
:::

## 函数 {#functions}

数学上，函数是一种关系，其中每个输入恰好对应一个输出。

### 函数作为关系 {#fun-def}

::: definition 函数
从 $A$ 到 $B$ 的**函数** $f$ 记作 $f : A \to B$。它是一个关系 $f \subseteq A \times B$，其中每个 $a \in A$ 恰与一个 $b \in B$ 相关，记作 $f\,a = b$。$A$ 是 $f$ 的**定义域**，$B$ 是其**陪域**。集合 $S \subseteq A$ 的**像**是 $f[S] = \{f\,a.\; a \in S\}$，整个定义域的像称为 $f$ 的**值域**。
:::

陪域说明函数值可以取自哪里，值域说明实际取到了哪些值。例如，对 $\N$ 上的平方函数，陪域是 $\N$，值域是 $\{0, 1, 4, 9, \dots\}$。

在 HOL 中，函数有自己的类型，例如 `nat ⇒ nat`（见模块 1），并不表示为有序对的集合。用 $\lambda$ 可以写出这种类型的元素。例如，`λn. 2 * n` 是把 `n` 映射到 `2 * n` 的函数，数学上记作 $n \mapsto 2n$（输入 `\lambda` 或 `%` 即可得到 λ）。每个 HOL 函数都是**全函数**（total function），即对参数类型中的每个元素都有定义。这里的 total 与第 4.2 节中关系的完全性无关。每个输入至多对应一个输出的关系叫做**部分函数**（partial function），例如可能不返回结果的确定性程序的输入输出关系。在 HOL 中，可以用返回类型为 `option`（见模块 8）的全函数表示数学上的部分函数。结果要么包含一个值，要么是 `None`。这种表示法可以记录函数在哪些输入上没有定义，却不能让可能不停机的程序作为必定终止的 HOL 函数运行。Isabelle 将集合的像记为 `` f ` A ``（一个反引号），将值域记为 `range f`。

### 单射、满射、双射 {#inj-surj}

::: definition 单射、满射、双射
对于函数 $f : A \to B$，有以下三种性质。

- 如果不同的输入产生不同的输出，即 $\forall x \in A.\; \forall y \in A.\; f\,x = f\,y \imp x = y$，就称 $f$ 为**单射**（injective，或 one-to-one）。
- 如果 $B$ 中的每个元素都能作为输出，即 $\forall b \in B.\; \exists a \in A.\; f\,a = b$，也就是 $f[A] = B$，就称 $f$ 为**满射**（surjective，或 onto $B$）。
- 如果 $f$ 既是单射又是满射，就称它为**双射**（bijective）。它使 $A$ 和 $B$ 中的元素一一对应。
:::

::: example 四个关于数字的函数
- $n \mapsto 2n$ 在 $\N$ 上是单射，因为 $2x = 2y$ 蕴含 $x = y$，但非满射：1 不是输出。
- $n \mapsto n \operatorname{div} 2$ 在 $\N$（向下取整除法）上是满射但不是单射：0 和 1 均给出 0。
- $n \mapsto n + 1$ 在 $\N$ 上是单射但不是满射：0 不是输出。
- $n \mapsto n + 1$ 在 $\Z$ 上是双射的：每个整数 $m$ 恰好对应一个输入 $m - 1$。
:::

后两者的公式相同但性质不同：满射性依赖于定义域和陪域。在软件中，单射性意味着“无碰撞”。例如，对于固定的密钥，具有精确解密功能的确定性加密必须将不同的明文映射到不同的密文；否则，解密无法正确恢复两个消息。

### 逆与复合 {#inverse}

::: definition 复合与逆函数
$f : A \to B$ 和 $g : B \to C$ 的**复合**为 $g \circ f : A \to C$，其中 $(g \circ f)\,x = g\,(f\,x)$。先做 $f$，再做 $g$，读作「先 f 后 g」。若对所有 $a \in A$ 都有 $g\,(f\,a) = a$，且对所有 $b \in B$ 都有 $f\,(g\,b) = b$，则函数 $g : B \to A$ 为 $f$ 的**逆函数**。
:::

::: fact 复合与逆函数
1. 如果 $f$ 和 $g$ 都是单射，$g \circ f$ 也是单射。如果它们都是满射，$g \circ f$ 也是满射。因此两个双射的复合仍是双射。
2. 函数有逆函数当且仅当它是双射。此时逆函数唯一，记作 $f^{-1}$，它的图像就是 $f$ 的图像所对应的逆关系。
3. 对于双射，$(g \circ f)^{-1} = f^{-1} \circ g^{-1}$。
:::

第 1 条中关于单射的结论可以这样证明。若 $g\,(f\,x) = g\,(f\,y)$，由 $g$ 是单射可得 $f\,x = f\,y$，再由 $f$ 是单射可得 $x = y$。第 3 条就像穿脱鞋袜，先穿袜子后穿鞋，脱时先脱鞋后脱袜。同样，一条先压缩后加密的消息应该先解密再解压缩。

::: isabelle
在 Isabelle 中，对整个类型上的函数，用 `inj f`、`surj f` 和 `bij f` 分别表示单射、满射和双射。对指定集合，用 `inj_on f A` 和 `bij_betw f A B` 分别表示单射和双射。逆函数写作 `inv f`，复合写作 `g ∘ f`（输入 `\circ`）。下面先写出“加倍是单射”这一命题。

```isabelle
lemma "inj (λn::nat. 2 * n)"
```

```output state
proof (prove)
goal (1 subgoal):
 1. inj ((*) 2)
```

Isabelle 将 `λn. 2 * n` 以较短形式打印为 `(*) 2`：第一个参数固定为 2 的乘法。与第 4.2 节一样，证明需要定义，此处为 `inj_def`：

```isabelle
  by (auto simp: inj_def)
```

更多示例以及事实的第一部分：

```isabelle
lemma "¬ surj (λn::nat. n + 1)"
  by (auto simp: surj_def)

lemma "bij (λn::int. n + 1)"
  by (auto simp: bij_def inj_def surj_def)

lemma "inj f ⟶ inj g ⟶ inj (g ∘ f)"
  by (auto simp: inj_def)
```

`inv f` 对每个 HOL 函数进行定义。单射性保证它在每个输入上撤销 `f` 的作用：

```isabelle
lemma "inj f ⟶ inv f (f x) = x"
  by simp
```

在有限集上，可以用 `value` 判定这些性质。先加 1 再对 3 取余，就能把 $\{0, 1, 2\}$ 中的三个元素循环移位。这是从该集合到自身的双射。

```isabelle
value "bij_betw (λx::nat. (x + 1) mod 3) {0, 1, 2} {0, 1, 2}"
```

```output
"True"
  :: "bool"
```
:::

::: pitfall
即使 `f` 不是满射，当 `y` 在 `f` 的值域之外时，`inv f y` 仍有值，因为每个 HOL 函数都是全函数。但在这些点上没有逆函数等式的保证。单射性给出左逆律 `inv f (f x) = x`，满射性给出右逆律 `f (inv f y) = y`，双射性则同时给出两者。
:::

## 计数：基数与康托尔定理 {#cardinality}

对于有限集，你进行计数；对于无限集，你无法计数，但你仍可以使用函数比较大小，且该比较蕴含一个意外发现。

### 有限集 {#finite}

::: definition 基数
有限集 $A$ 的**基数**（cardinality）$|A|$ 是它的元素个数。Isabelle 用 `card A` 表示基数，用 `finite A` 表示“A 是有限集”。
:::

::: fact 计数规则
对于有限集合 $A$ 和 $B$：

1. $|A \cup B| = |A| + |B| - |A \cap B|$，因此当$A$与$B$不相交时$|A \cup B| = |A| + |B|$成立。
2. $|A \times B| = |A| \cdot |B|$ 与 $|\pow(A)| = 2^{|A|}$。
3. 如果存在从 $A$ 到 $B$ 的单射函数，则 $|A| \le |B|$；如果存在双射，则$|A| = |B|$。
:::

第一条规则就是**容斥原理**（inclusion–exclusion）。计算 $|A| + |B|$ 时，$A \cap B$ 中的每个元素都算了两次。在文件服务器的例子中，$|R \cup W| = 3 + 2 - 1 = 4$。第三条规则通过配对元素来比较集合的大小，无需计数。这个思路对无限集同样适用。

### 鸽巢原理 {#pigeonhole}

::: fact 鸽巢原理
若$A$与$B$为有限集且$|A| > |B|$成立，则不存在单射函数$f : A \to B$：$A$中两个不同元素具有相同像。当$B$非空时，每个函数$f : A \to B$将$A$中至少$\lceil |A| / |B| \rceil$个元素映射至$B$中某一元素。若$B$为空且$A$非空，则根本不存在函数$A \to B$。
:::

若飞入洞的鸽子多于洞数，则某洞容纳两只鸽子。在任意13人中，两人出生月份相同。具有1000个键和256个桶的哈希表，无论哈希函数如何，均存在至少包含$\lceil 1000/256 \rceil = 4$个键的桶。且无损压缩程序无法使所有文件变短：存在$2^n$个$n$位文件，但较短文件仅$2^0 + 2^1 + \dots + 2^{n-1} = 2^n - 1$个，故两文件将压缩为相同形式。

::: isabelle
`card` 计数，且重复元素只计一次：

```isabelle
value "card {1, 2, 3, 2, 1 :: nat}"
value "card (Pow {1, 2, 3 :: nat})"
```

```output all
"3"
  :: "nat"

"8"
  :: "nat"
```

十三个数在模 12 下仅有十二种可能的余数，因此余数函数在这些数上不是单射：

```isabelle
value "inj_on (λn::nat. n mod 12) {0..12}"
```

```output
"False"
  :: "bool"
```

库证明了所有有限集的计数规则。幂集规则为`card_Pow`：

```isabelle
lemma "finite A ⟶ card (Pow A) = 2 ^ card A"
  by (simp add: card_Pow)
```

鸽巢原理是`pigeonhole`。它涉及第4.6节的像`` f ` A ``：若像的元素少于`A`，则`A`中的两个元素共享一个像，因此`f`在`A`上非单射。

```isabelle
lemma "card (f ` A) < card A ⟶ ¬ inj_on f A"
  by (simp add: pigeonhole)
```
:::

::: pitfall
在 Isabelle 中，对无限集求 `card` 得到 0。这样 `card` 就是全函数了，但关于 `card` 的命题通常需要假设 `finite A`，上面关于幂集的引理就是一例。

```isabelle
lemma "card (UNIV :: nat set) = 0"
  by simp
```
:::

### 可数集 {#countable}

对于无限集，将第三条计数规则作为定义：当两个集合之间存在双射时，它们具有 **相同的基数**（same cardinality）。奇怪的事情立刻发生：$n \mapsto 2n$ 是从 $\N$ 到偶数的双射，因此 $\N$ 的真子集与 $\N$ 本身一样大。

::: definition 可数集
当存在从 $A$ 到 $\N$ 的单射函数时，集合 $A$ 是**可数的**（countable）。等价地，$A$ 是有限的，或其元素可列为 $a_0, a_1, a_2, \dots$，每个元素在列表中出现。
:::

整数是可数的：将它们列为 $0, 1, -1, 2, -2, \dots$。自然数对也是可数的，按对角线方式列出：$(0, 0)$, $(0, 1)$, $(1, 0)$, $(0, 2)$, $(1, 1)$, $(2, 0)$, …。有限字母表上的有限字符串也是可数的，按长度然后按字母顺序列出；特别是，任何编程语言中的程序构成一个可数集。那么每个集合都是可数的吗？不，其证明是数学中最著名的证明之一。

### 康托尔定理 {#cantor}

::: fact 康托尔定理
对于每个集合$A$，没有函数$f : A \to \pow(A)$是满射。
:::

因为 $a \mapsto \{a\}$ 是单射，$\pow(A)$ 的基数至少与 $A$ 一样大。康托尔定理表明前者严格更大。格奥尔格·康托尔于 1891 年发表了这个证明，称为**对角线论证**。

取任意 $f : A \to \pow(A)$。每个 $f\,x$ 是一个可能包含也可能不包含 $x$ 自身的集合。收集那些不在其自身集合中的元素：

$$
D = \{x \in A.\; x \notin f\,x\}
$$

$D \subseteq A$, 因此 $D \in \pow(A)$。假设 $f$ 是满射的。那么对于某个 $d \in A$ 有 $D = f\,d$。$d$ 是否在 $D$ 中？下面的第一步是 $D$ 的定义（它适用，因为 $d \in A$）；第二步将 $f\,d$ 替换为等于它的 $D$：

$$
d \in D \iff d \notin f\,d \iff d \notin D
$$

因此$d \in D \iff d \notin D$，且一个与其自身否定等价的命题是不可能的：

```truthtable
P ⟷ ¬P
```

假设$f$是满射导致矛盾，因此该假设为假：不存在$d$具有$f\,d = D$，且$f$不是满射。图4.4展示了该名称的来源。

::: figure id=fig-04-4
$A = \N$ 的对角线论证。第 $i$ 行表示每个数是否属于集合 $f\,i$，1 表示属于，0 表示不属于。$D$ 翻转对角线位置上的值，因此对每个 $i$，它在位置 $i$ 与集合 $f\,i$ 不同。所以 $D$ 不出现在任何一行中。
:::

$\N$ 的一个子集描述了一个**判定问题**（decision problem），例如“这个数是否为素数”。一个程序要能判定这个集合，就必须在每个输入上都停机，并正确回答“是”或“否”。程序只有可数多个，因此可判定集至多有可数多个，而 $\pow(\N)$ 不可数。因此一定存在不可判定的问题。这是一个计数论证，它没有给出一个能恰好列出所有对每个输入都停机的程序的算法。图灵证明停机问题不可判定时（见模块 1），也用到了对角线论证。

::: note
伯特兰·罗素于1901年发现，同样的技巧会破坏朴素集合论，后者允许每个性质定义一个集合：那么$R = \{x.\; x \notin x\}$，即所有不属于自身的集合的集合，将是一个集合，并且$R \in R \iff R \notin R$。高阶逻辑（HOL）通过类型避免该悖论：`x ∈ x`是一个类型错误，因为集合及其元素具有不同的类型，并且出于相同的原因，不存在包含一切内容的集合（第4.1节）。
:::

::: isabelle
证明的核心在于对角集不是 `f` 的值。`range f` 是 `f` 所有值的集合：

```isabelle
lemma diagonal: "{x. x ∉ f x} ∉ range f"
  by auto
```

每个类型的康托尔定理均成立：若存在满射 `f`，则其值域包含所有集合，包括对角线集合。`auto` 未能找到此证明，但 `force` 可以。`force` 是 `auto` 的变体，它搜索更努力且更缓慢，要么完全证明目标，要么失败；第 9 模块将正式介绍它。此处它甚至能自行发现对角线集合：

```isabelle
lemma cantor: "¬ surj (f :: 'a ⇒ 'a set)"
  by force
```

因此，不存在自然数集合的序列 `f 0`, `f 1`, `f 2`, … 能包含它们全部；名称 `cantor` 使后续证明能够使用该引理：

```isabelle
lemma "¬ surj (f :: nat ⇒ nat set)"
  by (simp add: cantor)
```

库拥有针对每个集合`A`的定理，如`Cantors_theorem`所示：

```isabelle
thm Cantors_theorem
```

```output result
∄f. f ` ?A = Pow ?A
```
:::

## 小结 {#summary}

- **集合**由其元素决定，这称为**外延性**。另外，$a \in \{x.\; P\,x\} \iff P\,a$。在 HOL 中，每个集合都有一个元素类型。
- **并集、交集、差集和补集**分别对应于对元素所属关系应用 $\lor$、$\land$、“且非”和 $\lnot$。因此集合定律可以转化为命题逻辑定律，Isabelle 用 `auto` 就能证明它们。
- **关系**是有序对的集合。它可以具有**自反性、反自反性、对称性、反对称性、传递性或完全性**。某个性质不成立，当且仅当存在相应的见证。求**逆关系**和做**复合**可以构造新的关系。
- **等价关系**对应于**划分**。**偏序**可以画成**哈斯图**。**良基**关系没有无限下降链，这是证明程序终止和使用归纳法的依据。
- **闭包** $R^+$ 和 $R^*$（`r⇧+` 和 `r⇧*`）补入路径两端构成的有序对。状态机的**可达状态**组成的集合是其初始状态集合在 $T^*$ 下的像。
- 函数可以是**单射**、**满射**、两者兼具（**双射**），也可以两者皆非。一个函数有双侧逆函数，当且仅当它是双射。Isabelle 中 `inv` 的定义更为一般，各条逆律需要相应的假设（`inj`、`surj`、`bij`）。
- 有限集的**基数**就是它的元素个数（`card`、`finite`）。**鸽巢原理**表明，从有限集到比它小的集合不存在单射。**康托尔的对角线论证**表明，从任何集合到它的幂集都不存在满射。因此有些集合不可数，有些问题无法用程序判定。

## 练习 {#exercises}

:::: exercise 手算集合运算 {#ex-4-1} ★
令$A = \{1, 2, 3, 4\}$、$B = \{3, 4, 5\}$与$C = \{1, 5\}$。

1. 计算 $A - B$、$B - A$、$A \cap B \cap C$、$C \times \{0, 1\}$ 和 $\pow(C)$，用 `value` 验证答案。
2. 以下哪些为真：$C \subseteq A \cup B$, $\emptyset \in \pow(C)$, $\{5\} \in \pow(C)$?

::: solution
1. $A - B = \{1, 2\}$, $B - A = \{5\}$, $A \cap B \cap C = \emptyset$,
   $C \times \{0, 1\} = \{(1, 0), (1, 1), (5, 0), (5, 1)\}$ 与 $\pow(C) = \{\emptyset, \{1\}, \{5\}, \{1, 5\}\}$。在 Isabelle 中：

```isabelle
value "{1, 2, 3, 4} - {3, 4, 5 :: nat}"
value "{3, 4, 5} - {1, 2, 3, 4 :: nat}"
value "{1, 2, 3, 4} ∩ {3, 4, 5} ∩ {1, 5 :: nat}"
value "{1, 5 :: nat} × {0, 1 :: nat}"
value "Pow {1, 5 :: nat}"
```

```output all
"{1, 2}"
  :: "nat set"

"{5}"
  :: "nat set"

"{}"
  :: "nat set"

"{(1, 0), (1, 1), (5, 0), (5, 1)}"
  :: "(nat × nat) set"

"{{5}, {}, {1}, {1, 5}}"
  :: "nat set set"
```

2. 三者皆真。$C \subseteq A \cup B = \{1, 2, 3, 4, 5\}$，且$\emptyset$与$\{5\}$为
   $C$的子集，因此它们是$\pow(C)$的元素。
:::
::::

:::: exercise 关系性质 {#ex-4-2} ★
第 4.2 节介绍了六个性质。下面 $\{1, 2, 3, 4\}$ 上的关系各具备哪些性质？对于每个不成立的性质，请给出一个见证，并用交互演示验证答案。

1. $R_1 = \{(1, 1),\allowbreak (2, 2),\allowbreak (3, 3),\allowbreak (4, 4),\allowbreak (1, 2),\allowbreak (2, 1)\}$
2. $R_2 = \{(1, 2), (2, 3), (3, 1)\}$
3. $R_3 = \{(1, 2), (1, 3), (1, 4)\}$

::: solution
1. $R_1$ 自反、对称且传递，所以是等价关系。等价类为 $\{1, 2\}$、$\{3\}$ 和 $\{4\}$。它不具备反自反性（有 $(1, 1)$）、反对称性（有 $(1, 2)$ 和 $(2, 1)$，但 $1 \neq 2$）和完全性（既没有 $(1, 3)$ 也没有 $(3, 1)$）。
2. $R_2$ 是一个环，具有反自反性和反对称性。它不具备自反性（没有 $(1, 1)$）、对称性（有 $(1, 2)$ 但没有 $(2, 1)$）、传递性（有 $(1, 2)$ 和 $(2, 3)$ 但没有 $(1, 3)$）和完全性（既没有 $(1, 4)$ 也没有 $(4, 1)$）。
3. $R_3$ 具有反自反性、反对称性和传递性。由于没有两步路径，传递性为真属于空真的情形。它不具备自反性（没有 $(1, 1)$）、对称性（有 $(1, 2)$ 但没有 $(2, 1)$）和完全性（既没有 $(2, 3)$ 也没有 $(3, 2)$）。它是一个严格序。
:::
::::

:::: exercise 一条集合定律的两种证法 {#ex-4-3} ★★
1. 把 $A - (B \cup C) = (A - B) \cap (A - C)$ 转化为命题逻辑公式，在纸上证明这条等式，再用 Isabelle 证明。
2. 有人声称 $(A \cup B) - C = A \cup (B - C)$。用第 4.1 节的方法找一个反例，再让 Nitpick 找一个，比较两者。

::: solution
1. $x \in A - (B \cup C)$ 可以写成 $p_A \land \lnot (p_B \lor p_C)$，利用德摩根定律可化为 $p_A \land \lnot p_B \land \lnot p_C$。右侧对应 $(p_A \land \lnot p_B) \land (p_A \land \lnot p_C)$，由 $p \land p \iff p$ 可化为同一公式。在 Isabelle 中，`∪` 和 `∩` 只用于集合，因此无需类型注解。

   ```isabelle
   lemma "A - (B ∪ C) = (A - B) ∩ (A - C)"
     by auto
   ```

2. $(p_A \lor p_B) \land \lnot p_C$ 与 $p_A \lor (p_B \land \lnot p_C)$ 的差异恰好对应于 $p_A$ 与
   $p_C$ 为真时，左侧为假且右侧为真。结合 $A = C = \{x\}$ 与 $B = \emptyset$，左侧为 $\emptyset$ 且右侧为 $\{x\}$。Nitpick：

   ```isabelle
   lemma "(A ∪ B) - C = A ∪ (B - C)"
     nitpick [card 'a = 1]
     oops
   ```

   ```output result
   Nitpicking formula...

   Nitpick found a counterexample for card 'a = 1:
     Free variables:
       A = {a⇩1}
       B = {}
       C = {a⇩1}
   ```

   这是相同的反例，其中 a₁ 对应 $x$。
:::
::::

:::: exercise 谁调用谁 {#ex-4-4} ★★
一个程序包含函数 main、parse、lex、eval 和 apply。main 调用 parse 和 eval，parse 调用 lex，eval 调用 apply，且 apply 调用 eval。

1. main 可以直接或间接调用哪些函数？
2. 如果函数能直接或间接调用自身，它就是递归的。用传递闭包表达这一条件，并找出递归函数。
3. 在 Isabelle 中验证两个答案。

::: solution
1. parse, lex, eval 和 apply：$\{\mathit{main}\}$ 在 $\mathit{calls}^+$ 下的像。
2. 当 $(f, f) \in \mathit{calls}^+$ 时，$f$ 是递归的。由于存在 eval、apply、eval 这样一个调用环，eval 和 apply 都是递归函数。main、parse 和 lex 则不是。
3. 通过调用图的定义：

```isabelle
definition calls :: "(string × string) set" where
  "calls = {(''main'', ''parse''), (''main'', ''eval''), (''parse'', ''lex''),
            (''eval'', ''apply''), (''apply'', ''eval'')}"

value "calls⇧+ `` {''main''}"
value "(''apply'', ''apply'') ∈ calls⇧+"
value "(''main'', ''main'') ∈ calls⇧+"
```

```output all
consts
  calls :: "(char list × char list) set"

"{''parse'', ''lex'', ''apply'', ''eval''}"
  :: "char list set"

"True"
  :: "bool"

"False"
  :: "bool"
```
:::
::::

:::: exercise 单射还是满射？ {#ex-4-5} ★★
判断每个函数是仅为单射、仅为满射、两者兼具还是两者皆非，并给出每个双射的逆函数。用 `value` 验证第四个答案。

1. $f : \N \to \N$, $f\,n = n + 3$
2. $g : \Z \to \Z$, $g\,n = -n$
3. $h : \N \to \N$, $h\,n = n \operatorname{div} 2$
4. $k : \{0, 1, 2, 3\} \to \{0, 1, 2, 3\}$, $k\,n = 3n \bmod 4$

::: solution
1. 单射而非满射：0、1 和 2 不是输出。
2. 双射，且为其自身的逆：$g\,(g\,n) = n$。
3. 满射，因为$m = h\,(2m)$；非单射，因为$h\,0 = h\,1 = 0$。
4. 双射：$k$ 将 0, 1, 2, 3 映射到 0, 3, 2, 1。它是自身的逆，因为 $9n \bmod 4 = n \bmod 4$。

```isabelle
value "bij_betw (λn::nat. 3 * n mod 4) {0, 1, 2, 3} {0, 1, 2, 3}"
```

```output
"True"
  :: "bool"
```
:::
::::

:::: exercise 组合等价关系 {#ex-4-6} ★★★
令$R$和$S$为$A$上的等价关系。

1. 证明 $R \cap S$ 是 $A$ 上的等价关系，在纸面上和 Isabelle 中。
2. 在 $\{1, 2, 3\}$ 上举例说明 $R \cup S$ 不一定是等价关系，并用 `value` 验证。
3. $A$ 上包含 $R \cup S$ 的最小等价关系是什么？

::: solution
1. 自反性：对于 $x \in A$，$(x, x)$ 在 $R$ 中且在 $S$ 中。对称性：如果 $(x, y)$ 在两者中，那么 $(y, x)$ 也在两者中，因为两者都是对称的。传递性：如果 $(x, y)$ 和 $(y, z)$ 都在两者中，那么 $(x, z)$ 也在两者中，因为两者都是传递的。在 Isabelle 中，`sym_Int` 和 `trans_Int` 是库中最后两步的版本：

   ```isabelle
   lemma "equiv A R ⟶ equiv A S ⟶ equiv A (R ∩ S)"
     by (auto simp: equiv_def refl_on_def sym_Int trans_Int)
   ```

2. 令 $R$ 将 1 和 2 双向关联，$S$ 将 2 和 3 双向关联，两者都包含所有形如 $(x, x)$ 的有序对。这样 $R \cup S$ 包含 $(1, 2)$ 和 $(2, 3)$，但不包含 $(1, 3)$。

   ```isabelle
   value "trans_on {1, 2, 3}
            ({(1::nat, 1), (2, 2), (3, 3), (1, 2), (2, 1)} ∪ {(1, 1), (2, 2), (3, 3), (2, 3), (3, 2)})"
   ```

   ```output
   "False"
     :: "bool"
   ```

3. 答案是 $(R \cup S)^+$。它包含 $R$，所以在 $A$ 上自反。把 $R \cup S$ 中的一条路径反过来，仍是 $R \cup S$ 中的路径，所以这个闭包是对称的。它还具有传递性。任何包含 $R \cup S$ 的等价关系都有传递性，因此包含所有由这些路径连接的有序对，也就是包含整个 $(R \cup S)^+$。
:::
::::

:::: exercise 无限比特序列 {#ex-4-7} ★★★
无限比特序列是从 $\N$ 到 $\{0, 1\}$ 的函数，在 HOL 中对应类型为 `nat ⇒ bool` 的函数。仿照康托尔的对角线论证，证明无论怎样列出这些序列 $f\,0, f\,1, f\,2, \dots$，都会漏掉某个序列。请给出一个被遗漏的序列，解释为什么它不在列表中，再用 Isabelle 证明它不在 `f` 的值域内。提示：两个函数在每个参数上的取值都一致时，二者相等。库中这条定理名为 `fun_eq_iff`。

::: solution
构造一个序列 $d$，使它的第 $n$ 位和 $f\,n$ 的第 $n$ 位相反，即 $d\,n = \lnot (f\,n\,n)$。若对某个 $m$ 有 $d = f\,m$，则两个函数在 $m$ 处的取值一致，即 $\lnot (f\,m\,m) = f\,m\,m$。这不可能。因此 $d$ 不在列表中，无限比特序列的集合不可数。这里用的还是图 4.4 中的思路。一个自然数集合和一个比特序列可以表示同一件事，第 $n$ 位为 1 当且仅当 $n$ 属于该集合。（类似的论证表明实数不可数。）

```isabelle
lemma "(λn. ¬ f n n) ∉ range (f :: nat ⇒ nat ⇒ bool)"
  by (auto simp: fun_eq_iff)
```

`fun_eq_iff` 将函数间的等式规约为关于所有参数的等式，`auto` 随后独立找到参数 $m$。
:::
::::

## 自测题 {#quiz}

```quiz
? 对于每个集合 $A$，哪个陈述成立？
- [ ] $\emptyset \in A$
- [x] $\emptyset \subseteq A$
- [ ] $A \subset A$
- [ ] $A \in \pow(\emptyset)$
> 因为 $x \in \emptyset$ 恒假，所以 $x \in \emptyset \imp x \in A$ 是空真的。这就说明空集是每个集合的子集。只有包含空集的集合才以它为元素。没有集合是自身的真子集。

? 哪个逻辑定律证明了$-(A \cap B) = -A \cup -B$？
- [ ] $\land$ 对 $\lor$ 的分配律
- [ ] 吸收律
- [ ] 双重否定
- [x] 德摩根定律 $\lnot (p \land q) \iff \lnot p \lor \lnot q$
> $x \in -(A \cap B)$ 等价于 $\lnot (x \in A \land x \in B)$，且德摩根定律将其转化为 $x \notin A \lor x \notin B$。

? 关系 $R$ 在 $\{1, 2, 3\}$ 上既对称又反对称。由此可得什么？
- [x] $R$ 中的每对元素都具有 $(x, x)$ 的形式
- [ ] $R$ 为空
- [ ] $R$ 是恒等关系
- [ ] $R$ 不具有传递性
> 若 $(x, y) \in R$，由对称性可得 $(y, x) \in R$，进而由反对称性可得 $x = y$。任何自环组成的集合都符合条件，空关系和恒等关系都是例子，因此不能断定 $R$ 一定是其中哪一个。

? $R$ 是一个等价关系，且类 $[x]$ 与 $[y]$ 拥有公共元素。你能得出什么结论？
- [ ] $x = y$
- [ ] 无法断定。等价类可以部分重叠
- [x] $[x] = [y]$
- [ ] $R$ 是一个偏序
> 两个类相等或不相交，因此共享一个元素使它们相等。$x$ 和 $y$ 不必相等，仅需等价。

? $T$ 是状态机的迁移关系，$s$ 是其初始状态。哪个集合恰好包含从 $s$ 可达的状态？
- [ ] $\{s\}$ 在 $T$ 下的像
- [x] $\{s\}$ 在 $T^*$ 下的像
- [ ] $\{s\}$ 在 $T^+$ 下的像
- [ ] $\{s\}$ 在 $T^{-1}$ 下的像
> 可达表示经过零步或多步可以到达，也就是 $T^*$。$T$ 只表示一步，而 $T^+$ 会漏掉 $s$ 本身，除非有环回到该点。

? 根据康托尔定理，对于从 $\N$ 到 $\pow(\N)$ 的函数 $f$，能得出什么结论？
- [ ] 它不能是单射
- [ ] 若其值域为无限集，则它是满射
- [ ] 它的值域是整个 $\pow(\N)$
- [x] 某些自然数集合不在其值域中
> 对角集 $\{n.\; n \notin f\,n\}$ 与每个 $f\,n$ 都不同。从 $\N$ 到 $\pow(\N)$ 的单射确实存在，例如 $n \mapsto \{n\}$。
```
