---
title: 运行并调控训练
part: 3
minutes: 90
needs: 本系列模块 2、4 和 9；[基础模型与预训练，模块 12](../llm/module_12_ZH.html) 和 [20](../llm/module_20_ZH.html)
lead: 启动计划好的训练并让它保持在正轨上：从记录什么、如何发现并回滚一次尖峰，到训练途中所做的改动，即 batch 大小递增、新的数据混合、一次退火和一次检查点平均。
goals:
  - 记录用来调控训练的数字，即每个数据来源的损失、梯度范数、更新比、最大的注意力 logit 和输出层的 log Z，并说明每个数字指向什么、记录它要付出什么代价
  - 用一条明确的规则发现尖峰，回滚到最后一个完好的检查点，并跳过出问题的数据；在动手计算中，一个全零的分片把梯度范数推到其中位数的 27 倍，而损失却在下降，回滚花掉了这次运行 640 步中的 21 步
  - 在训练途中改变一次运行，并用一次衰减、一次对候选数据的短暂退火测试和一次检查点平均来收尾，说明每种做法在 CPU 运行上显示了什么
---

计划是天气预报，运行才是真实的天气。模块 9 为 124M 和 1B 两次运行做了计划，细到它们的检查点和评估；启动之后，大多数步都平淡无奇，负责运行的人要做的，是在几分钟之内注意到少数不平常的步，并按启动前定好的方案行事。[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes) 解释了为什么会出现损失尖峰（loss spike），以及梯度裁剪、z-loss 和 QK-norm 各自约束什么；[模块 20](../llm/module_20_ZH.html#stages) 跟随一次训练走过各个阶段，用短暂的退火挑选数据，并对检查点取平均。本课是这两者的工程实现：记录哪些数字、每个数字的代价是什么，一条把这些数字变成告警的规则，响应告警的回滚（rollback），以及团队在运行进行中有意做出的改动。模块 8 让作业活着；本课让模型保持在正轨上。动手计算在从样本中切出的两个来源组成的数据混合（mixture）上运行模块 4 的模型，注入一个能被其规则发现的数据 bug，把运行回滚并越过坏数据，再以三种方式收尾，最后对检查点取平均。

## 要盯着什么 {#watch}

模块 4 在每一步记录三个数字：损失、梯度范数和更新比（update ratio）。一次要加以调控的运行还要多记录几个，每一个都是因为它指向一种不同的故障。模块 8 的作业指标，即步时间、等待数据的时间、每秒词元（token）数、模型浮点运算利用率（MFU）和内存，说明机器是否在正常工作；这里的数字说明模型是否在正常工作。

- **每个来源的损失。** 数据混合的一个 batch 把其中所有来源的损失平均在一起，这就掩盖了变化从何而来。只要保留每个序列的损失，在单个进程上按来源汇总就只需一次小规模归约。如果只有一个来源的损失发生变化，先检查它的数据。每隔几百步在固定窗口（模块 2）上计算的每个来源的留出（held-out）损失，才是评判这次运行的依据；模块 9 的 124M 计划每 250 步给留出文本打一次分。
- **梯度范数**，在裁剪之前测量。它在一次运行中缓慢漂移；一两步之内的跳变则与尖峰相伴。在 OLMo 团队于 OLMo 2 之前进行的训练中，梯度范数的尖峰常常出现在损失尖峰之前（Team OLMo 等，2024）。
- **更新比**，即 $\lVert\Delta\theta\rVert/\lVert\theta\rVert$（模块 4），在大规模运行中按层计算。它的大小与 Adam 的矩估计和学习率有关。学习率不变时，若某层的更新比骤降，就应仔细检查这一层。[Wortsman 等（2023）](https://arxiv.org/abs/2309.14322)发现，在他们最大的模型中，梯度的均方根降向 Adam 的 $\epsilon=10^{-8}$，此时更新会缩小；把 $\epsilon$ 降到 $10^{-15}$ 对一个 48 亿参数的模型有帮助。
- **最大的注意力 logit**，即 $\max q\cdot k/\sqrt{d_h}$，对所有头和位置取最大值。同一行中最高分与次高分相差很大时，softmax 输出可能接近独热向量（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes)）。Wortsman 等报告的是第一层的这个值，他们通常在那里看到最大的值；在一个 1,000 万参数的模型中把它强制设为固定的大小，他们发现这个大小达到约 1,000 时损失开始变差，到 10,000 时最终比二元（bigram）模型还差。QK-norm 约束它。
- 输出 softmax 的**平均 log Z**，反映了各词元 log Z 的平均水平。z-loss 惩罚的是各词元 log Z 的平方，取平均值时正负数可能抵消。Wortsman 等发现，在不用权重衰减的模型中，无论规模大小，输出 logits 都会在训练后期发散，而 $10^{-4}$ 的 z-loss 能防止这种情况。
- **吞吐量。** 每秒词元数和 MFU（模块 3）属于模块 8 的作业指标，但慢节点也正是通过它们显现出来的：同步作业的每个 rank（进程编号）都要等最慢的那个。Llama 3 405B 以 38–43% 的 MFU 运行，它的团队发现吞吐量随一天中的时间变化 1–2%，因为正午的高温降低了 GPU 的时钟频率；他们还发现，一个掉队节点（straggler）就能拖慢数千块 GPU（Grattafiori 等，2024）。计时结果每次运行都不同，所以本课经过核对的输出不打印任何计时。

并非每个数字都是免费的。每个来源的损失和平均 log Z 来自训练步本来就持有的张量。更新比需要一份训练步之前的权重副本；最大的注意力 logit 需要注意力分数。融合注意力内核可以避免把完整分数矩阵写入显存，因此本课的代码在记录时重新计算分数。下面的示意代码展示了如何接入这些指标。实际部署时只让 rank 0 打开共享日志，并确保所有 rank 对告警的判断一致。更新比与最大注意力 logit 可以每隔几步测一次。TorchTitan 的指标处理器（2026 年 12 月 23 日的提交）每 `log_freq` 步记录一次，默认为 10 步：对所有词元平均的损失及其在各数据并行 rank 上的最大值、梯度范数、每秒词元数、TFLOP/s 和 MFU、加载数据所花的时间以及内存，并把它们发送到 TensorBoard、Weights & Biases 或 MLflow。每个来源的损失、更新比和 logit 的统计量，是团队要自己加上的。

```python norun
# TorchTitan's own metrics, as its METRICS.md configures them (commit of 23 December 2026)
from torchtitan.observability.metrics import MetricsProcessor, TensorBoardLogger, WandBLogger
metrics = MetricsProcessor.Config(log_freq=10, loggers=[TensorBoardLogger.Config(), WandBLogger.Config()])

# This lesson's statistics, one JSON line per step from rank 0, appended so that a resumed run continues the
# same file; TensorBoard, W&B or MLflow can be fed the same records
log = open(os.path.join(run_dir, "metrics.jsonl"), "a") if rank == 0 else None
for step in range(start, tc.steps):
    stats = train_step(model, opt, loader, tc, step, measure=(step + 1) % 10 == 0)   # the costly ones every 10
    # on 8 ranks a 384 + 128 batch gives ranks 0-5 only web windows and ranks 6-7 only edu: all-reduce each source's
    # summed loss and count (one tensor of 2 x sources) inside train_step before dividing, or rank 0 logs web alone
    stats["batch"] = loader.index - 1                    # the batch, which the loader can draw again by index
    if (step + 1) % 250 == 0:                            # held-out loss per source (Module 9's schedule)
        stats["held_out"] = {name: evaluate(model, val[name], token_bytes, T)["bpb"] for name in val}
    if rank == 0:
        log.write(json.dumps(stats) + "\n")
        log.flush()
    if reason := rule.check(stats):                      # the rule below; an alert carries the reason
        alert(step + 1, reason, stats["sources"])        # and each source's loss (Module 8's alerts)
```

::: example 额外数字的代价，以及七个标准差意味着什么
对 124M 模型的一个序列，注意力分数需要 $2LT^2d=19{,}327{,}352{,}832$ FLOPs，即 $1.93\times10^{10}$，而在这个序列上训练需要 $fT=854{,}654{,}976\times1{,}024\approx8.75\times10^{11}$：占 2.2%。如果只对每个记录步的 512 个序列中的一个计算，计算量占该步 FLOPs 的 0.0043%。下面的小型 CPU 示例则对监测时 batch 中的每个序列都重算分数。更新比所需的权重副本每个参数占 4 字节，整个模型 494 MB，FSDP2 把它分片到八块 GPU 上时每块 61.8 MB。OLMo 2 用**尖峰分数**（spike score）统计尖峰：与前 1,000 个值的滚动平均相差至少七个标准差的值所占的百分比。若服从均值和标准差已知的高斯分布，双侧尾概率为 $\operatorname{erfc}(7/\sqrt2)\approx2.56\times10^{-12}$，约每 $3.9\times10^{11}$ 个值出现一次。[OLMo 2](https://arxiv.org/pdf/2501.00656) 团队在压力测试中用旧的初始化方法测得梯度范数尖峰分数为 0.40，即每 1,000 个值中有 4 个。高斯计算仅供对照，因为训练统计量可能随时间变化，滚动基线也是估计值。
```check
L10_, T10_, d10_ = 12, 1024, 768
same(2*L10_*T10_**2*d10_, 19327352832)
rounds(Float(19327352832)/10**10, "1.93")
same(854654976*1024, 875166695424)
rounds(Float(875166695424)/10**11, "8.75")
rounds(Rational(19327352832, 875166695424)*100, "2.2")
rounds(Rational(19327352832, 512*875166695424)*100, "0.0043")
same(123587328*4, 494349312)
rounds(Rational(494349312, 10**6), "494")
rounds(Rational(494349312, 8*10**6), "61.8")
p7_ = erfc(7/sqrt(2))
rounds(p7_*10**12, "2.56")
rounds(1/p7_/10**11, "3.9")
same(Rational(40, 100)/100*1000, 4)
```
:::

## 数字跳变时 {#spikes}

一个数字跳变了。按顺序回答四个问题，就能决定该怎么做；回答每个问题的代价，都比采取错误的行动要小。

**计算结果可靠吗？** Llama 3 在 54 天内意外中断了 419 次，其中六次涉及静默数据损坏（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations)）。Megatron-LM 实验性的[重跑状态机](https://github.com/NVIDIA/Megatron-LM/blob/main/megatron/core/rerun_state_machine.py)可以帮助排查异常结果。除检查 NaN 和无穷大外，还可以开启 `check_for_spiky_loss`，以起始一段损失的最大值为基准，标出达到或超过其 `spiky_loss_factor` 倍的值，例如取前 100 个损失，门槛为 10 倍。启用确定性重放后，先在同一块 GPU 上重试，若异常仍在，再换一块 GPU 对照。同一设备上结果不同，可能是瞬时故障。若只有某一块 GPU 反复异常，可怀疑硬件故障。若各设备结果相同，先查数据和模型。判断硬件故障前要排除非确定性内核及重放状态的差异。单靠十倍门槛会漏掉下面的尖峰。

**是数据的问题吗？** 每个来源的损失最先给出答案。然后看 batch 本身：如果数据加载器的 batch 是其位置的函数，它就能把任何记录过的 batch 再抽取一次，而用训练步之前的权重算出的单个序列的梯度范数，能显示是哪个窗口推动了这一步。OLMo 2 的团队在许多出现尖峰的 batch 中发现了很长的重复 n 元组（n-gram），例如一个数字一遍又一遍地重复，但这并不是确定性的：同一个序列在一种数据顺序下引起尖峰，在另一种顺序下不会；在较大的模型中会，在较小的模型中不会。它现在删除其中某个长 1 到 13 个词元的 n 元组连续重复 32 次或以上的文档，它的训练器还会在加载时把这样的序列从损失中屏蔽掉。

**它能恢复吗？** 大多数尖峰会在若干步内过去；[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes) 的玩具尖峰用了约 80 步。处置策略先等待一段**宽限期**（grace period），只有到宽限期结束时数字仍未恢复，才采取行动。

**如果不能，就回滚。** [PaLM 540B](https://arxiv.org/pdf/2204.02311) 尽管用了梯度裁剪，还是出现了约 20 次尖峰。每一次，它的团队都从尖峰前约 100 步的检查点重新开始，并跳过 200 到 500 个 batch，覆盖尖峰之前和期间见过的那些 batch，尖峰就没有再出现；而从更早的检查点接着训练时，同样的 batch 并没有引起尖峰，所以尖峰既需要那些 batch，也需要模型处于那个状态（Chowdhery 等，2022）。OPT-175B 的团队面对发散，降低学习率并从更早的检查点重新开始，在训练早期把裁剪阈值从 1.0 降到 0.3，并选择这样的重启点：动态损失缩放仍然健康，最后一层的激活值范数在下降而不是在增长；这次运行的日志簿随论文一起发表（Zhang 等，2022）。对模型本身的改动，即 OLMo 2 采用的 z-loss 和 QK-norm，以及更长的预热，留给下一次运行（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes)）。近来的配方很少需要回滚：Llama 3 405B 只出现过少量尖峰，也没有出现需要干预的发散（Grattafiori 等，2024）。

只有在启动之前就为回滚做好准备，回滚才行得通。保留的检查点不只最后一个，因为尖峰可能在告警之前的那次保存之前就已经开始；模块 9 的计划保留三个。告警未解除期间不保存检查点，否则受损的状态就会成为回滚点。数据加载器的位置保存在检查点中（模块 2），每个 batch 都是这个位置的函数，在数据和随机状态相同且算子确定的条件下，重放才能精确复现第一次尝试，“跳过 500 个 batch”指的也是确定的数据。PaLM 让每个 batch 只是步数的函数，并让它的框架逐位确定，因此从任何检查点重启都能重复原来的运行。动手计算的 `MixtureLoader` 在小规模上做同样的事：第 $i$ 个 batch 来自一个用运行的随机种子和 $i$ 作种子的生成器，它的位置就是 $i$，跳过就是移动 $i$，而一个**数据守卫**（data guard）会拒绝没有通过检查的 batch。规则自身的基线来自指标日志。

慢节点不需要回滚：模型没有问题，受影响的只是时间。模块 8 根据每个 rank 到达各次集合通信（collective）的时刻找出掉队节点，这些时刻由飞行记录器（flight recorder）打上时间戳；Megatron-LM 的 `StragglerDetector` 用 CUDA 事件为每个 rank 自己的工作计时，并报告估计吞吐量最高和最低的 rank。随后排空该节点，作业从最近的检查点重新开始。

动手计算的规则只要满足以下**任一**条件，就会标出第 $t$ 步。用 $I_t$ 表示最近 50 个未被标出的步的索引集合。
$$
\begin{aligned}
g_t&>4\operatorname{median}_{i\in I_t}g_i,\\
\lvert\ell_t-\bar\ell\rvert&>0.5,
\end{aligned}
$$
其中 $g$ 是梯度范数，$\ell$ 是以奈特为单位的损失，$\bar\ell$ 是同样 50 步上的平均值，这 50 步不含被标出的步。规则在第 128 步之后启用，即预热步数的两倍，因为在此之前损失下降得太快，50 步的平均值描述不了它。告警之后，运行再训练 10 步作为宽限期；如果规则仍然标出其中最后一步，运行就回到告警之前保存的最新检查点。阈值设得高于健康步的表现，并留有余量，健康步的表现由动手计算报告。

::: example PaLM 的回滚，算一算
约 20 次回滚，每次约 100 步，共重新训练了约 2,000 步，占 PaLM 540B 的 255,000 步的 0.78%。在训练后期，一个 batch 含 2,048 个长 2,048 个词元的序列，跳过 500 个 batch 就越过了 21 亿个词元，占这次运行所训练的 7,800 亿个词元的 0.27%。被丢弃的分支可能已经处理过部分跳过的 batch。恢复后的训练轨迹不再包含这些 batch，但总步数仍是 255,000。
```check
same(20*100, 2000)
rounds(Rational(2000, 255000)*100, "0.78")
same(2048*2048, 4194304)
rounds(Rational(500*4194304, 10**9), "2.1")
rounds(Rational(500*4194304, 780*10**9)*100, "0.27")
```
:::

## 在训练途中改变运行 {#midrun}

有些改动是有意为之的：batch 变大，数据混合改变，学习率在新的混合上衰减，发布的权重是一个平均值。每一项都是对某个数字的改动，检查点必须保存这个数字，这样改动之后的重启继续的才是改动后的运行，而不是原来的运行。

**batch 大小递增**（batch-size ramp）从较小的全局 batch 开始，逐步把它增大。据 [Llama 3 技术报告](https://arxiv.org/pdf/2407.21783)，405B 训练开始时每个 batch 400 万个词元，序列长 4,096；训练 2.52 亿个词元后两者都翻倍，变为 800 万个词元、序列长 8,192；训练 2.87 万亿个词元后又把 batch 翻倍到 1,600 万个词元；它的团队早期选择小 batch 是为了稳定，后来选择大 batch 是为了效率（Grattafiori 等，2024）。PaLM 540B 每步用 512 个长 2,048 个词元的序列，直到第 50,000 步，然后用 1,024 个，直到第 115,000 步，再用 2,048 个，直到最后一步，即第 255,000 步，因为小 batch 在早期每个词元学到的更多，而大 batch 在后期给出更好的梯度估计，若本地微批量变大，矩阵乘法的规模也会增大（[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch)）。由于 $B=b\,m\,W$，递增通常提高的是 $m$，即每步的微批量（micro-batch）数，保持本地微批量大小和序列长度不变，以控制显存峰值。这时按步数写的调度在词元上就会偏移：预热覆盖的词元更少，而在最后 20% 的步数上进行的衰减覆盖超过 20% 的数据，若要维持预定的数据占比，可按词元数调度（练习 10.2）。

**改变数据混合**就是在来源之间转移权重。Llama 3 的团队在预训练过程中提高了非英语文本和数学的份额，在训练后期加入了较新的网页数据，并降低了后来发现质量较低的子集的权重。在动手计算的数据加载器中，数据混合就是每个 batch 从每个来源抽取的窗口数，即它的 `counts`，与数据加载器的位置一起保存。记录各来源的窗口数就能立即核实改动。随后比较各来源的留出损失，判断哪些来源受益。

**退火**（annealing）在学习率衰减的同时，让数据混合偏向高质量来源和目标领域的来源；[基础模型与预训练，模块 20](../llm/module_20_ZH.html#stages) 给出了证据和配方。[Llama 3 报告第 3.4.3 节](https://arxiv.org/pdf/2407.21783)写道，405B 模型在最后 4,000 万个词元上将学习率线性退火到零，同时对质量极高的来源上采样；OLMo 2 7B 在一个新混合的 500 亿个词元上进行中期训练（mid-training），用不同的数据顺序做了三次。在代码中，退火就是一次 WSD 衰减，在它的第一步设置新的 counts。

**退火测试**在候选来源进入一次运行之前对它做出评判。Llama 3 的团队取一个训练到一半的 Llama 3 8B 模型，在 400 亿个词元上把它的学习率线性退火到零，候选数据占混合的 30%。OLMo 2 的**微退火**（microanneal）把候选来源与网页文本对半混合，并以适合这个小预算的速度衰减学习率；它的 19 次微退火共用 1,300 亿个词元，花费少于三次 500 亿词元的中期训练。有些测试给出了否定的答案：TinyGSM 是答案写成代码的数学题，它把 GSM8K 的 200 道题样本上的得分从 28.5 降到 25.0，而改写成文字叙述的同一批题目则把得分提高到 65.5（Team OLMo 等，2024）。[表 12](https://arxiv.org/pdf/2501.00656) 还显示两次测试的词元预算不同，分别为 31.7 亿和 64.0 亿，所以不能把分数差异完全归因于表述方式。动手计算也做了一次测试。

**检查点平均**（checkpoint averaging）发布的是几个检查点权重的平均值。Llama 3 对其退火阶段的检查点取平均，OLMo 2 对它的三次中期训练取平均，它称之为模型汤（souping）。Sanyal 等（2023）对彼此相隔一段距离的最近五个检查点取平均，发现学习率高时收益更大；Hägele 等（2024）发现，沿一次恒定学习率的运行取平均，能明显改进一个 2.1 亿参数的模型，但达不到真正衰减的损失。取平均只需要保存的权重，可以离线进行，也可以在运行进行中维护一个移动平均：DeepSeek-V3 在 CPU 内存中保存了一个移动平均，每步之后更新，用来及早估计模型在衰减之后的表现（DeepSeek-AI，2024）。

```python norun
# Module 9's 124M plan (19,073 steps of 512 x 1,024 tokens, Module 4's recipe) with this lesson's watch and finish
sources = {name: np.memmap(f"data/{name}-train.bin", dtype=np.uint16, mode="r") for name in ("web", "edu")}
loader = MixtureLoader(sources, {"web": 384, "edu": 128}, context=1024, seed=1, rank=rank, world_size=8)
rule = SpikeRule(window=50, factor=4.0, band=0.5, after=2 * 715)   # armed after twice the warmup
CHECKPOINT_EVERY, KEEP, GRACE = 1000, 3, 100                       # no full checkpoint while an alarm is open
DECAY_START = 15_258                                               # wsd decays over the last 3,815 steps (Module 4)
ANNEAL = {"web": 256, "edu": 256}                                  # only if an annealing test says so
if step == DECAY_START:
    loader.counts = dict(ANNEAL)                                   # saved with the loader's position

# Averaging offline: the mean of the last k saved weights, as Llama 3 averaged checkpoints of its anneal
state = average([torch.load(path, weights_only=True)["model"] for path in last_k_paths])
# ... or online, an exponential moving average in host memory over roughly the last 1,000 steps (PyTorch 2.16)
from torch.optim.swa_utils import AveragedModel, get_ema_multi_avg_fn
ema = AveragedModel(model, device="cpu", multi_avg_fn=get_ema_multi_avg_fn(0.99))   # an unsharded model
if (step + 1) % 10 == 0:
    ema.update_parameters(model)   # the first call copies the weights, later ones blend them in
```

::: example PaLM 的 batch 调度：按步数和按词元
PaLM 540B 的第一阶段，50,000 步，每步 512 个长 2,048 个词元的序列，训练了 524 亿个词元；第二阶段，65,000 步，每步 1,024 个序列，训练了 1,363 亿个；第三阶段，140,000 步，每步 2,048 个，训练了 5,872 亿个：共 7,760 亿个，在步数取整的误差范围内与论文的 7,800 亿个一致。第一阶段占步数的 19.6%，占词元的 6.8%。Llama 3 405B 的第一阶段更短：2.52 亿个词元，每步 400 万个，是 63 步，落在其 8,000 步的预热之内。这只是按报告所列的近似数字换算。若照原文把最后 4,000 万个词元按每步 1,600 万计算，只相当于 2.5 步，借用这套调度前要核实实际分界点。
```check
s1_, s2_, s3_ = 50000*512*2048, 65000*1024*2048, 140000*2048*2048
same(115000 - 50000, 65000)
same(255000 - 115000, 140000)
rounds(Float(s1_)/10**9, "52.4")
rounds(Float(s2_)/10**9, "136.3")
rounds(Float(s3_)/10**9, "587.2")
rounds(Float(s1_ + s2_ + s3_)/10**9, "776")
rounds(Rational(50000, 255000)*100, "19.6")
rounds(Rational(s1_, s1_ + s2_ + s3_)*100, "6.8")
same(Rational(252, 4), 63)
holds(63 < 8000)
```
:::

::: compute 一次尖峰、一次回滚和三种收尾
模块 4 的宽度 32 模型和配方（词表 1,024，上下文 64，两个块；640 步，64 步预热之后峰值学习率为 $2^{-8}$，WSD 从第 512 步开始衰减，裁剪阈值为 1，z-loss 为 $10^{-4}$），现在用的是按 FineWeb-Edu 分类器得分从样本中切出的两个来源：**web**，即得分低于 3.5 的文档，和 **edu**，即得分为 3.5 或以上的文档，也就是分类器四舍五入为 4 或 5 的网页。每个 batch 含 12 个 web 窗口和 4 个 edu 窗口。动手计算复制了核心代码的数据、模型和训练代码，并做了五处标有“Module 10”的改动：`prepare_sources` 和 `Sources` 取代 `prepare_data` 和 `Data`，把每个划分切成两个来源；`MixtureLoader` 取代 `Loader`；`Attention` 在被监视时记录它最大的 logit；`lm_loss` 还返回每个序列的损失和平均 log Z；`train_step` 返回每个来源的损失，并在记录日志的步上返回注意力和 log Z 的统计量，去掉了多进程用的那几行。在 DDP 下，每个来源的损失总和与计数在相除之前需要做全归约（all-reduce），可将各项合并通信，因为每个 rank 只持有 batch 中自己的那一片，而数据加载器的切片按来源的顺序排列。分布式训练中，所有 rank 还必须就是否跳过某个 batch 达成一致。这里的单进程代码省略了 `train`（由这次运行自己的循环取代）、`generate` 和多进程用的辅助函数。注入的 bug：从零开始编号的 batch 310 到 339 读的是一个 web 文本分片，一个崩溃的写入程序把它留成了全零，而零就是文本结束词元（`np.memmap` 在 POSIX 系统中以 `"w+"` 模式创建一个全零字节的文件，再由 `encode_to_file` 填充）。上述规则监控训练循环直到第 512 步；通过规则但梯度范数超过中位数两倍的步算作一次**险情**（near miss），它的 batch 会被再抽取一次，并测量其中各窗口的梯度范数。回滚之后，一个守卫跳过含有完全由文本结束词元组成的窗口的 batch。在第 512 步分出三种收尾：恒定学习率、在同一混合上衰减，以及每个 batch 有一半来自 edu 的衰减，即对这个来源的一次测试；每 16 步保存一次权重，再选取其中几份求平均。评估时每个来源最多取 512 个完整窗口，每个窗口含 64 个目标词元，合并得分按这些目标词元所占的字节数加权。参考运行耗时约 35 秒。
```python
import atexit
import gzip
import io
import json
import math
import os
import shutil
import statistics
import tempfile
import zlib
from collections import deque
from dataclasses import dataclass, replace

import numpy as np
import torch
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
class Sources:   # Module 10: the corpus as named sources, each split into training and held-out tokens
    tokenizer: object
    train: dict              # source name -> uint16 token ids, memory-mapped
    val: dict
    documents: dict          # (split, source name) -> number of documents
    token_bytes: np.ndarray  # bytes per token id


def prepare_sources(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, threshold=3.5, out_dir=None):
    """Module 10. prepare_data's split and tokenizer, with each split cut into two sources by the FineWeb-Edu
    classifier's score: "edu", the documents scoring at least `threshold`, and "web", the rest."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    tokens, documents = {"train": {}, "val": {}}, {}
    for split, docs in (("train", train_docs), ("val", val_docs)):
        for name, keep in (("web", lambda s: s < threshold), ("edu", lambda s: s >= threshold)):
            texts = [d["text"] for d in docs if keep(d["score"])]
            tokens[split][name] = encode_to_file(tok, texts, os.path.join(out_dir, f"{split}-{name}.bin"))
            documents[split, name] = len(texts)
    return Sources(tok, tokens["train"], tokens["val"], documents, token_bytes(tok))


class MixtureLoader:
    """Module 10, in place of the core's Loader. Each batch holds a fixed number of random windows from each
    source (the mixture, `counts`), and batch i is a function of the seed and i alone, as in PaLM's data
    pipeline. The loader's position is the index of its next batch: a resumed run continues exactly, a
    mixture change is a change of the counts, and skipping data is moving the index. A guard, if set, rejects
    batches, which are skipped and listed. As in the core, every rank draws the whole global batch and keeps
    its own slice."""

    def __init__(self, sources, counts, context, seed=0, rank=0, world_size=1):
        assert sum(counts.values()) % world_size == 0, "the global batch must split evenly over the ranks"
        self.sources, self.counts, self.context, self.seed = sources, dict(counts), context, seed
        self.rank, self.world_size, self.index = rank, world_size, 0
        self.guard, self.skipped = None, []

    def draw(self, index):
        rng = np.random.default_rng([self.seed, index])
        rows, source = [], []
        for k, (name, n) in enumerate(self.counts.items()):
            tokens = self.sources[name]
            starts = rng.integers(0, len(tokens) - self.context, n)
            rows += [tokens[s:s + self.context + 1] for s in starts]
            source += [k] * n
        local = len(rows) // self.world_size
        mine = slice(self.rank * local, (self.rank + 1) * local)
        windows = torch.from_numpy(np.stack(rows[mine]).astype(np.int64))
        return windows[:, :-1], windows[:, 1:], torch.tensor(source[mine])   # inputs, targets, sources

    def next_batch(self):
        while True:
            x, y, source = self.draw(self.index)
            self.index += 1
            if self.guard is None or self.guard(x, y):
                return x, y, source
            self.skipped.append(self.index - 1)

    def state_dict(self):
        return {"index": self.index, "counts": dict(self.counts)}

    def load_state_dict(self, state):
        self.index, self.counts = state["index"], dict(state["counts"])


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
        self.watch, self.max_logit = False, 0.0   # Module 10: record the largest attention logit when watched

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        if self.watch:   # Module 10: the scores that the fused kernel never shows, computed again for the log
            with torch.no_grad():
                scores = q @ k.repeat_interleave(q.size(1) // k.size(1), dim=1).transpose(-2, -1)
                future = torch.ones(T, T, dtype=torch.bool).triu(1)
                self.max_logit = (scores / math.sqrt(self.head_dim)).masked_fill(future, -math.inf).amax().item()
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
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy, and, for
    the log, each sequence's cross-entropy and the mean log Z)."""   # Module 10: the last two
    logits = logits.float()
    per_token = F.cross_entropy(logits.flatten(0, 1), targets.flatten(), reduction="none")
    ce, log_z = per_token.mean(), torch.logsumexp(logits, dim=-1)
    total = ce + z_loss * log_z.pow(2).mean() if z_loss else ce
    return total, ce, per_token.detach().view(targets.shape).mean(1), log_z.detach().mean()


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
    update. Returns the step's statistics: mean cross-entropy, and each source's (Module 10), gradient norm
    before clipping, and, if measure is true, the update-to-weight ratio of the matrices (|change| /
    |weights|), the largest attention logit and the mean log Z of the output layer (Module 10)."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    for block in model.blocks:
        block.attn.watch = measure
    loss, log_z, sums, counts = 0.0, 0.0, {}, {}
    for i in range(tc.accum):
        x, y, source = loader.next_batch()
        with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
            logits = model(x)
        total, ce, rows, mean_log_z = lm_loss(logits, y, tc.z_loss)
        (total / tc.accum).backward()
        loss += ce.item() / tc.accum
        log_z += mean_log_z.item() / tc.accum
        for k, name in enumerate(loader.counts):   # Module 10: the loss of each source's sequences
            sums[name] = sums.get(name, 0.0) + rows[source == k].sum().item()
            counts[name] = counts.get(name, 0) + int((source == k).sum())
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm,
             "sources": {name: sums[name] / counts[name] for name in sums if counts[name]}}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats.update(update_ratio=math.sqrt(change / weight), log_z=log_z,
                     attn_logit=max(block.attn.max_logit for block in model.blocks))
    return stats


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


# ------------------------------------------------------------------------- Module 10: steering a run

class SpikeRule:
    """Flags a step whose gradient norm exceeds `factor` times the median of the last `window` unflagged
    steps, or whose loss is more than `band` nats from their mean; armed after step `after`. Flagged steps
    stay out of the baseline. `worst` keeps the largest ratio and deviation of the steps that passed."""

    def __init__(self, window=50, factor=4.0, band=0.5, after=0):
        self.factor, self.band, self.after, self.worst, self.ratio = factor, band, after, [0.0, 0.0], 0.0
        self.grads, self.losses = deque(maxlen=window), deque(maxlen=window)

    def check(self, stats):
        reason = None
        if stats["step"] > self.after and len(self.grads) == self.grads.maxlen:
            median, mean = statistics.median(self.grads), statistics.fmean(self.losses)
            g, loss = stats["grad_norm"], stats["loss"]
            self.ratio = g / median
            if g > self.factor * median:
                reason = f"gradient norm {g:.2f} is {g / median:.0f} times the median {median:.2f}"
            elif abs(loss - mean) > self.band:
                reason = f"loss {loss:.2f} is {loss - mean:+.2f} nats from the mean {mean:.2f}"
            else:
                self.worst = [max(self.worst[0], g / median), max(self.worst[1], abs(loss - mean))]
        if reason is None:
            self.grads.append(stats["grad_norm"])
            self.losses.append(stats["loss"])
        return reason


def average(states):
    """The mean of several state dicts: checkpoint averaging."""
    return {key: torch.stack([s[key] for s in states]).mean(0) for key in states[0]}


# ------------------------------------------------------------------------------- this lesson's run

data = prepare_sources(vocab_size=1024)   # Module 4's small vocabulary
V, T, EOT_ID = 1024, 64, data.tokenizer.token_to_id(EOT)
cfg = GPTConfig(vocab=V, context=T, width=32, layers=2, heads=2, kv_heads=2)   # Module 4's width-32 model
tc = TrainConfig(steps=640, batch_size=16, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4)
MIX, ANNEAL = {"web": 12, "edu": 4}, {"web": 8, "edu": 8}
BAD = range(310, 340)   # the batches that read a shard of web text left as zeros by a writer that crashed


class FaultyLoader(MixtureLoader):
    """The data bug, injected: in batches BAD every web window reads zeros, which are end-of-text tokens."""

    def draw(self, index):
        x, y, source = super().draw(index)
        if index in BAD:
            x[source == 0], y[source == 0] = EOT_ID, EOT_ID
        return x, y, source


def build(seed=0):
    torch.manual_seed(seed)
    model = GPT(cfg)
    return model, make_optimizer(model, tc), FaultyLoader(data.train, MIX, T, seed=1)


def held_out(model):
    r = {name: evaluate(model, data.val[name], data.token_bytes, T, max_windows=512) for name in ("web", "edu")}
    both = sum(x["bpb"] * x["bytes"] for x in r.values()) / sum(x["bytes"] for x in r.values())
    return {"web": r["web"]["bpb"], "edu": r["edu"]["bpb"], "both": both}


def line(s, note=""):
    extra = f"  update {s['update_ratio']:.1e}  attn {s['attn_logit']:4.1f}  log Z {s['log_z']:.2f}" if "log_z" in s else ""
    print(f"step {s['step']:3d}  loss {s['loss']:.2f}  web {s['sources']['web']:.2f}  edu {s['sources']['edu']:.2f}"
          f"  grad {s['grad_norm']:5.2f}{extra}{note}")


def run(model, opt, loader, start, stop, rule, saved, detail=(), grace=10, near=None):
    """Steps start to stop under the rule; a full checkpoint every 50 steps, the last 3 kept, none while an
    alarm is open. After an alarm, train `grace` more steps; if the last is still flagged, stop. A step that
    passes with more than twice the median gradient norm is a near miss: its batch index and the weights
    before it go into `near`, for a post-mortem (cheap at this size; a large run recomputes from a checkpoint)."""
    history, alarm = [], None
    for step in range(start, stop):
        shown = step + 1 in detail or (step + 1) % 64 == 0
        index = loader.index
        weights = {k: v.clone() for k, v in model.state_dict().items()} if near is not None else None
        stats = train_step(model, opt, loader, tc, step, measure=shown)
        history.append(stats)
        reason = rule.check(stats)
        if reason is None and rule.ratio > 2 and near is not None:
            near.append((stats["step"], rule.ratio, index, weights))
        if reason and alarm is None:
            alarm = step + 1
        if shown:
            line(stats, f"   <- {reason}" if reason and step + 1 == alarm else "")
        if alarm is None and (step + 1) % 50 == 0:
            buffer = io.BytesIO()
            save_checkpoint(buffer, model, opt, loader, step + 1)
            saved.append((step + 1, buffer))
        if alarm is not None and step + 1 == alarm + grace:
            if reason:
                return history, alarm, reason
            alarm = None   # recovered: carry on
    return history, None, None


def gradient_norms(weights, x, y):
    """Each sequence's own gradient norm, from the given weights: which window drove a step."""
    probe = GPT(cfg)
    probe.load_state_dict(weights)
    norms = []
    for i in range(len(x)):
        probe.zero_grad()
        lm_loss(probe(x[i:i + 1]), y[i:i + 1], tc.z_loss)[0].backward()
        norms.append(math.sqrt(sum(float(p.grad.pow(2).sum()) for p in probe.parameters())))
    return norms


print(f"web (score < 3.5): {data.documents['train', 'web']:,} documents, {len(data.train['web']):,} tokens; "
      f"edu (score >= 3.5): {data.documents['train', 'edu']:,} documents, {len(data.train['edu']):,} tokens")
model, opt, loader = build()
print(f"held out: web {len(data.val['web']):,} tokens, edu {len(data.val['edu']):,}; batch: {MIX['web']} web + "
      f"{MIX['edu']} edu windows of {T} tokens; model: {model.num_params():,} parameters")
rule, saved, near = SpikeRule(after=128), deque(maxlen=3), []
first, alarm, reason = run(model, opt, loader, 0, 512, rule, saved, detail=range(309, 322), near=near)
print(f"steps 129-{alarm - 1} passed the rule with at most {rule.worst[0]:.2f} times the median gradient norm "
      f"and {rule.worst[1]:.2f} nats from the mean loss")
for step, ratio, index, weights in near:   # draw the batch again by its index and find the window behind it
    x, y, source = loader.draw(index)
    norms = gradient_norms(weights, x, y)
    i = max(range(len(norms)), key=norms.__getitem__)
    print(f"near miss at step {step}: gradient norm {ratio:.2f} times the median; batch {index}, window {i} "
          f"({list(MIX)[source[i]]}) has gradient norm {norms[i]:.1f}, the other windows a median of "
          f"{statistics.median(norms[:i] + norms[i + 1:]):.1f}: {data.tokenizer.decode(x[i, :24].tolist())!r}")
spiked = held_out(model)
back, buffer = [(s, b) for s, b in saved if s < alarm][-1]
print(f"step {first[-1]['step']}: still flagged ({reason}); held-out web {spiked['web']:.3f}, edu {spiked['edu']:.3f}")
print(f"checkpoints kept {[s for s, _ in saved]}: roll back to step {back}; skip batches holding a window of end-of-text alone")
model, opt, loader = build(seed=1)   # other weights: the checkpoint must replace them
buffer.seek(0)
start = load_checkpoint(buffer, model, opt, loader)
loader.guard = lambda x, y: not bool((x == EOT_ID).all(dim=1).any())
rule = SpikeRule(after=128)
for s in first[start - 50:start]:   # the rule's baseline, from the log of the steps before the checkpoint
    rule.check(s)
second, _, _ = run(model, opt, loader, start, first[-1]["step"], rule, saved, detail=range(309, 322))
resumed = held_out(model)
replayed = all(a["loss"] == b["loss"] and a["grad_norm"] == b["grad_norm"] for a, b in zip(first[start:alarm - 1], second))
print(f"steps {start + 1}-{alarm - 1} replayed bit for bit: {replayed}; batches skipped: {len(loader.skipped)} "
      f"({loader.skipped[0]}-{loader.skipped[-1]}); held-out at step {second[-1]['step']}: web {resumed['web']:.3f}, edu {resumed['edu']:.3f}")
third, alarm, _ = run(model, opt, loader, second[-1]["step"], 512, rule, saved)
r = held_out(model)
print(f"alarms after the rollback: {alarm}; step 512, end of the stable phase: held-out web {r['web']:.3f}, "
      f"edu {r['edu']:.3f}, both {r['both']:.3f}")
branch = io.BytesIO()
save_checkpoint(branch, model, opt, loader, 512)
results, snaps = {}, {}
for label, schedule, counts in (("constant rate", "constant", MIX), ("decay (WSD)", "wsd", MIX),
                                ("decay, half edu", "wsd", ANNEAL)):
    m, o, l = build()
    branch.seek(0)
    load_checkpoint(branch, m, o, l)
    l.counts = dict(counts)
    snaps[label] = []
    for step in range(512, 640):
        s = train_step(m, o, l, replace(tc, schedule=schedule), step, measure=False)
        if (step + 1) % 16 == 0:
            snaps[label].append({k: v.clone() for k, v in m.state_dict().items()})
    results[label] = held_out(m)
    print(f"  {label:16s} {counts['web']:2d} web + {counts['edu']:2d} edu; training loss at step 640: "
          f"web {s['sources']['web']:.2f}, edu {s['sources']['edu']:.2f}")
average_model = GPT(cfg)
for k in (2, 4, 8):
    average_model.load_state_dict(average(snaps["constant rate"][-k:]))
    results[f"constant, mean of last {k}"] = held_out(average_model)
average_model.load_state_dict(average(snaps["decay (WSD)"][-4:]))
results["decay, mean of last 4"] = held_out(average_model)
print("held-out bits per byte at step 640   web    edu    both")
for label, r in results.items():
    print(f"  {label:30s} {r['web']:.3f}  {r['edu']:.3f}  {r['both']:.3f}")
```
```output
web (score < 3.5): 1,656 documents, 3,277,480 tokens; edu (score >= 3.5): 247 documents, 541,391 tokens
held out: web 139,873 tokens, edu 22,163; batch: 12 web + 4 edu windows of 64 tokens; model: 59,552 parameters
step  64  loss 6.03  web 6.05  edu 5.95  grad  0.21  update 2.1e-02  attn  1.9  log Z 6.94
step 128  loss 5.65  web 5.64  edu 5.69  grad  0.43  update 1.5e-02  attn  4.2  log Z 6.93
step 192  loss 5.31  web 5.32  edu 5.27  grad  0.45  update 9.4e-03  attn  6.1  log Z 7.17
step 256  loss 5.08  web 5.13  edu 4.93  grad  0.62  update 8.1e-03  attn  9.8  log Z 7.38
step 309  loss 5.08  web 5.12  edu 4.98  grad  0.69  update 6.9e-03  attn  9.4  log Z 7.49
step 310  loss 4.92  web 4.94  edu 4.86  grad  0.68  update 6.7e-03  attn 10.3  log Z 7.51
step 311  loss 5.26  web 5.33  edu 5.03  grad 17.46  update 6.6e-03  attn  8.9  log Z 8.24   <- gradient norm 17.46 is 27 times the median 0.65
step 312  loss 4.33  web 4.17  edu 4.82  grad 14.77  update 6.8e-03  attn  8.4  log Z 8.20
step 313  loss 3.58  web 3.14  edu 4.90  grad 10.04  update 6.9e-03  attn  8.0  log Z 8.31
step 314  loss 3.15  web 2.50  edu 5.09  grad  9.25  update 7.2e-03  attn  6.9  log Z 8.32
step 315  loss 2.72  web 1.98  edu 4.94  grad  7.28  update 7.6e-03  attn  7.6  log Z 8.25
step 316  loss 2.59  web 1.70  edu 5.27  grad  7.04  update 7.8e-03  attn  7.8  log Z 8.08
step 317  loss 2.31  web 1.47  edu 4.81  grad  6.56  update 7.9e-03  attn  9.5  log Z 7.90
step 318  loss 2.18  web 1.27  edu 4.93  grad  5.89  update 7.8e-03  attn  8.3  log Z 7.80
step 319  loss 2.11  web 1.08  edu 5.20  grad  5.17  update 7.6e-03  attn  9.4  log Z 7.84
step 320  loss 1.99  web 0.92  edu 5.18  grad  4.57  update 7.4e-03  attn  9.9  log Z 7.94
step 321  loss 1.88  web 0.78  edu 5.18  grad  4.06  update 7.3e-03  attn  9.4  log Z 8.06
steps 129-310 passed the rule with at most 2.72 times the median gradient norm and 0.32 nats from the mean loss
near miss at step 151: gradient norm 2.72 times the median; batch 150, window 11 (web) has gradient norm 17.2, the other windows a median of 1.6: '徹 (Toru Iwatani).\nThe game was called 「'
step 321: still flagged (gradient norm 4.06 is 6 times the median 0.65); held-out web 2.881, edu 3.024
checkpoints kept [200, 250, 300]: roll back to step 300; skip batches holding a window of end-of-text alone
step 309  loss 5.08  web 5.12  edu 4.98  grad  0.69  update 6.9e-03  attn  9.4  log Z 7.49
step 310  loss 4.92  web 4.94  edu 4.86  grad  0.68  update 6.7e-03  attn 10.3  log Z 7.51
step 311  loss 5.06  web 5.15  edu 4.79  grad  0.73  update 6.7e-03  attn  9.2  log Z 7.50
step 312  loss 5.02  web 5.00  edu 5.07  grad  0.69  update 6.6e-03  attn 10.7  log Z 7.51
step 313  loss 4.90  web 4.89  edu 4.93  grad  0.66  update 6.6e-03  attn 10.4  log Z 7.51
step 314  loss 4.91  web 4.92  edu 4.87  grad  0.64  update 6.7e-03  attn  9.2  log Z 7.54
step 315  loss 5.00  web 5.02  edu 4.96  grad  0.64  update 6.7e-03  attn 10.2  log Z 7.50
step 316  loss 4.92  web 4.90  edu 5.00  grad  0.66  update 6.8e-03  attn  9.4  log Z 7.55
step 317  loss 4.96  web 4.90  edu 5.16  grad  0.61  update 6.7e-03  attn 10.7  log Z 7.52
step 318  loss 4.98  web 5.02  edu 4.84  grad  0.67  update 6.7e-03  attn 11.0  log Z 7.50
step 319  loss 4.92  web 5.01  edu 4.65  grad  0.61  update 6.6e-03  attn 10.7  log Z 7.49
step 320  loss 4.94  web 4.97  edu 4.86  grad  0.71  update 6.8e-03  attn  8.2  log Z 7.50
step 321  loss 4.92  web 4.92  edu 4.90  grad  0.64  update 6.8e-03  attn  8.2  log Z 7.52
steps 301-310 replayed bit for bit: True; batches skipped: 30 (310-339); held-out at step 321: web 2.795, edu 2.917
step 384  loss 4.72  web 4.62  edu 5.02  grad  0.73  update 6.1e-03  attn 11.2  log Z 7.70
step 448  loss 4.77  web 4.76  edu 4.83  grad  0.83  update 5.9e-03  attn 12.3  log Z 7.74
step 512  loss 4.73  web 4.70  edu 4.80  grad  0.81  update 6.5e-03  attn  9.0  log Z 7.71
alarms after the rollback: None; step 512, end of the stable phase: held-out web 2.656, edu 2.772, both 2.701
  constant rate    12 web +  4 edu; training loss at step 640: web 4.65, edu 4.56
  decay (WSD)      12 web +  4 edu; training loss at step 640: web 4.59, edu 4.53
  decay, half edu   8 web +  8 edu; training loss at step 640: web 4.59, edu 4.47
held-out bits per byte at step 640   web    edu    both
  constant rate                  2.600  2.728  2.650
  decay (WSD)                    2.576  2.699  2.624
  decay, half edu                2.581  2.697  2.627
  constant, mean of last 2       2.582  2.708  2.632
  constant, mean of last 4       2.573  2.696  2.622
  constant, mean of last 8       2.573  2.695  2.621
  decay, mean of last 4          2.579  2.702  2.627
```
:::

第一次尝试直到第 310 步都很健康：损失 4.92，梯度范数 0.68，更新比 $6.7\times10^{-3}$，最大注意力 logit 10.3，log Z 7.51。第 311 步，零来了。梯度范数跳到 17.46，是中位数的 27 倍，规则立即触发，而损失升至 5.26。随后损失反而*下降*了，到第 321 步降到 1.88，因为在文本结束词元之后预测文本结束词元很容易：web 的损失降到 0.78，而 edu 的损失保持在 4.81 到 5.27 之间。一条只盯着损失上升的规则会看到一次学得很快的运行；而每个来源的损失显示只有一个来源单独崩塌，这指向它的数据。平均 log Z 在四步之内从 7.51 升到 8.32，但单凭这个平均值无法确定哪些 logit 发生了变化。最大注意力 logit 保持在 6.9 到 9.9 之间，未见注意力尖峰。宽限期结束时，梯度范数仍是中位数的 6 倍，运行回到了第 300 步。到那时，这段坏数据已让留出的 web 文本付出了每字节 0.086 比特的代价，edu 文本付出了 0.107，这是与回滚后重新训练到第 321 步的结果相比。留出文本中有真正的文档结束标记，但没有人为注入的坏数据。

把第 300 步的检查点载入一个初始权重不同的模型重建之后，第 301 到 310 步的损失和梯度范数均精确复现。检查点除权重外还恢复了优化器、随机数生成器状态和数据加载器的位置。随后守卫恰好跳过了那 30 个坏 batch，第 311 到 321 步显示的是健康运行的统计量，直到第 512 步没有再报告持续告警。这次事故的代价是 21 步训练了两遍，占运行的 3.3%。发生故障前的第 129 到 310 步中，梯度范数最多是中位数的 2.72 倍，损失与平均值最多相差 0.32 奈特；唯一的一次险情值得一读：在第 151 步，一个 web 窗口含有几个日文字符，1,024 个词元的词表只能用罕见的词元逐字节拼出它们，这个窗口的梯度范数为 17.2，而其余窗口的中位数为 1.6。这是正当的数据，也是系数取 4 的原因：若系数取 3，阈值只比它高 10%。

三种收尾都从第 512 步开始，此时两个留出集合在一起为每字节 2.701 比特。到第 640 步，恒定学习率改进了 0.051，衰减改进了 0.077，最终领先 0.026，再次得到模块 4 的结果。对 edu 来源的测试给出了否定的答案。衰减时每个 batch 有一半而不是四分之一来自 edu，即它在训练词元中所占份额的 3.5 倍而不是 1.8 倍，结果 edu 留出文本停在普通衰减所达到的位置（2.697 对 2.699），web 文本则差了 0.005。两个来源都是 FineWeb-Edu 的网页，用同一个分数阈值划分。对这个有 59,552 个参数的模型，合并得分从 2.624 变差到 2.627，没有充分理由提高 edu 的权重。取平均的效果几乎与衰减完全一样。恒定学习率运行最后保存的四份权重（第 592 到 640 步）的平均值，在 web 上得 2.573，在 edu 上得 2.696，各比衰减好 0.003；最后八份的平均值得分大致相同；最后两份只相隔 16 步，合并得分为 2.632，介于恒定学习率终点与最后四份的平均值之间。对衰减自己的最后四份取平均，比它的最后一个检查点略差，前三份是在学习率还较高时保存的。换用另外五个随机种子（用于权重和 batch）重跑，结果未列出：恒定学习率运行最后四份的平均值在两个集合合计上与衰减持平，或最多领先 0.006，而衰减始终比恒定学习率领先 0.023 到 0.033，一半 edu 的测试也一直给出否定的答案。这比[基础模型与预训练，模块 20](../llm/module_20_ZH.html#stages) 的玩具实验更接近，在那里，取平均在有噪声的文本上略逊于衰减；也比 Hägele 等在 2.1 亿参数上的运行更接近，在那里差距依然存在。所以在这次运行中，对恒定学习率的检查点取平均，不经衰减就得到了一个接近衰减后的模型，可以在运行中途用来估计衰减会落到哪里；而衰减本身在 WSD 运行中不需要额外花费，仍然是收尾的方式。

::: example 解读运行的数字
第 311 步的梯度范数是中位数的 $17.46/0.65\approx26.9$ 倍，损失从第 310 步的 4.92 降到第 321 步的 1.88，下降了 3.04 奈特。从第 321 步回滚到第 300 步，重新训练了 21 步，占 640 步的 3.3%。在第 321 步，出现尖峰的运行在 web 文本上比回滚后的运行落后每字节 0.086 比特，在 edu 上落后 0.107。险情中那个窗口的梯度范数是中位数窗口的 $17.2/1.6\approx11$ 倍。edu 来源在 3,818,871 个训练词元中占 541,391 个，即 14.2%；16 个窗口中有 4 个来自它，抽样比例是这个份额的 1.8 倍，16 个中有 8 个则是 3.5 倍。从 2.701 出发，恒定学习率达到 2.650，衰减达到 2.624；对恒定学习率运行的最后四份取平均达到 2.622，对衰减的最后四份取平均达到 2.627。
```check
rounds(Rational(1746, 100)/Rational(65, 100), "26.9")
rounds(Rational(1746, 100)/Rational(65, 100), "27")
same(Rational(492 - 188, 100), Rational(304, 100))
same(321 - 300, 21)
rounds(Rational(21, 640)*100, "3.3")
same(Rational(2881 - 2795, 1000), Rational(86, 1000))
same(Rational(3024 - 2917, 1000), Rational(107, 1000))
rounds(Rational(172, 16), "11")
same(541391 + 3277480, 3818871)
rounds(Rational(541391, 3818871)*100, "14.2")
rounds(Rational(4, 16)/Rational(541391, 3818871), "1.8")
rounds(Rational(8, 16)/Rational(541391, 3818871), "3.5")
same(Rational(2701 - 2650, 1000), Rational(51, 1000))
same(Rational(2701 - 2624, 1000), Rational(77, 1000))
same(Rational(2650 - 2624, 1000), Rational(26, 1000))
same(Rational(2581 - 2576, 1000), Rational(5, 1000))
same(Rational(2576 - 2573, 1000), Rational(3, 1000))
same(Rational(2699 - 2696, 1000), Rational(3, 1000))
rounds(Rational(300, 272) - 1, "0.10")
```
:::

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes) 人为制造损失尖峰，并检验梯度裁剪和 z-loss；[模块 20](../llm/module_20_ZH.html#stages) 跟随一次训练走过各个阶段，[用小规模训练和退火测试挑选数据](../llm/module_20_ZH.html#ablations)，并[让训练持续运行](../llm/module_20_ZH.html#operations)；[模块 11](../llm/module_11_ZH.html#batch) 解释 batch 大小以及退火背后的[学习率调度](../llm/module_11_ZH.html#schedules)；[模块 9](../llm/module_09_ZH.html#mixtures) 用代理模型设定混合权重。[AI 系列模块 8](../ai/module_08_ZH.html#s7) 为一个真实的计划设定稳定性措施，[运营一次长时间的运行](../ai/module_08_ZH.html#s11)，[在运行中进行评估](../ai/module_08_ZH.html#s12)，并[介绍中期训练](../ai/module_08_ZH.html#s14)，[它的实验 3](../ai/module_08_ZH.html#lab3) 人为引发一次不稳定，并诊断其机制。[AI 系统，模块 6](../ai-systems/module_06_ZH.html#variation) 把计时结果当作分布来读，吞吐量就应该这样读。在本系列中，[模块 2](module_02_ZH.html#loader) 把数据加载器的位置纳入检查点，[模块 4](module_04_ZH.html#run) 选定了要盯着的数字和这次运行所沿用的配方，模块 8 记录作业自身的指标并找出掉队节点，[模块 9](module_09_ZH.html#schedule) 规划了本课据以行动的检查点、评估和风险登记表，模块 11 评估并发布模型，模块 12 从头到尾运行 124M 配方。

## 练习 {#exercises}

:::: exercise 一次回滚让 1B 运行付出多少 {#ex-10-1} ★
模块 9 的 1B 计划在八块 H100 上每步需要 2.498 s，每 GPU 小时 USD 2.50，训练 191,000 步、每步 1,048,576 个词元，花费 USD 2,678，每 1,000 步保存一次完整的检查点，保留三个。一次尖峰的告警在最近一次保存之后 600 步触发，宽限期为 100 步。有多少步要训练两遍？它们按小时、GPU 小时和美元计各花费多少？PaLM 每次尖峰最多跳过 500 个 batch：这占 1B 运行词元的多大份额？如果梯度范数从最近一次保存之前 50 步起就在缓慢上升，运行应该回到哪个检查点，代价是多少？
::: solution
运行从第 $S+700$ 步回到第 $S$ 步的那次保存：700 步，$700\times2.498=1{,}748.6$ s，即 0.486 小时、3.89 GPU 小时和 USD 9.71，占运行花费的 0.36%。跳过 500 个 batch 就越过了 524,288,000 个词元，占运行 200,278,016,000 个词元的 0.26%。如果问题在最近一次保存之前就已开始，那个检查点可能已经保存了受损的状态，这正是 OPT 的团队根据诊断数据选择重启点的原因，所以运行要再往前回退一个检查点：1,700 步，9.44 GPU 小时，USD 23.6。这就是计划保留三个检查点、并且告警未解除期间不保存检查点的原因。
```check
same(600 + 100, 700)
rounds(700*Rational(2498, 1000), "1748.6")
rounds(700*Rational(2498, 1000)/3600, "0.486")
rounds(700*Rational(2498, 1000)/3600*8, "3.89")
rounds(700*Rational(2498, 1000)/3600*8*Rational(5, 2), "9.71")
rounds(700*Rational(2498, 1000)/3600*8*Rational(5, 2)/2678*100, "0.36")
same(500*1048576, 524288000)
same(191000*1048576, 200278016000)
rounds(Rational(524288000, 200278016000)*100, "0.26")
rounds(1700*Rational(2498, 1000)/3600*8, "9.44")
rounds(1700*Rational(2498, 1000)/3600*8*Rational(5, 2), "23.6")
```
:::
::::

:::: exercise batch 递增，以及按词元计的调度 {#ex-10-2} ★★
1B 计划训练 191,000 步，每步 512 个长 2,048 个词元的序列，预热 2,000 步，WSD 在最后 20% 的步数上衰减。假设它像 Llama 3 和 PaLM 那样从小 batch 开始，前 20,000 步每步 256 个序列，并在同样数量的词元上训练。(a) 它需要多少步？(b) 用按步数计的核心代码 `wsd`，预热和衰减各覆盖多少词元？与没有递增的运行相比如何？(c) 写一个按词元计的调度，使预热和衰减无论 batch 多大都保持各自在数据中的份额，并验证 batch 不变时它与 `wsd` 相等。
::: solution
(a) 前 20,000 步训练 $20{,}000\times524{,}288=10{,}485{,}760{,}000$ 个词元，相当于 10,000 个完整步，所以还剩 181,000 个完整步：共 201,000 步，训练同样的 200,278,016,000 个词元。(b) 预热的 2,000 步落在递增阶段之内，batch 只有一半，覆盖 1,048,576,000 个词元，而不是 2,097,152,000 个。衰减从第 $201{,}000-40{,}200=160{,}800$ 步开始，它的 40,200 个完整步覆盖 42,152,755,200 个词元，占数据的 21.0% 而不是 20.0%。(c) 下面的调度按词元衡量预热和衰减；batch 不变时，它在 1B 运行的每一步都给出 `wsd` 的乘数；有递增时，它的预热占前 4,000 步，与之前一样是 2,097,152,000 个词元，而它的衰减从第 162,800 步开始，覆盖最后 38,200 步，占数据的 20.0%。这里的衰减起点是从零开始计数的索引。衰减的第一步仍使用峰值学习率，最后一步的学习率仍略大于零。本例中词元数的分界点恰好落在完整训练步之间。
```python
import math


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def tokens_before(step, ramp_steps=20_000, small=256 * 2048, full=512 * 2048):
    """Tokens trained before step `step` (counted from 0) when the first ramp_steps steps take the small batch."""
    return small * min(step, ramp_steps) + full * max(0, step - ramp_steps)


def wsd_tokens(step, total_tokens, warmup_tokens, decay_frac=0.2, min_ratio=0.0, **ramp):
    """wsd with its warmup and its decay measured in tokens, whatever the batch at each step."""
    before, after = tokens_before(step, **ramp), tokens_before(step + 1, **ramp)
    if before < warmup_tokens:
        return min(1.0, after / warmup_tokens)
    decay_start = total_tokens - decay_frac * total_tokens
    if before < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total_tokens - before) / (total_tokens - decay_start)


full, total = 512 * 2048, 191_000 * 512 * 2048
flat = dict(ramp_steps=0)   # a constant batch of 512 sequences
print("largest difference from wsd at a constant batch:",
      max(abs(wsd_tokens(s, total, 2000 * full, **flat) - wsd(s, 191_000, 2000)) for s in range(191_000)))
m = [wsd_tokens(s, total, 2000 * full) for s in range(201_000)]
warm = next(s for s in range(201_000) if m[s] == 1.0) + 1                    # steps before the peak, inclusive
decay = next(s for s in range(warm, 201_000) if m[s + 1] < 1.0)              # the last step at the peak
print(f"with the ramp: warmup {warm:,} steps, {tokens_before(warm):,} tokens; decay from step {decay:,}, "
      f"the last {201_000 - decay:,} steps, {(total - tokens_before(decay)) / total:.1%} of the tokens; "
      f"all {tokens_before(201_000):,} tokens in 201,000 steps")
```
```output
largest difference from wsd at a constant batch: 0.0
with the ramp: warmup 4,000 steps, 2,097,152,000 tokens; decay from step 162,800, the last 38,200 steps, 20.0% of the tokens; all 200,278,016,000 tokens in 201,000 steps
```
```check
same(20000*524288, 10485760000)
same(10485760000, 10000*1048576)
same(20000 + 181000, 201000)
same(20000*524288 + 181000*1048576, 191000*1048576)
same(2000*524288, 1048576000)
same(2000*1048576, 2097152000)
same(round(Rational(2, 10)*201000), 40200)
same(201000 - 40200, 160800)
same(40200*1048576, 42152755200)
rounds(Rational(42152755200, 191000*1048576)*100, "21.0")
same(round(Rational(2, 10)*191000)*100/191000, 20)
```
:::
::::

:::: exercise 梯度裁剪为 Adam 的记忆挡住了什么 {#ex-10-3} ★★★
在动手计算的第一次尝试中，坏数据到来之前梯度范数的中位数为 0.65，第 311 步为 17.46，而核心代码在 1.0 处裁剪。取一个 $\beta_2=0.95$ 的简单 Adam 模型：每个坐标的梯度平方都与范数的平方成正比，所以范数为 $g$ 的一步把二阶矩从它通常的水平 $v_0$ 变为 $v_0\bigl(\beta_2+(1-\beta_2)(g/0.65)^2\bigr)$，其后每个正常的步都把超出 $v_0$ 的部分乘以 $\beta_2$。(a) 不裁剪时，第 311 步之后 $v$ 变大了多少倍？尖峰刚过时，仅分母变化使更新乘上什么系数（固定分子，以 $\sqrt v$ 为分母，忽略偏差校正和 epsilon）？经过多少个正常步后，超出部分降到 $v_0$ 的 10% 以下？(b) 在 1.0 处裁剪时呢？(c) 在坏数据期间，更新比几乎没动，从 $6.6\times10^{-3}$ 到最多 $7.9\times10^{-3}$，而梯度范数升高了 27 倍。为什么？为什么裁剪无法阻止 回滚前坏 batch 造成的损害？
::: solution
(a) 范数比为 $r=17.46/0.65\approx26.9$，$r^2\approx721.5$，因此 $v$ 达到 $v_0$ 的 $0.95+0.05\times721.5\approx37.0$ 倍。固定分子时，尖峰刚过，分母变为原来的 $\sqrt{37.0}\approx6.08$ 倍，更新乘数为 0.164。经过 $k$ 个正常步后，超出部分为 $0.05(r^2-1)v_0\,0.95^k$。其初值约为 $36.0\,v_0$，当 $k>\ln360.3/\ln(1/0.95)\approx114.8$ 时降到 $0.1\,v_0$ 以下，因此需要 115 步。(b) 裁剪后 $r=1/0.65\approx1.54$，$r^2\approx2.37$。初始超出部分为 $0.05\times1.37\,v_0\approx0.068\,v_0$，已低于 10%，更新乘数约为 0.97。(c) 实际上，Adam 的一阶矩也会变。裁剪限制了输入两个矩的梯度，归一化能缓和尺度变化，但单凭梯度范数无法预测更新量。回滚前模型只见过 11 个坏 batch（第 311–321 步），它们使模型偏向预测文本结束词元。重放时守卫跳过了全部 30 个。假如 30 个都用于训练，每步更新都等于同一参考权重范数的 $7\times10^{-3}$ 且方向完全一致，累积位移就是该范数的 0.21。
```check
r_ = Rational(1746, 100)/Rational(65, 100)
rounds(r_, "26.9")
rounds(r_**2, "721.5")
v_ = Rational(95, 100) + Rational(5, 100)*r_**2
rounds(v_, "37.0")
rounds(sqrt(v_), "6.08")
rounds(1/sqrt(v_), "0.164")
ex_ = Rational(5, 100)*(r_**2 - 1)
rounds(ex_, "36.0")
rounds(ex_/Rational(1, 10), "360.3")
k_ = log(ex_/Rational(1, 10))/log(1/Rational(95, 100))
rounds(k_, "114.8")
same(ceiling(k_), 115)
rc_ = 1/Rational(65, 100)
rounds(rc_, "1.54")
rounds(rc_**2, "2.37")
rounds(rc_**2 - 1, "1.37")
exc_ = Rational(5, 100)*(rc_**2 - 1)
rounds(exc_, "0.068")
holds(exc_ < Rational(1, 10))
rounds(1/sqrt(1 + exc_), "0.97")
rounds(30*Rational(7, 1000), "0.21")
```
:::
::::

## 自测 {#quiz}

```quiz
? 在动手计算中，训练损失在十一步内从 4.92 降到 1.88。其他数字说明了什么？
- [ ] 这次运行学得异常地快
- [x] 一个数据 bug：web 来源的损失崩塌，而 edu 来源的损失保持不变，梯度范数跳升了 27 倍
- [ ] 学习率降低了
> 在文本结束词元之后预测文本结束词元很容易，所以一个全零的分片会降低损失。梯度范数、每个来源的损失以及从 7.51 升到 8.32 的 log Z，都指向了它。

? 要让“回滚到第 300 步并跳过 30 个 batch”有确定的含义，事先必须满足什么条件？
- [ ] 损失必须用 float64 计算
- [x] 检查点保存了数据加载器的位置，且每个 batch 都是这个位置的函数，这样就知道哪些 batch 要重放、哪些要跳过
- [ ] 必须保留自运行开始以来的每个检查点
> 第 301 到 310 步的损失与梯度范数都精确复现。PaLM 同时采用了确定性选批、确定性计算和检查点恢复。

? 在 CPU 运行中，对恒定学习率收尾的最后四个检查点取平均起了什么作用？
- [ ] 它远远不及衰减
- [x] 它与衰减相差不到每字节 0.003 比特，略微领先；而基础模型与预训练的玩具实验以及 Hägele 等发现，取平均接近衰减，但不及衰减
- [ ] 它表明一次运行永远不需要衰减
> 两个留出集合合计，2.622 对 2.624。一次小规模的运行无法定论，而且在 WSD 运行中，衰减不需要额外花费。
```
