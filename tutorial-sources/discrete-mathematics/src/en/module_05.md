---
title: Generating functions as ledgers of counts
part: 2
minutes: 55
needs: Module 4 and multiplying polynomials
lead: Store an entire sequence in a formal power series. Use multiplication to combine independent choices and a shift to solve a recurrence.
goals:
  - Read off a coefficient with a specified degree
  - Interpret a product as a sum over possible splits
  - Account for initial values when shifting a series
---

## Two shelves and five books {#coefficient}

You can take zero, one or two identical red notebooks and zero through three identical blue notebooks. Record a choice of $j$ notebooks by the monomial $x^j$. Then taking a red choice and a blue choice adds their exponents. The product records every possible total.

$$
(1+x+x^2)(1+x+x^2+x^3)=1+2x+3x^2+3x^3+2x^4+x^5.
$$

Write $[x^3]F(x)$ for the coefficient of $x^3$ in a series $F$. Here it is 3 because the splits are $(0,3),(1,2),(2,1)$. If individual notebooks were distinguishable we would need different coefficients even on the left.

::: definition Ordinary generating function
For counts $a_0,a_1,\ldots$, form $A(x)=\sum_{n\ge0}a_n x^n$. Treat $x$ as a formal symbol that tracks size. For a second series $B(x)=\sum_{n\ge0}b_n x^n$, the product rule is

$$
[x^n]A(x)B(x)=\sum_{k=0}^n a_k b_{n-k}.
$$
:::

For each fixed degree only finitely many terms contribute. That is why we can multiply two infinite series here without evaluating either at a numerical value of $x$. Other operations, such as substituting a number, require their own justification.

## The strip returns {#shift}

Use $T_0=T_1=1$ and $T_n=T_{n-1}+T_{n-2}$ for $n\ge2$. Let $T(x)$ be its generating function. Multiplying by $x$ shifts every coefficient one place to the right. Write the first few terms one above another.

$$
\begin{aligned}
T(x)&=1+x+2x^2+3x^3+5x^4+\cdots,\\
xT(x)&=\phantom{1+{}}x+x^2+2x^3+3x^4+\cdots,\\
x^2T(x)&=\phantom{1+x+{}}x^2+x^3+2x^4+\cdots .
\end{aligned}
$$

Subtract the second and third lines from the first. All coefficients of degree at least 2 vanish by the recurrence. Degree 1 gives $T_1-T_0=0$. The constant is $T_0=1$. Therefore

$$
(1-x-x^2)T(x)=1,\qquad T(x)=\frac{1}{1-x-x^2}.
$$

The division makes formal sense because the denominator has constant term 1. Comparing coefficients successively determines exactly one answer. You can also build a strip by choosing a sequence of $m$ tiles. Each contributes $x$ or $x^2$, giving $(x+x^2)^m$. Summing over $m\ge0$ produces the same geometric series. Only $m\le n$ matters at degree $n$.

::: compute Multiply coefficient lists
The entry at index $k$ stores the coefficient of $x^k$. Multiply the entries at indices $i$ and $j$ and add their product to the entry at index $i+j$. Compare the result with the original notebook problem, then add a shelf of two green notebooks.
```python
def multiply(a, b):
    c = [0] * (len(a) + len(b) - 1)
    for i, ai in enumerate(a):
        for j, bj in enumerate(b):
            c[i+j] += ai*bj
    return c

counts = multiply([1, 1, 1], [1, 1, 1, 1])
print(counts)
print(multiply(counts, [1, 1, 1])[3])
```
```output
[1, 2, 3, 3, 2, 1]
8
```
At degree 3 the third shelf permits green counts of 0, 1 and 2. The earlier totals 3, 2 and 1 contribute $3+3+2=8$ ways.
:::

## Exercises {#exercises}

:::: exercise Different stock {#ex-5-1} ★
Find $[x^4](1+x^2)(1+x+x^2+x^3+x^4)$.
::: solution
The contributing degree pairs are $(0,4)$ and $(2,2)$, giving 2.
```check
same(expand((1+x**2)*sum(x**j for j in range(5))).coeff(x,4),2)
```
:::
::::

:::: exercise Repeated choices {#ex-5-2} ★★
Find $[x^n](1-x)^{-2}$ for $n\ge0$.
::: solution nocheck
Multiplying $1+x+x^2+\cdots$ by $1-x$ leaves 1. Thus square that series. For degree $n$, the first factor can supply any degree from 0 through $n$, giving $n+1$.
:::
::::

:::: exercise Change the initial values {#ex-5-3} ★★★
Find the generating function for binary words with no adjacent ones from Module 4.
::: solution nocheck
Use $B_0=1$ and $B_1=2$. The same subtraction leaves constant 1 and linear coefficient $2-1=1$. All higher terms cancel, giving $B(x)=(1+x)/(1-x-x^2)$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which coefficient of $xA(x)$ equals $a_3$?
- [x] $[x^4]$
- [ ] $[x^3]$
- [ ] $[x^2]$
> Every degree increases by one.

? Which operation combines two independent choices, taken in order, whose sizes add?
- [ ] Subtraction
- [ ] Differentiation
- [x] Multiplication
> Multiplying monomials adds their exponents.

? Why is a formal series product defined at a fixed degree?
- [ ] Every series converges at 1
- [x] Only finitely many pairs contribute
- [ ] All coefficients are positive
> A split of $n$ into two nonnegative integers has $n+1$ possibilities.
```
