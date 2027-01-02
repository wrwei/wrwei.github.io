---
title: 究竟哪扇门是开着的？
part: 1
minutes: 80
needs: "[计算机科学基础模块 3](../cs/module_03_ZH.html) 中的 Python 函数、列表和字典，以及[身份验证与权限](../cs/module_14_ZH.html#s3)"
lead: 一家维修咖啡馆有五个小时，可以用来让网站更安全。在最值得做的几件事里，有两件单独去做毫无效果。
goals:
  - 说出什么值得保护，以及有哪些入口
  - 画出攻击树，找到其中最便宜的一条路
  - 把措施当作一个整体来选，而不是逐项挑选
---

## 先想想会失去什么 {#assets}

一家维修咖啡馆每月开放两次。志愿者修理台灯、自行车和烤面包机，访客随意捐款。咖啡馆有一个网站，上面有预约页面和捐款页面，还有一个公用邮箱、一台共用的笔记本电脑，以及十名志愿者的账户。你答应负责它的安全，偶尔抽几个小时来做。

从哪里开始？不是从工具开始，而是从咖啡馆会失去什么开始。

| 对象 | 可能出什么事 | 失去的是 |
| --- | --- | --- |
| 捐款页面上的银行账号 | 有人把它改掉，捐款就到了陌生人手里 | **完整性** |
| 带有电话号码的访客名单 | 有人把它复制走，用来行骗 | **机密性** |
| 开放前一天的预约页面 | 页面打不开，谁也不知道会来哪些人 | **可用性** |

这是三种不同的损失。完整性是指，数据只由有权修改的人修改。机密性是指，数据只由有权阅读的人阅读。可用性是指，需要的时候它就在那里。一项措施很少能同时照顾到三者。备份能把改掉的页面恢复回来，对被复制走的名单却无能为力。

谁会这么做？针对小网站的攻击，大多不是冲着某个人来的。程序会拿着常见密码和已知漏洞的清单，把能找到的网站挨个试一遍，哪里最省力就去哪里。攻击者不必攻破你最牢固的那扇门，找到最便宜的那一扇就够了。

## 画出所有入口 {#tree}

先看银行账号。别人怎样才能改掉它？能想到三种办法。以志愿者的身份登录。或者利用插件里一个已知的漏洞，这个插件是别人写的小程序，捐款页面靠它运行，已经好几年没有更新了。或者控制公用邮箱，让网站把新密码发到那里。

