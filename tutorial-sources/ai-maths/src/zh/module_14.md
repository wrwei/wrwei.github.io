---
title: 偏好与靠近参考模型的最优策略
part: 6
minutes: 80
needs: 模块2、3和13，以及逻辑斯谛函数
lead: 把成对的偏好变成奖励，再找出不偏离参考模型太远的最优策略。
goals:
  - 拟合 Bradley–Terry 模型 $P(y_w\succ y_l)=\sigma(r_w-r_l)$，并说明它能识别什么、不能识别什么
  - 在有限个答案上求解 $\max_\pi\ \mathbb E_\pi[r]-\beta D_{\rm KL}(\pi\|\pi_{\rm ref})$
  - 推导一个偏好对的 DPO 损失，以及它的梯度把每个答案往哪个方向移动
---

## 从选择到奖励 {#bradley-terry}

比较同一个提示的两个答案，比在绝对尺度上给一个答案打分更可靠。**Bradley–Terry 模型**给每个答案一个奖励 $r$，并把 $y_w$ 被偏好于 $y_l$ 的概率设为奖励差的逻辑斯谛函数：
$$
P(y_w\succ y_l)=\sigma(r_w-r_l),\qquad \sigma(z)=\frac1{1+e^{-z}}.
$$
奖励模型通过最大化观测到的选择的对数似然 $\sum\ln\sigma(r_w-r_l)$ 来拟合：这是对奖励差做逻辑斯谛回归。式中只出现差值，所以给一个提示的每个奖励加上同一个常数不会改变任何东西，奖励只能识别到相差这样一个平移。它也只是一个模型。任何单一分数都无法让 $a$ 胜过 $b$、$b$ 胜过 $c$、$c$ 又胜过 $a$，而且每一对的胜率都超过一半。

::: example 相差为一
若 $r_a-r_b=1$，答案 $a$ 被偏好的概率为 $\sigma(1)\approx0.731$。相差 $\ln3\approx1.099$ 时恰好为 $3/4$：偏好 $a$ 的赔率为 $e^{r_a-r_b}$。
```check
rounds(1/(1 + exp(-1)), "0.731")
same(1/(1 + exp(-log(3))), Rational(3,4))
rounds(log(3), "1.099")
```
:::

## 靠近参考模型的最优策略 {#optimum}

只最大化学到的奖励，会把策略推向奖励模型的错误。因此后训练最大化奖励减去到参考策略 $\pi_{\rm ref}$（通常是监督微调后的模型）的 KL 惩罚：
$$
J(\pi)=\sum_y\pi(y)\,r(y)-\beta\sum_y\pi(y)\ln\frac{\pi(y)}{\pi_{\rm ref}(y)}.
$$
对一个提示、有限个答案和 $\beta>0$，最优策略有闭式解。定义
$$
Z=\sum_y\pi_{\rm ref}(y)\,e^{r(y)/\beta},\qquad \pi^*(y)=\frac{\pi_{\rm ref}(y)\,e^{r(y)/\beta}}{Z}.
$$
$Z$ 通过 $\pi_{\rm ref}$ 和 $r$ 依赖于提示。把 $\ln\pi_{\rm ref}=\ln\pi^*-r/\beta+\ln Z$ 代入 $J$，得到
$$
J(\pi)=\sum_y\pi r-\beta\sum_y\pi\ln\pi+\beta\sum_y\pi\Big(\ln\pi^*-\frac r\beta+\ln Z\Big)=\beta\ln Z-\beta D_{\rm KL}(\pi\|\pi^*).
$$
散度从不为负，并且只在 $\pi^*$ 处为零，所以 $\pi^*$ 是最大值点，$J(\pi^*)=\beta\ln Z$。最优策略用 $e^{r/\beta}$ 对参考策略重新加权。$\beta$ 大时它靠近 $\pi_{\rm ref}$，$\beta$ 小时它集中在奖励最高的答案上，而参考模型从不产生的答案概率保持为零。

