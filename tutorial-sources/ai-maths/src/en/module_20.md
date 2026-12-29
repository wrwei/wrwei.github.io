---
title: Counting FLOPs, bytes and time
part: 8
minutes: 80
needs: Matrix multiplication, and Module 19
lead: Estimate the compute, memory and time of training and serving before running anything.
goals:
  - Count the FLOPs of a matrix product, $2mnk$, and of training a transformer, about $6N$ per token for $N$ parameters
  - Count the bytes of weights, optimiser states and the KV cache, and compute an arithmetic intensity
  - Use the roofline model to decide whether a step is compute-bound or bandwidth-bound, and bound the speed of decoding by the memory bandwidth
---

## Operations {#flops}

Multiplying an $m\times k$ matrix by a $k\times n$ matrix computes $mn$ dot products of length $k$: $mnk$ multiplications and $mn(k-1)$ additions in the direct formula. We count each multiply–accumulate as two **FLOPs** (floating-point operations), giving the conventional $2mnk$ FLOPs. A layer with a $d_{\rm out}\times d_{\rm in}$ weight matrix applied to one token costs $2d_{\rm in}d_{\rm out}$ FLOPs, two per weight. For a dense transformer, the weight matrix products in the forward pass cost about $2N$ FLOPs per token, where $N$ counts the weights in its matrix products. The backward pass needs gradients with respect to both the activations and the weights, which costs about twice the forward pass. Training on $D$ tokens thus costs about
$$
C\approx6ND\ \text{FLOPs}.
$$
Attention adds a term that grows with the context length: with $L$ layers of width $d$, a token attending to $t$ positions including itself costs about $4Ldt$ forward FLOPs for scores and weighted sums. Averaging $t=1,\ldots,T$ over a causal sequence gives $2Ld(T+1)\approx2LdT$ for large $T$. The $6ND$ shortcut leaves it out. Dividing $C$ by the sustained rate, the number of devices times their peak rate times the **model FLOPs utilisation** (the fraction of peak achieved), gives the training time.

::: example A small model's budget
A 135-million-parameter model trained on $2\times10^{12}$ tokens needs $6\times1.35\times10^8\times2\times10^{12}=1.62\times10^{21}$ FLOPs. A GPU with a peak throughput of 989 TFLOP/s, running at 40% utilisation, would take about 47 days.
```check
C = 6*135*10**6*2*10**12
rounds(C, "1.62e21")
rounds(C/(Rational(2,5)*989*10**12)/86400, "47")
```
:::

## Bytes and the roofline {#roofline}

Training with Adam in mixed precision keeps about **16 bytes per parameter** of model states, before any activations: bf16 weights and gradients (2 bytes each), and fp32 master weights and two fp32 moments (4 bytes each). Serving keeps the weights, 2 bytes each in bf16, and a **KV cache**. For each token, each of the $L$ layers stores a key vector and a value vector for each of its $n_{\rm kv}$ key–value heads, each with $d_{\rm head}$ entries of $b$ bytes:
$$
k=2\,L\,n_{\rm kv}\,d_{\rm head}\,b\ \text{bytes per token},\qquad M_{\rm KV}=k\,T\,B
$$
for $T$ tokens in each of $B$ sequences.

Moving bytes takes time too. The **arithmetic intensity** of an operation is $I=F/M$, its FLOPs per byte moved between memory and the compute units. A device with peak $P_{\rm peak}$ FLOP/s and memory bandwidth $\mathrm{BW}$ bytes/s reaches at most
$$
P(I)=\min\big(P_{\rm peak},\ I\cdot\mathrm{BW}\big),\qquad I^*=\frac{P_{\rm peak}}{\mathrm{BW}}.
$$
In the roofline model operations below the **ridge point** $I^*$ are **bandwidth-bound**; operations above it are **compute-bound**. A bf16 $d\times d$ weight matrix applied to $B$ vectors does $2Bd^2$ FLOPs, and, assuming one transfer per element, moves $2d^2$ bytes of weights and $4Bd$ bytes of inputs and outputs. Its intensity is therefore $I=Bd/(d+2B)$ FLOP/byte: about $B$ while $B$ is much smaller than $d$, and never more than $d/2$. Consider dense single-sequence decoding ($B=1$) with weights and cache streamed from device memory at each step. Ignoring the new cache write and other traffic, each token takes at least $(W+kt)/\mathrm{BW}$ seconds for $W$ bytes of weights and a cache of $t$ tokens at $k$ bytes each. In the ideal batched case, one read of each weight serves all $B$ sequences.

::: example The KV cache and the ridge
Llama-3.1-8B has $L=32$, $n_{\rm kv}=8$ and $d_{\rm head}=128$. In bf16 its cache is $2\times32\times8\times128\times2=131{,}072$ bytes per token, so 4,096 tokens take $0.537$ GB per sequence. For the H100 SXM example, use a dense bf16 Tensor Core peak of $P_{\rm peak}=989$ TFLOP/s and $\mathrm{BW}=3.35$ TB/s, so its ridge point is $989/3.35\approx295$ FLOP/byte, far above the roughly 1 FLOP/byte of a single-sequence bf16 weight product.
```check
k = 2*32*8*128*2
same(k, 131072)
rounds(k*4096/Integer(10)**9, "0.537")
rounds(Rational(989, 1)/Rational(335, 100), "295")
```
:::

