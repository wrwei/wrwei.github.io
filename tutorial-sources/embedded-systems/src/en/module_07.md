---
title: Project — replay four nights in the greenhouse
part: 3
minutes: 90
needs: requirements R1 to R4 and Modules 1–6
lead: Two controllers pass every test on a normal night. On a bad night one of them stops the motor 136 ms after the contact closes. Replay four nights, explain each failure from its timing trace and find the faults that your tests would still miss.
goals:
  - Predict which requirement each difficult night will break
  - Produce timing traces and tests that tell a faulty controller from a repaired one
  - Say what a replay on a simulated clock can and cannot establish
---

## Read the brief {#brief}

The club has the first version of its controller and a repaired one. The names already say which is better. Your job is the evidence. Which tests tell the two apart, and which faults would those tests miss?

Both controllers read the same sensor, stop the same motor and write to the same flash memory. Whenever the processor is free it takes the most urgent step that is ready, `stop` before `sample` before `store`. Sending the report is left out to keep the traces short. Its average is still worked out for R3.

| | Faulty | Repaired | Module |
| --- | --- | --- | --- |
| Flash write | Waits until it is finished | Starts it and looks again | [Module 4](module_04_EN.html#states) |
| Reading | Uses it as it comes | Leaves it out if it is invalid | [Module 2](module_02_EN.html#valid) |
| Ring buffer | 4 slots | 16 slots | [Module 6](module_06_EN.html#size) |
| Full ring | Loses the record in silence | Counts the record it refuses | [Module 6](module_06_EN.html#visible) |

Each replay lasts two seconds, so there are twenty samples.

| Night | What happens | End-stop contact closes at |
| --- | --- | --- |
| Normal | Every write takes 20 ms | 1,740 ms |
| Burst | Six events come at 1,040 ms | 1,740 ms |
| Slow writer | Record 10 takes 250 ms to write | 1,120 ms |
| Bad sensor | Samples 12 to 14 return code 0 | 1,740 ms |

Write down your predictions now. For each night, which of [R1, R2](module_01_EN.html#requirement), [R3](module_02_EN.html#valid) and [R4](module_06_EN.html#visible) will the faulty controller break?

## Replay the nights {#replay}

The function `verdict` is the **test oracle**, the part of a test that knows the right answer. It works out the average from the night itself and never asks the controller. If both used the same function, [they could agree on the same mistake](../software-engineering/module_03_EN.html#oracle).

::: compute Two controllers, four nights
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
A normal night cannot tell the two controllers apart. Each of the other nights breaks a different requirement of the faulty one. Print what both controllers do around the slow write.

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
Both start the slow write at 1,003 ms. After that the faulty controller does nothing until 1,254. The contact closed at 1,120, so its motor is off 136 ms later instead of 2.

On the night with the bad sensor no step is late and no record is lost. Look at the average each controller works out and at how many readings it says it left out.

```python
for who, controller in (("faulty", FAULTY), ("repaired", REPAIRED)):
    print(who, replay(NIGHTS["bad sensor"], controller)["report"])
```
```output
faulty (9.54, 0)
repaired (20.05, 3)
```
The greenhouse stayed close to 20.05 °C all night. An average of 9.54 °C is the only sign of trouble, and nothing in the report explains it.

Now test the tests. Put one fault at a time into the repaired controller. Then move the contact over 100 positions on a normal night, in case the first position was lucky.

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

Compare your predictions with the first output. For each one that was wrong, find the first line of a trace that you did not expect.

::: widget name=night-replay
Choose the slow writer and switch between the controllers. What keeps the motor waiting? Then choose the normal night and move the contact. For which positions does the faulty controller break R2 although nothing unusual happens?
:::

## Would these tests catch every fault? {#tests}

A controller with one deliberate fault is called a [mutant](../software-engineering/module_03_EN.html#enumerate). Two of our four mutants survive every night. The one with four slots loses two records in the burst but counts them, so R4 is met. No requirement says yet that every record must be kept while the workload keeps its promises. The one that does not count never has to, because 16 slots do not fill on any of these nights. So one survivor needs a new requirement and the other a harder night. Exercise 3 supplies the requirement and Exercise 4 the night.

The last two lines of the output carry another warning. Even on a normal night the faulty controller stops the motor late for 12 of 100 contact times. Our normal night happens to use a harmless one. A single replay tests one alignment. Sweep the alignment, or prove a bound that covers them all. These controllers never interrupt a step, so the argument from [the pieces in Module 5](module_05_EN.html#ex-5-5) applies. In the repaired one `stop` waits for at most one step of 3 ms, and the motor is off within $3+2=5$ ms wherever the contact falls. In the faulty one, on a normal night, that step can be a write of 21 ms, and the motor may need up to 23.

```check
same((3+2,1+20+2),(5,23))
```

## What the replay cannot show {#limits}

The script checks the program against the model. Whether the model describes the real greenhouse is [a separate question](../systems-simulation/module_04_EN.html#verify).

| The replay assumes | On the device |
| --- | --- |
| Every step takes exactly the time in the script | Times vary with the data, the memory and the compiler. Measure them and defend an upper limit |
| The longest times are the worst case | A step that ends early can let a long one start just before the contact closes. A bound covers that, a replay of the longest times does not |
| The contact closes once, and no counter wraps | The contact bounces, and the clock wraps every 65.5 s. The tests from [Module 3](module_03_EN.html#wrap) still have to be run on this controller |
| Interrupts, event records and switching between steps cost nothing | They take time, and some code has to switch interrupts off |
| One perfect clock | The logger’s clock drifts, and your measuring instrument has [an error of its own](../systems-integration/module_04_EN.html#clock) |
| The flash memory finishes in the end | It can fail. The timeout in Module 4 has not been tested here |
| Python runs the logic | The device runs other code, which needs the same tests |

A next step is to run the real program on the real processor against simulated sensors and motors. That is a **hardware-in-the-loop test**. Give the processor a spare output wire, and let the program switch it on at the start of each step and off at the end. A **logic analyser**, an instrument that records when wires switch, then produces a timing trace that you can lay beside this one.

## Hand in your recommendation {#deliver}

1. **A timing trace** of the burst night for both controllers. Mark the first line that differs. Explain why the faulty controller goes from record 14 straight to record 17.
2. **A table of tests.** For each night give the setting, the expected result for each requirement and the fault it is meant to catch. Include the two tests from exercises 3 and 4.
3. **A page of reasons.** Recommend a controller. Separate what the replay shows, what the bound promises and what you would still measure on the device. Name one fault that none of your tests would find.

## Exercises {#exercises}

:::: exercise Read the faulty trace {#ex-7-1} ★
On the night of the slow writer, how late do samples 11 and 12 start in the faulty controller? Which of them breaks R1?
::: solution
Sample 11 was due at 1,100 and starts at 1,256, which is 156 ms late. Sample 12 was due at 1,200 and starts at 1,259, 59 ms late. Both exceed the limit of 20 ms and break R1.
```check
same((1256-1100,1259-1200),(156,59))
```
:::
::::

:::: exercise Explain the number twelve {#ex-7-2} ★★
On a normal night the faulty controller stops the motor late for 12 of 100 contact times. Derive this number from the durations. Let $c$ be the time from the last sample’s release to the contact.
::: solution
The sample runs from 0 to 3 and the blocking write from 3 to 24. A contact at $c\le3$ is served by 3, before the write starts. A contact with $4\le c\le24$ has to wait until 24, and the motor is off at 26. The response time $26-c$ is more than 10 when $c<16$. That leaves $c=4,\ldots,15$, which are twelve values.
```check
same(len([c_ for c_ in range(100) if 4<=c_<=24 and 26-c_>10]),12)
```
:::
::::

:::: exercise The missing requirement {#ex-7-3} ★★
Write a requirement R5 that the controller with four slots breaks and the repaired one meets. Which of the four nights shows the difference?
::: solution nocheck
R5: As long as arrivals and writes have kept the promises of Module 6 since the ring was last empty, no record is dropped. The burst night keeps those promises. The controller with four slots drops two records and breaks R5. The repaired one drops none.
:::
::::

:::: exercise A harder night {#ex-7-4} ★★★
Design a fifth night that catches the mutant that does not count its losses. Let record 4 take 1,500 ms and keep the burst at 1,040. Work out how many records the repaired controller should count as dropped before you run it. Does this night break R5?
::: solution
The write of record 4 starts at 403 and ends at 1,904. Meanwhile samples 5 to 19 arrive, fifteen of them, and six events. That makes 21 records for 16 slots, so five are refused. The repaired controller counts five and meets R4. The mutant cannot account for five records and breaks it. The number agrees with the formula in Module 6, $6+\lfloor1500/100\rfloor-16=5$. R5 is not broken, because the slow write broke its promise first.
```check
same(403+1+1500,1904)
same(len([k_ for k_ in range(20) if 404 <= 100*k_ < 1904])+6-16,5)
same(6+1500//100-16,5)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Both controllers pass the normal night. What does that show?
- [ ] The faulty controller has no faults that matter.
- [x] This night, with its contact at 1,740 ms, contains no situation in which they differ.
- [ ] The test oracle is wrong.
> A test separates two programs only if it makes them behave differently.

? Why does the oracle compute the average from the night rather than from the controller’s readings?
- [x] A fault in the controller’s check would otherwise appear on both sides.
- [ ] It is faster.
- [ ] The controller has already thrown its readings away.
> An oracle that shares the code under test can share its mistakes.

? A mutant survives all your tests. What should you conclude first?
- [ ] The fault cannot do any harm.
- [ ] The repaired controller has the same fault.
- [x] A test or a requirement may be missing.
> Here one mutant needed a harder night and the other a new requirement.

? Which claim does the replay support?
- [ ] The motor on the device always stops within 10 ms.
- [x] In the model, the repaired controller met R2 in every replay that was run.
- [ ] The flash memory never takes longer than 250 ms.
> Claims about the device need measurements and limits on the real times.
```
