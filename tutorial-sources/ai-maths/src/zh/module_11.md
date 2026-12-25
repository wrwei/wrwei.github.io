---
title: 对比学习与 InfoNCE
part: 5
minutes: 70
needs: 模块3、4和7，以及余弦相似度
lead: 让每个样本在一批数据中找出自己的配对，从而学到表示。
goals:
  - 把 InfoNCE 写成在 $N$ 个候选上的交叉熵，并对一个小批量计算它
  - 说明温度以及归一化为余弦相似度对损失有什么作用
  - 叙述下界 $I(X;Y)\ge\ln N-\mathcal L$，并说明它为什么永远不超过 $\ln N$
---

## 找出配对 {#infonce}

对比学习没有标签，只有本来就属于一起的样本对：同一张图片的两个增强副本、一张图片和它的说明文字、同一段信号的两个窗口。编码器把每一侧映射成一个向量，损失要求每个样本在这一批的其他样本中认出自己的配对。设有 $N$ 对 $(u_i,v_i)$，每个向量都归一化为单位长度，$u_i$ 与 $v_j$ 的相似度为余弦 $s_{ij}=u_i\cdot v_j$。第 $i$ 行的损失是一个以 $j=i$ 为正确类别的 softmax 交叉熵：
$$
\mathcal L_i=-\ln\frac{e^{s_{ii}/\tau}}{\sum_{j=1}^{N}e^{s_{ij}/\tau}}.
$$
**InfoNCE** 对各行的 $\mathcal L_i$ 求平均。它就是[模块 4](module_04_ZH.html#loss) 的下一个词元损失，只是把这一批数据当作词表。样本对 $(u_i,v_i)$ 是第 $i$ 行的**正样本**，其余 $N-1$ 个样本是它的**负样本**。匹配图片与说明文字的模型还会对各列的损失求平均，使每段说明文字也必须找到自己的图片。

::: example 三个样本的一批
如果每个正样本对的相似度为 1，其余样本对为 0，且 $\tau=1$，每一行的损失为 $-\ln\big(e/(e+2)\big)\approx0.551$ 纳特。
```check
rounds(-log(E/(E + 2)), "0.551")
```
:::

## 温度与下界 {#bound}

单位向量使每个相似度都落在 $[-1,1]$ 中，所以温度 $\tau$ 决定了 logit $s_{ij}/\tau$ 之间能拉开多远。取 $\tau=0.1$，上面这批数据的 logit 为 10 和 0，每一行的损失降到 $\ln\big(1+2e^{-10}\big)\approx9.08\times10^{-5}$。较小的温度把梯度集中在得分最高的负样本上；温度太小，少数与 $u_i$ 几乎重复的负样本就会主导损失。

期望损失还给出两个视图共享多少信息的下界。用 $X$ 和 $Y$ 表示一个样本对的两侧。它们的**互信息** $I(X;Y)$ 是从它们的联合分布到其边缘分布乘积的 KL 散度，所以它恰好在两个视图相互独立时为零。设每批的 $N$ 个样本对都独立地从联合分布中抽取。对这样的批量上的期望损失 $\mathcal L$，
$$
I(X;Y)\ \ge\ \ln N-\mathcal L.
$$
因为 $\mathcal L\ge0$，右边永远不超过 $\ln N$：$N$ 个候选最多只能证明 $\ln N$ 纳特。这是对比学习方法使用大批量或长负样本队列的原因之一。

::: example 一批数据能证明多少
$N=3$ 时下界至多为 $\ln3\approx1.099$ 纳特，$N=256$ 时至多为 $\ln256\approx5.545$ 纳特。当 $N=256$、期望损失为 $2.0$ 时，可以证明 $I(X;Y)\ge3.545$ 纳特。
```check
rounds(log(1 + 2*exp(-10)), "9.08e-5")
rounds(log(3), "1.099")
rounds(log(256), "5.545")
rounds(log(256) - 2, "3.545")
```
:::

::: compute 一个相似度矩阵的 InfoNCE
对一个 $3\times3$ 余弦相似度矩阵，在两个温度下计算各行损失的平均值。打印出的下界把这个矩阵当作每一批的典型，从而用它的损失代替期望损失。log-sum-exp 按最大的 logit 平移，与[模块 7](module_07_ZH.html#stable) 相同。
```python
from math import exp, log

S = [[0.9, 0.1, -0.2],
     [0.0, 0.8, 0.3],
     [0.2, 0.4, 0.7]]

def info_nce(S, tau):
    losses = []
    for i, row in enumerate(S):
        logits = [s / tau for s in row]
        m = max(logits)
        log_sum = m + log(sum(exp(z - m) for z in logits))
        losses.append(log_sum - logits[i])
    return sum(losses) / len(losses)

for tau in (1.0, 0.1):
    print(f"tau={tau}: loss {info_nce(S, tau):.4f}, bound {log(3) - info_nce(S, tau):.4f}")
```
```output
tau=1.0: loss 0.7173, bound 0.3813
tau=0.1: loss 0.0208, bound 1.0778
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 5](../ai/module_05_ZH.html#s11) 介绍对比学习与自监督学习，在“InfoNCE 是一个分类损失”中计算四个候选的 InfoNCE，并在[实验 5](../ai/module_05_ZH.html#lab5) 中在无标签振动信号上预训练编码器，用线性探测评价它。

[基础模型与预训练系列的模块 15](../llm/module_15_ZH.html#modalities) 用这个损失训练一对 CLIP 式的编码器，并观察检索准确率如何提高。

## 练习 {#exercises}

:::: exercise 更高的温度 {#ex-11-1} ★
对例 11.1 中三个样本的一批，计算 $\tau=0.5$ 时每一行的损失。
::: solution
logit 为 2 和 0，所以损失为 $-\ln\big(e^2/(e^2+2)\big)=\ln\big(1+2e^{-2}\big)\approx0.240$ 纳特。
```check
rounds(-log(exp(2)/(exp(2) + 2)), "0.240")
same(-log(exp(2)/(exp(2) + 2)), log(1 + 2*exp(-2)))
```
:::
::::

:::: exercise 更多负样本 {#ex-11-2} ★★
正样本得分为 1，负样本为 0，$\tau=1$。分别对 $N=3$ 和 $N=101$ 计算损失和下界 $\ln N-\mathcal L$。
::: solution
损失为 $\ln\big(1+(N-1)/e\big)$：$N=3$ 时约为 $0.551$，$N=101$ 时约为 $3.632$。下界分别为 $1.0986-0.5514\approx0.547$ 和 $4.6151-3.6320\approx0.983$ 纳特。负样本越多，损失越大，但可证明的信息量也越大。
```check
L3 = log(1 + 2/E)
L101 = log(1 + 100/E)
rounds(L3, "0.551")
rounds(L101, "3.632")
rounds(log(3) - L3, "0.547")
rounds(log(101) - L101, "0.983")
```
:::
::::

:::: exercise 间隔 {#ex-11-3} ★★★
假设在每一批中，每个正样本在它所在的行中都比每个负样本至少高出一个间隔 $\delta>0$。证明每一行的损失至多为 $\ln\big(1+(N-1)e^{-\delta/\tau}\big)$，并对 $N=256$、$\delta=0.5$、$\tau=0.1$ 计算它。
::: solution
分子分母同除以 $e^{s_{ii}/\tau}$：$\mathcal L_i=\ln\big(1+\sum_{j\ne i}e^{(s_{ij}-s_{ii})/\tau}\big)$。这 $N-1$ 个指数都至多为 $-\delta/\tau$，所以这个和至多为 $(N-1)e^{-\delta/\tau}$，而对数是增函数。代入给定的数，$255e^{-5}\approx1.718$，上界为 $\ln2.718\approx1.000$ 纳特。于是期望损失也至多为 $1.000$，所以这些批量至少能证明 $\ln256-1.000\approx4.545$ 纳特。
```check
bound = log(1 + 255*exp(-5))
rounds(255*exp(-5), "1.718")
rounds(bound, "1.000")
rounds(log(256) - bound, "4.545")
```
:::
::::

## 自测 {#quiz}

```quiz
? 在 InfoNCE 中，什么充当错误的类别？
- [ ] 随机噪声向量
- [x] 这一批中的其他样本
- [ ] 词表中的词元
> 每一行都是在这一批数据上的分类，配对样本是正确类别。

? 当 $\tau$ 减小时，logit 会怎样？
- [x] 彼此拉得更开，使 softmax 更尖锐
- [ ] 彼此靠得更近
- [ ] 不变，因为向量已经归一化
> logit 为 $s_{ij}/\tau$，其中 $s_{ij}\in[-1,1]$。

? 有 $N=64$ 个候选时，这个下界最多能证明多少互信息？
- [ ] $64$ 纳特
- [x] $\ln64\approx4.16$ 纳特
- [ ] 只要损失足够小，多少都可以
> 损失从不为负，所以 $\ln N-\mathcal L\le\ln N$。
```
