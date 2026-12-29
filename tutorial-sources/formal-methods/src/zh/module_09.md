---
title: 证明自动化
part: 3
lead: 理解 Isabelle 的自动化工具如何工作。引导化简器，为逻辑、集合或算术选择证明方法，查找引理与反例，使用 Sledgehammer，并在自动化失败后继续推导。
minutes: 210
needs: 模块 1–8
goals:
  - 解释化简器怎样重写目标，并用化简规则以及 `add:`、`del:`、`only:` 和 `split:` 引导它
  - 认出条件规则、情形拆分和会导致循环的规则，并读懂化简器的跟踪信息
  - 在 `simp`、`auto`、`blast`、`force`、`fastforce` 和各种算术方法之间做出选择，并认出每种方法失败时的表现
  - 用 `find_theorems` 搜索库，并在证明断言之前先用 Quickcheck 和 Nitpick 检验它们
  - 运行 Sledgehammer，使用它建议的证明，并解释为什么可以信任这些证明
  - 自动化失败时，按照一套步骤找出原因
imports: Main
---

## 自动化工具箱 {#toolbox}

从模块 1 开始，你就一直在用一个词结束证明：`by simp`、`by auto`、`by blast`。每个这样的词都会启动一个搜索证明的程序。它成功时，能为你省下几十次规则应用；它失败时，又可能让你摸不着头脑：目标（goal）看起来很简单，Isabelle 却只说这个方法失败了。本模块就来打开这个工具箱。你将了解这些工具是怎样工作的，每个工具擅长什么，怎样引导它们，以及当它们都不管用时该怎么办。

即使不了解每个工具的内部细节，你也可以放心使用它们。回想一下第 1.4 节介绍的 LCF 架构。按正常方式完成的证明由内核（kernel）的推理步骤组成，这里的证明方法也一样。搜索可能失败，也可能耗时很长，但搜索结果只有经过核查，确认可以从给出的假设和公理推导出来，才能成为定理。跳过证明或配置 oracle 来直接采信外部结果，会绕过这一保障。`find_theorems`、Quickcheck 和 Nitpick 等搜索工具本身并不能证明目标。Sledgehammer 虽然调用了 Isabelle 以外的程序，它重构的证明也要经过核查。第 9.8 节会介绍具体做法。

| 工具 | 它做什么 | 适用于 |
|---|---|---|
| `simp` | 用等式从左往右重写目标 | 等式、定义、列表和数上的函数 |
| `auto` | `simp` 加上逻辑推理，作用于每个子目标 | 一次处理许多简单的子目标 |
| `blast` | 用逻辑规则搜索证明 | 逻辑、集合和关系 |
| `force`、`fastforce` | 逻辑与重写相结合，作用于第一个子目标 | 量词与等式交织在一起的目标 |
| `linarith`、`arith`、`presburger` | 证明线性算术中的事实 | 不等式；奇数和偶数；除以常数的 `div` 和 `mod` |
| `find_theorems` | 搜索库 | 找到你需要的引理 |
| `quickcheck`、`nitpick` | 搜索反例 | 在试图证明一个断言之前先检验它 |
| `sledgehammer` | 求助于外部证明器，返回一个由 Isabelle 检查的证明 | 能由几条库引理推出的目标 |

### 贯穿本模块的例子：访问控制 {#acl}

为了让每个工具都有实实在在的工作可做，本模块自始至终使用同一个例子。一个文档共享服务要决定谁可以对每个文档做什么。它为每个文档保存一张**访问控制列表**（access-control list，ACL）：这是一个由条目组成的列表，每个条目给予一个用户一项权限。

```isabelle
datatype perm = Read | Write | Admin

type_synonym 'u acl = "('u × perm) list"
```

数据类型（datatype）`perm` 有三个值：`Read`（读）、`Write`（写）和 `Admin`（管理）。`type_synonym` 给一个类型起一个更短的名字：`'u acl` 就是类型 `('u × perm) list`，即由“用户和权限”组成的有序对（pair）的列表。类型变量（type variable）`'u` 是用户的类型。下面的例子使用 `''ann''` 这样的字符串；在 Isabelle 中，字符串的两边各写两个单引号。

```isabelle
fun allows :: "'u acl ⇒ 'u ⇒ perm ⇒ bool" where
  "allows [] u p = False"
| "allows (e # es) u p = (e = (u, p) ∨ allows es u p)"

definition grant :: "'u ⇒ perm ⇒ 'u acl ⇒ 'u acl" where
  "grant u p es = (u, p) # es"

fun revoke :: "'u ⇒ 'u acl ⇒ 'u acl" where
  "revoke u [] = []"
| "revoke u (e # es) = (if fst e = u then revoke u es else e # revoke u es)"
```

函数名 `allows`、`grant` 和 `revoke` 的意思分别是“允许”“授予”和“撤销”。当列表 `es` 给予用户 `u` 权限 `p` 时，也就是当某个条目恰好是有序对 `(u, p)` 时，`allows es u p` 成立。`grant u p es` 把条目 `(u, p)` 加在列表的最前面。`revoke u es` 删除用户 `u` 的所有条目：`fst e` 是有序对 `e` 的第一个分量，也就是它的用户。注意，`grant` 是用 `definition` 定义的，另外两个函数则是用 `fun` 定义的。你会在第 9.2 节看到，这个区别对化简器很重要。简单测试一下：

```isabelle
value "allows [(''ann'', Read), (''bob'', Write)] ''bob'' Write"
```

```output
"True"
  :: "bool"
```

```isabelle
value "revoke ''ann'' (grant ''ann'' Admin [(''bob'', Write), (''ann'', Read)])"
```

```output
"[(''bob'', Write)]"
  :: "(char list × perm) list"
```

第二个结果中的类型表明，字符串是由字符组成的列表，即 `char list`。

## 用化简器重写 {#simp}

### 纸上的重写 {#rewriting}

化简器（simplifier）只做一件事：**重写**（rewrite）。给定一个等式 `l = r`，它在目标中寻找具有 `l` 的形状的部分，并把这部分替换为 `r` 的相应实例。它不断重复这一步，直到再也没有等式可用。如果目标变成了 `True`，它就得证了。

下面是一个用到四个等式的例子。前两个是 `grant` 的定义和 `allows` 的第二个等式；另外两个是逻辑定律。

| 编号 | 等式 |
|---|---|
| (1) | `grant u p es = (u, p) # es` |
| (2) | `allows (e # es) u p = (e = (u, p) ∨ allows es u p)` |
| (3) | `(x = x) = True` |
| (4) | `(True ∨ P) = True` |

::: example 把目标重写成 True
考虑目标 `allows (grant u Read es) u Read`：用户 `u` 被授予读权限之后，就可以读。

1. 子项 `grant u Read es` 具有 (1) 左边的形状，其中 `u` 取 `u`，`p` 取 `Read`，`es` 取 `es`。替换它，目标变成 `allows ((u, Read) # es) u Read`。
2. 现在整个目标具有 (2) 左边的形状，其中 `e` 取 `(u, Read)`。替换它，得到 `(u, Read) = (u, Read) ∨ allows es u Read`。
3. 子项 `(u, Read) = (u, Read)` 与 (3) 匹配，其中 `x` 取 `(u, Read)`，于是得到 `True ∨ allows es u Read`。
4. 这与 (4) 匹配：目标变成了 `True`，证明完成。

等式 (2) 始终不会重写 `allows es u Read`，因为 `es` 不具有 `e # es` 的形式。目标的这一部分保持原样，不过到第 4 步之后，它已经无关紧要了。
:::

等式中的变量是占位符。在 Isabelle 显示的定理中，它们带有问号，例如 `?u`，就像模块 7 中的图式变量（schematic variable）一样。要使用一个等式，化简器就要为等式中的变量找到一些项，使等式的左边与目标的某一部分完全相同。这叫做**匹配**（matching）。它就是模块 7 中的合一（unification），只不过只朝一个方向进行：等式中的变量可以被实例化，目标中的变量则不可以。

::: definition 重写
**重写规则**（rewrite rule）是只从左往右使用的等式 `l = r`。用一组规则**重写**一个项，就是一次又一次地找出一个子项，它是某个左边 `l` 的实例，然后把它替换为右边 `r` 的相同实例。任何规则都无法再重写的项叫做**范式**（normal form）。化简器通过把目标重写成 `True` 来证明它。
:::

在逻辑中，`l = r` 和 `r = l` 的含义相同。化简器只沿一个方向使用每个等式，避免来回搜索。通常，重写由内向外进行，如图 9.1 所示。同余规则（congruence rule）可以指定化简哪些部分，以及在什么假设下化简。例如，可以先化简 `if` 的条件，再分别假设条件成立和不成立，化简相应的分支。

::: figure id=fig-09-1
化简器处理 `allows (grant u Read es) u Read` 的过程。每一步都用箭头旁标出的规则重写高亮的部分。内部的部分先于包含它们的项被重写。
:::

### 在 Isabelle 中观察 {#simp-only}

你可以让 Isabelle 逐步执行示例中的步骤。`simp only: r₁ r₂` 清除普通重写规则，并使用 `r₁ r₂`，结合第 9.2.4 节中描述的假设和内置支持：

```isabelle
lemma "allows (grant u Read es) u Read"
  apply (simp only: grant_def)
```

```output state
proof (prove)
goal (1 subgoal):
 1. allows ((u, Read) # es) u Read
```

`grant_def` 是 `definition` 命令生成的定理：`grant ?u ?p ?es = (?u, ?p) # ?es`。它就是规则 (1)。规则 (2) 属于 `allows.simps`，即 `fun` 为 `allows` 证明的那些等式：

```isabelle
  apply (simp only: allows.simps)
```

```output state
proof (prove)
goal (1 subgoal):
 1. (u, Read) = (u, Read) ∨ allows es u Read
```

就连 `(u, Read) = (u, Read)` 也原封未动，因为你没有允许任何适用于它的规则。规则 (3) 和 (4) 属于 `simp_thms`，这是一组基本的逻辑定律：

```isabelle
  apply (simp only: simp_thms)
  done
```

```output state
proof (prove)
goal:
No subgoals!
```

### 化简规则从哪里来 {#simp-rules}

不带任何修饰的 `simp` 不需要你给出规则列表。它使用**化简规则集**（simp set），这是一个随着理论的加载而不断增长的庞大规则集合，其中包括：

