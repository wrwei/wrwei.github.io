---
title: Interpolation and approximation
part: 2
minutes: 80
needs: Modules 1 and 2, polynomial algebra and Rolle's theorem
lead: Fit a curve through exact samples and find out why additional samples can make the largest error worse. Choose nodes that control one source of error.
goals:
  - Construct and prove uniqueness of a polynomial interpolant
  - Separate the effects of smoothness, node placement and data error
  - Explain the extremal property of Chebyshev nodes
---

## Fit the observations exactly {#interpolation}

Suppose $n+1$ distinct real nodes $x_0,\ldots,x_n$ carry measured values $y_0,\ldots,y_n$. We want a polynomial $p_n$ of degree at most $n$ with $p_n(x_j)=y_j$. Build one polynomial per node that equals one there and vanishes at all the others. The **Lagrange basis** functions $\ell_j$ and the resulting interpolant $p_n$ are

$$
\ell_j(x)=\prod_{i\ne j}\frac{x-x_i}{x_j-x_i},\qquad
p_n(x)=\sum_{j=0}^n y_j\ell_j(x).
$$

Substitution at each node proves existence. If two polynomials satisfy the data, their difference has degree at most $n$ and at least $n+1$ distinct zeros. It must vanish identically, proving uniqueness.

::: example Three nodes
At $-1,0,1$ let the data be $2,1,4$. The basis functions are $x(x-1)/2$, $1-x^2$ and $x(x+1)/2$. Weighting them gives $p_2(x)=2x^2+x+1$, so $p_2(1/2)=2$.
```check
basis_=[x*(x-1)/2,1-x**2,x*(x+1)/2]
p_=sum(w_*v_ for w_,v_ in zip([2,1,4],basis_))
same(p_,2*x**2+x+1)
same([p_.subs(x,i_) for i_ in (-1,0,1,Rational(1,2))],[2,1,4,2])
```
:::

If each datum is perturbed by at most $\eta$, the change in the interpolant at $x$ is at most $\eta\sum_j|\ell_j(x)|$. At a node this sum is one. Between nodes it can become large. Interpolation is appropriate when exact agreement matters. For noisy measurements a fitted model that smooths the observations may be preferable.

## The error between the nodes {#remainder}

::: theorem Interpolation remainder
Suppose $f$ has $n+1$ continuous derivatives on an interval containing the nodes and the evaluation point $x$. If $y_j=f(x_j)$, then for a suitable $\xi$ in that interval,

$$
f(x)-p_n(x)=\frac{f^{(n+1)}(\xi)}{(n+1)!}\omega(x),
\qquad\omega(x)=\prod_{j=0}^n(x-x_j).
$$
:::

::: proof
At a node both sides vanish. Otherwise choose $C=(f(x)-p_n(x))/\omega(x)$ and form $g(t)=f(t)-p_n(t)-C\omega(t)$. It vanishes at $n+2$ distinct points including $x$. Applying Rolle's theorem repeatedly gives $g^{(n+1)}(\xi)=0$. The interpolant has zero derivative of that order. The leading coefficient of $\omega$ is one, so its derivative of that order is $(n+1)!$. Solve for $C$.
:::

If $|f^{(n+1)}|\le M$, the formula bounds the error by $M|\omega(x)|/(n+1)!$. The derivative bound may grow quickly with $n$. Small errors at low degrees do not guarantee convergence as the degree grows.

## Which nodes control the product? {#chebyshev}

On $[-1,1]$ define $T_m(\cos\theta)=\cos(m\theta)$. The cosine addition formula gives $T_0=1$, $T_1=x$ and $T_{m+1}=2xT_m-T_{m-1}$. Thus $T_m$ is a polynomial with leading coefficient $2^{m-1}$ for $m\ge1$. Take $m=n+1$ and choose its roots as the **Chebyshev nodes**.

$$
x_j=\cos\frac{(2j+1)\pi}{2m},\qquad j=0,\ldots,m-1.
$$

The monic node polynomial is $2^{1-m}T_m$ and has maximum magnitude $2^{1-m}$. To prove optimality suppose a monic polynomial $q$ of degree $m$ had a strictly smaller maximum. At the $m+1$ points $\cos(j\pi/m)$ the difference $2^{1-m}T_m-q$ alternates in sign. It must have at least $m$ distinct roots. Its leading terms cancelled, so its degree is at most $m-1$, a contradiction.

This minimises the largest magnitude of the product in the error bound. The actual maximum interpolation error for a particular $f$ can have different optimal nodes.

## Compare node sets numerically {#barycentric}

Set $w_j=1/\prod_{i\ne j}(x_j-x_i)$. Away from nodes, $\ell_j(x)=\omega(x)w_j/(x-x_j)$. Divide the interpolant by $\sum_j\ell_j(x)=1$, which follows by interpolating the constant one. The common product cancels and gives the **barycentric formula**

$$
p_n(x)=\frac{\sum_j w_j y_j/(x-x_j)}{\sum_j w_j/(x-x_j)}.
$$

