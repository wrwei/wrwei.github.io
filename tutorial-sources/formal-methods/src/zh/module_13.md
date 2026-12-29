---
title: 系统建模：状态机与不变式
part: 4
lead: 用状态机描述系统并在 Isabelle 中证明安全性质。定义状态、事件、守卫条件和效果，刻画可达状态，用不变式证明坏状态不可达。你还将加强本身不具备归纳性的不变式，把反例写成轨迹，并把抽象模型上已证明的性质传递到更具体的模型。
minutes: 230
needs: 模块 1–12，尤其是模块 4（关系与 `r⇧*`）、模块 5（不变式）、模块 10（Isar）、模块 11（归纳定义与规则归纳）和模块 12（抽象函数）
goals:
  - 把系统建模为状态机：它有状态、初始状态，以及带守卫条件和效果的事件
  - 用 `inductive` 定义模型的迁移和可达状态，并把可达性与 `r⇧*` 联系起来
  - 借助不变式用规则归纳证明安全性质，并加强本身不具备归纳性的不变式
  - 用 Quickcheck 或 Nitpick 找出一次破坏有缺陷设计的运行，把它读作一条轨迹，并修正设计
  - 证明一个具体模型精化了一个抽象模型，从而使抽象模型的不变式在具体模型中成立
  - 区分安全性与活性，并说出检查活性的工具
imports: Main
---

## 响应事件的系统 {#machines}

模块 12 验证的程序都在计算一个结果。例如，输入一个列表，程序返回排好序的列表，或者输入一棵树和一个键，程序返回一棵新树。规约描述了输出与输入之间的关系。交通信号灯控制器、电梯、网络协议、银行和操作系统则往往要一直运行下去。它们保存着**状态**，并对各种**事件**作出响应，例如有人按下按钮、计时器到时或收到消息。一个关键问题是，系统有没有可能进入坏状态？两列火车占用同一段轨道、电梯开着门移动、两个进程同时持有同一把锁，都是坏状态。无论怎样从守卫条件成立的事件中作选择，无论系统运行多久，都绝不能到达这样的状态。

本模块把这样的系统描述为**状态机**（state machine），并在 Isabelle 中证明没有哪个可达状态是坏的。所用的方法是模块 5 的不变式，现在用在有许多事件的系统上，再加上模块 11 的归纳定义（inductive definition）和规则归纳（rule induction）。

先从一个小系统开始：电梯的门。门是打开的、正在关闭的或已关闭的，电梯要么在移动，要么没有在移动。可能发生的事件有五个。每个事件都有一个**守卫条件**（guard），即关于当前状态的一个条件，说明这个事件什么时候可以发生；还有一个**效果**（effect），说明这个事件怎样改变状态。

::: example 电梯门
状态由两部分组成：门（Open、Closing 或 Closed，即打开、正在关闭或已关闭），以及电梯是否在移动。初始时门是关闭的，电梯静止不动。

| 事件 | 守卫条件：何时可以发生 | 效果 |
|---|---|---|
| open | 电梯没有在移动 | 门变为 Open |
| close | 门是 Open | 门变为 Closing |
| shut | 门是 Closing | 门变为 Closed |
| start | 门是 Closed | 电梯开始移动 |
| stop | 任何时候 | 电梯停下 |

事件 *shut* 表示门的机械装置报告门已经完全关好。*open* 的守卫条件允许门在关闭的过程中重新打开，就像有人走进来时真实的电梯门所做的那样。
:::

模块 4 介绍过状态机，用的例子是一扇门和它的锁，并用闭包 `r⇧*` 求出了它的可达状态。本模块沿用同样的定义，并用事件来描述每一步。

::: definition 状态机
**状态机**，又称**迁移系统**（transition system），由一个**状态**集合、一个**初始状态**（initial state）集合和一个**迁移关系**（transition relation）组成：$s \to t$ 表示机器可以一步从状态 $s$ 到达状态 $t$。在本模块中，每一步都由**事件**来描述。当一个事件的**守卫条件**在状态 $s$ 中成立时，这个事件就可以在 $s$ 中发生，并到达由它的**效果**给出的状态。
:::

::: definition 运行、轨迹与可达状态
一次**运行**（run）是从某个初始状态出发、遵循迁移关系的有限或无限状态序列 $s_0 \to s_1 \to s_2 \to \dots$。**事件轨迹**（event trace）记录这次运行的事件。有限运行对应有限列表，无限运行对应无限序列。给定初始状态，若各事件的效果是确定的，事件序列就确定了状态序列。非确定性状态机未必如此。若存在一次有限运行到达某个状态，就称该状态**可达**（reachable）。
:::

下面是电梯从初始状态开始的一次运行，箭头上方写着事件：

$$
(\mathit{Closed}, \text{静止}) \xrightarrow{\ \mathit{open}\ } (\mathit{Open}, \text{静止})
\xrightarrow{\ \mathit{close}\ } (\mathit{Closing}, \text{静止}) \xrightarrow{\ \mathit{shut}\ }
(\mathit{Closed}, \text{静止}) \xrightarrow{\ \mathit{start}\ } (\mathit{Closed}, \text{移动})
$$

它的轨迹是 *open, close, shut, start*。这台状态机有 $3 \times 2 = 6$ 个状态，其中四个是可达的。另外两个正是危险的状态：

| 门 | 电梯 | 可达吗？ |
|---|---|---|
| Closed | 静止 | 是，它就是初始状态 |
| Open | 静止 | 是，经过 *open* |
| Closing | 静止 | 是，经过 *open*、*close* |
| Closed | 移动 | 是，经过 *start* |
| Open | 移动 | 否 |
| Closing | 移动 | 否 |

为什么门开着或正在关闭时电梯都不能移动？这里只需手工检查六个状态和各个事件。真实控制器的状态多得多，带计数器或队列的模型甚至可能有无穷多个状态。有限状态**模型检测器**（model checker）可以逐一分析可达状态，也可以用符号表示成组处理（模块 1）。归纳法适用于有限和无限状态空间。关键在于找到合适的不变式，这正是本模块要讲的方法。

::: note
建立模型，就是决定舍弃什么。电梯模型里没有楼层，没有乘客，没有电动机，也没有时间。关于模型的证明，对模型舍弃的东西什么也说明不了；正如模块 1 所说，证明表明的是模型满足它的规约，只有确认（validation）才能表明模型和规约描述的确实是真实的电梯。根据你想证明的性质来决定模型里放进什么：这里就是门和电梯的移动。
:::

## Isabelle 中的状态机 {#lift}

在 Isabelle 中，用你熟悉的类型描述状态，用一个归纳定义（模块 11）描述迁移，再用另一个归纳定义描述可达状态。电梯的一个状态是一个有序对：门，以及一个布尔值，电梯移动时它为 `True`。

```isabelle
datatype door = Open | Closing | Closed

inductive lstep :: "door × bool ⇒ door × bool ⇒ bool" where
  open_door:  "¬ m ⟹ lstep (d, m) (Open, m)"
| close_door: "d = Open ⟹ lstep (d, m) (Closing, m)"
| shut_door:  "d = Closing ⟹ lstep (d, m) (Closed, m)"
| start_lift: "d = Closed ⟹ lstep (d, m) (d, True)"
| stop_lift:  "lstep (d, m) (d, False)"
```

`lstep s t` 表示从状态 `s` 走一步可以到达状态 `t`：它就是迁移关系。每条规则对应例 13.1 中的一个事件。规则的前提是相应事件的守卫条件；结论把事件发生前的状态和发生后的状态联系起来，效果就是两者之间的差别。规则 `start_lift` 读作：如果门是关闭的，那么一步就可以从 `(d, m)` 到达 `(d, True)`，也就是门不变，电梯在移动。规则 `stop_lift` 没有前提，因为随时都可以停下。

可达状态就是从初始状态出发、经过任意多步所能得到的状态：

```isabelle
inductive lreach :: "door × bool ⇒ bool" where
  init: "lreach (Closed, False)"
| step: "lreach s ⟹ lstep s t ⟹ lreach t"
```

规则 `init` 说明初始状态可达。规则 `step` 说明从可达状态出发，走一步到达的状态仍然可达。除此之外没有别的可达状态，因为归纳定义给出的是对这些规则封闭的最小谓词（模块 11）。每次有限运行都给出了终点可达的一个推导。对于无限运行，每个有限前缀也都有这样的推导。下面用 Isar（模块 10）一步步写出到达 `(Closing, False)` 的过程：

