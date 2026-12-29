---
title: 得分与信息下界
part: 2
minutes: 110
needs: 模块 1–4、积分号下求导、协方差与矩阵求逆
lead: 速率估计的精度受什么限制？从协方差不等式导出信息下界，并用它分配观测与校准次数。
goals:
  - 在明确的正则条件下导出得分恒等式
  - 证明克拉美–拉奥下界并分析取等条件
  - 量化估计干扰参数的代价并辨认支集移动造成的失效
---

## 在真实参数处似然有多陡？ {#score}

设同一参数 $\theta$ 产生许多组独立数据。在固定候选值处，对数似然的斜率随数据集变化。在产生数据的参数处，正则模型中斜率的平均值应不偏向某个方向。其波动反映了观测对参数微小改变的敏感程度。

暂以 $X$ 表示**整个样本**。令 $\theta$ 在开区间中变化，密度 $f_\theta$ 相对于固定测度 $\mu$ 在共同支集上为正。假设除同一个零测集外，这些密度在支集上关于参数二次可微。还假设在每个参数附近，密度前两阶导数有可积控制函数，使[支配收敛](../measure-theory/module_06_ZH.html#dct)允许在积分号下求导。定义**得分**与**费舍尔信息量**为

$$
S_\theta(X)=\partial_\theta\log f_\theta(X),\qquad I(\theta)=E_\theta[S_\theta^2].
$$

假设 $0<I(\theta)<\infty$。将 $f'_\theta=f_\theta S_\theta$ 积分得到 $E_\theta[S_\theta]=0$，因为密度积分恒为一。再求一次导数可得

$$
f''_\theta=f_\theta\left(S_\theta^2+\partial_\theta^2\log f_\theta\right),\qquad I(\theta)=-E_\theta[\partial_\theta^2\log f_\theta].
$$

因此信息量既是得分的方差，也是向下弯曲程度的期望。**观测信息量** $-\partial_\theta^2\log f_\theta(x)$ 取决于具体数据，可能与该期望不同。观测独立时，对数似然与得分相加。由独立性和零均值，不同得分的乘积期望为零。因此信息量相加，$n$ 个独立同分布观测给出 $nI_1(\theta)$，其中下标一表示单次观测。

## 斜率对估计量有什么约束？ {#bound}

设估计量 $D$ 的方差有限，均值函数为 $m(\theta)=E_\theta[D]$。另假设 $\lvert D f'_\theta\rvert$ 有局部可积控制函数。由于 $D$ 不依赖未知参数，

$$
m'(\theta)=\int D f'_\theta\,d\mu=E_\theta[D S_\theta]=\operatorname{Cov}_\theta(D,S_\theta).
$$

::: theorem 克拉美–拉奥不等式
在上述假设下，由柯西–施瓦茨不等式可得

$$
\operatorname{Var}_\theta(D)\ge\frac{m'(\theta)^2}{I(\theta)}.
$$

在某参数处取等当且仅当该处几乎必然有 $D-m(\theta)=m'(\theta)S_\theta/I(\theta)$。从中心化的估计量减去得分的这个倍数，计算余项的方差。它恰好是两边之差。
:::

若规则对 $g(\theta)$ 无偏，分子就是 $g'(\theta)^2$。若偏差 $b=m-g$ 可微，分子为 $(g'+b')^2$，平方误差风险还包含 $b^2$。常数估计量的方差为零，均值的导数也为零。由此可见，不存在适用于所有估计量的严格为正的方差下界。

::: example 一个目标取到下界，另一个没有取到
对 $n$ 个均值为 $\lambda>0$ 的独立泊松计数，令 $T$ 为总数。得分为 $T/\lambda-n$，信息量为 $n/\lambda$，因为 $\operatorname{Var}(T)=n\lambda$。样本均值方差为 $\lambda/n$，达到 $\lambda$ 的下界。它的中心化值恰好等于得分除以信息量。

对 $g(\lambda)=e^{-\lambda}$，无偏估计的下界为 $\lambda e^{-2\lambda}/n$。当 $n\ge2$ 时，[UMVU 规则](module_04_ZH.html#quiet)的方差为 $e^{-2\lambda}(e^{\lambda/n}-1)$，由指数不等式知它严格大于下界。它与计数之间是非线性关系，而取等要求它是计数的仿射函数。最优无偏规则仍可能无法达到下界。
```check
lam_,nn_=symbols('lam_ nn_',positive=True)
logl_=t*log(lam_)-nn_*lam_
same(diff(logl_,lam_),t/lam_-nn_)
same(-diff(logl_,lam_,2).subs(t,nn_*lam_),nn_/lam_)
same(diff(logl_,lam_)/(nn_/lam_),t/nn_-lam_)
same(diff(exp(-lam_),lam_)**2/(nn_/lam_),lam_*exp(-2*lam_)/nn_)
```
:::

## 干扰参数会改变下界 {#vector}

对欧氏空间开子集中的向量参数，将得分写成列向量 $S=\nabla\log f$，并定义信息矩阵 $I=E[SS^\top]$。逐分量假设相同的求导条件，并设 $I$ 正定。若标量规则的均值为 $m$，与得分的协方差向量就是 $\nabla m$。从中心化估计量减去 $a^\top S$，剩余方差为

$$
\operatorname{Var}(D)-2a^\top\nabla m+a^\top I a.
$$

令 $a=I^{-1}\nabla m$。由非负性得到 $\operatorname{Var}(D)\ge\nabla m^\top I^{-1}\nabla m$。无偏估计第一个坐标时，需要的是**逆矩阵**的第一个对角元素。直接对 $I$ 的第一个对角元素取倒数，相当于把其他参数当作已知。

## 应安排多少次校准脉冲？ {#design}

回到[探测器](module_01_ZH.html#calibration)。观测 $n$ 个独立小时计数的总和 $K\sim\operatorname{Poisson}(n\lambda p)$，再独立地记录校准脉冲的成功数 $C\sim\operatorname{Binomial}(m,p)$。参数为 $(\lambda,p)$，满足 $\lambda>0$ 和 $0<p<1$。这里 $m$ 表示校准次数。对数似然求导得到

$$
S=\begin{pmatrix}(K-n\lambda p)/\lambda\\(K-n\lambda p)/p+(C-mp)/(p(1-p))\end{pmatrix},\qquad I=\begin{pmatrix}np/\lambda&n\\n&n\lambda/p+m/(p(1-p))\end{pmatrix}.
$$

仅有计数时矩阵奇异。当两种样本量都为正时，加入校准使行列式变为 $nm/(\lambda(1-p))>0$。求逆得到

$$
[I^{-1}]_{11}=\frac{\lambda}{np}+\frac{\lambda^2(1-p)}{mp}.
$$

第一项是探测概率已知时的下界。第二项是校准的代价。若校准次数固定，观测时间再长也消不掉第二项。

这里有一个重要限制。对固定有限 $m$，不存在可积的估计量能在整个模型上无偏估计 $\lambda$。固定 $r=\lambda p$，则 $K$ 的分布不变。任何规则先对计数取平均，剩下有限校准计数的函数，其期望是 $p$ 的多项式。它不可能在整个区间上等于 $r/p$。

仍可在指定设计点 $(\lambda_0,p_0)$ 考虑**局部无偏性**。要求该处均值为 $\lambda_0$，均值梯度为 $(1,0)^\top$。这些条件足以给出该处的下界。取 $e_1=(1,0)^\top$，并在固定设计点计算得分与信息矩阵，则规则 $\lambda_0+e_1^\top I_0^{-1}S_0$ 可以满足条件。它在该处与得分的协方差向量为 $e_1$，方差恰好是下界。离开设计点后的表现需另行研究。

::: compute 分配固定预算
设一小时运行和一次校准各消耗一个预算单位。在拟定速率和探测概率处，下界为 $A/n+B/m$。在 $n+m=N$ 下对正实数分配求导，得最优比例 $m/n=\sqrt{B/A}$。检查相邻整数并考察结果对拟定速率的敏感性。
```python
from math import sqrt

budget, p = 100, 0.75
for rate in (2, 8, 18):
    a, b = rate/p, rate**2*(1-p)/p
    ideal = budget/(1+sqrt(b/a))
    def bound(n):
        return a/n+b/(budget-n)
    best = min(range(1, budget), key=bound)
    print(f"{rate:2} {ideal:.2f} {best} {budget-best} {bound(best):.5f}")
```
```output
 2 58.58 59 41 0.07772
 8 41.42 41 59 0.62174
18 32.04 32 68 2.33824
```
速率之后各列依次为连续最优观测时间、所选整数小时、校准次数及所得方差下界。速率越大，探测概率上的小误差代价就越高。
:::

## 端点移动时哪里失效？ {#support}

::: example 低于一个错误下界的估计量
设 $X$ 在 $(0,\theta]$ 上均匀分布，内部对数密度的导数 $-1/\theta$ 均值非零。直接平方得到 $1/\theta^2$，似乎无偏估计 $\theta$ 的方差至少为 $\theta^2$。然而 $2X$ 无偏，方差仅为 $\theta^2/3$。共同支集条件失效了。对 $\int_0^\theta (1/\theta)\,dx$ 求导时，上限给出一项 $1/\theta$，恰好抵消导数的积分 $-1/\theta$。漏掉这一项就破坏了得分恒等式。
```check
tt_=symbols('tt_',positive=True)
same(integrate(2*x/tt_,(x,0,tt_)),tt_)
same(integrate((2*x-tt_)**2/tt_,(x,0,tt_)),tt_**2/3)
same(integrate(diff(1/tt_,tt_),(x,0,tt_))+1/tt_,0)
```
:::

## 练习 {#exercises}

:::: exercise 自然参数的信息量 {#ex-5-1} ★
对模块 3 标量指数族的一个观测，求 $\eta$ 的得分和信息量。应用于 $\eta=\log\lambda$ 的泊松计数。
::: solution
得分为 $T-A'(\eta)$，信息量为 $A''(\eta)$。对计数，得分为 $X-e^\eta$，信息量为 $e^\eta=\lambda$。速率参数的信息量为 $1/\lambda$，因为换坐标会将得分乘以 $d\eta/d\lambda=1/\lambda$。
```check
same(diff(t*x-exp(t),t),x-exp(t))
same(exp(log(lam_))*diff(log(lam_),lam_)**2,1/lam_)
```
:::
::::

:::: exercise 求探测器矩阵的逆 {#ex-5-2} ★★
求行列式和逆矩阵首个对角元素，并在 $n=m=50,\lambda=8,p=3/4$ 处计算后者。
::: solution
行列式中的 $n^2$ 抵消，留下 $nm/(\lambda(1-p))$。将右下角元素除以该行列式得到 $\lambda/(np)+\lambda^2(1-p)/(mp)$。两项给出 $16/75+32/75=16/25$。
```check
mm_,pp_=symbols('mm_ pp_',positive=True)
info_=Matrix([[nn_*pp_/lam_,nn_],[nn_,nn_*lam_/pp_+mm_/(pp_*(1-pp_))]])
same(info_.det(),nn_*mm_/(lam_*(1-pp_)))
same(info_.inv()[0,0],lam_/(nn_*pp_)+lam_**2*(1-pp_)/(mm_*pp_))
same(info_.inv()[0,0].subs({nn_:50,mm_:50,lam_:8,pp_:Rational(3,4)}),Rational(16,25))
```
:::
::::

:::: exercise 有偏估计量也可达到相应下界 {#ex-5-3} ★★★
对 $n$ 个成功概率为 $0<p<1$ 的独立伯努利观测，记总数为 $K$。固定 $a>0$，考察 $D_a=(K+a)/(n+2a)$。它能达到由实际均值给出的下界吗？
::: solution
这里 $I=n/[p(1-p)]$，均值导数为 $n/(n+2a)$。下界 $np(1-p)/(n+2a)^2$ 恰为该规则的方差。偏差 $a(1-2p)/(n+2a)$ 仍会影响风险。
```check
aa_=symbols('aa_',positive=True)
mean_=(nn_*pp_+aa_)/(nn_+2*aa_)
same(diff(mean_,pp_)**2/(nn_/(pp_*(1-pp_))),nn_*pp_*(1-pp_)/(nn_+2*aa_)**2)
same(mean_-pp_,aa_*(1-2*pp_)/(nn_+2*aa_))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么独立得分项的信息量能相加？
- [x] 交叉乘积期望为零
- [ ] 它们总是同号
- [ ] 观测曲率恒定
> 在正则条件下每个得分均值为零，且各项独立。

? 有偏估计量的标量方差下界用什么？
- [ ] 仅目标的平方
- [ ] 仅偏差的平方
- [x] 实际均值导数的平方除以信息量
> 与得分的协方差给出均值的导数。

? 为什么均匀分布端点的例子不能沿用一般证明？
- [ ] 方差无穷
- [x] 对移动边界求导会产生一项
- [ ] 密度在内部不可导
> 把支集视为固定会遗漏端点处的质量变化。
```
