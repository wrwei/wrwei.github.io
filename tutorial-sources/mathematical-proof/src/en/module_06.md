---
title: Existence and uniqueness
part: 2
minutes: 55
needs: Modules 1, 2 and 5
lead: Construct the quotient and remainder of a negative integer and show why the bounds make them unique.
goals:
  - Split a unique-existence claim into two tasks
  - Construct a least nonnegative remainder
  - Compare two arbitrary proposed solutions
---

## Why require a range? {#range}

A clock reads 0 at midnight. Where did it point 17 hours earlier on a 5-hour clock? The equations $-17=5(-3)-2$ and $-17=5(-4)+3$ both balance. The dial carries labels 0 through 4, so only the second remainder is a label. We need to prove that a label always exists and that there is only one possible pair.

::: theorem Division with remainder
For every integer $a$ and positive integer $d$ there is exactly one pair of integers $q,r$ such that

$$
a=dq+r,\qquad 0\le r<d.
$$
:::

## Build one candidate {#existence}

Consider all the nonnegative numbers left after subtracting a multiple of $d$ from $a$.

$$
S=\{a-dk:k\in\Z,\ a-dk\ge0\}.
$$

::: proof Existence
The set has an element. Choose $k=-|a|$, giving $a+d|a|\ge a+|a|\ge0$. By well-ordering, $S$ has a least element $r$ (if 0 belongs to $S$, it is already the least). Write $r=a-dq$ for its corresponding integer $q$.

Suppose $r\ge d$. Then $r-d=a-d(q+1)$ is nonnegative and belongs to $S$. Since $d>0$, this element is smaller than $r$, a contradiction. Thus $0\le r<d$ and $a=dq+r$.
:::

## Compare any two candidates {#uniqueness}

::: proof Uniqueness
Suppose $a=dq+r=dq'+r'$ and both remainders satisfy the stated bounds. Subtract to obtain $d(q-q')=r'-r$. Since both remainders lie in $[0,d)$, we have $-d<r'-r<d$. The only integer multiple of $d$ strictly between $-d$ and $d$ is zero. Hence $r=r'$ and, because $d>0$, also $q=q'$.
:::

Notice what the second argument proves in isolation. If any answers exist, they agree. The statement “at most one” would also be true of an equation with no solution. That is why the construction matters.

::: compute Widen the window
For $d=5$, compare the pairs allowed by $0\le r<5$ and by $0\le r\le5$. Where do two descriptions appear?
```python
for a in (-17, -15, 0, 8):
    pairs = [(q, a - 5*q) for q in range(-6, 4)
             if 0 <= a - 5*q <= 5]
    print(a, divmod(a, 5), pairs)
```
```output
-17 (-4, 3) [(-4, 3)]
-15 (-3, 0) [(-4, 5), (-3, 0)]
0 (0, 0) [(-1, 5), (0, 0)]
8 (1, 3) [(1, 3)]
```
The boundary matters exactly at multiples of 5. For such a value, decreasing the quotient by one trades a zero remainder for a remainder of 5.
:::

## Exercises {#exercises}

:::: exercise A negative dividend {#ex-6-1} ★
Find and verify the quotient and remainder for $a=-31,d=7$.
::: solution
$-31=7(-5)+4$, with $0\le4<7$. The uniqueness proof shows no other pair qualifies.
```check
same(-31,7*(-5)+4)
same(-31%7,4)
```
:::
::::

:::: exercise Two separate questions {#ex-6-2} ★★
For real $x$, decide existence and uniqueness for $x^2=4$ and $x^2=-1$.
::: solution nocheck
The first equation has solutions $2,-2$, so existence holds and uniqueness fails. The second has no real solution since squares are nonnegative. It has at most one solution, yet it fails unique existence.
:::
::::

:::: exercise Shift the labels {#ex-6-3} ★★★
For integers $a$, $d>0$ and $h$, prove that there is a unique pair of integers $q,r$ satisfying $a=dq+r$ and $h\le r<h+d$.
::: solution nocheck
Divide $a-h$ by $d$ to get $a-h=dq+s$ with $0\le s<d$. Set $r=s+h$. Any competing representation yields another representation of $a-h$ by subtracting $h$, so the original uniqueness result applies.
:::
::::

## Check yourself {#quiz}

```quiz
? What follows from proving that any two solutions must agree?
- [ ] At least one solution
- [ ] Exactly two solutions
- [x] At most one solution
> This argument does not supply a solution.

? Where does the upper bound on the remainder come from?
- [ ] Positivity of $a$
- [x] A larger remainder could be reduced by $d$
- [ ] Assuming uniqueness first
> Reducing a remainder of at least $d$ contradicts minimality.

? For $d=1$, what is the remainder?
- [x] $0$
- [ ] $1$
- [ ] It depends on $a$
> The only integer in $[0,1)$ is zero.
```
