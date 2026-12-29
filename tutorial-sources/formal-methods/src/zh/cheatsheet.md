---
title: 速查表
lead: 查阅 Isabelle 记号、命令、证明方法、自然演绎规则、Isar、归纳法和编辑器快捷键。点击章节链接即可查看相应示例。
---

遇到看不懂的消息，请查阅[问题排查](troubleshooting_ZH.html)。要查术语的定义，请看[术语表](glossary_ZH.html)。标有 7.2.2 的链接会带你到模块 7 的第 7.2.2 节。表中既有纸笔推理的记号和命令模板，也有已核验示例的片段。运行示例片段时，请沿用相应模块导入的理论和前文的定义。英文界面标签后附有中文说明。

## 输入符号 {#symbols}

在 Isabelle/jEdit 中输入符号的缩写，或输入反斜杠加符号名。有些符号会自动补全。若出现候选列表，选中所需符号，按 <kbd>Tab</kbd> 接受补全。默认情况下，按 <kbd>Return</kbd>（回车）不会接受补全。你也可以在 **Symbols**（符号）面板中点击所需符号，或从本页复制符号再粘贴。

| 符号 | 输入 | 或者 | 含义 | 章节 |
|---|---|---|---|---|
| ¬ | `~` | `\not` | 非 | [2.1](module_02_ZH.html#connectives) |
| ∧ | `&` 或 `/\` | `\and` | 并且 | [1.6](module_01_ZH.html#tour) |
| ∨ | <code>&#124;</code> 或 `\/` | `\or` | 或者 | [1.6](module_01_ZH.html#tour) |
| ⟶ | `-->` | `\longrightarrow` | 蕴涵 | [2.1](module_02_ZH.html#connectives) |
| ⟷ | `<-->` | `\longleftrightarrow` | 当且仅当 | [2.1](module_02_ZH.html#connectives) |
| ∀ | `!` | `\forall` | 对所有 | [3.2.3](module_03_ZH.html#quantifiers) |
| ∃ | `?` | `\exists` | 存在 | [3.2.3](module_03_ZH.html#quantifiers) |
| ∃! | 先 ∃ 再 `!` | | 恰好存在一个 | [3.6](module_03_ZH.html#equality) |
| ∄ | `~?` | | 不存在 | [4.4.3](module_04_ZH.html#well-founded) |
| ≠ | `~=` | `\noteq` | 不等于 | [1.6](module_01_ZH.html#tour) |
| ≤ | `<=` | | 小于或等于 | [1.6](module_01_ZH.html#tour) |
| ⇒ | `=>` | `\Rightarrow` | 函数类型和 `case` 表达式的分支 | [1.6](module_01_ZH.html#tour) |
| λ | `%` | `\lambda` | 无名函数 | [8.2.1](module_08_ZH.html#lambda) |
| ⟹ | `==>` | `\Longrightarrow` | 由……推出（Pure） | [7.1.1](module_07_ZH.html#meta-pure) |
| ⋀ | `!!` | `\And` | 对任意的……（Pure） | [7.1.1](module_07_ZH.html#meta-pure) |
| ≡ | `==` | `\equiv` | 元等式，在定义中读作“定义为”（Pure） | [7.1.1](module_07_ZH.html#meta-pure) |
| ⟦ ⟧ | `[\|` 和 `\|]` | | 规则的前提 | [7.1.1](module_07_ZH.html#meta-pure) |
| ∈ | `:` | `\in` | 是……的元素 | [4.1.4](module_04_ZH.html#sets-isabelle) |
| ∉ | `~:` | `\notin` | 不是……的元素 | [4.1.4](module_04_ZH.html#sets-isabelle) |
| ⊆ | `(=` | `\subseteq` | 是……的子集 | [4.1.4](module_04_ZH.html#sets-isabelle) |
| ∪ | `Un` | `\union` | 并集 | [4.1.4](module_04_ZH.html#sets-isabelle) |
| ∩ | `Int` | `\inter` | 交集 | [4.1.4](module_04_ZH.html#sets-isabelle) |
| × | `<*>`，在类型中也可写 `*` | `\times` | 积类型和笛卡儿积 | [8.1.1](module_08_ZH.html#types) |
| ∘ | | `\circ` | 函数的复合 | [4.6.3](module_04_ZH.html#inverse) |
| ¯ | `^-1` | | 关系的逆 | [4.2.4](module_04_ZH.html#rel-ops) |
| ⇧+、⇧* | `^+`、`^*` | | 传递闭包、自反传递闭包 | [4.5.1](module_04_ZH.html#closure-def) |
| ← | `<-` | | 列表推导式中的生成器 | [8.5.2](module_08_ZH.html#comprehension) |
| ⦇ ⦈ | `(\|` 和 `\|)` | | 记录的值和更新 | [13.4.1](module_13_ZH.html#records) |
| ‹ › | 输入一个反引号，再接受补全 | | 用陈述来指称一个事实 | [10.3.2](module_10_ZH.html#facts-names) |
| … | `...` | | 计算推理中上一步的右端 | [10.4.1](module_10_ZH.html#calc-eq) |

::: pitfall
要输入 ⟷，请键入 `<-->`。较短的 `<->` 也可能补全为 ↔。接受补全前请看清选中的是哪个符号。HOL 中表示逻辑等价的是 ⟷。
:::

## 符号的读法 {#notation}

| 记法 | 读作 | 章节 |
|---|---|---|
| ¬A | “非 A” | [2.1](module_02_ZH.html#connectives) |
| A ∧ B | “A 并且 B” | [2.1](module_02_ZH.html#connectives) |
| A ∨ B | “A 或 B” | [2.1](module_02_ZH.html#connectives) |
| A ⟶ B | “A 蕴涵 B”，“如果 A，那么 B” | [2.1](module_02_ZH.html#connectives) |
| A ⟷ B | “A 当且仅当 B”。Isabelle 把它显示为布尔值之间的等式，用 `=` 表示 | [2.2.2](module_02_ZH.html#priorities) |
| φ ≡ ψ | “φ 与 ψ 逻辑等价”，这是模块 2 的纸笔记号 | [2.5](module_02_ZH.html#equivalence) |
| φ₁, …, φₙ ⊨ ψ | “φ₁, …, φₙ 逻辑蕴涵 ψ” | [2.6](module_02_ZH.html#consequence) |
| ∀x. φ | “对所有 x，φ 成立” | [3.2.3](module_03_ZH.html#quantifiers) |
| ∃x. φ | “存在 x，使得 φ 成立” | [3.2.3](module_03_ZH.html#quantifiers) |
| ∃!x. P x | “恰好有一个 x 使得 P x 成立” | [3.6](module_03_ZH.html#equality) |
| $\mathcal M \models \varphi$ | “闭公式 φ 在 $\mathcal M$ 中为真”。若有自由变元，还须给出赋值 | [3.3](module_03_ZH.html#structures) |
| $\varphi[t/x]$ | “用 t 替换 φ 中自由出现的 x”，要避免变元捕获 | [3.5.2](module_03_ZH.html#substitution) |
| x ∈ A | “x 是 A 的元素”，“x 属于 A” | [4.1.1](module_04_ZH.html#sets-notation) |
| {x. P x} | “所有使 P x 成立的 x 组成的集合” | [4.1.1](module_04_ZH.html#sets-notation) |
| A ∪ B、A ∩ B、A − B、−A | “A 并 B”、“A 交 B”、“A 减 B”、“A 的补集” | [4.1.2](module_04_ZH.html#sets-ops) |
| x R y | “x 与 y 有关系 R” | [4.2.2](module_04_ZH.html#rel-def) |
| g ∘ f | “先应用 f，再应用 g” | [4.6.3](module_04_ZH.html#inverse) |
| `Suc n` | “n 的后继” | [5.1.1](module_05_ZH.html#peano) |
| `x # xs` | “把 x 放到 xs 的最前面” | [5.2.1](module_05_ZH.html#lists) |
| `'a list` | “元素类型为 α 的列表” | [5.2.1](module_05_ZH.html#lists) |
| ∀m < n. P(m) | “对所有小于 n 的 m，P(m) 成立” | [5.6](module_05_ZH.html#strong) |
| Γ ⊢ A | “Γ 推导出 A”，“A 可由 Γ 推导出” | [6.2](module_06_ZH.html#systems) |
| ⊥ | “假”（bottom 或 falsum）。在 HOL 中写作 `False` | [6.4.5](module_06_ZH.html#not) |
| `A ⟹ B` | “由 A 推出 B” | [7.1.1](module_07_ZH.html#meta-pure) |
| `⟦A₁; A₂; …; Aₙ⟧ ⟹ C` | “由前提 A₁ 到 Aₙ 推出结论 C” | [7.1.1](module_07_ZH.html#meta-pure) |
| `⋀x. P x` | “对任意的 x，P x 成立” | [7.1.1](module_07_ZH.html#meta-pure) |
| `a ≡ b` | Pure 的元等式，读作“a 等于 b”，在定义中读作“a 定义为 b” | [7.1.1](module_07_ZH.html#meta-pure) |
| `?P` | 图式变量，可用类型和辖域符合要求的项实例化 | [7.2.1](module_07_ZH.html#rules-thm) |
| `t :: τ` | “t 的类型是 τ” | [8.1.1](module_08_ZH.html#types) |
| `λx. x + 1` | “lambda x，x 加 1” | [8.2.1](module_08_ZH.html#lambda) |
| `?thesis` | “当前论题”，即正在证明的陈述 | [10.2.5](module_10_ZH.html#shape-assms) |
| `?case` | “本情形的目标”，即当前情形下的待证命题 | [10.6.1](module_10_ZH.html#induction-skeleton) |
| `‹A›` | “事实 A”，按陈述引用 | [10.3.2](module_10_ZH.html#facts-names) |
| `'a::linorder` | “类型类 linorder 中的任意类型 'a” | [12.2.1](module_12_ZH.html#isort-program) |
| `∀y∈set ys. P y` | “对 ys 中的每个 y，P y 成立” | [12.2.2](module_12_ZH.html#isort-spec) |

在 Isabelle/HOL 中，`=` 的优先级高于 ¬，接下来依次是 ∧ 和 ∨。⟶ 和 ⟷ 的优先级相同，在这里最低。∧、∨、⟶ 和 ⟷ 均向右结合。量词的辖域向右延伸得尽可能远。混用 ⟶ 和 ⟷ 时请写上括号（[2.2.2](module_02_ZH.html#priorities)、[3.2.4](module_03_ZH.html#scope)、[3.6](module_03_ZH.html#equality)）。例如，`¬ x = y` 表示 `¬ (x = y)`。

## 理论 {#theory}

声明和证明都写在理论（theory）里。把理论 `First` 保存在 `First.thy` 中（[1.7.1](module_01_ZH.html#first-file)）。

```text
theory First
  imports Main
begin

end
```

需要 `Main` 之外的库理论时，在 `imports` 后面写出它的名字（[12.2.1](module_12_ZH.html#isort-program)）。

```text
theory Verify
  imports Main "HOL-Library.Multiset"
begin

end
```

- 理论正文写在 `begin` 和 `end` 之间。你输入时，Isabelle/jEdit 会在后台检查。
- 复合项和复合类型用双引号括起来（内层语法）。`value`、`lemma` 等命令写在引号外（外层语法）（[1.7.2](module_01_ZH.html#first-compute)）。
- 写 HOL 字符串时，两端各用两个单引号，例如 `''alice''`（[4.2.4](module_04_ZH.html#rel-ops)）。
- 14 个模块的理论和练习解答都在 [formal-methods-theories.zip](formal-methods-theories.zip) 中。

## 类型与项 {#hol}

### 类型 {#hol-types}

`'a` 和 `'b` 是类型变元。表中的例子分别取左栏所示类型的一个合适实例。例如，`Suc` 的类型是 `nat ⇒ nat`。

| 类型 | 值的例子 | 章节 |
|---|---|---|
| `bool` | `True`、`False` | [8.1.1](module_08_ZH.html#types) |
| `nat` | `0`、`Suc 0`、`42` | [8.1.1](module_08_ZH.html#types) |
| `int` | `-3`、`7` | [8.1.1](module_08_ZH.html#types) |
| `'a list` | `[]`、`[1, 2, 3]` | [8.1.1](module_08_ZH.html#types) |
| `'a × 'b` | `(3, True)` | [8.1.1](module_08_ZH.html#types) |
| `'a option` | `None`、`Some 5` | [8.1.1](module_08_ZH.html#types) |
| `'a ⇒ 'b` | `Suc`、`rev` | [8.1.1](module_08_ZH.html#types) |
| `'a set` | `{1, 2, 3}`、`{x. x < 5}`、`{}`、`UNIV` | [4.1.4](module_04_ZH.html#sets-isabelle) |
| `string` | `''x''`。这个类型是 `char list` 的别名 | [14.2.1](module_14_ZH.html#syntax) |

- 用类型标注明确类型，例如 `value "2 + 3 :: nat"`（[1.7.2](module_01_ZH.html#first-compute)、[8.1.2](module_08_ZH.html#terms)）。
- `nat` 上的减法结果最低为零，所以 `(2::nat) - 3` 等于 `0`（[8.6.1](module_08_ZH.html#nat-int)）。
- 对每个自然数或整数 `a`，都有 `a div 0 = 0` 和 `a mod 0 = a`（[8.6.1](module_08_ZH.html#nat-int)）。
- Isabelle 显示负数时可能在负号后面加一个空格，例如 `- 1`（[8.6.1](module_08_ZH.html#nat-int)）。

### 集合、关系和函数 {#hol-sets}

| 写法 | 含义 | 章节 |
|---|---|---|
| `{x ∈ {0..10}. x mod 3 = (0::nat)}` | 从 0 到 10 能被 3 整除的自然数组成的集合，即 `{0, 3, 6, 9}` | [4.1.4](module_04_ZH.html#sets-isabelle) |
| `Pow A`、`card A`、`finite A` | 幂集、元素个数（无限集取 0）、有限性 | [4.7.1](module_04_ZH.html#finite) |
| `r O s`、`r¯` | 关系的复合（先沿 r 走一步，再沿 s 走一步）和逆关系（交换每个有序对的两个分量） | [4.2.4](module_04_ZH.html#rel-ops) |
| ```r `` S``` | 集合 S 在 r 下的像 | [4.2.4](module_04_ZH.html#rel-ops) |
| `refl_on A r`、`sym r`、`trans r` | 在 A 上自反、在整个类型上对称、在整个类型上传递 | [4.2.4](module_04_ZH.html#rel-ops) |
| `equiv A r`、`A // r` | r 是 A 上的等价关系，以及由各等价类组成的商集 | [4.3](module_04_ZH.html#equivalence) |
| `wf r` | r 是良基关系，即不存在无穷下降链。这里 `(y, x) ∈ r` 表示 y 是 x 的前驱 | [4.4.3](module_04_ZH.html#well-founded) |
| `r⇧+`、`r⇧*` | 传递闭包（一步或多步）和自反传递闭包（零步或多步）。后者包含元素类型上每个 x 对应的 `(x, x)` | [4.5.1](module_04_ZH.html#closure-def) |
| `inj f`、`surj f`、`bij f`、`inv f` | 单射、满射、双射。`inv f` 总有定义。当 f 是双射时，左右逆的等式都成立 | [4.6.3](module_04_ZH.html#inverse) |
| `inj_on f A`、`bij_betw f A B` | 在 A 上为单射，从 A 到 B 为双射 | [4.6.3](module_04_ZH.html#inverse) |
| `g ∘ f`、`range f` | 函数复合（先应用 f，再应用 g），以及 f 所有输出组成的集合 | [4.6.3](module_04_ZH.html#inverse)、[4.7.4](module_04_ZH.html#cantor) |
| `f(a := v)` | 得到一个把 a 映射为 v、其余取值与 f 相同的函数。原函数 f 不变 | [14.2.2](module_14_ZH.html#eval) |

### 列表 {#hol-lists}

| 函数 | 计算什么 | 章节 |
|---|---|---|
| `x # xs`、`xs @ ys` | 把 x 放在 xs 前面；xs 后面接上 ys | [5.2.1](module_05_ZH.html#lists) |
| `length xs`、`rev xs`、`sum_list xs` | 长度、反转、求和 | [5.2.1](module_05_ZH.html#lists) |
| `map f xs`、`filter P xs` | 对每个元素应用 f；满足 P 的元素 | [8.5.1](module_08_ZH.html#library) |
| `foldr f xs e` | 以 e 为初值从右向左折叠。对 `[a, b]` 的计算结果是 `f a (f b e)` | [8.5.1](module_08_ZH.html#library) |
| `zip xs ys` | 把对应元素配成有序对，任一列表用完就停止 | [8.5.1](module_08_ZH.html#library) |
| `take n xs`、`drop n xs` | 前 n 个元素（不够 n 个则全部取出）和余下的元素 | [8.5.1](module_08_ZH.html#library) |
| `xs ! n`、`[m..<n]` | 下标为 n 的元素（从 0 数起），以及从 m 开始、小于 n 的自然数列表 | [8.5.1](module_08_ZH.html#library) |
| `[e. x ← xs, P x]` | 列表推导式 | [8.5.2](module_08_ZH.html#comprehension) |
| `set xs` | 由 xs 的元素组成的集合，忽略顺序和重复次数 | [10.6.2](module_10_ZH.html#induction-names) |
| `sorted xs`、`mset xs` | xs 按非降序排列，以及由其元素组成的多重集（需导入 `HOL-Library.Multiset`） | [12.2.2](module_12_ZH.html#isort-spec) |

HOL 没有规定 `hd []` 的具体值，`xs ! n` 越界（`length xs ≤ n`）时的值也未指定。用 `value` 计算它们可能会触发异常（[8.5.2](module_08_ZH.html#comprehension)）。

## 命令 {#commands}

### 查看与计算 {#commands-look}

| 命令 | 例子 | 作用 | 章节 |
|---|---|---|---|
| `value` | `value "rev [1, 2, 3 :: nat]"` | 对可执行的项求值，显示结果及其类型 | [1.7.2](module_01_ZH.html#first-compute) |
| `term` | `term "x + (1::nat)"` | 显示一个项和它的类型，但不求值 | [8.1.2](module_08_ZH.html#terms) |
| `typ` | `typ "nat ⇒ bool list"` | 检查一个类型并把它显示出来 | [8.1.1](module_08_ZH.html#types) |
| `thm` | `thm conjI` | 按名字显示一个定理 | [7.2.1](module_07_ZH.html#rules-thm) |
| `of` | `thm conjI[of "door_closed" "lift_stopped"]` | 属性，按图式项变量首次出现的顺序将它们实例化 | [7.2.1](module_07_ZH.html#rules-thm) |
| `find_theorems` | `find_theorems "rev (rev _)"` | 在当前可用的事实中搜索与模式匹配的定理 | [9.6](module_09_ZH.html#find) |
| `find_consts` | `find_consts "'a list ⇒ 'a set"` | 查找整个类型或类型中的一部分匹配给定模式的常量 | [9.6](module_09_ZH.html#find) |
| `print_cases` | `print_cases` | 列出证明进行到当前位置时可用的情形 | [10.6.2](module_10_ZH.html#induction-names) |
| `declare` | `declare [[show_sorts]]` | 此处的设置让输出显示类型类约束 | [8.6.2](module_08_ZH.html#classes) |

`find_theorems` 查找满足全部给定条件的事实（[9.6](module_09_ZH.html#find)）。

| 条件 | 找出的定理 |
|---|---|
| `"pattern"` | 含有这个模式的定理。用 `_` 匹配任意项 |
| `name: s` | 完整名称匹配模式 `s` 的定理。例如 `name: mono` 能找到名称中含 `mono` 的定理。也可用 `*` 作通配符 |
| `simp: "term"` | 左端匹配该项的重写规则，搜索范围不限于当前化简规则集 |
| `intro`、`elim`、`dest` | 可以作为这种规则应用于当前目标的定理 |
| 条件前加 `-` | 不满足该条件的定理 |

### 定义 {#commands-define}

| 命令 | 定义什么 | 你得到 | 章节 |
|---|---|---|---|
| `datatype` | 一个类型及其构造子 | 互异性和单射性，作为化简规则 | [5.2.2](module_05_ZH.html#trees)、[8.3.1](module_08_ZH.html#enumerations) |
| `fun` | 用模式匹配定义函数。这条命令要求 Isabelle 能自动证明终止性 | `f.simps`（化简规则）、`f.induct` | [5.1.2](module_05_ZH.html#nat-functions)、[8.4.2](module_08_ZH.html#fun-primrec) |
| `primrec` | 原始递归，通常每个构造子对应一个定义等式 | `f.simps` | [8.4.2](module_08_ZH.html#fun-primrec) |
| `definition` | 非递归的常量，只有一个等式 | `f_def`。用 `simp add: f_def` 在本次化简中展开定义 | [8.4.1](module_08_ZH.html#definition) |
| `inductive` | 对所给规则封闭的最小谓词。相应的算子必须是单调的 | 以下面的 `ev` 为例，得到 `ev.intros`、`ev.induct`、`ev.cases` | [11.6.1](module_11_ZH.html#ev) |
| `inductive_cases` | 针对特定形式的归纳谓词事实生成反演规则 | 一条消去规则 | [11.6.3](module_11_ZH.html#inversion) |
| `record` | 字段有名字的元组 | 字段选择函数和更新操作。`s⦇cars := Amber⦈` 返回一个将该字段设为 Amber 的记录，原记录 s 不变 | [13.4.1](module_13_ZH.html#records) |
| `type_synonym` | 已有类型的新名字 | 原类型的缩写 | [14.2.1](module_14_ZH.html#syntax) |
| `typedecl`、`consts` | 分别声明非空类型和具有指定类型的常量，不给出定义 | 未解释的符号 | [3.8](module_03_ZH.html#types) |

下面几段是独立的示例。`safe` 的定义依赖模块 8 中前面给出的声明 `datatype light = Red | RedAmber | Green | Amber`。在新理论里，请先写这条声明，再定义 `safe`。若使用模块的理论文件，直接沿用已有的名字，避免重复声明。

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

### 陈述与证明 {#commands-prove}

| 命令 | 作用 | 章节 |
|---|---|---|
| `lemma name: "…"` | 陈述命题。`theorem` 和 `corollary` 在逻辑上的地位与它相同 | [1.7.3](module_01_ZH.html#first-prove) |
| `lemma name [simp]: "…"` | 同时把证明好的引理变成化简规则 | [5.5.3](module_05_ZH.html#lemmas) |
| `assumes "…"` `shows "…"` | 陈述前提和结论。即使没有分别命名，也可用 `assms` 引用全部前提 | [10.2.5](module_10_ZH.html#shape-assms) |
| `fixes i n :: nat` | 声明引理中的变量及其类型 | [10.4.2](module_10_ZH.html#calc-ineq) |
| `by m`、`by m₁ m₂` | 用一种或两种方法完成证明。剩余子目标必须能直接由假设证明 | [5.4.3](module_05_ZH.html#by-induction) |
| `apply m` … `done` | 逐步执行证明方法。`done` 检查是否已无待证目标 | [5.4.2](module_05_ZH.html#induction-state) |
| `proof m` … `qed` | Isar 证明块 | [10.2.1](module_10_ZH.html#shape-blocks) |
| `oops` | 放弃证明，不登记定理 | [1.7.5](module_01_ZH.html#first-refute) |
| `sorry` | 交互式开发时可以跳过证明，暂时接受待证命题。要使用这个结果，先把每一处 `sorry` 换成完整证明 | [10.5.1](module_10_ZH.html#cases-bool) |
| `declare name [simp]` | 把已证明的引理加入化简规则集。用 `[simp del]` 可以将它移出该集合 | [9.2.3](module_09_ZH.html#simp-rules) |
| `using [[simp_trace]] by simp` | 跟踪这一次化简的过程。输出过长时，jEdit 可能会暂停显示 | [9.3.5](module_09_ZH.html#tracing) |

### 测试 {#commands-test}

默认情况下，Isabelle/jEdit 会对新目标自动尝试运行 Quickcheck。Nitpick 和 Sledgehammer 需要手动调用。在有限范围内没有搜到反例，证明任务仍未完成。若 Nitpick 提示某个反例可能是伪反例，请进一步核实。

| 命令 | 选项举例 | 作用 | 章节 |
|---|---|---|---|
| `quickcheck` | `[random]`、`[size = 5]`、`[timeout = 30]`、`[expect = counterexample]` | 在可以执行测试时，用规模较小的输入检验命题 | [1.7.5](module_01_ZH.html#first-refute)、[9.7.1](module_09_ZH.html#quickcheck) |
| `nitpick` | `[card 'a = 2]`、`[card = 6]`、`[satisfy]` | 用 SAT 求解器在给定范围内搜索反模型。加上 `[satisfy]` 则改为搜索模型。`show_consts` 显示常量的值 | [2.4](module_02_ZH.html#classify)、[3.8](module_03_ZH.html#types)、[9.7.2](module_09_ZH.html#nitpick) |
| `sledgehammer` | `[timeout = 60]` | 搜索证明。用它建议的证明替换这条命令，再确认 Isabelle 能通过检查 | [9.8](module_09_ZH.html#sledgehammer) |

### 代码 {#commands-code}

| 命令 | 作用 | 章节 |
|---|---|---|
| `export_code next_light duration trace in Haskell module_name Traffic` | 把函数以及它们需要的一切翻译成 Haskell | [8.8](module_08_ZH.html#codegen) |
| `in SML`、`in OCaml`、`in Scala` | 其他目标语言 | [8.8](module_08_ZH.html#codegen) |
| `export_code open …` | 在 Haskell 示例中，还会公开类型类和构造子，调用方因此可以绕过接口 | [12.7](module_12_ZH.html#export) |
| `imports Main "HOL-Library.Code_Target_Nat"` | 在 Haskell 示例中，用目标语言的任意精度整数表示 `nat` | [8.8](module_08_ZH.html#codegen) |

生成的代码保存在 **theory exports**（理论导出文件）中。点击消息中的链接，即可在 **File Browser**（文件浏览器）中打开。证明确立了逻辑中的等式。生成后能否正确执行，还取决于代码生成器、配置和目标语言的运行环境。

## 证明方法 {#methods}

### 化简器 {#methods-simp}

| 方法 | 使用的规则 | 章节 |
|---|---|---|
| `simp` | 化简规则集，以及第一个子目标的假设 | [9.2.4](module_09_ZH.html#modifiers) |
| `simp add: a b` | 化简规则集，再加上定理 `a` 和 `b` | [9.2.4](module_09_ZH.html#modifiers) |
| `simp del: a` | 去掉 `a` 的化简规则集 | [9.2.4](module_09_ZH.html#modifiers) |
| `simp only: a b` | 用 `a` 和 `b` 替换通常的重写规则。假设和内置求解器（包括部分算术推理）仍然有效 | [9.2.4](module_09_ZH.html#modifiers) |
| `simp split: option.split` | 拆分结论中对 option 的 `case` 表达式。若还要拆分假设中的表达式，对 option 用 `option.splits`，对条件表达式用 `if_splits` | [9.3.3](module_09_ZH.html#splits) |
| `simp flip: name` | 这一次从右往左使用规则 `name` | [9.3.4](module_09_ZH.html#loops) |
| `simp (no_asm)` | 忽略子目标的假设 | [9.3.2](module_09_ZH.html#assumptions) |
| `simp_all` | 和 `simp` 一样，但作用于每个子目标 | [9.2.4](module_09_ZH.html#modifiers) |

默认情况下，化简规则集包含 `fun` 和 `primrec` 的定义等式、`datatype` 提供的互异性与单射性等事实，以及标记为 `[simp]` 的引理。用 `definition` 引入的定义不会自动加入，可用 `simp add: f_def` 展开（[9.2.3](module_09_ZH.html#simp-rules)）。

### 逻辑、集合与搜索 {#methods-search}

| 方法 | 作用于 | 未能完成证明时 | 章节 |
|---|---|---|---|
| `auto` | 化简所有子目标，应用安全规则并做有限搜索 | 留下未解决的子目标，如果毫无进展则失败 | [9.4.2](module_09_ZH.html#auto) |
| `blast` | 对第一个子目标做一阶逻辑搜索，也能处理集合和关系 | 失败，不保留中间步骤 | [9.4.1](module_09_ZH.html#blast) |
| `force`、`fastforce` | 对第一个子目标交替进行搜索和化简 | 失败，不保留中间步骤 | [9.4.3](module_09_ZH.html#force) |
| `clarsimp` | 用化简器和安全规则整理第一个子目标，有时能直接证明它 | 通常留下更简单的目标，供下一步处理 | [9.4.4](module_09_ZH.html#clarsimp) |
| `metis` | 用传入的事实和局部假设搜索一阶证明 | 失败，或者运行很长时间 | [9.8](module_09_ZH.html#sledgehammer) |
| `sat` | 用 SAT 求解器证明命题重言式 | 命题抽象的反模型可能忽略原子命题之间的联系 | [2.8](module_02_ZH.html#sat) |

`auto`、`force`、`fastforce` 和 `clarsimp` 接受化简器的修饰符，写作 `simp add:`、`simp del:` 和 `split:`。还可以用 `intro:`、`elim:` 和 `dest:` 指导搜索。`blast` 也接受这些搜索规则，但不调用化简器。对比一下  `auto simp add: grant_def`、`auto split: if_splits`、`auto intro: step`、`auto elim: ev_SSE ev_1E` 和 `blast intro: move.intros step stay`（[9.4.4](module_09_ZH.html#clarsimp)）。模块 4 以及模块 11 到 13 还写成 `auto simp: trans_def`：`simp:` 是 `simp add:` 的简写。

### 算术 {#methods-arith}

| 方法 | 能证明 | 章节 |
|---|---|---|
| `linarith` | `nat`、`int` 和 `real` 上的线性算术（对 `nat` 和 `int` 不完备）。使用 `real` 时可导入 `Complex_Main` | [9.5](module_09_ZH.html#arith) |
| `presburger` | 自然数和整数上的线性算术，允许量词，也允许除数为常数的整除判定、`div` 和 `mod` | [9.5](module_09_ZH.html#arith) |
| `arith` | 先试 `linarith`，再试 `presburger` | [9.5](module_09_ZH.html#arith) |

含有变量乘积的目标，例如 `x * x ≤ y * y`，通常需要借助其他方法处理。可以找一条适用的库引理（[9.6](module_09_ZH.html#find)）。

### 手工应用规则 {#methods-rules}

| 情况 | 方法 | 例子 | 章节 |
|---|---|---|---|
| 用规则的结论匹配目标，再证明规则的前提 | `rule` | `apply (rule conjI)` | [7.3.2](module_07_ZH.html#backward-rule) |
| 结论就是某个假设 | `assumption` | `apply assumption` | [7.3.3](module_07_ZH.html#backward-assumption) |
| 某个假设中有需要拆开的联结词 | `erule` | `apply (erule disjE)` | [7.4.1](module_07_ZH.html#assumptions-erule) |
| 从假设推出一个新事实 | `drule` 会移去原假设，`frule` 则保留它 | `apply (drule mp)` | [7.4.3](module_07_ZH.html#assumptions-drule) |
| 同一类步骤要做很多次 | `intro`、`elim` | `apply (intro impI conjI)` | [7.4.4](module_07_ZH.html#assumptions-intro) |
| 必须由你自己选择实例 | `rule_tac`，或者 `of` | `apply (rule_tac x = 3 in exI)` | [7.6.4](module_07_ZH.html#quantifiers-inst) |

目标允许时，尽量先固定，后猜测。先应用会固定变元的 `allI` 和 `exE`，再应用可能留下待实例化的图式变量的 `exI`、`allE` 和 `spec`（[7.6.3](module_07_ZH.html#quantifiers-order)）。

### 归纳与情形分析 {#methods-induction}

| 方法 | 作用 | 章节 |
|---|---|---|
| `induction n` | 按照数据类型的结构对 `n` 做归纳 | [5.4.2](module_05_ZH.html#induction-state) |
| `induction xs arbitrary: acc` | 同上，但同时对 `acc` 的所有值证明 | [11.2.2](module_11_ZH.html#arbitrary) |
| `induction xs ys rule: merge.induct` | 计算归纳，沿着 `merge` 的递归进行 | [11.5.3](module_11_ZH.html#f-induct) |
| `induction rule: ev.induct` | 在这些例子里，对第一个匹配的 `ev` 前提做规则归纳 | [11.6.2](module_11_ZH.html#rule-induction) |
| `induction n rule: less_induct` | 完全归纳法 | [11.8](module_11_ZH.html#complete) |
| `cases l` | 每个构造子一个情形 | [8.3.1](module_08_ZH.html#enumerations) |
| `cases "x < lo"` | 条件成立或者不成立 | [10.5.1](module_10_ZH.html#cases-bool) |
| `cases` | 传入归纳定义给出的事实 `I t`，用该谓词的分情况规则做反演 | [11.6.3](module_11_ZH.html#inversion) |

## 自然演绎规则 {#rules}

模块 6 的规则以及它们在 Isabelle 中的名字，陈述按 `thm` 显示的样子给出（[7.2.2](module_07_ZH.html#rules-table)）。问号标出的是图式变量。

| 规则 | 含义 | Isabelle | 陈述 |
|---|---|---|---|
| [(∧I)](module_06_ZH.html#and) | 要证明 A ∧ B，就证明 A 并证明 B | `conjI` | `⟦?P; ?Q⟧ ⟹ ?P ∧ ?Q` |
| [(∧E₁)](module_06_ZH.html#and) | 由 A ∧ B 得出 A | `conjunct1` | `?P ∧ ?Q ⟹ ?P` |
| [(∧E₂)](module_06_ZH.html#and) | 由 A ∧ B 得出 B | `conjunct2` | `?P ∧ ?Q ⟹ ?Q` |
| (∧E₁) 和 (∧E₂) 合在一起 | 已知 A ∧ B，把 A、B 分别作为假设来证明目标 | `conjE` | `⟦?P ∧ ?Q; ⟦?P; ?Q⟧ ⟹ ?R⟧ ⟹ ?R` |
| [(∨I₁)](module_06_ZH.html#or) | 要证明 A ∨ B，就证明 A | `disjI1` | `?P ⟹ ?P ∨ ?Q` |
| [(∨I₂)](module_06_ZH.html#or) | 要证明 A ∨ B，就证明 B | `disjI2` | `?Q ⟹ ?P ∨ ?Q` |
| [(∨E)](module_06_ZH.html#or) | 分别由 A 和由 B 证明目标 | `disjE` | `⟦?P ∨ ?Q; ?P ⟹ ?R; ?Q ⟹ ?R⟧ ⟹ ?R` |
| [(⟶I)](module_06_ZH.html#imp) | 假设 A，证明 B | `impI` | `(?P ⟹ ?Q) ⟹ ?P ⟶ ?Q` |
| [(⟶E)](module_06_ZH.html#imp) | 肯定前件式：由 A ⟶ B 和 A 得出 B | `mp` | `⟦?P ⟶ ?Q; ?P⟧ ⟹ ?Q` |
| (⟶E) 的消去形式 | 已知 A ⟶ B，先证明 A，再以 B 为假设证明目标 | `impE` | `⟦?P ⟶ ?Q; ?P; ?Q ⟹ ?R⟧ ⟹ ?R` |
| [(¬I)](module_06_ZH.html#not) | 假设 A，证明 ⊥ | `notI` | `(?P ⟹ False) ⟹ ¬ ?P` |
| [(¬E)](module_06_ZH.html#not) | 由 ¬A 和 A 可以直接推出任意公式，包括 ⊥ | `notE` | `⟦¬ ?P; ?P⟧ ⟹ ?R` |
| [(⊥E)](module_06_ZH.html#not) | 由 ⊥ 得出任何公式 | `FalseE` | `False ⟹ ?P` |
| [(∀I)](module_06_ZH.html#quantifiers) | 取一个新名字 a 表示任意元素，证明 P a | `allI` | `(⋀x. ?P x) ⟹ ∀x. ?P x` |
| [(∀E)](module_06_ZH.html#quantifiers) | 由 ∀x. P x 对任意类型合适的项 t 推出 P t | `spec` | `∀x. ?P x ⟹ ?P ?x` |
| (∀E) 的消去形式 | 已知 ∀x. P x，以一个实例 P t 为假设证明目标 | `allE` | `⟦∀x. ?P x; ?P ?x ⟹ ?R⟧ ⟹ ?R` |
| [(∃I)](module_06_ZH.html#quantifiers) | 由 P t 得出 ∃x. P x | `exI` | `?P ?x ⟹ ∃x. ?P x` |
| [(∃E)](module_06_ZH.html#quantifiers) | 给见证取新名字 a，假设 P a，证明不含 a 的目标 | `exE` | `⟦∃x. ?P x; ⋀x. ?P x ⟹ ?Q⟧ ⟹ ?Q` |
| [(RAA)](module_06_ZH.html#classical) | 假设 ¬A，证明 ⊥ | `ccontr` | `(¬ ?P ⟹ False) ⟹ ?P` |
| (RAA) 的变体 | 假设 ¬A，证明 A | `classical` | `(¬ ?P ⟹ ?P) ⟹ ?P` |
| [(=I)](module_06_ZH.html#equality) | 自反性：t = t | `refl` | `?t = ?t` |
| [(=E)](module_06_ZH.html#equality) | 由 s = t 和 P s 推出 P t | `subst` | `⟦?s = ?t; ?P ?s⟧ ⟹ ?P ?t` |
| (=E)，从右往左 | 同上，等式反过来用 | `ssubst` | `⟦?t = ?s; ?P ?s⟧ ⟹ ?P ?t` |
| 模块 6 未单列 | 由两个方向的蕴涵证明 A ⟷ B | `iffI` | `⟦?P ⟹ ?Q; ?Q ⟹ ?P⟧ ⟹ ?P = ?Q` |
| 模块 6 未单列 | 分别从左到右、从右到左使用 A ⟷ B | `iffD1`、`iffD2` | `⟦?Q = ?P; ?Q⟧ ⟹ ?P`、`⟦?P = ?Q; ?Q⟧ ⟹ ?P` |

下面对照同一推理在 apply 脚本和 Isar 证明中的写法（[10.7.2](module_10_ZH.html#translate-rules)）。`ab`、`imp`、`a`、`b`、`na`、`all`、`pa` 和 `ex` 分别是事实 A ∧ B、A ⟶ B、A、B、¬ A、∀x. P x、P a 和 ∃x. P x 的名字。`from a` 中的 `a` 是事实名，`"P a"` 中的这个字母则表示一个项。

| 规则 | apply 步骤 | Isar |
|---|---|---|
| (⟶I) | `rule impI` | `assume "A"` … `show "B"` |
| (⟶E) | `erule impE` | `from imp a have "B" by (rule mp)` |
| (∧I) | `rule conjI` | `from a b have "A ∧ B" by (rule conjI)` |
| (∧E₁)、(∧E₂) | `erule conjE` | `from ab have "A" by (rule conjunct1)` 或 `from ab have "B" by (rule conjunct2)` |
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

下面两个证明都出自模块 10。第一个用自然演绎做正向推理，第二个在归纳步骤中用一串等式推导结论。运行第二个证明前，须按第 10.6 节的写法定义 `mysum :: "nat list ⇒ nat"`。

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

| 元素 | 作用 | 章节 |
|---|---|---|
| `proof (rule r)` | 应用规则 r，开始一个证明块 | [10.2.6](module_10_ZH.html#shape-start) |
| `proof` | 用标准方法开始证明块，方法会考虑目标和传入的事实 | [10.2.6](module_10_ZH.html#shape-start) |
| `proof -` | 开始证明块，暂不应用规则 | [10.2.5](module_10_ZH.html#shape-assms) |
| `qed` | 用假设解决剩余目标，结束证明块。若证明的是 `show` 提出的断言，还须匹配外层的某个待证目标 | [10.2.1](module_10_ZH.html#shape-blocks) |
| `assume ab: "A ∧ B"` | 假设目标的一个前提，并给它起名 | [10.2.1](module_10_ZH.html#shape-blocks) |
| `fix x` | 取一个任意的值 x | [10.2.4](module_10_ZH.html#shape-fix) |
| `have b: "B"` | 提出一个需要另行证明的中间断言 | [10.2.2](module_10_ZH.html#shape-have) |
| `show "B ∧ A"` | 提出一个断言，证明它是为了解决某个待证目标 | [10.2.1](module_10_ZH.html#shape-blocks) |
| `next` | 把不同目标或不同情形的证明隔开 | [10.2.3](module_10_ZH.html#shape-nested) |
| `then` | 把上一步的事实 `this` 传给下一个断言（即 `from this`） | [10.3.1](module_10_ZH.html#facts-then) |
| `from a`、`with a`、`using a` | 传入事实时，可以在断言前用 `from`，也可以在断言后用 `using`。`with a` 等于 `from a this` | [10.3.2](module_10_ZH.html#facts-names) |
| `note both = b a` | 把几个事实收集在一个名字下 | [10.3.2](module_10_ZH.html#facts-names) |
| `hence`、`thus` | `then have` 和 `then show` 的旧写法 | [10.3.2](module_10_ZH.html#facts-names) |
| `obtain a where "admin a"` | 为一个存在性事实引入见证（∃E） | [10.3.4](module_10_ZH.html#facts-obtain) |
| `moreover` … `ultimately` | 收集事实，然后一起传递 | [10.3.5](module_10_ZH.html#facts-moreover) |
| `also` … `finally` | 用传递性串联等式或不等式。`…` 代表上一步的右端 | [10.4.1](module_10_ZH.html#calc-eq) |
| `.`、`..` | 前者即 `by this`，直接使用传入的事实。后者即 `by standard`，尝试用一步标准推理完成证明 | [10.4.1](module_10_ZH.html#calc-eq)、[10.7.1](module_10_ZH.html#translate-nd) |
| `assms`、`assms(i)` | 引理中 `assumes` 引入的全部假设，或其中第 i 个（从 1 开始编号） | [10.2.5](module_10_ZH.html#shape-assms) |
| `proof (cases "x < lo")` | `case True` … `next` `case False` | [10.5.1](module_10_ZH.html#cases-bool) |
| `proof (cases xs)` | `case Nil` … `next` `case (Cons z zs)` | [10.5.2](module_10_ZH.html#cases-datatype) |
| `consider (below) "x < lo"` … | 自己定义的情形，然后用 `proof cases` 和 `case below` | [10.5.4](module_10_ZH.html#cases-consider) |
| `proof (induction xs)` | `case Nil`、`case (Cons x xs)`，以及 `?case` | [10.6.1](module_10_ZH.html#induction-skeleton) |
| `Cons.IH`、`Cons.prems` | 归纳假设；断言的前提 | [10.6.2](module_10_ZH.html#induction-names) |
| `ev_SS.hyps`、`"3.IH"(1)` | 规则 `ev_SS` 的前提，以及情形 3 的第一个归纳假设（用引号括住完整的事实名） | [11.6.2](module_11_ZH.html#rule-induction)、[11.5.3](module_11_ZH.html#f-induct) |

没有传入事实时，`proof` 通常会为下列目标选用相应的引入规则。若没有合适的规则，可试用 `proof -` 或显式指定规则（[10.2.6](module_10_ZH.html#shape-start)）：

| 目标 | 标准规则 | 证明块内 |
|---|---|---|
| `A ⟶ B` | `impI` | `assume "A"` … `show "B"` |
| `A ∧ B` | `conjI` | `show "A"` … `next` … `show "B"` |
| `A ⟷ B` | `iffI` | `assume "A"` … `show "B"` `next` `assume "B"` … `show "A"` |
| `¬ A` | `notI` | `assume "A"` … `show False` |
| `∀x. P x` | `allI` | `fix x` … `show "P x"` |
| `∃x. P x` | `exI` | 用你选定的见证 t 写 `show "P t"` |

## 归纳 {#induction}

根据目标的形状选择归纳方式（[11.9](module_11_ZH.html#choose)）：

| 目标涉及 | 方法 | 在 Isabelle 中 | 章节 |
|---|---|---|---|
| 每个构造子用一个等式定义的函数 | 结构归纳法 | `induction xs` | [5.5](module_05_ZH.html#structural) |
| 递归时会改变另一个参数的函数 | 推广后的结构归纳法 | `induction xs arbitrary: acc` | [11.2.2](module_11_ZH.html#arbitrary) |
| 有自己独特递归模式的函数 | 计算归纳 | `induction xs ys rule: f.induct` | [11.5.3](module_11_ZH.html#f-induct) |
| 一个前提 `I x`，其中 `I` 由 `inductive` 定义 | 规则归纳 | `induction rule: I.induct` | [11.6.2](module_11_ZH.html#rule-induction) |
| 推导归纳谓词的事实 `I t` 时，最后一步可能用了哪些规则 | 规则反演 | `cases`、`inductive_cases` | [11.6.3](module_11_ZH.html#inversion) |
| 归纳步骤需要某个更小的值 | 完全归纳法 | `induction n rule: less_induct` | [11.8](module_11_ZH.html#complete) |

- 先试 `by (induction xs) auto`，并对函数拆开的那个参数做归纳（[5.4.3](module_05_ZH.html#by-induction)、[5.5.1](module_05_ZH.html#list-induction)）。
- 把 `⋀n.` 读作“对任意的 n”。在简单的归纳步骤中，可以在 `⟹` 左边找到归纳假设（IH）（[5.4.2](module_05_ZH.html#induction-state)）。
- 在这些例子中，若既未显式指定参数，也未传入事实，规则归纳就作用于第一个匹配的前提。归纳所涉及的参数宜用变元表示。如果参数是常量，可以用等式保留它的取值，或在 `induction` 中显式给出该项（[11.7.1](module_11_ZH.html#closure)、[11.7.2](module_11_ZH.html#constants)）。
- 各个情形以构造子（`Nil`、`Cons`、`0`、`Suc`）、规则（`ev_0`、`ev_SS`）、等式编号（`1`、`2`、`3`）命名，情形 `less` 来自 `less_induct`（[10.6.1](module_10_ZH.html#induction-skeleton)、[11.8](module_11_ZH.html#complete)）。

归纳卡住时，读一读剩下的目标，比较归纳假设和结论（[11.9](module_11_ZH.html#choose)）：

| 卡住的目标显示 | 补救办法 | 章节 |
|---|---|---|
| 一个没有等式能重写的项 | 先证明缺少的引理，适合自动重写时再标记为 `[simp]` | [5.5.3](module_05_ZH.html#lemmas)、[11.3](module_11_ZH.html#lemmas) |
| 归纳假设固定了某个参数（`0`、`[]`、`acc`），而结论需要它取别的值 | 若断言中用的是常量，先用变元代替它。再用 `arbitrary:` 对该自由变元做推广 | [11.2](module_11_ZH.html#generalise) |
| 归纳假设为真，但说得太少 | 加强结论 | [11.2.3](module_11_ZH.html#strengthen)、[5.6](module_05_ZH.html#strong) |
| 归纳假设针对的参数不对 | 对另一个变量做归纳，或者用计算归纳 | [5.5.1](module_05_ZH.html#list-induction)、[11.5](module_11_ZH.html#computation) |
| 规则归纳之后出现毫无意义的目标 | 用变元和等式保留参数的约束，或用 `induction t rule: …` | [11.7.2](module_11_ZH.html#constants) |
| 归纳谓词的某个实参以构造子开头 | 规则反演 | [11.6.3](module_11_ZH.html#inversion) |

## Isabelle/jEdit {#jedit}

### 面板 {#jedit-panels}

| 面板 | 默认位置 | 显示什么 | 章节 |
|---|---|---|---|
| **Output**（输出） | 底部 | 光标所在命令的消息；勾选 **Proof state**（证明状态）后也在这里显示目标 | [1.6](module_01_ZH.html#tour) |
| **State**（状态） | 右侧 | 显示证明状态，不受 Output 面板中的 **Proof state** 复选框影响 | – |
| **Theories**（理论） | 右侧 | **Prover: ready**（证明器：就绪），以及每个已打开理论的进度 | [1.6](module_01_ZH.html#tour) |
| **Documentation**（文档） | 左侧 | 各种手册；**prog-prove** 是第三部分所依据的教程 | [1.6](module_01_ZH.html#tour) |
| **Symbols**（符号） | 底部 | 可点击插入的符号 | [1.6](module_01_ZH.html#tour) |
| **Query**（查询） | 底部 | **Find Theorems**（查找定理）选项卡，带 **Find:**（查找）输入框和 **Apply**（应用）按钮 | [9.6](module_09_ZH.html#find) |
| **Sledgehammer** | 底部 | **Apply** 启动证明器，**Cancel**（取消）停止它们；点击一个证明即可插入 | [9.8](module_09_ZH.html#sledgehammer) |
| **File Browser**（文件浏览器） | 左侧 | 生成的代码，位于 `isabelle-export:` 之下 | [8.8](module_08_ZH.html#codegen) |

### 键盘与鼠标 {#jedit-keys}

| 按键 | 作用 | 章节 |
|---|---|---|
| 把鼠标悬停在带下划线的文字上 | 显示它的消息 | [1.6](module_01_ZH.html#tour) |
| 按住 <kbd>Ctrl</kbd> 并把鼠标悬停在名字上 | 显示类型等信息。若有链接，点击即可跳到定义处 | [1.6](module_01_ZH.html#tour) |
| <kbd>Tab</kbd> | 接受补全，例如符号 | [1.6](module_01_ZH.html#tour) |
| <kbd>Ctrl</kbd>+<kbd>S</kbd> | 保存理论 | [1.7.5](module_01_ZH.html#first-refute) |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> | 显示光标处的提示框 | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> | 显示光标处的消息 | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd> | 列出当前行的消息 | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>、<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> | 跳到第一个错误、最后一个错误 | – |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd>、<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> | 跳到下一个错误、上一个错误 | – |

在 macOS 上，用 <kbd>Cmd</kbd> 代替 <kbd>Ctrl</kbd>。

### 界面上的标记 {#jedit-signs}

| 你看到 | 含义 | 章节 |
|---|---|---|
| 边栏里的蓝色 **i** | 一条信息，例如来自 Auto Quickcheck 或 Auto solve_direct | [1.7.5](module_01_ZH.html#first-refute) |
| 红色的 **!** 和红色下划线 | 这条命令有错误 | [1.7.5](module_01_ZH.html#first-refute) |
| 消息中的 ⌂ | 指向消息所涉及位置的链接 | [1.7.5](module_01_ZH.html#first-refute) |
| 项中蓝色的变元名（默认配色） | 自由变元，可能是常量名拼错了 | [8.1.2](module_08_ZH.html#terms) |
| 失败的证明上方出现以 `theorem` 开头的一行 | 即使证明失败，系统也可能打印定理的陈述。请查看第一条报错 | [1.7.5](module_01_ZH.html#first-refute) |
| **Proof outline with cases:**（带情形的证明大纲） | 证明的骨架；点击即可插入 | [10.5.1](module_10_ZH.html#cases-bool) |
