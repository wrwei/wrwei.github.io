---
title: Equations, inequalities and missing solutions
part: 1
minutes: 45
needs: Arithmetic with signed numbers and fractions
lead: See why squaring can add a false solution and how division can hide a true one. Learn to keep track of every allowed input.
goals:
  - Tell a reversible step from one that only gives candidates
  - Use a sign chart to solve a rational inequality
  - Interpret absolute value as distance
---

## What counts as a solution? {#domain}

A solution of an equation is an allowed value that makes the two sides equal. Start with the word **allowed**. In this course we work with real numbers. A denominator cannot be zero. The expression $\sqrt{u}$ means the nonnegative real number whose square is $u$, so we need $u\ge0$.

Try solving $x(x-3)=0$. Dividing both sides by $x$ gives $x=3$, but only on the part of the number line where $x\ne0$. At $x=0$ the original equation reads $0=0$. We have two solutions. The **zero product rule** captures both at once. A product of real numbers is zero exactly when at least one factor is zero. If the first factor is nonzero, divide by it to see that the second must vanish.

Write $A\iff B$ when either statement implies the other. Use $A\Rightarrow B$ if you have only shown a step in one direction. Adding the same real number to both sides of an equation is reversible because we can subtract it again. Squaring both sides need not be reversible. For example $2^2=(-2)^2$ while $2\ne-2$.

::: example A root with a sign restriction nocheck
Solve $\sqrt{x+1}=x-1$. The radical requires $x\ge-1$. Since its value is nonnegative, a solution must also satisfy $x\ge1$. On this smaller domain **both sides are nonnegative**, so squaring is reversible.

$$
x+1=(x-1)^2\iff x^2-3x=0\iff x(x-3)=0.
$$

The candidates are 0 and 3. Only 3 is in the required range, and indeed $\sqrt4=2$. At zero the two sides would have opposite signs.
:::

## A number line is a useful record {#sign}

When multiplying an inequality by a negative number, reverse the sign. If $a<b$, then $b-a>0$ and hence $-a>-b$. Multiplication by a negative number combines a reflection in zero with a positive rescaling. If the sign of the multiplier is unknown, first decide which part of the number line you are on.

Solve $(x-2)/(x+1)\ge0$. The numerator can change sign at 2 and the denominator at $-1$. Those two points cut the line into three intervals. Parentheses in interval notation exclude an endpoint, and a square bracket includes it.

| Interval | $x-2$ | $x+1$ | Quotient |
|---|---|---|---|
| $(-\infty,-1)$ | $-$ | $-$ | $+$ |
| $(-1,2)$ | $-$ | $+$ | $-$ |
| $(2,\infty)$ | $+$ | $+$ | $+$ |

The quotient is zero at 2 and undefined at $-1$. Thus the solution set is $(-\infty,-1)\cup[2,\infty)$. The union symbol means that either interval is allowed. You can also multiply the original inequality by $(x+1)^2$, which is positive wherever the original quotient is defined. The exclusion at $-1$ must still be recorded.

::: compute Test a proposed solution
Here is a way to catch a missing interval. One rule comes from the sign chart. Another comes from multiplying by $x+1$ as if it were always positive. Try $x=-2$ by hand first.
```python
from fractions import Fraction

print("x   quotient   sign chart   shortcut")
for x in range(-4, 5):
    if x == -1:
        print(x, "undefined")
        continue
    actual = Fraction(x-2, x+1) >= 0
    chart = x < -1 or x >= 2
    shortcut = x >= 2
    assert actual == chart
    print(x, actual, chart, shortcut)
```
```output
x   quotient   sign chart   shortcut
-4 True True False
-3 True True False
-2 True True False
-1 undefined
0 False False False
1 False False False
2 True True True
3 True True True
4 True True True
```
A single disagreement refutes a proposed answer. Agreement at finitely many points cannot prove a claim about the whole real line. The reason the chart works is that the two linear factors keep their signs throughout each listed interval.
:::

## Distance from a point {#distance}

For a real number $u$, its absolute value $|u|$ is $u$ when $u\ge0$ and $-u$ when $u<0$. The distance from $x$ to $c$ is $|x-c|$. If $r>0$, points within distance $r$ of $c$, including the boundary, satisfy

$$
|x-c|\le r \iff -r\le x-c\le r \iff c-r\le x\le c+r.
$$

For instance $|2x-6|\le4$ becomes $2|x-3|\le4$. The centre is 3 and the radius is 2. The interval is $[1,5]$. The opposite strict inequality $|2x-6|>4$ gives the two outside pieces, $x<1$ or $x>5$.

## Exercises {#exercises}

:::: exercise A distance outside an interval {#ex-1-1} ★
Solve $|3x+6|\ge9$. Which endpoints are included?
::: solution
Divide by 3 to get $|x+2|\ge3$. The distance from $-2$ must be at least 3, so $x\le-5$ or $x\ge1$. Both endpoints achieve equality.
```check
same([abs(3*n+6) for n in (-5,1)],[9,9])
```
:::
::::

:::: exercise A forbidden root {#ex-1-2} ★★
Solve $(x^2-4)/(x-2)=4$ over the real numbers.
::: solution nocheck
The domain excludes 2. On that domain the left side simplifies to $x+2$. The only candidate from $x+2=4$ is 2 itself, so the equation has no solution.
:::
::::

:::: exercise Can the interval disappear? {#ex-1-3} ★★★
For a real parameter $a$, describe all solutions of $|x-4|\le a$. Include the cases $a=0$ and $a<0$.
::: solution nocheck
For $a>0$ the answer is $[4-a,4+a]$. At $a=0$ only $x=4$ remains. For $a<0$ there are no solutions because a distance is nonnegative.
:::
::::

## Check yourself {#quiz}

```quiz
? When can you divide both sides of an equation by $x$ without losing a possible solution?
- [ ] Whenever there is an $x$ on each side
- [x] After proving $x=0$ cannot solve the original equation or checking that case separately
- [ ] Only when $x$ is positive
> Division is reversible for every nonzero divisor.

? What is $\sqrt{(-3)^2}$?
- [x] $3$
- [ ] $-3$
- [ ] Both $3$ and $-3$
> The radical denotes the nonnegative root. The equation $x^2=9$ has two roots.

? Which number satisfies $(x-2)/(x+1)>0$?
- [ ] $-1$
- [ ] $2$
- [x] $-2$
> At $-2$ both factors are negative, so their quotient is positive.
```