- 每个用 `fun` 或 `primrec` 定义的函数的等式，例如 `allows.simps` 和 `revoke.simps`；
- `datatype` 证明的事实：各个构造子（constructor）互不相同（`Read ≠ Write`），而且同一个构造子作用于不同的参数会得到不同的值，所以 `(x # xs = y # ys) = (x = y ∧ xs = ys)`；
- 库中成千上万条带有属性（attribute）`[simp]` 的引理，例如 `rev (rev xs) = xs`；
- 你自己的引理，只要你给它们加上 `[simp]`。

::: definition 化简规则与化简规则集
**化简规则**（simp rule）是化简器无需告知就会使用的定理。**化简规则集**是理论中某一处的全部化简规则。在引理的名字后面写上 `[simp]`，或者之后用 `declare name [simp]` 声明，就能使它成为化简规则；`declare name [simp del]` 则把它重新移除。
:::

这个列表里少了一项。`definition` 引入的等式默认不属于化简规则，因此 `simp` 把 `grant` 当作未知函数：

```isabelle fails
lemma "allows (grant u Read es) u Read"
  by simp
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. allows (grant u Read es) u Read
```

这里的“Failed to apply initial proof method”（未能应用初始证明方法）表示 `simp` 没有取得进展。没有适用的规则能展开 `grant` 或证明包含它的断言。用 `add:` 告诉 `simp` 使用这条定义：

```isabelle
lemma "allows (grant u Read es) u Read"
  by (simp add: grant_def)
```

为什么定义不是化简规则？一个定义引入一个新概念，例如“授予一项权限”。一旦你证明了这个概念的那些你需要的性质，以后的证明就应该使用这些性质，而不是定义本身。这样，如果以后修改了定义，只有这些性质的证明需要跟着修改。所以通常的做法是：为定义出来的函数证明几条定律，并让这些定律成为化简规则：

```isabelle
lemma allows_grant [simp]:
  "allows (grant u p es) v q = ((u, p) = (v, q) ∨ allows es v q)"
  by (simp add: grant_def)
```

从现在起，`simp` 知道 `allows` 和 `grant` 是怎样配合工作的，而不必去看 `grant` 的内部：

```isabelle
lemma "allows (grant u Read (grant v Write es)) v Write"
  by simp
```

::: pitfall
对化简器来说，`u = v` 和 `v = u` 是不同的项，化简规则集中也没有哪条规则能把其中一个变成另一个。所以，等式的书写顺序可能决定 `simp` 能否成功。陈述 `allows_grant` 时把其中那个等式的两边对调，同样的证明就会失败：

```isabelle fails
lemma "allows (grant u p es) v q = ((v, q) = (u, p) ∨ allows es v q)"
  by (simp add: grant_def)
```

```output
*** Failed to finish proof⌂:
*** goal (1 subgoal):
***  1. (u = v ∧ p = q ∨ allows es v q) = (v = u ∧ q = p ∨ allows es v q)
```

化简器把两边都尽可能地重写了，最后左边剩下 `u = v ∧ p = q`，右边剩下 `v = u ∧ q = p`。陈述引理时，要采用定义展开后自然得到的那个方向。
:::

### `add:`、`del:`、`only:` 和 `simp_all` {#modifiers}

现在你已经见过改变化简器所用规则的大部分办法了。下面把它们放在一起。

| 方法 | 使用的规则 |
|---|---|
| `simp` | 化简规则集，以及第一个子目标的假设 |
| `simp add: a b` | 化简规则集，再加上定理 `a` 和 `b` |
| `simp del: a` | 去掉 `a` 之后的化简规则集 |
| `simp only: a b` | 只用 `a` 和 `b`，再加上假设 |
| `simp_all` | 与 `simp` 相同，但作用于每个子目标 |

即使用了 `only:`，也还有几个内置的辅助功能会保留下来：化简器仍然会了结已经变得平凡的目标，例如 `t = t`，而且仍然可能调用线性算术（第 9.5 节）来完成目标。

`del:` 在一次调用中去掉一条规则，例如一条会把项重写成你不想要的形式的化简规则。没有了 `allows_grant`，化简器又回到了起点：

```isabelle fails
lemma "allows (grant u Read (grant v Write es)) v Write"
  by (simp del: allows_grant)
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. allows (grant u Read (grant v Write es)) v Write
```

`simp` 只作用于第一个子目标（subgoal）。`induction` 之后通常有好几个子目标，`simp_all` 会把它们全部化简。下面是后面几节要用到的一条定律：

```isabelle
lemma allows_append [simp]:
  "allows (es @ fs) u p = (allows es u p ∨ allows fs u p)"
  apply (induction es)
```

```output state
proof (prove)
goal (2 subgoals):
 1. allows ([] @ fs) u p = (allows [] u p ∨ allows fs u p)
 2. ⋀a es.
       allows (es @ fs) u p = (allows es u p ∨ allows fs u p) ⟹
       allows ((a # es) @ fs) u p = (allows (a # es) u p ∨ allows fs u p)
```

```isabelle
  apply simp_all
  done
```

在第二个子目标中，化简器把归纳假设（induction hypothesis）——这个子目标的一个假设（assumption）——用作了重写规则。第 9.3 节会解释 `simp` 怎样使用假设。

::: keyidea
要理解化简器的行为，先看看化简规则集中的规则及其重写方向、你添加的规则和子目标的假设。内置的求解器和情形拆分规则也会起作用。`simp` 失败时，想一想它需要哪个等式或哪条拆分规则，你是否提供了这条规则。
:::

::: trouble
`by` 失败时会给出两种消息，它们的含义不同：

- **“Failed to apply initial proof method”**（未能应用初始证明方法）：证明方法在第一步就没能产生任何结果。对于 `simp`，这通常意味着没有取得进展。常见的原因是某个定义没有展开，或需要的引理不在化简规则集中。
- **“Failed to finish proof”**（未能完成证明）：方法有所进展，但没有证明目标。消息会显示剩下的部分。读一读它：它告诉你化简器做不到的是什么。
:::

## 引导化简器 {#steering}

### 条件重写规则 {#conditional}

许多有用的等式只在某个条件下成立。撤销 `u` 的条目不会改变另一个用户 `v` 能做的事，但前提是 `v` 确实是另一个用户：

```isabelle
lemma revoke_other [simp]: "v ≠ u ⟹ allows (revoke u es) v p = allows es v p"
  by (induction es) auto

lemma revoke_self [simp]: "allows (revoke u es) u p = False"
  by (induction es) auto
```

::: definition 条件重写规则
**条件重写规则**（conditional rewrite rule）的形式是 `H ⟹ l = r`，有多个条件时是 `⟦H₁; …; Hₙ⟧ ⟹ l = r`。在把 `l` 的一个实例替换为 `r` 的相同实例之前，化简器会尝试通过化简来证明每个条件 `Hᵢ` 的相同实例。如果证明不了，它就不使用这条规则。
:::

两个具体的用户是不同的，化简器能证明这一点：

```isabelle
lemma "allows (revoke ''ann'' es) ''bob'' Read = allows es ''bob'' Read"
  by simp
```

为了在这里使用 `revoke_other`，化简器必须证明条件 `''bob'' ≠ ''ann''`。它做到了：它把这个条件化简成了 `True`，因为这两个字符串的第一个字符不同。如果用变量代替这两个名字，条件就无法证明，这条规则也就不会被使用：

```isabelle fails
lemma "allows (revoke u es) v p = allows es v p"
  by simp
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. allows (revoke u es) v p = allows es v p
```

化简器停下来是对的。如果 `v = u` 且 `allows es u p` 成立，撤销操作就会使等式左边为假，而右边仍为真。

::: pitfall
规则的条件必须比它的左边简单，否则化简器可能会兜圈子。规则 `Suc n < m ⟹ (n < m) = True` 本身是对的，但作为化简规则它毫无用处：要重写 `n < m`，化简器必须先证明 `Suc n < m`；而只要能证明 `Suc (Suc n) < m`，同一条规则又会去重写 `Suc n < m`，依此类推。化简器在嵌套尝试 40 次后才会放弃，让 `n < m` 保持原样。这个次数由选项 `simp_depth_limit` 的默认值决定。
:::

### simp 怎样使用假设 {#assumptions}

默认情况下，化简器会把子目标的假设，也就是 ⟹ 之前的那些公式，用作额外的重写规则，而且也会化简这些假设。它把每个假设变成一条规则：

- 等式 `t = s` 通常用来把 `t` 重写成 `s`；
- 否定式 `¬ P` 变成 `P = False`，所以 `v ≠ u` 变成 `(v = u) = False`；
- 普通命题 `P` 变成 `P = True`；
- `∀x. P x ⟶ Q x` 变成条件规则 `P ?x ⟹ Q ?x = True`。

所以，只要加上它所需要的假设，上面那个错误的断言就变成正确的，并且可以用 `simp` 证明：

```isabelle
lemma "v ≠ u ⟹ allows (revoke u es) v p = allows es v p"
  by simp
```

这个假设给出了规则 `(v = u) = False`，它证明了 `revoke_other` 的条件 `v ≠ u`。列表中的最后一种假设，则说明了 `simp` 怎样使用关于所有用户的一般事实。假设每个可以写的用户也都可以读，并且 `u` 可以写：

```isabelle
lemma "⟦∀w. allows es w Write ⟶ allows es w Read; allows es u Write⟧
       ⟹ allows es u Read"
  by simp
```

第一个假设变成了条件规则 `allows es ?w Write ⟹ allows es ?w Read = True`。为了用它重写目标 `allows es u Read`，化简器必须证明 `allows es u Write`，而第二个假设（现在是规则 `allows es u Write = True`）做到了这一点。

::: tip
假设也可能让化简器陷入循环。像 `∀x. f x = g (f (g x))` 这样的假设会变成一条规则，它把 `f x` 重写成一个含有 `f (g x)` 的项，而同一条规则又会重写这个 `f (g x)`，如此永无止境。（对于较简单的情况，例如 `∀x. f x = g (f x)`，Isabelle 会察觉并把规则反过来用，但对这个例子不会。）如果目标中有这样一个证明用不到的假设，可以改用 `simp (no_asm)`，它会忽略子目标的假设。第 9.8 节展示了一个目标，它自己的假设就让化简器不停地兜圈子。
:::

### 情形拆分 {#splits}

