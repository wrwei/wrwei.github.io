---
title: Value-function approximation
part: 3
minutes: 85
needs: Module 5; gradient descent
lead: Replace the table of values with a parameterised function, and see when bootstrapping makes learning go wrong.
goals:
  - Apply semi-gradient TD(0) with linear features
  - Explain why the semi-gradient is not the gradient of a fixed loss, and what TD converges to
  - Work through a two-state example where off-policy TD diverges, and name the deadly triad
---

## Linear features {#linear}

A table needs one entry per state, and most problems have far too many states for that: board positions, images, sensor readings. **Function approximation** replaces the table by a function $\hat v(s,w)$ with a weight vector $w$ much shorter than the number of states. Learning one weight then changes the estimates of many states at once, which is what lets an agent generalise to states it has never seen.

The simplest choice is linear: describe each state by a **feature vector** $x(s)$ and set $\hat v(s,w)=w^{\mathsf T}x(s)$. In **state aggregation**, the states are split into groups and $x(s)$ is the indicator of the group of $s$, so each weight is the value shared by one group.

To learn $w$, follow the gradient of the squared error, as in [Maths for AI and LLMs, Module 5](../ai-maths/module_05_EN.html#gradient), with a target in place of the unknown true value. **Gradient Monte Carlo** uses the return: $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$. **Semi-gradient TD(0)** uses the TD target:
$$
w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w),\qquad\delta_t=r_{t+1}+\gamma\hat v(s_{t+1},w)-\hat v(s_t,w),
$$
and for linear features $\nabla\hat v(s,w)=x(s)$.

