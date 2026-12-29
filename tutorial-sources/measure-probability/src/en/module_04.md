---
title: Conditional expectation
part: 2
minutes: 105
needs: Modules 1–3, Radon–Nikodym densities and the Cauchy–Schwarz inequality
lead: Given only a coarse reading or an exact continuous measurement, what is the best prediction you can make? Turn a ratio of probabilities into an integral identity.
goals:
  - Construct conditional expectation and prove uniqueness up to null sets
  - Prove the tower property, conditional Jensen inequality and projection identity
  - Interpret a conditional prediction when an exact reading has probability zero
---

## Predict from a partial record {#partition}

A lab observes a quantity $X$ but initially reports only a group label. On group $A$ of positive probability the natural prediction is $E[X\mathbf1_A]/P(A)$. Multiplying back by $P(A)$ reveals a property that survives beyond finite partitions. On every group, the predicted and actual totals agree in expectation.

Let $\mathcal G\subseteq\mathcal F$ be the sigma-algebra of information available to the predictor. For an integrable $X$, a **conditional expectation** $Y=E[X\mid\mathcal G]$ is an integrable $\mathcal G$-measurable random variable satisfying

$$
\int_A Y\,dP=\int_A X\,dP\qquad(A\in\mathcal G).
$$

The measurability requirement says the prediction can be made with the information provided. The integral identity says every error test using an available event has mean zero. Taking $A=\Omega$ gives $E[Y]=E[X]$. The condition for the whole space alone would permit the constant $E[X]$ even when the observation reveals the exact value.

::: example A two-group report
Four outcomes have probabilities $(1,2,3,2)/8$ and values $(0,3,4,10)$. The label separates the first two from the last two. The first conditional mean is $(0+6)/3=2$, the second is $(12+20)/5=32/5$. The random variable $Y$ therefore takes the four values $(2,2,32/5,32/5)$. Its mean is $19/4$, equal to that of $X$.
```check
p_=Matrix([1,2,3,2])/8
X_=Matrix([0,3,4,10])
Y_=Matrix([2,2,Rational(32,5),Rational(32,5)])
for group_ in [[0,1],[2,3]]:
    same(sum(p_[i_]*(X_[i_]-Y_[i_]) for i_ in group_),0)
same(p_.dot(X_),Rational(19,4))
same(p_.dot(Y_),p_.dot(X_))
```
:::

## Where the random variable comes from {#existence}