如果目标含有 `if c then a else b`，而化简器既无法判断 `c` 的真假，也无法把两个分支化简成同一个项，化简就可能停下来。这时，化简器可以用下面这条库规则把目标**拆分**（split）为两种情形，分别考虑 `c` 成立和不成立的情况：

```isabelle
thm if_split
```

```output result
?P (if ?Q then ?x else ?y) = ((?Q ⟶ ?P ?x) ∧ (¬ ?Q ⟶ ?P ?y))
```

把 `?P` 读作“目标中包围着这个 `if` 的其余部分”。化简器会自动拆分 `if`。在证明一条关于 `revoke` 的定律时，你可以观察到这一点，因为 `revoke` 的定义中含有一个 `if`：

```isabelle
lemma allows_revoke: "allows (revoke u es) v p = (v ≠ u ∧ allows es v p)"
  apply (induction es)
  apply simp_all
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀a es.
       allows (revoke u es) v p = (v ≠ u ∧ allows es v p) ⟹
       (fst a = u ⟶
        (v ≠ u ∧ allows es v p) = (v ≠ u ∧ (a = (v, p) ∨ allows es v p))) ∧
       (fst a ≠ u ⟶
        (a = (v, p) ∨ v ≠ u ∧ allows es v p) =
        (v ≠ u ∧ (a = (v, p) ∨ allows es v p)))
```

基础情形（base case）已经证明了。在归纳步骤（induction step）中，化简器展开了 `revoke u (a # es)`，把以 `fst a = u` 为条件的 `if` 拆分成你看到的两个蕴涵式，并使用了归纳假设。然后它就卡住了。要继续下去，它必须从 `a = (v, p)` 推出 `fst a = v`，而化简器不会深入 `a` 这样的有序对变量的内部。你将在第 9.4 节遇到的 `auto` 会先把有序对变量替换成由两个变量组成的有序对，然后完成证明：

```isabelle
  apply auto
  done
```

`case` 表达式就不同了：化简器不会自动拆分它，因为对递归的数据类型来说，拆分可能会永远进行下去。下面是一个含有 `case` 的函数。第一个带有权限 `Admin` 的条目指明了文档的所有者（`owner`），而只有所有者才可以删除文档（`may_delete`）：

```isabelle
fun owner :: "'u acl ⇒ 'u option" where
  "owner [] = None"
| "owner (e # es) = (if snd e = Admin then Some (fst e) else owner es)"

definition may_delete :: "'u ⇒ 'u acl ⇒ bool" where
  "may_delete u es = (case owner es of None ⇒ False | Some v ⇒ v = u)"
```

类型 `'u option` 的值有 `None`（表示没有结果）和 `Some v`（表示结果为 `v`）。`snd e` 是 `e` 的第二个分量，也就是它的权限。展开定义之后，化简器卡在了 `case` 上：

```isabelle
lemma "may_delete u es = (owner es = Some u)"
  apply (simp add: may_delete_def)
```

```output state
proof (prove)
goal (1 subgoal):
 1. (case owner es of None ⇒ False | Some v ⇒ v = u) = (owner es = Some u)
```

修饰符（modifier）`split:` 指定一条拆分 `case` 的规则。对数据类型 `t`，这条规则叫做 `t.split`，所以对 `option` 来说就是 `option.split`：

```isabelle
thm option.split
```

```output result
?P (case ?option of None ⇒ ?f1.0 | Some x ⇒ ?f2.0 x) =
((?option = None ⟶ ?P ?f1.0) ∧ (∀x2. ?option = Some x2 ⟶ ?P (?f2.0 x2)))
```

这条规则把 `case` 变成两个蕴涵式，每个构造子一个，就像 `if_split` 对 `if` 所做的那样。把 `?f1.0` 读作名字为 `f1`、索引（index）为 0 的图式变量（模块 7 用 `?P5` 解释过索引）：当名字以数字结尾时，Isabelle 会在索引前加一个点，以免名字和索引连在一起。有了这条规则，化简器就能完成证明：

```isabelle
  apply (simp split: option.split)
  done
```

对列表用 `list.split`、对自然数用 `nat.split`，做法也一样。这些规则拆分的是目标的结论中的 `case`。假设中的 `case` 或 `if` 需要用变体 `option.splits` 和 `if_splits`，也就是末尾多一个 `s`。如果用 `option.split`，假设中的 `case` 会原样保留下来：

```isabelle fails
lemma "may_delete u es ⟹ owner es = Some u"
  by (simp add: may_delete_def split: option.split)
```

```output
*** Failed to finish proof⌂:
*** goal (1 subgoal):
***  1. case owner es of None ⇒ False | Some v ⇒ v = u ⟹ owner es = Some u
```

```isabelle
lemma "may_delete u es ⟹ owner es = Some u"
  by (simp add: may_delete_def split: option.splits)
```

### 会循环的规则 {#loops}

没有什么能保证重写一定会停下来。库中有化简规则 `append_assoc`：`(xs @ ys) @ zs = xs @ (ys @ zs)`。假设你把它的镜像 `xs @ (ys @ zs) = (xs @ ys) @ zs` 也添加为化简规则，那么一个含有 `es @ (fs @ gs)` 的目标就会这样被重写：

$$
\texttt{es @ (fs @ gs)} \;\to\; \texttt{(es @ fs) @ gs} \;\to\; \texttt{es @ (fs @ gs)} \;\to\; \cdots
$$

化简器永远不会停下来。在 Isabelle/jEdit 中，这个证明会一直运行，永远完成不了。把这条规则从文本中删掉，Isabelle 就会重新检查修改后的文本。

::: pitfall
保证化简规则集会终止，是你的责任。一条经验法则是：化简规则的右边应当比左边简单，条件规则的条件也应当比它的左边简单。绝不要同时添加一个等式和它的镜像。如果在某一次调用中需要一条方向相反的化简规则，就写 `simp flip: name`：它去掉这条规则，并加入它的镜像，只对这一次调用有效。
:::

有些有用的等式看起来似乎必然会循环。以任意顺序授予两项权限，得到的条目集合都相同，这是下面这条库规则的一个实例：

```isabelle
thm insert_commute
```

```output result
insert ?x (insert ?y ?A) = insert ?y (insert ?x ?A)
```

如果一再使用，这条规则会把 `x` 和 `y` 换过来又换过去。Isabelle 能认出这样的**置换规则**（permutative rule），即两边除了变量的顺序以外完全相同的规则，并且只在结果按照项上的某个固定顺序变得更小时才使用它们。所以，这条规则把两个元素交换成有序的排列，然后就停下来：

```isabelle
lemma "insert b (insert a A) = X"
  apply (simp only: insert_commute)
  oops
```

```output state
proof (prove)
goal (1 subgoal):
 1. insert a (insert b A) = X
```

目标 `insert a (insert b A) = X` 已经是有序的，所以这条规则不会再作用于它。把这种**有序重写**（ordered rewriting）应用到等式的两边，就会把两边排成相同的顺序：

```isabelle
lemma "set (grant u p (grant v q es)) = set (grant v q (grant u p es))"
  by (simp add: grant_def insert_commute)
```

同样的思路也能处理满足结合律和交换律的运算符，例如 `+`、`*`、`∪` 和 `∩`。把结合律定向为从左往右，再加上两条置换规则，化简器就能把运算对象排成固定的顺序。对 `∪` 来说，这三条规则再加上另外一条，被汇集在名字 `Un_ac` 之下：

```isabelle
thm Un_ac
```

```output result
  ?A ∪ ?B ∪ ?C = ?A ∪ (?B ∪ ?C)
  ?A ∪ (?A ∪ ?B) = ?A ∪ ?B
  ?A ∪ ?B = ?B ∪ ?A
  ?A ∪ (?B ∪ ?C) = ?B ∪ (?A ∪ ?C)
```

```isabelle
lemma "C ∪ B ∪ A = X"
  apply (simp only: Un_ac)
  oops
```

```output state
proof (prove)
goal (1 subgoal):
 1. A ∪ (B ∪ C) = X
```

两个并集只要运算对象相同，无论顺序和分组如何，都会到达同一个范式，所以它们的相等可以用 `simp only: Un_ac` 证明。名字 `ac_simps` 一次汇集了许多运算符的这类规则。

### 跟踪 {#tracing}

当化简器做了出乎意料的事情时，你可以让它报告每一步。在方法前面加上 `using [[simp_trace]]`。双重方括号用来设置一个配置选项，这里只对这个证明有效：

```isabelle
lemma "allows (grant u Read es) u Read"
  using [[simp_trace]] by simp
```

**跟踪信息**（trace）出现在 **Output**（输出）面板中，位于证明状态（proof state）的下方。检查这些页面上的输出的构建过程不会记录跟踪信息，所以下面这段是从 Isabelle2026 的一次运行中复制过来的。这个证明的跟踪信息如下：

```text
[1]SIMPLIFIER INVOKED ON THE FOLLOWING TERM:
allows (grant u Read es) u Read
[1]Applying instance of rewrite rule "allows_grant":
allows (grant ?u1 ?p1 ?es1) ?v1 ?q1 ≡
(?u1, ?p1) = (?v1, ?q1) ∨ allows ?es1 ?v1 ?q1
[1]Rewriting:
allows (grant u Read es) u Read ≡ (u, Read) = (u, Read) ∨ allows es u Read
[1]Applying instance of rewrite rule "simp_thms(6)":
?x1 = ?x1 ≡ True
[1]Rewriting:
(u, Read) = (u, Read) ≡ True
[1]Applying instance of rewrite rule "simp_thms(30)":
True ∨ ?P1 ≡ True
[1]Rewriting:
True ∨ allows es u Read ≡ True
```

这些步骤对应第 9.2 节的例子，但这里化简器用了引理 `allows_grant`，没有展开 `grant`。“Applying instance of rewrite rule”（应用重写规则的一个实例）指明应用的规则。例如，`simp_thms(6)` 是 `simp_thms` 中的第六条定律。重写规则用 Isabelle 元逻辑的等式 `≡` 陈述，变元带编号（`?u1`）。“Rewriting:”（正在重写）显示此次应用的实例，说明目标中的哪一部分被改写成什么。`[1]` 表示深度。化简器递归地证明条件规则的前提时，这些步骤标为 `[2]`。要显示它们，可把选项 `simp_trace_depth_limit` 调大，默认值为 1，例如使用 `using [[simp_trace, simp_trace_depth_limit = 3]]`。

