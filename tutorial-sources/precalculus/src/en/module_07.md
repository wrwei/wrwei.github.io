---
title: Exponential growth and logarithms
part: 3
minutes: 50
needs: Powers, fractions and inverse functions from Module 3
lead: There are two ways to turn a dial. Each click can add a fixed amount or multiply by a fixed factor. Choose a model from a table, then use a logarithm to recover the number of clicks.
goals:
  - Explain zero, negative and fractional exponents for a positive base
  - Use logarithms to solve an exponential equation or inequality
  - Check a discrete threshold by testing two neighbouring integers
---

## A step can mean addition or multiplication {#model}

A drawing program offers two zoom controls. Both begin at a width of 100 pixels. Control A adds 20 pixels per click. Control B increases the current width by 20% per click. Assume for now that widths may be fractional. Write down the widths after three clicks before inspecting the table.

| Clicks $n$ | A | B |
|---|---|---|
| 0 | 100 | 100 |
| 1 | 120 | 120 |
| 2 | 140 | 144 |
| 3 | 160 | 172.8 |

The first two rows cannot distinguish the controls. The later differences for A stay at 20. For B the ratios stay at 1.2. After $n$ clicks, A gives $100+20n$ and B gives $100(1.2)^n$. A 20% decrease uses the factor 0.8, so it does not undo a 20% increase. Their product is $0.96$. To reverse B divide by $1.2$.

## Extend the exponent without breaking the rules {#powers}

For a positive integer $n$, the expression $a^n$ means $n$ copies of $a$ multiplied together. Concatenating two such products gives $a^m a^n=a^{m+n}$. Let $a>0$. If this rule is to survive new exponents, the following choices are forced.

* $a^0=1$ because multiplying $a^n$ by $a^0$ must leave it unchanged.
* $a^{-n}=1/a^n$ because $a^{-n}$ times $a^n$ must equal $a^0$.
* $a^{1/n}$ is the positive $n$th root of $a$ because taking its $n$th power must give $a$. We choose positive values throughout.

For an integer $m$ and positive integer $n$, use $a^{m/n}=(\sqrt[n]{a})^m$. For example $8^{-2/3}=2^{-2}=1/4$. Equivalent fractions agree. If $m/n=p/q$ with $n,q>0$, raising both proposed answers to the positive integer power $nq$ gives $a^{mq}=a^{pn}$. Two positive numbers with equal $nq$th powers are equal.

For real exponents we use the continuous extension of this rule. When $a>1$ the graph of $a^x$ increases through every positive height. When $0<a<1$, writing $a^x=(1/a)^{-x}$ shows that it decreases. A rigorous construction using limits belongs to [Real Analysis](../real-analysis/index.html). Here we use these properties to solve equations.

## A logarithm answers an exponent question {#log}

For $a>0$, $a\ne1$ and $y>0$, the number $\log_a y$ is the unique exponent $x$ with $a^x=y$. The base 1 fails because all its powers are 1. No positive base raised to a real exponent gives zero or a negative number. These are the domain restrictions for real logarithms.

Write $u=a^p$ and $v=a^q$. Then $uv=a^{p+q}$, so $\log_a(uv)=\log_a u+\log_a v$. Similarly $\log_a(u^r)=r\log_a u$ for positive $u$ and real $r$. There is no matching rule for sums. For example $\log_2(2+2)=2$ happens to equal $\log_2 2+\log_2 2$, but $\log_2(1+1)=1$ while $\log_2 1+\log_2 1=0$.

The natural logarithm $\ln$ has base $e\approx2.71828$. Taking natural logs of $a^x=y$ gives $x\ln a=\ln y$. Therefore $\log_a y=\ln y/\ln a$. The same reasoning works with any fixed valid log base.

## Which click crosses the threshold? {#threshold}

For B to reach a width of at least 200, solve $1.2^n\ge2$. The natural logarithm increases, and $\ln1.2>0$, so $n\ge\ln2/\ln1.2\approx3.802$. We need the first integer at or above this value. Click 3 gives 172.8 and click 4 gives 207.36. If instead the factor were $0.8$, the logarithm of the factor would be negative and division would reverse the inequality.

::: compute Confirm a boundary exactly
The logarithm gives a good estimate. Near an exact integer, numerical rounding can push that estimate to the wrong side of the boundary. Check the original inequalities using fractions for this rational model.
```python
from fractions import Fraction as F
from math import ceil, log

a = F(6,5)
for target in [F(2), F(5), F(216,125)]:
    n = ceil(log(target)/log(a))
    while n > 0 and a**(n-1) >= target:
        n -= 1
    while a**n < target:
        n += 1
    assert a**(n-1) < target <= a**n
    print(str(target), "clicks", n, "factors", a**(n-1), a**n)
```
```output
2 clicks 4 factors 216/125 1296/625
5 clicks 9 factors 1679616/390625 10077696/1953125
216/125 clicks 3 factors 36/25 216/125
```
The last target is exactly $1.2^3$. The check looks for the first value meeting the target, including equality. A strict threshold would need a different comparison.
:::

## Exercises {#exercises}

:::: exercise Undo an increase {#ex-7-1} ★
A quantity grows by 25%. What percentage decrease restores its original value?
::: solution
The factor is $5/4$. Its reciprocal is $4/5$, so the required decrease is $1-4/5=20\%$.
```check
same(Rational(5,4)*Rational(4,5),1)
```
:::
::::

:::: exercise A logarithmic equation {#ex-7-2} ★★
Solve $\log_2(x-1)+\log_2(x+1)=3$ over the real numbers.
::: solution
Both arguments must be positive, giving $x>1$. The product rule yields $(x-1)(x+1)=8$ and hence $x^2=9$. Only $x=3$ satisfies the domain restriction.
```check
same((3-1)*(3+1),2**3)
```
:::
::::

:::: exercise A shrinking image {#ex-7-3} ★★★
Each click multiplies width by $0.8$. How many clicks first make the width strictly less than half its starting value?
::: solution
Solve $n\ln0.8<\ln0.5$. Division by the negative logarithm gives $n>\ln0.5/\ln0.8\approx3.106$. The first such integer is 4. Indeed the factors at clicks 3 and 4 are $0.512$ and $0.4096$.
```check
same(Rational(4,5)**4,Rational(4096,10000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which pattern is consistent with a fixed factor of 3?
- [x] $2,6,18,54$
- [ ] $2,5,8,11$
- [ ] $2,6,12,20$
> Each term after the first must be three times its predecessor.

? What is $\log_5(1/25)$?
- [ ] $2$
- [ ] $-5$
- [x] $-2$
> The exponent $-2$ gives the reciprocal of $5^2$.

? Why does division by $\ln(0.8)$ reverse an inequality?
- [ ] The logarithm is undefined
- [x] $\ln(0.8)<0$
- [ ] Every logarithm is negative
> Natural log is increasing and $\ln1=0$.
```
