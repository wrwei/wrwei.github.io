---
title: Planning a run
part: 3
minutes: 90
needs: [Foundation Models Modules 10](../llm/module_10_EN.html), [12](../llm/module_12_EN.html) and [20](../llm/module_20_EN.html); this series' Module 4 helps
lead: Turn a budget into a plan for a pretraining run, from the model and its tokens to memory, layout, time, money, checkpoints, evaluations and risks, worked for a 124M and a 1B model.
goals:
  - Estimate how many tokens a budget can buy, and when to train a smaller model for longer. Under the assumptions here, eight H100s can train a 1B model on about 200 billion tokens in a week
  - Plan the memory of each GPU, choose a parallel layout, and say why tensor parallelism stays inside a node
  - Schedule a run's throughput, GPU-hours, cost, checkpoints and evaluations, and keep a risk register
---

A pretraining run spends its budget whether the plan behind it was right or not, and the planning is cheap: it is arithmetic. The formulas are Foundation Models': the compute-optimal split of [Foundation Models, Module 10](../llm/module_10_EN.html#chinchilla), the memory and the bill of [Module 12](../llm/module_12_EN.html#memory), the checkpoint interval of [Module 20](../llm/module_20_EN.html#operations). The assumptions are a GPU's peak rate, its memory, its price and the share of its peak the run will sustain. A plan states each assumption, derives every number from them, and names the measurement that will replace each assumption once the run starts. This lesson writes two plans: one for the capstone's 124-million-parameter model (Module 12), trained on 10 billion tokens so that it can be set beside published reproductions of GPT-2 small, and one for a 1-billion-parameter model on what one 8-GPU node can train in a week. Both fit on one node. The compute block, a planning calculator in plain Python, prints them in full.

## From a budget to tokens {#budget}

