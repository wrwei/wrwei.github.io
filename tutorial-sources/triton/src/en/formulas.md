---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## The programming model {#part1}

| Quantity | Formula | Conditions |
|---|---|---|
| Programs in a 1-D launch | $\lceil n/\text{BLOCK}\rceil$, `triton.cdiv(n, BLOCK)` | one block of BLOCK elements per program; 97 for $n=98{,}432$, BLOCK 1,024 |
| Lanes switched off by the mask | $\lceil n/\text{BLOCK}\rceil\,\text{BLOCK}-n$ | all in the last program; 896 for $n=98{,}432$, BLOCK 1,024 |
| Bytes of an elementwise kernel | $(\text{inputs}+\text{outputs})\times n\times\text{element size}$ | each tensor read or written once; the add moves $12n$ bytes in fp32 |
| Bytes of SwiGLU's activation | fused $3n$; `F.silu(a) * b` $5n$; `a * torch.sigmoid(a) * b` $8n$ elements | eager PyTorch runs one kernel per operation, each through memory |
| Roofline time of a memory-bound kernel | $t\ge\text{bytes}/\text{bandwidth}$ | a lower bound; 3.35 TB/s on an H100, whose ridge is 295 FLOP per byte |
| Rounding error | $\lvert\mathrm{fl}(v)-v\rvert\le2^{-11}\lvert v\rvert$ in fp16, $2^{-24}\lvert v\rvert$ in fp32 | round to nearest, normal numbers; $2^{-11}\approx4.88\times10^{-4}$ |
| Stable softmax | $y_j=e^{x_j-m}/\sum_k e^{x_k-m}$, $m=\max_k x_k$ | Same values as without $m$; no exponent exceeds 0, so nothing overflows |
| Online softmax, one block $B$ | $m'=\max(m,\max_B x)$, $d'=d\,e^{m-m'}+\sum_B e^{x-m'}$ | Start at $m=-\infty$, $d=0$; after the last block $d=\sum_j e^{x_j-m}$ |
| Merging two partial pairs | $m=\max(m_1,m_2)$, $d=d_1e^{m_1-m}+d_2e^{m_2-m}$ | Associative and commutative; log-sum-exp $=m+\ln d$ |
| Softmax traffic, $R\times C$ | eager $8RC+4R$, looped $3RC$, fused $2RC$ elements | Eager: five operators, every operand to and from memory |
| RMSNorm forward traffic | eager $7RC+6R+C$; fused $2RC+C$ elements plus 4 bytes per row | Eager: six operators, as `F.rms_norm` runs on PyTorch 2.16's CPU build and Hugging Face's `LlamaRMSNorm` anywhere; on a GPU `F.rms_norm` is one fused kernel |
| Shuffles per reduction | $\log_2 32+\log_2 w$ | NVIDIA, $w$ warps, the row in one block; 4 bytes of shared memory per warp when $w>1$ |
| Elements per thread | BLOCK/(32 · `num_warps`) | a one-dimensional block spread over a program's threads (64 per warp on MI300) |
| Vector width of a load or store | min(elements per thread in a run, 16 bytes / element size, alignment, mask constancy) | Triton's coalescing pass and load lowering; a mask `offs < n` has constancy 16 only if `n` is a multiple of 16 |
| Registers allocated to a warp | $256\lceil r/8\rceil$ | $r$ registers per thread; NVIDIA's `cuda_occupancy.h`, compute capability 7 to 12 |
| Programs per SM from registers | $\lfloor 4\lfloor 64/\lceil r/8\rceil\rfloor/w\rfloor$ | 65,536 registers in 4 sub-partitions; none if $256\lceil r/8\rceil\,w>65{,}536$ |
| Programs per SM from shared memory | $\lfloor S_{\rm SM}/(128\lceil(s+1{,}024)/128\rceil)\rfloor$ | from Ampere on; $S_{\rm SM}$ 164 KB on A100, 228 KB on H100; $s\le$ 166,912 or 232,448 bytes |
| Occupancy | $P\,w/64$, $P=\min(P_{\rm reg},P_{\rm smem},\lfloor64/w\rfloor,32)$ | A100 and H100: 64 warps and 32 blocks per SM |
| Programs of a tiled matmul | $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil$, each taking $\lceil K/\text{BK}\rceil$ steps along $K$ | one BM × BN tile of $C$ per program; padded tiles do full work (a 4,100³ product with 128 × 128 × 64 tiles: 7.1% padding) |
| Arithmetic intensity of a tile | $2\,\text{BM}\,\text{BN}/((\text{BM}+\text{BN})\,e)$ FLOP per byte | loads from global memory, $e$ bytes per element; BK cancels; 64 for 128 × 128 in fp16, below the H100's 295 |
| Tile loads with no L2 reuse | $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil\lceil K/\text{BK}\rceil\,(\text{BM}+\text{BN})\,\text{BK}\,e$ bytes | every program reads its own tiles from HBM; the product's FLOPs divided by this is the tile's intensity |
| Distinct tiles for programs covering $r$ rows and $c$ columns of tiles of $C$ | $(r+c)\lceil K/\text{BK}\rceil$ | $P$ programs in a row: $(1+P)$ per step; in a square block: $2\sqrt P$ (tutorial 03: 90 against 54) |
| Shared memory of the pointer matmul | $(S-1)(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$ on sm_80; $S(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$ on sm_90 (and sm_100, plus 16 bytes) | Triton 3.9.0, `num_stages` $S\ge2$, launch hints present; limits 166,912 bytes (A100) and 232,448 (H100, B200) per program |
| Accumulator registers | $\text{BM}\,\text{BN}/(32\,w)$ per thread | fp32 accumulator, $w$ warps; at 256 or more the sm_80 and sm_90 builds spill; sm_100 keeps it in tensor memory |

## Kernels for training {#part2}

| Quantity | Formula | Conditions |
|---|---|---|
| RMSNorm backward, input | $dx=r\,(g-\hat x\,\overline{g\odot\hat x})$, $g=dy\odot w$, $\hat x=x\,r$ | Per row of $C$, the bar a mean over the row; $r=(\overline{x^2}+\epsilon)^{-1/2}$ saved by the forward pass; $x\cdot dx=\epsilon r^2\sum_jg_j\hat x_j$ |
| RMSNorm backward, gain | $dw=\sum_{\text{rows}}dy\odot\hat x$ | A sum across programs: atomics, or partial sums and a second pass |
| SwiGLU backward | $db=d_{\rm out}\odot\mathrm{silu}(a)$, $da=d_{\rm out}\odot b\odot\sigma(a)\big(1+a(1-\sigma(a))\big)$ | Elementwise; $\sigma(a)$ recomputed, so only $a$ and $b$ are saved |
| Central difference | $\big(f(x+h)-f(x-h)\big)/2h$; passes if $\lvert a-n\rvert\le10^{-5}+10^{-3}\lvert n\rvert$ | gradcheck's defaults, $h=10^{-6}$; float64 inputs, since in float32 the step alone can be 11.9% off |
| Rounding error of a sum | $\lvert\hat s-s\rvert\le\gamma_{n-1}\sum_i\lvert p_i\rvert$, $\gamma_m=mu/(1-mu)$ | Any order of $n$ terms; $u=2^{-24}$ in float32; two orders differ by at most twice this, $1.56\times10^{-5}$ for 132 terms |
| Atomic additions per address | rows ÷ rows per program | One program per row: every row's; one program per H100 SM: 132 for 65,536 rows |
| Eager loss memory, per token | $10V$ bytes after the forward pass, $22V$ at the peak | Pretraining in Practice's `lm_loss` with the z-loss on bf16 logits: logits $2V$, fp32 copy $4V$, log-probabilities $4V$, then three fp32 temporaries of the log-sum-exp's backward pass $12V$; $6V$ and $14V$ without the z-loss |
| Cross-entropy and z-loss gradient | $\partial L/\partial x_{tj}=\bigl(p_{tj}(1+2\lambda\ell_t)-[j=y_t]\bigr)/n$ | $\ell_t$ the row's log-sum-exp, $p_{tj}=e^{x_{tj}-\ell_t}$, $n$ the tokens not ignored; sums to $2\lambda\ell_t/n$ over a row |
| Fused cross-entropy traffic | $3NV\times\text{element size}+16N$ bytes | the logits read twice and the gradient written over them once; 19.78 GB, 5.90 ms on an H100 for the 124M model's 65,536 tokens in bf16 |
| Liger's chunk of tokens | $c=\min\bigl(2^{\lceil\log_2\lceil N/\lceil V/H\rceil\rceil\rceil},N\bigr)$ | a chunk's $c\times V$ logits about as large as the $N\times H$ hidden states; 1,024 for the 124M micro-batch, 256 for Llama 3 8B at 8,192 tokens |
| Fused linear cross-entropy memory | $cV$ logits, plus $dx$ ($NH$) and $dW$ ($VH$) from the forward pass on | measured exactly as $cV+NH+VH+cH$ values plus 8 bytes per token; 0.358 GB against 72.5 GB eager for the 124M micro-batch |
| Recomputing the logits | $+2HV$ FLOPs per token, a third more in the output layer | only when the gradient cannot be fixed in the forward pass (`reduction="none"`); 9.0% of the 124M model's step, 2.3% of Llama 3 8B's |
| Online attention, one key block $B$ | $m'=\max(m,\max_B s)$, $\ell'=\ell\,e^{m-m'}+\sum_B e^{s-m'}$, $\tilde o'=\tilde o\,e^{m-m'}+\sum_B e^{s-m'}v$ | Start at $m=-\infty$, $\ell=0$, $\tilde o=0$; after the last block $o=\tilde o/\ell$ and $L=m+\ln\ell$. The factor multiplies: FlashAttention-2's Algorithm 1, line 10, prints its inverse by mistake |
| Key blocks a causal program visits | $\lceil\min((m+1)\,\text{BM},T)/\text{BN}\rceil$ for query block $m$ | The loop stops at the block of its last query; with BN dividing BM and BM dividing $T$, the visited tiles hold $T(T+\text{BM})/2$ scores |
| Attention forward FLOPs per head | naive $4T^2D$; kernel, causal, $2DT(T+\text{BM})$; allowed pairs $2DT(T+1)$ | Two products of $2D$ FLOPs per query–key pair; FlashAttention-2 and -3 report $4T^2D$, halved under a causal mask |
| Attention forward bytes per head | naive $(4TD+4T^2)\,e$; fused at least $4TDe+4T$; with every tile's $K$ and $V$ from memory about $T^2De/\text{BM}$ more | $e$ bytes per element, 4-byte log-sum-exp per query, causal mask; the last term is FlashAttention-1's $\Theta(N^2d^2M^{-1})$ with BM of order $M/d$ |
| Arithmetic intensity, causal, bf16 | each tensor once about $T/4$; every tile's $K$ and $V$ about BM FLOP per byte | H100 ridge 295: compute-bound from $T=1{,}190$ at $d_h=64$, and only if the L2 absorbs the re-reads |
| Grouped-query attention index | key-value head $h$ // $g$ of query head $h$, $g=H/H_{kv}$; its rows start at element $(bH_{kv}+h$ // $g)\,TD$ | Same mapping as `scaled_dot_product_attention` with `enable_gqa=True`, which repeats key-value heads with `repeat_interleave` |
| Attention's gradients | $dV=P^\top dO$, $dP=dO\,V^\top$, $dS=P\circ(dP-D)$, $dQ=\tau\,dS\,K$, $dK=\tau\,dS^\top Q$ | One head; $S=\tau QK^\top$, $\tau=1/\sqrt{d_h}$; $P$ rebuilt tile by tile as $e^{S-L}$ from the saved log-sum-exp $L$ |
| The softmax term | $D_i=\sum_j P_{ij}\,dP_{ij}=dO_i\cdot o_i$ | One dot product of $d_h$ numbers per query, computed before the main loops (FlashAttention-1, Appendix B); rows of $dS$ sum to zero |
| Backward FLOPs | 5 products per tile pair, $2.5\times$ the forward's; 7 with a second pass for $dQ$, $3.5\times$ | Each product $2d_h$ FLOPs per allowed query–key pair; FlashAttention-2 counts 2.5 for its benchmarks |
| Backward compulsory bytes, three kernels | $(7H+6H_{kv})\,TDe+20HT$ per sequence | Preprocess, dK/dV and dQ kernels each read their inputs once; $L$ and $D$ in fp32; the forward pass moves $(2H+2H_{kv})\,TDe+4HT$ |
| Key blocks a block-skipping kernel visits | query block $m$: $\lceil hi/B_N\rceil-\lfloor lo/B_N\rfloor$, with $lo=\max(\min_i\mathrm{start}_i,\,mB_M-W+1)$ and $hi=\min(\max_i\mathrm{end}_i,\,(m+1)B_M)$ | Causal; min and max over the block's queries, documents as runs of tokens; without documents the min and max terms drop, without a window $W$ the second; with a window and square blocks at most $W/B_N+1$ key blocks per query block |
| Atomic additions per entry of $dQ$ | (tile pairs per head) $\times B_M/T$; causal with $B_M=B_N=B$: $(T/B+1)/2$ | One fp32 addition per key block that sees the row, in an order that changes from run to run on a GPU |

## Kernels in production {#part3}

| Quantity | Formula | Conditions |
|---|---|---|
| `do_bench`'s runs | $n_\text{w}=\max(1,\lfloor25/\hat t\rfloor)$ warm-up, $n_\text{r}=\max(1,\lfloor100/\hat t\rfloor)$ timed, $\hat t$ in ms | Triton 3.9.0 defaults (`warmup=25`, `rep=100`, in ms); $\hat t$ = flush + one run, estimated from five flushed runs |
| `do_bench`'s L2 flush | $268{,}435{,}456\ \text{bytes}/\beta$ | zeroing a 256 MiB buffer before every timed run, outside the timed events: 131.7 µs on an A100, 80.1 µs on an H100, 34.9 µs on a B200 |
| GPU time of one `do_bench` call (autotuning's cost per configuration and key) | $t+5\hat t+n_\text{w}t+n_\text{r}\hat t$ | kernel time $t$; about 0.10 to 0.14 s on an H100 (0.119 s at 180 µs), plus a compile per configuration |
| Fraction of the roofline | $f=\max(Q/\beta,\ W/\pi)/t$ | $Q$ the compulsory bytes (each tensor once per pass the algorithm needs), $W$ the FLOPs, bandwidth $\beta$, peak $\pi$, measured time $t$; Proton's `util`; about 0.9 is as good as a streaming copy gets, 0.75 to 0.9 for the best attention and matmuls |
| Fits in L2 | fp32 add: $12n\le L_2$; fp16 $N\times N$ matmul: $6N^2\le L_2$ | $L_2$ = 40, 50 and 126.5 MiB on A100, H100 and B200 (the A100's "40 MB" read as MiB): $n\le4{,}369{,}066$ and $N\le2{,}956$ on an H100; on a B200, residency was lost between half and all of $L_2$ (Li and others, 2026) |
| `do_bench`'s quantile | sorted times $a$, point $p=q(n-1)$: $(1-(p-\lfloor p\rfloor))\,a_{\lfloor p\rfloor}+(p-\lfloor p\rfloor)\,a_{\lceil p\rceil}$ | `triton.testing._quantile`, NumPy's default linear method; eight timings with one outlier: median 0.1045, mean 0.123125 |
| Bytes of a contiguous copy | $2RCe$ | Every element of an $R\times C$ tensor read and written once, $e$ bytes each; as much as RMSNorm's forward pass moves, so 0.403 GB instead of 0.202 GB for $65{,}536\times768$ in bf16 |
| Residual addition and norm in one kernel | $(4RC+C)e$ | Reads $h$, $a$ and the gain, writes the sum and $y$; what Inductor's fused code for the PyTorch step needs at least |
| Addition, then a norm behind an operator | $(5RC+C)e+4R$ | The norm reads the sum back and writes 1/rms, $RCe+4R$ more: 0.202 GB per pair for the 124M micro-batch in float32, 4.84 GB over its 24 pairs |
| Graphs compiled for $n$ sizes of one dimension | $\min(n,8)$; $\min(n,2)$; 1 | `dynamic=False`; the default `None`; `dynamic=True`. PyTorch 2.16's `recompile_limit` is 8; past it, calls run eagerly, or raise `FailOnRecompileLimitHit` under `fullgraph=True` |
| FP8 scale and quantised value | $s=\max_i\lvert x_i\rvert/F$, $\hat x_i=s\cdot\mathrm{fp8}(x_i/s)$ | $F=448$ for E4M3, 57,344 for E5M2; the maximum over a tensor, a row, a 1 × 128 tile or a 128 × 128 block |
| Where E4M3 loses precision | below $2^{-6}s=\max\lvert x\rvert/28{,}672$: subnormal; below $2^{-10}s=\max\lvert x\rvert/458{,}752$: zero | in the normal range rounding moves a value by at most $2^{-4}$ of itself, whatever the scale; one scale per tensor on activations like LLaMA2-7B's: 22.8% subnormal, 1.54% zero |
| Product with scales along $K$ | $c_{ij}=\sum_g a_{ig}\,b_{gj}\sum_{k\in g}q_{ik}\,q_{kj}$ | groups $g$ of 128 along $K$ (1 × 128 tiles of $A$, 128 × 128 blocks of $B$); with BK = 128 each step's partial product is scaled before it is added. Scales constant along $K$ multiply the accumulator once, after the loop |
| MX scale of a block (Rouhani and others, 2023, Algorithm 1) | $X=2^{\lfloor\log_2\max_i\lvert V_i\rvert\rfloor-e}$, stored as the E8M0 byte $\lfloor\log_2\max_i\lvert V_i\rvert\rfloor-e+127$ | blocks of 32; $e=8$ for E4M3; elements above 448 after scaling are clamped; 8.25, 6.25 and 4.25 bits per element for MXFP8, MXFP6 and MXFP4 |
| FP8 matmul on the roofline | $2MNK$ FLOPs at 1,979 TFLOP/s (H100) or 4,500 (B200); balance point $1{,}979/3.35=591$ FLOP per byte | dense; FP8 inputs and bf16 output move $MK+KN+2MN$ bytes; a 4,096³ product takes 69.4 µs against 139.0 µs in bf16 on an H100 |
| Step's peak memory, 124M model | $18P+N\,L\,(16d+4d_{kv}+6d_{\rm ff}+4h+8)+\text{loss}$ | $P=123{,}587{,}328$ parameters (weights, gradients, Adam's moments, autocast's bf16 copies); Pretraining in Practice's count for compiled blocks: 96.5, 38.8 and 24.4 GB with the eager, compiled and fused loss at $b=64$ |
| RMSNorm with its residual addition and casts, bytes per token | eager CUDA $28d+12$; compiled $(12d+4)+((2k+14)d+4)$; custom operator $(24d+4)+((2k+30)d+4)$ | fp32 residual stream, bf16 products, $k$ products reading the norm's output; eager's additions and casts are counted separately; an operator that takes the addition and writes bf16 needs $(12d+4)+((2k+18)d+4)$ for $k\ge2$ |
| Roofline of a training step | $\sum_{\text{parts}}\max(\text{bytes}/3.35\,\text{TB/s},\ \text{FLOPs}/989\,\text{TFLOP/s})$ | One H100, no overlap: a floor. For the 124M model's micro-batch, 219.74 ms eager, 85.61 ms compiled, 98.29 ms with the series' kernels as custom operators |
| AdamW's first update of an entry | $\Delta w=-\eta\,g/(\lvert g\rvert+\epsilon)$ | Bias-corrected moments $\hat m=g$, $\hat v=g^2$; $\pm\eta$ whenever $\lvert g\rvert\gg\epsilon$, so tiny gradients that rounding changes move the weights by a share of $\eta$ |
