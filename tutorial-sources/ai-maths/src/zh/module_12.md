---
title: 采样策略的梯度
part: 6
minutes: 80
needs: 模块 1、4、5 和 6
lead: 当模型自己决定采样什么时，对期望奖励求导。
goals:
  - 推导 $\nabla_\theta\mathbb E_{y\sim\pi_\theta}[R(y)]=\mathbb E[R(y)\nabla_\theta\ln\pi_\theta(y)]$，并对三个答案上的 softmax 精确计算它
  - 证明当基线不依赖于采样得到的答案时，减去基线不改变梯度估计的期望，并在一个例子中计算方差降低了多少
  - 计算组内相对优势，并判断组内奖励全都相同时能否产生学习信号
---

## 对期望奖励求导 {#log-derivative}

对一个提示，语言模型是一个**策略** $\pi_\theta$：它采样一个答案 $y$，检查器或奖励模型给这个答案打分 $R(y)$。训练要提高期望奖励
$$
J(\theta)=\mathbb E_{y\sim\pi_\theta}[R(y)]=\sum_y\pi_\theta(y)\,R(y).
$$
假设答案集合固定且有限，各概率可微且为正，固定 $y$ 后奖励与 $\theta$ 无关。若答案有无穷多个，交换求和与求导需要另行论证。答案是离散的，检查器也不一定可微，所以无法穿过样本求导。改为对概率求导。由于 $\nabla\pi=\pi\,\nabla\ln\pi$，
$$
\nabla_\theta J=\sum_y R(y)\,\nabla_\theta\pi_\theta(y)=\mathbb E_{y\sim\pi_\theta}\big[R(y)\,\nabla_\theta\ln\pi_\theta(y)\big].
$$
这个**对数导数技巧**把梯度变成对采样答案的平均，每个答案贡献其对数概率的梯度，并按其奖励加权。一个样本给出 REINFORCE 估计 $R(y)\,\nabla_\theta\ln\pi_\theta(y)$。对 logit 为 $\theta$ 的 softmax 策略，$\ln\pi_\theta(a)=\theta_a-\ln\sum_je^{\theta_j}$，所以 $\partial\ln\pi_\theta(a)/\partial\theta_j=[j=a]-\pi_j$，其中 $j=a$ 时 $[j=a]$ 为 1，否则为 0。也就是说，$\nabla_\theta\ln\pi_\theta(a)=e_a-\pi_\theta$，其中 $e_a$ 是答案 $a$ 的指示向量：正奖励下的梯度上升会提高该样本的 logit，并按概率比例压低其他 logit。对一个序列，$\ln\pi_\theta(y)$ 是各词元对数概率之和，因此答案中每个词元的对数概率梯度都由同一个奖励加权。

::: example 三个答案
logit $\theta=(0,0,0)$ 给出 $\pi=(1/3,1/3,1/3)$，奖励为 $R=(1,0,0)$：只有第一个答案正确。精确梯度为 $\sum_a\pi_aR_a(e_a-\pi)=\tfrac13(e_1-\pi)=(2/9,-1/9,-1/9)$。直接对 $J$ 求导得到同一个向量。
```check
pi_ = Matrix([Rational(1,3)]*3)
same(Rational(1,3)*(Matrix([1, 0, 0]) - pi_), Matrix([Rational(2,9), -Rational(1,9), -Rational(1,9)]))
t1, t2, t3 = symbols('t1 t2 t3')
J = exp(t1)/(exp(t1) + exp(t2) + exp(t3))
same([diff(J, v).subs({t1: 0, t2: 0, t3: 0}) for v in (t1, t2, t3)], [Rational(2,9), -Rational(1,9), -Rational(1,9)])
```
:::

## 基线与优势 {#baseline}

