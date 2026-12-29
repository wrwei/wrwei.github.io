---
title: 最优性检验与界
lead: 使用公式前，先确认界的方向、定义域与所需假设。
---

## 几何 {#geometry}

- 欧氏空间中非空闭凸集 $C$ 上的[投影](module_01_ZH.html#projection)满足 $p=P_C(a)$ 当且仅当 $p\in C$ 且对每个 $z\in C$ 有 $(a-p)^\top(z-p)\le0$。
- [次梯度](module_02_ZH.html#support)对定义域内每个 $y$ 满足 $f(y)\ge f(x)+g^\top(y-x)$。条件 $0\in\partial f(x)$ 等价于全局极小性。
- [加权中位数](module_02_ZH.html#median)严格左右两侧的权重各不超过总权重的一半。当 $w_i>0$ 时，它使 $\sum_i w_i|x-a_i|$ 最小。

## 约束 {#constraints}

对 $Az\le b$、$z\ge0$ 下的[线性最大化](module_03_ZH.html#dual)，取满足 $A^\top p\ge c$ 的 $p\ge0$。间隙为

$$
b^\top p-c^\top z=p^\top(b-Az)+z^\top(A^\top p-c)\ge0.
$$

对[等式约束二次函数](module_04_ZH.html#nullspace)，将目标写为 $x^\top Qx/2+c^\top x$（$Q$ 对称），约束写为 $Ax=b$。取可行点 $x_0$ 与 $\ker A$ 的基矩阵 $Z$。若 $Z^\top QZ$ 正定，求解 $Z^\top QZt=-Z^\top(Qx_0+c)$，再取 $x_*=x_0+Zt$。

对具有可微凸函数 $f,g_i$、不等式约束 $g_i(x)\le0$ 和仿射等式约束 $Ax=b$ 的[凸最小化问题](module_05_ZH.html#kkt)，检验可行性、$\lambda_i\ge0$、$\lambda_i g_i(x)=0$ 和 $\nabla f+\sum_i\lambda_i\nabla g_i+A^\top\nu=0$。这些条件足以保证最优性。

## 应用 {#applications}

- [共轭关系](module_06_ZH.html#definition)给出 $f^*(s)=\sup_x(s^\top x-f(x))$ 和 $f(x)+f^*(s)\ge s^\top x$。等号意味着 $s\in\partial f(x)$。
- 对 $m$ 个得分与 $\tau>0$，[对数指数和](module_06_ZH.html#entropy)满足 $\max_i s_i\le \tau\log\sum_i e^{s_i/\tau}\le\max_i s_i+\tau\log m$。
- 对损失为 $\|Ax-b\|^2/2$、罚项为 $\lambda\|x\|_1$ 的 [lasso](module_07_ZH.html#dual)，只要 $\|A^\top u\|_\infty\le\lambda$，下界就可取 $b^\top u-\|u\|^2/2$。
- 对库存 $r$ 和订单 $d$ 固定的[运输问题](module_08_ZH.html#potentials)，若每条路线都满足 $u_i+v_j\le c_{ij}$，则成本至少为 $r^\top u+d^\top v$。
