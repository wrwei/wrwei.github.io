---
title: HOL 中的函数式编程
part: 3
lead: 把 Isabelle/HOL 用作带类型的函数式编程语言。定义数据类型和函数并用它们求值，读懂 Isabelle 输出的类型和消息，理解递归定义为何需要终止性证明，再把可执行的定义导出为 Haskell 代码。
minutes: 210
needs: 模块 1–7
goals:
  - 读写 HOL 的类型和项，并用 `typ`、`term` 和 `value` 查看它们
  - 使用 λ 抽象、柯里化和部分应用
  - 定义数据类型，并用 `definition`、`fun` 和 `primrec` 定义其上的函数
  - 用列表和数进行计算，并用类型类解释重载的记号
  - 解释 `fun` 为什么要求递归终止，读懂 Isabelle 给出的终止性消息，在它找不到度量时自己指定一个
  - 用 `export_code` 从你的定义生成 Haskell 代码
imports: Main
---

## 逻辑中的程序 {#hol}

第二部分中，你用 Isabelle 检查了有关公式的证明。第三部分转向 Isabelle/HOL 的另一面，它的可执行定义构成了一种编程语言。HOL 包含一种带类型的**函数式编程语言**（functional programming language），与 Haskell、OCaml 和 Standard ML（编写 Isabelle 内核所用的语言）很接近。你用等式写程序，Isabelle 负责运行。由于程序是逻辑的一部分，你还能证明程序的性质。模块 9 到 11 讲证明，本模块讲编程。

HOL 中的程序与 Python、Java 或 C 中的程序有三点不同。

- **没有副作用。**HOL 函数不会修改变量、打印内容或读取文件。函数的数学值由它的参数决定。要描述状态变化，可以显式地把状态作为输入传入，再把新状态作为输出返回。
- **用递归实现重复。**这里的函数和模块 5 中的一样，使用递归。HOL 也能为循环建模，但在这些函数定义中，循环并非基本构造。
- **每个函数都是全函数。**对于参数类型中的每个值，函数都有相应的结果。这并不意味着每个 HOL 函数都有可执行代码，或每次求值都能成功。第 8.7 节会解释为什么 `fun` 要求先证明递归终止，才接受递归等式。

本模块一步一步地构建一个例子：一个英国交通灯的控制器。这种交通灯先亮红灯，接着红灯和黄灯一起亮，然后亮绿灯，再亮黄灯，最后又回到红灯。你将把它的状态描述为一个数据类型（datatype），用列表和数计算它的状态序列以及各个状态持续的时间，检查一个路口的安全规则，最后为它生成 Haskell 代码。一路上，你会遇到初学者常犯的错误，并看到 Isabelle 给出的真实消息。

像模块 1 中那样，为本模块新建一个理论（例如在文件 `Traffic.thy` 中写 `theory Traffic`），一边阅读，一边把各个代码块输入进去。

### 类型 {#types}

HOL 中的每个项都有一个**类型**（type），Isabelle 在做任何其他事情之前都会先检查类型。类型能排除把数加到列表上之类的无意义的东西：无法赋予类型的项会立即被拒绝。

| 类型 | 它的值 | 例子 |
|---|---|---|
| `bool` | 真值 | `True`、`False` |
| `nat` | 自然数 0、1、2…… | `0`、`Suc 0`、`42` |
| `int` | 整数……、−1、0、1…… | `-3`、`7` |
| `'a list` | 元素类型为 `'a` 的有限列表 | `[]`、`[1, 2, 3]` |
| `'a × 'b` | 由一个 `'a` 和一个 `'b` 组成的有序对 | `(3, True)` |
| `'a option` | 没有值，或者一个类型为 `'a` 的值 | `None`、`Some 5` |
| `'a ⇒ 'b` | 从 `'a` 到 `'b` 的函数 | `Suc`、`rev` |

::: definition HOL 中的类型
像 `bool`、`nat` 或 `int` 这样的**基本类型**（base type）就是一个名字。像 `list` 或 `option` 这样的**类型构造子**（type constructor）由其他类型构造出新的类型，它写在参数的**后面**：`nat list` 是自然数列表的类型，`nat list list` 是由这种列表组成的列表的类型。`'a × 'b` 是有序对的类型，`'a ⇒ 'b` 是函数的类型。**类型变量**（type variable）`'a`、`'b`……代表任意类型；如果一个函数的类型中含有类型变量，例如 `rev :: 'a list ⇒ 'a list`，那么它对这个类型的每个实例都适用，这样的函数称为**多态的**（polymorphic）。
:::

`t :: τ` 读作“t 的类型是 τ”。函数箭头 ⇒ 用 `=>` 输入，乘积符号 × 用 `<*>` 输入（也可以直接写 `*` 来代替 ×）。箭头的优先级比任何类型构造子都低，所以 `nat ⇒ bool list` 的意思是 `nat ⇒ (bool list)`。

命令 `typ` 检查一个类型是否合法，并把它打印出来：

```isabelle
typ "nat × bool"
typ "nat ⇒ bool list"
typ "(nat ⇒ bool) list"
```

```output all
"nat × bool"

"nat ⇒ bool list"

"(nat ⇒ bool) list"
```

Isabelle 打印类型时会尽量少用括号。第二个类型不需要括号，因为 ⇒ 的优先级最低；第三个类型需要括号，因为它是由函数组成的列表，而不是一个返回列表的函数。

### 项与类型推断 {#terms}

**项**（term）是 HOL 的表达式，可以是 `True`、`0` 或 `rev` 这样的常量，`x` 这样的变量，`rev xs` 这样的函数应用，或本模块介绍的其他形式。命令 `term` 读入项、推断其类型，并打印项及其类型，但不将它作为程序来执行：

```isabelle
term "Suc 0"
term "[Suc 0, 5]"
term "(Suc 0, [True])"
```

```output all
"Suc 0"
  :: "nat"

"[Suc 0, 5]"
  :: "nat list"

"(Suc 0, [True])"
  :: "nat × bool list"
```

你从来没有说过 `5` 是自然数，这是 Isabelle 自己推算出来的：一个列表的所有元素都具有同一个类型，`Suc 0` 是一个 `nat`，所以 `5` 也必须是 `nat`。在最后一个项中，有序对的左边是一个 `nat`，右边是一个 `bool list`，所以它的类型是 `nat × bool list`。

::: definition 类型推断与类型标注
**类型推断**（type inference）根据常量和变元的类型，以及函数应用和变元约束带来的限制，推算出项中每个部分的类型。如果常量等信息不足以唯一确定类型，结果就会包含类型变量。**类型标注**（type annotation）`t :: τ`（在较大的项中写成 `(t::τ)`）告诉 Isabelle，`t` 的类型是 τ。
:::

在下面这个项中，常量没有确定类型：

```isabelle
term "x + 1"
```

```output
"x + 1"
  :: "'a"
```

变量 `x` 和数 `1` 可以是自然数、整数或实数：它们都有 `+` 和 `1`。Isabelle 的回答是类型变量 `'a`，意思是“某个类型”。加一个标注就能确定下来：

```isabelle
term "x + (1::nat)"
```

```output
"x + 1"
  :: "nat"
```

由于 `+` 的两个参数类型相同，现在 `x` 也是 `nat` 了。第 8.6 节会解释 Isabelle 对 `x + 1` 中的 `'a` 知道些什么。

`x` 是一个**自由变元**（free variable）。它既不是已声明的常量，也不受量词或 λ 的约束。Isabelle/jEdit 用蓝色显示自由变元，用黑色显示 `Suc` 这样的常量。

### 用 value 计算 {#value}

和模块 1 中一样，`value` 对一个项求值，并打印结果及其类型。它也能处理自由变元，把它们当作未知的值：

```isabelle
value "rev [a, b, c]"
```

```output
"[c, b, a]"
  :: "'a list"
```

尽管 Isabelle 对这三个元素一无所知，它还是反转了这个列表。用符号输入测试函数时，这一点很有用。

::: pitfall
拼错的名字也是自由变元。Isabelle 中没有名为 `lenght` 的常量，所以它在这里把 `lenght` 当作一个未知的函数，把项原封不动地交还给你，类型也是未知的：

```isabelle
value "lenght [1, 2::nat]"
```

```output
"lenght [1, 2]"
  :: "'a"
```

这里没有任何错误消息。如果 `value` 把你的项原样返回，而类型是 `'a` 这样的类型变量，就找一找有没有拼错的名字：Isabelle/jEdit 会像显示其他变量一样，用蓝色显示它。
:::

### 类型对不上时 {#type-errors}

无法赋予合法类型的项会被拒绝，并附带一条消息。`Suc` 接受一个自然数，而 `True` 不是自然数：

```isabelle fails
value "Suc True"
```

```output
*** Type unification failed: Clash of types "bool" and "nat"
***
*** Type error in application: incompatible operand type
***
*** Operator:  Suc :: nat ⇒ nat
*** Operand:   True :: bool
***
```

从上往下读这条消息：

- **Type unification failed**（类型合一失败）。要确定 `f a`（把 `f` 应用于 `a`）的类型，Isabelle 必须使 `f` 的参数类型与 `a` 的类型相等。寻找使两个类型相等的类型，称为**类型合一**（type unification）：它和模块 7 中公式的合一（unification）是同一个思想，只是用在了类型上。在这里，类型合一失败了。
- **Clash of types "bool" and "nat"**（类型“bool”和“nat”冲突）指出了无法变得相等的两个类型。
- **Operator**（运算符）是函数 `Suc :: nat ⇒ nat`；**Operand**（操作数）是参数 `True :: bool`。

给函数太多的参数，会得到另一条消息。`rev` 只接受一个列表：

```isabelle fails
value "rev [1, 2::nat] [3]"
```

```output
*** Type unification failed: Clash of types "_ ⇒ _" and "_ list"
***
*** Type error in application: operator not of function type
***
*** Operator:  rev [1, 2] :: nat list
*** Operand:   [3::??'a] :: ??'a list
***
```

Isabelle 把 `rev [1, 2] [3]` 读作把列表 `rev [1, 2]` 应用于 `[3]`。列表不是函数，所以**运算符** `rev [1, 2]` 是“not of function type”（不是函数类型）。在冲突的两个类型中，`_ ⇒ _` 代表“某个函数类型”，`_ list` 代表“某个列表类型”。`[3]` 的类型 `??'a` 是 Isabelle 在处理这个项时临时引入的一个类型变量，它始终不需要被确定下来。

## 函数也是值 {#functions}

在 HOL 中，函数和数、列表一样是值。你可以把函数传给另一个函数，把它作为结果返回，也可以把它放在列表里。本节说明怎样写出不需要名字的函数，以及多参数函数是怎样工作的。

### λ 抽象 {#lambda}

要写一个函数而不给它起名字，就使用 **λ 抽象**（λ-abstraction）：`λx. x + 1` 是把 `x` 映射为 `x + 1` 的函数，读作“lambda x，x 加 1”。λ 用 `%` 或 `\lambda` 输入。

