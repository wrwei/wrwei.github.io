---
title: Factorial designs and interactions
part: 3
minutes: 105
needs: Modules 1–4 and 6, orthogonality and confidence intervals
lead: Pressure and dwell time may reinforce each other. Learn to read a factorial contrast in physical units, decide how many independent runs are needed and see which effects disappear into one another when half the combinations are omitted.
goals:
  - Distinguish a simple effect, an average main effect and an interaction
  - Derive the precision of a balanced two-level factorial contrast
  - Find the aliases in a half fraction and plan follow-up runs
---

## Vary both controls together {#four}

The press has two factors, pressure $A$ and dwell time $B$. Code low pressure as $a=-1$ and high pressure as $a=1$. Similarly $b=-1,1$ represent short and long dwell. A full **factorial design** includes every combination. With two levels per factor this gives four cells. The signs label settings. Randomise the order of the actual runs.

Consider these pilot mean forces, in newtons, from a new trial. Within subscripts the first sign refers to pressure.

| Setting | $a$ | $b$ | $ab$ | Mean force |
|---|---:|---:|---:|---:|
| Low, short | $-1$ | $-1$ | $1$ | 10 |
| High, short | $1$ | $-1$ | $-1$ | 12 |
| Low, long | $-1$ | $1$ | $-1$ | 11 |
| High, long | $1$ | $1$ | $1$ | 19 |

The estimated pressure effect at short dwell is $12-10=2$. At long dwell it is $19-11=8$. Each is a **simple effect**, a comparison holding the other factor fixed. Their average, 5 N, is the equally weighted pressure **main effect**. Their difference, 6 N, is the **difference of differences**. The fact that the pressure comparison changes with dwell time is an **interaction** on the force scale.

Changing one factor at a time from the low-short baseline would observe the first three cells. An additive model would predict $10+2+1=13$ in the last cell. Its six-newton prediction error equals the difference of differences. The missing fourth cell is precisely what would let us check additivity.

## Which factor of two? {#coding}

Represent the four population means by

$$
\mu_{ab}=\beta_0+\beta_A a+\beta_B b+\beta_{AB}ab.
$$

The intercept column together with the three sign columns $a,b,ab$ are mutually orthogonal and each has squared length 4. Thus this is a full-rank re-expression of four unrestricted means. Multiply each mean by a column's sign and average to recover its coefficient. For instance, $\beta_{AB}=(\mu_{--}-\mu_{+-}-\mu_{-+}+\mu_{++})/4$.

Holding $b$ fixed, changing $a$ from minus to plus alters the mean by $2\beta_A+2b\beta_{AB}$. Averaging over $b$ gives $2\beta_A$. Subtracting the short-dwell effect from the long-dwell effect gives $4\beta_{AB}$. In this course the **factorial interaction effect** compares the average of the two cells with $ab=1$ to the average of the two with $ab=-1$. Thus it equals $2\beta_{AB}$, half the difference of differences. Always state the convention.

::: compute Recover all four cell means
Project the data onto the sign columns. Reconstruct each fitted mean as a check, and compare the fitted coefficients with the effects.
```python
from statistics import mean

settings = [(-1,-1), (1,-1), (-1,1), (1,1)]
rows = [(1,a,b,a*b) for a,b in settings]
forces = [10, 12, 11, 19]
coeff = [mean(sign*y for sign,y in zip(col, forces))
         for col in zip(*rows)]
reconstructed = [sum(s*c for s,c in zip(row, coeff)) for row in rows]
print(coeff)
print([2*c for c in coeff[1:]])
print(reconstructed)
assert reconstructed == forces
```
```output
[13, 2.5, 2, 1.5]
[5.0, 4, 3.0]
[10.0, 12.0, 11.0, 19.0]
```
The overall mean is 13 N. Pressure and dwell main effects are 5 and 4 N. The interaction effect is 3 N. An exact reconstruction was inevitable for four means and four independent columns. It does not estimate the uncertainty.
:::

## Spend the run budget {#precision}

Suppose each cell has $r$ independent runs and all $4r$ errors are independent with common variance $\sigma^2$. The design satisfies $X^\mathsf T X=4rI_4$. Each fitted coefficient has variance $\sigma^2/(4r)$ and the coefficients have zero pairwise covariance. For each factorial effect, multiplying the corresponding coefficient by two gives variance $\sigma^2/r$. The difference of differences has four times that variance.

