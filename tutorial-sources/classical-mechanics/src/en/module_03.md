---
title: Momentum and collisions
part: 2
minutes: 80
needs: Modules 1–2 and vector projections
lead: A short impact can involve forces too complicated to track. Use impulse and a change of coordinates to predict what happens to two approaching bodies.
goals:
  - Relate external impulse to total momentum
  - Separate translation of the centre of mass from relative motion
  - Compute a collision with a prescribed coefficient of restitution
---

## Draw the system boundary {#impulse}

Imagine a cart striking a second cart. For the first cart alone the contact force is external. For the pair, the two contact forces cancel by Newton's third law. With constant masses and pairwise equal and opposite internal forces, summing Newton's equations gives
$$
\mathbf P=\sum_i m_i\mathbf v_i,\qquad
\dot{\mathbf P}=\sum_i\mathbf F_i^{\mathrm{ext}},\qquad
\mathbf P(t_+)-\mathbf P(t_-)=\int_{t_-}^{t_+}\sum_i\mathbf F_i^{\mathrm{ext}}\,\dd t.
$$
The integral is the external **impulse**, measured in the same units as momentum. Its horizontal component can vanish even when the vertical component does not. Conservation can be applied one component at a time.

If the total external force has magnitude at most $B$ over an impact of duration $\Delta t$, its impulse has magnitude at most $B\Delta t$. When this bound is small compared with a characteristic momentum change of one body we can neglect the external impulse to that accuracy. The internal contact impulse itself may be large even for a very short collision.

## Where did the kinetic energy go? {#centre}

For two positive masses let $M=m_1+m_2$ and $\mu=m_1m_2/M$. Define the centre of mass $\mathbf R$ and the separation $\mathbf r$ by
$$
\mathbf R=\frac{m_1\mathbf r_1+m_2\mathbf r_2}{M},\qquad
\mathbf r=\mathbf r_1-\mathbf r_2.
$$
Since $\mathbf P=M\dot{\mathbf R}$, the centre moves at constant velocity when the resultant external force vanishes. Put $\mathbf V=\dot{\mathbf R}$ and $\mathbf w=\dot{\mathbf r}$. Inverting the two equations gives
$$
\mathbf v_1=\mathbf V+\frac{m_2}{M}\mathbf w,\qquad
\mathbf v_2=\mathbf V-\frac{m_1}{M}\mathbf w .
$$
Substitute into the sum of the translational kinetic energies. The cross terms have coefficients $\mu$ and $-\mu$ and cancel. The squared relative speed has coefficient $(m_1m_2^2+m_2m_1^2)/(2M^2)=\mu/2$. Therefore
$$
K=\frac12M\norm{\mathbf V}^2+\frac12\mu\norm{\mathbf w}^2 .
$$
At fixed total momentum the first term is fixed. The second measures how much translational kinetic energy can be lost if the bodies end up moving together. Deformation, vibration and heating can absorb this energy during a collision.

## Closing speed and separation speed {#impact}

On a line orient the positive direction from body 1 to body 2 just before contact. Let $u_1,u_2$ be the incoming velocities, with $u_1>u_2$, and $v_1,v_2$ the outgoing velocities. For a passive impact model prescribe a coefficient of restitution $0\le e\le1$ and neglect external impulse. Then
$$
V=\frac{m_1u_1+m_2u_2}{M},\qquad
v_1-v_2=-e(u_1-u_2).
$$
The second equation supplies physical information beyond momentum conservation. Write $d=u_1-u_2$. Using the inverse change of variables and energy identity gives
$$
v_1=V-\frac{m_2}{M}ed,\qquad
v_2=V+\frac{m_1}{M}ed,\qquad
K_{\rm in}-K_{\rm out}=\frac12\mu(1-e^2)d^2.
$$
Elastic impact corresponds to $e=1$. With $e=0$ the bodies leave contact with equal velocity in this one-dimensional model. Equality of velocities immediately after impact alone does not specify their later forces.

