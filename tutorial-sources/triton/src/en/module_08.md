---
title: "FlashAttention: the backward pass and variants"
part: 2
minutes: 95
needs: this series' Modules 3, 5 and 7; [Systems for AI, Module 5](../ai-systems/module_05_EN.html), and [Foundation Models, Modules 17](../llm/module_17_EN.html) and [19](../llm/module_19_EN.html), help
lead: Derive attention gradients without saving a T × T probability matrix. Compare atomic updates with a second pass, then add document boundaries, sliding windows and RoPE to the kernels.
goals:
  - Derive dV, dP, dS, dQ and dK, form dS with D = rowsum(dO ∘ O) without a second pass over the keys, and say why the backward pass recomputes the scores instead of keeping P, which for the 124M model would take 24,576 bytes per token and layer against 48 for the log-sum-exp
  - Compare a dK/dV kernel over key blocks and a dQ pass with one kernel using atomic additions, and count what each costs; under an ideal H100 roofline with useful pairs and cached tile re-reads, one layer of the 124M model's attention takes 395 µs backward against 121 µs forward
  - Add a document mask, a sliding window and RoPE to the kernels, check each against a dense mask or against RoPE applied first, and read in the compiled code what fusing costs; in one A100 dK/dV build at head width 128, fusing RoPE increases the per-thread stack from 64 to 1,016 bytes and introduces local-memory accesses in the inner loop
---

Module 7's forward pass kept two things beside its inputs: the output $O$ and one number per query, the log-sum-exp $L$. Training needs more. Given $dO$, the gradient of the loss with respect to the output, the backward pass must return the gradients with respect to $Q$, $K$ and $V$, and it must find them without the $T\times T$ probabilities that the forward pass took care never to write. The backward pass can dominate training time within the attention operation. It does two and a half times the forward pass's matrix arithmetic, in FlashAttention-2's count, and it is harder to make fast: [Dao (2023)](https://arxiv.org/pdf/2307.08691#page=2) found the first FlashAttention's forward pass reaching 30–50% of an A100's peak and its backward pass only 25–35%. This lesson derives the gradients and the identity that lets them stream through blocks, shares the work between programs with or without atomic additions, counts the FLOPs and bytes, and reads what the compiler made of it. Then it adds three common training options: a mask for documents packed into one row, a sliding window, and RoPE applied inside the kernel instead of in a separate pass over memory. The checked run compares every gradient with PyTorch's autograd, in fp32 and fp16, causal or not, with grouped-query attention and a length that is not a multiple of the block, checks each mask against a dense one, and compiles the kernels for an A100 and an H100.

## Recomputing instead of storing {#recompute}

Take one head. With $\tau=1/\sqrt{d_h}$, the forward pass computed
$$
S=\tau QK^\top,\qquad O=PV,
$$
with $P=\mathrm{softmax}(S)$ taken along each row, and kept $L_i=\log\sum_j e^{S_{ij}}$ for each query $i$. That one number rebuilds any probability from its score, $P_{ij}=e^{S_{ij}-L_i}$, with no running maximum and no rescaling. The first FlashAttention kept the maximum and the sum of exponentials separately; FlashAttention-2 keeps only "the row-wise logsumexp $L$" (Dao, 2023, Section 3.1.2). For masked attention take disallowed scores as $-\infty$ and their probabilities as zero. We assume at least one allowed finite score per query and no dropout.

The alternative is to keep $P$, as attention written out in PyTorch does. Its $T^2$ entries per head cost memory, which grows with the square of the context, and bytes: the forward pass would write $P$ and the backward pass read it back, a pass over a $T\times T$ matrix each way. Each reconstruction needs another matrix product per tile, $QK^\top$, followed by exponentiation. Our two main backward kernels each reconstruct it. The second example counts both sides for the 124M model, and the trade is lopsided.

The gradients follow from the chain rule, one product at a time, as FlashAttention-2's Section 2.2 lists them. $O=PV$ gives
$$
dV=P^\top dO,\qquad dP=dO\,V^\top .
$$
Each row of $P$ is the softmax of a row of $S$, whose derivatives are $\partial P_{ij}/\partial S_{ik}=P_{ij}(\delta_{jk}-P_{ik})$, so
$$
dS_{ij}=P_{ij}\,(dP_{ij}-D_i),
$$
with
$$
D_i=\textstyle\sum_j P_{ij}\,dP_{ij}.
$$
Finally $S=\tau QK^\top$ gives
$$
dQ=\tau\,dS\,K,\qquad dK=\tau\,dS^\top Q .
$$
Each row of $dS$ sums to zero, because adding a constant to a row of scores leaves its probabilities unchanged, a property the first example uses as a check.

