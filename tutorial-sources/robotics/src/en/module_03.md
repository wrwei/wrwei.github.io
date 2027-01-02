---
title: Two answers, one bench
part: 2
minutes: 60
needs: "frames from Module 1, sine, cosine and `atan2`, [related rates](../calculus/module_07_EN.html#related-rates)"
lead: The nozzle has to hang over a pot half a metre away. Two different pairs of joint angles put it there. One of them pushes the elbow through the bench.
goals:
  - Work out where a two-link arm puts its hand, and which angles reach a given point
  - Check the whole arm and the whole movement, not only the two end points
  - Recognise positions in which a small movement of the hand needs a fast joint
---

## From the angles to the nozzle {#forward}

The cart has stopped beside a bench. Its arm turns towards the pots and then moves up and down in one vertical plane. The arm can turn at two **joints**, the shoulder and the elbow. The stiff parts are called **links**. The upper arm is 0.4 m long and the forearm 0.3 m. The end of a robot arm is often called its hand, and ours is the nozzle. The shoulder sits on the side of the cart, right next to the bench.

Put a frame on the shoulder. The first number says how far out a point lies, the second how far up. Let $\alpha$ (alpha) be the angle of the upper arm above the horizontal, and $\beta$ (beta) the bend at the elbow, counted from the straight arm and positive upwards. To reach the nozzle from the shoulder, turn by $\alpha$, go 0.4 m, turn by $\beta$ and go 0.3 m. Those are two chained poses, as in [Module 1](module_01_EN.html#compose). The upper arm points at the angle $\alpha$ and the forearm at $\alpha+\beta$. Add the two arrows, and the nozzle is at

$$
\bigl(0.4\cos\alpha+0.3\cos(\alpha+\beta),\;\;0.4\sin\alpha+0.3\sin(\alpha+\beta)\bigr).
$$

This calculation from the joints to the hand is called **forward kinematics**. For an arm like this one it always has exactly one answer.

::: example Thirty up, sixty back
For $\alpha=30°$ and $\beta=-60°$ the forearm points 30° below the horizontal. The nozzle is at $(0.4\cos30°+0.3\cos30°,\;0.4\sin30°-0.3\sin30°)\approx(0.606,\,0.05)$.
```check
hand_ = lambda a_, b_: (0.4*cos(a_)+0.3*cos(a_+b_), 0.4*sin(a_)+0.3*sin(a_+b_))
rounds(hand_(pi/6,-pi/3)[0],'0.606'); rounds(hand_(pi/6,-pi/3)[1],'0.05')
```
:::

## From the pot to the angles {#inverse}

In the greenhouse you have the opposite question. You know the place and want the angles. The bench top lies 0.25 m below the shoulder. The pots on it are 10 cm tall, so their rims are at −0.15. The nozzle should work 5 cm above the rims, at a height of −0.10. One pot is 0.5 m out. Which angles bring the nozzle to (0.5, −0.1)?

Shoulder, elbow and nozzle form a triangle with sides 0.4, 0.3 and $r$, the distance from the shoulder to the target. The law of cosines gives the bend. You may know it with a minus. There the angle lies inside the triangle, and at the elbow that angle is $180°-\beta$. Since $\cos(180°-\beta)=-\cos\beta$, the minus becomes a plus.

$$
r^2=0.4^2+0.3^2+2\cdot0.4\cdot0.3\cos\beta\quad\Longrightarrow\quad\cos\beta=\frac{r^2-0.25}{0.24}.
$$

For our pot $r^2=0.26$, so $\cos\beta\approx0.042$ and $\beta\approx\pm87.6°$. A cosine fits two angles. A positive bend lifts the forearm, so the elbow hangs below the straight line to the target. A negative bend puts it above.

Now the shoulder. Look from the shoulder along the upper arm. The nozzle lies $0.4+0.3\cos\beta$ ahead and $0.3\sin\beta$ to the side, so you see it at the angle $\delta=\operatorname{atan2}(0.3\sin\beta,\,0.4+0.3\cos\beta)$ from the upper arm. You see the target at $\operatorname{atan2}(-0.1,\,0.5)\approx-11.3°$ from the horizontal. The shoulder has to make up the difference, $\alpha=-11.3°-\delta$. For $\beta=87.6°$ that gives $\delta\approx36.0°$ and $\alpha\approx-47.3°$. For $\beta=-87.6°$ it gives $\delta\approx-36.0°$ and $\alpha\approx24.7°$. Finding the angles for a given place is called **inverse kinematics**.

```check
rounds((Rational(26,100)-Rational(1,4))/Rational(24,100),'0.042')
b0_ = acos((Rational(26,100)-Rational(1,4))/Rational(24,100)); d0_ = atan2(0.3*sin(b0_),0.4+0.3*cos(b0_)); t0_ = atan2(-Rational(1,10),Rational(1,2))
rounds(b0_*180/pi,'87.6'); rounds(d0_*180/pi,'36.0'); rounds(t0_*180/pi,'-11.3')
rounds((t0_-d0_)*180/pi,'-47.3'); rounds((t0_+d0_)*180/pi,'24.7')
```

If the cosine comes out above 1, the target lies more than $0.4+0.3=0.7$ m away. Below −1 it is nearer than $0.4-0.3=0.1$ m. In both cases there is no answer, and the program has to say so.

::: compute All answers for four targets
```python
from math import acos, atan2, cos, sin, degrees

UPPER, FORE = 0.4, 0.3                         # metres

def angles(out, up):
    """Every pair (shoulder, elbow) that puts the nozzle at this point."""
    c = (out**2 + up**2 - UPPER**2 - FORE**2)/(2*UPPER*FORE)
    if abs(c) > 1:
        return []
    answers = []
    for bend in (acos(c), -acos(c)):
        aim = atan2(FORE*sin(bend), UPPER + FORE*cos(bend))
        answers.append((atan2(up, out) - aim, bend))
    return answers

for target in ((0.5, -0.1), (0.6, -0.1), (0.75, -0.1), (0.05, 0.05)):
    print(target, "" if angles(*target) else "out of reach")
    for shoulder, bend in angles(*target):
        height = UPPER*sin(shoulder)
        print(f"   shoulder {degrees(shoulder):6.1f}°  bend {degrees(bend):6.1f}°"
              f"  elbow at height {height:5.2f} m")
```
```output
(0.5, -0.1)
   shoulder  -47.3°  bend   87.6°  elbow at height -0.29 m
   shoulder   24.7°  bend  -87.6°  elbow at height  0.17 m
(0.6, -0.1)
   shoulder  -34.7°  bend   60.0°  elbow at height -0.23 m
   shoulder   15.8°  bend  -60.0°  elbow at height  0.11 m
(0.75, -0.1) out of reach
(0.05, 0.05) out of reach
```
:::

Both answers are right for the nozzle. But the bench top is at −0.25, and for the pot at 0.5 m the first answer puts the elbow at −0.29, four centimetres inside the wood. For the pot at 0.6 m the same kind of answer just fits. So a program must check every part of the arm and not only the hand. For a row of pots on a bench the elbow belongs above.

## Good at both ends, wrong in between {#between}

Three pots stand in a row, 0.6, 0.4 and 0.2 m out. The nozzle has finished with the first and should go on to the last. Both positions are safe with the elbow up. The simplest command lets both joints turn evenly and arrive together. What does the nozzle do on the way?

::: compute Move both joints evenly
```python
from math import acos, atan2, cos, sin

UPPER, FORE = 0.4, 0.3

def elbow_up(out, up):
    bend = -acos((out**2 + up**2 - UPPER**2 - FORE**2)/(2*UPPER*FORE))
    return atan2(up, out) - atan2(FORE*sin(bend), UPPER + FORE*cos(bend)), bend

def nozzle(shoulder, bend):
    return (UPPER*cos(shoulder) + FORE*cos(shoulder + bend),
            UPPER*sin(shoulder) + FORE*sin(shoulder + bend))

def lowest(parts):
    """Go from 0.6 m to 0.2 m through evenly spaced points at the same height."""
    stops = [elbow_up(0.6 - 0.4*i/parts, -0.1) for i in range(parts + 1)]
    way = []
    for (a, b), (c, d) in zip(stops, stops[1:]):
        for i in range(101):
            way.append(nozzle(a + (c - a)*i/100, b + (d - b)*i/100))
    return min(way, key=lambda p: p[1])         # compare by the height, p[1]

for parts in (1, 2, 4, 8):
    out, up = lowest(parts)
    print(f"{parts} part{'s' if parts > 1 else ' '}  lowest {up:.3f} m, at {out:.2f} m out")
```
```output
1 part   lowest -0.171 m, at 0.40 m out
2 parts  lowest -0.122 m, at 0.30 m out
4 parts  lowest -0.107 m, at 0.25 m out
8 parts  lowest -0.102 m, at 0.22 m out
```
:::

In one sweep the nozzle sinks to −0.171 m, right where the middle pot stands. Its rim is at −0.15. The end points were safe and the movement is not.

Both angles changed evenly, but the nozzle did not move in a straight line. It followed a curve. Extra points in between pull the curve straight. With four parts the nozzle stays above −0.11. Each doubling cuts the dip to less than a third.

## Where the joints run out of speed {#singular}

A pot stands almost as far out as the arm can reach. The nozzle has to come back towards the shoulder at a steady 10 cm/s. How fast must the elbow turn?

Take the law of cosines again and let time pass. A dot means the change per second. Here $\dot r=-0.1$ m/s, and $\dot\beta$ is the speed of the elbow in radians per second. On the left, $r^2$ changes at the rate $2r\dot r$. On the right only $\cos\beta$ changes, at the rate $-\sin\beta\,\dot\beta$. So

$$
2r\,\dot r=-0.24\,\sin\beta\;\dot\beta,\qquad \dot\beta=-\frac{r\,\dot r}{0.12\,\sin\beta}.
$$

Near full stretch $\beta$ is almost zero, and we divide by almost nothing. Take the nozzle 10 cm short of full stretch, with $r=0.60$ and $\beta=62.7°$. The elbow needs $0.60\cdot0.1/(0.12\cdot0.889)\approx0.56$ radians per second, or 32° per second. Closer to the limit it gets worse.

| Distance short of full stretch | Bend | Speed of the elbow |
| --- | --- | --- |
| 10 cm | 62.7° | 32°/s |
| 5 cm | 44.0° | 45°/s |
| 1 cm | 19.6° | 98°/s |
| 1 mm | 6.2° | 310°/s |

```check
def turn_(g_):
    r_ = Rational(7,10)-g_; b_ = acos((r_**2-Rational(1,4))/Rational(24,100))
    return b_*180/pi, r_*Rational(1,10)/(Rational(12,100)*sin(b_))*180/pi
for g_, bend_, speed_ in ((Rational(1,10),'62.7','32'),(Rational(1,20),'44.0','45'),(Rational(1,100),'19.6','98'),(Rational(1,1000),'6.2','310')):
    rounds(turn_(g_)[0],bend_); rounds(turn_(g_)[1],speed_)
```

At full stretch no speed is enough. Both joints now push the nozzle the same way, at right angles to the arm. Neither can pull it straight in. Such a position is called **singular**. In the language of [determinants](../linear-algebra/module_06_EN.html#determinant) the map from joint speeds to nozzle speeds has the determinant $0.12\sin\beta$, which is zero when the links lie in one line.

Long before this position the motors reach their limits, and the nozzle leaves its path. The remedy is to stay away. Let the cart stop closer to the pot, so that the arm never has to stretch out.

::: widget name=arm-reach
Keep the height at −0.10 m and move the pot from 0.65 m inwards. From which distance on does the lower elbow hit the bench? Then choose the upper elbow and move out towards the limit. Watch the speed the elbow would need. (The lower elbow hits the bench from 0.57 m inwards. The upper one needs 87° per second at 0.68 m and 185° at 0.69 m.)
:::

## Exercises {#exercises}

:::: exercise Straight up, then out {#ex-3-1} ★
The upper arm points straight up and the forearm straight out. What are $\alpha$ and $\beta$, and where is the nozzle? Find the other pair of angles that reaches the same point.
::: solution
$\alpha=90°$ and $\beta=-90°$. The nozzle is at (0.3, 0.4). The other answer has the bend $+90°$. You see the target at $\operatorname{atan2}(0.4,0.3)\approx53.13°$, and seen from the upper arm the nozzle lies at $\delta=\operatorname{atan2}(0.3,0.4)\approx36.87°$. So $\alpha\approx16.26°$.
```check
same((cos(pi/2)*4+3*cos(0),4*sin(pi/2)+3*sin(0)),(3,4))
rounds(atan2(4,3)*180/pi,'53.13'); rounds(atan2(3,4)*180/pi,'36.87'); rounds((atan2(4,3)-atan2(3,4))*180/pi,'16.26')
```
:::
::::

:::: exercise How many answers? {#ex-3-2} ★
How many pairs of angles reach the points (0.3, 0.4), (0, 0.7) and (0, 0.05)? If a joint may turn by more than a full circle, are there more pairs?
::: solution
The first point is 0.5 m away, so there are two. The second is at full stretch, where both answers coincide, so there is one. The third is only 5 cm away and cannot be reached, because the forearm is 10 cm shorter than the upper arm. If a joint can turn by more than 360°, there are more pairs, because adding a full turn puts the arm in the same place again. Cables usually decide which of them are allowed.
```check
same(sqrt(Rational(9,100)+Rational(16,100)),Rational(1,2))
same((Rational(49,100)-Rational(1,4))/Rational(24,100),1)
holds((0.05**2-0.25)/0.24 < -1)
```
:::
::::

:::: exercise One degree in each joint {#ex-3-3} ★★
Each joint may be wrong by up to 1°. How far can the nozzle be off over the pot at (0.5, −0.1)? Which joint matters more?
::: solution
An error in the shoulder turns the whole arm, and the nozzle is $\sqrt{0.26}\approx0.51$ m away from it. One degree moves it by $0.51\cdot\pi/180\approx0.0089$ m. The elbow moves only the forearm, by $0.3\cdot\pi/180\approx0.0052$ m. The two movements do not point the same way, so together they reach about 1.3 cm, a little less than their sum. Here the shoulder matters more, because the nozzle is farther from the shoulder than from the elbow. Over the pot at 0.2 m it is the other way round.
```check
rounds(sqrt(0.26),'0.51'); rounds(sqrt(0.26)*pi/180,'0.0089'); rounds(0.3*pi/180,'0.0052'); a0_, b0_ = (t0_+d0_), -b0_
far_ = lambda s_, t_: sqrt((hand_(a0_+s_*pi/180,b0_+t_*pi/180)[0]-0.5)**2+(hand_(a0_+s_*pi/180,b0_+t_*pi/180)[1]+0.1)**2)
rounds(100*max(float(far_(s_,t_)) for s_ in (-1,1) for t_ in (-1,1)),'1.3'); holds(0.3 > sqrt(0.2**2+0.1**2))
```
:::
::::

:::: exercise A motor with a limit {#ex-3-4} ★★
The elbow motor turns at no more than 90°/s. The nozzle must come in at 10 cm/s from any pot. How close to full stretch may a pot be?
::: solution
We need $r\cdot0.1/(0.12\sin\beta)\le\pi/2$. The table gives 45° per second at 5 cm and 98° at 1 cm, so the pot will be a little more than 1 cm short of full stretch. Take $r\approx0.69$. Then $\sin\beta\ge0.69\cdot0.1/(0.12\cdot1.571)\approx0.366$ and $\beta\ge21.5°$. Put this into the law of cosines to get $r=\sqrt{0.25+0.24\cos21.5°}\approx0.688$. Pots may be up to 68.8 cm away, which is 1.2 cm short of full stretch. A margin for errors comes on top.
```check
rounds(0.69*0.1/(0.12*pi/2),'0.366'); rounds(asin(0.69*0.1/(0.12*pi/2))*180/pi,'21.5')
rounds(sqrt(0.25+0.24*cos(21.5*pi/180)),'0.688')
holds(turn_(Rational(119,10000))[1]>90 and turn_(Rational(120,10000))[1]<90)
```
:::
::::

:::: exercise How many parts are enough? {#ex-3-5} ★★
On the way from the first pot to the last the nozzle must stay at least 3 cm above the rims. How many equal parts does the movement need? Change the script to find out. Would it also help to lift the nozzle first?
::: solution
The rims are at −0.15, so the nozzle may not sink below −0.12. Two parts give −0.122 and miss by 2 mm. Three parts are enough, with −0.111. Lifting first works as well. Start the sweep 8 cm higher, and even one that sinks by 7 cm stays above −0.10. That costs time and changes the shape of the movement, so the script should check the new path too.
```check
import math
def up_(o_, h_):
    b_ = -math.acos((o_**2+h_**2-0.25)/0.24)
    return math.atan2(h_,o_)-math.atan2(0.3*math.sin(b_),0.4+0.3*math.cos(b_)), b_
def low_(n_, h_=-0.1):
    s_ = [up_(0.6-0.4*i_/n_,h_) for i_ in range(n_+1)]
    return min(0.4*math.sin(a_+(c_-a_)*i_/100)+0.3*math.sin(a_+(c_-a_)*i_/100+b_+(d_-b_)*i_/100)
               for (a_,b_),(c_,d_) in zip(s_,s_[1:]) for i_ in range(101))
rounds(low_(2),'-0.122'); rounds(low_(3),'-0.111'); holds(low_(1,-0.02)>-0.10)
```
:::
::::

## Check yourself {#quiz}

```quiz
? The arm reaches a point with the elbow up and with the elbow down. What decides between them?
- [ ] The one with the smaller bend is always right.
- [x] Whether the rest of the arm is free, and what comes before and after.
- [ ] The sign that `acos` returns.
> Both put the nozzle in the same place. They differ in everything else.

? Two arm positions are free of collisions. What about the movement between them?
- [ ] It is free as well.
- [ ] It is free if both joints move evenly.
- [x] It has to be checked separately.
> A straight line in the joint angles is a curve for the nozzle and for the elbow.

? The arm is almost fully stretched, and the nozzle should be pulled straight in. What happens?
- [x] The elbow has to turn very fast.
- [ ] The shoulder has to turn very fast while the elbow rests.
- [ ] Nothing special, because the distance is short.
> Close to full stretch, a turn of the elbow hardly changes the distance to the shoulder.

? The target lies 0.72 m from the shoulder. What should the function return?
- [ ] The angles for 0.70 m
- [x] No answer, so that the caller can move the cart
- [ ] The angles 0° and 0°
> A nearby point would water the wrong place without a word.
```
