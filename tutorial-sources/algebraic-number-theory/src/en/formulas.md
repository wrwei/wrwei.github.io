---
title: Formula sheet
lead: Use a squarefree integer d other than zero or one. All ideal identities below concern the full ring of integers of its quadratic field.
---

## Quadratic coordinates {#field}

Let $K=\mathbb Q(\sqrt d)$, $\alpha=x+y\sqrt d$ with $x,y\in\mathbb Q$. Conjugation fixes the rationals and sends $\sqrt d$ to $-\sqrt d$.

$$
\begin{aligned}
\operatorname{Tr}(\alpha)&=\alpha+\bar\alpha=2x,\\
N(\alpha)&=\alpha\bar\alpha=x^2-dy^2,\\
\alpha^{-1}&=\bar\alpha/N(\alpha)\quad(\alpha\ne0).
\end{aligned}
$$

The trace is additive and the norm multiplicative. In this quadratic field, $\alpha$ is integral precisely when both are integers. An integral element is a unit exactly when its norm is $\pm1$. See [Module 3](module_03_EN.html#criterion).

## Integral basis {#basis}

Write $R=\mathcal O_K=\mathbb Z+\mathbb Z\omega$. The [basis and discriminant](module_02_EN.html#basis) are given by

$$
(\omega,\Delta_K)=
\begin{cases}
((1+\sqrt d)/2,d)&d\equiv1\pmod4,\\
(\sqrt d,4d)&d\equiv2,3\pmod4.
\end{cases}
$$

Put $T=\operatorname{Tr}(\omega)$ and $U=N(\omega)$. Then

$$
\begin{aligned}
\omega^2&=T\omega-U,\quad\Delta_K=T^2-4U,\\
N(a+b\omega)&=a^2+Tab+Ub^2.
\end{aligned}
$$

## Ideals and indices {#index}

For a nonzero integral ideal take the [additive basis form](module_05_EN.html#normal) with $m,a$ positive integers and $0\le b<a$ integral.

$$
\begin{aligned}
I&=m(\mathbb Za+\mathbb Z(b+\omega)),\\
a&\mid b^2+Tb+U,\\
\mathbf N(I)&=[R:I]=m^2a.
\end{aligned}
$$

The [conjugate identity](module_06_EN.html#inverse) gives cancellation and the multiplication rules. Here $I,J$ are nonzero integral ideals and $0\ne\alpha\in R$.

$$
\begin{aligned}
\mathbf N((\alpha))&=|N(\alpha)|,\\
I\bar I&=(\mathbf N(I)),\quad I^{-1}=\bar I/\mathbf N(I),\\
\mathbf N(IJ)&=\mathbf N(I)\mathbf N(J).
\end{aligned}
$$

For a rational prime $p$, reduce $t^2-Tt+U$ modulo $p$. If it has no root then $(p)$ is prime. Roots $r,s$ counted with multiplicity give $(p)=P_rP_s$ where $P_r=(p,\omega-r)$ and $\mathbf N(P_r)=p$. A repeated root occurs precisely when $p\mid\Delta_K$. See [Module 7](module_07_EN.html#cases).

## Imaginary quadratic class bound {#class}

For $d<0$ identify $K$ with its image in $\mathbb C$. The covolume $A(I)$ of a nonzero integral ideal and the bound for some integral representative $J$ of each class are

$$
A(I)=\frac{\sqrt{|\Delta_K|}}2\mathbf N(I),
\qquad
\mathbf N(J)\le\frac2\pi\sqrt{|\Delta_K|}.
$$

To represent $C$, take $[I]=C^{-1}$ and a nonzero element $\alpha$ of $I$ of least norm. Then $J=(\alpha)I^{-1}$ works by the [disk argument](module_08_EN.html#bound).
