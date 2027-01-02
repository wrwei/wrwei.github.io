---
title: Back to the line without a sideways step
part: 2
minutes: 75
needs: "the inverse pose from Module 1, the arc from Module 2"
lead: The cart has drifted half a metre off its line and cannot step sideways. If it looks too close ahead, it swings from side to side. If it looks too far ahead, it cuts the next corner and hits a bench.
goals:
  - Say which movements a cart with two driven wheels cannot make
  - Steer towards a point ahead and derive the arc that leads there
  - Choose a look-ahead distance from the speed, the delay and the room at a corner
---

## What the cart cannot do {#sideways}

The path runs along the aisle. The cart stands half a metre to the left of it and already points the right way. A crane would simply move it to the right. The cart cannot do that. Its wheels roll forwards and backwards and resist sliding sideways.

At every moment the cart has two numbers to choose, its speed and how sharply it turns. Its pose has three. It can still reach every pose, as anybody knows who has parked beside a kerb, but not by every route. A limit on the movements that leaves all places within reach is called a **nonholonomic constraint**. A plan that ignores it cannot be driven.

## Aim at a point ahead {#pursuit}

Drivers look ahead and steer towards what they see. **Pure pursuit** does the same.

1. Find the point of the path that is nearest to the cart.
2. Go on along the path by the **look-ahead distance** $\ell$. That point is the target.
3. Drive along the arc that leads from here to the target.
4. A moment later, do it all again.

The cart never completes any of these arcs. Each one is replaced after a few centimetres.

