---
title: Which of the two benches is this?
part: 3
minutes: 80
needs: "[Bayes’ rule for one report](../probabilistic-reasoning/module_01_EN.html#update), odometry from Module 2"
lead: The cart wakes up in the aisle and finds a tag with a number. Two benches carry that number. One look cannot tell them apart. Four metres of driving can.
goals:
  - Predict where the cart may be and correct the prediction with a sensor
  - Track a full pose with a few hundred guesses
  - Notice when a confident estimate is wrong, and recover
---

## Believe several places at once {#belief}

The battery was flat, and somebody has changed it. The cart knows the map of the aisle and has no idea where it stands. Its camera finds a tag. The club once printed the same sheet twice, so that number hangs at 3 m and at 7 m.

Do not choose yet. Divide the aisle of 10 m into 20 cells of half a metre, and give each cell a probability. At first all have 5%. Together they are the **belief** of the cart.

The camera is not perfect. In a cell with a tag it reports one in 9 of 10 looks. In a cell without a tag it still reports one in 1 of 10 looks, perhaps because of a seed packet. After a report, multiply each cell by the probability of that report, then divide by the sum. That is [Bayes’ rule](../probabilistic-reasoning/module_01_EN.html#update), applied to 20 places at once. For the report “no tag” the factors change places, 0.1 for a cell with a tag and 0.9 for the others.

::: example One look
Two cells get the factor 0.9 and eighteen the factor 0.1. The 5% is the same everywhere and cancels. Each cell with a tag ends at $0.9/(2\cdot0.9+18\cdot0.1)=25\%$, and each of the others at 2.8%. Half of the belief lies on the two cells with that tag, and it is split evenly between them.
```check
same(Rational(9,10)/(2*Rational(9,10)+18*Rational(1,10)),Rational(1,4))
rounds(100*Rational(1,10)/Rational(36,10),'2.8')
```
:::

No camera can do better than 50% for each of the two, because the tags are the same. Something else has to separate them.

## Predict, then correct {#cycle}

The cart drives 1 m to the east and looks again. How should the belief change while it drives? Each cell passes its probability on to the cell 1 m farther. The wheels may slip a little, so let 80% arrive there and 10% in each of the two neighbours. This step is the **prediction**. It spreads the belief out. The next look is the **correction**, which sharpens it again.

The cart looks five times, a metre apart. It sees a tag, then nothing three times, then a tag. Where is it at the end, and what has become of the other place?

::: compute Five looks and four metres
```python
CELLS = 20                                      # half a metre each
TAGS = {6, 14}                                  # at 3.0 m and 7.0 m

def normalise(belief):
    total = sum(belief)
    return [p/total for p in belief]

def predict(belief, cells):
    moved = [0]*CELLS
    for i, p in enumerate(belief):
        for step, chance in ((cells - 1, 0.1), (cells, 0.8), (cells + 1, 0.1)):
            if i + step < CELLS:                # it would have noticed the wall
                moved[i + step] += p*chance
    return normalise(moved)

def correct(belief, tag_seen):
    report = [0.9 if i in TAGS else 0.1 for i in range(CELLS)]
    return normalise([p*(r if tag_seen else 1 - r) for p, r in zip(belief, report)])

belief = [1/CELLS]*CELLS
for look, tag_seen in enumerate([True, False, False, False, True]):
    if look:
        belief = predict(belief, 2)
    belief = correct(belief, tag_seen)
    best = sorted(range(CELLS), key=lambda i: -belief[i])[:3]
    places = "   ".join(f"{i/2:3.1f} m {belief[i]:4.0%}" for i in best)
    print(f"look {look + 1}, {'tag' if tag_seen else 'no tag':6}  {places}")
```
```output
look 1, tag     3.0 m  25%   7.0 m  25%   0.0 m   3%
look 2, no tag  4.0 m  23%   8.0 m  23%   3.5 m   6%
look 3, no tag  5.0 m  22%   9.0 m  22%   5.5 m   8%
look 4, no tag  6.0 m  30%   6.5 m  14%   5.5 m  13%
look 5, tag     7.0 m  80%   7.5 m   5%   6.5 m   5%
```
:::

For three looks the two places travel along side by side. Then the one in front runs into the wall. If the cart had started at 7 m, it would now be at 11, and the aisle ends at 10. The cart would have noticed the wall, so the script drops that place. What is left is 7 m with 80%. The tags never told the benches apart. The movement between the looks did.

This loop of prediction and correction is a **Bayes filter**. [Probabilistic Reasoning, Module 6](../probabilistic-reasoning/module_06_EN.html#recursion) uses it for a gate with two states, and [the Kalman filter](../control/module_10_EN.html#bayes) is the version for a bell-shaped belief. A bell has one peak, so it could not have kept two benches in mind.

::: widget name=aisle-belief
Step through the looks and watch the two peaks. Then let the tags carry different numbers. A false report now shows either number, 5% each. How sure is the cart after its first look? Go back to equal numbers and to the last step. Compare no slip with the most. (You should find 49% instead of 25% after the first look, and 92.5% against 70.8% at the end.)
:::

## Five hundred guesses {#particles}

On the greenhouse floor the pose has three numbers. Cells of 10 cm and 5° for an area of 10 m by 6 m make $100\cdot60\cdot72=432{,}000$ of them, and almost all would have a probability close to zero.

```check
same(100*60*72,432000)
```

So keep only places that are worth a thought. Take 500 complete poses, each a guess, called **particles**. They go through the same loop.

1. **Predict.** Move every guess by what the wheels report, and add a small random wheel error to each.
2. **Weigh.** Ask how well each guess explains what the sensors measure. Every measured distance gives the guess a factor between 0 and 1. A perfect fit gets 1, a mismatch of 5 cm gets 0.61, 10 cm gets 0.14 and 15 cm only 0.01. Multiply the factors, and the product is the weight. This assumes that [the errors have nothing to do with each other](../probabilistic-reasoning/module_02_EN.html#factor).
3. **Draw.** Draw 500 new guesses from the old ones in proportion to their weights. If three guesses have the weights 0.6, 0.3 and 0.1, ten draws give about six copies of the first, three of the second and one of the third. Good guesses come up several times, poor ones disappear.

The factors come from the bell curve $e^{-m^2/(2\cdot0.05^2)}$ for a mismatch of $m$ metres, because the sensor in the next script has a typical error of 5 cm.

```check
for m_, f_ in ((0.05,'0.61'),(0.10,'0.14'),(0.15,'0.01')): rounds(exp(-m_**2/(2*0.05**2)),f_)
```

This is a [**particle filter**](https://doi.org/10.1049/ip-f-2.1993.0015), and it [came to robots in 1999](https://doi.org/10.1109/ROBOT.1999.772544) under the name Monte Carlo localisation. Nav2 [uses a version of it](https://github.com/ros-navigation/navigation2/tree/main/nav2_amcl) to find a robot on a map.

Drive the square from Module 2 again, anticlockwise, and count $x$ and $y$ from its start. This time the axle is right and the right wheel is 1% too large, so the wheels alone will be off by more than a metre after one lap. Now a post stands outside each corner. After every step a new sensor measures the distance to each post, and the cart knows which post is which. How far off will it be at the end of each side?

::: compute The square again, with four posts
```python
import random
from math import cos, sin, pi, dist, exp

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def arc(left, right):                           # from Module 2
    distance, turn = (left + right)/2, (right - left)/0.4
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

POSTS = [(-1, -1), (5, -1), (5, 5), (-1, 5)]
ERROR = 0.05                                    # metres, for each measured distance
LAP = ([(0.5, 0.5)]*8 + [(-pi/20, pi/20)]*2)*4  # the 4 m square, as wheel distances

def drive(laps, carried_at=None, rescue=0):
    truth = wheels_only = (0, 0, 0)
    guesses = [truth]*500
    for step, (left, right) in enumerate(LAP*laps, 1):
        truth = compose(truth, arc(left, 1.01*right))
        wheels_only = compose(wheels_only, arc(left, right))
        if step == carried_at:
            truth = (truth[0], truth[1] - 2, truth[2])
        # Predict. Every guess moves with random wheel errors of its own.
        guesses = [compose(g, arc(random.gauss(left, 0.02*abs(left)),
                                  random.gauss(right, 0.02*abs(right)))) for g in guesses]
        # Weigh. How well does each guess explain the four distances?
        seen = [random.gauss(dist(truth[:2], post), ERROR) for post in POSTS]
        fits = [-sum((dist(g[:2], post) - d)**2 for post, d in zip(POSTS, seen))
                /(2*ERROR**2) for g in guesses]
        best = max(fits)
        weights = [exp(fit - best) for fit in fits]     # the best guess gets the weight 1
        average = exp(best)*sum(weights)/len(weights)   # the mean of the weights before that
        # Draw 500 new guesses. Heavy ones come up often, light ones hardly ever.
        guesses = random.choices(guesses, weights, k=len(guesses))
        middle = [sum(g[i] for g in guesses)/len(guesses) for i in (0, 1)]
        # Hand one row of results to the loop that called drive, then go on from here.
        yield step, dist(truth[:2], wheels_only[:2]), dist(truth[:2], middle), average
        if average < 1e-6:                      # nothing fits, so try new places
            for i in range(rescue):
                guesses[i] = (random.uniform(-1, 5), random.uniform(-1, 5), random.uniform(-pi, pi))

random.seed(1)
print("       wheels only   with guesses")
for step, wheels, guessed, _ in drive(1):
    if step % 10 == 0:
        print(f"side {step//10} {wheels:9.2f} m {guessed:11.2f} m")
```
```output
       wheels only   with guesses
side 1      0.20 m        0.02 m
side 2      0.64 m        0.02 m
side 3      1.02 m        0.02 m
side 4      1.16 m        0.01 m
```
The wheels alone are 1.16 m off after the lap. With four distances per step the error stays at a few centimetres, although nobody has told the program about the larger wheel. (The script measures every guess against the best one. Otherwise the computer would round all the weights to zero as soon as nothing fits well.)

Now somebody lifts the cart at step 20, near the third corner, and sets it down 2 m farther south. The wheels notice nothing. Will the guesses find it again?

```python
for rescue in (0, 250):
    random.seed(1)
    print(f"{rescue} new guesses after an alarm")
    for step, _, error, average in drive(2, carried_at=20, rescue=rescue):
        if step in (19, 20, 21, 22, 30, 80):
            print(f"  step {step}  error {error:.2f} m  average weight {average:.0e}")
```
```output
0 new guesses after an alarm
  step 19  error 0.01 m  average weight 1e-01
  step 20  error 1.98 m  average weight 0e+00
  step 21  error 1.94 m  average weight 0e+00
  step 22  error 1.87 m  average weight 0e+00
  step 30  error 0.93 m  average weight 3e-163
  step 80  error 1.07 m  average weight 2e-168
250 new guesses after an alarm
  step 19  error 0.01 m  average weight 1e-01
  step 20  error 1.98 m  average weight 0e+00
  step 21  error 0.09 m  average weight 2e-05
  step 22  error 0.64 m  average weight 1e-71
  step 30  error 0.01 m  average weight 1e-01
  step 80  error 0.02 m  average weight 2e-01
```
:::

## Certain, and wrong {#kidnapped}

In the first run the cart is still lost a whole lap later. All 500 guesses were packed tightly around the old place, and no guess was anywhere near the new one. Drawing from them can only repeat them. They stay close together, never more than 7 cm from their middle, so the program looks sure of itself. It is almost two metres off. Later the error goes up and down, because the cart and the guesses drive round two different squares.

The average weight gives it away. Over 20 ordinary runs it never fell below $10^{-5}$. In the step after the move it is so small that the computer rounds it to zero. Nothing the cart believes explains what it sees. The second run uses that as an alarm. When the average falls below $10^{-6}$, it replaces half of the guesses with random poses between the posts. One step later the error is only 9 cm. But the guess that fitted best points the wrong way, and after another step the error is 64 cm again. The alarm goes off once more and new guesses follow. By step 30 one of them has found both the right place and the right heading.

It is not always so quick. Over 20 runs with other random numbers the cart typically needed 14 steps, and 55 in the worst case. Without new guesses 19 of the 20 were still lost at the end.

```check
import random, math
wide_ = []
def filt_(seed_, laps_=2, carried_=None, rescue_=0, n_=500):
    random.seed(seed_); g_=random.gauss; posts_=[(-1,-1),(5,-1),(5,5),(-1,5)]
    def on_(p_, l_, r_):
        d_, t_ = (l_+r_)/2, (r_-l_)/0.4
        a_, b_ = (d_,0) if abs(t_)<1e-12 else (d_/t_*math.sin(t_), d_/t_*(1-math.cos(t_)))
        c_, s_ = math.cos(p_[2]), math.sin(p_[2])
        return p_[0]+a_*c_-b_*s_, p_[1]+a_*s_+b_*c_, p_[2]+t_
    true_, all_, out_ = (0,0,0), [(0,0,0)]*n_, []; wide_.clear()
    for k_, (l_, r_) in enumerate(([(0.5,0.5)]*8+[(-math.pi/20,math.pi/20)]*2)*4*laps_, 1):
        true_ = on_(true_, l_, 1.01*r_)
        if k_==carried_: true_ = (true_[0], true_[1]-2, true_[2])
        all_ = [on_(p_, g_(l_,0.02*abs(l_)), g_(r_,0.02*abs(r_))) for p_ in all_]
        z_ = [g_(math.dist(true_[:2],q_),0.05) for q_ in posts_]
        f_ = [-sum((math.dist(p_[:2],q_)-d_)**2 for q_, d_ in zip(posts_,z_))/0.005 for p_ in all_]
        w_ = [math.exp(v_-max(f_)) for v_ in f_]; m_ = math.exp(max(f_))*sum(w_)/n_
        all_ = random.choices(all_, w_, k=n_)
        mid_ = sum(p_[0] for p_ in all_)/n_, sum(p_[1] for p_ in all_)/n_
        out_.append((math.dist(true_[:2],mid_), m_))
        wide_.append(max(math.dist(p_[:2],mid_) for p_ in all_))
        if m_<1e-6:
            for i_ in range(rescue_): all_[i_] = (random.uniform(-1,5),random.uniform(-1,5),random.uniform(-math.pi,math.pi))
    return out_
holds(min(m_ for s_ in range(1,21) for _, m_ in filt_(s_)) > 1e-5)
same(sum(filt_(s_,2,20)[-1][0]>0.25 for s_ in range(1,21)), 19)
back_ = []
for s_ in range(1,21):
    e_ = [v_ for v_, _ in filt_(s_,2,20,250)]
    back_.append(next(k_-20 for k_ in range(20,81) if max(e_[k_-1:])<0.25))
same((sorted(back_)[9]+sorted(back_)[10])/2, 14); same(max(back_), 55)
filt_(1,2,20); holds(0.06<max(wide_[19:])<0.07)
```

Carrying a robot to another place is known as the **kidnapped robot problem**. A [well-tested remedy](https://doi.org/10.1016/S0004-3702(01)00069-8) draws some of the guesses from what the sensors say, whatever the robot believed before. The common idea is to keep guesses in places where the robot does not expect to be.

Meanwhile the cart should not pour water. So ask one question about every estimate. Does it explain what the sensors say right now?

## Exercises {#exercises}

:::: exercise A better camera {#ex-5-1} ★
The new camera reports a tag in 99 of 100 looks where there is one and in 1 of 100 where there is none. How sure is the cart after its first look? Where is the limit, however good the camera gets?
::: solution
Each of the two cells has $0.99/(2\cdot0.99+18\cdot0.01)\approx45.8\%$. The limit is 50%. Two places that look the same share the belief equally, and only something that differs between them can separate them.
```check
rounds(100*Rational(99,100)/(2*Rational(99,100)+18*Rational(1,100)),'45.8')
```
:::
::::

:::: exercise One long drive {#ex-5-2} ★★
The cart sees a tag, drives exactly 4 m without slipping and without looking, and sees a tag again. Find the probability that it is now at 7 m. Use the camera of the lesson.
::: solution
After the first look the cells at 3 m and 7 m have 25% each and the others 1/36 each. After driving eight cells only the twelve cells from 4 m to 9.5 m can be occupied. The one at 7 m holds 1/4, the other eleven hold 1/36 each. The second look multiplies the first by 0.9 and the others by 0.1. So the probability is $\frac{0.9/4}{0.9/4+1.1/36}=\frac{81}{92}\approx88\%$. It is higher than in the script, because here the wheels do not slip.
```check
p_ = Rational(9,10)/4/(Rational(9,10)/4+Rational(11,10)/36)
same(p_,Rational(81,92)); rounds(100*p_,'88')
```
:::
::::

:::: exercise The mean of two places {#ex-5-3} ★★
Half of the guesses lie at 3 m and half at 7 m. What does the script report as the estimate? What would you report instead?
::: solution
The mean is 5 m, a place where no guess lies at all. Report the largest group and its share, or say that there are two groups. A planner can then drive in a way that tells them apart, and the arm stays folded. The mean is a good summary only when the belief has a single peak.
```check
same((3+7)/Integer(2),5)
```
:::
::::

:::: exercise Two posts on one side {#ex-5-4} ★★
Only the posts at (−1, −1) and (5, −1) are left. The cart is at (2, 1). Find another place with the same two distances. What could tell the program which of them is right?
::: solution
Both distances are $\sqrt{3^2+2^2}\approx3.61$ m. The mirror image across the line through the posts has the same ones. That is the point (2, −3). The particles may split into two groups. A third post that is not on the same line separates them, and so does the map if a wall stands at the mirrored place. A bend does it too. If the cart turns left, its mirror image would have to turn right, and the wheels report only one of the two. [Two sensors and one source](../multivariable-analysis/module_08_EN.html#model) lead to the same mirror.
```check
same((sqrt(9+4),sqrt(9+4)),(sqrt((2+1)**2+(-3+1)**2),sqrt((2-5)**2+(-3+1)**2)))
rounds(sqrt(13),'3.61')
```
:::
::::

:::: exercise How many guesses? {#ex-5-5} ★★★
Run two laps with 20 guesses and with 500, each with ten different seeds, and note the largest error of each run. Then lift the cart at step 20, renew half of the guesses after an alarm, and try 20 seeds. Explain why 20 guesses are almost enough in the first case and not in the second.
::: solution
Replace 500 by a parameter. On undisturbed laps the largest error is between 6 and 11 cm with 20 guesses and between 5 and 8 cm with 500. All guesses lie in a small cloud around the cart, and even a few cover it. After an alarm they have to cover the whole floor. Its area is 36 m², and a guess is useful only within about 15 cm. That is a circle of 0.07 m², so about one random place in 500 is near enough, and the heading has to fit as well. With 20 guesses 14 of 20 runs were still lost at the end, with 500 none.
```check
rounds(pi*0.15**2,'0.07'); rounds(36/(pi*0.15**2),'509')
worst_ = {n_: [max(e_ for e_, _ in filt_(s_,n_=n_)) for s_ in range(1,11)] for n_ in (20,500)}
holds(0.06<min(worst_[20])<max(worst_[20])<0.11 and 0.05<min(worst_[500])<max(worst_[500])<0.08)
same([sum(filt_(s_,2,20,n_//2,n_)[-1][0]>0.25 for s_ in range(1,21)) for n_ in (20,500)],[14,0])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does driving without looking do to the belief?
- [ ] It leaves it unchanged.
- [x] It shifts it and spreads it out.
- [ ] It makes it sharper.
> Every metre adds uncertainty from the wheels. Only a measurement takes some away.

? Two benches carry the same tag. What separates them?
- [ ] A camera with fewer mistakes
- [ ] A second look from the same place
- [x] The movement between two looks, together with the map
> The same look from the same place treats both alike. Looks from other places do not.

? All 500 guesses lie within 5 cm of each other. What follows?
- [ ] The estimate is right to about 5 cm.
- [x] The guesses agree. Whether they are right depends on how well they explain the measurements.
- [ ] More guesses are needed.
> A cloud can be tight and in the wrong place. Watch the average weight.

? Why does the filter give each guess its own random wheel error?
- [x] So that some guesses follow the true movement, which the program does not know exactly
- [ ] To make the calculation faster
- [ ] To correct the larger wheel
> Without it all copies of a guess would stay together, and none could follow an error of the wheels.
```
