---
title: Automatic differentiation and adjoints
part: 4
minutes: 100
needs: Modules 1 and 3, Jacobians and the multivariable chain rule
lead: Follow a perturbation through a program, then send a sensitivity backwards. The same idea turns a large collection of derivative solves into one adjoint solve for a scalar objective.
goals:
  - Propagate a directional derivative through elementary operations
  - Accumulate reverse sensitivities at a shared intermediate variable
  - Differentiate an implicit linear solve and check a gradient
---

## Which product do you need? {#products}

Let $F$ be a differentiable map from $n$ inputs to $m$ outputs. The Jacobian $J$ has $mn$ entries. Often we only want to know how the outputs change in one input direction $d$, or how a weighted output $w^\mathsf T F$ responds to every input. These questions require $Jd$ and $J^\mathsf T w$, respectively. They satisfy
$$
w^\mathsf T(Jd)=(J^\mathsf T w)^\mathsf T d .
$$
This identity is also a test for independent implementations of the two products. **Automatic differentiation** applies the chain rule to the elementary operations in an executed program. Forward mode computes the first product. Reverse mode computes the second. Neither product requires the full Jacobian to be stored.

We take derivatives of the underlying real arithmetic operations at their computed arguments. Floating-point rounding can affect the result. A branch change, absolute value at zero or a tolerance-based stopping decision requires separate attention because the resulting map may fail to be smooth.

## A forward pass with pairs {#forward}

Consider $z=xy$, $a=\sin z$, $b=z^2$, $\Phi=a+b+y$. Each intermediate value travels with a tangent, the derivative along $(x,y)+t(d_x,d_y)$ at $t=0$. Use a dot for this derivative. The local rules give
$$
\dot z=yd_x+xd_y,\qquad \dot a=\cos z\,\dot z,\qquad
\dot b=2z\dot z,\qquad \dot\Phi=\dot a+\dot b+d_y .
$$
These rules can be implemented by **dual numbers** $v+\epsilon\dot v$ with $\epsilon^2=0$. Multiplying two such expressions gives the product rule as the coefficient of $\epsilon$. Smooth functions extend by $f(v+\epsilon\dot v)=f(v)+\epsilon f'(v)\dot v$. The symbol $\epsilon$ is a formal algebraic element. There is no numerical step size to tune.

## A reverse pass over the same graph {#reverse}

For a scalar output define the adjoint $\bar v$ of an intermediate value $v$ as the sensitivity of the output to that node. Initialise $\bar\Phi=1$ and all other adjoints to zero. A node $c=f(a,b)$ adds $\bar c\,\partial f/\partial a$ to $\bar a$ and $\bar c\,\partial f/\partial b$ to $\bar b$. Process the nodes in reverse order of evaluation, after every user of the node has contributed.

In the example, the final addition sets $\bar a=\bar b=1$ and contributes one to $\bar y$. The variable $z$ influences both $a$ and $b$. Its two contributions must be added, giving
$$
\bar z=\cos z+2z,\qquad
\bar x=y\bar z,\qquad
\bar y=1+x\bar z.
$$
A single reverse pass has recovered the entire gradient. It uses values such as $z$ from the forward pass, so implementations must save or recompute intermediates. For one direction and many outputs forward mode is often cheaper. For one output and many inputs reverse mode is usually attractive.

::: compute Check three derivative calculations
Implement the forward rules as operations on pairs. Compare with the reverse gradient projected onto a direction and with a centred difference.
```python
from math import sin, cos, isclose

def add(a,b):
    return (a[0]+b[0], a[1]+b[1])

def mul(a,b):
    return (a[0]*b[0], a[1]*b[0]+a[0]*b[1])

def sine(a):
    return (sin(a[0]), cos(a[0])*a[1])

def forward(x,y):
    z = mul(x,y)
    return add(add(sine(z), mul(z,z)), y)

def reverse(x,y):
    z = x*y
    bar_z = cos(z)+2*z
    return y*bar_z, 1+x*bar_z

def value(x,y):
    return sin(x*y)+(x*y)**2+y

x, y, dx, dy = 1.2, -0.7, 0.4, 0.9
f, tangent = forward((x,dx), (y,dy))
gx, gy = reverse(x,y)
assert isclose(tangent, gx*dx+gy*dy, abs_tol=1e-13)
print(f"{tangent:.8f}", f"{gx*dx+gy*dy:.8f}")
for h in (0.1, 0.05, 0.025, 0.0125):
    diff = (value(x+h*dx,y+h*dy)-value(x-h*dx,y-h*dy))/(2*h)
    print(h, f"{abs(diff-tangent):.9f}")
```
```output
0.08997026 0.08997026
0.1 0.007329438
0.05 0.001833403
0.025 0.000458416
0.0125 0.000114608
```
The centred difference has leading error of order $h^2$ when the third directional derivative is bounded. Eventually subtractive cancellation can dominate. Check several directions because a gradient error perpendicular to the one tested will pass a single directional check.
:::

