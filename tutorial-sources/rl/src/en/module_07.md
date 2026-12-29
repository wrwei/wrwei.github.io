---
title: Value-function approximation
part: 3
minutes: 85
needs: Module 5; gradient descent
lead: Replace the table of values with a parameterised function, and see when bootstrapping makes learning go wrong.
goals:
  - Apply semi-gradient TD(0) with linear features
  - Explain why the mean TD update need not be a gradient, and identify its fixed point
  - Work through a two-state example where off-policy TD diverges, and name the deadly triad
---

## Linear features {#linear}

A table needs one entry per state, and most problems have far too many states for that: board positions, images, sensor readings. **Function approximation** replaces the table by a function $\hat v(s,w)$ with a weight vector $w$ much shorter than the number of states. Learning one weight then changes the estimates of many states at once, which is what lets an agent generalise to states it has never seen.

The simplest choice is linear: describe each state by a **feature vector** $x(s)$ and set $\hat v(s,w)=w^{\mathsf T}x(s)$. In **state aggregation**, the states are split into groups and $x(s)$ is the indicator of the group of $s$, so each weight is the value shared by one group.

To fit a target $y$, take a step down the gradient of $\tfrac12(y-\hat v(s_t,w))^2$ with $y$ held fixed, as in [Maths for AI and LLMs, Module 5](../ai-maths/module_05_EN.html#gradient). **Gradient Monte Carlo** uses the sampled return, giving $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$. **Semi-gradient TD(0)** uses the TD target.
$$
w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w),\qquad\delta_t=r_{t+1}+\gamma\hat v(s_{t+1},w)-\hat v(s_t,w),
$$
and for linear features $\nabla\hat v(s,w)=x(s)$.

It is called a semi-gradient because the target $r_{t+1}+\gamma\hat v(s_{t+1},w)$ can also depend on $w$, and the update ignores that dependence. For a terminal successor set the continuation value to zero.

::: example Can the average update be a gradient?
Take a chain from state 1 to state 2 to termination, with zero rewards, separate values $w_1,w_2$ and $\gamma=0.9$. Give each transition half the weight. At fixed weights the mean TD direction is $F=((0.9w_2-w_1)/2,-w_2/2)$. Its cross derivatives are $\partial F_1/\partial w_2=0.45$ and $\partial F_2/\partial w_1=0$. A gradient field would have equal mixed derivatives, so there is no such loss in this example.
```check
w1,w2 = symbols('w1 w2')
f1,f2 = (Rational(9,10)*w2-w1)/2, -w2/2
same(f1.diff(w2),Rational(45,100))
same(f2.diff(w1),0)
```
:::

For a fixed policy, gradient Monte Carlo aims at the least-squares fit to $v_\pi$, weighting each state by its frequency of visits. Semi-gradient TD seeks the **TD fixed point**, where $\mathbb E[\delta_t\,x(s_t)]=0$. They can coincide, for example when the linear features represent $v_\pi$ exactly.

