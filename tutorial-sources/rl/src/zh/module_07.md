---
title: 价值函数近似
part: 3
minutes: 85
needs: 模块 5；梯度下降
lead: 用一个参数化函数代替价值表，并看清自举在什么时候会让学习出错。
goals:
  - 以线性特征应用半梯度 TD(0)
  - 解释为什么半梯度不是某个固定损失的梯度，以及 TD 收敛到哪里
  - 推演一个异策略 TD 发散的两状态例子，并说出致命三要素
---

## 线性特征 {#linear}

表格要为每个状态保存一项，而大多数问题的状态多得根本存不下：棋盘局面、图像、传感器读数。**函数近似**（function approximation）用一个函数 $\hat v(s,w)$ 代替表格，其中权重向量 $w$ 的长度远小于状态的个数。这样，学习一个权重会同时改变许多状态的估计，正是这一点让智能体能够泛化到从未见过的状态。

最简单的选择是线性函数：用一个**特征向量**（feature vector）$x(s)$ 描述每个状态，并令 $\hat v(s,w)=w^{\mathsf T}x(s)$。在**状态聚合**（state aggregation）中，状态被分成若干组，$x(s)$ 是 $s$ 所在组的指示向量，所以每个权重就是一组状态共享的价值。

要学习 $w$，就像 [AI 与大语言模型的数学基础，模块 5](../ai-maths/module_05_ZH.html#gradient) 中那样沿平方误差的梯度下降，只是用一个目标代替未知的真实价值。**梯度蒙特卡洛**（gradient Monte Carlo）使用回报：$w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$。**半梯度 TD(0)**（semi-gradient TD(0)）使用 TD 目标：
$$
w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w),\qquad\delta_t=r_{t+1}+\gamma\hat v(s_{t+1},w)-\hat v(s_t,w),
$$
对线性特征，$\nabla\hat v(s,w)=x(s)$。