::: example Planning a half-width
For planning assume Gaussian errors and a known $\sigma=2$ N. A single prespecified main effect has a 95% interval with half-width approximately $1.96(2)/\sqrt r$. To keep this below 1 N, choose $r\ge16$, or at least 64 runs. If $\sigma$ must be estimated, a t interval has random width. A planning value from a pilot study cannot guarantee the final precision.
```check
same(ceiling((Rational(196,100)*2)**2),16)
```
:::

When $r=1$, the full model has zero residual degrees of freedom. Fitting an additive model frees one degree of freedom, but its residual contains the interaction signal if that signal exists. Treating it as pure measurement noise requires a substantive assumption. Replicate whole assigned runs or obtain credible independent precision information.

## What is lost in half a design? {#fraction}

Add a third two-level factor, surface preparation $C$. A full experiment has eight combinations. With only four runs available, one option is the **half fraction** defined by $c=ab$. The columns for $A$ and $B$ remain orthogonal. However, on these four rows the product $abc=1$ and the following columns agree identically.

$$
a=bc,\qquad b=ac,\qquad c=ab,\qquad 1=abc.
$$

These are **aliases**. In a full model containing every interaction, the coefficient read from the $a$ column in this fraction estimates $\beta_A+\beta_{BC}$. Assuming $\beta_{BC}=0$ would allow a simpler interpretation. The four observations cannot check that assumption. This is the [estimability criterion](module_01_EN.html#estimable) again.

A follow-up **foldover** with $c=-ab$ reverses each alias sign. The second $a$ coefficient estimates $\beta_A-\beta_{BC}$. Averaging the two coefficients recovers the main coefficient, and differencing then halving recovers the interaction coefficient. If all four new runs occur on another day, a constant day shift is confounded with $abc$. A change in factor effects between days is more serious, so document the run order and choose blocks before collecting data.

## Exercises {#exercises}

:::: exercise A crossover {#ex-7-1} ★
Suppose the simple pressure effects are $-3$ N at short dwell and $+3$ N at long dwell. Find the average pressure effect, factorial interaction effect and interaction coefficient.
::: solution
The average is zero. The difference of differences is 6 N. Thus the factorial interaction effect is 3 N and $\beta_{AB}=1.5$ N. Reporting only the main effect would conceal the sign reversal.
```check
same(solve([2*x-2*y+3,2*x+2*y-3],[x,y]),{x:0,y:Rational(3,2)})
```
:::
::::

:::: exercise Estimate uncertainty from repeats {#ex-7-2} ★★
With three independent runs per cell and residual mean square 9, give the residual degrees of freedom and the standard error of a main effect.
::: solution
There are $12-4=8$ residual degrees of freedom. The estimated effect variance is $9/3=3$, so the standard error is $\sqrt3$ N.
```check
same(4*3-4,8)
same(4*Rational(9,12),3)
```
:::
::::

:::: exercise Separate an alias pair {#ex-7-3} ★★★
The estimated **coefficients** on the $a$ column are 4 in the $c=ab$ fraction and 1 in the $c=-ab$ fraction. Estimate the A and BC factorial effects.
::: solution
The underlying coefficients are estimated as $(4+1)/2=2.5$ and $(4-1)/2=1.5$. The effects are twice these, 5 and 3.
```check
same(Matrix([[1,1],[1,-1]]).inv()*Matrix([4,1]),Matrix([5,3])/2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How many cells are in a full three-factor two-level design?
- [ ] Three
- [ ] Six
- [x] Eight
> Each factor independently doubles the number of combinations.

? How does a pressure coefficient translate to a main effect with sign coding?
- [ ] It is the main effect itself.
- [x] Double the coefficient.
- [ ] Divide by the number of observations.
> The pressure code moves from minus one to plus one.

? Why do we need an extra assumption to interpret the $a$ coefficient as the main coefficient in the $c=ab$ half fraction?
- [x] Some model columns agree on the chosen rows.
- [ ] The responses cannot be measured.
- [ ] The order must be alphabetical.
> An aliased pair contributes only a combined coefficient.
```
