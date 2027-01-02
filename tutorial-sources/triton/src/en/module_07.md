---
title: "FlashAttention: the forward pass"
part: 2
minutes: 95
needs: this series' Modules 2–4; [Systems for AI, Module 5](../ai-systems/module_05_EN.html), helps
lead: Stream blocks of keys and values past a block of queries with the online softmax, keep one rescaled accumulator and divide it once, skip what a causal mask hides, share key-value heads by index, and count what never writing the score matrix saves.
goals:
  - Write FlashAttention-2's forward pass with one program per block of queries and head, an online softmax over blocks of keys whose output accumulator is multiplied by $e^{m_{\rm old}-m_{\rm new}}$ (not by its inverse, as the paper's Algorithm 1 prints it) and divided by $\ell$ once at the end, and the log-sum-exp $L=m+\ln\ell$ saved for the backward pass
  - Skip the key blocks above the diagonal and mask the diagonal ones, map grouped query heads to their key-value head by index, fix the head width as a power-of-two `tl.constexpr`, and test it all against `scaled_dot_product_attention` in fp32 and fp16 at lengths that are not multiples of the block
  - Model matrix FLOPs and bytes: one layer of the 124M model's attention in bf16 moves 6.85 GB through a naive kernel, 2.04 ms at peak H100 SXM bandwidth, against the 0.406 GB, 121 µs, that the fused kernel must move if the cache absorbs its re-reads of K and V; then read its registers, shared memory and occupancy on an A100 and an H100
---

Attention computes, for every head, $\mathrm{softmax}(QK^\top/\sqrt{d_h})\,V$. Written as three PyTorch operations, it writes the $T\times T$ matrix of scores to memory, reads it back for the softmax, writes the probabilities and reads them again for the product with $V$. At the 124M model's context of $T=1{,}024$ and head width of 64, each of those matrices holds $T/d_h=16$ times as many numbers as $Q$, and they grow with $T^2$. Module 2's online softmax already streams a row in blocks, keeping a running maximum and a running sum. [FlashAttention](https://arxiv.org/pdf/2205.14135) (Dao and others, 2022) also maintains one more running quantity, an output accumulator rescaled in the same way, so that a block of scores is used and discarded on chip and the matrices are never written. This lesson implements the forward recurrence of [FlashAttention-2](https://arxiv.org/pdf/2307.08691#page=6) (Dao, 2023), following Triton's tutorial [`06-fused-attention.py`](https://triton-lang.org/main/getting-started/tutorials/06-fused-attention.html) at v3.9.0, building on the earlier Triton design credited in the paper. The kernel takes one block of queries per program, skips the blocks a causal mask hides, lets groups of query heads share key-value heads by index, and saves the one number per query that Module 8's backward pass needs. The checked run tests it against PyTorch in fp32 and fp16, counts its FLOPs and bytes against a naive kernel's for the 124M model and for a long context, and reads what the compiler made of it for an A100 and an H100.

## One block of queries against every block of keys {#online}

Take one head, with $Q$, $K$ and $V$ of $T\times D$, where $D=d_h$ is the head width. Query $i$ scores key $j$ as $s_{ij}=q_i\cdot k_j/\sqrt D$, and its output is the softmax-weighted sum of the values:
$$
o_i=\sum_j\frac{e^{s_{ij}}}{\sum_k e^{s_{ik}}}\,v_j .
$$
Module 2 computed the denominator in one pass over blocks of a row, with a running maximum $m$ and a running sum, which the papers call $\ell$. The numerator is a sum of the same exponentials, each multiplying a vector $v_j$, so it can run alongside: keep $\tilde o=\sum_j e^{s_j-m}v_j$, a vector of $D$ numbers per query, counted against the same running maximum. When a block $B$ of keys raises the maximum from $m$ to $m'$, every term already in $\ell$ and $\tilde o$ carries $e^{-m}$ where it now needs $e^{-m'}$, and multiplying by $e^{m-m'}$ fixes both:
$$
\begin{aligned}
m'&=\max\big(m,\ \max_{j\in B}s_j\big),\\
\ell'&=\ell\,e^{m-m'}+\textstyle\sum_{j\in B}e^{s_j-m'},\\
\tilde o'&=\tilde o\,e^{m-m'}+\textstyle\sum_{j\in B}e^{s_j-m'}v_j .
\end{aligned}
$$
In exact arithmetic after the last block, $o=\tilde o/\ell$, and $L=m+\ln\ell$ is the log-sum-exp of the query's scores. The factor $e^{m-m'}$ is at most 1, and on the first block with a finite score, where $m=-\infty$, it is 0.

A program applies this to a block of BM queries at once. It loads their rows of $Q$, a BM × D tile, and keeps BM maxima, BM sums and a BM × D accumulator as local state. For each block of BN keys it loads a BN × D tile of $K$ and one of $V$ and computes the BM × BN scores with `tl.dot`, then the row maxima, the exponentials $\tilde P=e^{S-m'}$, their row sums, and the new accumulator, $\tilde O\,e^{m-m'}+\tilde PV$, with a second `tl.dot`. The bf16 GPU builds below use tensor cores for both products (Module 4). The remaining work includes row reductions and elementwise updates. Only a tile of scores is needed at a time, so no separate $T\times T$ matrix need be written to global memory.

FlashAttention-1 kept the output normalised. After every block, its Algorithm 1 computes (line 12)
$$
\begin{aligned}
O\leftarrow\mathrm{diag}(\ell^{\rm new})^{-1}\big(&\mathrm{diag}(\ell\odot e^{m-m^{\rm new}})O\\
&+\mathrm{diag}(e^{\tilde m-m^{\rm new}})\tilde PV\big)
\end{aligned}
$$
and writes the result to HBM. Here $\tilde m$ is the block’s own row maximum and $\tilde P$ uses that local maximum (Dao and others, 2022). FlashAttention-2 makes two changes to reduce arithmetic outside the products. First, it keeps an unnormalised output and divides by $\ell$ once, after the last block: a program over $T_c$ key blocks divides its BM × D outputs once instead of $T_c$ times. Second, it saves only $L=m+\log\ell$ for the backward pass, where FlashAttention-1 saved $m$ and $\ell$. On A100, peak dense fp16/bf16 tensor-core throughput is 312 TFLOP/s versus 19.5 TFLOP/s for regular fp32 arithmetic (Dao, 2023). That 16-fold ratio compares peak rates, not the latency of individual operations. On one head with $T=200$, $D=64$ and blocks of 64, the compute block's float64 version of each rule does 51,200 divisions for FlashAttention-1 and 12,800 for FlashAttention-2, and both match a direct softmax within $10^{-15}$.

FlashAttention-2's Algorithm 1 prints the accumulator's update, line 10, as
$$
\begin{aligned}
O_i^{(j)}=\ &\mathrm{diag}\big(e^{m_i^{(j-1)}-m_i^{(j)}}\big)^{-1}O_i^{(j-1)}\\
&+\tilde P_i^{(j)}V_j .
\end{aligned}
$$
The inverse in this version is inconsistent with the recurrence. Taken literally it multiplies the old accumulator by $e^{m_{\rm new}-m_{\rm old}}\ge1$, inflating it every time the maximum rises, while line 9 updates $\ell$ by multiplying by $e^{m_{\rm old}-m_{\rm new}}$. The paper's own two-block derivation, just above the algorithm, prints the same inverse but ends with $e^{S^{(1)}-m}V^{(1)}+e^{S^{(2)}-m}V^{(2)}$, which holds only if the factor multiplies. Triton's tutorial multiplies (`alpha = tl.math.exp2(m_i - m_ij)`, then `acc = acc * alpha[:, None]`), as do this lesson's kernel and the widget below. On the first block the inverse is undefined because the scale is zero. The lab explicitly keeps the old contribution zero on that step. Applying the printed inverse thereafter, the algorithm goes wrong in every row whose maximum rises after the first block, 136 of the 200, with a largest error 8.2 times the largest output. The log-sum-exp comes out right either way, since $m$ and $\ell$ follow line 9, so a test of $L$ alone would not notice.

The saved $L$ is what makes the backward pass cheap in memory. Module 8 rebuilds each tile of probabilities from the scores as $P=e^{S-L}$, FlashAttention-2's Algorithm 2, line 11: 4 bytes per query instead of a row of $T$ probabilities. The kernel works in base 2 throughout. Module 2 found that Triton compiles an fp32 `tl.exp` on NVIDIA GPUs as a multiplication by $\log_2e$ followed by `ex2.approx`; here the kernel folds $\log_2e$ into the scale it applies to every score anyway, `qk_scale`, and calls `tl.exp2`, which saves the multiplication. Its $m$ is then in base-2 units, while $\ell$ is still the ordinary sum of shifted exponentials, and at the end it stores $(m+\log_2\ell)\ln2$, the natural log-sum-exp of the scaled scores, which the tests compare with `torch.logsumexp`. The tutorial stores $m+\log_2\ell$ itself. The whole kernel, as in the project's `kernels.py` but for its opening comment:

```python norun
@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, doc_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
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
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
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
```