::: example 三个答案
对 $\pi_{\rm ref}=(0.5,0.3,0.2)$、奖励 $r=(1,0,0)$ 和 $\beta=1$，权重为 $(0.5e,0.3,0.2)$，$Z\approx1.859$，$\pi^*\approx(0.731,0.161,0.108)$。它的目标值 $\ln Z\approx0.620$ 高于参考策略自身的 $0.5$。
```check
ref = [Rational(1,2), Rational(3,10), Rational(1,5)]
w = [Rational(1,2)*E, Rational(3,10), Rational(1,5)]
Z = sum(w)
rounds(Z, "1.859")
pstar = [v/Z for v in w]
rounds(pstar[0], "0.731")
rounds(pstar[1], "0.161")
rounds(pstar[2], "0.108")
J = pstar[0] - sum(p*log(p/q) for p, q in zip(pstar, ref))
same(J, log(Z))
rounds(log(Z), "0.620")
```
:::

## 藏在策略中的奖励 {#dpo}

对最优策略取对数并移项，得到使一个策略成为最优的奖励：
$$
r(y)=\beta\ln\frac{\pi^*(y)}{\pi_{\rm ref}(y)}+\beta\ln Z.
$$
在同一提示的两个答案之差中，$\beta\ln Z$ 被消去。把它代入 Bradley–Terry 模型，并用正在训练的策略代替未知的最优策略，就得到一个作用于偏好对的损失，它既不需要奖励模型，也不需要采样：
$$
u_\theta=\beta\left[\ln\frac{\pi_\theta(y_w)}{\pi_{\rm ref}(y_w)}-\ln\frac{\pi_\theta(y_l)}{\pi_{\rm ref}(y_l)}\right],\qquad \mathcal L_{\rm DPO}=-\ln\sigma(u_\theta).
$$
这就是**直接偏好优化**（DPO）。由于 $\tfrac{d}{du}\big(-\ln\sigma(u)\big)=-\sigma(-u)$，梯度为
$$
\nabla_\theta\mathcal L_{\rm DPO}=-\beta\,\sigma(-u_\theta)\big[\nabla_\theta\ln\pi_\theta(y_w)-\nabla_\theta\ln\pi_\theta(y_l)\big].
$$
梯度下降的一步会提高被选答案相对于被拒答案的对数概率；当隐式奖励 $\beta\ln(\pi_\theta/\pi_{\rm ref})$ 把这一对排反（$u_\theta<0$）时，作用最强。

::: example 一个偏好对
取 $\beta=0.1$，设被选答案的 $\ln(\pi_\theta/\pi_{\rm ref})$ 为 $0.5$，被拒答案为 $-0.5$。则 $u_\theta=0.1$，$\sigma(0.1)\approx0.525$，损失约为 $0.644$。训练开始时 $\pi_\theta=\pi_{\rm ref}$，所以 $u_\theta=0$，损失为 $\ln2\approx0.693$。
```check
u_ = Rational(1,10)*(Rational(1,2) - (-Rational(1,2)))
same(u_, Rational(1,10))
rounds(1/(1 + exp(-u_)), "0.525")
rounds(-log(1/(1 + exp(-u_))), "0.644")
rounds(log(2), "0.693")
v_ = symbols('v_')
same(diff(-log(1/(1 + exp(-v_))), v_), -1/(1 + exp(v_)))
```
:::

