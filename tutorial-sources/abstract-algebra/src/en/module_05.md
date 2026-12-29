---
title: Group actions and counting
part: 2
minutes: 70
needs: Cosets, finite sets and basic counting
lead: Count patterns on a rotating dial. Some of them repeat sooner than others, which makes dividing by the number of turns unreliable.
goals:
  - Specify an action of a group on a set
  - Use stabilisers to compute orbit sizes
  - Derive and apply Burnside’s counting formula
---

## The group and the objects it moves {#actions}

Paint each of four evenly spaced marks on a dial black or white. With a fixed top mark, we can record the pattern as a four-bit string. There are $2^4=16$ such strings. Now remove the top marker. You can turn the dial, but you cannot flip it over. How many patterns remain distinguishable?

A one-step rotation sends $1000$ to $0100$, then to $0010$, then to $0001$ and back. The pattern $1010$ has only two distinct orientations and $1111$ has one. A uniform division by four would count these last two types incorrectly.

::: definition Left action
A group $G$ **acts** on a set $X$ if each $g\in G$ sends each $x\in X$ to an element $g\cdot x\in X$, subject to

$$
e\cdot x=x,\qquad (gh)\cdot x=g\cdot(h\cdot x).
$$

Each move is a permutation of $X$, since the action of $g^{-1}$ undoes the action of $g$.
:::

Here $G=\Z/4\Z$ acts on the sixteen strings $X$ by cyclic shifts to the right. The zero shift leaves every string alone and successive shifts add modulo four. The **orbit** $Gx=\{g\cdot x:g\in G\}$ is the set of all versions of $x$. Orbits partition $X$. Indeed, if $y=g\cdot x$, acting on $y$ takes you to versions of $x$, and acting by $g^{-1}$ gets you back.

## How many moves give one result? {#stabiliser}

Fix a pattern $x$. Its **stabiliser** $G_x$ consists of the moves that leave it unchanged. This is a subgroup. It contains the identity, and if $g,h$ both fix $x$, then $h^{-1}$ and $gh^{-1}$ fix it too.

::: theorem Orbit–stabiliser theorem
For a finite group acting on $X$, every $x\in X$ satisfies $\lvert Gx\rvert\,\lvert G_x\rvert=\lvert G\rvert$.
:::

::: proof
Two moves $g,h$ give the same result on $x$ exactly when $h^{-1}g$ fixes $x$. This is the coset test $g\in hG_x$. Each possible result therefore accounts for exactly one left coset of $G_x$. Counting those cosets by Lagrange’s theorem gives the formula.
:::

::: example The alternating dial
For $1010$ the stabiliser consists of shifts $0,2$. Its size is two, so the orbit has size $4/2=2$. For $1000$ only the zero shift works, giving an orbit of size four.
```check
def shift(w,j): return w[-j:]+w[:-j]
same([j for j in range(4) if shift("1010",j)=="1010"],[0,2])
same(len({shift("1000",j) for j in range(4)}),4)
```
:::

## Count by fixing a move {#burnside}

Swap the point of view. Fix a move $g$ and let $\operatorname{Fix}(g)$ be the set of objects it leaves unchanged. For a half-turn, a string must have the form $abab$. Choose $a$ and $b$ independently to get four fixed strings. A quarter-turn in either direction forces every bit to agree.

| Shift | Constraint | Fixed patterns |
|---|---|---|
| 0 | $abcd$ | 16 |
| 1 | $aaaa$ | 2 |
| 2 | $abab$ | 4 |
| 3 | $aaaa$ | 2 |

::: theorem Burnside’s lemma
For a finite group acting on a finite set, write $X/G$ for the set of orbits. Its size equals the average number of fixed objects per group element.

$$
\lvert X/G\rvert=\frac{1}{\lvert G\rvert}
\sum_{g\in G}\lvert\operatorname{Fix}(g)\rvert.
$$
:::

