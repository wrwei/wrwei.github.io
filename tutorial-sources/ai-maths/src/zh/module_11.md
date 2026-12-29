---
title: 对比学习与 InfoNCE
part: 5
minutes: 70
needs: 模块 3、4 和 7，以及余弦相似度
lead: 让每个样本在一批数据中找出自己的配对，从而学到表示。
goals:
  - 把 InfoNCE 写成对 $N$ 个候选进行分类的交叉熵，并用一小批样本计算损失
  - 说明温度以及归一化为余弦相似度对损失有什么作用
  - 叙述下界 $I(X;Y)\ge\ln N-\mathcal L$，并说明它为什么永远不超过 $\ln N$
---

## 找出配对 {#infonce}

这里用成对的样本学习，无需类别标签。样本对可以是同一张图片的两个增强副本、一张图片和它的说明文字、同一段信号的两个窗口。编码器把每一侧映射成一个向量，损失要求每个样本在这一批的其他样本中认出自己的配对。设有 $N$ 对 $(u_i,v_i)$，每个向量都归一化为单位长度，$u_i$ 与 $v_j$ 的相似度为余弦 $s_{ij}=u_i\cdot v_j$。在温度 $\tau>0$ 下，第 $i$ 行的损失是一个以 $j=i$ 为正确类别的 softmax 交叉熵：
$$
\mathcal L_i=-\ln\frac{e^{s_{ii}/\tau}}{\sum_{j=1}^{N}e^{s_{ij}/\tau}}.
$$
**InfoNCE** 对各行的 $\mathcal L_i$ 求平均。它与[模块 4](module_04_ZH.html#loss) 中预测下一个词元的交叉熵损失形式相同，这里把一批候选当作词表。样本对 $(u_i,v_i)$ 是第 $i$ 行的**正样本**，其余 $N-1$ 个样本是它的**负样本**。匹配图片与说明文字的模型还会对各列的损失求平均，使每段说明文字也必须找到自己的图片。

::: example 一个包含三对样本的批次
如果每个正样本对的相似度为 1，其余样本对为 0，且 $\tau=1$，每一行的损失为 $-\ln\big(e/(e+2)\big)\approx0.551$ 纳特。
```check
rounds(-log(E/(E + 2)), "0.551")
```
:::

## 温度与下界 {#bound}

单位向量使每个相似度都落在 $[-1,1]$ 中，所以温度 $\tau$ 决定了 logit $s_{ij}/\tau$ 之间能拉开多远。取 $\tau=0.1$，上面这批数据的 logit 为 10 和 0，每一行的损失降到 $\ln\big(1+2e^{-10}\big)\approx9.08\times10^{-5}$。记第 $i$ 行的 softmax 概率为 $p_{ij}$。对负样本（$j\ne i$），对分母的对数求导可得 $\partial\mathcal L_i/\partial s_{ij}=p_{ij}/\tau$。因此同一行内各负样本的梯度权重之比等于相应 $e^{s_{ij}/\tau}$ 的比值。得分不同时，降低温度会增大最高分负样本的相对权重。如果正样本以固定的差距领先，那么当 $\tau\to0$ 时，所有负样本的梯度都趋于零。

由期望损失还可得到两个视图之间互信息的下界。用 $X$ 和 $Y$ 表示一个样本对的两侧。它们的**互信息** $I(X;Y)$ 是从它们的联合分布到其边缘分布乘积的 KL 散度，所以它恰好在两个视图相互独立时为零。固定一个只以单个 $X$ 和单个 $Y$ 为输入的打分函数。设每批的 $N$ 个样本对都独立地从联合分布中抽取。对按上述方式抽取的批次取平均，记期望损失为 $\mathcal L$，则
$$
I(X;Y)\ \ge\ \ln N-\mathcal L.
$$
下面在有限取值的情形下证明。把真正的配对样本放在 $N$ 个候选中均匀随机选出的位置 $J$。给定 $J=j$，从联合分布中抽取 $(X,Y_j)$，再从 $Y$ 的边缘分布中独立抽取其余候选。记 $Z=(X,Y_1,\ldots,Y_N)$，$P_j$ 为给定 $J=j$ 时 $Z$ 的分布，$P$ 为这些分布的平均，$R$ 为保持各边缘分布不变且所有分量独立时的分布。在 $D_{\rm KL}(P_j\|R)$ 中，独立候选的因子相消。在 $P_j$ 的支撑集上拆开 $\ln(P_j/R)=\ln(P_j/P)+\ln(P/R)$，得到
$$
I(X;Y)=\frac1N\sum_j D_{\rm KL}(P_j\|R)=I(J;Z)+D_{\rm KL}(P\|R)\ge\ln N-H(J\mid Z).
$$
这里 $I(J;Z)=H(J)-H(J\mid Z)$，而 $J$ 均匀分布，所以 $H(J)=\ln N$。期望分类损失 $\mathcal L$ 是给定 $Z$ 时预测 $J$ 的交叉熵，因此至少为条件熵 $H(J\mid Z)$。每个位置使用同一个打分函数，随机改变配对样本的位置不影响期望损失。下界得证。

因为 $\mathcal L\ge0$，下界至多为 $\ln N$。增大批量可以提高这个上限。单批观测给出的样本损失可能与期望损失不同。

::: example 由期望损失能推得多大的互信息下界
$N=3$ 时下界至多为 $\ln3\approx1.099$ 纳特，$N=256$ 时至多为 $\ln256\approx5.545$ 纳特。当 $N=256$、期望损失为 $2.0$ 时，可以证明 $I(X;Y)\ge3.545$ 纳特。
```check
rounds(log(1 + 2*exp(-10)), "9.08e-5")
rounds(log(3), "1.099")
rounds(log(256), "5.545")
rounds(log(256) - 2, "3.545")
```
:::

::: compute 一个相似度矩阵的 InfoNCE
对一个 $3\times3$ 余弦相似度矩阵，在两个温度下计算各行损失的平均值。程序打印的批量统计量 $\ln N-\mathcal L_{\rm batch}$ 是对不等式右端的估计。单个矩阵无法证明总体互信息的下界。log-sum-exp 按最大的 logit 平移，与[模块 7](module_07_ZH.html#stable) 相同。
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
    print(f"tau={tau}: loss {info_nce(S, tau):.4f}, batch statistic {log(3) - info_nce(S, tau):.4f}")
```
```output
tau=1.0: loss 0.7173, batch statistic 0.3813
tau=0.1: loss 0.0208, batch statistic 1.0778
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 5](../ai/module_05_ZH.html#s11) 介绍对比学习与自监督学习，在“InfoNCE 是一个分类损失”中计算四个候选的 InfoNCE，并在[实验 5](../ai/module_05_ZH.html#lab5) 中用无标签振动信号预训练编码器，再用线性探测评估所学的表示。

[基础模型与预训练系列的模块 15](../llm/module_15_ZH.html#modalities) 用这个损失训练一对 CLIP 式的编码器，并观察检索准确率如何提高。

## 练习 {#exercises}

:::: exercise 温度减半 {#ex-11-1} ★
对例 11.1 中的三对样本，计算 $\tau=0.5$ 时每一行的损失。
::: solution
logit 为 2 和 0，所以损失为 $-\ln\big(e^2/(e^2+2)\big)=\ln\big(1+2e^{-2}\big)\approx0.240$ 纳特。
```check
rounds(-log(exp(2)/(exp(2) + 2)), "0.240")
same(-log(exp(2)/(exp(2) + 2)), log(1 + 2*exp(-2)))
```
:::
::::

:::: exercise 更多负样本 {#ex-11-2} ★★
正样本得分为 1，负样本为 0，$\tau=1$。分别对 $N=3$ 和 $N=101$ 计算批量损失和统计量 $\ln N-\mathcal L_{\rm batch}$。
::: solution
损失为 $\ln\big(1+(N-1)/e\big)$：$N=3$ 时约为 $0.551$，$N=101$ 时约为 $3.632$。统计量分别为 $1.0986-0.5514\approx0.547$ 和 $4.6151-3.6320\approx0.983$ 纳特。负样本越多，损失越大，而 $\ln N$ 增长得更快。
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
假设在给定的一批中，每个正样本在它所在的行中都比每个负样本至少高出一个间隔 $\delta>0$。证明每一行的损失至多为 $\ln\big(1+(N-1)e^{-\delta/\tau}\big)$，并取 $N=256$、$\delta=0.5$、$\tau=0.1$，计算这个上界。
::: solution
分子分母同除以 $e^{s_{ii}/\tau}$：$\mathcal L_i=\ln\big(1+\sum_{j\ne i}e^{(s_{ij}-s_{ii})/\tau}\big)$。这 $N-1$ 个指数都至多为 $-\delta/\tau$，所以这个和至多为 $(N-1)e^{-\delta/\tau}$，而对数是增函数。代入给定的数，$255e^{-5}\approx1.718$，上界为 $B=\ln(1+255e^{-5})\approx1.000$ 纳特。若另能证明期望损失满足 $\mathcal L\le B$，则由互信息下界可得 $I(X;Y)\ge\ln256-B\approx4.545$ 纳特。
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

? 对两个固定且不同的相似度，当 $\tau$ 减小时，相应的 logit 会怎样？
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
