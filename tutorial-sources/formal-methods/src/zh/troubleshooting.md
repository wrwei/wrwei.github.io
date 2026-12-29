---
title: 问题排查
lead: 按 Ctrl+F（Mac 上按 Cmd+F），输入 Isabelle 消息中的几个词来查找相应条目。每一条都结合实例说明原因、解决办法和验证方法。
---

## 先做这几件事 {#first}

1. **从第一个错误查起。** 把光标放在带下划线的命令上，在 **Output**（输出）面板中读完整条消息。修正这一处后，后面的错误可能也会消失。
2. **读一读剩下的目标。** 把假设和结论与你预想的比较一下。遇到陌生的项，检查拼写和类型。
3. **勾选 Output 面板中的 Proof state**（证明状态）。在命令之间移动光标，比较前后的变化（[第 1.6 节](module_01_ZH.html#tour)）。
4. **测试断言。** 一种证明方法失败了，单凭这一点还不能判断陈述的真假。试试 `quickcheck` 和 `nitpick`。检查候选反例是否满足所有假设，却使结论不成立（[第 9.9 节](module_09_ZH.html#strategy)）。
5. **等检查结束。** 即使错误消息上方出现了以 `theorem` 开头的一行，也要确认最后一条证明命令是否成功。还要留意警告，特别是遗漏情形的警告。`oops` 表示放弃证明，`sorry` 表示暂时接受未证的结论，两者都没有完成证明（[第 1.7.5 节](module_01_ZH.html#first-refute)）。

下面的例子取自 Isabelle2026 的消息。你看到的目标、变量名和换行位置可能不同。在 Isabelle/jEdit 中，点击 ⌂ 可以跳到消息指向的位置。需要帮助时，可到 [Isabelle 官网](https://isabelle.in.tum.de/)查找社区求助渠道。提问时请附上 Isabelle 版本、导入的理论和一个能复现错误的小例子。

## 理论与文件 {#theory}

### Bad theory name（理论名不正确） {#bad-theory-name}

```text
Bad theory name "First" for file "Scratch.thy"⌂
```

`theory` 后面的名字必须与去掉 `.thy` 扩展名后的文件名一致。把本例中的理论另存为 `First.thy`，或者保留文件名 `Scratch.thy`，把文件开头改成 `theory Scratch`（[第 1.7.1 节](module_01_ZH.html#first-file)）。

### Bad context for command（命令的上下文不正确） {#bad-context}

```text
Bad context for command "lemma"⌂
```

Isabelle 在当前上下文中无法执行这条命令。先往回检查前面的证明步骤。

- **`apply` 脚本少了 `done`。** Isabelle 会拒绝下一条 `lemma`。如果已经没有子目标，在最后一个 `apply` 后加上 `done`。如果还有，先完成剩下的子目标，或者用 `oops` 放弃这条证明（[第 7.8.4 节](module_07_ZH.html#errors-forget)）。
- **带编号的情形名没有加引号。** 在用计算归纳写的 Isar 证明中，`3.IH` 不会被当作一个名字，Isabelle 会报告一条令人困惑的错误，例如 `Bad context for command "qed"`（命令“qed”的上下文不正确）。请写成 `"3.IH"`（[第 11.5.3 节](module_11_ZH.html#f-induct)）。

如果没有结束的证明是理论中的最后一个，被拒绝的就会是 `end`，消息是 [Illegal application of proof command in "prove" mode](#illegal-prove)。

### Outer syntax error（外层语法错误） {#outer-syntax}

```text
Outer syntax error⌂: name expected,
but keyword file⌂ was found
```

读到 `typedecl file` 时，Isabelle 需要一个类型名，看到的却是命令语言的关键字 `file`。换一个尚未使用的名字，例如 `doc`，同时修改理论中引用该类型的地方（[第 3.8 节](module_03_ZH.html#types)）。

## 语法与类型 {#syntax}

### Inner syntax error（内层语法错误） {#inner-syntax}

```text
Inner syntax error⌂
at "∧ C"
Failed to parse prop
```

Isabelle 认出了命令，但无法解析引号中的命题（“Failed to parse prop”）。读到 `(A ⟹ B) ∧ C` 中的 `∧ C` 时，解析就停了。`∧` 两边都应是类型为 `bool` 的 HOL 公式，而 Pure 规则 `A ⟹ B` 的类型是 `prop`。要把一个 HOL 蕴涵式与 `C` 合取，应写成 `(A ⟶ B) ∧ C`。写 `A ∧ B ⟹ C` 这样的规则时才用 `⟹`（[第 7.1.3 节](module_07_ZH.html#meta-def)）。

### Clash of types: incompatible operand type（类型冲突：操作数类型不兼容） {#type-clash}

```text
Type unification failed: Clash of types "bool" and "nat"

Type error in application: incompatible operand type

Operator:  Suc :: nat ⇒ nat
Operand:   True :: bool
```

先看 **Operator**（运算符）一行。这里 `Suc :: nat ⇒ nat` 要求参数是自然数。**Operand**（操作数）一行却显示 `True` 的类型是 `bool`。这两种类型无法合一，所以出现 “Type unification failed”（类型合一失败）（[第 8.1.4 节](module_08_ZH.html#type-errors)）。

- **参数类型或顺序有误。** 试着用 `Suc 0` 替换 `Suc True`。怀疑两个参数放反了，可以用 `term` 查看函数的类型。在模块 3 中，`term "owns"` 表明第一个参数是用户，应把 `owns report alice` 改为 `owns alice report`（[第 3.8 节](module_03_ZH.html#types)）。
- **缺少括号。** 函数应用向左结合，所以 `Suc Suc 0` 的意思是 `(Suc Suc) 0`。应写成 `Suc (Suc 0)`（[第 8.2.2 节](module_08_ZH.html#currying)）。
- **要问的是元素还是子集？** `{1, 2 :: nat}` 的元素是数，因此 `{1} ∈ {1, 2 :: nat}` 中的类型不匹配。表示包含关系用 `{1} ⊆ {1, 2 :: nat}`，表示元素属于集合用 `1 ∈ {1, 2 :: nat}`（[第 4.1.4 节](module_04_ZH.html#sets-isabelle)）。
- **用了教科书上的集合记法。** 在 `{x | x < (5::nat)}` 中，Isabelle 把 `|` 读作析取，这就要求 `x` 既是布尔值又是自然数。应写成 `{x. x < (5::nat)}`。若想用 `value` 枚举元素，另见[类型类约束错误](#wellsortedness)（[第 4.1.4 节](module_04_ZH.html#sets-isabelle)）。

### Clash of types: operator not of function type（类型冲突：运算符不是函数类型） {#not-function}

```text
Type unification failed: Clash of types "_ ⇒ _" and "_ list"

Type error in application: operator not of function type

Operator:  rev [1, 2] :: nat list
Operand:   [3::??'a] :: ??'a list
```

Isabelle 需要某个函数类型 `_ ⇒ _`，实际得到的却是列表类型。这里的 `??'a` 表示尚未确定的类型（[第 8.1.4 节](module_08_ZH.html#type-errors)）。

- **多传了一个参数。** 在 `rev [1, 2::nat] [3]` 中，第一次应用就已经返回了列表。再传入 `[3]`，就等于把列表当成了函数。要把这三个数一起反转，写成 `rev [1, 2, 3::nat]`。
- **同一谓词的用法前后矛盾。** 在 `P x ⟶ P x y` 中，左边要求 `P x` 是布尔值，右边却把它当作函数作用于 `y`。先确定 `P` 接受哪些参数，再在需要真值的地方把参数补齐（[第 3.8 节](module_03_ZH.html#types)）。

### No type arity（缺少类型类实例） {#no-type-arity}

```text
Type unification failed: No type arity light :: numeral

Type error in application: incompatible operand type

Operator:  next_light :: light ⇒ light
Operand:   3::??'a :: ??'a
```

`next_light` 要求参数的类型是 `light`。这个类型不是 `numeral` 类的实例，所以 `3` 不能表示信号灯状态。这里的 “No type arity” 表示缺少说明该类型属于这个类的声明。请使用构造子，例如 `Red`（[第 8.6.2 节](module_08_ZH.html#classes)）。

### Variable not of sort（变量不满足类型类约束） {#not-of-sort}

```text
Type unification failed: Variable 'a::type not of sort ord

Type error in application: incompatible operand type

Operator:  (≤) :: ??'a ⇒ ??'a ⇒ bool
Operand:   x :: 'a
```

签名中的 `'a` 可以代表任意类型，但 `≤` 要求类型属于 `ord` 类。这个类提供比较操作。排序证明还需要全序的性质，因此在签名中用 `'a::linorder`（[第 12.2.1 节](module_12_ZH.html#isort-program)）。

### Wellsortedness error（类型类约束错误） {#wellsortedness}

```text
Wellsortedness error:
Type 'a not of sort term_of
Cannot derive subsort relation numeral < term_of
```

在 `value "2 + 2"` 中，Isabelle 只推断出结果类型属于 `numeral` 类。为了显示计算结果，`value` 需要把结果转换回一个项。属于 `numeral` 类并不能保证该类型提供所需的 `term_of` 操作（[第 8.6.2 节](module_08_ZH.html#classes)）。

- **数字缺少类型标注。** 指明你想用的类型。例如，`value "2 + 2 :: nat"` 返回 `4`（[第 1.7.2 节](module_01_ZH.html#first-compute)）。
- **在无限论域上用集合描述式求值。** 例如，`{x. x < (5::nat)}` 只包含五个数，但 `value` 按这种写法没有可供枚举的有限范围，因而会报告 `not of sort enum`（不属于可枚举类型类）。请显式给出有限的取值范围，例如 `{x ∈ {0..10::nat}. x < 5}`（[第 4.1.4 节](module_04_ZH.html#sets-isabelle)）。
- **为含有自然数量词的定义生成代码。** 用 `export_code` 直接翻译以 `nat` 为论域的 `∀n::nat. n < k` 会要求枚举所有自然数。但取 `n = k` 时，不等式就不成立了。可以据此证明一条对所有 `k` 都返回 `False` 的代码等式（[第 8.8 节](module_08_ZH.html#codegen)）。

### Undefined type name（未定义的类型名） {#undefined-type}

```text
Undefined type name: "lights"
```

检查类型签名和导入的理论。这里把 `light` 拼成了 `lights`。还要确认前面已经声明了 `light`，并且该声明通过了检查（[第 8.4.4 节](module_08_ZH.html#names)）。

### Error in record input（记录输入错误） {#record-input}

```text
exception TERM raised⌂:
  Error in record input: expecting more fields
  ??.cars = Amber::<position>
```

用 `=` 时，Isabelle 把 `⦇cars = Amber⦈` 当作一个新记录。过街模型的记录还需要 `peds` 和 `req` 两个字段。如果只想改动 `start` 的一个字段，写成 `start⦇cars := Amber⦈`，其余字段保持原值（[第 13.4.1 节](module_13_ZH.html#records)）。

### value 原样返回了你的项 {#value-unevaluated}

```text
"lenght [1, 2]"
  :: "'a"
```

这里的 `lenght` 没有声明，Isabelle 把它当作自由变元，没有可供求值的定义。结果类型 `'a` 提供了线索，但多态本身没有错。用 `term "lenght"` 和 `term "length"` 比较两者的类型，再改正拼写。这个列表的长度是 `2`（[第 8.1.3 节](module_08_ZH.html#value)）。

### Isabelle 对公式的理解与你不同 {#reading}

```text
proof (prove)
goal (1 subgoal):
 1. (A = B ∧ C) = (A = (B ∧ C))
```

从目标中可以看出 Isabelle 如何给项分组。试取 `A = False`、`B = True` 和 `C = False`。左边的合取式为假，因为 `C` 为假。右边的 `B ∧ C` 也为假，恰好与 `A` 相等，所以右边的等式为真。

- **等号还是等价符号？** 对布尔值来说，`=` 和 `⟷` 含义相同，Isabelle 也都显示为 `=`。但两者的优先级不同。`A = B ∧ C` 先结合等号两边的项，`A ⟷ B ∧ C` 则先结合合取式（[第 3.6 节](module_03_ZH.html#equality)）。
- **否定与蕴涵。** `¬A ∧ B` 表示 `(¬A) ∧ B`。`⟶` 和 `⟷` 的优先级相同，混用时请加上括号（[第 2.2.2 节](module_02_ZH.html#priorities)）。
- **量词的辖域。** 量词的辖域尽可能向右延伸，因此 `∀x. P x ⟶ Q x` 表示 `∀x. (P x ⟶ Q x)`（[第 3.2.4 节](module_03_ZH.html#scope)）。

## 定义与终止性 {#definitions}

### Could not find lexicographic termination order（找不到字典序的终止序） {#termination}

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

`fun` 没能证明递归会终止，因此拒绝了这一定义。开头的 `consts` 消息并不表示已经有了可用的定义。**Calls**（调用）中的 `n ~> n` 说明函数用同一个参数调用自己。**Measures**（度量）只列出了 `size`。**Result matrix**（结果矩阵）中的 `<=` 表示大小不会增加，但这里需要严格减小。**Unfinished subgoals**（未完成的子目标）中的 `(a, 1, <)` 正是要证明它严格减小，这个目标化简后成了 `False`。

更大的矩阵中，每行对应一次递归调用，每列对应一个度量。`<` 表示严格减小，`<=` 表示不增加，`?` 表示两种比较都没能证明，`F` 表示连“不增加”这个条件都化简成了假。单凭搜索失败还不能断定递归不会终止（[第 8.7.2 节](module_08_ZH.html#termination-messages)、[函数定义手册第 4 节](https://isabelle.in.tum.de/doc/functions.pdf)）。

- **等式本身有矛盾。** 如果函数的值是自然数，`bad n = bad n + 1` 就意味着一个数等于自己的后继。这样的函数不存在。请重新检查每次递归调用应当计算什么（[第 5.7.1 节](module_05_ZH.html#why-terminate)）。
- **缺少基础情形。** `sum_down n = sum_down (n - 1) + n` 在 0 处会永远调用自己，因为在 `nat` 上 `0 - 1 = 0`。用模式 `0` 和 `Suc n` 来写（[第 5.7.3 节](module_05_ZH.html#no-measure)）。
- **递归会终止，但自动选取的度量不合适。** 在 `wait` 中，每种灯色的大小都是 0，而到绿灯还需改变灯色的次数却在递减。可以用长度有界的轨迹改写这个函数，或用 `function` 选取合适的度量，自己证明终止性（[第 8.7.3 节](module_08_ZH.html#termination-help)）。

### Missing patterns in function definition（函数定义中缺少模式） {#missing-patterns}

```text
Missing patterns in function definition:
top_value Empty = undefined
```

这条警告表示模式没有覆盖所有输入。这里 `fun` 用 `top_value Empty = undefined` 补全了定义。在 HOL 中，结果仍然存在，但具体的值没有指定。生成的代码却没有匹配这个输入的分支，求值时可能出现 [exception Match raised](#exception-match)。补上 `Empty` 的情形，或者把结果类型改成选项类型，空栈返回 `None`，栈顶元素是 `x` 时返回 `Some x`（[第 8.4.3 节](module_08_ZH.html#patterns)）。`primrec` 对应的警告是 `No equation for constructor "Empty"`（构造子“Empty”没有等式）。

### exception Match raised（抛出了 Match 异常） {#exception-match}

```text
exception Match raised⌂
```

生成的程序找不到与输入匹配的分支。这里 `value` 试图计算一个在 HOL 中没有指定具体值的结果。遇到 `top_value Empty`，要处理空栈的情形。使用 `hd xs` 前要确认 `xs` 非空。使用 `xs ! n` 前要检查 `n < length xs`。下标从 0 开始，`n = length xs` 就已经越界。这里的 ⌂ 指向生成的程序（[第 8.4.3 节](module_08_ZH.html#patterns)、[第 8.5.2 节](module_08_ZH.html#comprehension)）。

### Equation is redundant（等式是多余的） {#redundant}

```text
Equation is redundant (covered by preceding clauses):
is_red2 Red =
True
```

`fun` 使用第一个匹配的等式。`is_red2 l = False` 已经覆盖了 `Red`，写在它后面的 `Red` 分支就永远用不上了。把针对 `Red` 的等式移到前面（[第 8.4.3 节](module_08_ZH.html#patterns)）。

### Constructor pattern missing（缺少构造子模式） {#constructor-pattern}

```text
Constructor pattern missing in left-hand side at
  is_red3 l =
  False
```

在按构造子分类的参数位置，`primrec` 要求使用构造子模式，例如 `Red` 或 `Push x xs`。这里不能用单个变量 `l` 匹配全部剩余情形。要覆盖所有情形，可以为每个构造子各写一个等式，或者改用 `fun`，把匹配其余情形的等式写在最后（[第 8.4.3 节](module_08_ZH.html#patterns)）。

### Variable occurs on right hand side only（变量只出现在右边） {#rhs-only}

```text
Variable "duraton" occurs on right hand side only:
⋀l ls duraton.
   cycle_time (l # ls) =
   duraton l +
   cycle_time
    ls
```

右边的 `duraton` 被读成了自由变元，左边的参数无法确定它的值。检查是否遗漏了参数或拼错了常量名。本例中的函数名应为 `duration`（[第 8.4.4 节](module_08_ZH.html#names)）。

### Bad arguments on lhs（左边的参数不正确） {#bad-lhs}

```text
Bad arguments on lhs: "(a, b)"
The error(s) above occurred in definition:
"safe2 (a, b) ≡
 a = Red ∨
 b =
 Red"
```

在 `definition` 的等式左边，各个参数必须是互不相同的变元。把 `safe2 (a, b)` 换成 `safe2 p`，在右边用 `fst p` 和 `snd p` 取出两个分量。也可以在右边用 `case` 拆开 `p`，或改用允许模式匹配的 `fun`（[第 8.4.1 节](module_08_ZH.html#definition)）。

### 归纳定义的 Proof failed（证明失败） {#inductive-mono}

```text
Proof failed.
 1. ⋀x y xa n. x (?x10 x y xa n) ⟶ y (?x10 x y xa n) ⟹ y n ⟶ x n
The error(s) above occurred for the goal statement⌂:
mono (λp x. ∃n. x = Suc n ∧ ¬ p n)
```

目标 `mono (…)` 要求证明单调性，即给 `p` 增加事实后，规则原先能推出的结论仍然成立。这里做不到。若 `p 0` 为假，根据 `¬ p 0`，结果中应包含 `Suc 0`。把 `0` 加入 `p` 后，这个结论反而消失了。请改写规则。如果每一步都要用到前一个数对应的真值，可以考虑按自然数递归定义（[第 11.6.4 节](module_11_ZH.html#versus)、[Isar 参考手册第 11.1 节](https://isabelle.in.tum.de/doc/isar-ref.pdf)）。

### No code equations（没有代码等式） {#no-code-equations}

```text
No code equations for ev,
requested by dependencies
```

`inductive` 声明提供的是逻辑规则。这里的 `ev` 默认没有可执行的代码等式，因此 `value` 和 Quickcheck 无法直接运行它。证明时可以用 `ev.intros`，搜索反例时可试用 Nitpick。如果需要计算，可以定义一个递归的判定函数，并证明它与 `ev` 等价（[第 11.6.4 节](module_11_ZH.html#versus)、[第 13.5.1 节](module_13_ZH.html#fails)）。

## 失败的证明 {#proofs}

### Failed to apply initial proof method（未能应用初始证明方法） {#initial-method}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. ((A ⟶ B) ⟶ A) ⟶ A
```

初始方法失败了，所以你看到的是原来的目标。这里 `simp` 没能改写皮尔士定律，但在经典逻辑 HOL 中可以用 `by blast` 证明它。`blast`、`linarith` 等方法失败时，可能不会显示任何中间步骤（[第 2.4 节](module_02_ZH.html#classify)、[第 9.2.4 节](module_09_ZH.html#modifiers)、[第 9.5 节](module_09_ZH.html#arith)）。

- **定义没有展开。** 默认情况下，`definition` 不把定义等式注册为化简规则。试试 `simp add: safe_def`（[第 8.4.1 节](module_08_ZH.html#definition)）。
- **方法不适合当前目标。** 逻辑问题可以试 `blast` 或 `auto`。搜索中需要重写时，试试 `fastforce`。遇到自然数或整数上的线性算术问题，可以试 `presburger` 或 `arith`（[第 9.4 节](module_09_ZH.html#classical)、[第 9.5 节](module_09_ZH.html#arith)）。
- **缺少一条引理。** 用 `find_theorems` 找到它，再用 `simp add:` 传进去，或者让 Sledgehammer 去找（[第 9.6 节](module_09_ZH.html#find)、[第 9.8 节](module_09_ZH.html#sledgehammer)）。
- **数字遇到 `Suc` 模式。** `simp` 不会把 `2` 与 `Suc n` 匹配；加上 `numeral_eq_Suc`（[第 8.6.2 节](module_08_ZH.html#classes)）。
- **类型过于宽泛。** 在 `x + 0 = x` 中，类型只需提供 `+` 和 `0`，单凭这两个符号推不出零是加法单位元。如果指的是自然数，写成 `x + 0 = (x::nat)`（[第 8.6.2 节](module_08_ZH.html#classes)）。
- **断言是错的。** 用 `quickcheck` 和 `nitpick` 测试它（[第 9.7 节](module_09_ZH.html#refute)）。

### Failed to finish proof（未能完成证明） {#finish-proof}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. n + n = n * n
```

尝试证明后还有子目标没有解决。这里 `simp` 展开了 `double n`，剩下的就是上面的等式。在 `done` 处看到这条消息时，列出的是前面各步 `apply` 没能解决的子目标（[第 1.7.5 节](module_01_ZH.html#first-refute)、[第 7.8.3 节](module_07_ZH.html#errors-done)）。

- **断言有误。** 取 `n = 1`，则 `n + n = 2`，而 `n * n = 1`。修正陈述，或把失败的证明换成 `oops`，放弃这条断言。
- **没有把某个事实传给方法。** 方法不会自动使用所有局部事实（[第 10.3.3 节](module_10_ZH.html#facts-visible)），另见[下面的条目](#not-passed)。
- **重写方向反了。** 要重写 `u`，规则左边就得能匹配 `u`。检查目标里出现的是等式哪一边。必要时用 `simp flip: name` 传入反向等式（[第 9.2.3 节](module_09_ZH.html#simp-rules)）。
- **假设中有条件分支。** 若 `case` 处理的是选项类型，试试 `simp split: option.splits`。若是 `if`，试试 `simp split: if_splits`（[第 9.3.3 节](module_09_ZH.html#splits)）。
- **递归函数作用于一个变量**，例如 `sum_upto n`：当 `n` 的构造子未知时，定义等式无法匹配，试试归纳法（[第 5.4.1 节](module_05_ZH.html#simp-not-enough)）。
- **`done` 时还剩下子目标。** `done` 自己什么也不证明；补上缺少的步骤。

### 归纳留下了目标 {#induction-stuck}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ⋀a xs. sumacc xs 0 = sum_list xs ⟹ sumacc xs a = a + sum_list xs
```

这里卡在了归纳步骤。比较 `⟹` 左边的归纳假设和右边的结论。归纳假设只涉及 `sumacc xs 0`，结论却需要处理任意 `a` 对应的 `sumacc xs a`（[第 11.1.2 节](module_11_ZH.html#stuck-isabelle)）。[速查表](cheatsheet_ZH.html#induction)列出了常见的解决办法。

- **对错误的变量做了归纳。** 应该对函数拆开的那个参数做归纳（[第 5.5.1 节](module_05_ZH.html#list-induction)）。
- **缺少引理。** 有的表达式无法继续重写，可以找一条适用的引理，必要时先自己证明。用 `simp add:` 传入引理。如果这条规则适合日常化简，也可以标为 `[simp]`（[第 5.5.3 节](module_05_ZH.html#lemmas)、[第 11.3 节](module_11_ZH.html#lemmas)）。
- **初值固定了。** 先把等式两边一起改成 `sumacc xs acc = acc + sum_list xs`。再用 `induction xs arbitrary: acc`，使归纳假设也适用于更新后的累加器。证明后令 `acc` 为 0，就得到原来的结论（[第 11.2 节](module_11_ZH.html#generalise)）。
- **归纳假设太弱。** 如果需要所有更小情形的结论，可以考虑强归纳法（[第 5.6 节](module_05_ZH.html#strong)）。如果每种情形都需要额外的信息，就加强陈述本身（[第 11.2.3 节](module_11_ZH.html#strengthen)）。
- **递归调用跳过或合并了某些情形。** 对用 `fun` 定义的递归函数 `f`，可以用它生成的规则 `f.induct` 做计算归纳，让归纳步骤与递归调用相对应（[第 11.5 节](module_11_ZH.html#computation)）。

### Failed to apply proof method（未能应用证明方法） {#apply-method}

```text
Failed to apply proof method⌂:
goal (1 subgoal):
 1. A ∧ B ⟶ B ∧ A
```

这条 `apply` 命令所用的方法失败了。消息显示的是执行这一步之前的目标。先找出结论的主联结词，再看有哪些可用的假设（[第 7.8.1 节](module_07_ZH.html#errors-apply)）。

- **规则与目标不符。** 使用 `rule` 时，规则的结论必须能与子目标的结论合一。用 `thm` 查看类型和结构。例如，`disjI1` 的结论是析取式，无法直接证明合取式。
- **假设还在目标里面。** 对 `A ∧ B ⟶ B ∧ A`，先用 `apply (rule impI)` 把 `A ∧ B` 引为假设，再用 `apply (erule conjE)` 把它拆成 `A` 和 `B` 两个假设。
- **以为 `assumption` 会拆开公式。** 这个方法尝试把整条假设与结论合一。本例中，先用 `apply (rule conjI)` 拆开 `B ∧ A`，再用两次 `apply assumption`，最后用 `done` 结束证明。
- **数字与 `Suc` 模式不匹配。** `ev_SS` 的结论不能直接匹配 `ev 4`。用 `by (simp add: ev.intros numeral_eq_Suc)` 把数字改写成构造子形式，再应用规则（[第 11.6.1 节](module_11_ZH.html#ev)）。

### 图式变量不能依赖后来才固定的变元 {#unknowns}

```text
Failed to apply proof method⌂:
goal (1 subgoal):
 1. ⋀y x. R x (?y8 y x) ⟹ R (?x4 y) y
```

见证 `?x4 y` 可以依赖 `y`。但 `exI` 引入这个见证时，`exE` 还没有固定 `x`。现在要让 `assumption` 成功，合一时就得把见证换成这个局部的 `x`，这会违反作用域限制。回到本例中处理量词的步骤，先用 `exE`，再用 `exI`（[第 7.6.3 节](module_07_ZH.html#quantifiers-order)）。

如果在 `apply (rule exI)` 后看到 `?n + ?n = 6`，把刚才那一步换成 `apply (rule_tac x = 3 in exI)`，显式指定见证（[第 7.6.4 节](module_07_ZH.html#quantifiers-inst)）。

### Undefined fact（未定义的事实） {#undefined-fact}

```text
Undefined fact: "conjl"⌂
```

当前上下文中找不到这个名字的事实。检查拼写和导入的理论。比较 `conjl`（末尾是小写 l）和 `conjI`（末尾是大写 I）（[第 7.8.2 节](module_07_ZH.html#errors-name)），或比较 `duraton.simps` 与 `duration.simps`（[第 8.4.4 节](module_08_ZH.html#names)）。用 `definition` 定义函数 `f` 后，定义等式默认叫 `f_def`。用 `fun` 定义后，可查 `f.simps`。用 `find_theorems name: duration` 搜索名字里含有 `duration` 的事实（[第 9.6 节](module_09_ZH.html#find)）。

### SAT solver found a countermodel（SAT 求解器找到了一个反模型） {#sat-countermodel}

```text
exception THM 0 raised⌂: SAT solver found a countermodel:
A: true, B: true, C: false
```

本例的命题公式是 `A ⟶ B ⟶ A ∧ B ∧ C`。代入第二行的赋值，两个前提都为真，但合取式为假，因此得到了反例。如果目标涉及算术或其他谓词，还要检查求解器给原子命题分配的真值能否同时实现（[第 2.8 节](module_02_ZH.html#sat)）。

### exception THM：infer_instantiate_types（THM 异常：类型实例化推断失败） {#thm-instantiate}

```text
exception THM 0 raised⌂:
  infer_instantiate_types: type ?'a of variable ?a
  cannot be unified with type 'a of term n
  (⋀x. (⋀y. y < x ⟹ ?P y) ⟹ ?P x) ⟹
  ?P ?a
```

规则 `less_induct` 要求良序。这里推断出的 `'a` 的类型约束不能保证这一点。如果讨论的是自然数，写成 `0 < (n::nat)`。如果使用其他类型，请先检查所用的序是否满足这条归纳规则的要求（[第 11.8 节](module_11_ZH.html#complete)）。

### 规则归纳留下了毫无意义的目标 {#rule-induction-pattern}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. m ⟹ d = Closed
```

在基础情形中，电梯门关闭，电梯静止。目标 `m ⟹ d = Closed` 却还在使用原来的门状态 `d` 和运动标志 `m`。对 `lreach (d, m)` 做归纳时，规则需要的是一个代表整个状态的变元。可把性质写成 `lreach s ⟹ lift_ok s`（[第 13.3 节](module_13_ZH.html#invariants)）。如果起点是 `Done` 这样的常量，可引入变元并保留等式约束，例如 `steps move a s ⟹ a = Done ⟹ s = Done`（[第 11.7.2 节](module_11_ZH.html#constants)）。

### 规则归纳用错了前提 {#rule-induction-premise}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ⋀aa b c.
       ⟦r aa b; steps r b c; steps r a b ⟹ steps r a c; steps r a aa⟧
       ⟹ steps r a c
```

这里 `induction rule: steps.induct` 选中了第一个匹配的前提。这条规则从路径的开头拆出一步。证明传递性时，应对从 `a` 到 `b` 的路径做归纳，再接上从 `b` 到 `c` 的路径。把陈述写成 `steps r a b ⟹ steps r b c ⟹ steps r a c`，或显式地把第一段路径对应的事实传给归纳方法（[第 11.7.1 节](module_11_ZH.html#closure)）。

### 不变式证明的归纳步骤失败 {#invariant-step}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ⟦reach s; e = ToGreen; cars s = Red; ¬ req s; peds s = Walk⟧ ⟹ False
```

这个目标要求推出矛盾。先暂时放下 `reach s`。当车辆信号灯为红灯、行人正在通行且没有待处理请求时，`safe s` 成立，`ToGreen` 也可以执行。但执行后的状态违反了安全性。因此，单凭 `safe` 不能证明任意状态经过一次迁移仍然安全。

还要考虑前提 `reach s`。在原模型中，行人通行时一定有待处理的请求。证明更强的不变式 `peds s = Walk ⟶ cars s = Red ∧ req s`，就能排除上述状态（[第 13.5 节](module_13_ZH.html#strengthen)）。在有缺陷的模型中，请求被过早清除了。可以搜索从 `start` 出发的轨迹，再逐步回放以核实可达性。没搜到轨迹不能证明状态不可达（[第 13.6 节](module_13_ZH.html#traces)）。

## Isar 证明 {#isar}

### proof 处的 Failed to apply initial proof method {#proof-start}

```text
Failed to apply initial proof method:
goal (1 subgoal):
 1. False
```

未指定方法时，`proof` 会尝试应用一条标准规则。如果没有传入事实，遇到 `False` 或数值等式时可能失败。用 `proof -` 开始证明块可保持目标不变，也可以用 `proof (rule r)` 指定合适的规则。目标为 `False` 时，接下来仍需推出矛盾（[第 10.2.6 节](module_10_ZH.html#shape-start)）。

### Failed to refine any pending goal（未能解决任何待证目标） {#refine}

```text
Failed to refine any pending goal
```

`show` 得到的事实离开局部上下文后，必须能解决一个待证目标。检查哪些局部假设会变成这个事实的前提。证明还没写完时，Isabelle/jEdit 就可能给出警告 “Local statement fails to refine any pending goal”（局部陈述未能解决任何待证目标）（[第 10.8 节](module_10_ZH.html#errors)）。

- **断言与目标不符。** 把陈述与 `?thesis` 或 `?case` 比较。临时把 `show` 换成 `have`，可以单独检查局部证明。即使 `have` 成功，原来的目标也还没有解决。
- **情形之间少了 `next`：** 第一个情形的假设在第二个情形中仍然有效（[第 10.5.2 节](module_10_ZH.html#cases-datatype)）。
- **`assume` 的内容不是目标的前提**（[第 10.2.1 节](module_10_ZH.html#shape-blocks)）。

### Illegal application of proof command in "prove" mode（在“prove”模式下非法使用证明命令） {#illegal-prove}

```text
Illegal application of proof command in "prove" mode
```

某个断言（`have`、`show`、`lemma`）没有证明，所以下一个命令来得太早了。给这个断言一个证明：`by …` 或 `proof … qed`（[第 10.8 节](module_10_ZH.html#errors)）。如果这条消息出现在 `end` 处，说明理论中最后一个证明没有完成（[第 7.8.4 节](module_07_ZH.html#errors-forget)）。

### Undefined case（未定义的情形） {#undefined-case}

```text
Undefined case: "Empty"⌂
```

情形名取决于所用的规则。在这些例子中，列表用 `Nil` 和 `Cons`，自然数用 `0` 和 `Suc`，`less_induct` 用 `less`。规则归纳可以用规则名，计算归纳常用数字编号。查看 `print_cases` 的输出或 Isabelle/jEdit 给出的证明大纲。本例中，空列表的情形应写成 `case Nil`（[第 10.6.2 节](module_10_ZH.html#induction-names)）。

### 在归纳中写了 show ?thesis {#thesis-in-induction}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. mysum (xs @ ys) = mysum xs + mysum ys
```

本例中，`?thesis` 仍然指针对任意列表的原陈述。写完 `case Nil` 后，需要证明的是空列表的情形。在每个命名的归纳情形中，用 `show ?case` 指明当前情形的目标（[第 10.6.2 节](module_10_ZH.html#induction-names)）。

### 没有传递事实 {#not-passed}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. hi < x ⟶ ¬ x < lo ⟶ lo ≤ hi
```

证明方法可以使用子目标的前提、上下文中配置的规则，以及用 `then`、`from`、`with` 或 `using` 传入的事实。它们不会自动用上所有局部事实。本例中，用 `using assms by simp` 传入假设 `lo ≤ hi`（[第 10.3.3 节](module_10_ZH.html#facts-visible)）。如果剩下的目标正好是归纳假设，试试 `show ?case using Cons.IH by simp`。紧接着 `Cons` 情形的命令写 `then show ?case by simp`，就会传入当前情形的事实（[第 10.6.2 节](module_10_ZH.html#induction-names)）。

### 归纳假设对不上 {#ih-not-fit}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. sumacc xs (acc + x) = acc + x + sum_list xs
```

这一步需要关于另一个值（这里是 `acc + x`）的归纳假设，但归纳假设只涉及断言中固定的 `acc`，所以 `rule Cons.IH` 对不上。推广这个变量：`induction xs arbitrary: acc`（[第 11.2.2 节](module_11_ZH.html#arbitrary)）。模块 14 的编译器证明出于同样的原因需要 `arbitrary: stk`（[第 14.5.4 节](module_14_ZH.html#isar)）。

### 计算链证明了更强的结论 {#calc-strict}

```text
Failed to apply initial proof method:
using this:
  x < z
goal (1 subgoal):
 1. x ≤ z
```

这里 `finally` 给出 `x < z`。单个点 `.` 尝试直接用事实解决目标，不能把 `x < z` 弱化为 `x ≤ z`。保留原目标时，写成 `finally show "x ≤ z" by simp`。如果想用 `.` 结束证明，待证目标本身也得与更强的断言相匹配（[第 10.4.2 节](module_10_ZH.html#calc-ineq)）。

### Vacuous calculation result（空洞的计算结果） {#vacuous}

```text
Vacuous calculation result: (⋀x y. x ≤ y ⟹ a ≤ a) ⟹ b ≤ a
derived as projection (1) from:
    b ≤ a
    c ≤ a
```

Isabelle 把 `a ≥ b` 读作 `b ≤ a`，所以省略号 `…` 代表 `a`。下一行的 `… ≥ c` 就成了 `c ≤ a`。两条事实都以 `a` 结尾，无法用传递性把它们接起来。先写 `c ≤ b`，再写 `… ≤ a`，最后推出 `c ≤ a`（[第 10.4.2 节](module_10_ZH.html#calc-ineq)）。

### obtain 无法证明 {#obtain}

```text
Failed to apply initial proof method⌂:
goal (1 subgoal):
 1. (⋀a. admin a ⟹ thesis) ⟹ thesis
```

要引入满足 `admin a` 的 `a`，用假设 `∃u. admin u`。若这个事实叫 `ex`，写成 `obtain a where "admin a" using ex by blast`。若上一行刚引入了这个假设，可写成 `then obtain a where "admin a" by blast`。这样就传入了证明上述目标所需的存在性事实（[第 10.3.4 节](module_10_ZH.html#facts-obtain)）。

### 情形遮住了同名的规则 {#case-hides-rule}

```text
Failed to finish proof⌂:
goal (1 subgoal):
 1. ev (Suc (Suc (k + n)))
```

在 `case ev_SS` 之内，名字 `ev_SS` 指的是这个情形的事实，而不是那条规则。使用规则的全名 `ev.ev_SS`（[第 11.6.2 节](module_11_ZH.html#rule-induction)）。

## 自动工具 {#tools}

### Quickcheck found a counterexample（Quickcheck 找到了一个反例） {#quickcheck-found}

```text
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found a counterexample:
  n = 1
Evaluated terms:
  double n = 2
  n * n = 1
```

把 `n = 1` 代入 `double n = n * n`，等式两边分别是 `2` 和 `1`。请修正陈述，或用 `oops` 放弃这条断言。默认设置下，Auto Quickcheck 找到反例时，可以在新引理旁标出蓝色的 **i**（[第 1.7.5 节](module_01_ZH.html#first-refute)、[第 9.7.1 节](module_09_ZH.html#quickcheck)）。在含有类型变量的例子中，`a₁` 和 `a₂` 这样的标签表示该类型的不同测试值。

### Quickcheck found no counterexample（Quickcheck 没有找到反例） {#quickcheck-none}

```text
Testing conjecture with Quickcheck-exhaustive...

Quickcheck found no counterexample.
```

Quickcheck 在测试范围内没有找到反例。把大小上限设为 5，并不能保证测遍所有长度为 5 的列表（[第 9.7.1 节](module_09_ZH.html#quickcheck)）。在有缺陷的过街模型中，把 `safe (run_early es start)` 里的 `es` 换成 `[e1, e2, e3, e4, e5]`。这样 Quickcheck 只需选择各个事件，就能找到长度为 5 的反例轨迹（[第 13.6 节](module_13_ZH.html#traces)）。如果测试涉及函数的断言时出现 “Quickcheck ran out of time”（Quickcheck 超时），试试 `quickcheck [size = 3]`。缩小搜索范围可能漏掉更多情形。超时和没有找到反例都不能证明断言成立（[第 14.4.3 节](module_14_ZH.html#testing)）。

### Nitpick found a counterexample（Nitpick 找到了一个反例） {#nitpick-found}

```text
Nitpicking formula...

Nitpick found a counterexample:
  Free variables:
    A = True
    B = True
    C = False
```

这里的三个布尔值使断言为假（[第 2.4 节](module_02_ZH.html#classify)）。输出中的 `card 'a = 2` 表示搜索时为 `'a` 选取了含有两个元素的论域。**Skolem constant**（斯科伦常量）可显示搜索反例时为量化变元找到的见证（[第 3.4 节](module_03_ZH.html#validity)）。

留意 “potentially spurious”（可能是伪反例）这一警告。有限近似下找到的例子未必能反驳原公式。请对照定义核实给出的值（[第 9.7.2 节](module_09_ZH.html#nitpick)）。选项 `[card 'a = 2]` 针对特定类型，`[card = 6]` 则设置默认搜索范围。过街模型的状态记录仍然有 12 种可能的取值。两个选项都不能保证每次运行得到同一个反例（[第 13.6 节](module_13_ZH.html#traces)、[Nitpick 手册第 5.2 节](https://isabelle.in.tum.de/doc/nitpick.pdf)）。

### Nitpick found no counterexample（Nitpick 没有找到反例） {#nitpick-none}

```text
Nitpicking formula...

Nitpick found no counterexample
```

Nitpick 在已搜索的有限范围内没有找到反例。扩大搜索范围后可能会找到，也有些无效公式只有无限反模型。例如，从有限集合到自身的每个单射都是满射，而自然数类型 `nat` 上的 `Suc` 是单射，值域却不含 0。要确认公式有效，仍需给出证明（[第 3.4 节](module_03_ZH.html#validity)、[第 3.9 节](module_03_ZH.html#decidability)）。

### Hint: Maybe you forgot a type constraint?（提示：也许你忘了加类型约束？） {#type-constraint}

```text
Hint: Maybe you forgot a type constraint?
```

在 `A - (B - C) = A - B - C` 中，`-` 是重载的运算符，反例可能针对别的类型。若要讨论集合，给 `C` 加上类型标注 `(C :: 'a set)`，再测试一次。即使限定为集合，这个等式也不成立。取 `A`、`B`、`C` 都为 `{0}`，左边是 `{0}`，右边是 `{}`（[第 4.1.4 节](module_04_ZH.html#sets-isabelle)）。

### 读懂 Sledgehammer 的回答 {#sledgehammer}

```text
Sledgehammering...

metis found a proof...

metis: Try this: by (metis mult_le_mono mult_le_mono1) (82 ms)
```

证明器用 “found a proof...” 表示找到了候选证明。请找 “Try this:”（试试这个）后面的证明命令。这里的 `82 ms` 是本次检查这条建议所用的时间，每次可能不同。“Duplicate proof”（重复证明）表示这条建议之前已经出现过，“Done”（完成）表示搜索结束。选一条简短的建议替换 `sledgehammer` 这一行，再确认 Isabelle 在你的理论中接受这段证明（[第 9.8 节](module_09_ZH.html#sledgehammer)、[Sledgehammer 手册](https://isabelle.in.tum.de/doc/sledgehammer.pdf)）。

- **没有证明器找到证明。** 目标可能是错的（试试 `quickcheck` 和 `nitpick`），可能需要归纳，或者需要一条库里没有的引理。也可以给证明器更多时间：`sledgehammer [timeout = 120]`。
- **建议的 `metis` 调用失败，或者运行很长时间。** 换一个建议试试。

### Tracing paused（跟踪已暂停） {#tracing-paused}

```text
Tracing paused. Stop, or continue with next 100, 1000, 10000 messages?
```

意思是：跟踪已暂停；要停止，还是继续显示接下来的 100、1000 或 10000 条消息？Isabelle/jEdit 默认在为一条命令显示 1000 条跟踪消息后暂停。如果一个很小的目标就出现了这种情况，就要怀疑有循环的规则。用完之后，删掉 `using [[simp_trace]]`（[第 9.3.5 节](module_09_ZH.html#tracing)）。

### 化简器停不下来 {#simp-loops}

两条化简规则可能互相抵消。单个假设也可能导致循环。用 `∀x. f x = g (f (g x))` 重写 `f a`，得到 `g (f (g a))`，其中的子项 `f (g a)` 又能匹配同一条规则。试用 `simp del: name` 在本次调用中去掉一条有名字的规则，或用 `simp flip: name` 把它反过来用（[第 9.3.4 节](module_09_ZH.html#loops)）。用 `simp (no_asm)` 检查循环是否由假设引起（[第 9.3.2 节](module_09_ZH.html#assumptions)）。

### 新引理旁边的蓝色 i {#auto-tools}

```text
Auto solve_direct: the current goal can be solved directly with List.rev_rev_ident: rev (rev ?xs) = ?xs
```

蓝色 **i** 标记的是提示信息，具体含义要看消息内容。在默认设置下，Auto solve_direct 可以指出已有的事实，本例中就是 `List.rev_rev_ident`。可以直接使用它。也可能看到 “Auto Quickcheck found a counterexample:”（自动 Quickcheck 找到了反例）。此时请先核实反例中的取值，再考虑如何证明（[第 1.7.3 节](module_01_ZH.html#first-prove)、[第 1.7.5 节](module_01_ZH.html#first-refute)）。

## 安装与编辑器 {#install}

### Windows protected your PC（Windows 已保护你的电脑） {#windows-protected}

Windows 可能会对没有开发者签名的 Isabelle2026 安装程序发出警告。确认 `Isabelle2026.exe` 来自[官方发布页](https://isabelle.in.tum.de/website-Isabelle2026/installation.html)。点击 **More info**（更多信息）查看警告详情。只有当警告的原因是应用无法识别，且你已核实来源和文件完整性时，才考虑使用界面提供的 **Run anyway**（仍要运行）。如果 Windows 检测到威胁，或受管理的设备阻止了安装，请停止操作并联系管理员（[第 1.5 节](module_01_ZH.html#install)）。

### macOS：没有 Open Anyway 按钮 {#macos-open-anyway}

如果尝试打开 `Isabelle2026.app` 时提示开发者身份无法验证，先关闭提示框，再到 **System Settings → Privacy & Security**（系统设置 → 隐私与安全性）中查看。只有在核实了下载文件且信任其来源时，才考虑使用 **Open Anyway**（仍要打开）。如果 macOS 提示文件已损坏或含有恶意软件，请停止操作。参见 [Apple 的说明](https://support.apple.com/en-us/102445)和[第 1.5 节](module_01_ZH.html#install)。

### Linux：Isabelle/jEdit 无法启动 {#linux-desktop}

Isabelle/jEdit 需要支持 Java 图形界面的桌面环境。在桌面会话中进入解压所得的 `Isabelle2026` 文件夹的上级目录，运行 `Isabelle2026/Isabelle2026`。使用命令行工具时则运行 `Isabelle2026/bin/isabelle`（[第 1.5 节](module_01_ZH.html#install)）。

### Isabelle 非常慢，或者内存不足 {#memory}

关闭其他占用大量内存的程序。[Isabelle 官网](https://isabelle.in.tum.de/)建议小型实验使用 4 GB 内存和 2 个处理器核心，中等规模的应用使用 8 GB 内存和 4 个核心（[第 1.5 节](module_01_ZH.html#install)）。如果只有某条命令一直没有结束，也要检查是否有[导致循环的化简规则](#simp-loops)。

### Windows 上的证明器无法运行 {#windows-defender}

Microsoft Defender 可能阻止 Sledgehammer 或 `smt` 使用的外部证明器。对照 [Windows Security → Protection history](https://support.microsoft.com/en-us/windows/security/windows-security/protection-history-in-the-windows-security-app)（Windows 安全中心 → 保护历史记录）中的条目，核对出错信息和文件路径。保持防护开启。如果有文件被拦截，先核实安装来源，并在考虑添加任何例外之前咨询管理员（[第 1.5 节](module_01_ZH.html#install)、[第 9.8 节](module_09_ZH.html#sledgehammer)）。

### 什么都还没有检查 {#prover-ready}

默认设置下，Isabelle/jEdit 启动时会加载 HOL 会话。请等 **Theories**（理论）面板显示 **Prover: ready**（证明器就绪）。如果命令仍未开始检查，确认已勾选 **Continuous checking**（持续检查），并查看理论文件头部是否有错（[第 1.5 节](module_01_ZH.html#install)）。如果导入的理论不在当前会话映像中，例如本课程默认环境下的 `"HOL-Library.Multiset"`，还要等一段时间。可以在面板中查看进度（[第 12.2.1 节](module_12_ZH.html#isort-program)）。

### 看不到证明状态 {#proof-state}

在默认布局的窗口底部打开 **Output** 面板，勾选 **Proof state**。把光标放在还有待证目标的证明命令上。如果内容没有刷新，查看 **Auto update**（自动更新）是否已勾选，或点击 **Update**（更新）（[第 1.6 节](module_01_ZH.html#tour)、[第 5.4.3 节](module_05_ZH.html#by-induction)）。也可以单独打开 **State**（状态）面板，同时查看目标和 **Output** 中的消息（[Isabelle/jEdit 手册第 3.3 节](https://isabelle.in.tum.de/doc/jedit.pdf)）。

### 符号不被接受 {#symbol}

要输入 HOL 的等价符号 `⟷`，请键入 `<-->`。较短的 `<->` 也可能补全为 `↔`，这里不能用它表示 HOL 等价。默认设置下，按 <kbd>Tab</kbd> 接受补全，按 <kbd>Return</kbd>（回车）不会选中候选项。参见[符号速查表](cheatsheet_ZH.html#symbols)。

### 生成的代码在哪里？ {#theory-exports}

```text
See theory exports
```

本例中的 `export_code` 命令把生成的文件保存为理论导出。点击 Isabelle/jEdit 消息中的 **theory exports**（理论导出）链接，**File Browser**（文件浏览器）就会打开一个名称以 `isabelle-export:` 开头的虚拟文件夹。在交通灯示例中，到 `export1` 下找 `Traffic.hs`（[第 8.8 节](module_08_ZH.html#codegen)、[第 12.7 节](module_12_ZH.html#export)）。
