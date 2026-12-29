---
title: 项目：服务台要不要遮住地名？
part: 3
minutes: 85
needs: 模块 1 至 6 的线索计数、原文跨度与错误分析
lead: 露天草坪的英文名 Open Lawn 会干扰问路与开放时间的分类。用十条新消息比较两个完整系统。即使意图选对了，错误的高亮也可能让工作人员查错地点。
goals:
  - 把地名识别器接到意图分类器，预测时不用参考跨度
  - 统计放弃推荐卡片带来的复核工作量
  - 说明试用失败的原因，设计独立复测
---

## 先约定试用条件，再看消息 {#brief}

植物园服务台需要一条包含**起点、终点和意图**的建议。工作人员会按高亮文字查找相应的地点卡片。每条试用问题都只提到一个地名，只有一种意图。若系统不给建议，工作人员就从头人工处理，记为复核。只要给出的建议有一项不对，就算一次完整错误。

在查看结果之前，服务台规定**每种语言**的五条问题中至少要给出四条建议，而且整批**不能有错误建议**。这些虚构的试用标准分别约束工作量和正确性。全部转人工虽然不会给错建议，却无法满足工作量要求。

## 固定两种方案 {#systems}

两套系统共用一份**地名词典**，记录已知地点的名字。词典包括 `Tea Garden`、`Pine Hall`、`Open Lawn` 及对应的中文名 `茶园`、`松厅`、`露天草坪`。在原文中按所列大小写直接匹配。英文名两端都不能紧贴其他 ASCII 字母，中文名允许紧邻其他字。使用不重叠匹配，结果必须恰好一处，否则转人工复核。用这个简单的提取器，可以单独考察改变分类器输入的影响。