::: definition λ 抽象与函数应用
设 `t` 是类型为 τ₂ 的项，其中可以出现类型为 τ₁ 的变元 `x`。那么 `λx. t` 就是把每个值 `x` 映射到 `t` 的函数，其类型为 τ₁ ⇒ τ₂。把函数 `f` **应用**（application）于参数 `a`，记作 `f a`，不用括号或逗号。把 `λx. t` 应用于 `a`，就把 `t` 中自由出现的每个 `x` 都替换成 `a`。必要时还要给约束变元（bound variable）改名，以免捕获 `a` 中的自由变元（模块 3）。这一步称为 **β 归约**（β-reduction）。
:::

```isabelle
term "λx::nat. x + 1"
```

```output
"λx. x + 1"
  :: "nat ⇒ nat"
```

λ 后面的标注 `x::nat` 确定了约束变元的类型，所以这个函数的类型是 `nat ⇒ nat`。现在把一个函数应用于一个参数：

```isabelle
value "(λx::nat. x * x) 7"
```

```output
"49"
  :: "nat"
```

`term` 和 `value` 的区别在这里也看得出来。`term` 显示的是做完 β 归约这一步之后的项，但它不做算术运算：

```isabelle
term "(λx::nat. x * x) 7"
```

```output
"7 * 7"
  :: "nat"
```

### 多参数函数 {#currying}

HOL 中的每个函数都恰好接受一个参数。例如，一个把两个自然数相加的函数先接受第一个数，然后返回一个等待第二个数的函数。这个加法函数的类型是 `nat ⇒ nat ⇒ nat`，意思是 `nat ⇒ (nat ⇒ nat)`，因为 ⇒ 向右结合。函数应用则向左结合：`f x y` 的意思是 `(f x) y`。图 8.1 展示了这两个步骤。

::: figure id=fig-08-1
有两个参数的函数一次接受一个参数。把 `(+)` 应用于 3，得到一个函数 `(+) 3`，它把自己的参数加上 3；再把这个函数应用于 4，就得到数 7。
:::

::: definition 柯里化与部分应用
把一个多参数函数写成这样的形式：它接受第一个参数，并返回一个接受其余参数的函数。这种写法称为**柯里化**（currying），得名于逻辑学家哈斯凯尔·柯里（Haskell Curry）。把这样的函数应用于比它所能接受的个数更少的参数，称为**部分应用**（partial application），结果是一个函数。
:::

中缀的 `+` 是一个名为 `(+)` 的柯里化函数的记号：`x + y` 是 `(+) x y` 的简写。用 λ 写一个有两个参数的函数时，就能看到这一点：

```isabelle
term "λx y. x + (y::nat)"
```

```output
"(+)"
  :: "nat ⇒ nat ⇒ nat"
```

Isabelle 打印的是 `(+)`，而不是你写的 λ 项。两者是同一个函数：`λx y. x + y` 接受 `x` 和 `y` 并把它们相加，这正是 `(+)` 所做的事，而 Isabelle 打印的是较短的形式。`(+)` 的部分应用是一个单参数函数：

```isabelle
term "(+) (3::nat)"
```

```output
"(+) 3"
  :: "nat ⇒ nat"
```

以函数为参数的函数称为**高阶**（higher-order）函数。最常用的高阶函数是 `map`，它把一个函数应用到列表的每个元素上：

```isabelle
term "map"
```

```output
"map"
  :: "('a ⇒ 'b) ⇒ 'a list ⇒ 'b list"
```

类型说明了一切：`map` 接受一个从 `'a` 到 `'b` 的函数和一个元素类型为 `'a` 的列表，返回一个元素类型为 `'b` 的列表。把上面的部分应用交给它：

```isabelle
value "map ((+) (3::nat)) [1, 2, 3]"
```

```output
"[4, 5, 6]"
  :: "nat list"
```

HOL 之所以叫做**高阶**逻辑（higher-order logic），也是出于同样的原因：它的变元也可以代表函数，它的量词也可以取遍函数。

::: note
以两个数为参数的函数也可以写成有序对上的函数，类型为 `nat × nat ⇒ nat`。它只接受一个参数，即一个有序对。Isabelle 的库几乎总是改用柯里化的形式，因为柯里化的形式允许部分应用，例如 `map ((+) 3)`。
:::

::: pitfall
函数应用向左结合，所以 `Suc Suc 0` 的意思是 `(Suc Suc) 0`：把 `Suc` 应用于函数 `Suc`。

```isabelle fails
value "Suc Suc 0"
```

```output
*** Type unification failed: Clash of types "_ ⇒ _" and "nat"
***
*** Type error in application: incompatible operand type
***
*** Operator:  Suc :: nat ⇒ nat
*** Operand:   Suc :: nat ⇒ nat
***
```

`Suc` 需要的操作数是 `nat`，这里给的却是函数 `Suc :: nat ⇒ nat`。应写成 `Suc (Suc 0)`。漏写括号常常会导致类型错误。
:::

## 数据类型 {#datatypes}

现在来看交通灯。在任何时刻，它都处于四种状态之一。HOL 允许你定义一个新类型，它的值恰好就是这些状态。

### 枚举类型 {#enumerations}

```isabelle
datatype light = Red | RedAmber | Green | Amber
```

这条命令引入了类型 `light`（灯）和四个**构造子**（constructor）`Red`、`RedAmber`、`Green` 和 `Amber`，它们就是这个类型的值：`Red` 是只亮红灯，`RedAmber` 是红灯和黄灯同时亮，`Green` 是绿灯，`Amber` 是黄灯（英国英语把交通灯的黄灯叫做 amber，即琥珀色）。按照惯例，构造子的名字以大写字母开头。

```isabelle
term "Green"
```

```output
"Green"
  :: "light"
```

::: definition 数据类型
声明 `datatype t = C₁ τ… | … | Cₙ τ…` 引入一个新类型 `t`，它的值由**构造子**C₁, …, Cₙ 构造。每个构造子接受的参数的类型列在它的后面（也可以没有参数）。用不同构造子构造的值互不相同；用同一个构造子构造的值，只有当它们的参数相等时才相等；并且 `t` 的每个值都是用这些构造子构造的。构造子都不带参数的数据类型称为**枚举类型**（enumeration）。
:::

`light` 上的函数要说明对每个构造子做什么。下面是交通灯的下一个状态 `next_light`：

```isabelle
fun next_light :: "light ⇒ light" where
  "next_light Red = RedAmber"
| "next_light RedAmber = Green"
| "next_light Green = Amber"
| "next_light Amber = Red"
```

```output
consts
  next_light :: "light ⇒ light"

Found termination order: "{}"
```

这就是**模式匹配**（pattern matching）：每个等式的左边都含有一个**模式**（pattern），这里是一个构造子，它说明这个等式适用于哪些参数。等式之间用 `|` 分隔。Isabelle 报告了新常量及其类型，以及一个终止序（termination order）`"{}"`；它是空的，因为 `next_light` 没有调用自身。第 8.7 节会解释这些报告。

```isabelle
value "next_light (next_light Red)"
```

```output
"Green"
  :: "light"
```

定义数据类型后，Isabelle 会提供定义 8.5 中提到的构造子性质。`simp` 可以利用不同构造子的互异性和各个构造子的单射性，下面的 `cases` 方法则依赖于构造子的穷尽性。用 `simp` 就能立即证明两个构造子不同：

```isabelle
lemma "Red ≠ Green"
  by simp
```

类型 `light` 的每个值都是这四个构造子之一，所以要证明一个关于所有值的断言，可以依次检查每个构造子。证明方法（proof method）`cases l` 把一个目标（goal）拆分成若干情形，每个构造子一个：

```isabelle
lemma "next_light (next_light (next_light (next_light l))) = l"
  apply (cases l)
```

```output state
proof (prove)
goal (4 subgoals):
 1. l = Red ⟹ next_light (next_light (next_light (next_light l))) = l
 2. l = RedAmber ⟹ next_light (next_light (next_light (next_light l))) = l
 3. l = Green ⟹ next_light (next_light (next_light (next_light l))) = l
 4. l = Amber ⟹ next_light (next_light (next_light (next_light l))) = l
```

每个子目标（subgoal）都为 `l` 假设了一个不同的值。`simp` 利用这个假设替换 `l`，然后进行计算：

```isabelle
  apply simp_all
  done
```

`simp_all` 对所有子目标应用 `simp`。只给等式代入一种灯的状态做计算，就只能检查这一个实例。这个引理涵盖了全部四种状态。由于这个类型是有限的，也可以通过穷举计算来检查所有四种状态。

最后是交通灯的时间安排。每个状态持续固定的秒数，由函数 `duration`（时长）给出：

```isabelle
fun duration :: "light ⇒ nat" where
  "duration Red = 30"
| "duration RedAmber = 2"
| "duration Green = 25"
| "duration Amber = 3"
```

### 递归数据类型 {#recursive}

列表可以任意长，所以任何枚举类型都无法描述所有的列表。**递归数据类型**（recursive datatype）在自己的定义中引用自身。下面把栈（stack）定义成你自己的数据类型；栈就是每门编程课程都会讲到的那种后进先出的存储结构：

```isabelle
datatype 'a stack = Empty | Push 'a "'a stack"
```

这样读：元素类型为 `'a` 的栈，要么是空栈 `Empty`，要么是 `Push x s`，即把元素 `x` 压入（push）栈 `s` 的顶部所得的栈。类型变量使这个类型成为多态的：`nat stack`、`light stack`，等等。不只是单个名字的参数类型，例如 `'a stack`，要放在引号里。

```isabelle
term "Push (1::nat) (Push 2 (Push 3 Empty))"
```

```output
"Push 1 (Push 2 (Push 3 Empty))"
  :: "nat stack"
```

图 8.2 把这个值画成了一棵树。每个 `Push` 有两个分支，即元素和栈的其余部分，而树以 `Empty` 结束。

::: figure id=fig-08-2
递归数据类型的值是一棵由构造子组成的树。左边的栈和右边的列表形状相同。
:::

Isabelle 自己的列表正是这种形状的数据类型。库理论 `List` 实质上把它们定义为 `datatype 'a list = Nil | Cons 'a "'a list"`，并用记号 `[]` 表示 `Nil`，用中缀的 `x # xs` 表示 `Cons x xs`。列表 `[1, 2, 3]` 是 `1 # 2 # 3 # []` 的记号，其中 `#` 向右结合。到目前为止，你用过的每个列表都是用这两个构造子构造的。

递归数据类型上的函数通常也是递归的：每个构造子一个等式，并在内层的栈上做递归调用。下面的 `height` 计算栈的高度，即栈中元素的个数：

```isabelle
primrec height :: "'a stack ⇒ nat" where
  "height Empty = 0"
| "height (Push x s) = Suc (height s)"

primrec to_list :: "'a stack ⇒ 'a list" where
  "to_list Empty = []"
| "to_list (Push x s) = x # to_list s"
```

```output all
consts
  height :: "'a stack ⇒ nat"

consts
  to_list :: "'a stack ⇒ 'a list"
```

`primrec` 是 `fun` 的一个变体，用于这种简单的递归；第 8.4 节会比较两者。`to_list` 把栈变成列表，栈顶元素排在最前面：

```isabelle
value "to_list (Push (1::nat) (Push 2 (Push 3 Empty)))"
```

```output
"[1, 2, 3]"
  :: "nat list"
```

### 选项与有序对 {#options}

