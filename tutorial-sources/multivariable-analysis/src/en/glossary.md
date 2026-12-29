---
title: Glossary
lead: The same matrix can describe a response, a change of coordinates or a constraint. Its role determines how to read its rank.
---

## Differentiation {#derivatives}

**Operator norm.** Largest output length of a linear map on the unit sphere. It converts an input error bound into an output bound.

**Directional derivative.** Two-sided derivative along the parametrised line $a+tv$ at $t=0$. Its existence for each fixed $v$ need not control moving directions.

**Fréchet derivative.** The linear map whose [remainder](module_01_EN.html#frechet) divided by displacement length tends to zero in norm. Its matrix in standard coordinates is the Jacobian matrix.

**Hessian.** Derivative matrix of a scalar function's gradient. Its quadratic form describes the [second-order change](module_03_EN.html#taylor) after multiplication by one half.

## Equations and inverse maps {#equations}

**Contraction.** A self-map satisfying a Lipschitz inequality with a constant strictly below one. On a nonempty complete metric space it has a [unique fixed point](module_04_EN.html#contraction).

**Regular level.** A level on which the derivative is onto at every preimage. At each such point the [tangent space](module_05_EN.html#tangent) equals the kernel.

**Reduced Hessian.** The matrix of the Lagrangian's second differential on a chosen basis of the tangent space.

**Diffeomorphism.** A differentiable bijection with differentiable inverse, with the required regularity specified for both maps. Here the [volume theorem](module_07_EN.html#formula) uses $C^1$.

**Fold.** A local loss of invertibility modelled on $(x,y)\mapsto(x,y^2)$. Two solution branches merge on the critical line and disappear across its image.
