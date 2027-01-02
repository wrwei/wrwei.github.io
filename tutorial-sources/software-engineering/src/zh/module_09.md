---
title: 改变写法，不改变答案
part: 4
minutes: 80
needs: "[重构与可观察的变化之间的区别](module_04_ZH.html#preserve)、Python 函数"
lead: 计价函数里的全部规则，已经没有人说得清了，而社团又想加一种新的优惠。动它之前，先记下它现在做些什么。
goals:
  - 用特征测试记录旧代码的行为
  - 小步改进代码，每走一步都比较一次
  - 旧的行为看上去像错误时，决定该怎么办
---

## 没有人愿意碰的函数 {#old}

排练室每半小时 5 欧元，晚间 8 欧元，周末一律加价五分之一。会员便宜十分之一，另外还有最低价。社团以为规则就是这样。计算价格的函数在六年里越长越大，由几乎相同的两半组成。

现在年轻人要付半价。这条规则放在哪里？两半都加吗？放在最低价之前还是之后？其他一切会保持不变吗？

最稳妥的回答是：不在这种状态下改动这个函数。先改进它的写法，不改变任何答案，模块 4 把这叫做**重构**。然后在一处加上新规则。

可是，没有人知道全部规则，又怎么知道答案没有变？问函数自己。用许多输入运行它，把答案保存下来。与这些记录下来的答案作比较的测试，叫做**特征测试**。它不说什么是对的，只说现在是什么样子。

## 记录，改动，比较 {#record}

一条预约有 1,176 种可能的时间，可以在一周 7 天中的任何一天，顾客有 2 类。

::: example 能全部试一遍吗？
开始和结束是 49 个边界中两个不同的边界，所以共有 $\frac{49\cdot48}2=1{,}176$ 对。再乘以 7 天，以及会员和非会员两类，就是 $1{,}176\cdot7\cdot2=16{,}464$ 种输入。计算机一会儿就能全部算完。
```check
same(Rational(49*48,2),1176); same(1176*7*2,16464)
```
:::

脚本里有旧函数，所有价格都以欧分为单位。下面是一个更短的版本，把两半合成了一份。两者一致吗？

::: compute 两半合而为一
```python
def old_price(start, end, day, member):
    total = 0
    if day < 5:
        for slot in range(start, end):
            if slot >= 36:
                total = total + 800
            else:
                total = total + 500
        if member:
            total = total - total//10
        if total < 1000:
            total = 1000
    else:
        for slot in range(start, end):
            if slot > 36:
                total = total + 960
            else:
                total = total + 600
        if member:
            total = total - total//10
        if total < 1200:
            total = 1200
    return total

INPUTS = [(start, end, day, member) for start in range(48) for end in range(start + 1, 49)
          for day in range(7) for member in (False, True)]
recorded = {one: old_price(*one) for one in INPUTS}

def compare(price):
    """List the inputs for which a new version gives another answer."""
    return [one for one in INPUTS if price(*one) != recorded[one]]

def shorter(start, end, day, member):
    weekend = day >= 5
    evening = sum(slot >= 36 for slot in range(start, end))
    total = 500*(end - start - evening) + 800*evening
    if weekend:
        total = total*6//5
    if member:
        total -= total//10
    return max(total, 1200 if weekend else 1000)

different = compare(shorter)
print(f"{len(INPUTS)} inputs, {len(different)} answers differ")
print("days:", sorted({day for _, _, day, _ in different}))
print("all contain slot 36:", all(start <= 36 < end for start, end, _, _ in different))
start, end, day, member = different[0]
print(f"for example slots {start} to {end} on day {day}:",
      old_price(start, end, day, member), "became", shorter(start, end, day, member))
```
```output
16464 inputs, 1772 answers differ
days: [5, 6]
all contain slot 36: True
for example slots 0 to 37 on day 5: 22200 became 22560
```
:::

原来那两半并不相同。平日，晚间从时段 36 开始，也就是 18:00。周末，旧代码写的是 `> 36`，晚间要晚半个小时才开始。匆匆读过这个函数的人，都会漏看这一个符号，比较却没有漏掉。

## 是规则还是错误？ {#decide}

