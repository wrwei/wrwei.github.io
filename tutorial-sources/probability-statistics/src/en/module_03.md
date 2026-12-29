---
title: Joint laws and conditional expectation
part: 1
minutes: 70
needs: Modules 1 and 2, sums and integrals
lead: Use queue information to predict lateness. Quantify the improvement and explain why even a perfect estimate of each group mean leaves some error.
goals:
  - Recover marginal and conditional laws from a joint table
  - Prove the laws of total expectation and total variance
  - Find the predictor that minimises expected squared error
---

## Two measurements on one request {#joint}

In a simplified system, an arriving request sees either zero or two jobs waiting. Call that queue length $Y$. Let $X=1$ if the request is late and $X=0$ otherwise. The entries below give **joint probabilities**, each for a pair of outcomes. We use a new example with a higher late rate than in Module 1.

|  | $Y=0$ | $Y=2$ | Total |
|---|---:|---:|---:|
| $X=0$ | $4/8$ | $2/8$ | $6/8$ |
| $X=1$ | $1/8$ | $1/8$ | $2/8$ |
| Total | $5/8$ | $3/8$ | $1$ |

Sum over the other coordinate to get a **marginal** law. To condition on $Y=2$, divide the entries of the second data column by $3/8$. This gives $P(X=1\mid Y=2)=1/3$. In the empty queue it is $1/5$. The two late cells have equal masses and different denominators.

For a joint density the corresponding operations are integration and division. Wherever $0<f_Y(y)<\infty$, a version of the conditional density is

$$
f_Y(y)=\int f_{X,Y}(x,y)\,dx,\qquad
f_{X\mid Y}(x\mid y)=\frac{f_{X,Y}(x,y)}{f_Y(y)}.
$$

Integrate over all $x$ compatible with the specified $y$. This density formula avoids division by the point probability $P(Y=y)$, which is zero for a continuous law.

## The variance we can explain {#variance}

The **conditional expectation** $m(y)=E[X\mid Y=y]$ averages $X$ in group $y$. Before observing the group, $m(Y)$ is itself random. For integrable $X$ and discrete $X,Y$, average the group means with their actual frequencies. Summing over groups of positive probability gives

$$
\begin{aligned}
E[m(Y)]&=\sum_y P(Y=y)\sum_x xP(X=x\mid Y=y)\\
&=\sum_{x,y}xP(X=x,Y=y)=E[X].
\end{aligned}
$$

This **law of total expectation** also holds with densities. For a binary outcome the group mean equals the probability of a one. We recover $(5/8)(1/5)+(3/8)(1/3)=1/4$.

::: theorem Law of total variance
For $E[X^2]<\infty$, define $\operatorname{Var}(X\mid Y)=E[(X-m(Y))^2\mid Y]$. Then

$$
\operatorname{Var}(X)=
E[\operatorname{Var}(X\mid Y)]+\operatorname{Var}(m(Y)).
$$
:::

::: proof
Write $X-E[X]=(X-m(Y))+(m(Y)-E[X])$. Square and average. Conditional on $Y$, the second term in parentheses is fixed, and the first has mean zero. Their product therefore has conditional mean zero and, by total expectation, mean zero. The two squares give the two terms above.
:::

::: example How much variation belongs to the queue?
A binary variable with mean $q$ has variance $q(1-q)$ because $X^2=X$. The average within-group variance is $(5/8)(1/5)(4/5)+(3/8)(1/3)(2/3)=11/60$. Subtracting from the total $3/16$ leaves only $1/240$ between groups. The conditional means differ, but only $1/45$ of the total variance is explained.
```check
w_=[Rational(5,8),Rational(3,8)]
m_=[Rational(1,5),Rational(1,3)]
av_=sum(wi*mi for wi,mi in zip(w_,m_))
within_=sum(wi*mi*(1-mi) for wi,mi in zip(w_,m_))
between_=sum(wi*(mi-av_)**2 for wi,mi in zip(w_,m_))
same(av_,Rational(1,4))
same([within_,between_],[Rational(11,60),Rational(1,240)])
same(between_/(within_+between_),Rational(1,45))
```
:::

Multiply each cell probability by 32 to construct a matching table of counts. For example, $32(4/8)=16$ requests finished on time with an empty queue. There are twenty with an empty queue, twelve with two jobs and eight late requests in total. Let $j$ of the eight late requests have a queue of two. The group means become $(8-j)/20$ and $j/12$. Exchange a late request from one group for an on-time request from the other. This keeps both marginal distributions fixed.

::: widget name=queue-variance
Start at four late requests in the second group. Move that count to three, then to eight. Compare the orange predictions for the group means, the constant rule and the rule predicting lateness whenever there is a queue. Which rule's error stays fixed?
:::

