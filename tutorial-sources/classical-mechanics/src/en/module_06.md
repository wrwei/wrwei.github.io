---
title: Rigid rotation and inertia
part: 3
minutes: 90
needs: Modules 3–5 and elementary multiple integrals
lead: A hoop and a solid disk start down the same slope. Predict which reaches the bottom first, then check whether the contact can support the motion you assumed.
goals:
  - Separate centre-of-mass translation and rigid rotation
  - Calculate a moment of inertia and shift to a parallel axis
  - Derive the acceleration and required friction in rolling motion
---

## Rigid motion in a plane {#rigid}

Consider a rigid collection of particles with constant pairwise distances, translating and rotating in a plane. Let $\mathbf R$ be the centre of mass, $\mathbf V=\dot{\mathbf R}$ and $\boldsymbol\rho_i=\mathbf r_i-\mathbf R$. All the relative vectors rotate by a common angle $\theta$, so differentiating the planar rotation matrix gives
$$
\mathbf v_i=\mathbf V+\omega\mathbf e_z\times\boldsymbol\rho_i,\qquad
\omega=\dot\theta .
$$
Here $\mathbf e_z$ is the unit normal to the plane. Since $\sum_i m_i\boldsymbol\rho_i=0$, the cross term in the total kinetic energy vanishes. The remaining terms give
$$
K=\tfrac12M\norm{\mathbf V}^2+\tfrac12 I_C\omega^2,\qquad
I_C=\sum_i m_i\norm{\boldsymbol\rho_i}^2 .
$$
The **moment of inertia** $I_C$ refers to the normal axis through the centre. Its units are mass times length squared. Moving mass outwards while keeping the axis fixed increases the cost in energy of attaining a given angular speed.

The normal component of angular momentum about the centre is $\sum_i m_i(\boldsymbol\rho_i\times\dot{\boldsymbol\rho}_i)\cdot\mathbf e_z=I_C\omega$. On differentiation, the acceleration of the centre contributes a term proportional to $\sum_i m_i\boldsymbol\rho_i$, which vanishes. If both the resultant of internal forces and their total torque vanish, the planar equations are
$$
M\dot{\mathbf V}=\mathbf F_{\rm ext},\qquad
I_C\dot\omega=\tau_{C,z}^{\rm ext}.
$$
This scalar rotational law uses the fixed normal direction. For general three-dimensional rotations the inertia is a tensor and angular momentum need not point along the angular velocity.

## Mass distribution and choice of axis {#inertia}

For a continuous body the sum becomes $I=\int r_\perp^2\,\dd m$, with $r_\perp$ the distance to the chosen axis. A thin hoop of mass $M$ and radius $R$ has $I_C=MR^2$ about its central normal. Every mass element is at distance $R$.

::: example A uniform disk
The surface density is $\sigma=M/(\pi R^2)$. A ring at radius $r$ has mass $2\pi r\sigma\,\dd r$. Thus
$$
I_C=2\pi\sigma\int_0^R r^3\,\dd r=\tfrac12 MR^2 .
$$
Half the hoop value at the same mass and radius is plausible because the disk carries much of its mass closer to the axis.
```check
M,R = symbols("M R",positive=True)
sigma = M/(pi*R**2)
same(integrate(2*pi*sigma*x,(x,0,R)),M)
same(integrate(2*pi*sigma*x**3,(x,0,R)),M*R**2/2)
```
:::

For a parallel axis displaced by a vector $\mathbf d$ in the plane, expand $\norm{\boldsymbol\rho_i-\mathbf d}^2$. The weighted linear term again vanishes about the centre of mass, leaving the **parallel-axis theorem**
$$
I_{\rm shifted}=I_C+M\norm{\mathbf d}^2 .
$$
The reference axis must pass through the centre of mass for this simple addition rule. The theorem applies to the inertia itself irrespective of whether the body actually rotates about either axis.

## Can the disk roll without slipping? {#rolling}

Take a circular body with its centre of mass at the geometric centre and write $I_C=\kappa MR^2$. Let it roll down a fixed straight incline of angle $0<\alpha<\pi/2$. Assume uniform gravity, rigid contact and no rolling resistance. Choose positive translation down the slope and positive rotation in the rolling direction. The instantaneous contact velocity relative to the ground is $v-R\omega$, so pure rolling implies
$$
v=R\omega,\qquad a=R\dot\omega .
$$
Let $f$ denote the signed friction force in the uphill direction. The weight and normal reaction have zero torque about the centre. The equations along the slope and about the centre are
$$
Ma=Mg\sin\alpha-f,\qquad I_C\dot\omega=fR .
$$
The second gives $f=\kappa Ma>0$ for this descent. Substituting in the first gives
$$
a=\frac{g\sin\alpha}{1+\kappa},\qquad
f=\frac{\kappa}{1+\kappa}Mg\sin\alpha .
$$
With $N=Mg\cos\alpha$ and static coefficient $\mu_s$, the condition $f\le\mu_s N$ requires $\mu_s\ge\kappa\tan\alpha/(1+\kappa)$. If it fails, the no-slip assumption is inconsistent. A sliding model needs a new force law and separate equations for $v$ and $\omega$.

## Check the energy independently {#contact}

