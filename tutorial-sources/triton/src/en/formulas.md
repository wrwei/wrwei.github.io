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
