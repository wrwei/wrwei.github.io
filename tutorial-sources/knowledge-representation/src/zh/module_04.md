---
title: 哪家画室把藏品与北区联系起来？
part: 2
minutes: 55
needs: 模块 1 的谓词参数和模块 3 的正规则
lead: 一册档案记录作品署名，另一册记录画室地址。找出同时出现在两册中的一家画室，证明藏品与北区有关。
goals:
  - 在应用规则前检查参数类型
  - 将共享变量转化为按同一标识符进行的连接
  - 区分查询答案和支持它的见证
---

## 三种对象 {#schema}

这里的**论域**包括三件版画、四家画室和两个城区。三种类型互不相交，每个编号指代一个对象。谓词的**签名**按顺序规定参数类型。类型检查判断一个元组能否作为该关系的候选项。通过检查仍然无法断定这条断言为真。

| 谓词 | 参数类型 | 已记录的元组 |
| --- | --- | --- |
| `made` | 版画、画室 | `(a,reed) (a,lark) (b,heron) (c,kite)` |
| `based` | 画室、城区 | `(reed,north) (lark,north) (heron,south)` |
| `photo` | 版画 | `a b c` |

在这里，`made(reed,a)` 的参数顺序有误。`based(kite,north)` 的类型正确，只是尚未记录。我们没有规定一家画室只能设在一个区，署名清单也可能不完整。因此，即使已知苍鹭画室在南区，也无法排除 `b` 与北区有关。

## 同一次代入要同时满足两处要求 {#join}

记 $M(x,s)$ 为署名关系，$B(s,d)$ 为画室地址，$N(x)$ 为北区关联标签。下列规则中，$x$ 遍历版画，$s$ 遍历画室。符号 $\forall$ 表示“对于每个”，$\mathrm{north}$ 是常量。

$$
\forall x\,\forall s\,\big((M(x,s)\land B(s,\mathrm{north}))\to N(x)\big).
$$

选定一件版画和一家画室，把同一变量出现的所有位置都换成相应的名称，就得到一条[正规则](module_03_ZH.html#rules)的**基实例**。这里有 $3\cdot4=12$ 个可能的实例，只有两个实例的规则体有事实支持，都能推出 $N(a)$。要查询哪些藏品可通过这条规则得到标签，需要判断是否**存在**至少一家满足条件的画室。这样的画室称为**见证**。

**连接**按共享的画室编号匹配署名和地址。试把 `b` 的苍鹭画室署名与芦苇画室的北区地址配在一起。两条记录确实都在档案中，却找不到同一个 $s$ 满足这对记录。若为两处画室分别使用独立变量，就会错误地推出标签。

::: compute 先保留匹配对，再投影到藏品编号
```python
from itertools import product

prints = set('abc')
studios = {'reed','lark','heron','kite'}
districts = {'north','south'}
made = {('a','reed'), ('a','lark'), ('b','heron'), ('c','kite')}
based = {('reed','north'), ('lark','north'), ('heron','south')}

def typed(rows, left, right):
    return all(x in left and y in right for x,y in rows)

assert typed(made, prints, studios)
assert typed(based, studios, districts)
assert not typed({('reed','a')}, prints, studios)

witnesses = {(x,s) for x,s in made for t,d in based
             if s == t and d == 'north'}
answers = {x for x,s in witnesses}
broken = {x for x,s in made for t,d in based if d == 'north'}
print(sorted(witnesses))
print(sorted(answers), sorted(broken))
assert witnesses == {(x,s) for x,s in product(prints, studios)
                     if (x,s) in made and (s,'north') in based}
```
```output
[('a', 'lark'), ('a', 'reed')]
['a'] ['a', 'b', 'c']
```
第二行分别给出正确结果和漏掉相等条件的结果。漏掉该条件后，只要存在一家北区画室，每件有署名的版画都会通过。最后的断言穷举十二种代入来核对连接结果。两种方法产生候选项的方式不同，但查到的每个见证都应一致。
:::

## 答案去重，解释保留 {#project}

**投影**只保留指定的列。将两个见证对投影到藏品编号列，并按集合去重，只得到一个答案 `a`。这样可以回答编辑的问题，但会抹掉两种解释之间的区别。将两个配对都随答案保存下来。即使芦苇画室迁址，云雀画室仍可能支持这项关联。若需要考虑重复记录，可对照[数据库课程的行数统计](../databases/module_03_ZH.html#bags)。

这里用单向规则根据已知见证推导标签。若直接断言 $N(c)$，就会得到一个没有指明见证的标签。任务若要求提供画室编号，应查询匹配对。仅靠这个蕴含式无法倒推并凭空补出署名。

## 练习 {#exercises}

:::: exercise 统计代入和结论 {#ex-4-1} ★
在地址档案中加入 `(kite,north)`。分别统计可能的代入数、匹配对数和不同藏品的数量。
::: solution
论域没有改变，仍有十二种代入。风筝画室的署名新增一个匹配对，总计三个，对应 `a` 和 `c` 两件藏品。
```check
same([3*4,len([(x,s) for x,s in ['ar','al','bh','ck'] if s in 'rlk']),len({x for x,s in ['ar','al','bh','ck'] if s in 'rlk'})],[12,3,2])
```
:::
::::

:::: exercise 追踪错误的连接 {#ex-4-2} ★★
使用原始档案，若只检查城区，会留下多少对记录？两项检查都做会留下多少对？
::: solution
四条署名各与两个北区地址配对，得到八对。要求画室编号相同后只剩两对。
```check
same([len([(s,t) for s in 'rlhk' for t in 'rl' if not strict or s==t]) for strict in [False,True]],[8,2])
```
:::
::::

:::: exercise 把问题改成“所有画室” {#ex-4-3} ★★★
只考虑至少有一条署名记录的藏品，要求档案中每家署名画室都有北区地址记录。在原始署名中加入 `(a,kite)`，原地址不变。`a` 在两种检验下还通过吗？
::: solution
存在性检验可用芦苇画室作为见证，因此通过。新检验因缺少风筝画室的地址而失败。失败反映的是档案覆盖情况，无法据此认定风筝画室不在北区。
```check
same([bool(set('rlk') & set('rl')),set('rlk')<=set('rl')],[True,False])
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪个变量连接两册档案？
- [ ] 作品名
- [x] 画室编号
- [ ] 资料卡数量
> 同一家画室必须既出现在署名里，又出现在北区地址记录中。

? 投影到藏品编号时会丢掉什么？
- [x] 哪些画室支持该答案
- [ ] 所有匹配藏品的编号
- [ ] 统计不同匹配藏品的能力
> 画室列被移去，重复的藏品编号在集合中合并。

? 这里一条类型正确却缺失的地址记录意味着什么？
- [ ] 该地址已经被否定。
- [ ] 版画和画室必为同一个对象。
- [x] 它是可能的候选项，但没有记录支持。
> 签名检查参数类别，无法补出缺失的地址。
```