The instantaneous point of contact on the body is at rest during pure rolling on a fixed surface. Its frictional power is zero. Equivalently the translational power $-fv$ and rotational power $fR\omega$ cancel. From rest after a vertical drop $H$,
$$
MgH=\tfrac12M(1+\kappa)v^2.
$$
Using $H=s\sin\alpha$ gives $v^2=2as$ as required. While the instantaneous contact velocity vanishes, that material point generally has nonzero acceleration. Successive contact points belong to different parts of the body.

::: compute Compare rolling bodies
Take a slope of length $4$ metres at $30$ degrees and $\mu_s=0.25$. Print $\kappa$, the required minimum static coefficient and the predicted travel time in seconds when rolling is possible.
```python
from math import radians, sin, tan, sqrt, isclose

s, angle, g, friction = 4, radians(30), 9.81, 0.25
for kappa in (0.4, 0.5, 1.0):
    minimum = kappa*tan(angle)/(1+kappa)
    if friction < minimum:
        print(kappa, f"{minimum:.4f}", "---")
        continue
    a = g*sin(angle)/(1+kappa)
    time = sqrt(2*s/a)
    speed = a*time
    assert isclose(0.5*(1+kappa)*speed**2, g*s*sin(angle))
    print(kappa, f"{minimum:.4f}", f"{time:.4f}")
```
```output
0.4 0.1650 1.5111
0.5 0.1925 1.5641
1.0 0.2887 ---
```
The hoop requires more friction than is available, so dashes replace its travel time. With enough friction the disk beats the hoop by having the smaller $\kappa$.
:::

::: widget name=rolling-limit
At $30^\circ$ and $\mu_s=0.25$, which can roll from rest, the disk or the hoop? Try raising $\mu_s$ and see when the acceleration stops changing. Then lower it to zero. Is more slipping always accompanied by more energy loss?

The disk needs $\mu_s\ge\tan(30^\circ)/3\approx0.19245$. The hoop needs $\mu_s\ge\tan(30^\circ)/2\approx0.28868$. For a failed static test we now **choose** a kinetic friction model $\mu_k=0.8\mu_s$ and assume downhill slip. Let $A=a/g$ and $B=R\dot\omega/g$. With uphill friction $f=\mu_k Mg\cos\alpha$, the two force and torque equations give
$$
A=\sin\alpha-\mu_k\cos\alpha,\qquad B=\mu_k\cos\alpha/\kappa .
$$
The failed test implies $A>B$, so the slip speed $(A-B)gt$ is indeed positive for $t>0$. In time $t$ the centre travels $Agt^2/2$, while the surfaces slide past each other by $(A-B)gt^2/2$. Friction dissipates $f$ times this second distance. With $\mu_s=0$ the sliding distance is greatest but the force is zero. In pure rolling it is the sliding distance that vanishes.
:::

## Exercises {#exercises}

:::: exercise A thin rod {#ex-6-1} ★
A uniform thin rod has length $\ell$ and mass $M$. Find its moments of inertia about two axes perpendicular to the rod, one through its centre and the other through one end.
::: solution
Integrate $(M/\ell)x^2$ from $-\ell/2$ to $\ell/2$ to get $I_C=M\ell^2/12$. Adding $M(\ell/2)^2$ gives $I_{\rm end}=M\ell^2/3$.
```check
ell = symbols('ell',positive=True)
rod = integrate(M*x*x/ell,(x,-ell/2,ell/2))
same(rod,M*ell**2/12)
same(rod+M*(ell/2)**2,M*ell**2/3)
```
:::
::::

:::: exercise A physical pendulum {#ex-6-2} ★★
The rod swings in a vertical plane around the fixed end of Exercise 1. Find its small-angle period and the length of a simple pendulum with the same limiting period.
::: solution
Gravity produces torque $-Mg(\ell/2)\sin\theta$ about the pivot. Dividing by $M\ell^2/3$ and linearising gives $\ddot\theta+3g\theta/(2\ell)=0$. The period tends to $2\pi\sqrt{2\ell/(3g)}$, equivalent to length $2\ell/3$.
```check
same((M*ell/2)/(M*ell**2/3),3/(2*ell))
```
:::
::::

:::: exercise Hollow cylinder {#ex-6-3} ★★★
A uniform cylindrical shell has inner radius $R/2$ and outer radius $R$. Find $\kappa$ and the largest incline angle allowing pure rolling from rest with $\mu_s=1/4$.
::: solution
Use the ratio $\int_{R/2}^R r^3\,\dd r/\int_{R/2}^R r\,\dd r=5R^2/8$ for $I_C/M$. Thus $\kappa=5/8$ and $\tan\alpha\le(1+\kappa)/(4\kappa)=13/20$. The maximum angle is $\arctan(13/20)$.
```check
kap = integrate(x**3,(x,R/2,R))/integrate(x,(x,R/2,R))/R**2
same(kap,Rational(5,8))
same((1+kap)/(4*kap),Rational(13,20))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does moving mass farther from a fixed axis do to the moment of inertia?
- [ ] It decreases.
- [ ] It stays fixed.
- [x] It increases.
> Each contribution uses the squared distance.

? In pure rolling down a fixed incline from rest, what is the instantaneous total power of static friction?
- [x] $0$
- [ ] $-fv$ for every positive speed
- [ ] $fR\omega$ for every positive speed
> The point of application is instantaneously at rest.

? Which condition must be checked after solving the rolling equations?
- [ ] $f=\mu_s N$ always
- [x] $\abs{f}\le\mu_s N$
- [ ] $N=0$
> Static friction can take any required value within its bound.
```
