---
title: 是哪次改动弄坏的？
part: 4
minutes: 75
needs: "模块 1 和模块 3、[提交](../git/lesson_04_ZH.html)、[二分查找](../cs/module_05_ZH.html#s2)"
lead: 上个月，预约服务还接受排练到午夜的预约，今天却拒绝了。这中间有 200 次改动，只要测试八次，就能找出是哪一次造成的。
goals:
  - 把一条投诉变成一个每次都会失败的小用例
  - 用对半分的办法，找出引入故障的那次改动
  - 说明对半分什么时候会给出错误的答案，以及怎样防范
---

## 先让它每次都失败 {#reproduce}

一个社团来信说，预约页面“又坏了”，并附上了一整天的请求。其中两个返回“busy”，这没有问题，还有一个返回“invalid”。你现在就可以开始读代码。但你不知道该找什么，改完之后也不知道到底有没有改好。

所以，先把故障**复现**出来：造一个每次运行都会失败的用例。写下输入是什么、本来应该发生什么、实际发生了什么。然后把用例变小。拿掉一部分，再运行一次。如果仍然失败，说明拿掉的部分与故障无关；如果通过了，就把它放回去，再试下一部分。

::: compute 缩小一条投诉
```python
def service(requests):
    """The current version. Returns the answer to each request of one day."""
    taken, answers = [], []
    for start, end in requests:
        if not 0 <= start < end < 48:
            answers.append("invalid")
        elif any(max(start, a) < min(end, b) for a, b in taken):
            answers.append("busy")
        else:
            taken.append((start, end))
            answers.append("accepted")
    return answers

def fails(requests):
    """Somebody gets "invalid" for a request that rule R1 from Module 1 allows."""
    return any(answer == "invalid" and 0 <= start < end <= 48
               for (start, end), answer in zip(requests, service(requests)))

complaint = [(30, 34), (20, 24), (34, 38), (33, 35), (38, 42), (24, 30), (42, 48), (41, 43)]
case, tries = complaint, 0
for request in complaint:
    smaller = [other for other in case if other != request]
    tries += 1
    if fails(smaller):
        case = smaller
print(f"{len(complaint)} requests, {tries} tries, left: {case}")     # f"{x}" puts the value of x into a text
print("expected: accepted   got:", service(case)[0])
```
```output
8 requests, 8 tries, left: [(42, 48)]
expected: accepted   got: invalid
```
:::

只剩下一个请求，它直接指向故障：在边界 48（也就是午夜）结束的排练被拒绝了，而规则 R1 是允许的。另外七个请求都是干扰。

把这个用例留作测试。今天它会失败，修好之后必须通过。它会一直留在测试集里，这样故障再回来时就会被发现。

## 把历史对半分 {#bisect}

比较式 `end < 48` 看起来有问题，你可以马上改掉。但有人这样写，总有原因，也许同一次改动还动了别的地方。所以，先问问历史：故障是什么时候引入的？

