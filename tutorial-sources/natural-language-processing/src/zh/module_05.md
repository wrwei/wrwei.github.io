---
title: 寻找最优的合法地名标签序列
part: 2
minutes: 65
needs: 模块 4 的 BIO 标签和模块 2 的前缀推理
lead: 标注器很想把 Garden 标成延续，可前一个词更倾向于留在地名外。应改掉 Garden 的标签，还是回头重新考虑前一个词？
goals:
  - 区分局部证据和转移约束
  - 计算各末尾标签对应的最优前缀
  - 用穷举核对维特比解码
---

## 局部最优发生冲突 {#scores}

消息 `Tea Garden hours` 有三个词元。假设模型给每个词元打出以下分数。这些数值是为测试解码器而设，越高表示越支持该标签，不要求和为一。每开始一个新地名就扣掉代价 $c=1$，即每个 `B` 扣一次。其他合法转移无代价。违反[严格 BIO](module_04_ZH.html#valid) 的路径一律排除。

| 词元 | B | I | O |
| --- | --- | --- | --- |
| Tea | 2 | 0 | 3 |
| Garden | 2 | 5 | 1 |
| hours | 0 | 0 | 3 |

逐个位置独立选调整后的最高分，结果 `OIO` 不合法。一种快速修正是把中间的延续改成开始，得到 `OBO`，分数为 $3+(2-1)+3=7$。若改第一个标签，得到 `BIO`，分数为 $(2-1)+5+3=9$。两种修正都合法，第二种还原了整个地名。

## 前缀必须记住什么？ {#state}

如果在首词处只保留分数最高的前缀，就会丢掉后面需要的开始标签。应当**按末尾标签分别**保留最优前缀。同一位置上以同一标签结尾的两个前缀，下一步允许的选择完全相同。接上同一段后缀，二者增加的分数也相同。因此可以丢弃分数较低的前缀，仍能达到全局最高分。

记 $e_t(y)$ 为位置 $t$ 上标签 $y$ 的局部分数，需要时已经扣掉新地名代价。令 $A(y)$ 为 $y$ 的合法前驱集合。维特比更新式为 $V_t(y)=e_t(y)+\max_{z\in A(y)}V_{t-1}(z)$。初始化一个虚拟的外部状态，分数为零，其余初始状态不可达。本例同分时对完整标签串按字母顺序取最前者，顺序为 B、I、O。

处理完 Tea，开始得一分，外部得三分。Garden 只能延续前面的开始，达到 $1+5=6$。若在此处重新开始，得 $3+1=4$，选外部也得四分。最后一个词离开地名，在六分上加三，得到上面那条九分路径。转移限制如何配合学习得到的分数，可参阅[实体标注的约束解码研究](https://aclanthology.org/2020.findings-emnlp.166/)。

## 观察相互竞争的路径 {#trace}

::: widget name=garden-tags
每格显示到该词元为止、以该标签结尾的最高累计分数。把新地名代价先升到三，再升到四。观察最后一个外部格子及通向它的勾号。重置后再降低 Garden 的延续分数。
:::

## 核对所有短序列 {#verify}

::: compute 用全部二十七个标签串核对前缀表
```python
from itertools import product

tags = "BIO"
rows = [dict(B=2, I=0, O=3), dict(B=2, I=5, O=1), dict(B=0, I=0, O=3)]

def choose(options):
    return min(options, key=lambda pair: (-pair[0], pair[1]))

def decode(cost):
    best = {"O": (0, "")}
    for row in rows:
        current = {}
        for tag in tags:
            candidates = []
            for prev, (score, path) in best.items():
                if tag == "I" and prev == "O":
                    continue
                gain = row[tag] - cost*(tag == "B")
                candidates.append((score+gain, path+tag))
            if candidates:
                current[tag] = choose(candidates)
        best = current
    return choose(best.values())

legal = ["".join(p) for p in product(tags, repeat=len(rows))
         if p[0] != "I" and "OI" not in "".join(p)]
print(len(legal))
for cost in range(6):
    brute = choose((sum(row[tag] for row, tag in zip(rows, path))
                    - cost*path.count("B"), path) for path in legal)
    assert decode(cost) == brute
    print(cost, *brute)
```
```output
13
0 10 BIO
1 9 BIO
2 8 BIO
3 7 BIO
4 7 OOO
5 7 OOO
```
只有三个位置时，枚举 $3^3$ 个标签串很容易。对 $T$ 个位置、$K$ 种标签，递推最多检查 $TK^2$ 次前驱转移。实验为了便于检查平局，复制了整个标签串。大规模解码时可每格只记一个前驱，从末尾的胜者向前回溯。若还要保持完整标签串的平局规则，就需同时跟踪前缀顺序。
:::

## 练习 {#exercises}

:::: exercise 核对非法的局部最优结果 {#ex-5-1} ★
采用初始代价，各位置独立取最高分再相加是多少？为什么解码器给出的分数更低？
::: solution
总和为 $3+5+3=11$。前两个选择要求从外部直接转到延续。最优合法路径在 Tea 上让出了两分。
```check
same(max(1,0,3)+max(1,5,1)+max(-1,0,3),11)
```
:::
::::

:::: exercise 给新地名定价 {#ex-5-2} ★★
`BIO` 和 `OOO` 在什么代价下打平？按规则谁胜出？
::: solution
比较 $10-c$ 和七，在 $c=3$ 时打平。首字母 B 排在 O 前面，所以包含地名的路径胜出。穷举还验证了没有第三条路径得分更高。
```check
same([2+5+3-3,3+1+3],[7,7])
```
:::
::::

:::: exercise 不列举也能数出合法串 {#ex-5-3} ★★★
两个位置时，有两条合法前缀以外部结尾，三条在地名内结尾，开始标签也算在内。三个位置一共有多少合法串？
::: solution
两个外部前缀各能接两种标签，另三个前缀各能接三种，共 $2(2)+3(3)=13$。这也是实验输出的第一行。
```check
same(sum(p[0]!="I" and "OI" not in p for p in (a+b+c for a in "BIO" for b in "BIO" for c in "BIO")),13)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么同一位置要保留多条前缀？
- [ ] 每个前缀都是一条新训练样本。
- [ ] 所有前缀的得分相同。
- [x] 末尾标签不同，允许的延续也可能不同。
> 只有处在地名内的前缀才允许接延续标签。

? 首词处哪一格不可达？
- [ ] O
- [x] I
- [ ] B
> 此前没有地名可供延续。

? 在这些输入上，与穷举一致说明了什么？
- [x] 解码器按给定分数和平局规则找到了最优合法串。
- [ ] 这些分数总能找出真实地名。
- [ ] 预测分数就是概率。
> 合法的最优解仍可能与参考标注不一致。
```