空栈的栈顶元素是什么？程序可能会抛出异常，在 C 中访问无效内存可能引发未定义行为。类型为 `'a stack ⇒ 'a` 的 HOL 函数即使对 `Empty` 也有**某个**元素作为结果，尽管未必有计算它的代码。如果想明确表示“没有结果”，可以改变结果类型。HOL 库中的定义大致如下：

`datatype 'a option = None | Some 'a`

类型为 `'a option` 的值要么是 `None`，表示“没有结果”，要么是 `Some x`，表示结果为 `x`。可能失败的函数返回一个选项值。下面的 `top` 返回栈顶元素，`pop` 把栈顶元素弹出（pop）：

```isabelle
fun top :: "'a stack ⇒ 'a option" where
  "top Empty = None"
| "top (Push x s) = Some x"

fun pop :: "'a stack ⇒ ('a × 'a stack) option" where
  "pop Empty = None"
| "pop (Push x s) = Some (x, s)"
```

对非空栈，`pop` 把栈顶元素和栈的其余部分组成一个类型为 `'a × 'a stack` 的**有序对**（pair）`(x, s)`，返回包含这个有序对的选项值。

```isabelle
value "pop (Push Red (Push Green Empty))"
```

```output
"Some (Red, Push Green Empty)"
  :: "(light × light stack) option"
```

::: definition 有序对与选项
当 `a :: τ₁` 且 `b :: τ₂` 时，**有序对**`(a, b)` 的类型是 `τ₁ × τ₂`；函数 `fst` 和 `snd` 分别返回它的第一个和第二个分量。三元组 `(a, b, c)` 是 `(a, (b, c))` 的简写。**选项类型**（option type）`'a option` 的值是 `None`，以及对每个 `x :: 'a` 而言的 `Some x`；它是可能缺失的结果的类型。
:::

### 用 case 拆开值 {#case}

接收选项值的函数必须处理两种可能。除了在等式中做模式匹配之外，HOL 还有 **case 表达式**（case expression），它在一个项的内部把一个值与若干模式进行匹配：

```isabelle
fun top_or :: "'a ⇒ 'a stack ⇒ 'a" where
  "top_or d s = (case top s of None ⇒ d | Some x ⇒ x)"
```

`top_or d s` 是 `s` 的栈顶元素，或当 `s` 为空时的默认值 `d`。将 `case t of p₁ ⇒ e₁ | p₂ ⇒ e₂` 读作：计算 `t`，找到匹配其值的第一个模式 pᵢ，并返回 eᵢ，其中模式的变量代表匹配部分。箭头与函数类型中的 ⇒ 相同。较大项中的 `case` 表达式通常需要括号来标记其范围，如 `if … then … else …`。

```isabelle
value "top_or Red (Push Green Empty)"
value "top_or Red Empty"
```

```output all
"Green"
  :: "light"

"Red"
  :: "light"
```

模式可以嵌套。`Some (x, s)` 匹配一个包含有序对的选项值，并给有序对的两个部分都起了名字：

```isabelle
value "case pop (Push Green (Push Red Empty)) of None ⇒ [] | Some (x, s) ⇒ [x, x]"
```

```output
"[Green, Green]"
  :: "light list"
```

::: tip
`fun` 的等式和 `case` 表达式是同一件事的两种写法。如果函数的行为取决于参数的形状，就用等式；如果需要拆开的是一个中间结果，例如上面的 `top s`，就用 `case`。
:::

## 定义函数的三种方式 {#definitions}

你已经用过 `fun` 和 `primrec` 了。HOL 还有第三个命令：`definition`。三者的区别在于：接受什么样的定义，替你证明什么，以及证明怎样使用它们。

### 非递归函数：definition {#definition}

这个交通灯立在一个十字路口，路口的两个灯分别控制南北和东西两个方向。一条简单而严格的安全规则规定：在每个时刻，两个灯中至少有一个处于状态 `Red`（只亮红灯，而不是红灯和黄灯同时亮）。路口的状态是由两个灯组成的有序对，而这条规则是这种有序对上的函数 `safe`（安全）：

```isabelle
definition safe :: "light × light ⇒ bool" where
  "safe p = (fst p = Red ∨ snd p = Red)"
```

```output
consts
  safe :: "light × light ⇒ bool"
```

`definition` 用单个等式 `f x₁ … xₙ = t` 引入一个常量，其中右边的 `t` 不能提到 `f`：不能递归，等式左边也不能用模式匹配。Isabelle 把这个等式存为一个名为 `safe_def` 的定理：

```isabelle
thm safe_def
```

```output
safe ?p = (fst ?p = Red ∨ snd ?p = Red)
```

问号标出的是模块 7 中的图式变量（schematic variable）：这个等式对每个 `p` 都成立。现在证明某个特定的状态是安全的：

```isabelle fails
lemma "safe (Red, Green)"
  by simp
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. safe (Red, Green)
```

`simp` 根本没能开始：消息“Failed to apply initial proof method”的意思是“未能应用初始证明方法”。与 `fun` 和 `primrec` 的等式不同，`definition` 的等式不会交给化简器（simplifier），所以对 `simp` 来说，`safe` 是一个未知的函数。指明这个定义，`simp` 就会使用它：

```isabelle
lemma "safe (Red, Green)"
  by (simp add: safe_def)

lemma "¬ safe (Green, Amber)"
  by (simp add: safe_def)

lemma safe_Red: "safe (Red, l)"
  by (simp add: safe_def)
```

最后一条引理对东西方向的灯的每个状态 `l` 都成立：只要南北方向只亮红灯，无论东西方向的灯显示什么，路口都满足这条安全规则。

::: keyidea
默认情况下，`definition` 不会把等式注册为化简规则（simplification rule）。你可以用 `simp add: f_def` 临时提供这个等式，也可以把它注册起来供以后使用（模块 9）。这样设计有其用意。定义引入一个概念。一旦证明了它的重要性质，例如 `safe_Red`，后续证明就应当直接使用这些性质，不必再展开定义。这样证明会很简短。而且只要这些性质仍然成立，即使定义改变，也只需修改证明这些性质的部分。模块 9 将介绍更多控制化简器的方法。
:::

::: pitfall
`definition` 不接受模式。如果在左边为有序对写一个模式，定义就会被拒绝：

```isabelle fails
definition safe2 :: "light × light ⇒ bool" where
  "safe2 (a, b) = (a = Red ∨ b = Red)"
```

```output
*** Bad arguments on lhs: "(a, b)"
*** The error(s) above occurred in definition:
*** "safe2 (a, b) ≡
***  a = Red ∨
***  b =
***  Red"
```

消息“Bad arguments on lhs”的意思是“左边（lhs）的参数不合法”。像上面那样使用 `fst` 和 `snd`，或者使用 `case` 表达式，或者改用接受模式的 `fun`。
:::

### 递归函数：fun 与 primrec {#fun-primrec}

对于这里的简单数据类型，`primrec` 使用**原始递归**（primitive recursion）。模式是构造子，其参数都是变元。递归调用只能作用于参数的直接递归子项，例如在 `Push x s` 对应的等式中调用 `height s`。这样的函数一定终止，所以 `primrec` 不需要单独的终止性证明，只报告新常量。定义 `height` 时你就见过这样的消息。

`fun` 接受的定义要多得多。它允许嵌套模式、对多个参数做模式匹配、等式之间有重叠，还支持许多 Isabelle 能自动证明终止的递归定义。下面的函数将列表元素逐个压入栈中，每次递归调用都会改变两个参数：

```isabelle
fun push_all :: "'a list ⇒ 'a stack ⇒ 'a stack" where
  "push_all [] s = s"
| "push_all (x # xs) s = push_all xs (Push x s)"
```

```output
consts
  push_all :: "'a list ⇒ 'a stack ⇒ 'a stack"

Found termination order: "(λp. length (fst p)) <*mlex*> {}"
```

`fun` 报告了它是怎样证明终止性的：第一个参数（即由参数组成的有序对 `p` 中的 `fst p`）的长度在每次递归调用中都变小。最后压入的元素位于栈顶：

```isabelle
value "to_list (push_all [1, 2, 3::nat] Empty)"
```

```output
"[3, 2, 1]"
  :: "nat list"
```

两个命令都把定义等式交给化简器，名字为 `f.simps`：

```isabelle
thm height.simps
```

```output
  height Empty = 0
  height (Push ?x ?s) = Suc (height ?s)
```

| | `definition` | `primrec` | `fun` |
|---|---|---|---|
| 递归 | 不允许 | 原始递归，只作用于直接递归子项 | 一般递归，须证明终止 |
| 模式 | 不允许，形式为 `f x₁ … xₙ = t` | 参数为变元的构造子模式 | 构造子模式，允许嵌套和重叠 |
| 由 `simp` 使用 | 默认未注册；添加 `f_def` | `f.simps` 默认注册 | `f.simps` 默认注册 |
| 终止性 | 不涉及递归终止问题 | 由形式保证 | 自动证明。若证明失败，则拒绝该定义 |

该怎么选？要定义一个非递归的概念，并在抽象层面推理，就用 `definition`。要定义递归函数或使用模式匹配，就用 `fun`。如果函数完全遵循数据类型的结构，又想确保无需单独证明终止性，就用 `primrec`。很多人几乎总是用 `fun`，就像模块 1 定义 `double` 时那样。

### 缺失与重叠的模式 {#patterns}

如果等式没能覆盖所有构造子，会发生什么？下面的函数漏掉了空栈：

```isabelle
fun top_value :: "'a stack ⇒ 'a" where
  "top_value (Push x s) = x"
```

```output
### Missing patterns in function definition:
### top_value Empty = undefined

consts
  top_value :: "'a stack ⇒ 'a"

Found termination order: "{}"
```

Isabelle 接受了这个定义，但给出了警告，并用等式 `top_value Empty = undefined` 补全了定义。它用这个等式构造函数，却没有把它加入 `top_value.simps`，所以 `simp` 不会自动使用它。这里的 `undefined` 是个多态常量，除了类型以外，没有规定它取什么值。`top_value Empty` 是**某个**元素，但定义没有指明是哪一个。和所有 HOL 函数一样，这个函数是全函数，只是它在 `Empty` 上的值**未指定**（unspecified）。当你试图计算这个值时，`value` 背后的代码没有可用的等式，会因异常而停下来（第 8.8 节会解释这些代码从何而来）：

```isabelle fails
value "top_value (Empty :: nat stack)"
```

```output
*** exception Match raised⌂
```

⌂ 指向生成的程序中的位置，并不指向你的理论。库函数 `hd` 取列表的第一个元素，它对 `[]` 的返回值同样未指定，`value "hd ([] :: light list)"` 也会因同一个异常而失败。

::: tip
缺少模式常常意味着你漏想了一种情形。不妨像 `top` 那样返回一个选项值，让调用者处理空栈的情形。漏掉构造子时，`primrec` 也会给出警告，例如 `No equation for constructor "Empty"`（没有对应于构造子“Empty”的等式）。
:::

等式也可能**重叠**（overlap），即一个参数匹配多个模式。这时 `fun` 和 Haskell、ML 一样，会使用第一个匹配的等式：

```isabelle
fun is_red :: "light ⇒ bool" where
  "is_red Red = True"
| "is_red l = False"
```

