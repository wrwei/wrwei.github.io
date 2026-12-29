---
title: Common mistakes
lead: Test your choices of direction, domain and discretisation before trusting a circulation calculation.
---

## Signs and dimensions {#signs}

**Every wedge square vanishes.** Odd degree guarantees this over the reals. In four dimensions $A=dx^1\wedge dx^2+dx^3\wedge dx^4$ satisfies $A\wedge A=2\,\mathrm{vol}$, since the two cross terms have the same [block sign](module_01_EN.html#wedge).

**Taking the absolute Jacobian of a form.** Interchanging two parameters reverses the [signed integral](module_02_EN.html#cell). Absolute values measure unsigned stretching and would erase cancellation between sheets.

**Multiplying flux by an extra area factor.** Evaluating the flux form on the two patch tangents already includes their oriented parallelogram area. Test the calculation on a [graph in a vertical field](module_02_EN.html#ex-2-3).

**Moving the new differential to the wrong side.** The [exterior derivative](module_03_EN.html#exterior) gives $d(y\,dx)=dy\wedge dx=-dx\wedge dy$. Writing the differentiated coefficient on the right changes this sign.

## Global obstructions {#global}

**Contracting through a missing point.** The [radial primitive](module_04_EN.html#poincare) requires every segment to stay in the domain. On the punctured plane the angular form has nonzero period, even though it is closed.

**Using cancellation on a single loop as an exactness test everywhere.** The punctured plane has [one independent period](module_05_EN.html#classification). With two punctures, opposite contributions around the two holes can cancel on a loop enclosing both. Test loops around the individual punctures.

## Discrete checks {#mesh}

**Treating an edge integral as a value at its midpoint.** The [cochain](module_06_EN.html#cochain) stores accumulated work. For $x^2\,dx$ on $[0,2]$ the exact integral is $8/3$ and midpoint quadrature gives $2$. Using approximate integrals can spoil the exact coupling between $d$ and $\delta$.

**Assuming field recovery is unique.** A [Whitney interpolant](module_07_EN.html#example) reproduces edge integrals. Adding the differential of a function that vanishes at every vertex preserves those integrals.

**Accepting two boundary checks as proof of every local balance.** One internal edge error enters neighbouring faces with opposite signs. In the [circulation project](module_08_EN.html#project), the local residuals detect this fault while the two inferred parameters remain unchanged.
