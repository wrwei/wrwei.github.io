---
title: Exponentials, logarithms and branches
part: 1
minutes: 55
needs: Real exponentials, radians and Module 1
lead: A logarithm should undo an exponential. A full turn in the complex plane makes that instruction ambiguous. Find a domain on which the inverse can be chosen continuously.
goals:
  - Solve exponential equations with all possible imaginary parts
  - Distinguish all logarithms from a chosen branch
  - Explain the need for a cut and define a square root on a slit plane
---

## An exponential with a period {#exponential}

Define the complex exponential by

$$
e^{x+iy}=e^x(\cos y+i\sin y).
$$

The real coordinate controls the modulus. The imaginary coordinate turns the direction. For $x=0$ we obtain Euler’s formula $e^{iy}=\cos y+i\sin y$. You can also derive it by separating the even and odd terms of the [exponential power series](../calculus/module_15_EN.html#euler).

Polar multiplication gives $e^{u+v}=e^u e^v$. The modulus is positive, so the exponential never vanishes. Equality $e^u=e^v$ forces equal real parts by the real exponential’s injectivity. The imaginary parts then differ by an integer number of turns. In symbols,

$$
e^u=e^v\iff u-v\in 2\pi i\mathbb Z.
$$

::: example Find the entire preimage
Solve $e^w=-2i$. The modulus equation gives $\operatorname{Re}w=\ln 2$. The downward direction has argument $-\pi/2$ modulo $2\pi$. Thus all solutions are

$$
w=\ln2+i(-\pi/2+2\pi k),\quad k\in\mathbb Z.
$$

They lie on one vertical line spaced $2\pi$ apart.
```check
j0=Symbol('j0',integer=True)
same(exp(log(2)+I*(-pi/2+2*pi*j0)),-2*I)
```
:::

## Choose one value continuously {#branches}

Every nonzero $z$ has infinitely many logarithms. Pick any argument $\theta$ of $z$. Its logarithms are exactly the numbers $\ln|z|+i(\theta+2\pi k)$ as $k$ runs through the integers. A **branch of the logarithm** on an open connected region $D$ avoiding zero is a continuous function $L:D\to\mathbb C$ with $e^{L(z)}=z$. Module 3 will show that such a function is automatically complex differentiable.

Use the **principal branch** on $D=\mathbb C\setminus(-\infty,0]$. On this slit plane every direction has a unique argument $-\pi<\operatorname{Arg}z<\pi$. Put

$$
\operatorname{Log}z=\ln|z|+i\operatorname{Arg}z.
$$

To see continuity, the half-angle identity gives $\operatorname{Arg}z=2\arctan(y/(|z|+x))$ for $z=x+iy$ in $D$. The denominator stays positive. At a negative real point, approaching from above gives limiting angle $\pi$, while approaching from below gives $-\pi$. Assigning the angle $\pi$ at the point, as some software does, cannot remove the jump.

::: theorem No continuous logarithm on the punctured plane
No continuous $L$ on $\mathbb C\setminus\{0\}$ satisfies $e^{L(z)}=z$ everywhere there.
:::

::: proof
Travel around the circle with $z=e^{it}$ for $0\le t\le2\pi$. The difference $L(e^{it})-it$ belongs to $2\pi i\mathbb Z$ for every $t$. If continuous it must be constant, since its imaginary part could not move between different multiples of $2\pi$ without taking intermediate values. Comparing the endpoints would then give $L(1)=L(1)+2\pi i$, impossible.
:::

## Powers depend on the choice {#powers}

If $L_1,L_2$ are branches on the same connected open set, $L_1-L_2$ takes values in $2\pi i\mathbb Z$. The difference is continuous, so it must be constant. Indeed a connected set has connected image, and two distinct multiples could be separated by a horizontal line between adjacent multiples. Thus a single integer describes the change of branch throughout the domain.

Given a branch $L$ and an exponent $\alpha\in\mathbb C$, define $z^\alpha=\exp(\alpha L(z))$ on its domain. Changing $L$ by $2\pi i$ multiplies the answer by $e^{2\pi i\alpha}$. Integer powers are unchanged. For $\alpha=1/2$ this factor is $-1$, producing the other square root. On the principal slit plane, $\exp(\operatorname{Log}z/2)$ has positive real part because its angle lies between $-\pi/2$ and $\pi/2$.

::: compute Approach both banks of the cut
Compare the imaginary parts of the logarithms of $-1+ih$ and $-1-ih$ with $h>0$.
```python
from cmath import log

for h in (0.1, 0.01, 0.001, 0.0001):
    upper = log(-1 + 1j*h).imag
    lower = log(-1 - 1j*h).imag
    print(h, round(upper, 5), round(lower, 5), round(upper-lower, 5))
```
```output
0.1 3.04192 -3.04192 6.08385
0.01 3.13159 -3.13159 6.26319
0.001 3.14059 -3.14059 6.28119
0.0001 3.14149 -3.14149 6.28299
```
The inputs approach one another but the last column approaches $2\pi$. Moving the cut would move the jump.
:::

## Exercises {#exercises}

:::: exercise When is an exponential equal to one? {#ex-2-1} ★
Solve $e^{2z}=1$ for all complex $z$.
::: solution
We need $2z=2\pi i k$ for some $k\in\mathbb Z$, so $z=\pi i k$. Each candidate gives an integer number of full turns.
```check
same(exp(2*pi*I*j0),1)
```
:::
::::

:::: exercise Does the product law hold? {#ex-2-2} ★★
Let $z=w=e^{3\pi i/4}$. Compare $\operatorname{Log}(zw)$ with $\operatorname{Log}z+\operatorname{Log}w$.
::: solution
The product has angle $3\pi/2$, which reduces to $-\pi/2$ on our branch. Thus $\operatorname{Log}(zw)=-\pi i/2$ but the sum is $3\pi i/2$. They differ by a full imaginary period even though all three inputs lie in the slit plane.
```check
same(exp(3*pi*I/4)**2,-I)
same(log(-I),-pi*I/2)
```
:::
::::

:::: exercise Every value of a complex power {#ex-2-3} ★★★
Use all logarithms of $i$ to find the values of $i^i$. Are any negative?
::: solution
The logarithms are $i(\pi/2+2\pi k)$ with $k\in\mathbb Z$. Multiply by $i$ and exponentiate to get $e^{-\pi/2-2\pi k}$. Each value is a positive real number. The principal choice $k=0$ gives $e^{-\pi/2}$.
```check
same(exp(I*log(I)),exp(-pi/2))
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which number is a nonzero period of $e^z$?
- [ ] $\pi i$
- [x] $2\pi i$
- [ ] $2\pi$
> The imaginary coordinate advances the angle in radians.

? Which point lies outside the principal slit plane used here?
- [x] $-1$
- [ ] $i$
- [ ] $1$
> We remove zero and the negative real axis.

? Increasing a logarithm by $2\pi i$ changes the associated square root by what factor?
- [ ] $i$
- [ ] $1$
- [x] $-1$
> Halving the increment gives $\pi i$ and $e^{\pi i}=-1$.
```