变元 `l` 匹配灯的所有状态，也包括 `Red`。为了解决重叠问题，`fun` 把第二个等式拆开，为其余每个构造子各写一个等式。用 `thm` 就能看到：

```isabelle
thm is_red.simps
```

```output
  is_red Red = True
  is_red RedAmber = False
  is_red Green = False
  is_red Amber = False
```

所以等式的顺序很重要。如果把一般情形的等式放在前面，特殊情形的等式就永远用不上了。Isabelle 会拒绝这样的定义：

```isabelle fails
fun is_red2 :: "light ⇒ bool" where
  "is_red2 l = False"
| "is_red2 Red = True"
```

```output
*** Equation is redundant (covered by preceding clauses):
*** is_red2 Red =
*** True
```

`primrec` 完全不接受重叠的等式。它要求模式是应用于变元的构造子，单独一个变元 `l` 不符合要求：

```isabelle fails
primrec is_red3 :: "light ⇒ bool" where
  "is_red3 Red = True"
| "is_red3 l = False"
```

```output
*** Constructor pattern missing in left-hand side at
***   is_red3 l =
***   False
```

### 当名称拼写错误时 {#names}

第 8.1 节中你已经看到，项中拼错的名字会变成自由变元。如果一个自由变元只出现在定义等式的右边，参数就无法确定它的值，Isabelle 因此会拒绝这个定义：

```isabelle fails
fun cycle_time :: "light list ⇒ nat" where
  "cycle_time [] = 0"
| "cycle_time (l # ls) = duraton l + cycle_time ls"
```

```output
*** Variable "duraton" occurs on right hand side only:
*** ⋀l ls duraton.
***    cycle_time (l # ls) =
***    duraton l +
***    cycle_time
***     ls
```

这条消息把 `duraton` 列为等式的变元之一（在表示“对所有”的 ⋀ 后面）。你把 `duration` 拼错了，Isabelle 就把拼错的名字当作变元。对于类型名和定理名，Isabelle 会查找相应的定义，因此拼错时会报告“Undefined”（未定义）：

```isabelle fails
thm duraton.simps
```

```output
*** Undefined fact: "duraton.simps"⌂
```

在类型签名里把 `light` 拼成 `lights` 也一样，你会看到消息 `Undefined type name: "lights"`（类型名“lights”未定义）。

## 实践中的列表 {#lists}

回到交通灯。状态列表可以描述灯的状态随时间的变化。`trace n l` 是从 `l` 开始的前 `n` 个状态组成的列表：

```isabelle
fun trace :: "nat ⇒ light ⇒ light list" where
  "trace 0 l = []"
| "trace (Suc n) l = l # trace n (next_light l)"
```

```output
consts
  trace :: "nat ⇒ light ⇒ light list"

Found termination order: "(λp. size (fst p)) <*mlex*> {}"
```

```isabelle
value "trace 6 Red"
```

```output
"[Red, RedAmber, Green, Amber, Red, RedAmber]"
  :: "light list"
```

::: example 手算 trace 的值
`value` 执行的计算遵循定义等式，你可以在纸上做同样的操作。将 `3` 写为 `Suc (Suc (Suc 0))`：

