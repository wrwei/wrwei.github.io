---
title: 项目：重放温室里的四个夜晚
part: 3
minutes: 90
needs: 需求 R1 至 R4 与模块 1–6
lead: 两个控制器在正常的夜晚都通过了全部测试。到了糟糕的夜晚，其中一个在触点闭合 136 毫秒后才让电机停下。重放四个夜晚，根据时序轨迹解释每次失败，再找出测试仍会漏掉的缺陷。
goals:
  - 预测控制器在每个棘手的夜晚会违反哪条需求
  - 给出能区分有缺陷的控制器与已修复控制器的时序轨迹和测试
  - 说明在模拟时钟上重放能证明什么、不能证明什么
---

## 阅读任务说明 {#brief}

社团手里有控制器的第一版和修复后的版本。单看名字就知道哪个更好，你要做的是拿出证据。哪些测试能区分两者，这些测试又会漏掉哪些缺陷？

两个控制器读取同一个传感器，控制同一台电机，写入同一块闪存。处理器一空出来，就执行已就绪步骤中最紧急的一个，次序是先 `stop`，再 `sample`，最后 `store`。为了让轨迹简短，这里不发送报告，但仍会为 R3 算出报告中的平均值。

| | 有缺陷 | 已修复 | 相关模块 |
| --- | --- | --- | --- |
| 闪存写入 | 等到写完为止 | 启动后稍后再看 | [模块 4](module_04_ZH.html#states) |
| 读数 | 拿来就用 | 无效就排除 | [模块 2](module_02_ZH.html#valid) |
| 环形缓冲区 | 4 个槽 | 16 个槽 | [模块 6](module_06_ZH.html#size) |
| 环已满 | 悄悄丢掉记录 | 对拒收的记录计数 | [模块 6](module_06_ZH.html#visible) |

每次重放持续两秒，所以共有二十次采样。

| 夜晚 | 发生了什么 | 限位触点闭合时刻 |
| --- | --- | --- |
| 正常 | 每次写入 20 毫秒 | 1,740 毫秒 |
| 突发 | 1,040 毫秒时发生六个事件 | 1,740 毫秒 |
| 慢写入 | 第 10 条记录要写 250 毫秒 | 1,120 毫秒 |
| 传感器故障 | 第 12 至 14 次采样返回码值 0 | 1,740 毫秒 |

现在写下你的预测。在每个夜晚，有缺陷的控制器会违反 [R1、R2](module_01_ZH.html#requirement)、[R3](module_02_ZH.html#valid) 和 [R4](module_06_ZH.html#visible) 中的哪几条？

## 重放这些夜晚 {#replay}

函数 `verdict` 是**测试判据**，也就是测试中知道正确答案的那一部分。它直接根据当晚的数据算出平均值，从不询问控制器。如果两者使用同一个函数，[就可能犯同样的错误，结果还彼此吻合](../software-engineering/module_03_ZH.html#oracle)。

::: compute 两个控制器，四个夜晚
```python
def steady(k):
    return 1400 + k % 3                       # 20.00 to 20.10 degrees

def loose(k):
    return 0 if 12 <= k < 15 else steady(k)   # a loose wire for three samples

NIGHTS = {                    # sensor, contact closes, six events at, slow writes
    "normal": (steady, 1740, None, {}),
    "burst": (steady, 1740, 1040, {}),
    "slow writer": (steady, 1120, None, {10: 250}),
    "bad sensor": (loose, 1740, None, {}),
}
FAULTY = {"waits": True, "checks": False, "slots": 4, "counts": False}
REPAIRED = {"waits": False, "checks": True, "slots": 16, "counts": True}

def replay(night, controller):
    code, contact, burst, slow = night
    ring, stored, starts, used, log = [], [], [], [], []
    made = dropped = noted = done_at = free_at = 0
    motor_off = writing = None
    for now in range(2000):
        if now == burst:
            noted = 6                         # the handler only notes the events
        if now < free_at:
            continue                          # a step is still running
        new, noted = noted, 0                 # the loop makes their records
        if motor_off is None and now >= contact:
            free_at = motor_off = now + 2
            log.append((now, "stop the motor"))
        elif now >= 100 * len(starts):
            value = 5 * code(len(starts)) - 5000
            log.append((now, f"take sample {len(starts)}"))
            starts.append(now)
            if not controller["checks"] or -1000 <= value <= 5000:
                used.append(value)
            new += 1
            free_at = now + 3
        elif writing is not None and now >= done_at:
            stored.append(writing)
            writing, free_at = None, now + 1
        elif writing is None and ring:
            writing = ring.pop(0)
            log.append((now, f"start writing record {writing}"))
            done_at = now + 1 + slow.get(writing, 20)
            free_at = done_at if controller["waits"] else now + 1
        for _ in range(new):
            if len(ring) < controller["slots"]:
                ring.append(made)
            elif controller["counts"]:
                dropped += 1
            made += 1
    in_hand = len(ring) + (writing is not None)
    return {
        "starts": starts, "motor off": motor_off, "stored": stored, "log": log,
        "report": (round(sum(used) / len(used) / 100, 2), len(starts) - len(used)),
        "dropped": dropped, "unexplained": made - len(stored) - in_hand - dropped,
    }

def verdict(night, controller):
    code, contact, _, _ = night
    result = replay(night, controller)
    starts, stored = result["starts"], result["stored"]
    motor_off = result["motor off"]
    truth = [code(k) / 20 - 50 for k in range(20)]
    valid = [t for t in truth if -10 <= t <= 50]
    report = round(sum(valid) / len(valid), 2), 20 - len(valid)
    on_time = all(0 <= s - 100 * k <= 20 for k, s in enumerate(starts))
    met = {
        "R1": len(starts) == 20 and on_time,
        "R2": motor_off is not None and motor_off - contact <= 10,
        "R3": result["report"] == report,
        "R4": result["unexplained"] == 0 and stored == sorted(stored),
    }
    return " ".join(rule for rule, ok in met.items() if not ok) or "pass"

for name, night in NIGHTS.items():
    faulty, repaired = verdict(night, FAULTY), verdict(night, REPAIRED)
    print(f"{name:12} faulty: {faulty:6} repaired: {repaired}")
```
```output
normal       faulty: pass   repaired: pass
burst        faulty: R4     repaired: pass
slow writer  faulty: R1 R2  repaired: pass
bad sensor   faulty: R3     repaired: pass
```
正常的夜晚无法区分两个控制器。其余三个夜晚各让有缺陷的控制器违反不同的需求。再把两个控制器在慢写入前后的动作打印出来。

```python
for who, controller in (("faulty", FAULTY), ("repaired", REPAIRED)):
    print(who)
    for now, event in replay(NIGHTS["slow writer"], controller)["log"]:
        if 1000 <= now < 1290:
            print("   ", now, event)
```
```output
faulty
    1000 take sample 10
    1003 start writing record 10
    1254 stop the motor
    1256 take sample 11
    1259 take sample 12
    1263 start writing record 11
    1285 start writing record 12
repaired
    1000 take sample 10
    1003 start writing record 10
    1100 take sample 11
    1120 stop the motor
    1200 take sample 12
    1255 start writing record 11
    1277 start writing record 12
```
两者都在 1,003 毫秒时启动慢写入。此后有缺陷的控制器什么也不做，直到 1,254。触点在 1,120 闭合，所以它的电机在 136 毫秒后才断电，而不是 2 毫秒。

在传感器故障的那一夜，没有任何步骤迟到，也没有记录丢失。看看每个控制器算出的平均值，以及它说自己排除了几个读数。

```python
for who, controller in (("faulty", FAULTY), ("repaired", REPAIRED)):
    print(who, replay(NIGHTS["bad sensor"], controller)["report"])
```
```output
faulty (9.54, 0)
repaired (20.05, 3)
```
整个夜晚，温室都在 20.05 °C 上下。唯一的异样是 9.54 °C 这个平均值，而报告里没有任何解释。

现在来检验这些测试。每次只把一处缺陷放进已修复的控制器。再让触点在正常夜晚的 100 个不同时刻闭合，各重放一次，以防原来的时刻只是碰巧没事。

```python
for fault in FAULTY:
    mutant = dict(REPAIRED)
    mutant[fault] = FAULTY[fault]
    caught = [name for name in NIGHTS if verdict(NIGHTS[name], mutant) != "pass"]
    print(f"only {fault}={FAULTY[fault]}: caught by {caught or 'no night'}")

for who, controller in (("faulty", FAULTY), ("repaired", REPAIRED)):
    late = sum("R2" in verdict((steady, contact, None, {}), controller)
               for contact in range(1700, 1800))
    print(f"normal night, {who}: R2 broken for {late} of 100 contact times")
```
```output
only waits=True: caught by ['slow writer']
only checks=False: caught by ['bad sensor']
only slots=4: caught by no night
only counts=False: caught by no night
normal night, faulty: R2 broken for 12 of 100 contact times
normal night, repaired: R2 broken for 0 of 100 contact times
```
:::

把你的预测与第一段输出对照。每错一处，就在轨迹中找出第一行出乎你意料的事件。

::: widget name=night-replay
选择慢写入，在两个控制器之间切换。是什么让电机一直等着？再选正常的夜晚，改变触点闭合的时刻。哪些时刻明明没有任何异常，有缺陷的控制器却会违反 R2？
:::

## 这些测试能发现所有缺陷吗？ {#tests}

故意带有一处缺陷的控制器称为[变异体](../software-engineering/module_03_ZH.html#enumerate)。四个变异体中有两个在每个夜晚都存活了下来。只有四个槽的那个在突发中丢了两条记录，但它计了数，所以满足 R4。还没有哪条需求规定：只要到达和写入不超出约定，每条记录都必须保留。不计数的那个从来没有机会暴露，因为 16 个槽在这几个夜晚都没有装满。所以，一个幸存者需要一条新需求，另一个需要一个更棘手的夜晚。练习 3 补上需求，练习 4 补上夜晚。

脚本输出的最后两行还提醒了另一件事。即使在正常的夜晚，有缺陷的控制器在 100 个触点时刻中也有 12 个会让电机停得太晚。我们的正常夜晚恰好用了一个无害的时刻。一次重放只检验一种对齐方式。要么把各种对齐方式逐一试遍，要么证明一个涵盖所有情形的上界。这两个控制器从不中途打断一个步骤，所以可以套用[模块 5 中分段的论证](module_05_ZH.html#ex-5-5)。在已修复的控制器里，`stop` 最多等待一个 3 毫秒的步骤，所以无论触点何时闭合，电机都在 $3+2=5$ 毫秒内断电。在正常的夜晚，有缺陷的控制器可能要先等一次 21 毫秒的写入，电机最多可能要 23 毫秒才断电。

```check
same((3+2,1+20+2),(5,23))
```

## 重放不能说明什么 {#limits}

脚本检验的是程序是否符合模型。模型是否描述了真实的温室，是[另一个问题](../systems-simulation/module_04_ZH.html#verify)。

| 重放的假设 | 在设备上 |
| --- | --- |
| 每一步恰好用脚本中给定的时间 | 时间随数据、内存和编译器而变。要测量它们，并论证一个上限 |
| 每一步都用最长时间就是最坏情况 | 某一步提前结束，可能让一个长步骤赶在触点闭合前一刻开始。上界涵盖这种情形，只按最长时间重放却发现不了 |
| 触点只闭合一次，计数器也不回绕 | 触点会抖动，时钟每 65.5 秒回绕一次。[模块 3](module_03_ZH.html#wrap) 的测试还要在这个控制器上运行 |
| 中断、事件记录和步骤之间的切换不花时间 | 它们都要花时间，有些代码还必须关闭中断 |
| 一个完美的时钟 | 记录器的时钟会漂移，测量仪器[本身也有误差](../systems-integration/module_04_ZH.html#clock) |
| 闪存总会写完 | 它可能损坏。模块 4 中的超时处理在这里没有经过检验 |
| 逻辑由 Python 运行 | 设备运行的是另一份代码，它也需要同样的测试 |

下一步可以在真实的处理器上运行真实的程序，让它面对模拟的传感器和电机。这就是**硬件在环测试**。给处理器留一根空闲的输出线，让程序在每一步开始时给它加上电压，结束时撤掉。**逻辑分析仪**是记录导线电压何时变化的仪器，它给出的时序轨迹可以与这里的轨迹并排对照。

## 提交你的推荐意见 {#deliver}

1. **时序轨迹。** 给出两个控制器在突发那一夜的轨迹。标出最先不同的一行。解释有缺陷的控制器为什么从第 14 条记录直接跳到第 17 条。
2. **测试表。** 对每个夜晚，写明设置、每条需求的预期结果，以及它要捕捉的缺陷。把练习 3 和练习 4 中的两项测试也列进去。
3. **一页理由。** 推荐一个控制器。分别说明重放表明了什么、上界保证了什么，以及还要在设备上测量什么。再举出一种你的所有测试都发现不了的缺陷。

## 练习 {#exercises}

:::: exercise 阅读有缺陷的轨迹 {#ex-7-1} ★
在慢写入那一夜，有缺陷的控制器把第 11、12 次采样各推迟了多久？哪一次违反了 R1？
::: solution
第 11 次采样应在 1,100 开始，实际在 1,256 开始，晚了 156 毫秒。第 12 次应在 1,200 开始，实际在 1,259 开始，晚了 59 毫秒。两次都超过 20 毫秒，都违反 R1。
```check
same((1256-1100,1259-1200),(156,59))
```
:::
::::

:::: exercise 解释“十二”这个数 {#ex-7-2} ★★
在正常的夜晚，有缺陷的控制器在 100 个触点时刻中有 12 个让电机停得太晚。用各步骤的时长推导出这个数。设 $c$ 为从最近一次采样释放到触点闭合的时间。
::: solution
采样从 0 到 3，阻塞的写入从 3 到 24。$c\le3$ 时，触点最晚在 3 就得到处理，写入还没有开始。$4\le c\le24$ 时必须等到 24，电机在 26 断电。响应时间 $26-c$ 在 $c<16$ 时大于 10。于是 $c=4,\ldots,15$，共十二个值。
```check
same(len([c_ for c_ in range(100) if 4<=c_<=24 and 26-c_>10]),12)
```
:::
::::

:::: exercise 缺少的需求 {#ex-7-3} ★★
写出需求 R5，使四个槽的控制器违反它，而已修复的控制器满足它。四个夜晚中哪一个能显出区别？
::: solution nocheck
R5：从环上次变空算起，只要到达和写入都守住了模块 6 的约定，就不得丢弃任何记录。突发那一夜遵守这些约定。四个槽的控制器丢弃两条记录，违反 R5。已修复的控制器一条也没有丢。
:::
::::

:::: exercise 更棘手的夜晚 {#ex-7-4} ★★★
设计第五个夜晚，抓住那个不对丢失计数的变异体。让第 4 条记录写 1,500 毫秒，突发仍在 1,040。运行之前，先算出已修复的控制器应该计入多少条丢弃的记录。这一夜里 R5 被违反了吗？
::: solution
第 4 条记录的写入从 403 开始，到 1,904 结束。这期间到达的有第 5 至 19 次采样，共十五次，再加六个事件。21 条记录争用 16 个槽，所以拒收五条。已修复的控制器计入五条，满足 R4。变异体说不清五条记录的去向，违反 R4。这个数与模块 6 的公式一致，$6+\lfloor1500/100\rfloor-16=5$。R5 没有被违反，因为慢写入先打破了约定。
```check
same(403+1+1500,1904)
same(len([k_ for k_ in range(20) if 404 <= 100*k_ < 1904])+6-16,5)
same(6+1500//100-16,5)
```
:::
::::

## 自测 {#quiz}

```quiz
? 两个控制器都通过了正常夜晚的测试。这说明什么？
- [ ] 有缺陷的控制器没有要紧的缺陷。
- [x] 这个夜晚的触点在 1,740 毫秒闭合，没有出现使两者表现不同的情形。
- [ ] 测试判据是错的。
> 只有让两个程序表现不同，测试才能区分它们。

? 测试判据为什么根据当晚的数据计算平均值，而不用控制器的读数？
- [x] 否则，控制器检查中的缺陷会同时出现在两边。
- [ ] 这样更快。
- [ ] 控制器已经把读数丢掉了。
> 判据若与被测程序共用代码，就可能犯同样的错。

? 一个变异体通过了你的全部测试。首先应该得出什么结论？
- [ ] 这处缺陷不会造成危害。
- [ ] 已修复的控制器也有同样的缺陷。
- [x] 可能缺少一项测试或一条需求。
> 这里一个变异体需要更棘手的夜晚，另一个需要新的需求。

? 重放支持哪种说法？
- [ ] 设备上的电机总能在 10 毫秒内停下。
- [x] 在模型中，已修复的控制器在运行过的每次重放中都满足 R2。
- [ ] 闪存的写入从不超过 250 毫秒。
> 要对设备下结论，必须测量真实的时间，并给出上限。
```
