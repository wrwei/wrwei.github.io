---
title: Glossary
lead: Distinguish errors, properties of problems and properties of numerical methods.
---

## Error and sensitivity {#error}

- **[Absolute error](module_01_EN.html#errors) · 绝对误差.** The magnitude of the difference between a computed result and its reference.
- **Relative error · 相对误差.** Absolute error divided by the magnitude of a nonzero reference.
- **Unit roundoff · 单位舍入误差.** A bound for relative error in rounding a normal-range number under specified arithmetic assumptions.
- **Cancellation · 消去.** The loss of leading digits when subtracting nearby numbers. Earlier input errors may then dominate the result.
- **[Condition number](module_02_EN.html#conditioning) · 条件数.** A measure of how strongly the specified problem can amplify perturbations in its inputs.
- **Backward error · 后向误差.** The size of a data perturbation for which the computed answer is exact, often minimised over allowed perturbations.

## Equations and approximation {#methods}

- **[Bracket](module_03_EN.html#bisection) · 有根区间.** Here, an interval with opposite endpoint signs for a continuous scalar function.
- **Simple root · 单根.** A zero of a differentiable function with nonzero derivative at the zero.
- **[Pivot](module_04_EN.html#pivoting) · 主元.** The coefficient used as divisor to eliminate entries below it in a column.
- **Residual · 残差.** The mismatch after substitution into an equation, such as $b-A\hat x$ in a linear system.
- **[Interpolant](module_05_EN.html#interpolation) · 插值函数.** A function agreeing with the prescribed values at every sample node.
- **Monic polynomial · 首一多项式.** A polynomial with leading coefficient one.

## Discretisation {#discrete}

- **[Quadrature](module_06_EN.html#quadrature) · 数值求积.** Approximation of an integral by a weighted sum of function evaluations.
- **Truncation error · 截断误差.** Error caused by replacing a mathematical operation with a finite approximation, even with exact arithmetic.
- **[Local error](module_07_EN.html#euler) · 局部误差.** Here, the discrepancy after one time step started at the exact value.
- **Global error · 全局误差.** The discrepancy between the numerical and exact states after accumulated time steps.
- **Stiffness · 刚性.** A situation in which fast modes can force explicit methods to use much smaller time steps than the slow motion alone would require.
- **[Consistency](module_08_EN.html#convergence) · 相容性.** The difference equation approximates the original differential equation increasingly well when applied to a smooth exact solution on finer grids.
- **Amplification factor · 放大因子.** The multiplier applied to a given mode by one numerical update.
