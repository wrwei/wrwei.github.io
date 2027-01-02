---
title: One per cent makes five metres
part: 1
minutes: 65
needs: "poses from Module 1, [arcs and radians](../precalculus/module_05_EN.html#radians)"
lead: The cart counts the turns of its wheels and believes that it has driven 20 m in a straight line. It stands almost five metres to one side. One wheel is one per cent larger than the other.
goals:
  - Turn the distances of two wheels into a change of pose
  - Explain why a small heading error outgrows an error in distance
  - Uncover two hidden wheel errors by driving a square both ways
---

## Count the turns of each wheel {#ticks}

For this lesson, forget the camera. The cart can only watch its own wheels. Each of them has a **wheel encoder**, a sensor that gives 400 short signals, called ticks, per turn. The wheels have a diameter of 0.10 m, so one turn covers $0.10\,\pi\approx0.314$ m and one tick 0.785 mm.

```check
rounds(0.1*pi,'0.314'); rounds(1000*0.1*pi/400,'0.785')
```

To keep track of a pose by adding up wheel movements is called **odometry**. (Cameras can supply the movements too. That is visual odometry.) The cart has one driven wheel on each side and steers by turning one faster than the other. That arrangement is a **differential drive**. What does a pair of wheel distances say about the pose?

## Two distances make an arc {#arc}

In a short time the left wheel rolls a distance $l$ and the right wheel $r$. Suppose that each turns at a steady speed during this time and does not slip. Equal distances then mean straight ahead. If they differ, both wheels run on circles with the same centre. Let the wheels be $w$ apart. Let the cart turn to the left by the angle $\varphi$ (phi) while the point halfway between the wheels follows a circle of radius $\rho$ (rho). The right wheel is $w/2$ farther out and the left one $w/2$ farther in, so

$$
r=\Bigl(\rho+\frac w2\Bigr)\varphi,\qquad l=\Bigl(\rho-\frac w2\Bigr)\varphi .
$$

Subtract the two and you get the turn. Take their mean and you get the distance $d$ covered by the point in the middle.

$$
\varphi=\frac{r-l}{w},\qquad d=\frac{l+r}{2}=\rho\,\varphi .
$$

Where does the cart end up? Draw the circle in the frame that the cart had before the movement. Its centre lies $\rho$ to the left, so the cart starts $\rho$ to the right of the centre. Then it goes round by the angle $\varphi$. Now it is $\rho\sin\varphi$ ahead of the centre and $\rho\cos\varphi$ to the right of it. It has moved $\rho-\rho\cos\varphi$ to the left. So in the old frame its new pose is

$$
\bigl(\rho\sin\varphi,\;\;\rho(1-\cos\varphi),\;\;\varphi\bigr).
$$

