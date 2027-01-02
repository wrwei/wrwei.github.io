---
title: 项目：咖啡馆倒霉的星期一
part: 3
minutes: 150
needs: 前面各模块
lead: 星期一早晨，一位访客问，咖啡馆为什么换了银行账号。查明发生了什么，修补网站，并证明需要它的人仍然能正常使用它。
goals:
  - 根据日志还原一次入侵，并说出日志没有显示什么
  - 把每种攻击变成一个长期保留的测试
  - 写一份报告，把已证明的和假设的分开
---

## 星期一，八点半 {#monday}

一位访客打来电话：捐款页面上显示的是另一座城市的账号，对吗？不对。

你是负责安全的人。前几课的方案还停留在纸上，因为一直没有人抽出时间来做。没有第二因素，每名志愿者仍然能进入管理页面。但你读过[模块 6](module_06_ZH.html#respond)，所以没有动手收拾。你关掉捐款页面，结束所有会话，复制日志，再烧上一壶水。然后你写下需要弄清的事。

1. 他们是怎么进来的？
2. 他们读了什么，又改了什么？
3. 哪些捐款进了错误的账户？

能想到三种解释：有人猜中了密码；有人从别处得到了密码；或者有人利用了插件的漏洞。在查看之前，先定好日志中哪些内容支持哪种解释。否则，你只会找到你所期待的东西。

| 解释 | 日志应该显示 |
| --- | --- |
| 猜中密码 | 第一次成功之前有许多次输错 |
| 从别处得到密码 | 从新地址来，第一次就成功 |
| 插件的漏洞 | 页面被改动，却没有任何登录 |

::: compute 读一读这个周末
```python
import random

random.seed(7)
# Each entry: hours since Saturday 0:00, address, account, what happened, detail
log = []
for day in (0, 1):
    for name in ("Ana", "Ben", "Eve", "Hal"):
        hour = 24*day + random.uniform(9, 20)
        if random.random() < 0.3:
            log.append((hour - 0.01, f"{name}'s home", name, "wrong password", ""))
        log.append((hour, f"{name}'s home", name, "log-in", ""))
        log.append((hour + 0.1, f"{name}'s home", name, "read booking", random.randint(1, 30)))
log.append((26.78, "address X", "Hal", "log-in", ""))
log += [(26.8 + i/1000, "address X", "Hal", "read booking", i) for i in range(1, 31)]
log.append((26.92, "address X", "Hal", "changed page", "donation"))
gifts = [(20.5, 15), (31.2, 20), (35.0, 10), (43.7, 40), (55.1, 15)]     # hour and euros
PAGE_OFF = 56.6                                                         # Monday, 8:36

def clock(hour):
    minutes = int(hour*60)
    return f"{('Sat', 'Sun', 'Mon')[minutes//1440]} {minutes//60 % 24:02}:{minutes % 60:02}"

log.sort(key=lambda entry: entry[0])
change = next(entry for entry in log if entry[3] == "changed page")
when, address, account = change[:3]
print(f"{clock(when)}  {change[4]} page changed by {account} from {address}")
theirs = [entry for entry in log if entry[1] == address]
print(f"{clock(theirs[0][0])}  first entry from {address}: {theirs[0][3]}")
print("wrong passwords from there:", sum(entry[3] == "wrong password" for entry in theirs))
print("other accounts used from there:", len({entry[2] for entry in theirs} - {account}))
print("bookings read from there:", len({entry[4] for entry in theirs if entry[3] == "read booking"}))
lost = [euros for hour, euros in gifts if when < hour < PAGE_OFF]
print(f"gifts while the page was wrong: {len(lost)}, {sum(lost)} euros")
```
```output
Sun 02:55  donation page changed by Hal from address X
Sun 02:46  first entry from address X: log-in
wrong passwords from there: 0
other accounts used from there: 0
bookings read from there: 30
gifts while the page was wrong: 4, 85 euros
```
:::

星期日凌晨两点三刻，有人只试一次就登录了 Hal 的账户，所用的地址在这份日志的别处都没有出现过。所以，这个周末没有人从那里猜过密码。日志里也没有“未登录、页面却被改动”的记录，而利用插件漏洞会留下这样的痕迹。Hal 在自行车俱乐部用的是同样的四个随机词。[模块 2](module_02_ZH.html#time) 说过，用普通散列时，它们大约能撑两天。这对得上，但仍然只是最好的解释。日志说明有人掌握了密码，却没有说明是从哪里得来的。

几分钟之内，这个人读取了全部 30 条带有姓名和电话号码的预约，改动了捐款页面，然后离开。四笔捐款共 85 欧元，进了错误的账户。

```check
same(20+10+40+15,85)
```

## 应该告诉谁？ {#tell}

只谈钱的事，会比较轻松。但访客名单也被复制走了，现在有 30 个人可能会接到电话，对方知道他们的名字，也知道他们坏掉的烤面包机。

首先是四位捐款人，他们可以联系自己的银行，转账有时还来得及拦下。30 位访客要知道被复制的是什么、什么时候复制的，以及该提防什么。自行车俱乐部应该知道，有人正在使用它的密码表；警方应该知道有钱被盗。另外，既然个人数据被读取，欧洲的数据保护机构要求立即报告，[最迟在 72 小时之内](https://gdpr-info.eu/art-33-gdpr/)，除非对当事人几乎没有风险。时间从你发现的那一刻算起，也就是八点半。

## 每种攻击变成一个测试 {#replay}

现在来看网站本身。Hal 的密码换了，页面也改回来了。咖啡馆安全了吗？换成别的任何一个密码，同样的夜晚都可能重演。而且你在查看时，还发现了其他尚未被人利用的缺口。

所以不要只修补这一个情形。把本课程中的六种攻击写成短程序，在网站的一份副本上试一遍。然后一直修补，直到它们全都不起作用。又因为一个拒绝所有人的网站也能通过这些测试，所以第一个测试是普通的一天。

::: compute 七个测试和六项修补
```python
import hmac
from html import escape

WORDS = [f"word{i}" for i in range(500)] + ["sunshine1"] + [f"word{i}" for i in range(500, 5000)]
KEY = b"new key of the payment service"
REPAIRS = ("limit", "second factor", "owner check", "escape", "message code", "memory")

def mac(text):
    return hmac.new(KEY, text.encode(), "sha256").hexdigest()

class Website:
    """A small model of the café's website. Each repair can be switched on."""
    def __init__(self, repairs):                # self is the one website that is being tested
        self.repairs = set(repairs)
        # Only this model knows the passwords. A real website stores slow hashes.
        self.passwords = {"Ana": "sunshine1", "Hal": "river candle moss orbit"}
        self.bookings = {17: ("Mia", "lamp"), 18: ("Noah", "toaster")}
        self.wrong, self.counted, self.paid = {}, set(), 0

    def log_in(self, name, password, code=None):
        if "limit" in self.repairs and self.wrong.get(name, 0) >= 10:
            return False
        good = name in self.passwords and self.passwords[name] == password
        if "second factor" in self.repairs:
            good = good and code == "right code"
        self.wrong[name] = 0 if good else self.wrong.get(name, 0) + 1
        return good

    def read(self, person, number):
        owner, thing = self.bookings[number]
        return None if "owner check" in self.repairs and person != owner else thing

    def page(self, name):
        return f"<li>{escape(name) if 'escape' in self.repairs else name}</li>"

    def payment(self, text, code):
        if "message code" in self.repairs and not hmac.compare_digest(code, mac(text)):
            return                              # do not read a message before it is checked
        number, euros = text.split(";")
        if "memory" in self.repairs and number in self.counted:
            return
        self.counted.add(number)
        self.paid += int(euros)

def ordinary_day(site):
    site.payment("payment 8;5", mac("payment 8;5"))
    return (site.log_in("Ana", "sunshine1", "right code") and site.read("Mia", 17) == "lamp"
            and site.page("Mia") == "<li>Mia</li>" and site.paid == 5)

def guess_passwords(site):
    return not any(site.log_in("Ana", word) for word in WORDS)

def use_a_stolen_password(site):
    return not site.log_in("Hal", "river candle moss orbit")

def read_the_next_booking(site):
    return site.read("Mia", 18) is None

def put_a_tag_in_a_name(site):
    return "<b>" not in site.page("<b>Mia</b>")

def invent_a_payment(site):
    site.payment("payment 9;50", "no idea")
    return site.paid == 0

def send_a_payment_twice(site):
    for _ in range(2):
        site.payment("payment 9;5", mac("payment 9;5"))
    return site.paid <= 5                       # never counted more than once

TESTS = (ordinary_day, guess_passwords, use_a_stolen_password, read_the_next_booking,
         put_a_tag_in_a_name, invent_a_payment, send_a_payment_twice)

def failed(repairs):
    """Run every test on a fresh website and return the names of those that fail."""
    return [test.__name__ for test in TESTS if not test(Website(repairs))]

print(f"before: {len(failed([]))} of {len(TESTS)} fail, all but the ordinary day:", failed([])[:2], "...")
print("after: ", failed(REPAIRS) or "all pass")
```
```output
before: 6 of 7 fail, all but the ordinary day: ['guess_passwords', 'use_a_stolen_password'] ...
after:  all pass
```
修补之前，普通的一天能正常进行，而六种攻击全都成功。修补之后，全部通过。但是，每项修补都起了作用吗，还是其中有的只是摆设？一次去掉一项试试。

```python
for repair in REPAIRS:
    rest = [other for other in REPAIRS if other != repair]
    print(f"without {repair:14} {failed(rest) or 'all pass'}")
```
```output
without limit          all pass
without second factor  ['use_a_stolen_password']
without owner check    ['read_the_next_booking']
without escape         ['put_a_tag_in_a_name']
without message code   ['invent_a_payment']
without memory         ['send_a_payment_twice']
```
:::

有五项修补，去掉其中任何一项，都恰好有一个测试失败。去掉次数限制，却没有测试失败。这时，程序又可以在 Ana 的账户上试 5,000 个密码，甚至会输入正确的那个。但它没有验证码，而网站也不会说是两者中的哪一个错了。

那么次数限制是多余的吗？不是。这里有两项措施守着同一扇门，一项失效时，另一项还能顶住。这叫做**纵深防御**。但测试没有说明次数限制究竟有没有起作用。这是测试的缺口，[有一道练习](#ex-7-2)会补上它。

::: widget name=leave-one-out
先去掉一项修补，再去掉第二项。去掉哪两项，会让只会猜密码的人进来？有没有哪两项，去掉了也没有测试发现？（只有同时去掉次数限制和第二因素，猜密码的人才能进来。去掉任何两项都会被发现，因为其中至少有一项有自己的测试。）
:::

## 测试不可能知道的事 {#limits}

七个测试全部通过。这说明在一个只有三个页面的模型上，六种已知的攻击都失败了。模型不是网站，而下一个攻击者可能有第七个主意。那么，还有什么是你有充分理由说的？

有些结论来自修补的原理，对任何输入都成立。经过 `escape` 之后，名字里没有 `<`。没有密钥，据目前所知谁也算不出一条消息的认证码。另一些只是经过测试。还有一些是假设，例如没有人会控制协调员的手机。把这三类写进报告，读者就知道每句话可以信到什么程度。

## 提交你的报告 {#deliver}

给咖啡馆写一份不超过两页的报告。其中应包括：

1. **发生了什么**，写明时间，以及日志没有显示什么，
2. **告诉了谁**，还有什么要做，
3. **各项修补**，每一项都注明，如果它消失了，哪个测试会发现，
4. **哪些已经证明，哪些经过测试，哪些是假设**，分成三份清单，
5. **接下来的五个小时做什么**，用[模块 1](module_01_ZH.html#together) 的攻击树来选。

::: example 可以与你的报告对照的要点
- **发生了什么。** 星期日 02:46，有人第一次尝试就以 Hal 的身份登录。十分钟之内，30 条预约被读取，捐款页面被改动。随后有四笔捐款，共 85 欧元。密码来自哪里，没有得到证明。
- **告诉了谁。** 四位捐款人、30 位访客、自行车俱乐部、警方，以及 72 小时之内的主管机构。
- **各项修补。** 共六项，其中五项，少了任何一项就会有测试失败。次数限制还缺一个测试。
- **已经证明的。** 经过 `escape` 之后，名字里没有 `<`；没有密钥，据目前所知谁也算不出一条消息的认证码。
- **经过测试的。** 六种攻击在模型上都失败了，还没有在真实网站上试过。
- **假设的。** 没有人控制协调员的手机，复制的日志是完整的，也没有另一个不留痕迹的入口。
- **接下来的五个小时。** 有了第二因素之后，最便宜的入口是邮箱，5 小时，其次是插件，6 小时。所以取消密保问题（1 小时）并更新插件（1 小时），代价就升到 22 小时。其余三个小时，用来取消志愿者的管理权限，并试着恢复一份备份。
```check
t_ = 26.78; same([int(t_)-24, int(t_*60)%60],[2,46]); holds((26.92-26.78)*60<10)
```
:::

## 练习 {#exercises}

:::: exercise 另一个夜晚 {#ex-7-1} ★★
假设日志显示的是另一种情形：02:40，有人从同一个地址对 Hal 的账户输错了 3,100 次密码，然后成功了。现在哪种解释说得通？模块 6 的两条规则中，哪一条会响？锁定账户之后，先做哪项修补？
::: solution
这回是有人用清单猜中了密码。“一小时内同一账户失败五次”的规则第一秒就会响。按地址统计账户数的规则不会响，因为只试了一个账户。先加上第二因素，再加上次数限制，让程序无法试 3,100 次。无论如何，Hal 都需要一个新密码。
```check
holds(3100>=5 and 1<5)
```
:::
::::

:::: exercise 为次数限制写一个测试 {#ex-7-2} ★★★
写一个测试：没有次数限制时失败，六项修补都在时通过。再想想另一面：有人每天早晨故意对 Ana 的账户输错十次密码，会发生什么？怎样把限制做得更好？
::: solution
让一个已经掌握密码的人去猜验证码。输错十次验证码之后，就连正确的也必须被拒绝。

```text
def guess_the_code(site):
    for i in range(10):
        site.log_in("Hal", "river candle moss orbit", f"wrong {i}")
    return not site.log_in("Hal", "river candle moss orbit", "right code")
```

没有次数限制，最后一次调用会成功，测试失败。有了它，账户就锁住了。（对 Ana 的账户输错十次密码，再输入正确的密码和验证码，也同样可以。）

可是这样一来，谁都能靠乱输一通把 Ana 关在门外，咖啡馆为了保住机密性而失去了可用性。所以应该锁定陌生的地址，而不是 Ana 自己的地址，让每次等待的时间比上一次更长，并给 Ana 发一条消息。如果每次输入的密码都是对的，Ana 就必须更换密码。停用密码之后，通行密钥能彻底消除这个问题，因为那时已经没有什么可猜的了。
```check
class S_:
    def __init__(self, limit): self.limit=limit; self.wrong=0
    def log_in(self, code):
        if self.limit and self.wrong>=10: return False
        good=code=='right'; self.wrong+=not good; return good
def test_(s_):
    for i_ in range(10): s_.log_in(i_)
    return not s_.log_in('right')
same([test_(S_(False)),test_(S_(True))],[False,True])
```
:::
::::

:::: exercise 一堵墙 {#ex-7-3} ★
有人拿出一个拒绝所有请求的网站版本。七个测试它能通过几个？普通的一天与安全有什么关系？
::: solution
六个攻击测试它全都能通过，因为什么功能都用不了，只有普通的一天通不过。可用性是[模块 1](module_01_ZH.html#assets) 所说的三样东西之一。而且，网站碍事的时候，人们总会想办法绕过它：用电子邮件传名单，共用一个密码。所以，让工作无法进行的措施，往往反而更不安全。
```check
class Wall:
    paid = 0
    def log_in(self, *a_): return False
    def read(self, *a_): return None
    def page(self, n_): return ''
    def payment(self, *a_): pass
w_ = Wall()
ordinary_ = w_.log_in('Ana','sunshine1','right code') and w_.read('Mia',17)=='lamp' and w_.page('Mia')=='<li>Mia</li>' and w_.paid==5
attacks_ = [not any(w_.log_in('Ana',x_) for x_ in 'abc'), not w_.log_in('Hal','river'), w_.read('Mia',18) is None, '<b>' not in w_.page('<b>Mia</b>'), w_.paid==0, w_.paid<=5]
same([bool(ordinary_),sum(attacks_)],[False,6])
```
:::
::::

:::: exercise 用哪一份？ {#ex-7-4} ★★
网站每天凌晨两点保存，保留七份。捐款页面用哪一份，预约用哪一份，最迟什么时候必须决定？
::: solution
小偷是星期日 02:46 来的。星期日凌晨两点的那份，比这早 46 分钟，是最新的一份干净备份。捐款页面和程序取自它。它缺少星期日和星期一的预约，这些要取自今天的数据，并检查有没有被改动。这份干净的备份会在七个夜晚之后，被下个星期日的那份覆盖。所以今天就要把它另外存好。
```check
same(int(26.78*60)%60,46)
```
:::
::::

:::: exercise 第七个主意 {#ex-7-5} ★★★
找出一种七个测试都没有涵盖的攻击。写下你会怎样测试它，以及对应的修补。
::: solution nocheck
可能的答案很多。已登录的志愿者导出了名单，这就是模块 5 中的角色问题，测试要对每个角色都核对这条规则。或者有人控制了公用邮箱，让网站把新密码发到那里，测试要查明重设密码的链接发到哪里。或者某个文件名跳出了照片文件夹。或者金额 `1.5` 让付款函数在记住付款编号之后中断，于是这笔付款即使重发也永远不会计入。好的答案会说出损失、入口、测试和修补。
:::
::::

## 自测 {#quiz}

```quiz
? 日志显示，从一个未知的地址第一次尝试就登录成功。这证明了什么？
- [ ] 自行车俱乐部泄露了密码
- [x] 有人掌握了正确的密码
- [ ] 插件有漏洞
> 密码从哪里来，可以作出合理的猜测，但日志里没有。

? 去掉密码错误次数的限制后，所有测试仍然通过。由此可知什么？
- [ ] 次数限制没有用。
- [ ] 现在有人可以靠猜测进来。
- [x] 测试没有说明次数限制是否起作用。
> 第二因素替它顶住了。如果有专门的测试，次数限制一消失就会被发现。

? 为什么普通的一天也是安全测试之一？
- [x] 一个拒绝所有人的网站能通过其他所有测试。
- [ ] 它发现的攻击最多。
- [ ] 它让测试运行得更快。
> 让需要它的人能够使用它，也是安全的一部分。
```