有些步骤可以互相替代。密码可以猜出来，可以用假消息骗来，也可以在共用的笔记本电脑上找到，只要做到一样就行。另一些步骤必须都做到。有人答对了邮箱的密保问题（“你的第一只宠物叫什么？”），进了邮箱，仍然要再让网站发一个新密码。把这一切画出来，就是**攻击树**。[Bruce Schneier 1999 年的文章](https://www.schneier.com/academic/archives/1999/12/attack_trees.html)让它广为人知。

在每一步旁边写上攻击者要花几个小时。然后用两条规则，就能算出最便宜的入口。只要做到一样就行的地方，取最便宜的；必须都做到的地方，把它们加起来。

::: example 今天最便宜的入口
| 入口 | 步骤与工时 | 合计 |
| --- | --- | --- |
| 登录 | 猜中常见密码 2，或假消息 3，或笔记本电脑 10，然后通过第二因素 0 | 2 |
| 插件 | 利用已知漏洞 6 | 6 |
| 邮箱 | 密保问题 4，重设密码 1 | 5 |

第二因素是登录时额外的一项证明，例如手机上的验证码。咖啡馆还没有它，所以这一步不花时间。最便宜的入口只要两个小时。
```check
same([min(2,3,10)+0,6,4+1],[2,6,5]); same(min(2,6,5),2)
```
:::

## 花掉五个小时 {#measures}

你找到了咖啡馆可以做的六件事。这些工时都是估计值，最后我们会再来质疑它们。

| 措施 | 我们要花 | 之后攻击者需要 |
| --- | --- | --- |
| 更长的密码 | 2 小时 | 200 小时才能猜中一个 |
| 第二因素 | 3 小时 | 20 小时才能绕过 |
| 更新插件 | 1 小时 | 80 小时才能找到新漏洞 |
| 邮箱取消密保问题 | 1 小时 | 60 小时才能控制邮箱 |
| 给笔记本电脑加密 | 2 小时 | 90 小时才能拿到里面的密码 |
| 演练识别假消息 | 3 小时 | 6 小时才有人上当 |

咖啡馆能抽出五个小时。你会选哪些措施？先写下来，再运行脚本。

::: compute 每项措施单独做和一起做，各有什么效果
```python
from itertools import combinations

def tree(work):
    """All ways to the bank details. "any" needs one of its branches, "all" needs every one."""
    password = ("any", [("guess a common password", work["guess"]),
                        ("ask for it in a fake message", work["message"]),
                        ("find it on the shared laptop", work["laptop"])])
    return ("any", [("all", [password, ("pass the second factor", work["factor"])]),
                    ("use the hole in the plug-in", work["plug-in"]),
                    ("all", [("answer the recovery questions", work["recovery"]),
                             ("reset the password of the page", work["reset"])])])

def cheapest(node):
    """Return the hours of the cheapest way through this part of the tree, and its steps."""
    kind, rest = node
    if kind == "any":                           # min compares the hours first
        return min(cheapest(branch) for branch in rest)
    if kind == "all":
        parts = [cheapest(branch) for branch in rest]
        return sum(hours for hours, _ in parts), [step for _, steps in parts for step in steps]
    return rest, [kind]                         # a single step with its hours

TODAY = {"guess": 2, "message": 3, "laptop": 10, "factor": 0,
         "plug-in": 6, "recovery": 4, "reset": 1}
MEASURES = {                                    # our hours, and what the attacker then needs
    "longer passwords": (2, {"guess": 200}),
    "second factor": (3, {"factor": 20}),
    "update the plug-in": (1, {"plug-in": 80}),
    "no recovery questions": (1, {"recovery": 60}),
    "encrypt the laptop": (2, {"laptop": 90}),
    "practise": (3, {"message": 6})}

def after(chosen):
    work = dict(TODAY)                          # a copy, so that TODAY stays as it is
    for name in chosen:
        work.update(MEASURES[name][1])
    return cheapest(tree(work))

hours, steps = after([])
print(f"today: {hours} h, {' + '.join(steps)}")
for name in MEASURES:
    print(f"only {name:22} {after([name])[0]:2} h")
```
```output
today: 2 h, guess a common password + pass the second factor
only longer passwords        3 h
only second factor           5 h
only update the plug-in      2 h
only no recovery questions   2 h
only encrypt the laptop      2 h
only practise                2 h
```
更新插件和取消邮箱的密保问题，看起来都是白费时间。现在把预算之内的每一种措施组合都试一遍。

```python
def ours(chosen):
    return sum(MEASURES[name][0] for name in chosen)

sets = [chosen for size in range(7) for chosen in combinations(MEASURES, size)]
print(len(sets), "sets of measures")
for budget in range(8):
    fitting = [chosen for chosen in sets if ours(chosen) <= budget]
    best = max(fitting, key=lambda chosen: (after(chosen)[0], -ours(chosen)))
    print(f"{budget} h: attacker needs {after(best)[0]:2} h   {', '.join(best) or 'nothing'}")
```
```output
64 sets of measures
0 h: attacker needs  2 h   nothing
1 h: attacker needs  2 h   nothing
2 h: attacker needs  3 h   longer passwords
3 h: attacker needs  5 h   second factor
4 h: attacker needs  6 h   second factor, no recovery questions
5 h: attacker needs 22 h   second factor, update the plug-in, no recovery questions
6 h: attacker needs 22 h   second factor, update the plug-in, no recovery questions
7 h: attacker needs 23 h   longer passwords, second factor, update the plug-in, no recovery questions
```
:::

## 关上最便宜的门，再看一遍 {#together}

单独使用第二因素，代价从 2 小时升到 5 小时。最佳方案中的另外两项措施单独做时毫无变化，因为今天没有攻击者会走那两条路。三项一起做，代价升到 22 小时。所以，要把措施当作一个整体来判断，不要因为某一项单独没有效果就把它扔掉。

在这里，你不必试遍 64 种组合。关上最便宜的入口，然后再找一次最便宜的。今天最便宜的是猜密码。更长的密码只能关上这一条路，第二因素却能关上拿到密码的全部三条路，所以它排第一。之后最便宜的是邮箱，5 小时；再之后是插件，6 小时。走三步，就得到了五小时内的最佳方案。（这条规则在这里管用，但并不是每次都能找到最佳方案。）

::: widget name=open-doors
最多选三项措施，观察五个入口。先选更新插件和取消密保问题，再加上第二因素。换成别的三项，能超过 22 小时吗？（不能。没有第二因素，假消息这条路最多只要 6 小时。有了它，在邮箱和插件都关上之前，邮箱只要 5 小时，插件只要 6 小时。）
:::

注意最佳方案里没选哪些措施。谁都不用换更长的密码，也不用演练识别假消息。它们排在后面，而且收效不大。花七个小时，代价升到 23 小时，只比花五个小时多 1 小时。

## 问一问哪个猜测最要紧 {#estimates}

所有这些工时都是猜的。这不是放弃攻击树的理由，反而提醒我们去问：哪个猜测左右着决定？每次只改一个数，看看你的方案会不会跟着变。

假设插件的漏洞比我们想的更难利用。只要利用它花不到 22 小时，更新插件就留在方案里。从 22 小时起，更新就没有用了，因为猜中密码再绕过第二因素，反正也只要 22 小时。所以这个数字值得查一查。看看插件的版本，再查[公开的漏洞清单](https://nvd.nist.gov/vuln/search)，十分钟就够了。查不到，并不能证明没有漏洞。

```check
def need_(guess=2,message=3,laptop=10,factor=0,plug=6,recovery=4,reset=1): return min(min(guess,message,laptop)+factor,plug,recovery+reset)
same([need_(),need_(guess=200),need_(factor=20),need_(plug=80),need_(recovery=60),need_(laptop=90),need_(message=6)],[2,3,5,2,2,2,2])
same([need_(factor=20,recovery=60),need_(factor=20,recovery=60,plug=80)],[6,22])
same([need_(factor=20,recovery=60,plug=p_) for p_ in (6,21,22,40)],[6,21,22,22])
holds(max(need_(guess=g_,message=m_,laptop=l_,plug=p_,recovery=r_) for g_ in (2,200) for m_ in (3,6) for l_ in (10,90) for p_ in (6,80) for r_ in (4,60))==6)
same(2**6,64)
```

攻击树也有局限。它只显示有人想到过的路，也没有说损失会有多大。想保护的每样东西，都应该各画一棵。工时也不是唯一的代价。一个要试一百万个网站的程序，几秒钟不成就放弃了；一个怀恨在心的人，却可能花上几个星期。只要情况有变，例如来了新的志愿者、换了新的程序，或者真的遭到攻击，就把这棵树再拿出来看看。

## 练习 {#exercises}

:::: exercise 手算 {#ex-1-1} ★
咖啡馆只做两件事：要求更长的密码，并更新插件。现在最便宜的入口是哪个？这个方案要花我们几小时，换来了什么？
::: solution
猜密码现在要 200 小时，插件要 80 小时。假消息仍然只要 3 小时，邮箱 5 小时。所以最便宜的是假消息，3 小时。这个方案花掉我们 3 小时，只换来 1 小时。单独使用第二因素，花费相同，代价却升到 5 小时。
```check
same(need_(guess=200,plug=80),3); same(need_(factor=20),5)
```
:::
::::

:::: exercise 糟糕的第一步 {#ex-1-2} ★★
另一名志愿者先从更长的密码做起，因为大家都在谈它。然后加上第二因素，五个小时就用完了。攻击者现在需要多少时间？为什么比 22 小时少这么多？
::: solution
攻击者需要 5 小时，走的是邮箱。两项措施守的是同一个入口，也就是登录。单靠第二因素就已经能关上它。花在更长密码上的两个小时，本来足够处理邮箱和插件，如今敞开的正是这两扇门。
```check
same(need_(guess=200,factor=20),5)
```
:::
::::

:::: exercise 演练什么时候有用 {#ex-1-3} ★★
九小时以内的最佳方案里，都没有演练识别假消息这一项。到了十小时，它就进入最佳方案，同时选上的还有除笔记本加密以外的所有措施。这时攻击者需要多少时间？解释为什么在这之前，演练在最佳方案中换不来任何好处。
::: solution
有了第二因素，假消息这条路要 $3+20=23$ 小时，猜密码要 $2+20=22$ 小时。演练只能提高前一个数。只要短密码还能猜中，最便宜的入口就停在 22 小时。换成更长的密码后，猜密码要 220 小时，假消息成为最便宜的入口，23 小时，演练再把它提高到 $6+20=26$ 小时。这个方案要花 $2+3+1+1+3=10$ 小时。
```check
same([need_(factor=20,plug=80,recovery=60),need_(factor=20,plug=80,recovery=60,guess=200),need_(factor=20,plug=80,recovery=60,message=6),need_(factor=20,plug=80,recovery=60,guess=200,message=6)],[22,23,22,26]); same(2+3+1+1+3,10)
```
:::
::::

:::: exercise 四小时不够 {#ex-1-4} ★★★
不列出所有组合，证明任何不超过四小时的方案，都不能让攻击者需要的时间超过 6 小时。
::: solution
要让代价超过 6 小时，每个入口都必须高于 6。插件恰好是 6，所以必须更新，要 1 小时。邮箱是 5，所以必须取消密保问题，要 1 小时。假消息是 3，演练只能把它提高到 6。所以必须有第二因素，要 3 小时。合起来就是 5 小时。
```check
M_ = {'g':(2,{'guess':200}),'f':(3,{'factor':20}),'p':(1,{'plug':80}),'r':(1,{'recovery':60}),'l':(2,{'laptop':90}),'m':(3,{'message':6})}
import itertools
plans_ = [c_ for k_ in range(7) for c_ in itertools.combinations(M_,k_)]
price_ = lambda c_: need_(**{k_:v_ for n_ in c_ for k_,v_ in M_[n_][1].items()})
hours_ = lambda c_: sum(M_[n_][0] for n_ in c_)
same([max(price_(c_) for c_ in plans_ if hours_(c_)<=b_) for b_ in range(13)],[2,2,3,5,6,22,22,23,23,23,26,26,26])
same(max(price_(c_) for c_ in plans_ if len(c_)<=3),22)
```
:::
::::

:::: exercise 为预约页面画一棵树 {#ex-1-5} ★★
为第一张表的第三行画一棵树：开放前一天，预约页面打不开。至少找出三种可能的原因，其中一种与攻击者无关。你会先关上哪一条？
::: solution nocheck
下面是一种答案。有人用大量请求淹没页面。有人以志愿者身份登录，把预约删掉。或者没有人给网站的域名续费，结果它过期了。最后这种根本不需要攻击者，所以代价为零。设置自动续费，一刻钟就能解决。接下来是登录，第二因素已经守住了它。对付大量请求，咖啡馆需要服务器供应商的帮助，而一份打印出来的预约名单，能让当晚照常进行。
:::
::::

## 自测 {#quiz}

```quiz
? 一条分支上的三个步骤，攻击者必须全部做到。它的代价怎么算？
- [ ] 取最便宜的一步。
- [x] 把三步加起来。
- [ ] 取最贵的一步。
> 只有在做到一样就行的地方，才取最便宜的分支。

? 一项措施做完之后，最便宜的入口还是一样便宜。由此可知什么？
- [ ] 它是浪费时间。
- [x] 它仍然可能属于最佳组合。
- [ ] 它让攻击更容易了。
> 更新插件单独做毫无收获；等其他的门都关上之后，它值 16 小时。

? 你对其中一个估计没有把握。首先该做什么？
- [ ] 放弃攻击树，直到所有数值都弄清楚。
- [ ] 把每个数的准确值都查出来。
- [x] 看看换成别的值，方案会不会改变。
> 只有可能改变决定的猜测，才值得花工夫去查清。
```
