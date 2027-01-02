---
title: 哪个警报是真的？
part: 3
minutes: 85
needs: "[贝叶斯公式](../probabilistic-reasoning/module_01_ZH.html#update)、Python 列表和字典"
lead: 每有人输错一次密码，咖啡馆就收到一个警报。两周之后，再也没有人看了。而就在其中一个夜晚，有人把十个账户挨个试了一遍。
goals:
  - 写出日后能回答问题的日志
  - 算出警报中有多少是真的，并选一条人们仍愿意看的规则
  - 把遭到入侵之后的步骤排好次序，并找出干净的备份
---

## 记下你日后想知道的事 {#log}

每当有人登录成功或失败，网站就在**日志**里写一行。每行包含时间、账户、请求来自的地址，以及结果。

绝不该出现在日志里的，是所输入的密码。输错的人，往往大部分都输对了，还有人会把密码输进用户名那一栏。一份写满“差一点就对”的密码的日志，会帮到每个读到它的小偷。

日志要有用，还得做到两件事。所有时钟必须一致，否则没有人能排出事情的先后。另外，每一行都要立刻复制到别处，网站在那里只能添加，不能改动。否则，控制了网站的人会先抹掉痕迹。

## 三条警报规则 {#rules}

一名志愿者设了一条规则：每输错一次密码就报警。每天有两三次，几乎都是有人手滑。于是警报都进了一个没有人打开的文件夹。

我们来看两周的情形。十名志愿者每天登录一两次，大约每七次尝试有一次输错。第六个夜晚，有人用 80 个密码去试 Ana 的账户。第十个夜晚，另一个人用同一个常见密码把每个账户都试了一次。这第二种攻击叫做**密码喷洒**。哪条规则能发现什么？

::: compute 两周的日志
```python
import random
from collections import Counter

random.seed(1)
NAMES = ["Ana", "Ben", "Cem", "Dot", "Eve", "Finn", "Gul", "Hal", "Ivy", "Jan"]
failures = []                                   # (hour, account, address)
log_ins = 0
for day in range(14):
    for name in NAMES:
        for _ in range(random.choice([1, 1, 2])):
            hour = 24*day + random.randrange(8, 22)
            while random.random() < 0.15:       # mistyped, try again
                failures.append((hour, name, name + "'s address"))
            log_ins += 1
honest = len(failures)
failures += [(24*5 + 2, "Ana", "address X")]*80             # sixth night, 2 a.m.
failures += [(24*9 + 3, name, "address Y") for name in NAMES]   # tenth night, 3 a.m.
print(f"{log_ins} log-ins, {honest} honest mistakes, {len(failures) - honest} failures by attackers")

def one_account(limit):
    """Hours in which one account had at least this many failures."""
    counts = Counter((hour, name) for hour, name, _ in failures)
    return [key for key, count in counts.items() if count >= limit]

def one_address(limit):
    """Hours in which one address failed with at least this many different accounts."""
    counts = Counter((hour, address) for hour, name, address in set(failures))
    return [key for key, count in counts.items() if count >= limit]

print("every failure:", len(failures), "alarms")
print("5 failures of one account in an hour:", one_account(5))
print("5 accounts from one address in an hour:", one_address(5))
```
```output
186 log-ins, 32 honest mistakes, 90 failures by attackers
every failure: 122 alarms
5 failures of one account in an hour: [(122, 'Ana')]
5 accounts from one address in an hour: [(219, 'address Y')]
```
:::

第一条规则响了 122 次，没有人听见。第二条规则响了一次，抓住了试 80 个密码的那个夜晚。它漏掉了另一个夜晚，因为每个账户只失败了一次。第三条规则恰好抓住了那一夜。两条规则合在一起，两周只响两次，而且两次都确实有问题。

（手里有许多地址的人，能躲过第三条规则。所以还要数一数，一小时内总共有多少个账户登录失败。）

三条规则读的是同一份日志。警报就是在向人索取时间，而时间是咖啡馆最缺的东西。

