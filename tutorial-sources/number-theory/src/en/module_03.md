---
title: Prime exponents, common divisors and common multiples
part: 1
minutes: 45
needs: Module 2, products and integer powers
lead: Compare square tiles with repeating signals. The same prime exponents solve both problems once you know which way the inequalities go.
goals:
  - Read divisibility from a table of prime exponents
  - Derive the minimum and maximum rules for gcd and lcm
  - Decide when a positive integer is a square
---

## Two clocks {#exponents}

Two clocks chime together at noon. One repeats every 72 minutes and the other every 90 minutes. A common repeat time must be a positive multiple of both periods. Their product certainly works. Could we wait less?

For a prime $p$ and positive integer $n$, let $v_p(n)$ be the exponent of $p$ in its prime decomposition. Write 0 for primes that do not occur. The empty product represents 1, so $v_p(1)=0$. Multiplying two numbers joins their lists of primes. Uniqueness gives

$$
v_p(ab)=v_p(a)+v_p(b).
$$

In particular, $a\mid b$ implies $v_p(a)\le v_p(b)$ for every prime $p$. Conversely, these inequalities let us form a positive integer using the differences of exponents. Multiplying it by $a$ gives $b$, so $a\mid b$. Only finitely many differences are nonzero.

## Read down each column {#bounds}

| Integer | $v_2$ | $v_3$ | $v_5$ |
|---|---|---|---|
| $72$ | 3 | 2 | 0 |
| $90$ | 1 | 2 | 1 |
| $\gcd(72,90)$ | 1 | 2 | 0 |
| $\operatorname{lcm}(72,90)$ | 3 | 2 | 1 |

For a common divisor we need exponents no larger than either row. Taking the smaller exponent in each column gives a divisor of both numbers divisible by every common divisor. It is the greatest, here $2\cdot3^2=18$.

For the **least common multiple**, take the larger exponent in each column. The result is divisible by both numbers and divides every common multiple. Here $2^3\cdot3^2\cdot5=360$. The clocks next chime together at 6 pm, after five cycles of the first and four of the second.

::: theorem Two positive integers
$$
\gcd(a,b)\operatorname{lcm}(a,b)=ab.
$$
:::

::: proof
For each prime, the exponent on the left is the minimum plus the maximum of two exponents. This equals their sum, the exponent on the right. Uniqueness of prime decomposition gives the identity.
:::

::: compute Check the first repeat
List the first clock's chimes during the next twelve hours. Keep those that fall on the other clock's schedule.
```python
from math import gcd

first, second = 72, 90
times = range(first, 721, first)
print([t for t in times if t % second == 0])
print(first * second // gcd(first, second))
```
```output
[360, 720]
360
```
Add a third clock with period 48 minutes. Test your answer by applying the maximum rule to all three rows.
:::

## When is the product a square? {#squares}

Every exponent in $m^2$ equals twice the corresponding exponent in $m$. Conversely, if every exponent is even, halving all of them constructs an integer square root. For $72=2^3\cdot3^2$, only the exponent of 2 is odd. Multiplying by 2 gives $144=12^2$. Any positive multiplier producing a square must supply at least one factor of 2, so this choice is minimal.

## Exercises {#exercises}

:::: exercise Third clock {#ex-3-1} ★
Three clocks with periods 72, 90 and 48 minutes chime together now. How long until they next chime together?
::: solution
Since $48=2^4\cdot3$, only the largest exponent of 2 increases. The new least common multiple is $2^4\cdot3^2\cdot5=720$ minutes, or twelve hours.
```check
same([i for i in range(1,721) if i%72==i%90==i%48==0],[720])
```
:::
::::

:::: exercise Repair a square {#ex-3-2} ★★
Find the smallest positive integer $k$ making $180k$ a square.
::: solution
We have $180=2^2\cdot3^2\cdot5$. The exponent of 5 must increase by an odd amount. Thus $5\mid k$ and $k=5$ works since $900=30^2$.
```check
same(180*5,30**2)
```
:::
::::

:::: exercise One square or two? {#ex-3-3} ★★★
Suppose $a,b$ are coprime positive integers and $ab$ is a square. Prove both are squares. Why do we need coprimality?
::: solution nocheck
Each prime occurs in at most one factor. Its exponent there equals the even total exponent. Hence all exponents in both numbers are even. Taking $a=b=2$ shows how two odd exponents could otherwise add to an even one.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $v_5(72)$?
- [ ] 1
- [x] 0
- [ ] 5
> No factor 5 occurs in 72.

? If $v_p(a)=3$ and $v_p(b)=5$, what is $v_p(\gcd(a,b))$?
- [x] 3
- [ ] 5
- [ ] 8
> The greatest common divisor uses the smaller exponent.

? For positive $a,b$, when does the least common multiple equal $ab$?
- [ ] When both are even
- [ ] Whenever $a<b$
- [x] When the gcd is 1
> Divide the identity for two positive integers by their gcd.
```
