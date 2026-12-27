---
title: From NumPy to PyTorch
part: 1
minutes: 90
needs: Foundation Models and Pre-training, Modules 4 and 5; Python
lead: Rebuild Foundation Models' toy decoder with PyTorch's tensors, autograd and modules, show that it is the same model, and set up the optimiser, the schedule and the seeds the rest of the series builds on.
goals:
  - Port a NumPy model to tensors, autograd and `nn.Module`, and check the port against the original: the same loss to within two units in the last place of float64 at initialisation, and Module 5's 2.479 bits after training
  - Set up AdamW with parameter groups and a learning-rate schedule written as a function of the step; the series' 124M model decays 84,934,656 of its 123,587,328 parameters, 68.7%
  - Make a run repeat bit for bit on one machine, and know what to compare across machines, thread counts and precisions: losses, not float32 weights
---

Foundation Models and Pre-training trains its decoders in NumPy, with every gradient written out by hand ([Foundation Models, Module 5](../llm/module_05_EN.html#training)). That is the right way to see what training does and the wrong way to run it: every new layer needs a new backward pass, NumPy runs on the CPU, and a model of 124 million parameters needs GPUs. Teams that pretrain use a framework, and this series uses PyTorch, version 2.16. This lesson ports Module 5's two-block decoder to PyTorch twice, first line by line and then as the class the rest of the series trains, the project's `GPT`, and checks each port against the NumPy original: the same weights must give the same loss and the same gradients, and training must reach Module 5's 2.479 bits. Along the way it sets up what every later lesson keeps: AdamW with parameter groups, a schedule written as a function of the step, and the seed and the single thread that make a run repeat exactly. From here on, each lesson changes one thing, the data, the speed, the model or the number of devices, against a reference known to be right.

## Tensors, modules and autograd {#tensors}

A **tensor** is PyTorch's array: numbers with a shape, a **dtype** and a **device**. Most NumPy code carries over as it is: `@`, broadcasting, indexing and reductions behave alike, with `dim=` where NumPy says `axis=`. `torch.from_numpy(a)` wraps a NumPy array without copying, so the two share memory, while `torch.tensor(a)` copies. The defaults differ. NumPy computes in float64; PyTorch creates floating-point tensors, and the parameters of its layers, in float32 (`torch.get_default_dtype()`), but a tensor made from a NumPy array keeps the array's dtype. Mixing the two fails loudly: a float32 `nn.Linear` given float64 inputs raises "mat1 and mat2 must have the same dtype". Training runs in float32, with the matrix products in bf16 once Module 3 makes it fast. A port is checked in float64, where rounding is too small to hide a bug.

The device says where the numbers live and where operations on them run: `"cpu"`, `"cuda"` for an NVIDIA GPU, or `"meta"`, which keeps shapes and dtypes but no data, so a model of any size can be built and counted without memory; OLMo 2's training configuration builds its model there first (`init_device: meta`). `model.to(device)` moves a module's parameters and buffers in place and returns the module; a tensor's `.to(device)` returns a copy. All the operands of an operation must be on one device. Two things change on a GPU. Its operations are **asynchronous**: PyTorch queues each kernel and returns at once, and waits only when a result must come back to the CPU, as at `loss.item()` ([Systems for AI, Module 6](../ai-systems/module_06_EN.html#timers) shows how to time such code). And on NVIDIA GPUs since Ampere, float32 matrix products can run on **TF32** tensor cores, which round the inputs to 10 bits of fraction. PyTorch leaves that off for matrix products by default; `torch.backends.cuda.matmul.fp32_precision = "tf32"` turns it on (the API PyTorch's notes now recommend; nanoGPT's older `torch.backends.cuda.matmul.allow_tf32 = True` does the same).

```python norun
device = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(0)
model = GPT(GPTConfig()).to(device)       # moves the parameters and buffers; returns the same module
x, y = x.to(device), y.to(device)         # a tensor's .to() returns a copy on that device
loss = F.cross_entropy(model(x).flatten(0, 1), y.flatten())   # queued on the GPU; returns at once
loss.backward()
print(loss.item())                        # waits for the GPU, then copies one number to the CPU
```

A model is an `nn.Module`. Assigning a parameter (`nn.Parameter`) or another module to an attribute in `__init__` registers it, and `parameters()`, `named_parameters()`, `.to()` and `state_dict()` then find it wherever it sits in the tree of modules. The project's `GPT`, copied from `core.py` into the compute block below, is such a tree of `Embedding`, `Linear` and `Block` modules, and its parameters are named by their place in it: `blocks.0.attn.wq.weight` is the first block's query matrix. A **state dict** maps each name to its tensor. It holds the parameters and the persistent **buffers**, tensors a module keeps that are not trained, but not buffers registered with `persistent=False`, such as the core's RoPE tables, which are recomputed from the configuration. `load_state_dict` copies tensors in by name; it refuses a missing or unexpected name unless told `strict=False`, and a wrong shape always.

Three conventions differ from Module 5's code. `nn.Linear(n_in, n_out)` stores its matrix as $n_{\rm out}\times n_{\rm in}$ and computes $y=xW^\top+b$, where Module 5 stores $n_{\rm in}\times n_{\rm out}$ and computes $xW$, so a ported matrix is transposed. `load_state_dict` catches a forgotten transpose of a $32\times64$ matrix by its shape, but not of a square one such as a $32\times32$ query matrix, which loads and then computes something else. `nn.Embedding(V, d)` stores $V\times d$, as Module 5's $E$ does, and is not transposed. And a matrix that two modules share, such as a tied embedding, is one parameter: `named_parameters()` lists it once, under the first name it was given.

::: example Where Module 5's weights go
Module 5's decoder has $V=33$ words, width $d=32$, context $T=16$, an MLP of width 64 and two blocks. A block holds four $32\times32$ attention matrices, $W_1$ of $32\times64$ with its bias of 64, and $W_2$ of $64\times32$ with its bias of 32: 8,288 numbers. With the embedding $E$ ($33\times32$), the positions $P$ ($16\times32$), the output matrix $U$ ($32\times33$) and its bias of 33, the model has 19,233 parameters in 20 arrays. Configured as this decoder, the project's `GPT` has the same 19,233 numbers in the 20 tensors of its state dict: $E$ becomes `tok_emb.weight` as it is, and the first block's $W_1$ becomes `blocks.0.mlp.w1.weight`, of shape $64\times32$, its transpose. In float64 the weights take 153,864 bytes, and AdamW keeps two moments of 19,233 numbers each beside them, 38,466 numbers.
```check
V5_, d5_, T5_, f5_ = 33, 32, 16, 64
blk5_ = 4*d5_*d5_ + d5_*f5_ + f5_ + f5_*d5_ + d5_
same(blk5_, 8288)
same(V5_*d5_ + T5_*d5_ + d5_*V5_ + V5_ + 2*blk5_, 19233)
same(4 + 2*8, 20)
same(19233*8, 153864)
same(2*19233, 38466)
```
:::

**Autograd** replaces Module 5's backward pass. Every operation on a tensor that requires gradients, as every `nn.Parameter` does, adds a node to a graph and keeps what its derivative will need. `loss.backward()` walks that graph from the loss back to the parameters, applying the chain rule at each node, which is reverse-mode automatic differentiation ([AI Module 2](../ai/module_02_EN.html#s4)), and adds each parameter's gradient into its `.grad`. That is what Module 5's `loss_and_grads` and `block_backward` compute, from the same kind of cached values, without the hand derivation and the finite-difference check that guards it: what runs is what is differentiated. Three habits follow. Gradients **accumulate**: a second `backward()` adds to `.grad` rather than replacing it, which is how gradient accumulation works (Module 3) and why every step begins with `opt.zero_grad()`. Evaluation runs under `torch.no_grad()`, which records nothing and keeps nothing. And a value taken out of the graph, for logging or for NumPy, leaves through `.detach()` or `.item()`.

::: example What backward() keeps
For a batch of 32 sequences of 16 tokens, 512 positions, each of Module 5's blocks caches nine arrays for its backward pass: its input, $q$, $k$, $v$, the attention output and the stream after attention ($512\times32=16{,}384$ numbers each), the attention weights ($32\times16\times16=8{,}192$), and the MLP's pre-activation $z$ and its ReLU output $r$ ($512\times64=32{,}768$ each): 172,032 numbers. With the last block's output and the log-probabilities, $512\times33=16{,}896$, the backward pass reads 377,344 numbers, 3,018,752 bytes in float64. Autograd keeps 2,502,920 bytes, as the compute block counts. Per block it keeps the same tensors except $z$, 139,264 numbers, because the ReLU's derivative needs only where its output is positive, which the output itself shows. It adds the causal mask, 256 one-byte entries shared by both blocks; the token ids and the targets, 512 integers of 8 bytes each; and an 8-byte scalar that the loss saves.
```check
bt_ = 32*16
same(bt_*32, 16384)
same(32*16*16, 8192)
same(bt_*64, 32768)
blkc_ = 6*bt_*32 + 32*16*16 + 2*bt_*64
same(blkc_, 172032)
same(bt_*33, 16896)
same(2*blkc_ + bt_*32 + bt_*33, 377344)
same(377344*8, 3018752)
blka_ = blkc_ - bt_*64
same(blka_, 139264)
same(8*(2*blka_ + bt_*32 + bt_*33) + 16*16 + 2*bt_*8 + 8, 2502920)
```
:::

## AdamW, parameter groups and the schedule {#optimiser}

`torch.optim.AdamW` is Module 5's optimiser. In PyTorch 2.16's source (`torch/optim/adam.py`, which `AdamW` runs with decoupled weight decay), a step multiplies each parameter by $1-\eta\lambda$, updates the moments $m$ and $v$ with the new gradient, corrects them for starting at zero, and subtracts the Adam step:
$$
\theta\leftarrow\theta(1-\eta\lambda)-\frac{\eta\,\hat m}{\sqrt{\hat v}+\epsilon}.
$$
That is [Module 5's update](../llm/module_05_EN.html#adamw), $\theta\leftarrow\theta-\eta(\hat m/(\sqrt{\hat v}+\epsilon)+\lambda\theta)$, rearranged: the decoupled weight decay of Loshchilov and Hutter (2019). Two consequences matter. The defaults are not pretraining's: `betas=(0.9, 0.999)` and `weight_decay=0.01`, where pretraining runs commonly use $\beta_2=0.95$ and $\lambda=0.1$, so set every argument. And the decay is multiplied by the learning rate: $\lambda=0.1$ at $\eta=3\times10^{-3}$ shrinks a weight by $3\times10^{-4}$ a step, and less as the schedule brings $\eta$ down. For each parameter the optimiser keeps its **state**, the two moments and a step count, which `opt.state_dict()` returns for a checkpoint: 8 more bytes per parameter in float32, beside the weight's 4.

An optimiser takes a list of **parameter groups**, each a dict of parameters and of options that override the defaults for them. Pretraining uses two groups, with weight decay and without, and codebases draw the line in different places:

| Code | Decayed | Not decayed |
|---|---|---|
| Module 5, nanoGPT | every matrix, embeddings included | biases, norm gains |
| minGPT, this series | matrices of linear layers | biases, gains, embeddings |
| OLMo 2 7B | matrices of linear layers, norm gains | embeddings |

Most code leaves gains and biases out: decay pulls a parameter towards 0, while a norm gain's neutral value is 1, and both are a tiny share of the parameters. OLMo 2's configuration decays its norm gains all the same (`decay_norm_and_bias: true`). Embeddings are the real choice. nanoGPT's `configure_optimizers` decays every tensor of two or more dimensions, "all weight tensors in matmuls + embeddings", while its predecessor minGPT leaves `nn.Embedding` out. OLMo 2 (Team OLMo and others, 2024) stopped decaying embeddings and says why: decay shrank the token embeddings until they were very small, and since a layer norm's Jacobian is inversely proportional to the norm of its input, which in the first layers is mostly the embedding, small embeddings made large gradients there. Their run with decayed embeddings had more spikes, a spike score of 0.16 against 0.092 without. The core's docstring adds a second reason, for the table that embeds the input: AdamW decays every row at every step, while a row's gradient is non-zero only in steps whose batch contains its token, so a rare token's row is decayed far more often than it learns (Exercise 1.3). With tied embeddings, the core treats the shared matrix as an embedding and does not decay it; nanoGPT decays it.

::: example The parameter groups of the 124M model
The series' 124M model has 12 blocks, each with four attention matrices of $768\times768$ and three SwiGLU matrices of $768\times2{,}048$: 84 matrices holding 84,934,656 parameters, which the core decays. It does not decay the tied embedding, $50{,}304\times768=38{,}633{,}472$, or the 25 RMSNorm gains of 768, two per block and a final one, 19,200 in all: 26 tensors and 38,652,672 parameters. So 68.7% of the model is decayed. Under nanoGPT's rule the embedding would be decayed too, 123,568,128 parameters or 99.98%. The compute block builds the model on the meta device and counts the same.
```check
same(12*(4*768*768 + 3*768*2048), 84934656)
same(12*(4 + 3), 84)
same(50304*768, 38633472)
same((2*12 + 1)*768, 19200)
same(1 + 25, 26)
same(38633472 + 19200, 38652672)
same(84934656 + 38652672, 123587328)
rounds(Rational(84934656, 123587328)*100, "68.7")
same(84934656 + 38633472, 123568128)
rounds(Rational(123568128, 123587328)*100, "99.98")
```
:::

The learning rate changes every step. PyTorch's scheduler objects, in `torch.optim.lr_scheduler`, change it for you; the core instead writes a schedule as a plain function of the step that returns a multiple of the peak rate, `wsd` (warmup, stable, decay) or `cosine`, the shapes of [Foundation Models, Module 11](../llm/module_11_EN.html#schedules), and sets every group's `lr` from it at the start of each step, as nanoGPT does. The difference shows on resume. The function's only state is the step number, which a checkpoint holds anyway (Module 2); a scheduler object has its own state, and an order of calls to get right. `LambdaLR` wrapped around the same function gives the same rates, as the compute block checks, if `scheduler.step()` follows `opt.step()` once per optimiser step. Called before it, it skips the first rate, and PyTorch warns; called once per micro-batch, it runs as many times too fast as there are micro-batches. Its `state_dict()` saves the step count, but saves the function only if it is a callable object, not a plain function or a lambda.

```python norun
for step in range(start, tc.steps):     # the core: the rate is a function of the step
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    ...                                 # forward, backward, clipping
    opt.step()

sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: wsd(s, tc.steps, tc.warmup, tc.decay_frac))
for step in range(tc.steps):            # PyTorch's scheduler object: the same rates
    ...
    opt.step()
    sched.step()                        # after opt.step(), once per optimiser step
```

::: example Five learning rates
The core's default run, `TrainConfig()`, has 300 steps, a peak of $3\times10^{-3}$, 30 warmup steps and a decay over the last 20%, 60 steps. Counting steps from 1, as the logs do, step $s$ of the warmup runs at $s/30$ of the peak: $10^{-4}$ at step 1 and the peak at step 30. The decay starts after step 240: step $s$ then runs at $(301-s)/60$ of the peak, so step 241 still has the peak, step 242 has $2.95\times10^{-3}$, step 270 $1.55\times10^{-3}$ and step 300 $5\times10^{-5}$. The rate never reaches zero; the step after the last would.
```check
pk_ = Rational(3, 1000)
same(pk_*Rational(1, 30), Rational(1, 10000))
same(300 - round(Rational(2, 10)*300), 240)
same(Rational(301 - 241, 60), 1)
same(pk_*Rational(301 - 242, 60), Rational(295, 100000))
same(pk_*Rational(301 - 270, 60), Rational(155, 100000))
same(pk_*Rational(301 - 300, 60), Rational(5, 100000))
same(Rational(301 - 301, 60), 0)
```
:::

## Seeds, threads and what to compare {#determinism}

A run is **reproducible** when it gives the same numbers, bit for bit, every time it runs on the same machine with the same software. That is worth having: a change whose effect is smaller than the noise between runs shows only against an exact baseline, and an exact resume (Module 2) can be tested only against an uninterrupted run. Three things decide it.

The first is random numbers. `torch.manual_seed(s)` seeds PyTorch's generator on the CPU and on every GPU; Python's `random` and NumPy have their own. The core seeds PyTorch immediately before building a model, because the initial weights are the generator's next draws: one extra draw beforehand shifts every weight, as the compute block shows. Data order and sampling use generators of their own, a `numpy.random.Generator` in the loader and a `torch.Generator` in `generate`, whose state can be saved with the checkpoint (Module 2). In a run of several processes every rank must build the same model: DDP broadcasts rank 0's weights when it wraps the model, but FSDP2 does not (Modules 5 and 6).

The second is the order of additions. Floating-point addition is not associative: the same numbers added in another order can round differently ([Systems for AI, Module 2](../ai-systems/module_02_EN.html#ai)). PyTorch's CPU kernels, and the matrix libraries beneath them, divide large sums among threads, so the order depends on the number of threads. When the project's core was written, 30 steps of its default model on the machine that checks this series ended at a loss of 7.38393 with one thread, 7.38499 with two and 7.38494 with four: each repeatable, all different, while four threads trained 2.5 to 3 times as fast. So the core calls `torch.set_num_threads(1)` on import, and its checked examples run on one thread. On a GPU the threads number in the thousands, and some kernels are nondeterministic, many because they add with atomic operations whose order changes from run to run; PyTorch's documentation lists, among others, the backward pass of FlashAttention, `index_add_` and the gradient of `nn.Embedding` on CUDA. `torch.use_deterministic_algorithms(True)` makes PyTorch use deterministic kernels where they exist, more slowly, and raise an error where they do not.

The third is the machine. PyTorch's notes promise no more than this: results are not guaranteed to match across releases or platforms, or between CPU and GPU, even with the same seeds. Even single-threaded CPU code picks kernels for the processor's instruction set, and different kernels add in different orders.

::: example Two sums in float32
In float32 the numbers next to $2^{24}=16{,}777{,}216$ are 2 apart, so $2^{24}+1$ falls halfway between two of them and rounds to the even one, $2^{24}$ itself. Added from left to right, $2^{24}+1+1$ gives 16,777,216; added as $2^{24}+(1+1)$, as a thread that sums its own share first would, it gives 16,777,218. float64 has the same flaw, only at $2^{53}$, $2^{29}=536{,}870{,}912$ times further out.
```check
import struct
def f32_(x0_):
    return struct.unpack("f", struct.pack("f", x0_))[0]
big_ = float(2**24)
holds(big_ == 16777216)
holds(f32_(big_ + 2) - big_ == 2)
holds(f32_(big_ + 1) == big_)
holds(f32_(f32_(big_ + 1) + 1) == 16777216)
holds(f32_(big_ + f32_(1 + 1)) == 16777218)
same(2**53 // 2**24, 536870912)
same(2**29, 536870912)
holds(float(2**53) + 1 + 1 == float(2**53))
holds(float(2**53) + (1 + 1) == float(2**53) + 2)
```
:::

So this series compares in three ways. On one machine, bit for bit (`torch.equal`): a resumed run must match an uninterrupted one exactly. Between two implementations, in float64, where a port that agrees to a few **units in the last place**, the spacing of floating-point numbers at the value compared, is the same computation. Across precisions, thread counts, machines and numbers of processes, by the loss, with a tolerance, and never by float32 weights after training.

::: example One unit in the last place
Module 5's loss at initialisation, 3.515 nats, lies between 2 and 4, where float64's numbers are $2^{-51}\approx4.4\times10^{-16}$ apart and float32's $2^{-22}\approx2.4\times10^{-7}$ apart. A port whose loss differs from NumPy's by two units in the last place, $8.9\times10^{-16}$, has done the same arithmetic in a slightly different order. A difference of $10^{-6}$ in float64 would be a bug, even though it is invisible at three decimals; in float32 it would be four units, and say nothing.
```check
holds(2 <= 3.515286887891 < 4)
rounds(Float(2)**-51*10**16, "4.4")
rounds(Float(2)**-22*10**7, "2.4")
rounds(2*Float(2)**-51*10**16, "8.9")
rounds(Float(10)**-6/Float(2)**-22, "4")
```
:::

::: compute Module 5 in PyTorch
Run Module 5's NumPy decoder and its 1,000-step training run as published. Port the decoder to PyTorch twice in float64, first line by line and then as the project's `GPT` configured as Module 5's decoder, and compare each with NumPy: the loss and every gradient on one batch at initialisation, then the held-out loss and the weights after Module 5's 1,000 steps of AdamW on the same batches. Train the project's model again in float32, and once more with the core's own parameter groups. On the way, count what autograd keeps, test the seed, count the series' 124M model and its parameter groups on the meta device, and check the core's schedule against `LambdaLR`. The block copies from `core.py`, unchanged, the model (`GPTConfig` to `GPT`), `TrainConfig`, the schedules `wsd` and `cosine`, `learning_rate` and `make_optimizer`; later lessons copy more of the core and say what they change.

First, Module 5 as it stands, without its gradient check, its one-block model, its agreement test and its samples:

```python
import math
import random

import numpy as np

# Foundation Models, Module 5, unchanged: the synthetic language, the decoder and its hand-written backward pass
NOUNS = [("cat", "cats"), ("dog", "dogs"), ("bird", "birds"), ("fox", "foxes"),
         ("hen", "hens"), ("bee", "bees"), ("frog", "frogs"), ("mouse", "mice")]
ADJECTIVES = ["small", "red", "big", "quiet"]
VERBS = [("sees", "see"), ("chases", "chase"), ("likes", "like"), ("follows", "follow")]
DETERMINERS = (("the", "a"), ("the", "some"))         # singular, plural
P_ADJ, P_NEAR = 1 / 3, 1 / 4                          # another adjective; a "near" phrase


def noun_phrase(rng, out):
    plural = rng.random() < 0.5
    out.append(rng.choice(DETERMINERS[plural]))
    while rng.random() < P_ADJ:
        out.append(rng.choice(ADJECTIVES))
    out.append(rng.choice(NOUNS)[plural])
    return plural


def sentence(rng):
    out = []
    plural = noun_phrase(rng, out)                    # the subject
    if rng.random() < P_NEAR:
        out.append("near")
        noun_phrase(rng, out)
    out.append(rng.choice(VERBS)[plural])             # agrees with the subject
    noun_phrase(rng, out)                             # the object
    return out + ["."]


rng = random.Random(0)
train = [w for _ in range(20000) for w in sentence(rng)]
test = [w for _ in range(2000) for w in sentence(rng)]
words = sorted(set(train))
index = {w: i for i, w in enumerate(words)}
train_ids, test_ids = np.array([index[w] for w in train]), np.array([index[w] for w in test])
V, T, d, f = len(words), 16, 32, 64                   # vocabulary, context, width, MLP width


def init(layers, seed=0):
    gen = np.random.default_rng(seed)
    p = dict(E=gen.normal(0, 0.1, (V, d)), P=gen.normal(0, 0.1, (T, d)),
             U=gen.normal(0, 1 / math.sqrt(d), (d, V)), c=np.zeros(V))
    for l in range(layers):
        for name, (rows, cols) in dict(Wq=(d, d), Wk=(d, d), Wv=(d, d), Wo=(d, d), W1=(d, f), W2=(f, d)).items():
            p[f"{l}{name}"] = gen.normal(0, 1 / math.sqrt(rows), (rows, cols))
        p[f"{l}b1"], p[f"{l}b2"] = np.zeros(f), np.zeros(d)
    return p


def block(p, l, x):
    """One block: causal attention, then an MLP, each added to the residual stream."""
    n = x.shape[1]
    q, k, v = x @ p[f"{l}Wq"], x @ p[f"{l}Wk"], x @ p[f"{l}Wv"]
    s = np.where(np.triu(np.ones((n, n), dtype=bool), 1), -np.inf, q @ k.transpose(0, 2, 1) / math.sqrt(d))
    a = np.exp(s - s.max(-1, keepdims=True))
    a /= a.sum(-1, keepdims=True)
    o = a @ v
    x1 = x + o @ p[f"{l}Wo"]
    z = x1 @ p[f"{l}W1"] + p[f"{l}b1"]
    r = np.maximum(z, 0)
    return x1 + r @ p[f"{l}W2"] + p[f"{l}b2"], (x, q, k, v, a, o, x1, z, r)


def block_backward(p, l, cache, dout, g):
    """Gradients of one block's weights, given the gradient at its output; returns the gradient at its input."""
    x, q, k, v, a, o, x1, z, r = cache
    g[f"{l}W2"], g[f"{l}b2"] = np.einsum("btf,btd->fd", r, dout), dout.sum((0, 1))
    dz = (dout @ p[f"{l}W2"].T) * (z > 0)
    g[f"{l}W1"], g[f"{l}b1"] = np.einsum("btd,btf->df", x1, dz), dz.sum((0, 1))
    dx1 = dout + dz @ p[f"{l}W1"].T
    g[f"{l}Wo"] = np.einsum("btd,bte->de", o, dx1)
    do = dx1 @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)   # back through the softmax
    dq, dk = ds @ k, ds.transpose(0, 2, 1) @ q
    for name, grad in (("Wq", dq), ("Wk", dk), ("Wv", dv)):
        g[f"{l}{name}"] = np.einsum("btd,bte->de", x, grad)
    return dx1 + dq @ p[f"{l}Wq"].T + dk @ p[f"{l}Wk"].T + dv @ p[f"{l}Wv"].T


def forward(p, X):
    x = p["E"][X] + p["P"][:X.shape[1]]
    caches = []
    for l in range(sum(name.endswith("Wq") for name in p)):
        x, cache = block(p, l, x)
        caches.append(cache)
    logits = x @ p["U"] + p["c"]
    logp = logits - logits.max(-1, keepdims=True)
    return logp - np.log(np.exp(logp).sum(-1, keepdims=True)), (X, x, caches)


def loss_and_grads(p, X, Y):
    logp, (X, x, caches) = forward(p, X)
    loss = -np.take_along_axis(logp, Y[..., None], -1).mean()
    dl = np.exp(logp)                                 # softmax minus one-hot, averaged
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T - 1, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)


def held_out_bits(p):                                 # positions with at least 8 tokens of context
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def train_model(layers, steps=1000, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = [held_out_bits(p)]
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return p, curve


p0 = init(2)                                          # Module 5's larger model: two blocks
X, Y = batch(train_ids, 32, np.random.default_rng(1))
np_loss, np_grads = loss_and_grads(p0, X, Y)
logp, (_, x_last, caches) = forward(p0, X)
kept = sum(a.nbytes for cache in caches for a in cache) + x_last.nbytes + logp.nbytes
print(f"Module 5's decoder: {len(p0)} arrays, {sum(w.size for w in p0.values()):,} parameters, {p0['E'].dtype}")
print(f"loss on a batch of 32 sequences of 16 tokens: {np_loss:.12f} nats; its backward pass reads {kept:,} bytes of caches")
p_np, curve_np = train_model(2)                       # Module 5's run: 1,000 steps of AdamW
print("held-out bits per token after 0, 100, 300 and 1000 steps:", "  ".join(f"{c:.3f}" for c in curve_np))
```
```output
Module 5's decoder: 20 arrays, 19,233 parameters, float64
loss on a batch of 32 sequences of 16 tokens: 3.515286887891 nats; its backward pass reads 3,018,752 bytes of caches
held-out bits per token after 0, 100, 300 and 1000 steps: 5.070  2.807  2.520  2.479
```

The line-by-line port: the same arrays as `nn.Parameter`s in a `ParameterDict`, the forward pass written with tensor operations, and no backward pass at all. A saved-tensor hook records what autograd keeps:

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere


class ToyDecoder(nn.Module):
    """Module 5's decoder with tensors: the same parameter names and shapes (inputs times weights)."""

    def __init__(self, p, dtype=torch.float64):
        super().__init__()
        self.p = nn.ParameterDict({name: nn.Parameter(torch.tensor(w, dtype=dtype)) for name, w in p.items()})
        self.layers = sum(name.endswith("Wq") for name in p)

    def forward(self, X):
        p, n = self.p, X.shape[1]
        x = p["E"][X] + p["P"][:n]
        future = torch.triu(torch.ones(n, n, dtype=torch.bool), 1)   # True where the key comes after the query
        for l in range(self.layers):
            q, k, v = x @ p[f"{l}Wq"], x @ p[f"{l}Wk"], x @ p[f"{l}Wv"]
            s = (q @ k.transpose(1, 2) / math.sqrt(d)).masked_fill(future, float("-inf"))
            x = x + torch.softmax(s, dim=-1) @ v @ p[f"{l}Wo"]
            x = x + torch.relu(x @ p[f"{l}W1"] + p[f"{l}b1"]) @ p[f"{l}W2"] + p[f"{l}b2"]
        return x @ p["U"] + p["c"]   # logits


def lm_loss_of(model, X, Y):
    """Mean next-token cross-entropy, in nats, of a batch of NumPy token ids."""
    logits = model(torch.from_numpy(X))
    return F.cross_entropy(logits.flatten(0, 1), torch.from_numpy(Y).flatten())


toy = ToyDecoder(p0)
saved = []   # every tensor the forward pass keeps for the backward pass
with torch.autograd.graph.saved_tensors_hooks(lambda t: saved.append(t) or t, lambda t: t):
    loss = lm_loss_of(toy, X, Y)   # the forward pass records the graph of operations ...
loss.backward()                    # ... and backward() walks it in reverse, filling each parameter's .grad
weights, kept = {id(q) for q in toy.parameters()}, {}
for t in saved:                    # leave out the weights themselves, and tensors kept twice
    if id(t) not in weights:
        kept[t.untyped_storage().data_ptr()] = t.untyped_storage().nbytes()
dg = max(np.abs(toy.p[name].grad.numpy() - g).max() for name, g in np_grads.items())
print(f"PyTorch, float64: loss {loss.item():.12f} nats, {abs(loss.item() - np_loss) / math.ulp(np_loss):.0f} "
      f"units in the last place from NumPy's")
print(f"largest gradient difference {dg:.0e}, of gradients up to {max(np.abs(g).max() for g in np_grads.values()):.3f}")
print(f"autograd kept {len(kept)} tensors, {sum(kept.values()):,} bytes, for the backward pass")
```
```output
PyTorch, float64: loss 3.515286887891 nats, 2 units in the last place from NumPy's
largest gradient difference 6e-17, of gradients up to 0.121
autograd kept 22 tensors, 2,502,920 bytes, for the backward pass
```

The project's model, copied from `core.py`, configured as Module 5's decoder, with Module 5's weights loaded through a state dict:

```python
from dataclasses import dataclass

import torch.utils.checkpoint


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


# core.GPT configured as Module 5's decoder: no norm, learned positions, a ReLU MLP of width 64, one head,
# its own output matrix, and biases in the MLP and the output layer
cfg5 = GPTConfig(vocab=V, context=T, width=d, layers=2, heads=1, kv_heads=1, hidden=f,
                 norm="none", pos="learned", mlp="relu", tied=False, bias=True)
LAYOUT = {"E": "tok_emb.weight", "P": "pos_emb.weight", "U": "head.weight", "c": "head.bias"}
for l in range(2):   # where each of Module 5's arrays goes in the module
    LAYOUT.update({f"{l}Wq": f"blocks.{l}.attn.wq.weight", f"{l}Wk": f"blocks.{l}.attn.wk.weight",
                   f"{l}Wv": f"blocks.{l}.attn.wv.weight", f"{l}Wo": f"blocks.{l}.attn.wo.weight",
                   f"{l}W1": f"blocks.{l}.mlp.w1.weight", f"{l}b1": f"blocks.{l}.mlp.w1.bias",
                   f"{l}W2": f"blocks.{l}.mlp.w2.weight", f"{l}b2": f"blocks.{l}.mlp.w2.bias"})
FLIP = {name for name in LAYOUT if name == "U" or "W" in name}   # nn.Linear stores (out, in): transpose


def to_state_dict(p, dtype=torch.float64):
    """Module 5's NumPy arrays as a state dict for core.GPT."""
    return {LAYOUT[name]: torch.tensor(w.T if name in FLIP else w, dtype=dtype) for name, w in p.items()}


def to_module5(tensors):
    """core.GPT's tensors by name (weights or gradients) as Module 5's NumPy arrays."""
    return {name: (tensors[t].T if name in FLIP else tensors[t]).detach().double().numpy() for name, t in LAYOUT.items()}


torch.manual_seed(0)   # seed before building: the initial weights are the generator's next draws
gpt = GPT(cfg5).double()
print(f"core.GPT as Module 5's decoder: {len(gpt.state_dict())} tensors in its state dict, {gpt.num_params():,} parameters")
print("  " + ", ".join(f"{name} {tuple(w.shape)}" for name, w in list(gpt.state_dict().items())[:7]))
gpt.load_state_dict(to_state_dict(p0))   # strict: every name and every shape must match
loss = lm_loss_of(gpt, X, Y)
loss.backward()
grads = to_module5({name: q.grad for name, q in gpt.named_parameters()})
print(f"loss {loss.item():.12f} nats, {abs(loss.item() - np_loss) / math.ulp(np_loss):.0f} unit in the last place from "
      f"NumPy's; largest gradient difference {max(np.abs(grads[k] - np_grads[k]).max() for k in grads):.0e}")

torch.manual_seed(0)
again = GPT(cfg5)
torch.manual_seed(0)
torch.rand(1)          # one draw more before building
shifted = GPT(cfg5)
torch.manual_seed(0)
print("seed 0 again: the same weights", all(torch.equal(a, b) for a, b in zip(GPT(cfg5).parameters(), again.parameters())),
      "| one draw earlier: the same weights", all(torch.equal(a, b) for a, b in zip(shifted.parameters(), again.parameters())))

with torch.device("meta"):   # shapes and dtypes only: no memory is allocated and nothing is computed
    big = GPT(GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12, hidden=2048))
decay, no_decay = make_optimizer(big, TrainConfig()).param_groups
n_decay = sum(q.numel() for q in decay["params"])
print(f"the series' 124M model: {big.num_params():,} parameters; weight decay on {len(decay['params'])} matrices, "
      f"{n_decay:,} ({n_decay / big.num_params():.1%}); none on {len(no_decay['params'])} tensors, "
      f"{big.num_params() - n_decay:,}")
```
```output
core.GPT as Module 5's decoder: 20 tensors in its state dict, 19,233 parameters
  tok_emb.weight (33, 32), pos_emb.weight (16, 32), blocks.0.attn.wq.weight (32, 32), blocks.0.attn.wk.weight (32, 32), blocks.0.attn.wv.weight (32, 32), blocks.0.attn.wo.weight (32, 32), blocks.0.mlp.w1.weight (64, 32)
loss 3.515286887891 nats, 1 unit in the last place from NumPy's; largest gradient difference 6e-17
seed 0 again: the same weights True | one draw earlier: the same weights False
the series' 124M model: 123,587,328 parameters; weight decay on 84 matrices, 84,934,656 (68.7%); none on 26 tensors, 38,652,672
```

The schedule, then training: Module 5's grouping (decay on every matrix) for the comparison, and the core's grouping at the end:

```python
tc = TrainConfig()   # 300 steps: warmup 30, WSD decay over the last 60, peak 3e-3
sched_opt = torch.optim.AdamW([nn.Parameter(torch.zeros(1))], lr=tc.lr)
sched = torch.optim.lr_scheduler.LambdaLR(sched_opt, lambda step: wsd(step, tc.steps, tc.warmup, tc.decay_frac))
agree = True
for step in range(tc.steps):
    agree &= math.isclose(sched_opt.param_groups[0]["lr"], learning_rate(step, tc), rel_tol=1e-12)
    sched_opt.step()   # the optimiser's step first, then the scheduler's
    sched.step()
print("learning rate at steps 1, 30, 242, 270, 300:", "  ".join(f"{learning_rate(s - 1, tc):.2e}" for s in (1, 30, 242, 270, 300)),
      f"| LambdaLR agrees at all {tc.steps} steps: {agree}")


def module5_adamw(model, lr=3e-3):
    """Module 5's groups: weight decay 0.1 on every matrix, embeddings included; none on biases."""
    params = list(model.parameters())
    return torch.optim.AdamW([{"params": [q for q in params if q.dim() == 2], "weight_decay": 0.1},
                              {"params": [q for q in params if q.dim() < 2], "weight_decay": 0.0}],
                             lr=lr, betas=(0.9, 0.95), eps=1e-8)


def held_out_bits_of(model):   # Module 5's held-out positions, with at least 8 tokens of context
    with torch.no_grad():      # no graph: nothing is kept for a backward pass
        logp = F.log_softmax(model(torch.from_numpy(HX)).double(), dim=-1)
    return -logp.gather(-1, torch.from_numpy(HY)[..., None])[:, 8:].mean().item() / math.log(2)


def train_torch(model, opt, steps=1000):
    rs, curve = np.random.default_rng(1), [held_out_bits_of(model)]   # Module 5's batches, in its order
    for step in range(1, steps + 1):
        opt.zero_grad(set_to_none=True)   # .grad accumulates over backward() calls: clear it first
        lm_loss_of(model, *batch(train_ids, 32, rs)).backward()
        opt.step()
        if step in (100, 300, steps):
            curve.append(held_out_bits_of(model))
    return curve


def core_gpt(dtype):
    torch.manual_seed(0)
    model = GPT(cfg5).to(dtype)
    model.load_state_dict(to_state_dict(p0, dtype))
    return model


def weights_of(model):
    if isinstance(model, ToyDecoder):
        return {name: q.detach().numpy() for name, q in model.p.items()}
    return to_module5(dict(model.named_parameters()))


print("held-out bits per token after 0, 100, 300 and 1000 steps")
print(f"  {'NumPy, Module 5':38s}{'  '.join(f'{c:.3f}' for c in curve_np)}")
runs = (("direct port, float64", ToyDecoder(p0), module5_adamw), ("core.GPT, float64", core_gpt(torch.float64), module5_adamw),
        ("core.GPT, float32", core_gpt(torch.float32), module5_adamw),
        ("core.GPT, float32, the core's groups", core_gpt(torch.float32), lambda m: make_optimizer(m, TrainConfig())))
for label, model, optimizer in runs:
    opt = optimizer(model)
    curve = train_torch(model, opt)
    dw = np.concatenate([np.abs(w - p_np[name]).ravel() for name, w in weights_of(model).items()])
    print(f"  {label:38s}{'  '.join(f'{c:.3f}' for c in curve)}   bits within {max(abs(a - b) for a, b in zip(curve, curve_np)):.0e},"
          f" weights within {dw.max():.0e} (median {np.median(dw):.0e})")
state = opt.state_dict()["state"]
print(f"AdamW's state: {len(state)} entries, each {sorted(state[0])}: "
      f"{sum(s['exp_avg'].numel() + s['exp_avg_sq'].numel() for s in state.values()):,} numbers")
```
```output
learning rate at steps 1, 30, 242, 270, 300: 1.00e-04  3.00e-03  2.95e-03  1.55e-03  5.00e-05 | LambdaLR agrees at all 300 steps: True
held-out bits per token after 0, 100, 300 and 1000 steps
  NumPy, Module 5                       5.070  2.807  2.520  2.479
  direct port, float64                  5.070  2.807  2.520  2.479   bits within 2e-14, weights within 3e-12 (median 7e-14)
  core.GPT, float64                     5.070  2.807  2.520  2.479   bits within 2e-14, weights within 3e-12 (median 7e-14)
  core.GPT, float32                     5.070  2.807  2.520  2.479   bits within 7e-04, weights within 4e-01 (median 1e-02)
  core.GPT, float32, the core's groups  5.070  2.807  2.518  2.480   bits within 2e-03, weights within 3e-01 (median 1e-02)
AdamW's state: 20 entries, each ['exp_avg', 'exp_avg_sq', 'step']: 38,466 numbers
```
:::

The two ports are Module 5's decoder. At initialisation their losses differ from NumPy's by two units in the last place and by one, and their gradients by at most $6\times10^{-17}$, where the largest gradient is 0.121. Trained for 1,000 steps on the same batches, both float64 runs print Module 5's held-out curve, 5.070, 2.807, 2.520 and 2.479 bits, to every digit, within $2\times10^{-14}$ bits, and their weights end within $3\times10^{-12}$ of NumPy's. The implementations differ only by rounding, grown over 1,000 steps but still in the twelfth decimal. So the project's `GPT`, set to `norm="none"`, learned positions, a ReLU MLP of width 64, one head, an untied output layer and biases, is the model Foundation Models trained, and every later change to it, starting with Module 4's switch to the modern decoder, is measured from here.

The float32 run shows the other half. Its held-out loss still ends at 2.479 bits, within $7\times10^{-4}$ of NumPy's at every point, but its weights end $10^{-2}$ from NumPy's in the median and 0.4 at the most. A small difference in the weights changes the next gradient, which changes the next weights; over 1,000 steps float32's rounding grew into a different set of weights that predicts as well. That is the rule in numbers: compare float32 runs by their loss. It is also the line most likely to differ on your machine. With PyTorch's kernels limited to AVX2 instead of this machine's AVX-512 (`ATEN_CPU_CAPABILITY=avx2 MKL_ENABLE_INSTRUCTIONS=AVX2`), it read 2.518 bits at step 300 and still 2.479 at the end; the float64 lines kept every printed digit of the curve, and the two ports' units in the last place swapped to one and two.

With the core's own groups, which leave $E$ and $P$ undecayed, the float32 run ends at 2.480 bits, within $2\times10^{-3}$ of Module 5's curve at every point: no more than float32's spread between machines. In a language of 33 words every word appears in almost every batch of 512 targets, so the embeddings' decay has little to erode; the reasons for leaving embeddings undecayed concern large vocabularies, where most tokens are rare.

The thread count is the one source of difference the block cannot show, because what it prints would change from machine to machine; Module 5's matrices are also too small for PyTorch to split among threads. Larger sums show it. Run this anywhere:

```python norun
x = torch.randn(2**22, generator=torch.Generator().manual_seed(0))   # 4,194,304 numbers
for threads in (1, 2, 4):
    torch.set_num_threads(threads)
    print(threads, x.sum().item(), x.double().sum().item())
# On the machine that checks this series, the float32 sums were -710.39453125, -710.39404296875 and
# -710.394287109375; the float64 sums agreed to 15 significant digits.
torch.set_num_threads(1)
torch.use_deterministic_algorithms(True)   # on a GPU: deterministic kernels, or an error where there is none
```

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 5](../llm/module_05_EN.html#training) builds and trains the decoder this lesson ports, with [AdamW written out](../llm/module_05_EN.html#adamw); [Module 4](../llm/module_04_EN.html#forward) runs a decoder by hand and [counts its parameters](../llm/module_04_EN.html#params), and [Module 11](../llm/module_11_EN.html#schedules) compares schedules. [AI Module 2](../ai/module_02_EN.html#s4) explains reverse-mode automatic differentiation and what `loss.backward()` does, [derives AdamW](../ai/module_02_EN.html#s8) and assembles [a complete PyTorch training loop](../ai/module_02_EN.html#s13); [AI Module 6](../ai/module_06_EN.html#s12) trains a tiny GPT in PyTorch, and [AI Module 8](../ai/module_08_EN.html#s6) sets AdamW, the schedule and the batch for pretraining. [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) explains floating-point formats; [Systems for AI, Module 2](../ai-systems/module_02_EN.html#ai) shows why the order of a sum changes its result, and [its Module 6](../ai-systems/module_06_EN.html#timers) times asynchronous GPU work. In this series, Module 2 gives the model real data and an exact resume, Module 3 makes it fast, and Module 4 turns its switches to the modern decoder.

## Exercises {#exercises}

:::: exercise What a checkpoint weighs {#ex-1-1} ★
How many bytes do the series' 124M model's 123,587,328 weights take in float32 and in float64? A checkpoint from which the run can resume holds the float32 weights and AdamW's two moments: how large is it? Why would the weights alone not do?
::: solution
In float32, $4\times123{,}587{,}328=494{,}349{,}312$ bytes, 494 MB; in float64 twice that, 988,698,624 bytes, 989 MB. The weights and two moments in float32 are 12 bytes per parameter, 1,483,047,936 bytes, 1.48 GB, the full checkpoint of Module 9's 124M plan. The weights alone would not do because the next update divides each moment estimate by the other: a run restarted with zeroed moments takes, at its first step, a step of about the learning rate on every weight, whatever its gradient ([Foundation Models, Module 5](../llm/module_05_EN.html#adamw)), so it would not continue the run it claims to resume. For Module 5's decoder the same checkpoint is $12\times19{,}233=230{,}796$ bytes.
```check
same(4*123587328, 494349312)
rounds(Rational(494349312, 10**6), "494")
same(8*123587328, 988698624)
rounds(Rational(988698624, 10**6), "989")
same(12*123587328, 1483047936)
rounds(Rational(1483047936, 10**9), "1.48")
same(12*19233, 230796)
```
:::
::::

:::: exercise Parameter groups of the default model {#ex-1-2} ★★
The core's default model, `GPTConfig()`, has a vocabulary of 8,192, width 128, 4 blocks with SwiGLU MLPs of width 352, RMSNorm and a tied embedding. Count its parameters, and the share that weight decay touches under the core's rule and under nanoGPT's. Why is the core's share so much lower than the 124M model's 68.7%?
::: solution
A block has $4\times128^2=65{,}536$ attention weights and $3\times128\times352=135{,}168$ in the MLP, 200,704; the four blocks hold 802,816. The tied embedding has $8{,}192\times128=1{,}048{,}576$, and the nine RMSNorm gains, two per block and a final one, 1,152. The model has 1,852,544 parameters, as `core.py`'s tests report. The core decays the 802,816 block matrices, 43.3%; nanoGPT's rule would also decay the embedding, 1,851,392 parameters, 99.94%. The difference is the embedding's share: 56.6% of the default model, against 31.3% of the 124M model. A small model with a large vocabulary is mostly embedding, so whether embeddings are decayed decides most of what decay touches.
```check
same(4*128**2, 65536)
same(3*128*352, 135168)
same(4*(65536 + 135168), 802816)
same(8192*128, 1048576)
same((2*4 + 1)*128, 1152)
same(802816 + 1048576 + 1152, 1852544)
rounds(Rational(802816, 1852544)*100, "43.3")
same(802816 + 1048576, 1851392)
rounds(Rational(1851392, 1852544)*100, "99.94")
rounds(Rational(1048576, 1852544)*100, "56.6")
rounds(Rational(38633472, 123587328)*100, "31.3")
```
:::
::::

:::: exercise How far decay shrinks an unseen row {#ex-1-3} ★★★
Under Module 5's rule, or nanoGPT's, the input embedding is decayed. In a model with its own output matrix, such as Module 5's, take the input embedding's row for a token that never appears: its gradient is always zero. Show that PyTorch's AdamW then multiplies the row by $1-\eta_t\lambda$ at every step $t$ and does nothing else, so that after a run it has shrunk by about $e^{-\lambda\sum_t\eta_t}$. Find the factor for the core's default schedule (300 steps, peak $3\times10^{-3}$, warmup 30, decay over the last 60, $\lambda=0.1$), and for the 124M plan's 19,073 steps at nanoGPT's peak of $6\times10^{-4}$, with 2,000 warmup steps, nanoGPT's, and the core's decay over the last 20%. What happens to the row of a rare token?
::: solution
With $g=0$ at every step the moments stay at zero, so the Adam step is $0/(0+\epsilon)=0$, and only the decay acts: $\theta\leftarrow\theta(1-\eta_t\lambda)$. After the run the row is multiplied by $\prod_t(1-\eta_t\lambda)$, and since $\ln(1-x)\approx-x$ for small $x$, that is about $e^{-\lambda\sum_t\eta_t}$. The core's default schedule has multipliers summing to $15.5$ over the warmup ($\sum_{s=1}^{30}s/30$), 210 over the stable steps and $30.5$ over the decay ($\sum_{k=1}^{60}k/60$), 256 in all, so $\lambda\sum_t\eta_t=0.1\times3\times10^{-3}\times256=0.0768$ and the row keeps $e^{-0.0768}\approx0.926$ of its length; the exact product is 0.926 too. For the 124M plan the decay starts after step $19{,}073-3{,}815=15{,}258$: the multipliers sum to $1{,}000.5$ over the warmup, 13,258 over the stable steps and 1,908 over the decay, 16,166.5, so $\lambda\sum_t\eta_t=0.970$ and the row keeps 0.379 of its length. A rare token's row learns only in the steps whose batch contains the token, and is decayed in all the others; between its appearances it is pulled towards zero, the erosion the core's rule avoids by not decaying embeddings. For a token that never appears at all, the shrinking does no harm.
```check
w3_ = [Rational(s0_ + 1, 30) if s0_ < 30 else (1 if s0_ < 240 else Rational(300 - s0_, 60)) for s0_ in range(300)]
same(sum(w3_[:30]), Rational(31, 2))
same(sum(w3_[30:240]), 210)
same(sum(w3_[240:]), Rational(61, 2))
same(sum(w3_), 256)
same(Rational(1, 10)*Rational(3, 1000)*256, Rational(768, 10000))
rounds(exp(-Rational(768, 10000)), "0.926")
prod3_ = Integer(1)
for m0_ in w3_:
    prod3_ *= 1 - Rational(3, 10000)*m0_
rounds(prod3_, "0.926")
same(19073 - round(Rational(2, 10)*19073), 15258)
same(19073 - 15258, 3815)
same(sum(Rational(s0_ + 1, 2000) for s0_ in range(2000)), Rational(2001, 2))
same(15258 - 2000, 13258)
same(sum(Rational(k0_, 3815) for k0_ in range(1, 3816)), 1908)
tot3_ = Rational(2001, 2) + 13258 + 1908
same(tot3_, Rational(32333, 2))
rounds(Rational(1, 10)*Rational(6, 10000)*tot3_, "0.970")
rounds(exp(-Rational(1, 10)*Rational(6, 10000)*tot3_), "0.379")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A PyTorch port of a NumPy model, run in float64 on the same weights, gives a loss of 3.5 that differs from NumPy's by $4.4\times10^{-16}$. What does that show?
- [ ] Nothing: the difference should be exactly zero
- [x] The two do the same arithmetic: the difference is one unit in the last place
- [ ] The port has a small bug in one layer
> Between 2 and 4, float64's numbers are $2^{-51}\approx4.4\times10^{-16}$ apart; a bug would show as a far larger difference.

? Why does this series not decay embedding tables?
- [ ] Embeddings have no gradient
- [x] Decay acts on every row at every step, but an input embedding's row learns only when its token appears; OLMo 2 found that decayed embeddings shrank and made more spikes
- [ ] PyTorch's AdamW cannot decay embeddings
> nanoGPT and Foundation Models Module 5 decay them; minGPT, OLMo 2 and the core do not.

? The same model is trained in float32 on one machine with one thread and with four threads. What should match?
- [ ] The weights, bit for bit
- [ ] The weights, to about $10^{-6}$
- [x] The losses, to a tolerance; the weights can drift far apart
> In this lesson, float32's rounding alone moved the trained weights up to 0.4 from the float64 run's, while the held-out loss stayed within $7\times10^{-4}$ bits.
```
