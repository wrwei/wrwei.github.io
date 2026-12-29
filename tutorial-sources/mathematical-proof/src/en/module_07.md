---
title: Induction and the first missing case
part: 3
minutes: 55
needs: Modules 2 and 5
lead: Derive a sum by induction, repair a faulty overlap argument and use a stronger hypothesis to handle factorisation.
goals:
  - Match a base case to the stated range
  - Prove the step without assuming its conclusion
  - Choose between ordinary and strong induction
---

## One step, every time {#step}

Arrange dots into a square of side $k$. A new row of $k$ dots, a new column of $k$ dots and a corner make a square of side $k+1$. The border has $2k+1$ dots, the next odd number. This suggests a formula for every positive integer $n$.

$$
P(n):\quad 1+3+\cdots+(2n-1)=n^2.
$$

::: proof Induction
**Base case.** For $n=1$, both sides equal 1.

**Step.** Fix any integer $k\ge1$. Suppose $P(k)$ holds. Split the sum for $k+1$ after its first $k$ terms. By the induction hypothesis, the sum under the brace equals $k^2$.

$$
\underbrace{1+3+\cdots+(2k-1)}_{k^2}+(2k+1)
=k^2+2k+1=(k+1)^2.
$$

Thus $P(k)$ implies $P(k+1)$ for every $k\ge1$. With the base case, induction gives $P(n)$ for all $n\ge1$.
:::

Why do these two checks suffice? If a positive integer failed, choose the least failure $m$. The base case forces $m>1$. Then $m-1$ succeeds and the step forces $m$ to succeed too. This contradicts the choice of $m$.

## A convincing but broken argument {#overlap}

“Every list of $n$ coloured tiles has just one colour. A single tile plainly does. In a list of $k+1$ tiles the first $k$ have one colour by induction and the last $k$ also have one colour. A shared tile forces those colours to agree.”

::: compute Count the shared positions
List positions starting at 1 and inspect the first few transitions. Which step does the argument actually prove?
```python
for k in range(1, 5):
    left = set(range(1, k+1))
    right = set(range(2, k+2))
    print(k, sorted(left & right))
```
```output
1 []
2 [2]
3 [2, 3]
4 [2, 3, 4]
```
At $k=1$ the two groups do not meet. The argument only works for $k\ge2$. One would need a true base case at 2, which a red and a blue tile refute.
:::

## When the previous case is too narrow {#strong}

**Strong induction** lets the step use all earlier cases in the stated range. To justify it, consider a least failure again. Every smaller permitted case succeeds. Any argument deriving the current case from those earlier ones rules out the failure.

::: theorem
Every integer $n\ge2$ is a product of primes, allowing a single prime as a product.
:::

::: proof
The integer 2 is prime. For $n>2$, assume the assertion for every integer from 2 to $n-1$. If $n$ is prime, we are done. Otherwise $n=ab$ with $2\le a,b<n$. Both factors have prime decompositions by the hypothesis. Concatenate their lists of primes to decompose $n$.
:::

For $n=35$ the useful cases are 5 and 7. Knowing a decomposition of 34 alone gives little help. We have proved existence here. Whether the list of primes is unique up to order needs a separate argument.

## Exercises {#exercises}

:::: exercise An empty sum {#ex-7-1} ★
If the sum of zero terms is zero, can the square identity start at $n=0$?
::: solution
Yes. At zero both sides vanish. Adding $2k+1$ also works at $k=0$, since the first new term is 1.
```check
same(sum([]),0**2)
```
:::
::::

:::: exercise A triangular count {#ex-7-2} ★★
Prove $1+\cdots+n=n(n+1)/2$ for $n\ge1$.
::: solution
At 1 the formula gives 1. Assuming it at $k$, the new sum is $k(k+1)/2+(k+1)=(k+1)(k+2)/2$, the desired expression at $k+1$.
```check
same(x*(x+1)/2+(x+1),(x+1)*(x+2)/2)
```
:::
::::

:::: exercise Two stamp values {#ex-7-3} ★★★
Show every integer amount $n\ge8$ can be made with stamps worth 3 or 5 units.
::: solution
Start with $8=3+5$, $9=3+3+3$ and $10=5+5$. For $n\ge11$, the smaller amount $n-3$ is at least 8. Strong induction supplies it, and one extra stamp of value 3 makes $n$.
```check
same([3+5,3+3+3,5+5],[8,9,10])
```
:::
::::

## Check yourself {#quiz}

```quiz
? A proof starts at 5 and advances by 2. Which indices does it cover?
- [x] Odd integers from 5 onwards
- [ ] All integers from 5 onwards
- [ ] All odd positive integers
> The sequence of proved indices begins 5, 7, 9.

? What can strong induction assume at $n$ when starting at 2?
- [ ] All cases $2\le j\le n$
- [ ] Only $j=n-1$
- [x] All cases $2\le j<n$
> The current case is the target and must be derived.

? What does the prime-product argument establish?
- [ ] Uniqueness of the listed order
- [x] Existence of a decomposition
- [ ] There are only finitely many primes
> It constructs a decomposition by joining smaller ones.
```
