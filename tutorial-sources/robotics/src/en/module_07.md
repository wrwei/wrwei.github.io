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

The club wants to leave the cart alone at night. Three pots stand beside an aisle of 12 m, at 3, 7 and 11 m from its start, each half a metre to the left of the line along which the cart drives. At each pot it stops, reaches out and pours for 5 s. In the morning it reports which pots stayed dry. These are the requirements.

| ID | Requirement |
| --- | --- |
| W1 | Water flows only while the nozzle is within 5 cm of the middle of a pot. |
| W2 | The cart stops at least 20 cm before anything that stands in its way. |
| W3 | If nothing blocks the way and the camera works, all three pots get water within 60 s. |

W3 is there for a reason. A cart that never leaves the tap would meet the other two.

Tags hang along the aisle at 0.5, 1.5, 2.5 m and so on, and each pot carries one too. In this aisle no two tags are alike, and the camera now looks to the left, towards the pots. A tag shows it the whole pose of the cart, as in [Module 1](module_01_EN.html#ex-1-5), with errors of about 2 cm and 1°.

The belief of this cart is a single best guess. After a look it moves 70% of the way towards what the tag shows. If the cart takes itself to be at 6.40 m and the tag says 6.50 m, it goes on with 6.47 m. That is a simple stand-in for the filters of Module 5. Between the tags the cart counts wheel turns, and even after the calibration its right wheel is still half a per cent too large.

```check
same(Rational(64,10)+Rational(7,10)*Rational(1,10),Rational(647,100))
```

There are two versions.

| | Hasty | Careful | See |
| --- | --- | --- | --- |
| Top speed | 1.0 m/s | 0.8 m/s | [next section](#stop) |
| Before pouring, the *second look* | Trusts its belief | Looks at the tag of the pot | [Module 5](module_05_EN.html#cycle) |
| No tag for 3 m, the *watchdog* | Drives on | Stops and waits for help | [Module 5](module_05_EN.html#kidnapped) |

## Stop in time {#stop}

The front sensor looks 1.2 m ahead, ten times a second. Something may come into view just after a look, and then the next look is 0.1 s away. After that it takes 0.3 s until the brakes respond. So up to 0.4 s pass in which the cart drives on at full speed. Then it slows down by 0.5 m/s every second. From the speed $v$ it takes $v/0.5=2v$ seconds to stop, at $v/2$ on average. That makes $v^2$ metres. Together the cart needs

$$
0.4\,v+v^2 .
$$

W2 leaves it $1.2-0.2=1$ m, counted from the front of the cart.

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
At which speed does the cart stop exactly 20 cm before the can? Halve the braking, as on a wet floor. Then go back and double the reaction time instead. Which of the two costs more speed? (The limit of 0.82 m/s drops to 0.61 with half the braking and to 0.68 with the slower reaction. On a floor that wet even the careful cart is too fast. Put that into your report.)
:::

## Replay four nights {#replay}

The test nights are an ordinary one and three with a surprise.

| Night | What happens |
| --- | --- |
| Ordinary | Nothing |
| Wet floor | From 6.4 m to 7 m the right wheel slips and covers only 90% of its distance |
| Can in the way | A watering can stands in the aisle, and the cart would touch it at $x=5.5$ m |
| Dead camera | Beyond 2 m the camera shows nothing |

The script is the longest of the course. One pass of its `while` loop is 0.1 s of the night, and every pass goes through the same steps.

1. **Look ahead.** How much room is there in front of the cart? The answer waits three passes in the list `seen`, because the brakes need 0.3 s to respond.
2. **Wait for help?** If the cart has to stop and already stands still, the round is over. The remaining pots stay dry.
3. **Beside a pot?** The careful cart looks at the tag of the pot. Then the cart aims at where it believes the pot to be, pours for 5 s and turns to the next pot.
4. **Choose a speed.** It can change by 0.05 m/s per pass. Braking takes $v^2$ metres, so the cart drives no faster than the square root of the way to the next pot.
5. **Steer and move.** The cart steers by its belief, with the look-ahead from Module 4. The wheels move `truth`, the real pose, and `belief`, the pose the cart believes in.
6. **Passed a tag?** If the camera works, the belief moves towards what the tag shows.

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
    pots, misses, dry, closest = [3, 7, 11], [], [], inf
    seen = [False]*3                            # answers of the front sensor on their way

    def tag(looks):                             # move the belief towards what a tag shows
        shown = [sum(rng.gauss(t, 0.02) for _ in range(looks))/looks for t in truth]
        return tuple(b + 0.7*(s - b) for b, s in zip(belief, shown))

    while pots:
        camera = truth[0] < night.get("camera fails at", inf)
        room = night.get("can at", inf) - truth[0]
        closest = min(closest, room)
        seen.append(room <= 1.2)                # the front sensor sees 1.2 m far
        stop = seen.pop(0) or (cart["watch"] and blind > 3)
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
        marks = int(truth[0] + 0.5)             # tags hang at 0.5, 1.5, 2.5 m and so on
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
The numbers say how far the nozzle was from the middle of each pot. Up to the first pot both carts meet the same random errors. Then the careful one takes an extra look, and from there on the errors differ. So one night cannot show which of the two pours more precisely.

On the ordinary night both are fine. The wet floor turns the hasty cart just before a pot. On the third night it cannot stop in time. On the fourth it pours the water for the last pot more than half a metre beside it, and in the morning it reports three watered pots.

Now give the careful cart back one weakness at a time.

```python
changes = {"speed limit": {"speed": 1.0}, "second look": {"looks": 0},
           "watchdog": {"watch": False}}
for name, change in changes.items():
    cart = CAREFUL | change                     # a copy of CAREFUL with this entry changed
    verdicts = [broken(night, replay(cart, facts)) for night, facts in NIGHTS.items()]
    print(f"without {name:12}", *(f"{verdict:4}" for verdict in verdicts))
```
```output
without speed limit  ok   ok   W2   ok
without second look  ok   W1   ok   ok
without watchdog     ok   ok   ok   W1
```
Each column is one night, in the order of the table. With these random errors each of the three surprises catches exactly one weakness. The ordinary night catches none.

The careful cart has passed all four nights. Would you leave it alone in the greenhouse? Repeat each night a thousand times with other random errors. A third version called *sure* joins in. It takes four looks at the tag of a pot and uses their mean, and if the camera shows nothing there, it leaves the pot dry and says so.

```python
SURE = CAREFUL | {"looks": 4, "sure": True}
print("rounds that break a requirement, of 1000")
for name, cart in (("hasty", HASTY), ("careful", CAREFUL), ("sure", SURE)):
    bad = {night: [seed for seed in range(1, 1001) if broken(night, replay(cart, facts, seed)) != "ok"]
           for night, facts in NIGHTS.items()}
    print(f"{name:8}", *(f"{len(seeds):5}" for seeds in bad.values()))
    if bad["ordinary"]:
        print("         first bad ordinary night:", bad["ordinary"][0])
```
```output
rounds that break a requirement, of 1000
hasty       71   416  1000  1000
         first bad ordinary night: 3
careful     23    37     8   192
         first bad ordinary night: 15
sure         0     0     0     0
```
:::

## How many nights make a promise? {#runs}

The careful cart passed the first fourteen ordinary nights without a mistake. The fifteenth failed, and so did 23 of the thousand. Nothing special happens on such a night. Several small errors of 2 cm and 1° just add up. With a dead camera almost one round in five failed, always at the first pot. The last tag hung at 1.5 m and the pot is at 3 m, so the cart poured on the strength of a belief that nothing had confirmed in between.

The wet floor shows the same thing from the other side. There even the hasty cart got through more than half of the rounds. So the clean table was true, and it proved little.

```check
import random, math
def round_(speed_, looks_, sure_, seed_, wet_=99, dead_=99, can_=99):
    g_ = random.Random(seed_).gauss; x_=y_=a_=0.0; X_=Y_=A_=0.0          # the real pose and the believed one
    v_=t_=blind_=0.0; pots_=[3,7,11]; off_=[]; dry_=[]; late_=[False]*3
    def step_(x_,y_,a_,l_,r_):
        d_,k_=(l_+r_)/2,(r_-l_)/0.4
        f_,s_=(d_,0.0) if abs(k_)<1e-12 else (d_/k_*math.sin(k_), d_/k_*(1-math.cos(k_)))
        return x_+f_*math.cos(a_)-s_*math.sin(a_), y_+f_*math.sin(a_)+s_*math.cos(a_), a_+k_
    def look_(n_): return [b_+0.7*(sum(g_(w_,0.02) for _ in range(n_))/n_-b_) for b_,w_ in ((X_,x_),(Y_,y_),(A_,a_))]
    while pots_:
        sees_=x_<dead_; late_.append(can_-x_<=1.2); halt_=late_.pop(0) or blind_>3; go_=pots_[0]-X_
        if halt_ and v_==0: break
        if go_<0.01 and not halt_:
            if sees_ and looks_: X_,Y_,A_=look_(looks_)
            if sees_ or not sure_:
                dx_,dy_=pots_[0]-X_,0.5-Y_; u_,w_=dx_*math.cos(A_)+dy_*math.sin(A_),-dx_*math.sin(A_)+dy_*math.cos(A_)
                off_.append(100*math.hypot(x_+u_*math.cos(a_)-w_*math.sin(a_)-pots_[0],y_+u_*math.sin(a_)+w_*math.cos(a_)-0.5)); t_+=5
            else: dry_.append(pots_[0])
            del pots_[0]; v_=0; continue
        v_=max(v_-0.05,min(v_+0.05,0 if halt_ else min(speed_,math.sqrt(max(go_,0)))))
        c_=2*(-math.sin(A_)-Y_*math.cos(A_))/(1+Y_**2); l_,r_=0.1*v_*(1-0.2*c_),0.1*v_*(1+0.2*c_)
        old_=math.floor(x_+0.5); x_,y_,a_=step_(x_,y_,a_,l_,r_*(0.9 if wet_<x_<7 else 1.005)); X_,Y_,A_=step_(X_,Y_,A_,l_,r_)
        blind_+=0.1*v_; t_+=0.1
        if math.floor(x_+0.5)>old_ and sees_: X_,Y_,A_=look_(1); blind_=0
    return off_, dry_+pots_, t_
bad_ = [round_(0.8,1,False,s_,dead_=2)[0] for s_ in range(1,1001)]
same(sum(max(m_)>5 for m_ in bad_),192); same(max(len(m_) for m_ in bad_),1)
same(sum(max(round_(0.8,1,False,s_)[0])>5 for s_ in range(1,1001)),23)
```

How little can be calculated. Suppose every round fails with the same probability $p$, independently of the others. Then $n$ clean rounds in a row have the probability $(1-p)^n$. At $p=20\%$ fourteen clean nights would have had a probability of $0.8^{14}\approx4\%$, and at 19% it is 5.2%. A common choice is to rule out every $p$ that puts it below 5%, and people then speak of a confidence of 95%. The largest $p$ that remains is

$$
p=1-0.05^{1/n}\approx\frac3n .
$$

The 3 comes from $e^{-3}\approx0.05$, because $(1-p)^n$ is close to $e^{-np}$ for a small $p$. This is the **rule of three**. An article of 1983 explained it to doctors under the title [“If nothing goes wrong, is everything all right?”](https://doi.org/10.1001/jama.1983.03330370053031) [Reliability and Maintainability, Module 6](../reliability-engineering/module_06_EN.html#zero) derives it for hours of operation.

| Clean rounds | Failure rate that still fits |
| --- | --- |
| 14 | 19.3% |
| 30 | 9.5% |
| 100 | 3.0% |
| 300 | 1.0% |

```check
top_ = lambda n_: 100*(1-0.05**(1/n_))
for n_, text_ in ((14,'19.3'),(30,'9.5'),(100,'3.0'),(300,'1.0')): rounds(top_(n_),text_)
rounds(-log(0.05),'3.0'); rounds(exp(-3),'0.05'); rounds(100*0.8**14,'4'); rounds(100*0.81**14,'5.2')
```

To support a claim of at most 1% the club needs about 300 rounds without a single failure. At one round per night that is ten months. For self-driving cars the same calculation [leads to hundreds of millions of miles](https://doi.org/10.1016/j.tra.2016.09.010). Nobody can test that much for every new version. So good evidence combines three kinds of support.

- **Arguments** that cover every case, such as the stopping distance.
- **Simulation**, which is cheap enough for thousands of runs and only knows what somebody has put into it.
- **Trials** on the real floor, which are few and show what nobody has thought of.

::: widget name=runs-claim
How many clean rounds support a claim of at most 5%? What does a single failure do to the claim, and how many more rounds does it take to make up for it? (60 clean rounds are enough. With one failure among them a rate of 7.7% still fits, and it takes about 100 rounds in all to bring that below 5%.)
:::

## What the replay cannot show {#limits}

The four thousand clean rounds of the third version come from a program that we wrote ourselves. Its floor is wet only where we made it wet. Its tags hang where the map says. Only the readings of the tags vary, and each reading errs independently of the others. The wheels are wrong in the same way every night. If somebody moves a tag by 20 cm, every look at it is wrong in the same way, and no number of looks will help.

The thing in the way may also be a person. Then a sensor that usually works and a program that usually stops are not good enough. Machines that share a floor with people need bumpers and sensors made for that purpose, and a proper analysis of what could go wrong. [System Safety and Assurance](../system-safety/index.html) is the place to start.

## Hand in your recommendation {#deliver}

Write no more than two pages for the club. They should contain

1. **The table** of the four nights for all three versions, with one sentence for each broken requirement,
2. **The speed limit**, with the numbers it rests on and how you would measure them,
3. **What is proven, what is estimated and what is assumed**, in three separate lists,
4. **A plan for the real floor** with the number of rounds and the claim they can support.

Say clearly which version you recommend, and under which conditions somebody should still be in the building.

::: example Points to compare with your report
- **Table.** *Sure* keeps every requirement. It misses by 1.6, 0.6 and 0.8 cm on the ordinary night and by 1.6, 1.4 and 0.7 cm on the wet floor. With the can in the way it waters only the first pot, with a dead camera none, and it says so.
- **Proven**, if the numbers hold. Up to 0.82 m/s the cart stops in time for anything that stands still.
- **Estimated.** After 1,000 clean rounds of a night a failure rate of 0.3% still fits.
- **Assumed.** The map is right, the brakes work as measured, and one reading errs independently of the next.
- **Plan.** 60 clean rounds support a claim of at most 5%. Until then somebody stays in the building.
```check
for list_, miss_ in ((round_(0.8,4,True,1),'1.6 0.6 0.8'),(round_(0.8,4,True,1,wet_=6.4),'1.6 1.4 0.7'),(round_(0.8,4,True,1,can_=5.5),'1.6'),(round_(0.8,4,True,1,dead_=2),'')):
    same(len(list_[0]),len(miss_.split()))
    for m_, text_ in zip(list_[0],miss_.split()): rounds(m_,text_)
same(round_(0.8,4,True,1,can_=5.5)[1],[7,11]); same(round_(0.8,4,True,1,dead_=2)[1],[3,7,11]); rounds(top_(1000),'0.3'); rounds(top_(60),'4.9')
```
:::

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
W2 gets easier the slower the cart drives. How slow may it be before it breaks W3? It starts from a standstill and comes to one at each pot.
::: solution
At a steady speed the 11 m take $11/v$ seconds. The way has three parts, from 0 to 3, from 3 to 7 and from 7 to 11 m. Speeding up takes $2v$ seconds at half the speed on average, so it costs $v$ seconds more than steady driving. Slowing down costs the same. With three parts that makes $6v$ seconds. Pouring takes 15 s. From $11/v+6v+15\le60$ follows $v\ge0.253$ m/s, so the speed must lie between about 0.26 and 0.82 m/s. At 0.2 m/s the formula gives 71 s, and the script needs about as long.
```check
low_ = (45-sqrt(45**2-4*6*11))/12
rounds(low_,'0.253'); rounds(11/low_+6*low_+15,'60'); rounds(11/0.2+6*0.2+15,'71'); holds(70<round_(0.2,1,False,1)[2]<71)
```
:::
::::

:::: exercise One failure in the trial {#ex-7-3} ★★
The club plans 300 rounds and would like to claim a failure rate of at most 1%. In round 120 the cart fails once, and the other 299 are clean. What can it claim? Use the experiment. May the club start counting again after the failure?
::: solution
With one failure the largest rate that still fits is the $p$ for which at most one failure in 300 has a probability of 5%. No failure has the probability $(1-p)^{300}$. Exactly one has $300\,p\,(1-p)^{299}$, because it can happen in any of the 300 rounds. The two add up to 5% at about 1.6%, and the experiment says the same. Counting again from round 121 would throw away evidence because it is unwelcome. If the cause is found and repaired, there is a new version, and its count starts at zero. The old rounds then say something about the old version.
```check
fits_ = lambda p_: (1-p_)**300+300*p_*(1-p_)**299
holds(fits_(0.0157)>0.05 and fits_(0.0158)<0.05)
```
:::
::::

:::: exercise What four looks can do {#ex-7-4} ★★
Why does the mean of four looks help the third version, and what remains of the old error after the look? The camera is now screwed on 1° askew. Does the mean still help?
::: solution
Random errors partly cancel. The typical error of a mean shrinks with $1/\sqrt n$ when it is taken over $n$ independent looks. Four looks halve it, to 1 cm and about half a degree. Of the old error 30% remain. On the wet floor that is about 2 cm of 6. A camera that sits askew makes the same error in every look, so the mean has it too. Random errors call for more looks, and regular ones for a calibration, as with the wheels in [Module 2](module_02_EN.html#square).
```check
same(Rational(2,1)/sqrt(4),1); holds(0.5<0.02/2*180/pi<0.6); rounds(0.3*5.9,'1.8')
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
> One such night treats both alike. Over a thousand of them the hasty cart breaks W1 about three times as often.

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