概率之和为一，所以 $\mathbb E_{y\sim\pi_\theta}[\nabla\ln\pi_\theta(y)]=\sum_y\nabla\pi_\theta(y)=\nabla1=0$。因此，减去一个不依赖于所采样答案的**基线** $b$，不会改变期望梯度：
$$
\mathbb E\big[(R(y)-b)\,\nabla\ln\pi_\theta(y)\big]=\nabla_\theta J.
$$
即使基线由另一个模型算出，计算这个梯度估计量时也要把 $b$ 视为常数。均值不变，但方差可能变化很大。中心化后的奖励 $A=R(y)-b$ 称为**优势**：在直接更新 logit 的例子中，优势为正会提高所采样答案的 logit，优势为负则会降低它。该提示的期望奖励是常用的基线，但它不一定会降低方差。PPO 用价值模型学习基线；GRPO 用同一提示的一组答案的平均奖励。

::: example 有无基线时的方差
在三个答案的例子中，单样本估计的第一个坐标为 $R(a)(e_a-\pi)_1$：答案 1 为 $2/3$，其他答案为 $0$。其均值为 $2/9$，方差为 $\tfrac13(2/3)^2-(2/9)^2=8/81\approx0.099$。取 $b=\mathbb E[R]=1/3$，估计变为 $(R(a)-1/3)(e_a-\pi)_1$：答案 1 为 $4/9$，其他两个答案各为 $1/9$。均值仍是 $2/9$，方差降到 $2/81\approx0.025$。另外两个坐标的方差仍为 $2/81$，所以总方差 $\mathbb E\lVert\hat g-g\rVert^2$ 减半，从 $12/81$ 降到 $6/81$。
```check
without = [Rational(2,3), 0, 0]
with_b = [(1 - Rational(1,3))*Rational(2,3), (0 - Rational(1,3))*(0 - Rational(1,3)), (0 - Rational(1,3))*(0 - Rational(1,3))]
same(with_b, [Rational(4,9), Rational(1,9), Rational(1,9)])
for v in (without, with_b):
    same(sum(v)/3, Rational(2,9))
same(sum(w**2 for w in without)/3 - Rational(2,9)**2, Rational(8,81))
same(sum(w**2 for w in with_b)/3 - Rational(2,9)**2, Rational(2,81))
for v in ([-Rational(1,3), 0, 0], [-Rational(2,9), -Rational(2,9), Rational(1,9)]):
    same(sum(v)/3, -Rational(1,9))
    same(sum(w**2 for w in v)/3 - Rational(1,81), Rational(2,81))
same(Rational(8,81) + 2*Rational(2,81), Rational(12,81))
same(3*Rational(2,81), Rational(6,81))
```
:::

## 组内优势 {#groups}

在这里采用的 GRPO 版本中，我们对同一个提示独立采样 $G\ge2$ 个答案，给出奖励 $r_1,\dots,r_G$。当样本标准差 $s_r$ 为正时，按下式做组内标准化。
$$
A_i=\frac{r_i-\bar r}{s_r},
$$
这里 $\bar r$ 为组均值，$s_r^2=\sum_i(r_i-\bar r)^2/(G-1)$ 为样本方差。用组均值估计该提示的期望奖励无需价值模型。当 $s_r=0$ 时，约定所有任务优势为零。这样，每一组都满足 $\sum_i A_i=0$。只有组内奖励有差别时，才会产生任务梯度信号。

计算组均值时也计入了答案 $i$ 的奖励。不过，$r_i-\bar r=\tfrac{G-1}{G}(r_i-\bar r_{-i})$，其中 $\bar r_{-i}$ 是其余答案的平均奖励，提示固定时与答案 $i$ 独立。在标准化之前，这样的中心化只会将 REINFORCE 的期望梯度乘以 $(G-1)/G$。再除以 $s_r$ 还可能改变梯度的方向。离散程度越小，所乘的系数越大，但每个奖励不全相同的组都满足 $\sum_i A_i^2=G-1$。

