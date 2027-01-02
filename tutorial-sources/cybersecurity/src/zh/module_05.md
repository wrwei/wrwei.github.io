---
title: 谁可以做什么？
part: 2
minutes: 85
needs: "[身份验证与权限](../cs/module_14_ZH.html#s3)、Python 字典和集合"
lead: 把预约地址里的一个数字改掉，就看到了陌生人的电话号码。没有人闯进来，只是页面从来没有问过你能不能看。
goals:
  - 用一条默认说“不”的规则检查每个请求
  - 把人、操作和预约的所有组合都测试一遍
  - 算出拿着一个偷来的账户能走多远
---

## 把 17 改成 18 {#number}

Mia 做了预约，得到一个链接 `repair-cafe.example/booking?id=17`。上面有 Mia 的名字、电话号码和那盏坏掉的台灯。Mia 出于好奇，把 17 改成 18，就看到了 Noah 修烤面包机的预约。

页面确实要求访客登录，也知道来的是 Mia。它只是从来没有问过，18 号预约是不是 Mia 的。登录回答的是“你是谁？”，这叫做**身份验证**。“你可以做什么？”是第二个问题，叫做**授权**，服务器必须针对每一条预约都问一次。在一份关于网络服务缺陷的知名榜单上，这个漏洞[排在第一位](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)。

有两种修补看上去不错，其实不够。不显示 18 号预约的链接没有用，因为 Mia 根本不是点链接过去的。`id=8f3k…` 这样的随机编号更难猜，但仍然会出现在转发的消息里，也会留在共用电脑的浏览记录里。必须由服务器来检查。

## 一条说“不”的规则 {#deny}

除了十名志愿者，还有两名协调员负责组织活动。把谁可以做什么写下来，表里没有的，一律禁止。这叫做**默认拒绝**。

| 角色 | 读取预约 | 取消预约 | 导出名单 |
| --- | --- | --- | --- |
| 访客 | 只能是自己的 | 只能是自己的 | 不可以 |
| 志愿者 | 只能是今天的 | 不可以 | 不可以 |
| 协调员 | 可以 | 可以 | 可以 |
| 其他任何人 | 不可以 | 不可以 | 不可以 |

把这张表写进一个函数，让每个页面都调用它。规则集中在一处，就能彻底地测试它。咖啡馆有 30 条预约，其中 12 条是今天的。共有 30 名访客，每人一条预约，另有 10 名志愿者、2 名协调员，还有陌生人，测试时有一个就够了。

::: example 应该说多少次“可以”？
共有 43 个人、3 种操作和 30 条预约，所以有 $43\cdot3\cdot30=3{,}870$ 种可能的请求。每名访客对一条预约可以做两件事，合计 60 次。每名志愿者可以读取 12 条预约，合计 120 次。协调员什么都可以做，合计 $2\cdot3\cdot30=180$ 次。加起来，应该有 360 次“可以”，3,510 次“不可以”。
```check
same((30+10+2+1)*3*30,3870); same(30*2+10*12+2*3*30,360); same(3870-360,3510)
```
:::

::: compute 把 3,870 个问题全问一遍
```python
people = ([{"name": f"visitor {i}", "role": "visitor"} for i in range(30)]
          + [{"name": f"volunteer {i}", "role": "volunteer"} for i in range(10)]
          + [{"name": f"coordinator {i}", "role": "coordinator"} for i in range(2)]
          + [{"name": "stranger", "role": None}])
bookings = [{"id": i, "visitor": f"visitor {i}", "today": i < 12} for i in range(30)]
ACTIONS = ("read", "cancel", "export")

def logged_in(person, action, booking):
    return person["role"] is not None           # what the website does now

def may(person, action, booking):
    """Yes only if a line of the table allows it. Otherwise no."""
    if person["role"] == "coordinator":
        return action in ("read", "cancel", "export")
    if person["role"] == "volunteer":
        return action == "read" and booking["today"]
    if person["role"] == "visitor":
        # A real website compares account numbers here, because two people can share a name.
        return action in ("read", "cancel") and booking["visitor"] == person["name"]
    return False

for rule in (logged_in, may):
    yes = {}
    for person in people:
        for action in ACTIONS:
            for booking in bookings:
                if rule(person, action, booking):
                    yes[person["role"]] = yes.get(person["role"], 0) + 1
    print(f"{rule.__name__:10}{sum(yes.values()):5} times yes  {yes}")
```
```output
logged_in  3780 times yes  {'visitor': 2700, 'volunteer': 900, 'coordinator': 180}
may         360 times yes  {'visitor': 60, 'volunteer': 120, 'coordinator': 180}
```
:::

