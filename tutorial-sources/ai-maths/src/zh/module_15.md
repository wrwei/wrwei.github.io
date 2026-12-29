---
title: 注意力的几何：缩放与旋转位置编码
part: 7
minutes: 85
needs: 模块 4、点积，以及复数与欧拉公式
lead: 看清注意力为什么要把分数除以头宽的平方根，以及旋转向量如何告诉注意力两个词元相距多远。
goals:
  - 证明若两个 $d_k$ 维随机向量的全部分量相互独立、均值为 0、方差为 1，则点积的方差为 $d_k$，并说明为什么除以 $\sqrt{d_k}$ 能降低 softmax 饱和的风险
  - 把一对坐标的旋转写成乘以 $e^{\mathrm i\varphi}$，并证明按位置旋转查询和键后，位置只通过偏移影响点积
  - 计算 RoPE 的频率 $\theta_i=b^{-2i/d_k}$ 及其波长，并说明位置插值改变了什么
---

## 点积有多大？ {#scale}

注意力用点积 $q\cdot k=\sum_{i=1}^{d_k}q_ik_i$ 比较查询 $q$ 和每个键 $k$，再对所有键做 softmax，把分数变成权重。设 $q$ 和 $k$ 的各分量相互独立，均值为 0，方差为 1。于是每个乘积 $q_ik_i$ 的均值为 0，方差为 $\mathbb E[q_i^2]\,\mathbb E[k_i^2]=1$；$d_k$ 个乘积相互独立，方差相加：
$$
\operatorname{Var}(q\cdot k)=d_k.
$$
标准差为 $\sqrt{d_k}$：头宽 64 时为 8，头宽 128 时约为 11.3。某个键的分数远高于其他所有键时，softmax 的输出接近独热向量，其各分量的梯度也接近零。对由分数 $\ell_1,\dots,\ell_n$ 算出的概率 $p$，有 $\ln p_i=\ell_i-\ln\sum_me^{\ell_m}$，所以 $\partial p_i/\partial\ell_j=p_i(\delta_{ij}-p_j)$，其中 $\delta_{ij}$ 在 $i=j$ 时为 1，否则为 0。当某个 $p_i$ 趋于 1 时，雅可比矩阵的每个元素都趋于零。注意力用 $p$ 给值向量加权，所以梯度只能经过这个雅可比矩阵到达分数。除以 $\sqrt{d_k}$ 后，无论头宽多少，方差都恢复为 1：
$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^{\mathsf T}}{\sqrt{d_k}}\right)V.
$$
这些假设描述的是初始化时的理想情形。训练可能使分数变大，所以这个因子设定的是 softmax 的初始温度，而不是对它的限制。同样的计算也决定了初始权重的尺度。一个对 $n$ 个均值为 0、方差为 1 的输入加权求和的单元，若使用彼此独立且与输入独立、均值为 0、方差为 $1/n$ 的权重，输出就保持单位方差。

::: example 两个键
在 $d_k=64$ 时，两个分数相差 8，即单个未缩放分数的标准差，softmax 概率为 $0.9997$ 和 $0.0003$，较大者的导数 $p(1-p)$ 约为 $0.0003$。缩放 $1/8$ 后两者相差 1：概率为 $0.731$ 和 $0.269$，导数为 $0.197$，约大六百倍。这些导数都是对输入 softmax 的 logit 求的。若对原始点积求导，由链式法则可知缩放后的导数约为 $0.197/8\approx0.0246$。
```check
p8 = 1/(1 + exp(-8))
rounds(p8, "0.9997")
rounds(1 - p8, "0.0003")
rounds(p8*(1 - p8), "0.0003")
p1 = 1/(1 + exp(-1))
rounds(p1, "0.731")
rounds(1 - p1, "0.269")
rounds(p1*(1 - p1), "0.197")
rounds(p1*(1 - p1)/(p8*(1 - p8)), "586")
rounds(sqrt(128), "11.3")
rounds(p1*(1 - p1)/8, "0.0246")
```
:::

## 旋转编码偏移 {#rope}

考虑对所有维度施加旋转位置编码（RoPE）的情形，设 $d_k$ 为偶数，坐标从零开始编号。在每个注意力层内部，它把查询和键分成坐标对 $(x_{2i},x_{2i+1})$，并按词元位置成比例地旋转第 $i$ 对：位置 $t$ 的查询旋转 $t\theta_i$，位置 $s$ 的键旋转 $s\theta_i$。把一对坐标写成复数 $z=x_{2i}+\mathrm i\,x_{2i+1}$。有两个事实起作用。旋转 $\varphi$ 就是乘以 $e^{\mathrm i\varphi}=\cos\varphi+\mathrm i\sin\varphi$；两对坐标 $a$ 和 $b$ 的二维点积为 $\operatorname{Re}(a\bar b)$。第一个事实成立，是因为 $(x+\mathrm iy)e^{\mathrm i\varphi}=(x\cos\varphi-y\sin\varphi)+\mathrm i(x\sin\varphi+y\cos\varphi)$，这就是旋转矩阵作用于 $(x,y)$ 的结果。第二个事实成立，是因为 $\operatorname{Re}\big((a_1+\mathrm ia_2)(b_1-\mathrm ib_2)\big)=a_1b_1+a_2b_2$。所以第 $i$ 对坐标对点积的贡献为
$$
\operatorname{Re}\!\big(z_q e^{\mathrm it\theta_i}\,\overline{z_k e^{\mathrm is\theta_i}}\big)=\operatorname{Re}\!\big(z_q\bar z_k\,e^{\mathrm i(t-s)\theta_i}\big),
$$
固定查询和键的内容时，位置只通过偏移 $t-s$ 影响原始点积。旋转保持长度，因此即使分数发生变化，界 $|q\cdot k|\le\|q\|\|k\|$ 也保持不变。

