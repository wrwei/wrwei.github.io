---
title: 重要性比率：PPO 的裁剪更新与 KL 估计
part: 6
minutes: 80
needs: 模块3和12
lead: 重复使用旧策略采样的答案，并衡量新策略已经移动了多远。
goals:
  - 用 $\rho=\pi_\theta/\pi_{\rm old}$ 对来自 $\pi_{\rm old}$ 的样本重新加权，并计算 PPO 裁剪目标的四种情形
  - 用 $k_1=-\ln u$ 和 $k_3=u-\ln u-1$（其中 $u=\pi_{\rm ref}/\pi_\theta$）从样本估计 $D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$
  - 说明为什么 $k_3$ 从不为负，以及样本来自旧策略时会有什么变化
---

## 重复使用旧策略的样本 {#ratio}

在用奖励训练时，生成答案是最昂贵的部分。因此 PPO 采样一批答案，把产生它们的策略冻结为 $\pi_{\rm old}$，然后在同一批数据上走好几步梯度。走完第一步后，这些答案就不再来自正在训练的策略 $\pi_\theta$。一个分布下的期望可以通过重新加权，用另一个分布的样本来计算：
$$
\mathbb E_{y\sim\pi_\theta}[f(y)]=\sum_y\pi_{\rm old}(y)\,\frac{\pi_\theta(y)}{\pi_{\rm old}(y)}\,f(y)=\mathbb E_{y\sim\pi_{\rm old}}\big[\rho(y)\,f(y)\big],\qquad \rho=\frac{\pi_\theta}{\pi_{\rm old}},
$$
前提是凡是 $\pi_\theta$ 为正的地方 $\pi_{\rm old}$ 也为正。这就是**重要性采样**，$\rho$ 称为**重要性比率**。在 $\theta=\theta_{\rm old}$ 处每个比率都为 1，代理目标 $\mathbb E_{\pi_{\rm old}}[\rho A]$ 的梯度就是[模块 12](module_12_ZH.html#baseline) 的策略梯度。离 $\theta_{\rm old}$ 越远，比率越分散，基于它们的估计也越嘈杂。

PPO 通过裁剪比率让每次更新保持接近。对一个优势为 $A$ 的答案（或词元），它最大化
$$
L=\min\big(\rho A,\ \operatorname{clip}(\rho,1-\epsilon,1+\epsilon)\,A\big),
$$
通常取 $\epsilon=0.2$。当 $A>0$ 时，目标不再奖励 $\rho$ 超过 $1+\epsilon$ 的增长；当 $A<0$ 时，不再奖励 $\rho$ 低于 $1-\epsilon$ 的下降。取最小值使目标偏向悲观：裁剪只会去掉继续移动的激励，从不去掉惩罚。

::: example 四种情形
取 $\epsilon=0.2$：$\rho=1.5$ 且 $A=+1$ 给出 $\min(1.5,1.2)=1.2$，对 $\rho$ 是平的。$\rho=0.5$ 且 $A=-1$ 给出 $\min(-0.5,-0.8)=-0.8$，同样是平的。在区间内，$\rho=1.1$ 且 $A=+1$ 给出 $1.1$。而 $\rho=1.5$ 且 $A=-1$ 给出 $\min(-1.5,-1.2)=-1.5$：一个已被策略过度提升的答案仍要承担完整的、未被裁剪的惩罚。
```check
def L(rho, A, e=Rational(1,5)):
    return Min(rho*A, Max(Min(rho, 1 + e), 1 - e)*A)
same(L(Rational(3,2), 1), Rational(6,5))
same(L(Rational(1,2), -1), -Rational(4,5))
same(L(Rational(11,10), 1), Rational(11,10))
same(L(Rational(3,2), -1), -Rational(3,2))
```
:::

::: widget name=ppo-clip
保持 $A=1$，把 $\rho$ 移到 $1+\epsilon$ 以外：橙色曲线变平。设 $A=-1$，把 $\rho$ 移到 $1-\epsilon$ 以下。然后仍取 $A=-1$，把 $\rho$ 移到 $1+\epsilon$ 以上。区间的哪一侧保持完整的斜率？为什么？
:::

## 从样本估计 KL {#kl}

后训练还用惩罚项 $\beta D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$ 让策略靠近参考模型。对所有可能答案求和是做不到的，所以要用采样得到的答案来估计这个散度。对样本 $y\sim\pi_\theta$，记 $u=\pi_{\rm ref}(y)/\pi_\theta(y)$，常用两个估计量：
$$
k_1=-\ln u=\ln\frac{\pi_\theta(y)}{\pi_{\rm ref}(y)},\qquad k_3=u-\ln u-1.
$$
当两个策略在相同的答案上给出正概率时，两者都是无偏的。由定义 $\mathbb E[k_1]=D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$；又 $\mathbb E[u]=\sum_y\pi_{\rm ref}(y)=1$，所以 $\mathbb E[k_3]=\mathbb E[k_1]$。单个 $k_1$ 可以为负，尽管散度从不为负。单个 $k_3$ 不会为负，因为对每个 $u>0$ 都有 $\ln u\le u-1$。

这些平均假设样本来自当前策略。当 PPO 后面的步骤重复使用 $\pi_{\rm old}$ 的答案时，不加权的平均估计的是一个略有不同的量。对于小步更新，实现中接受这个近似。

::: example 三个答案
$\pi_\theta=(0.5,0.3,0.2)$ 与 $\pi_{\rm ref}=(0.4,0.4,0.2)$ 给出 $D_{\rm KL}\approx0.0253$。比率为 $u=(0.8,4/3,1)$，所以 $k_1$ 取值 $0.223$、$-0.288$ 和 $0$，$k_3$ 取值 $0.023$、$0.046$ 和 $0$。按 $\pi_\theta$ 加权后，两者的平均都是 $0.0253$。
```check
pt = [Rational(1,2), Rational(3,10), Rational(1,5)]
pr = [Rational(2,5), Rational(2,5), Rational(1,5)]
kl = sum(p*log(p/q) for p, q in zip(pt, pr))
rounds(kl, "0.0253")
u = [q/p for p, q in zip(pt, pr)]
k1 = [-log(v) for v in u]
k3 = [v - log(v) - 1 for v in u]
rounds(k1[0], "0.223")
rounds(k1[1], "-0.288")
rounds(k3[0], "0.023")
rounds(k3[1], "0.046")
same(sum(p*k for p, k in zip(pt, k1)), kl)
same(sum(p*k for p, k in zip(pt, k3)), kl)
```
:::

::: compute 先裁剪，再比较两个估计量
打印若干比率下的裁剪目标，然后对上面的例子打印 $k_1$ 和 $k_3$ 在 $\pi_\theta$ 下的均值和方差。
```python
from math import log

def clipped(rho, A, eps=0.2):
    return min(rho * A, max(min(rho, 1 + eps), 1 - eps) * A)

for rho in (0.5, 0.8, 1.0, 1.2, 1.5):
    print(f"rho={rho}: A=+1 -> {clipped(rho, 1):+.2f}, A=-1 -> {clipped(rho, -1):+.2f}")

p_theta, p_ref = (0.5, 0.3, 0.2), (0.4, 0.4, 0.2)
estimators = (("k1", lambda u: -log(u)), ("k3", lambda u: u - log(u) - 1))
for name, k in estimators:
    values = [k(q / p) for p, q in zip(p_theta, p_ref)]
    mean = sum(p * v for p, v in zip(p_theta, values))
    var = sum(p * (v - mean) ** 2 for p, v in zip(p_theta, values))
    print(f"{name}: mean {mean:.4f}, variance {var:.5f}")
```
```output
rho=0.5: A=+1 -> +0.50, A=-1 -> -0.80
rho=0.8: A=+1 -> +0.80, A=-1 -> -0.80
rho=1.0: A=+1 -> +1.00, A=-1 -> -1.00
rho=1.2: A=+1 -> +1.20, A=-1 -> -1.20
rho=1.5: A=+1 -> +1.20, A=-1 -> -1.50
k1: mean 0.0253, variance 0.04909
k3: mean 0.0253, variance 0.00025
```
:::

这里 $k_3$ 的方差约为 $k_1$ 的两百分之一。当两个策略接近时这很典型，但并非对每一对分布都成立。

## 在 AI 系列中 {#ai}

AI 系列的[模块 9](../ai/module_09_ZH.html#s6) 在“PPO 的裁剪更新”中逐词元应用裁剪更新，并在“四个模型与生成循环”中运行它。[其中关于 GRPO 的一节](../ai/module_09_ZH.html#s9)在“谨慎估计参考 KL”中使用 $k_3$，并讨论了旧策略近似。

## 练习 {#exercises}

:::: exercise 四个裁剪值 {#ex-13-1} ★
取 $\epsilon=0.2$，对 $(\rho,A)=(0.7,2)$、$(0.7,-2)$、$(1.3,0.5)$ 和 $(1.3,-0.5)$ 计算 $L$。哪些对 $\rho$ 是平的？
::: solution
$\min(1.4,1.6)=1.4$；$\min(-1.4,-1.6)=-1.6$；$\min(0.65,0.6)=0.6$；$\min(-0.65,-0.6)=-0.65$。第二和第三种情形在区间外使用了裁剪项，所以是平的。
```check
def L(rho, A, e=Rational(1,5)):
    return Min(rho*A, Max(Min(rho, 1 + e), 1 - e)*A)
same([L(Rational(7,10), 2), L(Rational(7,10), -2), L(Rational(13,10), Rational(1,2)), L(Rational(13,10), -Rational(1,2))],
     [Rational(7,5), -Rational(8,5), Rational(3,5), -Rational(13,20)])
```
:::
::::

:::: exercise 一个样本 {#ex-13-2} ★★
一个采样答案的 $\pi_\theta(y)=0.2$，$\pi_{\rm ref}(y)=0.5$。计算 $k_1$ 和 $k_3$。
::: solution
$u=2.5$，所以 $k_1=-\ln2.5\approx-0.916$，$k_3=2.5-\ln2.5-1\approx0.584$。这是参考模型更偏好的样本，单看 $k_1$ 会拉低 KL 估计。
```check
rounds(-log(Rational(5,2)), "-0.916")
rounds(Rational(5,2) - log(Rational(5,2)) - 1, "0.584")
```
:::
::::

:::: exercise $k_3$ 为什么有效 {#ex-13-3} ★★★
对两个答案，设 $\pi_\theta=(p,1-p)$，$\pi_{\rm ref}=(q,1-q)$，证明 $\mathbb E_{\pi_\theta}[k_3]=D_{\rm KL}(\pi_\theta\|\pi_{\rm ref})$。再证明 $g(u)=u-\ln u-1$ 从不为负。
::: solution
各项 $p\cdot q/p+(1-p)(1-q)/(1-p)=1$ 抵消了按 $p$ 和 $1-p$ 加权的两个 $-1$，剩下 $-p\ln(q/p)-(1-p)\ln\big((1-q)/(1-p)\big)$，这正是散度。对 $g$：$g(1)=0$，$g'(u)=1-1/u$ 只在 $u=1$ 处为零，$g''(u)=1/u^2>0$，所以 $u=1$ 是最小值点。
```check
p_, q_, u_ = symbols('p_ q_ u_', positive=True)
Ek3 = p_*(q_/p_ - log(q_/p_) - 1) + (1 - p_)*((1 - q_)/(1 - p_) - log((1 - q_)/(1 - p_)) - 1)
KL2 = p_*log(p_/q_) + (1 - p_)*log((1 - p_)/(1 - q_))
same(Ek3.subs({p_: Rational(3,10), q_: Rational(1,2)}), KL2.subs({p_: Rational(3,10), q_: Rational(1,2)}))
same(expand_log(Ek3 - KL2, force=True), 0)
g = u_ - log(u_) - 1
same(g.subs(u_, 1), 0)
same(diff(g, u_), 1 - 1/u_)
same(diff(g, u_, 2), 1/u_**2)
```
:::
::::

## 自测 {#quiz}

```quiz
? PPO 为什么需要重要性比率？
- [ ] 为了裁剪奖励
- [x] 它后面的梯度步骤重复使用旧策略采样的答案
- [ ] 为了估计到参考模型的 KL 散度
> $\mathbb E_{\pi_\theta}[f]=\mathbb E_{\pi_{\rm old}}[\rho f]$。

? 取 $\epsilon=0.2$、$A>0$、$\rho=1.5$ 时，裁剪目标会怎样？
- [x] 停在 $1.2A$，所以没有理由继续增大 $\rho$
- [ ] 惩罚这个答案
- [ ] 使用 $1.5A$
> 在 $1+\epsilon$ 以上，最小值是与 $\rho$ 无关的裁剪项。

? 为什么 $k_3$ 从不为负？
- [ ] 因为 $u\le1$
- [x] 因为对每个 $u>0$ 都有 $\ln u\le u-1$
- [ ] 因为样本来自参考策略
> $k_3=u-\ln u-1\ge0$，只在 $u=1$ 时取等号。
```
