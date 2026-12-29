---
title: Straightedge and compass
part: 3
minutes: 90
needs: Quadratic extensions, the tower law and elementary geometry
lead: A square can be doubled in area with one diagonal. Can a cube be doubled in volume with the same tools? Translate permitted geometric moves into equations, then construct a regular pentagon and prove two impossibility results.
goals:
  - Derive the field restriction imposed by each construction step
  - Realise arithmetic and positive square roots by geometric constructions
  - Construct a regular pentagon and rule out cube doubling and universal angle trisection
---

## What counts as a construction? {#moves}

Begin with $O=(0,0)$ and $U=(1,0)$. A straightedge has no markings. It draws a line through two distinct known points. A compass draws a circle with known centre and radius equal to the distance between two known points. New points come from isolated intersections of two such curves. Either intersection may be chosen when there are two. A construction uses finitely many steps.

The line $OU$ is our number line. A real number $x$ is **constructible** when we can obtain $(x,0)$. The perpendicular axis, perpendicular bisectors and parallels are available. For example two circles with centres at the ends of a segment and radius its length meet in two points equidistant from the ends. Their joining line bisects the segment at right angles.

To erect a perpendicular at a point on a line, mark equal distances either side and use their perpendicular bisector. For a point off the line, draw a circle about it meeting the line twice and bisect that chord perpendicularly. To ensure two intersections, double the distance to a known point of the line for the radius. This exceeds the perpendicular distance, and doubling uses only transfer of a length along its own line. A second perpendicular gives a parallel. These steps allow us to transfer coordinates to and from the axes.

## From intersections to a tower {#necessary}

Suppose all known coordinates lie in a real field $K$. Two known points determine a line $ax+by=c$ with coefficients in $K$. The squared distance of known points belongs to $K$ even if the distance itself does not. Thus each available circle has an equation

$$
(x-u)^2+(y-v)^2=d,\qquad u,v,d\in K.
$$

- Two nonparallel lines have their intersection in $K^2$ by linear elimination.
- For a line and a circle, solve the line for one variable using a nonzero coefficient. Substitution gives a quadratic in the other variable. A real intersection has coordinates in $K(\sqrt D)$ for the nonnegative discriminant $D\in K$, by the quadratic formula and back substitution.
- Subtracting two circle equations cancels $x^2+y^2$. For distinct centres the result is a line, reducing to the previous case. Concentric circles yield no new isolated points. A radius-zero circle adds only its known centre.

When $D$ is zero or already a square in $K$, no enlargement is needed. Otherwise $t^2-D$ is irreducible over $K$ and the degree doubles. Starting with rational coordinates, every finite construction therefore lives in some real tower

$$
\mathbb Q=K_0\subseteq K_1\subseteq\cdots\subseteq K_m,
\quad K_{j+1}=K_j(\sqrt{d_j}),
$$

where $d_j>0$ belongs to $K_j$. Ignoring trivial steps gives $[K_m:\mathbb Q]=2^r$ for some $r\ge0$. For any constructed coordinate $x$, the field $\mathbb Q(x)$ is intermediate. Thus $[\mathbb Q(x):\mathbb Q]$ **divides** $2^r$ and is itself a power of two.

## From a tower to a construction {#sufficient}

Signed addition and subtraction use transfer of lengths along the number line, with reflection across zero for negation. For multiplication and division use similar triangles. Draw a line from $(1,0)$ to $(0,b)$ and a parallel through $(a,0)$. This parallel intersects the vertical axis at $(0,ab)$ since its slope is $-b$. For $b\ne0$, the line from $(b,0)$ to $(0,1)$ instead has slope $-1/b$. Its parallel through $(a,0)$ gives $(0,a/b)$. If the point is already on the reference line, reuse that line. Transfer signed values between axes by compass, choosing the corresponding side of the origin. This constructs every rational number.

For a constructed $d>0$, draw the circle with diameter from $(-1,0)$ to $(d,0)$. Its centre is $((d-1)/2,0)$ and its radius is $(d+1)/2$. At its upper intersection with the vertical axis,

$$
y^2=\left(\frac{d+1}{2}\right)^2-
\left(\frac{d-1}{2}\right)^2=d.
$$

