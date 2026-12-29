---
title: Diffusion across an interface
part: 4
minutes: 85
needs: Modules 2, 4–6 and conservation of energy
lead: A composite rod has both a material seam and a point heater. They create different jumps. Recover them separately from a single weak equation.
goals:
  - Infer balance and interface conditions from the weak form
  - Solve using accumulated thermal resistance
  - Check total power and the energy identity independently
---

## What jumps at a heater? {#model}

Hold both ends of a unit rod at zero temperature relative to a reference. With no heat lost through the sides, let $q=-ku'$ denote the heat current, positive to the right. In steady state the difference between outgoing and incoming current on a segment equals the heat generated on it. For a single source of strength $P>0$ at $c\in(0,1)$ this gives
$$
Dq=P\delta_c,\qquad
\int_0^1 k u'v'=P v(c)\quad(v\in H_0^1(0,1)).
$$
Take $k$ piecewise constant with finitely many pieces, bounded above and below by positive constants. Assume perfect thermal contact. We seek a single $u\in H_0^1(0,1)$ and its continuous representative has matching temperatures across every seam. A model allowing contact resistance and a temperature jump would need different admissible functions.

Module 6 guarantees a unique weak solution. To compute it, notice $q\in L^2$ and $D(q-PH_c)=0$. By Modules 2 and 3, $q-PH_c$ is constant almost everywhere on $(0,1)$. Thus the current $q$ is constant on each side of $c$, increasing by $P$ across it. In particular
$$
[q]_c=P,\qquad [ku']_c=-P.
$$
At a material seam away from the source the current is continuous, so a change in $k$ requires an inverse change in the slope when the current is nonzero. A kink alone cannot tell us where heat is generated. Expanding $D(ku')$ by the classical product rule would be dangerous at a seam. Both $k$ and $u'$ may jump there. Their ordinary product is defined almost everywhere and we differentiate that product as a whole.

## Use resistance as a coordinate {#resistance}

Define the accumulated resistance $R(x)=\int_0^x k(s)^{-1}\,\dd s$, and let $R_L=R(c)$, $R_R=R(1)-R(c)$. Write the heat leaving through the left and right ends as $A$ and $B$. With the signed current convention, $q=-A$ on the left and $q=B$ on the right. The jump condition and continuity of the temperature give
$$
A+B=P,\qquad A R_L=B R_R .
$$
Indeed integrating $u'=-q/k$ inward from each fixed end gives the two expressions for $u(c)$. Solving yields
$$
A=\frac{P R_R}{R_L+R_R},\qquad
B=\frac{P R_L}{R_L+R_R},\qquad
u(x)=\begin{cases}
A R(x),&x\le c,\\
B(R(1)-R(x)),&x\ge c.
\end{cases}
$$
Both currents leaving the rod are positive. The path with lower resistance takes more heat since both paths see the same temperature difference. The peak $u(c)=P R_LR_R/(R_L+R_R)$ is the power times the parallel resistance.

::: proof Verify the solution against every test
The profile is continuous and piecewise affine, has square-integrable slope and vanishes at both ends. Hence it belongs to $H_0^1$ by Modules 4 and 5. For any $v$ in the same space,
$$
\int_0^1 k u'v'=A(v(c)-v(0))-B(v(1)-v(c))=P v(c).
$$
Thus no extra source is hidden at a seam. In particular $v=u$ gives the independent check $\int k(u')^2=P u(c)$.
:::

## A composite rod for the project {#rod}

Choose $P=1$, $c=1/3$, and conductivity one on the left half and four on the right half. Then $R_L=1/3$ and $R_R=1/6+1/8=7/24$. Hence $A=7/15$ and $B=8/15$. The peak is $7/45$ and the seam temperature is $1/15$.

| Interval | Conductivity | Slope | Current |
| --- | --- | --- | --- |
| $(0,1/3)$ | $1$ | $7/15$ | $-7/15$ |
| $(1/3,1/2)$ | $1$ | $-8/15$ | $8/15$ |
| $(1/2,1)$ | $4$ | $-2/15$ | $8/15$ |

The right end is farther from the source yet receives more power. At the seam the slope jumps by $2/5$ while the current jump is zero. Replacing $-D(ku')$ by $-u''$ would read a fictitious sink there.

::: compute Change the second material
Calculate the currents from resistance, then reconstruct the profile from the slopes. Print the right conductivity, two outward currents, peak and final endpoint. Check energy independently by integration on each segment.
```python
from fractions import Fraction as F

widths = [F(1,3), F(1,6), F(1,2)]
for k in (1, 2, 4, 10):
    conduct = [1, 1, k]
    left, right = widths[0], widths[1]+widths[2]/k
    A, B = right/(left+right), left/(left+right)
    u, energy = [0], 0
    for h, material, flux in zip(widths, conduct, [-A, B, B]):
        slope = -flux/material
        u.append(u[-1]+slope*h)
        energy += material*slope**2*h
    assert energy == u[1] and u[-1] == 0 and A+B == 1
    print(k, A, B, u[1], u[-1])
```
```output
1 2/3 1/3 2/9 0
2 5/9 4/9 5/27 0
4 7/15 8/15 7/45 0
10 13/33 20/33 13/99 0
```
Increasing the right conductivity lowers the peak but cannot remove the resistance of the segment from $1/3$ to $1/2$.
:::

## Exercises {#exercises}

:::: exercise Put the heater at the seam {#ex-7-1} ★
Keep the same two materials and unit power but set $c=1/2$. Find $A,B$ and both slopes.
::: solution
The resistances are $1/2$ and $1/8$, giving $A=1/5$, $B=4/5$. The two slopes are $1/5$ and $-1/5$. Thus the slope jump is $-2/5$ and the jump of $ku'$ is $-1$.
```check
left,right=Rational(1,2),Rational(1,8)
A,B=right/(left+right),left/(left+right)
same(A,Rational(1,5))
same(-B/4,-Rational(1,5))
same(-B-A,-1)
```
:::
::::

:::: exercise Hotter right end {#ex-7-2} ★★
If the right temperature is changed to $T$ and the left stays zero, what should be added to the zero-endpoint solution?
::: solution nocheck
Add $T R(x)/R(1)$. Its traces are correct and its weighted slope is the constant $T/R(1)$, so the added weighted slope integrates against $v'$ to zero for every zero-trace test. An affine function of $x$ would generally disturb the flux at a seam.
:::
::::

:::: exercise Reciprocity {#ex-7-3} ★★★
For two interior points $c,d$, let $u_c,u_d$ be the respective unit-source solutions with zero endpoints. Prove $u_c(d)=u_d(c)$ without the resistance formula.
::: solution nocheck
Test the equation for $u_c$ with $u_d$ and conversely. The common integral $\int_0^1 k u_c'u_d'$ equals both point values. This uses symmetry of the form and the same conductivity in both experiments.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the jump of $ku'$ at a positive point source?
- [ ] $P$
- [ ] $0$
- [x] $-P$
> The current is minus the weighted slope.

? At a source-free material seam, what remains continuous under perfect contact?
- [x] Temperature and current
- [ ] Always the slope and the conductivity
- [ ] Only the second derivative
> Perfect contact and the local balance supply separate conditions.

? What gives the total resistance of consecutive segments of lengths $h_i$?
- [ ] $\sum_i h_i k_i$
- [x] $\sum_i h_i/k_i$
- [ ] $\sum_i k_i/h_i$
> Add the temperature drops for a common current.
```
