---
title: Project — water three pots and defend the claim
part: 3
minutes: 95
needs: "the modules before this one, [independent events](../probability-statistics/module_01_EN.html)"
lead: Two versions of the cart water three pots on an ordinary night, and both do it well. Find the nights that tell them apart. Then find out what a clean table of results is worth.
goals:
  - Derive a speed limit from what the cart can see
  - Build test nights that each expose one fault
  - Say how much a number of successful runs proves, and what it leaves open
---

## Read the brief {#brief}

The club wants to leave the cart alone at night. Three pots stand beside an aisle, at 3, 7 and 11 m, each half a metre to the left of the line along which the cart drives. At each pot it stops, reaches out and pours for 5 s. In the morning it reports which pots stayed dry. These are the requirements.

| ID | Requirement |
| --- | --- |
| W1 | Water flows only while the nozzle is within 5 cm of the middle of a pot. |
| W2 | The cart stops at least 20 cm before anything that stands in its way. |
| W3 | If nothing blocks the way and the camera works, all three pots get water within 60 s. |

W3 is there for a reason. A cart that never leaves the tap would meet the other two.

A tag hangs every metre along the aisle, and each pot carries one too. A tag shows the camera the whole pose of the cart, as in [Module 1](module_01_EN.html#ex-1-5), with errors of about 2 cm and 1°. The cart then moves its belief 70% of the way towards what the tag shows. That is a simple stand-in for the filters of Module 5. Between the tags it counts wheel turns, and its right wheel is half a per cent too large.

There are two versions.

| | Hasty | Careful | See |
| --- | --- | --- | --- |
| Top speed | 1.0 m/s | 0.8 m/s | [next section](#stop) |
| Before pouring | Trusts its belief | Looks at the tag of the pot | [Module 5](module_05_EN.html#cycle) |
| No tag for 3 m | Drives on | Stops and waits for help | [Module 5](module_05_EN.html#kidnapped) |

## Stop in time {#stop}

The front sensor sees 1.2 m ahead, ten times a second. It takes 0.3 s until the brakes respond, and the can may have come into view just after the last look. So up to 0.4 s pass in which the cart drives on at full speed. Then it slows down by 0.5 m/s every second. From the speed $v$ that takes another $v^2/(2\cdot0.5)$ metres. Together the cart needs

$$
0.4\,v+v^2 .
$$

W2 leaves it $1.2-0.2=1$ m.

::: example How fast may it drive?
At 1 m/s the cart needs 1.4 m and hits what it sees. At 0.5 m/s it needs 0.45 m. The limit solves $v^2+0.4v=1$, which gives $v=\bigl(-0.4+\sqrt{0.16+4}\bigr)/2\approx0.82$ m/s. At 0.8 m/s the cart needs 0.96 m and stays within its metre.
```check
far_ = lambda v_: Rational(4,10)*v_+v_**2
same([far_(1),far_(Rational(1,2)),far_(Rational(8,10))],[Rational(14,10),Rational(45,100),Rational(96,100)])
rounds((-0.4+sqrt(0.16+4))/2,'0.82')
```
:::

This is an argument, not a test. It covers every position of the can, as long as the numbers in it are right. The reaction time is the response time of a small [real-time system](../embedded-systems/module_04_EN.html#bound), and the braking has to hold on a wet floor as well.

::: widget name=stop-in-time
At which speed does the cart stop exactly 20 cm before the can? Halve the braking, as on a wet floor. Then see what a slower reaction does. Which of the two costs more speed?
:::

## Replay four nights {#replay}

The test nights are an ordinary one and three with a surprise.

| Night | What happens |
| --- | --- |
| Ordinary | Nothing |
| Wet floor | From 6.4 m to 7 m the right wheel slips and covers only 90% of its distance |
| Can in the way | A watering can stands at 5.5 m |
| Dead camera | Beyond 2 m the camera shows nothing |

Predict the table before you run the script. Which version breaks which requirement on which night?

::: compute Two carts, four nights
```python
import random
from math import cos, sin, dist, inf, sqrt

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):                              # from Module 1
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

def arc(left, right):                           # from Module 2
    distance, turn = (left + right)/2, (right - left)/0.4
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

def replay(cart, night, seed=1):
    """One round along y = 0. Return the misses, the pots left dry, the room and the time."""
    rng = random.Random(seed)
    truth = belief = (0, 0, 0)
    speed = time = blind = 0                    # blind: metres since the last tag
    pots, misses, dry, seen, closest = [3, 7, 11], [], [], [False]*3, inf

    def tag(looks):                             # move the belief towards what a tag shows
        shown = [sum(rng.gauss(t, 0.02) for _ in range(looks))/looks for t in truth]
        return tuple(b + 0.7*(s - b) for b, s in zip(belief, shown))

    while pots:
        camera = truth[0] < night.get("camera fails at", inf)
        room = night.get("can at", inf) - truth[0]
        closest = min(closest, room)
        seen.append(room <= 1.2)                # the front sensor sees 1.2 m far
        stop = seen.pop(0) or cart["watch"] and blind > 3
        to_go = pots[0] - belief[0]
        if stop and speed == 0:                 # wait for help
            break
        if to_go < 0.01 and not stop:           # beside a pot
            if camera and cart["looks"]:
                belief = tag(cart["looks"])
            if camera or not cart["sure"]:
                pot = (pots[0], 0.5, 0)
                aim = compose(inverse(belief), pot)
                misses.append(dist(compose(truth, aim)[:2], pot[:2]))
                time += 5
            else:
                dry.append(pots[0])
            pots.pop(0)
            speed = 0
            continue
        wanted = 0 if stop else min(cart["speed"], sqrt(max(to_go, 0)))
        speed = max(speed - 0.05, min(speed + 0.05, wanted))      # 0.5 m/s in a second
        _, aside, _ = compose(inverse(belief), (belief[0] + 1, 0, 0))
        bend = 2*aside/(1 + belief[1]**2)       # Module 4, look-ahead 1 m
        left, right = speed*0.1*(1 - 0.2*bend), speed*0.1*(1 + 0.2*bend)
        wet = night.get("wet from", inf) < truth[0] < 7
        marks = int(truth[0] + 0.5)             # a tag hangs at every half metre
        truth = compose(truth, arc(left, right*(0.9 if wet else 1.005)))
        belief = compose(belief, arc(left, right))
        blind, time = blind + speed*0.1, time + 0.1
        if int(truth[0] + 0.5) > marks and camera:
            belief, blind = tag(1), 0
    return misses, dry + pots, closest, time

NIGHTS = {"ordinary": {}, "wet floor": {"wet from": 6.4},
          "can in the way": {"can at": 5.5}, "dead camera": {"camera fails at": 2}}

def broken(night, result):
    misses, dry, room, time = result
    nothing_wrong = night in ("ordinary", "wet floor")
    kept = {"W1": all(miss <= 0.05 for miss in misses), "W2": room >= 0.2,
            "W3": not nothing_wrong or not dry and time <= 60}
    return " ".join(name for name in kept if not kept[name]) or "ok"

HASTY = {"speed": 1.0, "looks": 0, "watch": False, "sure": False}
CAREFUL = {"speed": 0.8, "looks": 1, "watch": True, "sure": False}

for night, facts in NIGHTS.items():
    for name, cart in (("hasty", HASTY), ("careful", CAREFUL)):
        result = replay(cart, facts)
        off = " ".join(f"{100*miss:5.1f}" for miss in result[0])
        dry = f"  dry: {result[1]}" if result[1] else ""
        print(f"{night:15}{name:8}{broken(night, result):3}{off} cm{dry}")
```
```output
ordinary       hasty   ok   3.2   0.9   0.6 cm
ordinary       careful ok   0.4   1.9   2.1 cm
wet floor      hasty   W1   3.2   5.9   1.0 cm
wet floor      careful ok   0.4   3.3   2.1 cm
can in the way hasty   W2   3.2 cm  dry: [7, 11]
can in the way careful ok   0.4 cm  dry: [7, 11]
dead camera    hasty   W1   3.0  21.8  60.5 cm
dead camera    careful ok   3.0 cm  dry: [7, 11]
```
The numbers say how far the nozzle was from the middle of each pot. The random errors are the same for both carts.

On the ordinary night both are fine. The wet floor turns the hasty cart just before a pot. On the third night it cannot stop in time. On the fourth it pours the last can of water more than half a metre beside the pot, and in the morning it reports three watered pots.

Now give the careful cart back one weakness at a time.

```python
changes = {"speed limit": {"speed": 1.0}, "second look": {"looks": 0},
           "watchdog": {"watch": False}}
for name, change in changes.items():
    verdicts = [broken(night, replay(CAREFUL | change, facts)) for night, facts in NIGHTS.items()]
    print(f"without {name:12}", *(f"{verdict:4}" for verdict in verdicts))
```
```output
without speed limit  ok   ok   W2   ok
without second look  ok   W1   ok   ok
without watchdog     ok   ok   ok   W1
```
Each column is one night, in the order of the table. Every weakness is caught by exactly one night, and no night is there for nothing. The ordinary one catches none of them.

The careful cart has passed all four nights. Would you leave it alone in the greenhouse? Repeat each night a thousand times with other random errors. A third version joins in. It takes four looks at the tag of a pot and uses their mean, and if the camera shows nothing there, it leaves the pot dry and says so.

```python
SURE = CAREFUL | {"looks": 4, "sure": True}
print("rounds that break a requirement, of 1000")
for name, cart in (("careful", CAREFUL), ("sure", SURE)):
    bad = {night: [seed for seed in range(1, 1001) if broken(night, replay(cart, facts, seed)) != "ok"]
           for night, facts in NIGHTS.items()}
    print(f"{name:8}", *(f"{len(seeds):5}" for seeds in bad.values()))
    if bad["ordinary"]:
        print("         first bad ordinary night:", bad["ordinary"][0])
```
```output
rounds that break a requirement, of 1000
careful     23    37     8   192
         first bad ordinary night: 15
sure         0     0     0     0
```
:::

## How many nights make a promise? {#runs}

The careful cart passed the first fourteen ordinary nights without a mistake. The fifteenth failed, and of a thousand nights 23 did. With a dead camera it was almost one in five. It had poured on the strength of a belief that nothing had confirmed since the last tag. The clean table was true, and it proved little.

How little can be calculated. Suppose a round fails with the probability $p$, independently of the others. Then $n$ clean rounds in a row have the probability $(1-p)^n$. If $p$ were so large that this falls below 5%, we would hardly have seen the clean rounds. So the largest $p$ that still fits is

$$
p=1-0.05^{1/n}\approx\frac3n .
$$

This is the **rule of three**. An article of 1983 explained it to doctors under the title [“If nothing goes wrong, is everything all right?”](https://doi.org/10.1001/jama.1983.03330370053031) [Reliability Engineering, Module 6](../reliability-engineering/module_06_EN.html#zero) derives it for hours of operation.

| Clean rounds | Failure rate that still fits |
| --- | --- |
| 14 | 19.3% |
| 30 | 9.5% |
| 100 | 3.0% |
| 300 | 1.0% |

```check
top_ = lambda n_: 100*(1-0.05**(1/n_))
for n_, text_ in ((14,'19.3'),(30,'9.5'),(100,'3.0'),(300,'1.0')): rounds(top_(n_),text_)
rounds(-log(0.05),'3.0')
```

To support a claim of at most 1% the club needs about 300 rounds without a single failure. At one round per night that is ten months. For self-driving cars the same calculation [leads to hundreds of millions of miles](https://doi.org/10.1016/j.tra.2016.09.010). Nobody can test that much for every new version. So good evidence combines three kinds of support.

- **Arguments** that cover every case, such as the stopping distance.
- **Simulation**, which is cheap enough for thousands of runs and only knows what somebody has put into it.
- **Trials** on the real floor, which are few and show what nobody has thought of.

::: widget name=runs-claim
How many clean rounds support a claim of at most 5%? What does a single failure do to the claim, and how many more rounds does it take to make up for it?
:::

## What the replay cannot show {#limits}

The thousand clean rounds of the third version come from a program that we wrote ourselves. Its floor is wet only where we made it wet. Its tags hang where the map says. All its errors are bell-shaped and independent of each other. If somebody moves a tag by 20 cm, every look at it is wrong in the same way, and no number of looks will help.

The thing in the way may also be a person. Then a sensor that usually works and a program that usually stops are not good enough. Machines that share a floor with people need bumpers and sensors made for that purpose, and a proper analysis of what could go wrong. [System Safety and Assurance](../system-safety/index.html) is the place to start.

## Hand in your recommendation {#deliver}

Write no more than two pages for the club. They should contain

1. **The table** of the four nights for all three versions, with one sentence for each broken requirement,
2. **The speed limit**, with the numbers it rests on and how you would measure them,
3. **What is proven, what is estimated and what is assumed**, in three separate lists,
4. **A plan for the real floor** with the number of rounds and the claim they can support.

Say clearly which version you recommend, and under which conditions somebody should still be in the building.

## Exercises {#exercises}

:::: exercise Worn brakes {#ex-7-1} ★
After a year the cart slows down by only 0.3 m/s every second. How fast may it drive? Could a faster reaction make up for the brakes?
::: solution
It now needs $0.4v+v^2/0.6\le1$. That gives $v\approx0.66$ m/s. Even with no reaction time at all it could do only $\sqrt{0.6}\approx0.77$ m/s, less than the 0.82 m/s from before. At this speed most of the distance is braking.
```check
v_ = (-0.24+sqrt(0.24**2+2.4))/2
rounds(v_,'0.66'); rounds(0.4*v_+v_**2/0.6,'1.00'); rounds(sqrt(0.6),'0.77')
```
:::
::::

:::: exercise As slow as you like? {#ex-7-2} ★★
W2 gets easier the slower the cart drives. How slow may it be before it breaks W3? Each of the three legs begins and ends at a standstill.
::: solution
At a steady speed the 11 m take $11/v$ seconds. On each leg the cart also loses $v/0.5=2v$ seconds by speeding up and slowing down. Pouring takes 15 s. From $11/v+6v+15\le60$ follows $v\ge0.25$ m/s. So the speed must lie between 0.25 and 0.82 m/s. At 0.2 m/s the script needs about 70 s.
```check
low_ = (45-sqrt(45**2-4*6*11))/12
rounds(low_,'0.25'); rounds(11/low_+6*low_+15,'60'); rounds(11/0.2+6*0.2+15,'71')
```
:::
::::

:::: exercise One failure in the trial {#ex-7-3} ★★
The club plans 300 rounds and would like to claim a failure rate of at most 1%. In round 120 the cart fails once, and the other 299 are clean. What can it claim? May it start counting again after the failure?
::: solution
With one failure the largest rate that still fits is the $p$ for which at most one failure in 300 has a probability of 5%, that is $(1-p)^{300}+300\,p\,(1-p)^{299}=0.05$. It is about 1.6%. Counting again from round 121 would throw away evidence because it is unwelcome. If the cause is found and repaired, there is a new version, and its count starts at zero. The old rounds then say something about the old version.
```check
fits_ = lambda p_: (1-p_)**300+300*p_*(1-p_)**299
holds(fits_(0.0157)>0.05 and fits_(0.0158)<0.05)
```
:::
::::

:::: exercise What four looks can do {#ex-7-4} ★★
Why does the mean of four looks help the third version, and what remains of the old error after the look? The camera is now screwed on 1° askew. Does the mean still help?
::: solution
Random errors partly cancel. The mean of four independent looks has half the typical error, 1 cm and about 0.6°. Of the old error 30% remain. On the wet floor that is about 2 cm of 6. A camera that sits askew makes the same error in every look, so the mean has it too. Random errors call for more looks, and regular ones for a calibration, as with the wheels in [Module 2](module_02_EN.html#square).
```check
same(Rational(2,1)/sqrt(4),1); rounds(0.02/2*180/pi,'0.6'); rounds(0.3*5.9,'1.8')
```
:::
::::

:::: exercise A night that fools the third version {#ex-7-5} ★★★
Somebody has moved the tag of the pot at 7 m by 20 cm along the aisle. What does the third version do there? Which requirement breaks, and does the cart notice? Design a check that would catch it, and say what it could get wrong.
::: solution
The four looks agree and pull the belief by 70% of 20 cm. The nozzle ends about 14 cm beside the pot, so W1 breaks, and the report says that all is well. The cart could compare. Half a metre earlier another tag agreed with its belief, and in half a metre the wheels cannot be wrong by 20 cm. So let it stop if a tag disagrees with the belief by more than 10 cm shortly after another tag. That is the average weight of [Module 5](module_05_EN.html#kidnapped) in a simpler form. The check can raise a false alarm on a very slippery floor, and it cannot say which of the two tags is wrong. Choose the limit from measured errors, and let a person decide.
```check
same(Rational(7,10)*20,14)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Both versions pass the ordinary night. What does that show?
- [ ] They are equally good.
- [x] The ordinary night cannot tell them apart.
- [ ] The requirements are too weak.
> The three differences matter only when something unusual happens.

? The cart drives twice as fast. What happens to the part of the stopping distance that is braking?
- [ ] It doubles.
- [x] It becomes four times as long.
- [ ] It stays the same.
> The braking distance grows with the square of the speed.

? A cart has finished 30 rounds without a failure. Which statement is fair?
- [ ] It never fails.
- [ ] It fails in at most 1 of 100 rounds.
- [x] The result still fits a failure rate of almost 10%.
> The rule of three gives 3/30.

? The third version passes all 4,000 simulated rounds. What is still open?
- [ ] Nothing, because 4,000 is enough for the rule of three.
- [x] Whether the real floor, tags and sensors behave like those in the program.
- [ ] Whether the script runs on another computer.
> Repeating a simulation does not test its assumptions.
```
