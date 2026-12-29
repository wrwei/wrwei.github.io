---
title: 无切证明搜索与完备性
part: 2
minutes: 80
needs: 第 3 课中的相继式规则与反驳集合
lead: 对任意有限经典命题相继式，构造证明，或给出说明其失败原因的布尔赋值。
goals:
  - 找到沿每个搜索分支严格递减的量
  - 由未闭合的原子叶子构造根节点的反驳
  - 证明指定命题演算的可靠性与完备性
---

## 搜索的两种成功结果 {#search}

严格使用第 3 课的[初始相继式与逆向步骤](module_03_ZH.html#rules)，包括删除右侧的 $\bot$。把这个系统记为 $G$。$G$ 中的推导是**无切的**，用不到第 5 课将研究的切规则所引进的额外中间引理。

1. 遇到初始相继式就立即闭合，并记录闭合理由。
2. 否则任选一个复合公式的出现，或右侧的 $\bot$。逆向应用对应规则并递归搜索前提。若每个前提都有证明，就接起来形成目标的证明。若某个前提有反驳，就立即返回该赋值。
3. 若上述两步都不适用，则所有公式均为原子，且没有原子同时在两边出现。恰将左边的原子赋为真，其余原子全赋为假。这就反驳了叶子，即使两边都为空也成立。

## 为什么会终止？ {#measure}

原子权重为零，$\bot$ 权重为一。对每个二元联结词 $\circ$，令 $A\circ B$ 的权重为 $1+w(A)+w(B)$。相继式权重是两侧所有公式出现的权重之和，重复的也计入。计数前先展开否定的简写。

逆向一步在**每个**子节点中都保持背景不变。所选的出现至多换成两个直接组成部分，若是 $\bot$ 就删去。于是每个子节点的权重至少比父节点小一。初始权重为 $d$ 时，每条路径至多有 $d$ 条边，每个节点至多有两个子节点。整棵树至多有 $2^{d+1}-1$ 个节点。若把两个子节点的权重加在一起，背景可能被复制，反而看不出这一论证。

::: theorem G 的可靠性与完备性
有限经典命题相继式在 $G$ 中可推导，当且仅当它在所有布尔赋值下有效。
:::

::: proof
对推导归纳证明可靠性。初始相继式的反驳集合为空。每一步都是对空集取并，因而保持有效性。删除右侧 $\bot$ 完全保持反驳集合。

为证明完备性，运行上述终止的搜索。对权重归纳可得，搜索返回推导或反驳。两种终止情形已在算法中说明。在内部节点，由并集恒等式，任一子节点的反驳也反驳父节点。若所有子节点都返回推导，就能用相应规则组装出父节点的推导。有效根节点不可能有反驳，所以搜索必然返回推导。
:::

## 提取一个反例赋值 {#diagnosis}

考虑 $\Rightarrow(P\to Q)\to(Q\to P)$。依次处理右蕴含得到 $P\to Q,Q\Rightarrow P$。左蕴含规则给出两个前提 $Q\Rightarrow P,P$ 和 $Q,Q\Rightarrow P$。两者都允许 $Q$ 真而 $P$ 假。这个赋值使原公式前件为真而后件为假。

::: compute 遇到第一个开放分支就停下
原子是除 ```#``` 外的字符串，```#``` 表示假。一个元组记录联结词及两个参数，一对元组记录相继式的左右两侧。搜索返回反驳中为真的原子集合，若所有分支都闭合则返回 ```None```。最后的项目还会保留完整证明。
```python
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

def refute(goal):
    tag, children = split(goal)
    if tag == 'open':
        return set(goal[0])
    for child in children:
        result = refute(child)
        if result is not None:
            return result
    return None

pq, qp = ('>', 'P', 'Q'), ('>', 'Q', 'P')
for f in [('>', pq, qp), ('>', pq, pq), ('|','P','Q')]:
    model = refute(((), (f,)))
    print('valid' if model is None else sorted(model))
```
```output
['Q']
valid
[]
```
空集是合法的赋值，因此代码显式检验是否为 ```None```。如果直接检查返回值的真假，就会漏掉所有原子都为假的反例。
:::

## 练习 {#exercises}

:::: exercise 计算路径长度 {#ex-4-1} ★
正文中失败的蕴含公式权重和一般节点上界各是多少？
::: solution
公式有三个蕴含号，没有假常元。权重为 3，一般上界为 $2^4-1=15$ 个节点。初始相继式可能使搜索远早于达到该上界时就结束。
```check
same(2**(3+1)-1,15)
```
:::
::::

:::: exercise 左侧无原子的叶子 {#ex-4-2} ★★
什么赋值反驳 $\Rightarrow P,Q$？为什么不需要非空的真原子集合？
::: solution nocheck
将所有原子赋为假。左边条件自动满足，右边两个公式都为假，因此真原子集合为空就能见证失败。
:::
::::

:::: exercise 子公式限制 {#ex-4-3} ★★★
证明 $G$ 推导中出现的每个公式都是最终相继式某个公式的子公式。约定公式本身也是它的子公式。
::: solution nocheck
沿着从最终相继式到叶子的方向，对到根的距离归纳。每次逆向一步时，公式或保留、或删除、或分解为直接子公式。不会引入无关的新公式。由子公式关系的传递性完成归纳。
:::
::::

## 自测 {#quiz}

```quiz
? 为什么假常元的权重为一？
- [ ] 它有两个子节点。
- [ ] 所有原子权重都是一。
- [x] 右侧删除它时要使度量减少。
> 权重衡量逆向工作，包括这次删除。

? 一个子节点有反驳，为何可以停下？
- [ ] 所有子节点必然都无效。
- [x] 它的赋值也反驳目标。
- [ ] 目标必然是初始相继式。
> 子节点反驳集合包含于父节点反驳集合。

? 哪项是完备性？
- [x] 每个有效相继式都有推导。
- [ ] 每个可推导的相继式都有效。
- [ ] 每个公式都真。
> 可靠性给出反方向的蕴含。
```
