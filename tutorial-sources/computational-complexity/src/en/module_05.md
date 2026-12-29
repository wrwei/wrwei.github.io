---
title: Space, reachability and repeated configurations
lead: A search can reuse its work space at the price of recomputing previous answers. How far can a small memory take it?
part: 3
minutes: 55
needs: Directed paths, recursion and polynomial time
goals:
  - Separate work space from running time
  - Trace a recursive test for bounded reachability
  - Explain the standard containments from P to EXPTIME
---

## Reuse a counter {#memory}

Use a read-only input tape with end markers that its head cannot cross and count the greatest amount of working memory used at any instant. **PSPACE** consists of languages decidable by a deterministic machine with polynomial work space. A polynomial-time machine visits at most polynomially many cells. Thus $\mathrm{P}\subseteq\mathrm{PSPACE}$. A counter with $b$ bits can pass through $2^b$ values in succession, overwriting each old value as it goes.

For an NP problem enumerate all candidate certificates up to the polynomial length bound, running the verifier and discarding its workspace after each trial. Keep only the input, current candidate and one verification run. Every run takes polynomial time, hence polynomial space. The outer loop is finite. This proves $\mathrm{NP}\subseteq\mathrm{PSPACE}$ without asserting a polynomial time bound on the search.

## Guess the middle by enumeration {#reach}

Let $R(u,v,k)$ mean a path from $u$ to $v$ using at most $2^k$ directed edges, allowing zero edges. For $k=0$ check $u=v$ or the edge $u\to v$. Otherwise enumerate the possible midpoints $m$. Accept if at least one satisfies

$$
R(u,m,k-1)\land R(m,v,k-1).
$$

Split a witnessing path after $2^{k-1}$ edges or at the end if shorter. Conversely two such paths concatenate to a walk of allowed length. Removing cycles can only shorten it. For $n$ vertices, a bound of $n-1$ edges covers every reachable pair.

::: compute Compare peak recursion depth with total calls
```python
g = [(1,), (2,), (3,), (4,), ()]
def trial(k):
    calls = 0
    def reach(u,v,j):
        nonlocal calls
        calls += 1
        if j == 0:
            return u == v or v in g[u]
        for m in range(len(g)):
            if reach(u,m,j-1) and reach(m,v,j-1):
                return True
        return False
    answer = reach(0,4,k)
    return answer, k+1, calls
for k in range(4):
    print(k,trial(k))
assert not trial(1)[0] and trial(2)[0]
```
```output
0 (False, 1, 1)
1 (False, 2, 8)
2 (True, 3, 35)
3 (True, 4, 43)
```
:::

The five-vertex chain requires four edges. With $k=2$, two recursive tests sharing midpoint 2 succeed. Run them sequentially and reuse their memory. Without memoisation, each frame needs only a few vertex identifiers, a level and a control position. For $n\ge2$, set $k=\lceil\log_2 n\rceil$. The $k+1$ active frames each use $O(\log n)$ bits, giving $O(\log^2 n)$ work bits with a read-only graph. The code reports the peak depth of `reach` as $k+1$ because its first chain of calls always reaches level zero. Python call frames illustrate the nesting and have their own overhead.

## Counting entire configurations {#configurations}

For fixed input of length $N$, a deterministic decider using polynomial work space has at most $2^{q(N)}$ configurations for some polynomial $q$. A configuration specifies the control state, head positions and working tape contents. Each work cell needs only a constant number of bits, and each head position takes at most logarithmically many bits in the accessible tape length. Thus a polynomial-length bit string encodes the whole configuration. If a configuration recurred, the intervening steps would repeat forever, contradicting termination. Thus the running time is at most $2^{q(N)}$. Languages decidable in deterministic time $2^{\mathrm{poly}(N)}$ form **EXPTIME**.

Together we have $\mathrm{P}\subseteq\mathrm{NP}\subseteq\mathrm{PSPACE}\subseteq\mathrm{EXPTIME}$. These arguments establish inclusions. They do not prove strictness of any adjacent pair.

## Exercises {#exercises}

:::: exercise The first useful depth {#ex-5-1} ★
Which smallest $k$ covers all simple paths on 10 vertices?
::: solution
At most 9 edges are required. Since $2^3=8$ and $2^4=16$, choose 4.
```check
same((9-1).bit_length(),4)
```
:::
::::

:::: exercise A short second half {#ex-5-2} ★★
Why include $u=v$ in the base case even in a graph with no loops?
::: solution nocheck
A one-edge path must also pass a two-edge bound. Its second half can be a zero-edge path at the destination. An adjacency-only test would miss that split.
:::
::::

:::: exercise Implicit graphs {#ex-5-3} ★★★
Suppose the vertex set consists of all $b$-bit strings and adjacency can be checked with $O(b)$ work space. Bound the work space of the midpoint method.
::: solution nocheck
There are $2^b$ vertices. Use $k=b$, store $O(b)$ bits per frame and enumerate midpoints by a reusable counter. Depth $b+1$ gives $O(b^2)$ work bits for positive $b$, without storing the graph.
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity controls the space in the recursive search?
- [ ] Total calls alone
- [x] Simultaneous frames and their sizes
- [ ] Number of valid answers
> Completed calls release their workspace.

? What forces an endless repeat for a deterministic machine on a fixed input?
- [x] A repeated full configuration
- [ ] A repeated state only
- [ ] Reading the same symbol twice
> An identical configuration fixes the entire future.

? What does certificate enumeration show?
- [ ] P equals NP
- [ ] NP contains every decidable language
- [x] NP lies in PSPACE
> The verifier can reuse space between candidates.
```
