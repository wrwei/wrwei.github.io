---
title: Parallel reductions and reproducibility
part: 3
minutes: 85
needs: Modules 2–4, floating-point rounding and logarithms
lead: Reorganising a sum can shorten a computation and change its answer. Design a reduction whose accuracy and dependence on worker count can be explained.
goals:
  - Distinguish arithmetic work, dependency depth and communication
  - Derive a summation error bound from the depth of a tree
  - Separate reproducibility from accuracy in a parallel design
---

## A shared scalar can hold up a solver {#reduction}

In Module 4 different workers could calculate separate rows of $Ap$. A row touching another worker's subdomain needs a few neighbouring values. Yet every worker computing $x+\alpha p$ needs the same step length $\alpha$. The denominator $p^\mathsf T Ap$ depends on all rows. Combining many local contributions into one value is called a **reduction**.

Let $n=2^k$ numbers be available. A serial sum starting with the first number uses $n-1$ additions in a chain. A balanced binary tree adds adjacent pairs, then pairs of partial sums, until one value remains. It uses
$$
n/2+n/4+\cdots+1=n-1
$$
additions too. Its longest dependency chain has just $k$ additions. The total work $W$ and the longest dependency depth $D$ give distinct lower bounds. With $P$ identical workers and one unit of time per addition, any schedule needs at least $\max(W/P,D)$ time units, even before communication.

For $P$ a power of two dividing $n$, suppose each worker serially reduces $n/P$ numbers, and then a binary tree combines the $P$ partial sums. In a simplified model with addition cost $a$ and one message delay $\ell$ per tree level, time to a single root is
$$
T_P=a(n/P-1)+(a+\ell)\log_2P .
$$
Returning the value to everyone requires a broadcast or a collective operation delivering the result to all workers. For fixed $n$ the local work shrinks as $P$ grows and communication can dominate. This estimate assumes balanced work, independent links and no overlap of communication with calculation.

## The shape of the tree affects rounding {#rounding}

For binary64 arithmetic with rounding to nearest and ties to even, set $L=2^{54}$. The next representable number above $L$ is $L+4$. Consequently
$$
\operatorname{fl}(\operatorname{fl}(L+1)-L)=0,\qquad
\operatorname{fl}(\operatorname{fl}(L-L)+1)=1 .
$$
The real-number sum is one in both cases. Even with the same data and hardware, a schedule that combines partial results in arrival order can give different answers from one run to the next.

::: proof A depth-dependent forward error bound
Assume exactly represented input numbers, no overflow or problematic underflow, and the per-addition model $\operatorname{fl}(x+y)=(x+y)(1+\delta)$ with $\abs\delta\le u$. Expand the tree recursively. Each leaf $x_i$ is multiplied by all rounding factors on its path to the root, at most $D$ factors. Hence
$$
\widehat S=\sum_i x_i(1+\theta_i),\qquad
\abs{\theta_i}\le(1+u)^D-1\le\frac{Du}{1-Du}
$$
if $Du<1$. The first inequality follows by expanding the products and taking absolute values. For the second, bound $\binom Dj$ by $D^j$ and extend the resulting geometric sum. The triangle inequality now gives
$$
\abs{\widehat S-S}\le \frac{Du}{1-Du}\sum_i\abs{x_i}.
$$
:::

A balanced tree changes the depth factor from $n-1$ to $\log_2n$ for powers of two. This is an absolute bound. For $S\ne0$ the relative bound also includes $\sum_i\abs{x_i}/\abs S$, which can be huge under cancellation. The smaller worst-case bound cannot guarantee that one particular input will be summed more accurately.

## Fix the arithmetic order independently of scheduling {#determinism}

Choose fixed contiguous blocks in global index order. Assign those blocks to available workers, compute each local result in a specified order and merge the results by block index in a specified tree. A worker can finish early without changing the parenthesisation. A different worker count changes which worker handles a block.

