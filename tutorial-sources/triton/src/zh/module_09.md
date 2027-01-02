---
title: 在 GPU 上测量 kernel
part: 3
minutes: 90
needs: 本系列模块 1 到 8；[AI 系统，模块 6](../ai-systems/module_06_ZH.html)
lead: 像 Triton 的 do_bench 那样为 kernel 计时，并知道它的每一步防范的是什么；对照 A100、H100 和 B200 的屋顶线，解读第 1 和第 2 部分每个 kernel 的结果；用 Proton 和 Nsight Compute 找出时间花在哪里；并算清楚自动调优的代价。
goals:
  - 用 `triton.testing.do_bench` 为 kernel 计时，并知道 Triton 3.9.0 做了什么：在任何计时之前先调用一次，编译就藏在这次调用里；预热和重复次数以毫秒给出；每次计时运行之前写入 256 MiB 数据以冲刷 L2，按 H100 峰值带宽估算需 80.1 µs，它决定短小的 kernel 能运行多少次，没有它，至多 440 万个元素的 fp32 加法就可能在 L2 仍然是热的时候被计时
  - 根据字节数和浮点运算次数的估计值，在三种 GPU 的屋顶线上预测第 1 和第 2 部分的每个 kernel，把测量结果读成这一预测的一个比例，并知道什么算好：流式 kernel 约为数据手册带宽的 90%，最好的注意力和矩阵乘积为张量核心峰值的 75% 到 90%
  - 用中位数和分位数而不是 `do_bench` 默认的均值来概括重复计时，用 Proton 和 Nsight Compute 做性能分析，并算清楚自动调优的代价：每个配置、每个键约 0.12 s 的 GPU 时间，以及哪些缓存让你不必付两次
---

第 1 和第 2 部分检验了各个 kernel 的正确性，并用各自的字节流量和浮点运算次数（FLOPs）估算了速度上限。本课让这些 kernel 面对 GPU 的时钟，这也是最容易把数字弄错的地方。启动（launch）可能在 kernel 完成之前就返回。首次调用可能要编译，重复调用又可能命中 L2 缓存。时钟忽高忽低，其他进程会插进来，一次慢的运行就能拉动均值。`triton.testing.do_bench` 处理了其中的大部分问题，第一节逐条读懂它在 Triton 3.9.0 中究竟做了什么。第二节在 A100、H100 和 B200 的屋顶线（roofline）上预测第 1 和第 2 部分的每个 kernel，把可比 kernel 的已发表测量结果放到同一条屋顶线上，以说明怎样的比例算好，并展示 Proton 和 Nsight Compute 如何找出一个慢 kernel 的时间花在了哪里。第三节概括重复计时，统计自动调优（autotuning）的代价和它缓存的东西，并列出让测量难以复现的因素。本机没有 GPU。本页检验的运行打印不需要 GPU 的东西：各项预测；对着一个 GPU 模型运行的 Triton 自己的 `do_bench` 和自动调优器，从中可以看出它们运行多少次、它们的统计量起什么作用、跳过清空会怎样，其中的时间都标明是模型的时间；以及换算成屋顶线比例的已发表数据。在你自己的 GPU 上运行的脚本也一并给出。本页的计时没有一个是在这里测得的。

## `do_bench` 测量什么 {#bench}

