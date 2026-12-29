---
title: Formula sheet
lead: Choose a rule only after checking its operation, its domain and its hypotheses.
---

## Groups {#groups}

| Rule | Statement and conditions |
|---|---|
| [Inverse](module_01_EN.html#inverse) | $(ab)^{-1}=b^{-1}a^{-1}$ in every group. |
| [Subgroup test](module_02_EN.html#test) | A nonempty subset is a subgroup if and only if it contains $ab^{-1}$ for every pair of its members. |
| [Order on a clock](module_02_EN.html#order) | In the additive group $\Z/n\Z$ with $n>0$, the order of $[a]$ is $n/\gcd(n,a)$. |
| [Left cosets](module_03_EN.html#partition) | $aH=bH$ if and only if $a^{-1}b\in H$ for a subgroup $H$. |
| [Lagrange](module_03_EN.html#lagrange) | For finite $G$ and $H\le G$, $\lvert G\rvert=[G:H]\lvert H\rvert$. |
| [Quotient](module_04_EN.html#quotient) | For normal $N$, $(aN)(bN)=abN$. For a group homomorphism $f$, $G/\ker f\cong\operatorname{im}f$. |

## Finite actions {#actions}

With a finite group $G$ acting on a set $X$, [orbit–stabiliser](module_05_EN.html#stabiliser) gives

$$
\lvert Gx\rvert=\frac{\lvert G\rvert}{\lvert G_x\rvert}.
$$

If $X$ is also finite, [Burnside’s lemma](module_05_EN.html#burnside) counts the orbits. Sum the numbers of fixed points of each move, including the identity, and divide by $\lvert G\rvert$.

## Rings and fields {#rings}

| Rule | Statement and conditions |
|---|---|
| [Cancellation](module_06_EN.html#domains) | In a domain, $ax=ay$ with $a\ne0$ gives $x=y$. In a field, $ax=b$ has the unique solution $a^{-1}b$ for $a\ne0$. |
| [Quotient ring](module_07_EN.html#quotients) | For an ideal $I$, $[a]=[b]$ if and only if $a-b\in I$. Add and multiply representatives, then take the class. |
| [Polynomial division](module_08_EN.html#division) | Over a field and for $f\ne0$, $p=qf+r$ uniquely with $r=0$ or $\deg r<\deg f$. |
| [Field criterion](module_08_EN.html#irreducible) | For a field $F$ and $\deg f>0$, $F[t]/(f)$ is a field if and only if $f$ is irreducible over $F$. |

In the [quadratic extension](module_08_EN.html#extension) with $\alpha^2=2$, the inverse for $a,b\in\Q$ with $(a,b)\ne(0,0)$ is

$$
(a+b\alpha)^{-1}=\frac{a-b\alpha}{a^2-2b^2}.
$$
```check
same(rem((a+b*t)*(a-b*t),t**2-2,t),a*a-2*b*b)
```