```isabelle
lemma "lreach (Closing, False)"
proof -
  have "lreach (Closed, False)" by (rule lreach.init)
  moreover have "lstep (Closed, False) (Open, False)" by (rule open_door) simp
  ultimately have "lreach (Open, False)" by (rule lreach.step)
  moreover have "lstep (Open, False) (Closing, False)" by (rule close_door) simp
  ultimately show "lreach (Closing, False)" by (rule lreach.step)
qed
```

每个 `lstep` 事实是这次运行中的一个事件，用相应的规则来证明：`rule open_door` 留下守卫条件 `¬ False` 待证，由 `simp` 证明。每个 `ultimately` 都用规则 `lreach.step` 把这一步加到运行上。

要证明关于**每一个**可达状态的事情，你需要 `lreach` 的归纳规则（induction rule）：

```isabelle
thm lreach.induct
```

```output result
⟦lreach ?x; ?P (Closed, False); ⋀s t. ⟦lreach s; ?P s; lstep s t⟧ ⟹ ?P t⟧
⟹ ?P ?x
```

把它当作模块 5 的不变式方法来读。要证明性质 `?P` 在每个可达状态 `?x` 中都成立，就证明它在初始状态中成立，并且从一个满足 `?P` 的可达状态走一步，到达的状态也满足 `?P`。第 13.3 节会用到这条规则。

### 可达性是一种闭包 {#closure}

你在模块 4 中见过关系 `r` 的自反传递闭包（reflexive–transitive closure）`r⇧*`：它由这样的有序对 `(a, b)` 组成，从 `a` 出发，经过零步或多步 `r` 可以到达 `b`。电梯的可达状态，就是使 `((Closed, False), s)` 属于单步关系的闭包的那些状态 `s`。Isabelle 证明了这两个定义是一致的：

```isabelle
lemma lreach_rtrancl: "lreach s ⟷ ((Closed, False), s) ∈ {(s, t). lstep s t}⇧*"
proof
  assume "lreach s"
  then show "((Closed, False), s) ∈ {(s, t). lstep s t}⇧*"
    by induction (auto intro: rtrancl_into_rtrancl)
next
  assume "((Closed, False), s) ∈ {(s, t). lstep s t}⇧*"
  then show "lreach s"
    by induction (auto intro: lreach.intros)
qed
```

`{(s, t). lstep s t}` 是写成有序对集合的单步关系，`⇧*`（输入 `^*`）是闭包。在两半证明中，`then` 都把假设传给 `induction` 方法，于是这个方法不需要参数：它用这个事实自己的归纳规则对这个事实做归纳。前一半是对 `lreach s` 的规则归纳。后一半是对闭包的归纳，用的是库中的规则 `rtrancl_induct`。库中的规则 `rtrancl_into_rtrancl` 在一条路径的末尾加上一步，就像 `lreach.step` 那样。

你也可以直接使用 `r⇧*`。而像 `lreach` 这样自己写的定义，它的归纳规则恰好有不变式方法的两种情形，情形的名字由你来取，并且初始状态直接写在定义里。模块 11 定义可达性时，则是把那一步放在前面（`steps`）。对不变式来说，把那一步放在末尾更方便：这样，归纳假设说的就是最后一步**之前**的状态，与不变式方法完全一致，而初始状态保持固定。如果把那一步放在前面，对从某一个初始状态出发的运行做规则归纳，就会遇到模块 11 中 `steps move Done s` 遇到的问题：归纳规则会把运行的起点换成一个变量。

## 安全性质与不变式 {#invariants}

你希望电梯具有的性质是：除非门已经关闭，否则它永远不会移动。这类性质有一个专门的名字。

::: definition 安全性质
**安全性质**（safety property）说的是：坏事永远不会发生。在本模块中，坏事就是坏状态，所以安全性质是状态的一个性质，它必须在每个可达状态中都成立。如果一次运行到达了一个使它不成立的状态，这次运行就是它的一个**反例**（counterexample）。
:::

::: definition 不变式与归纳不变式
如果状态的一个性质 $I$ 在每个可达状态中都成立，它就是状态机的一个**不变式**（invariant）。如果 $I$ 在每个初始状态中都成立，并且从每个满足 $I$ 的状态出发，每一步都到达一个满足 $I$ 的状态，那么 $I$ 是**归纳的**（inductive）。
:::

模块 5 把一个初始时成立、并被每一步保持的性质称为不变式，那正是这里的第二个概念。从现在起，两者的区别很重要：每个归纳的性质都是不变式，但第 13.5 节会给出一个不是归纳的不变式。

::: fact 归纳不变式在每个可达状态中都成立
如果 $I$ 是归纳的，那么 $I$ 在每个可达状态中都成立。
:::

证明是对可达性的规则归纳：$I$ 在初始状态中成立，而关于一步的那条规则把 $I$ 从一个可达状态传到下一个状态。在 Isabelle 中，把电梯的安全性质写成状态的函数，然后开始规则归纳：

```isabelle
fun lift_ok :: "door × bool ⇒ bool" where
  "lift_ok (d, m) = (m ⟶ d = Closed)"

lemma lift_safe: "lreach s ⟹ lift_ok s"
  apply (induction rule: lreach.induct)
```

```output state
proof (prove)
goal (2 subgoals):
 1. lift_ok (Closed, False)
 2. ⋀s t. ⟦lreach s; lift_ok s; lstep s t⟧ ⟹ lift_ok t
```

子目标 1 是基础情形（base case）：初始状态是安全的。子目标 2 是归纳步骤（induction step）：对于一个安全的可达状态 `s`，以及从 `s` 到 `t` 的一步，状态 `t` 也是安全的。两者都可以由 `lstep` 的规则得出：

```isabelle
  apply (auto elim: lstep.cases)
  done
```

`lstep.cases` 就是模块 11 中的规则反演（rule inversion）：由 `lstep s t`，它为每条规则各产生一种情形，其中 `s` 和 `t` 换成了该规则中的状态，守卫条件则成为一个假设。在五种情形中的四种里，无论原来的状态如何，新状态都是安全的：*open* 要求电梯静止，并让它保持静止；*start* 要求门是关闭的；*shut* 和 *stop* 分别得到关闭的门和静止的电梯。在 *close* 这种情形中，归纳假设（induction hypothesis）就起作用了。门原来是打开的，所以由 `lift_ok s`，电梯没有在移动，于是新状态 `(Closing, False)` 是安全的。这就是不变式证明需要归纳假设的原因：一个让状态的某一部分保持不变的事件，要依靠这一部分本来就是安全的。

这个定理回答了第 13.1 节的问题：

```isabelle
corollary "¬ lreach (Open, True)"
  using lift_safe by force
```

Isabelle 对待 `corollary` 和 `theorem` 与对待 `lemma` 完全一样。这两个词只是向读者说明一个结果所起的作用：定理（theorem）是主要结果，推论（corollary）则直接由某个定理得出。

::: pitfall
要对一个状态变量陈述性质，而不要对一个模式陈述。下面这个版本看起来一样，却会失败：

```isabelle fails
lemma "lreach (d, m) ⟹ m ⟶ d = Closed"
  by (induction rule: lreach.induct) (auto elim: lstep.cases)
```

```output
*** Failed to finish proof⌂:
*** goal (1 subgoal):
***  1. m ⟹ d = Closed
```

剩下的目标是假的：它断言，对于引理中的 `d` 和 `m`，移动中的电梯的门是关闭的。`lreach` 的参数是有序对 `(d, m)`，而不是一个变量，而归纳规则针对的是一个变量状态 `?x`。参数是模式时，`induction` 方法不会把 `d` 和 `m` 换成各条规则中的状态；它们保持原样，于是基础情形要求证明的是关于 `d` 和 `m` 的断言，而不是关于 `(Closed, False)` 的断言。模块 11 在一个常量上遇到过同样的问题。像 `lift_ok` 那样，把性质写成整个状态的函数，归纳就能成功。
:::

## 为人行横道建模 {#crossing}

本模块其余部分只研究一个更大的系统：一个带按钮的人行横道。汽车看的是交通信号灯（绿灯、黄灯、红灯，在 Isabelle 中写作 Green、Amber、Red）；行人看的是行人信号灯（通行或禁止通行，写作 Walk、DontWalk）。控制器应当满足以下需求：

- **R1.** 只有当汽车信号灯是红灯时，行人才可以通行。
- **R2.** 有人按下按钮之后，行人最终能够通行。

R1 是一条安全性质，第 13.5 节到第 13.7 节会证明它。R2 属于另一类性质，第 13.8 节会讨论它。

### 用记录表示状态 {#records}