$$
\begin{aligned}
\mathit{trace}\;3\;\mathit{Red} &= \mathit{Red} \mathbin{\#} \mathit{trace}\;2\;(\mathit{next\_light}\;\mathit{Red}) = \mathit{Red} \mathbin{\#} \mathit{trace}\;2\;\mathit{RedAmber}\\
&= \mathit{Red} \mathbin{\#} \mathit{RedAmber} \mathbin{\#} \mathit{trace}\;1\;\mathit{Green}\\
&= \mathit{Red} \mathbin{\#} \mathit{RedAmber} \mathbin{\#} \mathit{Green} \mathbin{\#} \mathit{trace}\;0\;\mathit{Amber}\\
&= [\mathit{Red}, \mathit{RedAmber}, \mathit{Green}]
\end{aligned}
$$

每一步都用到了 `trace` 或 `next_light` 的一个等式。每次递归调用的第一个参数都会变小，所以计算最终会到达 `trace 0`，然后停止。
:::

### 列表库 {#library}

理论 `List` 是 `Main` 的一部分。它定义了大约一百个列表函数，并证明了一千多条相关引理。下面列出的是你最常用的函数：

| 函数 | 它计算什么 | 例 |
|---|---|---|
| `length xs` | 元素的数量 | `length [a, b] = 2` |
| `xs @ ys` | `xs` 后接 `ys` | `[a] @ [b, c] = [a, b, c]` |
| `map f xs` | `f` 应用于每个元素 | `map f [a, b] = [f a, f b]` |
| `filter P xs` | 满足 `P` 的元素 | 若 `P a` 且 `¬ P b`，则 `filter P [a, b] = [a]` |
| `foldr f xs e` | 从右向左用 `f` 合并各元素 | `foldr f [a, b] e = f a (f b e)` |
| `zip xs ys` | 由对应元素组成的有序对 | `zip [a, b] [c, d] = [(a, c), (b, d)]` |
| `take n xs`, `drop n xs` | 前 `n` 个元素；其余 | `take 1 [a, b] = [a]` |
| `xs ! n` | 元素编号 `n`，从 0 开始计数 | `[a, b] ! 1 = b` |
| `[m..<n]` | 从 `m` 开始、小于 `n` 的自然数 | `[2..<5] = [2, 3, 4]` |

将它们应用于轨迹。一个周期中每个状态持续多长时间，整个周期持续多长时间？

```isabelle
value "map duration (trace 4 Red)"
```

```output
"[30, 2, 25, 3]"
  :: "nat list"
```

```isabelle
value "sum_list (map duration (trace 4 Red))"
```

```output
"60"
  :: "nat"
```

一个完整周期耗时一分钟。`sum_list` 对数字列表求和。在更长的轨迹中，哪些状态是绿色的？

```isabelle
value "filter (λl. l = Green) (trace 9 Red)"
```

```output
"[Green, Green]"
  :: "light list"
```

`foldr` 提供了一种把列表中所有元素合并成一个值的通用方法。`foldr f [x₁, x₂, x₃] e` 就是 `f x₁ (f x₂ (f x₃ e))`。从最右端的 `e` 开始，依次把每个元素与已有的结果合并。如果让 `f` 把每个状态的持续时间加到累计时间上，就能再次算出一个周期的时长：

```isabelle
value "foldr (λl t. duration l + t) (trace 4 Red) 0"
```

```output
"60"
  :: "nat"
```

图 8.3 并排展示了 `map`、`filter` 和 `foldr` 如何处理同一个周期的状态。

::: figure id=fig-08-3
`map` 变换每个元素，`filter` 保留其中部分元素，`foldr` 将它们组合为一个值。`sum_list` 是带有初始值 0 的 `foldr (+)`。
:::

`zip` 按元素对两个列表进行配对，`[0..<4]` 是数字 0、1、2 和 3 的列表，因此它们共同对状态进行编号：

```isabelle
value "zip [0..<4] (trace 4 Red)"
```

```output
"[(0, Red), (1, RedAmber), (2, Green), (3, Amber)]"
  :: "(nat × light) list"
```

`length` 统计元素，`take`、`drop` 和 `!` 截断列表并选取元素。位置从 0 开始计数：

```isabelle
value "length (trace 6 Red)"
value "take 2 (trace 6 Red)"
value "drop 4 (trace 6 Red)"
value "trace 6 Red ! 2"
```

```output all
"6"
  :: "nat"

"[Red, RedAmber]"
  :: "light list"

"[Red, RedAmber]"
  :: "light list"

"Green"
  :: "light"
```

### 列表推导 {#comprehension}

和 Haskell、Python 一样，HOL 也可以用**列表推导式**（list comprehension）表示 `map` 和 `filter` 的组合。`[e. x ← xs, P x]` 从 `xs` 中找出满足 `P x` 的元素 `x`，将每个这样的 `x` 对应的 `e` 的值依次组成列表。用 `<-` 输入 ←。下面列出一个周期中持续时间较短的状态及其时长：

```isabelle
value "[(l, duration l). l ← trace 4 Red, duration l < 10]"
```

```output
"[(RedAmber, 2), (Amber, 3)]"
  :: "(light × nat) list"
```

表达式 `(l, duration l)` 为每个选中的元素构造一个有序对。`l ← trace 4 Red` 是**生成器**（generator），依次取出列表中的元素 `l`。`duration l < 10` 是条件。生成器和条件都可以有多个，用逗号分隔。

::: pitfall
有些列表函数对某些参数的返回值未指定，例如 `hd []`（空列表的首元素），以及当 `n` 超出 `xs` 的索引范围时的 `xs ! n`。这些项表示相应类型的**某个**值，但没有指明是哪一个。和第 8.4 节中的 `top_value` 一样，用 `value` 计算这样的值时可能因异常而停止。定义中使用 `hd xs` 前要确保 `xs` 非空，使用 `xs ! n` 前要确保 `n < length xs`。
:::

## 数与类型类 {#numbers}

HOL 拥有多种数值类型：`nat`、`int`，以及通过理论 `Complex_Main` 引入的 `real` 和 `complex`。本系列仅需 `nat` 和 `int`。

### 自然数与整数 {#nat-int}

类型 `nat` 可以看作有两个构造子 `0` 和 `Suc` 的数据类型。每个自然数要么是 `0`，要么是某个较小的自然数 `n` 的后继 `Suc n`。所以你可以像 `trace` 那样，通过匹配 `0` 和 `Suc n` 来定义 `nat` 上的函数。数值字面量 `3` 和 `Suc (Suc (Suc 0))` 表示同一个自然数，但写法不同。本节末尾的易错点会说明这对 `simp` 有什么影响。`value` 用数值字面量的形式打印自然数：

```isabelle
value "Suc (Suc 0)"
```

```output
"2"
  :: "nat"
```

类型 `int` 还包含负整数。这两种类型的差异在减法上最为明显：

```isabelle
value "(2::nat) - 3"
value "(2::int) - 3"
```

```output all
"0"
  :: "nat"

"- 1"
  :: "int"
```

Isabelle 打印负数时，在减号后保留一个空格。

::: definition 截断减法
`nat` 上的减法是**截断**的（truncated）。只要 `m ≤ n`，`m - n` 就等于 `0`，因为没有小于 0 的自然数。`int` 上的减法是通常的整数减法。
:::

::: pitfall
截断减法会让一些熟悉的定律失效。在 `nat` 上，`(m - n) + n = m` 只有在 `n ≤ m` 时才成立。例如 `m = 5`、`n = 7` 时，左边等于 `0 + 7 = 7`。用 `nat` 表示银行账户余额，就无法表示透支。即使取款额超过余额，计算结果也只会是 0，既不记录欠款，也不报错。如果负值有意义，就用 `int`，否则在减之前先检查 `n ≤ m`。
:::

在 `nat` 和 `int` 上都用 `div` 求商，用 `mod` 求余数：

```isabelle
value "(17::nat) div 5"
value "(17::nat) mod 5"
value "(-17::int) div 5"
value "(-17::int) mod 5"
```

```output all
"3"
  :: "nat"

"2"
  :: "nat"

"- 4"
  :: "int"

"3"
  :: "int"
```

在 `int` 上，除数非零时，`div` 向下取整（朝负无穷方向），所以 `-17 div 5` 等于 −4。`mod` 给出的余数使 `(a div b) * b + a mod b = a` 成立。这里 (−4) · 5 + 3 = −17。那么除以零呢？

```isabelle
value "(17::nat) div 0"
```

```output
"0"
  :: "nat"
```

::: fact 除以零
在 HOL 中，对每个自然数或整数 `a`，都有 `a div 0 = 0` 和 `a mod 0 = a`（库引理 `div_by_0` 和 `mod_by_0`）。
:::

这并非错误。每个 HOL 函数都是全函数，所以 `17 div 0` 必须有某个数作为结果。库选择 0，这使得很多定律无需附加条件就能成立。如果程序必须拒绝除以零，就需要显式检查除数，因为逻辑本身不会为这种操作报错。若要排除除数为零的情形，就在引理中加上假设 `b ≠ 0`。

函数 `int :: nat ⇒ int` 和 `nat :: int ⇒ nat` 在两种类型之间进行转换；`nat` 将负整数映射为 0。运算符 `/` 是实数域等域上的除法，而非在 `nat` 或 `int` 上，`x ^ n` 是幂 xⁿ，其中 `n` 为自然数。

### 重载与类型类 {#classes}

你已经在 `nat` 和 `int` 上用过 `+`、`0` 和数值字面量了。这些名字都是**重载**的（overloaded），也就是说，同一个名字有多种含义，具体取哪一种由类型决定。不过，并非所有类型都能使用这些名字。例如，交通灯的状态不是数：

```isabelle fails
value "next_light 3"
```

```output
*** Type unification failed: No type arity light :: numeral
***
*** Type error in application: incompatible operand type
***
*** Operator:  next_light :: light ⇒ light
*** Operand:   3::??'a :: ??'a
***
```

“No type arity light :: numeral”表示类型 `light` 不属于支持数值字面量的类 `numeral`，因此 `3` 不能是该灯色类型的值。Isabelle 用 arity 记录类型属于某个类的信息，并用**类型类**（type class）管理重载。

::: definition 类型类与类型类约束
**类型类**是一个有名称的类型集合，所含类型提供指定的运算，有时还要满足某些定律。例如，`plus` 所含的类型有运算 `+`，`zero` 要求有 `0`，`numeral` 要求有数值字面量 1、2、3 等，并且 `+` 满足结合律，`ord` 要求有 `≤` 和 `<`。属于一个类的类型称为该类的**实例**。`nat` 和 `int` 都是上述四个类的实例。**类型类约束**（sort）是一组类型类，记作 `{c₁, …, cₙ}`，单个类可以写成 `c`。给类型变量加上这样的约束时，`'a::{one, plus}` 表示同时是 `one` 和 `plus` 实例的任意类型。
:::

::: analogy
类型类的作用类似于 Java 的接口或 Rust 的特征（trait），Haskell 的类型类也是同一个思路。类型类约束规定了未知类型必须实现哪些接口。
:::

::: pitfall
这里的“sort”和模块 3 中的意思不同。在多类别逻辑中，sort 指个体所属的类别，大致相当于 Isabelle 中的类型。在 Isabelle 中，sort 则是一组类型类，表示对类型的约束，本身并不是一个类型。
:::

Isabelle 默认隐藏类型类约束。开启 `show_sorts` 选项，就能看到它们：

```isabelle
declare [[show_sorts]]
term "x + 1"
term "2 + 2"
declare [[show_sorts = false]]
```

```output all
"(x::'a::{one,plus}) + 1"
  :: "'a::{one,plus}"

"(2::'a::numeral) + (2::'a::numeral)"
  :: "'a::numeral"
```

现在你能看出 Isabelle 对第 8.1 节中的 `'a` 知道些什么了。`x + 1` 的类型是支持 `1` 和 `+` 的**某个**类型，`2 + 2` 的类型则是 `numeral` 类中的某个类型。这正是读懂下面这条消息的关键。模块 1 中说过，要到这里再解释它：

```isabelle fails
value "2 + 2"
```

```output
*** Wellsortedness error:
*** Type 'a not of sort term_of
*** Cannot derive subsort relation numeral < term_of
```

为了打印结果，`value` 要把计算出的值转换回项。它用重载函数 `term_of` 来做这件事。凡是属于 `term_of` 类的类型都有这个函数，例如 `nat`、`int`、元素类型属于这个类的列表，以及你在这里定义的数据类型。现在逐行看这条消息。

- **Wellsortedness error**（类型类约束错误）：要求某个类型属于某个类，但 Isabelle 无法确定它是否属于这个类。
- **Type 'a not of sort term_of**（类型 'a 不满足 term_of 约束）：`2 + 2` 的类型是未知的 `'a`，而 `value` 要求它属于 `term_of` 类。
- **Cannot derive subsort relation numeral < term_of**（无法推出约束之间的关系 numeral < term_of）：Isabelle 只知道 `'a` 属于 `numeral`。只有当 `numeral` 中的每个类型也属于 `term_of` 时，这条信息才够用。也就是说，`numeral` 必须是 `term_of` 的子类，记作 `numeral < term_of`，但这个关系并不成立。

解决方法和模块 1 中的一样，指明你想用的类型，例如 `value "2 + 2 :: nat"`。同样，缺少类型信息也可能导致证明失败：

```isabelle fails
lemma "x + 0 = x"
  by simp
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. x + 0 = x
```

这个目标涉及满足约束 `{plus, zero}` 的任意类型，也就是有某个 `+` 运算和某个 `0` 的类型。这两个类都没有规定 `0` 是 `+` 的单位元，所以无法证明这个等式对所有这样的类型都成立。对自然数来说，这却是一条算术定律：

```isabelle
lemma "x + 0 = (x::nat)"
  by simp
```

::: pitfall
`value` 能用数值字面量进行计算，`simp` 却不能直接让这样的字面量匹配 `Suc` 模式。`trace` 的定义等式用的是 `0` 和 `Suc n`，而从语法上看，`2` 两者都不匹配：

```isabelle fails
lemma "trace 2 Red = [Red, RedAmber]"
  by simp
```

```output
*** Failed to apply initial proof method⌂:
*** goal (1 subgoal):
***  1. trace 2 Red = [Red, RedAmber]
```

库引理 `numeral_eq_Suc` 能把数值字面量重写成对一个较小的数应用 `Suc` 的形式，这样就能使用 `trace` 的等式了：

```isabelle
lemma "trace 2 Red = [Red, RedAmber]"
  by (simp add: numeral_eq_Suc)
```
:::

## 为什么 fun 需要终止性 {#termination}

此前每次成功用 `fun` 定义函数，你都见到过“Found termination order”（已找到终止序）。第 5.7 节解释了 Isabelle 为什么要求终止性、什么是度量，以及 `fun` 拒绝定义时如何读报错。模块 1 提过这个问题。本节先复习终止性的理由，并说明它与第 8.4 节三种定义函数的方法的关系，然后逐项读懂 Isabelle 的终止性报告，看看已知函数终止而 Isabelle 未能证明时该怎么做。

### 全函数与一致性 {#total}

用 `fun` 定义函数时，Isabelle 会把定义等式变成定理。例如执行 `fun next_light` 之后，`next_light Red = RedAmber` 就成了可以在任何证明中使用的定理。只有当确实存在满足这些等式的函数时，这样做才安全。模块 5 以函数 `bad :: nat ⇒ nat` 的“定义”`bad n = bad n + 1` 为例，展示了否则会出什么问题。假设 Isabelle 接受了这个定义：

1. 这个等式对每个 `n` 都成立。取 `n = 0`，用 `k` 表示 `bad 0`，定理就说 `k = k + 1`。
2. 两边同时减去 `k`。即使用截断减法，也有 `k - k = 0` 和 `(k + 1) - k = 1`，于是 `0 = 1` 就成了定理。
3. 但 `0 ≠ 1` 也是定理，因为 `1` 就是 `Suc 0`，而不同构造子构造出的值互不相同（定义 8.5，第 8.6 节说明了 `nat` 为何可以看作数据类型）。
4. 一个命题和它的否定合在一起就构成矛盾，而从矛盾可以推出任何命题。这就是模块 2 的爆炸原理，也是模块 6 的 (⊥E) 规则。

一个错误的等式会使每个陈述成为定理，且每个证明都毫无价值。

::: keyidea
第 8.4 节中那样的 `definition` 定义无需证明就能安全使用。等式右边没有用到正在定义的常量，所以不会循环，也不会导致逻辑不一致。`fun` 不会直接相信你写的递归等式。Isabelle 会先用这种安全的非递归定义为你构造函数，再以此为基础把你写的等式作为定理**证明**出来。这个证明需要用到终止性。如果 Isabelle 找不到终止性证明，`fun` 就会失败，不会把无条件的定义等式作为定理提供给你。底层的 `function` 包可以保留部分定义和有条件的事实，这一点超出了本篇入门教程的范围。
:::

如果每条递归调用链最终都到达一个不含递归调用的等式，就能像例 8.1 那样，一步步确定函数对每个参数的取值，证明也就能完成。不终止的等式未必会导致矛盾。模块 5 指出，每个函数都满足 `f n = f n`。不过，`fun` 不尝试区分哪些等式有害、哪些无害，只有能证明终止时才接受递归定义。缺少模式（第 8.4 节）是另一回事。这只是让某个值没有明确规定，本身不会带来矛盾，所以 `fun` 只会发出警告。

### 阅读终止性消息 {#termination-messages}

和模块 5 中一样，为了证明终止性，Isabelle 会寻找一个度量（measure），也就是把参数映射到自然数的函数。它的值要在每次递归调用时都变小。Isabelle 会根据参数的大小构造候选度量。

::: definition 大小
对于这里的数据类型，Isabelle 提供了表示**大小**（size）的自然数 `size x`。自然数 `n` 的大小就是 `n` 本身，列表的大小就是它的长度。对于我们定义的栈，`Empty` 的大小为 0，每个 `Push` 都使内部栈的大小增加 1，所以 `size (Push 1 (Push 2 Empty))` 等于 2。`light` 的每个值的大小都是 0。其他数据类型计算大小的等式可能不同。可以查看 Isabelle 为它们生成的事实 `t.size`，不要想当然地认为 `size` 会把每个构造子或每个存储的元素都算进去。
:::

当搜索成功时，`fun` 打印它找到的度量。你在此模块中见过三种报告：

| 报告 | 含义 |
|---|---|
| `"{}"` | 无递归调用，无需证明 (`next_light`, `top`) |
| `"(λp. size (fst p)) <*mlex*> {}"` | 第一个参数的大小减小（`trace`） |
| `"(λp. length (fst p)) <*mlex*> {}"` | 第一个参数（一个列表）的长度递减（`push_all`） |

和模块 5 中一样，多参数函数的各个参数组成一个元组 `p`，所以 `fst p` 就是第一个参数。`<*mlex*>` 按字典序组合多个度量。模块 5 中的阿克曼函数用了两个度量，如果第一个不变，第二个就必须减小。最后的 `{}` 表示这个序列到此结束。

搜索失败时，Isabelle 会打印它做过的尝试。模块 5 中读过 `bad` 的报错消息，其中有一处递归调用和一个度量。一般来说，这类消息由四部分组成：

- **Calls**（调用）列出各处递归调用，依次标为 a)、b) 等，并给出调用前后的参数。例如 `a) n ~> n div 2` 表示以 `n` 为参数的调用引出一次以 `n div 2` 为参数的调用。
- **Measures**（度量）列出 Isabelle 尝试的度量，依次编号为 1)、2) 等。
- **Result matrix**（结果矩阵）中每行对应一处调用，每列对应一个度量。每个条目说明 Isabelle 能证明该度量在这次调用时如何变化。`<` 表示减小，`<=` 表示不增（可能不变），`?` 表示前两者都未能证明，`F` 表示增大，因此不可能在这里减小。
- **Unfinished subgoals**（未完成的子目标）列出 Isabelle 未能证明的陈述，每个都标有调用、度量和关系。例如 `(b, 1, <)` 断言度量 1 在调用 b) 时减小。

