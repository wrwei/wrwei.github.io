---
title: "Sharding: ZeRO and FSDP"
part: 2
minutes: 90
needs: Module 5 of this series; [Foundation Models Module 12](../llm/module_12_EN.html)
lead: Shard the training state across data-parallel ranks with FSDP2, measure what each rank holds and sends, and save a sharded checkpoint that resumes on a different number of ranks.
goals:
  - Divide mixed-precision AdamW's 16 bytes per parameter by ZeRO's three stages and measure DDP, ZeRO-1 and FSDP2; on one 8-GPU node the 1B model's training state falls from 17.15 GB to 2.14 GB per GPU, while its estimated 49.4 GB of activations and logits stay
  - Configure FSDP2's `fully_shard`, its prefetching, `reshard_after_forward`, mixed precision and CPU offload, and count what each choice sends: ZeRO-3's 1.5 times DDP's elements, which with the weights gathered in bf16 are as many bytes per micro-batch as an fp32 DDP step
  - Save a sharded checkpoint asynchronously with `torch.distributed.checkpoint` and resume it on a different number of ranks, continuing within float32 rounding of an uninterrupted run
---

Data parallelism (Module 5) gives every rank a whole copy of the training state: the weights, their gradients and the optimiser's moments, 16 bytes per parameter for mixed-precision AdamW ([Foundation Models, Module 12](../llm/module_12_EN.html#memory)). On one 8-GPU node, each GPU training the series' 1B model holds the same 17.15 GB, and Llama 2 7B's 108 GB fits no 80 GB GPU however many GPUs share the work. ZeRO (Rajbhandari and others, 2020) removes the copies: each rank keeps a shard of the state and fetches the rest when it needs it. This lesson does the arithmetic first and then the engineering: PyTorch's FSDP2 (`fully_shard`, in version 2.16), what it gathers and when, its prefetching, mixed-precision and offload policies, and the distributed checkpoint that sharded state needs. The compute block uses up to four CPU processes to measure tensor sizes and estimate traffic from the collectives. GPU overlap and CPU offload are discussed separately.

## ZeRO: the 16 bytes, divided {#zero}

