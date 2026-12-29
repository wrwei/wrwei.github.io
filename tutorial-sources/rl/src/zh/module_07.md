---
title: 价值函数近似
part: 3
minutes: 85
needs: 模块 5；梯度下降
lead: 用一个参数化函数代替价值表，并看清自举在什么时候会让学习出错。
goals:
  - 以线性特征应用半梯度 TD(0)
  - 解释为什么 TD 的平均更新方向未必是梯度，并找出它的不动点
  - 推演一个异策略 TD 发散的两状态例子，并说出致命三要素
---

## 线性特征 {#linear}

表格要为每个状态保存一项，而大多数问题的状态多得根本存不下：棋盘局面、图像、传感器读数。**函数近似**（function approximation）用一个函数 $\hat v(s,w)$ 代替表格，其中权重向量 $w$ 的长度远小于状态的个数。这样，学习一个权重会同时改变许多状态的估计，正是这一点让智能体能够泛化到从未见过的状态。

最简单的选择是线性函数：用一个**特征向量**（feature vector）$x(s)$ 描述每个状态，并令 $\hat v(s,w)=w^{\mathsf T}x(s)$。在**状态聚合**（state aggregation）中，状态被分成若干组，$x(s)$ 是 $s$ 所在组的指示向量，所以每个权重就是一组状态共享的价值。

为了拟合目标 $y$，先固定 $y$，对 $\tfrac12(y-\hat v(s_t,w))^2$ 做一步梯度下降，见 [AI 与大语言模型的数学基础，模块 5](../ai-maths/module_05_ZH.html#gradient)。**梯度蒙特卡洛**（gradient Monte Carlo）用采样回报作目标，得到 $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$。**半梯度 TD(0)**（semi-gradient TD(0)）使用 TD 目标。
$$
w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w),\qquad\delta_t=r_{t+1}+\gamma\hat v(s_{t+1},w)-\hat v(s_t,w),
$$
对线性特征，$\nabla\hat v(s,w)=x(s)$。

之所以称为半梯度，是因为目标 $r_{t+1}+\gamma\hat v(s_{t+1},w)$ 也可能依赖于 $w$，而更新忽略了这种依赖。若下一状态是终止状态，后续价值取零。

::: example 平均更新方向能否写成梯度？
考虑从状态 1 走到状态 2 再终止的一条链，奖励均为零，两个状态的价值分别为 $w_1,w_2$，取 $\gamma=0.9$。给两个转移各一半权重。在固定权重下，TD 的平均更新方向为 $F=((0.9w_2-w_1)/2,-w_2/2)$。两个交叉偏导数分别为 $\partial F_1/\partial w_2=0.45$ 和 $\partial F_2/\partial w_1=0$。若这个方向是某个损失函数的梯度，两个混合偏导数就应相等。这里不存在这样的损失函数。
```check
w1,w2 = symbols('w1 w2')
f1,f2 = (Rational(9,10)*w2-w1)/2, -w2/2
same(f1.diff(w2),Rational(45,100))
same(f2.diff(w1),0)
```
:::

对固定策略，梯度蒙特卡洛方法要找的是 $v_\pi$ 的最小二乘拟合，各状态按访问频率加权。半梯度 TD 寻找的是**TD 不动点**（TD fixed point），即满足 $\mathbb E[\delta_t\,x(s_t)]=0$ 的点。两者可以重合，例如线性特征能精确表示 $v_\pi$ 时。