**原文方案**把整个问题交给[线索分类器](module_03_ZH.html#fit)。**遮盖方案**复制一份问题，把预测出的地名替换成一个空格，再送入分类器。两者都保留原始偏移量用于显示。分类打平时都转人工复核。两种方案在预测时都不能读取参考答案。

## 打开测试表 {#test}

这里的编号只在本次试用内有效，合并记录时还要保存批次编号。运行实验前，先为每行写下预测的跨度和类别，或注明转人工复核。按语言提交两套结果、发生变化的编号和有理由的决定。以下新句子用来探查已知的失败情形。它们与开发样例共用词汇和句式，无法据此确定系统面对任意游客消息时的表现。

| 编号 | 消息 | 参考地名 | 意图 |
| --- | --- | --- | --- |
| E1 | Where exactly is Open Lawn? | Open Lawn | LOC |
| E2 | Is Open Lawn open today? | Open Lawn | HRS |
| E3 | Map of Tea Garden | Tea Garden | LOC |
| E4 | When is Pine Hall open? | Pine Hall | HRS |
| E5 | Tea Garden Annex hours? | Tea Garden Annex | HRS |
| Z1 | 请问茶园在哪？ | 茶园 | LOC |
| Z2 | 松厅今天几点开门？ | 松厅 | HRS |
| Z3 | 露天草坪在哪？ | 露天草坪 | LOC |
| Z4 | 请问松厅何时关门？ | 松厅 | HRS |
| Z5 | 露天草坪几点开放？ | 露天草坪 | HRS |

## 只改变送入分类器的文本 {#run}

两个类别的先验相同，每个线索概率的分母也都是十。对每条消息，两个得分都有公因子 $1/2$ 和 $10^{-m}$，其中 $m$ 是该输入保留的线索数。只比较平滑后分子的乘积即可。若换数据重新拟合，这些因子未必还能消去。

::: compute 把参考答案留在预测函数之外
```python
import re
from math import prod

places = re.compile(
    r"(?<![A-Za-z])(?:Tea Garden|Pine Hall|Open Lawn)(?![A-Za-z])"
    r"|茶园|松厅|露天草坪"
)
loc = {"where": 1, "map": 1, "在哪": 2}
hrs = {"hours": 1, "open": 1, "几点": 2}

def predict(text, mask):
    matches = list(places.finditer(text))
    if len(matches) != 1:
        return None
    i, j = matches[0].span()
    view = text[:i]+" "+text[j:] if mask else text
    features = [t for t in re.findall("[a-z]+|在哪|几点", view.casefold())
                if t in loc or t in hrs]
    a, b = (prod(row.get(t, 0)+1 for t in features) for row in (loc, hrs))
    if a == b:
        return None
    return i, j, "LOC" if a > b else "HRS"

cases = {
    "E1": ("Where exactly is Open Lawn?", (17,26,"LOC")),
    "E2": ("Is Open Lawn open today?", (3,12,"HRS")),
    "E3": ("Map of Tea Garden", (7,17,"LOC")),
    "E4": ("When is Pine Hall open?", (8,17,"HRS")),
    "E5": ("Tea Garden Annex hours?", (0,16,"HRS")),
    "Z1": ("请问茶园在哪？", (2,4,"LOC")),
    "Z2": ("松厅今天几点开门？", (0,2,"HRS")),
    "Z3": ("露天草坪在哪？", (0,4,"LOC")),
    "Z4": ("请问松厅何时关门？", (2,4,"HRS")),
    "Z5": ("露天草坪几点开放？", (0,4,"HRS")),
}

def audit(mask):
    offered = {"E": 0, "Z": 0}
    reviews, errors = [], []
    for key, (text, gold) in cases.items():
        result = predict(text, mask)
        if result is None:
            reviews.append(key)
            continue
        offered[key[0]] += 1
        if result != gold:
            errors.append((key, result))
    passed = min(offered.values()) >= 4 and not errors
    print(offered, reviews, errors, passed)

audit(False)
audit(True)
assert predict("Where is Tea Garden or Pine Hall?", True) is None
assert predict("Hours?", True) is None
```
```output
{'E': 4, 'Z': 4} ['E1', 'Z4'] [('E5', (0, 10, 'HRS'))] False
{'E': 5, 'Z': 4} ['Z4'] [('E5', (0, 10, 'HRS'))] False
```
各列依次是按语言统计的建议数、复核编号、错误建议及其预测值和总体决定。第一行用原文。只有 E1 发生变化。在这一行遮盖地名去掉了误导性的开放时间线索，E2 则仍保留地名后的线索词 `open`。Z4 使用了词表外的 `何时`，两个系统都按约定在打平时停止猜测。
:::

## 写下决定与修正后的测试 {#decision}

原文方案给出八条建议，七条正确。遮盖方案给出九条，八条正确。两者都满足工作量要求，却都没有通过试用。E5 指的是词典中缺少的另一处地点。两套系统都给出了较短的名字和正确的意图。若只检查已答问题的意图，就会漏掉这次失败。

请目录维护人员核实全名。把它放在同一起点的短名称之前，重新测试带后缀和不带后缀的情况。保留这批数据做回归测试。下一轮试用前先固定新规则，收集新问题，把同一请求的各种改写归为一组，每组只分配到开发集或测试集的一边。加入新地名、混合文字和涉及两个地方的消息。[CheckList 论文](https://aclanthology.org/2020.acl-main.442/)介绍了针对具体语言行为的测试方法。

## 练习 {#exercises}

:::: exercise 核查两处 open {#ex-7-1} ★
对 E2，遮盖前后线索模型分别给开放时间类多大的概率？
::: solution
该线索出现两次，赔率为四比一，得到 $4/5$。只剩一次时赔率为二比一，概率为 $2/3$。得分改变了，标签却不变。
```check
same([Rational(2**n,2**n+1) for n in (2,1)],[Rational(4,5),Rational(2,3)])
```
:::
::::

:::: exercise 报告两个不同的分母 {#ex-7-2} ★★
遮盖方案给出的建议有多少正确？全部消息中有多少得到了正确建议？
::: solution
正确建议八条，共给出九条，问题共十条。两个比例为 $8/9$ 和 $8/10$。把复核算成功会高估第二项。
```check
same([Rational(9-1,9),Rational(9-1,10)],[Rational(8,9),Rational(4,5)])
```
:::
::::

:::: exercise 遇到未知后缀时转人工 {#ex-7-3} ★★★
假设遮盖方案现在对 E5 不给建议，其他结果都不变。重放时能过关吗？能仅凭这一点批准变更吗？
::: solution
两种语言都只给出四条建议，错误为零。重放通过。由于这条规则是根据已知失败设计的，仍需新一轮试用。要纳入合法地名后跟普通名词的情况，检查新增规则造成多少不必要的复核。
```check
holds(min(5-1,4)>=4 and (1-1)==0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 遮盖方案返回哪套偏移量？
- [ ] 缩短后的分类器输入中的位置
- [x] 原始问题中的位置
- [ ] 词典中的字节位置
> 只有分类器读取遮盖的副本。

? 哪种错误导致两个系统都没通过？
- [x] E5 只识别出部分地名
- [ ] 中文建议数过少
- [ ] 遮盖后 E1 意图错误
> 少了后缀会让工作人员查到另一处地点的卡片。

? 重新划分数据时，哪些样例应留在同一边？
- [ ] 所有中文问题
- [ ] 只有预测错误的样例
- [x] 同一个请求的各种改写
> 两边都有近似副本会让泛化能力难以评估。
```
