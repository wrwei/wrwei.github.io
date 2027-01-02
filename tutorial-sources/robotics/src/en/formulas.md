---
title: Cart sheet and formulas
lead: The numbers of the cart, and the formulas with their conditions. Check the frame and the unit before you use one.
---

## The cart {#cart}

| Quantity | Value used in the course |
| --- | --- |
| Distance between the wheels | 0.40 m |
| Wheel diameter and encoder | 0.10 m, 400 ticks per turn, 0.785 mm per tick |
| Upper arm and forearm | 0.4 m and 0.3 m |
| Shoulder | 0.25 m above the bench top |
| Disc used for planning | Radius 0.3 m, the room the cart needs to turn round |
| Real outline | 0.38 m long and 0.46 m wide |
| Steering | Ten orders a second, 0.3 s from picture to wheels |
| Front sensor | Sees 1.2 m far, ten times a second |
| Braking | 0.5 m/s less every second |

| ID | Requirement |
| --- | --- |
| W1 | Water flows only while the nozzle is within 5 cm of the middle of a pot. |
| W2 | The cart stops at least 20 cm before anything that stands in its way. |
| W3 | If nothing blocks the way and the camera works, all three pots get water within 60 s. |

## Places {#places}

A point $a$ ahead and $b$ to the left of the pose $(x,y,\theta)$ is at

$$
\bigl(x+a\cos\theta-b\sin\theta,\;\;y+a\sin\theta+b\cos\theta\bigr).
$$

The inverse pose is $\bigl(-x\cos\theta-y\sin\theta,\;x\sin\theta-y\cos\theta,\;-\theta\bigr)$. The shortest turn from heading $\theta$ to heading $\theta'$ is the remainder of $\theta'-\theta+180°$ on division by 360°, less 180°. [See them at work](module_01_EN.html#compose).

## Wheels {#wheels}

Wheels $w$ apart that roll $l$ and $r$ without slipping turn the cart by $\varphi=(r-l)/w$ and move its middle by $d=(l+r)/2$. With $\rho=d/\varphi$ the movement is $\bigl(\rho\sin\varphi,\;\rho(1-\cos\varphi),\;\varphi\bigr)$, or $(d,0,0)$ if $\varphi=0$. If one wheel is larger by the fraction $e$, the sideways error after a distance $L$ is about $eL^2/(2w)$ while the heading error is small. [Compare the errors](module_02_EN.html#drift).

## Arm {#arm}

With links $L_1$ and $L_2$ and a target at distance $r$ from the shoulder

$$
\cos\beta=\frac{r^2-L_1^2-L_2^2}{2L_1L_2}.
$$

There are two answers $\pm\beta$ if $|L_1-L_2|<r<L_1+L_2$, one at either limit and none outside. Moving the hand towards the shoulder at the speed $v$ takes an elbow speed of $rv/(L_1L_2|\sin\beta|)$ in radians per second. [Stay away from full stretch](module_03_EN.html#singular).

## Steering {#steering}

The arc from the cart to a target $a$ ahead and $b$ to the left has the curvature $\kappa=2b/(a^2+b^2)$. At a steady speed $v$ the wheels run at $v(1\mp\kappa w/2)$, with minus for the left one and plus for the right. If the cart acts on information that is $D$ metres old, pure pursuit on a straight line settles only for a look-ahead distance $\ell>1.92D$. Three times $D$ is a working value. [Assumptions](module_04_EN.html#swing).

## Belief {#belief}

Multiply the belief in each place by the probability of the report there and divide by the sum. In a prediction, each place passes its belief on to the places that the movement can reach. [Follow five looks](module_05_EN.html#cycle).

## Maps {#maps}

A disc of radius $r$ fits where its centre is at least $r$ from every obstacle. For a path along straight steps of length $s$ between checked centres, demand $\sqrt{r^2+s^2/4}$ at the centres. Cells no wider than a free strip cannot miss it, if you measure the strip after growing the obstacles by the margin in use. A rectangle of length $p$ and width $q$ at an angle $\alpha$ to a gap takes up $p\sin\alpha+q\cos\alpha$. [Try the gaps](module_06_EN.html#resolution).

## Evidence {#evidence}

With the reaction time $t$ and the braking rate $c$ the stopping distance from the speed $v$ is $vt+v^2/(2c)$. After $n$ independent runs without a failure, failure rates up to $1-0.05^{1/n}\approx3/n$ still fit, at a confidence of 95%. [Count the nights](module_07_EN.html#runs).
