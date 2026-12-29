---
title: "Powers of a matrix: gradients through time and message passing"
part: 7
minutes: 80
needs: Module 5, and eigenvalues and singular values
lead: Multiply by the same matrix again and again, through time in a recurrent network and across the edges of a graph.
goals:
  - Bound a product of Jacobians by a product of largest singular values, and explain vanishing and exploding gradients
  - Predict the exponential growth rate of $h_{t+1}=Wh_t$ from the eigenvalues of $W$, and clip a gradient by its norm
  - Build the normalised adjacency $\hat A=\tilde D^{-1/2}(A+I)\tilde D^{-1/2}$ of a small graph, apply one propagation step, and show that repeating it smooths the features
---

## Growth and decay over many steps {#products}

A recurrent network applies the same weights at every step. Backpropagation through time therefore multiplies the gradient by one Jacobian $J_s=\partial h_s/\partial h_{s-1}$ per step. For a loss $L_T$ that depends on earlier states only through $h_T$, using column gradients gives
$$
\frac{\partial\mathcal L_T}{\partial h_t}=J_{t+1}^{\mathsf T}J_{t+2}^{\mathsf T}\cdots J_T^{\mathsf T}\,\frac{\partial\mathcal L_T}{\partial h_T}.
$$
If the total loss is the sum of step losses, the gradient at time $t$ also includes the direct gradient at $t$ and a product ending at each later loss.
For a linear recurrence $h_{t+1}=Wh_t$, every Jacobian is $W$ and the product is a power of $W^{\mathsf T}$. If $W=V\Lambda V^{-1}$ is diagonalisable, then $W^k=V\Lambda^kV^{-1}$, and each eigen-direction is scaled by $\lambda_i^k$. Directions with $|\lambda_i|>1$ grow exponentially and those with $|\lambda_i|<1$ decay. For almost every starting vector, the largest $|\lambda_i|$, the **spectral radius** $\rho(W)$, sets the exponential growth rate. The case $\rho=1$ needs care. The identity has bounded powers, while $\begin{pmatrix}1&1\\0&1\end{pmatrix}^k=\begin{pmatrix}1&k\\0&1\end{pmatrix}$ grows linearly. Diagonalisable or not, $\lVert W^k\rVert^{1/k}\to\rho(W)$ (Gelfand's formula). $W^{\mathsf T}$ has the same eigenvalues and singular values as $W$.

Singular values bound each step in Euclidean norm. Since $\lVert Wx\rVert\le\sigma_{\max}(W)\lVert x\rVert$, a product of $k$ factors is at most $\sigma_{\max}^k$ in norm. With a nonlinearity, $h_s=\phi(z_s)$ with $z_s=Wh_{s-1}+W_xx_s+b$, the Jacobian of a step is $\operatorname{diag}(\phi'(z_s))\,W$, whose norm is at most $\gamma\,\sigma_{\max}(W)$ with $\gamma=\sup|\phi'|$: 1 for tanh and ReLU, $1/4$ for the logistic sigmoid. At a ReLU kink we use the convention $\phi'(0)=0$. For a bounded terminal gradient, $\gamma\sigma_{\max}<1$ guarantees **vanishing gradients** along this path. For the product to **explode** we need $\gamma\sigma_{\max}>1$, which alone does not ensure growth. When a gradient does become huge, **clipping by norm** replaces $g$ by $c\,g/\lVert g\rVert$ whenever $\lVert g\rVert>c$. For $c>0$ this preserves the direction and bounds the gradient norm.

::: example Fifty steps
For $W=\operatorname{diag}(0.9,1.1)$, fifty steps scale the two directions by $0.9^{50}\approx0.005$ and $1.1^{50}\approx117$. A gradient $(3,4)$ of norm 5 clipped to norm 1 becomes $(0.6,0.8)$.
```check
rounds(Rational(9,10)**50, "0.005")
rounds(Rational(11,10)**50, "117")
g = Matrix([3, 4])
same(g.norm(), 5)
same(g/g.norm(), Matrix([Rational(3,5), Rational(4,5)]))
```
:::

## Averaging over neighbours {#graphs}

A graph neural network updates each node from its neighbours. Take a finite undirected simple graph with adjacency matrix $A$ ($A_{ij}=1$ when nodes $i$ and $j$ are joined). Add self-loops, $\tilde A=A+I$, let $\tilde D$ be the diagonal matrix of the row sums $\tilde d_i$ of $\tilde A$, and normalise symmetrically:
$$
\hat A=\tilde D^{-1/2}\tilde A\tilde D^{-1/2},\qquad \hat A_{ij}=\frac{\tilde A_{ij}}{\sqrt{\tilde d_i\,\tilde d_j}}.
$$
A graph convolutional layer computes $H'=\phi(\hat AHW)$ from the node features $H$, one row per node. With identity weights and activation, $k$ layers apply $\hat A^k$. On a connected graph, set $v_i=\sqrt{\tilde d_i}$. Then $\hat Av=v$. To see why all other eigenvalues have modulus less than 1, consider $P=\tilde D^{-1}\tilde A$, similar to the symmetric matrix $\hat A=\tilde D^{1/2}P\tilde D^{-1/2}$. Each row of $P$ averages neighbouring values, including the node itself.

Take a real eigenvector of $P$ and choose a component of largest absolute value. Averaging cannot increase this maximum, so $|\lambda|\le1$. Equality requires all entries in that average to agree, including the chosen component. This forces $\lambda=1$, and connectivity propagates the equality to every node. Thus 1 has a one-dimensional eigenspace. By the spectral theorem,
$$
\hat A^kH\longrightarrow \frac{vv^{\mathsf T}}{v^{\mathsf T}v}H.
$$
Each node approaches the same feature profile scaled by $\sqrt{\tilde d_i}$. This loss of node-specific information is called **over-smoothing**. Disconnected graphs have one such profile per component.

::: example A path of three nodes
For the path $1-2-3$, $\tilde A$ has rows $(1,1,0)$, $(1,1,1)$ and $(0,1,1)$, with degrees $(2,3,2)$. The eigenvector $(\sqrt2,\sqrt3,\sqrt2)$ has eigenvalue 1, and $(1,0,-1)$ has eigenvalue $1/2$. The third eigenvalue is $-1/6$. One step takes the feature $x=(1,0,0)$ to $(0.5,0.408,0)$; many steps take it to $(2,\sqrt6,2)/7\approx(0.286,0.350,0.286)$.
```check
Ahat = Matrix([[Rational(1,2), 1/sqrt(6), 0], [1/sqrt(6), Rational(1,3), 1/sqrt(6)], [0, 1/sqrt(6), Rational(1,2)]])
At = Matrix([[1, 1, 0], [1, 1, 1], [0, 1, 1]])
Dm = diag(*[1/sqrt(sum(At.row(i))) for i in range(3)])
same(Dm*At*Dm, Ahat)
u1 = Matrix([sqrt(2), sqrt(3), sqrt(2)])
same(Ahat*u1, u1)
same(Ahat.trace(), 1 + Rational(1,2) - Rational(1,6))
same(Ahat.det(), 1*Rational(1,2)*(-Rational(1,6)))
same(Ahat*Matrix([1, 0, -1]), Rational(1,2)*Matrix([1, 0, -1]))
step = Ahat*Matrix([1, 0, 0])
rounds(step[1], "0.408")
limit = u1*(u1.T*Matrix([1, 0, 0]))[0]/u1.dot(u1)
same(limit, Matrix([Rational(2,7), sqrt(6)/7, Rational(2,7)]))
rounds(limit[1], "0.350")
```
:::

::: compute Growth, decay and smoothing
Iterate $h_{t+1}=Wh_t$ for a matrix whose eigenvalues are both $0.5$ but whose largest singular value exceeds 2, then apply $\hat A$ of the path graph thirty times.
```python
from math import sqrt

def matvec(M, v):
    return [sum(m * x for m, x in zip(row, v)) for row in M]

W = [[0.5, 2.0], [0.0, 0.5]]
h = [0.0, 1.0]
for step in range(1, 11):
    h = matvec(W, h)
    if step in (1, 2, 3, 5, 10):
        print(f"step {step}: |h| = {sqrt(h[0] ** 2 + h[1] ** 2):.4f}")

A_hat = [[1 / 2, 1 / sqrt(6), 0], [1 / sqrt(6), 1 / 3, 1 / sqrt(6)], [0, 1 / sqrt(6), 1 / 2]]
x = [1.0, 0.0, 0.0]
for k in range(1, 31):
    x = matvec(A_hat, x)
    if k in (1, 2, 5, 30):
        print(f"k={k}: " + " ".join(f"{v:.4f}" for v in x))
print("limit: " + " ".join(f"{v:.4f}" for v in (2 / 7, sqrt(6) / 7, 2 / 7)))
```
```output
step 1: |h| = 2.0616
step 2: |h| = 2.0156
step 3: |h| = 1.5052
step 5: |h| = 0.6258
step 10: |h| = 0.0391
k=1: 0.5000 0.4082 0.0000
k=2: 0.4167 0.3402 0.1667
k=5: 0.3013 0.3500 0.2701
k=30: 0.2857 0.3499 0.2857
limit: 0.2857 0.3499 0.2857
```
:::

The first multiplication more than doubles the vector's length. It falls slightly at step two and eventually tends to zero. This $W$ is not diagonalisable. For a symmetric $W$ with the same spectral radius $0.5$, $\sigma_{\max}=\rho$ bounds each step by a factor of $0.5$, ruling out even transient growth.

## In the AI series {#ai}

[Module 4](../ai/module_04_EN.html#s4) of the AI series studies vanishing and exploding gradients, including "A bound from the singular values" and "Cliffs, and clipping". [Module 5](../ai/module_05_EN.html#s7) builds the GCN in "From message passing to the GCN", and [its next section](../ai/module_05_EN.html#s8) explains over-smoothing and "What message passing cannot tell apart".

[Module 7 of the Control Theory series](../control/module_07_EN.html#zoh) samples a linear system $\dot x=Ax+Bu$ every $\Delta$ seconds, with the input held in between, and gets the recurrence $x_{k+1}=e^{A\Delta}x_k+\bar Bu_k$. The eigenvalues of $e^{A\Delta}$ are $e^{\lambda\Delta}$, so an asymptotically stable system becomes a recurrence with spectral radius below 1, and a finite-dimensional linear time-invariant digital control loop is asymptotically stable exactly when the closed-loop spectral radius is below 1. A DC motor sampled every 0.1 s has eigenvalues 0.8185 and 0.3680, and its slow mode falls below 2% at step 20 (the continuous crossing is at about 19.5 sample periods). For a state-space layer with a variable step $\Delta_t$, the transition $\bar A_t=\exp(\Delta_t A)$ depends on the step. Over $k$ steps the product is $\exp((\sum_{t=1}^k\Delta_t)A)$ when $A$ is fixed, since all the exponents commute.

## Exercises {#exercises}

:::: exercise A hundred steps {#ex-17-1} ★
Compute $0.95^{100}$ and $1.05^{100}$. Which is the vanishing direction?
::: solution
$0.95^{100}\approx0.0059$ and $1.05^{100}\approx131.5$. The direction with eigenvalue $0.95$ vanishes; the one with $1.05$ explodes.
```check
rounds(Rational(19,20)**100, "0.0059")
rounds(Rational(21,20)**100, "131.5")
```
:::
::::

:::: exercise Clip a gradient {#ex-17-2} ★★
Clip $g=(6,-8,0)$ to norm $c=5$, and check that the direction is unchanged.
::: solution
$\lVert g\rVert=10>5$, so $g$ becomes $5g/10=(3,-4,0)$, a positive multiple of $g$ with norm 5.
```check
g = Matrix([6, -8, 0])
same(g.norm(), 10)
clipped = 5*g/g.norm()
same(clipped, Matrix([3, -4, 0]))
same(clipped.norm(), 5)
```
:::
::::

:::: exercise Two graphs that look alike {#ex-17-3} ★★★
Graph P is a cycle of six nodes; graph Q is two separate triangles. Give every node the feature 1 and apply one step of $\hat A$ in each graph. What do you find, and what does it mean for message passing?
::: solution
Every node in both graphs has two neighbours, so $\tilde d_i=3$ and each row of $\hat A$ has three entries equal to $1/3$. Every node's new feature is $1$, in both graphs and after any number of steps. Each node receives two identical messages. So, with any shared weights and pointwise nonlinearity, all twelve nodes stay equal after every layer, and any readout using only the multiset of these node features returns the same result for P and Q. These updates see identical neighbour messages even though Q has triangles. This illustrates a limitation shared by one-dimensional Weisfeiler–Lehman colour refinement.
```check
def ahat(edges, n):
    At = eye(n)
    for i, j in edges:
        At[i, j] = At[j, i] = 1
    Dm = diag(*[1/sqrt(sum(At.row(i))) for i in range(n)])
    return Dm*At*Dm
P = ahat([(i, (i + 1) % 6) for i in range(6)], 6)
Q = ahat([(0, 1), (1, 2), (2, 0), (3, 4), (4, 5), (5, 3)], 6)
ones6 = Matrix([1]*6)
same(P*ones6, ones6)
same(Q*ones6, ones6)
same(P**3*ones6, Q**3*ones6)
```
:::
::::

## Check yourself {#quiz}

```quiz
? For $h_{t+1}=Wh_t$ with $\rho(W)\ne1$, what decides whether $h_t$ eventually grows or decays, for a typical start?
- [x] The largest $|\lambda_i|$ of $W$, its spectral radius
- [ ] The smallest eigenvalue of $W$
- [ ] The trace of $W$
> For almost every starting vector the spectral radius determines the long-run exponential rate. A start confined to a slower invariant subspace can behave differently.

? What does clipping a gradient by its norm change?
- [ ] Its direction
- [x] Only its length, and only when the length exceeds the threshold
- [ ] The sign of each coordinate
> $g$ becomes $c\,g/\lVert g\rVert$ when $\lVert g\rVert>c$.

? Why can many stacked averaging layers hurt a network on a connected graph?
- [x] Repeated averaging drives every node's features towards a common profile scaled by degree factors
- [ ] The weights always explode
- [ ] The graph loses edges
> $\hat A^kH$ approaches the projection onto the eigenvector with eigenvalue 1.
```