At $j=3$ both conditional probabilities equal $1/4$. Since $X$ is binary, that equality fixes both probabilities in each column, giving independence. At $j=8$ all late requests see a queue but four requests with a queue are still on time. Predicting lateness with certainty in that group is too strong.

## Why the conditional mean predicts best {#prediction}

For any square-integrable prediction $g(Y)$ based only on $Y$, decompose $X-g(Y)$ around $m(Y)$. The same zero cross term gives

$$
E[(X-g(Y))^2]
=E[(X-m(Y))^2]+E[(m(Y)-g(Y))^2].
$$

Only the second term changes with $g$. Its minimum is zero, attained exactly when $g(Y)=m(Y)$ with probability one. The best constant is $E[X]$, so the improvement over that constant equals the between-group variance. This conclusion depends on squared error. Under absolute error a conditional median is optimal.

::: compute Evaluate three prediction rules
Weight each squared error by its joint mass. The third rule confidently predicts that every request facing a queue will be late. How much does it cost?
```python
from fractions import Fraction as F

counts = {(0, 0): 4, (0, 2): 2, (1, 0): 1, (1, 2): 1}
for rule in ({0: F(1, 4), 2: F(1, 4)},
             {0: F(1, 5), 2: F(1, 3)},
             {0: 0, 2: 1}):
    risk = sum(F(n, 8) * (x - rule[y])**2
               for (x, y), n in counts.items())
    print(risk)
```
```output
3/16
11/60
3/8
```
:::

## Covariance and dependence {#covariance}

For variables of finite variance, $\operatorname{Cov}(X,Y)=E[XY]-E[X]E[Y]$. This follows by expanding the expectation of the product of centred values. Our table gives $2/8-(1/4)(3/4)=1/16$. Independence makes the joint law factor, so $E[XY]=E[X]E[Y]$. Zero covariance need not imply independence, even when one variable determines the other, as Exercise 2 shows.

### When a squared error and a decision disagree {#decision}

If the output must be a yes-or-no alarm, predicting the conditional probability is no longer an allowed action. In a group with late probability $q$, an alarm incurs expected cost $1-q$ if a false positive costs one. Silence costs $4q$ if a missed delay costs four. Therefore alarm for $q>1/5$, remain silent for $q<1/5$ and allow either action at equality. The original two-job queue calls for an alarm under these costs, even though its conditional late probability is below one half. The [decision lesson](../bayesian-statistics/module_04_EN.html#actions) develops this idea with more general losses.
```check
same(solve(1-x-4*x,x),[Rational(1,5)])
same(1-m_[1],Rational(2,3))
same(4*m_[1],Rational(4,3))
```

## Exercises {#exercises}

:::: exercise A mean of means {#ex-3-1} ★
What goes wrong if you average $1/5$ and $1/3$ with equal weights?
::: solution
The result is $4/15$. This answers a question about a population in which half the requests find an empty queue. Here the correct weight is $5/8$ and the result is $1/4$.
```check
same(sum(m_)/2,Rational(4,15))
```
:::
::::

:::: exercise A curved relationship {#ex-3-2} ★★
Let $U$ be uniform on $\{-1,0,1\}$ and $V=U^2$. Find the covariance. Are $U,V$ independent?
::: solution
Symmetry gives $E[U]=E[U^3]=0$, so the covariance is zero. Yet $P(V=0\mid U=0)=1$ differs from $P(V=0)=1/3$. The variables are dependent.
```check
vals_=[-1,0,1]
same([sum(i_**k_ for i_ in vals_) for k_ in [1,3]],[0,0])
same(Rational(vals_.count(0),3),Rational(1,3))
```
:::
::::

:::: exercise A triangular joint density {#ex-3-3} ★★★
Suppose $f_{X,Y}=2$ on $0<x<y<1$ and zero elsewhere. Find $E[X\mid Y=y]$ for $0<y<1$, then $E[X]$.
::: solution
The horizontal slice has length $y$, so $f_Y(y)=2y$ and the conditional density is $1/y$ on $(0,y)$. Its mean is $y/2$. Now integrate $(y/2)(2y)$ from zero to one to get $1/3$.
```check
same(integrate(x/y,(x,0,y)),y/2)
same(integrate(y/2*2*y,(y,0,1)),Rational(1,3))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity varies before we observe $Y$ in the queue example?
- [x] $E[X\mid Y]$
- [ ] $E[X]$
- [ ] $P(Y=0)$
> The conditional mean takes two different values according to the group.

? What does the between-group variance measure here?
- [ ] The probability of an empty queue
- [ ] The remaining prediction error using the conditional mean
- [x] The reduction in mean squared error over the best constant
> The within-group variance remains after using the group means.

? What does independence imply for variables with finite variances?
- [ ] Equal means
- [x] Zero covariance
- [ ] Zero variances
> The expectation of the product factors into the product of the means.
```