::: compute Simulate scheduling without threads
Compare a tree over worker-local serial sums with a fixed tree over four-element blocks. Simulate collecting results in reverse worker order. The reference is exact because all inputs here are exactly represented integers that we can add with Python integer arithmetic.
```python
from math import fsum

def serial(values):
    t = 0.0
    for v in values:
        t += v
    return t

def tree(values):
    row = list(values)
    while len(row) > 1:
        row = [row[i]+row[i+1] for i in range(0,len(row)-1,2)] + (
            row[-1:] if len(row)%2 else [])
    return row[0]

large = float(2**54)
data = [large, -large, 1.0, 1.0]*256
truth = sum(map(int, data))
print(truth, fsum(data))
for workers in (1, 2, 4, 16, 64, 256):
    width = len(data)//workers
    local = [serial(data[i:i+width]) for i in range(0,len(data),width)]
    by_block = [None]*(len(data)//4)
    for w in reversed(range(workers)):
        for b in range(w, len(by_block), workers):
            by_block[b] = serial(data[4*b:4*b+4])
    print(workers, tree(local), tree(by_block))
```
```output
512 512.0
1 2.0 512.0
2 4.0 512.0
4 8.0 512.0
16 32.0 512.0
64 128.0 512.0
256 512.0 512.0
```
The fixed blocks happen to sum accurately here. Swapping the two middle entries of each block gives another reproducible calculation with a different error. For bitwise agreement across environments, also control precision, rounding modes, compiler transformations and the handling of fused operations.
:::

When reporting a result, state what should agree. A tolerance on a physically meaningful output can suffice for model comparison. Exact replay of a floating-point trajectory is a stronger requirement. In an iterative solve a tiny difference in a reduction can change a stopping decision by one iteration, so compare the final residual independently.

## Exercises {#exercises}

:::: exercise Count additions {#ex-5-1} ★
For $n=1024$, $P=16$, $a=1$ and $\ell=8$, calculate the model time to the root and compare with a serial chain.
::: solution
There are $63$ local additions in sequence and four communication levels costing $9$ each. The total is $99$ versus $1023$ serial time units. The model speedup is $1023/99\approx10.33$ before any broadcast.
```check
same(1024//16-1+9*4,99)
same(Rational(1023,99),Rational(31,3))
```
:::
::::

:::: exercise A reproducible loss {#ex-5-2} ★★
For the modified four-element block $(L,1,-L,1)$ with $L=2^{54}$, find the serial block result and the final sum over $256$ blocks.
::: solution
The first one is lost when added to $L$. The next addition gives zero and the last gives one. The fixed tree sums to $256$ instead of $512$.
```check
big = float(2**54)
same(int(((big+1)-big)+1)*256,256)
same((2**54+1-2**54+1)*256,512)
```
:::
::::

:::: exercise A serial fraction {#ex-5-3} ★★★
A fraction $f$ of a serial execution time cannot be parallelised. Assume the rest divides perfectly among $P$ workers without overhead. Derive the speedup and its limiting value for $f=0.05$.
::: solution
Normalise serial time to one. The idealised parallel time is $f+(1-f)/P$, so the speedup is its reciprocal. This is Amdahl's law for a fixed problem. For $f=1/20$ the limit is $20$. Any added communication overhead lowers the attainable speedup in this model.
```check
same(limit(1/(Rational(1,20)+Rational(19,20)/x),x,oo),20)
```
:::
::::

## Check yourself {#quiz}

```quiz
? For $n=2^k$ inputs with $k\ge2$, what does a balanced tree reduce compared with a serial sum starting from its first leaf?
- [ ] The number of input values
- [x] The longest dependency chain
- [ ] The total number of additions
> Both require $n-1$ additions.

? For $S\ne0$, which quantity can amplify the relative summation error under cancellation?
- [ ] $\abs S/\sum_i\abs{x_i}$
- [ ] The number of nonnegative entries alone
- [x] $\sum_i\abs{x_i}/\abs S$
> A small exact sum may result from large opposing contributions.

? What keeps the arithmetic order stable when the worker count changes?
- [x] Fixed global blocks and a specified merge tree
- [ ] Merging by arrival time
- [ ] Using one block per worker for every worker count
> Keep the reduction structure independent of task assignment.
```