频率为 $\theta_i=b^{-2i/d_k}$，$i=0,\dots,d_k/2-1$，许多模型取底数 $b=10{,}000$。当 $b>1$ 时，频率从 1 按等比数列下降到 $b^{-1+2/d_k}$。随 $d_k$ 增大，最后一个频率趋近于 $1/b$。第 $i$ 对每 $2\pi/\theta_i$ 个词元转一圈：旋转较快的坐标对有助于区分相邻词元，旋转较慢的坐标对则可在数千个词元的范围内逐渐变化。

长度为 $L$ 的上下文中最大偏移为 $L-1$。偏移更长时，慢速坐标对的角度可能超出训练范围。**位置插值**将每个位置除以 $\kappa=L_{\rm new}/L$，使相邻词元的角度差缩小为原来的 $1/\kappa$。变换后的位置落在 $[0,L)$ 中，其中包括训练时没见过的非整数位置。若想让两个端点都精确对齐，在 $L>1$ 时还可取 $\kappa=(L_{\rm new}-1)/(L-1)$。若改为增大底数，则编号越大的坐标对，频率按比例降得越多。

::: example 四对坐标
对 $d_k=8$、$b=10{,}000$，频率为 $1$、$0.1$、$0.01$ 和 $0.001$，波长为 $6.3$、$63$、$628$ 和 $6{,}283$ 个词元。对 $\theta=1$ 的一对坐标，取 $q=k=(1,0)$，位置 $(t,s)=(5,3)$ 和 $(12,10)$ 都给出分数 $\cos2\approx-0.416$。
```check
th = [Integer(10000)**(-Rational(2*i, 8)) for i in range(4)]
same(th, [1, Rational(1,10), Rational(1,100), Rational(1,1000)])
rounds(2*pi/th[0], "6.3")
rounds(2*pi/th[1], "63")
rounds(2*pi/th[2], "628")
rounds(2*pi/th[3], "6283")
a = symbols('a', real=True)
same(expand_complex(exp(I*5*a)*conjugate(exp(I*3*a))), expand_complex(exp(I*12*a)*conjugate(exp(I*10*a))))
rounds(cos(2), "-0.416")
```
:::

::: widget name=rope
圆盘示例取 $q=k$，各坐标对的长度相等且非零，例如每一对都取 $(1,0)$。把旋转后的点积除以 $\|q\|\|k\|$，就得到各个余弦值的算术平均。若仍有 $q=k$，但各对的长度不同，权重应与每对的长度平方成正比。从 $d_k=16$ 开始，调整偏移量。第一个圆盘约每六个词元转一圈，最后一个几乎不动。然后把插值因子设为 4。哪些波长变了？两个相邻词元的分数会怎样？
:::

