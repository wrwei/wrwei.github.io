---
title: 项目——核查博物馆导览册
part: 3
minutes: 85
needs: 模块 4 至 6 的类型化连接、暂缓登记与反模型
lead: 排版员收到两条题为《晨曦》的记录，却找不到《渡口》。判断哪件藏品可以送排、哪件应暂缓、哪件仍需补充证据。让编辑能逐一核验每个决定。
goals:
  - 按藏品编号给出决定及其依据
  - 独立枚举模型，核验有依据的结论
  - 重放见证和登记表覆盖范围的变化
---

## 给编辑一份可核验的交接记录 {#project}

固定快照 V1。采用[两册档案](module_04_ZH.html#schema)中的三个藏品编号、四条署名、三个地址和三张照片。只有 `b` 有特选记录。中午的暂缓登记表列出 `b`，并对三个编号都保证完整。署名已去重，请保留[原始资料卡](module_01_ZH.html#objects)，以解释为什么两张芦苇画室的卡片只算一条署名。本项目所有记录和规则只描述这一虚构版本。

用三条正规则。署名和北区地址中的画室编号相同，就能推出北区关联。有北区关联且有照片，即可推出入选资格。特选作品也有资格。项目不使用模块 3 的两个索引标签，也没有直接断言北区关联或入选资格的其他事实。先收集正向证据，再应用[四种编辑动作](module_05_ZH.html#policy)。

运行程序前，先为每个编号写一行。列出常规途径下每个不同的画室见证，以及可能存在的特选证据。入选资格的判定和编辑动作分列。若结果未知，给出两个答案不同的模型。然后预测撤回一条北区地址、撤回两条北区地址分别会怎样改变报告。

## 用另一种方法核对结果 {#independent}

报告生成程序遍历已记录的署名并查找地址。独立核验程序则枚举三个北区标签和三个资格标记的全部 $2^6=64$ 种赋值，在完整的类型化论域上逐条检验规则。某件藏品在所有保留的赋值中都有资格，当且仅当其编号属于这些资格集合的交集。求交集前先确认至少存在一个模型。

为什么回答开放世界问题时，核验程序可以只保留输入档案中已记录的行？对于任何另含署名、地址、照片或特选记录的模型，删掉额外的输入行，保留其标签和资格取值，结果仍是模型。这些输入只出现在正前提中，删除它们不会增加必须满足的结论。反过来，只保留已记录输入也符合约定。若某条规则能够推出新的输入行，或要求某行缺失，就要重新检验这段论证。

::: compute 用全部 64 种赋值核对证据报告
```python
from itertools import product

ids = 'abc'
studios = {'reed','lark','heron','kite'}
made = {('a','reed'), ('a','lark'), ('b','heron'), ('c','kite')}
addresses = {('reed','north'), ('lark','north'), ('heron','south')}
photos, features = set('abc'), {'b'}
subsets = [{x for x,bit in zip(ids,bits) if bit}
           for bits in product([0,1], repeat=len(ids))]

def model(based, north, eligible):
    for x,s in product(ids,studios):
        if (x,s) in made and (s,'north') in based and x not in north:
            return False
    for x in ids:
        if x in north and x in photos and x not in eligible:
            return False
        if x in features and x not in eligible:
            return False
    return True

def report(based, holds, covered):
    assert holds <= set(ids) and covered <= set(ids)
    assert all(s in studios and d in {'north','south'} for s,d in based)
    reasons = {x:[] for x in ids}
    for x,s in sorted(made):
        if (s,'north') in based and x in photos:
            reasons[x].append('photo+' + s)
    for x in features:
        reasons[x].append('feature')

    answers = [e for n,e in product(subsets, repeat=2) if model(based,n,e)]
    assert answers
    supported = {x for x in ids if reasons[x]}
    assert supported == set.intersection(*answers)
    rows = {}
    for x in ids:
        action = ('held' if x in holds else 'research' if x not in supported
                  else 'queue' if x in covered else 'verify')
        rows[x] = (reasons[x], action)
    queued = {x for x in ids if rows[x][1] == 'queue'}
    assert queued == (supported & covered) - holds
    return rows

holds, covered = {'b'}, set(ids)
first = report(addresses, holds, covered)
for x in ids:
    print('V1', x, *first[x])
once = addresses - {('reed','north')}
twice = once - {('lark','north')}
for version,ledger in [('V2',once), ('V3',twice)]:
    print(version, 'a', *report(ledger,holds,covered)['a'])

assert model(addresses, {'a'}, {'a','b'})
assert model(addresses, {'a','c'}, set(ids))
assert report(addresses, holds, {'b','c'})['a'][1] == 'verify'
assert report(addresses, {'a','b'}, covered)['a'][1] == 'held'
```
```output
V1 a ['photo+lark', 'photo+reed'] queue
V1 b ['feature'] held
V1 c [] research
V2 a ['photo+lark'] queue
V3 a [] research
```
每个以 `photo+` 开头的条目都简写了一份有三个前提的证明。请核对该版画上这家画室的署名、该画室的北区地址以及该版画的照片。`feature` 条目引用策展人的直接指定。没有依据时列表为空。最后一段中的两个模型在所有输入上都一致，却对 `c` 的资格给出不同答案。末尾两项断言在档案不变的情况下分别改变覆盖范围和例外记录。
:::

## 从编辑的角度阅读报告 {#handover}

V1 只送排 `a`。两家画室各提供一个匹配，但共用一张照片，因此失去这张照片会让两个常规证明同时失效。`b` 暂缓，同时保留特选依据。对于 `c`，应查询风筝画室的地址。在第一个通过核验的模型中，只有 `a` 有北区标签，恰好 `a` 和 `b` 有资格。第二个模型中 `c` 也有标签和资格。规则是单向的，第二个模型无需指定画室见证。补入风筝画室的北区地址就能给出明确见证。

V2 撤回芦苇画室的地址，云雀画室的证明仍然有效。V3 撤回两条北区地址，按剩余记录重算后，`a` 失去最后一个证明，转入待考证。旧的 V1 证书无法证明新决定。请提交三份快照、报告、一份重放过的证明、两个分别反驳对 `c` 作肯定和否定判断的例子，以及一个失败测试和修复方法。每份报告都应注明暂缓登记完整性保证的范围和时点。

## 练习 {#exercises}

:::: exercise 从资料卡重放一份证明 {#ex-7-1} ★
在 V2 中，`a` 的哪张资料卡仍能用于常规资格证明？有几个这样的证明用到了它？
::: solution
3 号卡记载云雀画室。它的北区地址还在，藏品照片也在。这是唯一保留下来的常规证明。1、2 号卡记载芦苇画室，但已经查不到其地址。
```check
same([i for i,s in [(1,'reed'),(2,'reed'),(3,'lark')] if (s,'north') in {('lark','north'),('heron','south')}],[3])
```
:::
::::

:::: exercise 质疑共用的前提 {#ex-7-2} ★★
回到 V1，撤回 `a` 的照片。还剩几个北区见证？编辑接下来采取什么动作？
::: solution
两家画室仍能见证北区关联。两个常规证明都缺了照片，而特选记录属于 `b`。将 `a` 转入待考证。由此可见，仅统计画室见证无法衡量面对各种记录更正时结论能否保留。
```check
made = {('a','reed'), ('a','lark'), ('b','heron'), ('c','kite')}
north = {('reed','north'), ('lark','north'), ('heron','south')}
proofs = {(x,s) for x,s in made if (s,'north') in north}
photos, feature, holds = set('bc'), {'b'}, {'b'}
eligible = ({x for x,s in proofs} & photos) | feature
same([len({s for x,s in proofs if x=='a'}),'a' in eligible | holds],[2,False])
```
:::
::::

:::: exercise 核对模型数量 {#ex-7-3} ★★★
固定 V1 输入，64 个赋值中有几个能保留？其中几个让 `c` 有资格？为什么这个比例不足以估计它有资格的概率？
::: solution
`a` 的两位都必须为一。`b` 的资格为真，北区标签可自由取值。`c` 的北区标签与资格可取 00、01 或 11。因此共有 $1\cdot2\cdot3=6$ 个模型，其中四个让 `c` 有资格。逻辑没有给这些模型分配概率权重。
```check
from itertools import product
models = []
for north_a,north_b,north_c,ea,eb,ec in product([0,1],repeat=6):
    if north_a and eb and (not north_a or ea) and (not north_b or eb) and (not north_c or ec):
        models.append(ec)
same([len(models),sum(models)],[6,4])
```
:::
::::

## 自测 {#quiz}

```quiz
? 报告使用哪个键才能区分两幅《晨曦》？
- [ ] 仅用作品名
- [x] 藏品编号
- [ ] 仅用城区名
> 同名和地址变更都不会改变藏品编号。

? 与模型交集一致，核对了什么？
- [x] 给定规则下所有有依据的入选资格结论
- [ ] 每张照片的真实性
- [ ] 暂缓登记表的完整性
> 模型检验只使用正规则和给定输入。

? 哪种变化会使 `a` 的两个常规证明仍然有效，却需要核实暂缓情况？
- [ ] 撤回两个北区地址。
- [ ] 把 `a` 加到暂缓表。
- [x] 把 `a` 移出完整性保证范围，又没有登记暂缓。
> 有资格依据的藏品查不到暂缓记录，而登记表又无法保证没有遗漏，此时需要核实。
```
