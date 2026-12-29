---
title: 核验证明，质疑解释
part: 3
minutes: 55
needs: 模块 2 的模型和模块 3 的规则闭包
lead: 导览册把一件特选作品列为候选，结果正确。但附注说它出自北区画室，却无人能说出是哪家。为什么答案正确，解释却站不住脚？
goals:
  - 根据有编号的证据和固定规则重放推导
  - 识别循环论证和引用错误的证据
  - 对照整个知识库核验反模型
---

## 先固定待核验的命题 {#claim}

只看版画 `b`，使用六个命题 $N,P,E,F_s,I,J$ 和[五条规则](module_03_ZH.html#rules)。程序用 `F` 表示 $F_s$。照片登记簿提供 $P$，策展人的备忘录提供 $F_s$，这就是全部输入事实。现在核验的是入选资格 $E$。[暂缓刊登](module_05_ZH.html#policy)涉及另一项决策。

这里的**证明证书**是一串有序对，每对包含一个命题和一项理由，理由可以是来源编号或规则名。来源要与输入档案核对。用规则时要核对规则头是否就是所声称的命题，还要确认所有前提都已在前面出现。最后一行必须给出所求目标。核验时不能把刚提交的一行当作自身的前提。

| 所称命题 | 所给理由 | 核验结果 |
| --- | --- | --- |
| $P$ | 照片登记簿 | 来源有效 |
| $N$ | 策展人备忘录 | 备忘录只记载了 $F_s$ |
| $E$ | 常规规则 | 前面的记录无法证明前提 $N$ |

这份附注在第二行就未通过。换一份证书，用备忘录和特选规则，两行即可证明 $E$。驳回提交的证书只能说明这一次论证无效。若要驳倒“能推出 $N$”这一主张，需要给出一个 $N$ 为假的模型。

## 两种可以独立核验的证据 {#replay}

::: compute 核验提交的推导行与候选世界
```python
sources = {'photo':'P', 'memo':'F'}
rules = {'ordinary':('NP','E'), 'feature':('F','E'), 'index':('E','I'),
         'copy':('I','J'), 'back':('J','I')}
atoms = set('NPFEIJ')

def proof(goal, lines):
    known = set()
    for number,(atom,reason) in enumerate(lines, 1):
        if reason in sources:
            valid = sources[reason] == atom
        elif reason in rules:
            body, head = rules[reason]
            valid = head == atom and set(body) <= known
        else:
            valid = False
        if not valid:
            return f'bad line {number}'
        known.add(atom)
    return 'valid' if lines and lines[-1][0] == goal else 'wrong goal'

def model(true_atoms):
    return (set(sources.values()) <= true_atoms <= atoms
            and all(not set(body) <= true_atoms or head in true_atoms
                    for body,head in rules.values()))

def countermodel(query, true_atoms):
    return query in atoms and model(true_atoms) and query not in true_atoms

bad = [('P','photo'), ('N','memo'), ('E','ordinary')]
good = [('F','memo'), ('E','feature')]
print(proof('E',bad), proof('E',good))
print(proof('J',[('I','back'), ('J','copy')]))
for candidate in ['PFE', 'PFEIJ', 'NPFEIJ']:
    print(candidate, model(set(candidate)), countermodel('N',set(candidate)))
assert proof('I',good) == 'wrong goal'
assert proof('E',[('P','photo'), ('E','ordinary')]) == 'bad line 2'
assert not countermodel('E', set('PFEIJ'))
```
```output
bad line 2 valid
bad line 1
PFE False False
PFEIJ True True
NPFEIJ True False
```
两列布尔值依次回答候选赋值是否为模型，以及它能否反驳“可推出 $N$”。候选字符串恰好列出所有真原子式。`PFE` 漏掉了必需的索引标签。`PFEIJ` 补上标签，并使 $N$ 为假。全真赋值也是模型，且使 $N$ 为真。这两个见证共同说明北区关联未知。
:::

## 还有什么没有核验？ {#trust}

可以按行号归纳来说明证明核验程序的可靠性。通过核验的来源属于给定事实，通过核验的规则都有前面已证实的前提。因此，给定知识库的任一模型都必须使最后一行为真。即使生成证明的程序出过错，这一论证对通过核验的证书仍然成立。反模型核验无需推导顺序，只需在同一个候选赋值下检查全部来源和规则。

两种核验都依赖给定的来源断言、规则抄录和命题适用范围。若备忘录事先就关联到了错误的藏品编号，一份关于其他藏品的备忘录也可能通过核验。应随证书保存快照编号、藏品编号和来源引用。纠正记录后，用修订后的输入重放证明，或重新推导一份证明。

## 练习 {#exercises}

:::: exercise 延长最短证明 {#ex-6-1} ★
给 `good` 追加推导行来证明 $J$。在给定来源下，证明 $J$ 的有效证书最少需要几行？
::: solution
先用索引规则追加 $I$，再用复制规则追加 $J$。四行足够。第一次得到 $J$ 前必须已有 $I$，首次进入这两个索引需要 $E$。由于没有办法推出 $N$，要得到资格就必须用备忘录中的事实。
```check
choices = [('', 'P'), ('', 'F'), ('NP','E'), ('F','E'), ('E','I'), ('I','J'), ('J','I')]
reachable = {frozenset()}
first = []
for length in range(1,5):
    reachable = {known | {head} for known in reachable for body,head in choices if set(body) <= known}
    first.append(any('J' in known for known in reachable))
same(first, [False, False, False, True])
holds(frozenset('FEIJ') in reachable)
```
:::
::::

:::: exercise 修补候选反模型 {#ex-6-2} ★★
同事提交 `PF` 作为“可推出 $E$”的反模型。能否在保持 $E$ 为假的同时将其补全？
::: solution
只要 $F_s$ 为真，特选规则就要求 $E$ 为真。备忘录又要求 $F_s$ 为真。其余原子式无论怎样赋值，都不可能使某个模型中的 $E$ 为假。
```check
holds(not any(f and (not f or e) and not e for f in [0,1] for e in [0,1]))
```
:::
::::

:::: exercise 撤回备忘录 {#ex-6-3} ★★★
只保留照片来源。给出两个模型，证明入选资格现在未知。旧证明还能通过吗？
::: solution
一个模型仅让 $P$ 为真，另一个恰好让 $N,P,E,I,J$ 为真。二者都满足剩余来源和全部规则，却对资格给出不同答案。旧证明第一行引用的备忘录已经找不到了。
```check
holds(all('P' in row and all(not set(body)<=set(row) or head in row for body,head in [('NP','E'),('F','E'),('E','I'),('I','J'),('J','I')]) for row in ['P','NPEIJ']) and {'E' in row for row in ['P','NPEIJ']}=={True,False})
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪种问题会使推导行无效？
- [x] 引用的前提仅在后面出现。
- [ ] 另有更短的有效证明。
- [ ] 另一条规则也能推出相同结论。
> 每行只能依赖已获证明的命题。

? 什么足以反驳“可推出 $N$”？
- [ ] 一次失败的证明尝试
- [ ] 一个违反备忘录的赋值
- [x] 一个使 $N$ 为假的模型
> 模型必须满足整个知识库，只要它使所提结论为假即可。

? 重放证明后，哪一项仍需另行核查？
- [ ] 每条所引规则的规则头是否正确
- [x] 备忘录是否关联到了正确的藏品
- [ ] 最后一行是否为指定目标
> 核验程序相信所给档案确实属于这件藏品。
```
