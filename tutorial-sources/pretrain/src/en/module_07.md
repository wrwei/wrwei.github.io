---
title: Tensor, pipeline and context parallelism
part: 2
minutes: 95
needs: this series' Modules 5 and 6; [Foundation Models, Modules 12](../llm/module_12_EN.html) and [19](../llm/module_19_EN.html); [Systems for AI, Modules 7](../ai-systems/module_07_EN.html) and [8](../ai-systems/module_08_EN.html), help
lead: Split a layer, the stack of layers and the sequence across devices, check each split against the unsplit model, and compose them into a layout for thousands of GPUs.
goals:
  - Split a block's matrices by columns and rows with PyTorch's DTensor plans, count its four all-reduces per micro-batch, and say why tensor parallelism stays inside a node
  - Schedule a pipeline with GPipe, 1F1B and interleaved 1F1B, and derive the bubble, $(p-1)/(m+p-1)$ of the step: 48.4% in a Llama 3 405B example with 16 pipeline ranks and 16 micro-batches without interleaving, 10.5% with eight chunks per GPU
  - Compose tensor, context, pipeline and data parallelism into a layout for 16,384 GPUs, as Llama 3, Megatron-LM and TorchTitan configure it, and count what each dimension sends per step
---

Data parallelism (Module 5) gives every GPU the whole model and a share of the batch; FSDP (Module 6) shards the model's state but still runs every layer on every GPU, for whole sequences. Both can reach limits when one layer's matrices, one micro-batch's activations or one long sequence no longer fit a GPU, or when the global batch cannot grow with the number of GPUs. Then the work itself must be split: each matrix across GPUs (**tensor parallelism**), the stack of layers into stages (**pipeline parallelism**), or each sequence into pieces (**context parallelism**). Each split communicates something different, at a different rate, and that decides where in the cluster it may run. Llama 3 405B combined all three with FSDP on 16,384 GPUs ([Foundation Models, Module 12](../llm/module_12_EN.html#bill) introduces the four kinds). This lesson checks tensor and pipeline parallelism against an unsplit model on CPU processes with PyTorch 2.16. It counts collective and point-to-point payloads, simulates pipeline idle time, and models context parallelism analytically.

## Splitting a layer {#tensor}

