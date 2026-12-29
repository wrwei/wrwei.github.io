---
title: Why prime decompositions are unique
part: 1
minutes: 55
needs: Module 1 and strong induction
lead: Two students split 84 into different products. Prove that if they keep splitting, both lists of primes must agree up to order.
goals:
  - Separate the existence and uniqueness arguments
  - Derive Euclid's lemma from Bézout's identity
  - Prove that no finite list contains every prime
---

## Two ways to start {#existence}

One student writes $84=7\cdot12$ while the other starts from $84=6\cdot14$. Continue to split any factor that is itself a product of two smaller positive integers greater than 1. The final lists are $7,3,2,2$ and $2,3,2,7$. Two questions arise. Will this always finish? Could a different choice produce a third list with three copies of 2?

A **prime** is an integer greater than 1 whose only positive divisors are 1 and itself. An integer greater than 1 that is not prime is **composite**. The integer 1 belongs to neither class.

::: theorem Existence
Every integer $n\ge2$ is a product of one or more primes.
:::

::: proof
Use strong induction. The smallest case is 2, itself prime. Suppose the claim holds for all integers from 2 to $n-1$. If $n$ is prime we are done. Otherwise $n=ab$ with $2\le a,b<n$. Apply the induction hypothesis to both factors and concatenate their lists.
:::

## Why a prime cannot hide {#lemma}

For composite divisors the rule “if $d\mid ab$ then $d\mid a$ or $d\mid b$” can fail. We have $6\mid 2\cdot3$ although neither factor is divisible by 6. What changes for a prime?

::: theorem Euclid's lemma
If $p$ is prime and $p\mid ab$, then $p\mid a$ or $p\mid b$.
:::

::: proof
If $p\mid a$ we are done. Otherwise $\gcd(p,a)=1$ since the only other possible common positive divisor is $p$. By [Bézout's identity](module_01_EN.html#bezout), $up+va=1$ for some integers $u,v$. Multiply by $b$. Both terms on the left of $upb+vab=b$ are divisible by $p$. Hence $p\mid b$.
:::

## Cancel one match at a time {#uniqueness}

Suppose $p_1\cdots p_r=q_1\cdots q_s$ with every factor prime. Apply the lemma to the first factor on the right and the product of the rest, repeating as needed. Since $p_1$ divides the product, it must divide some $q_j$. Being larger than 1, it must equal that prime. Cancel this pair and repeat. If one list ran out first, 1 would equal a nonempty product of primes, which is impossible. This establishes uniqueness including repetitions. Together the existence and uniqueness results form the **fundamental theorem of arithmetic**.

## Can the list of all primes end? {#infinity}

Given any nonempty finite list of primes, let $P$ be their product. Each listed prime divides $P$, so none divides $P+1$, since otherwise it would divide the difference 1. By existence, $P+1$ has a prime divisor. That divisor must be new. This proves there are infinitely many primes.

::: compute Test the tempting stronger claim
Must $P+1$ itself be prime? For the first six primes, check the following proposed counterexample.
```python
from math import prod

known = [2, 3, 5, 7, 11, 13]
n = prod(known) + 1
print(n, 59 * 509)
print([n % p for p in known])
```
```output
30031 30031
[1, 1, 1, 1, 1, 1]
```
The factorisation $30031=59\cdot509$ proves that the number is composite. Both 59 and 509 exceed 1. The remainders show why this example is consistent with the proof.
:::

## Exercises {#exercises}

:::: exercise A fourth factor {#ex-2-1} ★
Can 84 equal the product of three 2s and another integer?
::: solution
No. That would make 84 divisible by 8. Dividing gives $84=8\cdot10+4$.
```check
same(84%8,4)
```
:::
::::

:::: exercise Why exclude 1? {#ex-2-2} ★★
Which part of the fundamental theorem would fail if 1 counted as a prime?
::: solution nocheck
Existence still holds, but uniqueness fails. The expressions $2$ and $1\cdot2$ would both be prime decompositions and no permutation changes their different lengths.
:::
::::

:::: exercise A general cancellation rule {#ex-2-3} ★★★
Let $\gcd(a,b)=1$ and $a\mid bc$. Prove $a\mid c$ without assuming $a$ prime.
::: solution nocheck
Choose integers $u,v$ with $ua+vb=1$. Then $c=uac+vbc$ is a sum of two multiples of $a$. Coprimality supplies exactly the step used in the lemma.
:::
::::

## Check yourself {#quiz}

```quiz
? Which fact allows strong induction in the existence proof?
- [ ] Each factor is prime
- [ ] Every factor is odd
- [x] Both factors are smaller than the original integer
> Composite factors may need further decomposition.

? Why does $p\mid q$ force $p=q$ for primes?
- [ ] All primes are odd
- [x] The only positive divisor of $q$ larger than 1 is $q$
- [ ] All primes have the same size
> The definition of primality supplies the equality.

? Which conclusion about $P+1$ is guaranteed?
- [x] It has a prime divisor absent from the list
- [ ] It is prime
- [ ] It is a multiple of every listed prime
> Dividing $P+1$ by any listed prime leaves remainder 1.
```