Masked scores become −inf, which cannot beat a finite score and whose exponential is 0. One case needs a guard: a row whose valid keys have not started yet has a maximum of −inf, and $e^{-\infty-(-\infty)}$ is NaN, so the kernel subtracts 0 instead (`m_use`). Under a causal mask alone that cannot happen, because key 0 is valid for every query, but under a document mask for packed sequences it can (`HAS_DOC`, off throughout this lesson: Module 8 explains it, and [Foundation Models, Module 19](../llm/module_19_EN.html#packing) why packed rows want it). The tutorial adds −1.0e6 to masked scores instead, and starts $\ell$ at 1, which the first block's factor of 0 wipes out; this relies on a valid first key block and score differences small enough for a finite penalty to suppress all masked terms. `ACC` is the type the arithmetic runs in, fp32 here, and `DOT` the type the operands of `tl.dot` take: the input's own, except that bf16 becomes fp32 in the interpreter, whose bf16 arithmetic is wrong (Module 11). `p.to(DOT)` rounds $\tilde P$ to the input's type before the second product, to match the dtype of the value tile in these mixed-precision builds.

::: example Two blocks of keys
Give Module 2's row of scores, $(1,3,2,5)$, the values $(1,-1,2,0)$, one number per key, and stream it in blocks of 2. After the first block, $m=3$, $\ell=e^{-2}+1=1.1353$ and $\tilde o=e^{-2}\cdot1+1\cdot(-1)=-0.8647$. The second block raises the maximum to 5, so $\tilde o$ is multiplied by $e^{3-5}=0.1353$, giving $-0.1170$, and the block adds $e^{-3}\cdot2+e^{0}\cdot0=0.0996$: $\tilde o=-0.0174$. With $\ell=1.2034$, $o=\tilde o/\ell=-0.0145$, the softmax-weighted sum of the four values computed directly, and $L=5+\ln1.2034=5.1852$. Divided by the factor instead, as line 10 prints it, $\tilde o$ becomes $-0.8647/0.1353+0.0996$ and $o=-5.226$. FlashAttention-1's rule divides after each block: $-0.8647/1.1353=-0.7616$ after the first, then $(1.1353\times0.1353\times(-0.7616)+0.0996)/1.2034=-0.0145$, the same output for two divisions instead of one.
```check
l1_ = exp(-2) + 1
o1_ = exp(-2)*1 + 1*(-1)
rounds(l1_, "1.1353")
rounds(o1_, "-0.8647")
a_ = exp(3 - 5)
rounds(a_, "0.1353")
rounds(a_*o1_, "-0.1170")
add_ = exp(2 - 5)*2 + exp(0)*0
rounds(add_, "0.0996")
o2_ = a_*o1_ + add_
rounds(o2_, "-0.0174")
l2_ = a_*l1_ + exp(2 - 5) + exp(0)
rounds(l2_, "1.2034")
rounds(o2_/l2_, "-0.0145")
direct_ = sum(exp(s0_ - 5)*v0_ for s0_, v0_ in ((1, 1), (3, -1), (2, 2), (5, 0)))/sum(exp(s0_ - 5) for s0_ in (1, 3, 2, 5))
same(simplify(o2_/l2_ - direct_), 0)
rounds(5 + log(l2_), "5.1852")
same(simplify(5 + log(l2_) - log(exp(1) + exp(3) + exp(2) + exp(5))), 0)
rounds((o1_/a_ + add_)/l2_, "-5.226")
rounds(o1_/l1_, "-0.7616")
same(simplify((l1_*a_*(o1_/l1_) + add_)/l2_ - o2_/l2_), 0)
```
:::

::: widget name=flash
The widget runs FlashAttention-2's loop for one block of queries over $N=16$ tokens of head width $d=4$, with inputs drawn from a seed. With the defaults (seed 7, blocks of 4, query block 3, which holds queries 9 to 12, no mask), press Step four times. Key block 1 sets every row's maximum. At step 2 the maximum rises in two rows: query 11's $\ell$ and $\tilde o$ are multiplied by 0.8825, and query 12's by 0.1969, before the block is added. Query 11's maximum rises again at steps 3 and 4, so its previous sums are scaled by 0.6873 and 0.2231, while queries 9 and 10 find their largest scores, 4.25 and 3.375, in the first block and are never rescaled. After the last step $o=\tilde o/\ell$ matches the softmax computed directly, to rounding. Switch the causal mask on: which key block is skipped, and which scores of the diagonal block turn grey? Then try blocks of 2 and of 8: how do the steps and the rescalings change?
:::

## Programs, masks and shared heads {#grid}

The grid is `(triton.cdiv(T, BM), B * H)`: program `(pid_m, bh)` takes queries `pid_m * BM` to `pid_m * BM + BM - 1` of head `bh`, counting heads across the batch. FlashAttention-1 parallelised over the batch and the heads only, one thread block per head, which limits parallelism at small batch and head counts. A single sequence of 1,024 tokens with 12 heads gives it 12 thread blocks for an H100's 132 SMs. FlashAttention-2 adds the sequence: different query blocks can run independently, so the same sequence gives this kernel 96 programs at BM = 128, and one micro-batch of the 124M model, 64 sequences, gives 6,144.

The loop over queries goes outside because a block of queries owns everything it computes: its maxima, sums and accumulator are local throughout the loop, and only the final output and log-sum-exp are stored, and no program ever needs another's results. Every program of a head reads every key block it visits, so $K$ and $V$ are read many times over; the third section counts what that costs. FlashAttention-1's order is the other way round. Its outer loop runs over blocks of keys, and for each one it reads every block of $Q$ together with that block's output rows, $\ell$ and $m$ from HBM, updates them and writes them back (Algorithm 1, lines 8, 12 and 13). Dao (2023) credits the swap, and the parallelism over the sequence, to Phil Tillet's Triton implementation: tutorial 06. Splitting queries across warps lets each warp use the same key and value tiles without merging partial output rows across warps. This does not preclude shared memory or synchronisation. In the A100 build below, the compiled kernel's tensor-core layout has `warpsPerCTA = [4, 1]`, so at 4 warps each warp holds 32 of the 128 query rows (part 7 of the compute block).

A causal mask hides every key after its query. Skipping key blocks that lie entirely above the diagonal removes roughly half the tiles on long sequences. Dao (2023) reports a speedup of about 1.7–1.8× over non-causal attention. With square tiles only the diagonal tile of each query block needs a causal mask. The kernel's loop stops at `hi = min((pid_m + 1) * BM, T)`, the end of its last query, so program $m$ visits $\lceil\min((m+1)\text{BM},T)/\text{BN}\rceil$ key blocks. It applies the mask in every block it visits, which is correct for all supported BM and BN. Tutorial 06 splits the loop in two stages instead, the blocks below the diagonal without a mask and then the diagonal itself with one, which saves the comparisons and the `tl.where` on most blocks but, as Exercise 7.2 shows, requires aligned stage boundaries. The tutorial filters out BM smaller than BN for causal attention.

A length that is not a multiple of a block needs two masks. Query rows past $T$ load zeros, compute rows that are never stored, and are switched off at the stores. Key rows past $T$ load zeros too, and `cols < T` puts −inf in their scores before the maximum is taken. The interpreter checks no bounds (Module 1), so the compute block tests both masks with poison: $Q$, $K$ and $V$ followed by NaN, $O$ and the log-sum-exp followed by canaries. Its comparisons use $T=77$ and 200 with blocks of 16 to 64, which leave the last block of keys part empty, and $T=1{,}024$ with the blocks of the compiled kernel.

The head width is a `tl.constexpr`, and a power of two. `tl.arange(0, D)` accepts only powers of two, and the accumulator is a BM × D block, whose shape must be known when the kernel is compiled because it is held in registers. The first product's inner dimension is $D$, and Triton 3.9.0's NVIDIA backend requires the inner dimension of a `tl.dot` to be at least 16 for 16-bit operands and 8 for fp32 ([`min_dot_size`](https://github.com/triton-lang/triton/blob/main/third_party/nvidia/backend/compiler.py) in its `compiler.py`); compiled at $D=8$ in fp16 the kernel fails with "Input shapes should have M >= 1, N >= 1 and K >= 16". The interpreter checks nothing of the kind (its [`min_dot_size`](https://github.com/triton-lang/triton/blob/main/python/triton/runtime/interpreter.py) is (1, 1, 1), in `interpreter.py`): it runs the same kernel at $D=4$ on the widget's inputs and gets the widget's answer, a test that would pass here and fail to compile on a GPU. Tutorial 06 accepts head widths of 16, 32, 64, 128 and 256, and the launcher here asserts a power of two of at least 16. A width such as 96 would have to be padded to 128 with a mask on the last axis, still scaling by the unpadded width. Wide heads meet the shared-memory limit instead: at $D=256$ with BM = BN = 64 and 3 stages, the kernel compiled for the A100 asks for 172,032 bytes, more than the 166,912 a program may have there, so it compiles but cannot run (Triton raises `OutOfResources` when it loads it); blocks of 32 keys bring it to 102,400 bytes, and the H100's build of the first, 229,376, just fits under its 232,448. BN is the inner dimension of the second dot, so check it too. Use power-of-two tiles, one device, matching input dtypes and nonempty shapes. The launcher calls `.contiguous()` before indexing. Its 64-bit base offsets do not widen every within-head index. Keep the padded rows times D in signed 32-bit range.

In **grouped-query attention** ([Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention)), $H$ query heads share $H_{kv}$ key-value heads, $g=H/H_{kv}$ query heads to each. FlashAttention-2 can select the shared head by index (Dao, 2023). In the kernel, `bh // n_heads` is the sequence $b$ and `bh % n_heads` the query head $h$; its key-value head is $\lfloor h/g\rfloor$, whose rows start at element $(bH_{kv}+\lfloor h/g\rfloor)\,TD$ of $K$ and $V$. That is PyTorch's own definition: the reference code in the documentation of `scaled_dot_product_attention` handles `enable_gqa=True` by repeating each key and value head $g$ times with `repeat_interleave`, which gives query head $h$ the copy of key head $\lfloor h/g\rfloor$. The tests compare against it with 8 query heads and 2 key-value heads. Copying $K$ and $V$ once for every query head would multiply their bytes by $g$; indexing avoids these copies, and the $g$ query heads of a group read the same tiles, which the L2 cache can share between them.

::: example A causal grid at T = 1,024
With BM = 128 and BN = 64, each head of length 1,024 has 8 programs. Program $m$ stops at the end of query $128(m+1)-1$, so it visits $2(m+1)$ key blocks: 2, 4, …, 16, 72 in all, of the $8\times16=128$ tiles a non-causal kernel computes, 56.25%. The last program visits eight times as many tiles as the first. The visited tiles hold $72\times128\times64=589{,}824$ scores, which is $T(T+\text{BM})/2$, and the mask allows $T(T+1)/2=524{,}800$ of them: 89.0%, the rest being the masked entries of the tiles on the diagonal. At $T=32{,}768$ the kernel visits 65,792 of 131,072 tiles, 50.2%, as FlashAttention-2's "approximately half" says. One sequence with 12 heads gives FlashAttention-1's grid 12 programs and this kernel's 96; the micro-batch of 64 sequences gives $64\times12\times8=6{,}144$.
```check
same(sum(2*(m_ + 1) for m_ in range(8)), 72)
same(Rational(1024, 128), 8)
same(8*16, 128)
rounds(Rational(72, 128)*100, "56.25")
same(Rational(16, 2), 8)
same(72*128*64, 589824)
same(Rational(1024*(1024 + 128), 2), 589824)
same(Rational(1024*1025, 2), 524800)
rounds(Rational(524800, 589824)*100, "89.0")
same(sum(2*(m_ + 1) for m_ in range(256)), 65792)
same(256*512, 131072)
rounds(Rational(65792, 131072)*100, "50.2")
same(12*Rational(1024, 128), 96)
same(64*12*8, 6144)
same(Rational(128, 4), 32)
```
:::

## FLOPs, bytes and the compiled kernel {#cost}

Counting only matrix products, at two FLOPs per multiply-add, each pair of a query and a key costs $2D$ FLOPs in $QK^\top$ and $2D$ in $\tilde PV$. A naive kernel computes all $T^2$ pairs, masked or not: $4T^2D$ FLOPs per head. This kernel computes whole tiles, so under a causal mask, with BN dividing BM and BM dividing $T$, it executes $4D\cdot T(T+\text{BM})/2=2DT(T+\text{BM})$; the pairs the mask allows need $2DT(T+1)$. FlashAttention-2 and -3 report speeds by counting $4T^2D$ per head and halving it under a causal mask.

The naive kernel's bytes are those of [Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash): it reads $Q$, $K$ and $V$, writes $S$, reads $S$ for the softmax, writes $P$ and the log-sum-exp, reads $P$ for the product and writes $O$, $4TD+4T^2$ low-precision elements plus 4 bytes per query for the statistic. This assumes one key-value head per query head and includes the statistic in both models. The fused kernel must at least read $Q$, $K$ and $V$ and write $O$ once each, with 4 bytes of log-sum-exp per query: $4TDe+4T$ bytes per head, for elements of $e$ bytes. What it asks of global memory is more, because every program of a head reads every key block it visits. With no cache to help, that is $Q$ and $O$ once and a BN × D tile of $K$ and of $V$ per visited tile, whose leading term under a causal mask is
$$
\frac{T^2}{2\,\text{BM}\,\text{BN}}\cdot2\,\text{BN}\,D\,e=\frac{T^2De}{\text{BM}} .
$$
Compare [Theorem 2 of FlashAttention-1](https://arxiv.org/pdf/2205.14135#page=6). For sequence length $N$, head width $d$ and on-chip capacity $d\le M\le Nd$ measured in elements, its model counts $\Theta(Nd+N^2)$ HBM accesses for standard attention and $\Theta(N^2d^2M^{-1})$ for the tiled algorithm. There the outer loop over keys re-reads $Q$ and $O$; here the outer loop over queries re-reads $K$ and $V$; to recover the same scaling, assume the block that sets the number of passes holds about $M/d$ rows (FlashAttention-1 takes $B_c=\lceil M/(4d)\rceil$ keys), and $N^2d$ divided by $M/d$ is $N^2d^2/M$. Whether those re-reads reach HBM depends on the L2. One head's $K$ and $V$ take $2TDe$ bytes, 256 KiB at $T=1{,}024$ and $d_h=64$ in bf16 and 8 MiB at $T=32{,}768$, against an H100's 50 MiB of L2 (Shah and others, 2024), so the programs of a few heads can share them there; Systems for AI, Module 5 makes that case.

The two counts give two arithmetic intensities. Counting each tensor once, the kernel does about $2DT^2$ FLOPs per head for $8TD$ bytes in bf16: about $T/4$ FLOP per byte, whatever the head width, which passes an H100's ridge of 295 at a context near 1,200 (Exercise 7.3). Counting every tile's $K$ and $V$, it does $2DT^2$ FLOPs for $2T^2D/\text{BM}$ bytes: about BM FLOP per byte, 128 with this lesson's blocks, below the ridge however long the context. This roofline predicts a bandwidth limit for these tiles without cache reuse.

::: example One layer of the 124M model
The 124M model has 12 heads of 64 and a context of 1,024 tokens ([Pretraining in Practice, Module 4](../pretrain/module_04_EN.html#model)), and trains on micro-batches of $b=64$ sequences ([its Module 3](../pretrain/module_03_EN.html#memory)): 768 sequence–head pairs per layer. In bf16, under a causal mask, with BM = 128 and BN = 64:

| Forward pass of one layer | Bytes | Memory time |
|---|---|---|
| Naive: $S$ and $P$ written and read | 6.85 GB | 2,044 µs |
| Kernel, $K$ and $V$ for every tile | 1.11 GB | 331 µs |
| Kernel, each tensor once | 0.406 GB | 121.1 µs |

In an idealised H100 SXM roofline, the naive kernel's 206.2 GFLOP need 208.5 µs at 989 TFLOP/s; the kernel's 116.0 GFLOP, of which the mask allows 103.2, need 117.3 µs. So the naive kernel is memory-bound ten times over, while the fused kernel, counting each tensor once, sits at 286 FLOP per byte, just below the ridge (254 if only the pairs the mask allows are counted, as Module 8 counts them): its bytes, its matrix products and its 460 million exponentials, 118 µs at the 3.9 TFLOP/s of the H100's special-function units (Shah and others, 2024), each need about 120 µs. At $T=32{,}768$ with 2 sequences, the same 65,536 tokens, the naive kernel moves 206.6 GB, 61.7 ms, and the scores alone fill 48 GiB on an 80 GB H100. Holding both scores and probabilities at once would require 96 GiB, so the naive time is a projection. The fused kernel's 3.31 TFLOP need 3.35 ms against 121 µs for its 0.406 GB: compute-bound, at 8,160 FLOP per byte. But fetching every tile's $K$ and $V$ from memory would take 26.1 GB and 7.78 ms, and its 13.1 billion exponentials need 3.37 ms, as long as the tensor cores.
```check
B_, H_, T_, D_ = 64, 12, 1024, 64
hd_ = B_*H_
same(hd_, 768)
bw_ = Rational(335, 100)*10**12
fl_ = 989*10**12
sfu_ = Rational(39, 10)*10**12
pairs_ = sum(2*(m_ + 1) for m_ in range(8))
comp_ = 4*hd_*T_*D_*2 + 4*hd_*T_
naiveb_ = comp_ + 4*hd_*T_**2*2
req_ = hd_*(2*T_*D_*2 + 4*T_ + 2*64*D_*2*pairs_)
same(comp_, 405798912)
same(naiveb_, 6848249856)
same(req_, 1110441984)
rounds(Float(naiveb_)/10**9, "6.85")
rounds(Float(req_)/10**9, "1.11")
rounds(Float(comp_)/10**9, "0.406")
rounds(naiveb_/bw_*10**6, "2044")
rounds(req_/bw_*10**6, "331")
rounds(comp_/bw_*10**6, "121.1")
naivef_ = 4*hd_*T_**2*D_
tile_ = 4*128*64*D_*hd_*pairs_
allowed_ = 4*hd_*(T_*(T_ + 1)//2)*D_
rounds(Float(naivef_)/10**9, "206.2")
rounds(naivef_/fl_*10**6, "208.5")
rounds(Float(tile_)/10**9, "116.0")
same(tile_, 2*D_*T_*(T_ + 128)*hd_)
rounds(Float(allowed_)/10**9, "103.2")
rounds(tile_/fl_*10**6, "117.3")
rounds((naiveb_/bw_)/(naivef_/fl_), "10")
rounds(Rational(tile_, comp_), "286")
rounds(Rational(allowed_, comp_), "254")
exps_ = 128*65*hd_*pairs_
rounds(Float(exps_)/10**6, "460")
rounds(exps_/sfu_*10**6, "118")
T2_, h2_ = 32768, 24
same(2*T2_, 64*T_)
pairs2_ = sum(2*(m_ + 1) for m_ in range(256))
naive2_ = 4*h2_*T2_*D_*2 + 4*h2_*T2_ + 4*h2_*T2_**2*2
rounds(Float(naive2_)/10**9, "206.6")
rounds(naive2_/bw_*1000, "61.7")
same(h2_*T2_**2*2, 48*2**30)
tile2_ = 4*128*64*D_*h2_*pairs2_
rounds(Float(tile2_)/10**12, "3.31")
rounds(tile2_/fl_*1000, "3.35")
comp2_ = 4*h2_*T2_*D_*2 + 4*h2_*T2_
same(comp2_, comp_)
rounds(Rational(tile2_, comp2_), "8160")
req2_ = h2_*(2*T2_*D_*2 + 4*T2_ + 2*64*D_*2*pairs2_)
rounds(Float(req2_)/10**9, "26.1")
rounds(req2_/bw_*1000, "7.78")
exps2_ = 128*65*h2_*pairs2_
rounds(Float(exps2_)/10**9, "13.1")
rounds(exps2_/sfu_*1000, "3.37")
same(2*T_*D_*2, 256*1024)
same(2*T2_*D_*2, 8*2**20)
holds(Rational(989, 335)*100 > 286)
same(Rational(T_, D_), 16)
rounds(naiveb_/bw_*1000, "2.04")
rounds(comp_/bw_*10**6, "121")
same(4*D_, 256)
```
:::

[FlashAttention-3](https://arxiv.org/pdf/2407.08608#page=5) estimates an H100 SXM5 rate of about 3.9 trillion special functions per second versus 989 trillion dense half-precision matrix FLOPs per second. At $d_h=64$ there are $4D=256$ matrix FLOPs per score, so even one exponential per score has a comparable ideal cost. The lab counts an additional rescaling per query per tile. This is an algorithmic count. Several lanes may compute the same factor, as we see below. FlashAttention-3 overlaps one warpgroup's softmax with another's matrix operations. The two individual time estimates should not simply be added.

What did the compiler build? The compute block compiles the kernel for the A100 (`sm_80`) and the H100 (`sm_90`) with bf16 inputs, fp32 accumulation, a causal mask, BM = 128, BN = 64 and Triton's default 3 stages, at head widths 64 and 128 and at 4 and 8 warps. Four of the eight builds:

| Build | Registers, stack bytes per thread | Shared memory | Products per key block |
|---|---|---|---|
| A100, $D=64$, 4 warps | 255, 0 | 49,152 B | 128 `mma.sync` |
| A100, $D=128$, 8 warps | 209, 0 | 98,304 B | 128 `mma.sync` |
| H100, $D=64$, 4 warps | 228, 0 | 65,536 B | 16 `wgmma` |
| H100, $D=128$, 8 warps | 184, 0 | 131,072 B | 12 `wgmma` |

The instruction counts are one key block's worth, since the loop body appears once in the PTX. On the A100 each warp runs `mma.sync` on tiles of 16 × 8 × 16: at $D=64$ and 4 warps a warp's 32 rows of $S$, against 64 keys over an inner dimension of 64, take $2\times8\times4=64$ instructions, and its 32 rows of $\tilde PV$ another 64. On the H100 a warpgroup of 4 warps runs `wgmma` on 64 rows at a time, 16 deep: at $D=64$ and 4 warps, $2\times4$ instructions of 64 × 64 × 16 for $S$ and as many for $\tilde PV$; at $D=128$ and 8 warps, each warpgroup's 64 rows take 8 of 64 × 64 × 16 for $S$ and 4 of 64 × 128 × 16 for $\tilde PV$. The shared memory holds the block of $Q$ and the buffered tiles of $K$ and $V$, as the Triton GPU IR's `local_alloc`s show: on the A100 at $D=64$, $128\times64$ for $Q$ and two buffers of $64\times64$ each for $K$ and $V$, $16{,}384+2\times16{,}384=49{,}152$ bytes; on the H100 at $D=128$, three buffers each, $32{,}768+2\times3\times16{,}384=131{,}072$. That is Module 4's pattern of one buffer fewer than `num_stages` on the A100. The A100 build at $D=64$ and 4 warps uses 255 registers, the most a thread can have, and the accumulator alone takes 64 of them ($128\times64$ fp32 values over 128 threads). At $D=128$ the accumulator needs 128 per thread at 4 warps, and the builds report stack frames of 240 bytes per thread on the A100 and 112 on the H100. These suggest register pressure. The lab labels `cuobjdump`’s `STACK` as `spilled`, a proxy that does not measure spill traffic. Eight warps halve the accumulator share and bring this field back to zero.

Module 3’s rules predict theoretical occupancy. Every build can fit one or two programs per SM, limited by registers, by shared memory or by both: 8 of the 64 warps an SM can hold, 12.5%, for most builds, 16 warps, 25%, for the H100 at $D=64$ with 8 warps, and only 4, 6.25%, for the builds reporting nonzero stack size at $D=128$ with 4 warps. Attention, like a matrix product, runs at low occupancy on purpose: large tiles in registers and shared memory are what make each byte loaded serve many FLOPs. Every build also issues `ex2.approx`, 68 per thread per key block at 4 warps: 64 for its share of $\tilde P$ and 4 for $e^{m-m'}$, which each of the 4 threads holding part of a row computes for itself.

::: example Two builds on an SM
On the A100 at $D=128$ and 8 warps, 209 registers round up to 216, so a warp takes $32\times216=6{,}912$ registers. A sub-partition's 16,384 hold 2 such warps, the SM 8: one program of 8 warps. Its 98,304 bytes of shared memory, plus the 1,024 the driver reserves, fit once in the A100's 167,936. One program, 8 of 64 warps: 12.5%, limited by both. At 4 warps the build uses 255 registers, which round up to 256 and allow 2 programs of 4 warps, but its shared memory still allows one, so it runs 4 warps, 6.25%, and it also reports stack use. On the H100 at $D=64$ and 8 warps, 124 registers round up to 128, warps of 4,096 fit 4 to a sub-partition and 16 to the SM, two programs; shared memory, $65{,}536+1{,}024=66{,}560$ bytes each, would allow 3 of the H100's 233,472. Two programs, 16 warps: 25%.
```check
same(ceiling(Rational(209, 8))*8, 216)
same(32*216, 6912)
same(16384//6912, 2)
same(4*2, 8)
same(98304 + 1024, 99328)
same(164*1024, 167936)
same(167936//99328, 1)
rounds(Rational(8, 64)*100, "12.5")
same(ceiling(Rational(255, 8))*8, 256)
same((16384//(32*256))*4//4, 2)
rounds(Rational(4, 64)*100, "6.25")
same(ceiling(Rational(124, 8))*8, 128)
same(32*128, 4096)
same(16384//4096, 4)
same(4*4, 16)
same(16//8, 2)
same(65536 + 1024, 66560)
same(228*1024, 233472)
same(233472//66560, 3)
rounds(Rational(16, 64)*100, "25")
same(128*64*2 + 2*(2*64*64*2), 49152)
same(128*64*2, 16384)
same(2*64*64*2, 16384)
same(128*128*2, 32768)
same(32768 + 2*3*16384, 131072)
same(3*64*128*2, 3*16384)
same(128*64//128, 64)
same(128*128//128, 128)
same(128*128//256, 64)
same(2*8*4, 64)
same(128*64//128 + 4, 68)
```
:::

Real throughput requires measurement. [Dao (2023)](https://arxiv.org/pdf/2307.08691#page=10) reports a peak of 230 TFLOP/s for FlashAttention-2 on an A100 80 GB SXM4 and a forward speedup of about 1.3–1.5× over the Triton version tested. That benchmark used 16k tokens per batch, sequence lengths from 512 to 16k, hidden width 2,048 and head widths 64 or 128. [Shah et al. (2024)](https://arxiv.org/pdf/2407.08608#page=9) report up to 740 TFLOP/s for fp16 FlashAttention-3 on an H100 80 GB SXM5, using asynchronous `wgmma`, TMA and warp specialisation. These are results for the authors’ implementations. The optional benchmark below was not run. In a fresh CUDA-enabled process set `TRITON_INTERPRET=0` before importing Triton and load only the definitions from the first compute block. The launcher defaults to 4 warps and 3 stages here. It may specialise `group` to 1. Our function also returns row statistics, unlike the public PyTorch call. See Module 9 for timing.

```python norun
# Run with TRITON_INTERPRET=0 on a machine with a GPU, after the definitions of the compute block's first part.
import torch
import torch.nn.functional as F
import triton

torch.manual_seed(0)
B, H, T, D = 64, 12, 1024, 64                        # one layer of the 124M model's attention, as in the example
q, k, v = (torch.randn(B, H, T, D, device="cuda", dtype=torch.bfloat16) for _ in range(3))
flops = 4 * B * H * T * T * D // 2                   # FlashAttention-2's count under a causal mask
best = roofline(attention_bytes(B, H, H, T, D, 2), 4 * 128 * 64 * D * B * H * flash_block_pairs(T, 128, 64))
for label, fn in (("Triton kernel, BM 128, BN 64", lambda: flash_attention_forward(q, k, v, True, BM=128, BN=64)),
                  ("scaled_dot_product_attention", lambda: F.scaled_dot_product_attention(q, k, v, is_causal=True))):
    ms = triton.testing.do_bench(fn)
    print(f"{label:30s} {ms * 1e3:7.1f} us, {flops / (ms * 1e-3) / 1e12:4.0f} TFLOP/s by that count; "
          f"roofline {best['seconds'] * 1e6:.0f} us")
```

::: compute A FlashAttention forward pass, tested, counted and compiled
The first block is the part of the project's `kernels.py` this lesson needs: the helpers that compile for a named GPU and read the result (with `acc_type`, `dot_type` and `torch_dtype`), the roofline, and the forward pass of the library's Lessons 7–8 section: `flash_fwd_kernel` with its launcher `flash_attention_forward`, the PyTorch references `attention_ref` and `attention_lse_ref`, and the counters `attention_flops`, `flash_block_pairs` and `attention_bytes`. The kernel keeps its document mask, `HAS_DOC`, for Module 8; it is off here. From Module 3 come `SM` and `programs_per_sm`, the occupancy rules of `cuda_occupancy.h`, and from Module 1 `worst`, the error measure. New in this lesson's copy are `tail_buffer`, Module 1's poisoned padding for a whole tensor; `online_attention`, the three update rules in float64; `mulberry32` and `widget_inputs`, the widget's inputs; and two counters, `flash_tile_flops` and `flash_bytes_requested`. The library itself is unchanged. The first block prints (1) the kernel against PyTorch's `scaled_dot_product_attention` in fp32 and fp16, causal and not, with grouped-query attention, at lengths of 77, 200 and 1,024, and the log-sum-exp against float64, and (2) the masks against poison. The second prints (3) the three update rules and (4) the widget's defaults, with the kernel itself run at $D=4$. The third prints (5) causal block skipping, counted, (6) FLOPs and bytes on an H100's roofline, and (7) the kernel compiled eight times for the A100 and the H100, with occupancy, and three times at $D=256$. It prints no timings and takes about 17 seconds alone: about 7 in the interpreter, and 6 for the compiles, which run four at a time.
```python
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel in Triton's
# interpreter on CPU tensors, one program at a time (Module 1); set it to 0 to run the same kernels on a GPU.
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
    Triton 3.9.0 multiplies bf16's raw 16-bit patterns as integers (NOTES.md); its fp32 products are exact."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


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
    """Compile a @triton.jit kernel for a GPU this machine does not have, in a fresh Python process without the
    interpreter (Module 1). signature maps each runtime argument to its type ("*fp16", "i32", "fp32"); pass
    integers the launcher would fix (unit strides) in constexprs and name multiples of 16 in `aligned`, as a
    GPU launch would. Returns .asm (each stage's text; the binary as bytes) and .metadata."""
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
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic`. A predicate (@%p1) is skipped."""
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


# -------------------------------------------------------------------------------- speed by arithmetic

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


SM = {   # Module 3: per streaming multiprocessor, 32-bit registers, resident warps and blocks, shared memory (all, per block)
    "A100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 164 * 1024, "shared_per_block": 166912},
    "H100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 228 * 1024, "shared_per_block": 232448},
}


def programs_per_sm(gpu, registers, shared, num_warps):
    """Module 3: programs (thread blocks) of a compiled kernel resident on one SM, and the limits that bind, by the
    rules of cudaOccMaxActiveBlocksPerMultiprocessor in NVIDIA's cuda_occupancy.h (shipped with Triton): registers go
    to whole warps in units of 256, from 4 sub-partitions that each hold a quarter of the SM's registers; each
    program's shared memory gets 1,024 bytes more, reserved by the driver, and is rounded up to 128 bytes."""
    g = SM[gpu]
    per_warp = -(-registers * 32 // 256) * 256
    fits = registers <= 255 and per_warp * -(-num_warps // 4) * 4 <= g["registers"]
    limits = {"registers": g["registers"] // 4 // per_warp * 4 // num_warps if fits else 0,
              "shared memory": g["shared"] // (-(-(shared + 1024) // 128) * 128) if shared <= g["shared_per_block"] else 0,
              "warps": g["warps"] // num_warps,
              "blocks": g["blocks"]}
    n = min(limits.values())
    return n, [name for name, value in limits.items() if value == n]


# --------------------------------------------------------------- Lessons 7 and 8: FlashAttention

@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, doc_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # FlashAttention-2's forward pass, after tutorial 06-fused-attention, with masks for any T, grouped-query
    # attention (`group` query heads share a key-value head) and an optional document mask for packed sequences.
    # Tensors are contiguous: q, o (B, H, T, D); k, v (B, H / group, T, D); lse (B, H, T); doc (B, T).
    # One program per block of BM queries of one head: it streams over blocks of BN keys, keeping a running max
    # m_i, a running sum l_i and an output accumulator scaled to m_i, and never holds the T x T scores.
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
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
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


def _attention_args(q, k, v, sm_scale, doc):
    B, H, T, D = q.shape
    if k.ndim != 4 or k.shape[1] < 1 or k.shape != v.shape or k.shape != (B, k.shape[1], T, D) or H % k.shape[1]:
        raise ValueError("K and V must match and their head count must divide the query head count")
    assert D >= 16 and D & (D - 1) == 0, "the head width must be a power of 2, at least 16"
    sm_scale = 1 / math.sqrt(D) if sm_scale is None else sm_scale
    if q.device != k.device or q.device != v.device or q.dtype != k.dtype or q.dtype != v.dtype:
        raise ValueError("Q, K and V must share a device and dtype")
    if doc is not None and (doc.shape != (B, T) or doc.device != q.device or
                            doc.dtype not in (torch.int32, torch.int64)):
        raise ValueError("expected one integer document id per token on the input device")

    doc = None if doc is None else doc.contiguous()
    return B, H, T, D, H // k.shape[1], sm_scale, doc


def flash_attention_forward(q, k, v, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    """Attention output and the log-sum-exp of each query's scores. doc (B, T): a document id per token; a query
    attends only to keys of its own document (and, if causal, not after it)."""
    B, H, T, D, group, sm_scale, doc = _attention_args(q, k, v, sm_scale, doc)
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
    o = torch.empty_like(q)
    lse = q.new_empty(B, H, T, dtype=torch_dtype(acc_type(q)))
    flash_fwd_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, o, lse, doc, H, group, T, sm_scale, D=D, BM=BM, BN=BN,
                                                  CAUSAL=causal, HAS_DOC=doc is not None, ACC=acc_type(q),
                                                  DOT=dot_type(q))
    return o, lse


def attention_mask(T, causal=True, doc=None, device=None):
    """The dense boolean mask (True: may attend) that flash attention applies block by block: (T, T) or (B, T, T)."""
    mask = torch.ones(T, T, dtype=torch.bool, device=device)
    if causal:
        mask = mask.tril()
    if doc is not None:
        mask = mask & (doc[:, :, None] == doc[:, None, :])
    return mask


def attention_ref(q, k, v, causal=True, sm_scale=None, doc=None):
    """PyTorch's scaled_dot_product_attention with the same mask, in float32 (float64 for float64 inputs)."""
    dt = torch.float64 if q.dtype == torch.float64 else torch.float32
    mask = attention_mask(q.shape[2], causal, doc, q.device)
    if doc is not None:
        mask = mask[:, None]   # (B, 1, T, T): the same for every head
    out = F.scaled_dot_product_attention(q.to(dt), k.to(dt), v.to(dt), attn_mask=mask, scale=sm_scale,
                                         enable_gqa=k.shape[1] < q.shape[1])
    return out.to(q.dtype)


def attention_lse_ref(q, k, causal=True, sm_scale=None, doc=None):
    """The log-sum-exp of each query's masked, scaled scores, which the forward kernel saves."""
    D = q.shape[-1]
    group = q.shape[1] // k.shape[1]
    k = k.double().repeat_interleave(group, dim=1)
    s = q.double() @ k.transpose(-1, -2) * (1 / math.sqrt(D) if sm_scale is None else sm_scale)
    mask = attention_mask(q.shape[2], causal, doc, q.device)
    s = s.masked_fill(~(mask[:, None] if doc is not None else mask), -float("inf"))
    return torch.logsumexp(s, dim=-1)


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def flash_block_pairs(T, BM, BN, causal=True):
    """(query block, key block) pairs the forward kernel computes; T x T over BM x BN tiles if not causal."""
    blocks_m = triton.cdiv(T, BM)
    if not causal:
        return blocks_m * triton.cdiv(T, BN)
    return sum(triton.cdiv(min((m + 1) * BM, T), BN) for m in range(blocks_m))


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


# ------------------------------------------------------------------------------- new in this lesson

def worst(out, ref):
    """Module 1: the largest error of out against a float64 reference, relative to the reference's largest value."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


def tail_buffer(t, extra, fill):
    """t's values at the start of a flat buffer followed by `extra` elements of `fill`, and a view of the first
    part with t's shape: the interpreter checks no bounds, so a read or write past the end lands in the tail."""
    buf = torch.full((t.numel() + extra,), fill, dtype=t.dtype)
    buf[:t.numel()] = t.flatten()
    return buf[:t.numel()].view(t.shape), buf


print("1. The kernel against PyTorch's scaled_dot_product_attention; errors against float64 on the same inputs")
g = torch.Generator().manual_seed(0)
print("   dtype  causal  B  H/H_kv    T   D  BM/BN   error   PyTorch's  per-element bound  lse error")
cases = [(dt, causal, shape) for dt in (torch.float32, torch.float16) for causal in (False, True)
         for shape in ((1, 8, 2, 200, 64, 64, 64), (2, 4, 4, 77, 32, 32, 16))]
cases.append((torch.float16, True, (1, 4, 2, 1024, 64, 128, 64)))   # the block sizes of the compiled kernel below
for dt, causal, (B, H, H_kv, T, D, BM, BN) in cases:
    q = torch.randn(B, H, T, D, generator=g).to(dt)
    k, v = (torch.randn(B, H_kv, T, D, generator=g).to(dt) for _ in range(2))
    o, lse = flash_attention_forward(q, k, v, causal, BM=BM, BN=BN)
    exact = attention_ref(q.double(), k.double(), v.double(), causal)   # float64 from the same rounded inputs
    theirs = F.scaled_dot_product_attention(q, k, v, is_causal=causal, enable_gqa=H_kv < H)   # PyTorch in dt
    if dt == torch.float32:
        bound = (o.double() - exact).abs().max().item() <= 1e-5 * exact.abs().max().item()
    else:   # P~ rounded to fp16 before P~ V (2^-11 of each entry, 2^-25 below fp16's normal range), o rounded once
        vmax = v.double().abs().amax(dim=(2, 3)).repeat_interleave(H // H_kv, dim=1)[..., None, None]
        tol = 2 ** -11 * (vmax + exact.abs()) + T * 2 ** -25 * vmax + 1e-6
        bound = bool(((o.double() - exact).abs() <= tol).all())
    lse_err = (lse.double() - attention_lse_ref(q, k, causal)).abs().max().item()
    print(f"   {str(dt)[6:]:7s} {str(causal):6s} {B:2d} {H:2d}/{H_kv:<2d} {T:5d} {D:3d} {BM:3d}/{BN:<3d} "
          f"{worst(o, exact):8.1e} {worst(theirs, exact):9.1e}  {str(bound):17s}  {lse_err:.1e}")

print("2. Masks: q, k, v followed by NaN, o and lse followed by canaries (-7); B 1, H 2, H_kv 1, T 200, D 64, fp32")
q = torch.randn(1, 2, 200, 64, generator=g)
k, v = (torch.randn(1, 1, 200, 64, generator=g) for _ in range(2))
for causal in (False, True):
    (qv, _), (kv, _), (vv, _) = (tail_buffer(t, 64 * 64, float("nan")) for t in (q, k, v))
    o, obuf = tail_buffer(torch.zeros_like(q), 64 * 64, -7.0)
    lse, lbuf = tail_buffer(torch.zeros(1, 2, 200), 64, -7.0)
    flash_fwd_kernel[(triton.cdiv(200, 64), 2)](qv, kv, vv, o, lse, None, 2, 2, 200, 1 / 8, D=64, BM=64, BN=64,
                                                 CAUSAL=causal, HAS_DOC=False, ACC=tl.float32, DOT=tl.float32)
    exact = attention_ref(q.double(), k.double(), v.double(), causal)
    print(f"   causal {str(causal):5s}: error {worst(o, exact):.1e}, NaN in o: {bool(o.isnan().any())}; canaries "
          f"untouched: {bool((obuf[o.numel():] == -7).all() and (lbuf[lse.numel():] == -7).all())}")
```
```output
1. The kernel against PyTorch's scaled_dot_product_attention; errors against float64 on the same inputs
   dtype  causal  B  H/H_kv    T   D  BM/BN   error   PyTorch's  per-element bound  lse error
   float32 False   1  8/2    200  64  64/64   7.8e-07   7.1e-07  True               7.5e-07
   float32 False   2  4/4     77  32  32/16   2.5e-07   4.8e-07  True               5.8e-07
   float32 True    1  8/2    200  64  64/64   2.3e-07   2.3e-07  True               7.0e-07
   float32 True    2  4/4     77  32  32/16   1.2e-07   2.4e-07  True               5.1e-07
   float16 False   1  8/2    200  64  64/64   2.8e-04   2.8e-04  True               7.4e-07
   float16 False   2  4/4     77  32  32/16   3.3e-04   3.3e-04  True               6.6e-07
   float16 True    1  8/2    200  64  64/64   3.0e-04   3.0e-04  True               7.5e-07
   float16 True    2  4/4     77  32  32/16   3.3e-04   3.3e-04  True               5.5e-07
   float16 True    1  4/2   1024  64 128/64   3.1e-04   3.1e-04  True               8.2e-07
2. Masks: q, k, v followed by NaN, o and lse followed by canaries (-7); B 1, H 2, H_kv 1, T 200, D 64, fp32
   causal False: error 3.0e-07, NaN in o: False; canaries untouched: True
   causal True : error 2.0e-07, NaN in o: False; canaries untouched: True
```
```python
def online_attention(s, v, block, rule):
    """New here: attention over key blocks in float64, as one program computes it, for a score matrix s (queries x
    keys, -inf where masked) and values v. rule "FA-2" keeps an unscaled accumulator and divides by l once at the
    end; "FA-1" keeps the output normalised, dividing at every block as FlashAttention-1's Algorithm 1 does;
    "printed" is FlashAttention-2's Algorithm 1 as printed, line 10 multiplying by diag(exp(m_old - m_new))^-1.
    Returns the output, the log-sum-exp m + log l, and the number of divisions."""
    n_q = s.shape[0]
    m = torch.full((n_q,), -math.inf, dtype=torch.float64)
    l = torch.zeros(n_q, dtype=torch.float64)
    acc = torch.zeros(n_q, v.shape[1], dtype=torch.float64)
    divisions = 0
    for j in range(0, s.shape[1], block):
        sj, vj = s[:, j:j + block], v[j:j + block]
        m_new = torch.maximum(m, sj.amax(dim=1))
        alpha = torch.exp(m - m_new)                       # exp(m_old - m_new) <= 1; 0 on the first block
        p = torch.exp(sj - m_new[:, None])
        l_new = alpha * l + p.sum(dim=1)
        if rule == "FA-2":
            acc = alpha[:, None] * acc + p @ vj
        elif rule == "printed":
            acc = torch.where(alpha[:, None] > 0, acc / alpha[:, None], 0.0) + p @ vj   # diag(alpha)^-1, as printed
        else:   # FA-1: O = diag(l_new)^-1 (diag(l) alpha O + P V), normalised after every block
            acc = (l[:, None] * alpha[:, None] * acc + p @ vj) / l_new[:, None]
            divisions += acc.numel()
        m, l = m_new, l_new
    if rule != "FA-1":
        acc = acc / l[:, None]
        divisions += acc.numel()
    return acc, m + torch.log(l), divisions


print("3. One query block, three update rules, in float64 against a direct softmax")
s1 = torch.tensor([[1.0, 3.0, 2.0, 5.0]], dtype=torch.float64)    # Module 2's row, with one value per key
v1 = torch.tensor([[1.0], [-1.0], [2.0], [0.0]], dtype=torch.float64)
m, l, acc = s1[:, :2].amax(), torch.exp(s1[:, :2] - 3).sum(), (torch.exp(s1[:, :2] - 3) @ v1[:2]).item()
print(f"   scores (1, 3 | 2, 5), values (1, -1 | 2, 0), blocks of 2: after block 1, m 3, l {l:.4f}, o~ {acc:.4f}")
alpha = math.exp(3 - 5)
l2 = alpha * l + torch.exp(s1[:, 2:] - 5).sum()
acc2 = alpha * acc + (torch.exp(s1[:, 2:] - 5) @ v1[2:]).item()
print(f"   block 2 raises m to 5: o~ = {alpha:.4f} x {acc:.4f} + {(torch.exp(s1[:, 2:] - 5) @ v1[2:]).item():.4f} "
      f"= {acc2:.4f}, l = {l2:.4f}, o = {acc2 / l2:.4f}")
direct = (torch.softmax(s1, dim=1) @ v1).item()
for rule in ("FA-2", "FA-1", "printed"):
    o, lse, _ = online_attention(s1, v1, 2, rule)
    print(f"   {rule:8s} o {o.item():8.4f}, L {lse.item():.4f}")
print(f"   direct   o {direct:8.4f}, L {torch.logsumexp(s1, dim=1).item():.4f}")
g = torch.Generator().manual_seed(1)
qh, kh, vh = (torch.randn(200, 64, generator=g, dtype=torch.float64) for _ in range(3))
s = qh @ kh.T / 8
direct = torch.softmax(s, dim=1) @ vh
rose = (s[:, 64:].amax(dim=1) > s[:, :64].amax(dim=1)).sum().item()
print(f"   one head, T 200, D 64, blocks of 64 (4 key blocks); {rose} of 200 rows find a larger score after block 1")
for rule in ("FA-2", "FA-1", "printed"):
    o, lse, divisions = online_attention(s, vh, 64, rule)
    wrong = ((o - direct).abs().amax(dim=1) > 1e-9).sum().item()
    print(f"   {rule:8s} largest error {worst(o, direct):.1e}, rows off by more than 1e-9: {wrong:3d}, log-sum-exp "
          f"error {(lse - torch.logsumexp(s, dim=1)).abs().max().item():.1e}, {divisions:,} divisions")


def mulberry32(seed):
    """The flash widget's random numbers (mulberry32, as in widgets.js), in 32-bit unsigned arithmetic."""
    a = seed & 0xFFFFFFFF

    def draw():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return draw


def widget_inputs(seed, N=16, d=4):
    """The widget's Q, K and V: N x d each, filled in that order row by row, entries (floor(9u) - 4) / 2."""
    draw = mulberry32(seed)
    return [torch.tensor([[(math.floor(draw() * 9) - 4) / 2 for _ in range(d)] for _ in range(N)],
                         dtype=torch.float64) for _ in range(3)]


print("4. The flash widget's defaults: seed 7, N 16, d 4, blocks of 4, query block 3 (queries 9-12), column 1")
Qw, Kw, Vw = widget_inputs(7)
for causal in (False, True):
    s = Qw[8:12] @ Kw.T / 2
    if causal:
        s = s.masked_fill(torch.arange(16)[None, :] > torch.arange(8, 12)[:, None], -math.inf)
    m = torch.full((4,), -math.inf, dtype=torch.float64)
    l, acc = torch.zeros(4, dtype=torch.float64), torch.zeros(4, 4, dtype=torch.float64)
    steps = 3 if causal else 4                               # causal: key block 4 lies wholly after queries 9-12
    for t in range(steps):
        sj = s[:, 4 * t:4 * t + 4]
        m_new = torch.maximum(m, sj.amax(dim=1))
        alpha = torch.exp(m - m_new)
        p = torch.exp(sj - m_new[:, None])
        l, acc, m = alpha * l + p.sum(dim=1), alpha[:, None] * acc + p @ Vw[4 * t:4 * t + 4], m_new
        if not causal:
            rose = [f"q{9 + i} x {alpha[i].item():.4g}" for i in range(4) if t > 0 and alpha[i] < 1]
            print(f"   step {t + 1}: m {[round(x, 3) for x in m.tolist()]}, rescaled: {', '.join(rose) or 'none'}")
    o = acc / l[:, None]
    direct = torch.softmax(s, dim=1) @ Vw
    print(f"   causal {str(causal):5s}: {steps} steps; o, column 1: {[round(x, 6) for x in o[:, 0].tolist()]}")
    print(f"      L: {[round(x, 4) for x in (m + torch.log(l)).tolist()]}; largest difference from the direct "
          f"softmax {(o - direct).abs().max().item():.0e}")
    ow, lw = torch.empty(1, 1, 16, 4), torch.empty(1, 1, 16)   # the kernel itself, at d = 4 and blocks of 4
    flash_fwd_kernel[(4, 1)](Qw.float()[None, None], Kw.float()[None, None], Vw.float()[None, None], ow, lw, None,
                             1, 1, 16, 0.5, D=4, BM=4, BN=4, CAUSAL=causal, HAS_DOC=False, ACC=tl.float32,
                             DOT=tl.float32)
    print(f"      the kernel at D 4, BM = BN = 4 in the interpreter: o within "
          f"{(ow[0, 0, 8:12].double() - o).abs().max().item():.0e}, L within "
          f"{(lw[0, 0, 8:12].double() - m - torch.log(l)).abs().max().item():.0e}")
```
```output
3. One query block, three update rules, in float64 against a direct softmax
   scores (1, 3 | 2, 5), values (1, -1 | 2, 0), blocks of 2: after block 1, m 3, l 1.1353, o~ -0.8647
   block 2 raises m to 5: o~ = 0.1353 x -0.8647 + 0.0996 = -0.0174, l = 1.2034, o = -0.0145
   FA-2     o  -0.0145, L 5.1852
   FA-1     o  -0.0145, L 5.1852
   printed  o  -5.2263, L 5.1852
   direct   o  -0.0145, L 5.1852
   one head, T 200, D 64, blocks of 64 (4 key blocks); 136 of 200 rows find a larger score after block 1
   FA-2     largest error 8.5e-16, rows off by more than 1e-9:   0, log-sum-exp error 8.9e-16, 12,800 divisions
   FA-1     largest error 8.5e-16, rows off by more than 1e-9:   0, log-sum-exp error 8.9e-16, 51,200 divisions
   printed  largest error 8.2e+00, rows off by more than 1e-9: 136, log-sum-exp error 8.9e-16, 12,800 divisions
4. The flash widget's defaults: seed 7, N 16, d 4, blocks of 4, query block 3 (queries 9-12), column 1
   step 1: m [4.25, 3.375, 1.125, 0.875], rescaled: none
   step 2: m [4.25, 3.375, 1.25, 2.5], rescaled: q11 x 0.8825, q12 x 0.1969
   step 3: m [4.25, 3.375, 1.625, 2.5], rescaled: q11 x 0.6873
   step 4: m [4.25, 3.375, 3.125, 2.5], rescaled: q11 x 0.2231
   causal False: 4 steps; o, column 1: [-0.366168, -1.419789, -0.644427, -0.257016]
      L: [5.6489, 3.8244, 3.6785, 3.9177]; largest difference from the direct softmax 7e-16
      the kernel at D 4, BM = BN = 4 in the interpreter: o within 3e-07, L within 5e-07
   causal True : 3 steps; o, column 1: [-1.41229, -1.471854, -0.912946, -0.404008]
      L: [4.7669, 3.7802, 2.7566, 3.5017]; largest difference from the direct softmax 7e-16
      the kernel at D 4, BM = BN = 4 in the interpreter: o within 1e-07, L within 3e-07
```
```python
def flash_tile_flops(B, H, T, D, BM, BN, causal=True):
    """New here: FLOPs the forward kernel's tensor cores execute, masked entries of the visited tiles included:
    two products of 2 BM BN D FLOPs each per (query block, key block) pair."""
    return 4 * BM * BN * D * B * H * flash_block_pairs(T, BM, BN, causal)


def flash_bytes_requested(B, H, T, D, elem, BM, BN, causal=True):
    """New here: the bytes the forward kernel asks of global memory when no cache helps: Q read and O written once,
    a log-sum-exp per query, and a BN x D tile of K and of V for every pair it visits (T a multiple of BN)."""
    return B * H * (2 * T * D * elem + 4 * T + 2 * BN * D * elem * flash_block_pairs(T, BM, BN, causal))


print("5. Causal block skipping: programs per head x key blocks visited (one key block per loop iteration)")
print("        T   BM   BN  programs  blocks visited  of   scores computed  of which allowed")
for T, BM, BN in ((200, 64, 64), (1024, 128, 64), (1024, 64, 64), (2048, 128, 64), (32768, 128, 64)):
    pairs, full = flash_block_pairs(T, BM, BN), flash_block_pairs(T, BM, BN, causal=False)
    print(f"   {T:6,d} {BM:4d} {BN:4d} {triton.cdiv(T, BM):9,d} {pairs:15,d} {full:6,d} {pairs * BM * BN:17,d} "
          f"{T * (T + 1) // 2 / (pairs * BM * BN):17.1%}")

print("6. One layer's attention forward in bf16, causal, BM 128, BN 64, on an H100's roofline (3.35 TB/s, 989 TFLOP/s)")
for label, (B, H, T, D) in (("the 124M model, b 64, T 1,024", (64, 12, 1024, 64)),
                            ("a long context, b 2, T 32,768", (2, 12, 32768, 64))):
    naive_flops, tile_flops = 4 * B * H * T * T * D, flash_tile_flops(B, H, T, D, 128, 64)
    allowed, fa2 = attention_flops(B, H, T, D), 4 * T * T * D * H * B // 2
    print(f"   {label}: {B * H} heads, {triton.cdiv(T, 128) * B * H:,} programs")
    print(f"      FLOPs: naive {naive_flops / 1e9:,.1f} G (all T x T scores), kernel {tile_flops / 1e9:,.1f} G, "
          f"allowed pairs {allowed / 1e9:,.1f} G, FA-2's count {fa2 / 1e9:,.1f} G")
    rows = (("naive: S and P written and read", attention_bytes(B, H, H, T, D, 2, naive=True), naive_flops),
            ("kernel, K and V for every tile", flash_bytes_requested(B, H, T, D, 2, 128, 64), tile_flops),
            ("kernel, each tensor once", attention_bytes(B, H, H, T, D, 2), tile_flops))
    for name, nbytes, flops in rows:
        r = roofline(nbytes, flops)
        print(f"      {name:32s} {nbytes / 1e9:8.3f} GB {r['memory_s'] * 1e6:9.1f} us memory "
              f"{r['compute_s'] * 1e6:8.1f} us compute, {r['intensity']:6.0f} FLOP/byte, {r['bound']}-bound")
    exps = 128 * (64 + 1) * B * H * flash_block_pairs(T, 128, 64)   # per tile: one per score, one per row's alpha
    print(f"      exponentials: {exps / 1e6:,.1f} million, {exps / 3.9e12 * 1e6:,.1f} us at 3.9 TFLOP/s; "
          f"the scores alone: {B * H * T * T * 2 / 2 ** 30:.2f} GiB in bf16")

print("7. Compiled: flash_fwd_kernel, bf16 in, fp32 arithmetic, causal, BM 128, BN 64, 3 stages, T a multiple of 16")
fa_sig = {"q_ptr": "*bf16", "k_ptr": "*bf16", "v_ptr": "*bf16", "o_ptr": "*bf16", "lse_ptr": "*fp32",
          "n_heads": "i32", "group": "i32", "T": "i32", "sm_scale": "fp32"}
jobs = [(target, D, warps) for target in ("sm_80", "sm_90") for D, warps in ((64, 4), (64, 8), (128, 4), (128, 8))]


def build(job):
    target, D, warps = job
    consts = {"doc_ptr": None, "D": D, "BM": 128, "BN": 64, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
              "DOT": tl.bfloat16}
    return compile_for(flash_fwd_kernel, target, fa_sig, consts, num_warps=warps, num_stages=3, aligned=("T",))


def build_fp16_d8(_):   # D 8: tl.dot's K = D is below the 16 Triton 3.9.0's NVIDIA backend asks of 16-bit operands
    sig = dict(fa_sig, q_ptr="*fp16", k_ptr="*fp16", v_ptr="*fp16", o_ptr="*fp16")
    consts = {"doc_ptr": None, "D": 8, "BM": 128, "BN": 64, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
              "DOT": tl.float16}
    try:
        compile_for(flash_fwd_kernel, "sm_90", sig, consts, aligned=("T",))
    except RuntimeError as error:
        return str(error).strip().splitlines()[-1]


def build_d256(job):   # D 256: the shared memory of K and V tiles against the A100's limit per program
    target, BN = job
    consts = {"doc_ptr": None, "D": 256, "BM": 64, "BN": BN, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
              "DOT": tl.bfloat16}
    return compiled_facts(compile_for(flash_fwd_kernel, target, fa_sig, consts, num_stages=3, aligned=("T",)))


with ThreadPoolExecutor(4) as pool:            # each compile runs in its own process, four at a time
    d8 = pool.submit(build_fp16_d8, None)
    d256 = {job: pool.submit(build_d256, job) for job in (("sm_80", 64), ("sm_80", 32), ("sm_90", 64))}
    built = dict(zip(jobs, pool.map(build, jobs)))
print("   target  D  warps  regs  stack B  shared  mma.sync  wgmma  ex2   programs/SM  occupancy  limited by")
for (target, D, warps), c in built.items():
    f = compiled_facts(c, ("mma.sync", "wgmma.mma_async", "ex2.approx"))
    n, limits = programs_per_sm("A100" if target == "sm_80" else "H100", f["registers"], f["shared"], warps)
    cnt = f["count"]
    print(f"   {target:6s} {D:4d} {warps:5d} {f['registers']:5d} {f['spill_bytes']:8d} {f['shared']:7,d} "
          f"{cnt['mma.sync']:8d} {cnt['wgmma.mma_async']:6d} {cnt['ex2.approx']:4d} {n:12d} {n * warps / 64:10.1%}  "
          f"{', '.join(limits)}")
for key in (("sm_80", 64, 4), ("sm_90", 128, 8)):
    ttgir = built[key].asm["ttgir"]
    mma = re.findall(r"nvidia_mma<\{versionMajor = (\d), versionMinor = 0, warpsPerCTA = (\[[\d, ]+\])", ttgir)
    allocs = re.findall(r"ttg\.local_alloc.*-> !ttg\.memdesc<([\dx]+)xbf16", ttgir)
    shapes = re.findall(r"(?:mma\.sync|wgmma\.mma_async)\.(?:sync\.)?aligned\.(m\d+n\d+k\d+)", built[key].asm["ptx"])
    print(f"   {key[0]} D {key[1]}, {key[2]} warps: MMA v{mma[0][0]} with warpsPerCTA {mma[0][1]}; shared-memory "
          f"buffers {', '.join(allocs)} of bf16")
    print(f"      tensor-core instructions per thread: "
          f"{', '.join(f'{shapes.count(x)} x {x}' for x in sorted(set(shapes), key=shapes.index))}")
print(f"   D 8, fp16, sm_90: {d8.result()}")
for (target, BN), job in d256.items():
    gpu = "A100" if target == "sm_80" else "H100"
    shared, limit = job.result()["shared"], SM[gpu]["shared_per_block"]
    print(f"   D 256, BM 64, BN {BN}, 4 warps, {target}: {shared:,} B of shared memory, the {gpu} allows "
          f"{limit:,} per program: {'fits' if shared <= limit else 'too much'}")
```
```output
5. Causal block skipping: programs per head x key blocks visited (one key block per loop iteration)
        T   BM   BN  programs  blocks visited  of   scores computed  of which allowed
      200   64   64         4              10     16            40,960             49.1%
    1,024  128   64         8              72    128           589,824             89.0%
    1,024   64   64        16             136    256           557,056             94.2%
    2,048  128   64        16             272    512         2,228,224             94.2%
   32,768  128   64       256          65,792 131,072       538,968,064             99.6%
6. One layer's attention forward in bf16, causal, BM 128, BN 64, on an H100's roofline (3.35 TB/s, 989 TFLOP/s)
   the 124M model, b 64, T 1,024: 768 heads, 6,144 programs
      FLOPs: naive 206.2 G (all T x T scores), kernel 116.0 G, allowed pairs 103.2 G, FA-2's count 103.1 G
      naive: S and P written and read     6.848 GB    2044.3 us memory    208.5 us compute,     30 FLOP/byte, memory-bound
      kernel, K and V for every tile      1.110 GB     331.5 us memory    117.3 us compute,    104 FLOP/byte, memory-bound
      kernel, each tensor once            0.406 GB     121.1 us memory    117.3 us compute,    286 FLOP/byte, memory-bound
      exponentials: 460.1 million, 118.0 us at 3.9 TFLOP/s; the scores alone: 1.50 GiB in bf16
   a long context, b 2, T 32,768: 24 heads, 6,144 programs
      FLOPs: naive 6,597.1 G (all T x T scores), kernel 3,311.4 G, allowed pairs 3,298.6 G, FA-2's count 3,298.5 G
      naive: S and P written and read   206.564 GB   61661.0 us memory   6670.4 us compute,     32 FLOP/byte, memory-bound
      kernel, K and V for every tile     26.075 GB    7783.6 us memory   3348.3 us compute,    127 FLOP/byte, memory-bound
      kernel, each tensor once            0.406 GB     121.1 us memory   3348.3 us compute,   8160 FLOP/byte, compute-bound
      exponentials: 13,137.3 million, 3,368.6 us at 3.9 TFLOP/s; the scores alone: 48.00 GiB in bf16
7. Compiled: flash_fwd_kernel, bf16 in, fp32 arithmetic, causal, BM 128, BN 64, 3 stages, T a multiple of 16
   target  D  warps  regs  stack B  shared  mma.sync  wgmma  ex2   programs/SM  occupancy  limited by
   sm_80    64     4   255        0  49,152      128      0   68            2      12.5%  registers
   sm_80    64     8   146        0  49,152       64      0   34            1      12.5%  registers
   sm_80   128     4   255      240  98,304      256      0   68            1       6.2%  shared memory
   sm_80   128     8   209        0  98,304      128      0   34            1      12.5%  registers, shared memory
   sm_90    64     4   228        0  65,536        0     16   68            2      12.5%  registers
   sm_90    64     8   124        0  65,536        0      8   34            2      25.0%  registers
   sm_90   128     4   255      112 131,072        0     24   68            1       6.2%  shared memory
   sm_90   128     8   184        0 131,072        0     12   34            1      12.5%  registers, shared memory
   sm_80 D 64, 4 warps: MMA v2 with warpsPerCTA [4, 1]; shared-memory buffers 128x64, 2x64x64, 2x64x64 of bf16
      tensor-core instructions per thread: 128 x m16n8k16
   sm_90 D 128, 8 warps: MMA v3 with warpsPerCTA [8, 1]; shared-memory buffers 128x128, 3x64x128, 3x64x128 of bf16
      tensor-core instructions per thread: 8 x m64n64k16, 4 x m64n128k16
   D 8, fp16, sm_90: Input shapes should have M >= 1, N >= 1 and K >= 16
   D 256, BM 64, BN 64, 4 warps, sm_80: 172,032 B of shared memory, the A100 allows 166,912 per program: too much
   D 256, BM 64, BN 32, 4 warps, sm_80: 102,400 B of shared memory, the A100 allows 166,912 per program: fits
   D 256, BM 64, BN 64, 4 warps, sm_90: 229,376 B of shared memory, the H100 allows 232,448 per program: fits
```
:::

In these interpreter runs the fp32 maximum absolute output error divided by the maximum absolute reference value stays below $10^{-6}$. The printed fp16 errors match PyTorch's to the displayed digits. The fp32 test uses one global scale. For fp16 the `per-element bound` column instead tests a tolerance motivated by two roundings. In otherwise exact arithmetic, rounding normal $\tilde P$ entries contributes at most $2^{-11}\sum_jp_j\lvert v_j\rvert\le2^{-11}\max\lvert v\rvert$ in a component. Allow $T\,2^{-25}\max\lvert v\rvert$ for subnormals, since each additional absolute error is at most half a subnormal step before rescaling and division by a sum of at least one. The final store adds roughly $2^{-11}\lvert o_i\rvert$ for normal values. The small extra margin is a test choice, not a proof covering all fp32 arithmetic.

On NVIDIA GPUs [`tl.dot`](https://triton-lang.org/main/python-api/generated/triton.language.dot.html) can default to TF32 on fp32 inputs. To test IEEE fp32 products, set `input_precision="ieee"` on both dots and match the reference settings. In the interpreter the log-sum-exp absolute error is below $10^{-6}$ and no canary changes. Poison checks catch some mistakes but cannot rule out every invalid read. For the four-block example, deferring normalisation cuts the divisions to a quarter without changing the real-arithmetic result. At $T=1{,}024$ the fused kernel is near the ideal bandwidth ridge and at $T=32{,}768$ the estimate depends heavily on reuse of $K$ and $V$. At $d_h=64$ the exponential and matrix throughput estimates are comparable. For $D=128$ with 4 warps both builds report stack use.

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash) counts what FlashAttention saves at the level of memory traffic, and how the L2 cache can absorb the re-reads that tiling costs; it also [tiles a matrix product](../ai-systems/module_05_EN.html#tiling) through shared memory, and [its Module 4](../ai-systems/module_04_EN.html#occupancy) computes occupancy. [AI Module 6](../ai/module_06_EN.html#s10) proves that the online softmax computes attention exactly, and [its Lab 3](../ai/module_06_EN.html#lab3) implements tiled attention. [Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention) explains grouped-query attention and what it saves in the cache, and [its Module 19](../llm/module_19_EN.html#packing) packs documents into rows and masks attention between them. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) switches on PyTorch's fused attention in a training step and counts attention's FLOPs in MFU, and [its Module 4](../pretrain/module_04_EN.html#model) configures the 124M model whose attention the examples count. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline and the ridge. In this series, Module 2 derived the online softmax, Module 3 the occupancy rules, and Module 4 the tensor-core instructions, pipeline buffers and TF32 that this kernel inherits; Module 6 uses the same running log-sum-exp for the cross-entropy; Module 8 writes the backward pass from the saved $L$, with document masks and sliding windows; Module 9 measures kernels like this one on a GPU; and Module 11 explains the interpreter's bf16 bug.

## Exercises {#exercises}

:::: exercise Which key-value head? {#ex-7-1} ★
Mistral 7B has 32 query heads and 8 key-value heads of width 128 ([Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention)). Run the forward kernel on a batch of $B=2$ sequences of $T=4{,}096$ tokens with BM = 128, BN = 64, no mask and zero-based indices. (a) How many programs does it launch? (b) Program `(pid_m, bh) = (5, 45)`: which sequence, query head and key-value head does it serve, which queries, and at which element of $K$ do its key rows start? Which other programs read the same rows? (c) In bf16, how many bytes of $K$ and $V$ must the layer read at least, and what would copying them for every query head cost, as the documented equivalent of `scaled_dot_product_attention` with `enable_gqa=True` does?
::: solution
(a) $\lceil4{,}096/128\rceil=32$ blocks of queries times $BH=64$ heads: 2,048 programs.

(b) $b=\lfloor45/32\rfloor=1$, the second sequence, and $h=45-32=13$. With $g=32/8=4$ query heads per key-value head, it reads key-value head 13 // 4 = 3 of that sequence, row $bH_{kv}+3=11$ of the flattened key-value heads. It takes queries $5\times128=640$ to 767, and its key rows start at element $11\times4{,}096\times128=5{,}767{,}168$. The 32 programs of each of query heads 12 to 15 of the same sequence, `bh` 44 to 47, read the same rows: 128 programs including this one, hence 127 others. With a causal mask the programs would visit different prefixes.

(c) $K$ and $V$ hold $2\times2\times8\times4{,}096\times128$ elements, 33,554,432 bytes, 32 MiB, which is the compulsory input volume with perfect reuse. Copying them for every query head writes $4\times32=128$ MiB of copies, which the attention then reads instead of the 32 MiB: 32 MiB read to make the copies, 128 written and 128 read, 288 MiB of traffic in place of 32, and 128 MiB more memory while the copies live.
```check
same(ceiling(Rational(4096, 128))*2*32, 2048)
same(45//32, 1)
same(45 - 32, 13)
same(Rational(32, 8), 4)
same(13//4, 3)
same(1*8 + 3, 11)
same(5*128, 640)
same(5*128 + 127, 767)
same(11*4096*128, 5767168)
same([1*32 + h0_ for h0_ in (12, 13, 14, 15)], [44, 45, 46, 47])
same(all(h0_//4 == 3 for h0_ in (12, 13, 14, 15)), True)
same(4*32, 128)
kv_ = 2*2*8*4096*128*2
same(kv_, 33554432)
same(Rational(kv_, 2**20), 32)
same(32 + 128 + 128, 288)
```
:::
::::

:::: exercise Block shapes under a causal mask {#ex-7-2} ★★
Take one head of $T=2{,}048$ under a causal mask. (a) With BM = 128 and BN = 64, how many programs run, how many key blocks do they visit, of how many tiles in all, and what share of the scores they compute does the mask allow? (b) Answer again for BM = 64 and BN = 128. (c) Tutorial 06 (`06-fused-attention.py` at v3.9.0) splits each program's loop into two stages: keys `0` to `start_m * BLOCK_M` without a mask, then keys `start_m * BLOCK_M` to `(start_m + 1) * BLOCK_M` with it, each stage in steps of `BLOCK_N`. Its `prune_invalid_configs` drops every configuration with `BLOCK_M < BLOCK_N` when the mask is causal. What would go wrong without that rule, and why does the lesson's kernel not need it? (d) What does the lesson's kernel pay for that, at the sizes of (a)?
::: solution
(a) 16 programs; program $m$ visits $2(m+1)$ key blocks, 272 in all, of $16\times32=512$ tiles, 53.1%. They compute $272\times128\times64=2{,}228{,}224$ scores, $T(T+\text{BM})/2$, of which the mask allows $T(T+1)/2=2{,}098{,}176$: 94.2%.

(b) 32 programs; program $m$ visits $\lceil(m+1)/2\rceil$ blocks of 128 keys, again 272 of $32\times16=512$, and again $272\times64\times128=2{,}228{,}224$ scores. The two tilings cover the same region here, hence 94.2% again.

(c) Take BLOCK_M = 64, BLOCK_N = 128 and program 1, queries 64 to 127. Its first stage runs from key 0 to key 64 in steps of 128, so it runs once and loads keys 0 to 127, without a mask: queries 64 to 126 see keys that come after them. Its second stage starts at key 64 and loads keys 64 to 191 under the mask, which adds keys 64 to 127 a second time. Both errors come from a key block that straddles the boundary between the stages, which cannot happen when BLOCK_M is a multiple of BLOCK_N. The lesson's kernel has one loop and builds the causal mask afresh in every block it visits, so this split-boundary restriction is unnecessary.

(d) A comparison and a `tl.where` on every score of every visited block: all 272 blocks, where the tutorial masks only the 2 blocks of 64 keys in each program's diagonal stage, 32 blocks. That is $240\times128\times64=1{,}966{,}080$ logical comparisons and selects per head that the tutorial does not do.
```check
same(Rational(2048, 128), 16)
same(sum(2*(m_ + 1) for m_ in range(16)), 272)
same(16*32, 512)
rounds(Rational(272, 512)*100, "53.1")
same(272*128*64, 2228224)
same(Rational(2048*(2048 + 128), 2), 2228224)
same(Rational(2048*2049, 2), 2098176)
rounds(Rational(2098176, 2228224)*100, "94.2")
same(Rational(2048, 64), 32)
same(sum(ceiling(Rational(m_ + 1, 2)) for m_ in range(32)), 272)
same(32*16, 512)
same(272*64*128, 2228224)
same(16*2, 32)
same(272 - 32, 240)
same(240*128*64, 1966080)
```
:::
::::

:::: exercise When is attention compute-bound? {#ex-7-3} ★★★
Use the H100's ridge, $989/3.35\approx295.2$ FLOP per byte, and bf16. (a) Counting each of $Q$, $K$, $V$ and $O$ once and 4 bytes of log-sum-exp per query, and the FLOPs of the pairs a causal mask allows, $2DT(T+1)$ per head, find the arithmetic intensity as a function of $T$ for $d_h=64$, its limit for wide heads, and the shortest causal context that is compute-bound. What changes without the mask? (b) Answer for grouped-query attention with $g=4$ query heads per key-value head and $d_h=128$. (c) Now count every visited tile's $K$ and $V$, as when nothing stays in the L2. Show that the intensity tends to about BM FLOP per byte, and show that power-of-two tiles keeping both the full accumulator and the score tile in registers cannot reach the ridge at $d_h=64$ with BN = 64. (d) Show how this count becomes FlashAttention-1's $\Theta(N^2d^2M^{-1})$.
::: solution
(a) Per head, $8TD+4T$ bytes and $2DT(T+1)$ FLOPs, an intensity of $2D(T+1)/(8D+4)$: for $D=64$, $128(T+1)/516$, which tends to $(T+1)/4$ as $D$ grows. It reaches 295.2 when $T+1\ge1{,}190.1$, so the shortest compute-bound causal context is $T=1{,}190$; the 124M model's 1,024 falls short, as the compute block's 286 FLOP per byte showed (counting there the whole visited tiles). Without the mask the FLOPs nearly double to $4DT^2$, the intensity is $256T/516$, and $T\ge596$ suffices.

(b) A query head's share of the bytes is $2TDe$ for $Q$ and $O$ plus $2TDe/g$ for $K$ and $V$: $5TD$ bytes at $e=2$, $g=4$, plus $4T$. The intensity is $2D(T+1)/(5D+4)=256(T+1)/644$ at $D=128$, which reaches the ridge at $T=742$. Sharing key-value heads makes attention compute-bound at shorter contexts. The wide-head limit is $2(T+1)/5$. Without a mask the intensity is $512T/644$, reaching the ridge at $T=372$.

(c) The visited tiles number about $T^2/(2\,\text{BM}\,\text{BN})$, each bringing $2\,\text{BN}\,D\,e$ bytes of $K$ and $V$: $T^2De/\text{BM}=2T^2D/\text{BM}$ bytes in bf16 for $2DT^2$ FLOPs, an intensity of BM. At $T=32{,}768$ the compute block calculates 127 for BM = 128. Reaching 295.2 needs BM of at least 296, so 512 as a power of two. But a program keeps its accumulator, $\text{BM}\times D$, and a block of scores, $\text{BM}\times\text{BN}$, in fp32 registers: at BM = 512 that is $512\times(64+64)=65{,}536$ values, every register of an SM, before $Q$, $\tilde P$, the statistics and the addresses. This rules out that register layout. For BM = 128 this model needs substantial reuse to cross the ridge. It does not rule out other layouts or other bottlenecks.

(d) A block of queries, its accumulator and the tiles it works on must fit on chip, in $M$, so BM can be at most of order $M/d$; FlashAttention-1 sizes the key blocks its outer loop runs over as $B_c=\lceil M/(4d)\rceil$ for the same reason. With BM of order $M/d$, the requested bytes, $T^2de/\text{BM}$, are of order $T^2d^2/M$: FlashAttention-1's Theorem 2, with the roles of $Q$ and of $K$ and $V$ exchanged. Its Proposition 3 shows that no exact algorithm does asymptotically better for every $M$ from $d$ to $Nd$.
```check
ridge_ = Rational(989*100, 335)
rounds(ridge_, "295.2")
D_ = 64
same(Rational(2*D_, 8*D_ + 4), Rational(128, 516))
same(limit(2*symbols('d0_')/(8*symbols('d0_') + 4), symbols('d0_'), oo), Rational(1, 4))
rounds(ridge_*516/128, "1190.1")
holds(128*Rational(1190 + 1, 516) >= ridge_)
holds(128*Rational(1189 + 1, 516) < ridge_)
holds(256*Rational(596, 516) >= ridge_)
holds(256*Rational(595, 516) < ridge_)
same(2*128*2 + Rational(2*128*2, 4), 5*128)
same(Rational(2*128, 5*128 + 4), Rational(256, 644))
holds(256*Rational(742 + 1, 644) >= ridge_)
holds(256*Rational(741 + 1, 644) < ridge_)
holds(512*Rational(372, 644) >= ridge_)
holds(512*Rational(371, 644) < ridge_)
same(512*(64 + 64), 65536)
holds(296 > ridge_)
holds(256 < ridge_)
```
:::
::::

## Check yourself {#quiz}

```quiz
? A block of keys raises a query's running maximum from $m$ to $m'$. What does the kernel multiply its accumulator $\tilde o$ by before adding the block?
- [x] $e^{m-m'}$, at most 1, the factor that also rescales $\ell$
- [ ] $e^{m'-m}$, as line 10 of FlashAttention-2's Algorithm 1 prints it
- [ ] $1/\ell'$, to keep the output normalised
> The terms already summed carry $e^{-m}$ and need $e^{-m'}$. Dividing by $\ell$ happens once, after the last block.

? Besides its output, what does the forward kernel save for the backward pass?
- [ ] The probabilities of every tile it computed
- [ ] The running maximum and the running sum of every query
- [x] One fp32 log-sum-exp, $L=m+\ln\ell$, per query
> The backward pass recomputes each tile of probabilities as $e^{S-L}$: 4 bytes per query instead of $T$ probabilities.

? Why does FlashAttention-2 put the loop over queries outside and the loop over keys inside?
- [ ] It reads each tile of $K$ and $V$ only once
- [x] Each program owns its rows of the output and their statistics, so programs never communicate, and a long sequence gives many programs
- [ ] It needs fewer FLOPs than the other order
> Each tile of $K$ and $V$ is read by every block of queries that visits it, re-reads that the L2 cache can absorb.
```