跟踪信息可能很长。默认情况下，Isabelle/jEdit 为一条命令显示 1000 条跟踪消息后就会暂停，提示“Tracing paused. Stop, or continue with next 100, 1000, 10000 messages?”（跟踪已暂停。是停止，还是继续显示接下来的 100、1000 或 10000 条消息？）。如果目标很小却出现这条提示，请检查是否有规则引起了循环。查看完毕后，删去 `using [[simp_trace]]`。

## 逻辑与集合：blast、auto 及其相关工具 {#classical}

化简器通过重写来工作。它不会在一步走不通时退回去另找一条路。许多目标恰恰需要这样的搜索。应当使用哪条假设？要为 `∃` 选择哪个见证？你在模块 7 学习 `blast` 时见过 Isabelle 的经典推理器（classical reasoner）。它通过搜索回答这些问题，使用模块 6 和模块 7 介绍的自然演绎（natural deduction）中的引入规则和消去规则，以及为集合和关系声明的规则。如果一个选择行不通，推理器就会回溯（backtrack）。

::: definition 安全与不安全规则
如果把一条规则应用于可证的目标，总能得到可证的子目标，这条规则就是**安全规则**（safe rule）。例如，`conjI` 和 `impI` 对应于第 6.7 节中的安全步骤。如果一条规则可能把可证的目标变成不可证的目标，它就是**不安全规则**（unsafe rule）。例如，`disjI1` 把 `P ∨ Q` 归约为 `P`，但这个选择可能是错的，而 `allE` 必须为变元猜一个项。经典推理器可以随时用安全规则，使用不安全规则时则要准备好在失败后回溯。
:::

为了让经典推理器有用武之地，我们给前面的例子加上角色。在更大的服务中，权限属于角色，用户拥有角色。我们用两个关系来描述这种安排。和模块 4 一样，每个关系都是有序对的集合。当用户 `u` 拥有角色 `r` 时，`UR` 包含 `(u, r)`；当角色 `r` 授予权限 `p` 时，`RP` 包含 `(r, p)`。当用户的某个角色授予权限时，该用户就拥有此权限。Isabelle 将这两个关系的复合写为 `UR O RP`：

```isabelle
thm relcomp_unfold
```

```output result
?r O ?s = {(x, z). ∃y. (x, y) ∈ ?r ∧ (y, z) ∈ ?s}
```

### blast {#blast}

`blast` 是一阶逻辑（first-order logic）的搜索过程。一阶逻辑用到模块 3 中的 ∀、∃ 和联结词。`blast` 还内置了集合与关系的规则。下面是关于访问策略的一条事实。如果每个授予 `Write` 权限的角色也授予 `Read` 权限，那么每个有写权限的用户也有读权限。

```isabelle
lemma "⟦∀r. (r, Write) ∈ RP ⟶ (r, Read) ∈ RP; (u, Write) ∈ UR O RP⟧
       ⟹ (u, Read) ∈ UR O RP"
  by blast
```

在纸上证明时，先要找一个角色 `r`，使得 `(u, r) ∈ UR` 和 `(r, Write) ∈ RP` 都成立，再用这个 `r` 实例化 `∀`，最后还要用同一个角色 `r` 作为 `O` 中隐含的 `∃` 的见证（witness）。`blast` 找到了这三步。给用户增加角色绝不会让他们失去已有的权限：

```isabelle
lemma "UR ⊆ UR' ⟹ UR O RP ⊆ UR' O RP"
  by blast
```

原则上，对于不含等号的一阶逻辑，`blast` 是完备的（complete）。如果不限制搜索，它能为这种逻辑中的每个有效公式找到证明。实际上，搜索有界，见第 6.9 节。`blast` 不调用化简器，等式推理能力也有限，因此遇到需要展开定义、计算函数值或进行算术运算的目标时，往往会失败：

```isabelle fails
lemma "allows (grant u Read es) u Read"
  by blast
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. allows (grant u Read es) u Read
```

`blast` 要么证明目标，要么失败并显示这条消息。它不会留下部分证明过的目标，所以你也无法从消息中看出失败的原因。

### auto {#auto}

`auto` 把化简和搜索结合起来。它在每个子目标上执行化简、应用安全规则，并尝试使用不安全规则进行有界搜索。它证明能够处理的子目标，并将其余部分化简后保留在证明状态中。这使得它在处理包含许多简单部分的子目标时表现良好，并能清晰告知其无法处理的内容。下面是一个关于权限的错误断言：从 `RP` 中删去有序对 `(r, p)` 并不会剥夺任何人的权限 `p`。

```isabelle
lemma "(u, p) ∈ UR O RP ⟹ (u, p) ∈ UR O (RP - {(r, p)})"
  apply auto
  oops
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀y. ⟦(u, y) ∈ UR; (y, p) ∈ RP⟧ ⟹ (u, p) ∈ UR O (RP - {(r, p)})
```

`auto` 把关系的复合拆开，留下一个子目标，你可以将其读作关于角色的陈述。它不可证明，因为赋予 `u` 权限的角色 `y` 可能恰好就是 `r`，且 `u` 可能没有其他授予这项权限的角色。当 `auto` 留下一个你认为简单的子目标时，请仔细阅读：它可能像这里一样为假，或者可能需要一个 `auto` 不知道的引理。第 9.7 节展示了如何借助工具尝试区分这两种情况。

### force 与 fastforce {#force}

某些目标需要同时进行搜索和重写。存储服务将每条日志连续存储两次，因此集合 `A` 中的每条日志都是某个列表 `ys` 与其自身的拼接。于是 `A` 中的每条日志都具有偶数长度：

```isabelle fails
lemma "⟦∀xs ∈ A. ∃ys. xs = ys @ ys; us ∈ A⟧ ⟹ ∃n. length us = n + n"
  by auto
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. ⟦∀xs∈A. ∃ys. xs = ys @ ys; us ∈ A⟧ ⟹ ∃n. length us = n + n
```

`auto` 在这个目标上毫无进展，`blast` 也失败，因为证明需要在搜索中间使用等式 `length (ys @ ys) = length ys + length ys`。`fastforce` 在每一步将经典推理器的搜索与化简器结合：

```isabelle
lemma "⟦∀xs ∈ A. ∃ys. xs = ys @ ys; us ∈ A⟧ ⟹ ∃n. length us = n + n"
  by fastforce
```

`force` 采用相同的方法，但搜索更彻底。有时 `fastforce` 失败时它仍能成功，代价可能是花费更长的时间。两种方法都只对第一个子目标起作用，并且都像 `blast` 一样，要么证明它，要么失败。

### clarsimp {#clarsimp}

`clarsimp` 使用安全规则和化简器。与 `auto` 不同，它不会用逻辑规则把目标拆成多个子目标，也不会用不安全规则进行搜索。它有时能直接证明目标，否则就把目标整理好，让你看清还需要证明什么。化简器的拆分规则仍可能产生多个子目标，尤其是在指定要拆分前提的情况下：

```isabelle
lemma "∀u. (u, Write) ∈ UR O RP ⟶ (u, Read) ∈ UR O RP"
  apply clarsimp
  oops
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀x y. ⟦(x, y) ∈ UR; (y, Write) ∈ RP⟧ ⟹ (x, Read) ∈ UR O RP
```

`clarsimp` 移除了 `∀` 和 `⟶`，并将假设 `(x, Write) ∈ UR O RP` 分解为角色 `y` 及其两个相关事实。剩余部分是问题的核心，且不可证明：没有任何内容表明角色 `y` 授予 `Read`。

| 方法 | 作用范围 | 未能完成证明时 |
|---|---|---|
| `simp`, `simp_all` | 第一个子目标；所有子目标 | 留下化简后的目标。若目标没有变化，则失败 |
| `auto` | 所有子目标 | 留下未证的部分。如果目标没有变化，则失败 |
| `blast` | 第一个子目标 | 失败，且没有提示 |
| `force`, `fastforce` | 第一个子目标 | 失败，且没有提示 |
| `clarsimp` | 第一个子目标 | 留下整理过的目标，化简时可能已将它拆分。若目标没有变化，则失败 |

`auto`、`force`、`fastforce` 和 `clarsimp` 接受化简器的修饰符，写作 `simp add:`（或简写为 `simp:`）、`simp del:` 和 `split:`，因为单写 `add:` 会有歧义。这些方法也接受经典推理器的规则。按模块 7 的说法，`intro:`、`elim:` 和 `dest:` 分别用于引入、消去和析构规则。因此 `auto simp add: grant_def`（模块 4 写成 `auto simp: grant_def`）展开 `grant`，而 `blast intro: r` 允许 `blast` 使用你给出的规则 `r`。

## 算术 {#arith}

重写和逻辑搜索都不擅长处理算术，所以另有专门的算术工具。**线性算术**（linear arithmetic）的公式由变量、数、`+`、`-`、`=`、`<`、`≤` 和联结词组成。变量可以乘以常数（如 `2 * x`），但不能乘以另一个变量。对于这样的公式，存在**判定过程**（decision procedure），也就是能够逐一判定这类公式是否成立，并在成立时给出证明的程序。

存储服务为每个用户分配配额。新文件可存入的条件是其大小不超过可用空间：

```isabelle
lemma "⟦used ≤ quota; new ≤ quota - used⟧ ⟹ used + new ≤ (quota :: nat)"
  by linarith
```

`linarith` 能证明 `nat`、`int` 和 `real` 上的线性算术目标。`nat` 上的减法有个特别之处：结果最小为零，例如对自然数有 `3 - 5 = 0`。`linarith` 会分 `used ≤ quota` 和 `quota < used` 两种情形处理。其实 `simp` 也能证明这个目标，因为化简器会调用同一过程的一个更快但能力较弱的版本。`simp` 和 `auto` 留下算术目标时，可以试试 `linarith`。

`linarith` 把不等式分别乘以相应的正数后相加，如同在实数上求解不等式组那样，并增加一条针对整数的规则：从 `a < b` 推导出 `a + 1 ≤ b`。这对于许多关于整数的目标已经足够，但并非适用于所有情况：对于 `nat` 和 `int`，`linarith` 不是判定过程。例如，它不知道偶数绝不可能是奇数。假设负载均衡器将带有偶数编号的请求发送给一个服务器，而将奇数编号的请求发送给另一个服务器；不应有任何请求同时发送到两个服务器：

