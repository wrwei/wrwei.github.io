---
template: formal-methods-zh.html
---

# Isabelle 模型验证

[用 Isabelle 学形式化方法](../../index_ZH.html) · [练习](exercises.md) · [速查表](reference.md) · [下载全部示例](../../../isabelle/examples/isabelle-tutorial.zip) · [English](../index.md){ hreflang=en }

控制器在什么条件下可以把盖子的角度设为 60°？对于每一次允许的更新，我们能证明什么？本项目用 Isabelle/HOL 定义角度限制，规定控制器何时可以执行操作，再证明每次获准更新后角度都在允许范围内。最后，我们将检查两种模型表示之间的转换能否保持角度约束。

这里用到[模块 13](../../module_13_ZH.html#invariants)中的带守卫操作和不变式。证明转换保持性质时，我们沿用[模块 14](../../module_14_ZH.html#proof)证明编译器正确性的思路。

掌握基本编程知识即可开始，无需定理证明器的使用经验。逻辑记号可以边学边查。初次学习时请按顺序阅读各节，复习时可用[速查表](reference.md)查阅记号和证明方法。

## 启动 Isabelle 并打开理论文件 { #start-isabelle-and-open-a-theory }

可以直接使用[模块 1](../../module_01_ZH.html#install)中安装的 **Isabelle2026**。这两个理论文件在 **Isabelle2025-2** 中也能原样通过检查。[旧版安装说明](https://isabelle.in.tum.de/website-Isabelle2025-2/installation.html)和[原始证明检查记录](../../../isabelle/examples/proof-status.json)均对应这个旧版本。

1. 下载并解压 [示例压缩包](../../../isabelle/examples/isabelle-tutorial.zip)。
2. 在 Isabelle/jEdit 中打开 `Isabelle_Tutorial.thy`。
3. 打开 **Output**（输出）面板并勾选 **Proof state**（证明状态）。面板位置见[编辑器导览](../../module_01_ZH.html#tour)。
4. 将光标放在 `value` 命令上查看求值结果，再移到 `lemma` 语句上查看待证目标。

压缩包还包含练习解答 `Exercise_Answers.thy` 和 `ROOT` 文件。后者定义了一个会话，方便[一次检查两个理论文件](#check-the-complete-example-session)。现在只需在 Isabelle/jEdit 中打开 `Isabelle_Tutorial.thy`，证明器就会在编辑时逐条检查命令。

Isabelle 用**理论**（theory）组织定义和证明。`.thy` 文件的开头给出理论名称及其导入的理论。各项声明写在 `begin` 与 `end` 之间。

```isabelle
theory Isabelle_Tutorial
  imports Main
begin

(* Definitions and proofs belong here. *)

end
```

理论名决定了文件名 `Isabelle_Tutorial.thy`。`Main` 提供本项目所需的 HOL 基础。下载的文件已包含下文的示例，可以按名称查找。要做新实验，请在文件副本中最后一个 `end` 之前添加命令。

若出现多处错误，先排查最早出错的命令。一旦定义未通过检查，后面每处引用都可能报错。[Isabelle2025-2 入门手册](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/prog-prove.pdf)介绍了理论文件的结构和证明状态。

## 定义性质并求值 { #define-a-property-and-evaluate-examples }

**谓词**是返回真值的函数。第一个谓词用于判断整数角度是否在 0° 到 90° 之间，两个端点都包含在内。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
definition angle_ok :: "int ⇒ bool" where
  "angle_ok a ⟷ 0 ≤ a ∧ a ≤ 90"

value "angle_ok 60"
value "angle_ok 120"
value "angle_ok (-10)"
```
`int ⇒ bool` 表示从整数到真值的函数类型。`angle_ok a` 把 `a` 作为参数传给函数。`⟷` 右边的公式给出了结果为真的充要条件。我们约定这些整数表示角度，单位为度。仅靠类型 `int` 无法强制执行这一约定。

三条 `value` 命令依次得到 `True`、`False` 和 `False`。60° 在允许范围内，120° 超过上限，−10° 低于下限。这些计算只涉及三个输入。定理则可以覆盖所有满足前提的输入。

| 记号 | 含义 |
|---|---|
| `x :: int` | `x` 具有整数类型 |
| `int ⇒ bool` | 从整数到布尔值的函数 |
| `f x` | 将 `f` 应用于 `x` |
| `P ∧ Q`，`P ∨ Q`，`¬ P` | 合取、析取、否定 |
| `P ⟷ Q` | `P` 成立当且仅当 `Q` 成立 |
| `P ⟹ Q` | 由假设 `P` 得出结论 `Q` |
| `∀x. P x`，`∃x. P x` | 前者表示对每个 `x`，`P x` 都成立。后者表示至少有一个 `x` 使 `P x` 成立。 |

自然数类型 `nat` 包含零。对 `nat` 做减法，结果最低为零。如果用这种类型表示从 0° 减去 10°，`(0 :: nat) - 10` 会得到 `0`，从而掩盖了角度越界的问题。用 `int` 做同样的减法则得到 `-10`，角度谓词就能将它排除。

若用 `real` 建模，可导入 `Complex_Main`。`real` 表示数学上的实数，与机器浮点数有别。[仅导入 `Main` 无法使用这个类型](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/library/HOL/HOL/Main.html)。

下载的 `.thy` 文件用转义序列保存符号。例如，Isabelle/jEdit 会把 `\<le>` 显示为 `≤`。

## 证明所有允许的角度都满足该性质 { #prove-a-statement-for-every-admitted-angle }

`lemma` 命令提出一个待证命题。下面的结论可直接从定义推出。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma angle_guard_sound:
  assumes "angle_ok a"
  shows "0 ≤ a ∧ a ≤ 90"
  using assms
  unfolding angle_ok_def
  by simp
```
这里的 `a` 是任意整数。只要它满足前提，就能推出结论。

- `assumes` 引入前提。
- `shows` 给出待证结论。
- `using assms` 让后续证明步骤可以使用上述前提。
- `unfolding angle_ok_def` 按定义展开谓词。
- `by simp` 通过化简完成证明。

定义 `angle_ok` 时，Isabelle 会生成名为 `angle_ok_def` 的定理。用它展开前提后，得到的合取式恰好就是待证结论，所以化简即可完成证明。

文件中还证明了一个特例。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma sixty_is_allowed:
  "angle_ok 60"
  by (simp add: angle_ok_def)
```
这里 `simp` 用 `angle_ok_def` 把目标化为两个数值比较。证明说明 60° 满足所选的界限。这些界限是否适合实际的盖子，需要建模者另行判断。试做[练习 1](exercises.md#exercise-1-change-the-angle-limit)，把上限改为 60°，预测 90° 时的结果。

## 定义状态与操作契约 { #define-state-and-an-operation-contract }

**记录**（record）用有名称和类型的字段组织相关数据。这里的三个字段分别表示盖子的角度、盖子是否锁住以及容器是否有支撑。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
record lid_state =
  lid_angle :: int
  lid_latched :: bool
  lid_supported :: bool

definition lid_invariant :: "lid_state ⇒ bool" where
  "lid_invariant s ⟷ angle_ok (lid_angle s)"

definition may_open :: "lid_state ⇒ int ⇒ bool" where
  "may_open s target ⟷
    lid_invariant s ∧ ¬ lid_latched s ∧
    lid_supported s ∧ angle_ok target"

definition set_lid_angle :: "lid_state ⇒ int ⇒ lid_state" where
  "set_lid_angle s target = s⦇lid_angle := target⦈"
```
**不变式**是我们要求每个可达状态都满足的性质。这里的 `lid_invariant s` 只要求状态 `s` 中的角度在允许范围内。**守卫条件** `may_open s target` 决定何时可以执行操作。它要求操作前的状态满足不变式、盖子未锁住、容器有支撑，并且目标角度在允许范围内。

`set_lid_angle s target` 返回一个记录，其中 `lid_angle` 取值为 `target`。更新表达式 `s⦇lid_angle := target⦈` 保留其他字段的值。即使守卫条件为假，更新函数也有定义。因此，实现这一契约的程序必须先检查守卫条件，再执行更新。

虽然函数名是 `may_open`，但只要初始条件满足，守卫就允许选取范围内的任何目标角度。从 60° 调到 30° 或仍设为 60° 都可以。后一种情况下，返回的记录与原记录相等。若要求角度严格增大，还须加入条件 `lid_angle s < target`。

现在可以准确陈述守卫条件对更新结果的保证。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma opening_preserves_invariant:
  assumes "may_open s target"
  shows "lid_invariant (set_lid_angle s target)"
  using assms
  by (auto simp: may_open_def lid_invariant_def set_lid_angle_def)
```
从结论往回推。展开 `lid_invariant` 得到 `angle_ok (lid_angle (set_lid_angle s target))`。读出刚刚赋值的角度字段，目标就化为 `angle_ok target`，即守卫条件中的最后一项。仅凭这一项就能证明新角度在允许范围内。是否允许执行操作，还取决于其余各项。试着[提取锁扣条件](exercises.md#exercise-2-extract-a-guard-condition)，再[加入静止条件](exercises.md#exercise-3-require-a-stationary-object)。

这条定理只涉及一次瞬时更新。要断言实际盖子在整个运动过程中都满足角度限制，还需要确认模型对应的是哪个实物，描述运动轨迹，并证明控制器能使盖子沿该轨迹运动。

### 试用守卫条件 { #explore-a-concrete-guard }

先看默认输入。下载的理论文件把这个初始状态命名为 `demo_lid`。此时角度为 0°，盖子未锁住，容器有支撑。目标为 60° 时守卫条件成立，这就给出了一个确实满足定理前提的例子。

<link rel="stylesheet" href="../assets/guard.css">
<div class="isabelle-explorer" data-isabelle-explorer lang="zh-CN">
  <p class="isabelle-explorer-intro"><strong>角度范围为 0° 至 90°。</strong> 这个浏览器演示计算守卫条件在具体输入下的结果。可下载的理论文件中包含由 Isabelle 检查的一般定理。</p>
  <form data-guard-form hidden>
    <div class="isabelle-inputs">
      <label>当前角度（度） <input name="current" type="number" min="-180" max="180" step="1" value="0" required></label>
      <label>目标角度（度） <input name="target" type="number" min="-180" max="180" step="1" value="60" required></label>
    </div>
    <div class="isabelle-flags">
      <label><input name="latched" type="checkbox"> 盖子已锁住</label>
      <label><input name="supported" type="checkbox" checked> 容器有支撑</label>
    </div>
    <div class="isabelle-actions"><button type="submit">提交请求</button><button type="button" data-guard-reset>重置示例</button></div>
  </form>
  <div class="isabelle-result" aria-live="polite" aria-atomic="true">
    <p data-guard-summary>在 Isabelle 中试试下面的命令。盖子初始角度为 0°，未锁住且有支撑，因此目标为 60° 时守卫为 True。启用 JavaScript 可尝试其他输入。</p>
    <ul data-guard-checks></ul>
    <p data-guard-effect></p>
  </div>
  <div data-guard-history hidden>
    <table class="isabelle-trace"><caption>最近 8 次请求</caption><thead><tr><th scope="col">起始</th><th scope="col">目标</th><th scope="col">守卫</th><th scope="col">结果角度</th></tr></thead>
    <tbody></tbody></table>
    <p>修改当前角度、锁定状态或支撑状态会开始一条新轨迹。要继续当前轨迹，请只改目标角度。</p>
  </div>
  <p>守卫检查所用的 Isabelle 命令</p>
  <pre><code data-guard-expression>value "may_open demo_lid 60"</code></pre>
</div>
<script src="../assets/guard.js" defer></script>

**试一串请求。** 重置后，依次提交 60°、120°、30°、30°，每次只改目标角度。哪两次请求没有改变当前角度？它们都被拒绝了吗？在[轨迹实验](exercises.md#trace-lab)中核对答案，并证明每个中间状态都满足角度不变式。

要在 Isabelle/jEdit 中复现一次试验，请把显示的 `value` 命令粘贴到 `Isabelle_Tutorial.thy` 中完整的 `demo_lid` 定义之后、最后一个 `end` 之前。把光标放在该命令上，查看 **Output** 面板。即使更新成功，这条表达式检查的仍是本次提交时的输入。

每次试验前先重置，然后只改一项输入。试试把目标设为 120°、锁住盖子或撤去支撑。三次试验会分别使守卫条件中不同的项为假。[练习 5](exercises.md#exercise-5-find-a-missing-guard-condition)会让你找出删去目标角度检查后定理不再成立的原因。

## 阅读结构化证明 { #read-a-structured-proof }

用 **Isar** 书写证明时，可以给假设命名，并逐步证明中间结论。这里要证明目标角度同时满足上下界。先从守卫条件中提取 `angle_ok target`，再展开角度谓词。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
lemma admitted_target_is_in_range:
  assumes guard: "may_open s target"
  shows "0 ≤ target ∧ target ≤ 90"
proof -
  have target_allowed: "angle_ok target"
    using guard
    by (auto simp: may_open_def)
  from target_allowed show ?thesis
    by (simp add: angle_ok_def)
qed
```
`guard` 是假设的名称。`proof -` 开始结构化证明，暂不应用推理规则。`have` 建立中间结论 `target_allowed`。在 `from target_allowed show ?thesis` 中，`from` 选取刚证明的事实，`show` 用它来证明 `?thesis` 所代表的结论。`qed` 结束证明。各条命令和证明上下文的详细说明见 [Isar 参考手册](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/isar-ref.pdf)。

较长的证明可以先用自然语言写出思路，再给关键的中间结论命名，逐一用 Isar 证明。简短的证明往往只需一条 `by` 命令。

## 使用数据类型与归纳法 { #use-datatypes-and-induction }

数据类型可以列出不同的取值。假设检查结果有三种，分别表示证据支持该要求成立、证据表明要求不成立，或证据不足以判断。即使只有一种结果允许执行操作，仍然有必要区分这三种情况。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
datatype check_result = Supported | Unsupported | Unknown

fun permitted :: "check_result ⇒ bool" where
  "permitted Supported = True" |
  "permitted Unsupported = False" |
  "permitted Unknown = False"

lemma unknown_withholds:
  "¬ permitted Unknown"
  by simp

lemma permission_requires_support:
  "permitted result ⟷ result = Supported"
  by (cases result) simp_all
```
`fun` 命令分情况定义 `permitted`。遇到 `Unknown` 时暂不允许操作，要求是否成立仍然未知。在第二个证明中，`cases result` 为每个构造子生成一个子目标，`simp_all` 用相应的等式分别化简。[练习 4](exercises.md#exercise-4-withhold-unresolved-evidence)要求你用这条等价关系证明，除 `Supported` 外，另两种结果都不允许操作。

列表具有递归结构，因此可以用归纳法证明对任意有限长度的列表都成立的结论。`'a list` 表示元素类型任意的列表。函数 `step_count` 只计算元素个数，无需查看各元素的值。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
fun step_count :: "'a list ⇒ nat" where
  "step_count [] = 0" |
  "step_count (x # xs) = Suc (step_count xs)"

lemma step_count_append:
  "step_count (xs @ ys) = step_count xs + step_count ys"
  by (induction xs) auto
```
`[]` 是空列表，`x # xs` 把元素 `x` 加到列表头部，`Suc` 表示加一，`@` 连接两个列表。引理 `step_count_append` 说明，连接后的列表长度等于两个列表的长度之和。

- **基础情形。** 把 `ys` 接在 `[]` 后面得到 `ys`。等式右边是零加上 `ys` 的长度。
- **归纳步骤。** 假设等式对 `xs` 成立。在列表头部加上 `x` 后，左右两边都增加一，所以等式对 `x # xs` 也成立。

[练习 8](exercises.md#exercise-8-practise-induction)用这条引理证明反转列表保持长度。要证明机器人执行一系列操作时始终保持某个不变式，需要先规定初始状态和状态迁移，再证明所有初始状态都满足不变式，且每一步允许的迁移都保持它。

## 证明转换保持语义 { #prove-that-a-translation-preserves-meaning }

假设工程工具把数据导出给一个独立的检查器。这次把角度上限也存入模型，因此不同模型的上限可以不同。我们要判断，检查器接受转换后的输入是否与源模型满足角度约束等价。先直接在源记录上定义有效性，再分别定义字段映射和检查器的判定条件。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
record source_lid =
  source_angle :: int
  source_limit :: int

record checker_lid =
  checker_angle :: int
  checker_limit :: int

definition source_ok :: "source_lid ⇒ bool" where
  "source_ok m ⟷
    0 ≤ source_angle m ∧ source_angle m ≤ source_limit m"

definition lower :: "source_lid ⇒ checker_lid" where
  "lower m = ⦇checker_angle = source_angle m, checker_limit = source_limit m⦈"

definition checker_accepts :: "checker_lid ⇒ bool" where
  "checker_accepts c ⟷
    0 ≤ checker_angle c ∧ checker_angle c ≤ checker_limit c"

theorem lower_preserves_satisfaction:
  "checker_accepts (lower m) ⟷ source_ok m"
  by (simp add: checker_accepts_def lower_def source_ok_def)
```
`lower` 把角度复制到 `checker_angle`，把上限复制到 `checker_limit`。展开 `checker_accepts (lower m)` 并读出这两个字段，得到的两个不等式与 `source_ok m` 中的完全相同。因此，对这两个谓词和这套映射而言，`⟷` 表示的两个方向都成立。

- **可靠性。** 如果检查器接受转换后的输入，源模型就满足该性质。因此无效的源模型不会通过检查。[练习 7](exercises.md#exercise-7-use-a-preservation-theorem)只证明这个方向。
- **完备性。** 如果源模型满足该性质，检查器就接受转换后的输入。因此有效的源模型不会被拒绝。

如果把两个字段对调，会怎样？源角度为 120°、上限为 90° 时，`120 ≤ 90` 不成立，因此源模型无效。错误的映射 `bad_lower` 却把 90° 作为角度、120° 作为上限传给检查器。因为 `0 ≤ 90 ∧ 90 ≤ 120` 成立，检查器按定义接受了输入。这个反例说明，这种映射不具备可靠性。详见[练习 6](exercises.md#exercise-6-find-an-invalid-translation)。

这条定理从一条 `source_lid` 记录出发。如果记录由解析器或数据库适配器生成，还要说明它如何选定对象、模型版本和单位。例如，把弧度数当作度数读入，数值仍可能在界限内，代表的角度却大不相同。更复杂的转换还可能需要保持参与者的角色、坐标系和对证据的假设。

## 了解 Isabelle/UTP 的作用 { #place-isabelle-utp-in-the-picture }

**Isabelle/UTP** 以 Isabelle/HOL 为基础，为程序和建模语言提供可复用的语义理论。利用这些理论，可以描述观测之间的关系，并对契约、组合和精化进行推理。详见 [Isabelle/UTP 项目主页](https://isabelle-utp.york.ac.uk/home)和[形式化证明档案中的对应条目](https://isa-afp.org/entries/UTP.html)。

仅用 HOL 就能证明 `lower_preserves_satisfaction`。在更大的项目中，可以借助 UTP 的定律组合模型、推导精化关系。陈述精化命题时，应明确规约、实现以及两者各自的可观测行为，并说明在所选关系下，哪一方的行为集合应包含于另一方。若要把结论用于实物系统，还需要证据说明这些观测与实际系统之间的联系。

完成 [HOL 练习](exercises.md)无需安装 UTP。先练习明确假设、选择类型并证明可复用的小引理，再尝试更大的模型。

## 检查完整示例会话 { #check-the-complete-example-session }

在终端中进入解压后含有 `ROOT` 的目录。请把 `/path/to/isabelle` 替换为本机 `isabelle` 命令的路径。末尾的点表示当前目录。

```bash
/path/to/isabelle build -D .
```

`ROOT` 定义了会话 `Isabelle_Web_Tutorial`。构建会话时会同时检查 `Isabelle_Tutorial.thy` 和 `Exercise_Answers.thy`。修改文件后先保存，再重新运行命令。[Isabelle2025-2 证明检查记录](../../../isabelle/examples/proof-status.json)用哈希值标识原始文件，只适用于相应版本的文件。

某个证明方法失败，并不能断定命题为假。可以先找反例，再检查目标、类型和可用的假设，看看哪些定义需要展开。[速查表](reference.md)列出了[证明方法](reference.md#proof-methods)和[常见问题](reference.md#common-problems)。回到[练习](exercises.md)中试试修改后的证明。

## 延伸阅读 { #further-reading }

- [《Isabelle/HOL 中的编程与证明》](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/prog-prove.pdf)介绍类型、定义、化简、归纳、逻辑和结构化证明。
- [《Isabelle/Isar 参考手册》](https://isabelle.in.tum.de/website-Isabelle2025-2/dist/Isabelle2025-2/doc/isar-ref.pdf)可用于查阅命令和证明语言。
- [Isabelle2025-2 文档](https://isabelle.in.tum.de/website-Isabelle2025-2/documentation.html)汇集了旧版手册。要查阅与本机版本一致的手册，请打开 Isabelle/jEdit 的 **Documentation** 面板。
- [Isabelle/UTP](https://isabelle-utp.york.ac.uk/home)介绍在 HOL 基础上构建语义理论的工具。
