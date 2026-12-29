---
title: Glossary
lead: Use the linked experiments to distinguish terms that refer to different stages of a computation.
---

## Experiments and storage {#experiments}

**[Manufactured solution](module_01_EN.html#manufactured)**. A chosen exact field used to derive source and boundary data for testing an implementation.

**[Residual](module_01_EN.html#bound)**. For $Ax=b$ and a computed vector $\widehat x$, the discrepancy $b-A\widehat x$ in equation units.

**[Stride](module_02_EN.html#array-layout)**. The change in storage offset when one index increases by one with the other indices fixed. State whether it is measured in bytes or elements.

**[Arithmetic intensity](module_02_EN.html#stencil)**. Operations performed per byte transferred across a specified memory boundary.

**[CSR](module_03_EN.html#csr)**. Compressed sparse row storage uses packed values, corresponding column indices and offsets delimiting the rows.

## Solvers and parallelism {#solvers}

**[Matrix-free operation](module_03_EN.html#energy)**. Evaluating a matrix product by a rule such as a local stencil, without assembling the matrix entries in advance.

**[Conjugate directions](module_04_EN.html#quadratic)**. Nonzero directions satisfying $p^\mathsf T Aq=0$ for a given symmetric positive definite matrix $A$.

**[Preconditioner](module_04_EN.html#pcg)**. An auxiliary operator chosen to improve a transformed system's convergence properties at affordable application cost.

**[Reduction](module_05_EN.html#reduction)**. Combining a collection of contributions into one result. A distributed dot product includes a sum of partial dot products.

**[Dependency depth](module_05_EN.html#reduction)**. The length of the longest chain of dependent operations, measured here in additions.

## Estimates and sensitivities {#estimates}

**[Standard error](module_06_EN.html#uncertainty)**. The standard deviation of an estimator across repeated samples. Its estimate depends on the sampling design.

**[Control variate](module_06_EN.html#control)**. A random quantity of known expectation whose centred fluctuations can cancel part of the variation in the target observation.

**[Adjoint](module_07_EN.html#implicit)**. Under Euclidean inner products a linear map's adjoint is its transpose. An adjoint state is the solution of a corresponding transposed sensitivity equation.

**[Regularisation](module_08_EN.html#modes)**. Adding information or a penalty to stabilise an estimation problem. Squared-norm regularisation discourages large coefficients.
