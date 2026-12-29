---
title: 项目——能给出反例的证明检查器
part: 3
minutes: 100
needs: 第 3 至 5 课、布尔真值表、递归与 Python 元组
lead: 有人声称一条命题规则有效。请对方给出可重放的证明或可计算的赋值，再故意删去部分证据。
goals:
  - 规定肯定与否定结论各自所需的证据
  - 实现一个小型证明检查器并论证其正确性
  - 用受损的证明和独立真值表测试检查器
---

## 关于开关的两个命题 {#brief}

设备在两种模式中至少有一种通过了测试。用 $P$ 和 $Q$ 分别表示设备在相应模式下通过测试。两条蕴含分别说明在相应模式下通过测试足以表明设备就绪 $R$。审查者问，只保留一条蕴含够不够？把两个问题写成相继式。

$$
\begin{aligned}
P\lor Q,\ P\to R,\ Q\to R&\Rightarrow R,\\
P\lor Q,\ P\to R&\Rightarrow R.
\end{aligned}
$$

这里 $P,Q$ 分别表示相应模式的测试通过。允许多种模式都通过。第一项是一种分类证明。第二项在只有 $Q$ 成立且 $R$ 为假时失败。我们希望用同一个工具给出两种答案的依据。

## 检查器需要信任什么？ {#contract}