也许有人打错了字。也许几年前社团商定过，周末六点半之前应该便宜一些。代码没法告诉你。所以，不要顺手把它改掉。否则有 1,772 种预约的价格会变，而你的提交信息却写着什么都没有改变。

依次做三件事。

1. **保留答案，给它起个名字。** 下一个版本有一行专门说明，平日和周末的晚间各从什么时候开始。
2. **去问。** 把输出中的例子拿给社团看。由社团来决定，你把决定记下来。
3. **单独修改。** 如果社团希望每天的时间都一样，那就是另一次小改动，有自己的测试和自己的提交信息。

为了节省篇幅，下一个脚本里的 `old_price` 写得更短。它已经与长的版本比较过，16,464 个答案全都相同。在你自己的工作中，应该把记录下来的答案存进文件，这样旧函数不在了，答案还在。

::: compute 给古怪之处起个名字，再加上优惠
```python
def old_price(start, end, day, member):
    rate, late, least = (500, 800, 1000) if day < 5 else (600, 960, 1200)
    first = 36 if day < 5 else 37               # the same answers as the long version
    total = sum(late if slot >= first else rate for slot in range(start, end))
    return max(total - total//10 if member else total, least)

INPUTS = [(start, end, day, member) for start in range(48) for end in range(start + 1, 49)
          for day in range(7) for member in (False, True)]
recorded = {one: old_price(*one) for one in INPUTS}

EVENING = {"week": 36, "weekend": 37}           # slot 36 at the weekend: ask the club

def price(start, end, day, member, young=False):
    weekend = day >= 5
    first = EVENING["weekend" if weekend else "week"]
    evening = sum(slot >= first for slot in range(start, end))
    total = 500*(end - start - evening) + 800*evening
    if weekend:
        total = total*6//5
    if member:
        total -= total//10
    if young:
        total //= 2
    return max(total, 1200 if weekend else 1000)

print("old rules, answers that differ:", sum(price(*one) != recorded[one] for one in INPUTS))
print("20 to 24 on day 0, guest:", price(20, 24, 0, False), " young:", price(20, 24, 0, False, True))
print("20 to 22 on day 0, guest:", price(20, 22, 0, False), " young:", price(20, 22, 0, False, True))
```
```output
old rules, answers that differ: 0
20 to 24 on day 0, guest: 2000  young: 1000
20 to 22 on day 0, guest: 1000  young: 1000
```
:::

有了名字，16,464 个旧答案又全都一样了。新规则只写在一处，它还引出了一个在旧代码里会被掩盖的问题：排练时间很短时，年轻人和其他人一样，付的是最低价。这是有意的吗？再去问一问。

## 小步前进，以及该记录什么 {#steps}

一口气全部改写，很有诱惑力。然后比较失败了，有 1,772 处不同，你就得在四十行新代码里找原因。如果每次只改一处就比较，原因就在刚做的那次改动里。每一步都保存为一次提交。走错了，就退回一步，而不是退回起点。

很多时候没法把所有输入都试一遍。函数的参数可能是文本或日期，它还可能会寄信。这时就抽取样本，而且要用心挑选。随机输入能发现影响面很广的差别，却几乎碰不到只影响三种情形的规则。所以还要加上：旧代码中每个比较式的边界，最小和最大的值，以及最近几个月的真实输入。