状态有三部分：汽车信号灯，行人信号灯，以及是否有待处理的请求（按下按钮就将请求标志设为真，直到 `EndWalk` 才清除）。两个部分用有序对就够了。三个或更多部分时，就用**记录**（record）给各部分起名字：记录是一种元组，它的各个分量，即它的**字段**（field），都有名字。

```isabelle
datatype light = Green | Amber | Red
datatype signal = Walk | DontWalk

record crossing =
  cars :: light
  peds :: signal
  req  :: bool
```

`record` 命令定义类型 `crossing`，并为每个字段定义一个选取该字段的函数：如果 `s` 是一个 `crossing` 类型的值，`cars s` 就是它的汽车信号灯。记录值把它的字段列在括号里，例如 `⦇cars = Green, peds = DontWalk, req = False⦈`；`⦇` 输入为 `(|`，`⦈` 输入为 `|)`。记号 `s⦇cars := Amber⦈` 是对一个字段的**更新**（update）：它表示把 `s` 的汽车信号灯改为黄灯、其他字段保持不变所得到的状态。化简器知道这些选择函数（selector）和更新怎样相互作用，所以它会自己把 `cars (s⦇req := True⦈)` 重写成 `cars s`。

```isabelle
definition start :: crossing where
  "start = ⦇cars = Green, peds = DontWalk, req = False⦈"

value "start⦇cars := Amber⦈"
```

```output
"⦇cars = Amber, peds = DontWalk, req = False⦈"
  :: "crossing"
```

::: trouble
更新要用 `:=`。如果用 `=`，Isabelle 会把 `⦇cars = Amber⦈` 读成一个记录值，而记录值必须按 `record` 命令中的顺序列出记录的每一个字段：

```isabelle fails
value "start⦇cars = Amber⦈"
```

```output
*** exception TERM raised⌂:
***   Error in record input: expecting more fields
***   ??.cars = Amber::<position>
```

消息“Error in record input: expecting more fields”（记录输入有误：还需要更多字段）是说记录值缺少字段；`??.cars = Amber` 是 Isabelle 读到的那个字段，以它的内部形式显示。应该写成 `start⦇cars := Amber⦈`。
:::

### 带守卫条件和效果的事件 {#events}

控制器对六个事件作出反应。按下按钮来自外部；其余五个是控制器自己的决定。

| 事件 | 守卫条件 | 效果 |
|---|---|---|
| Press | 任何时候 | 设置请求 |
| ToAmber | 汽车信号灯是绿灯，并且有待处理的请求 | 汽车信号灯变为黄灯 |
| ToRed | 汽车信号灯是黄灯 | 汽车信号灯变为红灯 |
| StartWalk | 汽车信号灯是红灯，行人没有在通行，并且有待处理的请求 | 行人开始通行 |
| EndWalk | 行人正在通行 | 行人停止通行；清除请求 |
| ToGreen | 汽车信号灯是红灯，并且没有待处理的请求 | 汽车信号灯变为绿灯 |

注意这个设计是怎样使用请求的。请求一旦设置，就一直保留到行人通行结束；而只有在没有待处理的请求时，汽车信号灯才会变成绿灯。在电梯的例子中，每个事件是归纳定义中的一条规则。这一次，把守卫条件和效果写成两个函数。函数可以用 `value` 计算，所以你可以运行这个模型，这在第 13.6 节查找错误时会很重要。

```isabelle
datatype event = Press | ToAmber | ToRed | StartWalk | EndWalk | ToGreen

fun guard :: "event ⇒ crossing ⇒ bool" where
  "guard Press s = True"
| "guard ToAmber s = (cars s = Green ∧ req s)"
| "guard ToRed s = (cars s = Amber)"
| "guard StartWalk s = (cars s = Red ∧ peds s = DontWalk ∧ req s)"
| "guard EndWalk s = (peds s = Walk)"
| "guard ToGreen s = (cars s = Red ∧ ¬ req s)"

fun effect :: "event ⇒ crossing ⇒ crossing" where
  "effect Press s = s⦇req := True⦈"
| "effect ToAmber s = s⦇cars := Amber⦈"
| "effect ToRed s = s⦇cars := Red⦈"
| "effect StartWalk s = s⦇peds := Walk⦈"
| "effect EndWalk s = s⦇peds := DontWalk, req := False⦈"
| "effect ToGreen s = s⦇cars := Green⦈"
```

在人行横道模型中，$s \to t$ 当且仅当存在一个事件 `e`，它的守卫条件在 $s$ 中成立，且 $t$ 就是 `effect e s`。函数 `run` 接受一个要尝试的事件列表。守卫条件不成立的事件不能发生，`run` 会跳过这次尝试。从给定的初始状态出发，去掉跳过的尝试，剩下的就是实际的事件轨迹：

```isabelle
fun run :: "event list ⇒ crossing ⇒ crossing" where
  "run [] s = s"
| "run (e # es) s = run es (if guard e s then effect e s else s)"

value "run [Press, ToAmber, ToRed, StartWalk] start"
```

```output
"⦇cars = Red, peds = Walk, req = True⦈"
  :: "crossing"
```

一位行人按下了按钮，汽车信号灯经过黄灯变成红灯，行人开始通行。现在运行同样的几个事件，但不按按钮：

```isabelle
value "run [ToAmber, ToRed, StartWalk] start"
```

```output
"⦇cars = Green, peds = DontWalk, req = False⦈"
  :: "crossing"
```

什么也没有发生。没有请求时，`ToAmber` 的守卫条件为假；而汽车信号灯是绿灯时，`ToRed` 和 `StartWalk` 的守卫条件也为假，所以 `run` 跳过了全部三个事件。图 13.1 展示了运行所能到达的每一个状态。

::: figure id=fig-13-1
人行横道的可达状态以及它们之间的事件。每个方框中的小信号灯显示的是汽车信号灯。粗框是初始状态 `start`。
:::

可达状态的定义方式和电梯一样：一条规则针对初始状态，一条规则针对一个事件：

```isabelle
inductive reach :: "crossing ⇒ bool" where
  init: "reach start"
| step: "reach s ⟹ guard e s ⟹ reach (effect e s)"

thm reach.induct
```

```output result
⟦reach ?x; ?P start; ⋀s e. ⟦reach s; ?P s; guard e s⟧ ⟹ ?P (effect e s)⟧
⟹ ?P ?x
```

这条归纳规则和前面一样有两种情形。在归纳步骤中，事件 `e` 是任意的：证明必须处理守卫条件在某个可达状态中成立的每一个事件。

## 当不变式不是归纳的 {#strengthen}

需求 R1 说：如果行人在通行，那么汽车信号灯是红灯。

```isabelle
definition safe :: "crossing ⇒ bool" where
  "safe s ⟷ (peds s = Walk ⟶ cars s = Red)"
```

### 失败的证明 {#fails}

试试电梯的那种证明。这次用 Isar 来写，初始状态一种情形，事件一种情形，并用 `cases e` 依次考虑每一个事件：

```isabelle fails
theorem "reach s ⟹ safe s"
proof (induction rule: reach.induct)
  case init
  show ?case by (simp add: safe_def start_def)
next
  case (step s e)
  then show ?case by (cases e) (auto simp: safe_def)
qed
```

```output result
*** Failed to finish proof⌂:
*** goal (1 subgoal):
***  1. ⟦reach s; e = ToGreen; cars s = Red; ¬ req s; peds s = Walk⟧ ⟹ False
```

基础情形通过了，六个事件中的五个也通过了。剩下的目标属于 `ToGreen`。把它当作一个状态来读：汽车信号灯是红灯，没有待处理的请求，而行人在通行。这个状态是安全的，因为汽车信号灯是红灯。`ToGreen` 的守卫条件在这个状态中成立，因为汽车信号灯是红灯，并且没有待处理的请求。`ToGreen` 之后，汽车信号灯变成绿灯，而行人还在通行，这就不安全了。所以 `safe` **不是归纳的**：从一个安全的状态走一步，可能到达一个不安全的状态。

你可以直接让 Isabelle 找出这样的一步。下面的引理说，从任何状态出发（无论它是否可达），每个事件都保持 `safe`。用 Quickcheck 来检验它：

```isabelle
lemma "safe s ⟹ guard e s ⟹ safe (effect e s)"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  s = ⦇cars = Red, peds = Walk, req = False⦈
  e = ToGreen
```

像这样破坏归纳步骤的一个状态和一个事件，称为一个**归纳反例**（counterexample to induction）。Isabelle 并不知道这个状态能否出现。有两种可能，它们需要不同的处理：

