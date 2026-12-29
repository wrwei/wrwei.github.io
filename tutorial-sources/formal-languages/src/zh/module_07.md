---
title: 项目：能解释判定结果的语法分析器
lead: 构建一个分析器，对合法的字返回一棵分析树，对拒绝的字展示中间结果。
part: 3
minutes: 80
needs: 二叉范式、字典与对长度的归纳
goals:
  - 定义记录各个区间非终结符的表格
  - 从两个方向证明递推关系
  - 利用保存的子区间恢复推导
---

## 两个位置之间能生成什么？ {#chart}

使用 $S\to AB$ 或 $AX$，$X\to SB$，$A\to a$ 以及 $B\to b$。这里开始符号 S 可以出现在右部，因为文法没有空产生式，只需用到两种非空规则。S 要么生成基本的一对 ab，要么给较小的 S 再包一对。因此语言为 $a^nb^n$，其中 $n\ge1$。

对于长为 $n$ 的字 $w$，用 $T[i,j]$ 记录所有能生成切片 $w[i:j]$ 的非终结符，其中 $0\le i<j\le n$。长度为一时使用终结符规则。对更长的区间，尝试每个分割点 $i<k<j$ 和每条产生式 $P\to QR$。若 $Q\in T[i,k]$ 且 $R\in T[k,j]$，就加入 P。这是 Cocke–Younger–Kasami（CYK）算法。

## 先填短区间 {#example}

对于 `aabb`，中间的 `ab` 给出 $S\in T[1,3]$。将它与最后一个字母生成的 B 结合，得到 $X\in T[1,4]$。再与最前面的 A 配对，就有 $S\in T[0,4]$。每一项只保存第一次成功的分割和规则。

::: compute 重建带括号的分析树
```python
terminal = [('A','a'), ('B','b')]
rules = [('S','A','B'), ('S','A','X'), ('X','S','B')]
def parse(w):
    t = {}
    n = len(w)
    for i,ch in enumerate(w):
        t[i,i+1] = {p:ch for p,a in terminal if ch == a}
    for length in range(2,n+1):
        for i in range(n-length+1):
            j = i+length
            t[i,j] = {}
            for k in range(i+1,j):
                for p,q,r in rules:
                    if q in t[i,k] and r in t[k,j]:
                        t[i,j].setdefault(p, (k,q,r))
    def tree(i,j,p):
        if j == i+1:
            return p + '(' + t[i,j][p] + ')'
        k,q,r = t[i,j][p]
        return p+'('+tree(i,k,q)+','+tree(k,j,r)+')'
    return t, tree(0,n,'S') if 'S' in t.get((0,n),{}) else None
for w in ['aabb','abab','']:
    t, result = parse(w)
    print(repr(w), result)
    print([span for span in t if 'S' in t[span]])
```
```output
'aabb' S(A(a),X(S(A(a),B(b)),B(b)))
[(1, 3), (0, 4)]
'abab' None
[(0, 2), (2, 4)]
'' None
[]
```
:::

对 `abab`，长度为二时有两个 S 项，但没有规则能把两个 S 合并。空输入不产生正长度区间。若文法允许开始符号生成空字，需要另行处理这种情况。

## 为什么缺项也有意义 {#proof}

对长度归纳。每个填入的父结点都组合了两个真实的较短推导，因此表中各项都可靠。反过来，较长区间的任何分析树都以二叉规则为根，两个孩子的长度都为正且更短。算法会测试对应分割，并由归纳假设找到两个孩子。因此所有可能的父结点都会出现。只要检查了全部分割与规则，表中缺少根就能证明拒绝。

当文法固定且成员测试花常数时间时，表格占用二次空间，扫描耗时为三次量级。每次分割对应三个严格递增的边界。每个父结点只保存一个证据，就无需展开可能为指数多个的分析树。递归打印适用于小例子。

## 独立检验分析器 {#report}

扩展实验，统计 $S\to SS$ 或 $a$ 的分析树数目。终结符匹配时计一。每个二叉选择把两个子树的计数相乘，再对产生式和分割求和。通过穷举最多六个字母的二叉树形核对结果。提交一棵接受树、一张含字母 b 的拒绝表，以及一个独立检查产生式和终结符序列的树检验器。说明大整数运算对三次量级操作计数的影响。

## 练习 {#exercises}

:::: exercise 数分割点 {#ex-7-1} ★
四个字母有多少组 $i<k<j$？
::: solution
共有五个边界，任取三个就能确定顺序，所以是 $\binom{5}{3}=10$。
```check
same(len([(i,k,j) for i in range(5) for k in range(i+1,5) for j in range(k+1,5)]),10)
```
:::
::::

:::: exercise 删去首字母 {#ex-7-2} ★★
`abb` 的完整区间中有什么？
::: solution nocheck
X 能推出 SB 并生成 abb。S 要求数量相等，两条终结符规则都无法覆盖三个字母。因此只有 X。
:::
::::

:::: exercise 第一个有二义性的字 {#ex-7-3} ★★★
对报告中的文法，求最短的有二义性的字与根的两个分割点。
::: solution nocheck
一个 a 是叶子，两个 a 只有一种分割。三个字母 `aaa` 允许 $a(aa)$ 和 $(aa)a$ 两种结构，分割点为 1 和 2。
:::
::::

## 自测 {#quiz}

```quiz
? 为何先处理短区间？
- [ ] 为终结符排序
- [x] 两个孩子的结果都已得到。
- [ ] 消除全部二义性
> 每个二叉分割的孩子区间都更短。

? 非空输入的成员资格如何判定？
- [x] 完整区间包含开始符号
- [ ] 任一区间含 S
- [ ] 每个区间含终结符
> 开始符号必须生成整个字。

? 只存了一棵树能说明文法无二义性吗？
- [ ] 总能
- [ ] 仅长字可以
- [x] 不能
> 首个保存的证据可能掩盖其他成功的分割。
```