```isabelle fails
lemma "(2::int) * x ≠ 2 * y + 1"
  by linarith
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. 2 * x ≠ 2 * y + 1
```

`presburger` 是 **Presburger 算术**（Presburger arithmetic）的判定过程。这是整数和自然数上的线性算术，可以使用量词，判断一个数是否能被给定常数整除，也可以用 `div` 和 `mod` 对常数做整除和取余运算。

```isabelle
lemma "(2::int) * x ≠ 2 * y + 1"
  by presburger
```

量词也不是障碍。某个文件系统用 3 千字节和 5 千字节两种大小的块来存储数据。任意不小于 8 的整数千字节都能用这两种块恰好凑出：

```isabelle
lemma "∀n ≥ 8. ∃a b. n = 3 * a + 5 * (b :: nat)"
  by presburger
```

`arith` 先尝试 `linarith`，不成功再尝试 `presburger`，因此上面三个目标它都能证明。变量相乘则是另一回事：

```isabelle fails
lemma "(x::nat) ≤ y ⟹ x * x ≤ y * y"
  by linarith
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. x ≤ y ⟹ x * x ≤ y * y
```

`auto` 也会失败。这个事实很简单，但它超出了线性算术的范围，因而也超出了这些方法能够判定的范围。

::: fact 判定算术
Presburger 算术，即带加法的自然数的一阶理论，是可判定的（Mojżesz Presburger, 1929）。若允许变量相乘，则不可判定，即使对于单个方程亦然：不存在一种算法能判定每个具有整数系数的多项式方程是否在整数范围内有解（Yuri Matiyasevich, 1970，完成了 Martin Davis、Hilary Putnam 和 Julia Robinson 的工作）。在实数域上，带有加法和乘法的公式再次变得可判定（Alfred Tarski），尽管判定过程处理复杂输入时可能代价很高。
:::

形如 `x ≤ y ⟹ x * x ≤ y * y` 的目标为真，当且仅当 `x ≤ y` 与 `y * y < x * x` 联合无解。对于整数，不存在能始终正确回答所有此类多项式算术问题的判定过程。这并不妨碍证明方法解决特定的非线性目标，或库提供有用的定理。Isabelle 的库包含数千个关于乘法的已证事实。下一节展示如何找到所需的定理，第 9.8 节展示了一种替你查找定理的工具。

::: tip
判定过程需要正确的类型。`2 * x ≠ 2 * y + 1` 对实数不成立（取 `x = y + 1/2`），因此若不知 `x` 和 `y` 为整数，任何方法均无法证明它。一个数可能属于多种类型时，就像 `(2::int)` 这样标明类型。
:::

## 搜索库 {#find}

单是 `Main` 加载的库就包含 20,000 多个定理，掌握它们的命名惯例需要一些时间。`find_theorems` 能按形式和名称搜索定理。你可以在理论文件中输入这条命令，也可以用 Isabelle/jEdit 的 **Query**（查询）面板。在 **Find Theorems**（查找定理）选项卡的 **Find:**（查找）输入框中填写相同的搜索条件，再点击 **Apply**（应用）按钮。模式（pattern）是用引号括起来的项，`_` 可以代表任意项：

```isabelle
find_theorems "rev (rev _)"
```

```output result
find_theorems
  "rev (rev _)"

found 1 theorem(s):
  List.rev_rev_ident: rev (rev ?xs) = ?xs
```

搜索结果给出全名 `List.rev_rev_ident`，由理论名和定理名组成。使用时可以简写成 `rev_rev_ident`。对于第 9.5 节的乘法目标，单靠模式会找到太多结果：

```isabelle
find_theorems (3) "_ * _ ≤ _ * _"
```

```output result
find_theorems
  "_ * _ ≤ _ * _"

found 31 theorem(s) (3 displayed):
  Nat.mult_le_mono1: ?i ≤ ?j ⟹ ?i * ?k ≤ ?j * ?k
  Nat.mult_le_mono2: ?i ≤ ?j ⟹ ?k * ?i ≤ ?k * ?j
  Nat.Suc_mult_le_cancel1: (Suc ?k * ?m ≤ Suc ?k * ?n) = (?m ≤ ?n)
```

`(3)` 只是把显示的结果限制在三条以内。要缩小搜索范围，可以指定类型，再加一个条件。单调性定律的名字里通常包含 `mono`。给出多个条件时，结果必须同时满足这些条件：

```isabelle
find_theorems "(_::nat) * _ ≤ _ * _" name: mono
```

```output result
find_theorems
  "_ * _ ≤ _ * _"
  name: "mono"

found 3 theorem(s):
  Nat.mult_le_mono1: ?i ≤ ?j ⟹ ?i * ?k ≤ ?j * ?k
  Nat.mult_le_mono2: ?i ≤ ?j ⟹ ?k * ?i ≤ ?k * ?j
  Nat.mult_le_mono: ⟦?i ≤ ?j; ?k ≤ ?l⟧ ⟹ ?i * ?k ≤ ?j * ?l
```

`mult_le_mono` 正合适。将 `x ≤ y` 用两次，就能推出 `x * x ≤ y * y`。化简器可以把这条引理用作条件规则，并用假设证明两个条件：

```isabelle
lemma "(x::nat) ≤ y ⟹ x * x ≤ y * y"
  by (simp add: mult_le_mono)
```

下面是最常用的搜索条件。

| 搜索条件 | 找到的定理 |
|---|---|
| `"pattern"` | 在某个位置包含该模式 |
| `name: s` | 其名称包含 `s` |
| `simp: "term"` | 等式左边与给出的项匹配，因此可以用来重写它 |
| `intro`, `elim`, `dest` | 在证明中可以作为此类规则应用于当前目标 |
| 在条件前加 `-` | 不满足该条件 |

`simp:` 查找能重写给定项的等式，包括当前没有登记为化简规则的等式：

```isabelle
find_theorems simp: "set (filter _ _)"
```

```output result
find_theorems
  simp: "set (filter _ _)"

found 1 theorem(s):
  List.set_filter: set (filter ?P ?xs) = {x ∈ set ?xs. ?P x}
```

`find_consts` 通过类型查找函数。哪些函数将列表转换为集合？

```isabelle
find_consts "'a list ⇒ 'a set"
```

```output result
find_consts
  "'a list ⇒ 'a set"

found 3 constant(s):
  BNF_Greatest_Fixpoint.Succ :: "'a list set ⇒ 'a list ⇒ 'a set"
  List.coset :: "'a list ⇒ 'a set"
  List.list.set :: "'a list ⇒ 'a set"
```

除了 `set` 和 `coset`，结果里还有一个函数，`'a list ⇒ 'a set` 只是它的类型的一部分。可见 `find_consts` 也会匹配较大类型内部的类型。

::: pitfall
模式中要用 `_` 作占位符。像 `xs` 这样的变量名只会匹配变量 `xs` 本身，而库中的定理用的是各自的变量。因此要写 `"rev (rev _)"`，不要写 `"rev (rev xs)"`。搜索运算符时要给出完整的项，例如 `"_ * _"`，不能只写符号 `*`。
:::

## 反例：Quickcheck 与 Nitpick {#refute}

花时间证明一个假命题是徒劳的，自动证明方法失败时也不会告诉你命题是假的。所以动手证明之前，先检验一下断言。Isabelle 有两个查找反例（counterexample）的工具，分别是 Quickcheck（模块 1）和 Nitpick（模块 2 和模块 3）。默认情况下，Isabelle/jEdit 会自动对新目标运行 Quickcheck。你可以关闭这项后台检查，也可以像下面的例子一样显式调用这些工具。

### Quickcheck {#quickcheck}

Quickcheck 把断言转换成程序，给自由变元（free variable）取许多不同的值来运行它。默认情况下，它会系统地尝试所有大小不超过给定上限的值，这个上限很小。下面有个看似合理的断言：任何有写权限的人也都有读权限。

```isabelle
lemma "allows es u Write ⟹ allows es u Read"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  es = [(a⇩1, Write)]
  u = a⇩1
```

反例是一个包含单个条目的列表。`a₁` 是用户类型 `'u` 的一个值，除此之外，Quickcheck 对它一无所知。仅被授予 `Write` 的用户可以写入但不能读取。该声明不是 ACL 的定律：它是某些 ACL 具有而其他 ACL 缺乏的性质。练习 9.8 将其转化为不变式。

Quickcheck 接受方括号中的选项：

| 选项 | 效果 |
|---|---|
| `quickcheck [random]` | 测试随机值而非所有小值 |
| `quickcheck [exhaustive]` | 测试大小不超过上限的所有值（默认设置） |
| `quickcheck [size = 5]` | 设置所测试值的大小上限 |
| `quickcheck [timeout = 30]` | 在 30 秒后停止 |
| `quickcheck [expect = counterexample]` | 除非找到反例，否则报告错误；此外还有 `no_counterexample` |

```isabelle
lemma "allows es u Write ⟹ allows es u Read"
  quickcheck [random]
  oops
```

```output result varies
Testing conjecture with Quickcheck-random...

Quickcheck found a counterexample:
  es = [(a⇩1, Write)]
  u = a⇩1
```

这里 Quickcheck 测试的是随机值，因此每次运行找到的反例可能不同。

如果命题涉及某个函数的结果，Quickcheck 也会显示相关项的值。给用户授权后再撤销该用户的条目，会还原原列表吗？

```isabelle
lemma "revoke u (grant u p es) = es"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  u = a⇩1
  p = Read
  es = [(a⇩1, Read)]
Evaluated terms:
  revoke u (grant u p es) = []
```

列表已包含用户 `a₁` 的条目，且 `revoke` 也移除了该条目。在真命题上，Quickcheck 报告未找到任何内容：

```isabelle
lemma "allows (revoke u es) v p = (v ≠ u ∧ allows es v p)"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found no counterexample.
```

这是证据，而非证明：Quickcheck 仅尝试了小值。

### Nitpick {#nitpick}

Nitpick 的做法不同。它寻找一个使断言为假的有限模型（finite model），即给每个类型变量选一个小的有限类型，并给自由变元赋值。它把问题转换成命题逻辑公式，交给 SAT 求解器（SAT solver）。Nitpick 可以直接对集合、关系和量词进行推理，因此很适合处理那些 Quickcheck 难以运行的断言。