::: compute 最优策略与损失
对三个 $\beta$ 计算 $\pi^*$ 和 $J(\pi^*)=\beta\ln Z$，然后计算上面那个偏好对的 DPO 损失。
```python
from math import exp, log

def optimum(p_ref, r, beta):
    w = [p * exp(ri / beta) for p, ri in zip(p_ref, r)]
    z = sum(w)
    return [v / z for v in w], beta * log(z)

p_ref, r = (0.5, 0.3, 0.2), (1.0, 0.0, 0.0)
for beta in (0.25, 1.0, 4.0):
    p, value = optimum(p_ref, r, beta)
    print(f"beta={beta}: pi* = {[round(v, 3) for v in p]}, J = {value:.3f}")

def dpo_loss(chosen_log_ratio, rejected_log_ratio, beta):
    u = beta * (chosen_log_ratio - rejected_log_ratio)
    return log(1 + exp(-u))

print(f"DPO loss {dpo_loss(0.5, -0.5, 0.1):.4f}")
```
```output
beta=0.25: pi* = [0.982, 0.011, 0.007], J = 0.831
beta=1.0: pi* = [0.731, 0.161, 0.108], J = 0.620
beta=4.0: pi* = [0.562, 0.263, 0.175], J = 0.531
DPO loss 0.6444
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 9](../ai/module_09_ZH.html#s5) 在“从带噪选择到标量奖励”中用 Bradley–Terry 模型拟合奖励模型。[其中关于 DPO 的一节](../ai/module_09_ZH.html#s7)解正则化目标、将最优策略代入偏好概率，并在“Beta、数据与停止”中讨论 $\beta$。[实验 4](../ai/module_09_ZH.html#lab4) 先用闭式解检验 DPO，再测量两个答案的概率如何同时下降。

[强化学习系列的模块 12](../rl/module_12_ZH.html#map) 把奖励模型和 DPO 放到后训练的强化学习方法中加以对照。

## 练习 {#exercises}

:::: exercise 由计数得到偏好 {#ex-14-1} ★
在 40 次比较中，答案 $a$ 胜过答案 $b$ 30 次。求奖励差 $r_a-r_b$ 的最大似然估计。
::: solution
与[模块 2](module_02_ZH.html#likelihood) 中伯努利概率的情形一样，拟合得到的 $\sigma(r_a-r_b)$ 为 $30/40=3/4$。所以 $r_a-r_b=\ln\big(\tfrac{3/4}{1/4}\big)=\ln3\approx1.099$。
```check
same(log(Rational(3,4)/(1 - Rational(3,4))), log(3))
d = symbols('d')
loglik = 30*log(1/(1 + exp(-d))) + 10*log(1 - 1/(1 + exp(-d)))
same(diff(loglik, d).subs(d, log(3)), 0)
```
:::
::::

:::: exercise 更小的 $\beta$ {#ex-14-2} ★★
取 $\beta=0.5$，重做例 14.2。
::: solution
权重为 $(0.5e^2,0.3,0.2)$，$Z\approx4.195$，$\pi^*\approx(0.881,0.072,0.048)$。惩罚越小，最优策略离参考策略越远。
```check
w = [Rational(1,2)*exp(2), Rational(3,10), Rational(1,5)]
Z = sum(w)
rounds(Z, "4.195")
rounds(w[0]/Z, "0.881")
rounds(w[1]/Z, "0.072")
rounds(w[2]/Z, "0.048")
```
:::
::::

:::: exercise 两个概率都下降 {#ex-14-3} ★★★
从 $\pi_\theta=\pi_{\rm ref}$、$\beta=0.1$ 出发，一次更新使 $\ln\pi_\theta(y_w)$ 下降 $0.1$，$\ln\pi_\theta(y_l)$ 下降 $0.5$。DPO 损失下降了吗？概率去了哪里？
::: solution
间隔变为 $u_\theta=0.1\,(-0.1+0.5)=0.04$，所以损失从 $\ln2\approx0.693$ 降到 $\ln(1+e^{-0.04})\approx0.673$。两个答案的可能性都降低了，分别乘以 $e^{-0.1}\approx0.905$ 和 $e^{-0.5}\approx0.607$。损失只约束两者之差；概率转移到了其他答案上。
```check
u_ = Rational(1,10)*(-Rational(1,10) - (-Rational(1,2)))
same(u_, Rational(1,25))
rounds(log(1 + exp(-u_)), "0.673")
holds(log(1 + exp(-u_)) < log(2))
rounds(exp(-Rational(1,10)), "0.905")
rounds(exp(-Rational(1,2)), "0.607")
```
:::
::::

## 自测 {#quiz}

```quiz
? 仅凭偏好，Bradley–Terry 模型能识别什么？
- [ ] 每个答案的绝对奖励
- [x] 同一提示下不同答案之间的奖励差
- [ ] 每个答案的概率
> 给每个奖励加上同一个常数，每个 $\sigma(r_w-r_l)$ 都不变。

? 在 $\pi^*\propto\pi_{\rm ref}\,e^{r/\beta}$ 中，$\beta$ 增大时会怎样？
- [x] $\pi^*$ 趋近于 $\pi_{\rm ref}$
- [ ] $\pi^*$ 把全部概率放在最好的答案上
- [ ] $\pi^*$ 变成均匀分布
> 对每个答案，因子 $e^{r/\beta}$ 都趋于一。

? DPO 为什么不需要归一化常数 $Z$？
- [ ] 它总是等于一
- [x] 它在同一提示的两个答案之差中被消去
- [ ] 奖励模型会计算它
> $r(y_w)-r(y_l)$ 中 $\beta\ln Z$ 出现两次，符号相反。
```