Everything here works tile by tile except $D_i$. It is a sum over the whole row, and the very first tile's $dS$ needs it. Computed as written, it needs every tile of the row first: one pass over the keys to add it up and a second to use it, or the whole row held at once, which is what tiling exists to avoid. [Appendix B of the first FlashAttention paper](https://arxiv.org/pdf/2205.14135) removes the pass. Since $dP_{ij}=dO_i\cdot v_j$,
$$
\begin{aligned}
D_i&=\textstyle\sum_j P_{ij}\,(dO_i\cdot v_j)\\
&=dO_i\cdot\textstyle\sum_j P_{ij}\,v_j=dO_i\cdot o_i ,
\end{aligned}
$$
a dot product of two vectors of $d_h$ numbers. A small kernel like [Triton tutorial 06](https://triton-lang.org/main/getting-started/tutorials/06-fused-attention.html)'s `_attn_bwd_preprocess` computes $D$ from $O$ and $dO$ once. Our main loops need no further reads of $O$. The code calls $D$ `delta` because `D` denotes the head width. Line 4 of [FlashAttention-2, Algorithm 2](https://arxiv.org/pdf/2307.08691#page=7) prints $\mathbb{R}^d$ for $D$, but a row sum gives one entry per query, hence $\mathbb{R}^N$. In finite precision the saved output has already been rounded, so the identity need not hold bit for bit.

```python norun
@triton.jit
def flash_bwd_preprocess_kernel(o_ptr, do_ptr, delta_ptr, T, D: tl.constexpr, BM: tl.constexpr, ACC: tl.constexpr):
    # D_i = rowsum(dO * O): the term dS = P * (dP - D) needs, as in tutorial 06's _attn_bwd_preprocess.
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    bh = tl.program_id(1).to(tl.int64)
    offs_d = tl.arange(0, D)
    ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
    o = tl.load(o_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    do = tl.load(do_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    tl.store(delta_ptr + bh * T + offs_m, tl.sum(o * do, axis=1), mask=offs_m < T)
```

::: example One row by hand
A query attends to three keys with probabilities $p=(0.5,0.3,0.2)$, and their values are $v_1=(1,0)$, $v_2=(0,1)$ and $v_3=(1,1)$, so its output is $o=0.5v_1+0.3v_2+0.2v_3=(0.7,0.5)$. The gradient arriving at the output is $dO=(1,3)$, so $dP_j=dO\cdot v_j$ gives $(1,3,4)$. Then $D=0.5\cdot1+0.3\cdot3+0.2\cdot4=2.2$, and $dO\cdot o=0.7+1.5=2.2$: the same number from two vectors of two entries, without the row. The row's score gradients are $dS_j=p_j(dP_j-D)$: $(-0.6,0.24,0.36)$, which sum to zero. Split the keys into blocks $\{1,2\}$ and $\{3\}$, and the first block's $dS$ depends, through $D$, on key 3: without the identity, a program would have to see the last block of the row before it could finish the first.
```check
p_ = [Rational(1, 2), Rational(3, 10), Rational(1, 5)]
vs_ = [Matrix([1, 0]), Matrix([0, 1]), Matrix([1, 1])]
o_ = sum((pj_*vj_ for pj_, vj_ in zip(p_, vs_)), zeros(2, 1))
same(o_, Matrix([Rational(7, 10), Rational(1, 2)]))
dO_ = Matrix([1, 3])
dP_ = [dO_.dot(vj_) for vj_ in vs_]
same(dP_, [1, 3, 4])
D_ = sum(pj_*dpj_ for pj_, dpj_ in zip(p_, dP_))
same(D_, Rational(11, 5))
same(dO_.dot(o_), Rational(11, 5))
dS_ = [pj_*(dpj_ - D_) for pj_, dpj_ in zip(p_, dP_)]
same(dS_, [Rational(-3, 5), Rational(6, 25), Rational(9, 25)])
same(sum(dS_), 0)
```
:::

::: example What keeping P would cost
The 124M model has $h=12$ heads and a context of $T=1{,}024$. Kept in bf16, $P$ takes $2hT=24{,}576$ bytes per token and layer; the log-sum-exp takes $4h=48$, a factor of $T/2=512$ less. The simplified planning model in Pretraining in Practice counts 24,576 bytes per token and layer for what a block of this model keeps, 0.302 GB through the 12 layers for a sequence of 1,024 tokens ([Module 9](../pretrain/module_09_EN.html#memory-layout)): keeping $P$ as well would double that estimate. At $T=8{,}192$ the same heads would need $12\times12\times8{,}192^2\times2$ bytes, 19.3 GB per sequence. The bytes moved are worse. For one layer of a micro-batch of 64 sequences, the size Pretraining in Practice plans for each H100, $P$ is $64\times12\times1{,}024^2\times2$ bytes, exactly 1.5 GiB; writing it in the forward pass and reading it back takes 961.6 µs at 3.35 TB/s, 2.4 times the 395.3 µs that this lesson's whole backward pass needs on the roofline (second section). Counting only allowed causal pairs, one score reconstruction needs 51.6 GFLOP, ideally 52.2 µs at 989 TFLOP/s, before softmax work. The two-pass design below performs this product twice. In a separate A100 experiment on GPT-2 medium (1,024 tokens, 16 heads of width 64, batch size 64), [Dao et al., Figure 2](https://arxiv.org/pdf/2205.14135#page=6) report 4.4 GB of HBM traffic and 7.3 ms for FlashAttention forward plus backward, versus 40.3 GB and 41.7 ms for the baseline. The figure’s GFLOP labels, 75.2 versus 66.6 (13% more), are not directly comparable to our full-batch matrix counts. For instance, just one dense score product at their stated dimensions already requires 137.4 GFLOP under our convention.
```check
h_, T_ = 12, 1024
same(2*h_*T_, 24576)
same(4*h_, 48)
same(Rational(2*h_*T_, 4*h_), 512)
same(Rational(T_, 2), 512)
rounds(12*1024*24576/Float(10)**9, "0.302")
rounds(12*12*8192**2*2/Float(10)**9, "19.3")
Pb_ = 64*12*1024**2*2
same(Rational(Pb_, 2**30), Rational(3, 2))
bw_ = Rational(335, 100)*10**12
rounds(2*Pb_/bw_*10**6, "961.6")
rounds((2*Pb_/bw_)/(Rational(13*100663296 + 5*3145728, 1)/bw_), "2.4")
rounds(4*64*12*524800*64/2/Float(10)**9, "51.6")
rounds(4*64*12*524800*64/2/(989*Float(10)**12)*10**6, "52.2")
rounds((Rational(752, 10)/Rational(666, 10) - 1)*100, "13")
rounds(Rational(403, 44), "9")
holds(Rational(73, 10) < Rational(417, 10))
rounds(2*64*16*1024**2*64/Float(10)**9, "137.4")
```
:::

## Splitting the work {#split}

FlashAttention-2’s Algorithm 2 exchanges the loops. Program $j$ takes one key block, loads $K_j$ and $V_j$, then visits the relevant query blocks. It recomputes scores using $Q_i$ and $K_j$, reconstructs probabilities using $L_i$, and accumulates $dV_j$ and $dK_j$ locally. In `flash_bwd_dkdv_kernel` the tile is transposed, keys by queries, so both gradients have one row per key. Here is the inner-loop excerpt.

```python norun
s_t = tl.dot(k, tl.trans(q)).to(ACC) * qk_scale              # scores transposed: (BN keys, BM queries)
p_t = tl.exp2(s_t - lse[None, :] * 1.4426950408889634)        # P from the saved log-sum-exp, rebuilt
p_t = tl.where(valid, p_t, 0.0)                               # the masks, as in the forward pass
dv += tl.dot(p_t.to(DOT), do).to(ACC)                         # dV = P^T dO
dp_t = tl.dot(v, tl.trans(do)).to(ACC)                        # dP = dO V^T, transposed
ds_t = p_t * (dp_t - delta[None, :])                          # dS = P (dP - D)
dk += tl.dot(ds_t.to(DOT), q).to(ACC)                         # dK = dS^T Q, times the scale at the end
```

$dK_j$ and $dV_j$ belong to the key block, so no other program touches them. $dQ_i=\tau\sum_j dS_{ij}K_j$ is the problem: several key blocks can contribute to it, from a different program. There are two ways to add the contributions up. FlashAttention-2 adds each contribution into $dQ$ with atomics. [FlashAttention-3](https://arxiv.org/pdf/2407.08608#page=18) dedicates a warp to these updates and uses a semaphore. Counting only the matrix multiplications gives five products per tile pair, $S$, $dV$, $dP$, $dQ$ and $dK$. The other way is a second pass, one program per block of queries, which recomputes $S$, $P$ and $dP$ for its row of tiles and keeps $dQ_i$ in registers, as the forward pass keeps $O_i$. No two programs write the same memory, but $S$ and $dP$ are computed twice: seven products instead of five. After preprocessing, Triton’s tutorial 06 does this inside one main launch: each program first accumulates $dK$ and $dV$ for a block of 128 keys over query blocks of 32, then $dQ$ for a block of 128 queries over key blocks of 32 (its `BLOCK_M1` and `BLOCK_N1` are 32 and 128, its `BLOCK_M2` and `BLOCK_N2` 128 and 32, at v3.9.0, with smaller slices in the masked region). PyTorch 2.16's FlexAttention template also computes all three in one launch, but each program does one job: those numbered past the key blocks compute $dQ$, the others $dK$ and $dV$ ([`flex_backwards.py.jinja`](https://github.com/pytorch/pytorch/blob/main/torch/_inductor/kernel/flex/templates/flex_backwards.py.jinja)). The series' library uses two kernels, `flash_bwd_dkdv_kernel` and `flash_bwd_dq_kernel`, which are easier to read and to compile one at a time. The tutorial's backward pass also assumes fp16, a length that is a multiple of 128 and as many key-value heads as query heads; the library's kernels mask any length, take bf16 through `DOT` and handle grouped-query attention.

A second pass fixes the accumulation order for a given binary and launch configuration. Atomic updates to one address can arrive in different orders, changing the low bits of $dQ$, as in Module 5. The lab adds eight dense partial products in two orders. This uses a synthetic unmasked score gradient and omits the final scale. Of the entries, 62% differ, but the largest absolute difference is only $2.4\times10^{-7}$. These are simulated orders. The interpreter serialises programs and cannot tell us whether actual GPU runs will differ. For reproducibility one can also impose a write order. PyTorch 2.16's [FlexAttention](https://github.com/pytorch/pytorch/blob/main/torch/nn/attention/flex_attention.py) can prepare order metadata for deterministic block-sparse FLASH backward using `compute_dq_write_order` in `create_block_mask`. The second pass adds two matrix products to five and changes memory traffic. Exercise 8.2 separates the arithmetic effect from the cost of atomics.

Grouped-query attention adds a second sum. Each key-value head serves `group` query heads, so its $dK$ and $dV$ add up the contributions of all of them (Dao, 2023). The library's dK/dV program loops over the query heads of its group, `for g in range(group)`, and accumulates them all in the same registers, so the sum needs no atomics; FlexAttention's template does the same, looping `off_g` over `GQA_SHARED_HEADS` query heads. The price is parallelism. The dK/dV launch has `group` times fewer programs, each doing `group` times the work. For Llama 3 8B, with 32 query heads sharing 8 key-value heads of 128 ([Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention)), a sequence of 1,024 tokens in blocks of 128 keys gives 64 programs, fewer than an H100's 132 SMs; the batch needs at least 3 sequences for there to be enough programs to cover all SMs. A program per query head with atomic additions into $dK$ and $dV$ would give four times as many, but leave the accumulation order unspecified again.

The work of each pass follows from its products. The forward pass does two per tile pair and the library's backward pass seven, four in the dK/dV kernel and three in the dQ kernel: 3.5 times the forward matrix FLOPs for the same set of query–key pairs. FlashAttention-2 counts five, and multiplies the forward FLOPs by 2.5 for its benchmarks; [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#measure) sets it beside the other counts in use. The compute block counts the `tl.dot` calls in the kernels' source, and reads the same 2, 4 and 3 from the instructions compiled for an A100. Bytes are counted as Module 7 counts compulsory traffic, each kernel reading its inputs once: the best case, in which the L2 cache serves the blocks that programs read again ([Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash)). The preprocess reads $O$ and $dO$ and writes $D$; the dK/dV kernel reads $Q$, $dO$, $K$, $V$, $L$ and $D$ and writes $dK$ and $dV$; the dQ kernel reads $Q$, $dO$, $K$, $V$, $L$ and $D$ and writes $dQ$. With as many key-value heads as query heads, that is 13 tensors of $T\times d_h$ per head, against the forward pass's 4, plus five fp32 numbers per query against one.

::: example One layer of the 124M model
One layer's attention over the plan's micro-batch of 64 sequences of 1,024 tokens, 12 heads of 64, causal, in bf16. Each tensor of $T\times d_h$ per head is $64\times12\times1{,}024\times64\times2$ bytes, 96 MiB, and the causal mask keeps $1{,}024\times1{,}025/2=524{,}800$ pairs per head. The forward pass does $4\times64\times12\times524{,}800\times64$ FLOPs, 103.2 G, and moves $4\times96$ MiB plus 3 MiB of log-sum-exp, 405.8 MB: 254 FLOP per byte, just below the H100's ridge of 295, so its roofline time is set by memory, 121.1 µs, against 104.3 µs of arithmetic. The backward pass does 361.1 GFLOP, 3.5 times as much, and moves 1,324.4 MB, 3.26 times as much: 273 FLOP per byte, still below the ridge, 395.3 µs of memory against 365.1 µs of arithmetic. Holding this byte count fixed, the aggregate roofline hides the extra arithmetic of the second pass. Five products would need 260.8 µs of compute. These FLOPs count the pairs the mask allows, so that they do not depend on the blocks; Module 7 counted the tiles its kernel executes, 116.0 GFLOP forward with its blocks of 128 by 64. Each main backward kernel also rebuilds $P$. Counting just the allowed pairs gives $2\times768\times524{,}800$ exponentials in all, 806 million, 206.7 µs at the 3.9 TFLOP/s of the H100's special-function units (Shah and others, 2024): below the bytes as well. The intensity grows in proportion to $T$, and the backward pass crosses the ridge near 1,100 tokens and the forward pass near 1,200. The aggregated ideal estimates for all 12 layers total 6.20 ms forward and backward, 4.4% of the plan's step of 0.142 s at 40% MFU. With atomics and blocks of 128, each entry of $dQ$ receives 4.5 additions on average: the causal mask leaves 36 of the 64 tile pairs per head, and each adds to 128 of the 1,024 rows.

This ratio compares estimates, not a measured share of step time. The actual kernels do extra work on masked entries. For instance, with square tiles of 128 in both backward loops, counting all visited tiles gives $7\times2\times768\times36\times128^2\times64$ matrix FLOPs, or 410.4 µs at peak, already above the 395.3 µs bandwidth estimate. Repeated loads, separate launches, preprocessing and atomics require their own analysis.
```check
x_ = 64*12*1024*64*2
same(Rational(x_, 2**20), 96)
same(1024*1025//2, 524800)
f_ = 4*64*12*524800*64
rounds(Float(f_)/10**9, "103.2")
row_ = 4*64*12*1024
same(Rational(row_, 2**20), 3)
bf_ = 4*x_ + row_
rounds(Float(bf_)/10**6, "405.8")
rounds(Rational(f_, bf_), "254")
rounds(Rational(989, 335)*100, "295")
bw_ = Rational(335, 100)*10**12
pk_ = 989*Rational(10**12)
rounds(bf_/bw_*10**6, "121.1")
rounds(f_/pk_*10**6, "104.3")
bb_ = 13*x_ + 5*row_
rounds(Float(7*f_/2)/10**9, "361.1")
rounds(Float(bb_)/10**6, "1324.4")
rounds(Rational(bb_, bf_), "3.26")
rounds(Rational(7*f_, 2*bb_), "273")
rounds(bb_/bw_*10**6, "395.3")
rounds(Rational(7*f_, 2)/pk_*10**6, "365.1")
rounds(Rational(5*f_, 2)/pk_*10**6, "260.8")
ridge_ = Rational(989, 335)*100
Tb_ = ridge_*(26*64 + 20)/(7*64) - 1
Tf_ = ridge_*(8*64 + 4)/(2*64) - 1
rounds(Tb_, "1.1e3")
rounds(Tf_, "1.2e3")
st_ = 12*(bf_/bw_ + bb_/bw_)
rounds(st_*1000, "6.20")
rounds(st_/Rational(142, 1000)*100, "4.4")
rounds(Float(2*64*1024*1152*768)/10**9, "116.0")
same(64*12, 768)
same(2*768*524800, 806092800)
rounds(Float(806092800)/10**6, "806")
rounds(806092800/(Rational(39, 10)*10**12)*10**6, "206.7")
holds(Rational(806092800, 1)/(Rational(39, 10)*10**12) < bb_/bw_)
same(8*9//2, 36)
same(Rational(36*128, 1024), Rational(9, 2))
same(1024//128*8, 64)
holds(64 < 132 and 2*64 < 132 and 3*64 >= 132)
rounds(7*2*768*36*128**2*64/pk_*10**6, "410.4")
same(32//8, 4)
```
:::

How do the kernels compile? The compute block builds them for the A100 and the H100 at head width 128 in bf16, using the nominal tile sizes of tutorial 06’s backward pass, blocks of 32 queries by 128 keys for dK/dV and 128 by 32 for dQ, and 8 warps where the tutorial uses 4. The products come out as `mma.sync` instructions of shape `m16n8k16` on the A100, 16 × 8 × 16 multiply-adds per warp, and their number gives the products per tile pair: 128 static instructions in the warp code, executed collectively by each of 8 warps, for a 32 × 128 tile at width 128 is four products, as in the source. That holds when each warp has its own share of every product. At blocks of 64 keys the count is 96, not 64: the compiler lays the 8 warps side by side along the 32 queries (`warpsPerCTA = [1, 8]` in the Triton GPU IR), so an even split of a 64 × 32 tile would give each warp 4 columns, half of an instruction’s 8, and the two products with 32-column outputs issue twice the instructions their arithmetic needs. The dK/dV kernel is the hungriest: it keeps $K_j$ and $V_j$ in bf16 and the accumulators $dK_j$ and $dV_j$ in fp32, 128 × 128 each, while computing four products, and the two accumulators alone take $2\times128\times128/256=128$ registers per thread. On the A100 it uses 255 registers per thread, the most ptxas gives, and reports 64 stack bytes per thread. On the H100 it uses 251 and reports zero stack bytes: there 16 of its 20 `wgmma` instructions read both operands from shared memory through descriptors and the other 4 read one, while the A100's `mma.sync` reads every operand from registers, which `ldmatrix` fills. The H100's version uses more shared memory instead, 115,200 bytes against 98,816. At the 124M model's head width of 64, or with blocks of 64 keys, the A100 build also reports a zero stack size.

The `spilled` column uses `cuobjdump`’s `STACK` field. A nonzero stack frame may indicate register pressure, but its size does not tell us how frequently local memory is accessed. Look at the [SASS instructions](https://docs.nvidia.com/cuda/cuda-binary-utilities/index.html) too. The lab counts local-memory stores (`STL`) and loads (`LDL`) and uses the shortest backward branch span as an estimate of the inner loop. The plain A100 build has 16 of each, all outside that span. This static check cannot determine execution frequency, cache hits or latency.

::: example Where the spill sits
A 64-byte frame per thread corresponds to 16 four-byte slots, 16 KiB across 256 threads. If every slot is written and read once, that is 16 KiB each way. At $T=1{,}024$ the first key block can visit 32 blocks of 32 queries per query head. The 32 local-memory instructions outside the estimated loop are less than a tenth of its 477 static instructions by count. With RoPE fused, 80 stores and 101 loads appear inside the loop, 181 of its 1,691 instructions, 10.7%. These percentages are not time shares. For the plain A100 build, 255 registers give $32\times255=8{,}160$ per warp, rounded to 8,192. Each sub-partition’s 16,384 registers hold two warps, hence eight per SM, one program or 12.5% theoretical occupancy. Its 98,816 shared bytes plus the driver’s 1,024, a total of 99,840, also fit only once in 167,936. On H100, 251 registers round to the same 8,192 per warp, but 116,224 shared bytes fit twice. Registers alone limit residency.
```check
same(Rational(64, 4), 16)
same(2*128*128//256, 128)
same(Rational(128*8*2*16*8*16, 2*32*128*128), 4)
same(Rational(32, 8), 4)
same(2*(64//16*1*(128//16)) + 2*(64//16*(128//8//8)*(32//16)), 96)
same(Rational(4*2*64*32*128, 8*2*16*8*16), 64)
same(256*64, 16384)
same(Rational(16384, 1024), 16)
holds(Rational(32, 477) < Rational(1, 10))
same(Rational(1024, 32), 32)
same(80 + 101, 181)
rounds(Rational(181, 1691)*100, "10.7")
same(32*255, 8160)
same(ceiling(Rational(8160, 256))*256, 8192)
same(16384 // 8192, 2)
same(4*2, 8)
same(8 // 8, 1)
rounds(Rational(8, 64)*100, "12.5")
same(98816 + 1024, 99840)
same(99840 % 128, 0)
same(164*1024 // 99840, 1)
same(ceiling(Rational(32*251, 256))*256, 8192)
same(115200 + 1024, 116224)
same(116224 % 128, 0)
same(228*1024 // 116224, 2)
```
:::

::: widget name=occupancy
Enter the A100's dK/dV kernel: 255 registers per thread, 98,816 bytes of shared memory and 8 warps. Which limits bind, and how many programs could be resident at once on the GPU's 108 SMs? Switch to the H100 and enter its version, 251 registers and 115,200 bytes: which limit is left? Then try the dK/dV kernel at blocks of 64 keys, 202 registers and 70,144 bytes, on the A100. How few registers would a second program of 8 warps need?
:::

## Documents, windows and positions {#variants}

A training run packs documents into rows of $T$ tokens, and a **document mask** keeps each token from attending to the documents before it in the row: a block-diagonal causal mask ([Foundation Models, Module 19](../llm/module_19_EN.html#packing)). The base library kernels take a document id per token and compare ids for every pair. This lesson's kernels take **spans** instead: for each token, the position of its document's first token and one past its last, which `doc_spans` builds from the ids, refusing a document whose tokens are not one run. A query $i$ then sees key $j$ when $\mathrm{start}_i\le j<\mathrm{end}_i$, and, if causal, $j\le i$. Spans give more than the mask. Because documents are runs, the keys that any query of a block can see lie between the start of the earliest document among its queries and the end of the latest, so the loop over key blocks can begin and end there, and key blocks wholly in other documents are never loaded. The dK/dV kernel bounds its loop over queries the same way, from its keys' spans. The forward pass:

```python norun
lo = 0
hi = T
if CAUSAL:
    hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
if WINDOW > 0:
    lo = tl.maximum(pid_m * BM - WINDOW + 1, 0)   # and those wholly before the first query's window
if HAS_DOC:
    start = tl.load(span_ptr + b * 2 * T + offs_m, mask=offs_m < T, other=T)
    end = tl.load(span_ptr + (b * 2 + 1) * T + offs_m, mask=offs_m < T, other=0)
    lo = tl.maximum(lo, tl.min(start, axis=0))   # and those wholly in other documents
    hi = tl.minimum(hi, tl.max(end, axis=0))
for start_n in range(lo // BN * BN, hi, BN):
    ...  # load this tile, then apply the per-pair mask and update the running state
```

The skipping works in whole tiles, so a tile that holds a single visible pair is computed whole, with the mask applied inside it. PyTorch's FlexAttention, which takes the mask as a Python function and, compiled for a GPU, can generate Triton kernels from it, keeps the same distinction in its `BlockMask`: tiles of 128 × 128 by default are empty and skipped, "full" and computed without a mask, or partial and masked. A **sliding window** is the same idea along the diagonal. The original [Mistral 7B](https://arxiv.org/pdf/2310.06825#page=2) uses a sliding window of 4,096 in each layer ([Foundation Models, Module 17](../llm/module_17_EN.html#ex-17-1)); here query $i$ sees key $j$ when $0\le i-j<W$, at most $W$ keys including itself (conventions for where a window ends differ, so check against the model's own reference). The forward loop rounds the first visible key down to a tile boundary. For a key at $j$, the last possible query is $j+W-1$, clipped to the sequence and document, and dK/dV still computes a whole final tile. For aligned square tiles of side $B_N$, at most $1+\lceil(W-1)/B_N\rceil$ key tiles are needed per query tile. The number of allowed pairs grows as $TW$ for $W\le T$, compared with dense $T^2$. Incomplete tiles still cost work.

::: example Four documents and a window
A row of 1,024 tokens holds documents of 300, 200, 400 and 124 tokens. Of the row's 524,800 causal pairs, $\sum_j\ell_j(\ell_j+1)/2=153{,}200$ lie inside a document, 29.2%. In blocks of 128 the causal mask alone leaves 36 tile pairs, and the kernel with the document mask computes 22 of them, 61.1%. The third block of queries, tokens 256 to 383, holds the end of the first document and the start of the second, so its keys run from 0, where the first document starts, to 383, its last query: three tiles. The 22 are exactly the tiles that hold a visible pair, and FlexAttention's `BlockMask` for the same mask counts 18 partial tiles and 4 full ones, 22 as well. Tiles straddle the boundaries, so they save less than the pairs do; blocks of 64 bring the share to 61 of 136, 44.9%. A window of 4,096 over 32,768 tokens, in blocks of 128, keeps 23.4% of the causal pairs. The first 32 blocks of queries visit 1, 2, … 32 key blocks, 528 in all, and each of the other 224 visits 33, the most a window of 4,096 allows: 7,920 tile pairs of 32,896, 24.1%.
```check
L_ = [300, 200, 400, 124]
same(sum(L_), 1024)
w_ = sum(n_*(n_ + 1)//2 for n_ in L_)
same(w_, 153200)
rounds(Rational(w_, 524800)*100, "29.2")
same(8*9//2, 36)
rounds(Rational(22, 36)*100, "61.1")
same(18 + 4, 22)
same(16*17//2, 136)
rounds(Rational(61, 136)*100, "44.9")
Wp_ = 4096*4097//2 + (32768 - 4096)*4096
rounds(Rational(Wp_, 32768*32769//2)*100, "23.4")
same(sum(range(1, 33)), 528)
same(32768//128 - 32, 224)
same(4096//128 + 1, 33)
same(1 + ceiling(Rational(4096 - 1, 128)), 33)
same(1 + ceiling(Rational(24 - 1, 32)), 2)
same(528 + 224*33, 7920)
same(256*257//2, 32896)
rounds(Rational(7920, 32896)*100, "24.1")
same(2*128, 256)
same(3*128 - 1, 383)
```
:::

[RoPE](https://arxiv.org/pdf/2104.09864) rotates coordinate pairs in each query and key by angles that depend on position and pair index ([Foundation Models, Module 17](../llm/module_17_EN.html#positions)), and a model usually applies it as a separate step between the projections and attention. A separate kernel reads $q$ and $k$ and writes them turned, and its backward pass reads $dq$ and $dk$ and writes them turned back: two passes over memory that fused code does not need. Inside the attention kernels, $q$ and $k$ are turned as they are loaded, with the cosines and sines of the angles read from two small tables. The series' 124M model turns the pairs $(x_{2i},x_{2i+1})$, as Pretraining in Practice's core does, and Triton turns a whole block at once by reshaping it into pairs and splitting them:

```python norun
@triton.jit
def rope(x, cos, sin):
    # RoPE on a block: turn each pair (x[:, 2i], x[:, 2i + 1]) through the angle whose cosine and sine are
    # cos[:, i] and sin[:, i]. With -sin it turns back, which is what a gradient needs.
    x1, x2 = tl.split(tl.reshape(x, (x.shape[0], x.shape[1] // 2, 2)))
    return tl.reshape(tl.join(x1 * cos - x2 * sin, x1 * sin + x2 * cos), x.shape)
```

The backward pass needs one more step. The gradient arrives at the turned vectors $q'=R_tq$, and since $R_t$ is a rotation, $dq=R_t^\top dq'$, the same rotation by $-t\theta$. So the dQ kernel turns $q$ once, each block of $k$ as it loads it and $dq$ back before storing it, and the dK/dV kernel turns its $k$ once, every block of $q$ inside its loop and $dk$ back at the end. The checked run compares the result with RoPE applied first, through PyTorch's autograd, and `gradcheck` tests it in float64 together with a document mask and a window. Removing a separate pass can increase register pressure. At head width 128 the dK/dV kernel with RoPE needs 139,776 bytes of shared memory instead of 98,816 and reports 1,016 stack bytes per thread on the A100, with 80 stores and 101 loads inside the inner loop, where every block of $q$ is turned again on every pass. Fusing put more values in a kernel whose registers were already full. This is a sketch, not a tuned kernel: a tuned one would choose its tiles for the work it now does, and only a GPU can say which version is faster.

::: example What fusing RoPE saves
For one layer of the 124M model over the micro-batch of 64 sequences, $q$ and $k$ are 96 MiB each in bf16. A separate RoPE kernel reads both and writes both, 384 MiB, 120.2 µs at 3.35 TB/s, and its backward pass the same again. Over 12 layers, forward and backward, that is 24 passes, 2.88 ms, 47% of the 6.20 ms that attention's own kernels need on the roofline. Both designs read the tables. Their unique storage is: 1,024 positions × 32 angles × 4 bytes, for the cosines and the sines, 262,144 bytes, a 1,536th of one separate pass. The fused version can repeat the table reads and rotations of $q$ and $k$ across tiles. The estimated traffic of the separate passes is not a prediction of the net time saved.
```check
x_ = 64*12*1024*64*2
same(Rational(x_, 2**20), 96)
same(Rational(4*x_, 2**20), 384)
bw_ = Rational(335, 100)*10**12
rounds(4*x_/bw_*10**6, "120.2")
rounds(24*4*x_/bw_*1000, "2.88")
att_ = 12*((4*x_ + 4*64*12*1024) + (13*x_ + 5*4*64*12*1024))/bw_
rounds(att_*1000, "6.20")
rounds((24*4*x_/bw_)/att_*100, "47")
same(1024*32*4*2, 262144)
same(Rational(4*x_, 262144), 1536)
```
:::

::: compute Gradients, masks, counts and compiled code
The first block adapts this module’s part of `kernels.py` for a standalone demonstration, with fewer input checks. It includes `acc_type`, `dot_type`, `torch_dtype`, the FlashAttention kernels of Module 7 and this module with their launchers, `FlashAttentionFunction`, `attention_mask`, `attention_ref`, `attention_flops`, `attention_bytes`, `flash_block_pairs` and `saved_bytes`. It changes three things. The document mask comes as spans (`doc_spans`) instead of ids, and the kernels skip blocks outside them; a sliding window (`WINDOW`) and RoPE inside the kernels (`ROPE` and the helper `rope`) are new, with Pretraining in Practice's `rope_tables` and `rotate` as the reference; `attention_mask` and `flash_block_pairs` follow the new options. Also new are `explicit_attention`, `nonempty_tiles` and `attention_bwd_bytes`. It prints (1) the gradients against PyTorch's autograd through `scaled_dot_product_attention`, in fp32 and fp16, causal or not, with 4 query heads sharing 2 key-value heads and $T=100$, which is not a multiple of the block, and the bytes each version keeps for the backward pass; (2) `gradcheck` in float64 in fast mode; (3) the masks against a dense mask, and the tile pairs computed, with FlexAttention's count beside them; and (4) RoPE inside the kernels against RoPE applied first. The second block adds `GPUS` and `roofline` and prints (5) the FLOPs, bytes and roofline times of one layer of the 124M model, and two orders of adding $dQ$. The third adds the compile helpers (`TARGETS`, `compile_for`, `count_instructions`, `compiled_facts`) and, from Module 3, `sass`, `SM` and `programs_per_sm`, with `spills_in_inner_loop` new, and prints (6) the kernels compiled for the A100 and the H100. It prints no timings, and takes about 20 seconds alone: about 12 in the interpreter and seven compiles of one to two seconds each, four at a time.

**Before launching this standalone variant**, use nonempty `q` of shape `(B,H,T,D)` and `k,v` of shape `(B,H_kv,T,D)` with `H` divisible by `H_kv`, a common supported floating dtype and device, and the demonstrated power-of-two `BM, BN, D` of at least 16. Keep padded offsets in signed 32-bit range. The autograd wrapper makes contiguous copies as needed. Direct kernel calls assume contiguous storage, including the saved output and log-normalizer. These examples do not validate every shape or stride.

Use integer `doc` of shape `(B,T)` with one contiguous run per document id in each row. A positive integer `window` counts the current token in causal attention (0 disables it). Supply contiguous cosine and sine tables of shape `(T,D//2)` on the same device (move the CPU tables for CUDA). Treat the mask metadata and rotation tables as immutable constants through backward. The wrapper keeps these options on the context without the saved-tensor version checks or gradients for the tables.
```python
import os

# Read when triton and NumPy are imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU tensors.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # the interpreter's tl.dot is NumPy's matmul: one thread

import base64
import inspect
import json
import math
import re
import subprocess
import sys
import tempfile
import textwrap
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace

import torch
import torch.nn.functional as F
import triton
import triton.language as tl

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def dot_type(t):
    """The dtype tl.dot's operands are cast to: the tensor's own, except bfloat16 in the interpreter, where
    Triton 3.9.0 multiplies bf16's raw 16-bit patterns as integers; its fp32 products are exact."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


# --------------------------------------------------------------- Lessons 7 and 8: FlashAttention

@triton.jit
def rope(x, cos, sin):
    # RoPE on a block: turn each pair (x[:, 2i], x[:, 2i + 1]) through the angle whose cosine and sine are
    # cos[:, i] and sin[:, i]. With -sin it turns back, which is what a gradient needs.
    x1, x2 = tl.split(tl.reshape(x, (x.shape[0], x.shape[1] // 2, 2)))
    return tl.reshape(tl.join(x1 * cos - x2 * sin, x1 * sin + x2 * cos), x.shape)


@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, span_ptr, cos_ptr, sin_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, WINDOW: tl.constexpr, ROPE: tl.constexpr, ACC: tl.constexpr,
                     DOT: tl.constexpr):
    # FlashAttention-2's forward pass, after tutorial 06-fused-attention, with masks for any T, grouped-query
    # attention (`group` query heads share a key-value head) and three options: a document mask (span: for each
    # token, its document's first token and one past its last), a sliding window of WINDOW keys, and RoPE applied
    # to q and k as they are loaded (cos, sin: (T, D / 2)). Key blocks no query of the block can see are skipped.
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = b * (n_heads // group) + (bh % n_heads) // group
    q_ptr += bh.to(tl.int64) * T * D
    o_ptr += bh.to(tl.int64) * T * D
    k_ptr += kvh.to(tl.int64) * T * D
    v_ptr += kvh.to(tl.int64) * T * D
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    offs_h = tl.arange(0, D // 2)
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0)
    if ROPE:
        rows_q = offs_m[:, None] * (D // 2) + offs_h[None, :]
        q = rope(q.to(ACC), tl.load(cos_ptr + rows_q, mask=offs_m[:, None] < T, other=1.0),
                 tl.load(sin_ptr + rows_q, mask=offs_m[:, None] < T, other=0.0))
    q = q.to(DOT)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    lo = 0
    hi = T
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    if WINDOW > 0:
        lo = tl.maximum(pid_m * BM - WINDOW + 1, 0)   # and those wholly before the first query's window
    if HAS_DOC:
        start = tl.load(span_ptr + b * 2 * T + offs_m, mask=offs_m < T, other=T)
        end = tl.load(span_ptr + (b * 2 + 1) * T + offs_m, mask=offs_m < T, other=0)
        lo = tl.maximum(lo, tl.min(start, axis=0))   # and those wholly in other documents
        hi = tl.minimum(hi, tl.max(end, axis=0))
    for start_n in range(lo // BN * BN, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0)
        if ROPE:
            rows = cols[:, None] * (D // 2) + offs_h[None, :]
            k = rope(k.to(ACC), tl.load(cos_ptr + rows, mask=cols[:, None] < T, other=1.0),
                     tl.load(sin_ptr + rows, mask=cols[:, None] < T, other=0.0))
        k = k.to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if WINDOW > 0:
            valid = valid & (offs_m[:, None] - cols[None, :] < WINDOW)
        if HAS_DOC:
            valid = valid & (cols[None, :] >= start[:, None]) & (cols[None, :] < end[:, None])
        s = tl.where(valid, s, -float("inf"))
        m_new = tl.maximum(m_i, tl.max(s, axis=1))
        m_use = tl.where(m_new == -float("inf"), 0.0, m_new)   # a row with no valid key yet: avoid -inf - (-inf)
        alpha = tl.exp2(m_i - m_use)                            # rescales what was summed against the old max
        p = tl.exp2(s - m_use[:, None])
        l_i = l_i * alpha + tl.sum(p, axis=1)
        acc = acc * alpha[:, None] + tl.dot(p.to(DOT), v).to(ACC)
        m_i = m_new
    l_i = tl.where(l_i == 0.0, 1.0, l_i)   # a row with no valid key at all (padding past T under a document mask)
    acc = acc / l_i[:, None]
    lse = (m_i + tl.log2(l_i)) * 0.6931471805599453   # natural-log log-sum-exp of the scaled scores, per query
    tl.store(o_ptr + offs_m[:, None] * D + offs_d[None, :], acc.to(o_ptr.dtype.element_ty), mask=offs_m[:, None] < T)
    tl.store(lse_ptr + bh.to(tl.int64) * T + offs_m, lse, mask=offs_m < T)


def doc_spans(doc):
    """(B, 2, T) int32 from document ids (B, T): for each token, its document's first token and one past its last.
    Packing puts each document in one run of tokens; an id that comes back after another is refused."""
    B, T = doc.shape
    pos = torch.arange(T, device=doc.device).expand(B, T)
    first = torch.ones(B, T, dtype=torch.bool, device=doc.device)
    first[:, 1:] = doc[:, 1:] != doc[:, :-1]
    last = torch.ones_like(first)
    last[:, :-1] = first[:, 1:]
    assert all(first[i].sum() == doc[i].unique().numel() for i in range(B)), "each document must be one run of tokens"
    start = torch.where(first, pos, 0).cummax(dim=1).values
    end = torch.where(last, pos + 1, T).flip(1).cummin(dim=1).values.flip(1)
    return torch.stack([start, end], dim=1).to(torch.int32).contiguous()


def _attention_args(q, k, v, sm_scale, doc, window, causal, rope):
    B, H, T, D = q.shape
    if k.ndim != 4 or k.shape[1] < 1 or k.shape != v.shape or k.shape != (B, k.shape[1], T, D) or H % k.shape[1]:
        raise ValueError("K and V must match and their head count must divide the query head count")
    assert D >= 16 and D & (D - 1) == 0, "the head width must be a power of 2, at least 16"
    assert window == 0 or causal, "a sliding window here looks back only: it needs the causal mask"
    sm_scale = 1 / math.sqrt(D) if sm_scale is None else sm_scale
    if q.device != k.device or q.device != v.device or q.dtype != k.dtype or q.dtype != v.dtype:
        raise ValueError("Q, K and V must share a device and dtype")
    if doc is not None and (doc.shape != (B, T) or doc.device != q.device or
                            doc.dtype not in (torch.int32, torch.int64)):
        raise ValueError("expected one integer document id per token on the input device")

    if not isinstance(window, int) or window < 0:
        raise ValueError("window must be a nonnegative integer")
    if rope is not None and (len(rope) != 2 or any(t.shape != (T, D // 2) or t.device != q.device for t in rope)):
        raise ValueError("expected two rotation tables of shape (T, D // 2) on the input device")
    span = None if doc is None else doc_spans(doc)
    cos, sin = (None, None) if rope is None else (t.to(torch_dtype(acc_type(q))).contiguous() for t in rope)
    return B, H, T, D, H // k.shape[1], sm_scale, span, cos, sin


def flash_attention_forward(q, k, v, causal=True, sm_scale=None, doc=None, window=0, rope=None, BM=64, BN=64):
    """Attention output and the log-sum-exp of each query's scores. doc (B, T): a document id per token, each
    document one run of tokens; a query attends only to keys of its own document (and, if causal, not after it).
    window: if positive, a query sees only the `window` keys up to itself. rope: (cos, sin), each (T, D / 2), to
    turn q and k inside the kernel."""
    B, H, T, D, group, sm_scale, span, cos, sin = _attention_args(q, k, v, sm_scale, doc, window, causal, rope)
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
    o = torch.empty_like(q)
    lse = q.new_empty(B, H, T, dtype=torch_dtype(acc_type(q)))
    flash_fwd_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, o, lse, span, cos, sin, H, group, T, sm_scale, D=D, BM=BM,
                                                  BN=BN, CAUSAL=causal, HAS_DOC=span is not None, WINDOW=window,
                                                  ROPE=cos is not None, ACC=acc_type(q), DOT=dot_type(q))
    return o, lse


@triton.jit
def flash_bwd_preprocess_kernel(o_ptr, do_ptr, delta_ptr, T, D: tl.constexpr, BM: tl.constexpr, ACC: tl.constexpr):
    # D_i = rowsum(dO * O): the term dS = P * (dP - D) needs, as in tutorial 06's _attn_bwd_preprocess.
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    bh = tl.program_id(1).to(tl.int64)
    offs_d = tl.arange(0, D)
    ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
    o = tl.load(o_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    do = tl.load(do_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    tl.store(delta_ptr + bh * T + offs_m, tl.sum(o * do, axis=1), mask=offs_m < T)


@triton.jit
def flash_bwd_dkdv_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dk_ptr, dv_ptr, span_ptr, cos_ptr, sin_ptr,
                          n_heads, group, T, sm_scale, D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr,
                          CAUSAL: tl.constexpr, HAS_DOC: tl.constexpr, WINDOW: tl.constexpr, ROPE: tl.constexpr,
                          ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BN keys of one key-value head. It recomputes P^T from the saved log-sum-exp
    # block by block over the queries of every head in its group, and accumulates dV = P^T dO and
    # dK = scale * dS^T Q with dS = P * (dP - D), dP = dO V^T. Looping over the group here, not launching a
    # program per query head, keeps grouped-query attention free of atomics.
    pid_n = tl.program_id(0)
    bkv = tl.program_id(1)
    n_kv = n_heads // group
    b = bkv // n_kv
    offs_n = pid_n * BN + tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    offs_h = tl.arange(0, D // 2)
    kv_ptrs = bkv.to(tl.int64) * T * D + offs_n[:, None] * D + offs_d[None, :]
    k = tl.load(k_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0)
    if ROPE:
        rows_k = offs_n[:, None] * (D // 2) + offs_h[None, :]
        cos_k = tl.load(cos_ptr + rows_k, mask=offs_n[:, None] < T, other=1.0)
        sin_k = tl.load(sin_ptr + rows_k, mask=offs_n[:, None] < T, other=0.0)
        k = rope(k.to(ACC), cos_k, sin_k)
    k = k.to(DOT)
    v = tl.load(v_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0).to(DOT)
    dk = tl.zeros([BN, D], ACC)
    dv = tl.zeros([BN, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    lo = 0
    hi = T
    if CAUSAL:
        lo = pid_n * BN   # queries before this key block cannot see it
    if WINDOW > 0:
        hi = tl.minimum(pid_n * BN + BN - 1 + WINDOW, T)   # nor can queries past its last key's window
    if HAS_DOC:
        start = tl.load(span_ptr + b * 2 * T + offs_n, mask=offs_n < T, other=T)
        end = tl.load(span_ptr + (b * 2 + 1) * T + offs_n, mask=offs_n < T, other=0)
        lo = tl.maximum(lo, tl.min(start, axis=0))   # nor queries in other documents
        hi = tl.minimum(hi, tl.max(end, axis=0))
    for g in range(group):
        bh = (b * n_heads + (bkv % n_kv) * group + g).to(tl.int64)
        for start_m in range(lo // BM * BM, hi, BM):
            offs_m = start_m + tl.arange(0, BM)
            q_ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
            q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0)
            if ROPE:
                rows = offs_m[:, None] * (D // 2) + offs_h[None, :]
                q = rope(q.to(ACC), tl.load(cos_ptr + rows, mask=offs_m[:, None] < T, other=1.0),
                         tl.load(sin_ptr + rows, mask=offs_m[:, None] < T, other=0.0))
            q = q.to(DOT)
            do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
            lse = tl.load(lse_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            delta = tl.load(delta_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            s_t = tl.dot(k, tl.trans(q)).to(ACC) * qk_scale              # scores transposed: (BN keys, BM queries)
            p_t = tl.exp2(s_t - lse[None, :] * 1.4426950408889634)
            valid = (offs_n[:, None] < T) & (offs_m[None, :] < T)
            if CAUSAL:
                valid = valid & (offs_m[None, :] >= offs_n[:, None])
            if WINDOW > 0:
                valid = valid & (offs_m[None, :] - offs_n[:, None] < WINDOW)
            if HAS_DOC:
                valid = valid & (offs_m[None, :] >= start[:, None]) & (offs_m[None, :] < end[:, None])
            p_t = tl.where(valid, p_t, 0.0)
            dv += tl.dot(p_t.to(DOT), do).to(ACC)
            dp_t = tl.dot(v, tl.trans(do)).to(ACC)
            ds_t = p_t * (dp_t - delta[None, :])
            dk += tl.dot(ds_t.to(DOT), q).to(ACC)
    if ROPE:
        dk = rope(dk, cos_k, -sin_k)   # the gradient reached the turned key: turn it back
    tl.store(dk_ptr + kv_ptrs, (dk * sm_scale).to(dk_ptr.dtype.element_ty), mask=offs_n[:, None] < T)
    tl.store(dv_ptr + kv_ptrs, dv.to(dv_ptr.dtype.element_ty), mask=offs_n[:, None] < T)


@triton.jit
def flash_bwd_dq_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dq_ptr, span_ptr, cos_ptr, sin_ptr,
                        n_heads, group, T, sm_scale, D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr,
                        CAUSAL: tl.constexpr, HAS_DOC: tl.constexpr, WINDOW: tl.constexpr, ROPE: tl.constexpr,
                        ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BM queries of one head: dQ = scale * dS K, over the key blocks the forward pass
    # visited. (Tutorial 06 computes dQ in the same launch as dK and dV; a second kernel is easier to read.)
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = (b * (n_heads // group) + (bh % n_heads) // group).to(tl.int64)
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    offs_h = tl.arange(0, D // 2)
    q_ptrs = bh.to(tl.int64) * T * D + offs_m[:, None] * D + offs_d[None, :]
    q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0)
    if ROPE:
        rows_q = offs_m[:, None] * (D // 2) + offs_h[None, :]
        cos_q = tl.load(cos_ptr + rows_q, mask=offs_m[:, None] < T, other=1.0)
        sin_q = tl.load(sin_ptr + rows_q, mask=offs_m[:, None] < T, other=0.0)
        q = rope(q.to(ACC), cos_q, sin_q)
    q = q.to(DOT)
    do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
    lse = tl.load(lse_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    delta = tl.load(delta_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    dq = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    lo = 0
    hi = T
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)
    if WINDOW > 0:
        lo = tl.maximum(pid_m * BM - WINDOW + 1, 0)
    if HAS_DOC:
        start = tl.load(span_ptr + b * 2 * T + offs_m, mask=offs_m < T, other=T)
        end = tl.load(span_ptr + (b * 2 + 1) * T + offs_m, mask=offs_m < T, other=0)
        lo = tl.maximum(lo, tl.min(start, axis=0))
        hi = tl.minimum(hi, tl.max(end, axis=0))
    for start_n in range(lo // BN * BN, hi, BN):
        cols = start_n + offs_n
        kv_ptrs = kvh * T * D + cols[:, None] * D + offs_d[None, :]
        k = tl.load(k_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0)
        if ROPE:
            rows = cols[:, None] * (D // 2) + offs_h[None, :]
            k = rope(k.to(ACC), tl.load(cos_ptr + rows, mask=cols[:, None] < T, other=1.0),
                     tl.load(sin_ptr + rows, mask=cols[:, None] < T, other=0.0))
        k = k.to(DOT)
        v = tl.load(v_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        p = tl.exp2(s - lse[:, None] * 1.4426950408889634)
        valid = (offs_m[:, None] < T) & (cols[None, :] < T)
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if WINDOW > 0:
            valid = valid & (offs_m[:, None] - cols[None, :] < WINDOW)
        if HAS_DOC:
            valid = valid & (cols[None, :] >= start[:, None]) & (cols[None, :] < end[:, None])
        p = tl.where(valid, p, 0.0)
        dp = tl.dot(do, tl.trans(v)).to(ACC)
        ds = p * (dp - delta[:, None])
        dq += tl.dot(ds.to(DOT), k).to(ACC)
    if ROPE:
        dq = rope(dq, cos_q, -sin_q)
    tl.store(dq_ptr + q_ptrs, (dq * sm_scale).to(dq_ptr.dtype.element_ty), mask=offs_m[:, None] < T)


def flash_attention_backward(do, q, k, v, o, lse, causal=True, sm_scale=None, doc=None, window=0, rope=None,
                             BM=64, BN=64):
    B, H, T, D, group, sm_scale, span, cos, sin = _attention_args(q, k, v, sm_scale, doc, window, causal, rope)
    if do.shape != q.shape or o.shape != q.shape or lse.shape != (B, H, T):
        raise ValueError("attention outputs and gradients must match the forward pass")
    if any(x.device != q.device for x in (o, do, lse)):
        raise ValueError("attention outputs and gradients must be on the input device")
    q, k, v, o, lse = (x.contiguous() for x in (q, k, v, o, lse))

    do = do.contiguous()
    flags = dict(D=D, BM=BM, BN=BN, CAUSAL=causal, HAS_DOC=span is not None, WINDOW=window, ROPE=cos is not None,
                 ACC=acc_type(q), DOT=dot_type(q))
    delta = torch.empty_like(lse)
    flash_bwd_preprocess_kernel[(triton.cdiv(T, BM), B * H)](o, do, delta, T, D=D, BM=BM, ACC=acc_type(q))
    dk, dv = torch.empty_like(k), torch.empty_like(v)
    flash_bwd_dkdv_kernel[(triton.cdiv(T, BN), B * H // group)](q, k, v, do, lse, delta, dk, dv, span, cos, sin, H,
                                                                group, T, sm_scale, **flags)
    dq = torch.empty_like(q)
    flash_bwd_dq_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, do, lse, delta, dq, span, cos, sin, H, group, T,
                                                     sm_scale, **flags)
    return dq, dk, dv


class FlashAttentionFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, q, k, v, causal=True, sm_scale=None, doc=None, window=0, rope=None, BM=64, BN=64):
        q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
        o, lse = flash_attention_forward(q, k, v, causal, sm_scale, doc, window, rope, BM, BN)
        ctx.save_for_backward(q, k, v, o, lse)   # O(T) per head beyond the inputs: the scores are recomputed
        ctx.args = (causal, sm_scale, doc, window, rope, BM, BN)
        return o

    @staticmethod
    def backward(ctx, do):
        q, k, v, o, lse = ctx.saved_tensors
        return (*flash_attention_backward(do, q, k, v, o, lse, *ctx.args), *[None] * 7)


def flash_attention(q, k, v, causal=True, sm_scale=None, doc=None, window=0, rope=None, BM=64, BN=64):
    return FlashAttentionFunction.apply(q, k, v, causal, sm_scale, doc, window, rope, BM, BN)


def attention_mask(T, causal=True, doc=None, window=0, device=None):
    """The dense boolean mask (True: may attend) that flash attention applies block by block: (T, T) or (B, T, T)."""
    mask = torch.ones(T, T, dtype=torch.bool, device=device)
    if causal:
        mask = mask.tril()
    if window:
        mask = mask & ~torch.ones_like(mask).tril(-window)   # key j is visible from query i only if i - j < window
    if doc is not None:
        mask = mask & (doc[:, :, None] == doc[:, None, :])
    return mask


def attention_ref(q, k, v, causal=True, sm_scale=None, doc=None, window=0):
    """PyTorch's scaled_dot_product_attention with the same mask, in float32 (float64 for float64 inputs)."""
    dt = torch.float64 if q.dtype == torch.float64 else torch.float32
    mask = attention_mask(q.shape[2], causal, doc, window, q.device)
    if doc is not None:
        mask = mask[:, None]   # (B, 1, T, T): the same for every head
    out = F.scaled_dot_product_attention(q.to(dt), k.to(dt), v.to(dt), attn_mask=mask, scale=sm_scale,
                                         enable_gqa=k.shape[1] < q.shape[1])
    return out.to(q.dtype)


def rope_tables(T, D, base=10000.0):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/D), for every position t, as Pretraining in
    Practice's core computes them for its model."""
    theta = base ** (-torch.arange(0, D, 2, dtype=torch.float64) / D)
    angles = torch.arange(T, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


def explicit_attention(q, k, v, causal=True):
    """Materialize both scores and P. Backward saves P and, in the causal case, the Boolean mask."""
    s = q @ k.transpose(-1, -2) / math.sqrt(q.shape[-1])
    if causal:
        s = s.masked_fill(~attention_mask(q.shape[2], True, device=q.device), -float("inf"))
    return torch.softmax(s, dim=-1) @ v


def saved_bytes(fn, *args):
    """Run fn(*args) and count the bytes of the tensors autograd saves for the backward pass, each storage once,
    leaving out the storages of the arguments themselves (the caller holds those anyway). Returns (bytes, out)."""
    own = {a.untyped_storage().data_ptr() for a in args if isinstance(a, torch.Tensor)}
    seen = {}

    def pack(t):
        s = t.untyped_storage()
        if s.data_ptr() not in own:
            seen[s.data_ptr()] = s.nbytes()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        out = fn(*args)
    return sum(seen.values()), out


def flash_block_pairs(T, BM, BN, causal=True, window=0, span=None):
    """(query block, key block) pairs the forward kernel computes, by the same bounds as its loop; span (2, T) is
    one row of doc_spans. T x T over BM x BN tiles if nothing is masked."""
    pairs = 0
    for m in range(triton.cdiv(T, BM)):
        lo, hi = 0, T
        if causal:
            hi = min((m + 1) * BM, T)
        if window:
            lo = max(m * BM - window + 1, 0)
        if span is not None:
            rows = slice(m * BM, min((m + 1) * BM, T))
            lo, hi = max(lo, int(span[0, rows].min())), min(hi, int(span[1, rows].max()))
        pairs += len(range(lo // BN * BN, hi, BN))
    return pairs


def nonempty_tiles(mask, BM, BN):
    """BM x BN tiles of a dense (T, T) mask that hold at least one visible pair: the fewest a kernel can compute."""
    T = mask.shape[-1]
    return sum(bool(mask[i:i + BM, j:j + BN].any()) for i in range(0, T, BM) for j in range(0, T, BN))


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


def attention_bwd_bytes(B, H, H_kv, T, D, elem):
    """Backward traffic of the three kernels, each reading its inputs once (the L2 cache serving every re-read):
    the preprocess reads O and dO and writes D; dK/dV reads Q, dO, K, V, L and D and writes dK and dV; dQ reads
    Q, dO, K, V, L and D and writes dQ. L and D are fp32, one per query."""
    x, kv, row = B * H * T * D * elem, B * H_kv * T * D * elem, 4 * B * H * T
    return (2 * x + row) + (2 * x + 2 * kv + 2 * row + 2 * kv) + (2 * x + 2 * kv + 2 * row + x)




# ---------------------------------------------------------------------------------------------- the run

def grads(fn, dout, *inputs):
    """fn's output and its gradients with respect to each input, for the output gradient dout."""
    inputs = [t.detach().clone().requires_grad_() for t in inputs]
    out = fn(*inputs)
    out.backward(dout)
    return out.detach(), [t.grad for t in inputs]


def worst(got, ref):
    """The largest error of several tensors against their references, relative to the largest reference value."""
    scale = max(r.abs().max().item() for r in ref)
    errors = [(g.double() - r.double()).abs().max() for g, r in zip(got, ref, strict=True)]
    if not all(torch.isfinite(e) for e in errors):
        return float("inf")
    return max(errors).item() / (scale or 1.0)


torch.manual_seed(0)
B, H, H_kv, T, D = 1, 4, 2, 100, 32
print(f"1. Gradients against PyTorch autograd through scaled_dot_product_attention: B {B}, {H} query heads sharing "
      f"{H_kv} key-value heads, T {T}, D {D}, blocks of 32")
for dt, tol, tol_name in ((torch.float32, 1e-5, "1e-5"), (torch.float16, 2 ** -9, "2^-9")):
    for causal in (False, True):
        q, k, v = torch.randn(B, H, T, D).to(dt), torch.randn(B, H_kv, T, D).to(dt), torch.randn(B, H_kv, T, D).to(dt)
        dout = torch.randn(B, H, T, D).to(dt)
        _, got = grads(lambda q, k, v: flash_attention(q, k, v, causal, BM=32, BN=32), dout, q, k, v)
        _, ref = grads(lambda q, k, v: attention_ref(q, k, v, causal), dout.float(), q.float(), k.float(), v.float())
        e = worst(got, ref)
        print(f"   {str(dt)[6:]}, {'causal' if causal else 'not causal':10s} dq, dk and dv within {e:.1e} of the largest "
              f"gradient; within {tol_name}: {e <= tol}")
q, k, v = (torch.randn(B, H, T, D, requires_grad=True) for _ in range(3))
saved = {"explicit attention": saved_bytes(explicit_attention, q, k, v)[0],
         "this kernel": saved_bytes(lambda q, k, v: flash_attention(q, k, v, True, BM=32, BN=32), q, k, v)[0],
         "PyTorch's kernel on this CPU": saved_bytes(lambda q, k, v: F.scaled_dot_product_attention(
             q, k, v, is_causal=True), q, k, v)[0]}
print(f"   saved for the backward pass beyond q, k and v (fp32, {H} heads, causal), in bytes; P alone is "
      f"{B * H * T * T * 4:,}, o and the log-sum-exp {B * H * T * (D + 1) * 4:,}")
for label, n in saved.items():
    print(f"     {label:29s} {n:7,}")

print("2. gradcheck in float64, fast mode (one random direction): 2 query heads sharing 1 key-value head, T 24, "
      "blocks of 16")
q, k, v = (torch.randn(1, 2, 24, 16, dtype=torch.float64) for _ in range(3))
k, v = k[:, :1], v[:, :1]
for label, options in (("causal", {}),
                       ("causal, two documents, a window of 8 and RoPE",
                        dict(doc=torch.tensor([[0] * 10 + [1] * 14]), window=8, rope=rope_tables(24, 16)))):
    ok = torch.autograd.gradcheck(lambda q, k, v: flash_attention(q, k, v, True, BM=16, BN=16, **options),
                                  tuple(t.clone().requires_grad_() for t in (q, k, v)), fast_mode=True)
    print(f"   {label}: {ok}")

B = 2
doc = torch.stack([torch.repeat_interleave(torch.arange(3), torch.tensor([30, 45, 25])),
                   torch.repeat_interleave(torch.arange(2), torch.tensor([60, 40]))])
print(f"3. Masks against a dense mask: B {B}, {H}/{H_kv} heads, T {T}, D {D}, blocks of 32, fp32; documents of 30, "
      "45 and 25 tokens in one row and 60 and 40 in the other")
for label, causal, d, window in (("causal, documents", True, doc, 0), ("not causal, documents", False, doc, 0),
                                 ("causal, window 24", True, None, 24), ("causal, documents, window 24", True, doc, 24)):
    q, k, v = torch.randn(B, H, T, D), torch.randn(B, H_kv, T, D), torch.randn(B, H_kv, T, D)
    dout = torch.randn(B, H, T, D)
    o, got = grads(lambda q, k, v: flash_attention(q, k, v, causal, doc=d, window=window, BM=32, BN=32), dout, q, k, v)
    r, ref = grads(lambda q, k, v: attention_ref(q, k, v, causal, doc=d, window=window), dout, q, k, v)
    eo, eg = worst([o], [r]), worst(got, ref)
    pairs = sum(flash_block_pairs(T, 32, 32, causal, window, None if d is None else doc_spans(d)[i]) for i in range(B))
    print(f"   {label:28s} output {eo:.1e}, gradients {eg:.1e}; within 1e-5: {max(eo, eg) <= 1e-5}; tile pairs per "
          f"head pair of rows {pairs} of {B * flash_block_pairs(T, 32, 32, causal)}")
T1, lengths = 1024, [300, 200, 400, 124]
doc1 = torch.repeat_interleave(torch.arange(4), torch.tensor(lengths))[None]
mask1, span1 = attention_mask(T1, True, doc1)[0], doc_spans(doc1)[0]
print(f"   one row of T {T1:,} holding documents of {', '.join(map(str, lengths))} tokens, causal:")
for bs in (128, 64):
    print(f"     blocks of {bs:3d}: {flash_block_pairs(T1, bs, bs):3d} tile pairs without the document mask; with it the "
          f"kernel computes {flash_block_pairs(T1, bs, bs, True, 0, span1)}, and {nonempty_tiles(mask1, bs, bs)} "
          "tiles hold a visible pair")
from torch.nn.attention.flex_attention import create_block_mask

block_mask = create_block_mask(lambda b, h, q_idx, kv_idx: (q_idx >= kv_idx) & (doc1[0, q_idx] == doc1[0, kv_idx]),
                               None, None, T1, T1, device="cpu")
print(f"     PyTorch's FlexAttention, BlockMask of {block_mask.BLOCK_SIZE[0]} x {block_mask.BLOCK_SIZE[1]}: "
      f"{block_mask.kv_num_blocks.sum().item()} partial and {block_mask.full_kv_num_blocks.sum().item()} full tiles")
within, causal_pairs = sum(n * (n + 1) // 2 for n in lengths), T1 * (T1 + 1) // 2
print(f"     query-key pairs inside documents: {within:,} of {causal_pairs:,}, {within / causal_pairs:.1%}")
T2, W = 32768, 4096
window_pairs = W * (W + 1) // 2 + (T2 - W) * W
print(f"   T {T2:,}, a window of {W:,}, blocks of 128: {flash_block_pairs(T2, 128, 128, True, W):,} of "
      f"{flash_block_pairs(T2, 128, 128):,} tile pairs; {window_pairs / (T2 * (T2 + 1) // 2):.1%} of the causal pairs")

B = 1
cos, sin = rope_tables(T, D)
q, k, v = torch.randn(B, H, T, D), torch.randn(B, H_kv, T, D), torch.randn(B, H_kv, T, D)
dout = torch.randn(B, H, T, D)
o, got = grads(lambda q, k, v: flash_attention(q, k, v, True, rope=(cos, sin), BM=32, BN=32), dout, q, k, v)
r, ref = grads(lambda q, k, v: attention_ref(rotate(q, cos, sin), rotate(k, cos, sin), v, True), dout, q, k, v)
eo, eg = worst([o], [r]), worst(got, ref)
print(f"4. RoPE inside the kernel against RoPE applied first: B {B}, {H}/{H_kv} heads, T {T}, D {D}, causal, fp32")
print(f"   output {eo:.1e}, dq, dk and dv {eg:.1e} of the largest value; within 1e-5: {max(eo, eg) <= 1e-5}")
```
```output
1. Gradients against PyTorch autograd through scaled_dot_product_attention: B 1, 4 query heads sharing 2 key-value heads, T 100, D 32, blocks of 32
   float32, not causal dq, dk and dv within 1.2e-06 of the largest gradient; within 1e-5: True
   float32, causal     dq, dk and dv within 4.0e-07 of the largest gradient; within 1e-5: True
   float16, not causal dq, dk and dv within 4.2e-04 of the largest gradient; within 2^-9: True
   float16, causal     dq, dk and dv within 6.2e-04 of the largest gradient; within 2^-9: True
   saved for the backward pass beyond q, k and v (fp32, 4 heads, causal), in bytes; P alone is 160,000, o and the log-sum-exp 52,800
     explicit attention            170,000
     this kernel                    52,800
     PyTorch's kernel on this CPU   52,800
2. gradcheck in float64, fast mode (one random direction): 2 query heads sharing 1 key-value head, T 24, blocks of 16
   causal: True
   causal, two documents, a window of 8 and RoPE: True
3. Masks against a dense mask: B 2, 4/2 heads, T 100, D 32, blocks of 32, fp32; documents of 30, 45 and 25 tokens in one row and 60 and 40 in the other
   causal, documents            output 2.4e-07, gradients 3.5e-07; within 1e-5: True; tile pairs per head pair of rows 16 of 20
   not causal, documents        output 5.2e-07, gradients 6.7e-07; within 1e-5: True; tile pairs per head pair of rows 24 of 32
   causal, window 24            output 1.8e-07, gradients 2.8e-07; within 1e-5: True; tile pairs per head pair of rows 14 of 20
   causal, documents, window 24 output 1.6e-07, gradients 3.0e-07; within 1e-5: True; tile pairs per head pair of rows 14 of 20
   one row of T 1,024 holding documents of 300, 200, 400, 124 tokens, causal:
     blocks of 128:  36 tile pairs without the document mask; with it the kernel computes 22, and 22 tiles hold a visible pair
     blocks of  64: 136 tile pairs without the document mask; with it the kernel computes 61, and 61 tiles hold a visible pair
     PyTorch's FlexAttention, BlockMask of 128 x 128: 18 partial and 4 full tiles
     query-key pairs inside documents: 153,200 of 524,800, 29.2%
   T 32,768, a window of 4,096, blocks of 128: 7,920 of 32,896 tile pairs; 23.4% of the causal pairs
4. RoPE inside the kernel against RoPE applied first: B 1, 4/2 heads, T 100, D 32, causal, fp32
   output 1.5e-07, dq, dk and dv 3.5e-07 of the largest value; within 1e-5: True
```
```python
GPUS = {   # H100 SXM: HBM3 bandwidth (bytes/s) and dense bf16 tensor-core FLOP/s, as in Pretraining in Practice
    "H100": {"bandwidth": 3.35e12, "flops": 989e12},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


B, H, T, D = 64, 12, 1024, 64   # the 124M model: one micro-batch of Pretraining in Practice's plan, one layer
print(f"5. One attention layer of the 124M model on an H100's roofline: {B} sequences of {T:,} tokens, {H} heads of "
      f"{D}, causal, bf16")
products = {k.fn.__name__: inspect.getsource(k.fn).count("tl.dot(")
            for k in (flash_fwd_kernel, flash_bwd_dkdv_kernel, flash_bwd_dq_kernel)}
print("   matrix products per tile pair, counted in the source:",
      ", ".join(f"{name} {n}" for name, n in products.items()))
fwd = attention_flops(B, H, T, D)
per_product = fwd // 2
passes = {"forward": (fwd, attention_bytes(B, H, H, T, D, 2)),
          "backward": (7 * per_product, attention_bwd_bytes(B, H, H, T, D, 2))}
print("               GFLOP  x fwd        MB  FLOP/byte  compute us  memory us  roofline")
times = {}
for label, (flops, nbytes) in passes.items():
    r = roofline(nbytes, flops)
    times[label] = r["seconds"]
    print(f"   {label:9s} {flops / 1e9:7.1f} {flops / fwd:6.1f} {nbytes / 1e6:9,.1f} {r['intensity']:10.0f} "
          f"{r['compute_s'] * 1e6:11.1f} {r['memory_s'] * 1e6:10.1f}  {r['bound']}-bound")
print(f"   FlashAttention-2's count for the backward pass, 5 products: {5 * per_product / 1e9:.1f} GFLOP, "
      f"{5 * per_product / fwd} x the forward, {5 * per_product / GPUS['H100']['flops'] * 1e6:.1f} us of compute")
step = 12 * (times["forward"] + times["backward"])
print(f"   12 layers, forward and backward: {step * 1e3:.2f} ms, {step / 0.142:.1%} of the plan's 0.142 s step; the "
      f"H100's ridge is {GPUS['H100']['flops'] / GPUS['H100']['bandwidth']:.0f} FLOP per byte")
print(f"   P kept for the backward pass in bf16: {B * H * T * T * 2 / 2**30:.1f} GiB per layer; the log-sum-exp: "
      f"{4 * B * H * T / 2**20:.0f} MiB")
pairs = flash_block_pairs(T, 128, 128)
print(f"   dQ by atomics, blocks of 128: {pairs} tile pairs per head, so each dQ entry receives "
      f"{pairs * 128 / T} fp32 additions on average")

torch.manual_seed(1)
ds, k = torch.randn(T, T) / 100, torch.randn(T, D)   # one head's dS and K, fp32
parts = [ds[:, j:j + 128] @ k[j:j + 128] for j in range(0, T, 128)]   # the 8 key blocks' contributions to dQ
dq_in_order, dq_shuffled = torch.zeros(T, D), torch.zeros(T, D)
for j in range(len(parts)):
    dq_in_order += parts[j]
for j in torch.randperm(len(parts), generator=torch.Generator().manual_seed(2)).tolist():
    dq_shuffled += parts[j]
differ = (dq_in_order != dq_shuffled).sum().item()
print(f"   the 8 contributions to one head's dQ added in two orders, fp32: {differ:,} of {T * D:,} entries differ "
      f"({differ / (T * D):.0%}), by up to {(dq_in_order - dq_shuffled).abs().max().item():.1e}")
rope_pass = 4 * B * H * T * D * 2   # a separate RoPE kernel reads q and k and writes them turned; its backward, the same
print(f"   RoPE as a separate kernel: {rope_pass / 2**20:.0f} MiB per pass, {roofline(rope_pass)['seconds'] * 1e6:.1f} us; "
      f"forward and backward over 12 layers {24 * roofline(rope_pass)['seconds'] * 1e3:.2f} ms")
```
```output
5. One attention layer of the 124M model on an H100's roofline: 64 sequences of 1,024 tokens, 12 heads of 64, causal, bf16
   matrix products per tile pair, counted in the source: flash_fwd_kernel 2, flash_bwd_dkdv_kernel 4, flash_bwd_dq_kernel 3
               GFLOP  x fwd        MB  FLOP/byte  compute us  memory us  roofline
   forward     103.2    1.0     405.8        254       104.3      121.1  memory-bound
   backward    361.1    3.5   1,324.4        273       365.1      395.3  memory-bound
   FlashAttention-2's count for the backward pass, 5 products: 257.9 GFLOP, 2.5 x the forward, 260.8 us of compute
   12 layers, forward and backward: 6.20 ms, 4.4% of the plan's 0.142 s step; the H100's ridge is 295 FLOP per byte
   P kept for the backward pass in bf16: 1.5 GiB per layer; the log-sum-exp: 3 MiB
   dQ by atomics, blocks of 128: 36 tile pairs per head, so each dQ entry receives 4.5 fp32 additions on average
   the 8 contributions to one head's dQ added in two orders, fp32: 40,413 of 65,536 entries differ (62%), by up to 2.4e-07
   RoPE as a separate kernel: 384 MiB per pass, 120.2 us; forward and backward over 12 layers 2.88 ms
```
```python
# ------------------------------------------------------------------------- compiling for a GPU we do not have

TARGETS = {   # name: (backend, architecture, threads per warp)
    "sm_80": ("cuda", 80, 32),        # A100
    "sm_90": ("cuda", 90, 32),        # H100
    "sm_100": ("cuda", 100, 32),      # B200
    "gfx942": ("hip", "gfx942", 64),  # MI300X
}

_COMPILE = r"""
import base64, importlib.util, json, sys
import triton, triton.language as tl
from triton.compiler import ASTSource
from triton.backends.compiler import GPUTarget
job = json.load(sys.stdin)
spec = importlib.util.spec_from_file_location("kernel_source", job["path"])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
constexprs = {k: tl.dtype(v["dtype"]) if isinstance(v, dict) else v for k, v in job["constexprs"].items()}
attrs = {(i,): [["tt.divisibility", 16]] for i in job["divisible"]}
src = ASTSource(fn=getattr(module, job["name"]), signature=job["signature"], constexprs=constexprs, attrs=attrs)
kernel = triton.compile(src, target=GPUTarget(*job["target"]), options=job["options"])
asm = {k: v if isinstance(v, str) else base64.b64encode(v).decode() for k, v in kernel.asm.items()}
meta = {k: v for k, v in kernel.metadata._asdict().items() if isinstance(v, (bool, int, float, str))}
json.dump({"asm": asm, "metadata": meta}, sys.stdout)
"""


def compile_for(kernel, target, signature, constexprs=None, num_warps=4, num_stages=3, aligned=(), helpers=()):
    """Compile a @triton.jit kernel for a GPU this machine does not have. target is a key of TARGETS; signature
    maps each runtime argument to its type ("*fp16" for a pointer to fp16, "i32", "fp32"); constexprs gives the
    tl.constexpr arguments and any other argument to fix at compile time; helpers are the @triton.jit functions
    the kernel calls. Triton's launcher fixes an integer argument equal to 1 (a unit stride, say) at compile time
    and marks one that is a multiple of 16, which lets it vectorise: pass the first in constexprs and name the
    second in `aligned` to get the code a GPU would run. Pointers are taken to be 16-byte aligned, as PyTorch's
    tensors are. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

    The compiler runs in a fresh Python process without TRITON_INTERPRET: Triton builds its own library functions
    (tl.sum, tl.max, tl.zeros) for the interpreter or for the compiler when it is imported, not both. That process
    compiles from scratch, ignoring Triton's on-disk cache (which would hide a failure), and leaves source line
    numbers out of the PTX, so the text does not depend on where the file is."""
    constexprs = dict(constexprs or {})
    params = inspect.signature(kernel.fn).parameters
    sig = {name: "constexpr" if p.annotation is tl.constexpr or name in constexprs else signature[name]
           for name, p in params.items()}
    divisible = [i for i, name in enumerate(params) if sig[name].startswith("*") or name in aligned]
    source = "\n\n\n".join(textwrap.dedent(inspect.getsource(k.fn)) for k in (*helpers, kernel))
    with tempfile.TemporaryDirectory() as work:
        path = os.path.join(work, "kernel_source.py")
        with open(path, "w") as f:
            f.write("import triton\nimport triton.language as tl\n\n\n" + source)
        job = {"path": path, "name": kernel.fn.__name__, "signature": sig, "divisible": divisible,
               "constexprs": {k: {"dtype": v.name} if isinstance(v, tl.dtype) else v for k, v in constexprs.items()},
               "target": TARGETS[target], "options": {"num_warps": num_warps, "num_stages": num_stages}}
        env = {k: v for k, v in os.environ.items() if k != "TRITON_INTERPRET"}
        env.update(TRITON_ALWAYS_COMPILE="1", TRITON_DISABLE_LINE_INFO="1")
        flags = ["-s"] if sys.flags.no_user_site else []
        run = subprocess.run([sys.executable, *flags, "-c", _COMPILE], input=json.dumps(job), env=env, cwd=work,
                             capture_output=True, text=True)
    if run.returncode != 0:
        raise RuntimeError(f"compiling {kernel.fn.__name__} for {target} failed:\n{run.stderr[-3000:]}")
    out = json.loads(run.stdout)
    asm = {k: base64.b64decode(v) if k in ("cubin", "hsaco") else v for k, v in out["asm"].items()}
    return SimpleNamespace(target=target, asm=asm, metadata=SimpleNamespace(**out["metadata"]))


def count_instructions(code, mnemonic):
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic` ("ld.global.v4" counts
    ld.global.v4.b32; "mma.sync" counts every mma.sync.aligned... form). A predicate (@%p1) is skipped."""
    n = 0
    for line in code.splitlines():
        words = line.split()
        if words and words[0].startswith("@"):
            words = words[1:]
        n += bool(words) and words[0].rstrip(";").startswith(mnemonic)
    return n


def compiled_facts(compiled, count=("ld.global.v4", "mma.sync", "wgmma.mma_async", "cp.async", "ldmatrix")):
    """Facts about compiled code that do not need a GPU to read: the stages, instruction counts, the shared
    memory Triton allocates per program (metadata.shared), and registers and stack or scratch bytes per thread,
    from cuobjdump -res-usage on the cubin (NVIDIA) or the assembler's notes in the AMDGCN text (AMD)."""
    m = compiled.metadata
    facts = {"target": compiled.target, "stages": list(compiled.asm), "num_warps": m.num_warps,
             "num_stages": m.num_stages, "shared": m.shared}
    code = compiled.asm.get("ptx") or compiled.asm["amdgcn"]
    facts["count"] = {mnemonic: count_instructions(code, mnemonic) for mnemonic in count}
    if "cubin" in compiled.asm:
        tool = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin", "cuobjdump")
        with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
            f.write(compiled.asm["cubin"])
            f.flush()
            usage = subprocess.run([tool, "-res-usage", f.name], capture_output=True, text=True, check=True).stdout
        facts["registers"] = int(re.search(r"REG:(\d+)", usage).group(1))
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack frame size, a spill indicator
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts



NVIDIA_BIN = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin")   # ptxas, cuobjdump, nvdisasm


def sass(compiled):
    """The cubin's machine code (SASS), disassembled by the cuobjdump that ships with Triton."""
    with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
        f.write(compiled.asm["cubin"])
        f.flush()
        run = subprocess.run([os.path.join(NVIDIA_BIN, "cuobjdump"), "-sass", f.name], capture_output=True, text=True,
                             check=True)   # for sm_80 it also warns, on stderr, about the disassembler's format
    return run.stdout


def spills_in_inner_loop(code):
    """Local-memory stores (STL) and loads (LDL) of a SASS listing: in all, and inside the innermost loop, the
    shortest stretch of code that a backward branch (BRA to an earlier address) jumps back over."""
    listing = [(int(a, 16), op) for a, op in re.findall(r"^\s*/\*([0-9a-f]+)\*/\s+(?:@!?U?P[T0-9]+\s+)?([A-Z0-9_]+)",
                                                        code, flags=re.M)]
    jumps = [(int(t, 16), int(a, 16)) for a, t in re.findall(r"/\*([0-9a-f]+)\*/\s+(?:@!?U?P[T0-9]+\s+)?BRA[^;]*?"
                                                              r"(0x[0-9a-f]+)", code) if int(t, 16) < int(a, 16)]
    start, end = min(jumps, key=lambda j: j[1] - j[0])
    loop = [op for a, op in listing if start <= a <= end]
    ops = [op for a, op in listing]
    return {"STL": ops.count("STL"), "LDL": ops.count("LDL"), "loop": len(loop), "loop STL": loop.count("STL"),
            "loop LDL": loop.count("LDL")}


SM = {   # per streaming multiprocessor: 32-bit registers, resident warps and blocks, shared memory (all, and per block)
    "A100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 164 * 1024, "shared_per_block": 166912},
    "H100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 228 * 1024, "shared_per_block": 232448},
}


def programs_per_sm(gpu, registers, shared, num_warps):
    """Programs (thread blocks) of a compiled kernel resident on one SM, and the limits that bind, by the rules of
    cudaOccMaxActiveBlocksPerMultiprocessor in NVIDIA's cuda_occupancy.h (shipped with Triton): registers go to whole
    warps in units of 256, from 4 sub-partitions that each hold a quarter of the SM's registers; each program's shared
    memory gets 1,024 bytes more, reserved by the driver, and is rounded up to a multiple of 128 bytes."""
    g = SM[gpu]
    per_warp = -(-registers * 32 // 256) * 256
    fits = registers <= 255 and per_warp * -(-num_warps // 4) * 4 <= g["registers"]
    limits = {"registers": g["registers"] // 4 // per_warp * 4 // num_warps if fits else 0,
              "shared memory": g["shared"] // (-(-(shared + 1024) // 128) * 128) if shared <= g["shared_per_block"] else 0,
              "warps": g["warps"] // num_warps,
              "blocks": g["blocks"]}
    n = min(limits.values())
    return n, [name for name, value in limits.items() if value == n]


# Seven compiles, four at a time (each runs in its own process): bf16 data, fp32 arithmetic, 8 warps, 3 stages.
bf16 = lambda *names: {name: "*bf16" for name in names}
rows = dict(lse_ptr="*fp32", delta_ptr="*fp32", n_heads="i32", group="i32", T="i32", sm_scale="fp32")
sigs = {flash_fwd_kernel: dict(bf16("q_ptr", "k_ptr", "v_ptr", "o_ptr"), **rows),
        flash_bwd_dkdv_kernel: dict(bf16("q_ptr", "k_ptr", "v_ptr", "do_ptr", "dk_ptr", "dv_ptr"), **rows),
        flash_bwd_dq_kernel: dict(bf16("q_ptr", "k_ptr", "v_ptr", "do_ptr", "dq_ptr"), **rows)}
plain = {"span_ptr": None, "cos_ptr": None, "sin_ptr": None, "CAUSAL": True, "HAS_DOC": False, "WINDOW": 0,
         "ROPE": False, "ACC": tl.float32, "DOT": tl.bfloat16}
with_rope = {k: v for k, v in plain.items() if k not in ("cos_ptr", "sin_ptr")} | {"ROPE": True}
jobs = {   # (label, target): kernel and compile-time arguments
    ("forward 128 x 64", "sm_80"): (flash_fwd_kernel, plain | dict(D=128, BM=128, BN=64)),
    ("dK/dV 32 x 128", "sm_80"): (flash_bwd_dkdv_kernel, plain | dict(D=128, BM=32, BN=128)),
    ("dK/dV 32 x 128", "sm_90"): (flash_bwd_dkdv_kernel, plain | dict(D=128, BM=32, BN=128)),
    ("dQ 128 x 32", "sm_80"): (flash_bwd_dq_kernel, plain | dict(D=128, BM=128, BN=32)),
    ("dK/dV, D 64", "sm_80"): (flash_bwd_dkdv_kernel, plain | dict(D=64, BM=32, BN=128)),
    ("dK/dV, BN 64", "sm_80"): (flash_bwd_dkdv_kernel, plain | dict(D=128, BM=32, BN=64)),
    ("dK/dV with RoPE", "sm_80"): (flash_bwd_dkdv_kernel, with_rope | dict(D=128, BM=32, BN=128)),
}
with ThreadPoolExecutor(4) as pool:
    futures = {job: pool.submit(compile_for, kernel, job[1], sigs[kernel] | dict(cos_ptr="*fp32", sin_ptr="*fp32"),
                                consts, num_warps=8, num_stages=3, aligned=("T",), helpers=(rope,))
               for job, (kernel, consts) in jobs.items()}
    built = {job: future.result() for job, future in futures.items()}

print("6. The kernels compiled for the A100 (sm_80) and the H100 (sm_90): bf16, D 128 unless stated, 8 warps, 3 stages")
print("   kernel, BM x BN     target  registers  stack B  shared bytes  tensor-core instructions  STL  LDL  in loop")
facts = {}
for (label, target), c in built.items():
    f = facts[label, target] = compiled_facts(c)
    s = spills_in_inner_loop(sass(c))
    mma = f"{f['count']['mma.sync']} mma.sync" if target == "sm_80" else f"{f['count']['wgmma.mma_async']} wgmma"
    print(f"   {label:19s} {target:6s} {f['registers']:10d} {f['spill_bytes']:8,d} {f['shared']:13,d}  {mma:24s} "
          f"{s['STL']:4d} {s['LDL']:4d}  {s['loop STL']}+{s['loop LDL']} of {s['loop']:,}")
print("   products per tile pair from the A100's code, mma.sync per thread x 8 warps x 2 x 16 x 8 x 16 FLOPs / (2 BM BN D):")
for label in ("forward 128 x 64", "dK/dV 32 x 128", "dQ 128 x 32"):
    consts, ptx = jobs[label, "sm_80"][1], built[label, "sm_80"].asm["ptx"]
    shapes = sorted(set(re.findall(r"mma\.sync\.aligned\.(m\d+n\d+k\d+)", ptx)))
    products = facts[label, "sm_80"]["count"]["mma.sync"] * 8 * 2 * 16 * 8 * 16 / (2 * consts["BM"] * consts["BN"] * 128)
    print(f"     {label:17s} {products:.0f} (shapes: {', '.join(shapes)})")
layouts = {label: re.search(r"nvidia_mma<\{.*?warpsPerCTA = (\[\d+, \d+\])", built[label, "sm_80"].asm["ttgir"]).group(1)
           for label in ("dK/dV 32 x 128", "dK/dV, BN 64")}
print("   dK/dV, how the 8 warps share each product's output (warpsPerCTA in the Triton GPU IR): "
      + ", ".join(f"{label} {layout}" for label, layout in layouts.items()))
ptx = built["dK/dV 32 x 128", "sm_90"].asm["ptx"]
operands = re.findall(r"wgmma\.mma_async\.\S+\s+\{[^}]*\},\s*(\{|%rd)", ptx)
print(f"   H100 dK/dV: {operands.count('%rd')} of {len(operands)} wgmma read both operands from shared memory through "
      f"descriptors, {operands.count('{')} read one from registers")
for gpu, target in (("A100", "sm_80"), ("H100", "sm_90")):
    f = facts["dK/dV 32 x 128", target]
    n, limits = programs_per_sm(gpu, f["registers"], f["shared"], 8)
    print(f"   dK/dV on the {gpu}: {n} program per SM, {n * 8} of 64 warps, limited by {' and '.join(limits)}")
```
```output
6. The kernels compiled for the A100 (sm_80) and the H100 (sm_90): bf16, D 128 unless stated, 8 warps, 3 stages
   kernel, BM x BN     target  registers  stack B  shared bytes  tensor-core instructions  STL  LDL  in loop
   forward 128 x 64    sm_80         209        0        98,304  128 mma.sync                0    0  0+0 of 780
   dK/dV 32 x 128      sm_80         255       64        98,816  128 mma.sync               16   16  0+0 of 477
   dK/dV 32 x 128      sm_90         251        0       115,200  20 wgmma                    0    0  0+0 of 366
   dQ 128 x 32         sm_80         200        0        98,304  96 mma.sync                 0    0  0+0 of 422
   dK/dV, D 64         sm_80         213        0        49,664  64 mma.sync                 0    0  0+0 of 336
   dK/dV, BN 64        sm_80         202        0        70,144  96 mma.sync                 0    0  0+0 of 431
   dK/dV with RoPE     sm_80         255    1,016       139,776  128 mma.sync              275  275  80+101 of 1,691
   products per tile pair from the A100's code, mma.sync per thread x 8 warps x 2 x 16 x 8 x 16 FLOPs / (2 BM BN D):
     forward 128 x 64  2 (shapes: m16n8k16)
     dK/dV 32 x 128    4 (shapes: m16n8k16)
     dQ 128 x 32       3 (shapes: m16n8k16)
   dK/dV, how the 8 warps share each product's output (warpsPerCTA in the Triton GPU IR): dK/dV 32 x 128 [8, 1], dK/dV, BN 64 [1, 8]
   H100 dK/dV: 16 of 20 wgmma read both operands from shared memory through descriptors, 4 read one from registers
   dK/dV on the A100: 1 program per SM, 8 of 64 warps, limited by registers and shared memory
   dK/dV on the H100: 1 program per SM, 8 of 64 warps, limited by registers
```
:::

Here the largest absolute gradient discrepancy across the three tensors is divided by the largest absolute reference gradient across all three. The interpreter gives about $10^{-6}$ in fp32 and below $2^{-9}$ in fp16. These are observations, not elementwise error bounds. Reduction order, exponentiation and rounding matter, including the saved output, $P$ before $dV$ and $dS$ before $dQ$ and $dK$. GPU dot products can have different precision. For equal head counts, both our kernel and this CPU's SDPA save 52,800 extra bytes (51,200 for the output and 1,600 for the log-normalizer). Explicit attention saves 170,000 (160,000 for $P$ and 10,000 for the Boolean mask). Scores are temporary. Fast `gradcheck` tests projections, including a case combining the mask options and RoPE. The tile counts agree with the dense count and FlexAttention in these examples. The compiled products per tile pair match the source's 2, 4 and 3. The A100 instruction scan finds local accesses inside the dK/dV loop only with RoPE fused.

The optional harness below times forward and backward on a batch of eight sequences with the 124M model’s dimensions. In a fresh process on a CUDA GPU supporting bf16, set `TRITON_INTERPRET=0` before importing Triton and copy only the definitions and imports from the first block, up to the run section. PyTorch selects its SDPA backend at runtime. The harness reuses the graph, clears input gradients and reports backward throughput at the common 2.5× count, even though our implementation does 3.5× the forward products. These tiles are untuned. We did not run the timings here. See Module 9 for measurement and tuning.

```python norun
# Run with TRITON_INTERPRET=0 after the imports and definitions of the first block, before its run section.
import torch
import triton

torch.manual_seed(0)
B, H, T, D = 8, 12, 1024, 64           # the 124M model's attention for 8 sequences
q, k, v = (torch.randn(B, H, T, D, device="cuda", dtype=torch.bfloat16, requires_grad=True) for _ in range(3))
do = torch.randn_like(q)
fwd = attention_flops(B, H, T, D)
for label, fn in (("this lesson's kernels", lambda: flash_attention(q, k, v, True, BM=64, BN=64)),
                  ("PyTorch SDPA", lambda: torch.nn.functional.scaled_dot_product_attention(
            q, k, v, is_causal=True))):
    o = fn()
    ms_f = triton.testing.do_bench(fn, return_mode="median")
    ms_b = triton.testing.do_bench(lambda: o.backward(do, retain_graph=True), grad_to_none=(q, k, v),
                                   return_mode="median")
    print(f"{label:23s} forward {ms_f * 1e3:6.1f} us, {fwd / ms_f / 1e9:5.1f} TFLOP/s; backward {ms_b * 1e3:6.1f} us, "
          f"{2.5 * fwd / ms_b / 1e9:5.1f} TFLOP/s by FlashAttention-2's count")
```

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash) counts what FlashAttention saves in memory traffic, and [its Module 4](../ai-systems/module_04_EN.html#occupancy) computes occupancy. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#measure) counts attention's FLOPs in an MFU, FlashAttention-2's 2.5 times for the backward pass included, and [puts fused attention into a training step](../pretrain/module_03_EN.html#kernels); [its Module 9](../pretrain/module_09_EN.html#memory-layout) counts what a block of the 124M model keeps for the backward pass. [Foundation Models, Module 19](../llm/module_19_EN.html#packing) packs documents into rows and weighs the evidence for the document mask; [its Module 17](../llm/module_17_EN.html#positions) introduces RoPE and [grouped-query attention](../llm/module_17_EN.html#mlp-attention), and [Exercise 17.1](../llm/module_17_EN.html#ex-17-1) sizes Mistral's window. [Maths for AI and LLMs, Module 15](../ai-maths/module_15_EN.html#rope) proves RoPE's offset property, and [AI Module 6](../ai/module_06_EN.html#s10) derives the online softmax. In this series, Module 3 reads registers, spills and occupancy; Module 5 explains why floating-point atomics can change a GPU’s results between runs; Module 7 writes the forward pass; Module 9 times these kernels on a GPU; Module 10 registers them with PyTorch; and Module 12 puts them into the 124M model.

## Exercises {#exercises}

:::: exercise What the backward pass keeps {#ex-8-1} ★
Llama 3 8B has 32 layers, each with 32 query heads of 128 and 8 key-value heads. For one sequence of 8,192 tokens in bf16: (a) how many bytes would $P$ take per layer, and over all layers? (b) What does `FlashAttentionFunction` keep per layer beyond $q$, $k$ and $v$? (c) What does the preprocessing kernel read and write per layer, and what is its roofline time on an H100? (d) By what factor does keeping $L$ instead of $P$ cut the memory per query and head?
::: solution
(a) $32\times8{,}192^2\times2=4{,}294{,}967{,}296$ bytes, 4 GiB per layer, and 128 GiB over the 32 layers, more than an H100's 80 GB for one sequence. Grouped-query attention does not help: $P$ has one matrix per query head.

(b) The output $o$, $32\times8{,}192\times128\times2$ bytes, 64 MiB, and the log-sum-exp, $4\times32\times8{,}192$ bytes, 1 MiB.

(c) It reads $O$ and $dO$, 128 MiB, and writes $D$, 1 MiB: 135,266,304 bytes, 40.4 µs at 3.35 TB/s.

(d) A row of $P$ takes $8{,}192\times2=16{,}384$ bytes and $L$ takes 4: a factor of 4,096, $T/2$.
```check
P1_ = 32*8192**2*2
same(P1_, 4294967296)
same(Rational(P1_, 2**30), 4)
same(32*4, 128)
holds(128*2**30 > 80*10**9)
same(Rational(32*8192*128*2, 2**20), 64)
same(Rational(4*32*8192, 2**20), 1)
pre_ = 2*32*8192*128*2 + 4*32*8192
same(pre_, 135266304)
same(Rational(2*32*8192*128*2, 2**20), 128)
rounds(pre_/(Rational(335, 100)*10**12)*10**6, "40.4")
same(8192*2, 16384)
same(Rational(16384, 4), 4096)
same(Rational(8192, 2), 4096)
```
:::
::::

:::: exercise Atomics or a second pass? {#ex-8-2} ★★
FlashAttention-2's benchmarks use batches of 16,384 tokens with a hidden width of 2,048 and heads of 128. Take $T=8{,}192$, so 2 sequences of 16 heads, causal, in bf16, on an H100's roofline, with bytes counted as in the second section. (a) What are the forward pass's FLOPs, bytes and roofline time, and what limits it? (b) The same for the backward pass with seven products and with five, holding the seven-product byte count fixed to isolate the arithmetic. (c) What does the second pass cost, and how does that compare with the 124M model at 1,024 tokens? (d) With atomics and blocks of 128, how many additions does each entry of $dQ$ receive on average, and what would you give up by using them?
::: solution
(a) The causal mask keeps $8{,}192\times8{,}193/2=33{,}558{,}528$ pairs per head, so the forward pass does $4\times2\times16\times33{,}558{,}528\times128=549{,}822{,}922{,}752$ FLOPs, 555.9 µs at 989 TFLOP/s. Each tensor of $T\times d_h$ per head is 67,108,864 bytes, and the pass moves four of them plus 1,048,576 bytes of log-sum-exp, 269,484,032 bytes, 80.4 µs. At 2,040 FLOP per byte, about 7 times the ridge, it is limited by arithmetic.

(b) Seven products: 1,924.4 GFLOP, 1,945.8 µs. Five: 1,374.6 GFLOP, 1,389.8 µs. For both we assume $13\times67{,}108{,}864+5\times1{,}048{,}576=877{,}658{,}112$ bytes, 262.0 µs, so both are limited by arithmetic.

(c) Subtract before rounding to get 555.9 µs, 40% more backward time in this useful-pair model. For the 124M model at 1,024 tokens, memory takes 395.3 µs against 365.1 µs of arithmetic for seven products. The extra products therefore add no time in that model. Neither prediction includes work on masked entries within tiles or changes to traffic.

(d) 64 blocks of keys leave $64\times65/2=2{,}080$ tile pairs per head under the causal mask, each adding to 128 rows of $dQ$, so each entry receives $2{,}080\times128/8{,}192=32.5$ additions on average, in an order that can vary and change the low bits. A deterministic run keeps the second pass, or accumulates in a fixed order, which FlexAttention's write order arranges. A real five-product variant removes a pass but adds atomic traffic. Counting one fp32 read and write per update gives $2\times16\times8192\times128\times32.5\times8\approx8.72$ GB of logical traffic for these updates alone. Cache reuse, contention, initialization and final conversion matter for actual cost.
```check
pr_ = 8192*8193//2
same(pr_, 33558528)
ff_ = 4*2*16*pr_*128
same(ff_, 549822922752)
pk_ = 989*Rational(10**12)
rounds(ff_/pk_*10**6, "555.9")
xx_ = 2*16*8192*128*2
same(xx_, 67108864)
rr_ = 4*2*16*8192
same(rr_, 1048576)
fb_ = 4*xx_ + rr_
same(fb_, 269484032)
bw_ = Rational(335, 100)*10**12
rounds(fb_/bw_*10**6, "80.4")
rounds(Rational(ff_, fb_), "2040")
rounds(Rational(ff_, fb_)/(Rational(989, 335)*100), "7")
rounds(Float(7*ff_/2)/10**9, "1924.4")
rounds(Rational(7*ff_, 2)/pk_*10**6, "1945.8")
rounds(Float(5*ff_/2)/10**9, "1374.6")
rounds(Rational(5*ff_, 2)/pk_*10**6, "1389.8")
bb_ = 13*xx_ + 5*rr_
same(bb_, 877658112)
rounds(bb_/bw_*10**6, "262.0")
rounds(Rational(2*ff_, 2)/pk_*10**6, "555.9")
rounds(Rational(2, 5)*100, "40")
same(64*65//2, 2080)
same(Rational(2080*128, 8192), Rational(65, 2))
rounds(Rational(2*16*8192*128*65*8, 2*10**9), "8.72")
```
:::
::::

:::: exercise Packing a long row {#ex-8-3} ★★★
A row of $T=8{,}192$ tokens holds five documents of 4,096, 2,048, 1,024, 512 and 512 tokens, with a causal document mask and blocks of 128. (a) What share of the row's causal pairs lie inside a document? (b) How many tile pairs does the kernel compute, against 2,080 for the causal mask alone? (c) Shift the boundaries: documents of 4,000, 2,100, 1,092, 500 and 500 tokens. Answer (a) and (b) again. (d) Why do the shifted documents cost more tiles though they hold fewer pairs, and what do blocks of 64 give for both rows, against 8,256 causal tile pairs?
::: solution
(a) $\sum_j\ell_j(\ell_j+1)/2=11{,}276{,}288$ of $8{,}192\times8{,}193/2=33{,}558{,}528$ pairs, 33.6%.

(b) Every document starts and ends on a block boundary, so each is a causal triangle of tiles of its own, $n(n+1)/2$ for $n=32$, 16, 8, 4 and 4 blocks: $528+136+36+10+10=720$ tile pairs, 34.6% of 2,080, almost exactly the share of pairs.

(c) The pairs fall to 11,055,328, 32.9%, but the kernel computes 757 tile pairs, 36.4%. The documents touch 32, 17, 10, 5 and 4 blocks. At each of the four unaligned boundaries, the two adjacent triangles share a diagonal tile, giving $528+153+55+15+10-4=757$.

(d) A block of queries that straddles a boundary must start its keys at the start of its earliest document, so it computes the tiles of both documents, most of them only partly visible, and every shifted boundary makes such blocks. Smaller blocks narrow the gap between tile and token percentages here: in blocks of 64 the aligned row needs 2,816 of 8,256 tile pairs, 34.1%, and the shifted row 2,859, 34.6%.
```check
def tiles_(lengths_, T_, bs_):
    span_ = []
    s_ = 0
    for n_ in lengths_:
        span_ += [(s_, s_ + n_)]*n_
        s_ += n_
    total_ = 0
    for m_ in range(T_//bs_):
        rows_ = span_[m_*bs_:(m_ + 1)*bs_]
        lo_ = min(a_ for a_, b_ in rows_)
        hi_ = min((m_ + 1)*bs_, max(b_ for a_, b_ in rows_))
        total_ += len(range(lo_//bs_*bs_, hi_, bs_))
    return total_
A_ = [4096, 2048, 1024, 512, 512]
B_ = [4000, 2100, 1092, 500, 500]
same(sum(A_), 8192)
same(sum(B_), 8192)
pairs_ = lambda L_: sum(n_*(n_ + 1)//2 for n_ in L_)
same(pairs_(A_), 11276288)
same(8192*8193//2, 33558528)
rounds(Rational(pairs_(A_), 33558528)*100, "33.6")
same(64*65//2, 2080)
same([n_//128 for n_ in A_], [32, 16, 8, 4, 4])
same([n_*(n_ + 1)//2 for n_ in (32, 16, 8, 4, 4)], [528, 136, 36, 10, 10])
same(tiles_(A_, 8192, 128), 720)
rounds(Rational(720, 2080)*100, "34.6")
same(pairs_(B_), 11055328)
rounds(Rational(pairs_(B_), 33558528)*100, "32.9")
same(tiles_(B_, 8192, 128), 757)
rounds(Rational(757, 2080)*100, "36.4")
same(128*129//2, 8256)
same(tiles_(A_, 8192, 64), 2816)
rounds(Rational(2816, 8256)*100, "34.1")
same(tiles_(B_, 8192, 64), 2859)
rounds(Rational(2859, 8256)*100, "34.6")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can the dK/dV kernel form $dS$ for its first block of keys without first scanning all keys for this query in backward?
- [ ] Because $dS$ does not depend on the other keys
- [x] Because $D_i=dO_i\cdot o_i$ is computed beforehand from $O$ and $dO$, so the sum over the row is already known
- [ ] Because the forward pass saved $P$
> $D_i=\sum_jP_{ij}dP_{ij}$ is a sum over the whole row, and the identity turns it into a dot product of two vectors of $d_h$ numbers.

? Two runs of the same training step on the same GPU give gradients for $Q$ that differ in the last bits, and gradients for $K$ and $V$ that agree. Which design explains it?
- [x] $dQ$ accumulated by atomic additions from the programs of the dK/dV kernel
- [ ] A second pass over blocks of queries for $dQ$
- [ ] The dK/dV kernel looping over the query heads of its group
> Concurrent atomic updates to one address can arrive in different orders. The second pass assigns $dQ_i$ to one program and sums in a fixed order.

? Compiled for an A100 at head width 128, the dK/dV kernel has a 64-byte per-thread stack frame. What suggests that local-memory accesses may be relatively inexpensive here?
- [ ] Spilled values stay in registers on the A100
- [x] The scan finds all 16 local stores and 16 local loads outside the identified inner loop
- [ ] The kernel runs at full occupancy
> Loop placement affects how often instructions execute. With RoPE fused, the scan finds 181 local-memory instructions among 1,691 instructions in the loop span. These static counts cannot determine the runtime cost.
```