::: widget name=sample-answers
选一个改写时可能发生的失误。它改变了 16,464 个答案中的多少个？要有 95% 的概率发现它，需要多少个随机输入？哪个失误需要最多，哪个输入能立刻暴露它？（周末最低价写成 11.90 欧元，需要 186 个，而星期六上午的半小时就能立刻暴露它。）只改变四个答案的失误不在列表里，[有一道练习](#ex-9-3)会谈到它。
:::

## 练习 {#exercises}

:::: exercise 测试说明了什么 {#ex-9-1} ★
你改动之后，一个特征测试失败了。说出三种可能的原因。在哪些情况下，新代码是对的？
::: solution nocheck
你在新代码里犯了错。或者旧代码里有错，而你在没有察觉的情况下修好了它。或者记录下来的答案取决于别的东西，例如今天的日期，于是即使不作任何改动也会失败。第二种情况下，新代码可能是对的，但这仍然不是重构。第三种情况下，新代码也可能是对的，而测试需要一个固定的日期。把修复与改变写法分开，并去问依赖这个答案的人。
:::
::::

:::: exercise 核对那个意外的数 {#ex-9-2} ★★
不用脚本，核对 1,772 这个数。有多少对开始和结束包含时段 36？在含有这些时间的输入中，为什么有四个不在差别清单里？
::: solution
开始是 0 到 36 之一，结束是 37 到 48 之一，共 $37\cdot12=444$ 对。再乘以周末的 2 天和 2 类顾客，就是 1,776 种输入。从 36 到 37 的预约，旧版本算出 600 欧分，新版本算出 960 欧分。两者都低于 1,200 的最低价，所以答案相同。这涉及 2 天和 2 类顾客，于是 $1{,}776-4=1{,}772$。
```check
same(37*12,444); same(444*4,1776)
def o_(s_,e_,d_,m_,w_=37):
    r_, l_, t_ = (500,800,1000) if d_<5 else (600,960,1200)
    x_ = sum(l_ if k_>=(36 if d_<5 else w_) else r_ for k_ in range(s_,e_)); return max(x_-x_//10 if m_ else x_,t_)
all_ = [(s_,e_,d_,m_) for s_ in range(48) for e_ in range(s_+1,49) for d_ in range(7) for m_ in (0,1)]
same(sum(o_(*i_)!=o_(*i_,w_=36) for i_ in all_),1772)
```
:::
::::

:::: exercise 一百个随机输入 {#ex-9-3} ★★
有人从 16,464 种输入中随机取 100 个，来测试第一次改写。差别没被发现的可能性有多大？如果一个失误只改变 4 种输入呢？
::: solution
一个输入能暴露这处差别的概率是 $1{,}772/16{,}464\approx10.8\%$。100 个全都漏掉的概率约为 $0.892^{100}\approx0.001\%$。对只改变 4 种输入的失误，这个概率是 $(1-4/16{,}464)^{100}\approx97.6\%$。所以，大量随机输入擅长发现影响面广的错误，而对付影响面窄的错误，需要的是边界。
```check
rounds(100*Rational(1772,16464),'10.8'); rounds(100*(1-1772/16464)**100,'0.001'); rounds(100*(1-4/16464)**100,'97.6')
```
:::
::::

:::: exercise 在最低价之前还是之后？ {#ex-9-4} ★★
新函数里，年轻人的优惠放在最低价之前。有人把这一行移到了 `max(...)` 之后。在平日，年轻的非会员有哪些预约的价格会改变？这是重构吗？
::: solution
这不是重构，因为答案变了。移动之前，年轻的非会员支付 $\max(t/2,1000)$ 欧分，移动之后支付 $\max(t,1000)/2$ 欧分。$t\ge2000$ 时，两者都是 $t/2$。$t$ 更小时，前者是 1,000，后者是 $\max(t,1000)/2$，在 500 与 1,000 之间。所以，凡是全价低于 20 欧元的预约都变便宜了。白天是不超过三个时段的预约，晚间是不超过两个时段的预约。
```check
b_ = lambda t_: max(Rational(t_,2),1000); a_ = lambda t_: max(t_,1000)/Integer(2)
holds(all((b_(t_)!=a_(t_))==(t_<2000) for t_ in range(500,6000,100)))
same([500*3<2000,500*4<2000,800*2<2000,800*3<2000],[True,False,True,False])
```
:::
::::

## 自测 {#quiz}

```quiz
? 特征测试说明了什么？
- [ ] 旧代码是对的
- [x] 对记录过的输入，新代码给出的答案与旧代码相同
- [ ] 代码容易读懂
> 它记录的是现状，而不是应有的样子。

? 重构时，你在旧代码里发现了一个错误。该怎么办？
- [ ] 在同一次改动中修好，并顺便提一句。
- [x] 保留原有行为，给它起个名字，去问，再用单独的改动修好它。
- [ ] 撤销重构。
> 否则，没有人分得清哪些答案是有意改变的。

? 为什么每走一小步都要比较？
- [x] 这样，出现的差别就来自刚刚改动的那一处。
- [ ] 比较会更快。
- [ ] 测试总是越多越好。
> 改了四十行之后再比较，你又得到处去找。
```
