---
title: Formula sheet
lead: Read each statement with its quantifiers. A list covers its target, a map between classes must respect representatives, and a proof rule only applies under its stated assumptions.
---

## Sets and functions {#sets}

| Construction | Test |
|---|---|
| [Equality](module_01_EN.html#membership) | $A=B$ iff $A\subseteq B$ and $B\subseteq A$. |
| [Power set](module_01_EN.html#construction) | $S\in\mathcal P(A)\iff S\subseteq A$. |
| [Indexed family](module_01_EN.html#families) | Union uses $\exists i$, intersection uses $\forall i$. For an empty family in $U$ these give $\varnothing$ and $U$. |
| [Fibre](module_02_EN.html#maps) | $F_b=\{a:f(a)=b\}$. Injective means each fibre has at most one element. Surjective means each has at least one. |
| [Quotient](module_02_EN.html#quotient) | For $\pi(a)=[a]$, there exists a map $\bar h$ with $h=\bar h\circ\pi$ iff $h(a)=h(b)$ for every pair $a\sim b$. |

## Size and order {#size}

[Grid index](module_03_EN.html#countable) with $i,j\ge0$ and $s=i+j$ gives $p(i,j)=s(s+1)/2+i$. [Cantor’s diagonal](module_03_EN.html#cantor) for $f:A\to\mathcal P(A)$ is $D=\{a\in A:a\notin f(a)\}$. This subset is missing from $f[A]$.

For [Cantor–Bernstein](module_04_EN.html#theorem) take injections $f:A\to B$ and $g:B\to A$. Set $A_0=A\setminus g[B]$, $A_{n+1}=g[f[A_n]]$ and $C=\bigcup_{n\ge0}A_n$. The bijection is

$$
h(a)=\begin{cases}
f(a)&a\in C,\\
g^{-1}(a)&a\notin C.
\end{cases}
$$

[Choice](module_05_EN.html#choice) gives a right inverse $p\circ s=\operatorname{id}_I$ to every surjection $p:X\to I$. [Zorn’s lemma](module_05_EN.html#zorn) gives a maximal element in a nonempty partially ordered set when every chain has an upper bound in that set.

## Logic {#logic}

For [capture-free substitution](module_06_EN.html#substitution), evaluate $t$ first and set $d=t^{\mathcal M,v}$. Then

$$
\mathcal M,v\models\phi[t/x]
\iff\mathcal M,v[x:=d]\models\phi.
$$

- [Universal introduction](module_07_EN.html#rules) takes $\Gamma\vdash\phi$ to $\Gamma\vdash\forall x\,\phi$ if $x$ occurs free in no assumption of $\Gamma$.
- [Soundness](module_07_EN.html#soundness) gives $\Gamma\vdash\phi\Rightarrow\Gamma\models\phi$ for the stated rules.
- [Compactness](module_08_EN.html#compactness) for countably many propositional variables means satisfiability of every finite subset implies simultaneous satisfiability of the full set.
- [Graph colouring](module_08_EN.html#colouring) for a countable graph and fixed positive integer $k$ holds with $k$ available colours exactly when every finite induced subgraph can be coloured with those same $k$ colours.