Using the accounting from the [ZeRO paper](https://arxiv.org/abs/1910.02054), adapted here from fp16 to bf16, suppose that under DDP each of the $W$ ranks stores, for every parameter, a bf16 weight (2 bytes), its bf16 gradient (2) and the optimiser's 12 bytes: an fp32 master weight and Adam's two fp32 moments. Only the gradients need every rank's contribution, and DDP can synchronise them once per step. Rajbhandari and others (2020) shard model state in three cumulative stages, usually called ZeRO-1 to ZeRO-3: **ZeRO-1** shards the optimiser state, **ZeRO-2** the gradients too, and **ZeRO-3** the weights as well. [AI Module 8](../ai/module_08_EN.html#s9) derives them. Here they are in bytes per parameter per rank:

| Stage | Also sharded | ZeRO's 2 + 2 + 12 | PyTorch's 4 + 4 + 8 |
|---|---|---|---|
| DDP | nothing | $16$ | $16$ |
| ZeRO-1 | optimiser state | $4+12/W$ | $8+8/W$ |
| ZeRO-2 | gradients | $2+14/W$ | $4+12/W$ |
| ZeRO-3, FSDP | weights | $16/W$ | $16/W$ |

There are two columns because the 16 bytes can be made up two ways. ZeRO's count keeps bf16 weights and gradients beside an fp32 master. PyTorch's autocast, used by the project's trainer (Module 3), and FSDP2 in our configuration keep the fp32 weights as the only lasting copy, with fp32 gradients, and cast to bf16 as they compute: 4 + 4 + 8. Fully sharded, both come to $16/W$. The partial stages differ because what they leave whole differs: in PyTorch's count ZeRO-1 keeps 8 bytes per parameter on every rank, not 4.

The communication follows from what each rank owns. Model DDP's all-reduce as a reduce-scatter followed by an all-gather, each pass counting the full gradient of $N$ elements. A ring sends $(W-1)/W$ of them from each rank per pass ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#collectives)). In the ideal schedule for stages 1 and 2 a rank needs the summed gradient only for its own shard, so the gradients are reduce-scattered; it updates its shard of the weights, and an all-gather gives every rank the new weights: $2N$ elements, as for DDP. In stage 3 no rank keeps the whole weights, so each layer's weights are all-gathered before its forward pass and again before its backward pass, and dropped after each use, and the gradients are reduce-scattered as before: $3N$, 1.5 times DDP. This schedule trades extra traffic for a $1/W$ share of persistent state.

::: example ZeRO's own numbers
For a model of 7.5 billion parameters on 64 GPUs, the paper's example, data parallelism needs $16\times7.5=120$ GB of model state per GPU. ZeRO-1 needs $(4+12/64)\times7.5=31.4$ GB, ZeRO-2 $(2+14/64)\times7.5=16.6$ GB, and ZeRO-3 $120/64=1.88$ GB. On four GPUs the three stages give 52.5, 41.3 and 30 GB. On 64 V100s with 32 GB each, the state alone would fit for models of 7.5, 14 and 128 billion parameters with the three stages: the 14-billion-parameter model needs 31.1 GB in ZeRO-2, and the 128-billion-parameter model exactly 32 GB in ZeRO-3, leaving no room for activations or temporary buffers in that budget. In elements per step, stages 1 and 2 move $N+N=2N$ and stage 3 moves $N+N+N=3N$, 1.5 times as much.
```check
psi_ = Rational(75, 10)
same(16*psi_, 120)
rounds((4 + Rational(12, 64))*psi_, "31.4")
rounds((2 + Rational(14, 64))*psi_, "16.6")
rounds(16*psi_/64, "1.88")
same((4 + Rational(12, 4))*psi_, Rational(525, 10))
rounds((2 + Rational(14, 4))*psi_, "41.3")
same(16*psi_/4, 30)
rounds((2 + Rational(14, 64))*14, "31.1")
holds((2 + Rational(14, 64))*14 < 32)
same(Rational(16*128, 64), 32)
same(Rational(3, 1)/2, Rational(3, 2))
```
:::

PyTorch implements stage 1 for DDP as [`torch.distributed.optim.ZeroRedundancyOptimizer`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/optim/zero_redundancy_optimizer.py), which wraps a compatible optimiser: each rank updates only the parameters assigned to it, then broadcasts them to the others. Ordinary DDP still all-reduces the full gradients first, so these broadcasts add traffic beyond the ideal stage-1 schedule. llm.c's PyTorch script for GPT-2 offers it as `--zero_stage 1`. Its documentation states the catch: a sorted-greedy algorithm packs whole parameters onto ranks, and no parameter is divided. A model whose largest tensor dominates balances badly, and in the compute block rank 0 holds 3.5 times its share of the moments. Stage 3 is FSDP. FSDP2 has no separate stage 2 (FSDP1 had `ShardingStrategy.SHARD_GRAD_OP`), but FSDP2 with `reshard_after_forward=False` keeps each layer's weights gathered from its forward pass to its backward pass, a trade-off similar to ZeRO-2. These parameters are sharded again after backward.

Sharding divides the state, not the activations. Each rank still runs a whole micro-batch of $b$ sequences through the whole model, and the tensors it saves for the backward pass grow with $b$ and $T$ as they did under DDP. For the 1B plan of Module 9 they are most of the memory. Activation checkpointing (Module 3) shrinks them, and tensor and context parallelism (Module 7) split them.

::: example The 1B model on one node
The series' 1B model has $N=1{,}071{,}998{,}976$ parameters. On $W=8$ GPUs its state takes $16N=17.15$ GB per GPU under DDP; in ZeRO's count, 5.90 GB under ZeRO-1, 4.02 GB under ZeRO-2 and 2.14 GB under ZeRO-3. In PyTorch's count ZeRO-1 keeps $8+8/8=9$ bytes per parameter, 9.65 GB, and ZeRO-2 keeps $4+12/8=5.5$, the 5.90 GB of ZeRO's stage 1. The activations and logits of Module 9's micro-batch of 16 sequences of 2,048 tokens take 49.4 GB by its estimate, whatever the stage, so a GPU needs 66.6 GB under DDP and 51.6 GB under FSDP: sharding saves 15.0 GB, and the activations are 96% of what remains. The largest single tensor is the tied embedding, $50{,}304\times2{,}048=103{,}022{,}592$ parameters, whose two moments take 824 MB. Under `ZeroRedundancyOptimizer` on 8 ranks that is 77% of a rank's fair share of the moments, $8N/8$ bytes; on 64 ranks the share falls to 134 MB, and the rank holding the embedding carries 6.2 times it. For the series' 124M model on 8 ranks the embedding, $50{,}304\times768$, has 309 MB of moments, 2.5 times a share.
```check
N1_ = 1071998976
rounds(16*N1_/Float(10**9), "17.15")
rounds((4 + Rational(12, 8))*N1_/Float(10**9), "5.90")
rounds((2 + Rational(14, 8))*N1_/Float(10**9), "4.02")
rounds(Rational(16, 8)*N1_/Float(10**9), "2.14")
same(8 + Rational(8, 8), 9)
rounds(9*N1_/Float(10**9), "9.65")
same(4 + Rational(12, 8), Rational(11, 2))
act1_ = 16*2048*(22*(12*2048 + 4*256 + 6*5632) + 4*50304)
rounds(Rational(act1_, 10**9), "49.4")
rounds((16*N1_ + act1_)/Float(10**9), "66.6")
rounds((2*N1_ + act1_)/Float(10**9), "51.6")
rounds(14*N1_/Float(10**9), "15.0")
rounds(Rational(act1_, 2*N1_ + act1_)*100, "96")
emb_ = 50304*2048
same(emb_, 103022592)
rounds(8*emb_/Float(10**6), "824")
rounds(Rational(8*emb_, N1_)*100, "77")
rounds(Rational(8*N1_, 64)/10**6, "134")
rounds(Rational(8*emb_, Rational(8*N1_, 64)), "6.2")
rounds(8*50304*768/Float(10**6), "309")
rounds(Rational(8*50304*768, Rational(8*123587328, 8)), "2.5")
```
:::

## FSDP2: `fully_shard` {#fsdp}

FSDP2 is PyTorch's second implementation of fully sharded data parallelism, `torch.distributed.fsdp.fully_shard`. The first, `FullyShardedDataParallel` (Zhao and others, 2023), flattened each wrapped module's parameters into one `FlatParameter`. FSDP2 represents each parameter as a **DTensor**, a tensor that knows its global shape and holds this rank's piece of it, so the optimiser, gradient clipping and checkpoints still see ordinary named parameters. TorchTitan, PyTorch's own trainer for pretraining large language models, uses it by default; its authors report 7% less memory than FSDP1 for Llama 2 7B ([Liang and others, 2024](https://arxiv.org/abs/2410.06511)). Applying it takes a mesh of ranks and a loop:

```python norun
from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.fsdp import fully_shard

mesh = init_device_mesh("cuda", (8,))        # the data-parallel ranks; ("cpu", (4,)) over gloo on a laptop
torch.manual_seed(0)
model = GPT(cfg)                             # every rank builds the same model: FSDP2 does not broadcast
for block in model.blocks:
    fully_shard(block, mesh=mesh)            # one group per block, gathered in one collective
fully_shard(model, mesh=mesh)                # the root: the rest (tied embedding and head, final norm)
opt = make_optimizer(model, tc)              # built after sharding, so Adam's moments are sharded too
```

Each call makes one **FSDP group** of the parameters in `module.parameters()` that no earlier call took, which is why the calls run from the blocks up to the **root**, the outermost module. Each parameter is split into $W$ pieces along its first dimension, as `torch.chunk` splits it, so the last ranks may hold fewer rows or none: the tiny model's 8,192-row embedding gives each of four ranks 2,048. FSDP2 changes the module's class instead of wrapping it, so parameter names stay as they were, and `make_optimizer`'s groups and the core's `clip_gradients` work unchanged.

Hooks then do the work, group by group. Before a group's forward pass, a hook all-gathers its parameters into whole tensors; after it, another hook frees them again if the group's `reshard_after_forward` is true. Before the group's backward pass they are gathered again, if they were freed, and once its gradients are computed these are reduce-scattered, each rank keeping the averaged gradients for its own rows by default, and the gathered weights are freed. That is ZeRO-3's $3N$, block by block. The default, `reshard_after_forward=None`, means true for every group except the root. The root's parameters, here the embedding that is also the output layer, are the first the backward pass needs, so FSDP2 keeps them gathered. TorchTitan's paper keeps the last block gathered as well, for the same reason (`reshard_after_forward=i < L - 1` in its code listing). Setting it false for every block keeps every block's weights gathered from forward to backward: one fewer gather per block per micro-batch, at the cost of a whole unsharded copy of the weights during the step, which is ZeRO-2's trade.

FSDP2 runs its all-gathers on a stream of their own, so on a GPU the next group's gather can proceed while the current group computes: **prefetching**, implicit in the forward pass. In the backward pass, as each group's backward begins, FSDP2 prefetches the group that ran before it in the forward pass. FSDP1 called this `BACKWARD_PRE` and also offered a later option, which TorchTitan's notes say could prefetch the wrong group in nested modules; FSDP2 keeps only this one. `set_modules_to_forward_prefetch` and `set_modules_to_backward_prefetch` name the groups to prefetch explicitly, and a list of two or more may overlap more at the price of more memory. In the compute block the order of the collectives shows it: the first block's backward gather is issued before the second block's gradients are reduce-scattered. The 1B plan budgets for 2.14 GB of shards, the root's gathered weights (206 MB in bf16) from its forward pass to its backward pass, and each block's 88.1 MB while it is gathered and used, excluding communication buffers.

Setting `param_dtype=torch.bfloat16` in [`MixedPrecisionPolicy`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/fsdp/_fully_shard/_fsdp_api.py) makes FSDP2 cast each parameter to bf16 as it gathers it. This halves the all-gather payload. Many operations and saved activations now use bf16, as assumed in Module 9. Operators can still upcast internally or save fp32 intermediates. Autocast chooses precision per operator. The sharded fp32 parameters stay the master copy for the optimiser, so no extra memory is spent on one. A second field, `reduce_dtype`, sets the dtype of the gradient reduce-scatter. Left at `None`, it follows the parameter's dtype: since PyTorch 2.15 that means fp32 gradients for fp32 parameters, whatever `param_dtype` says. Before 2.15 they were reduced in `param_dtype`, bf16. `reduce_dtype=torch.bfloat16` restores the old behaviour and halves the reduce-scatter, at the price of summing $W$ gradients with bf16's 7 bits of fraction. TorchTitan's default is bf16 parameters and fp32 reduction (Liang and others, 2024), and the compute block measures both.

One trap lies in this project's code. The policy also casts every floating-point input of a group's forward pass to `param_dtype` (`cast_forward_inputs=True`), and the core passes its RoPE tables to every block as inputs. Under bf16 parameters the tables therefore arrive rounded to bf16, each value off by up to 0.002; the compute block shows them arriving so. The scale script at the end of the lesson computes the rotation in fp32 and casts the result back, as Meta's Llama code does, and turns the input cast off for the blocks, whose other input is already bf16.

`CPUOffloadPolicy()` keeps the sharded parameters, gradients and optimiser state in host memory (pinned, by default). Before each all-gather a shard is copied to the GPU, gradients are copied back during the backward pass, and the optimiser step runs on the CPU. It trades the $16/W$ bytes of GPU memory for host–device transfers that scale with the number of gathers and gradient synchronisations and an optimiser step at CPU speed. A related approach, [ZeRO-Offload](https://arxiv.org/abs/2101.06840) (Ren and others, 2021), trained models of over 13 billion parameters on a single GPU. It helps when the state is what does not fit; in the 1B plan the state is 2.14 GB of 51.6.

Under gradient accumulation FSDP2 reduce-scatters after every micro-batch by default, so a step of $m$ micro-batches sends $m$ times as much, the trap [AI Module 8](../ai/module_08_EN.html#s9) warns of. Turning the gradient sync off for all but the last backward pass keeps the gradients unsharded, accumulating in fp32 in this configuration, and reduce-scatters them once; the unsharded gradients can occupy another 4 bytes per parameter while resident. Exercise 6.2 prices the choices for the 1B plan.

```python norun
for i in range(tc.accum):                    # m micro-batches of b sequences per optimiser step
    model.set_requires_gradient_sync(i == tc.accum - 1)   # reduce-scatter after the last one only
    x, y = loader.next_batch()
    (lm_loss(model(x), y)[0] / tc.accum).backward()
```

On two or more nodes the mesh can have two dimensions, `init_device_mesh("cuda", (nodes, 8))`. `fully_shard` then shards over the second dimension and replicates over the first: **hybrid sharding** (HSDP), whose frequent gathers stay on NVLink inside each node while only the gradient shards cross nodes. Module 7 combines FSDP with tensor parallelism.

In bytes, mixed precision changes ZeRO's count. For a ring with two gathers and one reduce-scatter per group, with $p$ bytes per gathered weight and $g$ per reduced gradient, each rank sends per micro-batch
$$
S_{\rm FSDP}=\tfrac{W-1}{W}\,(2p+g)\,N,
$$
against $S_{\rm DDP}=2\tfrac{W-1}{W}\,gN$ per step with a single synchronisation. With $p=2$ and $g=4$, FSDP2's default under bf16 parameters, $2p+g=8=2g$: a micro-batch of FSDP costs what a step of fp32 DDP costs.

::: example What FSDP2 moves for the 1B plan
On 8 GPUs each rank sends, per micro-batch, $2\times\tfrac78\times2N$ bytes of bf16 weights for the two gathers and $\tfrac78\times4N$ bytes of fp32 gradients, $7N$ in all, 7.50 GB: as much as DDP's fp32 all-reduce, $2\times\tfrac78\times4N$, sends per step. Module 9's plan takes $m=4$ micro-batches per step, so FSDP sends 30.0 GB per step, four times DDP's 7.50 GB; FSDP2's default, which keeps the root gathered, sends 29.3 GB (Exercise 6.3). At an effective 450 GB/s on NVLink, 30.0 GB takes 66.7 ms against a step of 2.50 s at 40% MFU, 2.7% of it. Prefetching can hide some of this cost. In elements, every group gathered twice is ZeRO's $3N$ per micro-batch.
```check
same(2*Rational(7, 8)*2 + Rational(7, 8)*4, 7)
same(2*Rational(7, 8)*4, 7)
rounds(7*N1_/Float(10**9), "7.50")
rounds(28*N1_/Float(10**9), "30.0")
rounds((28*N1_ - 7*(emb_ + 2048))/Float(10**9), "29.3")
rounds(28*N1_/Float(450*10**9)*1000, "66.7")
f1_ = 6*(22*(2*2048**2 + 2*2048*256 + 3*2048*5632) + 50304*2048) + 12*22*2048*2048
step1_ = 2**20*f1_/(8*Rational(4, 10)*989*10**12)
rounds(step1_, "2.50")
rounds(28*N1_/Rational(450*10**9)/step1_*100, "2.7")
same(2*2 + 4, 2*4)
blk1_ = 2*2048**2 + 2*2048*256 + 3*2048*5632 + 2*2048
rounds(2*blk1_/Float(10**6), "88.1")
rounds(2*(emb_ + 2048)/Float(10**6), "206")
```
:::

::: widget name=layout
Choose the model "About 1B", 8 GPUs, DP 8 and TP, PP and CP 1, mixed precision "fp32 with bf16 autocast: 4 + 4 + 8" (what FSDP2 holds under bf16 parameters), a micro-batch of 16, 4 micro-batches per step and a sequence length of 2,048. Unsharded (DDP), each GPU needs 66.6 GB and sends 7.50 GB per step; sharded (FSDP), 51.6 GB and 30.0 GB. Set the micro-batches per step to 1: FSDP sends 7.50 GB, as DDP does. Then choose the 7B model, whose sequence length becomes 4,096, with a micro-batch of 1: it needs 126 GB a GPU unsharded and 31.2 GB sharded.
:::

## Distributed checkpoints {#dcp}

Under FSDP2, `model.state_dict()` returns each parameter's DTensor shard. Calling Module 2's `torch.save` on every rank with distinct paths would write one file per rank, each meaningful only to a run sharded the same way, and gathering everything onto one rank for a single file would hold a whole copy, 12.86 GB for the 1B model, in one place and serialise the write. `torch.distributed.checkpoint` (**DCP**) writes in parallel and reshards on load. With the default filesystem writer here, each rank writes its own shards to its own file (`__0_0.distcp`, `__1_0.distcp`, ...), and rank 0 writes `.metadata`: every tensor's global shape and, for every saved piece, its offsets in that tensor. When loading, each rank works out which slices of which tensors its current shards cover and requests those slices. The reader may have to read larger chunks to extract them. So the ranks that load need not be as many as those that saved, nor shard the same way (Liang and others, 2024): **resharding** is built in for compatible keys and global tensor shapes.

The compute block's `save_sharded` and `load_sharded` are the whole interface. [`get_state_dict(model, opt)`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/checkpoint/state_dict.py) returns the model's and the optimiser's state dicts using canonical parameter names. Sharded tensors stay local as DTensors, alongside ordinary values such as counters. On an optimiser that has not stepped yet it first runs one step with zero gradients at learning rate 0, so that the moments exist to be loaded into. `dcp.load` fills the given dicts in place and `set_state_dict` puts them into the model and the optimiser. Values that are not tensors, such as the step and the loader's generator state, are pickled. Every rank must pass the same keys. Load only trusted checkpoints.

With the defaults here, [`dcp.async_save`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/checkpoint/state_dict_saver.py) first stages a snapshot in CPU memory, then returns a future while a background thread writes it. Training still pauses for staging. A separate process (`AsyncCheckpointerType.PROCESS`) is another option. The process group for asynchronous saving needs a CPU backend. The script initialises training with `init_process_group("cpu:gloo,cuda:nccl")` and gives the writer its own group, `dist.new_group(backend="gloo")`, so its collectives cannot get mixed up with training's. Wait on the future before starting the next save to catch errors and bound staging memory. Keep the last complete checkpoint until the new one succeeds. TorchTitan reports a 5- to 15-fold reduction in checkpointing overhead for Llama 3.1 8B (Liang and others, 2024).

Three details catch people out. With tied embeddings the model's state dict lists the shared matrix under both of its names, and DCP writes it twice; in the compute block that is 2,097,152 of the 9,572,176 bytes of tensors. DCP's documentation guarantees no compatibility of saved checkpoints across PyTorch versions, so the version is pinned for a run, as this series pins 2.16. And a tool that expects one file can have one: `torch.distributed.checkpoint.format_utils.dcp_to_torch_save(directory, path)` converts a checkpoint on a single process (Module 11 exports the weights as safetensors).

::: example The 1B model's checkpoint
A resumable checkpoint holds the fp32 weights and Adam's two moments, $12N=12.86$ GB for the 1B model, 1.61 GB written by each of 8 GPUs in parallel. The tied matrix written a second time adds $4\times103{,}022{,}592$ bytes, 412 MB or 3.2%. Counting unique weights only and writing synchronously at Module 9's assumed 2 GB/s, the checkpoint pauses training for 6.43 s. Resumed on 16 GPUs instead of 8, each new rank needs 0.80 GB. Including the duplicate, the corresponding estimates are 13.28 GB, 6.64 s and 0.83 GB per new rank, before metadata and small counters. The embedding's 50,304 rows were saved as 6,288 per rank and are loaded as 3,144 per rank: the new rank 5 needs rows 15,720 to 18,863, the second half of what old rank 2 wrote, rows 12,576 to 18,863.
```check
rounds(12*N1_/Float(10**9), "12.86")
rounds(12*N1_/Float(8*10**9), "1.61")
rounds(4*emb_/Float(10**6), "412")
rounds(Rational(4*emb_, 12*N1_)*100, "3.2")
rounds(12*N1_/Float(2*10**9), "6.43")
rounds(12*N1_/Float(16*10**9), "0.80")
duplicate6_ = 12*N1_ + 4*emb_
rounds(Rational(duplicate6_, 10**9), "13.28")
rounds(Rational(duplicate6_, 2*10**9), "6.64")
rounds(Rational(duplicate6_, 16*10**9), "0.83")
same(Rational(50304, 8), 6288)
same(Rational(50304, 16), 3144)
same(5*3144, 15720)
same(6*3144 - 1, 18863)
same(2*6288, 12576)
same(3*6288 - 1, 18863)
same(18863 - 15720 + 1, Rational(6288, 2))
```
:::

::: compute Sharding on four processes
Train the tiny model (width 64, 2 layers, 622,912 parameters, 84% of them in its tied 8,192 × 64 embedding) on CPU processes. First count, from the tensors, the bytes of weights, gradients and Adam's moments each rank holds after one step: one process, DDP and ZeRO-1 (`ZeroRedundancyOptimizer`) on four, FSDP2 on two and four; and what one block of the 1B model keeps for the backward pass with bf16 weights. Then count what enters FSDP2's all-gathers and reduce-scatters in one micro-batch under five policies, against DDP's all-reduce, and the dtype in which the first block receives the RoPE tables. Train 20 steps with FSDP2 on two and on four processes against one process. Finally train 10 steps on four processes, save asynchronously, train on while the files are written, resume on two processes and finish the 20 steps. The block uses the data, model and training loop from `core.py` with a portable `launch`, without `generate`, `evaluate` and the single-process `save_checkpoint` and `load_checkpoint`. The rest is this lesson's: `shard` (a group per block, then the root), the byte counts, Module 3's `saved_bytes`, a counter for FSDP2's collectives, and `save_sharded` and `load_sharded`.

Here is the adapted core with a launcher for CPU workers.

```python
# Adapted from core.py: data, model, training loop and portable launcher (generate, evaluate and the
# one-process save_checkpoint and load_checkpoint are left out; this lesson saves with torch.distributed.checkpoint).
import atexit
import contextlib
import datetime
import gzip
import json
import math
import os
import shutil
import socket
import tempfile
import time
import traceback
import zlib
from dataclasses import dataclass

os.environ.setdefault("TORCH_CPP_LOG_LEVEL", "ERROR")   # before torch: silences gloo's IPv6 warnings
import numpy as np
import torch
import torch.distributed as dist
import torch.multiprocessing as mp
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Needs tokenizers 0.23: version 1.0 has no trainer."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]


# --------------------------------------------------------------------------------------------- model

@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


# ------------------------------------------------------------------------------------------ training

@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8)


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def train(model, opt, loader, tc, start=0, stop=None, log_every=50, print_log=False):
    """Steps start to stop (default tc.steps) of a run. Returns one statistics dict per step, with the
    seconds since start; the update ratio is measured on logging steps only. Printed lines hold only
    reproducible numbers; timings vary from run to run and machine to machine."""
    history, t0 = [], time.perf_counter()
    for step in range(start, tc.steps if stop is None else stop):
        logging = (step + 1) % log_every == 0
        stats = train_step(model, opt, loader, tc, step, measure=logging)
        stats["seconds"] = time.perf_counter() - t0
        history.append(stats)
        if logging and print_log:
            print(f"step {stats['step']:4d}  loss {stats['loss']:.3f}  grad norm {stats['grad_norm']:.3f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


# ------------------------------------------------------------------------------------ many processes

def to_numpy(x):
    """Tensors (in lists, tuples and dicts) as NumPy arrays, which survive the trip from a child process."""
    if isinstance(x, torch.Tensor):
        return x.detach().numpy().copy()
    if isinstance(x, dict):
        return {k: to_numpy(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return type(x)(to_numpy(v) for v in x)
    return x


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


import sys


def run_rank(rank, world_size, fn, args, reports):
    """Module scope lets spawn look up this function in a fresh interpreter."""
    try:
        torch.set_num_threads(1)
        dist.init_process_group("gloo", rank=rank, world_size=world_size,
                                timeout=datetime.timedelta(seconds=60))
        try:
            result = to_numpy(fn(rank, world_size, *args))
        finally:
            dist.destroy_process_group()
        reports.put((rank, result, None))
    except Exception:
        reports.put((rank, None, traceback.format_exc()))


def launch(fn, world_size, *args, port=None):
    """Run one CPU process per rank on a single host and return results in rank order."""
    os.environ.update(MASTER_ADDR="127.0.0.1", MASTER_PORT=str(port or free_port()),
                      TOKENIZERS_PARALLELISM="false")
    if sys.platform == "darwin":
        os.environ["GLOO_SOCKET_IFNAME"] = "lo0"
    ctx = mp.get_context("fork" if sys.platform.startswith("linux") else "spawn")
    reports = ctx.Queue()
    workers, results = [], [None] * world_size
    try:
        for rank in range(world_size):
            p = ctx.Process(target=run_rank, args=(rank, world_size, fn, args, reports))
            p.start()
            workers.append(p)
        for _ in workers:
            rank, result, error = reports.get(timeout=180)
            if error:
                raise RuntimeError(f"rank {rank} failed:\n{error}")
            results[rank] = result
        for p in workers:
            p.join(timeout=30)
            if p.exitcode != 0:
                raise RuntimeError("worker did not exit cleanly")
        return results
    finally:
        for p in workers:
            if p.is_alive():
                p.terminate()
            p.join()
        reports.close()
```

What each rank holds:

```python
from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.fsdp import MixedPrecisionPolicy, fully_shard
from torch.distributed.optim import ZeroRedundancyOptimizer
from torch.nn.parallel import DistributedDataParallel as DDP

if __name__ == "__main__":
    data = prepare_data()
cfg = GPTConfig(context=64, width=64, layers=2, heads=4, kv_heads=2)   # the tiny model
tc = TrainConfig(steps=20, batch_size=16, warmup=5)                    # 16 sequences of 64 tokens a step


def shard(model, mesh, root_reshard=None, **policy):
    """FSDP2 as TorchTitan applies it: a group for each block, then the root, which takes the rest (the tied
    embedding and the final norm). Bottom-up, in place. The policy (reshard_after_forward, mp_policy) goes to
    the blocks; root_reshard is the root's reshard_after_forward (None: FSDP2's default, False for the root)."""
    for block in model.blocks:
        fully_shard(block, mesh=mesh, **policy)
    policy.pop("reshard_after_forward", None)
    return fully_shard(model, mesh=mesh, reshard_after_forward=root_reshard, **policy)


def local(t):
    """This rank's part of a tensor: a DTensor's local shard, or a plain tensor itself."""
    return t.to_local() if hasattr(t, "to_local") else t


def nbytes(tensors):
    return sum(local(t).numel() * local(t).element_size() for t in tensors)


def held(params, opt):
    """Bytes of weights, gradients and Adam's two moments held by this rank, counted from its tensors
    (Adam's step counters, one number per tensor, are left out)."""
    moments = [v for s in opt.state.values() for k, v in s.items() if k != "step"]
    return nbytes(params), nbytes(p.grad for p in params if p.grad is not None), nbytes(moments)


def zero1_optimizer(model, tc):
    """make_optimizer's groups and settings, each tensor's state kept by one rank only: ZeRO-1."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return ZeroRedundancyOptimizer(groups, optimizer_class=torch.optim.AdamW, lr=tc.lr,
                                   betas=(tc.beta1, tc.beta2), eps=1e-8)


def memory_worker(rank, world, train_file, layouts):
    """One optimiser step under each layout; what this rank then holds."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    out = {}
    for layout in layouts:
        torch.manual_seed(0)
        model = GPT(cfg)
        params = list(model.parameters())
        if layout == "FSDP2":
            model = shard(model, init_device_mesh("cpu", (world,)))
            params = list(model.parameters())   # now DTensors, each holding this rank's rows
            opt = make_optimizer(model, tc)
        else:
            model = DDP(model)
            opt = make_optimizer(model, tc) if layout == "DDP" else zero1_optimizer(model.module, tc)
        x, y = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world).next_batch()
        lm_loss(model(x), y)[0].backward()
        opt.step()                                # creates Adam's moments; the gradients stay, to be counted
        out[layout] = held(params, opt.optim if layout == "ZeRO-1" else opt)
    return out


if __name__ == "__main__":
    torch.manual_seed(0)
    model = GPT(cfg)
    N = model.num_params()
    opt = make_optimizer(model, tc)
    x, y = Loader(data.train, tc.batch_size, cfg.context, seed=1).next_batch()
    lm_loss(model(x), y)[0].backward()
    opt.step()
    rows = [("one process", 1, 0, held(list(model.parameters()), opt))]
    for world, layouts in ((4, ["DDP", "ZeRO-1", "FSDP2"]), (2, ["FSDP2"])):
        out = launch(memory_worker, world, data.train.filename, layouts)
        for layout in layouts:
            same = all(o[layout] == out[0][layout] for o in out)
            rows += [(layout, world, "all" if same else r, out[r][layout]) for r in range(1 if same else world)]
    rows.sort(key=lambda row: (["one process", "DDP", "ZeRO-1", "FSDP2"].index(row[0]), row[1]))
    print(f"the tiny model, {N:,} parameters: bytes held by each rank after one step "
          f"(fp32 weights and gradients, Adam's two fp32 moments)")
    print("layout        ranks  rank   weights  gradients    moments      total  per parameter")
    for layout, world, rank, (w, g, o) in rows:
        print(f"{layout:12s} {world:5d}  {rank!s:>4s} {w:10,d} {g:10,d} {o:10,d} {w + g + o:10,d} {(w + g + o) / N:10.2f}")
    z1 = [sum(b) for layout, _, _, b in rows if layout == "ZeRO-1"]
    print(f"ZeRO's arithmetic for 4 + 4 + 8 bytes: DDP 16, ZeRO-1 8 + 8/4 = 10, FSDP2 16/2 = 8 and 16/4 = 4 bytes per "
          f"parameter; ZeRO-1 measured: {sum(z1) / len(z1) / N:.2f} on average, {max(z1) / N:.2f} on rank 0")


def saved_bytes(run, module, constants=()):
    """Bytes of the tensors autograd keeps from run() for the backward pass, each counted once (Module 3's
    measure); the module's parameters and the given constant tables are left out."""
    skip = {t.data_ptr() for t in (*module.parameters(), *constants)}
    seen, total = set(), [0]

    def pack(t):
        key = (t.data_ptr(), t.numel(), t.dtype)
        if t.data_ptr() not in skip and key not in seen:
            seen.add(key)
            total[0] += t.numel() * t.element_size()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        run()
    return total[0]


if __name__ == "__main__":
    big = GPTConfig(vocab=50304, context=64, width=2048, layers=1, heads=32, kv_heads=4, hidden=5632)   # a 1B block
    torch.manual_seed(0)
    block = Block(big).to(torch.bfloat16)                 # bf16 weights, as FSDP2 gathers them under bf16 parameters
    cos, sin = (t.bfloat16() for t in rope_tables(big))   # bf16 tables, as its input cast delivers them
    x = torch.randn(2, big.context, big.width, dtype=torch.bfloat16, requires_grad=True)
    per_token = saved_bytes(lambda: block(x, cos, sin), block, (cos, sin)) / (2 * big.context)
    estimate = 12 * 2048 + 4 * 256 + 6 * 5632
    print(f"one block of the 1B model with bf16 weights and inputs, as FSDP2's policy gives them: {per_token:,.0f} bytes "
          f"per token kept for the backward pass, {per_token / estimate:.2f} times Module 9's estimate of {estimate:,}")
```
```output
the tiny model, 622,912 parameters: bytes held by each rank after one step (fp32 weights and gradients, Adam's two fp32 moments)
layout        ranks  rank   weights  gradients    moments      total  per parameter
one process      1     0  2,491,648  2,491,648  4,983,296  9,966,592      16.00
DDP              4   all  2,491,648  2,491,648  4,983,296  9,966,592      16.00
ZeRO-1           4     0  2,491,648  2,491,648  4,390,912  9,374,208      15.05
ZeRO-1           4     1  2,491,648  2,491,648    197,632  5,180,928       8.32
ZeRO-1           4     2  2,491,648  2,491,648    197,632  5,180,928       8.32
ZeRO-1           4     3  2,491,648  2,491,648    197,120  5,180,416       8.32
FSDP2            2   all  1,245,824  1,245,824  2,491,648  4,983,296       8.00
FSDP2            4   all    622,912    622,912  1,245,824  2,491,648       4.00
ZeRO's arithmetic for 4 + 4 + 8 bytes: DDP 16, ZeRO-1 8 + 8/4 = 10, FSDP2 16/2 = 8 and 16/4 = 4 bytes per parameter; ZeRO-1 measured: 10.00 on average, 15.05 on rank 0
one block of the 1B model with bf16 weights and inputs, as FSDP2's policy gives them: 99,464 bytes per token kept for the backward pass, 1.67 times Module 9's estimate of 59,392
```

What each rank sends in one micro-batch:

```python
def count_collectives(log):
    """Record what enters FSDP2's two collectives by wrapping the functions it calls in PyTorch 2.16: the
    gathered tensor of each all-gather and the input of each reduce-scatter (kind, elements, bytes each)."""
    gather, scatter = dist.all_gather_single, dist.reduce_scatter_single

    def all_gather_single(output, input, *args, **kwargs):
        log.append(("all-gather", output.numel(), output.element_size()))
        return gather(output, input, *args, **kwargs)

    def reduce_scatter_single(output, input, *args, **kwargs):
        log.append(("reduce-scatter", input.numel(), input.element_size()))
        return scatter(output, input, *args, **kwargs)

    dist.all_gather_single, dist.reduce_scatter_single = all_gather_single, reduce_scatter_single


def ddp_counting_hook(log):
    """A DDP communication hook that records each gradient bucket, then all-reduces it as DDP would."""
    from torch.distributed.algorithms.ddp_comm_hooks.default_hooks import allreduce_hook

    def hook(group, bucket):
        log.append(("all-reduce", bucket.buffer().numel(), bucket.buffer().element_size()))
        return allreduce_hook(group, bucket)
    return hook


POLICIES = {   # FSDP2's choices, as keyword arguments of shard()
    "every group resharded": dict(root_reshard=True),
    "default: root kept": dict(),
    "blocks kept (ZeRO-2)": dict(reshard_after_forward=False),
    "bf16 parameters": dict(mp_policy=MixedPrecisionPolicy(param_dtype=torch.bfloat16)),
    "bf16, bf16 reduction": dict(mp_policy=MixedPrecisionPolicy(param_dtype=torch.bfloat16,
                                                                reduce_dtype=torch.bfloat16)),
}


def comm_worker(rank, world, train_file):
    """One micro-batch's forward and backward passes under DDP and each FSDP2 policy: what entered the
    collectives, how many parameter values stayed unsharded between the two passes, and the dtype in which
    the first block received the RoPE tables (core passes them to every block as inputs)."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    log, rows = [], []
    count_collectives(log)
    x, y = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world).next_batch()
    mesh = init_device_mesh("cpu", (world,))
    for name, policy in {"DDP": None, **POLICIES}.items():
        torch.manual_seed(0)
        model = GPT(cfg)
        seen = []                                 # FSDP2 puts its own hooks first: this one sees their casts
        model.blocks[0].register_forward_pre_hook(lambda module, args: seen.append(str(args[1].dtype)[6:]))
        if policy is None:
            model = DDP(model)
            model.register_comm_hook(None, ddp_counting_hook(log))
        else:
            model = shard(model, mesh, **policy)
        log.clear()
        logits = model(x)
        unsharded = sum(p.numel() for p in model.parameters() if not hasattr(p, "to_local"))
        lm_loss(logits, y)[0].backward()
        rows.append((name, unsharded, list(log), seen[0]))
    return rows


if __name__ == "__main__":
    W = 4
    rows = launch(comm_worker, W, data.train.filename)[0]
    print(f"one micro-batch on {W} ranks: what enters the collectives (bytes), and what each rank sends by ring algorithms")
    print("layout                 unsharded  gathered (dtype)     reduced (dtype)      sent per rank  vs DDP  RoPE tables")
    for name, unsharded, log, rope in rows:
        ag = sum(n * b for kind, n, b in log if kind == "all-gather")
        rs = sum(n * b for kind, n, b in log if kind != "all-gather")   # reduce-scatters, or DDP's all-reduces
        sizes = {kind: b for kind, n, b in log}
        if name == "DDP":
            ddp = sent = 2 * (W - 1) / W * rs                              # an all-reduce: reduce-scatter + all-gather
            gathered = ""
        else:
            sent = (W - 1) / W * (ag + rs)
            gathered = f"{ag:,} ({'bf16' if sizes['all-gather'] == 2 else 'fp32'})"
        reduced = f"{rs:,} ({'bf16' if sizes.get('reduce-scatter', 4) == 2 else 'fp32'})"
        print(f"{name:22s} {unsharded:9,d}  {gathered:20s} {reduced:20s} {sent:12,.0f}  {sent / ddp:6.3f}  {rope}")
    calls = [(kind, n) for kind, n, b in rows[2][2]]
    print("default policy, in order: " + ", ".join(f"{kind} {n:,}" for kind, n in calls))
```
```output
one micro-batch on 4 ranks: what enters the collectives (bytes), and what each rank sends by ring algorithms
layout                 unsharded  gathered (dtype)     reduced (dtype)      sent per rank  vs DDP  RoPE tables
DDP                      622,912                       2,491,648 (fp32)        3,737,472   1.000  float32
every group resharded          0  4,983,296 (fp32)     2,491,648 (fp32)        5,606,208   1.500  float32
default: root kept       524,352  2,885,888 (fp32)     2,491,648 (fp32)        4,033,152   1.079  float32
blocks kept (ZeRO-2)     622,912  2,491,648 (fp32)     2,491,648 (fp32)        3,737,472   1.000  float32
bf16 parameters          524,352  1,442,944 (bf16)     2,491,648 (fp32)        2,950,944   0.790  bfloat16
bf16, bf16 reduction     524,352  1,442,944 (bf16)     1,245,824 (bf16)        2,016,576   0.540  bfloat16
default policy, in order: all-gather 524,352, all-gather 49,280, all-gather 49,280, all-gather 49,280, all-gather 49,280, reduce-scatter 49,280, reduce-scatter 49,280, reduce-scatter 524,352
```

FSDP2 against one process:

```python
def flat(tensors):
    return np.concatenate([np.asarray(t, dtype=np.float64).ravel() for t in tensors])


def fsdp_worker(rank, world, train_file):
    """The 20-step run of one process, with FSDP2 on world ranks: each draws the global batch, keeps its slice."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(0)                          # every rank builds the same model: FSDP2 does not broadcast
    model = shard(GPT(cfg), init_device_mesh("cpu", (world,)))
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    history = train(model, make_optimizer(model, tc), loader, tc)
    return np.array([s["loss"] for s in history]), [p.full_tensor() for p in model.parameters()]


if __name__ == "__main__":
    torch.manual_seed(0)
    reference = GPT(cfg)
    history = train(reference, make_optimizer(reference, tc), Loader(data.train, tc.batch_size, cfg.context, seed=1), tc)
    ref_loss, ref_weights = np.array([s["loss"] for s in history]), flat(p.detach() for p in reference.parameters())
    runs = {world: launch(fsdp_worker, world, data.train.filename) for world in (2, 4)}
    print("training loss at steps 5, 10, 15, 20")
    print(f"  {'one process':16s}" + "  ".join(f"{ref_loss[s - 1]:.2f}" for s in (5, 10, 15, 20)))
    for world, out in runs.items():
        loss, weights = out[0]
        agree = all(np.array_equal(o[0], loss) for o in out)
        print(f"  {f'FSDP2, {world} ranks':16s}" + "  ".join(f"{loss[s - 1]:.2f}" for s in (5, 10, 15, 20))
              + f"   every loss within {np.abs(loss - ref_loss).max():.0e} and every weight within "
              f"{np.abs(flat(weights) - ref_weights).max():.0e} of one process; ranks agree: {agree}")
```
```output
training loss at steps 5, 10, 15, 20
  one process     8.84  8.29  7.93  7.72
  FSDP2, 2 ranks  8.84  8.29  7.93  7.72   every loss within 1e-06 and every weight within 5e-06 of one process; ranks agree: True
  FSDP2, 4 ranks  8.84  8.29  7.93  7.72   every loss within 1e-06 and every weight within 6e-06 of one process; ranks agree: True
```

Saved on four processes, resumed on two:

```python
import torch.distributed.checkpoint as dcp
from torch.distributed.checkpoint.state_dict import get_state_dict, set_state_dict


def save_sharded(path, model, opt, loader, step, group):
    """Start writing a checkpoint: each rank its own shards, rank 0 the metadata. Returns a future at once;
    the state is copied first, so training may go on and change the weights while the files are written."""
    model_state, optim_state = get_state_dict(model, opt)   # DTensors: this rank's shards, no communication
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": step}
    return dcp.async_save(state, checkpoint_id=path, process_group=group)


def load_sharded(path, model, opt, loader):
    """Load a checkpoint saved on any number of ranks into this sharding; return the step to resume at."""
    model_state, optim_state = get_state_dict(model, opt)   # the shapes to fill, in this run's sharding
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": 0}
    dcp.load(state, checkpoint_id=path)                     # each rank reads the slices its shards cover
    set_state_dict(model, opt, model_state_dict=state["model"], optim_state_dict=state["optim"])
    loader.load_state_dict(state["loader"])
    return state["step"]


def first_half(rank, world, train_file, path):
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(0)
    model = shard(GPT(cfg), init_device_mesh("cpu", (world,)))
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    history = train(model, opt, loader, tc, 0, 10)
    at_save = [p.full_tensor() for p in model.parameters()]
    saving = save_sharded(path, model, opt, loader, 10, dist.new_group(backend="gloo"))   # its own group
    train(model, opt, loader, tc, 10, 12)        # two more steps change the weights while the files are written
    saving.result()                               # wait for it before the next save, and before exiting
    return np.array([s["loss"] for s in history]), at_save


def second_half(rank, world, train_file, path):
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(123)                        # different weights, loader seed and ranks: all overwritten
    model = shard(GPT(cfg), init_device_mesh("cpu", (world,)))
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=999, rank=rank, world_size=world)
    start = load_sharded(path, model, opt, loader)
    loaded = [p.full_tensor() for p in model.parameters()]
    history = train(model, opt, loader, tc, start)
    return start, np.array([s["loss"] for s in history]), loaded, [p.full_tensor() for p in model.parameters()]


if __name__ == "__main__":
    work = tempfile.mkdtemp()
    path = os.path.join(work, "step-10")
    saved = launch(first_half, 4, data.train.filename, path)
    resumed = launch(second_half, 2, data.train.filename, path)
    files = {name: os.path.getsize(os.path.join(path, name)) for name in sorted(os.listdir(path))}
    meta = dcp.FileSystemReader(path).read_metadata().state_dict_metadata
    tensor_bytes = sum(math.prod(m.size) * m.properties.dtype.itemsize for m in meta.values() if hasattr(m, "size"))
    shutil.rmtree(work)
    shards = [size for name, size in files.items() if name.endswith(".distcp")]
    print(f"written on 4 ranks: {', '.join(files)}; the {len(shards)} shard files hold "
          + ", ".join(f"{size:,}" for size in shards) + " bytes")
    print(f"tensors in it: {tensor_bytes:,} bytes = 12 x {N:,} (weights, two moments) + 4 x {cfg.vocab * cfg.width:,} "
          f"(the tied matrix, saved again as head.weight) + {tensor_bytes - 12 * N - 4 * cfg.vocab * cfg.width} (step counters)")
    start, loss2, loaded, weights2 = resumed[0]
    print(f"it holds step 10's weights, not those of step 12: "
          f"{all(np.array_equal(a, b) for a, b in zip(saved[0][1], loaded))}; resumed on 2 ranks at step {start}")
    loss = np.concatenate([saved[0][0], loss2])
    loss4, weights4 = runs[4][0]
    print("training loss at steps 5, 10, 15, 20")
    print(f"  {'4 ranks, then 2':16s}" + "  ".join(f"{loss[s - 1]:.2f}" for s in (5, 10, 15, 20)))
    print(f"  steps 11-20 within {np.abs(loss2 - loss4[10:]).max():.0e} of the uninterrupted 4-rank run and "
          f"{np.abs(loss2 - ref_loss[10:]).max():.0e} of one process; final weights within "
          f"{np.abs(flat(weights2) - flat(weights4)).max():.0e} and {np.abs(flat(weights2) - ref_weights).max():.0e}")
```
```output
written on 4 ranks: .metadata, __0_0.distcp, __1_0.distcp, __2_0.distcp, __3_0.distcp; the 4 shard files hold 2,489,221, 2,511,609, 2,512,121, 2,513,815 bytes
tensors in it: 9,572,176 bytes = 12 x 622,912 (weights, two moments) + 4 x 524,288 (the tied matrix, saved again as head.weight) + 80 (step counters)
it holds step 10's weights, not those of step 12: True; resumed on 2 ranks at step 10
training loss at steps 5, 10, 15, 20
  4 ranks, then 2 8.84  8.29  7.93  7.72
  steps 11-20 within 7e-07 of the uninterrupted 4-rank run and 1e-06 of one process; final weights within 1e-07 and 6e-06
```
:::

The memory table is ZeRO's arithmetic in PyTorch's 4 + 4 + 8. One process holds 16 bytes per parameter, 9,966,592 bytes, and DDP holds the same on every rank. `ZeroRedundancyOptimizer` divides the moments, 4,983,296 bytes in all, and averages the 10 bytes per parameter that $8+8/4$ predicts, but rank 0 holds 4,390,912 bytes of moments, 3.5 times a quarter. The tied embedding is one tensor and 84% of the model, and the optimiser does not divide tensors, so rank 0 holds 15.05 bytes per parameter, barely below DDP's 16. FSDP2 divides every tensor by rows, and every rank holds exactly $16/W$: 8.00 bytes per parameter on two ranks and 4.00 on four. The last line tests the activation estimate that Module 9's plan rests on. On the CPU with two 64-token sequences, one of the project's 1B blocks, given bf16 weights and inputs as FSDP2's policy delivers them, keeps 99,464 bytes per token for the backward pass, 1.67 times the estimate's 59,392, which models a fused implementation. Eager PyTorch here retains additional intermediates. The scale script below takes that into account.

The communication table measures collective payloads and estimates bytes sent using the ring model for ZeRO's $2N$ and $3N$. DDP's buckets hold the 622,912 fp32 gradients, 2,491,648 bytes, of which each rank sends 3,737,472. With every group resharded, FSDP2 gathers twice that and reduce-scatters as much: 1.500 times DDP. By default the root stays gathered between the passes and is gathered once, so the gathers fall to $524{,}352+4\times49{,}280$ values and the traffic to 1.079 times DDP's; in this model the root is most of the parameters. Keeping the blocks gathered (ZeRO-2) gathers each group once and sends exactly what DDP sends, while holding all 622,912 values unsharded between the passes. bf16 parameters halve the gathers, and the reduce-scatter stays fp32, which is PyTorch 2.15's default at work; a bf16 reduction halves that too, to 0.540 of DDP. And the RoPE column shows the trap: under bf16 parameters the first block receives its tables in bf16. The order of the default policy's collectives shows the backward prefetch. After the root's gather and the two forward gathers come the second block's backward gather and, at once, the first block's, before the second block's gradients are reduce-scattered.

The two- and four-process FSDP2 losses agree with the single-process losses at the displayed two decimal places. The largest absolute differences, rounded to one significant digit, are $10^{-6}$ in loss and up to $6\times10^{-6}$ in the final weights. Ranks in each run report exactly the same reduced losses. Two more steps changed the weights after the asynchronous save started, yet the checkpoint holds step 10's weights, because `async_save` copied the state before returning. After resuming on two processes, the maximum differences from the uninterrupted four-process run are about $7\times10^{-7}$ in loss and $10^{-7}$ in final weights, consistent with float32 rounding under a different summation order.

::: example What the four processes measured
The tiny model's root holds its embedding, $8{,}192\times64=524{,}288$ values, and the final norm's 64: 524,352, 84.2% of 622,912. A block holds $64\times64$ for queries, $32\times64$ for each of the keys and values (two key-value heads), $64\times64$ for the output, $3\times64\times192$ for SwiGLU and two norms of 64, 49,280 in all. Under ZeRO-1, rank 0's 4,390,912 bytes of moments are 3.52 times a quarter of 4,983,296. Each rank sends $\tfrac34$ of each pass: DDP $2\times\tfrac34\times2{,}491{,}648=3{,}737{,}472$ bytes, FSDP2 with every group resharded $\tfrac34\times(4{,}983{,}296+2{,}491{,}648)=5{,}606{,}208$, exactly 1.5 times. The default gathers $524{,}352+4\times49{,}280=721{,}472$ values. The checkpoint's tensors are $12\times622{,}912+4\times524{,}288+80$ bytes, the 80 being 20 step counters of 4 bytes. bf16 has 8 significant bits, so a value between 0.5 and 1 is rounded by at most $2^{-9}\approx0.002$.
```check
same(8192*64, 524288)
same(524288 + 64, 524352)
rounds(Rational(524352, 622912)*100, "84.2")
rounds(Rational(524288, 622912)*100, "84")
blk_ = 64*64 + 2*32*64 + 64*64 + 3*64*192 + 2*64
same(blk_, 49280)
same(524352 + 2*blk_, 622912)
same(16*622912, 9966592)
same(8*622912, 4983296)
rounds(Rational(4390912, Rational(4983296, 4)), "3.52")
rounds(Rational(4390912, Rational(4983296, 4)), "3.5")
same(Rational(4983296, 4), 1245824)
rounds(Rational(2*2491648 + 4390912, 622912), "15.05")
same(2*Rational(3, 4)*2491648, 3737472)
same(Rational(3, 4)*(4983296 + 2491648), 5606208)
same(Rational(5606208, 3737472), Rational(3, 2))
same(524352 + 4*blk_, 721472)
same(4*721472, 2885888)
rounds(Rational(3, 4)*(2885888 + 2491648)/3737472, "1.079")
same(12*622912 + 4*524288 + 80, 9572176)
same(4*524288, 2097152)
same(20*4, 80)
same(Rational(2885888, 2), 1442944)
rounds(Rational(3, 4)*(1442944 + 1245824)/3737472, "0.540")
rounds(Rational(1, 2**9), "0.002")
```
:::

This GPU template adapts the same code path to Module 9's 1B plan on one node of eight H100s, launched with `torchrun`. Four things change from the CPU rehearsal. The model is built on the meta device, which records shapes and allocates nothing, then sharded, allocated with `to_empty` and initialised, the flow TorchTitan uses. The core's RoPE tables, computed in the model's constructor, are recomputed after `to_empty`, which leaves buffers uninitialised. The RoPE trap above is fixed in a copy of `rotate`. And the loader returns its batches on the GPU, as in Module 7: FSDP2 moves the root's inputs to the device, but the targets go straight to the loss, beside the logits. One setting differs from the plan, because of what the compute block measured for a 1B block. Extrapolating that CPU measurement to 2,048 tokens and 16 sequences per GPU, 99,464 bytes per token in each of 22 blocks are 71.7 GB, and with 6.6 GB of float32 log-probabilities and the 2.14 GB of state, 80.4 GB, over Module 9's limit of 72 GB. The script therefore runs 8 sequences per GPU and 8 micro-batches, the same 512 sequences per step, in an estimated 41.3 GB before peak buffers; the price is twice FSDP's gathers and reduce-scatters, 60.0 GB per step in ZeRO's count, 5.3% of the step on NVLink. Checkpointing every block (`recompute=True`) may let 16 fit, for about a third more arithmetic. [TorchTitan's published benchmark](https://github.com/pytorch/torchtitan/blob/main/docs/benchmarks/llama3_h100_202412_torchtitan.md) gives a reference point: Llama 3.1 8B with FSDP on one node of eight H100s (96 GB of HBM2e each, run at 500 W), selective activation checkpointing, local batch 2 and global batch 16, trained at 5,762 tokens per second per GPU using 82.4 GiB, more memory than an 80 GB GPU holds, and with `torch.compile` at 6,667 tokens per second in 77.0 GiB. Across 8 or 128 such GPUs without Float8 the team puts MFU at 33% to 39%, an underestimate by its own account, since its GPUs fall short of the H100 SXM peak it divides by.

The template keeps the root and last block gathered, so the estimate for this schedule is $56N-14(103{,}024{,}640+44{,}044{,}288)$ bytes, about 58.0 GB per step (Exercise 6.3). Profile peak memory on the target GPU before deciding what fits. Supply the two checkpoint helpers above and the run-specific values and functions listed in the comments. Have every rank select the same fully written checkpoint.

```check
eager1_ = 22*99464*16*2048
rounds(eager1_/Float(10**9), "71.7")
rounds(4*50304*16*2048/Float(10**9), "6.6")
rounds((eager1_ + 4*50304*16*2048 + 2*N1_)/Float(10**9), "80.4")
holds(eager1_ + 4*50304*16*2048 + 2*N1_ > 72*10**9)
same(8*8*8, 512)
rounds((22*99464*8*2048 + 4*50304*8*2048 + 2*N1_)/Float(10**9), "41.3")
rounds(8*7*N1_/Float(10**9), "60.0")
rounds(8*7*N1_/Rational(450*10**9)/step1_*100, "5.3")
rounds(Rational(56*N1_ - 14*(103024640 + 44044288), 10**9), "58.0")
holds(Rational(824, 10)*2**30 > 80*10**9)
```

```python norun
# fsdp_1b.py: Module 9's 1B plan with FSDP2 on one node, 8 sequences per micro-batch (see above), saving
# asynchronously every 1,000 steps.
#   torchrun --standalone --nproc_per_node=8 fsdp_1b.py
# save_sharded and load_sharded are the compute block's; PEAK_LR, CKPT, train_tokens and latest_checkpoint
# are the run's own. core's train_step waits for the GPU at every .item() and in clip_gradients; Module 3's
# fast_step shows a step without those waits.
import os

import torch
import torch.distributed as dist
from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.fsdp import MixedPrecisionPolicy, fully_shard

import core
from core import GPT, GPTConfig, Loader, TrainConfig, make_optimizer, rope_tables, train_step


def rotate(x, cos, sin):
    """core.rotate, computed in fp32 and cast back to the input's dtype, as Meta's Llama code does."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2].float(), x[..., 1::2].float()
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2).type_as(x)


core.rotate = rotate                              # the blocks call core's rotate: replace it


class OnGPU(Loader):                              # the same batches, on this rank's GPU, targets included
    def next_batch(self):
        return tuple(t.cuda(non_blocking=True) for t in super().next_batch())


torch.cuda.set_device(int(os.environ["LOCAL_RANK"]))
dist.init_process_group("cpu:gloo,cuda:nccl")    # NCCL for training, gloo for the asynchronous saves
rank, world = dist.get_rank(), dist.get_world_size()
torch.manual_seed(0)
mesh = init_device_mesh("cuda", (world,))         # two nodes as HSDP: init_device_mesh("cuda", (2, 8))
cfg = GPTConfig(vocab=50304, context=2048, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632)
tc = TrainConfig(steps=191_000, batch_size=64, accum=8, lr=PEAK_LR, warmup=2000, bf16=False)   # 8 x 8 x 8 = 512
with torch.device("meta"):                        # shapes only: nothing allocated, nothing initialised
    model = GPT(cfg)
blocks = MixedPrecisionPolicy(param_dtype=torch.bfloat16, cast_forward_inputs=False)   # fp32 RoPE tables
for i, block in enumerate(model.blocks):          # gradients reduced in fp32, PyTorch's default since 2.15
    fully_shard(block, mesh=mesh, mp_policy=blocks, reshard_after_forward=i < cfg.layers - 1)
fully_shard(model, mesh=mesh, mp_policy=MixedPrecisionPolicy(param_dtype=torch.bfloat16))
model.to_empty(device="cuda")                     # this rank's shards, allocated but empty
model.cos.copy_(rope_tables(cfg)[0])              # buffers made on the meta device hold nothing
model.sin.copy_(rope_tables(cfg)[1])
model.init_weights()                              # fills the shards
opt = make_optimizer(model, tc)                   # 16/8 = 2 bytes per parameter per GPU: 2.14 GB
loader = OnGPU(train_tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
start, saving, group = 0, None, dist.new_group(backend="gloo")
if latest_checkpoint(CKPT):                       # saved on any number of ranks
    start = load_sharded(latest_checkpoint(CKPT), model, opt, loader)
for step in range(start, tc.steps):
    stats = train_step(model, opt, loader, tc, step, measure=(step + 1) % 100 == 0)
    if (step + 1) % 1000 == 0:
        if saving is not None:
            saving.result()                       # one save in flight at a time
        saving = save_sharded(f"{CKPT}/step-{step + 1}", model, opt, loader, step + 1, group)
if saving is not None:
    saving.result()
dist.destroy_process_group()
```

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 12](../llm/module_12_EN.html#memory) counts the 16 bytes per parameter that this lesson divides, and [Module 20](../llm/module_20_EN.html#operations) says what a checkpoint must hold and why saving asynchronously shortens the pause. [AI Module 8](../ai/module_08_EN.html#s9) derives ZeRO's stages, FSDP and hybrid sharding, after [counting a step's memory](../ai/module_08_EN.html#s8), and [operates a long run](../ai/module_08_EN.html#s11). [Systems for AI, Module 7](../ai-systems/module_07_EN.html#collectives) costs the all-gather, reduce-scatter and all-reduce on a ring, and [Module 8](../ai-systems/module_08_EN.html#memory) splits a training step into memory and [communication](../ai-systems/module_08_EN.html#communication). In this series, Module 5 builds the DDP this lesson shards, Module 3's activation checkpointing shrinks what sharding leaves, Module 7 adds tensor, pipeline and context parallelism to FSDP, Module 8 restarts a job from these checkpoints, and Module 9 plans the 1B run with FSDP.

## Exercises {#exercises}

:::: exercise Memory for Llama 2 7B {#ex-6-1} ★
Llama 2 7B has 6,738,415,616 parameters. On one node of 8 GPUs, how much model state does each GPU hold under DDP and under the three ZeRO stages, in ZeRO's count, and under ZeRO-1 in PyTorch's? By the series' estimate one 4,096-token sequence adds 17.8 GB of activations and logits. Which layouts fit within 72 GB of an 80 GB GPU? On how few GPUs does FSDP fit, and on how many does DDP?
::: solution
Under DDP the state is $16N=107.8$ GB on every GPU. In ZeRO's count, ZeRO-1 keeps $4+12/8=5.5$ bytes per parameter, 37.1 GB; ZeRO-2 keeps $2+14/8=3.75$, 25.3 GB; ZeRO-3 keeps 2, 13.5 GB. In PyTorch's count ZeRO-1 keeps $8+8/8=9$ bytes, 60.6 GB. With the sequence's 17.8 GB, DDP needs 125.6 GB and PyTorch's ZeRO-1 78.4 GB, neither of which fits; ZeRO's ZeRO-1 needs 54.8 GB, ZeRO-2 43.0 GB and FSDP 31.2 GB. FSDP needs $16N/(W\times10^9)+17.8\le72$ in GB, so $W\gtrsim1.99$: two GPUs, at 71.7 GB. DDP fits on no number of GPUs, since its 107.8 GB of state does not shrink as GPUs are added. These totals use unrounded estimates and omit transient buffers, which can easily consume the margin on two GPUs.
```check
N7_ = 6738415616
rounds(16*N7_/Float(10**9), "107.8")
rounds(16*N7_/Float(10**9), "108")
rounds(Rational(11, 2)*N7_/Float(10**9), "37.1")
rounds(Rational(15, 4)*N7_/Float(10**9), "25.3")
rounds(2*N7_/Float(10**9), "13.5")
rounds(9*N7_/Float(10**9), "60.6")
act7_ = 4096*(32*(12*4096 + 4*4096 + 6*11008) + 4*32000)
rounds(Rational(act7_, 10**9), "17.8")
rounds((16*N7_ + act7_)/Float(10**9), "125.6")
rounds((16*N7_ + act7_)/Float(10**9), "126")
rounds((9*N7_ + act7_)/Float(10**9), "78.4")
rounds((Rational(11, 2)*N7_ + act7_)/Float(10**9), "54.8")
rounds((Rational(15, 4)*N7_ + act7_)/Float(10**9), "43.0")
rounds((2*N7_ + act7_)/Float(10**9), "31.2")
rounds(16*N7_/(72*10**9 - Float(act7_)), "1.99")
rounds((8*N7_ + act7_)/Float(10**9), "71.7")
holds(8*N7_ + act7_ <= 72*10**9)
holds(16*N7_ + act7_ > 72*10**9)
```
:::
::::

:::: exercise Four ways to run the 1B plan's micro-batches {#ex-6-2} ★★
Module 9's 1B plan runs $m=4$ micro-batches per step on 8 GPUs under FSDP with bf16 parameters, a step of 2.50 s, and 51.6 GB per GPU. Counting every group as gathered twice by default, find the bytes each GPU sends per step, the time on NVLink at 450 GB/s, and the memory per GPU, for: (a) the default; (b) `reduce_dtype=torch.bfloat16`; (c) `reshard_after_forward=False` on every block; (d) gradient sync off for the first three micro-batches. What would the default cost over a 50 GB/s link between nodes?
::: solution
Per micro-batch each gather sends $\tfrac78\times2N$ bytes and the reduce-scatter $\tfrac78\times4N$ in fp32 or $\tfrac78\times2N$ in bf16. (a) $4\times7N=28N$, 30.0 GB, 66.7 ms; memory 51.6 GB. (b) $4\times(3.5N+1.75N)=21N$, 22.5 GB, 50.0 ms; memory unchanged, but the gradients of 8 ranks are summed in bf16. (c) One gather per micro-batch: $4\times(1.75N+3.5N)=21N$, 22.5 GB, 50.0 ms; each GPU budgets for the whole bf16 weights between forward and backward, $2N=2.14$ GB more, 53.7 GB. (d) Two gathers for each of four micro-batches and one reduce-scatter in total: $14N+3.5N=17.5N$, 18.8 GB, 41.7 ms; the unsharded fp32 gradients add $4N=4.29$ GB, 55.8 GB. All fit, and on NVLink all are a few percent of the 2.50 s step. Over a 50 GB/s link the default's 30.0 GB would take 600 ms, 24% of the step, and (d) 375 ms, 15%: across nodes these choices, and hybrid sharding, matter.
```check
same(4*(2*Rational(7, 8)*2 + Rational(7, 8)*4), 28)
rounds(28*N1_/Float(450*10**9)*1000, "66.7")
same(4*(2*Rational(7, 8)*2 + Rational(7, 8)*2), 21)
rounds(21*N1_/Float(10**9), "22.5")
rounds(21*N1_/Float(450*10**9)*1000, "50.0")
same(4*(Rational(7, 8)*2 + Rational(7, 8)*4), 21)
rounds((2*N1_ + act1_ + 2*N1_)/Float(10**9), "53.7")
same(4*2*Rational(7, 8)*2 + Rational(7, 8)*4, Rational(35, 2))
rounds(Rational(35, 2)*N1_/Float(10**9), "18.8")
rounds(Rational(35, 2)*N1_/Float(450*10**9)*1000, "41.7")
rounds(4*N1_/Float(10**9), "4.29")
rounds((2*N1_ + act1_ + 4*N1_)/Float(10**9), "55.8")
rounds(28*N1_/Float(50*10**9)*1000, "600")
rounds(28*N1_/Rational(50*10**9)/step1_*100, "24")
rounds(Rational(35, 2)*N1_/Float(50*10**9)*1000, "375")
rounds(Rational(35, 2)*N1_/Rational(50*10**9)/step1_*100, "15")
```
:::
::::

:::: exercise What the root saves {#ex-6-3} ★★★
FSDP2 keeps the root's parameters gathered from the forward pass to the backward pass. Let $\rho$ be the root's share of the $N$ parameters. Show that one micro-batch then puts $(3-\rho)N$ elements through FSDP's collectives, so that, with every element the same size, FSDP sends $(3-\rho)/2$ times what DDP sends. Check it against the compute block's tiny model, and evaluate it for the series' 124M model, whose root is the tied $50{,}304\times768$ embedding and the final norm, and for the 1B model. TorchTitan also keeps the last block gathered: what ratio does that give the 1B model? Finally, recount Module 9's 30.0 GB per step for the 1B plan with the root gathered once.
::: solution
A group that stays gathered is gathered once per micro-batch instead of twice, and every group's gradients are still reduce-scattered once. The gathers then move $2(1-\rho)N+\rho N=(2-\rho)N$ elements and the reduce-scatters $N$: $(3-\rho)N$ in all. DDP's all-reduce moves $2N$, and a ring sends the same $(W-1)/W$ of every pass, so the ratio is $(3-\rho)/2$. For the tiny model $\rho=524{,}352/622{,}912=0.842$ and the ratio is 1.079, the compute block's measurement. For the 124M model the root holds $38{,}633{,}472+768=38{,}634{,}240$ of 123,587,328 parameters, $\rho=0.313$, and the ratio is 1.344. For the 1B model the root holds $103{,}022{,}592+2{,}048=103{,}024{,}640$ parameters, $\rho=0.0961$, ratio 1.452; with the last block's 44,044,288 as well, $\rho=0.137$ and the ratio 1.431. In bytes, with bf16 gathers and fp32 reduction, a micro-batch sends $\tfrac78\bigl(2(2-\rho)+4\bigr)N=\tfrac78(8-2\rho)N$, so a step of four sends $(28-7\rho)N=28N-7\times103{,}024{,}640$ bytes: 29.3 GB, not 30.0, 2.4% less. In these examples the embedding's share falls with model size, bringing the equal-precision ratio closer to ZeRO's 1.5.
```check
rho_ = symbols("rho_", positive=True)
same(expand(2*(1 - rho_) + rho_ + 1), 3 - rho_)
rt_ = Rational(524352, 622912)
rounds(rt_, "0.842")
rounds((3 - rt_)/2, "1.079")
r124_ = Rational(50304*768 + 768, 123587328)
same(50304*768 + 768, 38634240)
rounds(r124_, "0.313")
rounds((3 - r124_)/2, "1.344")
R1_ = emb_ + 2048
same(R1_, 103024640)
r1_ = Rational(R1_, N1_)
rounds(r1_, "0.0961")
rounds((3 - r1_)/2, "1.452")
same(blk1_, 44044288)
r1t_ = Rational(R1_ + blk1_, N1_)
rounds(r1t_, "0.137")
rounds((3 - r1t_)/2, "1.431")
same(expand(4*Rational(7, 8)*(2*(2 - rho_) + 4)), 28 - 7*rho_)
rounds((28*N1_ - 7*R1_)/Float(10**9), "29.3")
rounds(Rational(7*R1_, 28*N1_)*100, "2.4")
```
:::
::::

## Check yourself {#quiz}

```quiz
? On four ranks, `ZeroRedundancyOptimizer` left rank 0 with 3.5 times its share of Adam's moments. Why?
- [ ] It keeps a spare copy of the moments on rank 0
- [x] It assigns whole parameters to ranks, and the tied embedding, one tensor, holds 84% of the parameters
- [ ] ZeRO-1 shards the gradients unevenly
> FSDP2 instead splits every tensor along its first dimension, and the row counts here are divisible by four, so each of four ranks holds exactly a quarter: 4.00 bytes per parameter.

? Under FSDP2 in PyTorch 2.16 with fp32 parameters and `param_dtype=torch.bfloat16` in `MixedPrecisionPolicy`, in what dtype are the gradients reduce-scattered?
- [ ] bf16, the `param_dtype`
- [x] fp32: with `reduce_dtype=None` they follow the parameter's dtype, the default since 2.15
- [ ] fp16
> The compute block measured the gathers in bf16 and the reduce-scatters in fp32; `reduce_dtype=torch.bfloat16` restores the behaviour before 2.15 and halves the reduce-scatter.

? Why can a checkpoint written by `torch.distributed.checkpoint` on four ranks be loaded on two?
- [ ] Rank 0 gathers the whole state into one file when saving
- [x] The metadata records each tensor's global shape and each saved piece's offsets, so each loading rank reads the slices its own shards cover
- [ ] Each rank saves a full copy of the model
> Each rank writes only its shards; at load, the new ranks read whatever parts of whichever files their new shards need.
```