[Tsitsiklis 和 Van Roy 的线性 TD 收敛定理](https://www.mit.edu/~jnt/Papers/J063-97-bvr-td.pdf) 适用于这样一类问题。按被评估的策略采样，得到有限、不可约、非周期的马尔可夫链。假设奖励有界，特征矩阵各列线性无关，且 $0\le\gamma<1$。所有权重共用一个预先确定、单调不增的正步长序列，并满足[两个求和条件](module_06_ZH.html#updates)。此时 TD(0) 收敛到不动点。按平稳分布加权，该点的价值均方误差至多是使用这些特征所能达到的最小值的 $1/(1-\gamma)$ 倍。这个界不能用来比较学习速度。

为什么要按平稳分布加权？用 $\|f\|^2$ 表示 $f(s)^2$ 在平稳分布下的均值，$\Pi$ 表示在此范数下往特征空间做最小二乘投影，$T$ 表示该策略的贝尔曼更新。在 TD 不动点 $u$ 处，平均更新为零等价于 $u=\Pi Tu$。投影不增大距离。对后继状态取平均也不会增大这个范数，因为均值的平方不超过平方的均值，且当前状态和下一状态的分布相同。结合 $Tv_\pi=v_\pi$，得到 $\|u-\Pi v_\pi\|\le\gamma\|u-v_\pi\|$。由正交性，
$
\|u-v_\pi\|^2=\|u-\Pi v_\pi\|^2+\|\Pi v_\pi-v_\pi\|^2.
$
代入右边第一项的上界并移项，得到更紧的误差倍数界 $1/(1-\gamma^2)\le1/(1-\gamma)$。

::: example 一次半梯度更新
特征为 $x(s)=(1,2)$ 和 $x(s')=(0,1)$，权重为 $w=(0.5,0)$，奖励 $r=1$，$\gamma=0.9$，$\alpha=0.1$。于是 $\hat v(s)=0.5$，$\hat v(s')=0$，所以 $\delta=1+0-0.5=0.5$，$w$ 变为 $(0.5,0)+0.1\times0.5\times(1,2)=(0.55,0.1)$。
```check
w = Matrix([Rational(1, 2), 0])
xs, xn = Matrix([1, 2]), Matrix([0, 1])
delta = 1 + Rational(9, 10)*(w.T*xn)[0] - (w.T*xs)[0]
same(delta, Rational(1, 2))
same(w + Rational(1, 10)*delta*xs, Matrix([Rational(55, 100), Rational(1, 10)]))
```
:::

::: compute 100 个状态上的随机游走
将 100 个状态编号为 0 到 99，从 50 出发。向左或向右跳 1 到 10 格，20 种跳法等概率。从左端离开得到 −1，从右端离开得到 +1，取 $\gamma=1$。解贝尔曼方程 $Av=b$ 得到真实价值，其中 $A=I-P$，$P$ 只包含仍落在这一排内的转移概率，$b$ 为即时奖励的期望向量。按顺序分成十组，每十个状态共享一个权重。两种方法各训练 5,000 个回合。表中列出各组真实价值的算术平均和两种拟合值，计算误差时给 100 个状态相同的权重。

对这个回合制游走，还可以直接算出两种方法的期望更新为零时的解。用 $d$ 表示一个回合内各状态的期望访问次数，包括初始访问。每次访问要么发生在回合开始时，要么由一次转移产生，因此 $d=e_{50}+P^{\mathsf T}d$，其中 $e_{50}$ 在状态 50 处记录一次访问。令 $D=\operatorname{diag}(d)$，将特征按行排成 $X$。蒙特卡洛方法的平均更新为零时有 $X^{\mathsf T}D(v-Xw)=0$。对 TD，把回报换成一步目标的期望，得到 $X^{\mathsf T}D(b-AXw)=0$。输出中最后两个数使用这两个解。
```python
import random
import numpy as np

N, JUMP, GROUPS = 100, 10, 10
JUMPS = [d for d in range(-JUMP, JUMP + 1) if d != 0]

# exact values: v(s) is the average over the 20 jumps of the reward on leaving, or v(next)
A, b = np.eye(N), np.zeros(N)
for s in range(N):
    for d in JUMPS:
        n = s + d
        if n < 0:
            b[s] -= 1 / len(JUMPS)
        elif n >= N:
            b[s] += 1 / len(JUMPS)
        else:
            A[s, n] -= 1 / len(JUMPS)
true = np.linalg.solve(A, b)
assert np.allclose(A @ true, b) and np.allclose(true, -true[::-1])


def episode(rng):
    s, steps = N // 2, []
    while True:
        n = s + rng.choice(JUMPS)
        if n < 0 or n >= N:
            steps.append((s, -1.0 if n < 0 else 1.0, None))
            return steps
        steps.append((s, 0.0, n))
        s = n


def group(s):
    return s // (N // GROUPS)


def learn(method, alpha, episodes, rng):
    w = [0.0] * GROUPS
    for _ in range(episodes):
        steps = episode(rng)
        G = steps[-1][1]                     # with gamma = 1 the return is the final reward
        for s, r, n in steps:
            if method == "TD":
                target = r + (w[group(n)] if n is not None else 0.0)
            else:
                target = G
            w[group(s)] += alpha * (target - w[group(s)])
    return w


rng = random.Random(9)
mc = learn("MC", 0.002, 5000, rng)
td = learn("TD", 0.01, 5000, rng)
print("states    true    MC      TD")
for g in range(GROUPS):
    lo = g * N // GROUPS
    print(f"{lo:2d}-{lo + 9:2d}  {true[lo:lo + 10].mean():6.2f}  {mc[g]:6.2f}  {td[g]:6.2f}")
for name, w in (("MC", mc), ("TD", td)):
    error = np.sqrt(np.mean([(w[group(s)] - true[s]) ** 2 for s in range(N)]))
    print(f"{name}: root-mean-square error over the 100 states {error:.3f}")

start = np.zeros(N)
start[N // 2] = 1
visits = np.linalg.solve(A.T, start)
X = np.eye(GROUPS)[[group(s) for s in range(N)]]
Z = X.T * visits                              # X transpose times D
fit_mc = np.linalg.solve(Z @ X, Z @ true)
fit_td = np.linalg.solve(Z @ A @ X, Z @ b)
assert np.allclose(Z @ (true - X @ fit_mc), 0)
assert np.allclose(Z @ (b - A @ X @ fit_td), 0)
for name, w in (("MC", fit_mc), ("TD", fit_td)):
    error = np.sqrt(np.mean((X @ w - true) ** 2))
    print(f"{name}: error at zero mean update {error:.4f}")
```
```output
states    true    MC      TD
 0- 9   -0.84   -0.82   -0.75
10-19   -0.66   -0.58   -0.56
20-29   -0.47   -0.48   -0.40
30-39   -0.28   -0.37   -0.26
40-49   -0.09   -0.03   -0.13
50-59    0.09    0.20    0.01
60-69    0.28    0.29    0.13
70-79    0.47    0.42    0.31
80-89    0.66    0.62    0.47
90-99    0.84    0.81    0.69
MC: root-mean-square error over the 100 states 0.080
TD: root-mean-square error over the 100 states 0.130
MC: error at zero mean update 0.0535
TD: error at zero mean update 0.1208
```
:::

本次运行中，蒙特卡洛方法的误差为 0.080，TD 的误差为 0.130。两者使用不同的轨迹和固定步长，不能据此判定哪种方法普遍更好。最后两行的比较排除了采样噪声。采用这里的粗分组时，即便平均更新为零，按状态等权计算的 TD 误差仍然较大。蒙特卡洛方法的解按访问次数给真实价值加权，与表中的等权平均可能有差异。

## TD 何时发散 {#divergence}

取两个状态，标量特征分别为 1 和 2，共享一个权重。两个价值估计分别为 $w$ 和 $2w$。所有奖励都为零。状态 1 总是转移到状态 2，目标策略到达状态 2 后永远留在那里。取 $0\le\gamma<1$，两个状态的真实价值都为零。

先只回放从状态 1 出发的转移，刻意排除来自状态 2 的更新。TD 误差为 $0+\gamma\cdot2w-w=(2\gamma-1)w$，更新为
$$
w\leftarrow w+\alpha(2\gamma-1)w=\big(1+\alpha(2\gamma-1)\big)\,w .
$$
当 $\gamma>1/2$ 时，只要固定步长 $\alpha>0$，任一非零初始权重的绝对值都会无界增长。若 $w$ 为正，把它朝目标增大的同时，目标会升得更快，因为下一状态共享同一个权重，而特征值是当前状态的两倍。

**致命三要素**（deadly triad）是函数近似、自举和异策略更新。三者结合有发散的风险。上面的选择性回放完全漏掉了一个状态的更新。若行为策略覆盖了目标策略的所有动作，问题还会存在吗？

::: example 增长有多快
取 $\alpha=0.1$ 和 $\gamma=0.9$，每次回放状态 1 的转移，都把 $w$ 乘以 $1+0.1\times0.8=1.08$。这样更新 100 次后，$w$ 约为初始值的 2,200 倍。

现在让行为策略每次在状态 2 独立地以 $1/5$ 的概率留下，否则返回状态 1。每次 TD 更新都乘以当前状态下的[目标策略与行为策略的动作概率比](module_04_ZH.html#off-policy)。状态 1 的因子仍为 1.08。从状态 2 返回时概率比为 0，权重不变。留下时概率比为 5，误差为 $(2\gamma-2)w$，特征为 2，所以因子为 $1+0.1\times5\times(-0.2)\times2=0.8$。

长期来看，每留下一次，平均会返回四次。每次返回都会带来一次从状态 1 出发的更新。因此，累积增长倍数的对数除以留下的次数，以概率 1 趋于 $\log(1.08^4\times0.8)>0$。只要初始权重非零，绝对值仍会发散。修正动作概率并没有改变状态的访问频率。
```check
factor = 1 + Rational(1, 10)*(2*Rational(9, 10) - 1)
same(factor, Rational(108, 100))
rounds(factor**100, "2199.8")
p = Rational(1,5)
stay = 1 + Rational(1,10)*(1/p)*(2*Rational(9,10)-2)*2
same(stay, Rational(4,5))
same((1-p)/p, 4)
holds(factor**4 * stay > 1)
```
:::

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 5](../ai-maths/module_05_ZH.html#gradient) 介绍了这些更新背后的梯度下降。下一个模块用神经网络代替线性函数，在那里，同样的三要素解释了为什么深度 Q 网络需要额外的机制才能保持稳定。

## 练习 {#exercises}

:::: exercise 半梯度更新 {#ex-7-1} ★
特征为 $x(s)=(1,0,1)$ 和 $x(s')=(0,1,1)$，权重为 $w=(0.2,0.4,0.1)$，奖励 $r=0$，$\gamma=1$，$\alpha=0.5$。进行一次半梯度 TD(0) 更新。
::: solution
$\hat v(s)=0.2+0.1=0.3$，$\hat v(s')=0.4+0.1=0.5$，所以 $\delta=0+0.5-0.3=0.2$。更新加上 $0.5\times0.2\times(1,0,1)=(0.1,0,0.1)$，得到 $w=(0.3,0.4,0.2)$。只有 $s$ 中出现的特征的权重会改变。
```check
w = Matrix([Rational(1, 5), Rational(2, 5), Rational(1, 10)])
xs, xn = Matrix([1, 0, 1]), Matrix([0, 1, 1])
delta = 0 + (w.T*xn)[0] - (w.T*xs)[0]
same(delta, Rational(1, 5))
same(w + Rational(1, 2)*delta*xs, Matrix([Rational(3, 10), Rational(2, 5), Rational(1, 5)]))
```
:::
::::

:::: exercise 增长因子 {#ex-7-2} ★★
只重复更新从状态 1 出发的转移。取 $\alpha=0.5$ 和 $\gamma=0.6$，求每次更新乘到权重上的因子。保持这个步长，哪些 $\gamma$ 会让非零权重的绝对值缩小？
::: solution
$1+0.5\times(1.2-1)=1.1$，绝对值增加 10%。该因子为 $0.5+\gamma$，在整个折扣范围内为正。它小于 1 当且仅当 $0\le\gamma<1/2$。
```check
same(1 + Rational(1, 2)*(2*Rational(3, 5) - 1), Rational(11, 10))
g = symbols('g', positive=True)
same(solve(Eq(2*g - 1, 0), g), [Rational(1, 2)])
```
:::
::::

:::: exercise 同策略更新恢复稳定 {#ex-7-3} ★★★
修改例子，让状态 2 以奖励 0 结束回合。每个回合依次访问两个状态各一次，从每个状态各做一次更新。求一个回合内权重的精确乘数。说明为什么它的一阶近似是 $1+\alpha(2\gamma-5)$，以及为什么在 $0<\alpha<1/4$、$0\le\gamma\le1$ 时，精确更新会使非零权重的绝对值缩小。
::: solution
第一步给出 $w'=(1+\alpha(2\gamma-1))w$。第二步使用新权重，因此误差为 $-2w'$，增量为 $-4\alpha w'$。乘数为 $(1-4\alpha)(1+\alpha(2\gamma-1))$。略去二次项得到 $1+\alpha(2\gamma-5)$。在给定范围内，两个因子都为正，乘积至多为 $(1-4\alpha)(1+\alpha)=1-3\alpha-4\alpha^2<1$。
```check
g, alpha, w = symbols('g alpha w')
first = w + alpha*(2*g - 1)*w
second = first + alpha*(-2*first)*2
multiplier = (1 - 4*alpha)*(1 + alpha*(2*g - 1))
same(expand(second), expand(w*multiplier))
same(multiplier.diff(alpha).subs(alpha,0), 2*g - 5)
same(expand(multiplier.subs(g,1)), 1-3*alpha-4*alpha**2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么半梯度 TD 被称为半梯度方法？
- [x] 它的目标依赖于权重，但更新把目标当作固定的
- [ ] 它每一步只更新一半的权重
- [ ] 它只使用一半的回报
> 如果对目标也求导，就会得到另一个更新。

? 哪三个要素共同构成致命三要素？
- [ ] 探索、折扣和大步长
- [x] 函数近似、自举和异策略更新
- [ ] 表格、蒙特卡洛和同策略更新
> 在异策略的例子中，权重取零就能表示两个真实价值，学习过程却仍然发散。

? 在本次采用状态聚合的随机游走实验中，哪种方法按状态等权计算的误差更小？
- [x] 梯度蒙特卡洛
- [ ] 半梯度 TD(0)
- [ ] 两者最终得到相同的价值
> 梯度蒙特卡洛的误差为 0.080，半梯度 TD 的误差为 0.130。
```