## 100 次有 95 次对，却大多是误报 {#base}

还有一个主意。多数志愿者总是从同样的地方登录，那么有人从新地方登录时就报警。卖家说，小偷的登录有 95% 会触发警报，正常登录只有 5% 会触发。听起来好极了。

::: example 这些警报中有多少是真的？
一个月有 400 次登录，假设其中 2 次是小偷。警报能发现其中的 $0.95\cdot2=1.9$ 次。正常登录中也有 $0.05\cdot398=19.9$ 次会触发，因为人们会旅行，也会换新手机。所以大约会响 22 次，其中只有 $1.9/21.8\approx9\%$ 是真的。
```check
real_, false_ = Rational(95,100)*2, Rational(5,100)*398
rounds(real_,'1.9'); rounds(false_,'19.9'); rounds(real_+false_,'21.8'); rounds(100*real_/(real_+false_),'8.7')
real2_, false2_ = Rational(8,10)*2, Rational(3,1000)*398
rounds(real2_,'1.6'); rounds(false2_,'1.2'); rounds(100*real2_/(real2_+false2_),'57')
```
:::

正常登录的次数大约是盗用的两百倍，所以数量多的一方的 5%，超过了数量少的一方的 95%。在警报响起之前，一件事本来有多常见，叫做它的**基础比率**。[贝叶斯公式](../probabilistic-reasoning/module_01_ZH.html#update)就是把同样的计算写成公式。许多警报最后进了没人看的文件夹，就是因为事先没有人算过。

能做些什么？第一，把两个迹象合起来：只有地址是新的，**并且**时间在午夜到早晨六点之间，才报警。假设小偷的登录仍有 80% 会触发，而正常登录只有 0.3%。那么真警报 1.6 个，误报 1.2 个，超过一半是真的。第二，让核实变得省事。给那名志愿者发一条消息：“凌晨三点从新地点登录的，是你吗？”里面不要放链接，因为小偷也会发这样的消息。你花一个小时也查不清的事，账户的主人五秒钟就能回答。

::: widget name=alarm-threshold
一小时内失败几次，警报才该响？移动界限，观察两条曲线。一个耐心的攻击者如果知道界限，会怎么做？（没有完美的界限。设为三次，每月大约误报一次。攻击者每小时只试到比界限少一次。界限为 5 时，每月就能试 2,880 次，超过 10,000 个常见密码的四分之一。）
:::

所以，每个界限下面都会留下缺口。再加一条按天计算的界限，能补上大部分缺口；而有了第二因素，猜中密码也没有用。

## 先止住，再查看，再清理 {#respond}

一天早晨，第三条规则响过，而且十次尝试中有一次是对的。从凌晨三点起，Ivy 的账户就敞开着。你首先做什么？人一着急，就会开始收拾：删掉陌生的文件，恢复网站，更换 Ivy 的密码。一小时之后，小偷又回来了，却没有人说得清是怎么进来的。

请按这个次序来。

1. **止住它。** 锁定 Ivy 的账户，结束所有打开的会话。只换密码不够，因为已经登录的人往往仍然保持登录。（**会话**就是从登录到退出之间的这段时间。）
2. **保留证据。** 趁还没有人动过，先复制日志和被改动的文件。
3. **找出入口，以及被够到的一切。** [模块 5](module_05_ZH.html#reach) 中的影响范围会告诉你该往哪里看。
4. **关上入口。** 否则后面的步骤都是白费。
5. **恢复。** 取回干净的数据，并更换所有可能被读到的秘密。
6. **告诉受影响的人，并写下学到的东西。** 不要等其他步骤都做完才做这一步。如果个人数据被读取、改动或丢失，欧洲法律要求立即向主管机构报告，最迟在发现后 [72 小时](https://gdpr-info.eu/art-33-gdpr/)之内，细节可以后补。只有在对人几乎没有风险时，才不需要报告。

在这一切之前，还有一步要在平静的日子里做：写下由谁决定、给谁打电话、备份在哪里，并把它打印出来。[美国标准机构 NIST](https://csrc.nist.gov/pubs/sp/800/61/r3/final) 发布了关于这种计划的建议。

## 哪份备份是干净的？ {#backup}

网站每晚保存一次，保留七份。假设日志显示，小偷在十二天前改掉了银行账号。那么七份里全是错误的账号。

所以，要紧的不只是多久保存一次，还有备份能追溯到多久以前。还要留几份更旧的，彼此间隔可以大一些。脚本比较四种方案，时间取在每种方案都刚做完备份的那一天。在早于入侵的备份中，最新的一份有多旧？

::: compute 备份能追溯多远？
```python
PLANS = {"7 daily": [(1, 7)], "30 daily": [(1, 30)],
         "7 daily, 4 weekly": [(1, 7), (7, 4)],
         "7 daily, 4 weekly, 6 monthly": [(1, 7), (7, 4), (30, 6)]}

def ages(plan):
    """The ages of the copies in days. (7, 4) means every 7 days, and 4 of them are kept."""
    return sorted({every*i for every, kept in plan for i in range(kept)})

print("break-in noticed after       2 days  12 days  40 days  100 days")
for name, plan in PLANS.items():
    row = []
    for days in (2, 12, 40, 100):
        clean = [age for age in ages(plan) if age > days]
        row.append(f"{clean[0]} days" if clean else "none")
    print(f"{name:28}{row[0]:>7}{row[1]:>9}{row[2]:>9}{row[3]:>10}   {len(ages(plan))} copies")
```
```output
break-in noticed after       2 days  12 days  40 days  100 days
7 daily                      3 days     none     none      none   7 copies
30 daily                     3 days  13 days     none      none   30 copies
7 daily, 4 weekly            3 days  14 days     none      none   10 copies
7 daily, 4 weekly, 6 monthly 3 days  14 days  60 days  120 days   15 copies
```
:::

昨晚的备份同时算作每日、每周和每月的备份，所以最后一种方案保留的是 15 份，而不是 17 份。它们能追溯五个月，而三十份每日备份只能追溯一个月。代价是，旧备份里缺少此后的改动。所以不要什么都从它恢复：银行账号和程序取自干净的备份，预约则取自今天的备份，用之前先检查。

备份应该放在哪里？给小型组织的建议常说 [3-2-1](https://www.cisa.gov/back-business-data)：连原件在内保留三份，用两种存储介质，其中一份放在别处。还要确保运行网站的账户不能删除备份。否则，小偷用同一把密钥就能把网站和备份一起删掉。

还剩一个问题：有人真的恢复过吗？从未试着恢复过的备份，只能算是一种指望。每年两次，在一台空电脑上恢复一份，看十条预约，并记下花了多长时间。

## 练习 {#exercises}

:::: exercise 更冷清的咖啡馆 {#ex-6-1} ★
十二月只有 100 次登录，其中一次是小偷。针对新地点的警报，效果与例题中相同。它的警报中有多大比例是真的？为什么比之前高？
::: solution
它能发现 $0.95$ 次盗用，并对 $0.05\cdot99=4.95$ 次正常登录误报。所以有 $0.95/5.9\approx16\%$ 是真的。警报还是同一个。但 100 次登录中有一次盗用，是 400 次中有两次的两倍，于是真警报的比例也几乎翻倍。
```check
same(Rational(5,100)*99,Rational(495,100)); rounds(100*0.95/5.9,'16'); same(Rational(1,100)/Rational(2,400),2)
```
:::
::::

:::: exercise 躲在界限以下 {#ex-6-2} ★★
攻击者知道“每个账户每小时失败五次就报警”这条规则，想用 10,000 个常见密码去试一个账户。如果绝不能触发警报，需要多长时间？再加上每天失败 20 次的界限，又需要多长时间？与第二因素放在一起看，这说明什么？
::: solution
每小时试四次，需要 2,500 小时，大约 104 天。每天试 19 次，需要 527 天。这更慢了，但并非不可能，何况有十个账户可以同时试。所以，警报规则能拖慢攻击者，并让攻击发出动静；第二因素则让结果毫无用处。一项措施留下的缺口，由另一项来补。
```check
same(10000/Integer(4),2500); rounds(2500/24,'104'); same(ceiling(Rational(10000,19)),527)
```
:::
::::

:::: exercise 正确的次序 {#ex-6-3} ★
有人写下了入侵之后所做的事。把它排成更好的次序，并说出哪里出了问题。“我用昨晚的备份恢复了网站，然后更换了 Ivy 的密码，又删掉了陌生的文件，打算晚上再看日志。”
::: solution nocheck
先锁定账户，结束会话。然后复制日志、陌生的文件和被改动的页面。接着查明小偷是什么时候进来的，因为只有知道这一点，才能判断哪份备份是干净的。之后关上入口，恢复数据，并更换各种秘密。昨晚的备份可能已经包含了那些改动。被删掉的文件是证据。而恢复后的网站有着同样的漏洞，所以晚上的日志里，大概已经有了下一次来访。
:::
::::

:::: exercise 份数更少，记得更久 {#ex-6-4} ★★
咖啡馆只放得下十份备份，希望即使 60 天之后才发现入侵，也能找到一份干净的。如果在 5 天之内发现，入侵之前的改动最多只能丢失一天。找出一个方案，并检查它。
::: solution
七份每日备份，再加上 30、60 和 90 天的各一份，就够了。它们的天数是 0 到 6、30、60 和 90，共十份。5 天后发现时，6 天前的那份是干净的，只比入侵早一天。60 天后发现时，90 天前的那份是干净的。每个月另外留存一份备份，要等它退出七份每日备份之后，才能删掉最旧的那份。缺口在 6 天与 30 天之间。如果 10 天后才发现，干净的备份是 30 天前的，入侵之前 20 天的改动就没有了。这是否可以接受，由咖啡馆来决定。
```check
ages_ = list(range(7))+[30,60,90]; clean_ = lambda d_: min(a_ for a_ in ages_ if a_>d_)
same(len(ages_),10); same([clean_(d_)-d_ for d_ in range(6)],[1]*6); same([clean_(60),clean_(10)-10],[90,20])
```
:::
::::

:::: exercise 两块硬盘 {#ex-6-5} ★★
一块备份硬盘，在恢复时有 5% 的可能因各种原因失败。咖啡馆有两块。两块都失败的可能性有多大？两块都放在服务器旁边的抽屉里，这对你的结果有什么影响？
::: solution
如果两次失败互不相干，两块都失败的概率是 $0.05^2=0.25\%$。但一场火灾、一根爆裂的水管或一个小偷，会同时毁掉或带走两块，写入备份的程序出了错也会如此。这时的概率就是那个共同原因的概率，第二块硬盘几乎不起作用。所以，应该有一份放在别处，并且用另一种存储介质。[可靠性与维修性](../reliability-engineering/module_03_ZH.html)会讨论这样的共同原因。
```check
same(Rational(5,100)**2,Rational(25,10000))
```
:::
::::

## 自测 {#quiz}

```quiz
? 同一个常见密码，在十个账户上各试了一次。哪条规则能发现？
- [ ] 一小时内同一账户失败五次
- [x] 一小时内同一地址涉及五个账户
- [ ] 都发现不了，因为每个账户只失败了一次
> 要数的是攻击中重复出现的东西。这里是地址，不是账户。

? 小偷的登录有 95% 会触发警报，正常登录有 5% 会触发。大多数警报却是误报，为什么？
- [x] 正常登录远比盗用多。
- [ ] 警报坏了。
- [ ] 小偷比卖家想的更会隐藏。
> 总数很大时的一小部分，可能比总数很小时的一大部分还要多。

? 你发现有陌生人以 Ivy 的身份登录着。首先做什么？
- [ ] 删掉陌生人改动过的东西。
- [ ] 恢复昨晚的备份。
- [x] 锁定账户，结束它打开的会话。
> 先止损，再保留证据。弄清入口之后，才轮到清理。
```