一次 Triton 启动，`kernel[grid](...)`，把 kernel 放进一个 GPU 工作队列，即**流**（stream），然后返回。用主机时钟测量总耗时时，先调用 `torch.cuda.synchronize()` 等待当前设备完成先前的工作，再开始计时。停止计时之前还要同步一次，以免漏掉尚未完成的工作（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers) 给出这种写法及其陷阱）。**CUDA 事件**（CUDA event）把主机时钟排除在外：带 `enable_timing=True` 的 `torch.cuda.Event` 创建一个事件，`.record()` 把它放进流中，GPU 到达它时给它打上时间戳；两个事件都到达之后，`start.elapsed_time(end)` 返回两个时间戳之间的毫秒数。`triton.testing.do_bench` 接受 `fn`，即一个启动这项工作的无参数函数，以及关键字参数 `warmup=25`、`rep=100`、`grad_to_none=None`、`quantiles=None` 和 `return_mode="mean"`。它用事件计时，在 Triton 3.9.0 中（[`python/triton/testing.py`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py#L266-L333)），它这样做：

1. 它调用 `fn()` 一次并同步。只要后续工作负载不变，这次调用就能在计时前完成当前特化（specialisation，模块 3）所需的编译。
2. Triton 的 [NVIDIA 后端](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/driver.py#L370-L379) 用 `get_empty_cache_for_benchmark` 分配一个 256 MiB 的 int32 缓冲区。写入这个缓冲区是为了尽可能逐出 L2 里的输入数据。
3. 它用一对包住五次运行的事件估计一次运行的时间，每次运行都是先清空（`cache.zero_()`），再调用 `fn()`。估计值 $\hat t$ 包含清空。
4. `warmup` 和 `rep` 是毫秒数，而不是次数。它做 $n_\text{w}=\max(1,\lfloor25/\hat t\rfloor)$ 次预热运行和 $n_\text{r}=\max(1,\lfloor100/\hat t\rfloor)$ 次计时运行，$\hat t$ 以毫秒计。
5. 它运行 `fn()` $n_\text{w}$ 次，不做清空。
6. 每次计时运行，它把 `grad_to_none` 中各张量的 `.grad` 设为 `None`，清空 L2，记录一个开始事件，调用 `fn()`，再记录一个结束事件。清空位于这对事件之外，所以不被计时。
7. 它同步一次，读出 $n_\text{r}$ 个时间；给了 `quantiles` 时，返回这些时间的相应分位数（quantile），按线性插值计算，否则按 `return_mode` 返回：默认为 `"mean"`，也可以是 `"median"`、`"min"`、`"max"` 或 `"all"`。没有任何时间被当作离群值（outlier）丢弃。

每一步防范一种错误。缓存未命中时，第一次调用可能要付出编译代价，此后凡是数据类型、对齐或 constexpr 构成新特化的调用也是如此：一个整数参数不再是 16 的倍数就足够了（模块 3）。Triton 把编译好的 kernel 按设备保存在内存中，以特化为键，也保存在磁盘上的 `TRITON_CACHE_DIR` 中（默认为 `~/.triton/cache`），使新进程不必再编译；`kernel.warmup` 接受一次启动的参数和 `grid=`，只编译而不启动。你自己在第一次调用前后放的计时器，也可能把编译时间算进去。预热运行吸收 AI 系统列出的其他一次性代价。由于估计值包含清空，短小 kernel 的预热远不到 25 ms：在下面第一个例题中，预热中的 kernel 时间约为一毫秒。

在同一批张量上反复运行，可能让通常要从 HBM 读取的数据命中 L2。在模型里，其他 kernel 可能逐出这些数据，但刚生成的数据也可能还在缓存里。计时前把 256 MiB 缓冲区清零，写入量超过这里任一种 GPU 的 L2 容量，可以减少重复命中，却不能保证缓存完全冷却。下面的模型假定所有数据都被逐出，按 H100 峰值带宽估算这一步要 80.1 µs。对很短的 kernel，它在估计值中占主导地位，因而左右了运行次数。

::: example `do_bench` 运行多少次
在 H100 带宽模型中，清空写入 $256\times2^{20}=268{,}435{,}456$ 字节，以 3.35 TB/s 计需 80.1 µs。$2^{20}$ 个元素的 fp32 加法搬运 $12\times2^{20}$ 字节，在屋顶线上需 3.76 µs，所以 $\hat t=83.89$ µs：$\lfloor25/0.08389\rfloor=298$ 次预热运行，合 1.12 ms 的 kernel 时间；$\lfloor100/0.08389\rfloor=1{,}192$ 次计时运行，连同各自的清空，占满 100.0 ms 的 GPU 时间，其中 95.5 ms 用于清空。$2^{26}$ 个元素的加法需要 240.4 µs，所以得到 77 次预热运行和 311 次计时运行，清空占每次的 25.0%。同样的清空在 A100 上需 131.7 µs，在 B200 上需 34.9 µs。在动手计算的 H100 模型中（它加入了噪声），`do_bench` 本身为两种加法选出的恰好是这些次数；对一个 4,096³ 的矩阵乘积，它选出 113 和 455，而公式给出 114 和 456：估计值本身也是测出来的。
```check
fl_ = Rational(268435456)/(Rational(335, 100)*10**12)
same(256*2**20, 268435456)
rounds(fl_*10**6, "80.1")
k1_ = Rational(12*2**20)/(Rational(335, 100)*10**12)
rounds(k1_*10**6, "3.76")
e1_ = (fl_ + k1_)*1000
rounds(e1_*1000, "83.89")
same(floor(25/e1_), 298)
rounds(298*k1_*1000, "1.12")
same(floor(100/e1_), 1192)
rounds(1192*(fl_ + k1_)*1000, "100.0")
rounds(1192*fl_*1000, "95.5")
k2_ = Rational(12*2**26)/(Rational(335, 100)*10**12)
rounds(k2_*10**6, "240.4")
e2_ = (fl_ + k2_)*1000
same(floor(25/e2_), 77)
same(floor(100/e2_), 311)
rounds(fl_/(fl_ + k2_)*100, "25.0")
rounds(Rational(268435456)/(Rational(2039, 1000)*10**12)*10**6, "131.7")
rounds(Rational(268435456)/(Rational(77, 10)*10**12)*10**6, "34.9")
km_ = Rational(2*4096**3, 989*10**12)
e3_ = (fl_ + km_)*1000
same([floor(25/e3_), floor(100/e3_)], [114, 456])
```
:::

热的 L2 会美化哪些 kernel？最明显的是输入都能放进 L2 的那些，部分复用也可能有帮助。fp32 加法触及 $12n$ 字节，fp16 方阵乘积触及 $6N^2$ 字节，而 L2 在 A100 上容纳 40 MiB，在 H100 上容纳 50 MiB，在 B200 上容纳 126.5 MiB（A100 的容量，Luo 等（2025）给出的是 40 MB，与 Hopper 的 50 MB 并列，而 FlashAttention-3 的表 1 把后者写作 50 MiB，所以这里两者都按 MiB 理解；B200 的为 132,644,864 字节，出自 Li 等（2026））。纸面上的容量是一个上限。Li 等在 B200 上为一个模型解码步的矩阵乘积计时，发现数据量达到标称容量的一半到全部之间时，数据就开始失去它在 L2 中的位置；他们还引用了一些测量，把 B200 的有效容量定为物理容量的 64.7%，因为为 L2 另一半保存的缓存行副本占用了空间。

::: example kernel 何时能放进 L2
fp32 加法在 $n\le\lfloor L_2/12\rfloor$ 时能放下：在 A100 上至多 3,495,253 个元素，在 H100 上 4,369,066 个，在 B200 上 11,053,738 个。fp16 方阵乘积在 $N\le\lfloor\sqrt{L_2/6}\rfloor$ 时能放下：分别为 2,643、2,956 和 4,701。4,096³ 乘积的三个矩阵占 96 MiB，所以只有 B200 在标称容量下可能同时容纳它们；按其容量的 64.7%，即 81.8 MiB 计，连 B200 也不能。[Li 等](https://arxiv.org/pdf/2612.19167#page=32)测量了这会带来什么，用的是放在 CUDA 图（CUDA graph）中的 vLLM kernel，SM 时钟始终保持在标称的 1,965 MHz。Llama 3.1 8B 的门控投影和上投影组成一个 $2\times14{,}336\times4{,}096$ 个元素的权重：bf16 下为 224 MiB，NVFP4 下连同缩放因子为 63 MiB。用 32 个词元（token）乘这个权重，在同一个权重上反复调用时，NVFP4 乘积需要 7.09 µs；让权重轮流使用多于 L2 所能容纳的副本时，需要 12.64 µs，是前者的 1.78 倍。bf16 乘积无论如何都放不进 L2，两种情况分别需要 36.28 µs 和 36.73 µs。快的那个 NVFP4 数字露出了马脚：7.09 µs 搬运 66,060,288 字节就是 9.32 TB/s，超过 B200 的 7.7 TB/s HBM 带宽，说明发生了缓存复用。这个等效带宽只统计权重和缩放因子。
```check
L2_ = [40*2**20, 50*2**20, Rational(253, 2)*2**20]
same(L2_[2], 132644864)
same([floor(Rational(c2_, 12)) for c2_ in L2_], [3495253, 4369066, 11053738])
same([floor(sqrt(Rational(c2_, 6))) for c2_ in L2_], [2643, 2956, 4701])
same(3*4096**2*2, 96*2**20)
holds(96*2**20 > L2_[1])
holds(96*2**20 < L2_[2])
rounds(Rational(647, 1000)*Rational(253, 2), "81.8")
holds(96 > Rational(647, 1000)*Rational(253, 2))
gu_ = 2*14336*4096
same(gu_*2, 224*2**20)
same(gu_/2 + gu_/16, 63*2**20)
same(gu_/2 + gu_/16, 66060288)
rounds(Rational(1264, 709), "1.78")
rounds(66060288/(Rational(709, 100)/10**6)/10**12, "9.32")
holds(66060288/(Rational(709, 100)/10**6) > Rational(77, 10)*10**12)
```
:::

清空还有第二个作用。GPU 执行清空时，Python 继续往下记录开始事件并启动 kernel，所以 kernel 可以在 GPU 到达开始事件之前就进入队列，这样启动在计时中就不花任何代价。但如果启动 `fn()` 所需的时间比 GPU 队列中的工作还长，GPU 就会给开始事件打上时间戳然后等待，这对事件测得的时间就包含了这段等待。Li 等发现，对那些 32 个词元的乘积，Triton 的 `do_bench`（3.7.1 版，计时循环与 3.9.0 版相似）“受限于启动，约为 84 µs”，而这些乘积在 CUDA 图中自身的时间是 4 到 37 µs。对这样的 kernel，`do_bench_cudagraph` 把 `rep` 毫秒（默认为 20）内能容纳的 `fn` 调用捕获到一个 **CUDA 图**中，重放十次，返回每次调用的时间，从而把提交图的开销分摊到多次调用上。它不清空缓存，所以输入可能留在 L2 中。`do_bench_proton` 用 Proton 只为 kernel 本身计时，两次运行之间做清空，它的文档字符串说，对“受 CPU 开销影响的短小 kernel”，它“通常比 `do_bench` 更准确”。

在 GPU 上，下面的测试脚本按下一节表格中的大小，为本系列的八个 kernel 及其 PyTorch 对应实现计时，并为每一个打印：中位数（median）及其第 20 和第 80 百分位数（percentile），与 Triton 的教程报告的方式相同；达到的带宽或 FLOP/s；以及它达到的屋顶线比例，下一节会解释这个比例。最后，它用两种方式为一个小的加法计时。这里没有运行它。

请使用支持 CUDA 的软件环境和显存充足的 GPU（完整示例面向至少 80 GB 显存的设备），并核对具体型号及其峰值。两边都用同一套参考计数，包括把注意力反向传播计为五个矩阵乘积，因此得到的是等效速率。交叉熵的 `K.cross_entropy_forward` 会覆盖输入，还会为了统计有效目标数而同步。为使输入可比，下面两种实现每次调用前都先复制一份原始输入。这次复制也计入了时间，报告时要注明。若只想测 kernel，就在每个计时区间之外恢复输入并计算有效目标数。

```python norun
# bench.py. Run on a GPU as TRITON_INTERPRET=0 python bench.py, with the project's kernels.py importable and the
# first block of this lesson's compute box (GPUS, roofline, the byte and FLOP counters) pasted above this code.
import torch
import torch.nn.functional as F
import kernels as K

gpu = next(g for g in GPUS if g in torch.cuda.get_device_name())   # "NVIDIA H100 80GB HBM3" -> "H100"
torch.manual_seed(0)
cuda, bf16, fp16 = "cuda", torch.bfloat16, torch.float16
N_ADD, N_SWIGLU, R, V, d = 2**26, 4096 * 14336, 65536, 50304, 768
x, y = torch.randn(N_ADD, device=cuda), torch.randn(N_ADD, device=cuda)
a, b = (torch.randn(N_SWIGLU, device=cuda, dtype=bf16) for _ in range(2))
logits, targets = torch.randn(R, V, device=cuda, dtype=bf16), torch.randint(0, V, (R,), device=cuda)
# cross_entropy_forward overwrites its input, so the case below supplies a new copy each time
def torch_ce_grad():
    lg = logits.clone().requires_grad_()
    return torch.autograd.grad(F.cross_entropy(lg.float(), targets), lg)

h, w = torch.randn(R, d, device=cuda), torch.ones(d, device=cuda)
A, Bm = (torch.randn(4096, 4096, device=cuda, dtype=fp16) for _ in range(2))
q, k, v = (torch.randn(4, 16, 4096, 128, device=cuda, dtype=fp16) for _ in range(3))
o, lse = K.flash_attention_forward(q, k, v)
do = torch.randn_like(o)
qr, kr, vr = (t.detach().requires_grad_() for t in (q, k, v))
out = F.scaled_dot_product_attention(qr, kr, vr, is_causal=True)

cases = [   # name, Triton, PyTorch doing the same work, the counters' bytes and FLOPs
    ("add", lambda: K.add(x, y), lambda: x + y, add_bytes(N_ADD, 4), 0),
    ("SwiGLU fwd", lambda: K.swiglu_forward(a, b), lambda: F.silu(a) * b, swiglu_bytes(N_SWIGLU, 2), 0),
    ("softmax", lambda: K.softmax_looped(logits, 4096), lambda: torch.softmax(logits, -1),
     softmax_bytes(R, V, 2, "looped"), 0),
    ("RMSNorm fwd", lambda: K.rmsnorm_forward(h, w), lambda: F.rms_norm(h, (d,), w, 1e-5), norm_bytes(R, d, 4), 0),
    ("matmul", lambda: K.matmul(A, Bm, 128, 128, 64), lambda: A @ Bm, matmul_bytes(4096, 4096, 4096, 2),
     matmul_flops(4096, 4096, 4096)),
    # PyTorch's loss and gradient need tens of GB in addition to the bf16 logits. Use an 80 GB GPU or reduce R.
    ("cross-entropy", lambda: K.cross_entropy_forward(logits.clone(), targets),           # loss and gradient
     torch_ce_grad, cross_entropy_bytes(R, V, 2), 0),
    ("attention fwd", lambda: K.flash_attention_forward(q, k, v),
     lambda: F.scaled_dot_product_attention(q, k, v, is_causal=True),
     attention_bytes(4, 16, 16, 4096, 128, 2), attention_flops(4, 16, 4096, 128)),
    ("attention bwd", lambda: K.flash_attention_backward(do, q, k, v, o, lse),
     lambda: torch.autograd.grad(out, (qr, kr, vr), do, retain_graph=True),
     attention_bwd_bytes(4, 16, 16, 4096, 128, 2), attention_bwd_flops(4, 16, 4096, 128, products=5)),
]
for name, triton_fn, torch_fn, nbytes, flops in cases:
    floor = roofline(nbytes, flops, gpu)["seconds"]
    for impl, fn in (("Triton", triton_fn), ("PyTorch", torch_fn)):
        p50, p20, p80 = triton.testing.do_bench(fn, quantiles=[0.5, 0.2, 0.8])   # ms; flushed; after warm-up
        rate = f"{flops / p50 / 1e9:5.0f} TFLOP/s" if flops else f"{nbytes / p50 / 1e9:5.2f} TB/s"
        print(f"{name:14s} {impl:8s} {p50 * 1e3:9.1f} us ({p20 * 1e3:.1f} to {p80 * 1e3:.1f}), {rate}, "
              f"{floor / (p50 * 1e-3):.0%} of the roofline on the {gpu}")

xs, ys = x[:2**16], y[:2**16]                    # 768 KiB, well inside the L2
for label, bench in (("do_bench (flushed, events per call)", triton.testing.do_bench),
                     ("do_bench_cudagraph (warm L2, no launches)", triton.testing.do_bench_cudagraph)):
    print(f"add of 2^16, {label:42s} {bench(lambda: K.add(xs, ys), return_mode='median') * 1e3:.2f} us; "
          f"roofline {roofline(add_bytes(2**16, 4), 0, gpu)['seconds'] * 1e6:.2f} us")
```

## 对照屋顶线解读测量结果 {#roofline}

单独一个时间说明不了多少。用 kernel 必须搬运的字节数除以它，得到**达到的带宽**（achieved bandwidth）；用浮点运算次数除以它，得到**达到的 FLOP/s**（achieved FLOP/s）；再与 GPU 的峰值比较。或者用一个数表达同样的事：用 kernel 的屋顶线时间除以它。设字节数为 $Q$，浮点运算次数为 $W$，带宽为 $\beta$，峰值为 $\pi$，
$$
\begin{aligned}
t_\text{roof}&=\max(Q/\beta,\ W/\pi),\\
f&=t_\text{roof}/t.
\end{aligned}
$$
$f$ 是**屋顶线比例**（fraction of the roofline）：达到模型假定的极限时为 1（[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 推导屋顶线模型）。按本系列计数函数的方式统计 $Q$：算法需要的每一遍都把每个张量读或写一次，所以循环版 softmax 和交叉熵把它们的行读两次，注意力的 dK/dV kernel 和 dQ kernel 各读一次 $Q$、$K$、$V$ 和 $dO$（模块 2、6 和 8）。额外的流量可能使 $f$ 降低。命中缓存则可能让实际 HBM 流量小于 $Q$，甚至使 $f$ 超过 1。判断还有多少优化空间前，要核实流量和峰值的假设。

动手计算的第一张表在三种 GPU 上估算第 1 和第 2 部分有代表性的 kernel 的耗时，大小取自本系列贯穿始终的例子。十三行中有八行明显受限于内存带宽。逐元素 kernel、归一化、softmax 和交叉熵在普通核心上每个元素只做几次浮点运算；普通核心在三种 GPU 上的脊点为每字节 9.6、20.0 和 9.7 FLOP（FP32 分别为 19.5、67 和 75 TFLOP/s，取自 PyTorch 2.16 中 Inductor 的 `device_info.py` 里的设备表），而这些 kernel 需要的远少于此。按峰值估算，主要的逐元素指数运算耗时最多相当于访存时间的 28.9%（循环版 softmax 和交叉熵每个元素算两次，忽略分块间重新缩放的标量运算）；指数运算在特殊函数单元上运行，在 H100 上为 3.86 TFLOP/s（每个 SM 每个时钟周期 16 次，Shah 等，2024）。所以表中只统计它们的字节数。它们的下限只随带宽变化，B200 上的下限是 H100 上的 1/2.3：对 Llama 3 8B 的 4,096 个词元，SwiGLU 激活在 A100 上至少需要 172.8 µs，在 H100 上 105.2 µs，在 B200 上 45.8 µs；对 124M 模型一个微批量（micro-batch）的 logits，循环版 softmax 和交叉熵在 H100 上各需 5.90 ms。矩阵乘积和注意力受限于计算：4,096³ 乘积为每字节 1,365 FLOP，FlashAttention-2 基准测试形状（batch 为 4，16 个头，$T=4{,}096$，$d_h=128$）下的因果注意力前向传播为 1,020，而三种 GPU 的脊点为 153、295 和 292。模块 8 的反向传播所做的浮点运算是前向的 3.5 倍，因为它的 dQ kernel 重新计算 dK/dV kernel 已经算过的分数和 dP；FlashAttention-2 计为五个乘积，而库做七个；五个乘积是前向的 2.5 倍，按这个计数，H100 上的下限是 695.0 µs，而按库的计数是 973.0 µs。

可比 kernel 的已发表测量结果说明怎样的比例算好。下表把每个结果换算成其 GPU 峰值的比例（动手计算第 6 部分）；FA-2 和 FA-3 指 FlashAttention-2 和 -3。

| kernel 和 GPU | 已发表的数据 | 比例 |
|---|---|---|
| HBM 带宽测试，H100 | 3.0 TB/s | 3.35 TB/s 的 89.6% |
| HBM 带宽测试，B200 | 6.72 TB/s | 7.7 TB/s 的 87.3% |
| Gluon 复制，GB200 | 6.590 TiB/s | 8 TB/s 的 90.6% |
| 教程 03 的矩阵乘法，A100 | 245 TFLOP/s | 312 的 78.5% |
| FA-2 前向，A100 | 230 TFLOP/s | 312 的 73.7% |
| FA-2 前向 + 反向，H100 | 335 TFLOP/s | 989 的 33.9% |
| FA-3 前向，H100 | 740 TFLOP/s | 989 的 74.8% |

达到数据手册带宽 85% 到 90% 的受限于内存带宽的 kernel，已经和复制一样快。Li 等的流式带宽测试在 H100 上达到 3.0 TB/s，在 B200 上达到 6.72 TB/s；Gluon 是随 Triton 一起发布的一种更底层的语言，Triton 的 Gluon 教程中最好的复制 kernel 在 GB200 上打印出 6.590 TB/s。教程的辅助函数把字节数除以 $2^{40}$，所以按数据手册的十进制单位，那是 7.25 TB/s，是教程所引的该 GPU 峰值 8 TB/s 的 91%：比较任何带宽时都要检查单位，因为二进制的太字节要大 10%。对受限于计算的 kernel，Shah 等（2024）认为优化过的矩阵乘积能达到 H100 峰值的 80% 到 90%；教程 03 的矩阵乘法在 A100 上达到 79%，用行优先顺序时为 71%（模块 4）。最好的注意力前向传播达到约四分之三：FlashAttention-2 在 A100 80GB 上的 230 TFLOP/s，即“理论最大值的 73%”（Dao，2023），以及 FlashAttention-3 在 H100 SXM5 上 fp16 下的 740 TFLOP/s。反向传播差一些：FlashAttention-2 在那里达到 A100 峰值的“最高 63%”。同样的 FlashAttention-2 代码在 H100 上不用新指令，前向加反向达到 335 TFLOP/s，即 34%：为一种 GPU 调优的 kernel，换一种 GPU 就不再是调优的了（模块 11）。

另一些已发表的数据比较的是两种实现，而不是 kernel 与它的屋顶线。Liger Kernel 的 Triton kernel 在一块 A100 80GB 上计时，取十次运行的中位数，并给出第 20 和第 80 百分位数（Hsu 等，2024）：词表为 163,840 时，交叉熵的速度约为其基线的 3 倍；隐藏维度为 16,384 时，RMSNorm 约为 7 倍；LayerNorm 少用约 30% 的时间；SwiGLU 则持平。在 A100 上，FlashAttention-2 前向传播的速度是“Triton 中的 FlashAttention”的 1.3 到 1.5 倍，反向传播约为两倍；在 H100 上，FlashAttention-3 的速度最高是用 Triton 实现、并使用 H100 专有指令的 FlashAttention-2 的 1.5 倍。加速比说明不了任何一方离自己的屋顶线有多近。能换算时，把两边都换算成比例。

::: example 661 TFLOP/s 的 FlashAttention-3
Shah 等（2024）对 FlashAttention-3 做消融实验：batch 为 4，8,448 个词元，16 个头，$d_h=128$，非因果，fp16，在时钟固定为 1,830 MHz 的 H100 SXM5 上。前向传播做 $4\times4\times16\times8{,}448^2\times128=2{,}338{,}609{,}692{,}672$ 次浮点运算，至少搬运 555,810,816 字节：以 3.35 TB/s 计需 165.9 µs，强度为每字节 4,208 FLOP，所以它受限于计算，以 989 TFLOP/s 计下限为 2.36 ms。他们的 3.538 ms 合 661 TFLOP/s，$f=66.8\%$。不用线程束特化（warp specialisation）时，同一个 kernel 需要 4.105 ms，即 570 TFLOP/s，$f=57.6\%$；不让矩阵乘积与 softmax 重叠时需要 4.021 ms，即 582 TFLOP/s。[消融实验](https://arxiv.org/pdf/2407.08608#page=11)显示，相比有流水线但没有线程束特化的版本，完整版本的吞吐量高了 16%。两组比较都以完整版本作参照，收益不能直接相加。
```check
fa_ = 4*4*16*8448**2*128
same(fa_, 2338609692672)
fb_ = 4*4*16*8448*128*2 + 4*4*16*8448
same(fb_, 555810816)
rounds(fb_/(Rational(335, 100)*10**12)*10**6, "165.9")
rounds(Rational(fa_, fb_), "4208")
rounds(fa_/(989*10**12)*1000, "2.36")
rounds(fa_/(Rational(3538, 1000)/1000)/10**12, "661")
rounds(fa_/(989*10**12)/(Rational(3538, 1000)/1000)*100, "66.8")
rounds(fa_/(Rational(4105, 1000)/1000)/10**12, "570")
rounds(fa_/(989*10**12)/(Rational(4105, 1000)/1000)*100, "57.6")
rounds(fa_/(Rational(4021, 1000)/1000)/10**12, "582")
rounds(Rational(4105, 3538), "1.16")
```
:::

::: example B200 上解码步的矩阵乘积
前面例题中的 bf16 乘积用 32 个词元乘 Llama 3.1 8B 的门控和上投影权重：$M=32$，$K=4{,}096$，$N=28{,}672$。它至少搬运 236,978,176 字节，做 7,516,192,768 次浮点运算，强度为每字节 31.7 FLOP，远低于 B200 的脊点 292：受限于内存带宽，以 7.7 TB/s 计下限为 30.8 µs；单看浮点运算则只需 3.3 µs。Li 等测得，权重来自 HBM 时为 36.73 µs：6.45 TB/s，$f=83.8\%$，接近他们的流式带宽测试达到的 87%。这个 kernel 已经没有多少可提升的了。同样的算术把 Gluon 复制的 6.590 TiB/s 换算成 7.25 TB/s，即 8 TB/s 的 90.6%，把 H100 带宽测试的 3.0 TB/s 换算成 3.35 TB/s 的 89.6%。
```check
db_ = (32*4096 + 4096*28672 + 32*28672)*2
same(db_, 236978176)
df_ = 2*32*4096*28672
same(df_, 7516192768)
rounds(Rational(df_, db_), "31.7")
rounds(Rational(2250, Rational(77, 10)), "292")
rounds(db_/(Rational(77, 10)*10**12)*10**6, "30.8")
rounds(df_/(2250*10**12)*10**6, "3.3")
rounds(db_/(Rational(3673, 100)/10**6)/10**12, "6.45")
rounds(db_/(Rational(77, 10)*10**12)/(Rational(3673, 100)/10**6)*100, "83.8")
rounds(Rational(672, 100)/Rational(77, 10)*100, "87")
rounds(Rational(6590, 1000)*2**40/10**12, "7.25")
rounds(Rational(6590, 1000)*2**40/(8*10**12)*100, "90.6")
rounds(Rational(3, 1)/Rational(335, 100)*100, "89.6")
rounds(Rational(2**40, 10**12), "1.10")
rounds(2*4096**3/(312*Rational(10)**12)*10**6, "441")
rounds(2*4096**3/(989*Rational(10)**12)*10**6, "139")
rounds(2*4096**3/(2250*Rational(10)**12)*10**6, "61.1")
rounds(Rational(245, 312)*100, "78.5")
rounds(db_/10**6, "237.0")
rounds(df_/Rational(10)**9, "7.52")
```
:::

::: widget name=occupancy
B 部分根据 kernel 的字节数和浮点运算次数把它放到屋顶线上。它打开时是 A100 上的 4,096³ fp16 矩阵乘法：受限于计算，每字节 1,365 FLOP，最多 312 TFLOP/s，至少 441 µs；教程 03 在 A100 上的 245 TFLOP/s 是这个屋顶的 78.5%。切换到 H100 和 B200，看下限降到 139 µs 和 61.1 µs。选择因果 FlashAttention 前向传播：每字节 1,020 FLOP，它在三种 GPU 上都受限于计算。然后选择“自定义”，输入 B200 上解码步的乘积，237.0 MB 和 7.52 GFLOP。它落在哪里？Li 等的 36.73 µs 对应的屋顶线比例是多少？
:::

当 kernel 只达到很低的比例时，性能分析器（profiler）能说明它的时间花在哪里。**Proton** 是 Triton 自己的性能分析器，即 `triton.profiler`，随 Triton 一起提供，需要 GPU。它记录每个 kernel 的时间，按你命名的作用域（scope）分组；它的查看器 `proton-viewer` 根据你附上的字节数和浮点运算次数，算出达到的带宽（`tbyte/s`）和 FLOP/s（16 位运算为 `tflop16/s`）。如果把它们附在 kernel 本身上，即把一个函数作为 `launch_metadata` 传给 `@triton.jit`，并给 `proton.start` 传 `hook="triton"`，它们还会给出 `util`：查看器把它定义为浮点运算次数除以峰值 FLOP/s 与字节数除以峰值带宽两者中的较大者，再除以时间，也就是 $f$，所用的峰值由 Proton 根据设备属性推出（它的 `specs.py`）。用 `backend="cupti"` 和 `mode="pcsampling"` 时，Proton 对正在运行的线程束的程序计数器采样，并为 kernel 的每一行统计线程束处于停顿状态的样本数及停顿原因：`stalled_long_scoreboard`、`stalled_barrier`、`stalled_math_pipe_throttle` 等，这是它对 NVIDIA 的 CUPTI 所报告的停顿原因的命名。先排查停顿样本多的行。执行次数多也会带来更多样本，所以要结合停顿原因和实测的优化效果来判断瓶颈。**Nsight Compute**（`ncu`）是 NVIDIA 的 kernel 性能分析器，为选定的启动收集硬件计数器，按计数器的需要多次重放一个 kernel。用 `--set full` 时，它报告内存和计算吞吐量占 GPU 峰值的比例，内存层次结构每一级的流量和命中率（Triton 的 Gluon 教程引用了它的“L2 Hit Rate”一行），实际达到的占用率（occupancy）以及模块 3 计算的理论占用率，还有线程束停顿的原因；给出 `--import-source yes` 且 kernel 带有行号信息时，这些原因按源代码行列出，Triton 默认包含行号信息，除非设置了 `TRITON_DISABLE_LINE_INFO=1`。性能分析器会拖慢它观察的东西：Li 等看到，一个被分析的推理服务引擎损失了 28% 到 54% 的吞吐量。用性能分析器找出时间花在哪里，用 `do_bench` 计时。

另起进程，用 Proton 运行同样的用例，并给每个作用域附上计数。单独用命令行采样时，省去脚本里的 `proton.start` 和 `proton.finalize` 调用，让命令行工具管理会话。这里没有运行这些分析。

```python norun
# bench_profile.py: bench.py's definitions (everything above its timing loop), then this, on a GPU.
import triton.profiler as proton

session = proton.start("lesson9")           # writes lesson9.hatchet; on NVIDIA GPUs the backend is cupti
for name, triton_fn, torch_fn, nbytes, flops in cases:
    metrics = {"bytes": nbytes, "flops16": flops} if flops else {"bytes": nbytes}
    for impl, fn in (("triton", triton_fn), ("torch", torch_fn)):
        for _ in range(10):
            with proton.scope(f"{name}/{impl}", metrics):   # a scope's metrics add up over its calls
                fn()
proton.finalize(session)
```

先用 `TRITON_INTERPRET=0 python bench_profile.py` 运行一次脚本生成报告。然后用查看器查看，另行运行命令行采样和 Nsight Compute。`ncu` 的参数取自 Triton 3.9.0 自己的 Gluon 示例和 PyTorch 2.16 中 Inductor 的基准测试包装器：

```bash norun
proton-viewer -m time/us,tbyte/s lesson9.hatchet                  # time and achieved bandwidth per scope
proton-viewer -m time/us,tflop16/s -i ".*(matmul|attention).*" lesson9.hatchet
TRITON_INTERPRET=0 proton -n samples -b cupti -m pcsampling bench_profile.py   # program-counter samples
proton-viewer --list samples.hatchet                              # the metrics recorded, stall reasons among them
proton-viewer -m num_samples/%,stalled_long_scoreboard -f function_line samples.hatchet
TRITON_INTERPRET=0 ncu --target-processes all --set full --import-source yes \
    --kernel-name-base function --kernel-name regex:matmul_kernel --launch-count 1 -o matmul python bench.py
ncu --import matmul.ncu-rep | grep "L2 Hit Rate"
```

## 重复计时、自动调优与可复现性 {#variation}

多次计时得到的分布往往有很长的右尾：一次中断、另一个进程或较低的时钟都能让一次运行变慢，却没有什么能让它快很多。均值，即 `do_bench` 的默认值，会随每一次慢的运行而移动；中位数受影响较小；第 20 和第 80 百分位数显示离散程度。正因如此，Triton 的教程和它的自动调优器都要求 `quantiles=[0.5, 0.2, 0.8]`，Liger 的基准测试也报告这三个数。（Triton 3.7.1 的文档字符串仍然承诺返回“中位运行时间”，而当时的代码同样返回均值。）`_quantile` 被它的注释称为 `np.quantile` 的纯 Python 实现，它把时间排序，并在 $q(n-1)$ 处线性插值。它和 `_summarize_statistics` 都是普通的 Python，可以在这里运行。最小值可能是受干扰最少的一次运行：用来比较两个 kernel 的最佳表现是公平的，用作做计划的时间则过于乐观。要比较两个版本，就在同一次会话中交替为它们计时，并概括各对的比值（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#variation)）。

::: example 八次计时，一个离群值
以毫秒计的八次计时，其中一次受到干扰：0.110、0.104、0.103、0.105、0.250、0.104、0.106 和 0.103。排序后，中位数位于第四个和第五个的正中间，$(0.104+0.105)/2=0.1045$。第 20 百分位数位于点 $0.2\times7=1.4$ 处，即从 0.103 到 0.104 的十分之四处：0.1034；第 80 百分位数位于 $0.8\times7=5.6$ 处，即从 0.106 到 0.110 的十分之六处：0.1084。均值为 0.123125，比中位数高 17.8%，高于八次计时中的七次。去掉离群值后，均值为 0.105，中位数为 0.104：中位数移动了 0.0005，均值移动了 0.018。动手计算用 Triton 自己的函数得到同样的数。
```check
s_ = sorted([Rational(x_, 1000) for x_ in (110, 104, 103, 105, 250, 104, 106, 103)])
same((s_[3] + s_[4])/2, Rational(1045, 10000))
same(s_[1] + Rational(4, 10)*(s_[2] - s_[1]), Rational(1034, 10000))
same(s_[5] + Rational(6, 10)*(s_[6] - s_[5]), Rational(1084, 10000))
same(sum(s_)/8, Rational(123125, 1000000))
rounds((sum(s_)/8/Rational(1045, 10000) - 1)*100, "17.8")
same(len([x_ for x_ in s_ if x_ < sum(s_)/8]), 7)
c_ = s_[:7]
same(sum(c_)/7, Rational(105, 1000))
same(c_[3], Rational(104, 1000))
same(Rational(1045, 10000) - Rational(104, 1000), Rational(5, 10000))
rounds(sum(s_)/8 - Rational(105, 1000), "0.018")
```
:::

动手计算中的 GPU 模型让每次运行都有 1% 的概率耗时增加 50%，在那里，`do_bench` 的均值在每种大小下都比中位数高 0.4% 到 0.8%：即离群值所占的份额乘以它们超出的幅度，平均为 0.5%。一次会话中得到的中位数，只能在 GPU 本身可复现的程度上复现。峰值 FLOP/s 与时钟成正比。A100 的 312 TFLOP/s 是 108 个 SM 乘以每个时钟周期 2,048 次浮点运算，再乘以 1,410 MHz（每个时钟周期的速率来自 `triton.testing.set_gpu_clock` 中的公式，时钟取自 Luo 等对 A100 PCIe 的表格，两者是同一款芯片）：311.9。H100 的 989 是 1,830 MHz 下的数字（Shah 等，2024），即 132 个 SM 乘以每个时钟周期 4,096 次浮点运算：989.4。实际运行频率可能受功耗限制而下降（Li 等，2026），所以受限于计算的 kernel 的时间可能在一次长时间的基准测试中漂移。FlashAttention-3 的基准测试把时钟固定在 1,830 MHz，“以减小波动”，并对 100 次重复取平均。Triton 在 `triton.testing` 中提供 `set_gpu_clock`，这是一个上下文管理器，用 `nvidia-smi --lock-gpu-clocks` 和 `--lock-memory-clocks` 锁定 SM 时钟和显存时钟，默认为 1,350 MHz 和 1,215 MHz，之后再把它们重置；它的公式假定 A100 的 108 个 SM，对此 1,350 MHz 给出 298.6 TFLOP/s。这个[辅助函数](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py#L682-L707)针对物理编号为 0 的 GPU，还会更改持久化模式，退出时重置设置，并不恢复先前的值。不要在共享设备上使用它。应记录时钟策略，并在部署条件下比较。在 B200 上，Li 等发现 L2 的带宽随锁定的 SM 时钟成比例下降，在 1,005 MHz 时低 49%，建议低精度基准测试采用与部署时相同的工作集和时钟。他们自己的数据给出了应当预期的离散程度：每个点的五次测量彼此相差在 0.6% 以内，同型号的第二块 GPU 相差在 5.3% 以内。在完整的训练运行上，差异更大：FlashAttention 的 BERT-large 运行用了 17.4 ± 1.4 分钟，而基线为 20.0 ± 1.5 分钟，各自在 8 块 A100 上取 10 次运行的平均（Dao 等，2022）。像这些来源那样，为每个数字报告 GPU、它的时钟策略、软件版本和所用的统计量。

自动调优把这一切都放大了。在 GPU 上，`triton.autotune` 用默认参数的 `do_bench` 为每个配置（config）计时，要求 `quantiles=(0.5, 0.2, 0.8)`，并保留这些列表中最小的那个配置，比较时先比中位数。缓存未命中时，每个配置可能需要编译一次（在 `do_bench` 内的第一次调用时）。此外还要花约十分之一秒的 GPU 时间，包括五次估计用的运行和按 25 ms、100 ms 的预算安排的预热及计时运行。若单次耗时很长，运行一次就可能超出预算。自动调优器在进程的整个生命周期内把它的选择记在内存中，每个键一个（`Autotuner.cache`）；键由 `key` 参数的值和张量参数的数据类型组成。在动手计算的模型中，重复的键只启动一次缓存的配置，什么也不计时；新的键则把八个配置全部重新计时。跨进程时，编译好的 kernel 来自 `TRITON_CACHE_DIR` 中的缓存，计时结果却不是，除非给 `triton.autotune` 传 `cache_results=True`，或者设置 `TRITON_CACHE_AUTOTUNING=1`。这时，若调优键非空，[自动调优器](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/autotuner.py#L174-L211)把计时结果写入同一目录下的文件 `<kernel>.autotune.json`，以 Triton 的版本、后端、kernel 的源代码、改变编译的环境变量、键和配置列表的哈希为索引，所以其中任何一项变化都会重新调优。如果有任何配置带有 `pre_hook`，由于它无法保存，就什么也不写，每次调优都重新计时；在解释器（interpreter）下也什么都不写。`TRITON_PRINT_AUTOTUNING=1` 打印每次调优的挂钟时间，包括编译。选择的可靠程度取决于计时：中位数之差小于中位数本身离散程度的配置，会在一次次调优之间互换位置（练习 9.3）。

::: example 调优的代价
在 H100 上，一个运行 180 µs 的配置得到 $\hat t=260.1$ µs，所以有 96 次预热运行和 384 次计时运行，花费 0.119 s 的 GPU 时间；运行 5 µs 的配置花费 0.102 s，运行 2 ms 的花费 0.136 s。十六个各运行约 180 µs 的配置，不算任何编译，每个键就要花 1.9 s；一个以十种不同形状调用这个 kernel 的模型，在每个新进程中都要付十次，共 19 s，除非把计时结果缓存起来。在动手计算的模型中，`triton.autotune` 为一个 4,096³ 乘积的八个配置计时，用了 0.962 s 的 GPU 时间，公式给出 0.957 s，并选出了最快的那个。
```check
fh_ = Rational(268435456)/(Rational(335, 100)*10**12)
def plan_(k_run):
    est = (fh_ + k_run)*1000
    n_w, n_r = max(1, floor(25/est)), max(1, floor(100/est))
    return n_w, n_r, k_run + 5*(fh_ + k_run) + n_w*k_run + n_r*(fh_ + k_run)
k_ = Rational(180, 10**6)
rounds((fh_ + k_)*10**6, "260.1")
same(plan_(k_)[:2], (96, 384))
rounds(plan_(k_)[2], "0.119")
rounds(plan_(Rational(5, 10**6))[2], "0.102")
rounds(plan_(Rational(2, 1000))[2], "0.136")
rounds(16*plan_(k_)[2], "1.9")
rounds(160*plan_(k_)[2], "19")
```
:::

::: compute 预测，以及在 GPU 模型上运行的 Triton 的 do_bench 和自动调优器
第一个代码块是本课所用的项目库：`kernels.py` 中第 1 到 8 课的屋顶线以及字节和浮点运算计数函数，有四处改动。`GPUS` 包含 A100、H100 和 B200 及其 L2 容量，而 `kernels.py` 中只有 H100。`swiglu_bwd_bytes` 和 `attention_bwd_flops` 是新增的，`attention_bwd_bytes` 来自模块 8，因为库不统计 SwiGLU 或注意力的反向传播。`do_bench_plan` 是 `do_bench` 的算术。`SimEvent`、`SimGPU` 和 `SimKernel` 构成一个 GPU 模型，恰好提供 `do_bench` 和自动调优器向 Triton 驱动索要的东西，使 Triton 3.9.0 自己的 `do_bench` 和 `triton.autotune` 能原封不动地在这里对着模拟的时间运行。它的文档字符串说明了它模拟什么；它的抖动、离群值和八个配置的效率都是编造的，它的时间是模型的时间，而不是 GPU 的。第二个代码块打印：(1) 第 1 和第 2 部分每个 kernel 在三种 GPU 上的屋顶线；(2) 每种 L2 能放下什么；(3) 清空和运行次数，分别按公式和由 `do_bench` 本身在模型 H100 上得出，附上各次运行的统计量，以及不做清空时同样的运行；(4) `do_bench` 的统计函数对例题中八次计时给出的结果；(5) 自动调优的代价，分别按公式和由 `triton.autotune` 在模型上得出；(6) 换算成屋顶线比例的已发表测量结果。它不运行任何 kernel，不打印本机的任何计时，只需几秒钟。
```python
# GPU Kernels with Triton, Lesson 9: the project's library as this lesson uses it (kernels.py: the roofline and the
# byte and FLOP counters of Lessons 1 to 8), with the GPUs' figures, do_bench's arithmetic and a model GPU for
# Triton's own do_bench and autotuner. Triton 3.9.0, PyTorch 2.16.
import os

# Read when triton and NumPy are imported, so they come first (as in every lesson).
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import math
import random

import torch
import triton
import triton.testing
from triton.testing import _quantile, _summarize_statistics   # do_bench's statistics: plain Python

MiB = 2**20

# -------------------------------------------------------------------------------- speed by arithmetic

GPUS = {   # HBM bandwidth (bytes/s), dense bf16/fp16 tensor-core FLOP/s, FP32 FLOP/s without tensor cores (PyTorch's
          # device_info.py), L2 bytes (the A100's "40 MB" read as MiB), SMs
    "A100": {"bandwidth": 2.039e12, "flops": 312e12, "fp32": 19.5e12, "l2": 40 * MiB, "sms": 108},
    "H100": {"bandwidth": 3.35e12, "flops": 989e12, "fp32": 67e12, "l2": 50 * MiB, "sms": 132,
             "l2_bandwidth": 9.4e12},   # L2 bandwidth measured by Li and others (2026); used only by the model GPU
    "B200": {"bandwidth": 7.7e12, "flops": 2250e12, "fp32": 75e12, "l2": 126.5 * MiB, "sms": 148},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


# ------------------------------------------------------- the byte and FLOP counters of Lessons 1 to 8 (kernels.py)

def add_bytes(n, elem):
    return 3 * n * elem   # read x and y, write the sum


def swiglu_bytes(n, elem, fused=True):
    """Fused: read a, b, write out. Eager (swiglu_ref): sigmoid reads 1 writes 1, each product reads 2 writes 1."""
    return (3 if fused else 2 + 3 + 3) * n * elem


def swiglu_bwd_bytes(n, elem):
    """New here (Module 5's count): the backward kernel reads a, b and dout and writes da and db."""
    return 5 * n * elem


def softmax_bytes(rows, cols, elem, kind="fused"):
    """Bytes moved: "fused" reads the matrix once and writes it once; "looped" reads it twice; "eager" counts
    tutorial 02's naive_softmax, five PyTorch kernels that read 5RC + 2R and write 3RC + 2R elements."""
    n = {"fused": 2 * rows * cols, "looped": 3 * rows * cols, "eager": 8 * rows * cols + 4 * rows}[kind]
    return n * elem


def norm_bytes(rows, cols, elem, params=1):
    """A norm's forward pass: read x, write y (rows x cols each), read `params` vectors of cols (w; w and b),
    write one or two fp32 numbers per row (1/rms; mean and 1/std)."""
    return 2 * rows * cols * elem + params * cols * elem + params * 4 * rows


def rmsnorm_bwd_bytes(rows, cols, elem, programs):
    """Read dy and x, write dx (rows x cols each), read w, read 1/rms (fp32, a row each); two-stage dweight writes
    and rereads `programs` fp32 rows of partial sums and writes dweight."""
    return 3 * rows * cols * elem + cols * elem + 4 * rows + 2 * programs * cols * 4 + cols * elem


def matmul_flops(M, N, K):
    return 2 * M * N * K


def matmul_bytes(M, N, K, elem):
    """The least traffic: read A and B once, write C once."""
    return (M * K + K * N + M * N) * elem


def cross_entropy_bytes(n_tokens, vocab, elem):
    """The fused kernel's traffic: the logits read twice (the log-sum-exp pass, the gradient pass) and the
    gradient written once over them; a target, a loss and a log-sum-exp per token."""
    return 3 * n_tokens * vocab * elem + n_tokens * (8 + 4 + 4)


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


def attention_bwd_flops(B, H, T, D, causal=True, products=7):
    """New here. The backward pass's matrix products, each as large as one of the forward pass's two: the
    library's dK/dV kernel recomputes S and does P^T dO, dO V^T and dS^T Q (4), its dQ kernel recomputes S
    and dP and does dS K (3): 7, 3.5 times the forward FLOPs. FlashAttention-2 counts 5 (2.5 times)."""
    return attention_flops(B, H, T, D, causal) * products // 2


def attention_bwd_bytes(B, H, H_kv, T, D, elem):
    """As in Module 8. The library's three backward kernels, each reading what it needs once: the preprocess reads
    O and dO and writes D; dK/dV reads Q, dO, K, V, the log-sum-exp and D and writes dK, dV; dQ reads Q, dO,
    K, V, the log-sum-exp and D and writes dQ. The per-query numbers are fp32."""
    return (7 * B * H + 6 * B * H_kv) * T * D * elem + (4 + 8 + 8) * B * H * T


# ------------------------------------------------------------- what triton.testing.do_bench does (Triton 3.9.0)

FLUSH_BYTES = 256 * MiB   # do_bench zeroes a 256 MiB buffer before every timed run (get_empty_cache_for_benchmark)


def do_bench_plan(kernel_s, flush_s, warmup=25, rep=100):
    """Warm-up and timed runs as do_bench chooses them, and the GPU time it spends, for a kernel that always takes
    kernel_s seconds after a flush of flush_s: one first call; five flushed runs to estimate; n_warmup runs
    without flushes; n_repeat flushed runs. warmup and rep are milliseconds."""
    estimate_ms = (flush_s + kernel_s) * 1e3
    n_warmup = max(1, int(warmup / estimate_ms))
    n_repeat = max(1, int(rep / estimate_ms))
    gpu_s = kernel_s + 5 * (flush_s + kernel_s) + n_warmup * kernel_s + n_repeat * (flush_s + kernel_s)
    return n_warmup, n_repeat, gpu_s


# ------------------------------------------- a model GPU, to run Triton's do_bench and autotuner without one

class SimEvent:
    """A CUDA event of the model GPU: record() reads the stream's clock; elapsed_time() is in milliseconds."""
    def __init__(self, gpu):
        self.gpu, self.t = gpu, None

    def record(self):
        self.t = self.gpu.clock

    def elapsed_time(self, end):
        return (end.t - self.t) * 1e3


class SimGPU:
    """A model of one stream of a GPU, not a measurement. Launches advance the stream's clock by the kernel's
    roofline time, at the L2's bandwidth when the kernel's bytes fit in L2 and are still there from its last run,
    else at HBM's. do_bench's flush (zeroing 256 MiB at HBM bandwidth) empties the L2. Every run is jittered by
    a lognormal factor (sigma 1%), and one run in 100 is slowed by half, as if another process shared the GPU:
    both are invented, to show what the statistics do. The host launches instantly here; on a real GPU it does not.
    It provides what do_bench and the autotuner ask of Triton's driver: the device interface (Event,
    synchronize), the flush buffer and clear_cache, and the benchmarker."""
    def __init__(self, gpu="H100", seed=0, flush=True, jitter=0.01, outliers=0.01, slow=1.5):
        self.g, self.flush = GPUS[gpu], flush
        self.jitter, self.outliers, self.slow = jitter, outliers, slow
        self.rng = random.Random(seed)
        self.clock = self.flush_s = 0.0
        self.launches = self.flushes = 0
        self.resident = None   # the kernel whose bytes are in L2

    def Event(self, enable_timing=False):
        return SimEvent(self)

    def synchronize(self):
        pass

    def get_device_interface(self):
        return self

    def get_empty_cache_for_benchmark(self):
        return FLUSH_BYTES

    def clear_cache(self, cache):
        self.flushes += 1
        if self.flush:
            self.clock += cache / self.g["bandwidth"]
            self.flush_s += cache / self.g["bandwidth"]
            self.resident = None

    def get_benchmarker(self):
        return triton.testing.do_bench

    def launch(self, name, nbytes, flops=0.0):
        warm = self.resident == name
        t = max(nbytes / self.g["l2_bandwidth" if warm else "bandwidth"], flops / self.g["flops"])
        t *= math.exp(self.rng.gauss(0.0, self.jitter))
        if self.rng.random() < self.outliers:
            t *= self.slow
        self.clock += t
        self.launches += 1
        self.resident = name if nbytes <= self.g["l2"] else None


def bench_model(sim, name, nbytes, flops=0.0, **kwargs):
    """triton.testing.do_bench itself, timing a launch on the model GPU."""
    triton.runtime.driver.set_active(sim)
    try:
        return triton.testing.do_bench(lambda: sim.launch(name, nbytes, flops), **kwargs)
    finally:
        triton.runtime.driver.set_active(None)   # back to Triton's own lookup, which finds no GPU here


class SimKernel:
    """Stands in for a compiled kernel in triton.autotune: a launch takes the time `times_us` gives its
    configuration (BM, BN, BK) on the model GPU. Only the cost and the bookkeeping of tuning are real here."""
    arg_names = ["a_ptr", "M"]

    def __init__(self, sim, times_us):
        self.sim, self.times_us, self.launches = sim, times_us, 0

        def matmul_kernel(a_ptr, M):   # the autotuner looks for the Python function behind a kernel
            pass
        self.fn = matmul_kernel

    def run(self, *args, grid, warmup, **meta):
        self.launches += 1
        us = self.times_us[(meta["BM"], meta["BN"], meta["BK"])]
        self.sim.launch("matmul", 0.0, us * 1e-6 * self.sim.g["flops"])
```
```python
def us(seconds):
    return f"{seconds * 1e6:,.1f} us" if seconds < 1e-3 else f"{seconds * 1e3:,.2f} ms"


print("1. The roofline of every kernel of Parts 1 and 2 (each pass's compulsory traffic; FLOPs on the tensor cores)")
R, V, d, n_swiglu = 65536, 50304, 768, 4096 * 14336   # 64 x 1,024 tokens; GPT-2's vocabulary; Llama 3 8B's MLP
B, H, T, D = 4, 16, 4096, 128                         # FlashAttention-2's benchmark shape at T = 4,096
kernels = [
    ("add, fp32, n = 2^26", add_bytes(2**26, 4), 0),
    ("SwiGLU fwd, bf16, 4,096 x 14,336", swiglu_bytes(n_swiglu, 2), 0),
    ("SwiGLU bwd, bf16, 4,096 x 14,336", swiglu_bwd_bytes(n_swiglu, 2), 0),
    ("softmax looped, bf16, 65,536 x 50,304", softmax_bytes(R, V, 2, "looped"), 0),
    ("RMSNorm fwd, fp32, 65,536 x 768", norm_bytes(R, d, 4, 1), 0),
    ("LayerNorm fwd, fp32, 65,536 x 768", norm_bytes(R, d, 4, 2), 0),
    ("RMSNorm bwd, fp32, 65,536 x 768", rmsnorm_bwd_bytes(R, d, 4, 64), 0),
    ("matmul 4,096^3, fp16", matmul_bytes(4096, 4096, 4096, 2), matmul_flops(4096, 4096, 4096)),
    ("cross-entropy, bf16, 65,536 x 50,304", cross_entropy_bytes(R, V, 2), 0),
    ("attention fwd, fp16, causal", attention_bytes(B, H, H, T, D, 2), attention_flops(B, H, T, D, True)),
    ("attention fwd, fp16, not causal", attention_bytes(B, H, H, T, D, 2), attention_flops(B, H, T, D, False)),
    ("attention bwd, fp16, causal, 7 products", attention_bwd_bytes(B, H, H, T, D, 2),
     attention_bwd_flops(B, H, T, D, True, 7)),
    ("attention bwd, causal, FA-2's 5 products", attention_bwd_bytes(B, H, H, T, D, 2),
     attention_bwd_flops(B, H, T, D, True, 5)),
]
print(f"   {'kernel':40s} {'bytes':>15s} {'GFLOP':>7s} {'FLOP/B':>6s}   {'A100':>11s} {'H100':>11s} {'B200':>11s}")
for name, nbytes, flops in kernels:
    cells = []
    for gpu in GPUS:
        r = roofline(nbytes, flops, gpu)
        cells.append(f"{us(r['seconds']):>9s} {r['bound'][0]}")
    fl = f"{flops / 1e9:7.1f}" if flops else "      -"
    it = f"{flops / nbytes:6.0f}" if flops else "     -"
    print(f"   {name:40s} {nbytes:15,d} {fl} {it}   " + " ".join(cells))
for gpu, g in GPUS.items():
    print(f"   {gpu}: ridge {g['flops'] / g['bandwidth']:.0f} FLOP/byte on the tensor cores, "
          f"{g['fp32'] / g['bandwidth']:.1f} on FP32 without them")
bound = [(flops / nbytes) / (GPUS[g]["flops"] / GPUS[g]["bandwidth"]) for _, nbytes, flops in kernels if flops
         for g in GPUS]
print(f"   compute-bound rows: intensity {min(bound):.1f} to {max(bound):.1f} times the ridge; memory-bound rows: "
      f"B200 floor {GPUS['B200']['bandwidth'] / GPUS['H100']['bandwidth']:.2f} times lower than the H100's")
sfu = 16 * GPUS["H100"]["sms"] * 1.83e9   # H100 special-function units: 16 per SM per clock (FlashAttention-3)
for name, exps, nbytes in (("SwiGLU fwd", n_swiglu, swiglu_bytes(n_swiglu, 2)),
                           ("softmax looped and cross-entropy, 2 per element", 2 * R * V, softmax_bytes(R, V, 2, "looped"))):
    print(f"   H100, {name}: exponentials at {sfu / 1e12:.2f} TFLOP/s take {us(exps / sfu)}, "
          f"{exps / sfu / roofline(nbytes)['seconds']:.1%} of the memory time")
fa_fwd = attention_flops(B, H, T, D, True)
print(f"   causal attention backward / forward FLOPs: {attention_bwd_flops(B, H, T, D, True, 7) / fa_fwd:.1f} here, "
      f"{attention_bwd_flops(B, H, T, D, True, 5) / fa_fwd:.1f} counted as FlashAttention-2 does")

print("\n2. What fits in L2 (the bytes a kernel touches against the L2's capacity)")
for gpu, g in GPUS.items():
    l2 = g["l2"]
    print(f"   {gpu}: {l2 / MiB:g} MiB = {int(l2):,} bytes; fp32 add up to n = {int(l2 // 12):,}; "
          f"fp16 N x N matmul (A, B, C) up to N = {math.isqrt(int(l2 // 6)):,}; "
          f"4,096^3 fp16 ({matmul_bytes(4096, 4096, 4096, 2) / MiB:g} MiB) fits: "
          f"{matmul_bytes(4096, 4096, 4096, 2) <= l2}")
eff = 0.647 * GPUS["B200"]["l2"]
print(f"   B200 at 64.7% of its L2 ({eff / MiB:.1f} MiB): fp32 add up to n = {int(eff // 12):,}, "
      f"fp16 matmul up to N = {math.isqrt(int(eff // 6)):,}")
gate_up = 2 * 14336 * 4096   # Llama 3.1 8B's gate and up projections, one weight matrix
print(f"   Llama 3.1 8B gate-up weight: bf16 {gate_up * 2 / MiB:g} MiB, NVFP4 {gate_up // 2 / MiB:g} MiB "
      f"+ scales {gate_up // 16 / MiB:g} MiB = {(gate_up // 2 + gate_up // 16) / MiB:g} MiB, "
      f"against the B200's {GPUS['B200']['l2'] / MiB:g} MiB")
print(f"   attention fwd working set at the shape above: {attention_bytes(B, H, H, T, D, 2) / MiB:,.0f} MiB")

print("\n3. triton.testing.do_bench (Triton 3.9.0): its flush and its run counts")
for gpu, g in GPUS.items():
    flush = FLUSH_BYTES / g["bandwidth"]
    plans = []
    for k in (5e-6, 20e-6, 1e-3):
        n_w, n_r, gpu_s = do_bench_plan(k, flush)
        plans.append(f"{us(k)}: {n_w:,} + {n_r:,} runs, {gpu_s * 1e3:.1f} ms")
    print(f"   {gpu}: flush {us(flush)};  " + ";  ".join(plans))
print("   do_bench itself on the model H100 (jitter 1%, 1 run in 100 slowed by half; times are the model's):")
cases = [("add, fp32, n = 2^18", add_bytes(2**18, 4), 0),
         ("add, fp32, n = 2^20", add_bytes(2**20, 4), 0),
         ("add, fp32, n = 2^26", add_bytes(2**26, 4), 0),
         ("matmul 4,096^3, fp16", matmul_bytes(4096, 4096, 4096, 2), matmul_flops(4096, 4096, 4096))]
for name, nbytes, flops in cases:
    roof = roofline(nbytes, flops, "H100")["seconds"]
    n_w, n_r, _ = do_bench_plan(roof, FLUSH_BYTES / GPUS["H100"]["bandwidth"])
    sim = SimGPU("H100", seed=1)
    t = bench_model(sim, name, nbytes, flops, return_mode="all")
    model_w = sim.launches - 6 - len(t)
    mean, median = _summarize_statistics(t, None, "mean"), _summarize_statistics(t, None, "median")
    p20, p80 = _quantile(t, [0.2, 0.8])
    print(f"   {name}: roofline {us(roof)}; formula {n_w:,} warm-up + {n_r:,} timed runs, "
          f"model {model_w:,} + {len(t):,}")
    print(f"      mean {mean * 1e3:.3f} us, median {median * 1e3:.3f}, p20 {p20 * 1e3:.3f}, p80 {p80 * 1e3:.3f}, "
          f"min {min(t) * 1e3:.3f}, max {max(t) * 1e3:.3f}; mean / median {mean / median:.4f}")
    print(f"      GPU time {sim.clock * 1e3:.1f} ms, {sim.flush_s / sim.clock:.1%} of it flushing")
    nf = SimGPU("H100", seed=1, flush=False)
    m = bench_model(nf, name, nbytes, flops, return_mode="median")
    print(f"      without the flush: median {m * 1e3:.3f} us, {median / m:.2f} times faster, "
          f"{nf.launches:,} launches")

print("\n4. Eight recorded timings (ms) through do_bench's own statistics")
samples = [0.110, 0.104, 0.103, 0.105, 0.250, 0.104, 0.106, 0.103]
print("   quantiles (0.5, 0.2, 0.8):", [round(v, 6) for v in _quantile(samples, [0.5, 0.2, 0.8])])
for mode in ("mean", "median", "min", "max"):
    print(f"   return_mode={mode!r}: {_summarize_statistics(samples, None, mode):.6f}")
clean = [s for s in samples if s < 0.2]
print(f"   without the outlier: mean {_summarize_statistics(clean, None, 'mean'):.6f}, "
      f"median {_summarize_statistics(clean, None, 'median'):.6f}")

print("\n5. Autotuning's cost: do_bench per configuration and key")
flush = FLUSH_BYTES / GPUS["H100"]["bandwidth"]
for k in (5e-6, 180e-6, 2e-3):
    print(f"   H100, a kernel of {us(k)}: {do_bench_plan(k, flush)[2]:.3f} s of GPU time per configuration")
configs = [triton.Config({"BM": 128, "BN": 256, "BK": 64}, num_stages=3, num_warps=8),
           triton.Config({"BM": 64, "BN": 256, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 128, "BN": 128, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 128, "BN": 64, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 64, "BN": 128, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 128, "BN": 32, "BK": 32}, num_stages=4, num_warps=4),
           triton.Config({"BM": 64, "BN": 32, "BK": 32}, num_stages=5, num_warps=2),
           triton.Config({"BM": 32, "BN": 64, "BK": 32}, num_stages=5, num_warps=2)]
efficiency = [0.78, 0.74, 0.76, 0.70, 0.66, 0.60, 0.52, 0.50]   # invented: a fraction of the 139.0 us roofline
roof = roofline(matmul_bytes(4096, 4096, 4096, 2), matmul_flops(4096, 4096, 4096), "H100")["seconds"]
times_us = {(c.kwargs["BM"], c.kwargs["BN"], c.kwargs["BK"]): roof * 1e6 / e for c, e in zip(configs, efficiency)}
sim = SimGPU("H100", seed=3)
kernel = SimKernel(sim, times_us)
tuned = triton.autotune(configs, key=["M"])(kernel)
a = torch.empty(16, dtype=torch.float16)   # only its dtype matters: the autotuner adds it to the key
triton.runtime.driver.set_active(sim)
try:
    tuned[(1,)](a, 4096)
    first = (sim.clock, sim.flush_s, kernel.launches)
    predicted = sum(do_bench_plan(t * 1e-6, flush)[2] for t in times_us.values()) + times_us[(128, 256, 64)] * 1e-6
    print(f"   model, 8 configurations of a 4,096^3 matmul: {first[0]:.3f} s of GPU time "
          f"(formula {predicted:.3f} s), {first[1] / first[0]:.1%} flushing, {first[2]:,} launches")
    best = tuned.best_config.kwargs
    print(f"   chosen: {best['BM']} x {best['BN']} x {best['BK']}; the medians it compared (us):",
          ", ".join(f"{v[0] * 1e3:.1f}" for v in tuned.configs_timings.values()))
    tuned[(1,)](a, 4096)
    print(f"   same key again: {kernel.launches - first[2]} launch, the cached configuration's; nothing timed")
    before = kernel.launches
    tuned[(1,)](a, 8192)
    print(f"   a new key (M = 8,192): {kernel.launches - before:,} launches; keys cached: {list(tuned.cache)}")
finally:
    triton.runtime.driver.set_active(None)
print(f"   16 configurations near 180 us: {16 * do_bench_plan(180e-6, flush)[2]:.1f} s per key, "
      f"{10 * 16 * do_bench_plan(180e-6, flush)[2]:.0f} s for ten keys")

print("\n6. Published measurements against the roofline")
fa3 = attention_flops(4, 16, 8448, 128, False)   # FlashAttention-3's ablation: batch 4, 8,448 tokens, 16 heads
fa3_bytes = attention_bytes(4, 16, 16, 8448, 128, 2)
print(f"   FA-3 ablation: {fa3:,} FLOPs, {fa3_bytes:,} bytes, intensity {fa3 / fa3_bytes:,.0f}; "
      f"3.538 ms is {fa3 / 3.538e-3 / 1e12:.0f} TFLOP/s, {fa3 / 3.538e-3 / 989e12:.1%} of 989; "
      f"roofline {us(roofline(fa3_bytes, fa3)['seconds'])}; 4.105 ms is {fa3 / 4.105e-3 / 1e12:.0f} TFLOP/s, "
      f"4.021 ms {fa3 / 4.021e-3 / 1e12:.0f}")
for label, value, peak in (("FA-2 forward, A100", 230, 312), ("FA-2 forward + backward, H100", 335, 989),
                           ("FA-3 forward fp16, H100", 740, 989), ("tutorial 03 matmul, A100", 245, 312),
                           ("tutorial 03 row-major, A100", 220, 312)):
    print(f"   {label}: {value} of {peak} TFLOP/s = {value / peak:.1%}")
for label, tib, peak in (("Gluon memcpy, GB200", 6.590, 8e12), ("Gluon memcpy R=1, GB200", 6.574, 8e12),
                         ("Gluon add, warp-specialised, GB200", 5.98, 8e12)):
    print(f"   {label}: {tib:.3f} 'TB/s' = {tib:.3f} x 2^40 B/s = {tib * 2**40 / 1e12:.2f} TB/s, "
          f"{tib * 2**40 / peak:.1%} of 8 TB/s")
for label, tbs, gpu in (("H100 streaming probe", 3.0, "H100"), ("B200 streaming probe", 6.72, "B200")):
    print(f"   {label}: {tbs} TB/s = {tbs * 1e12 / GPUS[gpu]['bandwidth']:.1%} of {GPUS[gpu]['bandwidth'] / 1e12:g} TB/s")
dec_bytes, dec_flops = matmul_bytes(32, 28672, 4096, 2), matmul_flops(32, 28672, 4096)
dec = roofline(dec_bytes, dec_flops, "B200")
print(f"   decode GEMM, bf16, M = 32, K = 4,096, N = 28,672 on a B200: {dec_bytes:,} bytes, {dec_flops:,} FLOPs, "
      f"intensity {dec['intensity']:.1f}, {dec['bound']}-bound, roofline {us(dec['seconds'])}")
print(f"      streaming 36.73 us: {dec_bytes / 36.73e-6 / 1e12:.2f} TB/s, {dec['seconds'] / 36.73e-6:.1%} of the roofline;"
      f" hot 36.28 us: {dec['seconds'] / 36.28e-6:.1%}")
nv = gate_up // 2 + gate_up // 16
print(f"   NVFP4 gate-up weights and scales {nv:,} bytes: hot 7.09 us = {nv / 7.09e-6 / 1e12:.2f} TB/s, "
      f"streaming 12.64 us = {nv / 12.64e-6 / 1e12:.2f} TB/s; HBM roofline {us(nv / GPUS['B200']['bandwidth'])}")
print(f"   peaks from clocks: A100 108 x 2,048 x 1,410 MHz = {108 * 2048 * 1.41e9 / 1e12:.1f} TFLOP/s; "
      f"H100 132 x 4,096 x 1,830 MHz = {132 * 4096 * 1.83e9 / 1e12:.1f}")
print(f"   triton.testing.set_gpu_clock() defaults (1,350 and 1,215 MHz): "
      f"{1e-6 * 2 * 108 * 4 * 256 * 1350:.1f} TFLOP/s and {640 * 2 * 1215 * 1e-3:.1f} GB/s")
```
```output
1. The roofline of every kernel of Parts 1 and 2 (each pass's compulsory traffic; FLOPs on the tensor cores)
   kernel                                             bytes   GFLOP FLOP/B          A100        H100        B200
   add, fp32, n = 2^26                          805,306,368       -      -    395.0 us m  240.4 us m  104.6 us m
   SwiGLU fwd, bf16, 4,096 x 14,336             352,321,536       -      -    172.8 us m  105.2 us m   45.8 us m
   SwiGLU bwd, bf16, 4,096 x 14,336             587,202,560       -      -    288.0 us m  175.3 us m   76.3 us m
   softmax looped, bf16, 65,536 x 50,304     19,780,337,664       -      -     9.70 ms m   5.90 ms m   2.57 ms m
   RMSNorm fwd, fp32, 65,536 x 768              402,918,400       -      -    197.6 us m  120.3 us m   52.3 us m
   LayerNorm fwd, fp32, 65,536 x 768            403,183,616       -      -    197.7 us m  120.4 us m   52.4 us m
   RMSNorm bwd, fp32, 65,536 x 768              604,641,280       -      -    296.5 us m  180.5 us m   78.5 us m
   matmul 4,096^3, fp16                         100,663,296   137.4   1365    440.5 us c  139.0 us c   61.1 us c
   cross-entropy, bf16, 65,536 x 50,304      19,781,386,240       -      -     9.70 ms m   5.90 ms m   2.57 ms m
   attention fwd, fp16, causal                  269,484,032   274.9   1020    881.2 us c  278.0 us c  122.2 us c
   attention fwd, fp16, not causal              269,484,032   549.8   2040     1.76 ms c  555.9 us c  244.3 us c
   attention bwd, fp16, causal, 7 products      877,658,112   962.3   1096     3.08 ms c  973.0 us c  427.7 us c
   attention bwd, causal, FA-2's 5 products     877,658,112   687.4    783     2.20 ms c  695.0 us c  305.5 us c
   A100: ridge 153 FLOP/byte on the tensor cores, 9.6 on FP32 without them
   H100: ridge 295 FLOP/byte on the tensor cores, 20.0 on FP32 without them
   B200: ridge 292 FLOP/byte on the tensor cores, 9.7 on FP32 without them
   compute-bound rows: intensity 2.7 to 13.3 times the ridge; memory-bound rows: B200 floor 2.30 times lower than the H100's
   H100, SwiGLU fwd: exponentials at 3.86 TFLOP/s take 15.2 us, 14.4% of the memory time
   H100, softmax looped and cross-entropy, 2 per element: exponentials at 3.86 TFLOP/s take 1.71 ms, 28.9% of the memory time
   causal attention backward / forward FLOPs: 3.5 here, 2.5 counted as FlashAttention-2 does

2. What fits in L2 (the bytes a kernel touches against the L2's capacity)
   A100: 40 MiB = 41,943,040 bytes; fp32 add up to n = 3,495,253; fp16 N x N matmul (A, B, C) up to N = 2,643; 4,096^3 fp16 (96 MiB) fits: False
   H100: 50 MiB = 52,428,800 bytes; fp32 add up to n = 4,369,066; fp16 N x N matmul (A, B, C) up to N = 2,956; 4,096^3 fp16 (96 MiB) fits: False
   B200: 126.5 MiB = 132,644,864 bytes; fp32 add up to n = 11,053,738; fp16 N x N matmul (A, B, C) up to N = 4,701; 4,096^3 fp16 (96 MiB) fits: True
   B200 at 64.7% of its L2 (81.8 MiB): fp32 add up to n = 7,151,768, fp16 matmul up to N = 3,782
   Llama 3.1 8B gate-up weight: bf16 224 MiB, NVFP4 56 MiB + scales 7 MiB = 63 MiB, against the B200's 126.5 MiB
   attention fwd working set at the shape above: 257 MiB

3. triton.testing.do_bench (Triton 3.9.0): its flush and its run counts
   A100: flush 131.7 us;  5.0 us: 182 + 731 runs, 101.5 ms;  20.0 us: 164 + 659 runs, 104.0 ms;  1.00 ms: 22 + 88 runs, 128.2 ms
   H100: flush 80.1 us;  5.0 us: 293 + 1,174 runs, 101.8 ms;  20.0 us: 249 + 998 runs, 105.4 ms;  1.00 ms: 23 + 92 runs, 128.8 ms
   B200: flush 34.9 us;  5.0 us: 627 + 2,508 runs, 103.3 ms;  20.0 us: 455 + 1,822 runs, 109.4 ms;  1.00 ms: 24 + 96 runs, 129.5 ms
   do_bench itself on the model H100 (jitter 1%, 1 run in 100 slowed by half; times are the model's):
   add, fp32, n = 2^18: roofline 0.9 us; formula 308 warm-up + 1,233 timed runs, model 308 + 1,233
      mean 0.943 us, median 0.939, p20 0.931, p80 0.948, min 0.910, max 1.430; mean / median 1.0043
      GPU time 100.5 ms, 98.7% of it flushing
      without the flush: median 0.335 us, 2.81 times faster, 372,977 launches
   add, fp32, n = 2^20: roofline 3.8 us; formula 298 warm-up + 1,192 timed runs, model 298 + 1,192
      mean 3.774 us, median 3.757, p20 3.723, p80 3.791, min 3.642, max 5.720; mean / median 1.0044
      GPU time 100.8 ms, 95.1% of it flushing
      without the flush: median 1.339 us, 2.81 times faster, 93,248 launches
   add, fp32, n = 2^26: roofline 240.4 us; formula 77 warm-up + 311 timed runs, model 77 + 311
      mean 242.260 us, median 240.463, p20 238.419, p80 242.475, min 233.376, max 363.487; mean / median 1.0075
      GPU time 120.8 ms, 21.0% of it flushing
      without the flush: median 240.363 us, 1.00 times faster, 524 launches
   matmul 4,096^3, fp16: roofline 139.0 us; formula 114 warm-up + 456 timed runs, model 113 + 455
      mean 139.630 us, median 138.864, p20 137.711, p80 140.133, min 134.913, max 210.129; mean / median 1.0055
      GPU time 117.1 ms, 31.5% of it flushing
      without the flush: median 138.957 us, 1.00 times faster, 903 launches

4. Eight recorded timings (ms) through do_bench's own statistics
   quantiles (0.5, 0.2, 0.8): [0.1045, 0.1034, 0.1084]
   return_mode='mean': 0.123125
   return_mode='median': 0.104500
   return_mode='min': 0.103000
   return_mode='max': 0.250000
   without the outlier: mean 0.105000, median 0.104000

5. Autotuning's cost: do_bench per configuration and key
   H100, a kernel of 5.0 us: 0.102 s of GPU time per configuration
   H100, a kernel of 180.0 us: 0.119 s of GPU time per configuration
   H100, a kernel of 2.00 ms: 0.136 s of GPU time per configuration
   model, 8 configurations of a 4,096^3 matmul: 0.962 s of GPU time (formula 0.957 s), 23.1% flushing, 3,458 launches
   chosen: 128 x 256 x 64; the medians it compared (us): 178.2, 187.8, 182.9, 198.7, 210.6, 231.3, 267.4, 278.1
   same key again: 1 launch, the cached configuration's; nothing timed
   a new key (M = 8,192): 3,461 launches; keys cached: [(4096, 'torch.float16'), (8192, 'torch.float16')]
   16 configurations near 180 us: 1.9 s per key, 19 s for ten keys

6. Published measurements against the roofline
   FA-3 ablation: 2,338,609,692,672 FLOPs, 555,810,816 bytes, intensity 4,208; 3.538 ms is 661 TFLOP/s, 66.8% of 989; roofline 2.36 ms; 4.105 ms is 570 TFLOP/s, 4.021 ms 582
   FA-2 forward, A100: 230 of 312 TFLOP/s = 73.7%
   FA-2 forward + backward, H100: 335 of 989 TFLOP/s = 33.9%
   FA-3 forward fp16, H100: 740 of 989 TFLOP/s = 74.8%
   tutorial 03 matmul, A100: 245 of 312 TFLOP/s = 78.5%
   tutorial 03 row-major, A100: 220 of 312 TFLOP/s = 70.5%
   Gluon memcpy, GB200: 6.590 'TB/s' = 6.590 x 2^40 B/s = 7.25 TB/s, 90.6% of 8 TB/s
   Gluon memcpy R=1, GB200: 6.574 'TB/s' = 6.574 x 2^40 B/s = 7.23 TB/s, 90.4% of 8 TB/s
   Gluon add, warp-specialised, GB200: 5.980 'TB/s' = 5.980 x 2^40 B/s = 6.58 TB/s, 82.2% of 8 TB/s
   H100 streaming probe: 3.0 TB/s = 89.6% of 3.35 TB/s
   B200 streaming probe: 6.72 TB/s = 87.3% of 7.7 TB/s
   decode GEMM, bf16, M = 32, K = 4,096, N = 28,672 on a B200: 236,978,176 bytes, 7,516,192,768 FLOPs, intensity 31.7, memory-bound, roofline 30.8 us
      streaming 36.73 us: 6.45 TB/s, 83.8% of the roofline; hot 36.28 us: 84.8%
   NVFP4 gate-up weights and scales 66,060,288 bytes: hot 7.09 us = 9.32 TB/s, streaming 12.64 us = 5.23 TB/s; HBM roofline 8.6 us
   peaks from clocks: A100 108 x 2,048 x 1,410 MHz = 311.9 TFLOP/s; H100 132 x 4,096 x 1,830 MHz = 989.4
   triton.testing.set_gpu_clock() defaults (1,350 and 1,215 MHz): 298.6 TFLOP/s and 1555.2 GB/s
```
:::

每项预测都由计数函数和三种 GPU 的峰值得出。十三行中，八个受限于内存带宽的 kernel 只在字节数上不同，每一个在 B200 上的下限都是 H100 上的 1/2.3；矩阵乘积和注意力的各遍在每种 GPU 上都受限于计算，强度是脊点的 2.7 到 13 倍。对着模型运行时，Triton 自己的 `do_bench` 选出了公式给出的运行次数，只在五次运行的估计偏高时少一次；kernel 短小时，它把 100 ms 几乎全都花在清空上；它报告的均值比中位数高 0.4% 到 0.8%。不做清空时，能放进模型 L2 的 kernel 看起来速度是原来的 2.81 倍，其余的没有变化：2.81 是模型的 L2 带宽与 HBM 带宽之比，即 9.4 比 3.35 TB/s，而 Li 等对一个权重能放进 B200 的 L2 的真实乘积测得的是 1.78。模型上的自动调优器花费了公式预测的 GPU 时间，为这个键缓存了它的选择，并为一个新键重新调优。这些都没有说明本系列的 kernel 在你的 GPU 上跑多快：那正是上面测试脚本的用途，它打印的比例才是应当与已发表数据的表格相比较的数字。

## 本站相关内容 {#elsewhere}

[AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers) 讲解适用于任何计时的同步、预热和重复运行，[用中位数和配对区间概括它们](../ai-systems/module_06_ZH.html#variation)，并[把每步时间换算成模型浮点运算利用率（MFU）](../ai-systems/module_06_ZH.html#mfu)，即整个模型的有效 FLOP/s 占计算峰值的比例；[它的模块 4](../ai-systems/module_04_ZH.html#occupancy) 定义了 Nsight Compute 报告的占用率。[预训练实战，模块 3](../pretrain/module_03_ZH.html#measure) 测量一个训练步的吞吐量和 MFU，并像 PaLM 那样统计浮点运算次数。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 推导屋顶线模型及其脊点，[它的模块 18](../ai-maths/module_18_ZH.html#paired) 推导加速比区间背后的配对比较。在本系列中，模块 3 计算理论占用率，并让打印出的 PTX 不带行号信息；模块 4 用代价模型（cost model）代替 GPU 的时钟，为矩阵乘法做自动调优；模块 7 和 8 编写注意力的各遍，表中给出了它们的下限；模块 10 把 kernel 放进 PyTorch 和 `torch.compile`；模块 11 转向 FP8 和 Blackwell；模块 12 用本系列的 kernel 为 124M 模型做基准测试。

## 练习 {#exercises}

:::: exercise A100 上的 `do_bench` {#ex-9-1} ★
(a) 在 A100 上，以它的 2,039 GB/s 计，`do_bench` 的清空需要多长时间？它给一个 20 µs 的 kernel 多少次预热运行和计时运行？(b) 计时循环的 GPU 时间有多大份额用于清空？(c) 对哪些 fp16 方阵乘积，$A$、$B$ 和 $C$ 能一起放进 A100 40 MiB 的 L2？不做清空的 `do_bench_cudagraph` 会大大美化一个 2,048³ 乘积吗？
::: solution
(a) 以 2,039 GB/s 计，268,435,456 字节需要 131.7 µs，所以 $\hat t=151.7$ µs：$\lfloor25/0.1517\rfloor=164$ 次预热运行和 $\lfloor100/0.1517\rfloor=659$ 次计时运行，与动手计算第 3 部分打印的一致。(b) 每次计时运行是 131.7 µs 的清空加 20 µs 的 kernel：循环的 86.8% 用于清空。(c) 由 $6N^2\le41{,}943{,}040$ 得 $N\le2{,}643$。2,048³ 乘积触及 24 MiB，能放下，所以不做清空时，它的输入可能来自 L2。但它受限于计算：强度为每字节 683 FLOP，远高于 A100 的脊点 153，它的浮点运算以 312 TFLOP/s 计需要 55.1 µs，而字节以 2,039 GB/s 计只需 12.3 µs。在这个理想模型中，加快加载并不改变计算时间下限。实际实现是否如此，还要测量。
```check
fA_ = Rational(268435456)/(Rational(2039, 1000)*10**12)
rounds(fA_*10**6, "131.7")
eA_ = (fA_ + Rational(20, 10**6))*1000
rounds(eA_*1000, "151.7")
same([floor(25/eA_), floor(100/eA_)], [164, 659])
rounds(fA_/(fA_ + Rational(20, 10**6))*100, "86.8")
same(floor(sqrt(Rational(40*2**20, 6))), 2643)
same(6*2048**2, 24*2**20)
rounds(Rational(2*2048**3, 6*2048**2), "683")
rounds(Rational(312, Rational(2039, 1000)), "153")
rounds(Rational(2*2048**3, 312*10**12)*10**6, "55.1")
rounds(Rational(6*2048**2)/(Rational(2039, 1000)*10**12)*10**6, "12.3")
```
:::
::::

:::: exercise 带宽的单位 {#ex-9-2} ★★
Triton 的 Gluon 教程 01 在 GB200 上复制 $2^{31}$ 个 fp32 数，打印“Throughput: 666.24 GB/s”，其中的吉字节是把字节数右移 30 位算出的；教程 02 中最好的复制打印“6.590 TB/s”，即字节数除以 $2^{40}$。(a) 把两者换算成十进制单位，以及教程所引的 8 TB/s 的比例。(b) Triton 的向量加法教程把 GB/s 算作 $3\,n\,e\times10^{-9}$ 除以以秒计的时间，`triton.testing.get_dram_gbps` 则根据 GPU 的显存时钟和总线宽度，以十进制 GB/s 算出峰值。哪种约定可以除以数据手册上的峰值？(c) 两个复制为什么相差这么远？
::: solution
(a) 第一个复制读写 $2\times2^{31}\times4=17{,}179{,}869{,}184$ 字节，即 16 GiB。666.24 GiB/s 就是每秒 $666.24\times2^{30}\approx 715.4\times10^9$ 字节，为 8 TB/s 的 8.9%。第二个，每秒 $6.590\times2^{40}$ 字节，即 7.25 TB/s，为 90.6%。(b) 十进制单位，如向量加法教程和 `get_dram_gbps` 所用的；二进制的数字必须先乘以 $2^{30}/10^9\approx 1.074$ 或 $2^{40}/10^{12}\approx 1.100$，否则会把比例低估 7% 或 9%。(c) 不是单位的缘故。第一个 kernel 每个程序运行一个线程束，并一次一个元素地循环遍历它的块，正如教程接下来所说（“each CTA copies 1 element at a time”，即每个 CTA 一次复制 1 个元素）；第二个以为它们选定的布局加载和存储整个分块（教程 02）。两者的屋顶线相同，比例说明各自离它有多远。
```check
same(2*2**31*4, 17179869184)
same(Rational(17179869184, 2**30), 16)
rounds(Rational(66624, 100)*2**30/10**9, "715.4")
rounds(Rational(66624, 100)*2**30/(8*10**12)*100, "8.9")
rounds(Rational(6590, 1000)*2**40/10**12, "7.25")
rounds(Rational(6590, 1000)*2**40/(8*10**12)*100, "90.6")
rounds(Rational(2**30, 10**9), "1.074")
rounds(Rational(2**40, 10**12), "1.100")
rounds((1 - Rational(10**9, 2**30))*100, "7")
rounds((1 - Rational(10**12, 2**40))*100, "9")
```
:::
::::

:::: exercise 当噪声替你选配置 {#ex-9-3} ★★★
4,096³ 乘积的两个配置在 H100 上分别需要 178.2 µs 和 $178.2(1+\delta)$ µs。(a) `do_bench` 给每个配置多少次计时运行？(b) 如果每次运行都是真实时间乘以一个独立的、对数均值为零且对数标准差为 $\sigma=1\%$ 的对数正态因子，$n$ 次运行的中位数的相对标准误约为 $1.2533\,\sigma/\sqrt n$。$\delta$ 为多少时，较慢的配置会在 5% 的调优中胜出？(c) 在 $\delta$ 为 0.05%、0.1%、0.15% 和 0.5% 时各模拟 400 次调优，并作比较。(d) 假设 GPU 的时钟在两个配置的计时之间下降了 1%，就像受限于计算的 kernel 让 GPU 发热时那样。如果第二个配置实际上快 0.5%，会发生什么？怎样解决？
::: solution
(a) 在理想模型下，第一个配置有 $\lfloor100/0.2583\rfloor=387$ 次计时运行。清空时间为 $u=2^{28}/(3.35\times10^6)$ µs，第二个配置有 $\lfloor100000/(u+178.2(1+\delta))\rfloor$ 次，对四种差距分别是 386、386、386、385 次。为单独研究计时噪声，模拟把两者都固定在 387 次。(b) 每个中位数的相对标准误为 $1.2533\times1\%/\sqrt{387}\approx0.064\%$。两者之比取对数后，标准误约为它的 $\sqrt2$ 倍，即 0.090%。差距很小时，$\log(1+\delta)\approx\delta$，正态分布单侧尾部概率为 5% 时，$\delta\approx1.645\times0.090\%=0.148\%$。(c) 在各 400 次调优中，较慢配置的胜率分别为 30.0%、11.0%、4.2% 和 0%，而预测值为 28.9%、13.4%、4.8% 和 0.0%。胜率约为 13% 时，模拟噪声约为 2 个百分点。阈值按 $1/\sqrt n$ 缩小。把一个 `rep=400` 的 `do_bench` 作为 `triton.autotune` 的 `do_bench` 传给它，阈值大致减半。(d) 时钟降低 1% 使计算时间增加约 1%（模拟采用 1.01 倍），抵消了第二个配置 0.5% 的优势。它在模拟中每次都输。增加重复次数无法消除系统性漂移，应该交错计时并改变比较顺序。
```python
import math
import statistics

import numpy as np

rng = np.random.default_rng(9)
true_us, sigma, n = 178.2, 0.01, math.floor(100 / ((268435456 / 3.35e12 + 178.2e-6) * 1e3))
print(f"timed runs per configuration: {n}")
se = 1.2533 * sigma / math.sqrt(n)
print(f"standard error of a median {se:.3%}, of a difference {se * math.sqrt(2):.3%}; "
      f"5% wrong at delta = {1.645 * se * math.sqrt(2):.3%}")


def wrong_choices(delta, clock_drop=0.0, tunings=400):
    """Share of tunings in which the autotuner keeps the slower configuration: config 0 takes true_us,
    config 1 true_us * (1 + delta), timed second, while the clock is clock_drop lower."""
    wrong = 0
    for _ in range(tunings):
        t0 = true_us * np.exp(rng.normal(0, sigma, n))
        t1 = true_us * (1 + delta) * (1 + clock_drop) * np.exp(rng.normal(0, sigma, n))
        first_wins = statistics.median(t0) <= statistics.median(t1)
        wrong += first_wins if delta < 0 else not first_wins
    return wrong / tunings


for delta in (0.0005, 0.001, 0.0015, 0.005):
    z = delta / (se * math.sqrt(2))
    normal = 0.5 * math.erfc(z / math.sqrt(2))
    print(f"delta {delta:.2%}: slower kept in {wrong_choices(delta):.1%} of 400 tunings (normal approximation {normal:.1%})")
print(f"second truly 0.5% faster, clock 1% lower while it is timed: slower kept in {wrong_choices(-0.005, 0.01):.0%}")
```
```output
timed runs per configuration: 387
standard error of a median 0.064%, of a difference 0.090%; 5% wrong at delta = 0.148%
delta 0.05%: slower kept in 30.0% of 400 tunings (normal approximation 28.9%)
delta 0.10%: slower kept in 11.0% of 400 tunings (normal approximation 13.4%)
delta 0.15%: slower kept in 4.2% of 400 tunings (normal approximation 4.8%)
delta 0.50%: slower kept in 0.0% of 400 tunings (normal approximation 0.0%)
second truly 0.5% faster, clock 1% lower while it is timed: slower kept in 100%
```
```check
e9_ = (Rational(268435456)/(Rational(335, 100)*10**12) + Rational(1782, 10**7))*1000
rounds(e9_*1000, "258.3")
same(floor(100/e9_), 387)
se9_ = Rational(12533, 10000)*Rational(1, 100)/sqrt(387)
rounds(se9_*100, "0.064")
rounds(se9_*sqrt(2)*100, "0.090")
rounds(Rational(1645, 1000)*se9_*sqrt(2)*100, "0.148")
same(sqrt(Rational(400, 100)), 2)
rounds(sqrt(Rational(13, 100)*Rational(87, 100)/400)*100, "2")
holds(Rational(1, 100) > Rational(5, 1000))
```
:::
::::

## 自测 {#quiz}

```quiz
? 不带其他参数时，`triton.testing.do_bench(fn)` 返回什么？
- [ ] 25 次预热运行之后 100 次计时运行的中位数
- [x] 预热后的平均调用时间，以毫秒计。预热和计时次数按 25 ms 和 100 ms 的预算估算，估算时包含清空时间
- [ ] 计时运行中最快的一次
> `warmup` 和 `rep` 是毫秒数，`return_mode` 默认为 `"mean"`。若要降低一次慢运行对结果的影响，就要求 `quantiles=[0.5, 0.2, 0.8]` 或 `return_mode="median"`。

? 在 H100 上，一个张量合计 12 MiB 的 kernel 在 `do_bench_cudagraph` 下看起来比在 `do_bench` 下快得多。最可能的原因是什么？
- [ ] CUDA 图让 kernel 运行得更快
- [x] `do_bench_cudagraph` 不清空 L2，而 12 MiB 能放进 H100 的 50 MiB，因此重复运行时可能从 L2 读取输入
- [ ] `do_bench` 把编译计入了它的第一次计时运行
> `do_bench` 在每次计时运行之前把 256 MiB 清零，并在任何计时之前的一次调用中完成编译。CUDA 图还把提交开销分摊到多次调用上，这对比启动还短的 kernel 很重要。

? 一个受限于内存带宽的 kernel 必须搬运 1.0 GB，在 H100 上需要 0.37 ms。这个结果有多好？
- [ ] 很差：2.7 TB/s 只是 989 TFLOP/s 的一个零头
- [x] 约为屋顶线的 81%，接近流式带宽测试达到的 87% 到 90%，所以没有多少可提升的了
- [ ] 不可能：没有 kernel 能这么快地搬运数据
> 0.37 ms 搬运 1.0 GB 就是 2.70 TB/s，而峰值为 3.35 TB/s。受限于内存带宽的 kernel 要按带宽而不是 FLOP/s 评判。
```