For a quarter turn the sine is 1 and the cosine 0, and the cart ends $\rho$ ahead and $\rho$ to the left, as it should. If $\varphi=0$ there is no circle, and the new pose is simply $(d,0,0)$. Chain it to the old pose with `compose` from [Module 1](module_01_EN.html#compose).

::: example Round a corner
The wheels are 0.4 m apart. In a quarter turn to the left with $\rho=0.5$ m the left wheel rolls $0.3\cdot\pi/2\approx0.471$ m and the right wheel $0.7\cdot\pi/2\approx1.100$ m. Now the other way round. From the two distances we get $\varphi=(1.100-0.471)/0.4\approx1.571$, which is $\pi/2$. The cart ends 0.5 m ahead and 0.5 m to the left of where it began, turned by 90°.
```check
l_, r_ = Rational(3,10)*pi/2, Rational(7,10)*pi/2
rounds(l_,'0.471'); rounds(r_,'1.100')
same((r_-l_)/Rational(4,10),pi/2); same((l_+r_)/2,Rational(1,2)*pi/2)
```
:::

Many programs leave out the circle. They cut the movement into short steps and treat each as straight. In which direction does such a step go? You could take the heading at its start, or the heading in the middle of its turn. Before you look, guess how much the better choice helps.

::: compute The corner in straight pieces
```python
from math import cos, sin, pi, hypot

WIDTH = 0.4                                     # metres between the wheels

def arc(left, right):
    """The movement of the cart, seen from where it started."""
    distance, turn = (left + right)/2, (right - left)/WIDTH
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

left, right = 0.3*pi/2, 0.7*pi/2                # the corner from the example
end = arc(left, right)
print("steps   first heading   middle heading")
for steps in (1, 2, 4, 8):
    distance, turn = (left + right)/2/steps, (right - left)/WIDTH/steps
    misses = []
    for lead in (0, turn/2):
        x = y = heading = 0
        for _ in range(steps):
            x += distance*cos(heading + lead)
            y += distance*sin(heading + lead)
            heading += turn
        misses.append(hypot(x - end[0], y - end[1]))
    print(f"{steps:5} {misses[0]:13.3f} m {misses[1]:14.3f} m")
```
```output
steps   first heading   middle heading
    1         0.576 m          0.078 m
    2         0.280 m          0.019 m
    4         0.139 m          0.005 m
    8         0.069 m          0.001 m
```
The columns say how far from the true end point each calculation stops.
:::

With the first heading, twice as many steps halve the error. With the middle heading they divide it by four. Real carts update their pose many times a second, and their steps are only millimetres long. At 5 mm per step even the first heading misses this corner by less than 4 mm. So the errors in the next section do not come from the calculation. They come from the wheels.

```check
def off_(n_):
    import math
    d_, t_, x_, y_, h_ = math.pi/4/n_, math.pi/2/n_, 0, 0, 0
    for _ in range(n_): x_, y_, h_ = x_+d_*math.cos(h_), y_+d_*math.sin(h_), h_+t_
    return math.hypot(x_-0.5,y_-0.5)
holds(0.003<off_(157)<0.004); rounds(pi/4/157,'0.005')
```

## Small turns, large errors {#drift}

Now let the right wheel be 1% larger than the program believes. Both encoders count the same ticks, so the program sees a straight line. In truth the right wheel rolls 1% farther, and the cart bends to the left.

After 20 m the heading is off by $0.01\cdot20/0.4=0.5$ radians. It grew evenly from zero, so on the way it was 0.25 on average. With a heading error of 0.25 the cart moves about 0.25 m to the side for every metre. Over 20 m that makes 5 m. In general the heading is off by $\varphi=0.01\,L/w$ after the distance $L$, and the sideways error $s$ is about half of that times $L$.

$$
s\approx\frac{0.01\,L^2}{2w}.
$$

At twice the distance it is four times as large. If both wheels were 1% larger, the cart would still drive straight. It would only stop 1% too far ahead, which is 20 cm after 20 m.

Random errors are less regular. Grains of sand and small slips change each wheel’s distance a little, sometimes up and sometimes down. Every 10 cm the script adds such an error to each wheel, typically 1 mm. (In the language of statistics the standard deviation is 1 mm, so about two thirds of the errors are smaller.) How do the two kinds grow between 5 and 20 m?

::: compute Two kinds of error over the same distances
```python
import random
from math import cos, sin, degrees, sqrt

WIDTH = 0.4

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def arc(left, right):                           # as above
    distance, turn = (left + right)/2, (right - left)/WIDTH
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

def drive(metres, larger=0.0, noise=0.0):
    pose = (0, 0, 0)
    for _ in range(round(metres*10)):           # steps of 10 cm
        left = 0.1 + random.gauss(0, noise)
        right = 0.1*(1 + larger) + random.gauss(0, noise)
        pose = compose(pose, arc(left, right))
    return pose

random.seed(1)
print("        right wheel 1% larger   random errors")
for metres in (5, 10, 20):
    _, aside, heading = drive(metres, larger=0.01)
    runs = [drive(metres, noise=0.001)[1] for _ in range(400)]
    spread = sqrt(sum(a*a for a in runs)/len(runs))
    print(f"{metres:4} m {aside:8.2f} m {degrees(heading):6.1f}° {spread:17.2f} m")
```
```output
        right wheel 1% larger   random errors
   5 m     0.31 m    7.2°              0.07 m
  10 m     1.25 m   14.3°              0.21 m
  20 m     4.92 m   28.6°              0.61 m
```
The last column is the typical sideways error over 400 runs. The script squares the 400 errors, takes their mean and then the root, so that left and right do not cancel.
:::

The regular error ends at 4.92 m, close to the 5 m of the formula. The random one is smaller and grows about threefold when the distance doubles. Random heading errors partly cancel, so after twice the distance the heading is only about 1.4 times as wrong. The sideways error is roughly heading times distance, so it grows by about $1.4\cdot2=2.8$.

In both cases the distance between the true and the believed place grows without limit. This slow departure from the truth is called **drift**. Robot software therefore keeps two frames. One is the map. [The other](https://github.com/ros-infrastructure/rep/blob/master/rep-0105.rst) belongs to the odometry alone, and there the error may grow. Over the next metre odometry is smooth and accurate. As a place on the map it slowly becomes useless.

```check
v_ = lambda L_: (1-cos(Rational(1,100)*L_/Rational(4,10)))*(Rational(201,200)*L_)/(Rational(1,100)*L_/Rational(4,10))
rounds(v_(20),'4.92'); rounds(v_(5),'0.31'); rounds(v_(10),'1.25')
same(Rational(1,100)*400/Rational(8,10),5)
rounds(sqrt(2),'1.4'); rounds(2**1.5,'2.8')
```

Counting turns also fails where the wheels slip. Slip is the share of a wheel’s travel that does not move the vehicle. On sandy slopes on Mars the cameras of the rovers Spirit and Opportunity measured [slip of up to 125%](https://doi.org/10.1002/rob.20184). At more than 100% a rover slides backwards while its wheels turn forwards. Watching the ground with the cameras began as an extra for the mission and became part of its safety system.

## Drive a square both ways {#square}

A regular error, also called a **systematic** error, can be measured and corrected. That is **calibration**. A straight line is enough to check the wheels. Turning on the spot also depends on the distance $w$ between them, which we call the axle for short. If the axle is 3% shorter than the program believes, every quarter turn goes about 3% too far.

So the club tests straight lines and turns in one run. The cart drives a square with sides of 4 m and turns on the spot at each corner. Then somebody measures how far it stops from the start. Suppose the right wheel is 0.5% larger and the axle 3% shorter than the program believes. What will the tape measure show?

::: compute Four sides, four corners, two directions
```python
from math import cos, sin, pi, hypot

def compose(a, b):
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def arc(left, right, width):
    distance, turn = (left + right)/2, (right - left)/width
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

def square(larger, axle, way):
    """larger and axle are errors that the program does not know of."""
    pose, width = (0, 0, 0), 0.4*(1 + axle)
    corner = way*0.4*pi/4                       # what the program orders per wheel
    for _ in range(4):
        pose = compose(pose, arc(4, 4*(1 + larger), width))
        pose = compose(pose, arc(-corner, corner*(1 + larger), width))
    return hypot(pose[0], pose[1])

print("right wheel   axle   clockwise   anticlockwise")
for larger, axle in ((0.005, 0), (0, -0.03), (0.005, -0.03)):
    gaps = [square(larger, axle, way) for way in (-1, 1)]
    print(f"{larger:+11.1%} {axle:+6.0%} {gaps[0]:9.2f} m {gaps[1]:13.2f} m")
```
```output
right wheel   axle   clockwise   anticlockwise
      +0.5%    +0%      0.53 m          0.59 m
      +0.0%    -3%      0.54 m          0.54 m
      +0.5%    -3%      0.01 m          1.12 m
```
:::

With both errors present the clockwise square closes to about a centimetre. If you drive only that one, you think that the cart is fine. On its next job it may miss by more than a metre. Each error alone would have been easy to see. Clockwise they cancel. Along each side the cart bends to the left by about 3°, and at each corner it turns about 3° too far to the right. Anticlockwise both go to the left and add up.

```check
rounds(0.005*4/(0.4*0.97)*180/pi,'3.0'); rounds(90*(1/0.97-1)*(1+0.0025),'2.8')
```

This is why [Borenstein and Feng](https://doi.org/10.1109/70.544770) calibrate with squares in both directions. Two results are enough to separate the two errors if you note where the cart stops, and not only how far away. The first two rows show almost the same distances, but clockwise those two carts stop on opposite sides of the start. In their experiments the correction reduced the systematic part of the error at least tenfold. The random part stays. To remove it, the cart has to look up from its wheels, which it does in [Module 5](module_05_EN.html).

::: widget name=drive-square
Set the right wheel to +0.5% and drive clockwise. Which axle error closes the square? Now change the direction. Is there any pair of errors that both directions miss? (You should find that −3% closes the clockwise square to 1 cm and misses by 1.12 m the other way. Only 0% and 0% close both.)
:::

## Exercises {#exercises}

:::: exercise From ticks to a pose {#ex-2-1} ★
Both wheels turn at a steady speed. The left encoder counts 500 ticks and the right one 600. How far does the middle of the cart move and by how many degrees does it turn? Where is the cart afterwards, seen from where it started?
::: solution
One tick is $0.1\pi/400$ m. The wheels roll 0.393 m and 0.471 m, so $d\approx0.432$ m. The turn is $100\cdot\frac{0.1\pi}{400}/0.4=\pi/16$, or 11.25° to the left. With $\rho=d/\varphi=2.2$ m the cart is $2.2\sin11.25°\approx0.429$ m ahead and $2.2\,(1-\cos11.25°)\approx0.042$ m to the left.
```check
tick_ = pi/4000
rounds(500*tick_,'0.393'); rounds(600*tick_,'0.471'); rounds(550*tick_,'0.432')
same(100*tick_/Rational(4,10),pi/16); same(550*tick_/(pi/16),Rational(11,5))
rounds(2.2*sin(pi/16),'0.429'); rounds(2.2*(1-cos(pi/16)),'0.042')
```
:::
::::

:::: exercise Turn round on the spot {#ex-2-2} ★
How many ticks must each wheel make for the cart to turn by 180° to the left on the spot? Why does the diameter of the wheels matter here as well as their distance?
::: solution
For a turn on the spot the distances are opposite, $r=-l$. From $\pi=(r-l)/0.4$ follows $r=0.2\pi\approx0.628$ m, which is 800 ticks forwards on the right and 800 backwards on the left. The distance between the wheels says how far each must roll. The diameter says how many ticks that is. An error in either spoils the turn.
```check
same((Rational(2,10)*pi)/tick_,800); rounds(0.2*pi,'0.628')
```
:::
::::

:::: exercise Read the error from a straight line {#ex-2-3} ★★
On a straight run of 5 m the cart ends 20 cm to the left of the line. Estimate which wheel is larger and by how much. How far to the side will it be after 15 m if nobody corrects it?
::: solution
It bends to the left, so the right wheel rolls farther and is the larger one. From $0.20=e\cdot5^2/(2\cdot0.4)$ follows $e=0.0064$, or 0.64%. At three times the distance the sideways error is nine times as large, about 1.8 m. Both answers rest on the small-angle formula and on a cart that was lined up exactly at the start. At 15 m the heading is off by 14°, which is still small enough for it.
```check
same(Rational(2,10)*Rational(8,10)/25,Rational(64,10000)); same(9*Rational(2,10),Rational(9,5))
rounds(0.0064*15/0.4*180/pi,'13.8')
rounds((1-cos(0.24))/0.24*15*1.0032,'1.80')
```
:::
::::

:::: exercise Spend the money well {#ex-2-4} ★★
You can buy one of two sensors. The first measures the distance driven with an error of 0.1% and leaves the heading as it is. The second gives the heading with an error of at most 0.5° and leaves the distance alone. At present the left wheel is 0.5% too large and the right one 1.5%. Which sensor helps more on a run of 20 m?
::: solution
The distance sensor removes an error of about 20 cm along the line and leaves almost 5 m to the side. The heading sensor keeps the heading within 0.5°, so the sideways error is at most $20\sin0.5°\approx0.17$ m. The 20 cm along the line remain. The heading sensor is far better here. Many carts therefore carry a gyroscope, which measures turning. Its reading drifts too, so its error is not limited for ever.
```check
rounds(20*sin(pi/360),'0.17')
```
:::
::::

:::: exercise The hidden pair {#ex-2-5} ★★★
Explain with one corner and one side why a clockwise square can hide a wheel error. Which axle error hides a right wheel that is 0.5% *smaller*? Check your answer with the experiment.
::: solution
In a clockwise square the cart must turn by −90° between two sides. An axle that is too short by the fraction $g$ makes each corner about $90°\cdot g$ too large. A right wheel that is larger by $e$ bends each side to the left by $4e/0.4=10e$ in radians, or $573°\cdot e$. They cancel if $90g\approx573e$, so $g\approx6.4e$. For $e=0.5\%$ that is $g\approx3.2\%$. If the right wheel is smaller by 0.5%, the sides bend to the right, and the corners must turn too little. The axle has to be about 3% longer. The cancelling is not exact, because a side that bends is not a straight side. It is good enough to fool a tape measure.
```check
rounds(1800/pi,'573'); rounds(1800/pi/90,'6.4'); rounds(1800/pi/90*0.5,'3.2')
def sq_(e_,g_,way_):
    import math
    x_=y_=h_=0.0; W_=0.4*(1+g_); c_=way_*0.4*math.pi/4
    for _ in range(4):
        for l_,r_ in ((4,4*(1+e_)),(-c_,c_*(1+e_))):
            d_,t_=(l_+r_)/2,(r_-l_)/W_
            a_,b_=(d_,0) if abs(t_)<1e-12 else (d_/t_*math.sin(t_),d_/t_*(1-math.cos(t_)))
            x_,y_,h_=x_+a_*math.cos(h_)-b_*math.sin(h_),y_+a_*math.sin(h_)+b_*math.cos(h_),h_+t_
    return math.hypot(x_,y_)
holds(sq_(-0.005,0.03,-1)<0.02); holds(sq_(-0.005,0.03,1)>1.1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Both wheels roll 0.5 m. What does odometry report?
- [x] 0.5 m straight ahead
- [ ] A turn on the spot
- [ ] Nothing, because the difference is zero
> The turn depends on the difference and the distance on the mean.

? The right wheel is slightly larger than the program believes. The run becomes three times as long. By what factor does the sideways error grow at first?
- [ ] 3
- [ ] 6
- [x] 9
> The heading error grows with the distance, and the sideways error with its square.

? A clockwise square closes perfectly. What do you know?
- [ ] The wheels and the axle are right.
- [x] Any errors cancel in this direction. Drive the other one too.
- [ ] The random errors are zero.
> A larger wheel and a shorter axle can hide each other in one direction.

? What can better odometry not remove?
- [ ] An error from unequal wheels
- [ ] An error from a wrong axle length
- [x] The slow growth of random errors
> Calibration removes regular errors. Random ones need a look at something outside the cart.
```
