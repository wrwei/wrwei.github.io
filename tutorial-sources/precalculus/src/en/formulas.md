---
title: Precalculus formula sheet
lead: Start with the conditions on a rule. Then try deriving it from the linked lesson.
---

## Algebra {#algebra}

For [distance on the number line](module_01_EN.html#distance) and $r\ge0$, $|x-c|\le r$ means $c-r\le x\le c+r$. Multiplying both sides of an inequality by a negative number reverses the inequality. Dividing by an expression requires checking that it is nonzero.

For a [quadratic](module_02_EN.html#formula) with $a\ne0$ and $D=b^2-4ac$,

$$
ax^2+bx+c=a\left(x+\frac{b}{2a}\right)^2-\frac{D}{4a}.
$$

When $D\ge0$ the roots are $(-b\pm\sqrt D)/(2a)$. A repeated root occurs at $D=0$. For every polynomial $P$, $P(r)=0$ exactly when $x-r$ divides $P(x)$.

For [composition](module_03_EN.html#composition), $(g\circ f)(x)=g(f(x))$. Require $x$ in the domain of $f$ and $f(x)$ in the domain of $g$. If $f$ is one-to-one, then $f^{-1}(f(x))=x$ and $f(f^{-1}(y))=y$ on the corresponding domain and range.

## Geometry and trigonometry {#geometry}

For [two points](module_04_EN.html#lines), write $\Delta x=x_2-x_1$ and $\Delta y=y_2-y_1$. Their distance is $\sqrt{(\Delta x)^2+(\Delta y)^2}$. Their slope is $\Delta y/\Delta x$ if $\Delta x\ne0$. A circle with centre $(p,q)$ and radius $r>0$ has equation $(x-p)^2+(y-q)^2=r^2$.

A full turn is $2\pi$ radians. A turn of $\theta$ radians in one direction covers arc length $r|\theta|$. On the [unit circle](module_05_EN.html#unit) the coordinates are $(\cos\theta,\sin\theta)$, so $\cos^2\theta+\sin^2\theta=1$. When $\cos\theta\ne0$, $\tan\theta=\sin\theta/\cos\theta$.

[Successive rotations](module_06_EN.html#addition) give

$$
\begin{aligned}
\sin(a+b)&=\sin a\cos b+\cos a\sin b,\\
\cos(a+b)&=\cos a\cos b-\sin a\sin b.
\end{aligned}
$$

For $y=c+A\sin(\omega t+\phi)$ with $A,\omega\ne0$, the midline is $c$, amplitude $|A|$ and period $2\pi/|\omega|$.

## Growth and sums {#growth}

For [logarithms](module_07_EN.html#log), take $a>0$, $a\ne1$, $u,v>0$. Then $\log_a u=\ln u/\ln a$, $\log_a(uv)=\log_a u+\log_a v$ and $\log_a(u^s)=s\log_a u$.

For a [geometric sequence](module_08_EN.html#sum) with first term $a$ at index 0, the term at index $n$ is $ar^n$. The sum of the first $N$ terms is $a(1-r^N)/(1-r)$ when $r\ne1$ and $Na$ when $r=1$.