如果 Isabelle 能依次选出若干度量，使每次调用在某个选中的度量下都有 `<`，且在此前选中的所有度量下都有 `<=`，就找到了按字典序排列的终止序。如果没有合适的选择，消息最后会写着 **Could not find lexicographic termination order**（未能找到字典序形式的终止序）。练习 8.8 还有三份报告供你预测和解读。

::: example 一个至今无人证明会终止的函数
模块 5 在讨论终止性时，最后介绍了考拉兹函数（Collatz function）。从正整数 `n` 出发，偶数减半，奇数乘 3 加 1。若这个著名的“3n + 1”过程能到达 1，函数就给出所需步数。下面的定义对 0 也直接返回 0。看看 Isabelle 给出了什么消息：

```isabelle fails
fun collatz :: "nat ⇒ nat" where
  "collatz n = (if n ≤ 1 then 0
                else if n mod 2 = 0 then collatz (n div 2) + 1
                else collatz (3 * n + 1) + 1)"
```

```output
consts
  collatz :: "nat ⇒ nat"

*** Unfinished subgoals:
*** (b, 1, <):
***  1. ⋀n. ⟦¬ n ≤ Suc 0; n mod 2 = Suc 0⟧ ⟹ False
*** (b, 1, <=):
***  1. ⋀n. ⟦¬ n ≤ Suc 0; n mod 2 = Suc 0⟧ ⟹ False
*** Calls:
***   a) n ~> n div 2
***   b) n ~> 3 * n + 1
*** Measures:
***   1) size
*** Result matrix:
***     1
*** a:  <
*** b:  ?
***
*** Could not find lexicographic termination order.
```

这里有两处调用和一个度量，即 `n` 的大小。调用 a) 的参数为 `n div 2`，度量减小，对应的条目为 `<`。调用 b) 的参数为 `3 * n + 1`。两个未完成的子目标表明，Isabelle 尝试证明度量减小（`<`）或至少不增（`<=`）后，都还需要在这次调用的条件下（`n` 大于 1 且为奇数）证明 `False`。由于 `3 * n + 1` 大于 `n`，这两个目标都无法证明。（只有当这样的目标化为不带条件的 `False` 时，Isabelle 才会写 `F`。这里还保留着条件，所以条目为 `?`。）调用 b) 所在行没有 `<`，因此用这个度量找不到终止序。也没有人知道还有什么度量可用。正如模块 5 所说，证明这个函数终止就能解决至今悬而未决的考拉兹猜想。
:::

### 当 Isabelle 需要帮助时 {#termination-help}

有些函数确实会终止，但 Isabelle 尝试的度量不足以证明这一点。例如，司机要等多久才会亮绿灯？从任一状态开始，累加各状态的持续时间，直到绿灯亮起：

```isabelle fails
fun wait :: "light ⇒ nat" where
  "wait l = (if l = Green then 0 else duration l + wait (next_light l))"
```

```output
consts
  wait :: "light ⇒ nat"

*** Unfinished subgoals:
*** (a, 1, <):
***  1. ⋀l. l ≠ Green ⟹ size (next_light l) < size l
*** (a, 1, <=):
***  1. ⋀l. l ≠ Green ⟹ size (next_light l) ≤ size l
*** Calls:
***   a) l ~> next_light l
*** Measures:
***   1) size
*** Result matrix:
***     1
*** a:  ?
***
*** Could not find lexicographic termination order.
```

这个函数确实会终止。从任意状态出发，最多三步后灯就变绿。但是 Isabelle 唯一尝试的度量是 `l` 的大小。按定义 8.9，每种灯色的大小都是 0。恒为 0 的度量无法减小，所以 `<` 的子目标为假。`<=` 的子目标为真，但证明需要把 `l` 分为四种情形，Isabelle 并未尝试这样做，所以矩阵中的条目为 `?`。

一种办法是把函数改写成显然会终止的形式。这里可以借助库函数，先取前四个状态，用 `takeWhile` 保留第一次亮绿灯之前的状态，再累加它们的持续时间。`takeWhile P xs` 给出 `xs` 中所有元素都满足 `P` 的最长前缀。下面的定义完全不涉及递归：

```isabelle
definition wait :: "light ⇒ nat" where
  "wait l = sum_list (map duration (takeWhile (λx. x ≠ Green) (trace 4 l)))"

value "map wait [Red, RedAmber, Green, Amber]"
```

```output
"[32, 2, 0, 35]"
  :: "nat list"
```

如果司机恰好在黄灯亮起时到达，就要等 3 + 30 + 2 = 35 秒。

如果没法自然地改写函数，也可以自己给出度量。模块 5 中就有一个例子。`sum_from i n = (if n < i then 0 else i + sum_from (i + 1) n)` 把从 `i` 到 `n` 的数累加起来。每次递归调用都会使距离 `n + 1 - i` 减小，所以函数会终止。但两个参数都没有减小，`fun` 也就找不到证明。命令 `function` 将定义与终止性证明分开：

```isabelle
function sum_from :: "nat ⇒ nat ⇒ nat" where
  "sum_from i n = (if n < i then 0 else i + sum_from (i + 1) n)"
  by pat_completeness auto
termination
  by (relation "measure (λ(i, n). n + 1 - i)") auto
```

这里可以把与 `fun` 相同的等式交给 `function`，但需要你自己履行证明义务。`by pat_completeness auto` 这一行证明模式覆盖了所有情形，而且彼此不矛盾。这里只有一个等式，证明很简单。接着，`termination` 要求证明终止性，这时你可以指定度量。`λ(i, n). n + 1 - i` 是把参数对 `(i, n)` 映射到 `n + 1 - i` 的函数。`measure` 把它转换为“度量更小”这个关系，`relation` 方法让 Isabelle 使用这个关系。剩下的两件事由 `auto` 来证明。第一，这个关系是良基的，因为每个自然数值度量都能给出良基关系（模块 5）。第二，调用使度量从 `n + 1 - i` 减小到 `n + 1 - (i + 1)`，因为只有在 `¬ n < i` 时才发生调用。现在 `sum_from` 已定义好，可以计算了：

```isabelle
value "sum_from 3 5"
```

```output
"12"
  :: "nat"
```

在 **Documentation**（文档）面板的 **functions**（函数）条目下，可以找到手册《Defining Recursive Functions in Isabelle/HOL》（在 Isabelle/HOL 中定义递归函数），其中详细介绍了 `function`。证明终止性之后，这些定义还会提供一条遵循递归结构的归纳规则 `f.induct`。模块 11 将用到它。

## 从 HOL 到可运行代码 {#codegen}

你定义的可执行函数就是程序，Isabelle 能把它们翻译成其他编程语言，例如 Standard ML、OCaml、Haskell 和 Scala。这样就可以把你已证明正确的函数用到实际软件中。模块 12 和 14 会用这种方法生成经过验证的程序。下面为交通灯生成 Haskell 代码：

```isabelle
export_code next_light duration trace in Haskell module_name Traffic
```

```output
See theory exports
```

`export_code` 接受要翻译的函数名，并自动加入这些函数所需的其他定义，这里包括数据类型 `light` 和自然数。`module_name` 指定 Haskell 模块名。要生成其他语言的代码，可以写 `in SML`、`in OCaml` 或 `in Scala`。要完成翻译，涉及的运算必须有可执行的代码等式。例如，直接导出定义 `all_small k = (∀n::nat. n < k)` 会因为类型类约束错误而失败。`∀` 的默认代码要枚举某个类型的所有值，要求该类型属于 `enum` 类，而 `nat` 不在这个类中。这并不意味着 `all_small` 不可计算。它的值总是 `False`（取 `n = k`），所以只要证明代码等式 `all_small k = False` 并用它生成代码，就能执行这个函数。把规约转化为可运行的代码时，这一区别很重要，模块 12 就有这样的例子。

代码不会出现在 **Output**（输出）面板中。在 Isabelle/jEdit 中，消息里的 **theory exports**（理论导出文件）是个链接。单击它，jEdit 的 **File Browser**（文件浏览器）就会显示生成的文件，它们在一个名字以 `isabelle-export:` 开头的虚拟文件夹里。Haskell 模块文件 `Traffic.hs` 位于 `export1` 文件夹中（`export_code` 把同一理论的历次导出依次编号为 `export1`、`export2` 等）。下面是文件的内容，略去了第一行（一个 Haskell 编译器选项）和 `module` 行之后的 `import` 声明：

```text
module Traffic(Nat, Num, Light, next_light, trace, duration) where {

data Nat = Zero_nat | Suc Nat;

data Num = One | Bit0 Num | Bit1 Num;

data Light = Red | RedAmber | Green | Amber;

plus_nat :: Nat -> Nat -> Nat;
plus_nat Zero_nat n = n;
plus_nat (Suc m) n = plus_nat m (Suc n);

one_nat :: Nat;
one_nat = Suc Zero_nat;

nat_of_num :: Num -> Nat;
nat_of_num One = one_nat;
nat_of_num (Bit0 n) = let {
                        m = nat_of_num n;
                      } in plus_nat m m;
nat_of_num (Bit1 n) = let {
                        m = nat_of_num n;
                      } in Suc (plus_nat m m);

next_light :: Light -> Light;
next_light Red = RedAmber;
next_light RedAmber = Green;
next_light Green = Amber;
next_light Amber = Red;

trace :: Nat -> Light -> [Light];
trace Zero_nat l = [];
trace (Suc n) l = l : trace n (next_light l);

duration :: Light -> Nat;
duration Red = nat_of_num (Bit0 (Bit1 (Bit1 (Bit1 One))));
duration RedAmber = nat_of_num (Bit0 One);
duration Green = nat_of_num (Bit1 (Bit0 (Bit0 (Bit1 One))));
duration Amber = nat_of_num (Bit1 One);

}
```