1. 这个状态是**可达的**。那么有某次运行到达它，接下来再发生 `ToGreen`，就会进入不安全的状态，设计是错的。第 13.6 节展示的就是这种情况。
2. 这个状态是**不可达的**。那么设计很可能是安全的，但 `safe` 太弱，撑不起归纳：它允许一些永远不会出现的状态，而归纳步骤在其中一个状态上失败了。

按目前的定义，归纳谓词 `reach` 没有代码等式（模块 11），Quickcheck 因而无法执行它。可以另写一个判断可达性的过程，或改为搜索事件列表。直接调用则会失败：

```isabelle fails
lemma "reach s ⟹ safe s"
  quickcheck
  oops
```

```output
*** No code equations for reach,
*** requested by dependencies
***
```

Nitpick（模块 9）的工作方式不同：它为这些定义搜索模型，而且能处理归纳定义。让它在可达状态中搜索一个不安全的状态：

```isabelle
lemma "reach s ⟹ safe s"
  nitpick
  oops
```

```output result
Nitpicking formula...

Nitpick found no counterexample
```

Nitpick 在其搜索范围内未报告反例，这并不能确立不可达性。请在纸上推导为何目标状态无法到达。行人仅通过 `StartWalk` 开始行走，其守卫需要请求。在行走期间，请求保持置位，因为只有 `EndWalk` 清除它，且 `EndWalk` 也结束行走。因此在每个可达状态中：*如果行人正在行走，则存在待处理的请求*。目标中的状态恰好违反了这一点。

### 加强不变式 {#strengthen-invar}

把缺少的事实加到你要证明的性质里。新的不变式说：只有当汽车信号灯是红灯，**并且**有待处理的请求时，行人才会通行：

```isabelle
definition invar :: "crossing ⇒ bool" where
  "invar s ⟷ (peds s = Walk ⟶ cars s = Red ∧ req s)"

lemma reach_invar: "reach s ⟹ invar s"
proof (induction rule: reach.induct)
  case init
  show ?case by (simp add: invar_def start_def)
next
  case (step s e)
  then show ?case by (cases e) (auto simp: invar_def)
qed
```

证明和前面一样，这一次却成功了。在纸上检查那个关键的事件：在满足 `invar` 的状态中，`ToGreen` 的守卫条件说没有待处理的请求，所以由 `invar`，行人没有在通行，把汽车信号灯变成绿灯是安全的。其他事件也保持 `invar`：`Press` 只是设置请求；`StartWalk` 需要红灯和请求，并且两者都保持不变；`EndWalk` 结束通行；`ToAmber` 和 `ToRed` 只在汽车信号灯不是红灯时发生，所以由 `invar`，行人没有在通行。安全性随即可得，因为 `invar` 说的比 `safe` 更多：

```isabelle
theorem crossing_safe: "reach s ⟹ safe s"
  using reach_invar by (simp add: invar_def safe_def)
```

人行横道有 $3 \times 2 \times 2 = 12$ 个状态，少到可以全部画出来。图 13.2 展示了这三个状态集合之间的关系。

::: figure id=fig-13-2
人行横道的 12 个状态。6 个可达状态（粗框是 `start`）位于满足 `invar` 的 7 个状态之内，而这 7 个状态又位于满足 `safe` 的 8 个状态之内。没有哪一步会离开 `invar`。从唯一一个满足 `safe` 但不满足 `invar` 的状态（汽车红灯、行人在通行、没有请求）出发，事件 `ToGreen` 会离开 `safe`。
:::

::: keyidea
要证明每个可达状态都是安全的，就在两者之间找一个**归纳不变式**（inductive invariant）：一个状态集合，它包含初始状态，没有哪一步会离开它，并且它只包含安全的状态。可达状态本身就构成这样一个集合，但你很少能给出对它们的描述。安全性质本身往往太大，因为它包含一些不可达的状态，从这些状态走一步就会离开它。**加强**（strengthen）不变式，就是不断添加在每个可达状态中都成立的事实来缩小它，直到没有哪一步能离开它。
:::

检验候选性质在一步迁移后是否保持时，反例可以提示你还要加什么条件。假设设计是安全的。如果某个状态满足候选性质，却能一步走到不安全的状态，那么该状态必不可达。找出一个能排除它、又对所有可达状态成立的事实，用 ∧ 把这个事实加到候选性质中，再试一次。较大的系统可能需要反复加强。仅仅看到某种证明方法失败，还不能断定存在反例。也可能只缺一条引理或更合适的自动化方法。

::: pitfall
- **加入一个假的事实。** 在某个可达状态中不成立的事实，不可能是不变式的一部分：无论你再加多少轮，基础情形或归纳步骤总会失败。先检验一下候选的不变式：对 `reach s ⟹ invar s` 运行 `nitpick`，应当找不到反例。一个为真、但和其余部分合在一起时不被保持的事实，同样会使归纳步骤失败；这时你还需要再加一轮。
- **换用更强的证明方法。** 仅凭 `safe s` 和守卫条件，无法证明下一步仍满足 `safe`。Quickcheck 已经给出了反例。完整的归纳步骤还有前提 `reach s`。要利用它，你需要知道某些对所有可达状态都成立的事实，这正是你在找的不变式。换一种方法或利用已有的可达性引理，也许能解决完整的目标。但去掉 `reach s` 后的保持性断言是假的，任何可靠的方法都证明不了它。
:::

## 反例轨迹 {#traces}

并不是每次证明失败都是因为不变式太弱。有时候是设计错了，这时你会想看看它是怎样出错的。

假设一位同事提议做一处修改：行人一开始通行，请求就已经得到了处理，所以应该由 `StartWalk` 清除请求，而 `EndWalk` 不必再清除。只有两个效果发生了变化：

```isabelle
fun effect_early :: "event ⇒ crossing ⇒ crossing" where
  "effect_early StartWalk s = s⦇peds := Walk, req := False⦈"
| "effect_early EndWalk s = s⦇peds := DontWalk⦈"
| "effect_early e s = effect e s"
```

`fun` 按顺序读取相互重叠的等式，所以最后一个等式涵盖了其余四个事件：对这些事件，`effect_early` 和 `effect` 做的事情一样。像前面那样定义新设计的可达状态：

```isabelle
inductive reach_early :: "crossing ⇒ bool" where
  "reach_early start"
| "reach_early s ⟹ guard e s ⟹ reach_early (effect_early e s)"
```

把第 13.5 节中失败的那个证明用在 `reach_early` 上，它会停在同一个关于 `ToGreen` 的目标上。这一次，Nitpick 找到了一个不安全的可达状态：

```isabelle
lemma "reach_early s ⟹ safe s"
  nitpick [card = 6]
  oops
```

```output result
Nitpicking formula...

Nitpick found a counterexample:
  Free variable:
    s = ⦇cars = Green, peds = Walk, req = False⦈
```

汽车信号灯是绿灯，行人却在通行。选项 `card = 6` 为那些需要 Nitpick 近似或自行选择大小的类型设定一个默认的有限搜索范围。`crossing` 的状态数仍由各字段决定，共有 12 个。Nitpick 仍遵循数据类型的固定结构和各类型单独设置的范围。固定范围只会限制搜索，一般不能保证反例唯一或每次输出相同。若不设置，Nitpick 会尝试多个范围。

Nitpick 给出了坏状态，却没有说明怎样到达那里。要看到这次运行，就改为搜索一个事件列表。像定义 `run` 那样定义 `run_early`，只是换用新的效果，然后问：新设计的每一次运行是否都结束在安全的状态？

```isabelle
fun run_early :: "event list ⇒ crossing ⇒ crossing" where
  "run_early [] s = s"
| "run_early (e # es) s =
     run_early es (if guard e s then effect_early e s else s)"

lemma "safe (run_early es start)"
  nitpick [card = 6]
  oops
```

```output result
Nitpicking formula...

Nitpick found a counterexample:
  Free variable:
    es = [Press, ToAmber, ToRed, StartWalk, ToGreen]
```

这就是一条**反例轨迹**（counterexample trace）：从 `start` 到一个不安全状态的五个事件。用 `value` 重放它，就能看到途中的每一个状态。`take n es` 是 `es` 的前 `n` 个事件，所以下面的列表依次是经过 0、1、……、5 个事件之后的状态：

```isabelle
value "map (λn. run_early (take n [Press, ToAmber, ToRed, StartWalk, ToGreen]) start)
         [0..<6]"
```