旧页面说了 3,780 次“可以”，而不是 360 次。新函数与手算的结果一致，每个角色都对得上。这样的测试用不了一秒钟。只要有人动了这条规则，就运行一次。

函数里的每一行都写明允许什么，最后一行则对其他所有人说“不”。假设下个月有人增加了一种新操作，例如给访客寄信，却忘了改规则。那么所有人得到的都是“不”，当天就会有人来投诉。如果用的是一份禁止清单，所有人得到的都是“可以”，而没有人会投诉。

## 一个账户能走多远？ {#reach}

十名志愿者都能修改捐款页面。当初建网站时，给每个人全部权限更省事。从来没有人滥用过。但在模块 1 中我们问过，攻击者需要什么，答案就是：十个人中任意一人的密码。

对每个账户都要问：它能打开什么，打开的东西又能打开什么。志愿者能进入管理页面。管理页面上显示着服务器的密钥，这个秘密能打开服务器上的所有文件和备份。公用邮箱会收到重设密码的链接。而共用笔记本电脑的浏览器记住了邮箱的密码。从一个被偷的账户出发可以够到的一切，就是它的**影响范围**。

::: compute 偷走一样东西，能打开的一切
```python
OPENS = {
    "volunteer": ["today's bookings", "admin page"],
    "coordinator": ["today's bookings", "admin page"],
    "admin page": ["all bookings", "donation page", "server key"],
    "server key": ["website files", "backups"],
    "mailbox": ["letters", "volunteer", "coordinator"],     # it receives links for new passwords
    "laptop": ["mailbox"]}                                  # its browser remembers the password
GOODS = {"today's bookings", "all bookings", "donation page", "website files", "backups", "letters"}

def reach(start, opens):
    found, waiting = {start}, [start]
    while waiting:
        for thing in opens.get(waiting.pop(), []):
            if thing not in found:
                found.add(thing)
                waiting.append(thing)
    return sorted(found & GOODS)

def without(opens, *pairs):
    """A copy in which some doors are closed."""
    return {here: [thing for thing in there if (here, thing) not in pairs]
            for here, there in opens.items()}

RIGHTS = [("volunteer", "admin page")]
RESETS = [("mailbox", "volunteer"), ("mailbox", "coordinator")]
KEY = [("admin page", "server key")]
plans = {"today": [], "volunteers are no admins": RIGHTS, "resets go to own mail": RESETS,
         "both": RIGHTS + RESETS, "both, key kept apart": RIGHTS + RESETS + KEY}
print("things reached from    volunteer  coordinator  laptop")
for name, pairs in plans.items():
    counts = [len(reach(start, without(OPENS, *pairs))) for start in ("volunteer", "coordinator", "laptop")]
    print(f"{name:26}{counts[0]:6}{counts[1]:13}{counts[2]:8}")
```
```output
things reached from    volunteer  coordinator  laptop
today                          5            5       6
volunteers are no admins       1            5       6
resets go to own mail          5            5       1
both                           1            5       1
both, key kept apart           1            3       1
```
:::

今天，任何一名志愿者的密码都能打开六样东西中的五样，笔记本电脑则能打开全部六样。取消志愿者的权限，第一个数就降到一。但从笔记本电脑仍然可以够到一切，走的是邮箱，再加上为协调员重设的密码。把链接改为发到各人自己的邮箱，就堵住了这条路，而第一个数仍是五。只有两处一起改，两个数才都降到一。和模块 1 一样，要把措施当作一个整体来判断。

这条原则叫做**最小权限**：每个人只得到工作所需的权限，不多给。这不是不信任。它也保护志愿者，因为谁也不用怀疑，出事的是不是自己的账户。

