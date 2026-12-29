---
title: Quadratics and the shape of a graph
part: 1
minutes: 50
needs: Expanding brackets and Module 1
lead: A rectangular enclosure uses 20 metres of edging. Find its largest possible area without calculus, and see why three ways of writing the same polynomial answer different questions.
goals:
  - Move between expanded, factored and vertex forms
  - Derive the quadratic formula and classify real roots
  - Find a maximum and check whether it is attainable
---

## A graph comes from a rule {#enclosure}

Let $x$ be one side length in metres. Two lengths and two widths add to 20, so the other side is $10-x$. The area in square metres is

$$
A(x)=x(10-x)=10x-x^2.
$$

The symbol $A(x)$ says that $A$ assigns one area to each allowed $x$. To draw its graph, put $x$ on the horizontal axis, $A(x)$ on the vertical axis and plot the pair $(x,A(x))$ for each input. In the actual problem $0<x<10$. We can still draw the polynomial for other values to understand its shape.

The factored form shows zeros at 0 and 10. The expanded form makes the coefficient of $x^2$ easy to see. To locate the largest area, add and subtract the square of half the coefficient of $x$ inside the brackets.

$$
A(x)=-(x^2-10x+25)+25=25-(x-5)^2.
$$

The square is always nonnegative. It vanishes exactly at $x=5$, so the largest area is 25 m², attained by a square. More is visible here. Moving one metre either side of 5 loses one square metre of area. Moving two metres loses four. Points equally far from $x=5$ have equal heights. The point $(5,25)$ is the **vertex** of this parabola.

::: example An area requirement nocheck
Which side lengths give at least 21 m²? The vertex form gives $25-(x-5)^2\ge21$, or $(x-5)^2\le4$. Thus $|x-5|\le2$, giving $3\le x\le7$. The endpoints correspond to the same rectangle rotated through a quarter turn.
:::

## Complete the square once for all quadratics {#formula}

A **polynomial** in $x$ is a finite sum of constants times nonnegative integer powers of $x$. Its degree is the largest exponent with a nonzero coefficient, provided it is not the zero polynomial. A quadratic has degree two. For real $a,b,c$ with $a\ne0$ put $D=b^2-4ac$. Expanding both sides verifies

$$
4a(ax^2+bx+c)=(2ax+b)^2-D.
$$

The roots of $ax^2+bx+c=0$ therefore satisfy $(2ax+b)^2=D$. The sign of $D$, the **discriminant**, gives three cases.

* If $D<0$ there is no real root, since a real square cannot be negative.
* If $D=0$ the only root is $-b/(2a)$. The polynomial is $a(x+b/(2a))^2$, so this is a repeated root.
* If $D>0$, take both signs of the square root. Then $2ax+b=\pm\sqrt D$.

For $D\ge0$ this gives the quadratic formula

$$
x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}.
$$

For any $D$, divide the identity above by $4a$ to get $a(x+b/(2a))^2-D/(4a)$. The vertex has horizontal coordinate $-b/(2a)$. When $a>0$ the graph opens upward and its vertex is a minimum. When $a<0$ the vertex is a maximum. These claims refer to the whole real line. Restricting the allowed interval may remove the vertex.

::: compute Can the available panels make a square?
Suppose the studio has ten panels of length 2 m that cannot be cut. Opposite sides must use equal numbers of panels. Enumerate the feasible positive side lengths.
```python
candidates = []
for x in range(2, 10, 2):
    y = 10-x
    area = x*y
    assert area == 25-(x-5)**2
    candidates.append((x, y, area))
best = max(area for x,y,area in candidates)
print("length, width, area:", candidates)
print("best:", [(x, y) for x,y,a in candidates if a == best])
```
```output
length, width, area: [(2, 8, 16), (4, 6, 24), (6, 4, 24), (8, 2, 16)]
best: [(4, 6), (6, 4)]
```
The continuous upper bound remains valid. The best attainable area has fallen to 24 m². To prove the list exhaustive, observe that two opposite sides together consume $x$ panels and the other two consume $10-x$ panels when lengths are measured in metres. Each side must be a positive even length below 10.
:::

## Why a root gives a factor {#factor}

For any real $r$ and integer $n\ge1$ all the intermediate terms cancel in pairs when we expand the product on the right.

$$
x^n-r^n=(x-r)\sum_{j=0}^{n-1}x^{n-1-j}r^j.
$$

The sum sign means add the listed expression for $j=0,1,\ldots,n-1$. For $n=3$ it is $x^2+xr+r^2$. Applying the identity to each term of a polynomial $P$ makes $P(x)-P(r)$ divisible by $x-r$. So if $P(r)=0$, then $x-r$ is a factor of $P(x)$. Conversely, substituting $x=r$ into a product containing $x-r$ immediately gives zero.

## Exercises {#exercises}

:::: exercise Two ways to see a minimum {#ex-2-1} ★
Write $2x^2-12x+14$ in vertex form. Give its minimum and real roots.
::: solution
The expression is $2(x-3)^2-4$. It reaches $-4$ at $x=3$. Setting it equal to zero gives $(x-3)^2=2$, so the roots are $3\pm\sqrt2$.
```check
x = symbols('x')
same(expand(2*(x-3)**2-4),2*x**2-12*x+14)
```
:::
::::

:::: exercise A repeated root {#ex-2-2} ★★
For which real values of $k$ does $x^2+kx+9$ have just one distinct real root?
::: solution
We need $k^2-36=0$, so $k=6$ or $k=-6$. The two polynomials are $(x+3)^2$ and $(x-3)^2$, respectively.
```check
same([k*k-4*9 for k in (6,-6)],[0,0])
```
:::
::::

:::: exercise From a cubic to a quadratic {#ex-2-3} ★★★
Find all real roots of $x^3-3x^2-4x+12$ by grouping the first two terms and the last two terms separately.
::: solution
We have $x^2(x-3)-4(x-3)=(x-3)(x-2)(x+2)$. The zero product rule gives exactly $3,2,-2$. A list of three successful substitutions alone would not explain why the list was complete.
```check
x = symbols('x')
same(expand((x-3)*(x-2)*(x+2)),x**3-3*x**2-4*x+12)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which form displays the largest area most directly?
- [ ] $x(10-x)$
- [ ] $10x-x^2$
- [x] $25-(x-5)^2$
> A nonnegative square is subtracted from 25. It vanishes at a feasible point.

? What does $D<0$ imply for a real quadratic?
- [ ] Two negative roots
- [x] No real roots
- [ ] One root at zero
> The equation would require a real square to equal a negative number.

? Where is the vertex of $y=(x+4)^2+1$?
- [x] $(-4,1)$
- [ ] $(4,1)$
- [ ] $(-4,-1)$
> The square vanishes at $x=-4$, leaving height 1.
```
