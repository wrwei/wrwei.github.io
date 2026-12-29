---
title: Counting spanning trees with a determinant
part: 3
minutes: 80
needs: Module 3 and the multilinearity of the determinant
lead: A square with a diagonal has five edges. Exactly eight ways of keeping three edges connect all four vertices. Recover that count from a matrix and prove why the method works for any connected graph.
goals:
  - Derive the graph Laplacian from an incidence matrix
  - Prove a determinant expansion for a product of rectangular matrices
  - Use the expansion to prove the matrix-tree theorem
---

## Why eight? {#example}

The edges are $AB,BC,CD,DA,AC$. A spanning tree keeps all four vertices and exactly three edges. Without the diagonal, delete any one side of the square. That gives four trees. With the diagonal already joining $A,C$, choose one of $AB,BC$ to connect $B$, and one of $AD,CD$ to connect $D$. This gives four more. Every choice is connected, and [the tree edge count](../mathematical-proof/module_08_EN.html) rules out a cycle.

Try this on a dense graph with twenty vertices. There are far too many nineteen-edge subsets to check by hand. Instead we will turn connectivity into a statement about columns of a matrix. This lesson works over the real numbers, so the signs in the columns matter.

## Orient each edge temporarily {#laplacian}

Choose a direction for each edge of a connected graph with $n\ge2$ vertices and $m$ edges. Its **incidence matrix** $B$ has one row per vertex and one column per edge. For $u\to v$ the column has $-1$ at $u$, $+1$ at $v$ and zeros elsewhere. Put $L=BB^\top$. The diagonal entry at $u$ is its degree. Distinct rows have a nonzero product in a column exactly when its edge joins those two vertices, and that product is $-1$. Thus

$$
L=\operatorname{diag}(\deg v)-A,
$$

where $A$ is the adjacency matrix. This is the **graph Laplacian**. Reversing an edge negates a column of $B$, leaving $L$ unchanged. The rows of $L$ sum to zero. Its full determinant vanishes, so the count will have to come from a smaller matrix.

Choose a root vertex and delete its row from $B$, leaving a matrix $Q$ with $p=n-1$ rows. Then $QQ^\top$ is $L$ with the root row and column deleted. For a set $S$ of $p$ edges write $Q_S$ for the square matrix of the corresponding columns, in the original order.

## Why the minors are squared {#expansion}

::: theorem A case of the Cauchy–Binet formula
For a real $p$ by $m$ matrix $Q$ with $p\le m$,

