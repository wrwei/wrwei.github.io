---
title: Design matrices and estimable effects
part: 1
minutes: 80
needs: Column spaces, null spaces, orthogonal projections and expectations
lead: Six adhesive strips produce a unique fitted mean for each setting, yet a software package could report infinitely many different coefficients. Decide which comparisons the data can support.
goals:
  - Translate a scientific question into a design matrix and a target quantity
  - Separate the uniqueness of fitted values from that of coefficients
  - Prove and apply a criterion for estimability, including a confounded design
---

## What should a coefficient mean? {#question}

A workshop is testing how strongly a label sticks to a smooth surface. The response is the force in newtons required to peel off a standard strip. Three strips receive press setting A and three receive B. These observations and the later workshop experiments are synthetic.

| Setting | Strip forces (N) | Sample mean (N) |
|---|---|---|
| A | 8, 10, 12 | 10 |
| B | 11, 13, 15 | 13 |

Before fitting anything, decide what a useful result would look like. The workshop wants the **difference in mean force** at the two settings, in the direction B minus A. Call it $\Delta=\mu_B-\mu_A$. The observed difference is 3 N. Whether this can be attributed to changing the press will depend on how the strips were assigned. For now, our target is the difference between the two conditional means.

Stack the responses into a column $Y$ and let $X$ have one row per observation. A **linear model** specifies a conditional mean and an error term.

$$
Y=X\beta+\varepsilon,\qquad E[\varepsilon\mid X]=0,\qquad E[Y\mid X]=X\beta.
$$

We condition on the design throughout. With a fixed design this simply means repeating the response measurements under the same settings. With random predictors, the zero conditional mean is a substantive assumption. Linearity refers to the unknown coefficients. A column containing the square of a measured temperature still enters linearly when multiplied by its own coefficient. No assumption on variances or normality is needed yet.

## Two ways to describe two means {#coding}

Write $d_A,d_B$ for the indicator columns of the two settings. In **cell means coding**, each row selects one mean. In **reference coding**, use A as the reference and set the second column to one for B.

$$
\begin{aligned}X_{\rm cell}\beta_{\rm cell}&=[d_A\ d_B]\begin{pmatrix}\mu_A\\\mu_B\end{pmatrix},\\X_{\rm ref}\beta_{\rm ref}&=[\mathbf1\ d_B]\begin{pmatrix}\mu_A\\\Delta\end{pmatrix}.\end{aligned}
$$

Since $d_A+d_B=\mathbf1$, these designs span the same set of response means. A linear combination of group means whose coefficients sum to zero is a **contrast**. The contrast $(-1,1)$ applied to the first coefficient vector is the second coordinate of the other. Coding changes how to read a coefficient. We check what it means by multiplying out one row for each setting.

::: example A change of unit or origin
Suppose the mean force at dwell time $x$ seconds follows $a+bx$. If we use $z=(x-5)/2$, it becomes $(a+5b)+2bz$. The new intercept is the mean at five seconds. The new slope measures the change for a two-second increase. Both designs specify the same mean at any given dwell time when coefficients are converted consistently.
```check
same((a+5*b)+2*b*(x-5)/2,a+b*x)
```
:::

## A unique fit even when coefficients drift {#projection}

Given observed values $y$, least squares chooses a vector $b$ minimising $\|y-Xb\|^2$. For a single group with proposed mean $m$, the identity below follows by adding and subtracting the sample mean and using $\sum_i(y_i-\bar y)=0$.

$$
\sum_{i=1}^n(y_i-m)^2=\sum_{i=1}^n(y_i-\bar y)^2+n(m-\bar y)^2.
$$

Thus our two fitted means are 10 and 13. Each group contributes $(-2)^2+0^2+2^2=8$ to the minimum residual sum of squares, abbreviated RSS. The same fit results for any coding that can represent all pairs of means.

In general let $\mathcal C$ be the column space of $X$. Choose a matrix $Q$ whose columns form an orthonormal basis for $\mathcal C$ and put $H=QQ^\mathsf T$. Then $H^\mathsf T=H$ and $H^2=H$. The **hat matrix** $H$ projects any response onto $\mathcal C$. Indeed $Hy$ is in that space and $Q^\mathsf T(y-Hy)=0$. The right triangle formed by any candidate fit and this projection gives

$$
\|y-Xb\|^2=\|y-Hy\|^2+\|Hy-Xb\|^2.
$$

