---
title: 微积分预备知识公式表
lead: 先检查公式的适用条件，再尝试按照链接中的课程推导公式。
---

## 代数 {#algebra}

考察[数轴上的距离](module_01_ZH.html#distance)。当 $r\ge0$ 时，$|x-c|\le r$ 等价于 $c-r\le x\le c+r$。不等式两边同乘负数时，不等号方向改变。除以一个表达式前须确保其非零。

对[二次式](module_02_ZH.html#formula)，若 $a\ne0$ 且 $D=b^2-4ac$，则

$$
ax^2+bx+c=a\left(x+\frac{b}{2a}\right)^2-\frac{D}{4a}.
$$

当 $D\ge0$ 时，根为 $(-b\pm\sqrt D)/(2a)$。当 $D=0$ 时有重根。对任意多项式 $P$，$P(r)=0$ 当且仅当 $x-r$ 整除 $P(x)$。

[复合函数](module_03_ZH.html#composition)满足 $(g\circ f)(x)=g(f(x))$。要求 $x$ 属于 $f$ 的定义域，且 $f(x)$ 属于 $g$ 的定义域。若 $f$ 是单射，则在相应的定义域和值域上分别有 $f^{-1}(f(x))=x$ 与 $f(f^{-1}(y))=y$。

## 几何与三角函数 {#geometry}

对[两个点](module_04_ZH.html#lines)，记 $\Delta x=x_2-x_1$ 和 $\Delta y=y_2-y_1$。距离为 $\sqrt{(\Delta x)^2+(\Delta y)^2}$。若 $\Delta x\ne0$，斜率为 $\Delta y/\Delta x$。圆心为 $(p,q)$、半径为 $r>0$ 的圆的方程为 $(x-p)^2+(y-q)^2=r^2$。

一圈为 $2\pi$ 弧度。沿单一方向转过 $\theta$ 弧度，弧长为 $r|\theta|$。[单位圆](module_05_ZH.html#unit)上的坐标为 $(\cos\theta,\sin\theta)$，故 $\cos^2\theta+\sin^2\theta=1$。当 $\cos\theta\ne0$ 时，$\tan\theta=\sin\theta/\cos\theta$。

[连续旋转](module_06_ZH.html#addition)给出

$$
\begin{aligned}
\sin(a+b)&=\sin a\cos b+\cos a\sin b,\\
\cos(a+b)&=\cos a\cos b-\sin a\sin b.
\end{aligned}
$$

若 $y=c+A\sin(\omega t+\phi)$ 且 $A,\omega\ne0$，则中线为 $c$，振幅为 $|A|$，周期为 $2\pi/|\omega|$。

## 增长与求和 {#growth}

使用[对数](module_07_ZH.html#log)时，取 $a>0$、$a\ne1$、$u,v>0$。则 $\log_a u=\ln u/\ln a$，$\log_a(uv)=\log_a u+\log_a v$，且 $\log_a(u^s)=s\log_a u$。

若[等比数列](module_08_ZH.html#sum)下标为 0 的首项是 $a$，下标为 $n$ 的项为 $ar^n$。当 $r\ne1$ 时，前 $N$ 项之和为 $a(1-r^N)/(1-r)$，当 $r=1$ 时为 $Na$。
