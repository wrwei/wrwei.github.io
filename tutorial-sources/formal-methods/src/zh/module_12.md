---
title: 验证函数式程序
part: 4
lead: 证明程序对每个满足前提的输入都符合规约。你将验证插入排序、二叉搜索树和用两个列表实现的队列，理解规约中每个条件的作用，并把验证过的函数导出为 Haskell 代码。
minutes: 230
needs: 模块 1–11，尤其是模块 8（函数）、模块 10（Isar）和模块 11（辅助引理）
goals:
  - 区分规约（程序必须做什么）和实现（程序怎样做），并陈述把两者联系起来的定理
  - 对照规约“有序，并且是输入的一个排列”验证插入排序，并找出证明所需的引理
  - 解释为什么规约的每一半都不可缺少，并用 Quickcheck 和 Nitpick 发现过弱的规约
  - 借助不变式和抽象函数验证二叉搜索树
  - 用数据精化证明由两个列表构成的队列是正确的，并指出哪里需要它的不变式
  - 把经过验证的函数导出为 Haskell 代码，并说明生成的代码能保证什么、不能保证什么
imports: Main "HOL-Library.Multiset"
---

## 验证一个程序意味着什么 {#verify}

模块 1 从学校软件的一条需求讲起：“打印成绩列表之前，先把它排好序。”我们把这句话写成了关于输入列表 xs 和输出列表 ys 的公式

$$
\mathit{sorted}(ys) \;\land\; \mathit{mset}(ys) = \mathit{mset}(xs),
$$

当时我们说过，可以证明某个排序程序对每个输入都满足这个公式。第二部分和第三部分为你准备好了工具：用 `fun` 定义的函数（模块 8）、自动化（模块 9）、结构化证明（模块 10），以及找出合适的归纳和所缺引理的技巧（模块 11）。本模块把它们结合起来，兑现这个承诺。

做验证时，先分清下面三样东西。

::: definition 实现、规约、正确性定理
**实现**（implementation）是完成实际工作的程序：在这里，就是一个用 `fun` 定义的函数。它说明**怎样**计算结果。

**规约**（specification）是每个可接受的结果都必须具有的性质。它说明结果必须是**什么**，而不说明怎样计算它。

**正确性定理**（correctness theorem）断言，对每个满足前提的输入，实现给出的结果都具有规约要求的性质。证明了这个定理，就说程序**通过了针对该规约的验证**。下文的排序程序只对输入的类型有要求。树和队列的正确性定理还用到了表示不变式。
:::

就排序而言，本模块中的实现是插入排序（insertion sort），即函数 `isort`。规约就是上面的公式。正确性定理把两者连接起来：

$$
\forall xs.\; \mathit{sorted}(\mathit{isort}\ xs) \land \mathit{mset}(\mathit{isort}\ xs) = \mathit{mset}(xs)
$$

::: figure id=fig-12-1
验证把两份互相独立的描述联系起来。规约说明一个列表排好序的副本是什么样的；实现说明插入排序怎样算出这样一个副本。正确性定理只需证明一次，就对每个列表都把两者联系了起来。
:::

为什么要为同一件事写两份描述？因为它们是写给不同的读者的。

- **规约是写给人看的。** 它应该简短，并且贴近本来想表达的意思，这样你读一读就能检查它说得对不对。这就是确认（模块 1）；规约讲到的计算细节越少，确认就越容易。
- **实现是写给计算机的。** 它应该运行得快、占用内存少，或者适合手头的数据结构。巧妙的实现很难靠阅读来检查。
- **证明把两者联系起来。** 在定理的假设成立、可信基可靠的前提下，有了经过检查的正确性定理，你就可以相信程序具有规约要求的行为，无须再人工核查算法。证明不能保证规约遗漏的性质。

一个规约也可对应多种实现。插入排序、归并排序和快速排序均满足同一排序规约；每种实现代入正确性陈述后，均需各自的证明。

本模块用两种方式写规约。第一种直接列出结果应具有的**性质**，例如用 `sorted` 和 `mset` 描述排序结果。第二种给出一个简单的**模型**，用数学集合或普通列表等表示数据及其操作，再用定理证明实际实现与这个简单模型的行为一致。第 12.5 节和第 12.6 节将介绍第二种方法。

::: keyidea
测试只检查选定的输入。正确性定理覆盖所有满足前提的输入，但只能保证规约写明的性质。第 12.4 节会展示，排序规约缺少任一条件会有什么后果。
:::

::: note
本模块中的正确性是**功能正确性**（functional correctness）：它关心的是程序算出什么结果。程序运行多长时间、占用多少内存是另外的性质，有它们自己的规约。这些性质也可以验证，但本模块不做；第 12.6 节会指出一个库理论，它为这里的一个程序做了这件事。
:::

## 插入排序及其规约 {#isort}

### 程序 {#isort-program}

插入排序就是许多人整理手中扑克牌的方法：一次拿起一张牌，把它插到已经排好的那些牌中合适的位置上。写成递归函数，就是：要给列表 x # xs 排序，先给尾部 xs 排序，再把 x 插到正确的位置上。把 x 插入一个有序的（sorted）列表时，沿着列表往后走，直到遇到一个不小于 x 的元素，然后把 x 放在它前面。

::: example 在纸上做插入排序
用 `ins x ys` 表示把 x 插入有序列表 ys，用 `isort` 表示排序。于是

$$
\begin{aligned}
\mathit{isort}\ [3, 1, 2]
&= \mathit{ins}\ 3\ (\mathit{ins}\ 1\ (\mathit{ins}\ 2\ [\,]))
 = \mathit{ins}\ 3\ (\mathit{ins}\ 1\ [2]) \\