翻译出来的代码和你写的等式很接近。按 `module_name` 的要求，`module` 这一行把模块命名为 `Traffic`，并列出导出的内容。数据类型 `light` 变成了构造子相同的 Haskell `data` 类型。`next_light` 和 `trace` 的等式也和在 Isabelle 中一样。其余代码按逻辑中构造自然数的方式来表示自然数。数据类型 `Nat` 有两个构造子 `Zero_nat` 和 `Suc`。数值字面量用二进制表示，从 `One` 开始，用 `Bit0` 追加二进制位 0，用 `Bit1` 追加 1。例如，30 写作 `Bit0 (Bit1 (Bit1 (Bit1 One)))`，对应二进制的 11110。`nat_of_num` 再把它转换成 `Suc` 的形式。这种表示忠实于原定义，但运行起来很慢。要生成更高效的代码，可以在理论开头导入库理论 `HOL-Library.Code_Target_Nat`（写作 `imports Main "HOL-Library.Code_Target_Nat"`）。这样代码生成器就会用 Haskell 内置的整数表示 `nat`。

::: note
代码生成器（code generator）不属于 Isabelle 的内核，内核不会检查生成的代码。因此，要信任这些代码，就得把代码生成器也算进可信计算基（模块 1）。按设计，生成的程序中的每一步计算都对应一次重写，所用的等式是逻辑中的定理。只要代码生成器、它的配置和目标语言的运行时系统保持这种对应关系，程序返回的结果就与逻辑定义一致。这是**部分正确性**（partial correctness）保证。它不保证生成的代码对目标语言中的所有输入都终止，也不保证不会耗尽资源。`value` 使用同样的机制。对于没有变元的项，它把项翻译成 ML 代码，运行代码，再用 `term_of` 把结果转换回项。这就解释了它为什么需要 `term_of` 类（第 8.6 节），以及为什么计算 `top_value Empty` 时会因异常而停止（第 8.4 节）。对于 `rev [a, b, c]` 这样带有变元的项，它使用同一翻译方法的符号版本。
:::

## 小结 {#summary}

- HOL 支持在逻辑中进行带类型的函数式编程。数学上，每个函数都是全函数。这里的可执行定义用递归实现重复，没有副作用。`typ` 打印类型，`term` 打印项及其类型，`value` 对项求值。
- 构造类型时，可以用基本类型（`bool`、`nat`、`int`）、写在参数后面的类型构造子（`'a list`、`'a option`）、有序对类型 `'a × 'b`、函数类型 `'a ⇒ 'b` 和类型变量。Isabelle 会推断类型，你也可以用标注 `t :: τ` 指定类型。项中未声明的名字可能成为自由变元。
- `λx. t` 是匿名函数。多参数函数可以写成柯里化形式。`nat ⇒ nat ⇒ nat` 表示 `nat ⇒ (nat ⇒ nat)`，`f x y` 表示 `(f x) y`。部分应用的结果是函数。
- `datatype` 可以定义枚举类型，也可以定义栈、列表等递归类型。函数可以通过等式中的模式匹配或 `case` 表达式拆开一个值。选项类型可以表示可能缺失的结果。
- `definition` 定义非递归函数。默认情况下，`f_def` 不是化简规则。`primrec` 支持原始递归。`fun` 支持更一般的模式和递归，缺少模式时会发出警告，模式重叠时按顺序匹配。
- 列表库提供了 `map`、`filter`、`foldr`、`zip`、`take`、`drop`、`!`、`[m..<n]` 和列表推导式。`nat` 上的减法是截断减法，`div` 和 `mod` 都是全函数。Isabelle 用类型类和类型类约束管理重载运算。
- `fun` 要求先证明终止性，才提供无条件的定义等式。如果接受任意递归等式，就可能证明 `0 = 1`。Isabelle 会寻找递减的度量，找到就报告结果，失败则用调用和度量组成的矩阵说明原因。用 `function` 和 `termination` 可以自己给出度量。
- `export_code` 把定义翻译成 Haskell、SML、OCaml 或 Scala 代码。

## 练习 {#exercises}

