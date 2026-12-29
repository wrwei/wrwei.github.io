---
title: Sparse matrices and matrix-free operators
part: 2
minutes: 90
needs: Modules 1–2, dot products and transposes
lead: Store only the coefficients that matter, or calculate them as needed. Prove that three implementations describe the same heat operator, including at the boundary.
goals:
  - Build and inspect a compressed sparse row representation
  - Apply a difference operator directly and through its edge fluxes
  - Prove symmetry and positive definiteness from an energy identity
---

## The operation a solver needs {#storage}

The grid in Module 1 has $n$ interior nodes and $h=1/(n+1)$. The matrix of its temperature equation is
$$
A_h=\frac{1}{h^2}\begin{pmatrix}
2&-1&&\\
-1&2&-1&\\
&\ddots&\ddots&\ddots\\
&&-1&2
\end{pmatrix}.
$$
Most entries vanish. There are $n$ diagonal coefficients and $n-1$ on each adjacent diagonal, hence $3n-2$ nonzeros. A dense array of eight-byte values for $n=100000$ would require $80$ billion bytes. Multiplying by a vector requires at most three vector entries per row, since the endpoint values are fixed at zero.

An iterative solver can often be written in terms of a function that accepts $x$ and returns $A_hx$. Once this operation has a precise contract, the solver can be tested with a dense matrix on a small grid and run with another representation on a large grid. The contract includes the ordering of unknowns, the treatment of boundaries, the scale factor and whether the input may be overwritten.

## Compressed sparse rows {#csr}

In **compressed sparse row** form, abbreviated CSR, the values are packed row by row. A second array stores the corresponding column indices. A third stores the offset of the beginning of each row, followed by the total length. Use zero-based indices in the storage arrays. For $n=3$, omit $h^{-2}$ temporarily and write
$$
\begin{aligned}
a&=(2,-1,-1,2,-1,-1,2),\\
c&=(0,1,0,1,2,1,2),\\
p&=(0,2,5,7).
\end{aligned}
$$
The second row uses slots $2,3,4$ because $p_1=2$ and $p_2=5$. In general the unscaled product in row $i$ is $\sum_{k=p_i}^{p_{i+1}-1}a_kx_{c_k}$. Equal consecutive offsets encode an empty row. Repeated column indices within a row add their contributions under this definition.

With eight-byte values and four-byte indices and offsets, packed CSR storage costs $12(3n-2)+4(n+1)=40n-20$ bytes, provided all indices and offsets fit. This counts raw arrays only. General-purpose language containers can have substantial additional overhead. For a fixed tridiagonal pattern even the column indices can be inferred.

## A matrix-free product and its energy {#energy}

Return to mathematical indices $1,\ldots,n$ with $x_0=x_{n+1}=0$. The direct stencil computes $(2x_i-x_{i-1}-x_{i+1})/h^2$ without constructing any coefficient array. A second implementation first forms edge differences
$$
(Dx)_j=\frac{x_{j+1}-x_j}{h},\qquad 0\le j\le n.
$$
There are $n+1$ edges, including the two boundary edges. For any vector $z$ of edge values, rearrange the sum to obtain
$$
z^\mathsf T Dx=\frac1h\sum_{j=0}^n z_j(x_{j+1}-x_j)
=\frac1h\sum_{i=1}^n (z_{i-1}-z_i)x_i .
$$
Thus $(D^\mathsf T z)_i=(z_{i-1}-z_i)/h$ in the Euclidean inner product. Applying this to $z=Dx$ gives $A_h=D^\mathsf T D$. For any interior vectors $x,y$,
$$
y^\mathsf T A_hx=(Dy)^\mathsf T Dx=x^\mathsf T A_hy,\qquad
x^\mathsf T A_hx=\sum_{j=0}^n\frac{(x_{j+1}-x_j)^2}{h^2}.
$$
The first identity proves symmetry. The second proves nonnegativity, and equality forces all neighbouring values to agree with the zero endpoints. Hence $A_h$ is **positive definite**. If both boundary edges were omitted, a nonzero constant vector would instead have zero energy.

Variable positive conductivities $k_j$ at the edges give $A=D^\mathsf T\operatorname{diag}(k_j)D$. Its energy is $\sum_j k_j(Dx)_j^2$. The same proof gives symmetry and positive definiteness even when a single constant stencil no longer describes the grid.

