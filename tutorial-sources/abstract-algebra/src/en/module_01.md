---
title: Symmetries and groups
part: 1
minutes: 60
needs: Sets, functions and composition
lead: Turn a triangle over and rotate it. Following one vertex reveals why the order of two reversible operations can change the answer.
goals:
  - Multiply permutations using an explicit convention
  - Check the group axioms and distinguish associativity from commutativity
  - Prove cancellation and find the inverse of a product
---

## Six ways to fit a triangle {#triangle}

Cut an equilateral triangle from card. Label its corners $0,1,2$ anticlockwise and trace the outline on paper. You can place corner $0$ in any of three positions. Corner $1$ then has two choices if you may turn the card over. The last corner is forced. All six placements fit because all three sides have equal length.

Record a motion by listing where each corner goes. A **permutation** is a bijection from a set to itself. The tuple $(1,2,0)$ here is an image list, meaning $0\mapsto1$, $1\mapsto2$, $2\mapsto0$. Call this rotation $r$. Let $s$ be the reflection fixing $0$ and swapping $1$ and $2$. Write $pq$ for the composite $p\circ q$, so apply $q$ first.

::: example Track every corner
For $rs$, corner $0$ stays at $0$ under $s$ and moves to $1$ under $r$. In the other order, $r$ takes it to $1$ and $s$ takes that to $2$. Complete the two rows by looking up the destination twice.

| Motion | Image of 0 | Image of 1 | Image of 2 |
|---|---|---|---|
| $rs$ | 1 | 0 | 2 |
| $sr$ | 2 | 1 | 0 |

Thus $rs\ne sr$. Both products still describe symmetries of the triangle.
```check
rot,ref=(1,2,0),(0,2,1)
def comp(p,q): return tuple(p[i] for i in q)
same(comp(rot,ref),(1,0,2))
same(comp(ref,rot),(2,1,0))
```
:::

## What makes a group? {#axioms}

::: definition Group
A **group** consists of a set $G$ and a binary operation taking each pair $a,b\in G$ to one element $ab\in G$ (**closure**). Three laws hold.

1. **Associativity.** For all $a,b,c$, $(ab)c=a(bc)$.
2. **Identity.** Some $e\in G$ satisfies $ea=ae=a$ for every $a$.
3. **Inverses.** Each $a$ has an $a^{-1}\in G$ with $aa^{-1}=a^{-1}a=e$.

A group is **abelian** if $ab=ba$ for every pair.
:::

The six symmetries form a group. Composing two bijections gives a bijection. Both parenthesisations of three motions send a corner $i$ to $a(b(c(i)))$. Leaving the card alone gives $e$, and tracing a motion backwards gives its inverse. Every permutation of these three vertices occurs, so we can call this group $S_3$, the symmetric group on three letters. The table proves it is nonabelian.

For a second example, the integers with addition form an abelian group. The identity is $0$ and the inverse of $a$ is $-a$. With multiplication, the same integers fail the inverse law because no integer times $2$ equals $1$. Always name the operation.

## Undoing a product {#inverse}

::: theorem Cancellation and inverses
In a group, $ab=ac$ implies $b=c$. Every element has a unique inverse, and $(ab)^{-1}=b^{-1}a^{-1}$.
:::

::: proof
Multiply $ab=ac$ on the left by $a^{-1}$. Associativity puts $a^{-1}$ beside $a$, so $eb=ec$. This gives $b=c$. In particular, $ab=ac=e$ forces any two inverses of $a$ to agree.

Now $(ab)(b^{-1}a^{-1})=a(bb^{-1})a^{-1}=e$. Multiplying in the reverse order gives $b^{-1}(a^{-1}a)b=e$ too. Uniqueness identifies the inverse.
:::

::: compute Find every symmetry from two moves
Use the tuples as lookup tables. Powers mean repeated composition, with $r^0=e$. Predict the number of distinct moves among $r^k$ and $r^ks$ for $k=0,1,2$.
```python
def compose(p, q):
    return tuple(p[i] for i in q)

r, s = (1, 2, 0), (0, 2, 1)
power = (0, 1, 2)
moves = set()
for k in range(3):
    moves.add(power)
    moves.add(compose(power, s))
    power = compose(power, r)
print(sorted(moves))
print(all(compose(p, q) in moves
          for p in moves for q in moves))
```
```output
[(0, 1, 2), (0, 2, 1), (1, 0, 2), (1, 2, 0), (2, 0, 1), (2, 1, 0)]
True
```
The last line checks closure on all 36 pairs. If you change the reflection to the identity, closure still holds. Which placements disappear?
:::

## Exercises {#exercises}

:::: exercise Undo a turn {#ex-1-1} ★
Find $r^{-1}$ as a tuple and express it as a positive power of $r$.
::: solution
The preimages of $0,1,2$ are $2,0,1$. Thus $r^{-1}=(2,0,1)=r^2$. A third turn restores all three corners.
```check
same(comp(rot,rot),(2,0,1))
same(comp(rot,comp(rot,rot)),(0,1,2))
```
:::
::::

:::: exercise Solve with the factor on the correct side {#ex-1-2} ★★
Solve $sx=r$ and $ys=r$ as permutations. Are the answers equal?
::: solution
Since $s^2=e$, multiply the first equation on the left by $s$ to obtain $x=sr=(2,1,0)$. Multiply the second on the right by $s$ to obtain $y=rs=(1,0,2)$. They already disagree on corner $0$.
```check
same(comp(ref,(2,1,0)),rot)
same(comp((1,0,2),ref),rot)
```
:::
::::

:::: exercise A different operation on the integers {#ex-1-3} ★★★
Define $a*b=a+b+1$. Prove this is a group and solve $5*x=2$.
::: solution
The result is integral. Both $(a*b)*c$ and $a*(b*c)$ equal $a+b+c+2$. The identity is $-1$ because $a*(-1)=(-1)*a=a$. Solving $a*b=-1$ gives $b=-a-2$, also a left inverse by symmetry. Finally $5+x+1=2$ gives $x=-4$.
```check
def star(u,v): return u+v+1
same(star(star(a,b),c),star(a,star(b,c)))
same(star(a,-1),a)
same(star(a,-a-2),-1)
same(star(5,-4),2)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which motion happens first in $rs$?
- [ ] $r$
- [x] $s$
- [ ] $r^{-1}$
> We apply the rightmost function first, so $(rs)(i)=r(s(i))$.

? Which law allows you to move parentheses in $abc$?
- [x] Associativity
- [ ] Commutativity
- [ ] Closure
> Associativity keeps the factors in the same order while changing their grouping.

? If $ab=e$ in a group, what is $ba$?
- [ ] $a$
- [ ] It depends on whether the group is abelian
- [x] $e$
> Cancelling $a$ from $ab=aa^{-1}$ gives $b=a^{-1}$, so $ba=e$.
```