```output
"[⦇cars = Green, peds = DontWalk, req = False⦈,
  ⦇cars = Green, peds = DontWalk, req = True⦈,
  ⦇cars = Amber, peds = DontWalk, req = True⦈,
  ⦇cars = Red, peds = DontWalk, req = True⦈,
  ⦇cars = Red, peds = Walk, req = False⦈,
  ⦇cars = Green, peds = Walk, req = False⦈]"
  :: "crossing list"
```

把它当作一个故事来讲：有人按下按钮；汽车信号灯变成黄灯，再变成红灯；行人信号灯显示通行，并且在新设计中，请求被清除了；控制器看到没有请求，就把汽车信号灯变成绿灯，而这时行人还在马路上。

| 经过 | 事件 | cars | peds | 请求 |
|---|---|---|---|---|
| 0 个事件 | | Green | DontWalk | False |
| 1 | Press | Green | DontWalk | True |
| 2 | ToAmber | Amber | DontWalk | True |
| 3 | ToRed | Red | DontWalk | True |
| 4 | StartWalk | Red | Walk | False |
| 5 | ToGreen | Green | Walk | False |

把 4 个事件之后的状态与第 13.5 节失败证明中的目标比较一下：汽车红灯，行人在通行，没有请求。在第 13.4 节的设计中，这个状态不可达，补救的办法是更强的不变式。在新设计中，它是可达的，补救的办法是修正设计：要么像第 13.4 节的设计那样，把请求保留到通行结束；要么在 `ToGreen` 的守卫条件中加上 `peds s = DontWalk`，让控制器自己检查行人信号灯（练习 13.6 要你证明这个修正是有效的）。

::: keyidea
拿到一步迁移不保持候选性质的确凿反例后，先检查这一步的起点是否可达。若可达，违反候选性质的后继也可达。如果该性质正是安全需求，设计就有错误，应该找出反例轨迹并修正设计。若起点不可达，就加强候选性质以排除它。证明尝试失败本身不能判定是哪一种情形。
:::

::: tip
Quickcheck 与 Nitpick 采用不同的搜索策略。Quickcheck 对许多小值运行定义，因此需要可执行的函数，如 `guard`、`effect_early` 和 `run_early`。Nitpick 将问题转化为 SAT 问题，这也涵盖了如 `reach` 这样的归纳定义。Quickcheck 的穷举搜索优先尝试小值，默认大小上限为 5。这是一个生成器上限，并非承诺测试所有长度为 5 的事件列表。在 `safe (run_early es start)` 的检查运行中，默认调用未发现反例，尽管存在五事件轨迹。为每个事件固定一个变量以修复长度，较小的搜索即可找到它：

```isabelle
lemma "safe (run_early [e1, e2, e3, e4, e5] start)"
  quickcheck
  oops
```

```output result
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  e1 = Press
  e2 = ToAmber
  e3 = ToRed
  e4 = StartWalk
  e5 = ToGreen
```

在默认设置下，Isabelle/jEdit 会在新目标上尝试 Quickcheck，但不尝试 Nitpick。这些后台检查是可配置的；显式命令独立于它们工作。
:::

## 精化：从抽象到具体 {#refinement}

第 13.4 节的人行横道模型中没有时间。真实的控制器会让黄灯亮几秒钟，给行人一段最短的过街时间，并且在响应下一个请求之前，给汽车一段最短的绿灯时间。你可以在模型中加入一个计时器，再用一个新的不变式把安全性重新证明一遍。还有更好的办法：证明带计时器的控制器**精化**（refine）了人行横道模型，让安全性定理直接沿用过来。

### 同一系统的两个模型 {#two-models}

带计时器的控制器包含人行横道模型中的那些信号灯，外加一个计时器，它倒数当前阶段还要持续的节拍（tick）数。只有在计时器归零时，信号灯才可以变化，而每次变化都会把计时器设为新阶段的长度。按钮在任何时候都可以按下。

```isabelle
record timed =
  lights :: crossing
  timer :: nat

fun delay :: "event ⇒ nat" where
  "delay ToAmber = 3"
| "delay ToRed = 2"
| "delay StartWalk = 6"
| "delay EndWalk = 2"
| "delay ToGreen = 10"
| "delay Press = 0"

inductive tstep :: "timed ⇒ timed ⇒ bool" where
  tick:   "timer c > 0 ⟹ tstep c (c⦇timer := timer c - 1⦈)"
| press:  "tstep c (c⦇lights := effect Press (lights c)⦈)"
| switch: "e ≠ Press ⟹ timer c = 0 ⟹ guard e (lights c) ⟹
             tstep c ⦇lights = effect e (lights c), timer = delay e⦈"

inductive treach :: "timed ⇒ bool" where
  init: "treach ⦇lights = start, timer = 0⦈"
| step: "treach c ⟹ tstep c c' ⟹ treach c'"
```

`ToAmber` 后至少要经过 3 次计时推进才能再次改变阶段，`StartWalk` 后至少要经过 6 次，`ToGreen` 后至少要经过 10 次。初始的绿灯阶段计时器为 0，没有这样的下限。这些数字给出 `tick` 事件次数的下限，并不限制最多要等多久，也没有和物理时间的秒数对应。按键事件可以穿插发生，调度可能推迟进展。按键不会启动新阶段，因此从不使用 `delay Press`。新事件 `tick` 只改变计时器。改变阶段需要保留抽象层的守卫条件，并额外要求计时器为 0。`Press` 随时可以发生。

这两个模型以两种详细程度描述同一个人行横道。人行横道模型是**抽象**（abstract）模型，带计时器的控制器是**具体**（concrete）模型。两者通过一个**抽象函数**（abstraction function）联系起来：字段选择函数 `lights` 忘掉计时器，从而把一个具体状态映射到它所表示的抽象状态。在模块 12 中，抽象函数把一个数据结构映射到它所表示的值。这里，它把一台状态机的状态映射到另一台状态机的状态。

::: definition 精化
设 $\alpha$ 把具体状态机 $C$ 的状态映射到抽象状态机 $A$ 的状态。如果下面两条成立，就说 $C$（以 $\alpha$ 为抽象函数）**精化**了 $A$：

1. $\alpha$ 把 $C$ 的每个初始状态映射到 $A$ 的一个初始状态；
2. 对于 $C$ 的每一步 $c \to c'$，要么 $\alpha\ c \to \alpha\ c'$ 是 $A$ 的一步，要么 $\alpha\ c' = \alpha\ c$。第二种步称为**停顿步**（stutter step）：抽象状态没有变化。
:::

正是停顿步让具体模型可以比抽象模型走更多的步。带计时器的控制器的每个 `tick` 都是停顿步：计时器变了，信号灯没有变。图 13.3 展示了带计时器的控制器的一次运行，以及它所表示的人行横道模型的运行。

::: figure id=fig-13-3
下方是带计时器的控制器的一次运行，上方是它在 `lights` 下的像。图中所有状态均满足 `peds = DontWalk`，方框内省略了这一条件。三次计时推进只改变计时器，因此都是停顿步。其余各步均对应人行横道模型的一步。
:::

### 证明 {#refinement-proof}

初始状态是对应的：`lights ⦇lights = start, timer = 0⦈` 就是 `start`。对于各步，要证明每个具体的步要么是停顿步，要么是人行横道模型的一步。在 Isar 中，`proof cases` 用规则反演把这一步拆开，`tstep` 的每条规则对应一种情形：

```isabelle
lemma sim:
  assumes "tstep c c'"
  shows "lights c' = lights c ∨
         (∃e. guard e (lights c) ∧ lights c' = effect e (lights c))"
  using assms
proof cases
  case tick
  then show ?thesis by simp
next
  case press
  then have "guard Press (lights c) ∧ lights c' = effect Press (lights c)" by simp
  then show ?thesis by blast
next
  case (switch e)
  then show ?thesis by auto
qed
```

情形 `tick` 是停顿步。情形 `press` 是抽象事件 `Press`：`have` 陈述了用 `Press` 代替 `e` 的那一步，然后 `blast` 以 `Press` 作为 `∃e` 的见证（witness）证明这个析取式。情形 `switch` 是抽象事件 `e`，它的抽象守卫条件成立，因为这个守卫条件是具体守卫条件的一部分。

现在来看一般性的论证：每个可达的具体状态都表示一个可达的抽象状态。这是一个对 `treach` 的规则归纳，它只用到定义中的两个条件：初始状态相对应，以及 `sim`。

