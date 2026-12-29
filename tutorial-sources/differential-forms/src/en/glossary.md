---
title: Glossary
lead: Distinguish a form measured on directions, a chain to integrate over and a cochain storing the resulting numbers.
---

## Local measurements {#forms}

**[Differential form](module_01_EN.html#wedge)**. A smooth assignment of an alternating $k$-linear functional at each point. The degree $k$ counts input vectors.

**[Wedge product](module_01_EN.html#wedge)**. Multiplication of forms by alternating their factors. A wedge of one-forms evaluates by a determinant.

**[Hodge star](module_01_EN.html#star)**. The complementary-degree map fixed by an inner product and orientation. It converts the Euclidean circulation form to the corresponding flux form here.

**[Pullback](module_02_EN.html#pullback)**. The form $F^*\omega$ on the source of a map applies $\omega$ after transforming the input vectors by $DF$.

**[Exterior derivative](module_03_EN.html#exterior)**. A degree-raising operation $d$ with $d^2=0$ and the graded product rule.

## Integration and topology {#topology}

**[Chain](module_03_EN.html#boundary)**. A finite linear combination of oriented pieces. Its boundary is the signed sum of their faces.

**[Cycle and period](module_04_EN.html#closed)**. A cycle is a chain with zero boundary. Integrating a form over a cycle of matching dimension gives a period.

**[Closed and exact forms](module_04_EN.html#closed)**. A form is closed when $d\omega=0$, and exact when $\omega=d\eta$ for a global primitive $\eta$.

**[Homotopy operator](module_04_EN.html#homotopy)**. A degree-lowering map obtained by integrating the time component of the pullback along a smooth homotopy.

**[De Rham cohomology](module_05_EN.html#class)**. The vector space of closed forms modulo exact forms in a given degree.

## Mesh measurements {#discrete}

**[Cochain](module_06_EN.html#cochain)**. A linear functional on chains, specified by one signed measurement per oriented basis element.

**[Coboundary](module_06_EN.html#coboundary)**. The operation $\delta$ defined by $(\delta A)(C)=A(\partial C)$. On vertex values it forms edge differences.

**[Whitney form](module_07_EN.html#barycentric)**. A piecewise polynomial differential form built from barycentric coordinates to reconstruct integrated data on a simplicial mesh.

**[Face residual](module_08_EN.html#uncertainty)**. The oriented sum around a face minus the predicted integral of the derivative over that face.
