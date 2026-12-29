---
title: Comparing infinities with Cantor–Bernstein
part: 2
minutes: 65
needs: Injections, countable lists and power sets
lead: A map from infinite bit strings to the real line can leave gaps. A map in the other direction can also miss many strings. Learn how to turn these two imperfect matches into a bijection.
goals:
  - Construct the region reached from unmatched inputs
  - Prove that two opposite injections suffice for a bijection
  - Compare the sizes of the reals, an interval and a power set
---

## A rule for choosing a direction {#reach}

Given injections $f:A\to B$ and $g:B\to A$, draw two columns labelled $A$ and $B$, even when the sets overlap. Every vertex emits one arrow. Each receives at most one because the maps are injective. We want to pair off the two columns so that each point has exactly one partner. We restrict our search to pairs joined by one of the given arrows, in either direction.

We could try to send $a$ backwards along $g$. The points in $A_0=A\setminus g[B]$ have no such arrow. For them use $f$ instead. This uses up $f[A_0]$ on the right. The points $g[f[A_0]]$ on the left must now use $f$ too, otherwise they would reuse those partners. Repeat this forced step.

$$
A_{n+1}=g[f[A_n]],\qquad C=\bigcup_{n\ge0}A_n.
$$

Two facts will carry the entire proof. Every point outside $C$ has a unique predecessor under $g$. Also $g[f[C]]\subseteq C$, because one more step from a finite stage still lands at a finite stage. We need no method for finding an infinite chain’s starting point.

## Check the matching {#theorem}

::: theorem Cantor–Bernstein
If $|A|\le|B|$ and $|B|\le|A|$, then $|A|=|B|$.
:::

::: proof
Use the two given injections and the set $C$ above. Let $g^{-1}$ denote the inverse with domain restricted to the image $g[B]$. Define

$$
h(a)=
\begin{cases}
f(a)&a\in C,\\
g^{-1}(a)&a\notin C.
\end{cases}
$$

Each branch is injective. A collision across branches would have $f(c)=g^{-1}(a)$ with $c\in C$ and $a\notin C$. Then $a=g(f(c))\in C$, a contradiction.

To prove surjectivity take $b\in B$. If $g(b)\notin C$, then $h(g(b))=b$. Otherwise $g(b)\in C$, and it cannot lie in $A_0$ because it is in the image of $g$. Thus $g(b)\in A_{n+1}$ for some $n$, giving $g(b)=g(f(c))$ for some $c\in A_n$. Cancelling the injection $g$ yields $b=f(c)=h(c)$. Every $b$ has been matched.
:::

::: example Two forward shifts
Take $A=B=\mathbb N$ and $f(n)=g(n)=n+1$. Then $A_0=\{0\}$ and $A_j=\{2j\}$ by induction. Thus $C$ consists of the even numbers. The resulting map sends each even number to the next odd number and each odd number to the preceding even number. It swaps the pairs $(0,1),(2,3),\ldots$.
```check
def swap(j): return j+1 if j%2==0 else j-1
same([swap(i) for i in range(6)],[1,0,3,2,5,4])
same([swap(swap(i)) for i in range(12)],list(range(12)))
```
:::

Now let $f(n)=n+p$ and $g(n)=n+q$ for nonnegative integers $p,q$. The first stage contains the $q$ numbers starting at zero. Each step adds $p+q$ to every member, so by induction

$$
A_j=\{j(p+q)+r:0\le r<q,\ r\in\mathbb N\}.
$$

::: widget name=shift-matching
Use $f$ (solid) on the selected stages and $g^{-1}$ (dashed) elsewhere. Start with just $A_0$. Which two inputs share the circled output? Add $A_1$ and then all stages. Explain why setting $q=0$ changes the need to propagate.
:::