::: widget name=blast-radius
先偷走一名志愿者的密码。哪一处改动最有用？再偷走笔记本电脑。同一处改动在那里有用吗？三处都改之后，被偷的协调员账户还可以够到什么？（只让协调员进入管理页面，对付的是密码被偷；把链接发到各人自己的邮箱，对付的是笔记本电脑被偷。协调员仍可以够到三样东西，因为工作需要它们。）
:::

协调员仍然是一个风险，这不可避免，因为总得有人能修改捐款页面。所以协调员的人数要少，第二因素要优先给协调员配上，日常工作则用普通账户来做。

## 共用的秘密会过时 {#keys}

邮箱只有一个密码，十名志愿者都知道，六个早已离开咖啡馆的人也知道。共用的秘密，凡是被告知过的人都知道，而且谁也收不回来。

假设每年有三名志愿者离开，又有四个共用的密码。每次有人离开，四个密码都得更换，并通知另外九个人。如果每个人都有自己的账户，只要停用一个账户，别人毫无感觉。

```check
same(3*4,12); same(3*4*9,108)
```

| 一年离开三个人 | 更改次数 | 发给别人的通知 |
| --- | --- | --- |
| 四个共用的密码 | 12 | 108 |
| 每人一个账户 | 3 | 0 |

所以没有人能长期坚持第一行的做法。个人账户还能回答某件事是谁做的，[下一课](module_06_ZH.html)会用到这一点。