::: proof
Count the pairs $(g,x)$ with $g\cdot x=x$. Grouping by $g$ gives the sum in the formula. Grouping by $x$ gives the sum of the stabiliser sizes. An orbit of size $m$ contains $m$ points, each with stabiliser size $\lvert G\rvert/m$. Thus every orbit contributes exactly $\lvert G\rvert$ pairs. Divide by this common contribution.
:::

The dial has $(16+2+4+2)/4=6$ patterns. We can check this count by choosing one representative per orbit.

::: compute Enumerate representatives
Choose the lexicographically smallest string among all rotations. Every member of the same orbit gives the same representative.
```python
from itertools import product

n = 4
words = [''.join(w) for w in product('01', repeat=n)]
def turn(w, k):
    return w[-k:] + w[:-k]

reps = {min(turn(w, k) for k in range(n)) for w in words}
fixed = [sum(turn(w, k) == w for w in words) for k in range(n)]
print(sorted(reps))
print(fixed)
assert sum(fixed) == n * len(reps)
```
```output
['0000', '0001', '0011', '0101', '0111', '1111']
[16, 2, 4, 2]
```
Try six marks. Before running the program, decide how many strings a shift by two fixes.
:::

## Exercises {#exercises}

:::: exercise Three marks and two colours {#ex-5-1} ★
How many binary patterns are there on a dial of three marks up to rotation?
::: solution
The identity fixes $2^3=8$ patterns. Each of the other two turns cycles through all positions and fixes only the two constant strings. The average is $(8+2+2)/3=4$. The four orbits correspond to zero, one, two or three black marks.
```check
from itertools import product
def words(n): return [''.join(t) for t in product('01',repeat=n)]
def counts(n): return [sum(shift(w,k)==w for w in words(n)) for k in range(n)]
same(counts(3),[8,2,2])
same(sum(counts(3))//3,4)
```
:::
::::

:::: exercise Six marks {#ex-5-2} ★★
Count binary patterns up to rotation for $n=6$. Explain the contributions from shifts two and three.
::: solution
Shifting by two cycles through even positions and odd positions separately, giving $2^2=4$ choices. Shifting by three swaps three independent pairs, giving $2^3=8$. Shifts one and five fix only constant strings, while shift four has the same cycles as shift two in reverse. The result is $(64+2+4+8+4+2)/6=14$.
```check
same(counts(6),[64,2,4,8,4,2])
same(sum(counts(6))//6,14)
```
:::
::::

:::: exercise Now turn the dial over {#ex-5-3} ★★★
Return to four marks. Allow the four reflections of a square as well as rotations. Count the resulting classes of binary patterns.
::: solution
Two reflection axes pass through opposite marks. Each leaves two marks fixed and swaps the other two, giving $2^3=8$ fixed patterns. Each of the other two axes swaps two pairs and fixes $2^2=4$ patterns. Add these to the rotation total $24$ and divide by eight to obtain $(24+16+8)/8=6$. Here adding reflections merges no rotation classes. This can change for larger dials.
```check
def refl_counts(n): return [sum(shift(w[::-1],k)==w for w in words(n)) for k in range(n)]
same(sorted(refl_counts(4)),[4,4,8,8])
same((sum(counts(4))+sum(refl_counts(4)))//8,6)
same((sum(counts(6))+sum(refl_counts(6)))//12,13)
```
:::
::::

## Check yourself {#quiz}

```quiz

? A group of order 12 acts on a set. A point has stabiliser size four. How large is its orbit?
- [ ] $4$
- [ ] $8$
- [x] $3$
> Each distinct image comes from four moves, so there are $12/4=3$ images.

? What does the stabiliser of a pattern contain?
- [x] Moves that fix the pattern
- [ ] Patterns obtained by moving it
- [ ] All patterns fixed by one chosen move
> The stabiliser lies inside the acting group. The orbit lies inside the set being acted on.

? For a finite group acting on a finite set, when does dividing the number of objects by the group size count the orbits exactly?
- [ ] Whenever the acting group is abelian
- [x] When every stabiliser contains only the identity
- [ ] Whenever one object is fixed by the entire group
> All orbits then have the full group size. Any smaller orbit would make this division undercount.
```
