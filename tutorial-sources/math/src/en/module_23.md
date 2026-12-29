## What averages and variation tell us about a joint model {#start}

A search checks up to four records. How many comparisons should we expect? If two searches run on related inputs, can we add their expected costs? Can we add their variances? These questions have different answers because the mean of a sum can be recovered from separate distributions, while its spread depends on how the costs move together. We will derive both rules, then use a four-cell joint table to explain why a good prediction depends on the information available and the loss we want to minimise.

**Before you start**

Review the random-variable and distribution definitions in [Module 22](module_22_EN.html#s1). The CS route uses the discrete examples and exercise alternatives. Integrals on the continuous route require [Module 17](module_17_EN.html#s1). The optional section on covariance matrices uses [Module 12](module_12_EN.html#s1), and the link to principal components revisits [Module 14](module_14_EN.html#s5). The labs use the Python standard library.

## Expectation and the cost of a search {#s1}

For a discrete random variable $X$ with finitely many possible values, the **expectation** $\E[X]=\sum_x x\,p_X(x)$ is a weighted average in the units of $X$. A fair Bernoulli variable has mean $1/2$ even though it takes only the values 0 and 1. To average a cost $g(X)$, we can reuse the input probabilities.

$$\E[g(X)]=\sum_x g(x)p_X(x).$$

Why does this work when several inputs give the same cost? Group all terms with $g(x)=y$. Their total contribution is $y\sum_{x:g(x)=y}p_X(x)=yP(g(X)=y)$, exactly the term that the distribution of the cost would supply. With two variables and a joint mass table the corresponding formula is $\E[g(X,Y)]=\sum_{x,y}g(x,y)p(x,y)$.

With countably many values, a finite expectation requires **absolute integrability**, $\E[\lvert X\rvert]=\sum_x\lvert x\rvert p_X(x)<\infty$. This ensures that regrouping the terms is legitimate. A nonnegative variable may have extended expectation $+\infty$. For signed values, write $X=X^+-X^-$ with $X^+=\max(X,0)$ and $X^-=\max(-X,0)$. If both parts have infinite means, the difference has no defined expectation. On the continuous route replace the sum by $\int_{\mathbb R}x f_X(x)\,dx$ for a variable with density, checking absolute integrability first.

To see **linearity**, work directly with the original outcomes. For constants $a,b$ and a finite model,

$$\begin{aligned}\E[aX+bY]&=\sum_\omega (aX(\omega)+bY(\omega))p_\omega\\&=a\sum_\omega X(\omega)p_\omega+b\sum_\omega Y(\omega)p_\omega\\&=a\E[X]+b\E[Y].\end{aligned}$$

We never split a joint probability into a product. Even two copies of the same variable satisfy the formula. The result extends to any finite sum of integrable variables. Pulling a nonlinear function through an expectation or factoring an expected product needs a separate argument.

::: worked title="Two average costs for the same search algorithm"
Suppose a key is present in a list of four records. A linear search tests the positions in order. Let $K$ be the first position containing the key. The probabilities for positions 1 through 4 are $1/2,1/4,1/8,1/8$, and the number of comparisons is $K$. Thus

$$\E[K]=1\cdot\frac12+2\cdot\frac14+3\cdot\frac18+4\cdot\frac18=\frac{15}{8}=1.875.$$

If the position were uniform, the mean cost would be $(1+2+3+4)/4=5/2$. The worst successful cost remains four comparisons. If searches fail with probability $0.2$ and a failed search scans every record, keeping the original conditional position law on success gives an overall mean of $0.8(15/8)+0.2(4)=2.3$.
:::

There is another way to account for the comparisons. The indicator $\mathbf1_A$ is one on $A$ and zero elsewhere, so $\E[\mathbf1_A]=P(A)$. A count $N=\sum_{i=1}^m\mathbf1_{A_i}$ therefore has mean $\sum_{i=1}^m P(A_i)$ even when the events overlap. The search makes comparison $k$ precisely when $K\ge k$. Its expected cost on success is therefore $1+1/2+1/4+1/8=15/8$.

For any nonnegative integer count, $\min(N,m)=\sum_{k=1}^m\mathbf1\{N\ge k\}$. Taking expectations gives $\E[\min(N,m)]=\sum_{k=1}^mP(N\ge k)$. The left side lies between $\sum_{n=0}^m nP(N=n)$ and $\E[N]$. As $m$ increases the lower bound tends to $\E[N]$, even if that expectation is infinite. Hence we obtain the **tail-sum formula**

$$\E[N]=\sum_{k=1}^{\infty}P(N\ge k).$$

A normalised model can have infinite mean. For positive integers $n$, let $P(X=n)=1/[n(n+1)]$. Each term equals $1/n-1/(n+1)$, so the first $N$ masses sum to $1-1/(N+1)$ and the total is one. The mean, however, is $\sum_{n\ge1}1/(n+1)$. In the block $2^j\le n<2^{j+1}$, each of the $2^j$ terms is at least $1/2^{j+1}$. Each block contributes at least one half and there are infinitely many blocks.

If instead we assign half of each mass to $n$ and half to $-n$, both positive and negative parts have infinite mean. Every symmetric finite truncation cancels to zero, but choosing that order cannot define the population expectation.

The expectation belongs to the population model. A sample mean is a statistic calculated from observations. In the heavy-tailed example every finite sample has a finite average. This tells us nothing about finiteness of the population mean. Before interpreting a benchmark average, ask how inputs were sampled, whether failures were recorded, and which costs entered the average. Module 24 gives conditions under which sample means estimate population quantities reliably.

::: figure #fig-23-1
Expected comparisons can be calculated by averaging the position or by summing the chances of reaching each comparison.
:::

::: check
Must an expectation be an observable value? Does linearity require independence? Can a probability distribution have an infinite or undefined mean?
:::
::: answer
A fair bit never equals its mean $1/2$. Linearity follows by distributing a sum or integral, without any independence assumption. The positive telescoping example has infinite mean, and giving the magnitudes random fair signs makes the mean undefined.
:::

## Variance, moment existence and changes of scale {#s2}

Suppose $\E[X^2]<\infty$. Then $\E[\lvert X\rvert]$ is finite too, since $2\lvert x\rvert\le1+x^2$. Put $\mu=\E[X]$. The **variance** is the mean squared distance from the mean. Expanding and applying linearity gives

$$\begin{aligned}\operatorname{Var}(X)&=\E[(X-\mu)^2]\\&=\E[X^2]-2\mu\E[X]+\mu^2\\&=\E[X^2]-\mu^2\ge0.\end{aligned}$$

The raw second moment measures the mean squared distance from zero. Variance measures spread around the centre. If we measure a duration in seconds, variance has units of seconds squared. The **standard deviation** $\sigma=\sqrt{\operatorname{Var}(X)}$ returns us to seconds.

A zero variance means $X=\mu$ **almost surely**, that is, with probability one. To prove it, consider $A_k=\{\lvert X-\mu\rvert\ge1/k\}$ for each positive integer $k$. Then $\operatorname{Var}(X)\ge P(A_k)/k^2$. If the variance vanishes, every one of these events has probability zero. Their countable union is exactly $\{X\ne\mu\}$, so that event has probability zero too. The converse follows directly from the definition. A short sample with no visible variation cannot by itself prove that the population variance vanishes.

If $Y=aX+b$, then $\E[Y]=a\mu+b$ and $Y-\E[Y]=a(X-\mu)$. Squaring gives $\operatorname{Var}(Y)=a^2\operatorname{Var}(X)$. Adding a constant changes location, while multiplying by $a$ scales the standard deviation by $\lvert a\rvert$. Thus when $\sigma>0$, the standardised variable $Z=(X-\mu)/\sigma$ has mean zero and variance one. A standardised fair bit still has only two values, so this operation alone cannot turn it into a Gaussian.

::: worked title="Squaring before and after averaging a binary observation"
For $X\sim\operatorname{Bernoulli}(p)$ we have $X^2=X$ on every outcome. Therefore $\E[X^2]=\E[X]=p$ and $\operatorname{Var}(X)=p-p^2=p(1-p)$. At $p=0.3$, the average of the squares is $0.3$, while the square of the average is $0.09$. The gap $0.21$ is exactly the variance. The transformed variable $Y=2X+5$ has mean $5.6$ and variance $4(0.21)=0.84$. As a check, it takes values 5 and 7, so we could also use the two weighted squared distances from its new mean.
:::

A finite mean alone cannot ensure finite variance. Set $p_n=c/n^3$ for positive integers, with $c$ chosen to normalise the sum. In the block from $2^j$ to $2^{j+1}-1$, the sum of $1/n^3$ is at most $2^{-2j}$. This geometric bound proves that the normalising constant exists. The same blocks of $1/n^2$ have sum at most $2^{-j}$, so the mean is finite. The second moment is $c\sum_{n\ge1}1/n$, which diverges. Far enough out, $(n-\mu)^2\ge n^2/4$, so the centred second moment diverges as well.

**Continuous route.** A uniform draw on $(-1,1)$ has zero mean by symmetry. The second and fourth moments are $\int_{-1}^1x^2/2\,dx=1/3$ and $\int_{-1}^1x^4/2\,dx=1/5$. For an exponential wait of rate $\lambda>0$, integrate by parts using $dv=\lambda e^{-\lambda x}dx$. The boundary term at infinity vanishes because $x^k e^{-\lambda x}\to0$ for fixed positive integer $k$. For $k=1,2$,

$$\E[X^k]=\frac{k}{\lambda}\E[X^{k-1}].$$

Starting with $\E[1]=1$, this gives mean $1/\lambda$, second moment $2/\lambda^2$ and variance $1/\lambda^2$. A normal law $N(\mu,\sigma^2)$ has mean $\mu$ and variance $\sigma^2$. The scale here is the standard deviation.

For an empirical distribution, divide the sum of squared deviations from the sample mean by $N$. If instead the goal is an unbiased estimate of population variance from independent, identically distributed observations with finite variance, use $N-1$ when $N>1$. Lab 3 shows both scales and Module 25 will derive the correction. Merely changing the denominator cannot remove bias from the sampling design or make an infinite population moment finite.

The identity $\E[X^2]-\E[X]^2$ can suffer severe numerical cancellation. Consider two equally likely readings $10^9-1$ and $10^9+1$. The mean is $10^9$, and the deviations are exactly $-1$ and $1$. The variance is one. Computing it instead as $(10^{18}+1)-10^{18}$ risks losing the entire answer in double precision. Subtract the mean from the observations before accumulating the squares and check any unexpected negative result.

::: check
How do the units of variance differ from those of standard deviation? Does standardisation produce a Gaussian distribution? Can a finite mean coexist with infinite variance?
:::
::: answer
Variance has squared units. Standard deviation has the original units. A standardised bit remains discrete. The probabilities proportional to $1/n^3$ give a finite mean and infinite variance.
:::

## Joint, marginal and conditional distributions {#s3}

To find the distribution of a sum of costs, we need to know which values can occur together and with what probabilities. A joint PMF $p(x,y)=P(X=x,Y=y)$ records every pair. Its entries are nonnegative and sum to one. A row total gives $p_X(x)=\sum_y p(x,y)$, and a column total gives $p_Y(y)=\sum_xp(x,y)$. The margins forget how the mass was divided among cells. Independence specifies one particular division, $p(x,y)=p_X(x)p_Y(y)$ for **every** pair, including those with zero joint probability.

::: worked title="Four cells determine the moments we need"
The table uses rows for $X$ and columns for $Y$. Each of the four interior entries is a joint probability.

| | $Y=0$ | $Y=2$ | Row total |
|---|---:|---:|---:|
| $X=0$ | $1/2$ | $1/4$ | $3/4$ |
| $X=1$ | $1/8$ | $1/8$ | $1/4$ |
| Column total | $5/8$ | $3/8$ | $1$ |

The last column gives $\E[X]=1/4$. The last row gives $\E[Y]=2(3/8)=3/4$. Only one cell contributes to the product, so $\E[XY]=2(1/8)=1/4$. Squaring each coordinate gives $\E[X^2]=1/4$ and $\E[Y^2]=4(3/8)=3/2$. Subtracting the squares of the means gives variances $3/16$ and $15/16$.

Check independence at the bottom right interior cell. Its mass is $1/8$, whereas the product of the corresponding margins is $(1/4)(3/8)=3/32$. This single discrepancy proves dependence.
:::

To condition on a column, keep only that column and divide by its total. Whenever $p_Y(y)>0$,

$$p_{X\mid Y}(x\mid y)=\frac{p(x,y)}{p_Y(y)}.$$

In the first column $P(X=1\mid Y=0)=(1/8)/(5/8)=1/5$. In the second $P(X=1\mid Y=2)=(1/8)/(3/8)=1/3$. Although the two numerators match, the smaller column total makes the second conditional probability larger. A column of total zero supplies no such ratio. Assigning a conditional distribution there as part of a model would leave the original table unchanged.

For independent integrable discrete variables $X,Y$, replacing the joint mass by a product gives

$$\begin{aligned}\E[XY]&=\sum_{x,y}xy\,p_X(x)p_Y(y)\\&=\left(\sum_x x p_X(x)\right)\left(\sum_y y p_Y(y)\right)\\&=\E[X]\E[Y].\end{aligned}$$

With countable supports we can first apply the nonnegative argument to $\lvert X\rvert$ and $\lvert Y\rvert$. It gives $\E[\lvert XY\rvert]=\E[\lvert X\rvert]\E[\lvert Y\rvert]<\infty$, justifying the rearrangement. The same reasoning works with densities. One product equality alone is much weaker than factorisation of the whole joint distribution.

**Continuous route.** A joint density $f(x,y)$ is nonnegative and integrates to one over the plane. Integrate out the first variable to obtain $f_Y(y)=\int_{\mathbb R} f(x,y)\,dx$. For $0<f_Y(y)<\infty$, a conditional density is $f_{X\mid Y}(x\mid y)=f(x,y)/f_Y(y)$. It integrates to one over $x$. This specifies a version of the conditional law for almost every $y$ under the marginal distribution. The elementary event ratio would divide by $P(Y=y)=0$. Here we normalise a slice of the joint **density**.

Put constant density 2 on the triangle $0<x<y<1$ and zero elsewhere. Its area is $1/2$, so the total mass is one. A horizontal slice has width $y$, giving $f_Y(y)=2y$ for $0<y<1$. A vertical slice has height $1-x$, giving $f_X(x)=2(1-x)$ for $0<x<1$. The conditional density given an interior $y$ is $2/(2y)=1/y$ on $(0,y)$. Thus $X$ is conditionally uniform with mean $y/2$. The missing half of the unit square already rules out independence because both marginal densities are positive throughout their open intervals.

A joint law can also be a recipe for generating data. Sample $Y$ from its marginal and then sample $X$ from the conditional law for that particular $Y$. Multiplying the marginal by the conditional recovers the joint mass in a table or the joint density in the continuous example. If we want to simulate in reverse order, we must normalise rows instead of columns. In our finite table, for instance, $P(Y=2\mid X=1)=(1/8)/(1/4)=1/2$, quite different from $P(X=1\mid Y=2)=1/3$.

More variables bring further choices. Even specifying all pairwise tables may leave a higher-order interaction undetermined. The XOR example in Module 21 has exactly the same two-bit marginals as three independent fair bits but a different probability for three simultaneous ones. Keep this limitation in mind when reducing a joint table to a single measure of association.

::: figure #fig-23-2
Add row or column entries to marginalise. Divide by a positive row or column total to condition. Keep the joint cells for a product moment.
:::

::: check
Do marginal distributions determine the joint law? Which denominator normalises a conditional column? Does $\E[XY]=\E[X]\E[Y]$ suffice for independence?
:::
::: answer
Different joint laws can share the same margins. A column is normalised by its positive marginal probability. One product equality cannot ensure all pairs of values have the required joint masses.
:::

## Covariance, correlation and nonlinear dependence {#s4}

Suppose $X,Y$ have finite second moments and respective means $\mu_X,\mu_Y$. Their **covariance** is

$$\operatorname{Cov}(X,Y)=\E[(X-\mu_X)(Y-\mu_Y)]=\E[XY]-\mu_X\mu_Y.$$

The product is integrable because $2\lvert ab\rvert\le a^2+b^2$. Deviations on the same side of their respective means contribute positively. Opposite directions contribute negatively. These contributions can cancel even with a strong relationship. Covariance is symmetric, and shifting either variable leaves it unchanged. The units of covariance are the product of the two variables’ units. Factoring the constants out of the centred product gives $\operatorname{Cov}(aX+b,cY+d)=ac\operatorname{Cov}(X,Y)$.

Centre each term in a weighted sum and square the result. Each pair of distinct terms occurs twice. Taking expectations gives

$$\operatorname{Var}\left(\sum_i a_i X_i\right)=\sum_i a_i^2\operatorname{Var}(X_i)+2\sum_{i<j}a_i a_j\operatorname{Cov}(X_i,X_j)$$

for a finite collection with finite second moments. Pairwise zero covariances suffice to remove the cross terms. Independence is one way to ensure this. For a difference the covariance term changes sign. For a sum of two variables we obtain the following identity.

$$\operatorname{Var}(X+Y)=\operatorname{Var}(X)+\operatorname{Var}(Y)+2\operatorname{Cov}(X,Y).$$

In the table, $\operatorname{Cov}(X,Y)=1/4-(1/4)(3/4)=1/16$. Thus $\operatorname{Var}(X+Y)=3/16+15/16+2/16=5/4$. Dropping the covariance would give only $9/8$.

If both variances are positive, **correlation** $\rho=\operatorname{Cov}(X,Y)/(\sigma_X\sigma_Y)$ removes the units. To bound it, consider a prediction of one centred variable by a multiple of the other. For every real $t$,

$$0\le\E[((X-\mu_X)-t(Y-\mu_Y))^2]=\sigma_X^2-2t\operatorname{Cov}(X,Y)+t^2\sigma_Y^2.$$

Choosing $t=\operatorname{Cov}(X,Y)/\sigma_Y^2$ gives $\operatorname{Cov}(X,Y)^2\le\sigma_X^2\sigma_Y^2$, hence $\lvert\rho\rvert\le1$. A constant variable has covariance zero with any finite-variance variable, but its correlation is undefined because the denominator is zero.

::: worked title="A variable and its square can have zero covariance"
Let $X$ take $-1,0,1$ with equal probabilities and set $Y=X^2$. Then $\E[X]=0$, $\E[Y]=2/3$ and $\E[XY]=\E[X^3]=0$. The covariance is zero, and so is the correlation because both variances are positive. Yet $P(Y=0\mid X=0)=1$ while $P(Y=0)=1/3$. This proves dependence.

On the continuous route take $X$ uniform on $(-1,1)$ and again let $Y=X^2$. Symmetry again gives $\E[X]=\E[X^3]=0$. Here $\lvert X\rvert\le1/2$ is the very same event as $Y\le1/4$. Its probability is $1/2$, so the joint probability exceeds the product $1/4$. This argument avoids conditioning on a point of zero probability.
:::

Equality in the squared-residual argument has an exact interpretation. If $\lvert\rho\rvert=1$, then for the chosen $t$ the residual has mean square zero. It therefore vanishes almost surely. This gives $X-\mu_X=t(Y-\mu_Y)$ with a nonzero coefficient, and the sign of $t$ gives the sign of the correlation. A perfect nonlinear relation can instead yield a correlation of zero, as the square example shows.

Changing seconds to milliseconds multiplies covariance with an unchanged variable by 1,000 and leaves correlation alone. Negating one variable reverses the sign of the correlation. Conditioning on a group can change both quantities, as the mixture example in Module 21 suggests. A reported correlation should name the population, the variables and the direction in which each was coded. Its sign alone gives no causal conclusion.

Lab 2 compares a sample obeying the square relation with an independent reference sample. Both empirical covariances may be close to zero. Look at the residual $Y-X^2$ as well. For the square relation every residual vanishes exactly. A scatter plot suggests which calculation to try. A small sample covariance by itself cannot distinguish the two mechanisms.

One practical independence check is to choose a threshold event for each variable and compare the probability of their intersection with the product. A discrepancy in the model proves dependence. Agreement for only one pair of thresholds cannot prove independence. Section 7 explains a special case where a model assumption makes covariance much more informative.

::: check
When does independence give zero covariance? Is the reverse true? What happens to ordinary correlation if one variance vanishes?
:::
::: answer
Finite second moments suffice for the independent product argument. The square example disproves the converse. A zero standard deviation makes the correlation ratio undefined.
:::

## Conditional expectation, total expectation and total variance {#s5}

If you know which column of the table you are in, how should you predict $X$? For an integrable discrete variable, compute a separate conditional mean for each column with $p_Y(y)>0$.

$$m(y)=\E[X\mid Y=y]=\sum_x x\frac{p(x,y)}{p_Y(y)}.$$

Each $m(y)$ is a number. Before we observe $Y$, the prediction $\E[X\mid Y]=m(Y)$ is a **random variable**. It takes the value appropriate to the column we end up seeing. Changing its value on columns of probability zero has no effect on averages.

Average the column means using the column probabilities. Cancelling each denominator gives **total expectation**.

$$\E[m(Y)]=\sum_{y:\,p_Y(y)>0}p_Y(y)m(y)=\sum_{x,y}x p(x,y)=\E[X].$$

The residual $R=X-m(Y)$ has mean zero in every column of positive mass. Multiplying that column's residuals by a common number $h(y)$ leaves their weighted sum zero. Averaging over columns gives $\E[h(Y)R]=0$ whenever the product is integrable. This orthogonality will explain both total variance and the prediction rule.

::: worked title="How much variance remains after observing the column?"
In our table $X$ is binary, so each conditional mean is a success probability. We already found $m(0)=1/5$ and $m(2)=1/3$. The average is $(5/8)(1/5)+(3/8)(1/3)=1/4$. Within the two columns the Bernoulli variances are $4/25$ and $2/9$. Weight them to get

$$\E[\operatorname{Var}(X\mid Y)]=\frac58\frac4{25}+\frac38\frac29=\frac{11}{60}.$$

The conditional means themselves fluctuate around $1/4$, contributing

$$\operatorname{Var}(m(Y))=\frac58\left(\frac15-\frac14\right)^2+\frac38\left(\frac13-\frac14\right)^2=\frac1{240}.$$

Their sum $11/60+1/240=3/16$ recovers the full variance of $X$. In this example most of the variation remains even after we know the column.
:::

To prove the rule, suppose $\E[X^2]<\infty$. The column mean is square-integrable too, since nonnegativity of the conditional variance gives $m(y)^2\le\E[X^2\mid Y=y]$. Write $X-\E[X]=R+(m(Y)-\E[X])$, square and take expectations. The cross term vanishes by orthogonality with $h(Y)=m(Y)-\E[X]$. Within each column the average of the squared residuals is exactly the conditional variance. This proves the **law of total variance**.

$$\operatorname{Var}(X)=\E[\operatorname{Var}(X\mid Y)]+\operatorname{Var}(\E[X\mid Y]).$$

**The best squared-error prediction.** Compare $m(Y)$ with any square-integrable prediction $a(Y)$ based on the same information. Write $X-a(Y)=R+(m(Y)-a(Y))$ and apply the same argument.

$$\E[(X-a(Y))^2]=\E[R^2]+\E[(m(Y)-a(Y))^2].$$

The first term is the error of the conditional mean. The second is nonnegative and vanishes only when the predictions agree almost surely. Thus the conditional mean uniquely minimises mean squared error up to probability-zero changes. A fitted predictor must still learn this function from data. The theorem gives a target, while approximation and sampling determine how close the fitted predictor gets.

A different loss changes the question. For a binary target and a hard decision with equal error costs, predict one when the conditional success probability exceeds one half, predict zero below one half and choose either at a tie. In our table both probabilities are below one half. Observing the column reduces the minimum mean squared error by $1/240$ but never changes the best hard decision. For absolute error, a conditional median minimises the expected loss.

Independence makes $\E[X\mid Y]=\E[X]$ almost surely for integrable $X$. A constant conditional mean, however, leaves room for changing conditional distributions. In the three-point square example, given $Y=0$ the value of $X$ is surely zero. Given $Y=1$, it is equally likely to be either sign of one. Both conditional means are zero. Their conditional variances are zero and one.

**Averaging in stages.** Suppose $Z$ is a function of $Y$, so knowing the latter also reveals the former. Combine columns with the same $Z$ value and average their conditional means using the relative column probabilities inside that group. The factors cancel just as before, giving $\E[\E[X\mid Y]\mid Z]=\E[X\mid Z]$. The nesting matters. For instance, take $Y$ constant and $Z=X$ for a nonconstant integrable $X$. The left side is then the constant $\E[X]$, while the right side is $X$ itself.

**Continuous route.** The triangle in Section 4 gave $m(y)=y/2$ and $f_Y(y)=2y$ on the unit interval. Thus $\E[X]=\int_0^1(y/2)(2y)\,dy=1/3$. The marginal calculation $\int_0^1 2x(1-x)\,dx=1/3$ agrees. The same weighting idea works in both the table and the triangle, with integration replacing summation.

::: widget name=jointmoments
:::

In the explorer, set $c=P(X=1,Y=2)$ while keeping $P(X=1)=1/4$ and $P(Y=2)=3/8$. Complete the table using those margins. In row order the four masses are $3/8+c,3/8-c,1/4-c,c$, so nonnegativity requires $0\le c\le1/4$. Independence occurs at $c=3/32$. Try the endpoints as well. Which part of total variance must grow when the two conditional means move further apart?

::: figure #fig-23-3
Holding the margins fixed keeps total variance fixed. Greater separation of conditional means increases the between-group term and reduces the within-group term.
:::

::: check
Is $\E[X\mid Y]$ a number or a variable? Which weights give total expectation? Does a constant conditional mean prove independence?
:::
::: answer
It is the variable $m(Y)$, which supplies a number once the group is known. Weight by the marginal probabilities of $Y$. In the square example the conditional variance changes even though the conditional mean is constant.
:::

## Optional extension · Covariance matrices, Gaussian models and PCA {#s6}

The scalar results already give a simple geometric fact. Every finite weighted sum of variables with finite second moments has nonnegative variance, and it can be zero even when the individual variables vary. For example, if the second reading always equals half the first, twice the second minus the first is always zero. The matrix notation below collects all such statements.

**Vector route using Module 12.** Let $X\in\mathbb R^d$ be a random column vector whose coordinates have finite second moments. Write $\mu=\E[X]$ componentwise and define

$$\Sigma=\E[(X-\mu)(X-\mu)^{\mathsf T}].$$

Entry $(i,j)$ is $\operatorname{Cov}(X_i,X_j)$. The diagonal entries are variances and the matrix is symmetric.

A fixed vector $a$ defines a scalar linear combination $a^\mathsf{T}X$. For a unit vector this is the signed projection onto that direction. Pulling it inside the expectation gives

$$a^{\mathsf T}\Sigma a=\E[(a^{\mathsf T}(X-\mu))^2]=\operatorname{Var}(a^{\mathsf T}X)\ge0.$$

This proves that $\Sigma$ is **positive semidefinite** (PSD). Positive definiteness would require strict positivity for every nonzero direction. For $Y=AX+b$, the mean is $A\mu+b$. The centred vector is $A(X-\mu)$, so its outer product has a factor $A$ on the left and $A^{\mathsf T}$ on the right. Averaging yields $\operatorname{Cov}(Y)=A\Sigma A^{\mathsf T}$.

::: worked title="A singular covariance matrix still gives valid projection variances"
Give equal mass to the four centred records $(-2,-1),(-1,-0.5),(1,0.5),(2,1)$. Averaging the squared first coordinates gives $10/4=2.5$. The second coordinate is half the first, so the covariance and second variance are half and a quarter of this value.

$$C_4=\begin{pmatrix}2.5&1.25\\1.25&0.625\end{pmatrix}.$$

Project onto $a=(2,1)^{\mathsf T}/\sqrt5$. Every score is $\sqrt5/2$ times the first coordinate, giving variance $(5/4)(2.5)=3.125$. The perpendicular direction $(-1,2)^{\mathsf T}/\sqrt5$ gives zero on every record. This is a valid singular covariance matrix. Replacing the denominator four by three multiplies the matrix by $4/3$ and preserves these directions.
:::

For a centred data matrix $Z$ with $N$ observations as rows, the empirical covariance is $C_N=Z^{\mathsf T}Z/N$. The identity is algebraic and needs no sampling assumption. Without centring, the matrix records raw second moments. Independence becomes relevant when we use a sample to estimate a population matrix and ask what bias or error to expect.

**Principal components using Module 14.** For a unit vector $a$, the projected variance $a^{\mathsf T}C_Na$ is a weighted average of the eigenvalues in an orthonormal eigenbasis. The weights are the squared coordinates of $a$ and sum to one. The largest value is attained in a leading eigenvector direction. For a projection onto $k$ orthonormal directions, the top $k$ eigenvectors maximise the sum of the projected variances. A tie across the cutoff can make even the optimal subspace nonunique. This is a reconstruction criterion. A target label could still depend on a direction with very small variance. Fit the centre and directions on training records and reuse them on held-out records.

**Jointly Gaussian vectors.** A nondegenerate multivariate normal law has mean $\mu$ and symmetric positive definite covariance $\Sigma$. Its density is

$$f(x)=\frac{\exp\left(-\tfrac12(x-\mu)^{\mathsf T}\Sigma^{-1}(x-\mu)\right)}{(2\pi)^{d/2}\sqrt{\det\Sigma}}.$$

To see the scaling, take a vector $Z$ of independent standard normal variables and transform it by $X=\mu+AZ$ with $AA^{\mathsf T}=\Sigma$. Such a matrix $A$ exists because the eigenvalues of $\Sigma$ are positive. For example, for $\Sigma=Q\Lambda Q^\top$, take $A=Q\Lambda^{1/2}$. The coordinate volume factor is $\lvert\det A\rvert=\sqrt{\det\Sigma}$. A singular Gaussian law can still exist on a lower-dimensional affine subspace. It has no ordinary full-dimensional density of this form.

In the nondegenerate jointly Gaussian model, zero cross-covariance between two blocks makes $\Sigma$ block diagonal. Its inverse is block diagonal too, so the exponent splits into a sum. The determinant is the product of the two block determinants. Hence the density factors into the two marginal Gaussian densities, proving independence. This proof depends on the full joint form. Looking at one-dimensional histograms cannot establish it.

For a counterexample with Gaussian margins, take a standard normal $Z$ and an independent fair sign $S\in\{-1,1\}$. Set $X=Z$, $Y=SZ$. Symmetry gives both variables standard normal distributions, and $\E[SZ^2]=\E[S]\E[Z^2]=0$, so the covariance matrix is the identity. But $\lvert Y\rvert=\lvert X\rvert$ always. The events $\lvert X\rvert\le1$ and $\lvert Y\rvert\le1$ coincide and have the same probability strictly between zero and one. They cannot be independent. All mass is concentrated on two lines in the plane, despite the positive definite covariance matrix.

::: figure #fig-23-4
A zero projected variance can reveal an exact linear relation. Large retained variance measures geometry and gives no automatic guarantee of useful prediction.
:::

Lab 3 revisits the variance shortcut using a variable copied exactly. Its optional second part checks both projections of the four-point example. Compare the table and projection calculations with Lab 2. In which case does a linear combination vanish? In which case does the residual $Y-X^2$ vanish? These two kinds of exact relationship have different consequences for covariance.

::: check
Why is a covariance matrix PSD? Can it be singular? Do Gaussian margins and zero covariance guarantee independence?
:::
::: answer
The quadratic form of a covariance matrix gives the variance of a linear combination, which is nonnegative. A constant linear combination with nonzero coefficients gives a null direction. The random-sign construction has Gaussian margins and zero covariance but dependent coordinates. Joint Gaussianity is the extra assumption used above.
:::

## Common misconceptions {#misconceptions}

| Claim | Repair |
|---|---|
| An expectation must be realised. | It is a weighted average, possibly outside the support. |
| Linearity requires independence. | Linearity holds for finite sums of integrable variables. |
| Finite mean guarantees finite variance. | Second-moment existence is separate. |
| Marginals determine dependence. | A joint law or coupling is still needed. |
| Zero correlation means independent. | A deterministic square relation disproves it. |
| Constant conditional mean means independent. | Conditional distributions can still change. |
| Every covariance matrix must be invertible. | It is PSD and may have null directions. |
| High PCA variance means useful prediction. | Reconstruction variance does not certify target relevance. |

## Three reproducible labs {#labs}

### Lab 1 · Exact joint moments and conditional decomposition {#lab1}

{{LAB:lab1}}

Predict the margins, $\E[XY]$ and both contributions to total variance. Compare $\operatorname{Var}(X+Y)$ with the sum of the two individual variances, then check the search-position model.

### Lab 2 · Zero covariance and nonlinear dependence {#lab2}

{{LAB:lab2}}

On the CS route use the three equiprobable values. On the AI route also derive the continuous square example using Module 17. Compare the sample covariances with the population result and inspect the scatter plot for a deterministic relation.

### Lab 3 · Variance errors and covariance geometry {#lab3}

{{LAB:lab3}}

Repair the shortcut for $Y=X$. In the optional vector section compare the projected variances with the eigenvalues using Modules 12 and 14. Explain why changing the denominator from $N$ to $N-1$ preserves the selected direction here.

## Fourteen exercises with full solutions {#exercises}

Complete Exercises 1–12, using the version for your route where given. Optional Exercises 13–14 add 35 minutes to the ten-hour core schedule.

::: exercise #e1 level=1 kind=calculation minutes=6
A successful linear search finds its key at positions 1 through 4 with probabilities $1/2,1/4,1/8,1/8$. Compute the expected number of comparisons and compare with a uniform position.
:::
::: solution
Weighting the positions gives $1/2+2/4+3/8+4/8=15/8$. The tail probabilities also sum to $1+1/2+1/4+1/8=15/8$. Uniform weighting gives $10/4=5/2$. The worst successful search takes four comparisons under either model.
:::

::: exercise #e2 level=1 kind=calculation minutes=6
For $X\sim\operatorname{Bernoulli}(0.3)$, compute $\E[X^2]$, $\operatorname{Var}(X)$ and $\operatorname{Var}(2X+5)$.
:::
::: solution
Because $X^2=X$, $\E[X^2]=0.3$. Subtracting $0.3^2$ gives variance $0.21$. Multiplying by two quadruples variance to $0.84$, and adding five leaves it unchanged.
:::

::: exercise #e3 level=1 kind=calculation minutes=6
Using the four-cell table in [Section 4](#s3), compute $\operatorname{Cov}(X,Y)$ and $\operatorname{Var}(X+Y)$.
:::
::: solution
Only $(1,2)$ contributes to $\E[XY]=2(1/8)=1/4$. Subtracting $(1/4)(3/4)$ gives covariance $1/16$. Thus the sum has variance $3/16+15/16+2(1/16)=5/4$. Without the two cross terms we would get $9/8$.
:::

::: exercise #e4 level=1 kind=calculation minutes=6
Let $X$ be uniform on $\{-1,0,1\}$ and $Y=X^2$. Compute both means and the covariance. Prove dependence using one conditional probability.
:::
::: solution
Symmetry gives $\E[X]=\E[X^3]=0$, and $\E[Y]=(1+0+1)/3=2/3$. Since $XY=X^3$, the covariance vanishes. But $P(Y=0\mid X=0)=1$ differs from $P(Y=0)=1/3$, proving dependence.
:::

::: exercise #e5 level=2 kind=proof minutes=14
Prove linearity of expectation on a finite space. Use it to find the expected number of events that occur in a list.
:::
::: solution
Distribute the finite sum $\sum_\omega (aX(\omega)+bY(\omega))p_\omega$ to obtain $a\E[X]+b\E[Y]$. For an event $A_i$, $\E[\mathbf1_{A_i}]=P(A_i)$. Applying linearity to the sum of these indicators gives $\sum_i P(A_i)$ even if the events overlap or are dependent.
:::

::: exercise #e6 level=2 kind=proof minutes=14
Prove the variance formula for a sum. When can we omit the cross term?
:::
::: solution
Write $U=X-\E[X]$ and $V=Y-\E[Y]$. Then $\E[(U+V)^2]=\E[U^2]+\E[V^2]+2\E[UV]$. With finite second moments the last term is $2\operatorname{Cov}(X,Y)$ and all terms are finite. The shortcut works exactly when covariance is zero. Independence suffices.
:::

::: exercise #e7 level=2 kind=proof minutes=14
Prove total variance for a square-integrable variable $X$ given a discrete variable $Y$. Explain the cross term.
:::
::: solution
Let $m=\E[X\mid Y]$ and write $X-\E[X]=(X-m)+(m-\E[X])$. In each positive-mass group the first term has conditional mean zero and the second is constant, so their product averages to zero. After squaring, the two remaining terms contribute $\E[\operatorname{Var}(X\mid Y)]$ and $\operatorname{Var}(m)$. Their sum is $\operatorname{Var}(X)$.
:::

::: exercise #e8 level=2 kind=application minutes=10
In the four-cell table in Section 4, find $\E[X\mid Y=0]$, $\E[X\mid Y=2]$ and the mean after weighting by the correct column probabilities.
:::
::: solution
Dividing the bottom entries by the column totals gives $(1/8)/(5/8)=1/5$ and $(1/8)/(3/8)=1/3$. The weighted sum is $(5/8)(1/5)+(3/8)(1/3)=1/4$. Equal weights would give $4/15$, the mean in a different mixture.
:::

::: exercise #e9 level=2 kind=application minutes=10
**CS.** For $X\sim\operatorname{Bernoulli}(0.3)$ and $Y=X$, compute $\operatorname{Var}(X+Y)$.

**AI.** Compute both projected variances for the line data in [Section 7](#s6).
:::
::: solution
**CS.** Since $X+Y=2X$, the variance is $4(0.3)(0.7)=0.84$. Omitting covariance would halve the answer.

**AI.** A record $(x,x/2)$ projects to $\sqrt5\,x/2$ along $(2,1)/\sqrt5$ and zero along $(-1,2)/\sqrt5$. The first coordinate has empirical variance $2.5$, so the answers are $3.125$ and zero.
:::

::: exercise #e10 level=2 kind=application minutes=10
Why does $\E[X\mid Y]$ minimise mean squared prediction error among functions of $Y$? What must still be checked for an estimate fitted to data?
:::
::: solution
For square-integrable $X$ and a discrete conditioning variable $Y$, let $m=\E[X\mid Y]$. The residual $X-m$ has mean zero within each group. For any square-integrable prediction $a(Y)$ its product with $m-a(Y)$ averages to zero. Hence the excess error over the conditional mean is $\E[(m-a(Y))^2]\ge0$. A fitted predictor still needs representative data and evaluation of its approximation and estimation errors.
:::

::: exercise #e11 level=2 kind=diagnosis minutes=10
A report calls the three-point square example independent because the sample correlation is small. It also assigns zero correlation when one variable is constant. Correct both statements.
:::
::: solution
The square relation makes $Y$ a nonconstant function of $X$. The event $Y=0$ is certain given $X=0$ but has marginal probability $1/3$. A small correlation cannot rule out such dependence. A constant variable has zero standard deviation, so the correlation ratio is undefined.
:::

::: exercise #e12 level=2 kind=diagnosis minutes=10
A report averages the table's conditional means equally and says a linear combination with coefficients that are not all zero must have positive variance. Repair both claims. Give the matrix interpretation if you studied the vector extension.
:::
::: solution
The column weights are $5/8$ and $3/8$. Also, if $Y=X$, then $X-Y=0$ has variance zero despite coefficients $1,-1$. A covariance matrix is positive semidefinite and may have a null direction. Invertibility of a covariance matrix requires positive definiteness.
:::

::: exercise #e13 level=3 kind=extension minutes=15
**CS.** Prove the squared-error expansion for a finite joint table.

**AI.** Prove that the covariance matrix is positive semidefinite and transforms to $A\Sigma A^{\mathsf T}$ under an affine transformation.
:::
::: solution
**CS.** In each column of positive mass, $\sum_x(x-m(y))p(x\mid y)=0$. Multiply by $m(y)-a(y)$, weight by $p_Y(y)$ and sum over columns. This removes the cross term in the expansion of $\E[(X-m(Y)+m(Y)-a(Y))^2]$, leaving the two mean squares.

**AI.** Centring $Y=AX+b$ gives $Y-\E[Y]=A(X-\mu)$. Taking expected outer products yields $A\Sigma A^{\mathsf T}$. Every direction satisfies $v^{\mathsf T}\Sigma v=\E[(v^{\mathsf T}(X-\mu))^2]\ge0$.
:::

::: exercise #e14 level=3 kind=extension minutes=20
**CS.** Prove that masses $1/[n(n+1)]$ for integers $n\ge1$ sum to one but yield infinite mean. What happens under independent random fair signs?

**AI.** Prove independence of two coordinate blocks of a jointly Gaussian vector when the covariance is positive definite and block diagonal.
:::
::: solution
**CS.** The identity $1/[n(n+1)]=1/n-1/(n+1)$ gives partial sum $1-1/(N+1)\to1$. In the mean, each block $2^j\le n<2^{j+1}$ contributes at least $2^j/2^{j+1}=1/2$ to $\sum_n1/(n+1)$. Random signs halve each positive and negative contribution, so both parts still diverge. The signed mean is undefined.

**AI.** For $\Sigma=\operatorname{diag}(B,C)$, the inverse has blocks $B^{-1},C^{-1}$ and $\det\Sigma=\det B\det C$. The Gaussian exponent is a sum of two block terms, and the normaliser is a product. The density therefore factors into the two marginal Gaussian densities.
:::

## Ten-question self-check {#quiz}

```quiz
? Does linearity for a finite sum of integrable variables require independence?
- [x] No, sums or integrals distribute directly.
- [ ] Yes, the joint law must factor.
- [ ] Only when some variables are negative.
> The proof averages a sum over the original outcomes without using a product distribution.

? Must a distribution's expectation be one of its possible values?
- [ ] Yes, always.
- [x] No, a fair bit has mean $1/2$.
- [ ] Yes for every discrete distribution.
> A weighted average of 0 and 1 can lie strictly between them.

? How do we find $p_X(x)$ from a joint PMF?
- [ ] Divide each cell by its column total.
- [ ] Multiply the row and column labels.
- [x] Sum over all values of $Y$.
> Summing gives the marginal. Dividing by a positive column total gives a conditional distribution.

? Which term must be added to $\operatorname{Var}(X)+\operatorname{Var}(Y)$ to obtain $\operatorname{Var}(X+Y)$?
- [x] $2\operatorname{Cov}(X,Y)$
- [ ] $\operatorname{Cov}(X,Y)$
- [ ] $2\E[X]\E[Y]$
> The two cross terms in the square give twice the covariance.

? Does zero covariance generally imply independence?
- [ ] Yes, whenever both variables have finite variance.
- [x] No, the three-point square example disproves it.
- [ ] Yes, whenever both means vanish.
> Centring $Y=X^2$ by subtracting its mean leaves both dependence and zero covariance intact, even with two zero means.

? What is the ordinary correlation with a constant variable?
- [ ] Always zero
- [ ] Always one
- [x] Undefined because the denominator is zero
> The centred constant is zero, so covariance is zero. The ratio $0/0$ is undefined.

? How does total expectation combine discrete conditional means?
- [x] Weight by the conditioning variable's marginal probabilities.
- [ ] Always give each group the same weight.
- [ ] Weight by the reciprocal of each group probability.
> The marginal probabilities cancel the denominators used to form the conditional means.

? Does constant $\E[X\mid Y]$ imply independence?
- [ ] Always
- [x] No, conditional distributions can vary while their means stay fixed.
- [ ] Yes whenever $X$ is symmetric.
> For the symmetric three-point example the conditional means are both zero, but the conditional variances differ.

? What does positive semidefiniteness of the covariance matrix guarantee?
- [ ] Every nonzero direction has strictly positive variance.
- [ ] Every projected variable predicts the target well.
- [x] Every linear projection has nonnegative variance.
> An exact linear relation can give zero projected variance. Reconstruction geometry alone gives no guarantee about a prediction target.
```

<div class="free-response" data-free-response data-key="math-series:m23:q10">
<label for="q10-response">10. For the four-cell table, find both margins, the covariance, the variance of the sum, total expectation and the two terms of total variance. Then distinguish zero covariance from independence and a population moment from a sample statistic.</label>
<textarea id="q10-response" aria-describedby="q10-review" rows="6" placeholder="Give the group weights, conditional means and a counterexample using a square."></textarea>
<label class="self-check" id="q10-review"><input type="checkbox"> I used the actual group probabilities and explained what the moments cannot tell us.</label>
</div>

::: answer
In increasing order, the marginal masses are $(3/4,1/4)$ for $X$ and $(5/8,3/8)$ for $Y$. The means are $1/4,3/4$, and $\E[XY]=1/4$, so covariance is $1/16$. The variance of the sum is $3/16+15/16+2/16=5/4$. Weighting the conditional means $1/5,1/3$ by the column masses gives $1/4$. The within-group and between-group contributions are $11/60$ and $1/240$, totalling $3/16$. All moments here are finite. In the separate three-point example $Y=X^2$ is dependent on $X$ despite zero covariance. A population moment is a fixed feature of the assumed distribution. Its sample estimate generally varies from one set of observations to another.
:::

## Guided reading {#reading}

Use expectation, joint distributions and conditioning in [MIT 6.041SC](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/), with covariance and Gaussian selections in the authors' [Mathematics for Machine Learning companion](https://mml-book.com/) for the optional AI branch. The lesson gives complete elementary finite proofs and explicit continuous prerequisites.

| When | Selection and question |
|---|---|
| Session 1 · 15 minutes | Which operations need independence, and which need only integrability? |
| Session 4 · 15 minutes | How much information is retained by a conditional mean or covariance? |

## Review and next steps {#summary}

Compute a weighted search cost and a joint moment, then justify the variance formula for a sum. Explain why uncorrelated variables can be dependent. On the vector route, prove that covariance is PSD and identify exactly where the Gaussian assumption enters the factorisation argument.

**Exit task**

Reproduce $3/16=11/60+1/240$ from the four-cell table and explain why the two conditional means need weights $5/8$ and $3/8$. Give a nonlinear example of dependence with zero covariance.

**Ready to move on:** you can attach averages and variation to explicit distributions and moment assumptions. Next, limit theorems and Monte Carlo simulation show how the sampling design affects the accuracy of a sample mean. See the [course overview](index.html).

## Notation and bilingual terms {#terms}

| Term or notation | Meaning | 中文 |
|---|---|---|
| $\E[X]$, $\E[\lvert X\rvert]$ | Mean and absolute first moment | 期望、绝对一阶矩 |
| $\operatorname{Var}(X)$, $\sigma$ | Centred second moment, standard deviation | 方差、标准差 |
| $p(x,y)$, marginal | Joint mass and sum over one coordinate | 联合概率、边缘概率 |
| $\operatorname{Cov}(X,Y)$, $\rho$ | Mean centred product, dimensionless correlation | 协方差、相关系数 |
| $\E[X\mid Y]$, total variance | Conditional mean and within-group and between-group variance components | 条件期望、全方差 |
| $\Sigma$, PSD | Covariance matrix, positive semidefinite | 协方差矩阵、半正定 |
| Empirical distribution | Mass $1/N$ per observation | 经验分布 |
