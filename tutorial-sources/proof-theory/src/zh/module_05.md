---
title: 切规则、可容许性与证明重构
part: 2
minutes: 70
needs: 演算 G 的可靠性、完备性与证明搜索
lead: 一个有用的引理可能含有最终结论从未提到的公式。证明经典命题逻辑的证明可以消去这个引理，并考察这样做的代价。
goals:
  - 验证切规则的语义可靠性
  - 证明切规则与结构规则在 G 中可容许
  - 比较证明重构与直接的局部化简
---

## 将一个结果用于后续推理 {#cut}

$\Gamma\Rightarrow A$ 的证明给出一个引理。另一个证明 $\Pi,A\Rightarrow\Lambda$ 把这个引理作为前提。**切规则**连接两棵树，并消去显示出来的两处 $A$。更一般的形式允许第一个结论还有其他候选公式 $\Delta$。

$$
\frac{\Gamma\Rightarrow\Delta,A\qquad A,\Pi\Rightarrow\Lambda}
     {\Gamma,\Pi\Rightarrow\Delta,\Lambda}\ \mathrm{Cut}.
$$

设某赋值反驳结论，则它使 $\Gamma,\Pi$ 全真、$\Delta,\Lambda$ 全假。若 $A$ 假，它反驳第一个前提。若 $A$ 真，它反驳第二个前提。所以两个有效前提给出有效结论。反方向未必成立。例如用 $P\Rightarrow Q$ 与 $Q\Rightarrow P$ 作前提，切去 $Q$ 得结论 $P\Rightarrow P$，两个前提都无效。

## 可容许性的语义证明 {#admissible}

如果每当前提在系统中可推导时，结论在该系统中也可推导，就说这条规则在系统中**可容许**。可容许规则可以不在原始规则表里。它保证的是推导的存在性。

::: theorem G 中切规则的消去
由 $G$ 和切规则构成的每个证明，其最终相继式都能单用 $G$ 证明。
:::

::: proof
对扩充后的证明归纳。初始相继式有效。由[第 3 课](module_03_ZH.html#rules)，逻辑规则保持有效性。由上面的分类讨论，切规则也保持有效性。因此最终相继式有效。再由 [G 的完备性](module_04_ZH.html#measure)，它有无切证明。第 4 课中终止的搜索还可以实际构造一个，因为它不可能返回有效最终相继式的反驳。
:::

这是一个重构论证。输入证明可能含有巧妙的中间结论，算法却可以丢掉整棵树，从最终相继式重新开始。它不保证得到的证明很短，也没有证明每一种局部切化简序列都会终止。

同样的道理适用于左右**弱化**，即在任一侧增加一次公式出现，因为增加公式后的反驳仍反驳原相继式。也适用于**收缩**，即把同一侧两个相同的公式出现合为一个，因为重复的真值要求不改变任何反驳。交换次序已经包含在表示约定中。

## 直接化简一个特定的切 {#principal}

设第一个证明最后一步在右边引入 $A\land B$，第二个证明最后一步在左边构成同一个公式。引入之前已有下列证明。

$$
\Gamma\Rightarrow\Delta,A
\qquad \Gamma\Rightarrow\Delta,B
\qquad A,B,\Pi\Rightarrow\Lambda.
$$

先用第一项和第三项切去 $A$，得到 $\Gamma,B,\Pi\Rightarrow\Delta,\Lambda$。再用第二项与此结果切去 $B$。最后左右两侧分别为 $\Gamma,\Gamma,\Pi$ 和 $\Delta,\Delta,\Lambda$。将重复的背景收缩就恢复了原来的结论。每个新切公式都是原切公式的真子公式，尽管切的个数翻了一倍。

这一化简依赖于切公式在两个证明的最后一步都刚被引入。若要完全用局部化简证明消切，还需处理其他情形。对于这里的演算，前面的语义论证已经涵盖了它们。

::: compute 会有几份背景？
为单独观察这种变换的代价，设将含 $n$ 个原子的合取式不断这样拆开，最后再收缩重复的背景。每个叶子都携带一份左侧证明的背景。平衡的二叉分组能限制深度，但仍会留下 $n$ 份。
```python
def split_cost(n):
    if n == 1:
        return 1, 0
    left, d = split_cost(n//2)
    right, e = split_cost(n-n//2)
    return left + right, 1 + max(d,e)

for n in [1, 2, 3, 4, 7, 8]:
    copies, depth = split_cost(n)
    print(n, copies, depth, 'extra occurrences', 3*(copies-1))
    assert copies == n and depth == (n-1).bit_length()
```
```output
1 1 0 extra occurrences 0
2 2 1 extra occurrences 3
3 3 2 extra occurrences 6
4 4 2 extra occurrences 9
7 7 3 extra occurrences 18
8 8 3 extra occurrences 21
```
这里只统计一种拆分切公式的模式，不能据此推出最终相继式最短无切证明的大小下界。
:::

## 练习 {#exercises}

:::: exercise 计算收缩次数 {#ex-5-1} ★
在正文的二元化简中，设 $\Gamma$ 有三个出现，$\Delta$ 有两个。仅去掉被复制的背景，需要做多少次每次消去一个出现的收缩？
::: solution
每个出现都多一份，因此 $3+2=5$ 次收缩足够。若每次只消去一个出现，这也是必需的次数。
```check
same((3+2)*2-(3+2),5)
```
:::
::::

:::: exercise 不猜切公式 {#ex-5-2} ★★
为什么逆向任意使用切规则会破坏第 4 课的终止度量？
::: solution nocheck
即使结论只有原子，中间公式的权重也可任意大。例如对 $P\Rightarrow P$ 作切，前提为 $P\Rightarrow A$ 和 $A\Rightarrow P$，其中 $A$ 可以是很长的合取式。
:::
::::

:::: exercise 一致性 {#ex-5-3} ★★★
带切的系统能证明空相继式吗？用消切和最后一步规则的可能形式说明。
::: solution nocheck
若能证明，由消切得到 $G$ 中的证明。空相继式既没有两边共有的公式，左边也没有 $\bot$，因此不是初始相继式。$G$ 的其他每条规则在结论中都有复合公式或 $\bot$。所以没有可能的最后一步。
:::
::::

## 自测 {#quiz}

```quiz
? 切规则具有什么性质？
- [x] 它在 G 中可容许。
- [ ] 它总是可逆。
- [ ] 切公式必须出现在最终相继式中。
> 只要两个前提均在 G 中可推导，切的结论也可推导。

? 什么使得可以从最终相继式重构证明？
- [ ] 输入树最短这一断言。
- [ ] 所有可能引理都有固定上界。
- [x] 无切搜索的完备性与带切系统的可靠性。
> 有效性将扩充后的证明与搜索过程联系起来。

? 正文中的合取化简发生了什么？
- [ ] 得到一个切公式较大的切。
- [x] 得到两个切公式较小的切。
- [ ] 没有复制背景。
> 两个新公式就是两个直接合取分量。
```
