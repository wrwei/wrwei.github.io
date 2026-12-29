---
title: Mechanics formulas
lead: Choose the bodies, the frame and the origin before applying a balance law.
---

## Forces, work and impulses {#balances}

For a constant mass in an inertial frame, with $\mathbf F$ the net force and $K=m\norm{\mathbf v}^2/2$,
$$
m\dot{\mathbf v}=\mathbf F,\qquad
\dot K=\mathbf F\cdot\mathbf v,\qquad
\dot{\mathbf L}=\mathbf r\times\mathbf F .
$$
Here $\mathbf L=\mathbf r\times m\mathbf v$ is taken about a fixed inertial origin. With $\mathbf F=-\nabla U+\mathbf F_{\rm other}$ the [energy balance](module_02_EN.html#potential) reads
$$
\frac{\dd}{\dd t}(K+U)=\frac{\partial U}{\partial t}+\mathbf F_{\rm other}\cdot\mathbf v .
$$
For a pair with equal and opposite internal forces, $M=m_1+m_2$, $\mu=m_1m_2/M$ and centre velocity $\mathbf V$,
$$
\mathbf P=M\mathbf V,\qquad
\Delta\mathbf P=\int\mathbf F_{\rm ext}\,\dd t,\qquad
K=\frac{M}{2}\norm{\mathbf V}^2+\frac{\mu}{2}\norm{\mathbf v_1-\mathbf v_2}^2 .
$$
For a [smooth impact](module_03_EN.html#normal) of disks whose centres of mass coincide with their geometric centres, with negligible external impulse on each disk, normal closing speed $d>0$ and restitution $e$, the contact impulse magnitude is $\mu(1+e)d$ and the translational energy lost is $\mu(1-e^2)d^2/2$.

## Gravitational relative motion {#gravity}

Use $\gamma=G(m_1+m_2)$, $h=r^2\dot\theta>0$ and the specific energy $\varepsilon=v^2/2-\gamma/r$. For a [Kepler orbit](module_04_EN.html#conic) the symbol $e$ now denotes eccentricity.
$$
r=\frac{h^2/\gamma}{1+e\cos(\theta-\theta_0)},\qquad
e^2=1+\frac{2\varepsilon h^2}{\gamma^2},\qquad
\dot A=\frac h2.
$$
For an ellipse $e<1$, the semimajor axis and period satisfy
$$
a=-\frac{\gamma}{2\varepsilon},\qquad
r_{\min}=a(1-e),\qquad r_{\max}=a(1+e),\qquad
T=2\pi\sqrt{\frac{a^3}{\gamma}}.
$$

## Constraints and rotation {#constraints}

For [ideal holonomic constraints](module_05_EN.html#lagrange) and potential forces use $L=K-U$. When the velocity Hessian is nonsingular the [Hamiltonian](module_07_EN.html#legendre) is locally defined by $H=p\cdot\dot q-L$ with velocities eliminated.
$$
p=\nabla_{\dot q}L,\qquad
\dot p=\nabla_q L,\qquad
\dot q=\nabla_p H,\qquad
\dot p=-\nabla_q H,\qquad
\frac{\dd H}{\dd t}=\frac{\partial H}{\partial t}.
$$
For a [planar rigid body](module_06_EN.html#rigid), the axis is normal to the plane through the centre of mass. The shifted axis is parallel at distance $d$.
$$
I_C=\int r_\perp^2\,\dd m,\qquad
I_{\rm shifted}=I_C+Md^2,\qquad
K=\tfrac12M V_C^2+\tfrac12 I_C\omega^2,\qquad
I_C\dot\omega=\tau_{C,z}^{\rm ext}.
$$

## Velocity Verlet {#algorithm}

For $\ddot q=f(q)$, the [second-order step](module_08_EN.html#verlet) with fixed size $s$ is
$$
v_{1/2}=v+\tfrac s2 f(q),\qquad q'=q+sv_{1/2},\qquad v'=v_{1/2}+\tfrac s2 f(q').
$$
Each kick uses the position current at that stage. For a radial force each kick and drift preserves angular momentum in exact arithmetic.