Which arc is it? Ask for the target in the cart frame, with the inverse pose from [Module 1](module_01_EN.html#inverse). It lies $a$ ahead and $b$ to the left. An arc that starts straight ahead has its centre $\rho$ to the left, or to the right if $\rho$ is negative. The target lies on it if its distance from that centre is $|\rho|$.

$$
a^2+(b-\rho)^2=\rho^2,\qquad\text{so}\qquad a^2+b^2=2\rho\,b .
$$

The **curvature** $\kappa=1/\rho$ says how sharply the cart turns. It is the turn in radians per metre driven.

$$
\kappa=\frac{2b}{a^2+b^2}.
$$

::: example The first arc
The cart is at (0, 0.5) and faces along the path, which is the line $y=0$. With $\ell=1$ m the target is (1, 0). In the cart frame it is 1 m ahead and 0.5 m to the right, so $b=-0.5$ and $\kappa=-1/1.25=-0.8$. The cart turns to the right on a circle with a radius of 1.25 m. At 0.5 m/s that is a turn of 0.4 rad/s. The wheels are 0.4 m apart, so the left one runs at $0.5\,(1+0.8\cdot0.2)=0.58$ m/s and the right one at 0.42.
```check
same(2*Rational(-1,2)/(1+Rational(1,4)),Rational(-8,10))
same(Rational(1,2)*(1+Rational(8,10)*Rational(2,10)),Rational(58,100)); same(Rational(1,2)*(1-Rational(8,10)*Rational(2,10)),Rational(42,100))
```
:::

Pure pursuit is more than thirty years old and still in use. Nav2, the navigation software for ROS, [contains a version of it](https://github.com/ros-navigation/navigation2/tree/main/nav2_regulated_pure_pursuit_controller).

## Look close, and it swings {#swing}

Our cart steers ten times a second. From taking a picture to the new speeds of the wheels it needs 0.3 s. At 0.5 m/s it has driven 15 cm by then. It always acts on a place where it no longer is.

The next script starts half a metre to the left of the line and tries six look-ahead distances. Which ones will bring the cart back calmly? Which will be fastest?

::: compute Six look-ahead distances, one delay
```python
from math import cos, sin

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):                              # from Module 1
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

def arc(distance, curvature):                   # Module 2, with the curvature given
    if abs(curvature) < 1e-12:
        return distance, 0, 0
    turn = distance*curvature
    return sin(turn)/curvature, (1 - cos(turn))/curvature, turn

def steer(pose, target):
    ahead, left, _ = compose(inverse(pose), (*target, 0))
    return 2*left/(ahead**2 + left**2)

def follow(look, speed=0.5, delay=3):
    """Drive 12 m along y = 0. An order takes effect `delay` steps of 0.1 s later."""
    pose, orders, offsets = (0, 0.5, 0), [0]*delay, []
    for _ in range(round(12/(speed*0.1))):
        orders.append(steer(pose, (pose[0] + look, 0)))
        pose = compose(pose, arc(speed*0.1, orders.pop(0)))
        offsets.append(pose[1])
    return offsets

print("look-ahead  within 3 cm after  swing in the last 2 m")
for look in (0.2, 0.3, 0.4, 0.6, 1.0, 2.0):
    offsets = follow(look)
    last = max(i for i, y in enumerate(offsets) if abs(y) > 0.03)
    calm = f"{(last + 1)*0.05:.2f} m" if last < 200 else "never"
    print(f"{look:8} m {calm:>17} {max(abs(y) for y in offsets[-40:]):19.3f} m")
```
```output
look-ahead  within 3 cm after  swing in the last 2 m
     0.2 m             never               0.169 m
     0.3 m             never               0.105 m
     0.4 m            1.75 m               0.000 m
     0.6 m            1.25 m               0.000 m
     1.0 m            1.95 m               0.000 m
     2.0 m            3.90 m               0.001 m
```
:::

At 0.3 m and below the cart never settles. At 0.4 m it does, at 0.6 m it is back soonest, and from there on a longer look takes longer. Somewhere between 0.3 and 0.4 m there is a limit, and we can calculate it.

Take a small offset $e$ to the left and a small heading $\psi$. The target lies about $\ell$ ahead of the cart and $e+\ell\psi$ to its right. So $\kappa\approx-2(e+\ell\psi)/\ell^2$. For every metre driven, $e$ changes by $\psi$ and $\psi$ by $\kappa$. Together this gives

$$
e''+\frac{2}{\ell}\,e'+\frac{2}{\ell^2}\,e=0 ,
$$

where each dash counts metres, not seconds. This is a [damped oscillation](../control/module_02_EN.html#responses) with the damping ratio $1/\sqrt2\approx0.71$, whatever the speed and the look-ahead distance are. Without a delay the cart would always come back in the same calm way, over a distance proportional to $\ell$.

The delay changes that. The cart acts on information that is $D$ metres old. Here $D=0.5\cdot(0.3+0.05)=0.175$ m, because each order also stays in force for a tenth of a second, which adds half of that on average. The swinging dies out as long as

$$
D<0.52\,\ell,\qquad\text{that is}\qquad \ell>1.92\,D .
$$

For our cart the limit is 0.336 m, between the second and the third row.

::: example Where the 0.52 comes from
This calculation needs the phase margin from [Control Theory, Module 6](../control/module_06_EN.html#delay). You can skip it. The loop has the transfer function $2(s+1/\ell)/(\ell s^2)$, with $s$ per metre. Put $u=\omega\ell$. Its gain is 1 where $2\sqrt{u^2+1}=u^2$, so $u^2=2+2\sqrt2$ and $u\approx2.20$. There the phase margin is $\arctan u\approx65.5°$, or 1.144 rad. A delay of $D$ metres uses up $\omega D=uD/\ell$ of it. Nothing is left when $D=1.144\,\ell/2.197\approx0.52\,\ell$.
```check
u_ = sqrt(2+2*sqrt(2))
same(2*sqrt(u_**2+1),u_**2)
rounds(u_,'2.20'); rounds(atan(u_)*180/pi,'65.5'); rounds(atan(u_),'1.144')
rounds(atan(u_)/u_,'0.52'); rounds(u_/atan(u_),'1.92'); rounds(Rational(175,1000)*u_/atan(u_),'0.336')
def sway_(look_, speed_=0.5, delay_=3, n_=600):
    import math
    e_, h_, line_, out_ = 1e-4, 0.0, [0.0]*delay_, []
    for _ in range(n_):
        line_.append(-2*(e_+look_*h_)/look_**2); k_ = line_.pop(0); d_ = speed_*0.1
        e_, h_ = e_+d_*h_+k_*d_*d_/2, h_+k_*d_; out_.append(abs(e_))
    return max(out_[200:300]), max(out_[500:600])
holds(sway_(0.33)[1]>sway_(0.33)[0]); holds(sway_(0.34)[1]<sway_(0.34)[0])
holds(sway_(0.66,1.0)[1]>sway_(0.66,1.0)[0]); holds(sway_(0.68,1.0)[1]<sway_(0.68,1.0)[0])
```
:::

The limit itself is no place to work. Close to it the cart still swings for many metres, and a slightly longer delay would push it over. Look at least three times as far ahead as $D$. Since $D$ grows with the speed, the look-ahead distance has to grow with it. Nav2 can scale the one with the other for the same reason.

## Look far, and it cuts the corner {#corner}

The path runs 4 m to the east and then turns north. A bench stands inside the bend, with its corner at (3.5, 0.5). The cart needs 0.3 m of room around its centre. A cart that looks a long way ahead sees the target go round the bend early and starts to turn while it is still beside the bench. How far may it look?

::: compute Round the corner of a bench
```python
from math import cos, sin, dist

def compose(a, b):
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

def arc(distance, curvature):
    if abs(curvature) < 1e-12:
        return distance, 0, 0
    turn = distance*curvature
    return sin(turn)/curvature, (1 - cos(turn))/curvature, turn

def steer(pose, target):
    ahead, left, _ = compose(inverse(pose), (*target, 0))
    return 2*left/(ahead**2 + left**2)

def point(s):
    """The point s metres along the path."""
    return (s, 0) if s < 4 else (4, s - 4)

def nearest_to_bench(look, speed, delay=3):
    pose, orders, s, room = (0, 0, 0), [0]*delay, 0, 99
    while s < 7:
        s = min((s + 0.01*i for i in range(150)),
                key=lambda q: dist(point(q), pose[:2]))
        orders.append(steer(pose, point(s + look)))
        pose = compose(pose, arc(speed*0.1, orders.pop(0)))
        room = min(room, dist(pose[:2], (3.5, 0.5)))
    return room

print("look-ahead   at 0.5 m/s   at 1 m/s")
for look in (0.4, 0.8, 1.2, 1.6, 2.0):
    rooms = [nearest_to_bench(look, speed) for speed in (0.5, 1.0)]
    print(f"{look:8} m", *(f"{r:7.2f} {'ok ' if r >= 0.3 else 'hit'}" for r in rooms))
```
```output
look-ahead   at 0.5 m/s   at 1 m/s
     0.4 m    0.45 ok     0.15 hit
     0.8 m    0.50 ok     0.50 ok
     1.2 m    0.40 ok     0.48 ok
     1.6 m    0.28 hit    0.36 ok
     2.0 m    0.15 hit    0.23 hit
```
Each number is the smallest distance in metres between the centre of the cart and the corner of the bench.
:::

At 2 m the cart cuts the corner. At 1 m/s and 0.4 m it hits the bench for the opposite reason, because it swings.

Keep to at least three times $D$, and the choice at 0.5 m/s runs from 0.53 m to 1.5 m. At 1 m/s it runs from 1.05 m to 1.75 m, and at 2 m/s only 25 cm of it are left. The faster the cart, the narrower the choice. A cart that wants to be quick on the straight has to slow down before the corner.

```check
def room_(look_, speed_):
    import math
    x_, y_, h_, s_, line_, best_ = 0.0, 0.0, 0.0, 0.0, [0.0]*3, 99.0
    at_ = lambda q_: (q_,0.0) if q_<4 else (4.0,q_-4)
    while s_<7:
        s_ = min((s_+0.01*i_ for i_ in range(150)), key=lambda q_: math.dist(at_(q_),(x_,y_)))
        gx_, gy_ = at_(s_+look_); dx_, dy_ = gx_-x_, gy_-y_
        line_.append(2*(dy_*math.cos(h_)-dx_*math.sin(h_))/(dx_**2+dy_**2)); k_ = line_.pop(0); d_ = 0.1*speed_
        a_, b_ = (d_,0.0) if abs(k_)<1e-12 else (math.sin(k_*d_)/k_,(1-math.cos(k_*d_))/k_)
        x_, y_, h_ = x_+a_*math.cos(h_)-b_*math.sin(h_), y_+a_*math.sin(h_)+b_*math.cos(h_), h_+k_*d_
        best_ = min(best_,math.dist((x_,y_),(3.5,0.5)))
    return best_
for speed_, top_ in ((0.5,1.5),(1.0,1.75),(2.0,2.35)):
    holds(room_(top_,speed_)>=0.3); holds(room_(top_+0.05,speed_)<0.3)
same([round(3*v_*0.35,3) for v_ in (0.5,1.0,2.0)],[0.525,1.05,2.1])
```

::: widget name=look-ahead
Begin at 0.5 m/s and shorten the look-ahead distance until the cart no longer settles. Then raise it until the cart touches the bench. Find a distance that works at 1 m/s. What happens to your choice if the delay grows to 0.5 s?
:::

## Exercises {#exercises}

:::: exercise One arc to the target {#ex-4-1} ★
The target lies 1 m ahead and 1 m to the left. Find the curvature and describe the arc. How fast does each wheel run if the middle of the cart moves at 0.5 m/s?
::: solution
$\kappa=2\cdot1/(1+1)=1$ per metre, so the radius is 1 m and the arc is a quarter of a circle. The cart arrives facing left. The wheels run on circles with radii of 0.8 and 1.2 m, so the left one moves at 0.4 m/s and the right one at 0.6 m/s.
```check
same(Rational(2*1,1+1),1); same((Rational(1,2)*Rational(8,10),Rational(1,2)*Rational(12,10)),(Rational(4,10),Rational(6,10)))
```
:::
::::

:::: exercise A faster cart {#ex-4-2} ★
The cart should drive at 1 m/s, with the same delay of 0.3 s and the same ten orders a second. Which look-ahead distance is the limit, and which would you choose? A new camera halves the delay. What changes?
::: solution
$D=1\cdot(0.3+0.05)=0.35$ m. The limit is $1.92\cdot0.35\approx0.67$ m, and three times $D$ is 1.05 m. With a delay of 0.15 s, $D$ is 0.20 m. The limit drops to 0.38 m, and 0.6 m is a comfortable choice. A shorter delay buys a sharper corner or a higher speed.
```check
rounds(1.9213*0.35,'0.67'); rounds(3*0.35,'1.05'); rounds(1.9213*0.2,'0.38'); rounds(3*0.2,'0.60')
```
:::
::::

:::: exercise The wheel that limits the bend {#ex-4-3} ★★
No wheel can run faster than 1 m/s. How fast may the middle of the cart go on a bend with $\kappa=1$ per metre? What about a turn on the spot, where the middle does not move?
::: solution
The outer wheel runs at $v(1+\kappa w/2)=1.2v$, so $v\le1/1.2\approx0.83$ m/s. On the spot the wheels run in opposite directions at up to 1 m/s on a circle with a radius of 0.2 m. That is at most $1/0.2=5$ radians per second, almost one turn a second. So the speed has to be chosen together with the curvature. Otherwise one wheel falls behind, and the cart leaves its arc.
```check
rounds(1/1.2,'0.83'); same(1/Rational(2,10),5); rounds(5/(2*pi),'0.80')
```
:::
::::

:::: exercise Half a metre to the right {#ex-4-4} ★★
The cart should end up 0.5 m to the right of where it stands and face the same way. Drive an arc to the right through 45° and then an arc to the left through 45°, both with the same radius $\rho$. Find $\rho$. How much room does the cart need ahead?
::: solution
By [Module 2](module_02_EN.html#arc) each arc moves the cart $\rho(1-\cos45°)$ to the side and $\rho\sin45°$ ahead. The second is the mirror image of the first, so the two add up. From $2\rho(1-\cos45°)=0.5$ follows $\rho\approx0.854$ m. The cart needs $2\rho\sin45°\approx1.21$ m ahead. The sideways step that looked so simple takes more than a metre of aisle.
```check
rho_ = Rational(1,2)/(2*(1-cos(pi/4)))
rounds(rho_,'0.854'); rounds(2*rho_*sin(pi/4),'1.21')
```
:::
::::

:::: exercise A target behind the cart {#ex-4-5} ★★★
Somebody has turned the cart round. The target lies exactly 1 m behind it. Which curvature does the formula give, and what does the cart do? What happens if the target is 1 m behind and 1 cm to the left? Repair the method.
::: solution
For $a=-1$ and $b=0$ the curvature is 0. The cart drives straight on, away from the target. With $b=0.01$ it is about 0.02 per metre, a circle with a radius of 50 m. That circle does lead to the target, after almost a full lap of 314 m. The formula is right about the arc and useless as a plan. So check the sign of $a$ first. If the target is not in front, turn on the spot until it is, and only then follow arcs.
```check
k_ = 2*Rational(1,100)/(1+Rational(1,10000)); rounds(k_,'0.02'); rounds(1/k_,'50'); rounds(2*pi/k_,'314')
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can the cart not correct a sideways offset directly?
- [ ] Its motors are too weak.
- [x] Its wheels roll along its heading and not across it.
- [ ] It does not know the offset.
> It has to turn, drive and turn back.

? The speed doubles and the delay stays the same. What should happen to the look-ahead distance?
- [ ] It should halve.
- [ ] It can stay as it is.
- [x] It should double as well.
> The cart drives twice as far on old information, and the limit grows in proportion.

? The cart swings with a look-ahead of 0.3 m. Which change does *not* help?
- [ ] A shorter delay
- [x] More orders per second with the same long delay from camera to wheels, and nothing else
- [ ] A lower speed
> Faster orders save only half a control period. Most of the delay lies between the picture and the wheels.

? The cart comes too close to the bench inside a bend. What is the likely cause?
- [x] It looks so far ahead that it turns in early.
- [ ] Its look-ahead distance is too short for its delay.
- [ ] The formula for the curvature holds only on straight lines.
> A long look-ahead cuts corners. A short one makes the cart swing.
```
