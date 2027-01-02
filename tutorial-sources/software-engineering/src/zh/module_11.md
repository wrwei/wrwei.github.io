---
title: 四十个不是你写的软件包
part: 4
minutes: 80
needs: "模块 2 和模块 9、Python 字典和元组"
lead: 星期一，预约服务在新服务器上启动不了。你们谁也没有改过一行代码。改代码的是别人，而安装程序没有询问就把新版本取了回来。
goals:
  - 读懂版本号和版本范围，并说出它们承诺了什么
  - 解释一组软件包为什么可能无解
  - 用锁定文件固定版本，并有意识地更新
---

## 谁也没有改过什么 {#nobody}

预约服务用一个名为 `calendar` 的软件包来处理星期和节假日，用另一个名为 `mailer` 的软件包来发送确认邮件。两者都用到第三个软件包 `timezone`，而团队里没有人听说过它。

星期五一切正常。星期一，有人架设了一台新服务器，按同一份清单安装，启动时却报错了。清单上写着：`calendar` 从 2.0 起、低于 3，`mailer` 从 1.4 起、低于 2。星期日，`calendar` 发布了 2.2 版，其中有一个被服务调用的函数改了名字。所以，同一份清单在星期一的含义，与星期五已经不同了。

一个项目很快就会有四十个这样的**依赖**，其中大多数是你的软件包所使用的软件包。它们替你省下了好几年的工作，同时也意味着，有四十群陌生人能改变你的程序。

## 版本号承诺了什么 {#numbers}