It is called a semi-gradient because the target $r_{t+1}+\gamma\hat v(s_{t+1},w)$ also depends on $w$, and the update ignores that dependence: it treats the target as fixed. Nor is its average the gradient of any other loss $L$. If it were, the effect of $w_j$ on the update of $w_i$ would equal the effect of $w_i$ on the update of $w_j$, since both would be $\partial^2L/\partial w_i\partial w_j$. But with one weight per state, for example, the update of a state depends on the weight of the state that follows it, and not the reverse. Gradient Monte Carlo is a true gradient method, and with a small enough step size it approaches the best fit the features allow, weighted by how often each state is visited. Semi-gradient TD with linear features, learning from the policy it follows, also converges, with step sizes that shrink as in [Module 6](module_06_EN.html#updates), but to a different point: the **TD fixed point**, where the expected update $\mathbb E[\delta_t\,x(s_t)]$ is zero (Tsitsiklis and Van Roy 1997). For discounted tasks, the mean squared error there is at most $1/(1-\gamma)$ times the best possible. TD usually learns faster; Monte Carlo usually ends closer.

::: example One semi-gradient update
Features $x(s)=(1,2)$ and $x(s')=(0,1)$, weights $w=(0.5,0)$, reward $r=1$, $\gamma=0.9$ and $\alpha=0.1$. Then $\hat v(s)=0.5$ and $\hat v(s')=0$, so $\delta=1+0-0.5=0.5$ and $w$ becomes $(0.5,0)+0.1\times0.5\times(1,2)=(0.55,0.1)$.
```check
w = Matrix([Rational(1, 2), 0])
xs, xn = Matrix([1, 2]), Matrix([0, 1])
delta = 1 + Rational(9, 10)*(w.T*xn)[0] - (w.T*xs)[0]
same(delta, Rational(1, 2))
same(w + Rational(1, 10)*delta*xs, Matrix([Rational(55, 100), Rational(1, 10)]))
```
:::

::: compute A random walk over 100 states
A walk starts in the middle of 100 states and jumps 1 to 10 states left or right, each with equal probability, until it leaves the row: leaving on the left earns −1 and on the right +1, with $\gamma=1$. The true values come from solving the Bellman equation as a linear system. Ten groups of ten states share one weight each. Train gradient Monte Carlo and semi-gradient TD(0) for 5,000 episodes and compare each group's learned value with the average true value of its states.
```python
import random
import numpy as np

N, JUMP, GROUPS = 100, 10, 10
JUMPS = [d for d in range(-JUMP, JUMP + 1) if d != 0]

# exact values: v(s) is the average over the 20 jumps of the reward on leaving, or v(next)
A, b = np.eye(N), np.zeros(N)
for s in range(N):
    for d in JUMPS:
        n = s + d
        if n < 0:
            b[s] -= 1 / len(JUMPS)
        elif n >= N:
            b[s] += 1 / len(JUMPS)
        else:
            A[s, n] -= 1 / len(JUMPS)
true = np.linalg.solve(A, b)


def episode(rng):
    s, steps = N // 2, []
    while True:
        n = s + rng.choice(JUMPS)
        if n < 0 or n >= N:
            steps.append((s, -1.0 if n < 0 else 1.0, None))
            return steps
        steps.append((s, 0.0, n))
        s = n


def group(s):
    return s // (N // GROUPS)


def learn(method, alpha, episodes, rng):
    w = [0.0] * GROUPS
    for _ in range(episodes):
        steps = episode(rng)
        G = steps[-1][1]                     # with gamma = 1 the return is the final reward
        for s, r, n in steps:
            if method == "TD":
                target = r + (w[group(n)] if n is not None else 0.0)
            else:
                target = G
            w[group(s)] += alpha * (target - w[group(s)])
    return w


rng = random.Random(9)
mc = learn("MC", 0.002, 5000, rng)
td = learn("TD", 0.01, 5000, rng)
print("states    true    MC      TD")
for g in range(GROUPS):
    lo = g * N // GROUPS
    print(f"{lo:2d}-{lo + 9:2d}  {true[lo:lo + 10].mean():6.2f}  {mc[g]:6.2f}  {td[g]:6.2f}")
for name, w in (("MC", mc), ("TD", td)):
    error = np.sqrt(np.mean([(w[group(s)] - true[s]) ** 2 for s in range(N)]))
    print(f"{name}: root-mean-square error over the 100 states {error:.3f}")
```
```output
states    true    MC      TD
 0- 9   -0.84   -0.82   -0.75
10-19   -0.66   -0.58   -0.56
20-29   -0.47   -0.48   -0.40
30-39   -0.28   -0.37   -0.26
40-49   -0.09   -0.03   -0.13
50-59    0.09    0.20    0.01
60-69    0.28    0.29    0.13
70-79    0.47    0.42    0.31
80-89    0.66    0.62    0.47
90-99    0.84    0.81    0.69
MC: root-mean-square error over the 100 states 0.080
TD: root-mean-square error over the 100 states 0.130
```
:::

Gradient Monte Carlo ends close to the group averages. Semi-gradient TD's values are flatter, too small in size at both ends, and its error is larger: its targets are built from the same coarse group values, so the coarseness feeds back into what it learns.

## When TD diverges {#divergence}

Semi-gradient TD is safe on-policy with linear features, but it can fail. Take two states whose features are the numbers 1 and 2, so that with one weight their estimates are $w$ and $2w$. The first state always moves to the second with reward 0, and both true values are 0. Suppose the updates come only from that transition. This can happen off-policy: if, in the second state, the behaviour policy takes only actions that the target policy never would, those steps have importance ratio 0 ([Module 4](module_04_EN.html#off-policy)) and change nothing. The TD error is $0+\gamma\cdot2w-w=(2\gamma-1)w$, and the update is
$$
w\leftarrow w+\alpha(2\gamma-1)w=\big(1+\alpha(2\gamma-1)\big)\,w .
$$
When $\gamma>1/2$ the factor exceeds 1 and, from any nonzero start, $w$ grows without bound, however small $\alpha$ is. Raising $w$ to reduce the error at the first state raises the target even more, because the second state shares the same weight with twice the feature.

The cause is the combination known as the **deadly triad**: function approximation, bootstrapping and off-policy updates. With linear features, any two are safe; all three together can diverge. Tables avoid the first, Monte Carlo avoids the second, and on-policy sampling avoids the third, by updating each state as often as the policy visits it (Exercise 7.3).

::: example How fast it grows
With $\alpha=0.1$ and $\gamma=0.9$, each update multiplies $w$ by $1+0.1\times0.8=1.08$. After 100 updates, $w$ is about 2,200 times its starting value.
```check
factor = 1 + Rational(1, 10)*(2*Rational(9, 10) - 1)
same(factor, Rational(108, 100))
rounds(factor**100, "2199.8")
```
:::

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 5](../ai-maths/module_05_EN.html#gradient) covers the gradient descent behind these updates. The next module replaces the linear function with a neural network, where the same triad explains why deep Q-networks need extra machinery to stay stable.

## Exercises {#exercises}

:::: exercise A semi-gradient update {#ex-7-1} ★
Features $x(s)=(1,0,1)$ and $x(s')=(0,1,1)$, weights $w=(0.2,0.4,0.1)$, reward $r=0$, $\gamma=1$ and $\alpha=0.5$. Apply one semi-gradient TD(0) update.
::: solution
$\hat v(s)=0.2+0.1=0.3$ and $\hat v(s')=0.4+0.1=0.5$, so $\delta=0+0.5-0.3=0.2$. The update adds $0.5\times0.2\times(1,0,1)=(0.1,0,0.1)$, giving $w=(0.3,0.4,0.2)$. Only the weights of features present in $s$ change.
```check
w = Matrix([Rational(1, 5), Rational(2, 5), Rational(1, 10)])
xs, xn = Matrix([1, 0, 1]), Matrix([0, 1, 1])
delta = 0 + (w.T*xn)[0] - (w.T*xs)[0]
same(delta, Rational(1, 5))
same(w + Rational(1, 2)*delta*xs, Matrix([Rational(3, 10), Rational(2, 5), Rational(1, 5)]))
```
:::
::::

:::: exercise The growth factor {#ex-7-2} ★★
In the two-state example, find the factor by which each update multiplies $w$ when $\alpha=0.5$ and $\gamma=0.6$. For which $\gamma$ does $w$ shrink instead?
::: solution
$1+0.5\times(1.2-1)=1.1$, so $w$ grows by 10% per update. The factor is below 1 exactly when $2\gamma-1<0$, that is $\gamma<1/2$.
```check
same(1 + Rational(1, 2)*(2*Rational(3, 5) - 1), Rational(11, 10))
g = symbols('g', positive=True)
same(solve(Eq(2*g - 1, 0), g), [Rational(1, 2)])
```
:::
::::

:::: exercise On-policy updates restore stability {#ex-7-3} ★★★
Complete the example: the second state now ends the episode with reward 0, and every episode visits both states once, so each episode makes one update from each. Show that over an episode $w$ is multiplied by about $1+\alpha(2\gamma-5)$ for small $\alpha$, which is below 1 for every $\gamma\le1$.
::: solution
From the first state the update adds $\alpha(2\gamma-1)w\times1$, as before. From the second, the TD error is $0+0-2w$ and the gradient is 2, so the update adds $\alpha(-2w)\times2=-4\alpha w$. Together, to first order in $\alpha$, $w$ changes by $\alpha(2\gamma-1-4)w=\alpha(2\gamma-5)w$. Since $2\gamma-5\le-3$, the factor is below 1 and $w$ shrinks towards the true value 0. The second state's own updates pull the shared weight down harder than the first state's push it up.
```check
g, alpha, w = symbols('g alpha w')
change = alpha*(2*g - 1)*w*1 + alpha*(0 + 0 - 2*w)*2
same(simplify(change - alpha*(2*g - 5)*w), 0)
holds(1 + Rational(1, 10)*(2*1 - 5) < 1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why is semi-gradient TD called a semi-gradient method?
- [x] Its target depends on the weights, but the update treats the target as fixed
- [ ] It updates only half of the weights at each step
- [ ] It uses half of the return
> Differentiating the target too would give a different update.

? Which three ingredients together make up the deadly triad?
- [ ] Exploration, discounting and large step sizes
- [x] Function approximation, bootstrapping and off-policy updates
- [ ] Tables, Monte Carlo and on-policy updates
> With linear features, any two are safe; all three together can make the weights diverge.

? With state aggregation, which method ends closer to the true values in the random walk?
- [x] Gradient Monte Carlo
- [ ] Semi-gradient TD(0)
- [ ] Both end at the same values
> Monte Carlo targets are real returns; TD's targets are built from the same coarse estimates.
```
