---
title: From a definition to a direct proof
part: 1
minutes: 45
needs: Module 1 and expanding brackets
lead: Turn a divisibility claim into a request for an integer, then build that integer from the hypotheses.
goals:
  - Separate a hypothesis from a conclusion
  - Use independent names for independent witnesses
  - Recognise closure under integer combinations
---

## What would count as an answer? {#divides}

A warehouse packs items in boxes of 6. One depot sends 42 items and another sends 30. Can you combine the deliveries without opening a box? A proof should also cover quantities you have never seen.

::: definition Divisibility
For integers $d,a$, write $d\mid a$ if there exists an integer $k$ such that $a=dk$. Read the vertical bar as “divides”.
:::

Suppose $d\mid a$ and $d\mid b$. Open each definition with a fresh name, $a=dr$ and $b=ds$. Using the same letter twice would assume $a=b$. Our target $d\mid(a+b)$ asks for a single integer multiplying $d$. Factor the sum to discover it.

$$
a+b=dr+ds=d(r+s).
$$

Since $r+s$ is an integer, it is the witness. In the warehouse $r=7$ and $s=5$, so the combined shipment fills 12 boxes.

## The same move in a more useful form {#combination}

::: theorem Integer combinations
If $d\mid a$ and $d\mid b$, then $d\mid(ua+vb)$ for **all integers** $u,v$.
:::

::: proof
Fix arbitrary integers $u,v$. Substitute the two witnesses above to obtain $ua+vb=d(ur+vs)$. Products and sums of integers are integers, so $ur+vs$ works. No division by $d$ was needed.
:::

::: example A common divisor
If a positive integer $d$ divides both 35 and 22, it divides $7\cdot35-11\cdot22=3$. It also divides $22-7\cdot3=1$. Thus $d=1$. Why does this last step need positivity? The integer $-1$ divides 1 as well.
```check
same(7*35-11*22,3)
same(22-7*3,1)
same(gcd(35,22),1)
```
:::

## Which coefficients matter? {#lab}

::: compute Find small integer combinations
Find all coefficients between −8 and 8 that express 1 using 35 and 22. The first proof never required the coefficients to be small. A failed bounded search would leave the question open.
```python
def pairs(a, b):
    window = range(-8, 9)
    return [(u, v) for u in window for v in window
            if u*a + v*b == 1]

print(pairs(35, 22))
print(pairs(35, 21))
```
```output
[(-5, 8)]
[]
```
Each pair in the output gives a shorter proof that 35 and 22 have no positive common divisor greater than 1. Try 35 and 21 instead. Explain the empty list using their common divisor 7.
:::

::: pitfall
Allowing arbitrary rational coefficients would break the theorem. Although 6 divides 12, multiplying 12 by $1/4$ gives 3. The last sentence about the witness being an integer carries real weight.
:::

## Exercises {#exercises}

:::: exercise Witness or quotient? {#ex-2-1} ★
Give a witness for $7\mid(-42)$ and decide $7\mid0$.
::: solution
Use $-6$ and $0$ respectively. Both are allowed integers.
```check
same(7*(-6),-42)
same(7*0,0)
```
:::
::::

:::: exercise Transitivity {#ex-2-2} ★★
Prove $a\mid b$ and $b\mid c$ imply $a\mid c$.
::: solution nocheck
Write $b=ar$ and $c=bs$ with integer $r,s$. Then $c=a(rs)$ and $rs$ is an integer. This works even when $a=0$.
:::
::::

:::: exercise Undo a sum {#ex-2-3} ★★★
Prove $d\mid(a+b)$ and $d\mid(a-b)$ imply $d\mid2a$. May we conclude $d\mid a$?
::: solution
Add the two multiples to get $2a$. Choose $a=b=1$ and $d=2$. The two multiples are 2 and 0, yet 2 does not divide 1. Cancelling 2 would have assumed more than we know.
```check
same([(1+1)%2,(1-1)%2,1%2],[0,0,1])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which equation expresses $a\mid b$ for some integer $k$?
- [ ] $a=bk$
- [ ] $a+b=k$
- [x] $b=ak$
> The divisor multiplies the witness to give the dividend.

? If $a=dr$ and $b=ds$, what witnesses $d\mid(2a-b)$?
- [ ] $r-2s$
- [x] $2r-s$
- [ ] $2a-b$
> Factoring out $d$ leaves $2r-s$.

? Under our definition, which integers does zero divide?
- [x] Only zero
- [ ] Every integer
- [ ] None
> The only possible product $0k$ is zero, and $k=0$ supplies a witness.
```