A budget becomes tokens in three steps. Money divided by the price of a GPU-hour gives GPU-hours, $H$. GPU-hours become FLOPs through the GPU's peak rate $P$ and the share of it the run sustains, its MFU ([Foundation Models, Module 12](../llm/module_12_EN.html#bill)). FLOPs become tokens through the cost of one token, $f$:
$$
D=\frac{3600\,H\,P\,\text{MFU}}{f}.
$$
For $f$ use the project's `flops_per_token()` in `core.py`. Count 6 FLOPs per multiplying weight for training, including the tied output projection and excluding the embedding lookup. Add $12LdT$ for the attention scores and weighted values. This is the dense attention convention used for [PaLM's MFU](https://arxiv.org/abs/2204.02311). It counts a full square even if a causal kernel skips the upper triangle. The `estimate_mfu` function in nanoGPT uses a similar count. The shortcut $6N$ omits the attention term, which adds 15.3% to the 124M model's weight term at $T=1{,}024$ and 17.2% to the 1B model's at $T=2{,}048$. Use the same counting convention for the assumed MFU and for the cost per token.

The other assumptions are the hardware's and the price:

| GPU | Dense bf16 peak | Memory | Assumed price |
|---|---|---|---|
| A100 80GB | 312 TFLOP/s | 80 GB | USD 1.75 per GPU-hour |
| H100 80GB | 989 TFLOP/s | 80 GB | USD 2.50 per GPU-hour |

These are nominal dense bf16 Tensor Core rates for the 80 GB SXM variants. Sparse rates and the rates of other variants can differ. Here GB means $10^9$ bytes. The A100 price comes from [llm.c's GPT-2 small script](https://github.com/karpathy/llm.c/blob/master/scripts/run_gpt2_124M.sh), which uses USD 14 per hour for eight GPUs. The H100 price is an illustrative December 2026 assumption shared with AI Module 8. Replace both prices with dated quotes for the intended hardware before committing a budget.

Start by measuring MFU. The llm.c script estimates 300 ms per GPT-2 small step on eight A100s, implying about 60% MFU (Exercise 9.1). From [TinyLlama's reported GPU-hours](https://arxiv.org/abs/2401.02385) we infer 56.5% for its 1.1-billion-parameter decoder on A100s. Neither figure transfers directly to an H100. Even one kernel can behave differently. [FlashAttention-2](https://arxiv.org/abs/2307.08691) reached up to 73% of the A100's peak in its forward pass, while the [FlashAttention-3 paper](https://arxiv.org/abs/2407.08608) reports 35% for FlashAttention-2 on H100. Kernel utilisation and end-to-end training MFU measure different work. Both plans assume 40% MFU and show the costs at 30% to 60%. Use Module 3's measurements over the first hundred steps, separating compilation and warmup from sustained throughput.

::: example TinyLlama's utilisation
TinyLlama has $L=22$ blocks of width $d=2{,}048$, with 32 heads of 64 and $h_{kv}=4$ key-value heads, so keys and values have width $d_{kv}=256$; a SwiGLU width $d_{\rm ff}=5{,}632$; a vocabulary of 32,000 with separate input and output matrices; and $T=2{,}048$. A block has $2d^2+2d\,d_{kv}+3d\,d_{\rm ff}=44{,}040{,}192$ multiplying weights. With two norms per block, the two 32,000 × 2,048 matrices and the final norm, the model has 1,100,048,384 parameters, the paper's 1.1 billion. A token costs $6\times(22\times44{,}040{,}192+65{,}536{,}000)+12\times22\times2{,}048\times2{,}048=7{,}313{,}817{,}600$ FLOPs. The paper reports 3,456 GPU-hours per 300 billion tokens: 24,113 tokens per second per GPU, its quoted 24,000, and $1.76\times10^{14}$ FLOP/s, 56.5% of the A100's 312 TFLOP/s.
```check
blkT_ = 2*2048**2 + 2*2048*256 + 3*2048*5632
same(2048//32*4, 256)
same(blkT_, 44040192)
same(32000*2048, 65536000)
same(22*(blkT_ + 2*2048) + 2*32000*2048 + 2048, 1100048384)
fT_ = 6*(22*blkT_ + 32000*2048) + 12*22*2048*2048
same(fT_, 7313817600)
rateT_ = Rational(300*10**9, 3456*3600)
rounds(rateT_, "24113")
rounds(rateT_*fT_/10**14, "1.76")
rounds(rateT_*fT_/(312*10**12)*100, "56.5")
```
:::

With the cost of a token known, the split between parameters and tokens follows Foundation Models. In Chinchilla's convention, $C\approx6ND$, about 20 tokens per parameter is a planning approximation to the compute-optimal split ([Foundation Models, Module 10](../llm/module_10_EN.html#chinchilla)). Since $6N\times20N=120N^2$, a budget of $C$ FLOPs buys about
$$
N_{\rm opt}=\sqrt{C/120}
$$
parameters. When inference dominates lifetime cost, it can pay to train a smaller model beyond its compute-optimal token budget. Such a model is **over-trained** relative to that budget. With a KV cache, the dense weight multiplications cost about $2N$ FLOPs per generated token, plus attention over the context ([Foundation Models, Module 10](../llm/module_10_EN.html#beyond)). A plan can start from either end. **Tokens first**: the capstone's model has GPT-2 small's size and trains on 10 billion tokens, so that its loss and benchmark scores can be set beside published reproductions, and the plan says what that costs. **Budget first**: the 1B plan has one 8-GPU node for a week, and says how many tokens that buys.

Reserve 20% of the budget for smoke tests, the small-width learning-rate sweep (Module 4), restarts and shortfalls in throughput. For the global batch, [Brown and others (2020)](https://arxiv.org/abs/2005.14165) report 0.5 million tokens per step for 125 million parameters and 1 million for 1.3 billion. The plans use $2^{19}=524{,}288$ and $2^{20}=1{,}048{,}576$ tokens. Check these choices against Module 4's sweep and the critical batch size in [Foundation Models, Module 11](../llm/module_11_EN.html#batch).

Count usable tokens after filtering and splitting. [FineWeb-Edu](https://arxiv.org/abs/2406.17557) originally contained about 1.3 trillion tokens, enough in principle for either plan without repetition. In [Muennighoff and others' experiments](https://arxiv.org/abs/2305.16264), up to about four **total epochs** on smaller datasets gave results close to using fresh data at the same compute. Measure the trade-off again on your corpus.

::: example The 124M plan's model and tokens
The capstone's model is the modern decoder of Module 4 in GPT-2 small's shape: $L=12$, $d=768$, $h=h_{kv}=12$, so $d_{kv}=d$, the SwiGLU width $d_{\rm ff}=\tfrac83d=2{,}048$, $T=1{,}024$, and GPT-2's vocabulary of 50,257 tokens padded to 50,304, a multiple of 64, as nanoGPT pads it. A block has $2d^2+2d\,d_{kv}+3d\,d_{\rm ff}=7{,}077{,}888$ multiplying weights and two norm gains. With the tied embedding, $50{,}304\times768=38{,}633{,}472$, and the final norm, $N=123{,}587{,}328$. A token costs $6\times(12\times7{,}077{,}888+38{,}633{,}472)=741{,}408{,}768$ FLOPs in the weights and $12\times12\times768\times1{,}024=113{,}246{,}208$ in attention, 15.3% more: $f=854{,}654{,}976$. Ten billion tokens at 524,288 per step are 19,073 steps, or 9,999,745,024 tokens: 81 per parameter, four times Chinchilla's ratio. In Chinchilla's convention that is $6ND=7.42\times10^{18}$ FLOPs, which would train a compute-optimal model of $\sqrt{7.42\times10^{18}/120}\approx2.49\times10^8$ parameters on 5.0 billion tokens. This plan targets comparability with llm.c's similar model size and roughly 10-billion-token budget. The exact step counts differ (Exercise 9.1).
```check
d1_, kv1_, ff1_, L1_, V1_, T1_ = 768, 768, 2048, 12, 50304, 1024
same(Rational(8, 3)*d1_, ff1_)
same(V1_ % 64, 0)
holds(V1_ > 50257)
blk1_ = 2*d1_**2 + 2*d1_*kv1_ + 3*d1_*ff1_
same(blk1_, 7077888)
same(V1_*d1_, 38633472)
N1_ = L1_*(blk1_ + 2*d1_) + V1_*d1_ + d1_
same(N1_, 123587328)
same(6*(L1_*blk1_ + V1_*d1_), 741408768)
same(12*L1_*d1_*T1_, 113246208)
rounds(Rational(113246208, 741408768)*100, "15.3")
f1_ = 6*(L1_*blk1_ + V1_*d1_) + 12*L1_*d1_*T1_
same(f1_, 854654976)
same(floor(Rational(10**10, 524288)), 19073)
D1_ = 19073*524288
same(D1_, 9999745024)
rounds(Rational(D1_, N1_), "81")
rounds(Rational(D1_, N1_)/20, "4.0")
rounds(Float(6*N1_*D1_)/10**18, "7.42")
rounds(sqrt(Rational(6*N1_*D1_, 120))/10**6, "249")
rounds(20*sqrt(Rational(6*N1_*D1_, 120))/10**9, "5.0")
same(2**19, 524288)
same(2**20, 1048576)
```
:::

::: example What a node-week buys a 1B model
The 1B model takes TinyLlama's blocks ($L=22$, $d=2{,}048$, $h=32$, $h_{kv}=4$, $d_{\rm ff}=5{,}632$) with GPT-2's padded vocabulary, tied, and $T=2{,}048$: $N=1{,}071{,}998{,}976$ and $f=7{,}538{,}737{,}152$, attention adding 17.2% to the weights. One node for a week is $8\times24\times7=1{,}344$ GPU-hours, USD 3,360 at the assumed price, and the main run may use 80% of it, 1,075.2 GPU-hours. At 40% MFU an H100 trains $0.4\times989\times10^{12}/f\approx52{,}476$ tokens a second. The 191,000 steps of 1,048,576 tokens, 200 billion tokens, then take 132.5 hours of training; with the evaluations and checkpoint pauses planned in the third section, the run uses 1,071.1 GPU-hours, and 192,000 steps would exceed the main run's allocation. The calculator searches in increments of 1,000 steps. That is 187 tokens per parameter. The same $6ND=1.29\times10^{21}$ would train a compute-optimal model of 3.28 billion parameters on 65.5 billion tokens. The refitted law of [Foundation Models, Module 10](../llm/module_10_EN.html#chinchilla) describes Chinchilla's data, so only its comparisons mean anything; it predicts 2.319 nats per token for the 1B plan and 2.284 for the 3.28B model. The predicted loss of the 1B model is 0.035 nats higher. Estimating the work per generated token from the parameter count alone gives roughly a third of the larger model's cost (Exercise 9.2 plans the larger one). Its 200 billion tokens are 15% of FineWeb-Edu.
```check
d2_, L2_, T2_ = 2048, 22, 2048
blk2_ = 2*d2_**2 + 2*d2_*256 + 3*d2_*5632
N2_ = L2_*(blk2_ + 2*d2_) + 50304*d2_ + d2_
same(N2_, 1071998976)
w2_ = 6*(L2_*blk2_ + 50304*d2_)
att2_ = 12*L2_*d2_*T2_
f2_ = w2_ + att2_
same(f2_, 7538737152)
rounds(Rational(att2_, w2_)*100, "17.2")
same(8*24*7, 1344)
same(1344*Rational(5, 2), 3360)
same(Rational(8, 10)*1344, Rational(10752, 10))
rate2_ = Rational(4, 10)*989*10**12/f2_
rounds(rate2_, "52476")
def gpu_hours2_(steps0_, mfu0_=Rational(4, 10)):
    r0_ = 8*mfu0_*989*10**12/f2_                        # tokens per second on the node
    train0_ = steps0_*2**20/r0_
    evals0_ = (steps0_//1000*2048*2048 + steps0_//5000*10**8)/(3*r0_)
    pauses0_ = (steps0_//1000*12*N2_ + steps0_//5000*2*N2_)/(2*10**9)
    return (train0_ + evals0_ + pauses0_)*8/3600
holds(gpu_hours2_(191000) <= Rational(10752, 10))
holds(gpu_hours2_(192000) > Rational(10752, 10))
rounds(gpu_hours2_(191000), "1071.1")
D2_ = 191000*2**20
same(D2_, 200278016000)
rounds(D2_/(8*rate2_)/3600, "132.5")
rounds(Rational(D2_, N2_), "187")
C2_ = 6*N2_*D2_
rounds(Float(C2_)/10**21, "1.29")
No2_ = sqrt(Rational(C2_, 120))
rounds(No2_/10**9, "3.28")
rounds(20*No2_/10**9, "65.5")
def law_(n0_, d0_):
    return Float("1.8172") + Float("482.01")/n0_**Float("0.3478") + Float("2085.43")/d0_**Float("0.3658")
rounds(law_(N2_, D2_), "2.319")
rounds(law_(No2_, 20*No2_), "2.284")
rounds(law_(N2_, D2_) - law_(No2_, 20*No2_), "0.035")
rounds(No2_/N2_, "3.1")
rounds(Rational(D2_, 13*10**11)*100, "15")
```
:::

## Memory and the parallel layout {#memory-layout}

Memory decides the layout. Each GPU holds the training state, 16 bytes per parameter for mixed-precision AdamW ([Foundation Models, Module 12](../llm/module_12_EN.html#memory)), divided by as much of it as the layout shards over the $W$ GPUs. Module 6 makes up the 16 bytes two ways: ZeRO's bf16 weights and gradients beside an fp32 master copy, and PyTorch's fp32 weights and gradients, which autocast and FSDP2 keep. The plans run on PyTorch and use its count; the two differ only for the partial stages.

| Layout | Also sharded | ZeRO's 2 + 2 + 12 | PyTorch's 4 + 4 + 8 |
|---|---|---|---|
| DDP | nothing | $16$ | $16$ |
| ZeRO-1 | optimiser state | $4+12/W$ | $8+8/W$ |
| ZeRO-2 | gradients | $2+14/W$ | $4+12/W$ |
| FSDP | weights | $16/W$ | $16/W$ |

On top come the tensors the backward pass needs. For the project's block, with fused attention and no dropout, [AI Module 8](../ai/module_08_EN.html#s8) counts $a=12d+4d_{kv}+6d_{\rm ff}$ bytes per token per layer in bf16: the inputs of the two norms, of the query, key and value projections and of the MLP, the queries, keys and values, the attention output, and the three SwiGLU tensors. The logits add $4V$ bytes per token, in fp32 for the loss. A micro-batch of $b$ sequences then needs
$$
M_{\rm GPU}=sN+bT\bigl(La+4V\bigr)
$$
bytes on each GPU, with $s$ the layout's bytes per parameter. The plans allow 72 GB of an 80 GB GPU, as [Systems for AI, Module 8](../ai-systems/module_08_EN.html#memory) does: the remaining 8 GB is a provisional allowance for communication, temporary workspaces and fragmentation. This is a capacity estimate, not a measured peak.

The activation count is an estimate, and it describes one kind of implementation: every saved tensor kept once, in bf16, as compiled or fused code with bf16 parameters keeps it. FSDP2's mixed-precision policy supplies the bf16: PyTorch's documentation of `MixedPrecisionPolicy` notes that, unlike autocast, FSDP casts the parameters when it gathers them, so low-precision activations are saved for the backward pass. Eager code keeps more. Module 3 counted what the project's block saves under autocast with fp32 weights, as its single-device trainer runs: $32d+4d_{kv}+8d_{\rm ff}+4h+8$ bytes per token per layer, 1.79 times the estimate for the 124M block, because the residual stream and the norms' inputs stay fp32 and each projection keeps its own bf16 copy of its input. Module 6 counted the 1B block with bf16 parameters, as FSDP2 gives them: 99,464 bytes per token in eager code, $26d+4d_{kv}+8d_{\rm ff}+4h+8$, 1.67 times the estimate. Compiled with `torch.compile`, the same block keeps $14d+4d_{kv}+6d_{\rm ff}+4h+8$, 7% above the estimate (the attention output twice, the attention's log-normalisers and the norms' reciprocal RMS), and under autocast with fp32 weights $16d+4d_{kv}+6d_{\rm ff}+4h+8$, 14% above it. The CPU counts use PyTorch 2.16. The snippet below illustrates the bf16-parameter case. GPU kernels and compiler versions can save different tensors. The plans assume compilation, test a 20% increase in block activations separately from the memory reserve, and read `torch.cuda.max_memory_allocated()` in the first steps before the long run is committed. If memory runs short, a smaller micro-batch with more accumulation costs only some speed, and checkpointing each block can retain its input and recompute internal activations for roughly a third more arithmetic ([Foundation Models, Module 12](../llm/module_12_EN.html#memory)). A micro-batch of $b$ sequences per GPU, $m$ micro-batches accumulated per step and $W$ data-parallel GPUs make the global batch, $B=b\,m\,W$ sequences (Module 3).

```python norun
# What one block keeps for the backward pass, with bf16 parameters as FSDP2 gives them, eager and compiled.
# saved_bytes is Module 3's (each saved tensor counted once, parameters left out); Block, GPTConfig and
# rope_tables are the core's. On a GPU, use device="cuda" and compare torch.cuda.max_memory_allocated().
cfg = GPTConfig(vocab=50304, context=256, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632)
block = Block(cfg).to(torch.bfloat16)
cos, sin = (t.bfloat16() for t in rope_tables(cfg))   # as FSDP2's default input cast leaves them
x = torch.randn(1, cfg.context, cfg.width, dtype=torch.bfloat16, requires_grad=True)
for name, fn in (("eager", block), ("compiled", torch.compile(block))):
    fn(x, cos, sin).sum().backward()               # the first call compiles; count the second
    print(name, saved_bytes(lambda: fn(x, cos, sin), block) / cfg.context, "bytes per token")
# on a CPU with PyTorch 2.16, less the RoPE tables' 128 bytes: eager 99,464 = 26d + 4d_kv + 8d_ff + 4h + 8,
# compiled 63,624 = 14d + 4d_kv + 6d_ff + 4h + 8, against the estimate's 59,392
```

Then the layout: the cheapest that fits, in the order that [AI Module 8](../ai/module_08_EN.html#s10) gives.

- **Data parallelism** (Module 5) when each GPU holds the state and a useful micro-batch. Synchronise gradients once per step, usually in buckets that can overlap the backward pass.
- **FSDP** (Module 6) to make room. With full resharding and synchronisation on each micro-batch, two all-gathers of weights and one reduce-scatter of gradients move 1.5 times the elements of one gradient all-reduce per micro-batch. For a per-step comparison, include accumulation and the dtype of each transfer.
- **Tensor parallelism** (Module 7) when one layer's weights or activations must be split. It all-reduces activations twice in every block's forward pass and twice in its backward pass, and the next operation waits for each, so its traffic sits on the critical path. That is why it stays inside a node, on NVLink, which gives each H100 about 450 GB/s each way, against about 50 GB/s per GPU over the network between nodes ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#links)). [Narayanan and others (2021)](https://arxiv.org/abs/2104.04473) give the rule: tensor parallelism up to the number of GPUs in a server, then pipeline parallelism across servers. They add that a high degree of tensor parallelism makes small matrix multiplications, which use the GPU less well.
- **Pipeline parallelism** (Module 7) when the stack must be split, usually across nodes, with enough micro-batches to keep the bubble, $(p-1)/m$ of the busy time for $p$ stages, small.
- **Context parallelism** (Module 7) when one sequence's activations do not fit a GPU, at long contexts.

::: example Memory on one node
For the 124M model, $a=12\times768+4\times768+6\times2{,}048=24{,}576$ bytes, $32d$. A sequence of 1,024 tokens saves 0.302 GB through the 12 layers, and its logits take $1{,}024\times50{,}304\times4$ bytes, 0.206 GB: 41% of the sequence's 0.508 GB, as much as eight of the twelve layers, since the vocabulary is 65.5 times the width. Under data parallelism the state is $16\times123{,}587{,}328$ bytes, 1.98 GB, and the $b=64$ sequences each GPU needs for a batch of 512 on 8 GPUs bring the total to 34.5 GB; up to 137 would fit. Module 3's count for eager autocast code allows 93, and with Module 4's z-loss, whose log-sum-exp keeps the fp32 logits as well, another $4V$ bytes per token, 73. Those count what the backward pass keeps. Its peak comes as it starts, and a loss computed eagerly then also holds the bf16 logits and three fp32 temporaries of the log-sum-exp's gradient, $22V$ bytes per token in all, which leaves room for 41 sequences with eager blocks and 47 with compiled ones. Compiled with the model, as Module 12's script compiles it, the loss holds about $4.5V$, and the plan holds whether the blocks are compiled or not. It is data parallelism with no accumulation, $m=1$. For the 1B model, $a=12\times2{,}048+4\times256+6\times5{,}632=59{,}392$ bytes, so a sequence of 2,048 tokens saves 2.676 GB and its logits take 0.412 GB. At $b=16$ sequences per GPU, with $B=16\times4\times8=512$, data parallelism needs $17.15+49.4=66.6$ GB. That is inside the limit, but if the activations are 20% above the estimate it is 75.1 GB, which is not. ZeRO-1 needs 59.1 GB as PyTorch's `ZeroRedundancyOptimizer` keeps it (55.3 in ZeRO's count), and FSDP 51.6, or 60.1 with the 20%. Those totals hold for compiled code: with the $14d+4d_{kv}+6d_{\rm ff}+4h+8$ bytes counted above, FSDP needs 54.6 GB. Eager code with bf16 parameters would need 80.4 GB, so an uncompiled run takes $b=8$ and $m=8$, 41.3 GB, as Module 6's script does. The plan takes FSDP for its headroom and for the bf16 activations the estimate assumes; TinyLlama trained the same blocks with FSDP. ZeRO-1 would also fit this estimate. PyTorch's [`ZeroRedundancyOptimizer`](https://docs.pytorch.org/docs/main/distributed/optim.html) with DDP synchronises updated weights as well as gradients, so include the additional communication when comparing implementations.
```check
a1_ = 12*768 + 4*768 + 6*2048
same(a1_, 24576)
same(a1_, 32*768)
act1_ = a1_*1024*12
log1_ = 1024*50304*4
rounds(Rational(act1_, 10**9), "0.302")
rounds(Rational(log1_, 10**9), "0.206")
rounds(Rational(act1_ + log1_, 10**9), "0.508")
rounds(Rational(log1_, act1_ + log1_)*100, "41")
rounds(Rational(log1_, a1_*1024), "8.2")
rounds(Rational(50304, 768), "65.5")
st1_ = 16*N1_
rounds(Rational(st1_, 10**9), "1.98")
same(Rational(512, 8), 64)
rounds(Rational(st1_ + 64*(act1_ + log1_), 10**9), "34.5")
same(floor((72*10**9 - st1_)/Rational(act1_ + log1_)), 137)
a2_ = 12*2048 + 4*256 + 6*5632
same(a2_, 59392)
act2_ = a2_*2048*22
log2_ = 2048*50304*4
rounds(Rational(act2_, 10**9), "2.676")
rounds(Rational(log2_, 10**9), "0.412")
same(16*4*8, 512)
rounds(Rational(16*N2_, 10**9), "17.15")
rounds(Rational(16*(act2_ + log2_), 10**9), "49.4")
rounds(Rational(16*N2_ + 16*(act2_ + log2_), 10**9), "66.6")
rounds((16*N2_ + 16*(Rational(12, 10)*act2_ + log2_))/10**9, "75.1")
rounds(((4 + Rational(12, 8))*N2_ + 16*(act2_ + log2_))/10**9, "55.3")
rounds(((8 + Rational(8, 8))*N2_ + 16*(act2_ + log2_))/10**9, "59.1")
same(32*768 + 4*768 + 8*2048 + 4*12 + 8, 44088)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*44088 + 4*50304))), 93)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*44088 + 8*50304))), 73)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*44088 + 22*50304))), 41)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*27704 + 22*50304))), 47)
holds((72*10**9 - 18*N1_)/(1024*(12*44088 + Rational(9, 2)*50304)) > 64)
eag2_ = 26*2048 + 4*256 + 8*5632 + 4*32 + 8
same(eag2_, 99464)
rounds(Rational(eag2_, a2_), "1.67")
cmp2_ = 14*2048 + 4*256 + 6*5632 + 4*32 + 8
same(cmp2_, 63624)
rounds((Rational(cmp2_, a2_) - 1)*100, "7")
amc2_ = 16*2048 + 4*256 + 6*5632 + 4*32 + 8
rounds((Rational(amc2_, a2_) - 1)*100, "14")
rounds(Rational(2*N2_ + 16*2048*(22*cmp2_ + 4*50304), 10**9), "54.6")
rounds(Rational(2*N2_ + 16*2048*(22*eag2_ + 4*50304), 10**9), "80.4")
rounds(Rational(2*N2_ + 8*2048*(22*eag2_ + 4*50304), 10**9), "41.3")
same(8*8*8, 512)
rounds(Rational(2*N2_ + 16*(act2_ + log2_), 10**9), "51.6")
rounds((2*N2_ + 16*(Rational(12, 10)*act2_ + log2_))/10**9, "60.1")
```
:::

::: example What tensor parallelism would cost the 1B model
The 1B model has 32 query heads and only 4 key-value heads. The whole-head split in Module 7 therefore allows four-way tensor parallelism. First consider a hypothetical eight-way split to estimate the cost of the all-reduces alone. It would require extra handling, such as replicating each key-value head on two GPUs. We ignore that extra work and assume no overlap between communication and computation. Each block all-reduces a tensor of $b\times T\times d$ values four times. For $b=16$ sequences that is $16\times2{,}048\times2{,}048\times2$ bytes, 134 MB. A ring all-reduce sends $2\times\tfrac78$ of the tensor from each GPU, so a micro-batch's 88 all-reduces send 20.7 GB per GPU. This takes 45.9 ms on NVLink at 450 GB/s, or 413 ms over a 50 GB/s network, against 78.1 ms of compute for the micro-batch on the 8 GPUs at 40% MFU. Inside the node they would add 59% to the compute time. Across nodes they would make each micro-batch 6.3 times as long.

To keep whole heads without replication, assign four GPUs to each of two data-parallel replicas. Each replica uses four-way tensor parallelism and processes $b=16$ sequences per micro-batch. Each GPU now sends $88\times2\times\tfrac34\times134{,}217{,}728$ bytes, or 17.7 GB. At the same MFU, compute takes 156.1 ms per micro-batch. The all-reduces take 39.4 ms on NVLink, adding 25.2% to compute time, or 354 ms over the network. This counts only the tensor-parallel traffic.

With plain data parallelism across all eight GPUs, synchronising the fp32 gradients once per step under autocast sends $2\times\tfrac78\times4N$ bytes per GPU, or 7.50 GB. That takes 16.7 ms on NVLink against a step of 2.50 s and can overlap the backward pass. With full resharding, FSDP gathers the bf16 weights twice and reduce-scatters the gradients once per micro-batch. With fp32 original parameters and the default gradient policy, [PyTorch 2.16 FSDP2](https://docs.pytorch.org/devlogs/distributed/2026-12-14-weight-and-gradient-dtypes-fsdp2-pp/) uses fp32 for this reduction unless `reduce_dtype=torch.bfloat16` is set. At four micro-batches per step, the total is 30.0 GB per GPU, or 66.7 ms on NVLink. This amounts to 2.7% of the step before any overlap from prefetching. FSDP2 by default keeps the root, here the tied embedding and the final norm, gathered between the two passes, which brings it to 29.3 GB (Module 6, Exercise 6.3). With full resharding, an uncompiled run's eight micro-batches of 8 double the 30.0 GB count to 60.0 GB, 5.3% of the step. Under FSDP the 1B model's state is only 2.14 GB per GPU, so this plan can avoid the extra tensor-parallel traffic.
```check
ar_ = 16*2048*2048*2
rounds(Rational(ar_, 10**6), "134")
same(4*22, 88)
tp_ = 88*2*Rational(7, 8)*ar_
rounds(tp_/10**9, "20.7")
rounds(tp_/Rational(450*10**9)*1000, "45.9")
rounds(tp_/Rational(50*10**9)*1000, "413")
comp_ = 16*2048*f2_/(8*Rational(4, 10)*989*10**12)
rounds(comp_*1000, "78.1")
rounds(tp_/Rational(450*10**9)/comp_*100, "59")
rounds((tp_/Rational(50*10**9) + comp_)/comp_, "6.3")
same(ar_, 134217728)
holds(32 % 4 == 0 and 4 % 4 == 0 and 5632 % 4 == 0)
tp4_ = 88*2*Rational(3, 4)*ar_
comp4_ = 16*2048*f2_/(4*Rational(4, 10)*989*10**12)
rounds(tp4_/10**9, "17.7")
rounds(comp4_*1000, "156.1")
rounds(tp4_/Rational(450*10**9)*1000, "39.4")
rounds(tp4_/Rational(450*10**9)/comp4_*100, "25.2")
rounds(tp4_/Rational(50*10**9)*1000, "354")
ddp_ = 2*Rational(7, 8)*4*N2_
rounds(ddp_/10**9, "7.50")
rounds(ddp_/Rational(450*10**9)*1000, "16.7")
step2_ = 2**20*f2_/(8*Rational(4, 10)*989*10**12)
rounds(step2_, "2.50")
fsdp_ = 4*(2*Rational(7, 8)*2*N2_ + Rational(7, 8)*4*N2_)
rounds(fsdp_/10**9, "30.0")
rounds(fsdp_/Rational(450*10**9)*1000, "66.7")
rounds(fsdp_/Rational(450*10**9)/step2_*100, "2.7")
rounds((fsdp_ - 4*Rational(7, 8)*2*(50304*2048 + 2048))/10**9, "29.3")
rounds(2*fsdp_/10**9, "60.0")
rounds(2*fsdp_/Rational(450*10**9)/step2_*100, "5.3")
rounds(Rational(2*N2_, 10**9), "2.14")
cp_ = a2_*131072*22
rounds(Rational(cp_, 10**9), "171")
holds(cp_ > 2*80*10**9)
rounds(Rational(cp_, 8*10**9), "21.4")
```
:::

Neither model needs pipeline parallelism, since even under data parallelism the whole state fits one GPU, nor context parallelism at these lengths. At a context of 131,072 tokens it would be another matter: one sequence of the 1B model would save $59{,}392\times131{,}072\times22$ bytes, 171 GB, more than two GPUs hold, and context parallelism over the node would leave each GPU 21.4 GB of it.

## Time, money, checkpoints and risks {#schedule}

With the layout fixed, the rest of the plan is a schedule. A GPU at the assumed MFU trains $\text{MFU}\times P/f$ tokens a second, a step takes $BTf/(WP\,\text{MFU})$ seconds, the training takes the steps times that, and the GPU-hours are its hours times $W$. Then come evaluations and checkpoints.

Budget separately for frequent held-out loss measurements and less frequent benchmarks (Module 11). A drop on a particular task can be hidden by smooth aggregate loss ([Foundation Models, Module 20](../llm/module_20_EN.html#operations)). Assume a forward pass costs one third of the training FLOPs per token and sustains the same MFU. With $E$ evaluation tokens every $n$ steps, the ratio of evaluation work to training work over one interval is
$$
\frac{E}{3\,nBT}
$$
of the training compute. The 124M plan scores 1,024 held-out sequences every 250 steps, and HellaSwag's 10,042 validation questions every 1,000, each as four rows of the question and one ending, allowing 256 tokens a row. A historical reference from [llm.c's HellaSwag script](https://github.com/karpathy/llm.c/blob/master/dev/data/hellaswag.py) is 29.55% for OpenAI's GPT-2 small, normalised by length and scored as completions, the way llm.c scores its own runs every 250 steps. The 1B plan scores 2,048 held-out sequences every 1,000 steps and a suite of up to 100 million tokens every 5,000 (Module 11). In both plans the evaluations cost under 1% of the training.

For a full checkpoint, budget 12 bytes per parameter for fp32 master weights and two Adam moments. Save the step, schedule, data position, random states and other restart metadata too ([Foundation Models, Module 20](../llm/module_20_EN.html#operations)). A bf16 weights-only snapshot costs 2 bytes per parameter. The 1B plan's 12.86 GB of fp32 arrays take $\delta=6.43$ s at an assumed 2 GB/s.

Young's first-order interval $\sqrt{2\delta M}$ depends on the mean time between failures $M$. [Kokolis and others (2025)](https://kokolis2.web.engr.illinois.edu/pubs/Reliability_HPCA2025.pdf#page=7) report 47.7 days for 8-GPU jobs and 7.9 hours for 1,024-GPU jobs on a Meta research cluster. Using 47.7 days here gives 2.02 hours for the 1B plan and 41 minutes for the 124M plan. To estimate the probability of at least one failure in a run of duration $t$, the calculator assumes a constant failure rate and uses $1-e^{-t/M}$.

A persistent loss spike may require an earlier checkpoint ([Foundation Models, Module 12](../llm/module_12_EN.html#spikes)). Both plans save full state every 1,000 steps and retain the last three. They also save bf16 snapshots for evaluation and averaging (Module 10). In the 1B plan, saving every 41.6 minutes instead of every 2.02 hours raises the estimated overhead of full saves and lost work from 0.18% to 0.29%. This limits lost training to about 42 minutes if the latest save is usable. Asynchronous saving can hide some write time (Module 6). The calculator charges the entire write, counts only scheduled saves and evaluations, and leaves final release work and restarts to the reserve. On spot instances $M$ can be hours (Exercise 9.3).

::: compute Two plans
The planning calculator. It needs no PyTorch: it keeps the fields of the project's `GPTConfig` that set a run's cost, and counts parameters and FLOPs per token by formula, as `GPT.num_params()` and `GPT.flops_per_token()` in `core.py` count them on a built model; for both shapes the counts agree. The rest is this lesson's: the assumptions at the top, the memory per GPU under each layout, in PyTorch's count, and the largest micro-batch that fits, the steps a budget buys, the time and cost, the MFU the budget can absorb, the evaluation shares, and the checkpoint sizes, Young's interval and storage. `plan_run` takes either a number of steps (tokens first) or a budget in GPU-hours or dollars (budget first). Put your own assumptions at the top and run it again.
```python
import math
from dataclasses import dataclass


@dataclass
class GPU:
    name: str
    peak: float      # dense bf16 FLOP/s
    memory: float    # bytes
    price: float     # USD per GPU-hour


# Assumptions, December 2026. The prices are assumptions, not quotes: put in your own.
A100 = GPU("A100 80GB", 312e12, 80e9, 1.75)    # price: llm.c's quote of May 2024, USD 14 an hour for eight
H100 = GPU("H100 80GB", 989e12, 80e9, 2.50)    # price: assumed, as in AI Module 8
USABLE = 0.9          # share of a GPU's memory a plan may fill; buffers and fragmentation take the rest
MFU = 0.40            # until the first steps of the run measure it (Module 3)
RESERVE = 0.2         # share of a budget kept back from the main run
WRITE = 2e9           # bytes per second to checkpoint storage
MTTF = 47.7 * 86400   # seconds between failures of an 8-GPU job (Kokolis and others, 2025)


@dataclass
class GPTConfig:      # the fields of core.py's GPTConfig that set a run's cost (RMSNorm, RoPE, SwiGLU, tied)
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4
    hidden: int = 0   # MLP width; 0: 8/3 x width rounded up to 32, as in core.py

    def mlp(self):
        return self.hidden or 32 * math.ceil(8 * self.width / 3 / 32)

    def kv_width(self):
        return self.width // self.heads * self.kv_heads


def block_matrices(cfg):
    """Weights that multiply in one block: queries, keys, values, output and the three SwiGLU matrices."""
    d = cfg.width
    return 2 * d * d + 2 * d * cfg.kv_width() + 3 * d * cfg.mlp()


def num_params(cfg):
    """As GPT.num_params() counts a built model: the blocks with two norm gains each, the tied embedding
    and the final norm."""
    return cfg.layers * (block_matrices(cfg) + 2 * cfg.width) + cfg.vocab * cfg.width + cfg.width


def flops_per_token(cfg):
    """As GPT.flops_per_token(): 6 per multiplying weight, the tied output layer included, plus 12 L d T for
    the attention scores and the weighted values (PaLM's convention for MFU)."""
    weights = cfg.layers * block_matrices(cfg) + cfg.vocab * cfg.width
    return 6 * weights + 12 * cfg.layers * cfg.width * cfg.context


def saved_bytes(cfg):
    """Bytes per token kept for the backward pass: the series' estimate, 12d + 4 d_kv + 6 d_ff per layer, each
    tensor once in bf16 as compiled code with bf16 parameters keeps them (AI Module 8; eager code keeps more,
    Module 3); and the logits, 4 bytes each in fp32 for the loss."""
    return cfg.layers * (12 * cfg.width + 4 * cfg.kv_width() + 6 * cfg.mlp()), 4 * cfg.vocab


STATE = {   # bytes per parameter held by each of W GPUs, in PyTorch's count: fp32 weights and gradients (Module 6)
    "DDP": lambda W: 16,
    "ZeRO-1": lambda W: 8 + 8 / W,     # ZeroRedundancyOptimizer: the moments sharded (ZeRO's count: 4 + 12/W)
    "ZeRO-2": lambda W: 4 + 12 / W,    # and the gradients (ZeRO's count: 2 + 14/W)
    "FSDP": lambda W: 16 / W,
}


def memory(cfg, layout, W, b):
    """Bytes per GPU: the training state, plus the activations and logits of a micro-batch of b sequences."""
    return STATE[layout](W) * num_params(cfg) + b * cfg.context * sum(saved_bytes(cfg))


def largest_micro(cfg, gpu, layout, W):
    room = USABLE * gpu.memory - STATE[layout](W) * num_params(cfg)
    return max(0, math.floor(room / (cfg.context * sum(saved_bytes(cfg)))))


def seconds(cfg, gpu, W, steps, batch, evals, saves, mfu=MFU):
    """Training, evaluation and checkpoint pauses, in seconds. An evaluated token costs a third of a
    trained one (a forward pass); saves are (every, bytes) written synchronously."""
    rate = W * mfu * gpu.peak / flops_per_token(cfg)       # tokens per second over the job
    train = steps * batch / rate
    evaluate = sum(steps // every * tokens for every, tokens in evals) / (3 * rate)
    pauses = sum(steps // every * size for every, size in saves) / WRITE
    return train, evaluate, pauses


def plan_run(name, cfg, gpu, W, layout, b, B, steps=None, budget_hours=None, budget_dollars=None,
             evals=(), full_every=1000, weights_every=1000, keep_full=3):
    """Print a plan for micro-batches of b sequences per GPU and a global batch of B sequences. Give steps
    (tokens first) or a budget in GPU-hours or dollars (budget first): then the run gets the most whole
    thousands of steps that fit in the budget less the reserve."""
    N, f, batch = num_params(cfg), flops_per_token(cfg), B * cfg.context   # batch: tokens per step
    m = B // (b * W)                                       # micro-batches per step (gradient accumulation)
    assert b * m * W == B, "B = b m W: the micro-batch, the micro-batches per step and the GPUs make the global batch"
    full, weights = 12 * N, 2 * N                          # fp32 weights and two moments; bf16 weights
    saves = ((full_every, full), (weights_every, weights))
    if budget_dollars is not None:
        budget_hours = budget_dollars / gpu.price
    if steps is None:
        steps = 0
        while sum(seconds(cfg, gpu, W, steps + 1000, batch, evals, saves)) * W / 3600 <= (1 - RESERVE) * budget_hours:
            steps += 1000
    train, evaluate, pauses = seconds(cfg, gpu, W, steps, batch, evals, saves)
    total = train + evaluate + pauses
    hours = total * W / 3600
    budget_hours = budget_hours or hours / (1 - RESERVE)
    D = steps * batch
    n_opt = math.sqrt(6 * N * D / 120)                     # 20 tokens per parameter at the same 6ND
    act, logits = saved_bytes(cfg)
    step = batch * f / (W * MFU * gpu.peak)                # seconds per step at the assumed MFU
    print(f"=== {name} on {W} x {gpu.name} ===")
    print(f"model       {N:,} parameters, {f:,} FLOPs per token: L {cfg.layers}, d {cfg.width}, h {cfg.heads}, "
          f"h_kv {cfg.kv_heads}, d_ff {cfg.mlp()}, V {cfg.vocab:,}, T {cfg.context:,}")
    print(f"tokens      {D:,} = {steps:,} steps of {batch:,}: {D / N:.0f} per parameter; the same 6ND "
          f"= {6 * N * D:.3g} would train {n_opt / 1e9:.3f}B parameters on {20 * n_opt / 1e9:.1f}B tokens")
    print(f"memory      per sequence: activations {act * cfg.context / 1e9:.3f} GB, logits {logits * cfg.context / 1e9:.3f} GB; "
          f"per GPU at b = {b}, limit {USABLE * gpu.memory / 1e9:.0f} GB:")
    for lay in STATE:
        print(f"            {lay:6s}  state {STATE[lay](W) * N / 1e9:6.2f} GB, total {memory(cfg, lay, W, b) / 1e9:5.1f} GB,"
              f" largest micro-batch {largest_micro(cfg, gpu, lay, W):3d}" + ("   <- the plan" if lay == layout else ""))
    print(f"batch       B = {B} sequences = b {b} x m {m} x W {W} ({layout})")
    print(f"speed       {MFU:.0%} MFU: {MFU * gpu.peak / f:,.0f} tokens/s per GPU, {step:.3f} s per step")
    print(f"time        training {train / 3600:.2f} h + evaluation {evaluate / 3600:.2f} h + checkpoint pauses "
          f"{pauses / 3600:.3f} h = {total / 3600:.2f} h")
    print(f"cost        {hours:,.1f} GPU-hours = USD {hours * gpu.price:,.0f} at USD {gpu.price:.2f}; budget {budget_hours:,.0f} "
          f"GPU-hours = USD {budget_hours * gpu.price:,.0f}, reserve {1 - hours / budget_hours:.1%}")
    def dollars(mfu):
        return sum(seconds(cfg, gpu, W, steps, batch, evals, saves, mfu)) * W / 3600 * gpu.price
    floor = MFU * (train + evaluate) / (budget_hours * 3600 / W - pauses)   # the MFU that spends the budget
    print("            by MFU: " + ", ".join(f"{m:.0%} USD {dollars(m):,.0f}" for m in (0.3, 0.4, 0.5, 0.6))
          + f"; the budget holds down to {floor:.1%}")
    for every, tokens in evals:
        print(f"evaluation  {tokens:,} tokens every {every:,} steps, {steps // every} times: "
              f"{tokens / (3 * every * batch):.3%} of the training compute")
    young = math.sqrt(2 * full / WRITE * MTTF)
    print(f"checkpoint  full {full / 1e9:.2f} GB in {full / WRITE:.2f} s, bf16 weights {weights / 1e9:.3f} GB; "
          f"Young's interval {young / 3600:.2f} h = {young / step:,.0f} steps; "
          f"P(failure in the run) {1 - math.exp(-total / MTTF):.2%}")
    print(f"            full every {full_every:,} steps ({full_every * step / 60:.1f} min), keep {keep_full}; "
          f"weights every {weights_every:,}, keep all: {(keep_full * full + steps // weights_every * weights) / 1e9:.1f} GB")


# Tokens first: the capstone's model, GPT-2 small's shape, on 10 billion tokens.
small = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
plan_run("124M", small, H100, 8, "DDP", b=64, B=512, steps=19073,
         evals=((250, 1024 * 1024), (1000, 4 * 10042 * 256)))
print()
# Budget first: a 1B model (TinyLlama's blocks) on one node for a week.
one_b = GPTConfig(vocab=50304, context=2048, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632)
plan_run("1B", one_b, H100, 8, "FSDP", b=16, B=512, budget_hours=8 * 24 * 7,
         evals=((1000, 2048 * 2048), (5000, 10**8)), weights_every=5000)
```
```output
=== 124M on 8 x H100 80GB ===
model       123,587,328 parameters, 854,654,976 FLOPs per token: L 12, d 768, h 12, h_kv 12, d_ff 2048, V 50,304, T 1,024
tokens      9,999,745,024 = 19,073 steps of 524,288: 81 per parameter; the same 6ND = 7.42e+18 would train 0.249B parameters on 5.0B tokens
memory      per sequence: activations 0.302 GB, logits 0.206 GB; per GPU at b = 64, limit 72 GB:
            DDP     state   1.98 GB, total  34.5 GB, largest micro-batch 137   <- the plan
            ZeRO-1  state   1.11 GB, total  33.6 GB, largest micro-batch 139
            ZeRO-2  state   0.68 GB, total  33.2 GB, largest micro-batch 140
            FSDP    state   0.25 GB, total  32.8 GB, largest micro-batch 141
batch       B = 512 sequences = b 64 x m 1 x W 8 (DDP)
speed       40% MFU: 462,877 tokens/s per GPU, 0.142 s per step
time        training 0.75 h + evaluation 0.01 h + checkpoint pauses 0.005 h = 0.76 h
cost        6.1 GPU-hours = USD 15 at USD 2.50; budget 8 GPU-hours = USD 19, reserve 20.0%
            by MFU: 30% USD 20, 40% USD 15, 50% USD 12, 60% USD 10; the budget holds down to 32.0%
evaluation  1,048,576 tokens every 250 steps, 76 times: 0.267% of the training compute
evaluation  10,283,008 tokens every 1,000 steps, 19 times: 0.654% of the training compute
checkpoint  full 1.48 GB in 0.74 s, bf16 weights 0.247 GB; Young's interval 0.69 h = 17,461 steps; P(failure in the run) 0.07%
            full every 1,000 steps (2.4 min), keep 3; weights every 1,000, keep all: 9.1 GB

=== 1B on 8 x H100 80GB ===
model       1,071,998,976 parameters, 7,538,737,152 FLOPs per token: L 22, d 2048, h 32, h_kv 4, d_ff 5632, V 50,304, T 2,048
tokens      200,278,016,000 = 191,000 steps of 1,048,576: 187 per parameter; the same 6ND = 1.29e+21 would train 3.276B parameters on 65.5B tokens
memory      per sequence: activations 2.676 GB, logits 0.412 GB; per GPU at b = 16, limit 72 GB:
            DDP     state  17.15 GB, total  66.6 GB, largest micro-batch  17
            ZeRO-1  state   9.65 GB, total  59.1 GB, largest micro-batch  20
            ZeRO-2  state   5.90 GB, total  55.3 GB, largest micro-batch  21
            FSDP    state   2.14 GB, total  51.6 GB, largest micro-batch  22   <- the plan
batch       B = 512 sequences = b 16 x m 4 x W 8 (FSDP)
speed       40% MFU: 52,476 tokens/s per GPU, 2.498 s per step
time        training 132.52 h + evaluation 1.01 h + checkpoint pauses 0.353 h = 133.89 h
cost        1,071.1 GPU-hours = USD 2,678 at USD 2.50; budget 1,344 GPU-hours = USD 3,360, reserve 20.3%
            by MFU: 30% USD 3,568, 40% USD 2,678, 50% USD 2,144, 60% USD 1,788; the budget holds down to 31.9%
evaluation  4,194,304 tokens every 1,000 steps, 191 times: 0.133% of the training compute
evaluation  100,000,000 tokens every 5,000 steps, 38 times: 0.636% of the training compute
checkpoint  full 12.86 GB in 6.43 s, bf16 weights 2.144 GB; Young's interval 2.02 h = 2,915 steps; P(failure in the run) 11.04%
            full every 1,000 steps (41.6 min), keep 3; weights every 5,000, keep all: 120.1 GB
```
:::

The two plans spend their money and carry their risks differently. The 124M run is short: 46 minutes, 6.1 GPU-hours and USD 15, for a budget of USD 19 with the reserve. Memory is no constraint and failures barely matter, at a 0.07% chance of one during the run; its main risk is the MFU, which its first minutes measure. The 1B run takes 5.6 days and USD 2,678 of its USD 3,360. There the budget binds: at 30% MFU the same 191,000 steps would cost USD 3,568, more than the budget, and the reserve covers an MFU down to only 31.9%. So the first hundred steps decide whether the plan stands or its steps are cut. An 11% chance of a failure during the run is why its checkpoints must restore exactly (Module 2) and its restarts must be automatic (Module 8).

::: example Both schedules, recomputed
The 124M model trains $0.4\times989\times10^{12}/854{,}654{,}976\approx462{,}877$ tokens a second per H100, so its 19,073 steps take 0.75 hours, 46 minutes with evaluations and pauses: 6.1 GPU-hours, USD 15, and USD 19 with the reserve. Its evaluations cost $2^{20}/(3\times250\times524{,}288)=0.267\%$ and $4\times10{,}042\times256/(3\times1{,}000\times524{,}288)=0.654\%$ of the training. Its full checkpoint is 1.48 GB, written in 0.74 s, so Young's interval is $\sqrt{2\times0.74\times47.7\times86{,}400}$ s, 41 minutes, and a failure during the run has a probability of $1-e^{-45.7/68{,}688}$, 0.07%, with times in minutes. Three full checkpoints and 19 bf16 ones take 9.1 GB. The 1B model's step takes 2.498 s; training takes 132.52 hours, evaluations 1.01 hours (0.133% and 0.636%) and pauses 0.353 hours: 133.89 hours, 5.6 days, 1,071.1 GPU-hours and USD 2,678, leaving 20.3% of the budget. At 30% MFU it would cost USD 3,568; the MFU at which it spends the whole budget is 31.9%. Young's interval is 2.02 hours, 2,915 steps. Over 133.89 hours a failure has a probability of 11%. Three full checkpoints and 38 weights-only ones take 120.1 GB.
```check
M_ = Rational(477, 10)*86400
def schedule_(f0_, steps0_, batch0_, evals0_, saves0_, mfu0_=Rational(4, 10)):
    r0_ = 8*mfu0_*989*10**12/f0_
    train0_ = steps0_*batch0_/r0_
    eval0_ = sum(steps0_//e0_*t0_ for e0_, t0_ in evals0_)/(3*r0_)
    pause0_ = sum(steps0_//e0_*b0_ for e0_, b0_ in saves0_)/(2*10**9)
    return train0_, eval0_, pause0_
rounds(Rational(4, 10)*989*10**12/f1_, "462877")
tr1_, ev1_, pa1_ = schedule_(f1_, 19073, 524288, ((250, 2**20), (1000, 4*10042*256)), ((1000, 14*N1_),))
tot1_ = tr1_ + ev1_ + pa1_
rounds(tr1_/3600, "0.75")
rounds(tot1_/60, "46")
rounds(tot1_/60, "45.7")
rounds(tot1_*8/3600, "6.1")
rounds(tot1_*8/3600*Rational(5, 2), "15")
rounds(tot1_*8/3600*Rational(5, 2)/Rational(8, 10), "19")
rounds(Rational(2**20, 3*250*524288)*100, "0.267")
rounds(Rational(4*10042*256, 3*1000*524288)*100, "0.654")
rounds(Rational(12*N1_, 10**9), "1.48")
rounds(Rational(12*N1_, 2*10**9), "0.74")
rounds(sqrt(2*Rational(12*N1_, 2*10**9)*M_)/60, "41")
rounds(M_/60, "68688")
rounds((1 - exp(-tot1_/M_))*100, "0.07")
same(19073//1000, 19)
rounds(Rational(3*12*N1_ + 19*2*N1_, 10**9), "9.1")
rounds(step2_, "2.498")
tr2_, ev2_, pa2_ = schedule_(f2_, 191000, 2**20, ((1000, 2048*2048), (5000, 10**8)), ((1000, 12*N2_), (5000, 2*N2_)))
tot2_ = tr2_ + ev2_ + pa2_
rounds(tr2_/3600, "132.52")
rounds(ev2_/3600, "1.01")
rounds(pa2_/3600, "0.353")
rounds(tot2_/3600, "133.89")
rounds(tot2_/86400, "5.6")
rounds(tot2_*8/3600, "1071.1")
rounds(tot2_*8/3600*Rational(5, 2), "2678")
rounds((1 - tot2_*8/3600/1344)*100, "20.3")
rounds(Rational(2048*2048, 3*1000*2**20)*100, "0.133")
rounds(Rational(10**8, 3*5000*2**20)*100, "0.636")
holds(Rational(2**20, 3*250*524288) + Rational(4*10042*256, 3*1000*524288) < Rational(1, 100))
holds(Rational(2048*2048, 3*1000*2**20) + Rational(10**8, 3*5000*2**20) < Rational(1, 100))
rounds(sum(schedule_(f2_, 191000, 2**20, ((1000, 2048*2048), (5000, 10**8)), ((1000, 12*N2_), (5000, 2*N2_)), Rational(3, 10)))*8/3600*Rational(5, 2), "3568")
holds(sum(schedule_(f2_, 191000, 2**20, ((1000, 2048*2048), (5000, 10**8)), ((1000, 12*N2_), (5000, 2*N2_)), Rational(3, 10)))*8/3600*Rational(5, 2) > 3360)
rounds(Rational(4, 10)*(tr2_ + ev2_)/(1344*3600/8 - pa2_)*100, "31.9")
rounds(Rational(12*N2_, 10**9), "12.86")
delta2_ = Rational(12*N2_, 2*10**9)
rounds(delta2_, "6.43")
young2_ = sqrt(2*delta2_*M_)
rounds(young2_/3600, "2.02")
rounds(young2_/step2_, "2915")
rounds((1 - exp(-tot2_/M_))*100, "11")
same(191000//5000, 38)
rounds(Rational(3*12*N2_ + 38*2*N2_, 10**9), "120.1")
tau2_ = 1000*step2_
rounds(tau2_/60, "41.6")
rounds(tau2_/60, "42")
rounds(sqrt(2*delta2_/M_)*100, "0.18")
rounds((delta2_/tau2_ + tau2_/(2*M_))*100, "0.29")
```
:::

A plan ends with a **risk register**: what could go wrong, the sign that it is happening, what to do about it, and who watches for it. Both plans share these rows.

| Risk | Sign | Mitigation | Owner |
|---|---|---|---|
| MFU below plan | Under 32% in the first 100 steps | Profile (Module 3); cut the steps | Run lead |
| Out of memory | Peak above 72 GB in the first steps | Halve $b$, double $m$; compile; activation checkpointing | Run lead |
| Loss spike | Loss and gradient norm jump, no recovery | Roll back, skip the batches (Module 10) | Run lead |
| Node or GPU failure | NCCL timeout, GPU error in the logs | Automatic restart from the last checkpoint (Module 8) | Infrastructure |
| Data repeats or runs out | Loader passes the planned epoch | Count tokens before launch | Data |
| Contaminated benchmark | A score jumps that the loss does not explain | Decontamination check (Module 11) | Evaluation |
| Storage full | Free space under three checkpoints | Keep-last-three policy, alerts | Infrastructure |

The first two rows are why a plan launches a short run before the long one. The plan then becomes the run's configuration; for the 1B model, in the project's classes:

```python norun
# The 1B plan in the project's configuration classes, with Module 4's muP, launched on one node with
#   torchrun --standalone --nproc_per_node=8 <training script>
model = GPTConfig(vocab=50304, context=2048, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632,
                  mup_base_width=512)                    # 1,071,998,976 parameters; rates tuned at width 512
proxy = replace(model, width=512, heads=8, kv_heads=1, hidden=1408)   # the sweep's model (Exercise 4.1): 8 heads of 64, 1 KV head
train = TrainConfig(steps=191_000,     # 200 billion tokens
                    batch_size=128,    # b x W: 16 sequences per GPU x 8 GPUs in each micro-batch
                    accum=4,           # m = 4: B = 512 sequences, 1,048,576 tokens per step
                    lr=PEAK_LR,        # the proxy sweep's best; muP gives each hidden matrix PEAK_LR / 4
                    schedule="wsd", warmup=2000, decay_frac=0.2,
                    bf16=False)        # FSDP2's bf16 parameters compute in bf16; autocast would add nothing
# layout: fully_shard on every block and on the model, bf16 parameters (Module 6's fsdp_1b.py), torch.compile
# uncompiled, as fsdp_1b.py runs: batch_size=64, accum=8 (b = 8, m = 8), since eager code keeps 1.67 times the estimate
# the step on GPUs: Module 3's fast_step, with Module 4's group["lr"] = learning_rate(step, tc) * group["lr_mult"]
# held-out loss and a full checkpoint (keep 3) every 1,000 steps; benchmarks and bf16 weights every 5,000
```

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 10](../llm/module_10_EN.html#chinchilla) derives the compute-optimal split and [prices over-training](../llm/module_10_EN.html#beyond); [Module 12](../llm/module_12_EN.html#memory) counts the 16 bytes per parameter and works out [the bill](../llm/module_12_EN.html#bill); [Module 20](../llm/module_20_EN.html#operations) sets a checkpoint interval from Llama 3's failures. [AI Module 8](../ai/module_08_EN.html#s1) plans a 9.5-billion-parameter case study from its budget, [counts its memory](../ai/module_08_EN.html#s8), [shards it](../ai/module_08_EN.html#s9), [chooses its layout](../ai/module_08_EN.html#s10) and builds [a budget and memory calculator](../ai/module_08_EN.html#lab4); its [small run](../ai/module_08_EN.html#s13) is a one-GPU cousin of the 124M plan. [Systems for AI, Module 8](../ai-systems/module_08_EN.html#layouts) predicts the step time of five layouts of a 13-billion-parameter model, and [its Module 7](../ai-systems/module_07_EN.html#links) gives the link bandwidths. In this series, Module 3 measures MFU, Modules 5 to 7 build the layouts, Module 8 launches and restarts the job, and Modules 10 to 12 run, evaluate and release what these plans describe.

## Exercises {#exercises}

:::: exercise The 124M plan on A100s {#ex-9-1} ★
Plan the 124M run on eight A100 80GB GPUs at llm.c's quoted USD 14 an hour for the node and 40% MFU: tokens per second per GPU, hours of training and cost. llm.c's script expects about 300 ms per step for its GPT-2 small, which costs as many FLOPs per token as the series' 124M model by the same count, 854,654,976 (Module 3). What MFU does that imply, and how long and how much would the 19,073 steps take at that speed?
::: solution
At 40% of 312 TFLOP/s a GPU trains $0.4\times312\times10^{12}/854{,}654{,}976\approx146{,}024$ tokens a second, the node 1,168,191. The 9,999,745,024 tokens take 8,560 s, 2.38 hours: 19.0 GPU-hours, USD 33.3 at USD 1.75 each. llm.c's 300 ms per step of 524,288 tokens is 218,453 tokens per second per GPU, and $218{,}453\times854{,}654{,}976\approx1.87\times10^{14}$ FLOP/s, 59.8% of the A100's peak, Module 3's figure. At that speed the 19,073 steps take 95.4 minutes and cost USD 22.3, close to the USD 20 the script expects for its 18,865 steps. The H100 plan's training takes 45 minutes and USD 15: the H100's peak is 3.17 times the A100's, more than the ratio of their assumed prices, 1.43, so at the same MFU the H100 is the cheaper GPU for this run.
```check
same(Rational(14, 8), Rational(7, 4))
rA_ = Rational(4, 10)*312*10**12/f1_
rounds(rA_, "146024")
rounds(8*rA_, "1168191")
tA_ = Rational(9999745024)/(8*rA_)
rounds(tA_, "8560")
rounds(tA_/3600, "2.38")
rounds(tA_*8/3600, "19.0")
rounds(tA_/3600*14, "33.3")
rL_ = Rational(524288, 8)/Rational(3, 10)
rounds(rL_, "218453")
rounds(rL_*f1_/10**14, "1.87")
rounds(rL_*f1_/(312*10**12)*100, "59.8")
rounds(rL_*f1_/(312*10**12)*100, "60")
rounds(19073*Rational(3, 10)/60, "95.4")
rounds(19073*Rational(3, 10)/3600*14, "22.3")
rounds(18865*Rational(3, 10)/60, "94.3")
rounds(tr1_/60, "45")
rounds(tr1_*8/3600*Rational(5, 2), "15")
rounds(Rational(989, 312), "3.17")
rounds(Rational(5, 2)/Rational(7, 4), "1.43")
```
:::
::::

:::: exercise The compute-optimal alternative {#ex-9-2} ★★
The node-week's compute-optimal model had 3.28 billion parameters. Take a shape near it: $L=32$, $d=3{,}072$, $h=24$, $h_{kv}=8$, $d_{\rm ff}=8{,}192$, with the 1B plan's vocabulary and context, which gives 3,375,959,040 parameters and 22,670,475,264 FLOPs per token. On the same node, how much memory does its state take per GPU under data parallelism, ZeRO-1 (in PyTorch's count, as the plans) and FSDP, and what is the largest micro-batch each allows within 72 GB? Choose a layout, $b$ and $m$ for $B=512$. How many tokens does the 1B plan's training compute, $1.51\times10^{21}$ FLOPs, buy this model?
::: solution
The state takes 54.0 GB per GPU under data parallelism, $9\times3.376=30.4$ GB under ZeRO-1 and 6.75 GB under FSDP. Keys and values have width $3{,}072/24\times8=1{,}024$, so $a=12\times3{,}072+4\times1{,}024+6\times8{,}192=90{,}112$ bytes, and a sequence saves $90{,}112\times2{,}048\times32$ bytes, 5.906 GB, plus 0.412 GB of logits: 6.318 GB. The largest micro-batches are 2, 6 and 10. FSDP with $b=8$ needs 57.3 GB, and 66.7 with activations 20% above the estimate. ZeRO-1 could take only $b=4$, since $b\,m=512/8=64$, at 55.7 GB, with four times the 1B plan's micro-batches. Choose FSDP with $b=8$ and $m=512/(8\times8)=8$. With full resharding and the same precision, FSDP traffic per step scales with $mN$. Twice as many micro-batches double the traffic per parameter. Including the larger parameter count gives $2\times3.376/1.072\approx6.3$ times the 1B plan's traffic per step. The 1B plan's $7{,}538{,}737{,}152\times200{,}278{,}016{,}000\approx1.51\times10^{21}$ FLOPs buy this model 66.6 billion tokens, 63,514 steps of 1,048,576, or 19.7 tokens per parameter, close to the rule of thumb of 20. It fits the node at the same training FLOP budget. Counting only work proportional to the number of parameters gives about 3.1 times the computation per generated token. Actual cost also depends on context length and hardware utilisation.
```check
NB_, fB_ = 3375959040, 22670475264
kvB_ = 3072//24*8
same(kvB_, 1024)
blkB_ = 2*3072**2 + 2*3072*kvB_ + 3*3072*8192
same(32*(blkB_ + 2*3072) + 50304*3072 + 3072, NB_)
same(6*(32*blkB_ + 50304*3072) + 12*32*3072*2048, fB_)
rounds(Rational(16*NB_, 10**9), "54.0")
rounds(9*Rational(NB_, 10**9), "30.4")
rounds(Rational(2*NB_, 10**9), "6.75")
aB_ = 12*3072 + 4*kvB_ + 6*8192
same(aB_, 90112)
actB_ = aB_*2048*32
rounds(Rational(actB_, 10**9), "5.906")
seqB_ = actB_ + log2_
rounds(Rational(seqB_, 10**9), "6.318")
same([floor((72*10**9 - s0_*NB_)/Rational(seqB_)) for s0_ in (16, 9, 2)], [2, 6, 10])
rounds(Rational(2*NB_ + 8*seqB_, 10**9), "57.3")
rounds((2*NB_ + 8*(Rational(12, 10)*actB_ + log2_))/10**9, "66.7")
rounds((9*NB_ + 4*seqB_)/10**9, "55.7")
same(Rational(512, 8*4), 16)
same(Rational(512, 8*8), 8)
rounds(Float(f2_*D2_)/10**21, "1.51")
DB_ = f2_*D2_/Rational(fB_)
rounds(DB_/10**9, "66.6")
rounds(DB_/2**20, "63514")
rounds(DB_/NB_, "19.7")
rounds(Rational(NB_, N2_), "3.1")
rounds(Rational(8*NB_, 4*N2_), "6.3")
```
:::
::::

:::: exercise Spot or on demand? {#ex-9-3} ★★★
Spot instances cost less, but the provider can take them back. Run the 1B plan on a spot node at a fraction $\rho$ of the on-demand price, preempted on average every $M$ seconds; each preemption costs a restart of $R$ seconds besides the lost work, and a full checkpoint pauses the run for $\delta$. Use Young's first-order approximation. Assume interruptions are uniformly distributed within a training interval, saves and paid restarts finish uninterrupted, and the useful time fraction is positive. Neglect losses on the on-demand node for the comparison. (a) Show that, saving at Young's interval, the share of the elapsed time that is lost is $\sqrt{2\delta/M}+R/M$, so that an hour of useful training costs $\rho/(1-\sqrt{2\delta/M}-R/M)$ of an on-demand hour. (b) With $\rho=\tfrac12$, $R=600$ s and $\delta=6.43$ s, find the $M$ below which spot costs more. (c) At $M=6$ hours, what is Young's interval, what share is lost, and what does the training cost against on demand?
::: solution
(a) Per unit of time, saving every $\tau$ costs $\delta/\tau$ and a failure loses half an interval on average, $\tau/(2M)$ ([Foundation Models, Module 20](../llm/module_20_EN.html#operations)). The sum is smallest at $\tau^*=\sqrt{2\delta M}$, where both terms equal $\sqrt{\delta/(2M)}$, so together they cost $\sqrt{2\delta/M}$; each restart adds $R$ per $M$. If a share $\ell=\sqrt{2\delta/M}+R/M$ of the elapsed time is lost, a useful hour takes $1/(1-\ell)$ paid hours, at $\rho$ of the on-demand price. (b) Spot costs more when $\rho/(1-\ell)>1$, that is, when $\ell>1-\rho$. With $u=1/\sqrt M$ the boundary is $Ru^2+\sqrt{2\delta}\,u-(1-\rho)=0$, so
$$
\begin{aligned}
u&=\frac{\sqrt{2\delta+4R(1-\rho)}-\sqrt{2\delta}}{2R}\\
&\approx0.02603,
\end{aligned}
$$
and $M=1/u^2\approx1{,}475$ s, 24.6 minutes. The model favours half-price spot instances above this mean interval. The threshold is only indicative because the first-order approximation becomes less reliable when interruptions are frequent. (c) At $M=21{,}600$ s, $\tau^*=\sqrt{2\times6.43\times21{,}600}\approx527$ s, 8.8 minutes or 211 steps. The checkpoints and lost work cost 2.44% and the restarts 2.78%: 5.22% in all. An hour of training costs $0.5/0.9478=0.528$ of an on-demand hour, 47% less, and the run takes 5.5% longer. At $M=47.7$ days the same model gives 0.19% losses on the on-demand node, too small to reverse the decision here. In the six-hour example, restarts cost more than saves and lost work combined. Budget for times when spot capacity is unavailable as well.
```check
d0_, R0_, rho0_ = Rational(643, 100), 600, Rational(1, 2)
tau0_, M0_ = symbols("tau0_ M0_", positive=True)
loss0_ = d0_/tau0_ + tau0_/(2*M0_)
same(solve(diff(loss0_, tau0_), tau0_), [sqrt(2*d0_*M0_)])
same(simplify(loss0_.subs(tau0_, sqrt(2*d0_*M0_)) - sqrt(2*d0_/M0_)), 0)
same(simplify((d0_/tau0_).subs(tau0_, sqrt(2*d0_*M0_)) - sqrt(d0_/(2*M0_))), 0)
u0_ = (sqrt(2*d0_ + 4*R0_*(1 - rho0_)) - sqrt(2*d0_))/(2*R0_)
same(simplify(R0_*u0_**2 + sqrt(2*d0_)*u0_ - (1 - rho0_)), 0)
rounds(u0_, "0.02603")
rounds(1/u0_**2, "1475")
rounds(1/u0_**2/60, "24.6")
Mb_ = 1/u0_**2
same(simplify(sqrt(2*d0_/Mb_) + R0_/Mb_ - (1 - rho0_)), 0)
Ms_ = 6*3600
same(Ms_, 21600)
rounds(sqrt(2*d0_*Ms_), "527")
rounds(sqrt(2*d0_*Ms_)/60, "8.8")
rounds(sqrt(2*d0_*Ms_)/step2_, "211")
ls_ = sqrt(2*d0_/Ms_) + Rational(R0_, Ms_)
rounds(sqrt(2*d0_/Ms_)*100, "2.44")
rounds(Rational(R0_, Ms_)*100, "2.78")
rounds(ls_*100, "5.22")
rounds(1 - ls_, "0.9478")
rounds(rho0_/(1 - ls_), "0.528")
rounds((1 - rho0_/(1 - ls_))*100, "47")
rounds((1/(1 - ls_) - 1)*100, "5.5")
rounds((sqrt(2*d0_/M_) + R0_/M_)*100, "0.19")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Data parallelism fits the 1B plan at 66.6 GB per GPU. Why does the plan use FSDP?
- [x] It leaves headroom: with activations 20% above the estimate, data parallelism would need 75.1 GB, over the 72 GB limit
- [ ] FSDP moves less data than data parallelism
- [ ] Data parallelism cannot train models above 1 billion parameters
> FSDP needs 51.6 GB, or 60.1 GB with the 20% increase. Its communication on NVLink takes an estimated 2.7% of a step before overlap.

? Why is tensor parallelism usually kept inside one node?
- [ ] It cannot run across nodes
- [x] Its frequent activation all-reduces are on the critical path and benefit from fast local links
- [ ] It shards the optimiser state, which must stay local
> With four-way tensor parallelism on the 1B model, a micro-batch's all-reduces would take 39.4 ms on NVLink and 354 ms over the network, against 156.1 ms of compute.

? What motivates the 1B plan's choice to checkpoint more often than Young's interval?
- [ ] Young's interval, which is a few minutes for one node
- [x] Limiting lost progress if the run has to roll back after a spike or failure
- [ ] The write bandwidth of the storage alone
> With 47.7 days between failures, Young's interval is 2.02 hours for the 1B plan; saving every 1,000 steps, 42 minutes, costs 0.29% of the run instead of 0.18%.
```