::: compute Change the restitution while holding momentum fixed
Use masses $2,1$ and incoming velocities $3,-1$. Print restitution, both outgoing velocities, total momentum and kinetic energy loss.
```python
from math import isclose

m1, m2, u1, u2 = 2, 1, 3, -1
mass = m1 + m2
mu = m1*m2/mass
V = (m1*u1+m2*u2)/mass
d = u1-u2
for e in (0, 0.5, 1):
    v1 = V-m2*e*d/mass
    v2 = V+m1*e*d/mass
    momentum = m1*v1+m2*v2
    loss = (m1*(u1*u1-v1*v1)+m2*(u2*u2-v2*v2))/2
    assert isclose(loss, mu*(1-e*e)*d*d/2, abs_tol=1e-12)
    print(e, f"{v1:.4f}", f"{v2:.4f}", f"{momentum:.4f}", f"{abs(loss):.4f}")
```
```output
0 1.6667 1.6667 5.0000 5.3333
0.5 1.0000 3.0000 5.0000 4.0000
1 0.3333 4.3333 5.0000 0.0000
```
All three collisions have the same total momentum. Their separation speeds are zero, two and four, respectively. Only the last collision preserves all the translational kinetic energy.
:::

## A glancing impact {#normal}

For two smooth disks take a unit normal $\mathbf n$ from centre 1 towards centre 2 at contact. Assume the mass centre of each disk is its geometric centre, and use centre velocities. The instantaneous frictionless contact impulse then passes through both mass centres and leaves their spins unchanged. Neglect external impulses on each disk separately. Cancellation of their sum alone would only control total momentum. Only the normal component $d=(\mathbf u_1-\mathbf u_2)\cdot\mathbf n>0$ enters the restitution law. An impulse $-J\mathbf n$ acts on body 1 and $J\mathbf n$ on body 2. Projecting the resulting relative velocity gives
$$
d-J(1/m_1+1/m_2)=-ed,\qquad J=\mu(1+e)d .
$$
Each tangential velocity is unchanged. The energy loss formula still holds with this normal $d$. Even $e=0$ now permits relative tangential motion. If the disks are already separating, applying the impact rule again would spuriously reverse their motion.

## Exercises {#exercises}

:::: exercise Exchanging velocities {#ex-3-1} ★
Show that an elastic head-on collision of equal masses exchanges their velocities.
::: solution
Here $V=(u_1+u_2)/2$ and $e=1$. Subtracting half the closing speed gives $v_1=u_2$ and adding it gives $v_2=u_1$.
```check
same((u+v)/2-(u-v)/2,v)
same((u+v)/2+(u-v)/2,u)
```
:::
::::

:::: exercise A glancing blow {#ex-3-2} ★★
Take $m_1=m_2=1$, $\mathbf n=(1,0)$, $\mathbf u_1=(4,3)$, $\mathbf u_2=(0,-1)$ and $e=1/2$. Find the outgoing velocities and energy loss.
::: solution
Here $d=4$ and $J=(1/2)(3/2)4=3$. The velocities become $(1,3)$ and $(3,-1)$. Their total kinetic energy drops from $13$ to $10$, a loss of $3$.
```check
same(S.Half*(1+S.Half)*4,3)
same(S.Half*(25+1-10-10),3)
same(S.Half*S.Half*(1-S.Half**2)*16,3)
```
:::
::::

:::: exercise Changing frame {#ex-3-3} ★★★
In a frame translating at constant velocity $\mathbf U$, derive the transformed kinetic energy and show that the collision loss is invariant if total momentum is conserved.
::: solution nocheck
Expanding $\sum_i m_i\norm{\mathbf v_i-\mathbf U}^2/2$ gives $K'=K-\mathbf U\cdot\mathbf P+M\norm{\mathbf U}^2/2$. Both added terms agree before and after impact. They cancel in the difference even though the kinetic energies themselves are frame dependent.
:::
::::

## Check yourself {#quiz}

```quiz
? What controls the change in total horizontal momentum?
- [x] The net external horizontal impulse
- [ ] The magnitude of the internal contact force alone
- [ ] The coefficient of restitution alone
> Internal impulses cancel in the sum.

? Which term measures kinetic energy in the centre-of-mass frame?
- [ ] $M\norm{\mathbf V}^2/2$
- [ ] $M\norm{\mathbf w}^2/2$
- [x] $\mu\norm{\mathbf w}^2/2$
> The common translation vanishes in that frame.

? In an ideal smooth-disk collision, which velocity component of each disk stays unchanged?
- [ ] The normal component
- [x] The tangential component
- [ ] The component along the incoming velocity in every case
> The impulse is parallel to the contact normal.
```