:::: exercise 手动推断类型 {#ex-8-1} ★
通过手工推导每个项的类型，然后在包含 `Red` 和 `next_light` 定义的本模块理论中，利用 `term` 验证你的答案。

1. `[Some True, None]`
2. `(Suc, [0::nat])`
3. `λxs. Red # xs`
4. `map next_light`
5. `λf x. f (f x)`

::: solution
```isabelle
term "[Some True, None]"
term "(Suc, [0::nat])"
term "λxs. Red # xs"
term "map next_light"
term "λf x. f (f x)"
```

```output all
"[Some True, None]"
  :: "bool option list"

"(Suc, [0])"
  :: "(nat ⇒ nat) × nat list"

"(#) Red"
  :: "light list ⇒ light list"

"map next_light"
  :: "light list ⇒ light list"

"λf x. f (f x)"
  :: "('a ⇒ 'a) ⇒ 'a ⇒ 'a"
```

1. 对任何 `'a`，`None` 都可以有类型 `'a option`。与 `Some True` 在同一个列表中时，它的类型必须是 `bool option`。
2. 这个有序对由一个类型为 `nat ⇒ nat` 的函数和一个 `nat list` 组成。
3. `#` 在 `xs` 前面添上一个灯的状态，所以 `xs` 和结果都是灯的状态列表。Isabelle 把 λ 项打印为 `(#) Red`，即 `#` 的部分应用，原因和第 8.2 节中打印 `(+)` 一样。
4. 这是部分应用。`map` 已经收到了类型为 `light ⇒ light` 的函数，还在等一个列表。
5. 先把 `f` 应用于 `x`，再把它应用于结果 `f x`，所以它的参数类型和结果类型必须相同，都是 `'a`。这个项把一个函数连续应用了两次。
:::
::::

:::: exercise 手算列表表达式的值 {#ex-8-2} ★
在纸上算出每个项的值，再用 `value` 检查。

1. `take 3 (drop 2 [0..<10])`
2. `zip [Red, Green] [1, 2, 3::nat]`
3. `filter (λn. n mod 3 = 0) [0..<10]`
4. `foldr (λx xs. xs @ [x]) [1, 2, 3::nat] []`
5. `[n * n. n ← [1..<5]]`

::: solution
```isabelle
value "take 3 (drop 2 [0..<10])"
value "zip [Red, Green] [1, 2, 3::nat]"
value "filter (λn. n mod 3 = 0) [0..<10]"
value "foldr (λx xs. xs @ [x]) [1, 2, 3::nat] []"
value "[n * n. n ← [1..<5]]"
```

```output all
"[2, 3, 4]"
  :: "nat list"

"[(Red, 1), (Green, 2)]"
  :: "(light × nat) list"

"[0, 3, 6, 9]"
  :: "nat list"

"[3, 2, 1]"
  :: "nat list"

"[1, 4, 9, 16]"
  :: "nat list"
```

1. `drop 2` 移除 0 和 1；`take 3` 保留接下来的三个数字。
2. `zip` 在较短列表的末尾停止，因此 3 没有配对。
3. 小于 10 的 3 的倍数，包括 0。
4. `foldr f [1, 2, 3] []` 就是 `f 1 (f 2 (f 3 []))`。每一步都把元素追加到已有列表的末尾，依次得到 `[3]`、`[3, 2]`、`[3, 2, 1]`。这样用 `foldr` 就能反转列表。
5. 1 到 4 的平方：`[1..<5]` 在 5 之前停止。
:::
::::

:::: exercise 自然数与整数 {#ex-8-3} ★
预测每个值，然后验证。解释每个令你惊讶的结果。

1. `(5::nat) - 7 + 7` 与 `(5::int) - 7 + 7`
2. `(7::nat) div 2 * 2`
3. `(-7::int) div 2` 与 `(-7::int) mod 2`
4. `(7::nat) mod 0`

::: solution
```isabelle
value "(5::nat) - 7 + 7"
value "(5::int) - 7 + 7"
value "(7::nat) div 2 * 2"
value "(-7::int) div 2"
value "(-7::int) mod 2"
value "(7::nat) mod 0"
```

```output all
"7"
  :: "nat"

"5"
  :: "int"

"6"
  :: "nat"

"- 4"
  :: "int"

"1"
  :: "int"

"7"
  :: "nat"
```

1. 在 `nat` 上，`5 - 7` 被截断为 0，而 `0 + 7 = 7`。在 `int` 上，结果是预期的 5。
2. `7 div 2 = 3`，而 `3 * 2 = 6`，因为整除运算丢弃了余数。
3. 在 `int` 上，`div` 向下取整，所以 `-7 div 2 = -4`（不是 −3）。于是 `-7 mod 2 = 1`，因为 `(-4) * 2 + 1 = -7`。
4. `a mod 0 = a`。和每个 HOL 函数一样，`mod` 是全函数。库把除以 0 时的余数规定为被除数本身（事实 8.1）。
:::
::::

:::: exercise 交叉路口的安全性如何？ {#ex-8-4} ★★
设计者通过此函数利用南北方向交通灯控制东西方向交通灯：

```isabelle
fun cross :: "light ⇒ light" where
  "cross Red = Green"
| "cross RedAmber = Amber"
| "cross Green = Red"
| "cross Amber = RedAmber"
```

路口的状态是 `(l, cross l)`。用 `value` 和 `map` 对 `l` 的四种取值分别检查 `safe`。哪些状态违反了第 8.4 节的规则？再用路口状态列表写出安全控制器的一个周期，在两个方向轮流通行之间插入两个方向都只亮红灯的状态。用 `value` 检查列表里的每个状态是否都安全。

::: solution
```isabelle
value "map (λl. safe (l, cross l)) [Red, RedAmber, Green, Amber]"
```

```output
"[True, False, True, False]"
  :: "bool list"
```

`l = RedAmber` 和 `l = Amber` 这两种情形不安全，因为一个方向红灯和黄灯同时亮，另一个方向只亮黄灯，两个方向都不处于 `Red` 状态。安全的做法是，一个方向的灯按顺序变换时，另一个方向只亮红灯。两个方向交替时，先让两个方向都只亮红灯：

```isabelle
definition safe_cycle :: "(light × light) list" where
  "safe_cycle = [(Green, Red), (Amber, Red), (Red, Red), (Red, RedAmber),
                 (Red, Green), (Red, Amber), (Red, Red), (RedAmber, Red)]"

value "filter (λp. ¬ safe p) safe_cycle"
```

```output
"[]"
  :: "(light × light) list"
```

没有违反规则的状态。`value` 无需提示就能使用 `safe` 和 `safe_cycle`。代码生成器默认会使用这些定义等式，`simp` 则不会。
:::
::::

:::: exercise 从列表到栈 {#ex-8-5} ★★
用 `primrec` 定义 `from_list :: 'a list ⇒ 'a stack`，使得列表的第一个元素位于栈顶。用 `value` 测试它。然后像 模块 5 中那样，通过归纳法证明 `to_list (from_list xs) = xs` 和 `height (from_list xs) = length xs`。

::: solution
```isabelle
primrec from_list :: "'a list ⇒ 'a stack" where
  "from_list [] = Empty"
| "from_list (x # xs) = Push x (from_list xs)"

value "from_list [Red, Green]"
```

```output
"Push Red (Push Green Empty)"
  :: "light stack"
```

```isabelle
lemma "to_list (from_list xs) = xs"
  by (induction xs) auto

lemma "height (from_list xs) = length xs"
  by (induction xs) auto
```

两个证明都遵循 `from_list` 在列表上的递归结构。基础情形 `[]` 和归纳步骤 `x # xs` 都可以用 `from_list`、`to_list` 和 `height` 的相应等式计算，归纳步骤还要用到归纳假设。比较一下 `from_list` 和第 8.4 节的 `push_all`，后者会把**最后一个**元素放到栈顶。
:::
::::

:::: exercise 求平均值 {#ex-8-6} ★★
用 `definition` 定义 `average :: nat list ⇒ nat`，即列表元素之和除以列表长度所得的整数商。计算一个周期内状态的平均持续时间，以及 `average []`。为什么 `average []` 不会失败？然后证明 `average [] = 0`，并且对于每个 `n`，证明 `average [n] = n`。

::: solution
```isabelle
definition average :: "nat list ⇒ nat" where
  "average xs = sum_list xs div length xs"

value "average (map duration (trace 4 Red))"
value "average []"
```

```output all
consts
  average :: "nat list ⇒ nat"

"15"
  :: "nat"

"0"
  :: "nat"
```

四个状态的持续时间之和是 60，`60 div 4 = 15`。空列表的元素之和与长度都是 0，而 `0 div 0 = 0`（事实 8.1），所以 `average []` 等于 0，不会报错。空列表的平均值取 0 是否合理，要看规约如何要求，Isabelle 无法替你决定。

```isabelle
lemma "average [] = 0"
  by (simp add: average_def)

lemma "average [n] = n"
  by (simp add: average_def)
```

不加 `add: average_def`，`simp` 就会失败，和第 8.4 节的 `safe` 一样。
:::
::::

:::: exercise 传感器编码 {#ex-8-7} ★★★
传感器用一个数报告交通灯的状态。0 表示红灯，1 表示红灯和黄灯同时亮，2 表示绿灯，3 表示黄灯。请用 `fun` 定义 `code_of :: light ⇒ nat` 和解码器 `light_of :: nat ⇒ light option`。解码器使用 `0`、`Suc 0` 等模式，最后写一个匹配任意输入的等式，对其余所有数返回 `None`。用 `thm light_of.simps` 查看 `fun` 如何处理最后一个等式与前面等式的重叠。在 `[0, 2, 7]` 上测试解码器。然后证明先编码再解码能恢复原来的状态，即 `light_of (code_of l) = Some l`。（提示：见第 8.6 节末尾的易错点。）

::: solution
```isabelle
fun code_of :: "light ⇒ nat" where
  "code_of Red = 0"
| "code_of RedAmber = 1"
| "code_of Green = 2"
| "code_of Amber = 3"

fun light_of :: "nat ⇒ light option" where
  "light_of 0 = Some Red"
| "light_of (Suc 0) = Some RedAmber"
| "light_of (Suc (Suc 0)) = Some Green"
| "light_of (Suc (Suc (Suc 0))) = Some Amber"
| "light_of n = None"

thm light_of.simps
```

```output
  light_of 0 = Some Red
  light_of (Suc 0) = Some RedAmber
  light_of (Suc (Suc 0)) = Some Green
  light_of (Suc (Suc (Suc 0))) = Some Amber
  light_of (Suc (Suc (Suc (Suc ?va)))) = None
```

`fun` 把最后一个匹配任意输入的等式改写成只匹配前面等式没有覆盖的数的等式。这些数形如 `Suc (Suc (Suc (Suc ?va)))`，即大于或等于 4 的数。

```isabelle
value "map light_of [0, 2, 7]"
```

```output
"[Some Red, Some Green, None]"
  :: "light option list"
```

证明时，用 `cases` 对 `l` 分情形讨论。各情形化简后的目标含有数值字面量，例如 `light_of 2 = Some Green`，而 `light_of` 的等式用的是 `0` 和 `Suc` 模式。用 `numeral_eq_Suc` 可以把正的数值字面量转成 `Suc` 的形式：

```isabelle
lemma "light_of (code_of l) = Some l"
  by (cases l) (simp_all add: numeral_eq_Suc)
```

正如前面的易错点所说，不加 `numeral_eq_Suc`，`simp` 能证明 `Red` 和 `RedAmber` 两种情形，却会卡在 `light_of 2 = Some Green` 和 `light_of 3 = Some Amber` 上。
:::
::::

:::: exercise 读懂 Isabelle 的终止性报告 {#ex-8-8} ★★★
对每个定义，预测 `fun` 是否会接受它。如果接受，写出预期的终止序，否则写出预期的结果矩阵。然后实际试一试。

1. `merge` 把两个有序列表合并为一个有序列表。它的类型是 `'a::linorder list ⇒ 'a list ⇒ 'a list`，等式为 `merge [] ys = ys`、`merge xs [] = xs` 和 `merge (x # xs) (y # ys) = (if x ≤ y then x # merge xs (y # ys) else y # merge (x # xs) ys)`。`linorder` 类包含带有全序 `≤` 的类型，例如 `nat` 和 `int`。
2. `forever n = forever (n + 1)` 的类型为 `nat ⇒ nat`。它和第 8.7 节中的 `bad` 一样危险吗？
3. 练习 5.8 中的 `count_up i n = (if i < n then count_up (i + 1) n + 1 else 0)` 的函数类型是 `nat ⇒ nat ⇒ nat`。`fun` 会拒绝这个定义。仿照第 8.7 节中的 `sum_from`，用 `function` 定义它，并计算 `count_up 3 10`。

::: solution
1. 已接受：

   ```isabelle
   fun merge :: "'a::linorder list ⇒ 'a list ⇒ 'a list" where
     "merge [] ys = ys"
   | "merge xs [] = xs"
   | "merge (x # xs) (y # ys) =
        (if x ≤ y then x # merge xs (y # ys) else y # merge (x # xs) ys)"

   value "merge [1, 4, 6] [2, 3, 7::nat]"
   ```

   ```output all
   consts
     merge :: "'a list ⇒ 'a list ⇒ 'a list"

   Found termination order:
     "(λp. length (snd p)) <*mlex*> (λp. length (fst p)) <*mlex*> {}"

   "[1, 2, 3, 4, 6, 7]"
     :: "nat list"
   ```

   这里有两处递归调用。第一处让第一个列表变短，第二个列表不变，第二处正好相反。所以单看任何一个列表的长度，都不能保证它在两处调用时都减小。两个列表的长度之和可以用作一个度量。Isabelle 找到的则是字典序，和模块 5 的阿克曼函数类似。它先比较第二个列表的长度。这个长度在第二处调用时减小（`<`），在第一处调用时不变（`<=`），而第一处调用时第一个列表的长度减小。先比较第一个列表的长度也行。

2. 被拒绝：

   ```isabelle fails
   fun forever :: "nat ⇒ nat" where
     "forever n = forever (n + 1)"
   ```

   ```output
   consts
     forever :: "nat ⇒ nat"

   *** Unfinished subgoals:
   *** (a, 1, <):
   ***  1. False
   *** Calls:
   ***   a) n ~> n + 1
   *** Measures:
   ***   1) size
   *** Result matrix:
   ***     1
   *** a:  F
   ***
   *** Could not find lexicographic termination order.
   ```

   调用的参数从 `n` 变成 `n + 1`，大小增加，矩阵条目为 `F`。要求大小减小的目标 `n + 1 < n` 直接化成了 `False`。任何度量都行不通，因为当参数依次取 `n`、`n + 1`、`n + 2` 等值时，度量值就必须严格递减，这会形成自然数的无限下降链。不过，`forever` 没有 `bad` 那样的危险。每个常值函数都满足 `forever n = forever (n + 1)`，所以这个等式并不矛盾。它只是无法确定 `forever` 究竟是哪个函数，作为程序运行时也永远不会停止。和模块 5 中的 `f n = f n` 一样，这个例子说明，无论等式是否矛盾，凡是无法证明终止的递归定义，`fun` 都会拒绝。

3. `fun` 拒绝这个定义。练习 5.8 给出的结果矩阵只有一行 `<= ? <=`，没有一个候选度量能证明严格递减。可以自己给出度量 `n - i`。只有在 `i < n` 时才会发生递归调用，此时 `n - (i + 1) < n - i`：

   ```isabelle
   function count_up :: "nat ⇒ nat ⇒ nat" where
     "count_up i n = (if i < n then count_up (i + 1) n + 1 else 0)"
     by pat_completeness auto
   termination
     by (relation "measure (λ(i, n). n - i)") auto

   value "count_up 3 10"
   ```

   ```output
   "7"
     :: "nat"
   ```

   `count_up i n` 计算从 `i` 到 `n` 的步骤数，因此等于 `n - i`，此处为 7。
:::
::::

## 自测题 {#quiz}

```quiz
? `term` 和 `value` 两条命令有什么区别？
- [ ] `term` 仅适用于不含变量的项
- [x] `term` 打印一个项及其类型而不对其进行求值；`value` 对其求值
- [ ] `value` 仅打印类型，`term` 仅打印值
- [ ] 没有；它们是同一命令的两个名称
> `term "(λx::nat. x * x) 7"` 在 β 归约后打印 `7 * 7`，并不进行算术运算。`value` 则打印 `49`。

? `map Suc` 的类型是什么？
- [ ] `nat ⇒ nat`
- [ ] `(nat ⇒ nat) ⇒ nat list ⇒ nat list`
- [x] `nat list ⇒ nat list`
- [ ] `nat list`
> `map :: ('a ⇒ 'b) ⇒ 'a list ⇒ 'b list` 已接收其第一个参数 `Suc :: nat ⇒ nat`。部分应用等待一个自然数列表。

? `value "(3::nat) - 5"` 打印什么？
- [ ] `- 2`
- [ ] 一个错误，因为结果是负数
- [ ] `2`
- [x] `0`
> `nat` 上的减法被截断：当 `m ≤ n` 时结果为 `m - n = 0`。

? 你使用 `definition` 定义了 `safe`，但 `lemma "safe (Red, Green)" by simp` 失败了。为什么？
- [x] `simp` 不使用 `definition` 的等式，除非你像 `simp add: safe_def` 那样添加它
- [ ] 该引理为假
- [ ] `definition` 无法在有序对上定义函数
- [ ] `simp` 无法证明关于数据类型的陈述
> `definition` 默认不把定义等式注册为 `simp` 的化简规则。需要展开定义时，可以临时提供这个等式，也可以把它注册为化简规则。

? `fun` 为什么会拒绝它无法证明终止的递归定义？
- [ ] 因为非终止函数会使 `value` 变慢
- [ ] 因为 HOL 没有表示无限计算的数据类型
- [x] 因为不终止的“定义”所给的等式可能导致矛盾，例如对于自然数，`f x = f x + 1` 可以推出 `0 = 1`
- [ ] 由于代码生成器无法翻译此类函数
> `fun` 先构造函数，再据此证明你给出的等式。这个过程需要终止性证明。没有这样的证明就接受等式，可能导致逻辑不一致。

? `value "2 + 2"` 报告“Cannot derive subsort relation numeral < term_of”。原因是什么？
- [ ] 数字 2 对于 `value` 来说太小了
- [ ] 不能用 `value` 计算自然数的加法
- [ ] `Main` 中没有定义 `numeral` 类
- [x] `2 + 2` 的类型未知，Isabelle 只知道它支持数值字面量，这还不足以打印结果
> `value` 需要类 `term_of` 才能打印结果。形如 `:: nat` 的类型标注可以确定类型并消除错误。
```
