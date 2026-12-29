---
title: 计算 FLOPs、字节与时间
part: 8
minutes: 80
needs: 矩阵乘法和模块 19
lead: 在运行模型之前，先估算训练和推理服务所需的计算量、内存和时间。
goals:
  - 估算矩阵乘法的运算量（$2mnk$ FLOPs）以及训练含 $N$ 个参数的 Transformer 时每个词元的运算量（约 $6N$ FLOPs）
  - 计算权重、优化器状态和 KV 缓存的字节数，并计算算术强度
  - 用屋顶线模型判断一步是计算受限还是带宽受限，并用内存带宽给解码速度定界
---

## 运算量 {#flops}

$m\times k$ 矩阵乘以 $k\times n$ 矩阵，要计算 $mn$ 个长度为 $k$ 的点积：直接展开有 $mnk$ 次乘法和 $mn(k-1)$ 次加法。依照惯例，把每次乘加计为两次**浮点运算**（FLOPs），共计 $2mnk$ 次。一个 $d_{\rm out}\times d_{\rm in}$ 权重矩阵作用于一个词元，花费 $2d_{\rm in}d_{\rm out}$ 次 FLOPs，每个权重对应一次乘法和一次累加。所以对稠密 Transformer，前向传播中的权重矩阵乘法每个词元约需 $2N$ 次 FLOPs，其中 $N$ 统计矩阵乘法中的权重。反向传播要求出对激活和对权重两者的梯度，代价约为前向的两倍。因此在 $D$ 个词元上训练约需
$$
C\approx6ND\ \text{次 FLOPs}.
$$
注意力还会增加一项随上下文长度增长的计算：有 $L$ 层、宽度为 $d$ 时，一个词元若关注包括自身在内的 $t$ 个位置，其分数和加权和的前向计算约需 $4Ldt$ 次 FLOPs。在因果序列上对 $t=1,\ldots,T$ 取平均，得到 $2Ld(T+1)$，$T$ 较大时约为 $2LdT$。$6ND$ 这个简便公式不包含它。把 $C$ 除以持续速率，即设备数乘以峰值速率再乘以**模型 FLOPs 利用率**（实际达到的峰值比例），就得到训练时间。

::: example 一个小模型的预算
一个 1.35 亿参数的模型在 $2\times10^{12}$ 个词元上训练，需要 $6\times1.35\times10^8\times2\times10^{12}=1.62\times10^{21}$ 次 FLOPs。一块峰值 989 TFLOP/s 的 GPU 以 40% 的利用率运行，大约需要 47 天。
```check
C = 6*135*10**6*2*10**12
rounds(C, "1.62e21")
rounds(C/(Rational(2,5)*989*10**12)/86400, "47")
```
:::

## 字节与屋顶线 {#roofline}

用 Adam 做混合精度训练时，模型状态每个参数约占 **16 个字节**，尚未计入任何激活：bf16 的权重和梯度（各 2 个字节），以及 fp32 的主权重和两个 fp32 矩估计值（各 4 个字节）。服务时保存权重（bf16 下每个 2 个字节）和 **KV 缓存**。对每个词元，$L$ 层中的每一层都为它的 $n_{\rm kv}$ 个键值头各存储一个键向量和一个值向量，每个向量有 $d_{\rm head}$ 个元素，每个元素 $b$ 个字节：
$$
k=2\,L\,n_{\rm kv}\,d_{\rm head}\,b\ \text{字节/词元},\qquad M_{\rm KV}=k\,T\,B,
$$
其中 $T$ 是每个序列的词元数，$B$ 是序列数。

搬运字节也要花时间。一个运算的**算术强度** $I=F/M$ 是它在内存与计算单元之间每搬运一个字节所做的 FLOPs。峰值为 $P_{\rm peak}$ FLOP/s、内存带宽为 $\mathrm{BW}$ 字节/秒的设备至多达到
$$
P(I)=\min\big(P_{\rm peak},\ I\cdot\mathrm{BW}\big),\qquad I^*=\frac{P_{\rm peak}}{\mathrm{BW}}.
$$
在屋顶线模型中，低于**脊点** $I^*$ 的运算是**带宽受限**的；高于它的是**计算受限**的。一个 bf16 的 $d\times d$ 权重矩阵作用于 $B$ 个向量，做 $2Bd^2$ 次 FLOPs，若每个元素只搬运一次，则搬运 $2d^2$ 字节的权重和 $4Bd$ 字节的输入输出。因此它的强度为 $I=Bd/(d+2B)$ FLOP/字节：当 $B$ 远小于 $d$ 时约为 $B$，并且永远不超过 $d/2$。对稠密模型解码单个序列（$B=1$）时，假设每一步都要从显存读取全部权重和缓存。忽略写入新缓存项及其他流量。对于 $W$ 字节的权重和一个含 $t$ 个词元、每个 $k$ 字节的缓存，每个词元至少需要 $(W+kt)/\mathrm{BW}$ 秒。在理想的批处理情形下，每个权重只需读取一次，就能供全部 $B$ 个序列使用。

