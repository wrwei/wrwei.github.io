---
title: What can a second renderer save?
part: 2
minutes: 55
needs: Conditional probability and mission reliability
lead: Two renderers read the same sky file. A damaged file can freeze both. Find the limit of adding more copies.
goals:
  - Draw the success logic for series and parallel functions
  - Compute mission reliability conditional on a common cause
  - Check the effect of imperfect changeover
---

## Draw the paths to success {#blocks}

In a **reliability block diagram**, a complete path means the required function is delivered. The gallery needs a working display in series with a rendering function. Two active renderers in parallel provide that function if either survives the full hour. Assume instantaneous seamless selection, no repair during the mission and permanent failures within the hour. These assumptions let us reduce a history to success or failure for each block.

For independent series blocks multiply success probabilities. For independent parallel blocks multiply failure probabilities, then take the complement. A shared dependency can invalidate either product. Give the display success probability $s=0.99$ and assume it is independent of all rendering events.

## Condition on the file {#cause}

With probability $c=0.01$ the file fails both renderers. Conditional on a usable file, each renderer fails independently with probability $q=0.04$. The two routes to total rendering failure are disjoint. A bad file contributes $c$, a good file and two local failures contribute $(1-c)q^2$. The system succeeds with probability $s(1-c)(1-q^2)$.

Here 0.04 is a dimensionless probability over one show. It is a fresh input. If we used the hourly rate from [Module 2](module_02_EN.html#load) instead, the local one-hour failure probability would be $1-e^{-0.04}\approx0.03921$.

::: compute Compare true and assumed independence
```python
from math import isclose

s, c, q = 0.99, 0.01, 0.04
marginal = c + (1-c)*q
joint = c + (1-c)*q**2
for n in (1, 2, 3):
    print(n, round(s*(1-c)*(1-q**n), 8))
print('both fail', round(joint, 8))
print('naive', round(marginal**2, 8))
assert joint > marginal**2
assert isclose(1-joint, (1-c)*(1-q**2))
```
```output
1 0.940896
2 0.97853184
3 0.98003727
both fail 0.011584
naive 0.00246016
```
Each renderer’s marginal failure probability already includes the file. Squaring it treats the single file as two independent ones. As copies increase, the success probability approaches $s(1-c)=0.9801$ in this model.
:::

::: widget name=sky-copies
Hold the local failure probability at 4%. How much can a third renderer add? Then remove the shared file failures and compare the ceilings.
:::

## A different architecture {#switch}

For a primary and a backup, keep the same local failure probabilities and conditional independence. Both are already running. Let $k$ be the chance of a seamless transfer given a good file, a primary failure and a backup that survives the full hour. Either the primary survives, or it fails and the surviving backup takes over seamlessly. Conditional on a good file, rendering success becomes $(1-q)+q(1-q)k$. At $k=0$ the backup adds nothing. The parallel calculation assumed $k=1$.

## Exercises {#exercises}

:::: exercise One copy {#ex-3-1} ★
What is the renderer’s marginal failure probability?
::: solution
Add disjoint routes to get $0.01+0.99(0.04)=0.0496$, before considering the display.
```check
rounds(Rational(1,100)+Rational(99,100)*Rational(4,100),'0.0496')
```
:::
::::

:::: exercise An unreachable target {#ex-3-2} ★★
Can copies alone give system reliability 0.985?
::: solution
Even perfect rendering hardware requires a valid file and display. Their joint success is $0.99^2=0.9801$, below target.
```check
rounds(Rational(99,100)**2,'0.9801')
```
:::
::::

:::: exercise A useful changeover {#ex-3-3} ★★★
What minimum $k$ achieves conditional rendering success 0.99 on a good file?
::: solution
Solve $0.96+0.04(0.96)k\ge0.99$, giving $k\ge0.78125$. Display and file success still need to be included for a system target.
```check
same(Rational(3,100)/(Rational(4,100)*Rational(96,100)),Rational(78125,100000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which block is in series with rendering?
- [ ] A second renderer
- [x] The display
- [ ] A spare file never read
> Every successful show needs the display.

? What does q condition on?
- [x] A usable file
- [ ] Display failure
- [ ] Two failed renderers
> Local probabilities apply after excluding the shared cause.

? What happens if changeover always interrupts?
- [ ] Two perfect paths
- [ ] No file dependence
- [x] No continuity benefit from takeover
> The mission forbids any interruption.
```