::: widget name=roofline
Keep the H100 and $B=1$: the point sits far down the sloping, bandwidth-bound part of the roof. Raise the batch until the readout first switches to compute-bound. The slider can skip over the exact corner. Then switch to the L4 and to $d=1024$. Why does the batch that reaches the ridge change, and why can the point no longer climb past $I=512$?
:::

::: compute A planning calculator
Estimate a training budget, the model states of an 8-billion-parameter model, a KV cache, and each device's ridge point and single-sequence decode limit for 16 GB of weights. We ignore cache traffic in this optimistic limit and use decimal GB and TB.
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

## In the AI series {#ai}

[Module 2](../ai/module_02_EN.html#s2) of the AI series counts parameters, FLOPs and memory for a small network, and [Module 3](../ai/module_03_EN.html#s4) does the same for convolutions. [Module 8](../ai/module_08_EN.html#s1) fixes one FLOP convention and converts compute into elapsed time, then [accounts for memory](../ai/module_08_EN.html#s8) at 16 bytes per parameter. [Module 10](../ai/module_10_EN.html#s2) develops the roofline model, [the KV cache](../ai/module_10_EN.html#s3) and [the numbers on a datasheet](../ai/module_10_EN.html#s4).

[Module 10 of the Foundation Models and Pre-training series](../llm/module_10_EN.html#chinchilla) splits a compute budget between parameters and tokens, and [its Module 12](../llm/module_12_EN.html#bill) turns FLOPs into GPU-hours and energy.

[Module 1 of the GPU Kernels with Triton series](../triton/module_01_EN.html#roofline) turns the bytes an elementwise kernel moves into a roofline time: SwiGLU's activation for 4,096 tokens of Llama 3 8B needs at least 105 µs on an H100 as one fused kernel and 280 µs as three eager ones. [Its Module 9](../triton/module_09_EN.html#roofline) predicts every kernel of its Modules 1 to 8 on the rooflines of an A100, an H100 and a B200, and reads a measured time as a fraction of the prediction.

## Exercises {#exercises}

:::: exercise One product {#ex-20-1} ★
How many FLOPs does multiplying a $512\times1024$ matrix by a $1024\times256$ matrix take?
::: solution
$2\times512\times1024\times256=268{,}435{,}456\approx2.68\times10^8$.
```check
same(2*512*1024*256, 268435456)
rounds(2*512*1024*256, "2.68e8")
```
:::
::::

:::: exercise A smaller cache {#ex-20-2} ★★
Qwen2.5-7B has $L=28$, $n_{\rm kv}=4$ and $d_{\rm head}=128$. Compute its bf16 KV cache per token, at 4,096 tokens, and for 32 such sequences.
::: solution
$2\times28\times4\times128\times2=57{,}344$ bytes per token, $0.235$ GB at 4,096 tokens, and $7.52$ GB for 32 sequences. With half the KV heads and 28 layers instead of 32, it needs $7/16$ of Llama-3.1-8B's cache per token.
```check
k = 2*28*4*128*2
same(k, 57344)
rounds(k*4096/Integer(10)**9, "0.235")
rounds(32*k*4096/Integer(10)**9, "7.52")
same(Rational(k, 131072), Rational(7, 16))
```
:::
::::

:::: exercise Where decoding sits {#ex-20-3} ★★★
For the L4 use a dense bf16 Tensor Core peak of 121 TFLOP/s and a bandwidth of 0.300 TB/s. Is single-sequence decoding compute-bound or bandwidth-bound on it? About what batch would bring a $4096\times4096$ bf16 weight product to the ridge, and why does standard multi-head attention with separate bf16 caches stay bandwidth-bound even then?
::: solution
The ridge is $121/0.3\approx403$ FLOP/byte, while a matrix–vector product has intensity about 1: deeply bandwidth-bound. The weight products have intensity $Bd/(d+2B)$, about $B$ for small batches. At $d=4096$ the continuous crossing is $B=I^*d/(d-2I^*)\approx502.25$, so the first integer batch at or above the ridge is 503. Each sequence reads its own KV cache. For a single query position with one KV head per query head, each cached key and value pair of width $d_{\rm head}$ supplies about $4d_{\rm head}$ FLOPs for $4d_{\rm head}$ bytes, roughly 1 FLOP/byte even at that batch size.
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

## Check yourself {#quiz}

```quiz
? How many FLOPs does a $d\times d$ matrix applied to one vector take?
- [ ] $d$
- [x] $2d^2$
- [ ] $d^3$
> $d^2$ multiplications and about as many additions.

? What does the estimate $6ND$ leave out?
- [x] Attention's scores and weighted sums, which grow with the context
- [ ] The backward pass
- [ ] The feed-forward weights
> $6ND$ counts two FLOPs per weight forward and four backward, for every token; attention adds a term that grows with the context length.

? Why is the streamed bf16 matrix–vector product for a single sequence bandwidth-bound?
- [ ] The softmax is expensive
- [x] Each token reads every weight once but does only about two FLOPs with it, far below the ridge point
- [ ] The KV cache is stored in fp8
> Its arithmetic intensity is about 1 FLOP/byte; ridge points are in the hundreds.
```