关于角色的一个断言：如果角色 `r` 授予 `Read`，那么在从用户 `u` 移除 `r` 之后，该用户将不再能够读取。

```isabelle
lemma "(r::'r, Read) ∈ RP ⟹ (u::'u, Read) ∉ (UR - {(u, r)}) O RP"
  nitpick [card 'u = 1, card 'r = 2]
  oops
```

```output result varies
Nitpicking formula...

Nitpick found a counterexample for card 'r = 2 and card 'u = 1:
  Free variables:
    RP = {(r⇩1, Read), (r⇩2, Read)}
    UR = {(u⇩1, r⇩1)}
    r = r⇩2
    u = u⇩1
```

选项 `card 'r = 2` 让 Nitpick 尝试一个恰好有两个元素的类型 `'r`。省略这个选项时，Nitpick 会并行尝试大小为 1 到 10 的类型，每次找到的反例可能大小不同。即使指定了这个选项，你找到的反例也可能和这里的不同。Nitpick 根据类型名给元素命名。`u₁` 是用户，`r₁` 和 `r₂` 是角色。来看看这个反例。两个角色都授予 `Read` 权限，而用户 `u₁` 拥有角色 `r₁`。断言要从 `u₁` 的角色中删去 `r₂`，但 `u₁` 仍能通过 `r₁` 读取文档。断言忽略了用户可能通过另一个角色获得同一权限。加上假设“`u` 的其他角色都不授予 `Read` 权限”后，Nitpick 找不到反例，接着 `blast` 就能证明这个断言：

```isabelle
lemma "⟦(r::'r, Read) ∈ RP; ∀r'. (u::'u, r') ∈ UR ∧ (r', Read) ∈ RP ⟶ r' = r⟧
       ⟹ (u, Read) ∉ (UR - {(u, r)}) O RP"
  nitpick [card 'u = 1, card 'r = 2]
```

```output result
Nitpicking goal:
  ⟦(r, Read) ∈ RP; ∀r'. (u, r') ∈ UR ∧ (r', Read) ∈ RP ⟶ r' = r⟧
  ⟹ (u, Read) ∉ (UR - {(u, r)}) O RP

Nitpick found no counterexample
```

```isabelle
  by blast
```

Nitpick 核实某个反例确实能推翻断言后，就会把它标为 **genuine**（确凿的）。对于涉及 `nat` 等无限类型的断言，它可能把反例标为 **potentially spurious**（可能是伪反例）。原因是有限近似中的反例可能并不对应于原类型中的任何反例，这样的结果要当作进一步调查的线索。“No counterexample”（未找到反例）也不等于证明，因为反例的大小可能超出了 Nitpick 搜索的范围。对于列表上的递归函数，Nitpick 经常超时，此时更适合用 Quickcheck。

| | Quickcheck | Nitpick |
|---|---|---|
| 方法 | 将断言作为程序在多个值上运行 | 使用 SAT 求解器搜索有限模型 |
| 擅长处理 | 列表和数上的函数 | 集合、关系、量词 |
| 前提条件 | 被检验的断言所用的定义必须可执行 | 需有相应的编码支持。无限类型和部分构造需要近似处理 |
| jEdit 默认自动运行 | 是 | 否（可开启） |
| 主选项 | `size` | `card` |

## Sledgehammer {#sledgehammer}

来自第 9.5 节的目标 `x * x ≤ y * y` 需要引理 `mult_le_mono`。使用 `find_theorems` 寻找它需要一些思考。**Sledgehammer** 会为你进行搜索。它将目标以及多达约一千个看似相关的库事实交给在 Isabelle 外部运行的几个自动定理证明器。如果其中一个找到了证明，Sledgehammer 会尝试将它重构为一行 Isabelle 证明，你可以将其粘贴到你的理论中。

::: figure id=fig-09-2
从目标到已检查的证明。Sledgehammer 选择事实，将问题翻译给外部证明器，并根据证明器使用的事实重构证明。只有最后一步，由内核检查，才构成定理。
:::

Isabelle 内置了证明器（模块 1）：E、Vampire、Zipperposition 和 SPASS 是一阶和高阶逻辑的自动定理证明器；cvc5、veriT 和 Z3 是 SMT 求解器，也支持算术。Isabelle2026 还运行其部分自有证明方法，如 `metis` 和 `auto`，作为额外的“证明器”。无需信任外部程序或翻译，因为它们的答案仅用于构造内核检查的证明：

- `metis` 是 Isabelle 内部的一种证明方法。它从一小组给定的事实出发搜索一阶证明。用三条事实搜索比用几千条容易得多，每一步都要经过内核检查。
- `smt` 将问题提交给 SMT 求解器，并在 Isabelle 中逐步回放求解器的证明。
- 如果 `simp` 或 `auto` 等常用方法能用找到的事实完成证明，Sledgehammer 就会推荐这种方法。

在下一个证明步骤应出现的位置写出 `sledgehammer`：

```isabelle
lemma "(x::nat) ≤ y ⟹ x * x ≤ y * y"
  sledgehammer
```

```output result varies
Sledgehammering...

metis found a proof...

metis: Try this: by (metis mult_le_mono mult_le_mono1) (82 ms)

cvc5 found a proof...

cvc5: Try this: by (simp add: mult_le_mono) (1 ms)

vampire found a proof...

vampire: Try this: by (simp add: mult_mono') (4 ms)

spass found a proof...

verit found a proof...

verit: Duplicate proof

zipperposition found a proof...

e found a proof...

e: Duplicate proof

zipperposition: Try this: using mult_le_mono by blast (1 ms)

spass: Try this: using mult_le_mono by presburger (1 ms)

Done
```

从上往下读输出。“Sledgehammering...”表示证明器已经启动。每条“… found a proof...”表示某个证明器找到了证明。该证明器的建议紧随其后或出现在几行之后，格式为“prover: Try this: …”（证明器名称：试一试……），括号中给出检查所建议的证明花了多长时间。“Duplicate proof”（重复的证明）表示其他证明器已经给出过同样的建议。“Done”（完成）表示所有证明器都已结束。在 Isabelle/jEdit 中，点击建议即可插入。选一个简短、检查起来又快的证明，用它替换 `sledgehammer` 那一行。这里 cvc5 的建议正是你在第 9.6 节中自己找到的证明：

```isabelle
  by (simp add: mult_le_mono)
```

无论选择哪条建议，都是由一个 Isabelle 方法完成证明，这个例子里是 `simp`。内核检查每一步。`sledgehammer` 命令本身不证明任何东西，得到证明后就把它删掉。

当目标可由少数库事实推导得出且其他方法无法处理时，Sledgehammer 表现最佳。两个长度相同且可交换的日志段相等：`⟦es @ fs = fs @ es; length es = length fs⟧ ⟹ es = fs`。`blast` 在此目标上失败，`simp` 和 `auto` 表现更差：它们运行直至 Isabelle 内存耗尽。化简器使用库中的化简规则 `append_eq_append_conv`（它给出了两个列表拼接表达式相等的条件）重写第一个假设，得到 `es = fs ∧ fs = es`。随后，它将这两个等式作为重写规则，反复将 `es` 转化为 `fs`，并将 `fs` 还原为 `es`。Sledgehammer 将相同的库引理作为事实而非重写规则使用，并建议如下证明：

```isabelle
lemma "⟦es @ fs = fs @ es; length es = length fs⟧ ⟹ es = fs"
  by (metis append_eq_append_conv)
```

你可能未曾想到以这种方式使用引理，但 Sledgehammer 找到了它。

Isabelle/jEdit 窗口底部还有一个 **Sledgehammer** 面板。将光标放在证明中，点击 **Apply**，证明器就会在后台运行，你可以继续工作。结果出现在面板中，点击一个证明就能把它插入文本。**Provers:**（证明器）输入框列出要运行的证明器，点击 **Cancel**（取消）可以停止它们。

::: tip
Sledgehammer 在小型一阶目标上表现最佳。先用 `simp` 或 `auto` 进行化简，再对剩余部分调用 Sledgehammer。它不进行归纳，因此对于涉及所有列表的声明，需自行启动归纳，并对各情况调用 Sledgehammer。选项置于方括号中，例如 `sledgehammer [timeout = 60]` 可将证明器超时时间设为 60 秒而非默认的 30 秒。
:::

::: trouble
- **在 Windows 上，没有证明器启动，或出现某个证明器启动失败的消息。** 模块 1 提到过，Windows Defender 可能会阻止 Isabelle 的外部证明器运行。请查阅 Isabelle 官方安装页面中关于 **Virus & threat protection**（病毒和威胁防护）的建议，再重新运行 Sledgehammer。
- **没有证明器找到证明。** 目标可能是假的，用 `quickcheck` 和 `nitpick` 检查一下。证明也可能需要归纳法，或需要库中没有的引理。如果缺少引理，先证明它。还有一种可能是证明器需要更多时间，可以试试 `sledgehammer [timeout = 120]`。
- **建议的 `metis` 调用失败或运行时间过长。** 试试列表中的另一条建议。
:::

## 当自动化失败时 {#strategy}

不存在一种算法，能对每个逻辑目标都在有限时间内给出正确的是非判断。单是一阶逻辑的有效性就已经不可判定了（模块 3）。原则上，系统地搜索证明仍可以枚举出所有可推导的定理，只是遇到无法推导的目标时，搜索可能永远不会停止。实际使用的自动化工具会限制搜索范围，因此有些你能证明的目标，它们也会失败。遇到这种情况时，可以大致按以下顺序试一试。

1. **断言成立吗？** 运行 `quickcheck` 和 `nitpick`。如果有一个工具找到了确凿的反例，就应当修改断言本身。
2. **化简并查看结果。** 执行 `apply auto`（或 `apply simp`），仔细读一读剩下的子目标，就能看出工具还有哪些工作没能完成。
3. **展开定义。** `definition` 引入的等式默认不属于化简规则。用 `simp add: f_def` 加入所需的等式。
4. **拆分情形。** 结论中的 `case` 可以用 `split: t.split` 拆分。假设中的 `if` 或 `case` 则分别用 `split: if_splits` 或 `split: t.splits`。
5. **使用归纳法。** 如果断言涉及某个递归类型的所有值，而且用到了递归函数，先做归纳，再让自动化工具分别处理各种情形。
6. **查找或证明引理。** 用 `find_theorems` 搜索。如果库中没有合适的引理，把缺少的那一步单独写成一条引理，先证明它。
7. 对剩下的目标**试用 Sledgehammer**。
8. 根据目标类型**换一种方法**（图 9.3）。

