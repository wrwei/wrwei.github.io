---
template: formal-methods-zh.html
---

# Isabelle 模型验证速查表

[用 Isabelle 学形式化方法](../../index_ZH.html) · [项目指南](index.md) · [练习](exercises.md) · [下载示例](../../../isabelle/examples/isabelle-tutorial.zip) · [English](../reference.md){ hreflang=en }

在 Isabelle/jEdit 中阅读或编辑理论文件时，可以随时查阅本页。[项目指南](index.md)介绍 `Isabelle_Tutorial.thy` 中的盖子模型。[练习解答](exercises.md)写在 `Exercise_Answers.thy` 中。它导入教程理论，沿用其中的定义。

## 文件与命令 { #files-and-commands }

| 项目 | 作用 |
|---|---|
| `Name.thy` | 理论文件，文件头写 `theory Name`。把声明放在 `begin` 和 `end` 之间 |
| `imports Main` | 导入盖子模型使用的标准 HOL 理论 |
| `ROOT` | 列出会话及其要检查的理论 |
| `definition` | 用一条定义等式引入常量或函数 |
| `fun` | 用等式定义函数。Isabelle 会自动[检查模式并尝试证明函数会终止](https://isabelle.in.tum.de/library/Doc/Functions/Functions.html) |
| `datatype` | 通过构造子定义类型 |
| `record` | 定义记录类型，并为各个字段命名 |
| `lemma`、`theorem` | 陈述命题并开始证明 |
| `value "angle_ok 60"` | 对可执行的表达式求值。这里的结果是 `True` |
| `thm angle_ok_def` | 显示 `angle_ok` 的定义等式 |
| `term "angle_ok"` | 查看一个项及其推断出的类型，这里是 `int ⇒ bool` |

可以沿用[模块 1 中安装的 Isabelle2026](../../module_01_ZH.html#install)。解压示例文件，在包含 `ROOT` 的目录中打开 Bash 终端。把 `/path/to/isabelle` 换成安装目录中 `bin/isabelle` 脚本的实际路径。如果路径含有空格，请用引号括起来。下面的命令会检查 `Isabelle_Web_Tutorial` 会话中两个理论文件已保存的内容。

```bash
/path/to/isabelle build -D .
```

要在 Isabelle/jEdit 中打开第一个理论文件，请在同一目录中运行以下命令。

```bash
/path/to/isabelle jedit Isabelle_Tutorial.thy
```

也可以启动 Isabelle 应用程序，直接打开文件。上面的 shell 命令在终端里运行。要试用表格最后三行的命令，请在理论文件的副本中操作。把命令放在 `angle_ok` 的定义之后、最后一个 `end` 之前。将光标移到相应命令上，就能在 [Output（输出）面板](../../module_01_ZH.html#tour)中看到结果。

## 类型与逻辑记号 { #types-and-logical-notation }

| 记号 | 含义 |
|---|---|
| `bool` | 两个真值 `True` 和 `False` |
| `nat` | 自然数，包括零 |
| `int` | 数学上的整数。模型用整数表示角度，单位为度 |
| `real` | 数学上的实数。[`Main`](https://isabelle.in.tum.de/library/HOL/HOL/Main.html) 不包含实数类型。需要实数的理论可以用 [`imports Complex_Main`](https://isabelle.in.tum.de/library/HOL/HOL/Complex_Main.html) |
| `'a list` | 元素类型为 `'a` 的列表 |
| `'a set` | 元素类型为 `'a` 的集合 |
| `'a ⇒ 'b` | 从 `'a` 到 `'b` 的函数 |
| `x :: int` | 为 `x` 标明类型 |
| `P ∧ Q`、`P ∨ Q`、`¬ P` | 合取、析取和否定 |
| `P ⟶ Q` | HOL 公式内部的蕴涵 |
| `P ⟹ Q` | Isabelle 规则中的蕴涵。给定前提 `P`，证明结论 `Q` |
| `P ⟷ Q` | 逻辑等价。左右两边互相蕴涵 |
| `∀x. P x`、`∃x. P x` | 前者表示 `P x` 对每个 `x` 都成立。后者表示它对至少一个 `x` 成立 |
| `x ∈ A` | `x` 属于集合 `A` |
| `[]`、`x # xs`、`xs @ ys` | 空列表、在表头添加一个元素、拼接两个列表 |
| `s⦇lid_angle := target⦈` | 返回更新了角度的记录。其他字段的值和原记录 `s` 都保持不变 |

下载的源文件使用符号的转义写法。例如，Isabelle/jEdit 会把 `\<le>` 显示为 `≤`。命令需要用到 Isabelle 的内层语法时，用双引号把复合表达式或类型括起来。如果一个数的类型有歧义，可以用 `(0 :: int)` 这样的类型注解消除歧义。

**函数应用向左结合，类型箭头向右结合。** 也就是说，`f x y` 表示 `(f x) y`，`f :: 'a ⇒ 'b ⇒ 'c` 表示 `f :: 'a ⇒ ('b ⇒ 'c)`。当 `x :: 'a` 且 `y :: 'b` 时，中间结果 `f x` 的类型是 `'b ⇒ 'c`，最终结果的类型是 `'c`。模型中 `may_open demo_lid` 的类型是 `int ⇒ bool`，所以 `may_open demo_lid 60` 是一个布尔值。

## 证明术语 { #proof-vocabulary }

| 命令 | 作用 |
|---|---|
| `assumes a: "P"` | 引入一个前提，命名为 `a` |
| `shows "Q"` | 陈述引理的结论 |
| `using a` | 把事实 `a` 交给接下来的证明方法 |
| `unfolding angle_ok_def` | 展开 `angle_ok` 的定义 |
| `have h: "P"` | 提出中间命题。证明后即可用 `h` 引用它 |
| `from h show "Q"` | 提出一个用来解决待证目标的命题，并为它的证明提供事实 `h` |
| `show ?thesis` | 指明当前结论就是接下来要证明的命题 |
| `proof -` … `qed` | 开始结构化证明，保持初始目标不变，最后结束证明 |
| `by simp` | 若化简能解决目标，就用它完成证明 |

在使用 `assumes` 的引理中，可以用 `assms` 引用所列的全部假设。在 `admitted_target_is_in_range` 的[结构化证明](index.md#read-a-structured-proof)中，前提还有一个名字 `guard`。证明先推出 `angle_ok target`，再展开角度检查的定义，得到角度的上下界。

带有假设的定理也能得到完整证明。只要前提成立，结论就成立。例如，`opening_preserves_invariant` 的前提是 `may_open s target`。更新函数 `set_lid_angle` 本身不会检查这个守卫。用 `sorry` 代替证明会让 Isabelle 在没有证明的情况下接受命题。两个示例理论都没有使用它。

## 证明方法 { #proof-methods }

| 方法或工具 | 用法 |
|---|---|
| `simp` | 重写并化简第一个子目标 |
| `by (simp add: angle_ok_def)` | 在本次化简中加入指定的定义等式 |
| `simp_all` | 化简所有子目标 |
| `auto` | 结合化简和逻辑推理 |
| `by (cases result) simp_all` | 按 `check_result` 的构造子分成三种情况，逐一化简 |
| `by (induction xs) auto` | 用列表归纳法证明 `step_count_append`。本例中的基础情形和归纳步骤都能自动证明 |
| `linarith` | 结合线性等式和不等式进行推理。对 `nat` 和 `int`，有些成立的命题它也可能证不出来 |
| `sledgehammer` | 有待证目标时，单独运行这条搜索命令，查找相关事实并获取证明建议 |

在[数据类型示例](index.md#use-datatypes-and-induction)中，`fun` 会生成一组等式 `permitted.simps`。运行 `thm permitted.simps` 即可查看。这些等式已经是化简规则。对于用普通的 `definition` 引入的 `angle_ok`，需要时要明确提供定义等式。

在[练习 8](exercises.md#exercise-8-practise-induction) 中，证明 `step_count_reverse` 时，归纳步骤会出现 `rev xs @ [x]`。证明命令 `by (induction xs) (simp_all add: step_count_append)` 把之前的引理交给化简器，让它能分别计算列表两部分的元素个数。

证明方法失败时，先检查命题、前提和可用事实。仅凭一次失败，无法断定命题为假。如果 [Sledgehammer](../../module_09_ZH.html#sledgehammer) 给出证明建议，用建议的证明替换搜索命令，确认 Isabelle 接受这段证明，并且目标已解决。更多示例见 [Programming and Proving in Isabelle/HOL](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/prog-prove.pdf)。

## 常见问题 { #common-problems }

| 现象 | 检查方法 |
|---|---|
| [理论名与文件名不匹配](../../troubleshooting_ZH.html#bad-theory-name) | 核对 `theory Name` 和 `Name.thy`，大小写也要一致 |
| 找不到常量或类型 | 先看最早报错的位置，再检查拼写、导入和声明顺序 |
| [类型合一失败](../../troubleshooting_ZH.html#type-clash) | 用 `term` 查看推断出的类型。检查数值类型和函数实参的顺序 |
| 定义没有展开 | 把 `definition` 生成的定义等式用于本次化简，例如 `by (simp add: angle_ok_def)` |
| [还有目标未解决](../../troubleshooting_ZH.html#finish-proof) | 逐一查看子目标。如果需要某个[局部事实](../../troubleshooting_ZH.html#not-passed)，用 `using` 明确传入 |
| 算术结果出乎意料 | `(0 :: nat) - 10` 的结果是 `0`，而 `(0 :: int) - 10` 的结果是 `-10`。盖子模型需要区分这两个角度 |
| 某个例子不满足待证性质 | 检查它是否满足前提。[跳过守卫检查](exercises.md#exercise-5-find-a-missing-guard-condition)，直接把角度更新到 `120` 会破坏不变式，而 `may_open demo_lid 120` 为假，因此保持不变式的定理不适用于这个例子 |
| `value` 求值成功，引理却证不出来 | 求值只能算出给定表达式的结果。一般性的引理必须涵盖所有满足前提的输入 |

遇到具体的报错，请查阅[问题排查](../../troubleshooting_ZH.html)。[Isar 手册](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/isar-ref.pdf)详细介绍了各条命令。[原始证明检查记录](../../../isabelle/examples/proof-status.json)记载了 Isabelle2025-2 对两个理论的构建结果，其中包括[练习解答](exercises.md)。两份理论文件中的引理和定理合计 19 条，没有跳过任何证明。