Consequently every minimiser satisfies $Xb=Hy$. The fitted vector is unique. For more on this construction see [orthogonal projection](../linear-algebra/module_07_EN.html#projection) and [least squares](../linear-algebra/module_08_EN.html#least-squares).

Now add an intercept to the cell means design, using columns $\mathbf1,d_A,d_B$. Write the coefficients as $(b_0,b_A,b_B)$. We still predict $b_0+b_A$ and $b_0+b_B$. Adding any multiple of $v=(1,-1,-1)^\mathsf T$ to the coefficient vector leaves both predictions unchanged because $Xv=0$. The rank is two although there are three columns.

::: widget name=offset-split
Hold the two means at 10 and 13 and move the intercept. Which offsets change? Which difference stays fixed? Now change just one mean and compare RSS.
:::

::: compute Three equivalent coefficient vectors
Use the redundant design. Try an intercept of zero, the reference mean and the midpoint of the two means. Print the coefficients, RSS and estimated B-minus-A contrast.
```python
from statistics import mean

A, B = [8, 10, 12], [11, 13, 15]
for base in (0, mean(A), (mean(A)+mean(B))/2):
    a, b = mean(A)-base, mean(B)-base
    residuals = [y-base-a for y in A] + [y-base-b for y in B]
    rss = sum(r*r for r in residuals)
    print((base, a, b), rss, b-a)
```
```output
(0, 10, 13) 16 3
(10, 0, 3) 16 3
(11.5, -1.5, 1.5) 16.0 3.0
```
Choosing offsets that sum to zero selects the last row. That constraint is convenient for interpretation. It adds no observations.
:::

## Which linear questions survive? {#estimable}

::: theorem Estimability criterion
A target $c^\mathsf T\beta$ has an unbiased estimator of the form $w^\mathsf T Y$ for every $\beta$ exactly when $c$ is in the row space of $X$. Equivalently, $c^\mathsf T v=0$ for every $v$ with $Xv=0$. Such a target is **estimable**.
:::

**Proof.** The conditional expectation of the estimator is $w^\mathsf TX\beta$. Equality with the target for every coefficient vector requires and suffices that $X^\mathsf T w=c$. This is precisely membership in the row space. The row space is orthogonal to the null space, and their dimensions add to the number of columns by [rank–nullity](../linear-algebra/module_05_EN.html#rank-nullity). Thus the row space is the full orthogonal complement of the null space.

For our redundant design the difference uses $c=(0,-1,1)^\mathsf T$ with $c^\mathsf T v=0$. Assign weight $-1/3$ to each A observation and $1/3$ to each B observation to estimate it. The first coefficient alone uses $c=(1,0,0)^\mathsf T$ and fails the test. A software convention can assign it one value, yet a different convention can give an equally good fit.

## When two causes move together {#confounding}

Imagine that every A strip came from roll 1 and every B strip from roll 2. Add an indicator for roll 2 beside the setting B indicator. The two columns are identical. An additive model can estimate the **sum** of the setting and roll changes. Neither separate coefficient is estimable. This is **confounding** built into the design. Duplicating each row a hundred times leaves the same null space.

A useful next experiment applies both settings within each roll, with random allocation to strips. This creates comparisons at fixed roll and also lets us examine whether the difference depends on the roll. [Module 6](module_06_EN.html#blocks) develops that design.

## Exercises {#exercises}

:::: exercise A fitted mean as a linear combination {#ex-1-1} ★
With columns $\mathbf1,d_A,d_B$, write a coefficient vector $c$ for the mean at B and find weights on all six observations estimating it.
::: solution
Use $c=(1,0,1)^\mathsf T$. The average of the last three observations has weights $w=(0,0,0,1/3,1/3,1/3)^\mathsf T$, giving $X^\mathsf T w=c$. It estimates 13 N for this sample.
```check
X_=Matrix([[1,1,0]]*3+[[1,0,1]]*3)
w_=Matrix([0,0,0,1,1,1])/3
same(X_.T*w_,Matrix([1,0,1]))
same(w_.dot(Matrix([8,10,12,11,13,15])),13)
```
:::
::::

:::: exercise Remove one redundancy {#ex-1-2} ★★
Impose $b_A+b_B=0$. Find the unique least-squares coefficients and express the B-minus-A difference in terms of the B offset.
::: solution
Add the fitted equations to get $2b_0=23$. Hence $(b_0,b_A,b_B)=(11.5,-1.5,1.5)$. The B-minus-A difference is twice the B offset, namely 3 N.
```check
same(Matrix([[1,1,0],[1,0,1],[0,1,1]]).inv()*Matrix([10,13,0]),Matrix([23,-3,3])/2)
```
:::
::::

:::: exercise One new combination {#ex-1-3} ★★★
For columns intercept, B and roll 2, the only row types observed are $(1,0,0)$ and $(1,1,1)$. Would adding a B strip from roll 1 permit separate estimation under the additive model? Could we estimate a B-by-roll interaction too?
::: solution
Adding $(1,1,0)$ gives rank three, so both additive effects are estimable. But a product indicator B times roll 2 agrees with the roll 2 column on all observed rows. To identify their separate coefficients we also need A on roll 2.
```check
D_=Matrix([[1,0,0,0],[1,1,1,1],[1,1,0,0]])
same(D_[:,:3].rank(),3)
same(D_.rank(),3)
same(D_.col_join(Matrix([[1,0,1,0]])).rank(),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which feature makes a regression model linear here?
- [ ] Each predictor must be continuous.
- [x] The mean is linear in the unknown coefficients.
- [ ] The observed responses form a straight line.
> Known nonlinear transformations can be columns of the design.

? Which space must contain the difference between any two least-squares solutions for the same design and response?
- [ ] The column space of the design
- [ ] The row space of the design
- [x] The null space of the design
> The design maps their difference to zero.

? What can resolve a setting effect confounded with roll in this additive model?
- [x] Comparisons within a roll
- [ ] More observations of the same two combinations
- [ ] Reporting coefficients to more digits
> A new combination changes the row space.
```