One setting for the [linear TD convergence result of Tsitsiklis and Van Roy](https://www.mit.edu/~jnt/Papers/J063-97-bvr-td.pdf) is a finite, irreducible, aperiodic chain under the policy being evaluated, with bounded rewards, linearly independent feature columns and $0\le\gamma<1$. Use one predetermined, nonincreasing sequence of positive step sizes for all weights satisfying the [two sum conditions](module_06_EN.html#updates). TD(0) then converges to the fixed point. In the stationary distribution the mean squared value error there is at most $1/(1-\gamma)$ times the least possible with these features. This bound does not compare learning speeds.

To see why the weighting matters, write $\|f\|^2$ for the stationary mean of $f(s)^2$. Let $\Pi$ be least-squares projection onto the feature space in this norm and $T$ the Bellman update for this policy. At the TD fixed point $u$, the zero mean update says $u=\Pi Tu$. Projection cannot increase distances. Averaging over successors cannot increase this norm either, because the square of a mean is at most the mean square and current and next states have the same distribution. Together with $Tv_\pi=v_\pi$, this gives $\|u-\Pi v_\pi\|\le\gamma\|u-v_\pi\|$. By orthogonality,
$
\|u-v_\pi\|^2=\|u-\Pi v_\pi\|^2+\|\Pi v_\pi-v_\pi\|^2.
$
Moving the first term's bound to the left gives the sharper factor $1/(1-\gamma^2)\le1/(1-\gamma)$.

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
Number the 100 states from 0 to 99 and start at 50. Each of the 20 jumps of length 1 to 10 left or right has equal probability. Exiting left earns −1 and exiting right +1, with $\gamma=1$. Solve the Bellman equation $Av=b$ for the true values, where $A=I-P$, $P$ contains the probabilities of transitions within the row and $b$ is the vector of expected immediate rewards. Ten consecutive groups of ten states share one weight each. Train each method for 5,000 episodes. The table shows the unweighted group means and the two fitted values. The errors give all 100 states equal weight.

We can also solve for the weights at which each method's expected update is zero for this episodic walk. Let $d$ count expected visits per episode, including the initial visit. Every visit either starts the episode or follows a transition, so $d=e_{50}+P^{\mathsf T}d$. Here $e_{50}$ puts one visit at state 50. Write $D=\operatorname{diag}(d)$ and let $X$ contain the feature rows. For Monte Carlo the mean update vanishes at $X^{\mathsf T}D(v-Xw)=0$. For TD replace the return by the expected one-step target, giving $X^{\mathsf T}D(b-AXw)=0$. The last two numbers use these solutions.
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
assert np.allclose(A @ true, b) and np.allclose(true, -true[::-1])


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

start = np.zeros(N)
start[N // 2] = 1
visits = np.linalg.solve(A.T, start)
X = np.eye(GROUPS)[[group(s) for s in range(N)]]
Z = X.T * visits                              # X transpose times D
fit_mc = np.linalg.solve(Z @ X, Z @ true)
fit_td = np.linalg.solve(Z @ A @ X, Z @ b)
assert np.allclose(Z @ (true - X @ fit_mc), 0)
assert np.allclose(Z @ (b - A @ X @ fit_td), 0)
for name, w in (("MC", fit_mc), ("TD", fit_td)):
    error = np.sqrt(np.mean((X @ w - true) ** 2))
    print(f"{name}: error at zero mean update {error:.4f}")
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
MC: error at zero mean update 0.0535
TD: error at zero mean update 0.1208
```
:::

This run gives errors of 0.080 for Monte Carlo and 0.130 for TD. It uses different trajectories and constant step sizes, so it cannot identify a general winner. The last two lines remove sampling noise from the comparison. With these coarse groups, even at zero mean update TD has a larger uniform error. The Monte Carlo solution averages the true values using visit counts, which can differ from the equal weights in the printed table.

## When TD diverges {#divergence}

Take two states with scalar features 1 and 2, sharing a single weight. Their estimates are $w$ and $2w$. Rewards are always zero. State 1 always leads to state 2. In state 2 the target policy stays there forever. For $0\le\gamma<1$ both true values are zero.

First replay only the transition from state 1. This deliberately excludes all updates from state 2. The TD error is $0+\gamma\cdot2w-w=(2\gamma-1)w$. The update is
$$
w\leftarrow w+\alpha(2\gamma-1)w=\big(1+\alpha(2\gamma-1)\big)\,w .
$$
When $\gamma>1/2$, the magnitude of every nonzero initial weight grows without bound for any fixed $\alpha>0$. Increasing a positive $w$ towards the target raises that target even faster because the next state shares the weight with twice the feature.

The **deadly triad** combines function approximation, bootstrapping and off-policy updates. It creates a risk of divergence. The selective replay above leaves out one state entirely. Can this problem persist when the behaviour policy covers every target action?

::: example How fast it grows
With $\alpha=0.1$ and $\gamma=0.9$, each replay from state 1 multiplies $w$ by $1+0.1\times0.8=1.08$. After 100 such updates, $w$ is about 2,200 times its starting value.

Now let the behaviour policy in state 2 independently choose to stay with probability $1/5$ and return to state 1 otherwise. Weight each TD update by the [target-to-behaviour action probability ratio](module_04_EN.html#off-policy) at its current state. State 1 still gives factor 1.08. Returning from state 2 has ratio 0 and leaves the weight alone. Staying has ratio 5, error $(2\gamma-2)w$ and feature 2, so its factor is $1+0.1\times5\times(-0.2)\times2=0.8$.

In the long run there are four returns per stay, and each return leads to another update from state 1. Thus the log growth per stay tends almost surely to $\log(1.08^4\times0.8)>0$. The magnitude still diverges for a nonzero start. Correcting the action probabilities leaves the state visitation frequencies unchanged.
```check
factor = 1 + Rational(1, 10)*(2*Rational(9, 10) - 1)
same(factor, Rational(108, 100))
rounds(factor**100, "2199.8")
p = Rational(1,5)
stay = 1 + Rational(1,10)*(1/p)*(2*Rational(9,10)-2)*2
same(stay, Rational(4,5))
same((1-p)/p, 4)
holds(factor**4 * stay > 1)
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
For the repeated updates from state 1 alone, find the multiplier when $\alpha=0.5$ and $\gamma=0.6$. With that step size, for which $\gamma$ does the magnitude of a nonzero weight shrink instead?
::: solution
$1+0.5\times(1.2-1)=1.1$, a 10% increase in magnitude. The factor is $0.5+\gamma$, positive throughout the discount range. It is below 1 exactly when $0\le\gamma<1/2$.
```check
same(1 + Rational(1, 2)*(2*Rational(3, 5) - 1), Rational(11, 10))
g = symbols('g', positive=True)
same(solve(Eq(2*g - 1, 0), g), [Rational(1, 2)])
```
:::
::::

:::: exercise On-policy updates restore stability {#ex-7-3} ★★★
Change the example so state 2 ends the episode with reward 0. Every episode visits both states once and makes one update from each, in order. Find the exact multiplier over one episode. Show why its first-order approximation is $1+\alpha(2\gamma-5)$ and why the exact update shrinks a nonzero weight for $0<\alpha<1/4$ and $0\le\gamma\le1$.
::: solution
The first step gives $w'=(1+\alpha(2\gamma-1))w$. The second uses the new weight, so the error is $-2w'$ and the increment is $-4\alpha w'$. The multiplier is $(1-4\alpha)(1+\alpha(2\gamma-1))$. Dropping the quadratic term gives $1+\alpha(2\gamma-5)$. Both factors are positive in the stated range and their product is at most $(1-4\alpha)(1+\alpha)=1-3\alpha-4\alpha^2<1$.
```check
g, alpha, w = symbols('g alpha w')
first = w + alpha*(2*g - 1)*w
second = first + alpha*(-2*first)*2
multiplier = (1 - 4*alpha)*(1 + alpha*(2*g - 1))
same(expand(second), expand(w*multiplier))
same(multiplier.diff(alpha).subs(alpha,0), 2*g - 5)
same(expand(multiplier.subs(g,1)), 1-3*alpha-4*alpha**2)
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
> The off-policy example diverges even though both true values are representable at zero weight.

? Which method has the smaller uniform error in this run of the aggregated random walk?
- [x] Gradient Monte Carlo
- [ ] Semi-gradient TD(0)
- [ ] Both end at the same values
> The errors are 0.080 for gradient Monte Carlo and 0.130 for semi-gradient TD.
```
