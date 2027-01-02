---
title: 九百行，看起来不错
part: 4
minutes: 75
needs: "模块 3 和模块 9、[拉取请求](../git/lesson_10_ZH.html#what)"
lead: 一次 900 行的改动，五分钟就批准了。一次小改动却收到三个问题，答案让作者大吃一惊。学会提出这样的问题。
goals:
  - 把一次改动拆开，让别人真的能读懂
  - 发现改动里缺了什么，并用有帮助的方式说出来
  - 估计两位评审者漏掉了多少，并说明这种估计什么时候会失灵
---

## 第二个人有什么用 {#purpose}

一次改动进入预约服务之前，会由另一个人读一遍。这叫做**代码评审**。它能发现错误，还能做到测试做不到的事：它会问，这次改动是不是个好主意，后来的人能不能看懂，以及作者忘了什么。评审之后，就有两个人知道这部分是怎样工作的。

如果改动太大，这些就都不会发生。有人一口气给 40 个函数改了名，移动了三个文件，修好了一个故障，又加上了取消功能。没有人能把这些全记在脑子里，所以回答就是“看起来不错”。把它拆开。先改名，这不改变任何答案，可以由机器来核对。然后是修复，连同它的测试。最后是取消功能。这样，评审每一部分时都只需回答一个问题，而且答得出来。[一项关于 Google 代码评审的研究](https://doi.org/10.1145/3183519.3183525)也发现，那里的大多数改动都很小。

## 读一次小改动 {#read}

下面是第三部分。作者写道：“社团现在可以取消预约了。测试通过。”以评审者的身份读一读。先花三分钟写下你的问题，再往下看。

::: compute 改动和它的测试
```python
def cancel(bookings, number, club):
    for booking in bookings:
        if booking["number"] == number:
            bookings.remove(booking)
            return "cancelled"
    return "cancelled"

def test_cancel():
    bookings = [{"number": 7, "club": "choir"}, {"number": 8, "club": "jazz"}]
    assert cancel(bookings, 7, "choir") == "cancelled"
    assert bookings == [{"number": 8, "club": "jazz"}]
    return "passes"

print("the author's test:", test_cancel())
```
```output
the author's test: passes
```
代码很整洁，测试也通过了。现在把你的问题变成调用。

```python
def fresh():
    return [{"number": 7, "club": "choir"}, {"number": 8, "club": "jazz"}]

bookings = fresh()
print("the choir cancels the booking of the jazz club:", cancel(bookings, 8, "choir"), bookings)
bookings = fresh()
print("nobody has number 9:", cancel(bookings, 9, "choir"), bookings)
bookings = fresh()
cancel(bookings, 7, "choir")
print("what is left of booking 7:", [booking for booking in bookings if booking["number"] == 7])
```
```output
the choir cancels the booking of the jazz club: cancelled [{'number': 7, 'club': 'choir'}]
nobody has number 9: cancelled [{'number': 7, 'club': 'choir'}, {'number': 8, 'club': 'jazz'}]
what is left of booking 7: []
```
:::

三个问题，三个意外。

- **谁可以取消？** 函数接收了社团的名称，却从来没有用到它。所以任何社团都能取消任何预约。[网络安全防御基础模块 5](../cybersecurity/module_05_ZH.html#number) 讲的就是这个漏洞。
- **如果没有这条预约呢？** 回答是“cancelled”，其实什么也没有取消。输错编号的社团不会来排练，却还要付房费。
- **事后我们还知道什么？** 预约消失得无影无踪。如果社团明天来问，没有人说得出是谁取消的。而且，一旦对错误的编号改为回答“unknown”，在响应丢失后[重发请求](module_05_ZH.html#receipt)的社团得到的也会是“unknown”，因为什么都没有留下。

看看这些错误在哪里。第一个是缺了一行。另外两个就在现有的行里，看上去却毫无问题：一个是第二个 `return "cancelled"`，一个是 `remove`。作者的测试能通过，是因为它根本没有问到这些。所以，不要只问每一行对不对，还要问：当某样东西缺失、有误、重复或不被允许时，这次改动应该怎么做。

## 写出有帮助的意见 {#words}

读到评审意见的，是刚刚完成一项工作的人。这个人接下来该做什么？意见里如果没有说，就没有帮助。

| 不要写 | 应该写 |
| --- | --- |
| “这不对。” | “编号为 9 时，它回答‘cancelled’。是不是应该回答‘unknown’？” |
| “你怎么没想到权限？” | “合唱团能取消爵士社的 8 号预约。我觉得这里需要核对是不是同一个社团。” |
| “换我就不这么写。” | “这个循环可以改成字典吗？你愿意就改，现在这样也能用。” |

好的意见会举出一个具体情形，并说明是必须修改，还是只是一个想法。它们谈的是代码，从不谈人。如果一切都好，就说说你检查了什么。“我试过错误的编号，也试过别的社团”，比“看起来不错”更有价值。

空格、命名风格和格式，交给程序去管。每提一次空格，都会分走注意力，而这份注意力本该用来发现缺失的那一行。

## 两个人漏掉了多少？ {#estimate}

两个人评审同一次大改动，彼此不交谈。Ana 找到 12 个故障，Ben 找到 10 个，其中 8 个是相同的。两人一共找到 14 个。这就是全部了吗？

生物学里有个老办法。捕一些鱼，做上标记，再放回去。下一次捕捞时，带标记的鱼所占的比例，就能说明湖里有多少鱼。这里，Ana“标记”了 12 个故障。Ben 找到 10 个，其中 8 个带着标记。所以看来 Ana 能找到全部故障的十分之八。如果 12 个是十分之八，那么总共有 15 个，还有一个藏着。

$$
\frac{12\cdot10}{8}=15 .
$$

```check
same(Rational(12*10,8),15); same(12+10-8,14)
```

这叫做**捕获再捕获法**，[从 1992 年起就有人研究它在软件上的应用](https://doi.org/10.1016/S0164-1212(03)00090-6)。它假定两个人各自独立工作，而且所有故障都一样容易找到。是这样吗？

::: compute 二十个故障，两位互不交谈的评审者
```python
import random

random.seed(1)

def one_review(chances):
    """The numbers of the faults that one person finds. Fault i is found with chances[i]."""
    return {i for i in range(len(chances)) if random.random() < chances[i]}

kinds = {"all equally hard": [0.55]*20, "ten easy, ten hard": [0.9]*10 + [0.2]*10}
print("20 faults              found   estimate")
for name, chances in kinds.items():
    found, estimates = [], []
    for _ in range(10_000):
        first, second = one_review(chances), one_review(chances)
        both = len(first & second)
        if both > 0:                            # without a common fault there is no estimate
            found.append(len(first | second))
            estimates.append(len(first)*len(second)/both)
    # 6.1f prints a number six characters wide with one decimal.
    print(f"{name:22}{sum(found)/len(found):6.1f}{sum(estimates)/len(estimates):11.1f}")
```
```output
20 faults              found   estimate
all equally hard        15.9       21.0
ten easy, ten hard      13.5       14.3
```
:::

两种情况下，每位评审者平均都找到 11 个故障。如果所有故障一样难找，估计值大致正确。如果有的容易、有的难，估计值是 14，而实际上有 20 个。两位评审者找到的是同样那些容易的故障，所以两份清单十分吻合，而这种吻合看上去就像已经找全了。还有六七个故障藏着，几乎全是难找的。

如果对两个人来说难找的是同样那些故障，估计值通常偏低。所以，一个很小的数什么也证明不了，只说明容易的故障已经没有了。单独一次估计还要看运气。即使所有故障一样难找，也有大约一半的估计值超过 20。

::: widget name=two-reviewers
把难找的故障变得更难找，观察估计值。什么时候它会说故障几乎都找到了，而实际上还剩许多？如果两位评审者都更善于发现难找的故障，会怎样？
:::

两个人找不同的东西，比两个人找同样的东西发现得更多。请一个人专看权限，另一个人专看重复的和缺失的输入。但这时就不要用那个公式了。这样分工，就是要让两份清单很少重叠，估计值会因此高得离谱。

## 练习 {#exercises}

:::: exercise 换个说法 {#ex-10-1} ★
改写下面的意见。(a)“你到底测试过没有？”(b)“太复杂了。”(c)“请把名字改好。”
::: solution nocheck
(a)“对一条在 48 结束的预约，我得到的是‘invalid’。能把这个情形加进测试吗？”(b)“我读了三遍才看懂那个按天循环的部分。写一个叫 `first_free_slot` 的函数会不会有帮助？”(c)“我把 `n` 理解成了社团的数目，其实它是预约编号。叫 `number` 怎么样？”每个新说法都指明了位置，说出了读者遇到的情况，并给作者留下可以做的事。
:::
::::

:::: exercise 六个和九个 {#ex-10-2} ★★
一位评审者找到 6 个故障，另一位找到 9 个，其中 3 个相同。估计总数，以及还藏着多少个。如果两人没有共同的故障，公式会给出什么，你又从中得出什么结论？
::: solution
估计值是 $6\cdot9/3=18$。两人一共找到 $6+9-3=12$ 个，所以大约还有 6 个藏着。如果没有共同的故障，公式要除以零，给不出任何数。也许故障很多，每个人只找到一小部分。也许两个人找的是不同的东西。无论哪种情况，都不能说故障已经找全了。
```check
same(Rational(6*9,3),18); same(6+9-3,12)
```
:::
::::

:::: exercise 两人一起吃了午饭 {#ex-10-3} ★★
Ana 和 Ben 在写清单之前谈起了这次改动。Ana 提到两个 Ben 没有看到的故障，Ben 就把它们加了进去。课文中的估计值会怎样变化？软件里的故障变少了吗？
::: solution
Ben 的清单增加到 12 个，共同的部分增加到 10 个。估计值从 15 降到 $12\cdot12/10=14.4$，尽管并没有发现任何新的东西。两人一共仍然找到 14 个故障。软件没有变。估计值靠的是独立性，所以在任何人开口之前，清单就应该定稿。之后再交谈，则是个好主意。
```check
same(Rational(12*12,10),Rational(144,10)); same(12+12-10,14)
```
:::
::::

:::: exercise 评审这段代码 {#ex-10-4} ★★★
一次改动增加了上限：每个社团最多持有三条预约。写下你会问的问题。

```text
def may_book(bookings, club):
    return len([b for b in bookings if b["club"] == club]) <= 3
```
::: solution
已有三条预约时，函数回答“可以”，于是就有了四条。应该是 `< 3`。这是现有的行里的错误。再看缺了什么。过去的预约算不算？一年之后，哪个社团都没法再预约了。`"Choir"` 和 `"choir"` 是同一个社团吗？而且，同时到达的两个请求都会看到两条预约，所以检查必须[与插入一起进行](module_02_ZH.html#race)。测试应该包含两条、三条和四条预约的情形。
```check
may_ = lambda n_: n_<=3
same([may_(n_) for n_ in (2,3,4)],[True,True,False])
```
:::
::::

## 自测 {#quiz}

```quiz
? 一次改动有 900 行，包括改名、一处修复和一项新功能。最有帮助的是什么？
- [ ] 找一位时间更多的评审者
- [x] 拆成三次单独的改动
- [ ] 写一份更长的说明
> 这样，评审每一部分时都只需回答一个问题，而且答得出来。

? 作者的测试通过了。评审者应该先看什么？
- [ ] 空格和命名
- [ ] 看上去不寻常的行
- [x] 缺少的情形，例如错误的、重复的或不被允许的输入
> `cancel` 的测试从来没有问过错误的编号、别的社团或重复的请求。

? 两位评审者找到的故障几乎相同。你能得出什么结论？
- [ ] 几乎没有剩下的故障了。
- [x] 对两人来说都容易的故障已经找到了，难的可能还在。
- [ ] 其中一人抄了另一人的。
> 同样的故障可能对两个人都容易，而两个人也可能有同样的盲点。
```