## The derivative of a solve {#implicit}

Suppose a parameter vector $\theta$ determines a differentiable matrix $A(\theta)$ and right side $b(\theta)$. In a neighbourhood where $A$ is invertible the equation $A(\theta)u=b(\theta)$ defines a differentiable state. Differentiate the equation in direction $d$ to obtain
$$
A\dot u=\dot b-\dot A u.
$$
For a scalar loss $\mathcal L(u,\theta)$, write $g_u=\nabla_u\mathcal L$ and $g_\theta=\nabla_\theta\mathcal L$ for its partial gradients. The total directional derivative is $g_u^\mathsf T\dot u+g_\theta^\mathsf T d$. Solve one adjoint equation
$$
A^\mathsf T\lambda=g_u,\qquad
\dot{\mathcal L}=\lambda^\mathsf T(\dot b-\dot A u)+g_\theta^\mathsf T d .
$$
The second identity follows by inserting $g_u=A^\mathsf T\lambda$. It eliminates $\dot u$ for every input direction at once. For fixed $A$ and $b=B\theta$, the full gradient is $B^\mathsf T\lambda+g_\theta$. If the loss is $\norm{Cu-y}^2/2$, then $g_u=C^\mathsf T(Cu-y)$. For a sensor selection matrix $C$, this transposed operation scatters residuals back to their grid locations.

This is the derivative of the exact discrete equation. Differentiating a program that stops an iterative algorithm early can yield a different derivative. For the equation-based gradient, verify residuals of both the forward and the adjoint solves.

## Exercises {#exercises}

:::: exercise A shared input {#ex-7-1} ★
For $c=x^2$ and $F=c^2+c$, find the adjoint at $c$ and the derivative at $x=2$.
::: solution
The two uses give $\bar c=2c+1=9$. The input derivative is $2x\bar c=36$. Dropping the direct contribution from $c$ in the sum would give $32$.
```check
same(diff(x**4+x**2,x).subs(x,2),36)
same((2*x**2+1).subs(x,2),9)
```
:::
::::

:::: exercise The transpose matters {#ex-7-2} ★★
Let $A=\left(\begin{smallmatrix}2&1\\0&1\end{smallmatrix}\right)$, $Au=\theta$ and $\mathcal L=u_1$. Find the gradient with respect to $\theta$.
::: solution
Solve $A^\mathsf T\lambda=(1,0)^\mathsf T$. Then $\lambda=(1/2,-1/2)^\mathsf T$ is the gradient. Indeed $u_1=(\theta_1-\theta_2)/2$. Solving with $A$ in the adjoint equation would miss the second component.
```check
A = Matrix([[2,1],[0,1]])
same(A.T*Matrix([S.Half,-S.Half]),Matrix([1,0]))
same(A.inv()[0,:],Matrix([[S.Half,-S.Half]]))
```
:::
::::

:::: exercise A variable coefficient {#ex-7-3} ★★★
For $\theta>0$ let $\theta u=1$ and $\mathcal L=(u-y)^2/2$. Compute the gradient by the adjoint and compare with direct differentiation.
::: solution
Here $\theta\lambda=u-y$. Only $A=\theta$ varies, so the gradient is $-\lambda u=-(1/\theta-y)/\theta^2$. The same expression follows by differentiating the loss after substituting $u=1/\theta$.
```check
same(diff((1/x-y)**2/2,x),-(1/x-y)/x**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which product does one forward tangent pass calculate?
- [ ] $J^\mathsf T J$
- [x] $Jd$
- [ ] $J^{-1}d$
> Seed the input tangent with the desired direction.

? What happens when two later operations use the same node?
- [x] Add both contributions to its adjoint.
- [ ] Keep only the last contribution.
- [ ] Divide the adjoint by two.
> The chain rule sums contributions from all paths.

? Which equation defines the adjoint for $Au=b$ with Euclidean inner products?
- [ ] $A\lambda=b$
- [ ] $A^\mathsf T\lambda=u$
- [x] $A^\mathsf T\lambda=\nabla_u\mathcal L$
> It removes the state derivative from the loss derivative.
```
