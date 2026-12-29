---
title: Formulas and conventions
lead: Choose the order of the parameters, mark each reference edge direction and keep it fixed in every sum.
---

## Euclidean measurements {#measure}

For the [Hodge star](module_01_EN.html#star) on oriented Euclidean space of dimension $n$ and forms $\eta,\omega$ of degree $k$,
$$
\eta\wedge\star\omega=\langle\eta,\omega\rangle\,\mathrm{vol},\qquad
\star^2\omega=(-1)^{k(n-k)}\omega.
$$
In standard planar coordinates the circulation form of $(P,Q)$ is $\alpha=P\,dx+Q\,dy$. Rightward flux is $\star\alpha=P\,dy-Q\,dx$. In standard positively oriented orthonormal coordinates in three dimensions the flux form is $P\,dy\wedge dz+Q\,dz\wedge dx+R\,dx\wedge dy$ for the field $(P,Q,R)$.

## Integration and differentiation {#calculus}

A [pullback](module_02_EN.html#pullback) substitutes into coefficients and sends $dx^i$ to $dF^i$. It preserves wedges. For $\deg\eta=p$,
$$
d\omega=\sum_I da_I\wedge dx^I\quad(\omega=\sum_I a_I\,dx^I),\qquad d^2=0,
$$
$$
d(\eta\wedge\omega)=d\eta\wedge\omega+(-1)^p\eta\wedge d\omega,
\qquad dF^*\omega=F^*d\omega .
$$
On a [smooth parametrised cube](module_03_EN.html#stokes) of dimension $k$, with $\omega$ of degree $k-1$ smooth near the whole image,
$$
\partial\sigma=\sum_{i=1}^k(-1)^{i-1}(\sigma_{i,1}-\sigma_{i,0}),\qquad
\int_\sigma d\omega=\int_{\partial\sigma}\omega .
$$

## Potentials and periods {#period}

For a [smooth deformation](module_04_EN.html#homotopy) with $H^*\omega=dt\wedge\alpha_t+\beta_t$, put $K\omega=\int_0^1\alpha_t\,\dd t$. Then
$$
H_1^*\omega-H_0^*\omega=dK\omega+Kd\omega.
$$
The straight contraction yields a primitive for closed positive-degree forms on a star-shaped domain. On the [punctured plane](module_05_EN.html#classification), every closed one-form $\omega$ can be written as $df+\Gamma\tau$ with
$$
\tau=\frac{x\,dy-y\,dx}{2\pi(x^2+y^2)},\qquad
\Gamma=\int_{\gamma}\omega,\quad
\gamma(t)=(\cos t,\sin t),\quad 0\le t\le2\pi .
$$
This circle runs counterclockwise.

## Triangles {#mesh}

Write $I_k$ for integration and $W_k$ for [Whitney reconstruction](module_07_EN.html#commute). For an oriented triangle with vertex data $f$ and edge data $A$,
$$
(\delta_0 f)_{ij}=f_j-f_i,\qquad
(\delta_1 A)_{012}=A_{01}+A_{12}+A_{20},\qquad
\delta_1\delta_0=0 .
$$
On each face $W_1A$ is the sum of $A_{ij}(\lambda_i\,d\lambda_j-\lambda_j\,d\lambda_i)$ over its cyclic edges. With exact integration,
$$
I_kW_k=\mathrm{id},\qquad
\delta_k I_k=I_{k+1}d,\qquad dW_k=W_{k+1}\delta_k
$$
where the degrees permit, with derivatives taken inside each triangle.
