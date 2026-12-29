---
title: 输运与波动
part: 3
minutes: 90
needs: 模块 3、6、7 与多元函数链式法则
lead: 跟踪移动信号，把一个脉冲分解成两列行波，并比较振动的弦与冷却的杆。
goals:
  - 沿特征线求输运信号
  - 从给定的位移与速度推导波动方程的解
  - 利用模态频率与能量比较波动和扩散
---

## 跟着信号走 {#characteristics}

设某种物质的浓度分布在直管中以恒定速度 $c>0$ 移动，既无混合也无反应。初始位置为 $\xi$ 的微团在时刻 $t$ 位于 $x=\xi+ct$。它的浓度保持不变，链式法则给出

$$
0=\frac{d}{dt}u(\xi+ct,t)=cu_x+u_t .
$$

每条直线 $x=\xi+ct$ 都是这个输运方程的**特征线**。若已知整条实轴上的 $u(x,0)=f(x)$，沿经过 $(x,t)$ 的特征线反向追踪，就到达 $x-ct$。因此 $u(x,t)=f(x-ct)$。自变量中的减号对应向右运动。对于有限长的管道，反向特征线可能在到达零时刻之前先遇到入口，此时还需要入口数据。

::: example 带衰减的输运
若改为 $u_t+cu_x=-ku$，$k>0$，则沿原来的特征线得到标量方程 $U'=-kU$，解为 $u(x,t)=e^{-kt}f(x-ct)$。取 $c=2,k=1$，初始位于零点、高度为 1 的峰在 $t=3$ 到达 $x=6$，高度为 $e^{-3}$。
```check
U_=exp(-t)*exp(-(x-2*t)**2)
same(diff(U_,t)+2*diff(U_,x),-U_)
same(U_.subs({x:6,t:3}),exp(-3))
```
:::

## 一个方程中的两个传播方向 {#dalembert}

理想弦发生小幅横向位移时，张力的横向合力与曲率成正比。所得**波动方程** $u_{tt}=c^2u_{xx}$ 对时间为二阶，需要同时给定位移 $u(x,0)=f(x)$ 与速度 $u_t(x,0)=g(x)$。先取 $x$ 在整条实轴上，设 $f$ 二阶连续可微，$g$ 一阶连续可微。

采用坐标 $r=x-ct$、$s=x+ct$，写成 $u(x,t)=V(r,s)$。此时 $\partial_x=\partial_r+\partial_s$，$\partial_t=-c\partial_r+c\partial_s$。二阶导数相减得 $u_{tt}-c^2u_{xx}=-4c^2V_{rs}$。故 $V_{rs}=0$，即 $V_r$ 不依赖 $s$，积分得 $V=F(r)+G(s)$。

在 $t=0$ 时要求 $F+G=f$ 且 $-cF'+cG'=g$。把第二式从 $x-ct$ 积分到 $x+ct$，再配合 $f$ 在两端的取值，得到**达朗贝尔公式**。

$$
u(x,t)=\frac{f(x-ct)+f(x+ct)}{2}
+\frac{1}{2c}\int_{x-ct}^{x+ct}g(\xi)\,d\xi .
$$

只有 $[x-ct,x+ct]$ 内的初始数据能够影响该点。将一个脉冲从静止状态释放，就能看到这种**有限传播速度**。当 $g=0$ 时，两个高度减半的脉冲向相反方向传播。

::: compute 跟踪有限宽度的脉冲
取 $f(x)=\max(0,1-x^2)^3$，$c=1$。每行先输出时间，再输出从 $x=-1.5$ 到 $1.5$、间距为 $0.5$ 的七个值。先预测中心何时首次回到零。
```python
def pulse(x):
    return max(0, 1-x*x)**3

for t in (0, 0.5, 1, 1.5):
    values = [(pulse(i/2-t) + pulse(i/2+t))/2
              for i in range(-3, 4)]
    print(t, *(round(v, 4) for v in values))
```
```output
0 0.0 0.0 0.4219 1.0 0.4219 0.0 0.0
0.5 0.0 0.2109 0.5 0.4219 0.5 0.2109 0.0
1 0.2109 0.5 0.2109 0.0 0.2109 0.5 0.2109
1.5 0.5 0.2109 0.0 0.0 0.0 0.2109 0.5
```
在 $t=1$ 时，两列脉冲的后沿在零高度处相遇。随后两个脉冲之间出现一段位移为零的区域。
:::

