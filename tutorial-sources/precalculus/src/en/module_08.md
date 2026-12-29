---
title: Geometric sequences and a nested design
part: 3
minutes: 65
needs: Modules 4, 5 and 7
lead: Join the midpoints of a square and repeat. How much line will the drawing require, and when will a square become too small to print? Build a finite sum and an error bound for the rest.
goals:
  - Derive a geometric sequence from a construction
  - Prove and apply the finite geometric sum formula
  - Distinguish total line length from covered area
---

## A design made from midpoints {#squares}

Draw a square with side 16 cm. Mark the midpoint of each side and join neighbouring marks. Keep the original outline. Repeat with each new square. Number the original square 0 and let square $n$ have side $s_n$. Can you predict which of the following quantities halves at each step? Consider the side, perimeter and area separately.

Place a parent square of side $s$ with corners $(0,0),(s,0),(s,s),(0,s)$. Two neighbouring midpoints are $(s/2,0)$ and $(s,s/2)$. Their distance is

$$
\sqrt{(s/2)^2+(s/2)^2}=\frac{s}{\sqrt2}.
$$

A quarter turn about the centre sends each new side to the next. The sides are equal and adjacent sides are perpendicular, so we do have a square. Its sides make a $45^\circ$ angle with the old ones. Its centre stays fixed. In two steps the side length halves and the sides are parallel to the originals again.

A **sequence** assigns a value to each successive integer index. Here $s_0=16$ and $s_{n+1}=rs_n$ with $r=1/\sqrt2$. Repeated multiplication gives a **geometric sequence**. At index $n$ we have made $n$ replacements, so

$$
s_n=16r^n,\qquad P_n=64r^n,\qquad A_n=256(1/2)^n.
$$

The area halves each time. The perimeter shrinks by the same factor as the side length. A comparison sequence with constant differences, such as $16,14,12,10,\ldots$, would be **arithmetic** and would eventually run out of positive lengths.

## Add the outlines {#sum}

Let $S_N$ be the total length of the first $N$ outlines. The last one has index $N-1$. Multiplying by $r$ shifts each term one place.

$$
\begin{aligned}
S_N  &=64(1+r+\cdots+r^{N-1}),\\
rS_N &=64(r+r^2+\cdots+r^N).
\end{aligned}
$$

Subtracting cancels every intermediate power. The same argument works for any first term $a$.

::: theorem Finite geometric sum
For an integer $N\ge1$ and real $r\ne1$,

$$
\sum_{j=0}^{N-1}ar^j=a\frac{1-r^N}{1-r}.
$$

For $r=1$ the sum is $Na$. The first term is always $a$, including when $r=0$.
:::

::: example How many outlines can be printed? nocheck
Suppose the printer accepts a square exactly when its side is at least 1 cm. Squaring the nonnegative side gives the test $256/2^n\ge1$. Since $256=2^8$, the last accepted index is 8. That means **nine outlines**, including the original. Index 9 has side $1/\sqrt2$ cm.
:::

## The part of the drawing we leave out {#tail}

If there were no printing limit, the finite sums would approach $L=64/(1-r)=64(2+\sqrt2)$ cm. Here is a direct argument. Subtract $S_N$ from $L$ to obtain

$$
L-S_N=\frac{64r^N}{1-r}.
$$

After every two more outlines this positive difference halves because $r^2=1/2$. Repeated halving can make it smaller than any prescribed positive amount. For instance after nine outlines the difference is $4(1+\sqrt2)\approx9.66$ cm. The first omitted side is less than a centimetre but the total length omitted is much larger. This is a first example of the [limit of a series](../calculus/index.html).

::: compute Check the count without rounding a square root
Use squared lengths to decide which squares qualify. Compare direct addition with the formula and check that the difference from the limit halves every two steps.
```python
from math import sqrt, fsum, isclose

r = 1/sqrt(2)
N = 0
while 2**N <= 256:
    N += 1
total = fsum(64*r**j for j in range(N))
limit = 64/(1-r)
assert isclose(total, limit*(1-r**N))
print("outlines", N, "drawn", round(total, 3), "omitted", round(limit-total, 3))
for count in [N, N+2, N+4]:
    print(count, "remaining", round(limit*r**count, 4))
assert isclose(limit*r**(N+2), (limit-total)/2)
```
```output
outlines 9 drawn 208.853 omitted 9.657
9 remaining 9.6569
11 remaining 4.8284
13 remaining 2.4142
```
Repeatedly multiplying by a rounded approximation to $1/\sqrt2$ can turn an exact 1 cm into a slightly smaller value. Test the integer inequality first. Round only the length you report.
:::

::: widget name=nested-squares
Keep the outer side at 16 cm. The orange outline is the last one drawn. The bars compare the first 16 perimeters on the same scale, with later undrawn ones in grey. The remaining length includes all further outlines, even those beyond the chart.
:::

## A second answer for a different question {#area}

If we cut each square from its own sheet, the total area of the first $N$ pieces is $512(1-2^{-N})$ cm². For nine squares this gives 511 cm². But if we colour the nested shapes on the same sheet, their union covers only the original 256 cm². Adding areas counts overlaps repeatedly. Summing outline lengths was appropriate for a pen following every edge because different outlines share only points of zero length.

## Exercises {#exercises}

:::: exercise A different starting square {#ex-8-1} ★
Start with side 12 cm. Which is the last index whose side is at least 3 cm? How many squares are included?
::: solution
The test is $144/2^n\ge9$, equivalent to $2^n\le16$. The last index is 4 and there are five squares.
```check
same(144//9,2**4)
```
:::
::::

:::: exercise A sum with alternating signs {#ex-8-2} ★★
Evaluate $1-2+4-8+16-32$ using a geometric sum. Does the argument for a finite limiting length apply?
::: solution
Here $r=-2$ and $N=6$, giving $(1-64)/3=-21$. The finite identity applies. The powers grow in magnitude, so the remainder term does not approach zero and the partial sums do not converge.
```check
same(sum((-2)**n for n in range(6)),-21)
```
:::
::::

:::: exercise A total error budget {#ex-8-3} ★★★
Return to the 16 cm square. Find the smallest $N$ for which the omitted outline length is below 1 cm. Justify minimality.
::: solution
At $N=15$ the remainder is $(1+\sqrt2)/2>1$. At $N=16$ it is $(2+\sqrt2)/4<1$. The remainder decreases at each step, so 16 is minimal. The printer's 1 cm side cutoff would give only nine outlines.
```check
r = 1/sqrt(2)
same(64*r**15/(1-r),(1+sqrt(2))/2)
same(64*r**16/(1-r),(2+sqrt(2))/4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is halved in one midpoint step?
- [ ] Side length
- [x] Area
- [ ] Perimeter
> Both lengths scale by $1/\sqrt2$, so the area scales by its square.

? If the first index is zero, what is the last index among $N$ terms?
- [x] $N-1$
- [ ] $N$
- [ ] $N+1$
> The integers from 0 through $N-1$ give exactly $N$ terms.

? Why treat $r=1$ separately in the sum formula?
- [ ] The finite sum has no value
- [ ] The first term must then be zero
- [x] Dividing by $1-r$ would divide by zero
> All $N$ terms equal $a$, so the finite sum is $Na$.
```