::: figure id=fig-09-3
根据目标类型选择优先尝试的方法。首选方法失败时，先读剩下的子目标，再依次尝试上面的步骤。
:::

::: example 运用步骤 1、2、4 和 5
证明文档所有者可以管理它：如果 `owner es = Some v` 则 `allows es v Admin`。

步骤 1：`quickcheck` 在搜索范围内未找到反例；预期含义也表明该命题为真。步骤 5：`owner` 和 `allows` 均为列表上的递归函数，因此先对列表做归纳。步骤 2：令 `auto` 尽其所能。

```isabelle
lemma owner_admin: "owner es = Some v ⟹ allows es v Admin"
  apply (induction es)
  apply auto
```

```output state
proof (prove)
goal (2 subgoals):
 1. ⋀a b es.
       ⟦owner es = Some v ⟹ False;
        (if b = Admin then Some (fst (a, b)) else owner es) = Some v;
        ¬ allows es v Admin⟧
       ⟹ a = v
 2. ⋀a b es.
       ⟦owner es = Some v ⟹ False;
        (if b = Admin then Some (fst (a, b)) else owner es) = Some v;
        ¬ allows es v Admin⟧
       ⟹ b = Admin
```

基础情形已经得证。归纳步骤仍有两个子目标，且两者在假设中均包含 `if`：`auto` 将有序对 `a` 拆分为 `a` 和 `b`，但未处理 `owner` 定义中的 `if`。第 4 步说明了操作：假设中的 `if` 需要 `split: if_splits`。

```isabelle
  oops

lemma owner_admin: "owner es = Some v ⟹ allows es v Admin"
  apply (induction es)
  apply (auto split: if_splits)
  done
```
:::

这个引理马上就能用于下一个命题。只有有权管理文档的人才能删除该文档：

```isabelle
lemma "may_delete u es ⟹ allows es u Admin"
  by (simp add: may_delete_def owner_admin split: option.splits)
```

该证明联合使用步骤 3、4 和 6：它展开 `may_delete`，拆分假设中的 `case`，并使用上述引理。

::: keyidea
自动化失败的原因往往可以从剩余的子目标、反例或跟踪信息中看出来。尝试其他方法之前，先读一读这些信息。通常，你需要展开一个定义、拆分情形、使用归纳法，或先证明一条引理。
:::

## 小结 {#summary}

- 化简器用有方向的等式进行重写，通常先重写内层的项。同余规则控制化简器如何进入子项。目标一旦重写成 `True` 就得证了。化简规则集包括 `fun` 生成的等式、`datatype` 证明的事实和标有 `[simp]` 的引理。`definition` 引入的等式默认不在其中。
- `simp add:`、`simp del:` 和 `simp only:` 只改变一次调用所用的规则。`simp_all` 作用于所有子目标。`[simp]` 和 `declare … [simp]` 则改变化简规则集。
- 化简器只有证明了条件规则的条件，才会应用这条规则。子目标的假设也会变成重写规则。
- 在结论中，`if` 会自动拆分，`case` 需要 `split: t.split`。在假设中，拆分两者分别需要 `if_splits` 和 `t.splits`。
- 重写可能陷入循环，尽量让等式右边比左边简单。交换律这类置换规则是安全的，因为 Isabelle 只在给项排序时才应用它们。用 `using [[simp_trace]]` 可以查看各步重写。
- `blast` 搜索一阶逻辑、集合与关系的证明。`auto` 对所有子目标进行化简和推理，留下未能证明的部分。`force` 和 `fastforce` 结合搜索与重写。`clarsimp` 用来整理目标。
- `linarith` 能证明线性算术目标，但不能处理 `nat` 和 `int` 上的全部线性算术。`presburger` 可以判定整数和自然数上的线性算术，包括整除和量词。`arith` 会尝试这两种方法。允许变量相乘的整数算术不可判定，可以借助库引理证明具体的目标。
- `find_theorems` 和 `find_consts` 搜索库；Quickcheck 和 Nitpick 搜索反例。
- Sledgehammer 借助外部证明器找出证明所需的事实，再重构证明，交给内核检查。
- 自动化失败时，先检验断言，读一读剩余目标，再考虑展开定义、拆分情形、做归纳、查找或证明引理，以及尝试 Sledgehammer。

## 练习 {#exercises}