This constructs $\sqrt d$. If all elements of $K_j$ are individually constructible, so are the elements $a+b\sqrt{d_j}$ of the next field. Induction proves the converse.

::: theorem Constructibility criterion
A real number is constructible from zero and one exactly when it belongs to some finite tower of real square-root adjunctions starting at $\mathbb Q$. The degree over $\mathbb Q$ must be a power of two. Passing this numerical test alone does not exhibit the required tower.
:::

In the biquadratic example, the subgroup chain $\{1\}\le\langle s\rangle\le G$ has index two at each step. The correspondence gives the reverse chain $\mathbb Q\subseteq\mathbb Q(\sqrt3)\subseteq\mathbb Q(\sqrt2,\sqrt3)$. Both square roots can be constructed, so all its real field expressions are available.

## Which geometric tasks survive? {#applications}

::: example Construct a regular pentagon
Let $\zeta=\cos(2\pi/5)+i\sin(2\pi/5)$ and $u=\zeta+\zeta^{-1}=2\cos(2\pi/5)$. Since $\zeta^5=1$ and $\zeta\ne1$, the geometric sum $1+\zeta+\cdots+\zeta^4$ vanishes. Divide by $\zeta^2$ and group inverse pairs. Using $\zeta^2+\zeta^{-2}=u^2-2$ gives

$$
u^2+u-1=0,\qquad \cos(2\pi/5)=\frac{\sqrt5-1}{4}.
$$

The angle is acute, selecting the positive root. Construct this coordinate on the horizontal axis and erect a vertical line there. Choose its upper intersection with the unit circle. The chord from $U$ to this point is one side. Step that chord around the circle, choosing the next point distinct from the preceding one each time. Five equal central angles close the pentagon.
```check
cos5=(sqrt(5)-1)/4
same((2*cos5)**2+2*cos5-1,0)
same(cos(2*pi/5),cos5)
```
:::

**Doubling a cube.** A cube of volume twice that of the unit cube needs side $\sqrt[3]2$. Its degree is three by Module 1, so it cannot be constructed. For a square the analogous length is $\sqrt2$, directly available as the diagonal of a unit square.

**Trisecting an angle.** An equilateral triangle gives a constructible $60^\circ$ angle. If its third were constructible, projecting the unit-circle point onto the number line and doubling its coordinate would give $x=2\cos20^\circ$. The triple-angle identity yields $x^3-3x=2\cos60^\circ=1$. The monic cubic $t^3-3t-1$ has no rational root. A reduced rational root must have denominator one by clearing denominators, and its numerator divides one. Neither $1$ nor $-1$ works, so the cubic is irreducible. Thus $x$ has degree three, ruling out this trisection. This one counterexample rules out a method for **every** angle. Some angles, such as $90^\circ$, do have constructible thirds.

::: compute Exact checks for two geometric steps
Check the circle identity on rational data, then test the complete rational-root candidate list for the trisection polynomial.
```python
from fractions import Fraction

for d in [Fraction(2), Fraction(5), Fraction(3, 7)]:
    radius, centre = (d+1)/2, (d-1)/2
    print(d, radius**2-centre**2)
for x in [-1, 1]:
    print(x, x**3-3*x-1)
```
```output
2 2
5 5
3/7 3/7
-1 1
1 -3
```
The three radicands illustrate an identity proved algebraically. The two root tests exhaust all candidates only because of the divisibility argument.
:::

## A degree-four obstruction {#quartic}

Can a real number have degree four and still fail the construction test? Let $a$ be a real root of $f(t)=t^4-4t+2$ between zero and one. Such a root exists by the change of sign. We will show that its splitting field must contain a degree-three element.

::: example An irreducible quartic whose roots produce a cubic
Group the four complex roots into any two pairs. Since their total sum is zero, the pair sums are $u$ and $-u$. With pair products $v,w$ we have
$$
f(t)=(t^2-ut+v)(t^2+ut+w).
$$
Comparing coefficients gives $v+w=u^2$, $u(v-w)=-4$ and $vw=2$. Hence $z=v+w$ satisfies
$$
16=u^2(v-w)^2=z(z^2-8).
$$