::: compute Runge's example
Take $f(x)=1/(1+25x^2)$ on $[-1,1]$. Compare equally spaced and Chebyshev nodes on the same 1,001 test points. Evaluate exactly at a node by returning its datum. The sampled maximum is a lower estimate of the true maximum in exact arithmetic.
```python
from math import cos, pi, prod

def f(x):
    return 1/(1+25*x*x)

def largest(nodes):
    w = [1/prod(x-y for y in nodes if y != x) for x in nodes]
    def p(s):
        if s in nodes:
            return f(s)
        a = [v/(s-x) for x, v in zip(nodes, w)]
        return sum(t*f(x) for x, t in zip(nodes, a))/sum(a)
    return max(abs(p(j/500)-f(j/500)) for j in range(-500, 501))

for n in (4, 8, 12, 16):
    equal = [-1+2*j/n for j in range(n+1)]
    cheb = [cos((2*j+1)*pi/(2*n+2)) for j in range(n+1)]
    print(n, round(largest(equal), 4), round(largest(cheb), 4))
```
```output
4 0.4384 0.402
8 1.0452 0.1708
12 3.663 0.0692
16 14.3863 0.0326
```
The equally spaced fit develops large excursions near the endpoints. Clustering nodes there substantially reduces the sampled error. Another practical choice is to keep degree low and fit short neighbouring intervals separately.
:::

## Separate model error from data error {#noise}

::: widget name=runge-nodes
At $x=0.95$ use 13 equally spaced samples, then switch to 13 Chebyshev roots. Move the probe to zero. How can both fits be perfect there yet so different near the edge?
:::

Both node sets here contain zero. Between nodes we must separate two questions. Given exact data, how close is $p_n$ to $f$? How much could $p_n(x)$ move if each observed value changed by at most $\eta$? The **Lebesgue function** $\Lambda_n(x)=\sum_j|\ell_j(x)|$ answers the second question. The worst change is exactly $\eta\Lambda_n(x)$, since we can assign each error the sign of its corresponding basis value at the probe.

For the equally spaced case above, $f(0.95)\approx0.04244$ and $p_{12}(0.95)\approx-3.61427$. The error is already about $3.65671$ with perfect data. The amplification is about $89.25$, so even changing every observation by at most $0.001$ could move the result by only about $0.08925$. Better measurement precision alone will not repair this fit.
```check
nodes_=[Rational(i_,6) for i_ in range(-6,7)]
x_=Rational(19,20)
ell_=[prod((x_-z_)/(v_-z_) for z_ in nodes_ if v_!=z_) for v_ in nodes_]
p_=sum(l_/(1+25*v_**2) for l_,v_ in zip(ell_,nodes_))
same(round(100000*p_),-361427)
same(round(100*sum(map(abs,ell_))),8925)
```

Here is a useful connection between the two questions. Write $I_n$ for the interpolation map. Every polynomial $q$ of degree at most $n$ satisfies $I_n q=q$ by uniqueness. Thus for exact data,

$$
|f(x)-I_n f(x)|
=|(f-q)(x)-I_n(f-q)(x)|
\le(1+\Lambda_n(x))\max_{[-1,1]}|f-q|.
$$

This bound holds for **any** such polynomial. A family of nodes with modest amplification lets interpolation benefit from a good polynomial approximation even when the derivative bound in the remainder formula is large.

## Exercises {#exercises}

:::: exercise Recover a constant {#ex-5-1} ★
For nodes $-1,0,1$ show that the basis functions sum to one.
::: solution
The outer two terms add to $x^2$. Adding the central term $1-x^2$ gives 1. This also follows from uniqueness, because the sum and the constant agree at all three nodes.
```check
same(sum(basis_),1)
```
:::
::::

:::: exercise A linear error bound {#ex-5-2} ★★
Interpolate $f(x)=e^x$ at 0 and 1. Bound the absolute error on the whole interval.
::: solution
The line through $(0,1)$ and $(1,e)$ is $p_1(x)=1+(e-1)x$. Here $0<f''(x)\le e$. The maximum of $x(1-x)$ on $[0,1]$ is $1/4$. Dividing by $2!$ gives the bound $e/8$.
```check
same(x*(1-x),Rational(1,4)-(x-Rational(1,2))**2)
same(exp(1)/4/factorial(2),exp(1)/8)
```
:::
::::

:::: exercise Amplification between nodes {#ex-5-3} ★★★
At $x=1/2$ for the three-node example, find the largest change in the interpolant if each datum may change independently by at most $0.01$.
::: solution
The basis values are $-1/8,3/4,3/8$. The sum of absolute values is $5/4$. Choosing errors $-0.01,0.01,0.01$ attains the bound $0.0125$.
```check
v_=[i_.subs(x,Rational(1,2)) for i_ in basis_]
same(v_,[-Rational(1,8),Rational(3,4),Rational(3,8)])
same(sum(abs(i_) for i_ in v_)/100,Rational(125,10000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition guarantees a unique interpolant of degree at most $n$?
- [ ] All values positive
- [x] $n+1$ distinct nodes with prescribed data
- [ ] Exactly $n$ distinct nodes
> A nonzero polynomial of degree at most $n$ cannot have $n+1$ distinct roots.

? What do Chebyshev roots minimise in the proof?
- [ ] The derivative of the target function
- [ ] Every possible data error
- [x] The largest absolute value of the monic node polynomial
> The derivative term in the bound depends on the target function.

? How should the barycentric formula be evaluated exactly at a node?
- [x] Return the stored value.
- [ ] Divide by zero and round.
- [ ] Delete the node.
> The quotient formula has removable singularities at the nodes.
```