:::: exercise 哪个工具？ {#ex-9-1} ★
对于每个目标，写出你会先尝试哪种方法，并说明理由。然后在 Isabelle 中核对你的答案。

1. `rev (rev xs @ ys) = rev ys @ xs`
2. `⟦A ⊆ B; B ∩ C ⊆ D⟧ ⟹ A ∩ C ⊆ D`
3. `⟦(a::int) < b; b < c⟧ ⟹ a + 2 ≤ c`
4. `(n::nat) mod 4 = 1 ⟹ n mod 2 = 1`
5. `allows es u Admin ⟹ allows es u Write`

::: solution
1. `simp`：这是关于库函数 `rev` 的等式，化简规则集中已有相关规则。
2. `blast`：只需对集合进行逻辑推理。
3. `linarith`：这是线性算术。对于整数，`a < b` 能推出 `a + 1 ≤ b`，`linarith` 可以用到这一点。
4. `presburger`：用 `mod` 对常数取余属于 Presburger 算术。论证需要用到 `4 * q + 1` 是奇数这一事实，这超出了 `linarith` 的能力范围。
5. `quickcheck`：只授予 `Admin` 权限的 ACL 就是一个反例，因此没有任何方法能证明这个断言。

```isabelle
lemma "rev (rev xs @ ys) = rev ys @ xs"
  by simp

lemma "⟦A ⊆ B; B ∩ C ⊆ D⟧ ⟹ A ∩ C ⊆ D"
  by blast

lemma "⟦(a::int) < b; b < c⟧ ⟹ a + 2 ≤ c"
  by linarith

lemma "(n::nat) mod 4 = 1 ⟹ n mod 2 = 1"
  by presburger

lemma "allows es u Admin ⟹ allows es u Write"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  es = [(a⇩1, Admin)]
  u = a⇩1
```
:::
::::

:::: exercise 手动重写 {#ex-9-2} ★
用 `revoke` 和 `allows` 的定义等式以及 `fst (a, b) = a`、`(x = x) = True` 和 `(if True then s else t) = s` 这三条定律，手工把 `allows (revoke u [(u, Read)]) u Read` 重写为 `False`。写出每一步及其使用的规则。然后在 Isabelle 中用 `simp only:` 确认这些规则已经足够。关于 `fst` 和 `if` 的两条定律分别叫作 `fst_conv` 和 `if_True`。

::: solution
先处理内部部分：

1. `revoke u [(u, Read)]` 匹配 `revoke` 的第二个等式，其中 `(u, Read)` 对应 `e`，`[]` 对应 `es`。它变为 `if fst (u, Read) = u then revoke u [] else (u, Read) # revoke u []`。
2. 现在处理这个新项的各部分。在条件中，`fst (u, Read)` 通过 `fst_conv` 变为 `u`，然后 `u = u` 通过 `(x = x) = True` 变为 `True`。在两个分支中，`revoke u []` 通过 `revoke` 的第一个等式变为 `[]`。
3. `if True then [] else [(u, Read)]` 通过 `if_True` 变为 `[]`。
4. `allows [] u Read` 通过 `allows` 的第一个等式变为 `False`。

```isabelle
lemma "allows (revoke u [(u, Read)]) u Read = False"
  by (simp only: revoke.simps allows.simps fst_conv simp_thms if_True)
```

第 4 步之后，引理变成了 `False = False`，`simp_thms` 中的 `(x = x) = True` 再把它化简成 `True`。（换一种重写顺序，例如先判断 `if` 的条件再化简分支，也会得到相同的结果。）
:::
::::

:::: exercise 为什么 simp 失败了？ {#ex-9-3} ★
下面三个引理都成立，但给出的证明方法都会失败。在 Isabelle 中逐一尝试 `by simp`（第二题用指定的变体），读懂提示，说明失败的原因并修正证明。

1. `set (grant u p es) = insert (u, p) (set es)`
2. `may_delete u es ⟹ owner es ≠ None`，将 `by simp` 替换为 `by (simp add: may_delete_def)`
3. `x ∈ set (revoke u es) ⟹ fst x ≠ u`

::: solution
1. “Failed to apply initial proof method”。没有适用的规则。`grant` 用定义引入，化简器不会自动展开它，也没有关于 `set (grant u p es)` 的化简规则。（`allows_grant` 说的是 `allows`，与 `set` 无关。）加上 `grant_def` 即可。
2. “Failed to finish proof”。剩下的目标在假设中含有对 `owner es` 做情形分析的 `case`。要拆分假设里的这个 `case`，用 `split: option.splits`。
3. “Failed to apply initial proof method”。该断言涉及所有列表并包含递归函数 `revoke`，因此归纳法是合适的下一步。在归纳步骤中，`revoke` 的 `if` 出现在假设中，这需要 `split: if_splits`。

```isabelle
lemma "set (grant u p es) = insert (u, p) (set es)"
  by (simp add: grant_def)

lemma "may_delete u es ⟹ owner es ≠ None"
  by (simp add: may_delete_def split: option.splits)

lemma "x ∈ set (revoke u es) ⟹ fst x ≠ u"
  by (induction es) (auto split: if_splits)
```
:::
::::

:::: exercise 撤销的更多定律 {#ex-9-4} ★★
证明下面三条定律。有些需要归纳法，请按情形选用 `simp` 或 `auto` 证明各个子目标。

1. `revoke u (grant u p es) = revoke u es`
2. `revoke u (revoke v es) = revoke v (revoke u es)`
3. `length (revoke u es) ≤ length es`

::: solution
第一条不需要归纳，只要展开 `grant` 的定义即可。第二条和第三条可以对列表做归纳，得到关于递归调用的事实。`revoke` 含有一个 `if`，化简器会拆分它。

```isabelle
lemma "revoke u (grant u p es) = revoke u es"
  by (simp add: grant_def)

lemma revoke_commute: "revoke u (revoke v es) = revoke v (revoke u es)"
  by (induction es) auto

lemma "length (revoke u es) ≤ length es"
  by (induction es) auto
```

在第三条定律的归纳步骤中，拆分 `if` 之后，需要从归纳假设 `length (revoke u es) ≤ length es` 推出 `length (revoke u es) ≤ Suc (length es)`。这是线性算术，`auto` 就能完成。
:::
::::

:::: exercise 拆分 case 表达式 {#ex-9-5} ★★
定义一个函数 `latest :: "'u acl ⇒ ('u × perm) option"`，在 `definition` 中使用 `case` 表达式。对于非空列表，它返回用 `Some` 包装的第一个条目，对于空列表则返回 `None`。然后证明：

1. `latest (grant u p es) = Some (u, p)`
2. `(latest es = None) = (es = [])`

::: solution
```isabelle
definition latest :: "'u acl ⇒ ('u × perm) option" where
  "latest es = (case es of [] ⇒ None | e # _ ⇒ Some e)"

lemma "latest (grant u p es) = Some (u, p)"
  by (simp add: latest_def grant_def)

lemma "(latest es = None) = (es = [])"
  by (simp add: latest_def split: list.split)
```

第一个引理中的列表是 `(u, p) # es`，化简器可以直接化简 `case`，因为数据类型的 `case` 等式本身就是化简规则。第二个引理的列表为变元 `es`，必须用 `list.split` 对 `case` 作情形分析。
:::
::::

:::: exercise 配额算术 {#ex-9-6} ★★
用算术方法证明前三个目标，说明所用方法为什么合适。最后一个目标请用 `find_theorems` 找到所需的引理，再给出证明。

1. `⟦used ≤ quota; quota ≤ used + 5⟧ ⟹ quota - used ≤ (5::nat)`
2. `(x::nat) ≤ y ⟹ 3 * x ≤ 3 * y`
3. `even (n::nat) ⟹ ¬ even (n + 1)`
4. `(x::nat) ≤ y ⟹ x * z ≤ y * z`

::: solution
1. `linarith`：这是涉及 `nat` 上减法的线性算术目标。
2. `linarith`：乘以常数仍是线性运算。
3. `presburger`：`even n` 表示 2 整除 `n`，判断能否被常数整除属于 Presburger 算术。
4. 变量相乘超出了线性算术的范围。`find_theorems "(_::nat) * _ ≤ _ * _" name: mono`（第 9.6 节）能找到 `mult_le_mono1: ?i ≤ ?j ⟹ ?i * ?k ≤ ?j * ?k`，这恰好是所声称的结论。

```isabelle
lemma "⟦used ≤ quota; quota ≤ used + 5⟧ ⟹ quota - used ≤ (5::nat)"
  by linarith

lemma "(x::nat) ≤ y ⟹ 3 * x ≤ 3 * y"
  by linarith

lemma "even (n::nat) ⟹ ¬ even (n + 1)"
  by presburger

lemma "(x::nat) ≤ y ⟹ x * z ≤ y * z"
  by (simp add: mult_le_mono1)
```
:::
::::

:::: exercise 找反例、修正、再证明 {#ex-9-7} ★★
安全审查声称：“如果用户拥有权限 `p`，那么在从角色 `r` 中移除权限 `p` 后，用户仍然拥有 `p`”。在 Isabelle 中形式化为：`(u, p) ∈ UR O RP ⟹ (u, p) ∈ UR O (RP - {(r, p)})`。使用 Nitpick 寻找反例并解释，然后添加使该声明成立的假设，并使用 `blast` 进行证明。

::: solution
```isabelle
lemma "(u::'u, p::perm) ∈ UR O RP ⟹ (u, p) ∈ UR O (RP - {(r::'r, p)})"
  nitpick [card 'u = 1, card 'r = 1]
  oops
```

```output result varies
Nitpicking formula...

Nitpick found a counterexample for card 'r = 1 and card 'u = 1:
  Free variables:
    RP = {(r⇩1, p⇩2)}
    UR = {(u⇩1, r⇩1)}
    p = p⇩2
    r = r⇩1
    u = u⇩1
```

这里 `p₂` 是三种权限之一。用户只有一个角色时，只能通过 `r` 获得 `p`。若 `r` 失去 `p`，用户也随之失去该权限。若 `u` 通过 `r` 以外的某个角色拥有 `p`，则该命题成立：

```isabelle
lemma "⟦(u, r') ∈ UR; (r', p) ∈ RP; r' ≠ r⟧ ⟹ (u, p) ∈ UR O (RP - {(r, p)})"
  by blast
```
:::
::::

:::: exercise 一个不变式 {#ex-9-8} ★★★
如果每个有写权限的用户也都有读权限，就称这个 ACL 是良构的（well formed）：

```isabelle
definition wf_acl :: "'u acl ⇒ bool" where
  "wf_acl es = (∀u. allows es u Write ⟶ allows es u Read)"
```

1. 证明 `revoke` 保持 ACL 良构：`wf_acl es ⟹ wf_acl (revoke u es)`。
2. 用 Quickcheck 找出一个反例，说明 `grant u Write` 不一定能保持 ACL 的良构性。
3. 证明同时授予 `Read` 和 `Write` 能保持 ACL 的良构性：`wf_acl es ⟹ wf_acl (grant u Read (grant u Write es))`。

::: solution
```isabelle
lemma "wf_acl es ⟹ wf_acl (revoke u es)"
  by (simp add: wf_acl_def allows_revoke)
```

展开定义后，`allows_revoke` 重写了两处 `allows (revoke u es) w …`。假设是一个用 `∀` 量化的蕴涵式 `⟶`，它会变成一条条件重写规则，完成证明（第 9.3 节）。

```isabelle
lemma "wf_acl es ⟹ wf_acl (grant u Write es)"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  es = []
  u = a⇩1
```

空列表良构，但在单独授予 `Write` 后，用户可写不可读。

```isabelle
lemma "wf_acl es ⟹ wf_acl (grant u Read (grant u Write es))"
  by (simp add: wf_acl_def)
```

展开后，`allows_grant` 将每个用户 `w` 与两个新条目进行比较；对于 `w = u`，`Write` 和 `Read` 均成立；对于任何其他用户，旧列表决定两者，且假设（再次为条件规则）完成证明。
:::
::::

:::: exercise 循环与顺序 {#ex-9-9} ★★★
1. 库中的引理 `rev_append` 是一条化简规则：`rev (xs @ ys) = rev ys @ rev xs`。说明如果你也将 `rev ys @ rev xs = rev (xs @ ys)` 声明为化简规则，将会发生什么。
2. 用 `simp only:` 和一条库规则证明 `insert a (insert b (insert c A)) = insert c (insert a (insert b A))`，并解释为什么化简器会停下来。

::: solution
1. 两条规则互相抵消：`rev (xs @ ys)` 被重写成 `rev ys @ rev xs`，然后又被改回原式，如此循环下去。两条规则都不是置换规则（其两侧为不同的项，而非通过交换变量得到的相同项），因此有序重写不适用，且化简器会陷入循环。
2. `insert_commute` 是置换规则。只有当重写的结果按项的固定顺序变得更小时，Isabelle 才应用这条规则。因此，它会像冒泡排序一样将插入的元素排好序，排好后就会停下来。等式两边最终得到相同的有序形式。

```isabelle
lemma "insert a (insert b (insert c A)) = insert c (insert a (insert b A))"
  by (simp only: insert_commute)
```
:::
::::

## 自测题 {#quiz}

```quiz
? 在将 `allows_grant` 声明为化简规则之前，为什么对 `allows (grant u Read es) u Read` 使用 `by simp` 会失败，而 `by (simp add: grant_def)` 能成功？
- [ ] `simp` 无法处理列表
- [ ] `grant_def` 是一个条件规则
- [x] `grant` 用 `definition` 定义，其定义等式默认不会成为 化简规则
- [ ] `simp` 仅使用在同一理论中以 `[simp]` 编写的规则
> `fun` 生成的等式和许多库引理是化简规则。`definition` 默认不注册其等式；在需要时提供或注册其 `_def` 定理。

? 化简规则具有形式 `v ≠ u ⟹ allows (revoke u es) v p = allows es v p`。`simp` 在何时对 `allows (revoke a es) b Read` 使用它？
- [x] 仅当它能证明 `b ≠ a` 时，例如能从子目标的假设推出这个条件时
- [ ] 始终，因为左侧匹配
- [ ] 从不，因为条件规则仅由 `auto` 使用
- [ ] 仅当你用 `simp add:` 显式加入该规则时
> 条件规则仅在化简器通过化简证明其条件实例后应用。

? 调用 `simp add: add.commute`，将交换律 `x + y = y + x` 加入 化简规则集。为何 `simp` 不会陷入循环？
- [ ] Isabelle 在 100 步后停止所有化简
- [ ] 它仅从右到左使用
- [x] 它具有置换性，且 Isabelle 仅在项的固定顺序下结果更小时应用它
- [ ] `simp` 从不使用关于 `+` 的规则
> 有序重写仅在规则使项进入有序状态时才应用置换规则，因此该规则对操作数排序一次后便停止。

? 哪种方法适用于涉及集合与关系、包含全称量词 ∀ 与存在量词 ∃ 且无算术运算的目标？
- [ ] `linarith`
- [x] `blast`
- [ ] `simp only:`
- [ ] `presburger`
> `blast` 搜索一阶逻辑，其中集合与关系的规则已内置。

? `linarith` 在 `(x::nat) ≤ y ⟹ x * x ≤ y * y` 上失败。原因是什么？
- [ ] 目标是假的
- [ ] `linarith` 仅适用于整数
- [ ] 目标需要 `presburger`
- [x] 目标对两个变量进行乘法运算，因此不属于线性算术
> 线性算术仅允许乘以固定数。形如 `mult_le_mono` 的引理可处理此非线性目标；不可判定性排除了能判定每个非线性整数算术目标的算法。

? Sledgehammer 建议了一个使用两条库引理的证明 `by (metis …)`。为何你能信任所得定理？
- [ ] 由于外部证明器是经过验证的程序
- [ ] 因为多个证明器达成一致
- [ ] 因为 Sledgehammer 会双重检查翻译
- [x] 因为 `metis` 在 Isabelle 内部构建证明，且内核检查每一步
> 外部证明器仅指出所需的事实。证明本身由 `metis` 再次找到并由内核检查，如同其他每个方法一样。
```