&= \mathit{ins}\ 3\ [1, 2]
 = 1 \mathbin{\#} \mathit{ins}\ 3\ [2]
 = 1 \mathbin{\#} 2 \mathbin{\#} \mathit{ins}\ 3\ [\,]
 = [1, 2, 3].
\end{aligned}
$$

`ins 1 [2]` 立即把 1 放在最前面，因为 1 ≤ 2。`ins 3 [1, 2]` 会越过 1 和 2，因为它们都小于 3，最后到达列表的末尾。
:::

为本模块新建一个理论，例如 `Verify.thy`。它的开头除了 `Main` 之外，还导入了 Isabelle 的库 **HOL-Library** 中的一个理论：

```isabelle norun
theory Verify
  imports Main "HOL-Library.Multiset"
begin

end
```

本模块的 Isabelle 文本都写在 `begin` 和 `end` 之间。HOL-Library 是随 Isabelle 一起提供、但不属于 `Main` 的一组理论。`"HOL-Library.Multiset"` 指的是其中的理论 `Multiset`，它定义了多重集（multiset）和规约中用到的函数 `mset`。引号是必需的，因为名字里有连字符：没有引号，Isabelle 会把它读成三个导入项：`HOL`、`-` 和 `Library.Multiset`。（在这里，引号并不像在 `lemma` 中那样标记内层语法。）

打开带有这个导入项的理论时，Isabelle/jEdit 会先检查 `Multiset` 及其依赖的库理论，之后才检查你写的内容。这个过程可能需要几十秒甚至更久。可以在 **Theories**（理论）面板中查看进度。在轮到你的内容之前，**Output**（输出）面板不会显示它的检查结果。使用默认的预构建 HOL 镜像时，每次启动新的证明器会话都要重新检查这些额外的理论。自定义会话镜像则可以预先包含它们。

现在来看这两个函数：

```isabelle
fun ins :: "'a::linorder ⇒ 'a list ⇒ 'a list" where
  "ins x [] = [x]"
| "ins x (y # ys) = (if x ≤ y then x # y # ys else y # ins x ys)"
```

```output
consts
  ins :: "'a ⇒ 'a list ⇒ 'a list"

Found termination order: "(λp. length (snd p)) <*mlex*> {}"
```

```isabelle
fun isort :: "'a::linorder list ⇒ 'a list" where
  "isort [] = []"
| "isort (x # xs) = ins x (isort xs)"
```

```output
consts
  isort :: "'a list ⇒ 'a list"

Found termination order: "length <*mlex*> {}"
```

类型 `'a::linorder` 读作“类 `linorder` 中的任意类型 `'a`”。模块 8 介绍过类型类（type class）；`linorder` 是**线性有序**（linearly ordered）类型的类。这些类型的 `≤` 是自反的、传递的和反对称的，并且任意两个值都能比较：x ≤ y 或 y ≤ x；也就是说，`≤` 是一个全序（模块 4）。自然数和整数都是线性有序的，所以 `isort` 既能给自然数列表排序，也能给整数列表排序。Isabelle 的回答打印类型时没有写出类，这是它的默认做法；模块 8 演示过怎样显示类型类约束（sort）。之所以取名 `ins` 和 `isort`，是为了不与库中自带的插入排序 `insort` 和 `sort` 冲突。

开始证明之前，先测试程序。

```isabelle
value "isort [3, 1, 4, 1, 5, 9, 2, 6 :: int]"
```

```output
"[1, 1, 2, 3, 4, 5, 6, 9]"
  :: "int list"
```

::: trouble
如果去掉 `::linorder`，Isabelle 就不知道类型 `'a` 上有 `≤`：

```isabelle fails
fun ins_any :: "'a ⇒ 'a list ⇒ 'a list" where
  "ins_any x [] = [x]"
| "ins_any x (y # ys) = (if x ≤ y then x # y # ys else y # ins_any x ys)"
```

```output
*** Type unification failed: Variable 'a::type not of sort ord
***
*** Type error in application: incompatible operand type
***
*** Operator:  (≤) :: ??'a ⇒ ??'a ⇒ bool
*** Operand:   x :: 'a
***
```

不加限制的 `'a` 可以代表任何类型，包括没有 `≤` 的类型。在 Isabelle 中，它的类型类约束是 `type`，所有类型都满足这个约束。消息开头的“Type unification failed”意思是类型合一失败。接下来的消息说，这个变量不满足 `ord` 约束。`ord` 是带有 `≤` 和 `<` 运算的类型所构成的类。`::` 后面的**类型类约束**（模块 8）把 `'a` 限制为具有这些运算的类型。写成 `'a::ord` 就足以让这个定义通过类型检查，但下面的证明需要线性序的定律，所以要用 `linorder`。
:::

### 规约 {#isort-spec}

这个规约分为两半，两半都由库函数构成。

**有序。** 库中的 `sorted` 说的是：列表中的每个元素都不大于它后面的每个元素。库是通过一个更一般的函数 `sorted_wrt` 来定义 `sorted` 的，所以它的等式不叫 `sorted.simps`，而是引理 `sorted_simps`：

```isabelle
thm sorted_simps
```

```output
  sorted [] = True
  sorted (?x # ?ys) = ((∀y∈set ?ys. ?x ≤ y) ∧ sorted ?ys)
```

问号标出的是图式变量（schematic variable，模块 7）：这些等式对每个 x 和 ys 都成立。把第二个等式读出来：“x # ys 是有序的，当且仅当 x 不大于 ys 中的每个 y，并且 ys 是有序的”。`set ys` 是 ys 的元素组成的集合，`∀y∈set ys. P y` 读作“对 ys 中的每个 y，P y 成立”。在两个列表上试一试：

```isabelle
value "sorted [1, 2, 2, 5 :: nat]"
value "sorted [1, 3, 2 :: nat]"
```

```output all
"True"
  :: "bool"

"False"
  :: "bool"
```

**是一个排列。** 正如模块 1 已经注意到的，光是有序还不够：空列表也是有序的。结果还必须与输入含有相同的元素，并且每个元素出现的次数也相同。集合无法表达“次数相同”，所以规约使用多重集。

::: definition 多重集与排列
**多重集**也叫**袋**（bag），它是这样一种汇集：元素的顺序无关紧要，但每个元素有几个副本是要紧的。`mset xs` 的类型是 `'a multiset`，它是列表 xs 的元素组成的多重集；`count M x` 是 x 在 M 中的副本个数。如果列表 ys 与 xs 含有相同的元素，并且每个元素出现的次数也相同，即 `mset ys = mset xs`，就说 ys 是 xs 的一个**排列**（permutation）。
:::

```isabelle
value "mset [2, 1, 2 :: nat] = mset [1, 2, 2]"
value "mset [1, 2 :: nat] = mset [1, 2, 2]"
value "count (mset [2, 1, 2 :: nat]) 2"
```

```output all
"True"
  :: "bool"

"False"
  :: "bool"

"2"
  :: "nat"
```

`[2, 1, 2]` 和 `[1, 2, 2]` 互为排列；`[1, 2]` 则少了一个 2。在证明中，你会通过定义 `mset` 的两个等式与多重集打交道：

```isabelle
thm mset.simps
```

```output
  mset [] = {#}
  mset (?a # ?x) = add_mset ?a (mset ?x)
```

第二个等式读作“a # x 的多重集，就是 x 的多重集再加上一个 a 的副本”。`{#}` 是空多重集，`add_mset a M` 是 M 再加上一个 a 的副本。所以 `mset [3, 1] = add_mset 3 (add_mset 1 {#})`，Isabelle 也把它写成 `{#3, 1#}`。不过，当 `value` 计算出一个多重集时，它会把结果显示成某个列表的 `mset`：

```isabelle
value "mset [3, 1 :: nat]"
```

```output
"mset [3, 1]"
  :: "nat multiset"
```

为了用多重集进行计算，Isabelle 用一个由元素组成的列表来表示每个多重集，而 `value` 打印的正是这种表示。第 12.6 节还会回到这一点。

::: definition 排序规约
如果对每个列表 xs，都有 `sorted (f xs)` 和 `mset (f xs) = mset xs`，也就是说，结果是有序的，并且是输入的一个排列，就说函数 `f :: 'a::linorder list ⇒ 'a list` **满足排序规约**。
:::

在花时间做证明之前，先测试这个断言。Quickcheck（模块 9）会尝试反驳它：

```isabelle
lemma "sorted (isort xs) ∧ mset (isort xs) = mset xs"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found no counterexample.
```

在给定的列表长度和元素取值范围内，Quickcheck 没找到反例。缺陷可能只在更长的列表或其他未测试的取值下出现。默认设置下，Isabelle/jEdit 还会对新目标尝试 Auto Quickcheck，找到反例时会用蓝色的 **i** 标记相应行（模块 1）。下面来证明这个断言。

## 证明插入排序的正确性 {#isort-proof}

正确性定理是一个合取式，所以分别证明它的两半，最后再把它们合起来。两半都遵循同一个计划，也就是模块 11 教过的那个：先尝试最直接的归纳，读一读自动化工具卡住的那个目标，再找出缺少的引理。

### 有序：最直接的尝试 {#sorted-attempt}

`isort` 是通过在列表上递归来定义的，所以试试对列表做归纳：

```isabelle fails
lemma "sorted (isort xs)"
  by (induction xs) auto
```

```output
*** Failed to finish proof⌂:
*** goal (1 subgoal):
***  1. ⋀a xs. sorted (isort xs) ⟹ sorted (ins a (isort xs))
```

基础情形已经解决。看看归纳步骤中剩下的目标。前提是归纳假设 `sorted (isort xs)`，结论是 `sorted (ins a (isort xs))`，其中 a 是 Isabelle 给列表头部取的名字。这一步需要一个事实：**把元素插入有序列表，结果仍然有序**。这个事实只涉及 `ins`，`isort` 的作用只是提供一个有序列表。按照模块 11 的方法，把具体列表 `isort xs` 换成一个变量，将这个事实单独写成引理。

$$
\mathit{sorted}\ xs \Longrightarrow \mathit{sorted}\ (\mathit{ins}\ x\ xs)
$$

### 关于 ins 的引理 {#ins-lemmas}

在纸上，可以对 xs 做归纳来证明这个引理。若列表为空，`ins x [] = [x]` 显然有序。若列表为 y # ys，则考察 `ins` 的两个分支。

- 若 x ≤ y，结果是 x # y # ys。已知 y # ys 有序，所以 y 不大于 ys 中的任何元素。由传递性，x 也不大于其中的任何元素。因此整个结果有序。
- 否则 y < x，结果是 y # ins x ys。因为 ys 有序，由归纳假设可知尾部 `ins x ys` 有序。还需说明 y 不大于尾部的任何元素。尾部的元素来自哪里？除了 x，就是 ys 中的元素。已知 y < x，而 y # ys 有序又保证 y 不大于 ys 中的每个元素。

第二个分支使用了一个在纸面上显而易见却容易被忽略的事实：`ins x ys` 的元素是 x 和 ys 的元素。Isabelle 不会忽略这一点。启动引理证明并查看 `auto` 留下的目标：

```isabelle
lemma "sorted xs ⟹ sorted (ins x xs)"
  apply (induction xs)
  apply auto
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀a xs xa.
       ⟦sorted (ins x xs); ∀x∈set xs. a ≤ x; sorted xs; ¬ x ≤ a;
        xa ∈ set (ins x xs)⟧
       ⟹ a ≤ xa
```

```isabelle
  oops
```

还剩一个目标，来自 ¬ x ≤ a 这个分支。必须证明头部 a 不大于 `ins x xs` 中的任一元素 xa。（`∀x∈set xs. a ≤ x` 中的约束变元 x 与要插入的 x 不同，Isabelle 只是重复使用了这个名字。）`auto` 知道 a 不大于 xs 中的任何元素，也知道 ¬ x ≤ a，却不知道 `ins x xs` 有哪些元素。缺的正是手写证明中不假思索就用到的那个事实。把它写成引理，用简单的归纳就能证明。

```isabelle
lemma set_ins: "set (ins x xs) = insert x (set xs)"
  by (induction xs) auto
```

`insert x A` 是向集合 A 添加 x 后的集合，`{x} ∪ A`。利用 `set_ins` 可得，排序性引理成立。以下是逐一对应手写证明各个情形的 Isar 形式：

```isabelle
lemma sorted_ins: "sorted xs ⟹ sorted (ins x xs)"
proof (induction xs)
  case Nil
  show ?case by simp
next
  case (Cons y ys)
  show ?case
  proof (cases "x ≤ y")
    case True
    with Cons.prems show ?thesis by auto
  next
    case False
    with Cons show ?thesis by (auto simp: set_ins)
  qed
qed
```

在 x ≤ y 的情况下，前提 `Cons.prems`（即 y # ys 已排序）是 `auto` 所需的全部信息。在另一种情况下，它还需要归纳假设（通过整个 `Cons` 传递）以及新引理。一旦你了解每个步骤需要哪些事实，整个归纳证明也可以写在一行中；Isar 版本向读者展示了每个事实的使用位置。

```isabelle
lemma "sorted xs ⟹ sorted (ins x xs)"
  by (induction xs) (auto simp: set_ins)
```

现在回到最初的归纳证明，把引理交给 `auto`，就能证明定理的前半部分。

```isabelle
lemma sorted_isort: "sorted (isort xs)"
  by (induction xs) (auto simp: sorted_ins)
```

### 一个排列 {#perm-proof}

后半部分同理。先尝试最直接的归纳，再看归纳步骤留下了什么目标。

```isabelle
lemma "mset (isort xs) = mset xs"
  apply (induction xs)
  apply auto
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀a xs.
       mset (isort xs) = mset xs ⟹
       mset (ins a (isort xs)) = add_mset a (mset xs)
```

```isabelle
  oops
```

这一步需要知道 `ins a (isort xs)` 的多重集。利用归纳假设 `mset (isort xs) = mset xs`，只要知道插入 x 会给多重集增加一个 x，就能得出目标。和前面一样，把 `isort xs` 推广为任意列表：

```isabelle
lemma mset_ins: "mset (ins x xs) = add_mset x (mset xs)"
  by (induction xs) auto

lemma mset_isort: "mset (isort xs) = mset xs"
  by (induction xs) (auto simp: mset_ins)
```

注意，`mset_ins` 对任何列表都成立，无论列表是否有序。`ins` 无论在哪个位置停下，都不会丢失或重复原有元素。

### 正确性定理 {#isort-theorem}

把两部分合起来就得到正确性定理。不显式指定方法时，`proof` 会应用 `∧` 的标准引入规则（模块 10），为两个合取项各留下一个目标。

```isabelle
theorem isort_correct: "sorted (isort xs) ∧ mset (isort xs) = mset xs"
proof
  show "sorted (isort xs)" by (rule sorted_isort)
next
  show "mset (isort xs) = mset xs" by (rule mset_isort)
qed
```

`theorem` 和 `corollary`（模块 11）、`proposition` 一样，含义都与 `lemma` 相同。选用 `theorem` 是为了标明这是一项主要结果。至此，插入排序的验证完成了。对于元素类型具有线性序的任意列表，`isort` 都返回输入列表的一个有序排列。

::: keyidea
寻找程序证明时从上往下，写出证明时从下往上。先从定理出发，尝试归纳，再看自动化方法停在哪个目标上。这个目标常常能提示你还缺哪条关于辅助函数的引理。有时要先把其中一个具体的项换成变量。写成完整的理论时，先列出引理（`set_ins`、`sorted_ins`、`mset_ins`），最后再写定理。
:::

::: tip
当目标涉及库函数时，例如求两个列表拼接后的 `mset`，所需的引理可能已经在库中。自己动手证明之前，先用 `find_theorems`（模块 9）查一查。对于自己定义的 `ins` 这样的函数，则要自己陈述引理。
:::

## 为什么规约需要两半 {#halves}

验证能提供的保证受规约限制，因此审查规约也要像审查程序一样仔细。排序规约只保留一半够不够？下面两个故意写错的“排序”函数可以回答这个问题。

```isabelle
definition sort_drop :: "'a::linorder list ⇒ 'a list" where
  "sort_drop xs = []"

definition sort_keep :: "'a::linorder list ⇒ 'a list" where
  "sort_keep xs = xs"
```

`sort_drop` 丢弃整个列表，`sort_keep` 原样返回输入。两者都不能正确排序。但 `sort_drop` 满足规约的第一个条件，因为空列表有序。

```isabelle
lemma "sorted (sort_drop xs)"
  by (simp add: sort_drop_def)
```

其失败仅在后半部分显现，且 Quickcheck 能立即找到它：

```isabelle
lemma "mset (sort_drop xs) = mset xs"
  quickcheck
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  xs = [a⇩1]
Evaluated terms:
  mset (sort_drop xs) = mset []
  mset xs = mset [a⇩1]
```

反例是只含一个元素 a₁ 的列表。对于元素类型尚未确定的断言，Quickcheck 会用一些小的有限类型做测试，把其中的值称为 a₁、a₂、a₃ 等。求值结果显示了等式两边的多重集，和 `value` 一样，都写成某个列表的 `mset`。左边是空多重集，右边有一个 a₁。Nitpick（模块 9）也找到了反例。它同时尝试不同大小的元素类型，因此每次运行最先报告的反例可能不同。用 `card 'a = 2` 可以把类型 `'a` 的大小固定为二。

```isabelle
  nitpick [card 'a = 2]
```

```output result
Nitpicking formula...

Nitpick found a counterexample for card 'a = 2:
  Free variable:
    xs = [a⇩1]
```

```isabelle
  oops
```

`sort_keep` 恰好相反。每个列表都是自身的排列，所以它满足第二个条件。

```isabelle
lemma "mset (sort_keep xs) = mset xs"
  by (simp add: sort_keep_def)
```

它不满足第一个条件。

```isabelle
lemma "sorted (sort_keep xs)"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  xs = [a⇩2, a⇩1]
```

Quickcheck 的小类型按其值的索引排序，a₁ < a₂ < a₃，因此列表 `[a₂, a₁]` 顺序错误，`sort_keep` 将其原样返回。

两个条件各自排除一类错误。“有序”排除结果次序不对的程序，“是输入的一个排列”排除丢失、添加或重复元素的程序。合在一起，才完整地定义了排序。

这两个条件真的够了吗？错误的程序有没有可能同时满足它们？对于每个输入，既有序又是该输入的排列的列表恰好只有一个。Isabelle 的库已经为自带的排序函数 `sort` 证明了下面的性质。

```isabelle
thm properties_for_sort
```

```output
⟦mset ?ys = mset ?xs; sorted ?ys⟧ ⟹ sort ?xs = ?ys
```

这条引理说，若 ys 是 xs 的排列且 ys 有序，那么 ys 就是 `sort xs`。因此，满足规约的每个函数都算出与 `sort` 相同的结果。练习 12.7 将用它证明 `isort xs = sort xs`。这份规约为每个输入唯一确定了结果。

::: pitfall
一种常见的错误是把多重集换成集合，使规约弱化为 `sorted ys ∧ set ys = set xs`。一个排序后还去掉重复项的函数也能满足它，例如把 `[2, 1, 2]` 变成 `[1, 2]`。如果两名学生得分相同，这样就丢掉了一人的成绩。练习 12.8 会构造这样的函数，再用 Quickcheck 揭示问题。
:::

::: note
规约并非总要唯一确定结果。若有多个符合要求的结果，允许实现任选其一很有用。例如，“返回列表中的某个元素”或“返回一条最短路径”。此时定理只保证结果满足规约，调用者不能依赖程序恰好选中哪一个。
:::

## 二叉搜索树 {#bst}

排序把一个输入映射到一个输出。许多程序还要维护数据结构并提供操作，例如插入一个键或查询某个键是否存在。判断数据结构是否正确，要看这些操作对它所表示的数据是否产生预期的效果。**二叉搜索树**（binary search tree）就是一个典型例子。

为了在排序的电话簿中查找名称，你不会从第一页开始阅读：你在中间打开它，查看名称是在之前还是之后，并在剩余的半部分中重复。二叉搜索树存储键，使得每次搜索都可以这样工作。每个结点包含一个键；其左子树中的键较小，右子树中的键较大。为了查找一个键，将其与根结点的键进行比较，然后向左或向右移动。搜索遵循从根结点出发的单一路径，并检查最多与树高度一样多的键。具有 n 个键的平衡良好的树的高度与 log₂(n + 1) 成正比。下面实现的树未保持平衡，因此其高度可能为 n。

### 树及其所表示的集合 {#bst-trees}

这里沿用模块 11 的树：树要么是空叶 `Lf`，不持有任何内容，要么是具有左子树 l、键 x 和右子树 r 的结点 `Nd l x r`。此模块的理论需要其自身的数据类型副本：

```isabelle
datatype 'a btree = Lf | Nd "'a btree" 'a "'a btree"
```

搜索树表示所有结点的键组成的集合。使用者关心的是这个集合。树的形状和键的位置属于实现细节。用下面的函数给出树所表示的集合。

```isabelle
fun set_of :: "'a btree ⇒ 'a set" where
  "set_of Lf = {}"
| "set_of (Nd l x r) = set_of l ∪ {x} ∪ set_of r"
```

`set_of` 是搜索树的 **抽象函数**：它将每棵表示具体数据的树映射到其表示的集合，即抽象值。第 12.6 节使该思想一般化。

::: note
`datatype` 命令会自动定义这样的函数，名称为 `set_btree`。它还定义 `map_btree` 等函数，完整列表见 Isabelle 的数据类型手册 `datatypes.pdf`。下面等式中的变元名由 Isabelle 生成，等式与 `set_of` 表达同一个函数：

```isabelle
thm btree.set
```

```output
  set_btree Lf = {}
  set_btree (Nd ?x21.0 ?x22.0 ?x23.0) =
  set_btree ?x21.0 ∪ {?x22.0} ∪ set_btree ?x23.0
```

`?x21.0` 具有名称 `x21` 和索引 0。点分隔索引与以数字结尾的名称；若无该点，`?x21` 将表示名称为 `x` 且索引为 21（模块 9）。此模块定义其自身的函数，使得抽象函数在理论中可见。
:::

### 搜索与插入 {#bst-ops}

搜索将键与结点的键进行比较，然后向左、向右或停止：

```isabelle
fun isin :: "'a::linorder ⇒ 'a btree ⇒ bool" where
  "isin x Lf = False"
| "isin x (Nd l y r) =
     (if x < y then isin x l else if y < x then isin x r else True)"
```

插入时沿着同样的路径搜索。若找到键，树保持不变；若到达叶结点，则键不存在，该叶结点变为新结点：

```isabelle
fun tinsert :: "'a::linorder ⇒ 'a btree ⇒ 'a btree" where
  "tinsert x Lf = Nd Lf x Lf"
| "tinsert x (Nd l y r) =
     (if x < y then Nd (tinsert x l) y r
      else if y < x then Nd l y (tinsert x r)
      else Nd l y r)"
```

用下面这棵含有六个键的树试试这两个操作。图 12.2 画出了这棵树。

```isabelle
definition t0 :: "int btree" where
  "t0 = Nd (Nd (Nd Lf 1 Lf) 2 (Nd Lf 4 Lf)) 5 (Nd Lf 8 (Nd Lf 9 Lf))"

value "set_of t0"
value "isin 4 t0"
value "isin 7 t0"
```

```output all
consts
  t0 :: "int btree"

"{5, 2, 1, 4, 8, 9}"
  :: "int set"

"True"
  :: "bool"

"False"
  :: "bool"
```

集合没有顺序：Isabelle 按生成代码收集键的顺序打印键，`{5, 2, 1, 4, 8, 9}` 与 `{1, 2, 4, 5, 8, 9}` 是同一集合。查找 4 在 5 处向左、在 2 处向右，并找到 4。查找 7 在 5 处向右、在 8 处向左，到达叶结点：7 不存在。插入 6 遵循与查找 7 相同的路径，并在该查找结束处放置新结点：

```isabelle
value "tinsert 6 t0"
```

```output
"Nd (Nd (Nd Lf 1 Lf) 2 (Nd Lf 4 Lf)) 5 (Nd (Nd Lf 6 Lf) 8 (Nd Lf 9 Lf))"
  :: "int btree"
```

::: figure id=fig-12-2
搜索树 `t0` 在 `tinsert 6` 之前和之后的状态。插入操作遵循搜索路径（在 5 处向右，在 8 处向左），并将搜索终止处的叶子结点替换为新结点。在每个结点处，左子树中的键小于该结点的键，而右子树中的键大于该结点的键：即不变式 `bst`。
:::

### 不变式 {#bst-invariant}

搜索只有在键位于正确位置时才有效。这棵树里的 6 位于 5 的左子树，但左子树中只应有更小的键：

```isabelle
value "isin 6 (Nd (Nd Lf 1 (Nd Lf 6 Lf)) 5 (Lf :: int btree))"
```

```output
"False"
  :: "bool"
```

树中有键 6，但搜索在 5 处向右走，只找到了一个空叶。问题出在输入上。函数依赖于一个关于树的假设，而这棵树不满足它。这个假设就是树的不变式。

::: definition 数据结构的不变式
数据结构的**不变式**是其操作构建的每个值都具有的性质，且操作可依赖该性质。操作必须**保持**它：若输入满足不变式，则输出也满足。
:::

对于搜索树，其性质（不变式）为：在每个结点处，左子树的所有键均小于该结点的键，且右子树的所有键均大于该结点的键：

```isabelle
fun bst :: "'a::linorder btree ⇒ bool" where
  "bst Lf = True"
| "bst (Nd l x r) =
     (bst l ∧ bst r ∧ (∀y ∈ set_of l. y < x) ∧ (∀y ∈ set_of r. x < y))"
```

`∀y ∈ set_of l. y < x` 读作“l 的每个键 y 都小于 x”。用上面两棵树检验这个条件：

```isabelle
value "bst t0"
value "bst (Nd (Nd Lf 1 (Nd Lf 6 Lf)) 5 (Lf :: int btree))"
```

```output all
"True"
  :: "bool"

"False"
  :: "bool"
```

搜索树的规约现在包含三个部分，第 12.6 节表明它们是通用模式的一个实例：

1. 插入操作保持不变式：`bst t ⟹ bst (tinsert x t)`。
2. 向树中插入键，等价于向树所表示的集合中加入该键：`set_of (tinsert x t) = insert x (set_of t)`。
3. 搜索正确性：`bst t ⟹ isin x t = (x ∈ set_of t)`。

第二、第三部分说明，`tinsert` 与 `isin` 对树的作用分别对应 `insert` 与 `∈` 对树所表示集合的作用。第三部分只对满足不变式的树成立。前面将 6 放错位置的树就是反例。

空树 `Lf` 也必须满足不变式并代表空集；两者均源于定义；第 12.6 节在一般模式中明确包含了初始化。

### 一个错误的不变式 {#bst-wrong}

不变式必须正确表述，而这很容易出错。一个诱人的简化方案仅将每个结点与其两个子结点进行比较：左子结点的键必须较小，右子结点的键必须较大。这种表述更简洁且检查更快：

```isabelle
fun bst_local :: "'a::linorder btree ⇒ bool" where
  "bst_local Lf = True"
| "bst_local (Nd l x r) =
     (bst_local l ∧ bst_local r ∧
      (case l of Lf ⇒ True | Nd _ y _ ⇒ y < x) ∧
      (case r of Lf ⇒ True | Nd _ y _ ⇒ x < y))"
```

模式 `Nd _ y _` 能匹配任意结点，只给它的键命名。`_` 表示不关心的部分。树只满足这个较弱的不变式时，搜索仍然正确吗？先用 Quickcheck 检验，再决定是否着手证明。

```isabelle
lemma "bst_local t ⟹ isin x t = (x ∈ set_of t)"
  quickcheck
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  t = Nd Lf a⇩2 (Nd (Nd Lf a⇩1 Lf) a⇩3 Lf)
  x = a⇩1
Evaluated terms:
  isin x t = False
  x ∈ set_of t = True
```

```isabelle
  oops
```

画出这棵树。其根结点持有 a₂ 且左子树为空。右子结点持有 a₃，该结点的左子结点持有 a₁。每个结点与其子结点保持有序关系：a₃ 大于 a₂，且 a₁ 小于 a₃。因此 `bst_local` 成立。但 a₁ 小于 a₂ 且位于 a₂ 的右子树中。对 a₁ 的搜索将其与 a₂ 比较，向左查找并找到叶结点：`isin` 返回 False，尽管 a₁ 存在于树中。求值后的项精确地展示了这一点。

::: pitfall
关于递归结构的不变式通常必须涉及整棵子树，而不仅仅是邻居。如果某性质仅在邻居之间成立，请在基于此构建证明之前，使用 Quickcheck 或 Nitpick 检查它是否蕴含操作所需的内容。
:::

### 证明搜索树正确 {#bst-proofs}

先证明规约的第一部分，即插入操作保持不变式。尝试最直接的归纳。

```isabelle
lemma "bst t ⟹ bst (tinsert x t)"
  apply (induction t)
  apply auto
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⋀t1 x2 t2 xa.
       ⟦bst (tinsert x t1); bst (tinsert x t2); bst t1; bst t2;
        ∀y∈set_of t1. y < x2; ∀x∈set_of t2. x2 < x; x2 < x; ¬ x < x2;
        xa ∈ set_of (tinsert x t2)⟧
       ⟹ x2 < xa
 2. ⋀t1 x2 t2 y.
       ⟦bst (tinsert x t1); bst (tinsert x t2); bst t1; bst t2;
        ∀y∈set_of t1. y < x2; ∀x∈set_of t2. x2 < x; ¬ x2 < x; x < x2;
        y ∈ set_of (tinsert x t1)⟧
       ⟹ y < x2
```

```isabelle
  oops
```

剩下两个目标，分别对应 `tinsert` 向左和向右递归的情形。看第一个目标。这次插入向右走（x2 < x，其中 x2 是当前结点的键），需要证明 x2 小于 `tinsert x t2` 中的每个键 xa。前提已知 x2 小于 t2 的每个键，也小于 x。只要 `auto` 知道 `tinsert x t2` 的键就是 t2 的键再加上 x，这些前提就足够了。缺的正是规约的第二部分。先证明它，再把它交给 `auto`。

```isabelle
lemma set_of_tinsert: "set_of (tinsert x t) = insert x (set_of t)"
  by (induction t) auto

lemma bst_tinsert: "bst t ⟹ bst (tinsert x t)"
  by (induction t) (auto simp: set_of_tinsert)
```

引理 `set_of_tinsert` 是规约的第二部分。它扮演了 `set_ins` 在插入排序中所起的作用：不变式讨论子树中的键，因此保持该不变式需要知道插入添加了哪些键。

第三部分是搜索的正确性，无须新的引理。试试直接归纳。

```isabelle
lemma isin_set_of: "bst t ⟹ isin x t = (x ∈ set_of t)"
  by (induction t) auto
```

这次证明立即成功。值得在纸上再看一遍推理过程，弄清楚它在哪里用到了不变式。取一棵满足不变式的树 Nd l y r，将 x 与 y 比较。分三种情形。

- **x < y.** 搜索在 l 中继续，根据归纳假设，它回答 x ∈ set_of l 是否成立。
  这个结果是正确的，因为 x 既不可能等于 y，也不可能出现在 r 中。r 中的键都大于 y。
- **x = y.** 搜索停止并返回 True，这是正确的。
- **y < x.** 第一种情况的镜像。

在 x < y 和 y < x 两种情形中，都要用两次不变式。一是为了使用归纳假设，要知道接下来搜索的子树也是搜索树。二是要排除另一棵子树。`bst` 的定义是化简规则，所以 `auto` 自己就能完成这两步。

## 数据精化 {#refinement}

验证搜索树时，我们用集合来写规约，再通过抽象函数证明树操作与集合操作相符。这种方法叫作**数据精化**（data refinement），几乎适用于所有数据结构。

### 模式 {#refine-pattern}

::: definition 数据精化
本模块讨论的精化使用确定性操作和抽象函数。**抽象模型**是一种配有含义明确的操作的简单数学类型，例如集合及其操作 `{}`、`insert` 和 `∈`。**具体数据结构**用自己的类型和操作实现这个模型，设计时通常要考虑效率。两者通过一个**抽象函数** α 和一个关于具体值的**不变式** I 联系起来。α 把每个具体值映到它所表示的抽象值。满足以下条件时，就说具体结构**精化**了抽象模型。

1. 具体结构的空值表示抽象模型的空值，且满足 I。
2. 在操作的前提成立时，每个具体操作都保持 I。
3. 对满足 I 和操作前提的值，先做具体操作再应用 α，与先应用 α 再做抽象操作的结果相同。每个具体查询也要与对应的抽象查询给出相同的答案。

:::

条件 3 常画成图 12.3 那样的方形。从左上角出发，先向右再向下，或先向下再向右，到达的结果相同。这样的图叫作**交换方块**（commuting square）。

对于搜索树，其组成部分为：

| | 抽象模型 | 具体结构 |
|---|---|---|
| 值 | `'a set` | `'a btree` 满足 `bst` |
| 空 | `{}` | `Lf` |
| 插入 | `insert x A` | `tinsert x t` |
| 成员 | `x ∈ A` | `isin x t` |
| 连接 | | α = `set_of`, I = `bst` |

`set_of Lf = {}` 和 `bst Lf` 由定义成立，`bst_tinsert` 是条件 2，`set_of_tinsert` 和 `isin_set_of` 是条件 3。

这样做的好处在使用数据结构时就显现出来了。要推理一个使用搜索树的程序，可以直接用熟悉的集合来推理。下面只用三个引理就能证明树的一个性质，无须查看树的内部结构。

```isabelle
lemma "bst t ⟹ isin y (tinsert x t) = (y = x ∨ isin y t)"
  by (simp add: bst_tinsert isin_set_of set_of_tinsert)
```

化简器把两边都改写成关于 `set_of t` 的表达式，剩下的就是一条集合恒等式。证明无须展开 `isin` 或 `tinsert`。即使把树换成平衡树，只要同样的三个引理仍成立，证明就无须改动。

### 由两个列表构成的队列 {#queue}

**队列**（queue）如同排队等候的队伍。元素从队尾加入，从队首离开，先进先出。抽象模型是一个列表，列表的头部对应队首。入队用 `xs @ [x]`，出队用 `tl xs`，即去掉第一个元素后剩下的列表。队首元素是列表的头部 `hd xs`。在 Isabelle 中，`tl [] = []`，而 `hd []` 的值未指定（模块 8）。

直接用列表实现队列效率不高。`xs @ [x]` 要复制整个列表，所以对有 n 个元素的队列，入队一次需要 n 步。经典的函数式实现使用两个列表。**前列表**（front）按顺序存放靠近队首的元素，**后列表**（back）按逆序存放靠近队尾的元素。入队只需一步，把新元素放到后列表的头部。出队时取走前列表的头部。当前列表变空时，将后列表反转，作为新的前列表。

```isabelle
datatype 'a queue = Queue "'a list" "'a list"
```

值 `Queue f b` 具有前列表 f 和后列表 b。其表示的队列是前列表后接后列表的反转。即抽象函数：

```isabelle
fun list_of :: "'a queue ⇒ 'a list" where
  "list_of (Queue f b) = f @ rev b"
```

```isabelle
value "list_of (Queue [1, 2] [4, 3 :: nat])"
```

```output
"[1, 2, 3, 4]"
  :: "nat list"
```

现在考虑操作。`refill` 在前端列表为空时将后端列表移至前端；`enq`（入队）在末尾添加元素，`deq`（出队）移除前端元素，`first` 返回该元素。

```isabelle
definition qempty :: "'a queue" where
  "qempty = Queue [] []"

fun refill :: "'a queue ⇒ 'a queue" where
  "refill (Queue [] b) = Queue (rev b) []"
| "refill q = q"

fun enq :: "'a ⇒ 'a queue ⇒ 'a queue" where
  "enq x (Queue f b) = refill (Queue f (x # b))"

fun deq :: "'a queue ⇒ 'a queue" where
  "deq (Queue [] b) = Queue [] b"
| "deq (Queue (x # f) b) = refill (Queue f b)"

fun first :: "'a queue ⇒ 'a" where
  "first (Queue f b) = hd f"
```

`refill` 的第二个等式只在第一个等式不适用时生效，即前列表非空时（模块 8 解释了 `fun` 如何处理重叠模式）。试试下面的操作。

```isabelle
value "enq 5 (Queue [1, 2] [4, 3 :: nat])"
value "deq (Queue [1] [4, 3, 2 :: nat])"
```

```output all
"Queue [1, 2] [5, 4, 3]"
  :: "nat queue"

"Queue [2, 3, 4] []"
  :: "nat queue"
```

入队时，5 被放在后列表的头部。移除 1 后前列表为空，所以 `refill` 将后列表 `[4, 3, 2]` 反转成 `[2, 3, 4]`，作为新的前列表。从 `qempty` 出发，若每次都把操作得到的新队列交给下一次操作，那么每个入队的元素至多随列表从后向前反转一次。因此每次操作的列表处理成本是**摊还**（amortised）常数级的。也就是说，m 次操作的总成本与 m 成正比，尽管一次 `deq` 就可能耗费线性时间。这个结论既不涉及概率，也没有给单次调用设定常数上界。重复使用旧版本的队列可能会重复同一次反转。成本模型与摊还界的证明独立于这里的功能正确性证明，下文提到的 `Queue_2Lists` 给出了这样的界。

`first` 返回前列表的头部。要让它在非空队列上总能给出正确结果，就必须保证前列表为空时整个队列也为空。否则，队首元素可能还在后列表中。`refill` 不会留下前列表为空、后列表非空的情形，因此各项操作都保持下面的队列不变式。

```isabelle
fun qinv :: "'a queue ⇒ bool" where
  "qinv (Queue f b) = (f = [] ⟶ b = [])"
```

::: figure id=fig-12-3
双列表队列作为交换图。沿顶部是具体操作 `enq 5`；沿底部是抽象操作，即追加 `[5]`；抽象函数 `list_of` 在两侧向下。从左上角出发的两条路径均得到列表 `[1, 2, 3, 4, 5]`。
:::

### 证明队列正确性 {#queue-proof}

规约遵循定义 12.5 的模式，以列表作为抽象模型：

| | 抽象模型 | 队列 |
|---|---|---|
| 空 | `[]` | `qempty` |
| 入队 | `xs @ [x]` | `enq x q` |
| 出队 | `tl xs` | `deq q` |
| 队首元素 | `hd xs` | `first q` |
| 连接 | | α = `list_of`, I = `qinv` |

从空队列开始，它仅需定义 `qempty`：

```isabelle
lemma list_of_qempty: "list_of qempty = []"
  by (simp add: qempty_def)
```

接着考察 `enq`。任何队列都形如 `Queue f b`，所以用 `cases q`（模块 10）把 q 拆成这两个列表，再试试 `auto`。

```isabelle
lemma "list_of (enq x q) = list_of q @ [x]"
  apply (cases q)
  apply auto
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀x1 x2.
       q = Queue x1 x2 ⟹
       list_of (refill (Queue x1 (x # x2))) = x1 @ rev x2 @ [x]
```

```isabelle
  oops
```

`cases q` 把队列中的两个列表分别命名为 x1 和 x2。`auto` 在左边展开 `enq`，在右边展开 `list_of q`，却在 `list_of (refill (Queue x1 (x # x2)))` 处停下了。`refill` 用哪个等式取决于前列表 x1 是否为空，`auto` 不会自行区分这两种情形。你可以让它分情况，但更好的办法是一次证明 `refill` 不改变队列所表示的列表。每个调用 `refill` 的操作都能用到这条引理：

```isabelle
lemma list_of_refill: "list_of (refill q) = list_of q"
  by (cases q rule: refill.cases) auto

lemma list_of_enq: "list_of (enq x q) = list_of q @ [x]"
  by (cases q) (simp add: list_of_refill)
```

`cases q rule: refill.cases` 按照 `refill` 的方程把证明分成两种情形，即前列表为空或非空。这是按函数的模式做情形分析，正如用 `rule: f.induct` 是按函数的递归结构做归纳（模块 11）。注意 `list_of_enq` 没有前提。`enq` 只在队尾添加元素，因此对所有队列都正确，无论是否满足不变式。

`deq` 在每一个队列上是否都正确？在证明之前先询问 Quickcheck：

```isabelle
lemma "list_of (deq q) = tl (list_of q)"
  quickcheck
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  q = Queue [] [a⇩1]
Evaluated terms:
  list_of (deq q) = [a⇩1]
  tl (list_of q) = []
```

```isabelle
  oops
```

`Queue [] [a₁]` 的前列表为空，后列表含有一个元素。它表示列表 `[a₁]`，出队后应该只剩空列表。但 `deq` 看到前列表为空，就原样返回队列。这个队列违反了不变式。从 `qempty` 出发，无论怎样组合 `enq` 和 `deq` 都构造不出它。要保证 `deq` 与模型中的操作一致，需要以不变式为前提。下面的 Isar 证明会让你看到，恰好在前列表为空的情形中才需要这个前提：

```isabelle
lemma list_of_deq:
  assumes "qinv q"
  shows "list_of (deq q) = tl (list_of q)"
proof (cases q)
  case (Queue f b)
  show ?thesis
  proof (cases f)
    case Nil
    with Queue assms have "b = []" by simp
    with Nil Queue show ?thesis by simp
  next
    case (Cons x f')
    with Queue show ?thesis by (simp add: list_of_refill)
  qed
qed
```

对于空的前列表，不变式表明后列表也为空，因此队列为空，`deq` 正确地保持其状态，因为 `tl [] = []`。对于非空的前列表，`deq` 移除其头部，而 `refill` 不改变列表。剩余部分较短：

```isabelle
lemma first_correct: "qinv q ⟹ list_of q ≠ [] ⟹ first q = hd (list_of q)"
  by (cases q) auto

lemma qinv_refill: "qinv (refill q)"
  by (cases q rule: refill.cases) auto

lemma qinv_qempty: "qinv qempty"
  by (simp add: qempty_def)

lemma qinv_enq: "qinv (enq x q)"
  by (cases q) (simp add: qinv_refill)

lemma qinv_deq: "qinv q ⟹ qinv (deq q)"
  by (cases q rule: deq.cases) (auto simp: qinv_refill)
```

`first_correct` 有两个前提：队列满足不变式，且队列非空。空队列没有队首元素，模型也没有指定 `hd []` 的值。因此规约对空队列上的 `first` 不作保证，实现可以自由选择返回值。这里的实现碰巧在空队列上返回 `hd []`，所以就这个实现而言，即使去掉第二个前提，也能证明相应的等式。

引理 `qinv_qempty`、`qinv_enq` 和 `qinv_deq` 表明，从 `qempty` 出发，使用 `enq` 和 `deq` 构造的队列都满足不变式。因此，对这些队列，`list_of_deq` 和 `first_correct` 的前提 `qinv q` 都成立。使用 `first_correct` 时还须证明队列非空。

### 在实践中验证数据结构 {#practice}

搜索树和队列是教科书里的例子，验证其他软件时也常用同样的方法。

- **Isabelle 自带的库。** Isabelle 发行版中的 HOL-Data_Structures 会话收录了经过验证的函数式数据结构（在安装目录的 `src/HOL/Data_Structures` 下）。理论 `Queue_Spec` 给出了本节的队列规约，其中还包括判空操作（练习 12.6）。它列出八条性质，使用抽象函数 `list` 和不变式 `invar`。理论 `Queue_2Lists` 为双列表队列证明了这些性质，还在明确给出操作代价的模型下证明了摊销代价的上界。理论 `Set_Specs` 给出了第 12.5 节的集合规约，还包括删除操作。理论 `Tree_Set`、`AVL_Set` 和 `RBT_Set` 分别为未平衡的树、AVL 树和红黑树证明了这一规约。
- **代码生成器。** Isabelle 为集合生成代码时，默认用元素列表表示有限集合。这是库内置的一种数据精化。导入 `HOL-Library.RBT_Set` 可改用红黑树。多重集也用列表表示，这就是第 12.2 节中 `value` 打印出 `mset [3, 1]` 的原因。
- **大型系统。** seL4 的证明（模块 1）是一个大规模的精化证明。它表明，内核的 C 代码精化了一个可执行规约，后者又精化了内核行为的抽象规约。
::: keyidea
数据精化分离了两个问题：数据结构所代表的含义（抽象模型）及其构建方式（具体结构）。抽象函数将二者关联，而不变式记录了具体操作所依赖的前提。使用数据结构的程序仅基于抽象模型进行推理。
:::

## 从已验证的函数到可运行代码 {#export}

模块 8 演示过如何用 `export_code` 将 HOL 函数翻译成 Standard ML、OCaml、Haskell 或 Scala。把它用于经过验证的函数，就能得到相应的程序。具体能保证什么，本节末尾会说明。下面把本模块验证过的内容导出到同一个 Haskell 模块中。使用搜索树的 Haskell 代码需要从空树开始，先给空树起个名字（下文会说明为什么不直接使用 `Lf`）。

```isabelle
definition tempty :: "'a btree" where
  "tempty = Lf"

export_code isort tempty isin tinsert qempty enq deq first
  in Haskell module_name Verified
```

```output
See theory exports
```

和模块 8 一样，**Output**面板只告诉你代码存放在哪里。Isabelle 把生成的代码存放在**理论导出文件**中，不会直接打印。Isabelle/jEdit 消息中的 *theory exports* 是链接。点击后，**File Browser**（文件浏览器）会在虚拟地址 `isabelle-export:` 打开该理论的导出目录。其中的文件夹 `export1` 包含文件 `Verified.hs`。`export_code` 默认将理论的导出目录编为 `export1`、`export2` 等，也可通过选项 `file_prefix` 自行命名。

打开 `Verified.hs`，就能看到转换成 Haskell 的理论。数据类型变成了 Haskell 的 `data` 声明，分别是带构造子 `Lf` 和 `Nd` 的 `Btree`，以及带构造子 `Queue` 的 `Queue`。函数使用 `fun` 从原定义导出的等式，其中把 `#` 写成 `:`，把 `rev` 写成 `reverse`。导出函数所依赖的 `ins`、`refill` 和库中的 `hd` 也包含在内。比较运算 `≤`、`<` 变成 `less_eq`、`less`，它们属于 Isabelle 由自身的类 `ord` 生成的 Haskell 类型类 `Ord`。`preorder`、`order` 和 `linorder` 也成为 Haskell 类型类（模块 8 对比了两种语言的类型类）。模块开头列出了导出内容，包括函数、类 `Linorder` 和类型 `Btree`、`Queue`。这些类型的构造子不导出。

这次导出到 Haskell 时，`export_code` 公开列出的函数，以及它们直接使用的数据类型和类，但默认隐藏数据类型的构造子。只有在导出列表中点名某个构造子时，才会导出该类型的所有构造子。隐藏构造子可以保护内部表示。一般的调用者只能用 `tempty` 和 `tinsert` 构造树，用 `qempty`、`enq` 和 `deq` 构造队列。这样得到的有限且有定义的值都保持了已经证明的不变式。但这不能强制调用者满足每个操作的前提，例如调用 `first` 时队列必须非空。若用构造子 `Lf` 取代导出列表中的 `tempty`，Isabelle 就会导出类型 `Btree` 的全部构造子，包括 `Nd`。这样调用者就能构造任意树了。

模块内部还保留了 `Linorder` 所依赖的类 `Ord`、`Preorder` 和 `Order`。按目前的导出方式，其他 Haskell 代码无法为自己的类型提供比较操作，因而还不能对这些类型调用 `isort` 或树操作。使用 `export_code open …` 则会导出所有内容，包括类及其操作、数据类型及其构造子。这样就能对提供了相应实例的类型调用这些函数，但不变式也失去了保护。选择导出哪些内容，是设计已验证代码接口的一部分。

### 生成的代码有哪些保证？ {#guarantee}

生成模块中的每个函数都来自逻辑中已经证明的等式。对你自己定义的函数，这些等式来自 `fun` 和 `definition`（模块 8）。代码生成器把每个等式翻译为目标语言中的等式，并从库中加入所需的定义。在下文列出的可信基假设下，生成的 `isort` 如果返回一个列表，这个列表就等于逻辑中 `isort` 的值。正确性定理又说明它有序且是输入的一个排列。程序只要返回结果，该结果就与逻辑一致。这种保证叫作**部分正确性**（partial correctness，模块 8），它本身不保证程序一定返回结果。例如，库中的 `hd` 没有针对 `[]` 的等式，生成的 `first` 遇到空队列会报错停止。`first_correct` 的非空前提排除了这种调用。这里的对应关系只涉及能表示 HOL 值的输入和有定义的结果。Haskell 还允许 `undefined` 和无限列表，它们都不能表示 HOL 有限列表类型的值。

要相信从证明到运行结果的每一步，还要在模块 1 介绍的可信基上加上以下几项。

- **代码生成器。** 等式到目标语言的翻译在内核之外进行。Isabelle 的代码生成手册（`codegen.pdf`）说明，最后的翻译和打印在逻辑之外完成。为了减少需要信任的代码量，这两步尽量精简，但仍然需要信任一些代码。
- **目标语言的编译器和运行时系统。** 这包括 Haskell 编译器、库、垃圾回收器和整数运算。
- **机器。** 硬件、操作系统和实际的资源限制都要考虑。逻辑中的 `isort` 适用于任意长度的有限列表。真实计算机处理足够长的列表时，可能耗尽内存或栈空间。
- **调用代码。** `isin` 的正确性定理以 `bst` 为前提，`deq` 和 `first` 的相应定理以 `qinv` 为前提，`first_correct` 还要求队列非空。隐藏构造子能保证通过接口构造的有限且有定义的值满足表示不变式。手动修改生成的代码、公开构造子或绕过类型系统，都可能使这个推理失效。同样，`isort` 和树操作的定理假定 `≤` 和 `<` 构成线性序。使用 `export_code open` 之后，其他代码可以为自己的类型提供比较操作，却没有人代为检查这些操作是否满足 `linorder` 的定律。
- **规约。** 验证能保证函数满足规约。规约写的是不是用户真正需要的行为，还要通过确认来判断。
::: note
HOL 与目标语言之间的一些对应关系由手工建立，它们也属于可信基。即使默认设置也有少量：生成的代码使用 Haskell 自身的列表、布尔值和 `reverse`。库理论如 `HOL-Library.Code_Target_Nat`（模块 8 曾提及）增加了更多：它们使生成的代码使用目标语言自身的整数而非自然数数据类型。Haskell 的 `Integer` 使用任意精度，受资源限制约束；内核不检查此实现。表示 HOL 自然数的输入仍必须为非负数：调用代码提供的任意负数 `Integer` 不是自然数值。
:::

## 小结 {#summary}

- **验证**程序就是证明**正确性定理**，即对所有满足前提的输入，**实现**给出的结果都具有**规约**要求的性质。人们阅读规约来确认要做什么，计算机执行实现来算出结果。
- **插入排序**满足排序规约 `sorted (isort xs) ∧ mset (isort xs) = mset xs`。`HOL-Library.Multiset` 中的 `mset` 把列表转换为元素的多重集，`mset ys = mset xs` 表示 ys 是 xs 的一个排列。
- 程序证明可以自顶向下探索。先尝试归纳，观察 `auto` 卡住时的目标，把它推广成关于较小函数的引理（如 `set_ins`、`sorted_ins` 和 `mset_ins`），再先证明这些引理。
- 排序规约中的两个条件各自排除一类错误。空列表 `[]` 总是有序，输入列表本身总是自己的排列。证明前先用 Quickcheck 和 Nitpick 检验规约，也要用故意写错的程序试一试。若把多重集换成集合，丢失重复元素的错误就可能漏检。
- 验证**二叉搜索树**需要**抽象函数**（`set_of`）和**不变式**（`bst`）。插入操作保持不变式，并向树所表示的集合中加入一个键。搜索操作判断某个键是否属于该集合。只比较相邻结点的不变式太弱。
- **数据精化**把这个做法推广到其他结构。抽象函数将具体结构与抽象模型联系起来。在不变式和操作前提成立时，具体操作与抽象操作相对应。双列表队列精化了列表模型，证明 `deq` 和 `first` 正确时需要队列不变式。
- `export_code` 将已验证的函数转换为代码，并存入理论导出文件。代码相对于已证明的等式具有部分正确性。可信基还包括代码生成器、编译器、机器及调用代码。隐藏构造子能为通过接口构造的有限且有定义的值保护表示不变式。调用者仍要满足各操作的前提。

## 练习 {#exercises}

:::: exercise 哪些函数是排序函数？ {#ex-12-1} ★
在纸上判定哪些函数满足定义 12.3 的排序规约，并说明理由。随后在 Isabelle 中验证答案：从 `sorted_isort` 和 `mset_isort` 证明成立的断言，并让 Quickcheck 反驳其余部分。

1. `isort (rev xs)`
2. `rev (isort xs)`
3. `isort (isort xs)`
4. `remdups (isort xs)`，其中 `remdups` 从列表中移除重复元素

::: solution
1. **满足规约。** `isort` 能将任意列表排好序。反转列表不改变元素的多重集，因此 `mset (isort (rev xs)) = mset (rev xs) = mset xs`。

2. **不满足规约。** 结果是 xs 的一个排列，但按降序排列。下面 Quickcheck 找到的反例把 `xs = [a₁, a₂]` 变成了 `[a₂, a₁]`。

3. **满足规约。** 对有序列表再次排序不会改变它。再用一次 `isort` 仍会得到 `isort xs` 的一个有序排列，而 `isort xs` 本身就是 xs 的一个排列。

4. **不满足规约。** 结果有序，却丢掉了重复元素。例如 `[a₁, a₁]` 变成了 `[a₁]`，不再是原列表的排列。

```isabelle
lemma "sorted (isort (rev xs)) ∧ mset (isort (rev xs)) = mset xs"
  by (simp add: sorted_isort mset_isort)

lemma "sorted (isort (isort xs)) ∧ mset (isort (isort xs)) = mset xs"
  by (simp add: sorted_isort mset_isort)

lemma "sorted (rev (isort xs))"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  xs = [a⇩1, a⇩2]
```

```isabelle
lemma "mset (remdups (isort xs)) = mset xs"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  xs = [a⇩1, a⇩1]
Evaluated terms:
  mset (remdups (isort xs)) = mset [a⇩1]
  mset xs = mset [a⇩1, a⇩1]
```

第一个证明中，`simp` 还使用了库中的化简规则 `mset_rev`，即 `mset (rev xs) = mset xs`。
:::
::::

:::: exercise 手算队列操作 {#ex-12-2} ★
对每个队列，写出其表示的列表并判断是否满足 `qinv`：`Queue [1] [3, 2]`，`Queue [] [2, 1]`，`Queue [] []`。然后通过手工计算 `deq (Queue [1] [3, 2])` 和 `enq 4 qempty`，使用第12.6节的方程。用 `value` 检查你的答案。

::: solution
`Queue [1] [3, 2]` 表示 `[1] @ rev [3, 2] = [1, 2, 3]` 并满足不变式（其前列表非空）。`Queue [] [2, 1]` 表示 `[1, 2]` 但破坏不变式：其前列表为空而后列表非空。`Queue [] []` 表示 `[]` 并满足不变式。

`deq (Queue [1] [3, 2]) = refill (Queue [] [3, 2]) = Queue [2, 3] []`，它表示 `[2, 3]`，即 `[1, 2, 3]` 的尾部。`enq 4 qempty = refill (Queue [] [4]) = Queue [4] []`。

```isabelle
value "list_of (Queue [1] [3, 2 :: nat])"
value "qinv (Queue [] [2, 1 :: nat])"
value "deq (Queue [1] [3, 2 :: nat])"
value "enq 4 (qempty :: nat queue)"
```

```output all
"[1, 2, 3]"
  :: "nat list"

"False"
  :: "bool"

"Queue [2, 3] []"
  :: "nat queue"

"Queue [4] []"
  :: "nat queue"
```
:::
::::

:::: exercise 手算搜索树操作 {#ex-12-3} ★
哪些树满足 `bst`？先画出每一棵。

1. `Nd (Nd Lf 2 Lf) 3 (Nd Lf 1 Lf)`
2. `Nd Lf 1 (Nd (Nd Lf 2 Lf) 3 Lf)`
3. `Nd (Nd Lf 1 (Nd Lf 4 Lf)) 3 (Nd Lf 5 Lf)`

`tinsert 3 t0` 会把键 3 插到第 12.5 节的树 `t0` 的哪个位置？用 `value` 检验你的答案。

::: solution
1. **不满足。** 1 在 3 的右子树中，却小于 3。
2. **满足。** 2 和 3 都大于 1，且在 1 的右子树中。2 位于 3 的左子树中。
3. **不满足。** 4 在 3 的左子树中，却大于 3。每个结点的键都大于左孩子的键、小于右孩子的键，所以这棵树满足第 12.5 节的 `bst_local`。这个例子正好说明局部条件太弱。

`tinsert 3 t0` 在 5 处向左，在 2 处向右，在 4 处向左并找到叶结点，因此 3 成为 4 的左子结点。

```isabelle
value "bst (Nd (Nd Lf 2 Lf) 3 (Nd Lf 1 Lf) :: int btree)"
value "bst (Nd Lf 1 (Nd (Nd Lf 2 Lf) 3 Lf) :: int btree)"
value "bst (Nd (Nd Lf 1 (Nd Lf 4 Lf)) 3 (Nd Lf 5 Lf) :: int btree)"
value "bst_local (Nd (Nd Lf 1 (Nd Lf 4 Lf)) 3 (Nd Lf 5 Lf) :: int btree)"
value "tinsert 3 t0"
```

```output all
"False"
  :: "bool"

"True"
  :: "bool"

"False"
  :: "bool"

"True"
  :: "bool"

"Nd (Nd (Nd Lf 1 Lf) 2 (Nd (Nd Lf 3 Lf) 4 Lf)) 5 (Nd Lf 8 (Nd Lf 9 Lf))"
  :: "int btree"
```
:::
::::

:::: exercise 排序保持长度 {#ex-12-4} ★★
用两种方式证明 `length (isort xs) = length xs`。

1. 通过归纳法，并借助关于 `ins x xs` 长度的引理。
2. 直接由 `mset_isort` 推出，无须再做归纳。`size M` 统计多重集 M 中的元素总数，重复出现的元素按出现次数计数。用 `find_theorems` 查找一个将 `size (mset xs)` 与 xs 的长度联系起来的库定理。

::: solution
1. 引理与归纳法：

   ```isabelle
   lemma length_ins: "length (ins x xs) = Suc (length xs)"
     by (induction xs) auto

   lemma "length (isort xs) = length xs"
     by (induction xs) (auto simp: length_ins)
   ```

2. 搜索关于 `mset xs` 大小的事实；下划线代表任意项：

   ```isabelle
   find_theorems "size (mset _)"
   ```

   ```output result
   find_theorems
     "size (mset _)"

   found 1 theorem(s):
     Multiset.size_mset: size (mset ?xs) = length ?xs
   ```

   `size_mset` 是化简规则，`simp` 可以把多重集的大小改写成列表的长度。

   ```isabelle
   lemma "length (isort xs) = length xs"
   proof -
     have "size (mset (isort xs)) = size (mset xs)" by (simp add: mset_isort)
     then show ?thesis by simp
   qed
   ```

第二个证明展示了强规约的好处：无需新的归纳即可推导出其他性质。
:::
::::

:::: exercise 插入操作中的缺陷 {#ex-12-5} ★★
一位同事写的插入函数有一个错误。

```isabelle
fun ins_bad :: "'a::linorder ⇒ 'a list ⇒ 'a list" where
  "ins_bad x [] = [x]"
| "ins_bad x (y # ys) = (if x ≤ y then x # ys else y # ins_bad x ys)"

fun isort_bad :: "'a::linorder list ⇒ 'a list" where
  "isort_bad [] = []"
| "isort_bad (x # xs) = ins_bad x (isort_bad xs)"
```

先读代码找出错误，再用 Quickcheck 分别检验规约的两个条件。哪个条件能发现错误？另一个为什么发现不了？

::: solution
在 x ≤ y 的情况下，`ins_bad` 返回 `x # ys` 并丢掉了 y。Quickcheck 未发现前半部分存在反例：

```isabelle
lemma "sorted (isort_bad xs)"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found no counterexample.
```

但反驳了第二个：

```isabelle
lemma "mset (isort_bad xs) = mset xs"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  xs = [a⇩1, a⇩1]
Evaluated terms:
  mset (isort_bad xs) = mset [a⇩1]
  mset xs = mset [a⇩1, a⇩1]
```

丢掉 y 不会破坏有序性。因为 x ≤ y，而 y 不大于 ys 中的任一元素，所以 `x # ys` 仍然有序。事实上，`sorted (isort_bad xs)` 对每个列表都成立。证明过程与 `sorted_ins` 和 `sorted_isort` 相同，只需用 `set (ins_bad x xs) ⊆ insert x (set xs)` 代替 `set_ins`。`ins_bad` 可能丢掉元素，但除了 x 之外不会添加新元素。只有排列条件能发现丢失。修复方法是像 `ins` 那样返回 `x # y # ys`。
:::
::::

:::: exercise 队列是否为空？ {#ex-12-6} ★★
添加一个通过仅查看前部列表来测试队列是否为空的运算：

```isabelle
fun isempty :: "'a queue ⇒ bool" where
  "isempty (Queue f b) = (f = [])"
```

按照第 12.6 节的风格陈述其正确性：它应与抽象测试 `list_of q = []` 一致。首先让 Quickcheck 表明该断言需要不变式，然后利用该不变式进行证明。

::: solution
```isabelle
lemma "isempty q = (list_of q = [])"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  q = Queue [] [a⇩1]
Evaluated terms:
  isempty q = True
  list_of q = [] = False
```

反例具有空的前列表和非空的后列表：`isempty` 对非空队列回答 True。这样的队列破坏了不变式，且以不变式为前提，该断言成立：

```isabelle
lemma isempty_correct: "qinv q ⟹ isempty q = (list_of q = [])"
  by (cases q) auto
```
:::
::::

:::: exercise 规约确定了结果 {#ex-12-7} ★★★
证明 `isort xs = sort xs`，其中 `sort` 是库的排序函数。使用 `properties_for_sort`（第12.4节）与 `mset_isort` 和 `sorted_isort`，且不使用归纳法。

::: solution
`properties_for_sort` 从 `mset ys = mset xs` 和 `sorted ys` 推导出 `sort xs = ys`。借助 `ys = isort xs`，其两个前提恰好是 `mset_isort` 和 `sorted_isort`，按此顺序，因此 `rule` 可将它们用作解除前提的事实：

```isabelle
lemma isort_sort: "isort xs = sort xs"
proof -
  have "sort xs = isort xs"
    using mset_isort sorted_isort by (rule properties_for_sort)
  then show ?thesis by simp
qed
```

只要满足这两个条件，函数就等于 `sort`。整个证明都没有用到 `isort` 的实现细节，同样的方法也适用于归并排序和快速排序。
:::
::::

:::: exercise 树排序与弱规约 {#ex-12-8} ★★★
通过将其元素插入搜索树并从左到右读取树来对列表进行排序：

```isabelle
fun inorder :: "'a btree ⇒ 'a list" where
  "inorder Lf = []"
| "inorder (Nd l x r) = inorder l @ [x] @ inorder r"

fun build :: "'a::linorder list ⇒ 'a btree" where
  "build [] = Lf"
| "build (x # xs) = tinsert x (build xs)"

definition tsort :: "'a::linorder list ⇒ 'a list" where
  "tsort xs = inorder (build xs)"
```

1. 证明 `tsort` 满足第 12.4 节的弱规约
   `sorted (tsort xs) ∧ set (tsort xs) = set xs`. 你需要关于 `set (inorder t)`、`sorted (inorder t)`、`bst (build xs)` 和 `set_of (build xs)` 的引理；库引理 `sorted_append` 描述了追加列表有序的条件。
2. 用 Quickcheck 找出 `tsort` 不满足排序规约的反例，并解释原因。

::: solution
1. 四个引理，然后是断言：

   ```isabelle
   lemma set_inorder: "set (inorder t) = set_of t"
     by (induction t) auto

   lemma sorted_inorder: "bst t ⟹ sorted (inorder t)"
     by (induction t)
        (auto simp: sorted_append set_inorder intro: less_imp_le less_trans)

   lemma bst_build: "bst (build xs)"
     by (induction xs) (auto simp: bst_tinsert)

   lemma set_of_build: "set_of (build xs) = set xs"
     by (induction xs) (auto simp: set_of_tinsert)

   lemma "sorted (tsort xs) ∧ set (tsort xs) = set xs"
     by (simp add: tsort_def sorted_inorder bst_build set_inorder set_of_build)
   ```

   `sorted_inorder` 是难点。仅凭 `sorted_append` 和 `set_inorder`，`auto` 在涉及左子树键 x 和右子树键 xa 的目标 `x ≤ xa` 处停止。其前提说明左子树的所有键均小于结点处的键 x2 且右子树的所有键均大于该键，即 `x < x2` 和 `x2 < xa`，但 `auto` 没有把这两个不等式串起来。库规则 `less_trans`（由 `x < y` 和 `y < z` 推导 `x < z`）与 `less_imp_le`（由 `x < y` 推导 `x ≤ y`）可以补齐这几步。用 `intro:` 把这两条规则交给 `auto` 即可（模块 9）。

2. Quickcheck 立即反驳排序规约：

   ```isabelle
   lemma "mset (tsort xs) = mset xs"
     quickcheck
     oops
   ```

   ```output result
   Testing conjecture with Quickcheck-exhaustive...

   Quickcheck found a counterexample:
     xs = [a⇩1, a⇩1]
   Evaluated terms:
     mset (tsort xs) = mset [a⇩1]
     mset xs = mset [a⇩1, a⇩1]
   ```

   搜索树存储一个集合：`tinsert` 在键已存在时使树保持不变。因此 `tsort` 移除重复项。它满足与集合相关的弱规约，这正是该规约过于薄弱的原因。
:::
::::

## 自测题 {#quiz}

```quiz
? 程序的正确性定理断言了什么？
- [ ] 程序通过其所有测试
- [ ] 规约准确表达了用户的需求
- [x] 对每个满足定理前提的输入，程序的结果都具有规约要求的性质
- [ ] 程序对每个输入都能很快终止
> 定理在给定的假设和前提下把实现与规约联系起来。判断规约是否符合用户需求属于确认。

? 对每个列表 xs 都有 `sort_drop xs = []`。这个函数满足排序规约的哪个条件？
- [x] `sorted (sort_drop xs)`，但非 `mset (sort_drop xs) = mset xs`
- [ ] `mset (sort_drop xs) = mset xs`，但非 `sorted (sort_drop xs)`
- [ ] 两个条件都满足
- [ ] 两个条件都不满足
> 空列表是有序的，但不是任何非空列表的排列。只有排列条件能发现这个问题。

? 为什么排序规约使用 `mset` 而不是 `set`？
- [ ] `set` 不能用于 Isabelle 证明
- [ ] `mset` 使证明更简洁
- [ ] `set` 不允许对元素进行重排序
- [x] 若使用 `set`，排序后再去重的函数也能满足规约
> `set [2, 1, 2] = set [1, 2]`，所以集合无法分辨相同元素中是否少了一份。多重集会记录每个元素出现的次数。

? 搜索仅在满足不变式 `bst` 的树上正确。为何 `bst` 将结点的键与其所有子树中的键进行比较，而不仅仅是其子结点？
- [ ] 只与子结点比较会使 `bst` 无法计算
- [x] 一棵树可以使得每个结点都按序排列于其子结点之间，但仍可能在祖先的某一侧存在错误的键，从而导致搜索失败。
- [ ] Isabelle 无法表达与子结点的比较
- [ ] 这无关紧要；两个不变式均使搜索正确
> Quickcheck 为 `bst_local` 找到了这样一棵树：a₁ 位于 a₂ 的右子树中，尽管它比 a₂ 小，因此搜索向左进行并错过了它。

? `list_of (Queue [1, 2] [5, 4, 3])` 是什么？
- [ ] `[1, 2, 5, 4, 3]`
- [ ] `[3, 4, 5, 1, 2]`
- [x] `[1, 2, 3, 4, 5]`
- [ ] `[5, 4, 3, 2, 1]`
> 抽象函数给出 `f @ rev b`，即在前列表后面接上反转后的后列表。

? `export_code` 为已验证函数生成 Haskell 代码。哪个陈述正确？
- [ ] Haskell 代码由 Isabelle 的内核检查
- [ ] 生成的程序永远不会崩溃或耗尽内存
- [ ] 由于代码生成器未经验证，程序没有任何保证
- [x] 程序返回的每个结果都与逻辑一致，前提是代码生成器、编译器和机器按假设工作
> 这里保证的是相对于可信基的部分正确性。此时可信基还包括代码生成器和目标编译器。
```