::: example KV 缓存与脊点
Llama-3.1-8B 有 $L=32$、$n_{\rm kv}=8$、$d_{\rm head}=128$。在 bf16 下它的缓存为每个词元 $2\times32\times8\times128\times2=131{,}072$ 字节，所以 4,096 个词元每个序列占 $0.537$ GB。取 H100 SXM 的稠密 bf16 Tensor Core 峰值 $P_{\rm peak}=989$ TFLOP/s、$\mathrm{BW}=3.35$ TB/s，则它的脊点为 $989/3.35\approx295$ FLOP/字节，远高于单序列解码中 bf16 权重乘积约为 1 FLOP/字节的强度。
```check
k = 2*32*8*128*2
same(k, 131072)
rounds(k*4096/Integer(10)**9, "0.537")
rounds(Rational(989, 1)/Rational(335, 100), "295")
```
:::

::: widget name=roofline
保持 H100 和 $B=1$：图上的点位于斜线段下部，此时带宽限制了性能。增大批量，直到读数第一次变为计算受限。滑块可能跳过精确的拐角位置。然后切换到 L4，并把 $d$ 设为 1024。为什么到达脊点所需的批量变了？为什么算术强度始终无法超过 $I=512$？
:::

::: compute 规划计算器
估算一个训练预算、一个 80 亿参数模型的模型状态、一个 KV 缓存，以及每种设备的脊点和对 16 GB 权重的单序列解码上限。这里的乐观上限忽略缓存流量，GB 和 TB 均采用十进制。
```python
def training_flops(params, tokens):
    return 6 * params * tokens

def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_value=2):
    return 2 * layers * kv_heads * head_dim * bytes_per_value

devices = {"H100 SXM": (989e12, 3.35e12), "A100 80GB SXM": (312e12, 2.039e12), "L4": (121e12, 0.300e12)}

print(f"training compute: {training_flops(135e6, 2e12):.3g} FLOPs")
print(f"model states for 8.03e9 parameters: {16 * 8.03e9 / 1e9:.1f} GB")
k = kv_bytes_per_token(32, 8, 128)
print(f"KV cache: {k:,} bytes per token, {k * 4096 / 1e9:.3f} GB at 4,096 tokens")
for name, (peak, bw) in devices.items():
    print(f"{name}: ridge {peak / bw:.0f} FLOP/byte, at most {bw / 16e9:.4f} tokens/s for 16 GB of weights")
```
```output
training compute: 1.62e+21 FLOPs
model states for 8.03e9 parameters: 128.5 GB
KV cache: 131,072 bytes per token, 0.537 GB at 4,096 tokens
H100 SXM: ridge 295 FLOP/byte, at most 209.3750 tokens/s for 16 GB of weights
A100 80GB SXM: ridge 153 FLOP/byte, at most 127.4375 tokens/s for 16 GB of weights
L4: ridge 403 FLOP/byte, at most 18.7500 tokens/s for 16 GB of weights
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 2](../ai/module_02_ZH.html#s2) 为一个小型网络统计参数、FLOPs 和内存，[模块 3](../ai/module_03_ZH.html#s4) 对卷积做同样的统计。[模块 8](../ai/module_08_ZH.html#s1) 统一了 FLOP 计数约定并把计算量换算为时间，随后以每个参数 16 个字节[核算内存](../ai/module_08_ZH.html#s8)。[模块 10](../ai/module_10_ZH.html#s2) 发展了屋顶线模型、[KV 缓存](../ai/module_10_ZH.html#s3)以及[规格表上的数字](../ai/module_10_ZH.html#s4)。

[基础模型与预训练系列的模块 10](../llm/module_10_ZH.html#chinchilla) 在参数与词元之间分配计算预算，[模块 12](../llm/module_12_ZH.html#bill) 则把浮点运算次数换算成 GPU 小时和能耗。

[用 Triton 编写 GPU kernel 系列的模块 1](../triton/module_01_ZH.html#roofline) 把一个逐元素 kernel 搬运的字节数换算成屋顶线时间：对 Llama 3 8B 的 4,096 个词元，SwiGLU 的激活写成一个融合 kernel 在 H100 上至少需要 105 µs，写成三个 eager kernel 则需要 280 µs。[模块 9](../triton/module_09_ZH.html#roofline) 在 A100、H100 和 B200 的屋顶线上预测该系列模块 1 至 8 中的每个 kernel，并用实测时间与预测时间之比衡量两者的差距。

## 练习 {#exercises}

:::: exercise 一次乘积 {#ex-20-1} ★
$512\times1024$ 矩阵乘以 $1024\times256$ 矩阵需要多少次 FLOPs？
::: solution
$2\times512\times1024\times256=268{,}435{,}456\approx2.68\times10^8$。
```check
same(2*512*1024*256, 268435456)
rounds(2*512*1024*256, "2.68e8")
```
:::
::::

:::: exercise 更小的缓存 {#ex-20-2} ★★
Qwen2.5-7B 有 $L=28$、$n_{\rm kv}=4$、$d_{\rm head}=128$。计算它在 bf16 下每个词元的 KV 缓存、4,096 个词元时的缓存，以及 32 个这样的序列的缓存。
::: solution
每个词元 $2\times28\times4\times128\times2=57{,}344$ 字节，4,096 个词元时 $0.235$ GB，32 个序列时 $7.52$ GB。它只有一半的 KV 头，层数是 28 而不是 32，所以每个词元所需的缓存是 Llama-3.1-8B 的 $7/16$。
```check
k = 2*28*4*128*2
same(k, 57344)
rounds(k*4096/Integer(10)**9, "0.235")
rounds(32*k*4096/Integer(10)**9, "7.52")
same(Rational(k, 131072), Rational(7, 16))
```
:::
::::

:::: exercise 解码位于何处 {#ex-20-3} ★★★
取 L4 的稠密 bf16 Tensor Core 峰值为 121 TFLOP/s，带宽为 0.300 TB/s。在它上面，单序列解码是计算受限还是带宽受限？大约多大的批量能让一个 $4096\times4096$ 的 bf16 权重乘积到达脊点？为什么即使那时使用独立 bf16 缓存的标准多头注意力仍然是带宽受限的？
::: solution
脊点为 $121/0.3\approx403$ FLOP/字节，而矩阵向量乘积的强度约为 1：严重带宽受限。权重乘积的强度为 $Bd/(d+2B)$，小批量时约为 $B$。取 $d=4096$，连续解为 $B=I^*d/(d-2I^*)\approx502.25$，所以首次达到或超过脊点的整数批量是 503。每个序列都读取自己的 KV 缓存。对单个查询位置，若每个查询头对应一个独立的键值头，每对宽度为 $d_{\rm head}$ 的缓存键和值占 $4d_{\rm head}$ 字节，约用于 $4d_{\rm head}$ 次 FLOPs。即使在这个批量下，强度仍约为 1 FLOP/字节。
```check
rounds(Rational(121, 1)/Rational(3, 10), "403")
d = 4096
I1 = Rational(2*d*d, 2*d*d + 4*d)
holds(I1 < 1)
rounds(I1, "0.9995")
same(I1, Rational(d, d + 2))
ridge = Rational(1210, 3)
B_ridge = ridge*d/(d - 2*ridge)
rounds(B_ridge, "502.25")
holds(502 < B_ridge)
holds(B_ridge < 503)
same(B_ridge*d/(d + 2*B_ridge), ridge)
```
:::
::::

## 自测 {#quiz}

```quiz
? $d\times d$ 矩阵作用于一个向量需要多少次 FLOPs？
- [ ] $d$
- [x] $2d^2$
- [ ] $d^3$
> $d^2$ 次乘法和大致同样多次加法。

? 估算式 $6ND$ 没有包含什么？
- [x] 注意力的分数和加权和，它们随上下文增长
- [ ] 反向传播
- [ ] 前馈网络的权重
> $6ND$ 对每个词元的每个权重计前向两次、反向四次 FLOPs；注意力还会增加一项随上下文长度增长的计算。

? 为什么单序列解码中从显存逐个读入 bf16 权重的矩阵向量乘法是带宽受限的？
- [ ] softmax 很昂贵
- [x] 每个词元把每个权重读一遍，却只用它做大约两次 FLOPs，远低于脊点
- [ ] KV 缓存以 fp8 存储
> 它的算术强度约为 1 FLOP/字节；而该设备脊点处的算术强度为每字节数百次浮点运算。
```