The cubic $h(z)=z^3-8z-16$ has no rational root. A rational root of this monic integer polynomial must be an integer, but at the five residues $0,1,2,3,4$ modulo five its values reduce to $4,2,1,2,1$. Thus $h$ is irreducible. This also excludes any factorisation of $f$ into rational quadratics, since their monic versions would give rational $v,w$ and hence rational $z$. The only possible rational roots of $f$ are $\pm1,\pm2$, and none works. Therefore $f$ is irreducible and $a$ has degree four.
```check
same([(i**3-8*i-16)%5 for i in range(5)],[4,2,1,2,1])
same([i**4-4*i+2 for i in [-2,-1,1,2]],[26,7,-1,10])
same(expand((v+w)*((v+w)**2-4*v*w)),expand((v+w)*(v-w)**2))
```
:::

Now suppose $a$ lay in a tower of real square-root adjunctions with top field $K$. Each conjugate of $a$ is reached by an embedding of $\mathbb Q(a)$ that extends to $K$ by [Module 4](module_04_EN.html#count). Each image of this tower inside $\mathbb C$ still consists of square-root adjunctions, possibly nonreal. Adjoin the generators from all four image towers successively, keeping the order within each tower. Every step still has degree one or two because the square of the next generator is already present.

The resulting field has degree a power of two and contains all roots of $f$. It therefore contains $z$, whose degree three would have to divide that power of two. This contradiction proves that $a$ cannot be constructed. The degree test alone is genuinely insufficient.

## Exercises {#exercises}

:::: exercise Construct the golden ratio {#ex-8-1} ★
Give a tower and geometric steps for $\phi=(1+\sqrt5)/2$. Verify $\phi^2=\phi+1$.
::: solution
The tower is $\mathbb Q\subset\mathbb Q(\sqrt5)$. A right triangle with legs one and two has hypotenuse $\sqrt5$. Transfer that length to the line, add one and bisect the resulting segment. Squaring gives $(6+2\sqrt5)/4=(3+\sqrt5)/2=\phi+1$.
```check
gold=(1+sqrt(5))/2
same(gold**2,gold+1)
```
:::
::::

:::: exercise Hidden cube root {#ex-8-2} ★★
Can $1+\sqrt[3]2$ be constructed? Give two arguments using earlier lessons.
::: solution nocheck
If it were constructible, subtracting one would construct $\sqrt[3]2$, impossible. Alternatively its minimal polynomial from Module 1 is $t^3-3t^2+3t-3$, of degree three. This fails the power-of-two requirement directly.
:::
::::

:::: exercise A chain of index two {#ex-8-3} ★★★
Let $L/\mathbb Q$ be finite Galois with $L\subseteq\mathbb R$. Suppose $G=H_0\supset H_1\supset\cdots\supset H_m=\{1\}$ and every step has index two. Prove that every element of $L$ is constructible.
::: solution nocheck
The fixed fields $K_j=L^{H_j}$ run from $\mathbb Q$ to $L$. By the correspondence and tower law each step has degree $|H_j|/|H_{j+1}|=2$. Choose $a\in K_{j+1}\setminus K_j$. It generates this step and has minimal polynomial $t^2+bt+c$ over $K_j$. Its discriminant $b^2-4c$ lies in $K_j$ and is positive since $a$ is real and the roots are distinct. The quadratic formula expresses $a$ using that square root, and conversely $2a+b$ is one of its two signs. Each step is therefore a real square-root adjunction. Apply the constructibility criterion.
:::
::::

## Check yourself {#quiz}

```quiz

? Which coordinate calculation can require a new square root?
- [ ] Intersecting two nonparallel lines
- [x] Intersecting a line and a circle
- [ ] Adding two signed lengths
> Substitution into the circle equation produces a quadratic.

? Which minimal-polynomial degree immediately rules out constructibility?
- [x] 6
- [ ] 8
- [ ] 16
> Six has an odd prime divisor and cannot divide any power of two.

? What does the argument about $60^\circ$ prove?
- [ ] No angle is trisectable
- [ ] All angles have constructible thirds
- [x] No straightedge-and-compass method trisects every angle
> A single constructible input with an impossible output refutes the universal claim.
```