```isabelle
lemma treach_reach: "treach c ⟹ reach (lights c)"
proof (induction rule: treach.induct)
  case init
  show ?case by (simp add: reach.init)
next
  case (step c c')
  from ‹tstep c c'› have "lights c' = lights c ∨
      (∃e. guard e (lights c) ∧ lights c' = effect e (lights c))"
    by (rule sim)
  with step.IH show ?case by (auto intro: reach.step)
qed
```

在归纳步骤中，停顿步到达的是同一个抽象状态，由归纳假设，它是可达的；其他任何一步都是人行横道模型从一个可达状态出发的一步，由 `reach.step` 处理。现在，带计时器的控制器的安全性只需一行：

```isabelle
theorem timed_safe: "treach c ⟹ safe (lights c)"
  using treach_reach crossing_safe by blast
```

无需再找一个安全性不变式。计时器的值是自然数，所以带计时器的状态类型有无穷多个值，尽管在这个控制器的可达状态中计时器的值最多为 10。证明只需检查初始状态和各步之间的对应关系，无需枚举计时器的值。

::: fact 精化保持不变式
如果 $C$ 以抽象函数 $\alpha$ 精化了 $A$，那么 $\alpha$ 把 $C$ 的每个可达状态都映射到 $A$ 的一个可达状态。所以对于 $A$ 的每个不变式 $I$，性质“$I(\alpha\ c)$”都是 $C$ 的不变式。
:::

这就是**基于精化的开发**的思路。巴黎地铁 14 号线的软件开发用到了 B 方法（模块 1），它和后来的 Event-B 都采用这一思路。先建一个抽象模型，让重要的性质易于陈述和证明。然后逐步加入计时器、按钮、消息、数据结构等细节，并证明每一步都是精化。把各层的抽象函数复合起来，就能把顶层已经证明的状态不变式一直沿用到最底层。涉及新增细节的性质则要另行证明。

::: note
抽象函数只是一种特殊情况。一般来说，一个具体状态可能对应几个抽象状态。这时，用具体状态和抽象状态之间的一个**模拟关系**（simulation relation）$R$ 来代替 $\alpha$：每个初始的具体状态都与某个初始的抽象状态相关；并且只要 $R\ c\ a$ 且 $c \to c'$，就存在一个 $a'$，使得 $R\ c'\ a'$，并且 $a$ 经过零步或一步可以到达 $a'$。证明的思路相同。
:::

::: pitfall
方向很重要。定义说的是：每个具体的步都是抽象模型所允许的；正因为如此，安全性质才能从抽象模型沿用到具体模型。它并没有说具体模型能做抽象模型能做的一切。具体模型可能做得**更少**：带计时器的控制器在计时器运行期间从不改变信号灯，而人行横道模型是允许这样做的。因此，有些东西是精化保持不了的，第 13.8 节会说明是什么。
:::

## 安全性之外，以及接下来学什么 {#next}

### 活性 {#liveness}

需求 R2 说：按下按钮之后，行人**最终**能够通行。它说的不是坏状态。

::: definition 活性性质
**活性性质**（liveness property）说的是：好事最终会发生。例如请求最终会得到处理，消息最终会送达，程序最终会终止。
:::

按通常的无限运行解释，单凭一个有限前缀无法否定活性性质，因为好事可能稍后才发生。对终止和死锁需要作个约定，例如让已经停下来的运行永远重复最后一个状态。这样，反例就是一次无限运行，其中承诺的事件始终没有发生。在有限状态模型中，往往可以用一个有限前缀加上一个循环来展示这样的运行。人行横道就有一例：一直反复按按钮，其他事件都不发生。每个状态都可达且安全，行人却始终不能通行。可以用调度假设或**公平性**（fairness）假设排除这种饥饿现象。例如，若一个事件的守卫条件从某一刻起一直成立，该事件最终就会发生（弱公平性）。一种证明方法类似于模块 5 的终止性论证：找一个在取得进展的步骤上递减的度量，并证明这样的步骤确实会发生。Leslie Lamport 在 1977 年用 *safety* 和 *liveness* 指称这两类性质。

仅凭普通的状态不变式，无法证明系统最终会取得进展。第 13.7 节的精化准则也不保持活性。无论发生什么都不改变信号灯的控制器，依然可以是人行横道模型的精化，只要它的每一步都是按按钮或停顿步（练习 13.9）。它完全安全，却也毫无用处。为防止发散，有些精化方法会增加证明义务。例如，Event-B 可以要求新事件是**收敛的**（convergent），即每次发生时都必须让某个合适的变式（例如取自然数值的度量）严格减小。在这里，计时器排除了仅由 `tick` 步构成的无限序列。不过，如果中间穿插着重置计时器的抽象阶段切换，`tick` 仍可发生无穷多次。计时器也不能迫使系统切换阶段。要证明 R2，仍要单独论证进展并给出调度假设。

**时序逻辑**（temporal logic）特别适合表达活性性质。Amir Pnueli 在 1977 年提出用它来描述程序。它的算子描述运行，例如 □ *P*（“始终满足 *P*”）和 ◇ *P*（“最终满足 *P*”）。需求 R2 写成 □(*req* ⟶ ◇ *Walk*)，即在运行的每个时刻，只要有待处理的请求，行人就能在此刻或以后的某一刻通行。这里 *req* 和 *Walk* 分别表示状态谓词 `req s` 和 `peds s = Walk`。布尔型请求标志会把重复按键合并起来。按这种基于状态的解释，行人通行期间提出的请求可以立即得到满足。公式没有规定等待时间的上限，也没有为每个行人分别记录一项待履行的义务。**模型检测器**可以在有限模型上检查这类公式，并在性质不成立时给出一次运行作为反例。**SPIN** 检查用 Promela 编写的模型，**nuXmv** 检查用 SMV 语言编写的模型，**TLC** 检查用 Lamport 的 **TLA+** 编写的规约。亚马逊的工程师用的就是 TLA+（模块 1）。Isabelle 也能证明活性，不过所需的方法超出了本系列的范围。

### 接下来学什么 {#further}