For $X\ge0$ integrable, define the finite measure $\nu(A)=\int_A X\,dP$ on $(\Omega,\mathcal G)$. It is absolutely continuous with respect to $P$ restricted to $\mathcal G$. By the [finite Radon–Nikodym theorem](../measure-theory/module_08_EN.html#rn), it has a nonnegative $\mathcal G$-measurable density $Y$. The defining equation for the density is exactly our integral identity. Finiteness of $\nu(\Omega)$ gives integrability of $Y$.

For signed $X$ apply the argument to $X^+$ and $X^-$ and subtract. For uniqueness, if $Y,Z$ both work, the event $A=\{Y>Z\}$ lies in $\mathcal G$ and $\int_A(Y-Z)\,dP=0$. Its integrand is positive there, forcing $P(A)=0$. Interchanging the variables gives equality almost surely. A particular representative is called a **version**. In what follows identities of conditional expectations are understood almost surely.

## Derive the working rules from the tests {#tools}

**Linearity and order.** Take the same linear combination of both sides of the defining identity and use uniqueness. Positivity follows from the density construction. Applying positivity to a difference proves monotonicity. In particular $\lvert E[X\mid\mathcal G]\rvert\le E[\lvert X\rvert\mid\mathcal G]$ and taking expectations shows conditioning cannot increase the $L^1$ norm.

**Take out what is known.** For bounded $\mathcal G$-measurable $H$,

$$
E[HX\mid\mathcal G]=H E[X\mid\mathcal G].
$$

First prove it for $H=\mathbf1_B$, $B\in\mathcal G$, by testing on $A\cap B$. Add to obtain simple functions, then approximate any bounded measurable $H$ by uniformly bounded simple functions and use dominated convergence. In particular $E[HX]=E[HY]$.

**Tower property.** If $\mathcal H\subseteq\mathcal G$, every test in $\mathcal H$ is also available in $\mathcal G$. Thus

$$
E[E[X\mid\mathcal G]\mid\mathcal H]=E[X\mid\mathcal H].
$$

In the reverse order, $E[X\mid\mathcal H]$ is already $\mathcal G$-measurable, so conditioning it on $\mathcal G$ leaves it unchanged. This reasoning uses nesting. For two unrelated reports a second averaging step may lose or distort information.

**Independence.** If $X$ is independent of $\mathcal G$, the constant $E[X]$ passes every test because $E[X\mathbf1_A]=E[X]P(A)$. The factorisation follows first for indicator functions of $X$ and then by simple approximation. The converse for just one conditional moment generally fails.

## Why squared error selects this prediction {#prediction}

::: theorem Conditional Jensen inequality
If $\varphi:\mathbb R\to\mathbb R$ is convex and $X,\varphi(X)$ are integrable, then $\varphi(E[X\mid\mathcal G])\le E[\varphi(X)\mid\mathcal G]$ almost surely.
:::

At every rational point choose a supporting affine line $a_rx+b_r$ below $\varphi$, touching it at $r$. Such a slope can be chosen between the left and right derivatives. These lines have supremum $\varphi$ everywhere. To see this, approach any point by rationals. On a small interval the supporting slopes are bounded by secant slopes to two fixed points further out, so the supporting values converge to the function value by continuity. Apply order and linearity to each line, then take the supremum. Countability lets us remove one null set for all comparisons.

Take $\varphi(x)=x^2$. For $X\in L^2$ the prediction $Y$ belongs to $L^2$. If $Z$ is any $\mathcal G$-measurable square-integrable alternative, the test identity gives $E[(X-Y)(Y-Z)]=0$. For unbounded $Y-Z$, clip it at $\pm K$, apply the bounded test and pass to the limit by Cauchy–Schwarz and convergence of the clipped variable in $L^2$. Expand the square to get

$$
E[(X-Z)^2]=E[(X-Y)^2]+E[(Y-Z)^2].
$$

Only $Z=Y$ almost surely attains the minimum. In the geometry of $L^2$ this is **orthogonal projection** onto the subspace of predictions based on $\mathcal G$. Choosing $Z=E[X]$ also gives the law of total variance.

::: compute Check a prediction against every available event
Return to the four outcomes. Compute the prediction in each group from the weighted totals, then compare the error of the constant prediction with the two terms in the projection identity.
```python
from fractions import Fraction as F

p = [F(x, 8) for x in (1, 2, 3, 2)]
x = [0, 3, 4, 10]
groups = [(0, 1), (2, 3)]

def average(indices):
    return sum(p[i]*x[i] for i in indices)/sum(p[i] for i in indices)

y = [None]*4
for group in groups:
    for i in group:
        y[i] = average(group)
    assert sum(p[i]*(x[i]-y[i]) for i in group) == 0
z = [average(range(4))]*4

def loss(a, b):
    return sum(w*(u-v)**2 for w, u, v in zip(p, a, b))

print(*y)
print(loss(x, z), loss(x, y), loss(y, z))
assert loss(x, z) == loss(x, y) + loss(y, z)
```
```output
2 2 32/5 32/5
171/16 123/20 363/80
```
The two group identities imply the identity on every union of groups. Try grouping the first and last observations together and the two middle ones together. The overall constant is unchanged. Does this new partition explain more of the variance?
:::

## Condition on an exact continuous reading {#continuous}

Write $E[X\mid U]$ for $E[X\mid\sigma(U)]$. On the triangle $0<x<u<1$ let $(X,U)$ have joint density two. The marginal density of $U$ is $2u$ for $0<u<1$. We propose $Y=U/2$. For every Borel set $B$, use [iterated integration](../measure-theory/module_07_EN.html#tonelli) to test the event $\{U\in B\}$.

$$
E[X\mathbf1_{\{U\in B\}}]=\int_{B\cap(0,1)}\int_0^u 2x\,dx\,du=\int_{B\cap(0,1)}(u/2)(2u)\,du.
$$

This is $E[Y\mathbf1_{\{U\in B\}}]$, proving the prediction. The function $u\mapsto u/2$ is a natural continuous version. Assigning a different value at $u=1/2$ would give the same conditional expectation almost surely since $P(U=1/2)=0$. A particular prediction at a single null input reflects the chosen version. The defining event tests cannot determine it uniquely.

## Exercises {#exercises}

:::: exercise A conditional second moment {#ex-4-1} ★
In the triangle example find $E[X^2\mid U]$ and $\operatorname{Var}(X\mid U)$. Check that the first gives the unconditional second moment.
::: solution
The test integral has inner value $\int_0^u2x^2\,dx=2u^3/3$. Dividing by $2u$ on the open support gives $U^2/3$. Subtracting $(U/2)^2$ gives variance $U^2/12$. Integrating the second moment against the marginal density gives $1/6$.
```check
second_=integrate(2*x**2,(x,0,u))/(2*u)
same(second_,u**2/3)
same(second_-(u/2)**2,u**2/12)
same(integrate(second_*2*u,(u,0,1)),Rational(1,6))
```
:::
::::

:::: exercise A constant conditional mean with dependence {#ex-4-2} ★★
Take $X$ uniform on $\{-2,-1,1,2\}$ and observe $U=\lvert X\rvert$. Compute the conditional mean. Are the variables independent?
::: solution
Each magnitude leaves two equally likely opposite signs, so $E[X\mid U]=0=E[X]$. Yet $P(X=2\mid U=1)=0$ and $P(X=2)=1/4$. The conditional second moment $U^2$ also varies.
```check
for d_ in (1,2):
    same((-d_+d_)/2,0)
    same(((-d_)**2+d_**2)/2,d_**2)
```
:::
::::

:::: exercise Two independent measurements and their sum {#ex-4-3} ★★★
Let $X,Y$ be independent with the same integrable law. Show $E[X\mid X+Y]=(X+Y)/2$ without using densities.
::: solution nocheck
Put $S=X+Y$. Swapping $X,Y$ preserves the joint law and leaves $\{S\in B\}$ unchanged for every Borel $B$. Thus $X$ and $Y$ have the same integrals on those events. Their conditional expectations given $S$ coincide by uniqueness and add up to $S$ by linearity.
:::
::::

## Check yourself {#quiz}

```quiz
? Which two properties identify an integrable conditional expectation?
- [x] Measurability with respect to the available information and the integral tests
- [ ] The correct unconditional mean alone
- [ ] Independence of the observation
> Only the first combines availability and agreement on all observed events.

? What does the tower property require here?
- [ ] Independent reports
- [ ] A finite sample space
- [x] Nested information
> The coarser tests are also tests for the finer sigma-algebra.

? What can be changed in a version of a conditional mean?
- [ ] Its value on any event of small positive probability
- [x] Its value on an observed null event while preserving measurability
- [ ] The sigma-algebra without revisiting the tests
> Integrals cannot distinguish versions that agree almost surely.
```
