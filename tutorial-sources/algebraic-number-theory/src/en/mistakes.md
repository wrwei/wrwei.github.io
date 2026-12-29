---
title: Common mistakes
lead: Use these short examples to check which ring, norm and kind of factorisation a calculation is using.
---

## Is the chosen basis integral and complete? {#basis}

**A denominator can survive.** The number $\omega=(1+\sqrt5)/2$ solves $t^2-t-1=0$. It is integral, but every element in the additive span of $1,\sqrt5$ has an integer coefficient on $\sqrt5$. That span has index two in the full ring. Reducing the polynomial of $\sqrt5$ modulo two there can give a wrong prediction about the full ring. Revisit [the integral basis exercise](module_07_EN.html#ex-7-3).

**Real conjugation requires a choice of field.** Ordinary complex conjugation fixes $1+\sqrt2$, while the nonidentity automorphism of $\mathbb Q(\sqrt2)$ sends it to $1-\sqrt2$. The field norm is $-1$. The element is a unit, and its principal ideal has positive index one. See the [unit criterion](module_03_EN.html#criterion).

## Which property of a factor do you need? {#factor}

**Composite norm leaves a question open.** In $\mathbb Z[\sqrt{-5}]$ the norm of two is four. A decomposition into nonunits would require two norm-two factors. The equation $x^2+5y^2=2$ has no integer solution, so two is irreducible. Yet it divides $(1+\sqrt{-5})(1-\sqrt{-5})$ without dividing either factor. See [the example of six](module_04_EN.html#six).

**Two additive generators can describe a principal ideal.** The ideal $(2)$ has additive basis $2,2\omega$ and norm four in a quadratic integer ring. The ideal $P=(2,1+\sqrt{-5})$ has additive basis $2,1+\sqrt{-5}$ and norm two. A generator of $P$ would have to have norm two, but no element of this ring has that norm. See [ideals as lattices](module_05_EN.html#normal).

## Which way does containment go? {#containment}

**Multiplication by an integral ideal can shrink a lattice.** With $P$ as above, $(2)=P^2\subsetneq P$. More generally $I\subseteq J$ for nonzero integral ideals implies $I=JH$ with $H=IJ^{-1}\subseteq R$. The contained ideal has the larger or equal index. Review [cancellation](module_06_EN.html#factor).

**A class may appear more than once.** In $\mathbb Z[\sqrt{-6}]$ the small ideal list has three entries. Two of their classes agree since their product is principal and one class has order two. The class number is two. See [the final exercise](module_08_EN.html#ex-8-3).