::: compute Follow the forced matches
Trace the construction up to input 11. The formulas describe injections on all natural numbers. An upper limit here stops the trace and does not change their domains.
```python
def f(i): return i+1
def g(j): return j+1

forced = set()
a = 0
while a < 12:
    forced.add(a)
    a = g(f(a))
h = [f(i) if i in forced else i-1 for i in range(12)]
print(sorted(forced))
print(h)
print(sorted(h) == list(range(12)))
```
```output
[0, 2, 4, 6, 8, 10]
[1, 0, 3, 2, 5, 4, 7, 6, 9, 8, 11, 10]
True
```
Change the cutoff to 11 everywhere. The final test fails because 10 maps to 11 outside the displayed window. The proof concerns the entire infinite matching.
:::

## The size of the continuum {#continuum}

Module 3 gave an injection $\mathcal P(\mathbb N)\to[0,1]$ by a ternary expansion. For the reverse direction, let $q_0,q_1,\ldots$ list all rationals. Send a real number $x$ to the set

$$
L(x)=\{n\in\mathbb N:q_n<x\}.
$$

If $x<y$, take a positive integer $m$ with $m(y-x)>1$ by the Archimedean property of the reals. Then $k=\lfloor mx\rfloor+1$ satisfies $mx<k<my$. At an index $n$ for $k/m$, we have $n\in L(y)$ and $n\notin L(x)$. Thus $L$ injects $\mathbb R$ into $\mathcal P(\mathbb N)$.

The inclusion $[0,1]\hookrightarrow\mathbb R$ completes a cycle of injections. Composing two sides of that cycle whenever needed, Cantor–Bernstein gives

$$
|\mathcal P(\mathbb N)|=|[0,1]|=|\mathbb R|.
$$

A bijection preserves cardinality. There is no assertion here that it preserves distance or order.

## Exercises {#exercises}

:::: exercise Only one forced stage? {#ex-4-1} ★
For $f(n)=g(n)=n+1$ on $\mathbb N$, suppose we use $f$ only on $A_0$ and $g^{-1}$ everywhere else. Give a collision.
::: solution
Input zero maps to one by $f$. Input two maps to one by reversing $g$. This is precisely why the rule must propagate into $A_1$.
```check
same(0+1,2-1)
```
:::
::::

:::: exercise Match the endpoints {#ex-4-2} ★★
Prove $|(0,1)|=|[0,1]|$ with explicit injections both ways.
::: solution nocheck
Inclusion is injective in one direction. The map $x\mapsto(1+x)/3$ carries $[0,1]$ injectively into $[1/3,2/3]\subset(0,1)$ because its slope is nonzero. Cantor–Bernstein applies. The argument allows a bijection that rearranges points without respecting the order.
:::
::::

:::: exercise Interleave sets of indices {#ex-4-3} ★★★
Show $|\mathbb R^2|=|\mathbb R|$ using the continuum result and even and odd indices.
::: solution nocheck
Fix a bijection between $\mathbb R$ and $\mathcal P(\mathbb N)$, and encode the two coordinates as sets $S,T$. Combine them into $\{2s:s\in S\}\cup\{2t+1:t\in T\}$. Given any subset of $\mathbb N$, split its even and odd members and reverse the formulas. Both operations undo each other. Decode the combined set back to a real number. The composite is a bijection.
:::
::::

## Check yourself {#quiz}

```quiz

? Which inputs must use $f$ immediately?
- [ ] All of $g[B]$
- [x] $A\setminus g[B]$
- [ ] The empty set in every example
> These inputs have no incoming arrow under $g$.

? What prevents a collision between the two branches?
- [x] $g[f[C]]\subseteq C$
- [ ] $C$ is finite
- [ ] $A=B$
> A cross-branch collision would put an outside point in $g[f[C]]$.

? Why does $L(x)$ distinguish two distinct real numbers?
- [ ] Every real number is rational
- [ ] The enumeration has no repeats
- [x] There is a rational strictly between them
> An index for that rational belongs to exactly one of the two sets.
```