之所以称为半梯度，是因为目标 $r_{t+1}+\gamma\hat v(s_{t+1},w)$ 也依赖于 $w$，而更新忽略了这种依赖：它把目标当作固定的。它的平均也不是任何其他损失 $L$ 的梯度。如果是的话，$w_j$ 对 $w_i$ 的更新的影响，就会等于 $w_i$ 对 $w_j$ 的更新的影响，因为两者都等于 $\partial^2L/\partial w_i\partial w_j$。但是，比如每个状态各有一个权重时，一个状态的更新依赖于它下一个状态的权重，反过来却不然。梯度蒙特卡洛是真正的梯度方法，步长足够小时，它会趋近这些特征所能达到的最佳拟合，其中每个状态按它被访问的频繁程度加权。采用线性特征、从自己所遵循的策略中学习的半梯度 TD，在步长像[模块 6](module_06_ZH.html#updates) 中那样逐渐缩小时也会收敛，但收敛到另一个点：**TD 不动点**（TD fixed point），即期望更新 $\mathbb E[\delta_t\,x(s_t)]$ 为零的点（Tsitsiklis 和 Van Roy，1997）。对有折扣的任务，那里的均方误差至多是最小可能值的 $1/(1-\gamma)$ 倍。TD 通常学得更快；蒙特卡洛最终通常更准。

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
游走从 100 个状态的中间出发，每次以相等的概率向左或向右跳 1 到 10 个状态，直到离开这一排：从左边离开得到 −1，从右边离开得到 +1，$\gamma=1$。真实价值通过把贝尔曼方程作为线性方程组求解得到。状态分为十组，每组十个，各共享一个权重。用梯度蒙特卡洛和半梯度 TD(0) 各训练 5,000 个回合，并把每组学到的价值与该组各状态真实价值的平均值比较。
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
```
:::

梯度蒙特卡洛最终接近各组的平均值。半梯度 TD 的价值更平坦，在两端绝对值偏小，误差也更大：它的目标由同样粗糙的组价值构成，所以这种粗糙会反馈到它学到的东西中。

## TD 何时发散 {#divergence}

在同策略情形下，采用线性特征的半梯度 TD 是安全的，但它也可能失败。取两个状态，它们的特征分别是数 1 和 2，于是只用一个权重时，它们的估计分别为 $w$ 和 $2w$。第一个状态总是转移到第二个状态，奖励为 0，两个状态的真实价值都是 0。假设更新只来自这个转移。在异策略学习中，这是可能发生的：如果在第二个状态中，行为策略只采取目标策略绝不会采取的动作，那么这些步的重要性比率为 0（[模块 4](module_04_ZH.html#off-policy)），不会改变任何东西。TD 误差为 $0+\gamma\cdot2w-w=(2\gamma-1)w$，更新为
$$
w\leftarrow w+\alpha(2\gamma-1)w=\big(1+\alpha(2\gamma-1)\big)\,w .
$$
当 $\gamma>1/2$ 时，这个因子大于 1，从任何非零的初始值出发，无论 $\alpha$ 多小，$w$ 都会无界地增长。为了减小第一个状态的误差而增大 $w$，会使目标增大得更多，因为第二个状态共享同一个权重，而它的特征是第一个状态的两倍。

原因在于被称为**致命三要素**（deadly triad）的组合：函数近似、自举和异策略更新。采用线性特征时，其中任意两者同时存在都是安全的；三者同时存在则可能发散。表格避免了第一个，蒙特卡洛避免了第二个，同策略采样避免了第三个，因为它更新每个状态的频率，与策略访问这个状态的频率相同（练习 7.3）。

::: example 增长有多快
取 $\alpha=0.1$，$\gamma=0.9$，每次更新把 $w$ 乘以 $1+0.1\times0.8=1.08$。100 次更新之后，$w$ 约为初始值的 2,200 倍。
```check
factor = 1 + Rational(1, 10)*(2*Rational(9, 10) - 1)
same(factor, Rational(108, 100))
rounds(factor**100, "2199.8")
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
在两状态的例子中，取 $\alpha=0.5$，$\gamma=0.6$，求每次更新乘到 $w$ 上的因子。对哪些 $\gamma$，$w$ 反而会缩小？
::: solution
$1+0.5\times(1.2-1)=1.1$，所以每次更新 $w$ 增长 10%。因子小于 1 当且仅当 $2\gamma-1<0$，即 $\gamma<1/2$。
```check
same(1 + Rational(1, 2)*(2*Rational(3, 5) - 1), Rational(11, 10))
g = symbols('g', positive=True)
same(solve(Eq(2*g - 1, 0), g), [Rational(1, 2)])
```
:::
::::

:::: exercise 同策略更新恢复稳定 {#ex-7-3} ★★★
把这个例子补充完整：现在第二个状态以奖励 0 结束回合，每个回合都访问两个状态各一次，所以每个回合从每个状态各做一次更新。证明 $\alpha$ 很小时，在一个回合中 $w$ 大约乘以 $1+\alpha(2\gamma-5)$，而对每个 $\gamma\le1$，这个因子都小于 1。
::: solution
和前面一样，来自第一个状态的更新加上 $\alpha(2\gamma-1)w\times1$。对第二个状态，TD 误差为 $0+0-2w$，梯度为 2，所以更新加上 $\alpha(-2w)\times2=-4\alpha w$。合起来，在 $\alpha$ 的一阶近似下，$w$ 的变化为 $\alpha(2\gamma-1-4)w=\alpha(2\gamma-5)w$。由于 $2\gamma-5\le-3$，因子小于 1，$w$ 向真实价值 0 收缩。第二个状态自己的更新把共享权重往下拉的力度，大于第一个状态的更新把它往上推的力度。
```check
g, alpha, w = symbols('g alpha w')
change = alpha*(2*g - 1)*w*1 + alpha*(0 + 0 - 2*w)*2
same(simplify(change - alpha*(2*g - 5)*w), 0)
holds(1 + Rational(1, 10)*(2*1 - 5) < 1)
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
> 采用线性特征时，任意两者同时存在都是安全的；三者同时存在可能使权重发散。

? 在随机游走中采用状态聚合时，哪种方法最终更接近真实价值？
- [x] 梯度蒙特卡洛
- [ ] 半梯度 TD(0)
- [ ] 两者最终得到相同的价值
> 蒙特卡洛的目标是真实的回报；TD 的目标由同样粗糙的估计构成。
```