- **[Isabelle 模型验证](model-verification/zh/)**是本系列的应用项目。项目把这些思想用在一个盖子模型上，用记录表示状态，用守卫条件决定是否允许操作，用引理证明该操作保持状态不变式，并证明两种表示之间的转换保持含义。守卫条件和更新构成第 13.4 节意义上的一个事件。引理对应不变式证明（第 13.3 节）中的归纳步骤。关于转换的定理与模块 14 的编译器正确性定理属于同一类。[轨迹实验](model-verification/zh/exercises/#trace-lab)带你用归纳法处理整个请求列表。项目可直接使用本系列安装的 Isabelle2026。
- **形式化证明档案库**（Archive of Formal Proofs）是一个大型在线库，收录了经过检查的 Isabelle 项目，其中包括协议、算法和系统的模型，以及它们的不变式和精化。
- **Event-B** 及其工具 Rodin 平台都是围绕精化构建的：抽象机、带守卫条件和动作的事件、不变式，以及精化证明，这些证明大多由自动证明器完成。
- **模型检测器**（如 TLC、SPIN 和 nuXmv）可以分析有限模型，也能处理活性。它们可以找出反例轨迹，或验证这些有限模型的性质。只要找到合适的论证，演绎证明还可以处理无限状态空间或整个模型族。

模块 14 将用另一种系统为本系列收尾：一个被证明正确的编译器。

## 小结 {#summary}

- **状态机**有状态、初始状态和迁移关系。它的每一步由**事件**给出，每个事件都有一个**守卫条件**（它什么时候可以发生）和一个**效果**（它怎样改变状态）。**运行**从一个初始状态出发，沿着这些步前进；**轨迹**列出运行中的事件；如果某次运行到达一个状态，这个状态就是**可达的**。
- 在 Isabelle 中，状态是一个数据类型、一个有序对或一个**记录**（字段 `cars s`，值 `⦇cars = …, …⦈`，更新 `s⦇cars := …⦈`）。迁移关系可以是每个事件一条规则的 `inductive` 定义，也可以是一对函数 `guard` 和 `effect`，后者可以用 `value` 运行。可达状态是一个归纳定义，一条规则针对初始状态，一条规则针对一步，它与从初始状态出发的自反传递闭包 `r⇧*` 是一回事。
- **安全性质**必须在每个可达状态中都成立。**不变式**在每个可达状态中都成立；如果它在初始时成立，并且被每一步保持，它就是**归纳的**。对可达状态做规则归纳，可以证明一个归纳不变式：一个基础情形和一个归纳步骤。
- 一个关于状态的安全性质可能是不变式，却不具有归纳性。一步迁移不保持该性质的**反例**会给出一个状态和一个事件。若该状态不可达，就**加强**候选不变式以排除它。若该状态可达，不安全的后继就暴露了设计错误。某种证明方法失败本身并不能说明存在反例。
- 即使可达性是归纳定义的，Nitpick 也能寻找可达的坏状态。有了可执行的 `run`，还可以用它寻找**反例轨迹**，即通向坏状态的事件列表。用 `value` 就能重放轨迹。固定 `card` 选项可以控制搜索范围，但不能保证反例唯一。
- 如果一个**抽象函数**把初始状态映射到初始状态，并把每个具体的步映射到一个抽象的步或一个**停顿步**，那么具体模型就**精化**了抽象模型。这时，抽象模型的每个不变式都通过抽象函数在具体模型中成立。
- **活性性质**表示某件好事最终会发生。仅凭状态不变式和这里的精化准则无法证明活性，还要论证系统会取得进展，通常也要作出调度假设。可以用时序逻辑表达活性性质，用模型检测器检查它，或用更丰富的 Isabelle 形式化方法证明它。

## 练习 {#exercises}

:::: exercise 电梯的运行 {#ex-13-1} ★
使用例 13.1 中的电梯。

1. 在门打开、电梯静止的状态中，哪些事件可以发生？它们分别到达哪些状态？
2. 给出一条从初始状态到“门关闭、电梯移动”这个状态的轨迹，要求它经过门正在关闭的状态。
3. 为什么状态“门正在关闭，电梯移动”不可达？看一看哪些事件可能到达它。

::: solution
1. *open*（门保持打开：状态不变）、*close*（门变为 Closing，电梯静止）和 *stop*（状态不变）。*shut* 需要正在关闭的门，*start* 需要关闭的门。
2. *open, close, shut, start*：(Closed, 静止) → (Open, 静止) → (Closing, 静止) → (Closed, 静止) → (Closed, 移动)。
3. 只有 *close* 会得到正在关闭的门，而它不改变电梯是否移动，所以之前的状态必须是“门打开，电梯移动”。没有任何事件能到达那个状态：*open* 要求电梯静止，并让它保持静止；*start* 要求门是关闭的；而 *close*、*shut* 和 *stop* 都不会得到门打开、电梯移动的状态。所以两个不安全的状态都不可达。`lift_safe` 的证明一次性地对每个状态做了这个论证。
:::
::::

:::: exercise 安全性还是活性？ {#ex-13-2} ★
说明下面每条需求是安全性质还是活性性质。

1. 两列火车永远不会在同一段轨道上。
2. 每个打印任务最终都会被打印出来。
3. 账户余额永远不会变成负数。
4. 发出的消息最终会送达。
5. 程序永远不会除以零。
6. 程序会终止。

::: solution
1. 安全性质：坏状态是两列火车在同一段轨道上，一次有限的运行就可以到达它。
2. 活性性质：某件好事（打印出来）必须最终发生；反例是一次这个任务永远没有被打印的无限运行。
3. 安全性质。
4. 活性性质。
5. 安全性质：坏事是除以零，而一次执行了除以零的有限运行就是反例。
6. 活性性质：终止说的是程序最终会停下来。没有哪次有限的运行能表明程序永远不停；反例是一次无限运行。
:::
::::

:::: exercise 预测一次运行 {#ex-13-3} ★
在纸上逐个事件地算出 `run [Press, Press, ToAmber, ToGreen, ToRed] start` 的结果。然后用 `value` 检验。

::: solution
`Press` 设置请求。第二个 `Press` 什么也不改变，因为请求已经设置了。`ToAmber` 可以发生（绿灯，有请求），它把汽车信号灯变成黄灯。`ToGreen` 需要红灯，所以 `run` 跳过它。`ToRed` 把汽车信号灯变成红灯。行人一直没有通行，请求仍在等待处理：

```isabelle
value "run [Press, Press, ToAmber, ToGreen, ToRed] start"
```

```output
"⦇cars = Red, peds = DontWalk, req = True⦈"
  :: "crossing"
```
:::
::::

:::: exercise 不变式、归纳不变式，还是都不是？ {#ex-13-4} ★★
对第 13.4 节的人行横道模型，判断下面每个性质是否在每个可达状态中都成立，以及它单独来看是不是归纳的。可达状态见图 13.1。如果一个性质不是归纳的，给出破坏归纳步骤的一个状态和一个事件；如果它不是不变式，给出一次破坏它的运行。

1. `peds s = Walk ⟶ req s`
2. `cars s = Amber ⟶ req s`
3. `peds s = DontWalk`
4. `cars s = Amber ⟶ peds s = DontWalk`

::: solution
1. **是不变式，也是归纳的。** 只有 `StartWalk` 会让行人通行，而它的守卫条件需要请求。行人通行期间，只有 `EndWalk` 会清除请求，而它同时结束了通行。除了设置请求的 `Press` 之外，没有别的事件会改变涉及的这两个字段。（这正是第 13.5 节加到 `safe` 上的那一部分。）
2. **是不变式，但不是归纳的。** 唯一一个黄灯的可达状态有请求。但是取不可达的状态 ⦇cars = Amber, peds = Walk, req = True⦈：它满足这个性质，而 `EndWalk` 会清除请求，同时保持黄灯不变。练习 13.7 证明了这个不变式。
3. **不是不变式**，所以也不是归纳的。运行 *Press, ToAmber, ToRed, StartWalk* 的前三步到达 ⦇cars = Red, peds = DontWalk, req = True⦈。这时 `peds s = DontWalk` 成立，但下一步 `StartWalk` 会让行人通行，从而使该性质不再成立。
4. **是不变式，但不是归纳的。** 在可达状态中，黄灯只与“禁止通行”同时出现。但不可达的状态 ⦇cars = Green, peds = Walk, req = True⦈ 满足这个性质（汽车信号灯不是黄灯），而 `ToAmber` 会在行人通行时把汽车信号灯变成黄灯。
:::
::::

:::: exercise 运行到达的都是可达状态 {#ex-13-5} ★★
证明：`run` 从一个可达状态出发产生的每个状态都是可达的，并由此得出：对每个事件列表 `es`，`run es start` 都是可达的。在归纳中必须推广哪个变量？为什么？

::: solution
对 `es` 做归纳。在递归调用 `run es (…)` 中，状态会变化，所以归纳假设必须对每个状态都成立：用 `arbitrary:` 推广 `s`（模块 11）。

```isabelle
lemma reach_run: "reach s ⟹ reach (run es s)"
  by (induction es arbitrary: s) (auto intro: reach.step)

corollary "reach (run es start)"
  by (simp add: reach.init reach_run)
```

在归纳步骤中，化简器拆开 `run` 定义中的 `if`。如果守卫条件成立，由 `reach.step`，下一个状态是可达的；如果不成立，下一个状态就是 `s` 本身。结合 `crossing_safe`，这表明无论运行哪一串事件，都不会到达不安全的状态：在第 13.6 节中，Nitpick 针对那位同事的设计驳倒了这个性质，而它对第 13.4 节的设计是成立的。
:::
::::

:::: exercise 改为修正守卫条件 {#ex-13-6} ★★
保留第 13.6 节中那位同事的效果函数 `effect_early`，但把 `ToGreen` 的守卫条件改为 `cars s = Red ∧ peds s = DontWalk ∧ ¬ req s`。定义这个设计的新守卫条件函数 `guard_safe` 和可达状态 `reach_fixed`，并证明每个可达状态都是安全的。你需要加强 `safe` 吗？

::: solution
守卫条件只有一个等式发生了变化；和第 13.6 节一样，最后一个等式涵盖其他事件。

```isabelle
fun guard_safe :: "event ⇒ crossing ⇒ bool" where
  "guard_safe ToGreen s = (cars s = Red ∧ peds s = DontWalk ∧ ¬ req s)"
| "guard_safe e s = guard e s"

inductive reach_fixed :: "crossing ⇒ bool" where
  init: "reach_fixed start"
| step: "reach_fixed s ⟹ guard_safe e s ⟹ reach_fixed (effect_early e s)"

lemma "reach_fixed s ⟹ safe s"
proof (induction rule: reach_fixed.induct)
  case init
  show ?case by (simp add: safe_def start_def)
next
  case (step s e)
  then show ?case by (cases e) (auto simp: safe_def)
qed
```

不需要加强：在这个设计中，`safe` 是归纳的。现在 `ToGreen` 的守卫条件直接检查行人信号灯，所以第 13.5 节中破坏证明的那一步不再可能发生。守卫条件直接检查它所保护的性质，证明就很短；如果设计依赖另一个变量（就像原来依赖请求那样），就需要一个把两者联系起来的不变式。
:::
::::

:::: exercise 一个不变式帮助另一个 {#ex-13-7} ★★
证明：在人行横道模型的每个可达状态中，只有当存在待处理的请求时，汽车信号灯才会是黄灯：`reach s ⟹ cars s = Amber ⟶ req s`。单靠规则归纳会失败（练习 13.4）。利用你已经证明的不变式 `reach_invar`。

::: solution
在归纳步骤中，前提 `reach s` 可以使用，所以 `reach_invar` 对事件发生之前的状态给出 `invar s`。这正是缺少的事实：在 `EndWalk` 清除请求的那个状态中，行人在通行，所以由 `invar`，汽车信号灯是红灯，而不是黄灯。

```isabelle
lemma "reach s ⟹ cars s = Amber ⟶ req s"
proof (induction rule: reach.induct)
  case init
  show ?case by (simp add: start_def)
next
  case (step s e)
  moreover from ‹reach s› have "invar s" by (rule reach_invar)
  ultimately show ?case by (cases e) (auto simp: invar_def)
qed
```

利用已经证明的不变式，往往比把所有东西都塞进一个大不变式更容易：每个证明都保持简短，后面的证明还可以利用前面的证明。
:::
::::

:::: exercise 旋转闸门 {#ex-13-8} ★★★
旋转闸门在投入硬币之前一直是锁着的。投入一枚硬币会把它解锁；推动一个已解锁的闸门，会让一个人通过，并重新把它锁上。它记录投币数和通过次数：

```isabelle
record gate =
  locked :: bool
  coins :: nat
  passes :: nat

inductive greach :: "gate ⇒ bool" where
  "greach ⦇locked = True, coins = 0, passes = 0⦈"
| "greach g ⟹ greach (g⦇locked := False, coins := coins g + 1⦈)"
| "greach g ⟹ ¬ locked g ⟹ greach (g⦇locked := True, passes := passes g + 1⦈)"
```

安全性质是没有人能不付钱就通过：`passes g ≤ coins g`。试着证明它在每个可达状态中都成立，读一读剩下的目标，然后加强不变式，直到证明成功。

::: solution
直接尝试会留下推动闸门的那种情形：

```isabelle
lemma "greach g ⟹ passes g ≤ coins g"
  apply (induction rule: greach.induct)
  apply auto
```

```output state
proof (prove)
goal (1 subgoal):
 1. ⋀g. ⟦greach g; passes g ≤ coins g; ¬ locked g⟧
        ⟹ Suc (passes g) ≤ coins g
```

```isabelle
  oops
```

这个目标对应推动闸门。由 `passes g ≤ coins g` 和闸门已解锁，它必须证明再通过一次也不会超出，即 `Suc (passes g) ≤ coins g`。当通过次数等于投币数时，这一点不成立：一个已解锁、通过次数和投币数一样多的闸门满足这个不变式，而推一下就会让一个人不付钱就通过。这个状态是不可达的，因为只有一枚还没有被用来通过的硬币才能解锁闸门。把这一点写进不变式：闸门解锁时，通过次数严格少于投币数。

```isabelle
lemma "greach g ⟹ passes g ≤ coins g ∧ (¬ locked g ⟶ passes g < coins g)"
  by (induction rule: greach.induct) auto
```

安全性质是加强后的不变式的前一半。后一半是那个失败的目标所违反的、关于可达状态的事实。
:::
::::

:::: exercise 偷懒的控制器 {#ex-13-9} ★★★
一个偷懒的控制器只接受按按钮，其他什么也不做：

```isabelle
inductive lazy :: "crossing ⇒ bool" where
  init:  "lazy start"
| press: "lazy s ⟹ lazy (s⦇req := True⦈)"
```

1. 偷懒的控制器的每一步都是抽象事件 `Press`，所以它以恒等函数为抽象函数精化了人行横道模型。像证明 `treach_reach` 那样，用规则归纳证明由事实 13.2 得出的结论 `lazy s ⟹ reach s`，并由此推出偷懒的控制器是安全的。
2. 证明在偷懒的控制器中，汽车信号灯总是绿灯。
3. 第 1 题和第 2 题对需求 R2 说明了什么？对精化能保持什么又说明了什么？

::: solution
1. 在情形 `press` 中，这一步是从一个可达状态出发的抽象事件 `Press`：

   ```isabelle
   lemma lazy_reach: "lazy s ⟹ reach s"
   proof (induction rule: lazy.induct)
     case init
     show ?case by (rule reach.init)
   next
     case (press s)
     from press.IH have "reach (effect Press s)" by (rule reach.step) simp
     then show ?case by simp
   qed

   corollary "lazy s ⟹ safe s"
     by (simp add: crossing_safe lazy_reach)
   ```

   `have` 以 `reach.step` 产生的形式陈述新状态：`rule reach.step` 用归纳假设 `reach s` 作为它的第一个前提，并留下守卫条件 `guard Press s`，由 `simp` 证明。在最后一步中，`simp` 把 `effect Press s` 变成 `s⦇req := True⦈`。
2. 在 `start` 中，汽车信号灯是绿灯，而按按钮不会改变汽车信号灯：

   ```isabelle
   lemma "lazy s ⟹ cars s = Green"
     by (induction rule: lazy.induct) (auto simp: start_def)
   ```

3. 偷懒的控制器是安全的，但它从不让任何人过马路：按下按钮之后，行人永远不能通行，所以它违反了 R2。精化保持安全性质，却不保持活性性质。精化可以比抽象模型做得更少，甚至什么也不做。
:::
::::

## 自测题 {#quiz}

```quiz
? 在状态机的模型中，事件的守卫条件描述的是什么？
- [ ] 这个事件怎样改变状态
- [x] 这个事件可以在哪些状态中发生
- [ ] 初始状态
- [ ] 每个可达状态都必须具有的性质
> 守卫条件是关于当前状态的条件；效果描述的是状态的变化。

? 性质 I 在初始状态和每个可达状态中都成立。要使 I 是归纳的，还必须满足什么？
- [ ] I 必须在每个状态中都成立，无论这个状态是否可达
- [ ] 每次运行都必须是有限的
- [x] 从任何满足 I 的状态出发，每一步都必须到达一个满足 I 的状态
- [ ] I 必须是活性性质
> 归纳性要求从每个满足 I 的状态出发，走一步后 I 仍成立，即使出发状态不可达也一样。规则归纳生成的目标还带有可达性前提。练习 13.7 展示了怎样借助这个前提使用已证的不变式。

? 你找到了一个反例。状态 s 满足 I，事件 e 的守卫条件在 s 中成立，但发生 e 后的状态违反 I。接下来应该查明什么？
- [ ] auto 或 force 这样更强的证明方法能否证明这个目标
- [ ] e 是不是数据类型中的最后一个事件
- [ ] 初始状态是否满足不变式
- [x] s 是否可达
> 若 s 可达，它的后继也可达，且违反 I。如果这违反了安全需求，就要修正设计。若 s 不可达，就用更强的候选不变式排除它。仅凭某种证明方法失败，不能断定存在这样的反例。

? 为什么 Quickcheck 能检验 `safe (run es start)`，却不能检验 `reach s ⟹ safe s`？
- [x] Quickcheck 执行定义，而像 reach 这样的归纳谓词默认是不可执行的
- [ ] Quickcheck 不能处理记录
- [ ] reach 的状态太多，Quickcheck 处理不了
- [ ] Quickcheck 只能用于列表
> Quickcheck 在测试值上对陈述求值，所以它需要 run 这样可执行的函数。Nitpick 还能处理归纳定义。

? 在一个精化证明中，某个具体的步只改变计时器，而抽象函数会忘掉计时器。这一步在抽象模型中是什么？
- [ ] 一个错误：每个具体的步都必须是一个抽象的步
- [ ] 一个必须加到抽象模型中的新的抽象事件
- [x] 一个停顿步：抽象状态没有变化
- [ ] 对活性的违反
> 精化允许停顿步，所以具体模型可以比抽象模型走更多的步。

? 下面哪条需求是活性性质？
- [ ] 行人通行时，汽车信号灯永远不会是绿灯
- [ ] 电梯永远不会在门开着时移动
- [ ] 账户余额永远不会变成负数
- [x] 按下按钮之后，行人最终能够通行
> 按无限运行的解释，违反这条需求就意味着请求始终得不到处理。仅凭有限前缀无法断定这一点。这里的状态不变式和精化准则都不保证系统会取得进展。
```