输入是给定的良构命题相继式，公式表示沿用[第 4 课](module_04_ZH.html#diagnosis)。成功证明的证据是一棵有限树。每个节点存储规则名和一个按顺序排列的子树元组。为了缩小证据，分解主公式时统一使用固定的选取策略。根据**请求证明的目标**重新计算子目标，不允许节点自行指定它声称证明的子目标。

失败的断言需要另一种证据。给出为真的原子名字集合，用布尔递归计算原公式，其余原子均看作假。只有原前提全真而原结论全假时，才接受这份证据。此项检查无须知道搜索过程。

::: theorem 为什么重放有效
设规则表精确实现了 $G$，证据是一棵有限树。若重放接受了证明证据，则所请求的相继式有效。
:::

::: proof
先证明更强的命题，即每份被接受的证据都给出相应相继式在 $G$ 中的推导。对证据归纳。叶子只有使用初始规则才能通过。开放叶子虽然也有零个子节点，检查器仍拒绝它。在内部节点，规则与子节点数必须和重新计算的步骤完全吻合。归纳假设给出所有所需前提按规定顺序的推导，故记录的规则能推出所请求的相继式。由 $G$ 的可靠性得有效性。
:::

这一结论针对这种格式的证据。数学上有效的其他规则顺序可能无法通过重放。第 4 课的完备性证明说明，对每个有效相继式，我们的固定策略都足以产生证据。

## 构造并检验检查器 {#project}

::: compute 删除最后一个分支
脚本包含规则表，可以独立运行。生成器返回证明树或集合。重放函数调用规则表，却不调用生成器。另一个真值计算函数检查反例，并测试在 $P,Q,\bot$ 上使用至多两个二元联结词构成的全部公式。
```python
from itertools import product

def split(goal):
    left, right = goal
    if '#' in left or set(left) & set(right):
        return 'closed', []
    for side, formulas in enumerate(goal):
        for i, f in enumerate(formulas):
            if isinstance(f, str) and f != '#':
                continue
            rest = formulas[:i] + formulas[i+1:]
            L, R = (rest, right) if side == 0 else (left, rest)

            def child(ls=(), rs=()):
                return L + ls, R + rs

            if f == '#':
                return 'bot-R', [child()]
            op, a, b = f
            tag = op + ('L' if side == 0 else 'R')
            if op == '&':
                parts = [child((a,b))] if side == 0 else [
                    child(rs=(a,)), child(rs=(b,))]
            elif op == '|':
                parts = [child((a,)), child((b,))] if side == 0 else [
                    child(rs=(a,b))]
            else:
                assert op == '>'
                parts = [child(rs=(a,)), child((b,))] if side == 0 else [
                    child((a,), (b,))]
            return tag, parts
    return 'open', []

def generate(goal):
    tag, subgoals = split(goal)
    if tag == 'open':
        return set(goal[0])
    children = []
    for sub in subgoals:
        cert = generate(sub)
        if isinstance(cert, set):
            return cert
        children.append(cert)
    return tag, tuple(children)

def replay(goal, tree):
    if not isinstance(tree, tuple) or len(tree) != 2:
        return False
    tag, subgoals = split(goal)
    name, parts = tree
    if tag == 'open' or tag != name or not isinstance(parts, tuple):
        return False
    return len(parts) == len(subgoals) and all(
        replay(sub, part) for sub, part in zip(subgoals, parts))

def holds(f, model):
    if isinstance(f, str):
        return f != '#' and f in model
    op, a, b = f
    x, y = holds(a,model), holds(b,model)
    return {'&': x and y, '|': x or y, '>': not x or y}[op]

def refutes(goal, model):
    L, R = goal
    return all(holds(a,model) for a in L) and not any(holds(b,model) for b in R)

premises = (('|','P','Q'), ('>','P','R'), ('>','Q','R'))
one, two = (premises, ('R',)), (premises[:-1], ('R',))
proof, model = generate(one), generate(two)
damaged = proof[0], proof[1][:-1]
print('proof', replay(one, proof), 'damaged', replay(one, damaged))
print('counterexample', sorted(model), refutes(two, model))
assert not replay(((),('P',)), ('closed', ()))

levels = [['P','Q','#']]
models = [set(), {'P'}, {'Q'}, {'P','Q'}]
for n in [1, 2]:
    levels.append([(op,a,b) for j in range(n)
                   for op,a,b in product('&|>', levels[j], levels[n-1-j])])
for level in levels:
    for f in level:
        goal = (), (f,)
        certificate = generate(goal)
        failed = any(refutes(goal,m) for m in models)
        assert isinstance(certificate,set) == failed
        if failed:
            assert refutes(goal,certificate)
        else:
            assert replay(goal,certificate)
print('tested', sum(map(len,levels)))
```
```output
proof True damaged False
counterexample ['Q'] True
tested 516
```
:::

第一个证明以分支规则开头。即使留下的每一棵子树都正确，删除末尾分支也必须导致检查失败。特别是，如果只检查 ```zip``` 配出的各对而不检查长度，就会悄悄跳过缺失的分支。对于第二个答案，把给出的真值代入原相继式即可验证。

## 提交内容 {#report}

给出第一项的手写推导以及能反驳第二项的真值赋值。附上一份被拒绝证据的检查轨迹。增加测试，分别换掉规则名、多加一个子节点、将开放叶子谎报为闭合叶子。最后列出生成与检查共用的函数，解释错误的规则表怎样可能同时骗过两者，并说明独立布尔测试在有限测试域上证明了什么。

## 练习 {#exercises}

:::: exercise 计算公式个数 {#ex-8-1} ★
有多少个恰含两个二元联结词的测试公式？打印的总数是多少？
::: solution
有两种有序树形，两个联结词各有三种选择，三个叶子各有三种选择。得到 $2\cdot3^2\cdot3^3=486$。再加三个单叶公式和 $3^3=27$ 个单联结词公式，共 $516$ 个。
```check
same(2*3**2*3**3,486)
same(486+27+3,516)
```
:::
::::

:::: exercise 缺失的分支 {#ex-8-2} ★★
举一个无效相继式，使得若分支规则只检查第一个子节点就可能误判为成功。
::: solution nocheck
$P\Rightarrow P\land Q$ 分解为 $P\Rightarrow P$ 与 $P\Rightarrow Q$。第一个子节点闭合，因此删除第二个可能骗过接受不完整子节点列表的检查器。令 $P$ 真而 $Q$ 假即可核实失败。
:::
::::

:::: exercise 共同的错误 {#ex-8-3} ★★★
假设规则表把右边的合取当成右边的析取处理。给出测试族中能暴露错误的公式。
::: solution nocheck
取 $P\to(P\land Q)$。错误步骤把 $P\Rightarrow P\land Q$ 变成可以闭合的 $P\Rightarrow P,Q$。共用规则表的检查器可能通过这个证明，而在 $P$ 真且 $Q$ 假时真值表与报告结果矛盾。
:::
::::

## 自测 {#quiz}

```quiz
? 检查器从目标重新计算什么？
- [ ] 所有可能证明树的列表。
- [x] 规则和所需子目标。
- [ ] 只有原子名字的数量。
> 必须核实每个子节点所要证明的具体内容。

? 为什么开放叶子被拒绝？
- [x] 没有初始规则支持它。
- [ ] 它含有太多联结词。
- [ ] 每个叶子都必须至少有一个子节点。
> 没有子节点本身不足以说明它是初始相继式。

? 这个有限族测试通过说明什么？
- [ ] 实现对所有可能输入都正确。
- [ ] 重放与规则表相互独立。
- [x] 计算结果在该族上与布尔求值一致。
> 无条件的正确性断言还需要覆盖任意公式的论证。
```