许多软件包遵循[语义化版本](https://semver.org)。一个版本有三个数，例如 2.1.4。

- **最后**一个数，在修复问题时增加。
- **中间**一个数，在增加新功能时增加，而原有的功能仍然可用。
- **第一个**数，在原来可用的东西可能不再可用时增加。

所以，能用 2.1 运行的程序，用 2.3 也应该能运行，用 3.0 则可能失败。因此人们要求的是一个范围，例如“至少 2.0 且低于 3”。它放修复进来，把大的变化挡在外面。

第一个数还是 0 的时候，这个承诺尚未生效，每个新版本都可能弄坏某些东西。而且这是人的承诺，不是定律。在我们的故事里，`calendar` 的作者本应把新版本叫做 3.0。所以，版本范围说的是你希望怎样，你的测试说的才是实际怎样。

## 怎么配都不合适的时候 {#solve}

每个软件包都带来自己的范围。在 Python 中，大家必须就 `timezone` 的**同一个**版本达成一致，因为一个程序只能载入一个版本。（有些别的语言允许多个版本并存。）安装程序会寻找一个让大家都满意的选择，而有时根本没有。

脚本会试遍全部 $3\cdot2\cdot3=18$ 种选择，留下满足所有范围的那些。在 Python 中，`A | B` 把两个字典合并起来，如果某个键两边都有，以 `B` 为准。

```check
same(3*2*3,18)
```

::: compute 为每个软件包选一个版本
```python
from itertools import product

# What each version asks of other packages: at least the first version, below the second.
PACKAGES = {
    "calendar": {(2, 0): {"timezone": ((1, 0), (2, 0))},
                 (2, 1): {"timezone": ((2, 0), (3, 0))},
                 (2, 2): {"timezone": ((2, 1), (3, 0))}},
    "mailer": {(1, 4): {"timezone": ((1, 0), (2, 0))},
               (1, 5): {"timezone": ((1, 3), (3, 0))}},
    "timezone": {(1, 3): {}, (2, 0): {}, (2, 1): {}}}
BOOKING = {"calendar": ((2, 0), (3, 0)), "mailer": ((1, 4), (2, 0))}

def solutions(wishes, packages):
    """All choices in which every range is respected, the newest versions last."""
    names, found = list(packages), []
    for versions in product(*packages.values()):
        chosen = dict(zip(names, versions))
        ranges = [wishes] + [packages[name][chosen[name]] for name in names]
        if all(low <= chosen[name] < high for asks in ranges for name, (low, high) in asks.items()):
            found.append(chosen)
    return found

def show(chosen):
    return ", ".join(f"{name} {a}.{b}" for name, (a, b) in chosen.items())

everything = solutions(BOOKING, PACKAGES)
print(len(everything), "of 18 choices fit. The newest:", show(everything[-1]))
old_mailer = BOOKING | {"mailer": ((1, 4), (1, 5))}        # 1.5 has a fault, so stay below it
print("with mailer below 1.5:", [show(chosen) for chosen in solutions(old_mailer, PACKAGES)])
both = old_mailer | {"calendar": ((2, 1), (3, 0))}         # and we need a function from 2.1
print("and calendar from 2.1 on:", solutions(both, PACKAGES) or "no solution")
```
```output
5 of 18 choices fit. The newest: calendar 2.2, mailer 1.5, timezone 2.1
with mailer below 1.5: ['calendar 2.0, mailer 1.4, timezone 1.3']
and calendar from 2.1 on: no solution
```
:::

最后一个要求看上去很平常：我们想让一个软件包旧一点，另一个新一点。但旧的 `mailer` 需要 `timezone` 1，新的 `calendar` 需要 `timezone` 2。两者都没有错，也都没有提到对方。这种形状叫做**菱形依赖**，因为从你的程序到同一个软件包有两条路。

能怎么办？找一个已经修好故障的 `mailer` 版本。暂时不用那个新功能。或者去问 `mailer` 的作者，它能不能与 `timezone` 2 一起运行。你也可以强迫安装程序忽略某个范围。那样的话，程序也许能启动，等到用上不合适的那部分时才会失败。

::: widget name=diamond
自己选择三个版本。18 种选择中，哪些能满足图中的两个范围？把 mailer 设为 1.4，试着用上最新的 calendar。哪两个版本永远无法一起使用？（有五种选择合适。mailer 1.4 与 calendar 2.1 和 2.2 都配不上。）
:::

## 写下你手里有什么 {#lock}

版本范围说的是哪些可以接受，没有说你测试过的是哪些。为此还有第二个文件，叫做**锁定文件**。工具会把四十个软件包各自的确切版本写进去，往往还附上内容的[散列](../cybersecurity/module_02_ZH.html#hash)，也就是一枚简短的“指纹”。在 Python 中，uv 和 Poetry 会写出这样的文件。如果只用 `pip`，至少可以在测试之后用 `pip freeze > requirements.txt` 记下各个版本。凡是按它安装的人，得到的都是同样的软件包，无论是在新服务器上、在你的笔记本电脑上，还是在一年之后。

::: compute 同一份清单，不同的两天
```python
from itertools import product

RANGE = ((2, 0), (3, 0))
PUBLISHED = {"Friday": [(2, 0), (2, 1)], "Monday": [(2, 0), (2, 1), (2, 2)]}

def newest(available):
    low, high = RANGE
    return max(version for version in available if low <= version < high)

lock = newest(PUBLISHED["Friday"])              # written on the day the tests passed
for day, available in PUBLISHED.items():
    print(f"{day}: from the range {newest(available)}, from the lock file {lock}")

def month(packages, chance):
    """The probability that at least one package brings an update that breaks something."""
    return 1 - (1 - chance)**packages
for packages in (5, 40, 200):
    # .0% prints a share as a percentage without decimals.
    print(f"{packages:3} packages, 1% each: trouble in {month(packages, 0.01):.0%} of all months")
```
```output
Friday: from the range (2, 1), from the lock file (2, 1)
Monday: from the range (2, 2), from the lock file (2, 1)
  5 packages, 1% each: trouble in 5% of all months
 40 packages, 1% each: trouble in 33% of all months
200 packages, 1% each: trouble in 87% of all months
```
:::

1% 这个数是虚构的，并且假定各个软件包是否出问题互不相干。单独看，每个软件包都很可靠。可是有了四十个，仍然每三个月就有一个月会出问题。锁定文件并不能防止这一点，它决定的是问题**什么时候**发生。没有它，麻烦出现在有人架设服务器的那一天。有了它，麻烦出现在你更新的时候，手边有时间，也有测试。

但也不要把锁定文件搁上一年不管。旧版本有[已知的漏洞](../cybersecurity/module_01_ZH.html#estimates)，而且一次大跨度的升级比许多次小升级更难。所以，每隔一两周更新一次；如果出了问题，就改为每次只更新一个软件包。运行所有测试，尤其是那些[记录下来的答案](module_09_ZH.html#record)。然后像其他改动一样，写好提交信息，保存新的锁定文件。

## 该不该再加一个？ {#choose}

下一个依赖只是一行字，却可能留上十年。先问四个问题。你需要的那部分，自己写要多久？谁在维护这个软件包，最近一次更改是什么时候？它会带来多少别的软件包？将来你又怎样摆脱它？

最后一个问题，[模块 2](module_02_ZH.html#responsibilities) 已经给出了答案：只在一个地方调用这个软件包，并用你自己的函数把它包起来。这样，即使 `calendar` 改变或消失，你也只需要改一个文件。

## 练习 {#exercises}

:::: exercise 在范围之内还是之外？ {#ex-11-1} ★
一个程序要求某个软件包从 1.4 起、低于 2。版本 1.3.9、1.4.0、1.10.2 和 2.0.0 中，哪些可以安装？有人把版本当作文本来比较，会出什么问题？
::: solution
可以安装 1.4.0 和 1.10.2。当作文本时，“1.10.2”排在“1.4.0”之前，因为字符 1 排在 4 之前，于是最新的版本会被拒绝。应该像 Python 的元组那样，把各个数逐个比较。
```check
v_ = [(1,3,9),(1,4,0),(1,10,2),(2,0,0)]
holds([x_ for x_ in v_ if (1,4)<=x_<(2,)]==[(1,4,0),(1,10,2)]); holds('1.10.2'<'1.4.0' and (1,10,2)>(1,4,0))
```
:::
::::

:::: exercise 所有的解 {#ex-11-2} ★★
手工找出第一个脚本的五个解。从 `timezone` 开始，因为另外两个都依赖它。为什么这是一个好的起点？
::: solution
`timezone` 为 1.3 时，只有 `calendar` 2.0 合适，两个 `mailer` 都可以，共两个解。为 2.0 时，只有 `calendar` 2.1 和 `mailer` 1.5 合适，共一个解。为 2.1 时，`calendar` 2.1 和 2.2 都合适，各配 `mailer` 1.5，共两个解。这是一个好的起点，因为每选定一个 `timezone`，就一下子排除了其余的大部分。受到的限制最多的软件包，选择的余地最小。
```check
C_ = {(2,0):((1,0),(2,0)),(2,1):((2,0),(3,0)),(2,2):((2,1),(3,0))}; M_ = {(1,4):((1,0),(2,0)),(1,5):((1,3),(3,0))}
ok_ = [(t_,c_,m_) for t_ in ((1,3),(2,0),(2,1)) for c_ in C_ for m_ in M_ if C_[c_][0]<=t_<C_[c_][1] and M_[m_][0]<=t_<M_[m_][1]]
same([sum(o_[0]==t_ for o_ in ok_) for t_ in ((1,3),(2,0),(2,1))],[2,1,2])
```
:::
::::

:::: exercise 一年一次还是每月一次？ {#ex-11-3} ★★
四十个软件包中的每一个，在任何一个月发布破坏性更新的概率都是 1%。一个团队每月更新，另一个每年更新一次。平均来说，每个团队一次会碰上多少个破坏性更新？为什么第二个团队并没有省下工作？
::: solution
第一个团队一次碰上 $40\cdot0.01=0.4$ 个，所以大多数月份都很平静。第二个团队在一天之内碰上 $12\cdot0.4=4.8$ 个。一年下来，两个团队要处理的数目相同。但五处同时出问题，会互相掩盖，没有人知道哪个软件包造成了哪处失败。第一个团队最多还能提前十一个月得到安全漏洞的修复。
```check
same(40*Rational(1,100),Rational(2,5)); same(12*Rational(2,5),Rational(48,10)); rounds(100*(1-0.99**40),'33'); rounds(100*(1-0.99**200),'87'); rounds(100*(1-0.99**5),'5')
```
:::
::::

:::: exercise 锁定文件里的陌生人 {#ex-11-4} ★★
一位同事更新了一个软件包，把新的锁定文件发给你评审。除了那个软件包之外，还有三个发生了变化，另外多了一个新的。你会问什么，又能自己检查什么？
::: solution nocheck
问一问其他变化是不是必要的。它们往往是随更新的软件包一起来的，那就没有问题。查一查新来的那个：由谁发布，从什么时候开始，有什么用。与知名软件包只差一个字母的名称，是一种已知的花招。用新的锁定文件运行测试。还要检查散列是否都在，因为如果某个版本背后的内容被调换，散列会发现。
:::
::::

## 自测 {#quiz}

```quiz
? 一个软件包从 2.3.1 变为 3.0.0。它的作者在告诉你什么？
- [ ] 它有许多新功能。
- [x] 原来可用的东西可能不再可用。
- [ ] 旧版本有故障。
> 第一个数预告的是破坏性的变化。升级之前先读说明。

? 锁定文件能做到、而版本范围做不到的是什么？
- [ ] 它能把故障挡在外面。
- [x] 它确保每个人安装的正是测试过的版本。
- [ ] 它会自动更新软件包。
> 版本范围描述的是哪些可以接受，锁定文件记录的是选定了什么。

? 两个软件包需要第三个软件包的不同版本。哪种说法是对的？
- [ ] 两者之一有故障。
- [ ] 安装程序应该取较新的版本。
- [x] 可能没有任何可行的选择，尽管每个软件包本身都没有问题。
> 冲突出在组合上。
```
