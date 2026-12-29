---
template: formal-methods-zh.html
---

# Isabelle 模型验证练习

[用 Isabelle 学形式化方法](../../index_ZH.html) · [项目指南](index.md) · [速查表](reference.md) · [下载示例](../../../isabelle/examples/isabelle-tutorial.zip) · [English](../exercises.md){ hreflang=en }

先自己尝试，再展开每道题的解答。下载包中有两个理论文件。`Exercise_Answers.thy` 导入了 `Isabelle_Tutorial.thy`，因此写解答时可以直接使用教程中的定义和定理。第 6 题的解答在教程文件中，另外七题的解答在练习解答文件中。

**准备练习副本**

1. 解压后保留原目录，再复制整个目录用于练习。这样两个理论文件仍在同一个目录中。
2. 在 [Isabelle/jEdit](index.md#start-isabelle-and-open-a-theory) 中先关闭原目录中的理论文件（如果已经打开），再打开练习目录里的 `Exercise_Answers.thy`。保留从文件开头到 `begin` 的内容以及最后的 `end`，只清空两者之间的内容。
3. 在 `end` 之前写下自己的解答。各题可以按任意顺序练习。同一个名字只声明一次。想换一种证明方法时，直接替换已有引理的证明。第 6 题的声明已随教程导入，阅读即可，无须重复写入。

忘了某种方法的用法时，可查阅[证明方法速查表](reference.md#proof-methods)。如果出现错误，先检查最早报错的命令，再看后面的内容。

## 练习 1 修改角度上限 { #exercise-1-change-the-angle-limit }

定义谓词 `angle_ok_60`，接受 0 到 60 度之间的整数角度，包含两个端点。证明凡是被接受的角度都不超过 60 度。先预测输入 60 和 90 时的结果，再分别求值。

<details markdown="1"><summary>查看定义与证明</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
definition angle_ok_60 :: "int ⇒ bool" where
  "angle_ok_60 a ⟷ 0 ≤ a ∧ a ≤ 60"

lemma sixty_degree_guard_sound:
  "angle_ok_60 a ⟹ a ≤ 60"
  by (simp add: angle_ok_60_def)
```

在定义后分两行写下 `value "angle_ok_60 60"` 和 `value "angle_ok_60 90"`。第一条返回 `True`，因为允许角度等于上限。第二条返回 `False`，因为 90 超过了新上限。

用 `angle_ok_60_def` 展开定义，得到 `0 ≤ a ∧ a ≤ 60`。引理只用到后半部分。即使谓词误把负角度也算作合规，这条引理仍有可能成立。要证明上下界都满足，可以把结论加强为 `0 ≤ a ∧ a ≤ 60`。再用 `value "angle_ok_60 (-1)"` 测试下界外的一个值，预期结果是 `False`。

</details>

## 练习 2 提取守卫条件 { #exercise-2-extract-a-guard-condition }

证明只要 `may_open s target` 成立，盖子在初始状态 `s` 中就没有锁住。直接使用[守卫的定义](index.md#define-state-and-an-operation-contract)，无需对目标角度另加假设。

<details markdown="1"><summary>查看证明</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma admitted_open_starts_unlatched:
  "may_open s target ⟹ ¬ lid_latched s"
  by (simp add: may_open_def)
```

用 `may_open_def` 展开前提，可以看到它是一个合取式，`¬ lid_latched s` 正是其中一项。这就证明了一个必要条件。仅仅知道盖子没有锁住还不够，仍需检查当前角度、支撑条件和目标角度。

</details>

## 练习 3 要求对象静止 { #exercise-3-require-a-stationary-object }

用布尔参数 `moving` 表示对象是否在运动。定义守卫 `stationary_open`，要求 `may_open s target` 成立且对象静止。先证明新守卫成立时必有 `¬ moving`，再用 `opening_preserves_invariant` 证明，在新守卫成立的条件下，更新操作保持盖子的不变式。

<details markdown="1"><summary>查看定义与两条证明</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
definition stationary_open :: "lid_state ⇒ int ⇒ bool ⇒ bool" where
  "stationary_open s target moving ⟷ may_open s target ∧ ¬ moving"

lemma stationary_guard_requires_stop:
  "stationary_open s target moving ⟹ ¬ moving"
  by (simp add: stationary_open_def)

lemma stationary_open_preserves_invariant:
  "stationary_open s target moving ⟹ lid_invariant (set_lid_angle s target)"
  using opening_preserves_invariant
  by (auto simp: stationary_open_def)
```

两条证明分别用到了合取式的不同部分。第二项直接给出 `¬ moving`。第一项给出 `may_open s target`，恰好是 `opening_preserves_invariant` 的前提。我们加强了守卫，更新操作本身没有改变，因此原定理仍然适用。

这里的 `moving` 是传给守卫的观测值。这两条证明都没有说明如何测得该值，也不能保证实际开盖过程中对象始终静止。

</details>

## 练习 4 只有结果为 Supported 才允许操作 { #exercise-4-withhold-unresolved-evidence }

对数据类型 `check_result`，证明只要结果不是 `Supported`，就不允许操作。复用 `permission_requires_support`，这样就不必再分情况证明。

<details markdown="1"><summary>查看证明</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma non_supported_withholds:
  "result ≠ Supported ⟹ ¬ permitted result"
  by (simp add: permission_requires_support)
```

利用等价定理 `permission_requires_support`，`simp` 可以把 `permitted result` 改写为 `result = Supported`。前提恰好排除了这种相等关系。因此，`Unsupported` 和 `Unknown` 这两种结果都不允许操作。其中，`Unknown` 表示现有证据不足以作出判断，并不意味着已经证明需求不成立。

</details>

## 练习 5 找出遗漏的守卫条件 { #exercise-5-find-a-missing-guard-condition }

如果 `may_open` 不再检查目标角度，会发生什么？以 `demo_lid` 为初始状态，把目标角度设为 120 度。守卫的哪些条件仍然成立？更新后的状态还满足不变式吗？这对原来的保持性证明有什么影响？

要动手验证，只修改练习副本里的 `Isabelle_Tutorial.thy`。从 `may_open` 的末尾删掉整个 `∧ angle_ok target`，包括合取符号。在第一条保持性引理之前找到已有的 `value "may_open demo_lid 120"`，比较修改前后的结果。继续练习前，先恢复原来的守卫。

<details markdown="1"><summary>查看具体反例</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma unguarded_counterexample:
  "lid_invariant demo_lid ∧ ¬ lid_latched demo_lid ∧ lid_supported demo_lid ∧
    ¬ lid_invariant (set_lid_angle demo_lid 120)"
  by (simp add: demo_lid_def lid_invariant_def angle_ok_def set_lid_angle_def)
```

初始角度是 0 度，盖子没有锁住，容器有支撑。删去目标角度检查后，守卫的结果从 `False` 变成 `True`。更新操作把 120 写入角度字段。由于 `120 ≤ 90` 不成立，不变式被破坏了。

在弱化后的守卫下，这个反例同时推翻了 `opening_preserves_invariant` 和 `admitted_target_is_in_range`。换用更强的证明方法也无法让错误的命题成立。上面的引理只用到了保留下来的初始条件和更新操作，所以无须修改原教程就能证明。

</details>

## 练习 6 找出错误的转换 { #exercise-6-find-an-invalid-translation }

在[教程的转换示例](index.md#prove-that-a-translation-preserves-meaning)中查看 `bad_lower`。它把角度和上限对调了。给定源角度 120、上限 90，用 `source_ok` 判断源模型是否合规，再用 `checker_accepts` 判断转换后的记录能否通过检查。为什么检查器正确执行了规则，却仍然放过了不合规的源模型？

<details markdown="1"><summary>查看错误的映射与反例</summary>

`Isabelle_Tutorial.thy` 中已有下面的定义和引理。想自己练习这段证明，可以只把引理复制到练习副本的解答文件中，并给它另起一个名字。

<!-- checked: Isabelle_Tutorial.thy -->

```isabelle
definition bad_lower :: "source_lid ⇒ checker_lid" where
  "bad_lower m = ⦇checker_angle = source_limit m, checker_limit = source_angle m⦈"

lemma swapped_fields_can_admit_invalid_source:
  "¬ source_ok ⦇source_angle = 120, source_limit = 90⦈ ∧
    checker_accepts (bad_lower ⦇source_angle = 120, source_limit = 90⦈)"
  by (simp add: source_ok_def checker_accepts_def bad_lower_def)
```

对于源模型，`0 ≤ 120 ∧ 120 ≤ 90` 不成立。检查器收到的角度是 90，上限是 120，因此 `0 ≤ 90 ∧ 90 ≤ 120` 成立。检查器对收到的数值作出了正确的判断，错误出在转换时选错了字段。

定理 `lower_preserves_satisfaction` 证明的是使用 `lower` 这一特定映射时的等价性。只要这一个反例，就能说明换成 `bad_lower` 后等价性不再成立。

</details>

## 练习 7 使用语义保持定理 { #exercise-7-use-a-preservation-theorem }

证明正确转换的可靠性，也就是从检查器接受 `lower m` 推出 `source_ok m` 成立。请复用教程中已经证明的等价关系。

<details markdown="1"><summary>查看证明</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma translated_acceptance_is_source_valid:
  "checker_accepts (lower m) ⟹ source_ok m"
  by (simp add: lower_preserves_satisfaction)
```

利用原定理，可以把前提 `checker_accepts (lower m)` 改写为 `source_ok m`，正好就是要证明的目标。这个方向排除了第 6 题中把不合规的源模型判为合规的情况。反过来，则可保证合规的源模型能通过检查。教程证明了两个方向，本题只要求第一个。

</details>

## 练习 8 练习归纳证明 { #exercise-8-practise-induction }

用归纳法证明反转列表不会改变 `step_count` 的结果。在归纳步骤中，利用 `step_count_append` 分别计算反转后两部分的步数。

<details markdown="1"><summary>查看证明</summary>

<!-- checked: Exercise_Answers.thy -->

```isabelle
lemma step_count_reverse:
  "step_count (rev xs) = step_count xs"
  by (induction xs) (simp_all add: step_count_append)
```

空列表的情形下，等式两边都化简为 0。对于 `x # xs`，反转会把首元素移到末尾，得到 `rev xs @ [x]`。

1. 用 `step_count_append` 把步数写成 `step_count (rev xs) + step_count [x]`。
2. 由归纳假设，可把 `step_count (rev xs)` 换成 `step_count xs`。列表 `[x]` 只含一个元素，计为 1 步。
3. 结果 `step_count xs + 1` 等于 `Suc (step_count xs)`。按定义，这正是 `step_count (x # xs)` 的值。

</details>

## 检查全部解答 { #check-all-answers }

要检查自己的解答，先确认第 5 题中改动过的守卫已经恢复原样，再保存练习文件。要检查**全部示例解答**，请使用解压后保留的原目录。选好目录后，在包含 `ROOT` 的这一层打开终端，把 `/path/to/isabelle` 换成你本机上 Isabelle 命令的路径。

```bash
/path/to/isabelle build -D .
```

`Isabelle_Web_Tutorial` 会话检查所选目录中的两个理论文件。构建时只检查已经保存的内容，无法发现你漏做了哪道题。即使构建成功，用 `sorry` 跳过的命题仍然需要补上证明。

[示例附带的 Isabelle2025-2 证明检查记录](../../../isabelle/examples/proof-status.json) · [返回指南](index.md#check-the-complete-example-session)

## 轨迹实验 · 首尾两次读数之间发生了什么？ { #trace-lab }

盖子起初未锁住，有支撑，角度为 0°。现在依次请求把角度设为 60°、120°、30°、30°。观察者只能看到角度读数，能判断哪次请求被拒绝了吗？我们已经证明了一次更新能保持不变式，如何进一步证明**每一次**读数都在范围内？

这是一个约需 30 分钟的选做实验，用到了指南中的守卫条件和练习 8 中的列表归纳法。[下载轨迹实验](../../../isabelle/lid-traces.zip)，解压到单独的目录。先在 Isabelle2026 中关闭已打开的其他 `Isabelle_Tutorial.thy` 副本，再打开 `Lid_Traces.thy`。压缩包内含这两个文件。在解压目录中运行 `isabelle build -D .` 可以检查 `Lid_Trace_Lab` 会话。

### 1. 规定请求被拒绝时的行为 { #trace-step }

`may_open` 返回一个布尔值。当结果为 `False` 时，调用者该怎么做？这里规定保留原状态，继续处理后续请求。如果规定第一次拒绝时就停止，得到的轨迹就会不同。

<!-- checked: Lid_Traces.thy -->

```isabelle
definition request_angle :: "lid_state ⇒ int ⇒ lid_state" where
  "request_angle s t = (if may_open s t then set_lid_angle s t else s)"
```

原来的保持性引理适用于**获准执行**的请求。请求被拒绝时状态不变，因此需要知道起始状态已经满足不变式。看看下面的证明如何结合这两个事实。

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma request_preserves:
  assumes "lid_invariant s"
  shows "lid_invariant (request_angle s t)"
  using assms opening_preserves_invariant
  by (auto simp: request_angle_def)
```

### 2. 预测完整轨迹 { #trace-run }

请求列表为空时，只记录一次起始状态。列表非空时，先记录起始状态，再处理第一个请求 `t`，然后从处理后的状态出发，继续处理剩余请求 `ts`。

<!-- checked: Lid_Traces.thy -->

```isabelle
fun lid_trace :: "lid_state ⇒ int list ⇒ lid_state list" where
  "lid_trace s [] = [s]" |
  "lid_trace s (t # ts) = s # lid_trace (request_angle s t) ts"
```

先写下预测，再对下一行求值。在[守卫条件演示](index.md#explore-a-concrete-guard)中重置一次，接下来只改目标角度，依次提交四个请求。将表中的四行记录与 `map lid_angle` 得到的五个角度对照。

<!-- checked: Lid_Traces.thy -->

```isabelle
value "map lid_angle (lid_trace demo_lid [60, 120, 30, 30])"
```

<details markdown="1"><summary>对照守卫判定和角度读数</summary>

| 起始角度 | 目标角度 | 守卫 | 结果角度 |
|---:|---:|:---:|---:|
| 0 | 60 | `True` | 60 |
| 60 | 120 | `False` | 60 |
| 60 | 30 | `True` | 30 |
| 30 | 30 | `True` | 30 |

轨迹包括初始状态，所以角度依次为 `[0, 60, 60, 30, 30]`。第二次和第四次请求都没有改变角度。第二次请求的目标超过了上限，第四次请求的目标恰好等于当前角度，而且通过了所有检查。重置后试试 `[60, 60, 30, 120]`。得到的五个角度完全相同，但这次被拒绝的是**第四次**请求。仅凭角度记录无法区分这两种情况。如果审计时需要知道判定结果，就应将它和请求一起记录下来。

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma example_trace:
  "map lid_angle (lid_trace demo_lid [60, 120, 30, 30]) = [0, 60, 60, 30, 30]"
  by (simp add: demo_lid_def request_angle_def may_open_def
      lid_invariant_def angle_ok_def set_lid_angle_def)
```

</details>

### 3. 证明每个记录的状态都满足角度约束 { #trace-proof }

只检查最终角度可能会漏掉中间的异常读数。例如，有缺陷的调用者可能两次绕过守卫，先写入 120°，再写入 30°。谓词 `list_all lid_invariant` 要求列表中的初始状态和每个后续状态都满足不变式。

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma every_state_in_range:
  assumes "lid_invariant s"
  shows "list_all lid_invariant (lid_trace s ts)"
  using assms
proof (induction ts arbitrary: s)
  case Nil
  then show ?case by simp
next
  case (Cons t ts)
  have next_ok: "lid_invariant (request_angle s t)"
    using Cons.prems by (rule request_preserves)
  have rest: "list_all lid_invariant (lid_trace (request_angle s t) ts)"
    using next_ok by (rule Cons.IH)
  from Cons.prems rest show ?case by simp
qed
```

- **空列表。** 只有一个状态 `s`，由假设可知它满足不变式。
- **第一个请求。** `Cons.prems` 给出状态 `s` 满足不变式的事实。由第 1 步的引理可知，`request_angle s t` 也满足不变式。
- **剩余请求。** 请求列表变短了，**起始状态也可能变了**。要让归纳假设适用于新的起始状态，归纳时需用 [`arbitrary: s`](../../module_11_ZH.html#arbitrary) 将 `s` 一般化。最后把列表首个状态满足不变式这一事实与 `rest` 合起来即可。

在副本中试着删掉 `arbitrary: s`。对照归纳假设中的状态和证明 `rest` 所需的状态。重新构建前恢复原证明。

### 4. 分清定理能回答哪些问题 { #trace-questions }

1. 如果 `n` 个请求全部被拒绝，会得到多少次读数？
2. 角度没有变化，能证明该请求被拒绝了吗？
3. 如果初始角度是 120°，第一次请求的目标为 30°，模型会纠正角度吗？

<details markdown="1"><summary>核对答案并查看另外两个证明</summary>

**1.** 共 `n + 1` 次。每个请求都会增加一条状态记录，即使它和上一条相同。

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma trace_length:
  "length (lid_trace s ts) = Suc (length ts)"
  by (induction ts arbitrary: s) simp_all
```

**2.** 不能。下面的引理给出了本次运行中两处重复读数所对应的守卫判定。

<!-- checked: Lid_Traces.thy -->

```isabelle
lemma repeated_angle_different_decisions:
  "(¬ may_open (set_lid_angle demo_lid 60) 120) ∧
    may_open (set_lid_angle demo_lid 30) 30"
  by (simp add: demo_lid_def may_open_def lid_invariant_def angle_ok_def set_lid_angle_def)
```

**3.** 不会。起始状态不满足不变式，所以守卫拒绝请求，角度仍为 120°。这也说明不能省略对初始状态的假设。定理讨论的是由有限个瞬时请求组成的列表，无法保证两次观测之间的运动符合要求，也无法保证系统最终会取得进展。

</details>

回到[状态机与不变式](../../module_13_ZH.html#invariants)，看看当系统可能发生多种事件时，如何构造类似的证明。