$$
\det(QQ^\top)=\sum_{S:\,\#S=p}\det(Q_S)^2.
$$
:::

::: proof
Write $q_j$ for column $j$ of $Q$. Column $i$ of $QQ^\top$ is $\sum_j Q_{ij}q_j$. By [multilinearity](../linear-algebra/module_06_EN.html#determinant), expand the determinant by choosing one $q_{j_i}$ in each column. The resulting term is

$$
\left(\prod_{i=1}^p Q_{i j_i}\right)\det(q_{j_1},\ldots,q_{j_p}).
$$

Any repeated index gives two identical columns and contributes zero. Group the remaining terms by their set $S=\{s_1<\cdots<s_p\}$ of column indices. Each ordering has $j_i=s_{\sigma(i)}$ for a permutation $\sigma$. The determinant of the reordered columns equals $\operatorname{sgn}(\sigma)\det(Q_S)$. The signed sum of the products is

$$
\sum_\sigma\operatorname{sgn}(\sigma)
\prod_{i=1}^p Q_{i,s_{\sigma(i)}}=\det(Q_S)
$$

by the permutation formula for a determinant. Multiplying these two copies gives the square for $S$.
:::

## Which minors survive? {#trees}

::: theorem Matrix-tree theorem
The determinant obtained by deleting any one row of the graph Laplacian and the column with the same index equals the number of spanning trees.
:::

::: proof
If the $n-1$ selected edges form a disconnected graph, choose a component that excludes the root. Sum the rows of $Q_S$ belonging to this component. Every selected edge has either both ends inside or both outside, so the sum is the zero row. This nontrivial row dependence gives $\det(Q_S)=0$.

If the selected edges are connected, they form a tree. Choose a nonroot leaf, for instance a vertex farthest from the root. Its row contains a single nonzero entry, equal to $1$ or $-1$. Expanding along that row changes at most the sign and removes that leaf and its incident edge. Repeat down to a tree on two vertices, where the reduced matrix is simply $[1]$ or $[-1]$. Each tree therefore contributes exactly one to the sum of squares. This also explains why the deleted root can be chosen freely.
:::

::: compute Test every root against direct enumeration
For a small graph, recursive determinant expansion makes the code transparent. Its cost grows quickly. On a large graph, use elimination with appropriate numerical or exact arithmetic.
```python
from itertools import combinations

def minor(A, i, j):
    return [row[:j]+row[j+1:] for r,row in enumerate(A) if r != i]

def det(A):
    if not A:
        return 1
    return sum((-1)**j*a*det(minor(A,0,j))
               for j,a in enumerate(A[0]) if a)

edges = [(0,1),(1,2),(2,3),(3,0),(0,2)]
L = [[0]*4 for _ in range(4)]
for u,v in edges:
    L[u][u] += 1
    L[v][v] += 1
    L[u][v] -= 1
    L[v][u] -= 1

def tree(S):
    reached = {0}
    for _ in range(3):
        for u,v in S:
            if u in reached or v in reached:
                reached.update((u,v))
    return len(reached) == 4

count = sum(tree(S) for S in combinations(edges,3))
cofactors = [det(minor(L,j,j)) for j in range(4)]
print("full determinant", det(L))
print("reduced determinants", cofactors)
print("direct count", count)
assert cofactors == [count]*4
```
```output
full determinant 0
reduced determinants [8, 8, 8, 8]
direct count 8
```
The reduced matrices differ when we delete different vertices. Their determinants agree with the independent count of connected three-edge subsets.
:::

## Exercises {#exercises}

:::: exercise Three vertices {#ex-7-1} ★
Write down a reduced Laplacian of the triangle and use it to count spanning trees.
::: solution
Deleting the third row and column leaves $\begin{pmatrix}2&-1\\-1&2\end{pmatrix}$. Its determinant is $4-1=3$. We can also delete any single edge of the triangle.
```check
same(2*2-(-1)*(-1),3)
```
:::
::::

:::: exercise Add a leaf {#ex-7-2} ★★
Attach a new leaf to any vertex of a connected graph. Does the tree count change? Give a combinatorial and a determinant argument.
::: solution nocheck
Every spanning tree must use the new edge, and removing the leaf gives a spanning tree of the original graph. This is a bijection. For the determinant choose the attachment vertex as the deleted root. The new reduced matrix is the old one with a separate $[1]$ block for the leaf. Its determinant is unchanged.
:::
::::

:::: exercise A complete graph {#ex-7-3} ★★★
Use the theorem to count spanning trees of $K_n$ for $n\ge2$. You may use the eigenvalues of an all-ones matrix.
::: solution
The reduced matrix is $nI-J$ of size $n-1$ with $J$ all ones. On the all-ones vector its eigenvalue is $n-(n-1)=1$. On vectors with coordinate sum zero, $J$ vanishes and the eigenvalue is $n$ with multiplicity $n-2$. The determinant is $n^{n-2}$. For $n=4$ this gives 16.
```check
same(Matrix([[3,-1,-1],[-1,3,-1],[-1,-1,3]]).det(),4**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What happens when a chosen edge orientation is reversed?
- [x] One incidence column changes sign and the Laplacian stays fixed
- [ ] The number of undirected spanning trees changes
- [ ] A diagonal entry of the Laplacian changes sign
> A column and its transpose both change sign in the outer product.

? Which selections contribute one in the sum of squared minors?
- [ ] Every selection of $n-1$ edges
- [ ] Only cycles
- [x] Connected selections of $n-1$ edges
> Disconnected selections give a nontrivial row dependence.

? Why is the full Laplacian singular?
- [ ] All its entries vanish on every connected graph
- [x] It sends the all-ones vector to zero
- [ ] Each row contains a single nonzero entry
> The degree on the diagonal cancels the negative entries at neighbours.
```
