---
title: Divisors and perfect numbers
part: 2
minutes: 45
needs: Module 3 and finite geometric sums
lead: How many rectangles have integer sides and area 36? Count the divisors, then add them to discover a special property of 28.
goals:
  - Count divisors by choosing exponents
  - Derive a product formula for the sum of divisors
  - Prove a sufficient condition for an even perfect number
---

## Count the possible widths {#count}

For positive integer side lengths, choosing a width $d$ fixes the height of a rectangle of area 36 as $36/d$. A valid width is a positive divisor of 36. Because $36=2^2\cdot3^2$, every width is $2^i3^j$ with $0\le i,j\le2$. This gives nine widths. If rotating the rectangle does not change it, pair $d$ with $36/d$. Four pairs and the single square $6\times6$ give five shapes.

::: definition Two divisor functions
For a positive integer $n$, write $\tau(n)$ for the number of its positive divisors and $\sigma(n)$ for their sum. Both include $1$ and $n$, counted just once when $n=1$.
:::

## Count or add {#sum}

Let $n=\prod_{i=1}^r p_i^{e_i}$ be its prime decomposition with distinct primes. Every divisor arises in exactly one way by choosing one exponent from $0$ through $e_i$ for each $p_i$. Counting the choices gives the first formula. Multiplying out the second formula gives each divisor exactly once.

$$
\tau(n)=\prod_{i=1}^r(e_i+1),\qquad
\sigma(n)=\prod_{i=1}^r(1+p_i+\cdots+p_i^{e_i}).
$$

For $36$ the sum is $(1+2+4)(1+3+9)=91$. Each factor in brackets is a finite geometric sum $(p_i^{e_i+1}-1)/(p_i-1)$. For coprime $a,b$ the prime lists are disjoint, so both functions are **multiplicative**. For instance $\sigma(ab)=\sigma(a)\sigma(b)$ in this case. The condition matters because $\sigma(4)=7$ while $\sigma(2)^2=9$.

## A number equal to the sum of its proper divisors {#perfect}

The proper positive divisors of 28 are $1,2,4,7,14$. Their sum is 28. Such a number is **perfect**, or equivalently $\sigma(n)=2n$. For 28 the large odd factor 7 equals $1+2+4$. The coincidence suggests a construction.

::: theorem Euclid's construction
If $k\ge2$ is an integer and $q=2^k-1$ is prime, then $N=2^{k-1}q$ is perfect.
:::

::: proof
The odd prime $q$ is coprime to $2^{k-1}$ and has just two positive divisors. Thus

$$
\sigma(N)=(2^k-1)(1+q)=q\cdot2^k=2N.
$$
:::

::: compute A finite census
Count by direct division to obtain an independent check on the product formulas. Predict what the program will report for $k=4$ before you run it.
```python
def divisors(n):
    return [d for d in range(1, n+1) if n % d == 0]

print(len(divisors(36)), sum(divisors(36)))
print([n for n in range(1, 501) if sum(divisors(n)) == 2*n])
k = 4
n = 2**(k-1) * (2**k - 1)
print(n, sum(divisors(n)), 2*n)
```
```output
9 91
[6, 28, 496]
120 360 240
```
For $k=4$ the odd factor is 15. The extra divisors 3 and 5 are exactly what the proof would miss if we dropped the prime hypothesis. A computer search over this interval cannot decide what happens beyond 500.
:::

## Exercises {#exercises}

:::: exercise A rectangular array {#ex-6-1} ★
How many positive divisors does 72 have? How many rectangles of area 72 with positive integer sides remain up to rotation?
::: solution
Since $72=2^3\cdot3^2$, we get $4\cdot3=12$ divisors. It is not a square, so all divisors pair off into six rectangles.
```check
same(sum(72%j==0 for j in range(1,73)),12)
```
:::
::::

:::: exercise The next construction {#ex-6-2} ★★
Take $k=5$ and verify the construction by summing divisors in two groups.
::: solution
Since $31$ is prime, the divisors of $496$ are $1,2,4,8,16$ and these five multiplied by 31. Their sum is $31+31^2=992=2\cdot496$.
```check
same(sum(j for j in range(1,497) if 496%j==0),992)
```
:::
::::

:::: exercise An odd number of divisors {#ex-6-3} ★★★
Prove that $\tau(n)$ is odd precisely when $n$ is a square, including $n=1$.
::: solution nocheck
Each divisor $d$ is paired with $n/d$. A fixed point occurs exactly when $d^2=n$ and is unique among positive integers. Thus the count is odd exactly for squares. The only divisor of 1 pairs with itself.
:::
::::

## Check yourself {#quiz}

```quiz
? If a prime has exponent 4 in $n$, how many exponents can it have in a positive divisor of $n$?
- [ ] 4
- [ ] 3
- [x] 5
> The allowed exponents run from zero through four.

? What is $\sigma(6)$?
- [ ] 6
- [x] 12
- [ ] 4
> Add $1+2+3+6$.

? Where is primality used in Euclid's construction?
- [x] In $\sigma(q)=1+q$
- [ ] In $1+q=2^k$
- [ ] In the sum of powers of 2
> A composite $q$ has additional positive divisors.
```