::: example 四个答案，两个正确
奖励 $(1,0,0,1)$ 的均值为 $0.5$，样本标准差为 $\sqrt{1/3}\approx0.577$，所以优势约为 $\pm0.866$。奖励 $(1,1,1,1)$ 的 $s_r=0$，每个 $r_i-\bar r$ 都为零；实现中会让这样的组优势为零，而不是除以零。
```check
r = [1, 0, 0, 1]
mean_r = Rational(sum(r), 4)
var_r = sum((ri - mean_r)**2 for ri in r)/3
same(var_r, Rational(1,3))
rounds(sqrt(var_r), "0.577")
rounds((1 - mean_r)/sqrt(var_r), "0.866")
same(sum((ri - mean_r)/sqrt(var_r) for ri in r), 0)
```
:::

::: compute 用采样做 REINFORCE
从一万个采样答案估计梯度的第一个坐标，比较不用基线和使用基线两种情况。两个均值都接近 $2/9\approx0.222$；方差分别接近 $8/81$ 和 $2/81$。
```python
import random

random.seed(2)
pi = [1 / 3, 1 / 3, 1 / 3]
R = [1.0, 0.0, 0.0]
baseline = sum(p * r for p, r in zip(pi, R))

def first_coordinate(a, b):
    indicator = 1.0 if a == 0 else 0.0
    return (R[a] - b) * (indicator - pi[0])

for b in (0.0, baseline):
    values = [first_coordinate(random.choices(range(3), pi)[0], b) for _ in range(10_000)]
    mean = sum(values) / len(values)
    var = sum((v - mean) ** 2 for v in values) / (len(values) - 1)
    print(f"baseline {b:.3f}: mean {mean:.4f}, variance {var:.4f}")
```
```output
baseline 0.000: mean 0.2233, variance 0.0990
baseline 0.333: mean 0.2221, variance 0.0247
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 9](../ai/module_09_ZH.html#s6) 在介绍 PPO 之前，于“采样策略的梯度”中推导了同一个梯度。[其中关于 GRPO 的一节](../ai/module_09_ZH.html#s9)在“组基线及其限制”和“哪些组提供学习信号，归一化改变什么”中分析组基线，[实验 5](../ai/module_09_ZH.html#lab5) 实现了组内相对更新。本系列的[模块 13](module_13_ZH.html) 讨论如何使用旧策略采集的样本。

[强化学习系列](../rl/index_ZH.html)在[模块 9](../rl/module_09_ZH.html#theorem) 中把这个梯度从单个答案推广到整条轨迹，并加入后续回报、训练得到的价值估计器（critic）和广义优势估计（GAE）。

## 练习 {#exercises}

:::: exercise 一个对数概率的梯度 {#ex-12-1} ★
logit 为 $\theta=(\ln2,0,0)$。求 $\pi_\theta$ 以及第二个答案对数概率的梯度 $\nabla_\theta\ln\pi_\theta(2)$。
::: solution
权重为 $(2,1,1)$，所以 $\pi=(1/2,1/4,1/4)$，$\nabla_\theta\ln\pi_\theta(2)=e_2-\pi=(-1/2,3/4,-1/4)$。
```check
t1, t2, t3 = symbols('t1 t2 t3')
logp2 = t2 - log(exp(t1) + exp(t2) + exp(t3))
point = {t1: log(2), t2: 0, t3: 0}
same([diff(logp2, v).subs(point) for v in (t1, t2, t3)], [-Rational(1,2), Rational(3,4), -Rational(1,4)])
```
:::
::::

:::: exercise 让一个坐标方差归零的基线 {#ex-12-2} ★★
对 $\pi=(1/2,1/4,1/4)$ 和 $R=(1,0,0)$，分别在不用基线和取 $b=\mathbb E[R]$ 时，计算单样本估计第一个坐标的均值和方差。
::: solution
精确的第一个坐标为 $\pi_1R_1(1-\pi_1)=1/4$。不用基线时，估计以概率 $1/2$ 取 $1/2$，否则取 $0$：方差为 $1/8-1/16=1/16$。取 $b=1/2$ 时每个答案都给出 $1/4$：答案 1 给出 $(1-\tfrac12)\cdot\tfrac12$，其他答案给出 $(0-\tfrac12)(0-\tfrac12)$。这个坐标的方差降到零。这需要 $\pi_1=1/2$，此时 $(1-\pi_1)^2=\pi_1^2$。另外两个坐标的方差从 $1/64$ 升到 $1/32$，所以总方差只从 $3/32$ 降到 $1/16$。
```check
same(Rational(1,2)*Rational(1,2), Rational(1,4))
same(Rational(1,2)*Rational(1,2)**2 - Rational(1,4)**2, Rational(1,16))
same([(1 - Rational(1,2))*Rational(1,2), (0 - Rational(1,2))*(0 - Rational(1,2))], [Rational(1,4), Rational(1,4)])
prob = [Rational(1,2), Rational(1,4), Rational(1,4)]
def variance(v):
    return sum(p_*v_**2 for p_, v_ in zip(prob, v)) - sum(p_*v_ for p_, v_ in zip(prob, v))**2