程序也有秘密。[模块 3](module_03_ZH.html#mac) 中那把支付服务的密钥，原来写在网站的源代码里，而代码在 GitHub 上是公开的。删掉那一行没有用，因为[历史记录保存着每个版本](../git/lesson_11_ZH.html#revert)。这样的密钥要当作已经被偷来处理：换一把新的，停用旧的，并把新的放在仓库之外，存在服务器上的文件或设置里。

## 练习 {#exercises}

:::: exercise 看不见的按钮 {#ex-5-1} ★
只有协调员能看到导出名单的按钮，它指向 `/export`。一名志愿者直接输入这个地址，就拿到了名单。缺了什么，应该补在哪里？
::: solution
隐藏按钮只是外观问题。缺的是服务器上的检查，应该在处理 `/export` 的代码里。它必须和其他页面一样调用同一条规则，这里的操作是 `export`。按钮照样应该隐藏，因为一个总是说“不”的按钮很烦人。
```check
may_ = lambda role_, action_: role_=='coordinator' and action_=='export'
same([may_('volunteer','export'),may_('coordinator','export')],[False,True])
```
:::
::::

:::: exercise 很难猜 {#ex-5-2} ★★
咖啡馆没有做检查，而是给 30 条预约各配了一个六位的随机编号。有人每小时试 100 个。十天之内至少找到一条预约的可能性有多大？换成 30 位的随机编号，问题就解决了吗？
::: solution
十天可以试 24,000 次。每次碰上某条预约的概率是 $30/10^6$，至少碰上一次的概率是 $1-(1-30/10^6)^{24{,}000}\approx51\%$。用 30 位编号，猜是没有希望的。但编号是链接的一部分，会出现在浏览记录、日志和转发的消息里，谁拿到谁就能进去。很长的随机编号是不错的补充，但代替不了检查。
```check
same(100*24*10,24000); rounds(100*(1-(1-30e-6)**24000),'51')
```
:::
::::

:::: exercise 动手画一画 {#ex-5-3} ★★
咖啡馆为门口买了一台平板电脑。它整天都以志愿者身份保持登录，浏览器还记住了邮箱的密码。使用脚本中名为“today”的情形。偷走平板电脑，可以够到什么？做了名为“both”的两处改动之后呢？再说出一处有帮助的改动。
::: solution
今天可以够到全部六样东西。账户能打开其中五样，邮箱则能打开全部。两处改动之后，通过账户可以够到今天的预约，通过邮箱可以够到邮件。平板电脑既不需要邮箱，也不需要完整的志愿者账户。给它一个自己的账户，只能显示今天的预约并打钩，晚上自动退出登录。
```check
G_ = {'v':['day','adm'],'c':['day','adm'],'adm':['all','don','key'],'key':['web','bak'],'m':['let','v','c'],'l':['m'],'t':['v','m']}
def go_(s_,g_):
    f_={s_}; w_=[s_]
    while w_:
        for x_ in g_.get(w_.pop(),[]):
            if x_ not in f_: f_.add(x_); w_.append(x_)
    return f_&{'day','all','don','web','bak','let'}
cut_ = lambda *p_: {k_:[x_ for x_ in v_ if (k_,x_) not in p_] for k_,v_ in G_.items()}
both_ = cut_(('v','adm'),('m','v'),('m','c'))
same(len(go_('t',G_)),6); holds(go_('t',both_)=={'day','let'})
same([len(go_(s_,G_)) for s_ in 'vcl'],[5,5,6]); same([len(go_(s_,both_)) for s_ in 'vcl'],[1,5,1])
same(len(go_('c',cut_(('v','adm'),('m','v'),('m','c'),('adm','key')))),3)
```
:::
::::

:::: exercise 最后一天 {#ex-5-4} ★★
Dot 离开了咖啡馆，双方好聚好散。Dot 有自己的账户，知道邮箱的密码，还曾经把支付服务的密钥复制到自己的电脑上。列出今天必须做的事。为什么“我们信任 Dot”不能成为不做的理由？
::: solution nocheck
停用 Dot 的账户，并结束它的会话。（会话就是从登录到退出之间的这段时间。）更换邮箱的密码并通知其他人；更好的办法是，趁此机会让每个人都用自己的账户访问邮箱。为支付服务换一把新密钥，停用旧的。这不是针对 Dot。Dot 的电脑可能会被偷或被卖掉，那些旧权限就落到了别人手里。Dot 没有了权限，也就不会被怀疑。
:::
::::

:::: exercise 更整洁的规则 {#ex-5-5} ★★★
一名志愿者把整条规则换成一行 `return action not in FORBIDDEN[person["role"]]`，并配上一张表，写明每个角色不可以做什么，还声称一切都没有变。用 3,870 个问题来测试，结果如何？后来网站增加了新操作 `delete`，却没有人去改表。这时，两个版本中各有多少人（共 43 人）可以删除预约？写一个本来能发现这个问题的测试。
::: solution
新的这一行根本不看预约。现在每名访客都能读取和取消全部 30 条，每名志愿者都能读取全部 30 条。在有账户的人当中，测试数出 2,280 次“可以”，而不是 360 次。轮到陌生人时，程序因出错而停止，因为表里没有那个角色。用原来的函数，谁都不能 `delete`，因为没有哪一行允许它。用禁止表，有账户的 42 个人全都可以。测试应该包含一种不存在的操作：对每个角色和每条预约，`may(person, "no such action", booking)` 都必须是“不”。新版本从第一天起就通不过这个测试。
```check
bad_ = {'visitor':{'export'},'volunteer':{'cancel','export'},'coordinator':set()}
roles_ = ['visitor']*30+['volunteer']*10+['coordinator']*2
same(sum('delete' not in bad_[r_] for r_ in roles_),42); same(30*sum(a_ not in bad_[r_] for r_ in roles_ for a_ in ('read','cancel','export')),2280)
```
:::
::::

## 自测 {#quiz}

```quiz
? Mia 已经登录，并打开 18 号预约。服务器必须检查什么？
- [ ] 只检查 Mia 是否已经登录
- [x] Mia 是否可以读取 18 号预约
- [ ] Mia 是否是从网站上的链接过来的
> 登录说明来的是谁。能不能做，则取决于人、操作和预约。

? “默认拒绝”是什么意思？
- [ ] 在有人投诉之前，拒绝所有请求。
- [x] 除非有规则允许，否则拒绝请求。
- [ ] 每个用户都要批准两次。
> 这样，忘了写的规则会带来一个有人注意到的“不”，而不是一个悄无声息的“可以”。

? 一个密码在公开的 Git 仓库里放了一个小时，然后被删掉了。现在怎么办？
- [ ] 什么也不用做，因为它已经没了。
- [ ] 删除整个仓库。
- [x] 换一个新密码，并停用旧的。
> 历史记录和每一份副本里都还有它。一直有程序在公开仓库里搜寻这样的密钥。
```