## Cross-check three implementations {#products}

::: compute Use basis vectors to test every column
The code tests a grid with one interior node and several larger grids. Applying a linear map to every coordinate vector recovers its columns. For these small integer tests the operations are exact in the integer arithmetic used here.
```python
def assemble(n):
    a, c, p = [], [], [0]
    for i in range(n):
        for j in range(max(0,i-1), min(n,i+2)):
            a.append((2 if i == j else -1)*(n+1)**2)
            c.append(j)
        p.append(len(a))
    return a, c, p

def csr(matrix, x):
    a, c, p = matrix
    return [sum(a[k]*x[c[k]] for k in range(lo, hi))
            for lo,hi in zip(p, p[1:])]

def stencil(x):
    n = len(x)
    w = [0]+x+[0]
    return [(n+1)**2*(2*w[i]-w[i-1]-w[i+1]) for i in range(1,n+1)]

def edges(x):
    n = len(x)
    w = [0]+x+[0]
    d = [(b-a)*(n+1) for a,b in zip(w,w[1:])]
    return [(a-b)*(n+1) for a,b in zip(d,d[1:])]

for n in (1, 3, 8, 20):
    matrix = assemble(n)
    assert matrix[2][-1] == 3*n-2
    for i in range(n):
        x = [int(i == j) for j in range(n)]
        assert csr(matrix, x) == stencil(x) == edges(x)
    print(n, len(matrix[0]), edges([1]*n)[:3])
```
```output
1 1 [8]
3 7 [16, 0, 16]
8 22 [81, 0, 0]
20 58 [441, 0, 0]
```
For a vector of interior ones the nonzero outputs occur only beside a boundary. With one node both edges contribute to the same entry. A constant internal test is useful for this check but would miss a reversal of the ordering of the unknowns.
:::

## Exercises {#exercises}

:::: exercise Decode a row {#ex-3-1} ★
Use the unscaled CSR arrays above to multiply by $(2,3,5)^\mathsf T$. Restore the factor $h^{-2}$ for the three-node grid.
::: solution
The row results are $4-3=1$, $-2+6-5=-1$ and $-3+10=7$. Since $h=1/4$, the scaled result is $(16,-16,112)^\mathsf T$.
```check
A = Matrix([[2,-1,0],[-1,2,-1],[0,-1,2]])
same(16*A*Matrix([2,3,5]),Matrix([16,-16,112]))
```
:::
::::

:::: exercise A rectangular grid {#ex-3-2} ★★
Count nonzero entries for an $m$ by $n$ interior grid with a five-point stencil, nonzero coefficients and prescribed zero boundary values.
::: solution
Each interior node contributes one diagonal. The $m(n-1)$ horizontal links and $n(m-1)$ vertical links each contribute twice, so the count is $5mn-2m-2n$. Boundary values are eliminated. For $m=1$ this reduces to $3n-2$.
```check
same(m*n+2*m*(n-1)+2*n*(m-1),5*m*n-2*m-2*n)
same((5*m*n-2*m-2*n).subs(m,1),3*n-2)
```
:::
::::

:::: exercise Nonzero boundary temperatures {#ex-3-3} ★★★
With endpoint temperatures $\alpha,\beta$, how should the linear operator and right side change? Explain the one-node case.
::: solution nocheck
Keep the homogeneous operator. Move $-\alpha/h^2$ from the first equation and $-\beta/h^2$ from the last onto the right, adding $\alpha/h^2$ and $\beta/h^2$ respectively. For one interior node add both to the same entry. Including fixed nonzero boundary values directly inside a product routine would generally make the map affine, violating the linear solver contract.
:::
::::

## Check yourself {#quiz}

```quiz
? What does the last CSR row pointer record with zero-based offsets?
- [x] The number of stored coefficients
- [ ] The largest coefficient
- [ ] The matrix dimension in every case
> It is the first offset after the final row.

? Which fact upgrades $D^\mathsf T D$ from nonnegative to positive definite here?
- [ ] Every row has three entries.
- [x] $Dx=0$ forces $x=0$ under the boundary conditions.
- [ ] The grid is stored in row order.
> The quadratic form is the squared norm of $Dx$.

? What does a matrix-free product calculate?
- [ ] Every entry of the inverse
- [ ] Only the diagonal
- [x] The action of a linear operator on an input vector
> A local stencil can supply this action directly.
```
