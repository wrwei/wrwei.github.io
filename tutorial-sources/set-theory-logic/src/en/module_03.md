---
title: Countable sets and diagonal arguments
part: 1
minutes: 65
needs: Injections, images and induction
lead: One diagonal walk lists all ordered pairs of natural numbers. A different diagonal argument proves that every list of infinite binary sequences misses one. Find the step that separates the two arguments.
goals:
  - Enumerate pairs and rational numbers
  - Construct a missing subset for any proposed list
  - Prove that a real interval is uncountable without relying on ambiguous decimals
---

## A list that reaches every cell {#countable}

A set $A$ is **at most countable** if it injects into $\mathbb N$. It is **countably infinite** if it is in bijection with $\mathbb N$. We use “countable” in the first, inclusive sense. An infinite subset of $\mathbb N$ can be listed by repeatedly taking the least unused element. Each $k$ in it must appear within the first $k+1$ places, since it has at most $k$ predecessors. Hence an infinite countable set is countably infinite by listing the image of its injection and taking preimages.

A list $a_0,a_1,\ldots$ covering $A$ can have repeats. Sending $a$ to its first occurrence still gives an injection into $\mathbb N$. Conversely, from an injection of a nonempty $A$ one obtains a covering list by filling any unused positions with one fixed element. There is no covering function from $\mathbb N$ to $\varnothing$.

::: example Number the grid
Visit the pairs $(i,j)$ in order of increasing sum $s=i+j$. Within each diagonal visit $i=0,\ldots,s$. There are $1+2+\cdots+s=s(s+1)/2$ entries on earlier diagonals, so the index starting at zero is

$$
p(i,j)=\frac{(i+j)(i+j+1)}2+i.
$$

Diagonal $s$ fills a consecutive block of $s+1$ indices. The next block starts immediately afterwards, with the first starting at zero. The starting indices grow without bound, proving bijectivity. For example $p(2,1)=8$.
```check
def pairnum(i,j):
    return (i+j)*(i+j+1)//2+i
same(pairnum(2,1),8)
same([pairnum(i,s-i) for s in range(10) for i in range(s+1)],list(range(55)))
```
:::

List $\mathbb Z$ as $0,1,-1,2,-2,\ldots$ and let $z_i$ be its term at position $i$. Visiting the grid and printing $z_i/(j+1)$ covers every rational. A rational may occur many times, but its first index suffices. Since the integers already supply infinitely many rationals, $\mathbb Q$ is countably infinite.

## A list that cannot succeed {#cantor}

::: theorem Cantor’s theorem
For every set $A$ there is an injection $A\to\mathcal P(A)$, but no surjection $A\to\mathcal P(A)$.
:::

::: proof
The singleton map $a\mapsto\{a\}$ is injective. For an arbitrary function $f:A\to\mathcal P(A)$ form the subset

$$
D=\{a\in A:a\notin f(a)\}.
$$

For any proposed index $b\in A$, the subsets $D$ and $f(b)$ disagree on the membership of $b$. Thus $D$ does not appear in the image. For empty $A$, the image is empty and still misses $D=\varnothing$.
:::

In fact $\mathcal P(A)$ cannot inject back into $A$. If such an injection existed, invert it on its image and assign $\varnothing$ to every remaining point of $A$. This would give a surjection onto $\mathcal P(A)$, contradicting the theorem. Thus the power set is strictly larger in cardinality. Iteration produces sets of strictly increasing sizes.

Every subset of $\mathbb N$ is represented uniquely by its membership bits, a sequence in $\{0,1\}^{\mathbb N}$. For a proposed list of these sequences, flip bit $n$ of row $n$ to obtain bit $n$ of the missing sequence. One disagreement per row is enough. The grid enumeration covered every **position** in an array of bits. Here one whole **row** is an item to be listed, with infinitely many independently selectable bits.

::: compute Find a missing row
```python
rows = ["0100", "1110", "0101", "1000"]
other = "".join("1" if row[i] == "0" else "0"
                for i, row in enumerate(rows))
print(other)
print([other[i] != row[i] for i, row in enumerate(rows)])
```
```output
1011
[True, True, True, True]
```
The construction now defeats four proposed four-bit rows. It would make no sense to use the same diagonal on a complete list of sixteen four-bit rows, because row four has no bit four with zero-based indexing. Infinite rows have a position for every natural index.
:::

## Place the rows on a real line {#interval}

Encode $b=(b_0,b_1,\ldots)$ by $x(b)=\sum_{n=0}^{\infty}2b_n/3^{n+1}$. The geometric series with every bit one sums to one, so this converges in $[0,1]$. If two sequences first differ at $k$, that digit contributes a difference $2/3^{k+1}$. All later differences together can cancel at most

$$
\sum_{n=k+1}^{\infty}\frac{2}{3^{n+1}}
=\frac{1}{3^{k+1}}.
$$

A positive gap remains. This is an injection into $[0,1]$. If that interval were countable, composing with its injection into $\mathbb N$ would make the binary sequences countable, contradicting Cantor’s theorem and the covering-list argument.

## Exercises {#exercises}

:::: exercise Recover a grid point {#ex-3-1} ★
Which pair has index $17$? Which rational appears there in our list?
::: solution
The diagonal starts are $0,1,3,6,10,15,21,\ldots$. Thus $s=5$, $i=17-15=2$ and $j=3$. Since $z_2=-1$, the rational is $-1/4$.
```check
same(pairnum(2,3),17)
```
:::
::::

:::: exercise Finite subsets {#ex-3-2} ★★
Show that all finite subsets of $\mathbb N$ form a countable set.
::: solution nocheck
Send $S$ to $\sum_{n\in S}2^n$. The sum is a natural number because $S$ is finite. If $S,T$ differ, take their greatest differing index $k$. Its contribution $2^k$ exceeds the sum $2^k-1$ of all smaller powers, and larger terms agree. Thus the codes differ, as required.
:::
::::

:::: exercise A countable union with enumerations supplied {#ex-3-3} ★★★
Suppose injections $e_i:A_i\to\mathbb N$ are supplied for every $i\in\mathbb N$. Prove that $\bigcup_i A_i$ is countable, even with overlaps. Identify where the supplied data enter.
::: solution nocheck
For $x$ in the union, let $i$ be the least index with $x\in A_i$ and use the code $p(i,e_i(x))$. Equal codes give equal $i$ and equal $e_i$ values, hence equal inputs. The proof uses a whole family of injections at once. Without it, selecting one injection for each of infinitely many sets requires justification. Module 5 discusses choice.
:::
::::

## Check yourself {#quiz}

```quiz

? What follows from the fact that the grid lists some rationals more than once?
- [ ] It prevents countability
- [x] The list is not injective
- [ ] No first occurrence exists
> Repeats leave the least-index argument intact.

? In Cantor’s construction, where does $D$ differ from $f(b)$?
- [ ] At every element
- [ ] Only outside $A$
- [x] At $b$
> Exactly one of the two subsets contains that element.

? Which collection is uncountable?
- [x] All infinite binary sequences
- [ ] All pairs of naturals
- [ ] All finite subsets of the naturals
> A binary sequence records exactly one subset of $\mathbb N$ by marking its members with ones, and every subset gives such a sequence. Apply Cantor’s theorem.
```
