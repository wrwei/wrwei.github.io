---
title: 保持连接结果的目录迁移
part: 3
minutes: 85
needs: 第 1–5 讲，特别是自然变换和拉回
lead: 博物馆的一次迁移通过了全部交换方块检验，匹配的检查记录数量却改变了。找出新增配对的原因，证明比较映射何时为双射。
goals:
  - 把数据约束写成带等式的图
  - 构造两个拉回之间的比较映射
  - 区分保持原有匹配和反映新匹配
---

## 迁移时应保留什么？ {#schema}

博物馆准备简化[第 1 讲](module_01_ZH.html#museum)中的目录。两个实际展柜现在合并显示为一个单元。管理人员想知道，旧目录中与某标本关联的检查记录，在新目录中是否仍然全部出现，以及会不会出现**额外**的关联。这里比较同一天的记录，只按展柜匹配。

取四个对象和以下生成箭头，并指定一个等式。

$$
\begin{gathered}
S\xrightarrow{c}C\xrightarrow{r}R,\qquad d:S\to R,\\
I\xrightarrow{b}C,\qquad d=r\circ c.
\end{gathered}
$$

两份目录 $F,G$ 是到有限集范畴的函子。用下标表示各自提供的数据。例如 $S_F=F(S)$、$c_F=F(c)$。候选转换有四个分量，分别为 $X=S,C,R,I$ 时的函数 $\eta_X:X_F\to X_G$。检查匹配之前，先验证每个函数在声明的定义域上都有定义，且取值落在指定的目标集中。然后在每份目录内部单独检查模式等式。

| 对象 | 旧记录 | 新记录 | 转换 |
| --- | --- | --- | --- |
| $S$ | $1,2,3$ | $1,2,3$ | 恒等 |
| $I$ | $u,v,w$ | $u,v,w$ | 恒等 |
| $C$ | $a,b$ | $K$ | 都映到 $K$ |
| $R$ | 东厅、西厅 | 大厅 | 都映到大厅 |

展柜 $a$ 有标本 1、3 以及检查记录 $u,v$。展柜 $b$ 有标本 2 以及检查记录 $w$。两展柜分别在东厅和西厅。$F$ 中的直接展厅赋值取正确结果。新目录中所有记录都指向位于大厅的 $K$。

## 交换方块确切保证了什么？ {#comparison}

自然变换对生成箭头 $c,b,r$ 的要求是

$$
\begin{aligned}
c_G\eta_S&=\eta_C c_F,\\
b_G\eta_I&=\eta_C b_F,\\
r_G\eta_C&=\eta_R r_F.
\end{aligned}
$$

这些等式在这里都成立。前两个等式的两侧总是给出 $K$，第三个等式的两侧都给出大厅。由于两个实例都满足模式等式，关于 $d$ 的等式由复合推出。旧目录中错误的直接展厅查询，可能在两个厅合并时不再显现。这就是先检查各个实例的原因。

记 $J_F=S_F\times_{C_F}I_F$ 为旧匹配集合，类似地，$J_G$ 表示新匹配集合。对任意 $(s,i)\in J_F$ 有

$$
c_G(\eta_Ss)=\eta_C(c_Fs)=\eta_C(b_Fi)=b_G(\eta_Ii).
$$

因此可定义比较映射

$$
\begin{aligned}
\kappa:J_F&\longrightarrow J_G,\\
(s,i)&\longmapsto(\eta_Ss,\eta_Ii).
\end{aligned}
$$

这正是先进行旧投影再进行两种转换后，由 $J_G$ 的拉回性质给出的态射。每个旧配对都映到有效的新配对。目前尚未证明不同配对仍然不同，也没有证明每个新配对都能由旧配对解释。

## 核查比较映射 {#audit}

::: compute 找出每个新增关联
先用独立的定义域集合检查各图，再计算连接。输出不在 $\kappa$ 的像中的新配对。运行前先根据原有两个展柜的清单预测结果。
```python
S, I = {1, 2, 3}, set('uvw')
C, R = set('ab'), {'East', 'West'}
c = {1:'a', 2:'b', 3:'a'}
b = {'u':'a', 'v':'a', 'w':'b'}
r = {'a':'East', 'b':'West'}
d = {1:'East', 2:'West', 3:'East'}
mS, mI = {x:x for x in S}, {x:x for x in I}
mC, mR = {x:'K' for x in C}, {x:'Hall' for x in R}
c2, b2 = {x:'K' for x in S}, {x:'K' for x in I}
r2, d2 = {'K':'Hall'}, {x:'Hall' for x in S}

def check(X, f, Y):
    assert set(f) == X and set(f.values()) <= Y

def compose(g, f):
    return {x:g[y] for x, y in f.items()}

for X, f, Y in [(S,c,C), (I,b,C), (C,r,R), (S,d,R),
                (S,mS,S), (I,mI,I), (C,mC,{'K'}), (R,mR,{'Hall'}),
                (S,c2,{'K'}), (I,b2,{'K'}),
                ({'K'},r2,{'Hall'}), (S,d2,{'Hall'})]:
    check(X, f, Y)
assert compose(r,c) == d and compose(r2,c2) == d2
for old, new, src, dst in [(c,c2,mS,mC), (b,b2,mI,mC),
                            (r,r2,mC,mR), (d,d2,mS,mR)]:
    assert compose(new,src) == compose(dst,old)

def join(cases, visits):
    return {(s,i) for s in cases for i in visits if cases[s] == visits[i]}

J, K = join(c,b), join(c2,b2)
image = {(mS[s],mI[i]) for s,i in J}
assert image <= K
print(len(J), len(image), len(K))
print(sorted(K-image))
```
```output
5 5 9
[(1, 'w'), (2, 'u'), (2, 'v'), (3, 'w')]
```
旧连接有 $2\cdot2+1\cdot1=5$ 对，新连接有 $3\cdot3=9$ 对。新增的 $(1,w),(2,u),(2,v),(3,w)$ 正好是原先跨展柜的关联。转换是自然的，$\kappa$ 也是单射，但它的像里没有这四个新配对。
:::

::: widget name=catalogue-join
给旧目录增加第三个展柜 $c$，起初为空。实验中标本和检查记录的编号保持不变，展厅全部合并成大厅。合并后的展柜取键 $K$。行表示标本，列表示检查记录。先试着合并 $a$ 与 $c$，再把旧目录中检查记录 $w$ 从 $b$ 改到 $c$。为什么相同的合并现在会新增配对？
:::

## 补充什么条件才能保证结果？ {#criterion}

::: theorem
对自然转换，若 $\eta_S,\eta_I$ 是单射，则 $\kappa$ 是单射。若 $\eta_S,\eta_I$ 是满射且 $\eta_C$ 是单射，则 $\kappa$ 是满射。因此，标本和检查记录上的双射加上展柜上的单射，足以保证 $\kappa$ 为双射。
:::

::: proof
若转换后的两个配对相等，则其第一分量相等，第二分量也相等。利用两个分量的单射性就能恢复原配对的相等性。

对第二个断言，取 $(s',i')\in J_G$。由满射性分别选取两项的原像 $s,i$。利用自然性和 $G$ 中的匹配可得

$$
\eta_C(c_Fs)=c_Gs'=b_Gi'=\eta_C(b_Fi).
$$

利用单射性消去 $\eta_C$，得到 $c_Fs=b_Fi$，所以 $(s,i)$ 属于 $J_F$，且映到所要求的配对。
:::

若 $\eta_S,\eta_I$ 是双射，则可以得到更精确的判据。存在一个新配对使得其两项各自的唯一原像不匹配，当且仅当存在两个不同的旧展柜 $a,b$，它们转换后的编号相同，且 $a$ 有标本、$b$ 有检查记录。因此，充要条件是**不存在这样的有序展柜对**。合并两个空展柜不会影响这个特定查询，但仍可能影响其他查询。

## 完成迁移报告 {#project}

保留展厅合并，但在连接时保留不同的实际展柜编号。令新展柜集合为 $\{a,b\}$，二者均映到大厅，解释为什么仍满足自然性等式。给出两次连接的大小，证明 $\kappa$ 为双射。最后提出一种在不改变实际展柜键的情况下报告展示单元的方法。一种做法是另设一个从展柜到展示单元的函数。明确检查问题实际使用哪个键。

## 练习 {#exercises}

:::: exercise 一个错误条目 {#ex-8-1} ★
把旧实例中的 $d(3)$ 改成西厅。两个展厅都映到大厅后，关于 $d$ 的方块还交换吗？哪个检验能发现错误？
::: solution nocheck
方块仍交换，因为两条路径都只返回大厅。旧模式等式失败，因为 $r(c(3))$ 为东厅，$d(3)$ 却为西厅。单独检验每个实例是必要的。
:::
::::

:::: exercise 计算新增配对数 {#ex-8-2} ★★
两个展柜分别有 $p,q$ 件标本和 $m,n$ 条检查记录。标本和检查记录清单内的编号都不变，合并两柜会新增多少配对？
::: solution
差为 $(p+q)(m+n)-pm-qn=pn+qm$，对应两个跨展柜方向。例中答案为 $2\cdot1+1\cdot2=4$。
```check
same((2+1)*(2+1)-2*2-1,4)
```
:::
::::

:::: exercise 把查询看成函子 {#ex-8-3} ★★★
取固定模式上的所有有限目录实例，以自然变换为态射。证明赋值 $F\mapsto J_F$、$\eta\mapsto\kappa_\eta$ 是到有限集范畴的函子。
::: solution nocheck
比较映射的证明给出了每个自然变换所对应的匹配集上的函数。恒等变换逐项恒等，因此在配对上也恒等。对依次作用的 $\eta,\theta$，两种构造都把配对送到 $(\theta_S(\eta_Ss),\theta_I(\eta_Ii))$。这证明了复合律。
:::
::::

## 自测 {#quiz}

```quiz
? 属于 $J_F$ 的条件是什么？
- [ ] 仅展厅名称相同
- [x] $c_F(s)=b_F(i)$
- [ ] 两份清单大小相同
> 拉回按展柜匹配。

? 合并例子中哪个性质不成立？
- [x] 比较映射的满射性
- [ ] 转换的自然性
- [ ] 比较映射的单射性
> 新目录中四个配对没有对应的旧匹配配对。

? 为什么合并空展柜可能保持这个查询？
- [ ] 所有合并都是单射
- [ ] 匹配查询总是忽略键
- [x] 可能没有任何跨展柜配对可供产生
> 新增关联需要有标本和检查记录分别落在不同的旧键上。
```