版本 0 来自上个月，接受这个请求。版本 200 是今天的，拒绝它。测试中间的那个版本。如果版本 100 是好的，故障就是在它之后引入的；如果它是坏的，故障就是在它这里或更早引入的。无论哪种情况，都有一半版本可以排除。这就是[二分查找](../cs/module_05_ZH.html#s2)。

::: example 要测试几次？
每次测试都把仍有嫌疑的改动减少一半。从 200 开始，依次最多剩下 100、50、25、13、7、4、2 和 1。一共是 8 次测试，因为 $2^7=128<200\le256=2^8$。对 100,000 次改动，17 次测试就够了。
```check
same([2**7<200<=2**8,2**16<100000<=2**17],[True,True]); same(ceiling(log(200,2)),8); same(ceiling(log(100000,2)),17)
```
:::

::: compute 找出第一个有故障的版本
```python
FIRST_BAD = 137                                 # known to this model and not to the search

def accepts_midnight(version):
    """Build the version and run the small case. Here the model just knows the answer."""
    return version < FIRST_BAD

good, bad, tested = 0, 200, []
while bad - good > 1:
    middle = (good + bad)//2
    tested.append(middle)
    if accepts_midnight(middle):
        good = middle
    else:
        bad = middle
print("tested:", tested)
print(f"version {good} is good, version {bad} is bad, {len(tested)} tests")
```
```output
tested: [100, 150, 125, 137, 131, 134, 135, 136]
version 136 is good, version 137 is bad, 8 tests
```
:::

这个循环始终守住一条承诺：`good` 是测试过并且通过的版本，`bad` 是测试过并且失败的版本。当两者相邻时，造成故障的就是它们之间的那次改动。

Git 的 [`git bisect`](https://git-scm.com/docs/git-bisect) 可以替你完成这项工作。把小用例写进项目之外的文件 `small_case.py`，因为旧版本里没有它；用例失败时，要让这个脚本报错退出。文件开头写上 `import sys` 和 `sys.path.insert(0, ".")`，这样它导入的就是当前文件夹里的版本。这里的 `v1.0` 代表好的版本。

```text
git bisect start
git bisect bad
git bisect good v1.0
git bisect run python ../small_case.py
git bisect reset
```

现在读一读那次改动。它的标题是“拒绝跨到第二天的预约”。有人想禁止超过午夜的预约，把本该写的 `<=` 写成了 `<`。知道了这一点，你就能修好它，而不会让旧问题回来。为两种情形各写一个测试：一个请求在 48 结束，另一个在 49 结束。

## 对半分失灵的时候 {#flaky}

对半分依赖两件事：从好到坏只变化一次，而且每次测试说的都是真话。这两件事都不一定成立。

如果一个故障出现过，被修好，后来又回来了，搜索仍然会停在某次“由好变坏”的改动上，但可能不是第一次。[有一道练习](#ex-8-2)会说明这一点。测试结果错误，危害更大。

有些版本根本没法测试，因为它们连启动都做不到。跳过这样的版本，改测相邻的版本。还有些故障只是偶尔出现，例如两个请求恰好同时到达的时候。什么都没有改，却时而通过、时而失败的测试，叫做**不稳定的测试**。这时，有故障的版本可能碰巧通过。搜索会把它当作好的，于是扔掉更早的版本，而故障恰恰是在那里引入的。搜索最后停在一次无辜的改动上，而且没有任何警告。

::: example 十次里只出现三次的故障
假设有故障的版本只在 30% 的运行中失败。运行一次，有 70% 的概率漏掉故障。把用例运行若干次，只有全部通过才把这个版本算作好的。如果各次运行互相独立，有故障的版本连过 13 次的概率仍有 $0.7^{13}\approx1\%$。8 次测试中的每一次都可能这样出错，加起来最多约 8%。所以整个搜索正确的概率至少是 92%。
```check
rounds(100*0.7**13,'1.0'); holds(0.7**12>0.01>0.7**13); rounds(100*(1-8*0.7**13),'92')
```
:::

以上这些，都要求好的版本从不失败。如果你的用例也可能因为网络中断而失败，那么运行的次数越多，情况越糟。这时要看错误信息，只统计你要找的那种失败。

开始搜索之前，先多次运行最新的版本，弄清它失败的频率。搜索结束之后，再核对结果：从今天的版本中撤掉那次改动，看故障是否消失。核对时运行的次数，要与搜索中每个版本运行的次数一样多，因为对这样的故障来说，通过一次什么也证明不了。

::: widget name=bisect-history
如果故障每次运行都会出现，搜索停在哪里？把比例降到 30%，每次测试只运行一次。再增加运行次数。要运行多少次，搜索才能十次中有九次正确？（对版本 137 来说，运行九次就够了。只有测到有故障的版本时才可能出错，而途中只有两个这样的版本。）
:::

## 练习 {#exercises}

:::: exercise 手算 {#ex-8-1} ★
从好的版本 0 到有故障的版本 30，共有 30 次改动。故障是在版本 11 引入的。写出依次测试的版本，每次都取中间，并向下取整。如果从头开始逐个查找，需要测试几次？
::: solution
依次测试 15（坏）、7（好）、11（坏）、9（好）和 10（好）。这时 10 是好的，11 是坏的，共测试 5 次。从头逐个查找，要测试版本 1 到 11，共 11 次。
```check
def go_(first_, n_):
    g_, b_, out_ = 0, n_, []
    while b_-g_>1:
        m_ = (g_+b_)//2; out_.append(m_)
        if m_<first_: g_ = m_
        else: b_ = m_
    return out_, b_
same(list(go_(11,30)[0]),[15,7,11,9,10]); same(go_(11,30)[1],11); same(max(len(go_(f_,200)[0]) for f_ in range(1,201)),8)
```
:::
::::

:::: exercise 变化了两次 {#ex-8-2} ★★
故障在版本 40 引入，在版本 90 被无意中修好，又在版本 150 回来。版本 0 是好的，版本 200 是坏的。搜索停在哪里？这个答案错了吗？
::: solution
版本 100 是好的，150 是坏的，125、137、143、146、148 和 149 都是好的。搜索停在版本 150。那次改动确实把故障带了回来，所以答案有用。但它没有告诉你版本 40 的事。搜索总能找到一处由好变坏的地方，却不一定是第一处。读一读那次改动，并问一问，同样的错误以前是不是也有过。
```check
bad_ = lambda v_: 40<=v_<90 or v_>=150
g_, b_, out_ = 0, 200, []
while b_-g_>1:
    m_ = (g_+b_)//2; out_.append(m_)
    if bad_(m_): b_ = m_
    else: g_ = m_
same(out_,[100,150,125,137,143,146,148,149]); same(b_,150)
```
:::
::::

:::: exercise 一条投诉，两个故障 {#ex-8-3} ★★★
另一条投诉由请求 A、B、C 和 D 组成。只要 A 和 B 都在，用例就会失败；只要 C 和 D 都在，用例也会失败。用第一个脚本的方法来处理。最后剩下什么？它是不是最小的用例，能不能暴露出两个故障？
::: solution
去掉 A，C 和 D 仍会失败，所以 A 出局。去掉 B，仍会失败，所以 B 出局。去掉 C 或 D，就不再失败，所以两者都留下。剩下的是 C 和 D。在这里，用例不可能更小了，因为任何单个请求都不会失败。它只暴露出两个故障中的一个。修好这一个，再运行整条投诉，另一个故障就会显现。
```check
f_ = lambda s_: {'A','B'}<=set(s_) or {'C','D'}<=set(s_)
c_ = list('ABCD')
for r_ in 'ABCD':
    t_ = [o_ for o_ in c_ if o_!=r_]
    if f_(t_): c_ = t_
holds(c_==['C','D']); holds(f_('AB') and not f_('A'))
```
:::
::::

:::: exercise 十个无法启动的版本 {#ex-8-4} ★★
搜索已经把范围缩小到版本 120（好）与 140（坏）之间。版本 125 到 134 无法启动，因为有一段时间缺了一个文件。搜索还能查明什么？什么会有帮助？
::: solution
121 到 124 以及 135 到 139 可以测试。如果 124 是好的，135 是坏的，那么故障是在版本 125 到 135 中的某一个引入的，再怎么测试也说不出是哪一个。剩下十一次改动要读，比 200 次好多了。测试时把缺少的文件补进这些版本，会有帮助。如果历史中的每个版本至少都能启动，对后来的人也有帮助。
```check
same(135-125+1,11)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么要先缩小失败的用例，再去找原因？
- [ ] 最小的用例能暴露程序里的所有故障。
- [x] 剩下的部分指向故障，之后的每次测试也更简单。
- [ ] 测试集里不允许有很长的用例。
> 那条投诉的八个请求中，要紧的只有一个。

? 一段历史有 1,000 次改动。对半分最多需要测试几次？
- [x] 10
- [ ] 500
- [ ] 32
> $2^{10}=1{,}024$ 是第一个达到 1,000 的 2 的幂。

? 故障十次运行只出现一次，而每个版本你只测试一次。可能发生什么？
- [ ] 搜索时间更长，但会停在正确的改动上。
- [x] 有故障的版本通过了，搜索停在错误的改动上。
- [ ] 好的版本失败了，搜索就此中止。
> 一次碰巧的通过会把搜索引向错误的那一半。应该重复每次测试，或者找出一个每次都失败的用例。
```