A linear layer computes $Y=XA$. Split $A$ by columns over $t$ GPUs, $A=[A_1,\dots,A_t]$, and give every GPU the whole input: GPU $i$ computes $Y_i=XA_i$, its share of the output features, without talking to the others. This is a **column-parallel** layer. A function applied element by element, such as the SiLU and the product of SwiGLU's two branches, works on each GPU's columns alone, provided the gate $w_1$ and the up-projection $w_3$ are split at the same hidden units. The next layer, $Z=YB$, is split by rows to match, $B=[B_1;\dots;B_t]$: GPU $i$ computes $Y_iB_i$, a partial sum, and $Z=\sum_iY_iB_i$ needs an **all-reduce**. This is a **row-parallel** layer. [Shoeybi and others (2019)](https://arxiv.org/abs/1909.08053) built Megatron-LM's transformer from these two kinds. In the MLP, $w_1$ and $w_3$ are column-parallel and $w_2$ row-parallel. In attention, the query, key and value projections are column-parallel, which gives every GPU whole heads, so this layout requires the query and key-value head counts both to be divisible by $t$. The attention itself is then local, and the output projection $w_o$ is row-parallel.

A block therefore all-reduces twice in the forward pass, after $w_o$ and after $w_2$ (Megatron's operator $g$). In the backward pass the gradient of each sublayer's input is the sum of contributions from the column shards, so it is all-reduced too (Megatron's $f$): four all-reduces per block per micro-batch, each of a tensor of $b\,T\,d$ values. A ring all-reduce sends $2(t-1)/t$ of the tensor from each GPU ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#collectives)), so each GPU sends
$$
8\,b\,T\,d\,\tfrac{t-1}{t}
$$
values per block per micro-batch ([Narayanan and others, 2021](https://arxiv.org/abs/2104.04473)). The split matrices' weights, gradients and optimiser state divide by $t$; the norms are replicated, and the embedding and output layer too unless they are split as well (below). The traffic grows with token count and width at fixed parallelism, and in a plain implementation the next matrix product waits for each result, so none of it is hidden. That is why tensor parallelism stays inside a node, on NVLink at about 450 GB/s per GPU each way, against about 50 GB/s per GPU on the network between nodes ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#links)). Narayanan and others give the rule: tensor parallelism up to the number of GPUs in a server, then pipeline parallelism across servers. For the 1B model of width 2,048, Module 9 estimates that four-way tensor parallelism inside a node adds 25.2% to each micro-batch's compute time without overlap. At fixed parallelism this share falls as the width grows, since a layer's arithmetic grows with $d^2$ and its traffic with $d$, as the example shows. Megatron-LM's `--tp-comm-overlap` and the asynchronous tensor parallelism of TorchTitan's paper (Liang and others, 2024) overlap part of the traffic with the matrix products.

::: example What tensor parallelism costs a Llama 3 70B layer
TorchTitan's recipe for Llama 3 70B splits it 8 ways by tensor parallelism. A layer has $d=8{,}192$, eight key-value heads of 128, so $d_{kv}=1{,}024$, and $d_{\rm ff}=28{,}672$: $2d^2+2d\,d_{kv}+3d\,d_{\rm ff}=855{,}638{,}016$ multiplying weights. Counting dense attention over the full square at $T=8{,}192$, a token costs $6\times855{,}638{,}016+12dT=5{,}939{,}134{,}464$ FLOPs in the layer, forward and backward, or 742,391,808 on each of the 8 GPUs. At 40% of an H100's 989 TFLOP/s, one sequence of 8,192 tokens takes 15.37 ms per layer. Its four all-reduces send $8\times8{,}192\times8{,}192\times\tfrac78$ values of 2 bytes, 939,524,096 bytes, from each GPU: 2.088 ms on NVLink, 13.6% of the compute, but 18.79 ms over a 50 GB/s network, 122% of it. At fixed throughput and bandwidth, ignoring latency, this ratio does not depend on the micro-batch size: inside a node the traffic costs about a seventh of the compute, across nodes more than all of it.
```check
d70_, kv70_, ff70_, T70_, t70_ = 8192, 1024, 28672, 8192, 8
same(8192//64*8, kv70_)
P70_ = 2*d70_**2 + 2*d70_*kv70_ + 3*d70_*ff70_
same(P70_, 855638016)
f70_ = 6*P70_ + 12*d70_*T70_
same(f70_, 5939134464)
same(f70_/t70_, 742391808)
rate_ = Rational(4, 10)*989*10**12
comp70_ = T70_*Rational(f70_, t70_)/rate_
rounds(comp70_*1000, "15.37")
bytes70_ = 8*T70_*d70_*Rational(t70_ - 1, t70_)*2
same(bytes70_, 939524096)
rounds(bytes70_/(450*10**9)*1000, "2.088")
rounds(bytes70_/(450*10**9)/comp70_*100, "13.6")
rounds(bytes70_/(50*10**9)*1000, "18.79")
rounds(bytes70_/(50*10**9)/comp70_*100, "122")
rounds(comp70_/(bytes70_/(450*10**9)), "7.4")
f1b_ = 7538737152                                # Module 9: the 1B model's FLOPs per token
tp1b_ = 4*22*2*Rational(3, 4)*16*2048*2048*2      # a micro-batch of 16 sequences, 4-way, in bf16
rounds(tp1b_/(450*10**9)/(16*2048*f1b_/(4*rate_))*100, "25.2")
```
:::

PyTorch builds these splits on **DTensor**, a tensor spread over a **device mesh** of ranks with one **placement** per mesh dimension: `Shard(dim)`, split along a dimension; `Replicate()`, a full copy on every rank; or `Partial()`, a partial sum still to be added up. `parallelize_module(module, mesh, plan)` takes a plan that maps submodule names to styles. `ColwiseParallel()` shards an `nn.Linear`'s weight by output features, `Shard(0)` of its (out, in) matrix, takes a replicated input and returns its output sharded on the last dimension; `RowwiseParallel()` shards the weight by input features and turns its partial output into a replicated one with an all-reduce. The project's `Attention` already allows it: separate query, key and value projections, and `view(B, T, -1, head_dim)`, which infers each rank's number of heads. The compute block's `tensor_parallel` holds three plans. The first annotates each matrix alone, and counts 28 all-reduces in a forward and backward pass of four blocks, seven per block instead of four: in the backward pass $w_q$, $w_k$ and $w_v$ each all-reduce their own gradient of the shared input, and $w_1$ and $w_3$ theirs. The second adds `PrepareModuleInput` to each sublayer, which turns its input into one replicated DTensor before the projections use it; their partial gradients then add up first and are all-reduced once, and the count falls to Megatron's 16. Fusing query, key and value projections into one matrix and the two MLP input projections into another can also share each reduction, provided each rank gets matching shards.

Without more, every GPU of the group still holds the whole $b\times T\times d$ input of each norm, the residual additions and the inputs to the sublayers: in Module 9's estimate of $12d+4d_{kv}+6d_{\rm ff}$ bytes saved per token per layer, the $8d$ that tensor parallelism does not split. **Sequence parallelism** ([Korthikanti and others, 2022](https://arxiv.org/abs/2205.05198)) splits these regions along the sequence instead. Each all-reduce after $w_o$ and $w_2$ becomes a **reduce-scatter**, which leaves each GPU the sum for its share of the tokens, and an **all-gather** before each sublayer reassembles the whole sequence: four all-gathers and four reduce-scatters per block, forward and backward. Since a ring all-reduce is a reduce-scatter followed by an all-gather, the bytes are the same, and the modelled saved activations divide by $t$ if full gathered inputs are discarded and regathered as needed. Eager execution may retain some full inputs. The compute block's third plan is the one in TorchTitan's paper (Liang and others, 2024): `SequenceParallel()` on the norms, `RowwiseParallel(output_layouts=Shard(1))` to reduce-scatter, `PrepareModuleInput` from `Shard(1)` to `Replicate()` to all-gather, the embedding split by rows with its output split over the tokens, and the output layer split by columns, its logits split over the vocabulary. The cross-entropy then runs under `loss_parallel()` on those split logits. Gathering them instead would move $b\,T\,V$ values; Shoeybi and others fused the output layer with the loss for this reason, so that each reduction here communicates only $b\times T$ numbers. PyTorch's documentation lists `nn.LayerNorm`, `nn.Dropout` and a Python RMSNorm for `SequenceParallel`; the project's `nn.RMSNorm` works too, as the compute block's losses show. The norms' gains, replicated, get `Partial` gradients, which must be summed, $d$ numbers each, before computing a squared global norm or an optimiser update. These reductions fall outside the forward/backward counter. TorchTitan turns sequence parallelism on with tensor parallelism by default (`enable_sequence_parallel=True`).

::: example Counting the plans' messages
The compute block's model has $L=4$ blocks of width $d=64$ and processes the same batch of $b=16$ sequences of $T=64$ tokens on both ranks; one residual tensor in float32 is $16\times64\times64\times4=262{,}144$ bytes. Megatron's plan all-reduces it $4L=16$ times, 4,194,304 bytes; annotating each matrix alone costs $7L=28$, 7,340,032 bytes. Sequence parallelism all-gathers and reduce-scatters it $4L+2=18$ times each: 16 in the blocks, one at the embedding and one at the output layer, which Megatron's plan leaves whole on every rank. The loss adds three all-reduces of $b\,T=1{,}024$ numbers, 4,096 bytes each: the logits' maxima, the sums of exponentials after subtracting the maxima, and the target tokens' log-probabilities. A ring all-gather or reduce-scatter sends $(t-1)/t$ of its tensor from each rank and an all-reduce $2(t-1)/t$, so with $t=2$ each rank sends 4,194,304 bytes under Megatron's plan and 4,730,880 under sequence parallelism; the difference is the embedding's, the output layer's and the loss's. Splitting those too nearly halves rank 0's parameter count to 623,168 of 1,245,760, against 1,147,456 under Megatron's plan.
```check
x_ = 16*64*64*4
same(x_, 262144)
same(4*4*x_, 4194304)
same(7*4*x_, 7340032)
same((4*4 + 2)*x_, 4718592)
same(16*64*4, 4096)
same(3*4096, 12288)
same(2*Rational(1, 2)*4*4*x_, 4194304)
same(Rational(1, 2)*2*(4*4 + 2)*x_ + 2*Rational(1, 2)*3*4096, 4730880)
blocks_ = 4*(2*64**2 + 2*64*32 + 3*64*192)
same(32*ceiling(Rational(8*64, 3*32)), 192)
same(blocks_ + 2*8192*64 + 9*64, 1245760)
same(blocks_/2 + 2*8192*64 + 9*64, 1147456)
same(blocks_/2 + 8192*64 + 9*64, 623168)
same(4*4*64*64*4, 262144)
same(2*2 - 1, 3)
same(Rational(2 - 1, 4 + 2 - 1), Rational(1, 5))
same((1245760 - 9*64)/4 + 9*64/2, 311584)
```
:::

## Splitting the stack and the sequence {#pipeline}

Pipeline parallelism gives each of $p$ GPUs a **stage**, a run of consecutive layers. A micro-batch's activations go forward from stage to stage and their gradients come back, point to point: $b\,T\,d$ values per micro-batch across each boundary, each way. That is small beside a stage's computation, so stages can sit in different nodes. With tensor parallelism and replicated stage outputs, the $t$ GPUs of a stage all hold the same activations, so each can send $1/t$ of them over its own network card and the receiving node all-gathers them over NVLink: $b\,T\,d/t$ per GPU, Narayanan and others' scatter/gather optimisation. The price of a pipeline is idle time. A stage waits for its first input and, at the end of the step, for the last gradients; the step ends with a **flush**, so that every micro-batch's gradient enters the same optimiser step.

**GPipe** ([Huang and others, 2019](https://arxiv.org/abs/1811.06965)) runs all $m$ forward passes, then all $m$ backward passes. Ignoring communication, with every stage taking $t_f$ for a forward pass and $t_b$ for a backward one, the last stage starts after $p-1$ forward passes of the others, and the first stage finishes $p-1$ backward passes after the last; each stage is busy for $m(t_f+t_b)$ of a step of $(m+p-1)(t_f+t_b)$. The idle fraction of the step, the **bubble**, is
$$
\frac{p-1}{m+p-1},
$$
or $(p-1)/m$ of the busy time, the form Narayanan and others, Systems for AI and Module 9 use. It does not depend on how long a backward pass takes. GPipe reported negligible overhead in its experiments with $m\ge4p$. Each stage must keep what the backward passes of all $m$ micro-batches need until they run; GPipe kept only each stage's inputs and recomputed the rest. **1F1B** (PipeDream-Flush in Narayanan and others) starts the backward passes early: stage $i$, counted from 0, runs $\min(p-i-1,m)$ forward passes, then alternates one forward and one backward pass, then finishes the backward passes left. The bubble is the same, but stage $i$ now holds at most $p-i$ micro-batches, never more than $p$, so $m$ can grow without the activations growing. **Interleaved 1F1B** gives each GPU $v$ smaller chunks of layers instead of one run, GPU 1 holding layers 1–2 and 9–10 of 16, say, so that a micro-batch passes every GPU $v$ times in shorter steps. In the ideal balanced schedule, idle time falls to $1/v$ of its previous value. The idle fraction of the step becomes
$$
\frac{p-1}{vm+p-1},
$$
with $v$ times the point-to-point traffic for an interior rank. Across the pipeline there are $pv-1$ boundaries instead of $p-1$, so the total traffic ratio is $(pv-1)/(p-1)$ for $p>1$. Narayanan and others' schedule required $m$ to be a multiple of $p$; PyTorch's `ScheduleInterleaved1F1B` relaxes that, and Llama 3 wrote its own variant to choose the number of micro-batches freely.

::: example Llama 3 405B's pipeline bubble
On 16,384 GPUs Llama 3 405B ran 16 pipeline ranks, and each data-parallel replica took 16 sequences of 8,192 tokens per step ([Table 4 of Grattafiori and others, 2024](https://arxiv.org/abs/2407.21783)). With one sequence per micro-batch, which the paper does not state, $m=16=p$, and plain 1F1B would idle $15/31$, 48.4% of every step. Llama 3 interleaved $V$ chunks per GPU and gives the bubble as $(p-1)/(V\,m)$ of the busy time; the paper does not give $V$. Its description, a first chunk that holds only the embedding and a last that holds only the output layer and the loss, fits chunks of one layer when the embedding and the loss each count as one: $126+2=128$ chunks, $V=8$ per GPU. Assuming equal chunk times, the bubble is $15/128=11.7\%$ of the busy time and $15/143=10.5\%$ of the step. GPipe's rule, $m\ge4p$, would have needed 64 micro-batches per pipeline, a global batch of 67 million tokens instead of 16.8 million.
```check
rounds(Rational(15, 31)*100, "48.4")
same(126 + 2, 16*8)
rounds(Rational(15, 8*16)*100, "11.7")
rounds(Rational(15, 8*16 + 15)*100, "10.5")
same(Rational(15, 8*16 + 15), Rational(15, 8*16)/(1 + Rational(15, 8*16)))
same(4*16, 64)
rounds(64*128*8192/Rational(10**6), "67")
rounds(16*128*8192/Rational(10**6), "16.8")
```
:::

::: widget name=pipeline
Step through a pipeline of up to 8 stages and 32 micro-batches, with GPipe or 1F1B, and a backward pass that takes as long as a forward pass or twice as long. It opens on 4 stages and 8 micro-batches under GPipe: 33 units, a bubble of 27.3%, every stage holding all 8 micro-batches at its peak. Switch to 1F1B: the step and the bubble stay the same, and the stages hold at most 4, 3, 2 and 1. Then raise the micro-batches to 32 and watch the bubble fall to 8.6%, or set the backward pass to one unit and see that the bubble's share does not change. The widget assumes equal stages and free communication, as the formula does.
:::

PyTorch's pipelining takes a stage's module and runs a schedule over it. `PipelineStage(module, stage_index, num_stages, device)` wraps each stage; `ScheduleGPipe(stage, n_microbatches, loss_fn)` or `Schedule1F1B` drives one stage per rank, and [`ScheduleInterleaved1F1B(stages, ...)`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/pipelining/schedules.py) a list of them. Every rank calls `schedule.step()` each step: the first stage with the inputs, the last with the targets and a list that receives each micro-batch's loss. The schedule cuts the batch into micro-batches along its first dimension, computes `loss_fn` on each micro-batch's output and by default divides the gradients by $m$. This gives the batch mean here because the micro-batches have equal token counts and each loss is a mean. Two things the training loop must do itself. Gradient clipping needs the norm over all stages, so the compute block's `clip_pipeline` all-reduces the sum of squares, one number, before scaling. And input and target stages must use matching batches, as the project's `Loader` does when given the same seed. A multi-stage schedule keeps its program as `pipeline_order`, a list of actions per rank such as `0F2` (stage 0, forward, micro-batch 2) or `2B0`; the compute block simulates its timing. PyTorch 2.16 also has schedules that split each backward pass into its input-gradient and weight-gradient halves and fill the bubble with the weight halves (`ScheduleInterleavedZeroBubble`, `ScheduleZBVZeroBubble`), and a version of DeepSeek's DualPipe (`ScheduleDualPipeV`).

The first stage holds the token embedding and the last the output layer. With tied embeddings these are one matrix on two GPUs, and its two gradients must be summed between them every step. Megatron-LM does that: the last stage keeps a copy of the embedding, initialised from the first stage's, and the two copies' gradients are all-reduced across an "embedding group" of the first and last stages before each update. The PyTorch schedules used here do not do this automatically, so the compute block's model is untied. The first and last stages also do more than the others, and a pipeline runs at the pace of its slowest stage, so frameworks move layers away from them: Llama 3 took one layer each from its first and last stages, TorchTitan's `pipeline_parallel_first_stage_less_layers` and `..._last_stage_less_layers` default to 1, and Megatron-LM's `--account-for-embedding-in-pipeline-split` and `--account-for-loss-in-pipeline-split` count the embedding and the loss as one layer each.

::: example What untying costs
The series' 124M model ties a $50{,}304\times768$ matrix, 38,633,472 parameters. Untied for a pipeline it would have 162,220,800 parameters, 31.3% more, which costs memory and optimiser work but leaves the main matrix FLOPs per token unchanged, since the output layer multiplies either way. The 1B model's matrix, $50{,}304\times2{,}048$, is 103,022,592 parameters, 9.6% of its 1,071,998,976; untied it has 1,175,021,568. Keeping them tied instead, Megatron-LM's way, costs one all-reduce of the matrix's gradient between two GPUs per step. Module 9's plans need no pipeline, so both stay tied.
```check
same(50304*768, 38633472)
same(123587328 + 38633472, 162220800)
rounds(Rational(38633472, 123587328)*100, "31.3")
same(50304*2048, 103022592)
rounds(Rational(103022592, 1071998976)*100, "9.6")
same(1071998976 + 103022592, 1175021568)
rounds(Rational(59392*131072*22, 10**9), "171")
```
:::

The third split is along the sequence. A layer's activations grow with it. At 131,072 tokens one sequence of the 1B model would save an estimated 171 GB of block activations before the output layer (Module 9), and the model has only four key-value heads. With whole heads and no replication, tensor parallelism with sequence parallelism can therefore reduce that figure by at most a factor of four, even on an eight-GPU node. **Context parallelism** splits each sequence over $c$ GPUs instead. Everything in a block except attention works token by token, so each GPU runs its tokens through the norms, the projections and the MLP alone. Attention needs, for every query, the keys and values of the current and earlier tokens, which may live on other GPUs. There are two ways to bring them. **Ring attention** ([Liu and others, 2023](https://arxiv.org/abs/2310.01889)) passes blocks of keys and values around a ring of GPUs: while a GPU computes its queries' attention to one block, it sends that block on and receives the next, and it merges the partial results with the online softmax that FlashAttention uses within a GPU ([Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash)). For equal query and key blocks, bf16 tensors, dense attention and ideal overlap, the transfer can hide behind the computation when a block holds at least $F/B$ tokens, for a GPU of $F$ FLOP/s and a link of $B$ bytes/s; Liu and others count a $d$-wide key and value, and grouped-query attention, which sends $d_{kv}$-wide ones, lowers the threshold by $d_{kv}/d$. Llama 3 instead **all-gathers** the keys and values and then computes attention for its own queries: the all-gather's time is exposed, but the code handles any mask, such as one that stops attention at document boundaries, and with 8 key-value heads against 128 query heads the keys and values are small. Each GPU receives the same bytes either way, $(c-1)/c$ of the sequence's keys and values (Exercise 7.3).

Under the causal mask the last tokens attend to the most keys, so contiguous pieces would give the last GPU the most work. Llama 3 cuts each sequence into $2c$ chunks and gives GPU $i$ chunks $i$ and $2c-1-i$, one early and one late ([Foundation Models, Module 19](../llm/module_19_EN.html#extend)); Exercise 7.3 shows that this balances the number of allowed query–key pairs exactly for a single causal sequence. In an all-gather implementation that saves the gathered tensors, in the forward pass each layer gathers the keys and values, $(c-1)/c\times2\,b\,T\,d_{kv}$ values per GPU per micro-batch, and the backward pass reduce-scatters their gradients, the same again.

In PyTorch 2.16 context parallelism is a prototype: `torch.distributed.tensor.experimental.context_parallel(mesh, buffers=..., buffer_seq_dims=...)` is a context manager that splits the given tensors (inputs, targets, RoPE tables) along the sequence and replaces `scaled_dot_product_attention` with a distributed version. By default it all-gathers the keys and values, then processes blocks of them (`set_rotate_method("alltoall")` passes them round instead), and it reorders the sequence into head-and-tail chunks when $T$ is divisible by $2c$. It handles the CUDA flash, memory-efficient and cuDNN attention kernels, not the CPU's, so this lesson's CPU run cannot exercise it. Megatron-LM takes `--context-parallel-size` and `--cp-comm-type`, with `p2p`, a ring, by default and `allgather`, `a2a` and `a2a+p2p` as alternatives; TorchTitan takes `context_parallel_degree`. TorchTitan's paper trained Llama 3.1 8B on 8 H100s with context parallelism of degree 8 at 262,144 tokens. In this [PyTorch implementation](https://github.com/pytorch/pytorch/blob/main/torch/distributed/tensor/experimental/_context_parallel/_attention.py) the distributed attention backward pass also exchanges keys and values and rotates their gradients. Its actual traffic can exceed the two-collective model above.

::: example Llama 3 405B at 131,072 tokens
For its long-context stage Llama 3 405B kept 8-way tensor and 16-way pipeline parallelism and added context parallelism of degree $c=16$ (Table 4). For a one-sequence micro-batch, a sequence of 131,072 tokens is cut into 32 chunks of 4,096, so each GPU holds 8,192 tokens, as many as in the 8K stage, and its tensor-parallel traffic per micro-batch is unchanged: $8\times8{,}192\times16{,}384\times\tfrac78$ values of 2 bytes, 1,879,048,192 bytes per layer. Each of the 8 tensor-parallel GPUs holds one of the 8 key-value heads, 128 wide, so the keys and values it gathers per layer are $\tfrac{15}{16}\times2\times131{,}072\times128$ values, and including the gradient reduce-scatter, all in bf16, the two-collective model gives 125,829,120 bytes: 6.7% of the tensor-parallel traffic. For ring attention on an H100, $F/B$ is about 2,198 tokens over NVLink and 19,780 over a 50 GB/s network; with $d_{kv}/d=1{,}024/16{,}384$ the thresholds fall to 137 and 1,236, far below a GPU's 8,192 tokens.
```check
same(131072//32, 4096)
same(131072//16, 8192)
tp405_ = 8*8192*16384*Rational(7, 8)*2
same(tp405_, 1879048192)
same(16384//128, 128)
cp405_ = 2*Rational(15, 16)*2*131072*128*2
same(cp405_, 125829120)
rounds(cp405_/tp405_*100, "6.7")
rounds(Rational(989*10**12, 450*10**9), "2198")
rounds(Rational(989*10**12, 50*10**9), "19780")
rounds(Rational(989*10**12, 450*10**9)*Rational(1024, 16384), "137")
rounds(Rational(989*10**12, 50*10**9)*Rational(1024, 16384), "1236")
same(16384//128*8, 1024)
```
:::

## Composing a layout {#parallel-layout}

A layout is a device mesh, written innermost first as TP × CP × PP × DP, whose degrees multiply to the number of GPUs: Llama 3 405B ran $8\times1\times16\times64$ on 8,192 GPUs, $8\times1\times16\times128$ on 16,384, and $8\times16\times16\times8$ for long contexts. The innermost dimension groups neighbouring ranks, and the order follows what each dimension sends. In the short-context example below, tensor parallelism sends the most, in every block, with each result awaited, so it takes the GPUs of one node. For long contexts our model adds two key/value collectives per layer. Pipeline parallelism sends little, point to point. Data parallelism, outermost, sends once per step or once per micro-batch, and FSDP prefetches the weights and reduces the gradients behind the computation, so it tolerates the slowest, multi-hop links; Llama 3 chose this order for these reasons. In PyTorch the mesh is `init_device_mesh("cuda", (dp, pp, cp, tp), mesh_dim_names=("dp", "pp", "cp", "tp"))`, and its last dimension holds consecutive ranks: the compute block's $2\times2$ mesh puts ranks 0 and 1 in one tensor-parallel group and ranks 0 and 2 in one data-parallel group. When `torchrun` numbers a node's GPUs consecutively and `tp` divides the number of GPUs per node, putting `tp` last keeps each tensor-parallel group in one node. Each dimension's plan is applied to its sub-mesh, tensor parallelism first, then, in the two-dimensional example, FSDP over `mesh["dp"]`, as TorchTitan composes them and as the compute block does on four processes.

::: example What each dimension sends per step
Take Llama 3 405B on 16,384 GPUs: 126 layers of width 16,384 with $d_{\rm ff}=53{,}248$, 128 query heads and 8 key-value heads, a [vocabulary of 128,256](https://github.com/pytorch/torchtitan/blob/main/torchtitan/models/llama3/model.py) including special tokens and untied embeddings. This gives 405,853,388,800 parameters. A middle stage holds 8 layers of 3,187,703,808 parameters each, and, ignoring the small replicated norm gains, 8-way tensor parallelism assigns each GPU about an eighth of the stage before data-parallel sharding, one layer's worth: 3.19 billion parameters. With one sequence of 8,192 tokens per micro-batch and 16 micro-batches per step, each GPU sends per step:

| Dimension | Bytes per GPU | Over |
|---|---|---|
| TP | 240.5 GB | NVLink |
| PP | 1.07 GB | network |
| DP | 19.0 GB | network |

Tensor parallelism: $16\times8$ layer passes of $8\times8{,}192\times16{,}384\times\tfrac78$ values of 2 bytes. Pipeline: all 16 micro-batches' activations forward and gradients back, $2\times16\times8{,}192\times16{,}384/8$ values of 2 bytes, with scatter/gather, and 8 times that, 8.6 GB, with eight chunks per GPU. Data: one all-gather of the bf16 weights and one reduce-scatter of the fp32 gradients per step, over 128 ranks, $\tfrac{127}{128}(2+4)$ bytes per parameter. Once per step is a reading of the paper, which says that Llama 3 accumulated the gradients of its micro-batches in fp32, reduce-scattered them in fp32 and did not reshard the weights after the forward pass. The actual gather count in PyTorch depends on the pipeline schedule and resharding policy. Gathering weights twice and reduce-scattering gradients once for each of the 16 micro-batches, as the widget below assumes, would send more than 16 times as much. A step's $6N$ FLOPs per token over 16.8 million tokens take 6.23 s on 16,384 GPUs at the 400 TFLOP/s each that Meta reports. The tensor-parallel bytes take 0.534 s on NVLink, 8.6% of the step; the data-parallel ones 0.380 s over the network, 6.1%, some of which prefetching may hide; the pipeline's 0.021 s, or 0.172 s interleaved. These bandwidth-only estimates are for a middle rank and do not add directly to an elapsed time based on achieved throughput.
```check
L405_, d405_, ff405_, h405_, kv405_, V405_ = 126, 16384, 53248, 128, 8, 128256
dkv405_ = d405_//h405_*kv405_
layer405_ = 2*d405_**2 + 2*d405_*dkv405_ + 3*d405_*ff405_ + 2*d405_
same(layer405_, 3187703808)
N405_ = L405_*layer405_ + 2*V405_*d405_ + d405_
same(N405_, 405853388800)
phi405_ = 8*layer405_/8
same(phi405_, 3187703808)
same(7 + 7 + 14*8, 126)
tp_step_ = 16*8*8*8192*d405_*Rational(7, 8)*2
rounds(tp_step_/10**9, "240.5")
pp_step_ = 2*16*8192*d405_/8*2
rounds(pp_step_/10**9, "1.07")
rounds(8*pp_step_/10**9, "8.6")
dp_step_ = Rational(127, 128)*(2 + 4)*phi405_
rounds(dp_step_/10**9, "19.0")
tokens405_ = 2048*8192
same(tokens405_, 16*128*8192)
rounds(tokens405_/Rational(10**6), "16.8")
step405_ = Rational(6*N405_*tokens405_, 16384*400*10**12)
rounds(step405_, "6.23")
rounds(tp_step_/(450*10**9), "0.534")
rounds(tp_step_/(450*10**9)/step405_*100, "8.6")
rounds(dp_step_/(50*10**9), "0.380")
rounds(dp_step_/(50*10**9)/step405_*100, "6.1")
rounds(pp_step_/(50*10**9), "0.021")
rounds(8*pp_step_/(50*10**9), "0.172")
same(8*1*16*64, 8192)
same(8*1*16*128, 16384)
same(8*16*16*8, 16384)
N8_ = 32*(2*4096**2 + 2*4096*1024 + 3*4096*14336 + 2*4096) + 2*8192*4096 + 4096
same(N8_, 7046696960)
rounds(N8_*4/Rational(10**9), "28.2")
rounds(phi405_/10**9, "3.19")
holds(16*(2 + 2 + 4) > 16*(2 + 4))
same(4096//32*8, 1024)
P7_ = 2*4096**2 + 2*4096*4096 + 3*4096*11008 + 2*4096       # the widget's Llama 2 7B, 64 GPUs
phi7_ = Rational(16*P7_ + 32000*4096, 8)
rounds(32*16*8*4096*4096*Rational(7, 8)*2/10**9, "120")
rounds(2*Rational(3, 4)*2*phi7_/10**9, "1.26")
rounds(Rational(1, 33)*100, "3.0")
same(4*8*2, 64)
same(16384//8, 2048)
same(2048//(1*128), 16)
same(16*1024*1024//131072, 128)
same(16384//(8*16*16), 8)
same(8192*16*128, 16777216)
```
:::

::: widget name=layout
Choose a model, a GPU and the four degrees, and read each GPU's memory on the first pipeline stage, the bytes each dimension sends per step by the formulas of this lesson, and the bubble of plain 1F1B. It opens on Llama 2 7B over 64 GPUs as DP 4 × TP 8 × PP 2 with 32 micro-batches of one 4,096-token sequence: a bubble of 3.0%, and 120 GB per GPU per step for tensor parallelism against 1.26 GB for data parallelism. Choose the 70B preset and find a layout for 512 GPUs that fits in 80 GB; then shard the data-parallel dimension and watch its traffic grow with the micro-batches, since the widget's FSDP gathers the weights for every one. The degrees must multiply to the number of GPUs, and TP must divide the heads; the formulas, and the papers behind them, are under "Formulas used".
:::

Frameworks write a layout as a handful of settings. Here is Llama 3 405B's 8K stage as a layout template using [Megatron-LM arguments](https://github.com/NVIDIA/Megatron-LM/blob/main/megatron/training/arguments.py) (course snapshot 30968f9). Supply a unique rendezvous ID, data and training settings before launching. The interleaving, eight chunks of one layer per GPU, and the micro-batch of one sequence are the readings of the paper given above, not published settings.

```bash norun
# Llama 3 405B on 16,384 GPUs, 2,048 nodes of 8 (Grattafiori and others, 2024, Table 4), in Megatron-LM's
# arguments. Data-parallel size = 16,384 / (TP 8 x PP 16 x CP 1) = 128; micro-batches per step =
# global batch / (micro-batch x data-parallel size) = 2,048 / (1 x 128) = 16.
torchrun --nnodes 2048 --nproc_per_node 8 --rdzv-backend c10d --rdzv-endpoint "$HEAD:29500" pretrain_gpt.py \
    --num-layers 126 --hidden-size 16384 --ffn-hidden-size 53248 \
    --num-attention-heads 128 --group-query-attention --num-query-groups 8 \
    --swiglu --normalization RMSNorm --position-embedding-type rope --rotary-base 500000 \
    --disable-bias-linear --untie-embeddings-and-output-weights \
    --seq-length 8192 --max-position-embeddings 8192 \
    --micro-batch-size 1 --global-batch-size 2048 \
    --tensor-model-parallel-size 8 --sequence-parallel \
    --pipeline-model-parallel-size 16 \
    --account-for-embedding-in-pipeline-split --account-for-loss-in-pipeline-split \
    --num-layers-per-virtual-pipeline-stage 1 \
    --context-parallel-size 1 \
    --use-distributed-optimizer --overlap-grad-reduce --overlap-param-gather \
    --bf16
    # ... data, tokenizer, schedule, checkpoint and logging arguments as in examples/llama/
# The long-context stage: --seq-length 131072 --max-position-embeddings 131072
#   --context-parallel-size 16 --cp-comm-type allgather --global-batch-size 128   (data-parallel size 8)
# --use-distributed-optimizer shards the optimiser state over the data-parallel ranks; Llama 3 used FSDP.
```

[TorchTitan](https://github.com/pytorch/torchtitan/blob/main/torchtitan/config/parallelism.py), in the course snapshot 716a70c, writes its configurations as Python functions; its Llama 3 model has a 405B flavour, and the same layout reads: The [training configuration](https://github.com/pytorch/torchtitan/blob/main/torchtitan/config/configs.py) below sets the token count for the 8K case. For one sequence per micro-batch at 128K, set it to 131,072 along with the new sequence length and context-parallel degree.

```python norun
from torchtitan.config import TrainingConfig
from torchtitan.config.parallelism import ParallelismConfig

parallelism = ParallelismConfig(
    tensor_parallel_degree=8,                  # with sequence parallelism, on by default
    pipeline_parallel_degree=16,
    pipeline_parallel_schedule="Interleaved1F1B",
    pipeline_parallel_layers_per_stage=1,      # (126 + 1 + 1) / 1 = 128 stages, 8 per rank: the defaults
                                               # pipeline_parallel_first/last_stage_less_layers = 1 count the
                                               # embedding and the output layer as one layer each
    num_pp_microbatches=16,
    context_parallel_degree=1,                 # 16 for the long-context stage
    data_parallel_shard_degree=-1,             # FSDP over the ranks left: 16,384 / (8 x 16) = 128
)
training = TrainingConfig(num_tokens_per_microbatch_per_dp_rank=8192)   # x 16 micro-batches x 128 = 16.8M tokens
```

Run the downloaded script as a file. See the [Linux and macOS instructions](#mac-launch) for dependencies and local networking.

::: compute Four splits of one model, checked against one process
The first block is the project's data code and the second its model, training and launch code, adapted from `core.py` to support both process start methods. The third is this lesson's. It builds a model of four blocks with untied embeddings and trains it for six AdamW steps in one process, the reference. Then, in child processes with the Gloo backend: (1) tensor parallelism on two ranks under the three plans of the first section, counting every collective of one forward and backward pass with `CommBytes`, a `CommDebugMode` that also adds up bytes, and training under the Megatron and sequence-parallel plans with the project's `train`; (2) pipeline parallelism on two ranks with `ScheduleGPipe`, `Schedule1F1B` and `ScheduleInterleaved1F1B`, the last with two stages of one block on each rank, counting the bytes of every send, with `Stage` (`test_core.py` has a two-stage version) and `clip_pipeline` new; (3) the bubble, from simulated timelines of GPipe and 1F1B and from PyTorch's own interleaved action list, against the formulas; and (4) FSDP and sequence-parallel tensor parallelism together on a $2\times2$ mesh of four ranks. For every configuration trained for six steps, the loss comparison checks agreement with the reference to within $10^{-4}$. Children cannot print in the checker, so the workers return their results and the parent prints. It prints no timings and takes about 25 seconds here.
```python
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
```
```python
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


@torch.no_grad()
def generate(model, idx, n_new, temperature=1.0, top_k=None, seed=0):
    """Append n_new tokens to idx (batch, length), each drawn from the model's distribution at the last
    position, with the logits divided by the temperature and, if top_k is set, only the top_k likeliest."""
    gen = torch.Generator().manual_seed(seed)
    was_training = model.training
    model.eval()
    for _ in range(n_new):
        logits = model(idx[:, -model.cfg.context:])[:, -1].float() / temperature
        if top_k:
            logits = logits.masked_fill(logits < torch.topk(logits, top_k).values[:, -1:], float("-inf"))
        idx = torch.cat([idx, torch.multinomial(torch.softmax(logits, dim=-1), 1, generator=gen)], dim=1)
    model.train(was_training)
    return idx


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


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, n, batch_size):
        rows = range(first, min(n, first + batch_size))
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]), torch.from_numpy(w[:, 1:])
        logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


def save_checkpoint(path, model, opt, loader, step):
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]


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
```python
import logging
from fractions import Fraction

from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.pipelining import PipelineStage, Schedule1F1B, ScheduleGPipe, ScheduleInterleaved1F1B
from torch.distributed.tensor import Replicate, Shard
from torch.distributed.tensor.debug import CommDebugMode
from torch.distributed.tensor.parallel import (ColwiseParallel, PrepareModuleInput, RowwiseParallel,
                                               SequenceParallel, loss_parallel, parallelize_module)


class CommBytes(CommDebugMode):
    """CommDebugMode, which counts DTensor's collectives, also adding up each one's full tensor in bytes:
    the input of an all-reduce or a reduce-scatter, the output of an all-gather."""

    def __init__(self):
        super().__init__()
        self.sizes = {}

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = super().__torch_dispatch__(func, types, args, kwargs)
        if out is NotImplemented or isinstance(func, torch._ops.HigherOrderOperator):
            return out
        name = func._overloadpacket.__name__
        if name in ("all_reduce", "reduce_scatter_tensor", "all_gather_into_tensor"):
            full = out if name == "all_gather_into_tensor" else args[0]
            count, nbytes = self.sizes.get(name, (0, 0))
            self.sizes[name] = (count + 1, nbytes + full.numel() * full.element_size())
        return out


def tensor_parallel(model, mesh, plan):
    """Split each block's matrices over the mesh: queries, keys, values, w1 and w3 by columns (whole heads,
    matching hidden units), wo and w2 by rows. "per-module" annotates each matrix alone; "megatron" also
    marks each sublayer's input as replicated once, so its gradient is all-reduced once (Megatron's f);
    "sequence" adds sequence parallelism: the norms work on a share of the tokens, the embedding and the
    output layer are split too, and the loss is computed on logits split over the vocabulary."""
    seq = Shard(1) if plan == "sequence" else Replicate()    # the residual stream: split by tokens, or whole
    if plan == "sequence":
        parallelize_module(model, mesh, {
            "tok_emb": RowwiseParallel(input_layouts=Replicate(), output_layouts=Shard(1)),
            "norm": SequenceParallel(),
            "head": ColwiseParallel(input_layouts=Shard(1), output_layouts=Shard(-1), use_local_output=False)})
    for block in model.blocks:
        layer = {"attn.wq": ColwiseParallel(), "attn.wk": ColwiseParallel(), "attn.wv": ColwiseParallel(),
                 "attn.wo": RowwiseParallel(output_layouts=seq),
                 "mlp.w1": ColwiseParallel(), "mlp.w3": ColwiseParallel(), "mlp.w2": RowwiseParallel(output_layouts=seq)}
        if plan != "per-module":
            layer["attn"] = PrepareModuleInput(input_layouts=(seq, None, None), desired_input_layouts=(Replicate(), None, None))
            layer["mlp"] = PrepareModuleInput(input_layouts=(seq,), desired_input_layouts=(Replicate(),))
        if plan == "sequence":
            layer["norm1"], layer["norm2"] = SequenceParallel(), SequenceParallel()
        parallelize_module(block, mesh, layer)


def tp_worker(rank, world, train_file, cfg, tc):
    """Each plan: the collectives of one forward and backward pass, counted; then tc.steps of training with
    core's train(), every rank on the whole batch. Returns what rank 0 needs to print."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    mesh = init_device_mesh("cpu", (world,))
    x, y = Loader(tokens, tc.batch_size, cfg.context, seed=2).next_batch()
    out = {}
    for plan in ("per-module", "megatron", "sequence"):
        lossctx = loss_parallel if plan == "sequence" else contextlib.nullcontext
        torch.manual_seed(0)
        model = GPT(cfg)
        tensor_parallel(model, mesh, plan)
        counter = CommBytes()
        with counter, lossctx():
            lm_loss(model(x), y)[0].backward()
        held = sum(p.to_local().numel() if hasattr(p, "to_local") else p.numel() for p in model.parameters())
        out[plan] = {"comms": counter.sizes, "held": held}
        if plan != "per-module":            # "per-module" computes what "megatron" does, with more messages
            torch.manual_seed(0)
            model = GPT(cfg)
            tensor_parallel(model, mesh, plan)
            with lossctx():
                history = train(model, make_optimizer(model, tc), Loader(tokens, tc.batch_size, cfg.context, seed=1), tc)
            out[plan]["losses"] = np.array([s["loss"] for s in history])
    return out


class Stage(nn.Module):
    """One pipeline stage: some of the model's blocks, with the token embedding on the first stage and the
    final norm and output layer on the last. Untied embeddings: the two matrices live on different ranks."""

    def __init__(self, model, blocks, first, last):
        super().__init__()
        self.tok_emb = model.tok_emb if first else None
        self.blocks = nn.ModuleList(model.blocks[i] for i in blocks)
        self.norm, self.head = (model.norm, model.head) if last else (None, None)
        self.cos, self.sin = model.cos, model.sin

    def forward(self, x):
        if self.tok_emb is not None:
            x = self.tok_emb(x)
        for block in self.blocks:
            x = block(x, self.cos, self.sin)
        return x if self.head is None else self.head(self.norm(x))


def clip_pipeline(params, max_norm):
    """Gradient clipping when each rank holds some of the stages: sum the squared norms over the pipeline's
    ranks (one all-reduce of one number), then scale as clip_gradients does."""
    total = torch.tensor(sum(float(p.grad.pow(2).sum()) for p in params), dtype=torch.float64)
    dist.all_reduce(total)
    norm = math.sqrt(total.item())
    if 0 < max_norm < norm:
        for p in params:
            p.grad.mul_(max_norm / (norm + 1e-6))
    return norm


def compute_actions(schedule, rank):
    """The forward and backward passes of a rank, in order, from the schedule's own action list."""
    return [(a.computation_type.value, a.stage_index, a.microbatch_index) for a in schedule.pipeline_order[rank]
            if a is not None and a.computation_type.value in ("F", "B")]


def pp_worker(rank, world, train_file, cfg, tc, micro):
    """Train tc.steps with each schedule, `micro` micro-batches a step: GPipe and 1F1B with one stage of two
    blocks per rank, interleaved 1F1B with two stages of one block per rank (rank r holds stages r and
    r + 2). Count the bytes each rank sends; return the last stage's losses and the interleaved order."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    out = {}
    for name in ("GPipe", "1F1B", "Interleaved1F1B"):
        torch.manual_seed(0)
        model = GPT(cfg)
        per_rank = 2 if name == "Interleaved1F1B" else 1
        n_stages = world * per_rank
        size = cfg.layers // n_stages
        ids = [rank + k * world for k in range(per_rank)]
        modules = [Stage(model, range(s * size, (s + 1) * size), s == 0, s == n_stages - 1) for s in ids]
        stages = [PipelineStage(mod, s, n_stages, torch.device("cpu")) for mod, s in zip(modules, ids)]
        sent = []
        for stage in stages:                     # count the bytes of every send: activations and gradients
            for method in ("get_fwd_send_ops", "get_bwd_send_ops"):
                def counted(i, original=getattr(stage, method)):
                    ops = original(i)
                    sent.append(sum(op.tensor.numel() * op.tensor.element_size() for op in ops))
                    return ops
                setattr(stage, method, counted)
        loss_fn = lambda logits, targets: lm_loss(logits, targets)[0]   # one micro-batch's mean loss
        if name == "Interleaved1F1B":
            schedule = ScheduleInterleaved1F1B(stages, n_microbatches=micro, loss_fn=loss_fn)
        else:
            schedule = {"GPipe": ScheduleGPipe, "1F1B": Schedule1F1B}[name](stages[0], n_microbatches=micro, loss_fn=loss_fn)
        params = [p for mod in modules for p in mod.parameters()]
        opt = make_optimizer(nn.ModuleList(modules), tc)
        loader = Loader(tokens, tc.batch_size, cfg.context, seed=1)   # every rank draws the same batches
        losses = []
        for step in range(tc.steps):
            for group in opt.param_groups:
                group["lr"] = learning_rate(step, tc)
            x, y = loader.next_batch()
            if 0 in ids:                           # the first stage feeds the inputs ...
                schedule.step(x)
            else:                                  # ... the last receives the targets and the losses
                micro_losses = []
                schedule.step(target=y, losses=micro_losses)
                losses.append(float(torch.stack(micro_losses).mean()))
            clip_pipeline(params, tc.clip)
            opt.step()
            opt.zero_grad(set_to_none=True)
            if step == 0:
                first_step_bytes = sum(sent)
        out[name] = {"losses": np.array(losses), "bytes": first_step_bytes}
        if name == "Interleaved1F1B":            # the orders for 2, 4 and 8 micro-batches, as PyTorch builds them
            out["orders"] = {m: compute_actions(ScheduleInterleaved1F1B(stages, n_microbatches=m), rank) for m in (2, 4, 8)}
    return out


def fsdp_tp_worker(rank, world, train_file, cfg, tc):
    """Two dimensions, as TorchTitan composes them: tensor parallelism inside each 'tp' group, then FSDP's
    fully_shard over the 'dp' groups. Each data-parallel replica draws its half of the global batch."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    from torch.distributed.fsdp import fully_shard
    # clip_gradients adds up each gradient's squares over both mesh dimensions in two all-reduces of one
    # number where one would do; DTensor logs a warning about it, silenced here
    logging.getLogger("torch.distributed.tensor._redistribute").setLevel(logging.ERROR)
    mesh = init_device_mesh("cpu", (2, world // 2), mesh_dim_names=("dp", "tp"))
    torch.manual_seed(0)
    model = GPT(cfg)
    tensor_parallel(model, mesh["tp"], "sequence")
    for block in model.blocks:
        fully_shard(block, mesh=mesh["dp"])
    fully_shard(model, mesh=mesh["dp"])
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=mesh["dp"].get_local_rank(), world_size=2)
    with loss_parallel():
        history = train(model, make_optimizer(model, tc), loader, tc)
    return {"losses": np.array([s["loss"] for s in history]), "dp": mesh["dp"].mesh.tolist(), "tp": mesh["tp"].mesh.tolist(),
            "held": sum(p.to_local().numel() for p in model.parameters())}


def gpipe_order(p, m):
    """GPipe (Huang and others, 2019): every stage runs all m forward passes, then all m backward passes."""
    return [[("F", i, j) for j in range(m)] + [("B", i, j) for j in range(m)] for i in range(p)]


def one_f_one_b_order(p, m):
    """1F1B (Narayanan and others, 2021): stage i runs min(p - i - 1, m) forward passes, then alternates
    one forward and one backward pass, then runs the backward passes left."""
    orders = []
    for i in range(p):
        warmup = min(p - i - 1, m)
        order = [("F", i, j) for j in range(warmup)]
        for j in range(warmup, m):
            order += [("F", i, j), ("B", i, j - warmup)]
        orders.append(order + [("B", i, j) for j in range(m - warmup, m)])
    return orders


def simulate(orders, n_stages, backward=2):
    """Run each rank's passes in order, a forward pass in 1 unit and a backward pass in `backward` units.
    A pass starts when its rank is free and its input is ready: a forward pass needs the previous stage's
    forward pass of its micro-batch, a backward pass the next stage's backward pass (the last stage: its own
    forward pass). Returns the step's length, the idle units summed over ranks, and for each rank the most
    micro-batches whose activations it holds at once (forward begun, backward not finished)."""
    done, free, position, busy = {}, [0] * len(orders), [0] * len(orders), [0] * len(orders)
    events = [[] for _ in orders]
    remaining = sum(len(order) for order in orders)
    while remaining:
        before = remaining
        for k, order in enumerate(orders):
            while position[k] < len(order):
                kind, s, j = order[position[k]]
                need = (None if s == 0 else ("F", s - 1, j)) if kind == "F" else \
                       (("F", s, j) if s == n_stages - 1 else ("B", s + 1, j))
                if need is not None and need not in done:
                    break
                start = max(free[k], done[need] if need else 0)
                end = start + (1 if kind == "F" else backward)
                done[kind, s, j] = end
                events[k].append((start, 1) if kind == "F" else (end, -1))
                free[k], busy[k] = end, busy[k] + end - start
                position[k] += 1
                remaining -= 1
        assert remaining < before, "the orders deadlock"
    span = max(free)
    peaks = []
    for ev in events:                              # at equal times a backward pass ends before a forward begins
        held = peak = 0
        for _, change in sorted(ev):
            held += change
            peak = max(peak, held)
        peaks.append(peak)
    return span, sum(span - b for b in busy), peaks


# ---------------------------------------------------------------------------------------------- run
if __name__ == "__main__":
    data = prepare_data()
    cfg = GPTConfig(context=64, width=64, layers=4, heads=4, kv_heads=2, tied=False)   # untied, for the pipeline
    tc = TrainConfig(steps=6, batch_size=16, warmup=2)
    b, T, d, L, micro = tc.batch_size, cfg.context, cfg.width, cfg.layers, 4

    torch.manual_seed(0)
    reference = GPT(cfg)
    history = train(reference, make_optimizer(reference, tc), Loader(data.train, tc.batch_size, cfg.context, seed=1), tc)
    ref_losses = np.array([s["loss"] for s in history])
    print(f"model: L {L}, d {d}, h {cfg.heads}, h_kv {cfg.kv_heads}, T {T}, untied; {reference.num_params():,} parameters")
    print(f"one process, {tc.steps} AdamW steps of {b} x {T} tokens: loss {ref_losses[0]:.2f} -> {ref_losses[-1]:.2f}")

    tp = launch(tp_worker, 2, data.train.filename, cfg, tc)[0]
    x_bytes = b * T * d * 4                    # one residual-stream tensor of the batch, float32
    print(f"\n1. Tensor parallelism, 2 ranks; one residual tensor b T d = {b} x {T} x {d} x 4 bytes = {x_bytes:,}")
    expected = {"per-module": {"all_reduce": (7 * L, 7 * L * x_bytes)},
                "megatron": {"all_reduce": (4 * L, 4 * L * x_bytes)},
                "sequence": {"all_reduce": (3, 3 * b * T * 4), "all_gather_into_tensor": ((4 * L + 2), (4 * L + 2) * x_bytes),
                             "reduce_scatter_tensor": ((4 * L + 2), (4 * L + 2) * x_bytes)}}
    for plan, result in tp.items():
        comms = ", ".join(f"{count} {name} {nbytes:,} bytes" for name, (count, nbytes) in sorted(result["comms"].items()))
        print(f"   {plan:10s} forward + backward: {comms}")
        print(f"   {'':10s} as the formulas predict: {result['comms'] == expected[plan]}; parameters on rank 0: "
              f"{result['held']:,} of {reference.num_params():,}")
        if "losses" in result:
            diff = np.abs(result["losses"] - ref_losses).max()
            print(f"   {'':10s} {tc.steps} steps: loss {result['losses'][0]:.2f} -> {result['losses'][-1]:.2f}, "
                  f"every step within 1e-4 of one process: {diff < 1e-4}")

    pp = launch(pp_worker, 2, data.train.filename, cfg, tc, micro)
    activation = (b // micro) * T * d * 4      # one micro-batch's activations, or their gradient
    print(f"\n2. Pipeline parallelism, 2 ranks, {micro} micro-batches of {b // micro} sequences; one micro-batch's "
          f"activations {activation:,} bytes")
    for name in ("GPipe", "1F1B", "Interleaved1F1B"):
        losses = pp[1][name]["losses"]
        sends = [pp[r][name]["bytes"] for r in range(2)]
        boundaries = 3 if name == "Interleaved1F1B" else 1       # stage boundaries between the two ranks
        per_rank = micro * boundaries * activation              # 2 x boundaries x micro sends, half on each rank
        print(f"   {name:15s} loss {losses[0]:.2f} -> {losses[-1]:.2f}, every step within 1e-4 of one process: "
              f"{np.abs(losses - ref_losses).max() < 1e-4}; bytes sent per step by each rank {sends[0]:,} and "
              f"{sends[1]:,} (formula {per_rank:,})")
    orders = [pp[r]["orders"][micro] for r in range(2)]
    for r in range(2):
        print(f"   interleaved order on rank {r}: " + " ".join(f"{s}{k}{j}" for k, s, j in orders[r]))

    print("\n3. The bubble: idle share of the step, simulated with a backward pass of 2 units, against (p - 1)/(m + p - 1)")
    print("    p   m   GPipe    1F1B  formula   units   most micro-batches held by a stage: GPipe, 1F1B")
    for p, m in ((4, 1), (4, 4), (4, 8), (4, 32), (16, 16), (16, 32)):
        span, idle_g, held_g = simulate(gpipe_order(p, m), p)
        _, idle_1, held_1 = simulate(one_f_one_b_order(p, m), p)
        print(f"   {p:2d} {m:3d}  {idle_g / (p * span):6.1%}  {idle_1 / (p * span):6.1%}  {(p - 1) / (m + p - 1):6.1%}  {span:6d}"
              f"   {max(held_g)}, {max(held_1)}")
    print(f"   p 4, m 8, held by stages 1 to 4: GPipe {simulate(gpipe_order(4, 8), 4)[2]}, 1F1B {simulate(one_f_one_b_order(4, 8), 4)[2]}")
    def idle_share(orders, n_stages, backward):
        span, idle, _ = simulate(orders, n_stages, backward)
        return Fraction(idle, len(orders) * span)


    exact = all(idle_share(schedule(p, m), p, r) == Fraction(p - 1, m + p - 1) for schedule in (gpipe_order, one_f_one_b_order)
                for p in (2, 3, 4, 8, 16) for m in (1, 2, 3, 5, 8, 16, 32, 64) for r in (1, 2, 3))
    print(f"   GPipe and 1F1B, p in 2..16, m in 1..64, backward 1 to 3 units: idle share = (p - 1)/(m + p - 1) exactly: {exact}")
    for m in (2, 4, 8):
        interleaved = [pp[r]["orders"][m] for r in range(2)]
        shares = sorted({str(idle_share(interleaved, 4, r)) for r in (1, 2)})
        print(f"   PyTorch's interleaved order, p 2, v 2, m {m}: idle share {', '.join(shares)} for backward 1 and 2 units;"
              f" (p - 1)/(v m + p - 1) = {Fraction(1, 2 * m + 1)}")

    two_d = launch(fsdp_tp_worker, 4, data.train.filename, cfg, tc)
    print("\n4. FSDP over 'dp' and tensor parallelism (sequence plan) over 'tp' on a 2 x 2 mesh, 4 ranks")
    for r in (0, 3):
        print(f"   rank {r}: dp group {two_d[r]['dp']}, tp group {two_d[r]['tp']}, parameters held {two_d[r]['held']:,}")
    losses = two_d[0]["losses"]
    print(f"   loss {losses[0]:.2f} -> {losses[-1]:.2f}, every step within 1e-4 of one process: {np.abs(losses - ref_losses).max() < 1e-4}")
```
```output
model: L 4, d 64, h 4, h_kv 2, T 64, untied; 1,245,760 parameters
one process, 6 AdamW steps of 16 x 64 tokens: loss 9.02 -> 8.58

1. Tensor parallelism, 2 ranks; one residual tensor b T d = 16 x 64 x 64 x 4 bytes = 262,144
   per-module forward + backward: 28 all_reduce 7,340,032 bytes
              as the formulas predict: True; parameters on rank 0: 1,147,456 of 1,245,760
   megatron   forward + backward: 16 all_reduce 4,194,304 bytes
              as the formulas predict: True; parameters on rank 0: 1,147,456 of 1,245,760
              6 steps: loss 9.02 -> 8.58, every step within 1e-4 of one process: True
   sequence   forward + backward: 18 all_gather_into_tensor 4,718,592 bytes, 3 all_reduce 12,288 bytes, 18 reduce_scatter_tensor 4,718,592 bytes
              as the formulas predict: True; parameters on rank 0: 623,168 of 1,245,760
              6 steps: loss 9.02 -> 8.58, every step within 1e-4 of one process: True

2. Pipeline parallelism, 2 ranks, 4 micro-batches of 4 sequences; one micro-batch's activations 65,536 bytes
   GPipe           loss 9.02 -> 8.58, every step within 1e-4 of one process: True; bytes sent per step by each rank 262,144 and 262,144 (formula 262,144)
   1F1B            loss 9.02 -> 8.58, every step within 1e-4 of one process: True; bytes sent per step by each rank 262,144 and 262,144 (formula 262,144)
   Interleaved1F1B loss 9.02 -> 8.58, every step within 1e-4 of one process: True; bytes sent per step by each rank 786,432 and 786,432 (formula 786,432)
   interleaved order on rank 0: 0F0 0F1 2F0 2F1 0F2 2B0 0F3 2B1 2F2 0B0 2F3 0B1 2B2 2B3 0B2 0B3
   interleaved order on rank 1: 1F0 1F1 3F0 3B0 3F1 3B1 1F2 1B0 1F3 1B1 3F2 3B2 3F3 3B3 1B2 1B3

3. The bubble: idle share of the step, simulated with a backward pass of 2 units, against (p - 1)/(m + p - 1)
    p   m   GPipe    1F1B  formula   units   most micro-batches held by a stage: GPipe, 1F1B
    4   1   75.0%   75.0%   75.0%      12   1, 1
    4   4   42.9%   42.9%   42.9%      21   4, 4
    4   8   27.3%   27.3%   27.3%      33   8, 4
    4  32    8.6%    8.6%    8.6%     105   32, 4
   16  16   48.4%   48.4%   48.4%      93   16, 16
   16  32   31.9%   31.9%   31.9%     141   32, 16
   p 4, m 8, held by stages 1 to 4: GPipe [8, 8, 8, 8], 1F1B [4, 3, 2, 1]
   GPipe and 1F1B, p in 2..16, m in 1..64, backward 1 to 3 units: idle share = (p - 1)/(m + p - 1) exactly: True
   PyTorch's interleaved order, p 2, v 2, m 2: idle share 1/5 for backward 1 and 2 units; (p - 1)/(v m + p - 1) = 1/5
   PyTorch's interleaved order, p 2, v 2, m 4: idle share 1/9 for backward 1 and 2 units; (p - 1)/(v m + p - 1) = 1/9
   PyTorch's interleaved order, p 2, v 2, m 8: idle share 1/17 for backward 1 and 2 units; (p - 1)/(v m + p - 1) = 1/17

4. FSDP over 'dp' and tensor parallelism (sequence plan) over 'tp' on a 2 x 2 mesh, 4 ranks
   rank 0: dp group [0, 2], tp group [0, 1], parameters held 311,584
   rank 3: dp group [1, 3], tp group [2, 3], parameters held 311,584
   loss 9.02 -> 8.58, every step within 1e-4 of one process: True
```
:::

Every configuration trained for six steps reproduces the reference's losses, 9.02 to 8.58 over six steps, to within $10^{-4}$ at every step; what differs is the order of float32 additions, not the arithmetic. The three tensor-parallel plans represent the same function but differ in placement and communication: 28 all-reduces, 16, or 18 all-gathers, 18 reduce-scatters and 3 small all-reduces, each count as the example predicted. The first plan incurs 12 extra reductions, an inefficiency that loss alone cannot reveal. The lab counts that plan's messages without running its six-step comparison. Each pipeline rank sends 262,144 bytes per step, four micro-batches of $4\times64\times64$ float32 values, activations from the first rank and gradients from the second. Interleaving triples it: four stages on two ranks put three boundaries between the ranks instead of one.

The simulated timelines idle exactly $(p-1)/(m+p-1)$ of the step under GPipe and 1F1B, for every $p$, $m$ and backward time tried; their peak activation counts differ, 32 micro-batches held against 4 at $p=4$, $m=32$. The row $p=4$, $m=8$ is the pipeline widget's opening state: 33 units, 27.3%, and peaks of 8, 8, 8, 8 against 4, 3, 2, 1. PyTorch's own interleaved order, timed the same way, idles exactly $(p-1)/(vm+p-1)$: $1/9$ of the step at $m=4$, against $1/5$ without interleaving. On the $2\times2$ mesh the tensor-parallel groups are ranks $\{0,1\}$ and $\{2,3\}$, consecutive as the composition section said, and each rank holds 311,584 parameters: a quarter of the matrices and half of the norms' gains, which tensor parallelism replicates and FSDP shards. The simulation does not measure GPU step time. On GPUs the bubble is idle silicon and tensor parallelism's all-reduces are waits; the published layouts above, and Systems for AI's step-time model, are where those costs are counted.

Here is a GPU template for four nodes with eight GPUs each. Use the compute block's definitions up to the "run" section and replace that section with this code. Supply the same corpus on every rank. It combines the dimensions of Llama 3 8B's blocks with this corpus's 8,192-token vocabulary, giving 7,046,696,960 parameters. The mesh groups eight GPUs per tensor-parallel replica. NCCL handles their GPU tensors and gloo handles CPU loss reporting. Each replica gets two sequences per micro-batch, so eight micro-batches across four replicas give 64 sequences per step. The float32 example enables activation checkpointing. Check kernel selection and peak memory on the target node before scaling up.

```python norun
# After the compute block's definitions, started on every node with
#   torchrun --nnodes 4 --nproc_per_node 8 --rdzv-backend c10d --rdzv-endpoint "$HEAD:29500" mesh_train.py
from torch.distributed.fsdp import fully_shard

torch.cuda.set_device(int(os.environ["LOCAL_RANK"]))
dist.init_process_group("cpu:gloo,cuda:nccl")    # CPU tensors, such as train_step's loss, over gloo
mesh = init_device_mesh("cuda", (4, 8), mesh_dim_names=("dp", "tp"))   # tp last: each group is one node
data = prepare_data()
cfg = GPTConfig(vocab=data.tokenizer.get_vocab_size(), context=8192, width=4096, layers=32, heads=32,
                kv_heads=8, hidden=14336, tied=False, rope_base=500000, recompute=True)
tc = TrainConfig(steps=1000, batch_size=8, accum=8)       # 2 sequences per data-parallel replica, 8 micro-batches
torch.manual_seed(0)                              # every rank builds the same model ...
with torch.device("cuda"):                        # ... on its GPU: 28.2 GB of float32 weights before sharding
    model = GPT(cfg)
tensor_parallel(model, mesh["tp"], "sequence")
for block in model.blocks:
    fully_shard(block, mesh=mesh["dp"])           # in float32; Module 6's MixedPrecisionPolicy adds bf16
fully_shard(model, mesh=mesh["dp"])


class OnGPU(Loader):                              # the same batches, on this rank's GPU
    def next_batch(self):
        return tuple(t.cuda(non_blocking=True) for t in super().next_batch())


loader = OnGPU(data.train, tc.batch_size, cfg.context, seed=1, rank=mesh["dp"].get_local_rank(), world_size=4)
with loss_parallel():
    train(model, make_optimizer(model, tc), loader, tc, log_every=10, print_log=dist.get_rank() == 0)
dist.destroy_process_group()
```

## Running the CPU scripts on Linux and macOS {#mac-launch}

Extract the [whole download](pretrain-code.zip) and keep the data files beside the scripts. Use Python 3.12 with a CPU build of PyTorch 2.16 that includes Gloo. In a virtual environment, run these commands in the extracted `pretrain-code` directory.

```sh
python -m pip install numpy torch==2.16.0 tokenizers==0.23.3
python module_07.py
```

Run the entire file from a terminal. The same procedure works for Modules 5, 6, 8 and 12. On macOS the launcher uses [`spawn`](https://docs.python.org/3/library/multiprocessing.html#contexts-and-start-methods) and selects the loopback interface `lo0` for Gloo. Each child imports the file in a fresh interpreter. The worker functions live at module scope so that a child can find them, and the `__main__` guard stops it from launching another group. The parent prepares the tokens once and the workers can reopen the files. On Linux these CPU scripts explicitly request `fork`. Use the separate GPU launch instructions for CUDA.

If the single-process result appears and the first collective fails, check that local processes can communicate over loopback and that `torch.distributed.is_gloo_available()` is true. In Module 8 the injected crash and timeout are deliberate. Check the final recovery report.

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 12](../llm/module_12_EN.html#bill) introduces the four kinds of parallelism, and [Module 19](../llm/module_19_EN.html#extend) explains why long contexts come late in a run and how Llama 3 split its 128K sequences into 32 chunks. [AI Module 8](../ai/module_08_EN.html#s10) derives tensor, pipeline and context parallelism with worked examples and gives the order in which to add them, after [data parallelism and sharding](../ai/module_08_EN.html#s9). [Systems for AI, Module 7](../ai-systems/module_07_EN.html#collectives) costs the collectives this lesson counts and [gives the links' bandwidths](../ai-systems/module_07_EN.html#links); [its Module 8](../ai-systems/module_08_EN.html#communication) turns them into a step time and [compares five layouts](../ai-systems/module_08_EN.html#layouts) of a 13-billion-parameter model; [its Module 5](../ai-systems/module_05_EN.html#flash) shows the online softmax that ring attention reuses across GPUs. In this series, Module 5 builds data parallelism and Module 6 FSDP, the outermost dimension of every layout here; Module 8 launches a job of many nodes; and Module 9 plans the 124M and 1B runs, which need none of this lesson's splits.

## Exercises {#exercises}

:::: exercise Micro-batches for 8,192 GPUs {#ex-7-1} ★
On 8,192 GPUs Llama 3 405B ran 8-way tensor, 16-way pipeline and 64-way data parallelism, with 32 sequences of 8,192 tokens per data-parallel replica per step. With one sequence per micro-batch, what share of the step would plain 1F1B leave idle, and what share interleaved 1F1B with eight chunks per GPU? How many micro-batches would plain 1F1B need to idle less than 10% of the step, and how many tokens would a step then hold?
::: solution
With $m=32$ and $p=16$, plain 1F1B idles $15/47=31.9\%$ of the step, and interleaving eight chunks $15/(8\times32+15)=15/271=5.5\%$. Plain 1F1B idles less than a tenth when $(p-1)/(m+p-1)<1/10$, that is $m>9(p-1)=135$: 136 micro-batches, $136\times64=8{,}704$ sequences and 71,303,168 tokens a step, 4.25 times Llama 3's 16,777,216. A larger batch is no free choice ([Foundation Models, Module 11](../llm/module_11_EN.html#batch) sets the critical batch), so interleaving buys the small bubble instead, at eight times the point-to-point traffic on a middle rank. With 1F1B the first stage would still hold at most 16 micro-batches, whatever $m$ is.
```check
rounds(Rational(15, 47)*100, "31.9")
same(8*32 + 15, 271)
rounds(Rational(15, 271)*100, "5.5")
m71_ = symbols("m71_", positive=True)
same(solve(Eq(15/(m71_ + 15), Rational(1, 10)), m71_)[0], 135)
same(9*15, 135)
holds(Rational(15, 136 + 15) < Rational(1, 10))
holds(Rational(15, 135 + 15) >= Rational(1, 10))
same(136*64, 8704)
same(8704*8192, 71303168)
same(16*1024*1024, 16777216)
same(Rational(71303168, 16777216), Rational(425, 100))
```
:::
::::

:::: exercise Tensor parallelism for the 124M model? {#ex-7-2} ★★
Module 9 trains the 124M model ($L=12$, $d=768$, $h=12$, $N=123{,}587{,}328$) with plain data parallelism on one node of 8 H100s, at 512 sequences of 1,024 tokens per step and 0.142 s per step. Which nontrivial degrees of tensor parallelism allow equal splits while using every GPU in the node? Take 4-way tensor and 2-way data parallelism: how many bytes does each GPU send per step for tensor parallelism, in bf16, against data parallelism's all-reduce of the fp32 gradients in the plan? How long would the tensor-parallel bytes take on NVLink at 450 GB/s?
::: solution
The degree must divide the 12 heads, which allows 2, 3, 4, 6 and 12, and the node's 8 GPUs, so that the data-parallel degree $8/t$ is whole: 2 or 4. Three and 6 would leave GPUs idle, and would split SwiGLU's 2,048 hidden units unevenly; 8 does not divide the heads. With 4-way tensor and 2-way data parallelism, each tensor-parallel group trains 256 of the 512 sequences per step, 262,144 tokens, and each GPU sends $8\times262{,}144\times768\times\tfrac34$ values of 2 bytes in each of the 12 blocks: 28,991,029,248 bytes, 29.0 GB. Data parallelism over all 8 GPUs sends $2\times\tfrac78\times4N=865{,}111{,}296$ bytes, 0.865 GB, per GPU per step, so tensor parallelism would send 33.5 times as much. On NVLink its bytes take 64.4 ms, 45% of the plan's 0.142 s step, if communication does not overlap computation. The model's whole training state, 1.98 GB in Module 9, fits one GPU, so splitting the state offers little benefit in this plan.
```check
divisors12_ = [t0_ for t0_ in range(1, 13) if 12 % t0_ == 0]
holds(divisors12_ == [1, 2, 3, 4, 6, 12])
holds([t0_ for t0_ in divisors12_ if t0_ > 1 and 8 % t0_ == 0] == [2, 4])
holds(2048 % 3 != 0 and 12 % 8 != 0)
same(512//2*1024, 262144)
tp124_ = 8*262144*768*Rational(3, 4)*2*12
same(tp124_, 28991029248)
rounds(tp124_/10**9, "29.0")
dp124_ = 2*Rational(7, 8)*4*123587328
same(dp124_, 865111296)
rounds(dp124_/10**9, "0.865")
rounds(tp124_/dp124_, "33.5")
rounds(tp124_/Rational(450*10**9)*1000, "64.4")
rounds(tp124_/Rational(450*10**9)/Rational(142, 1000)*100, "45")
rounds(16*123587328/Rational(10**9), "1.98")
```
:::
::::

:::: exercise Balancing causal context parallelism {#ex-7-3} ★★★
Assume $T$ is divisible by $2c$. Under the causal mask, query $q$ attends to keys $1,\dots,q$. (a) Cut a sequence of $T$ tokens into $c$ contiguous pieces of $n=T/c$ tokens and give piece $i$, counted from 0, to GPU $i$. Count the query–key pairs GPU $i$ computes, and show that over all GPUs they add up to $T(T+1)/2$. (b) Cut it instead into $2c$ chunks of $k=n/2$ tokens and give GPU $i$ chunks $i$ and $2c-1-i$, as Llama 3 and PyTorch's `context_parallel` do. Show that every GPU then computes exactly the same number of pairs. (c) For Llama 3's long-context stage, $T=131{,}072$ and $c=16$, what share of the time would the GPUs spend working with contiguous pieces, if each waits for the busiest? (d) Show that a ring, in which each GPU receives the others' $c-1$ blocks of keys and values one after another, delivers to each GPU the same number of values as an all-gather.
::: solution
(a) Piece $i$'s $n$ queries attend to all $in$ keys of the earlier pieces, and among themselves to $1+2+\dots+n=n(n+1)/2$ keys: $in^2+n(n+1)/2$ pairs. Summed over $i=0,\dots,c-1$ this is $n^2c(c-1)/2+cn(n+1)/2=(cn)^2/2+cn/2=T(T+1)/2$. The busiest GPU, the last, computes $(c-1)n^2+n(n+1)/2$, about $2c-1$ times the first GPU's $n(n+1)/2$.
(b) Chunk $j$ of $k$ tokens computes $jk^2+k(k+1)/2$ pairs, so GPU $i$ computes $(i+2c-1-i)k^2+k(k+1)=2ck^2+k$, the same for every $i$, and $c$ of them make $(2ck)^2/2+2ck/2=T(T+1)/2$ again.
(c) With $n=8{,}192$ the last GPU computes $15\times8{,}192^2+8{,}192\times8{,}193/2=1{,}040{,}191{,}488$ pairs, against an average of $T(T+1)/(2c)=536{,}875{,}008$. If time is proportional to the number of allowed pairs and all GPUs wait for the busiest, the GPUs are busy on average 51.6% of the time. With head and tail chunks, $k=4{,}096$, each computes $32\times4{,}096^2+4{,}096=536{,}875{,}008$ pairs, exactly the average.
(d) Each block holds the keys and values of $T/c$ tokens, $2(T/c)\,d_{kv}$ values per sequence, so $c-1$ of them are $(c-1)/c\times2T\,d_{kv}$, exactly what an all-gather leaves each GPU to receive. The two methods differ in when the values arrive and how many a GPU holds at once, not in how many cross.
```check
i_, n_, c_, k_ = symbols("i_ n_ c_ k_", positive=True, integer=True)
contig_ = i_*n_**2 + n_*(n_ + 1)/2
same(simplify(summation(contig_, (i_, 0, c_ - 1)) - (c_*n_)*(c_*n_ + 1)/2), 0)
chunk_ = lambda j0_: j0_*k_**2 + k_*(k_ + 1)/2
same(simplify(chunk_(i_) + chunk_(2*c_ - 1 - i_) - (2*c_*k_**2 + k_)), 0)
same(simplify(c_*(2*c_*k_**2 + k_) - (2*c_*k_)*(2*c_*k_ + 1)/2), 0)
same(131072//16, 8192)
slow_ = 15*8192**2 + 8192*8193//2
same(slow_, 1040191488)
mean_ = Rational(131072*131073, 2*16)
same(mean_, 536875008)
rounds(mean_/slow_*100, "51.6")
same(32*4096**2 + 4096, 536875008)
dkv0_, T0_ = symbols("dkv0_ T0_", positive=True)
same(simplify((c_ - 1)*2*(T0_/c_)*dkv0_ - (c_ - 1)/c_*2*T0_*dkv0_), 0)
same(limit(((c_ - 1)*n_**2 + n_*(n_ + 1)/2)/(n_*(n_ + 1)/2), n_, oo), 2*c_ - 1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does conventional tensor parallelism usually stay inside a node?
- [ ] Its collectives only work over NVLink
- [x] It all-reduces activations in every block, with each result awaited, and its bytes grow with the tokens
- [ ] It shards the optimiser state, which must stay local
> For a Llama 3 70B layer the all-reduces cost 13.6% of the compute on NVLink and 122% over a 50 GB/s network.

? What does 1F1B change compared with GPipe?
- [ ] It removes the bubble
- [ ] It halves the bubble
- [x] It keeps the bubble but holds the activations of at most $p$ micro-batches instead of $m$
> Both idle $(p-1)/(m+p-1)$ of the step; at $p=4$ and $m=32$ the first stage holds at most 4 micro-batches under 1F1B and 32 under GPipe. Interleaving is what shrinks the bubble.

? Why does the compute block's pipeline use untied embeddings?
- [ ] Tied embeddings cannot be trained in float32
- [x] The embedding lives on the first stage and the output layer on the last, so a shared matrix would need its two gradients summed between them, which the PyTorch schedules used here do not do automatically
- [ ] Untied embeddings make the model faster
> Megatron-LM keeps them tied by holding a copy on the last stage and all-reducing the two copies' gradients each step.
```