same(variance([-Rational(1,4), 0, 0]), Rational(1,64))
same(variance([(1 - Rational(1,2))*(-Rational(1,4)), (0 - Rational(1,2))*Rational(3,4), (0 - Rational(1,2))*(-Rational(1,4))]), Rational(1,32))
same(Rational(1,16) + 2*Rational(1,64), Rational(3,32))
same(2*Rational(1,32), Rational(1,16))
```
:::
::::

:::: exercise 八个答案中一个成功 {#ex-12-3} ★★★
一组八个答案的奖励为 $(1,0,0,0,0,0,0,0)$。计算标准化后的优势，验证它们之和为零，并验证 $r_1-\bar r=\tfrac{G-1}{G}(r_1-\bar r_{-1})$，其中 $\bar r_{-1}$ 是其余七个奖励的均值。
::: solution
均值为 $0.125$，样本方差为 $(0.875^2+7\times0.125^2)/7=0.125$，所以 $s_r\approx0.354$。成功答案的优势为 $0.875/\sqrt{0.125}\approx2.475$，每个失败答案为 $-0.125/\sqrt{0.125}\approx-0.354$；总和为 $(0.875-7\times0.125)/s_r=0$。由 $\bar r_{-1}=0$，$\tfrac78(1-0)=0.875=r_1-\bar r$。
```check
r = [1] + [0]*7
mean_r = Rational(1,8)
var_r = sum((ri - mean_r)**2 for ri in r)/7
same(var_r, Rational(1,8))
rounds((1 - mean_r)/sqrt(var_r), "2.475")
rounds((0 - mean_r)/sqrt(var_r), "-0.354")
same(sum((ri - mean_r)/sqrt(var_r) for ri in r), 0)
same(Rational(7,8)*(1 - 0), 1 - mean_r)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么 REINFORCE 能从不可微的检查器中学习？
- [x] 它对采样答案的对数概率求导，而不是对奖励求导
- [ ] 它用一个光滑的近似代替检查器
- [ ] 它穿过采样步骤做反向传播
> 奖励只对 $\nabla_\theta\ln\pi_\theta(y)$ 加权。

? 哪种基线可能使梯度有偏？
- [ ] 该提示的期望奖励
- [ ] 一个常数
- [x] 依赖于所采样答案本身的基线
> 若基线与答案独立，则 $\mathbb E[b\,\nabla\ln\pi]=0$。若取 $b=R(y)$，即使 $\nabla J\ne0$，整个梯度估计也会变成零。

? 一组八个答案全部失败且得分相同。它们的任务优势贡献了什么？
- [x] 什么也没有：每个优势都为零
- [ ] 把八个答案都往下推
- [ ] 把策略推向参考模型
> 优势把答案与它所在的组相比；奖励全都相同，就没有可比之处。
```