::: compute 只有偏移起作用
在 $d_k=8$ 下，把一个随机查询和一个随机键按位置旋转，打印三组偏移都为 2 的位置上的分数，再打印各波长。
```python
import cmath
import random
from math import pi

random.seed(3)
d_k, base = 8, 10_000
theta = [base ** (-2 * i / d_k) for i in range(d_k // 2)]
q = [complex(random.gauss(0, 1), random.gauss(0, 1)) for _ in theta]
k = [complex(random.gauss(0, 1), random.gauss(0, 1)) for _ in theta]

def score(t, s):
    rotated_q = [z * cmath.exp(1j * t * th) for z, th in zip(q, theta)]
    rotated_k = [z * cmath.exp(1j * s * th) for z, th in zip(k, theta)]
    return sum((a * b.conjugate()).real for a, b in zip(rotated_q, rotated_k))

for t, s in ((2, 0), (7, 5), (1002, 1000)):
    print(f"t={t}, s={s}: {score(t, s):.6f}")
print("wavelengths:", [round(2 * pi / th, 1) for th in theta])
```
```output
t=2, s=0: -2.198249
t=7, s=5: -2.198249
t=1002, s=1000: -2.198249
wavelengths: [6.3, 62.8, 628.3, 6283.2]
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 6](../ai/module_06_ZH.html#s2) 在“为什么分数会被缩放”中推导了这个缩放。[关于位置的一节](../ai/module_06_ZH.html#s6)证明了 RoPE 的偏移性质，在“频率有什么作用”中计算频率，并比较了扩展已训练上下文的方法；[实验 2](../ai/module_06_ZH.html#lab2) 用数值检验 RoPE。[模块 8](../ai/module_08_ZH.html#s7) 在“QK 归一化与注意力 logit 增长”中再次讨论不断增大的注意力 logit。

[基础模型与预训练系列的模块 17](../llm/module_17_ZH.html#positions) 用 RoPE 代替可学习的位置嵌入训练一个小解码器，[模块 19](../llm/module_19_ZH.html#extend) 则算出长上下文会让哪些坐标对超出训练中见过的角度。

## 练习 {#exercises}

:::: exercise 更宽的头 {#ex-15-1} ★
在第一节的假设下，$d_k=128$ 时 $q\cdot k$ 的标准差是多少？除以 $\sqrt{d_k}$ 后方差是多少？
::: solution
方差为 $128$，标准差为 $\sqrt{128}\approx11.3$。除以 $\sqrt{128}$ 后，方差为 $128/128=1$。
```check
rounds(sqrt(128), "11.3")
same(Integer(128)/sqrt(128)**2, 1)
```
:::
::::

:::: exercise 手工旋转 {#ex-15-2} ★★
一对坐标的 $\theta=\pi/2$，$q=k=(1,0)$。把查询按位置 $t=3$ 旋转，把键按位置 $s=1$ 旋转，计算它们的点积。再与位置 $(t,s)=(2,0)$ 处的分数比较。
::: solution
查询转过 $3\pi/2$ 到 $(0,-1)$，键转过 $\pi/2$ 到 $(0,1)$，所以点积为 $-1$。在位置 $(2,0)$，查询转过 $\pi$ 到 $(-1,0)$，键保持 $(1,0)$：点积仍为 $-1$，因为两种情形的偏移都是 2。
```check
R = lambda ang: Matrix([[cos(ang), -sin(ang)], [sin(ang), cos(ang)]])
v = Matrix([1, 0])
same(R(3*pi/2)*v, Matrix([0, -1]))
same(R(pi/2)*v, Matrix([0, 1]))
same((R(3*pi/2)*v).dot(R(pi/2)*v), -1)
same((R(pi)*v).dot(R(0)*v), -1)
```
:::
::::

:::: exercise 哪些坐标对会转满一圈 {#ex-15-3} ★★★
取 $d_k=128$、$b=10{,}000$，哪些坐标对在 4,096 个词元之内至少转满一圈？插值因子 $\kappa=4$ 时有什么变化？
::: solution
最大偏移为 4,095。第 $i$ 对转满一圈的条件是 $2\pi/\theta_i\le4095$，即 $10000^{2i/128}\le4095/(2\pi)\approx651.7$。因此 $2i/128\le\ln(4095/(2\pi))/\ln10000\approx0.704$，得到 $i\le45$，即 64 对中的 46 对。取 $\kappa=4$ 时每个波长都变为原来的四倍。条件变为 $10000^{2i/128}\le4095/(8\pi)\approx162.9$，得到 $i\le35$，即 36 对。

在 16,384 个词元上，插值后的偏移最大为 $16383/4=4095.75$。与原来 4,096 个词元的上下文相同，仍是那 46 对转满一圈，不过大多数插值后的偏移都是非整数。相邻词元的角度差缩小为原来的四分之一。
```check
limit1 = 4095/(2*pi)
rounds(limit1, "651.7")
rounds(log(limit1)/log(10000), "0.704")
holds(Integer(10000)**(Rational(2*45, 128)) <= limit1)
holds(Integer(10000)**(Rational(2*46, 128)) > limit1)
limit4 = 4095/(8*pi)
rounds(limit4, "162.9")
holds(Integer(10000)**(Rational(2*35, 128)) <= limit4)
holds(Integer(10000)**(Rational(2*36, 128)) > limit4)
holds(Integer(10000)**(Rational(2*45, 128)) <= 16383/(8*pi))
holds(16383/(8*pi) < Integer(10000)**(Rational(2*46, 128)))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么要把注意力分数除以 $\sqrt{d_k}$？
- [ ] 为了让键成为单位向量
- [x] 若两个向量的所有分量相互独立、均值为 0、方差为 1，则点积的方差为 $d_k$，除法使方差恢复为 1
- [ ] 为了让 softmax 概率之和为一
> 不做除法，注意力头越宽，分数之间的差距就可能越大，softmax 就会饱和。

? 当查询和键固定时，为什么 RoPE 使分数只依赖于 $t-s$？
- [x] 把查询旋转 $t\theta$、把键旋转 $s\theta$，会使 $z_q\bar z_k$ 乘以 $e^{\mathrm i(t-s)\theta}$
- [ ] 它把偏移加到输入上
- [ ] 它也旋转值向量
> $z_qe^{\mathrm it\theta}\,\overline{z_ke^{\mathrm is\theta}}=z_q\bar z_k\,e^{\mathrm i(t-s)\theta}$。

? 当 $b>1$ 时，哪些坐标对的波长最长？
- [ ] 前面的对，即 $i$ 较小的
- [x] 后面的对，即 $i$ 接近 $d_k/2$ 的
- [ ] 所有对的波长相同
> $\theta_i=b^{-2i/d_k}$ 随 $i$ 增大而减小，所以 $2\pi/\theta_i$ 增大。
```