## 两端固定的弦 {#standing}

在 $0<x<L$ 上施加 $u(0,t)=u(L,t)=0$，再次分离变量。空间模态 $\sin(k_nx)$、$k_n=n\pi/L$ 与[热传导问题](module_07_ZH.html#separation)相同。现在每个时间系数满足 $T_n''+c^2k_n^2 T_n=0$。若初始位移系数为 $a_n$，初始速度系数为 $b_n$，则单个模态为

$$
\left(a_n\cos(ck_nt)+\frac{b_n}{ck_n}\sin(ck_nt)\right)
\sin(k_nx).
$$

每个模态都是一列**驻波**，波节位置固定。因子 $1/(ck_n)$ 保证求导后得到规定的初速度。若初始数据为有限正弦和，相应的有限模态和必定有效。使用无穷和时，需要检验初始数据与各阶导数展开的收敛性。

::: example 两种能量之间的转换
对足够光滑的解，定义 $E=\tfrac12\int_0^L(u_t^2+c^2u_x^2)\,dx$。求导、代入方程并分部积分得 $E'=c^2[u_tu_x]_0^L=0$，因为两个端点始终固定。若 $L=\pi,c=1$ 且 $u=\sin x\cos t$，则两项分别为 $(\pi/4)\sin^2t$ 和 $(\pi/4)\cos^2t$，总和始终不变。
```check
mode_=sin(x)*cos(t)
same(diff(mode_,t,2),diff(mode_,x,2))
E1_=integrate(diff(mode_,t)**2/2,(x,0,pi))
E2_=integrate(diff(mode_,x)**2/2,(x,0,pi))
same(E1_,pi*sin(t)**2/4)
same(E1_+E2_,pi/4)
```
:::

## 比较同一初始形状的两种演化 {#project}

取 $L=\pi$、$c=\kappa=1$、$f(x)=\sin x+\tfrac14\sin(3x)$，弦的初速度为零。推导两个模型的解，比较它们在 $t=0,\pi/2,\pi,2\pi$ 的中点值。求导检验方程并核对边界条件。解释中点读数为零是否意味着能量为零。最后把第三模态换成第五模态，预测哪个模型先丢失这些精细结构。

::: tip
在 $t=\pi/2$ 时，弦的两个位移模态都处处为零。判断运动状态前，先对时间求导。[模块 7](module_07_ZH.html#separation) 中的热方程解在每个有限的非负时刻中点温度都为正。
:::

::: widget name=heat-vs-wave
在 $t=\pi/2$ 时比较附加第三模态和第二模态的情况。先把探头移离中点，再判断整条弦是否伸直。然后观察在 $t=2\pi$ 时哪些量回到初值。
:::

### 比较过程与解答 {#comparison}

设 $n>1$ 为附加模态。杆温 $U$ 和弦位移 $V$ 分别为

$$
\begin{aligned}
U(x,t)&=e^{-t}\sin x+\tfrac14 e^{-n^2t}\sin(nx),\\
V(x,t)&=\cos t\sin x+\tfrac14\cos(nt)\sin(nx).
\end{aligned}
$$

每个空间因子在两端都为零。对于 $j=1,n$，空间二阶导数带来因子 $-j^2$。这恰好对应于 $e^{-j^2t}$ 的时间一阶导数和 $\cos(jt)$ 的时间二阶导数。时间因子从 1 开始，且弦的时间因子初始斜率为零。取 $n=3$ 得到以下中点读数。

| $t$ | $U(\pi/2,t)$ | $V(\pi/2,t)$ |
|---|---|---|
| $0$ | $3/4$ | $3/4$ |
| $\pi/2$ | $e^{-\pi/2}-e^{-9\pi/2}/4$ | $0$ |
| $\pi$ | $e^{-\pi}-e^{-9\pi}/4$ | $-3/4$ |
| $2\pi$ | $e^{-2\pi}-e^{-18\pi}/4$ | $3/4$ |

速度平方后积分，交叉项由正交性消失。空间导数中的余弦因子也具有同样的性质。因此动能 $K$ 与总能量 $E$ 满足

$$
K=\frac\pi4\left(\sin^2t+\frac{n^2}{16}\sin^2(nt)\right),\qquad
E=\frac\pi4\left(1+\frac{n^2}{16}\right).
$$

在附加第三模态的例子中，读数首次为零时，弦伸直且 $K=E=25\pi/64$。若 $n=2$，同样的中点读数却可能掩盖弯曲的弦，因为此时 $V(x,\pi/2)=-\sin(2x)/4$。将第三模态换为第五模态，热衰减因子从 $e^{-9t}$ 变成 $e^{-25t}$。弦上对应的振动加快，位移振幅不变。各模态在 $2\pi$ 后都恢复初始位移。
```check
for j_ in (2,3,5):
    U_=exp(-t)*sin(x)+exp(-j_**2*t)*sin(j_*x)/4
    V_=cos(t)*sin(x)+cos(j_*t)*sin(j_*x)/4
    same(diff(U_,t),diff(U_,x,2))
    same(diff(V_,t,2),diff(V_,x,2))
    same(diff(V_,t).subs(t,0),0)
    same(U_.subs(t,0),V_.subs(t,2*pi))
    if j_==3:
        same([V_.subs({x:pi/2,t:z_}) for z_ in (0,pi/2,pi,2*pi)],
             [Rational(3,4),0,-Rational(3,4),Rational(3,4)])
        same(integrate(diff(V_,t).subs(t,pi/2)**2/2,(x,0,pi)),25*pi/64)
```

## 练习 {#exercises}

:::: exercise 到达时间 {#ex-8-1} ★
对 $u_t+3u_x=0$，初值为 $f(x)=e^{-(x-2)^2}$，峰值何时到达 $x=14$？
::: solution
峰值沿 $x=2+3t$ 运动。解 $14=2+3t$ 得 $t=4$。
```check
same(solve(2+3*t-14,t),[4])
```
:::
::::

:::: exercise 仅由初速度产生的运动 {#ex-8-2} ★★
在整条实轴上取 $c=1,f=0,g(x)=\cos x$。使用达朗贝尔公式并检验两个初始条件。
::: solution
积分得 $(\sin(x+t)-\sin(x-t))/2=\cos x\sin t$。初位移为零，对时间求导后初速度为 $\cos x$。
```check
trial_=integrate(cos(s),(s,x-t,x+t))/2
same(trial_,cos(x)*sin(t))
same([trial_.subs(t,0),diff(trial_,t).subs(t,0)],[0,cos(x)])
```
:::
::::

:::: exercise 中点可能漏掉整个模态 {#ex-8-3} ★★★
弦长为 $\pi$ 且 $c=1$，给出一个中点位移传感器始终检测不到的非零固定端解。第二个传感器装在哪里能检测到它？
::: solution
取 $u=\sin(2x)\cos(2t)$。由于 $\sin(\pi)=0$，中点是波节。在 $x=\pi/4$ 处信号为 $\cos(2t)$，除去孤立的零点都可以检测到。
```check
W_=sin(2*x)*cos(2*t)
same(diff(W_,t,2),diff(W_,x,2))
same([W_.subs(x,r_) for r_ in [pi/2,pi/4]],[0,cos(2*t)])
```
:::
::::

## 自测 {#quiz}

```quiz
? 当 $c>0$ 时，哪个波形向右移动？
- [ ] $f(x+ct)$
- [x] $f(x-ct)$
- [ ] $f(x)e^{-ct}$
> 初始在原点的特征移动到 $x=ct$。

? 达朗贝尔公式的积分项使用什么数据？
- [x] 初速度
- [ ] 初位移
- [ ] 末位移
> 初位移通过两个端点处的取值起作用。

? 固定端弦的模态角频率与下标有何关系？
- [ ] 为常数。
- [ ] 按平方增长。
- [x] 线性增长。
> 角频率为 $cn\pi/L$。
```
