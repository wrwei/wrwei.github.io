---
title: 评估与发布
part: 3
minutes: 90
needs: [基础模型与预训练，模块 8](../llm/module_08_ZH.html)、[10](../llm/module_10_ZH.html) 和 [13](../llm/module_13_ZH.html)；本系列模块 2、4 和 9
lead: 按 lm-evaluation-harness 和 OLMES 的规则给基座模型打分，检查数据污染，用短程训练拟合的定律核对最终损失，再把权重导出为其他程序可直接加载的格式。
goals:
  - 像 lm-evaluation-harness 0.4.13 和 OLMES 那样，以完形填空格式或字母选项格式给多项选择任务打分，写明归一化方式并给出区间：在 OLMES 抽取的 1,000 道题上，30% 左右的得分对应的名义 95% 误差范围约为 ±2.8 个百分点
  - 检查测试题与训练数据之间的 13 元组重叠，并用从一次运行中分出的较短运行拟合出的定律检验它的最终损失
  - 以 Hugging Face 的 Llama 布局把权重导出为 safetensors，附带分词器文件、模型卡、数据表和许可：本系列的 124M 模型在 float32 下为 494 MB，在 bf16 下为 247 MB
---

一次运行的最后一个检查点还不是结果。结果是一组别人能够复现的得分，以及一组别人的代码能够加载的文件。模块 9 为运行期间规划了两类评估：间隔较短的留出（held-out）损失，以及间隔较长的一套基准（benchmark）。本课用常见工具开展第二类评估。公布分数前还要查清两个问题。测试文本与训练数据重叠多少？最终损失与小规模训练预测的数值相差多远？然后发布模型：safetensors 格式的权重，Hugging Face 的 Llama 代码能接受的配置和权重名，分词器的文件，一份模型卡，一份数据的数据表，以及许可。思路在基础模型与预训练中：打分和区间见[模块 13](../llm/module_13_ZH.html#scoring)，数据污染见[模块 8](../llm/module_08_ZH.html#contamination)，缩放定律见[模块 10](../llm/module_10_ZH.html#chinchilla)，文档记录见[模块 9](../llm/module_09_ZH.html#documentation)。本课讲的是工具和格式。核心代码没有多项选择打分器，也没有导出功能；本课把两者都加上，另加一项数据污染检查和一项缩放定律检查，动手计算在模块 4 的运行上把这四项都跑一遍。

## 用 harness 跑基准 {#harness}

基座模型（base model）常用的评估工具之一是 EleutherAI 的 [**lm-evaluation-harness**](https://github.com/EleutherAI/lm-evaluation-harness/tree/v0.4.13)（Biderman 等，2024），这里用的是 0.4.13 版，用 `pip install "lm_eval[hf]==0.4.13"` 安装；`hf` 这个额外依赖项会装上 accelerate，没有它，Hugging Face 后端就无法启动。一个**任务**（task）是一个 YAML 文件：写明数据在哪里，一篇文档如何变成提示词（prompt），答案选项是什么，以及报告哪些指标。模型要响应三类请求：上下文之后一段续写的对数似然（log-likelihood），供多项选择任务使用；整段文本的滚动对数似然，用于困惑度和每字节比特数；以及一直生成到停止字符串为止，用于按生成的文本打分的任务。

以文本续写为选项的常规多项选择任务（`output_type: multiple_choice`）为每个选项发送一个带上下文的请求：提示词作为上下文，选项（前面加一个空格，即 `target_delimiter`）作为续写。harness 把上下文和续写一起编码，把上下文自身编码之后的那些词元（token）分给续写（`lm_eval/api/model.py` 中的 `_encode_pair`），在此之前先把上下文末尾的空格移到续写开头，使一个词保持它在连续文本中的词元。比模型上下文还长的一对文本会从左边丢掉词元。三种规则可直接使用这组对数似然。`acc` 选总和最大的选项。`acc_norm` 把每个总和除以选项的字符长度，`acc_bytes` 除以它的 UTF-8 字节长度。第四种规则 `acc_mutual_info` 为每个选项额外发送一个请求，减去选项在空上下文之后的对数似然，Hugging Face 后端用分词器的文本开始词元填充这个空上下文，如果没有文本开始词元，就用它的文本结束词元。论文把 `acc_norm` 称为字节长度归一化；而在 [0.4.13 版的代码](https://github.com/EleutherAI/lm-evaluation-harness/blob/v0.4.13/lm_eval/api/task.py#L1379-L1399)（`lm_eval/api/task.py` 中的 `process_results`）中，它除以的是 `len(choice)`，即字符数，不计选项前面的空格，按字节计数的是 `acc_bytes`。在 ASCII 文本上两者一致。这四种规则都不除以词元数。

先看标准误（standard error）是怎么算的。若样本准确率为 $p$，可用二元指标的样本标准差计算。论文说 harness 默认报告自助法（bootstrap）标准误。在 0.4.13 中，准确率是一个平均值，得到的是闭式的 $s/\sqrt n$，即 $\sqrt{p(1-p)/(n-1)}$，其中 $s$ 是由 0 和 1 组成的样本的标准差；只有列出的少数几种没有闭式解的指标，例如 F1、BLEU 或中位数，才用自助法，默认重抽样 100,000 次，其余的指标没有标准误（`lm_eval/api/metrics.py` 中的 `stderr_for_metric`）。在 0% 或 100% 附近，[基础模型与预训练，模块 13](../llm/module_13_ZH.html#sure) 的 Wilson 区间更稳妥；在同一批题目上比较两个检查点，则需要那里的配对检验。

围绕这些数字的细小选择会让得分变动好几个百分点（[基础模型与预训练，模块 13](../llm/module_13_ZH.html#prompts)）。[**OLMES**](https://arxiv.org/pdf/2406.08446)（Gu 等，2024）为从 ARC 到 WinoGrande 的十个多项选择基准固定了这些选择。题目写成 `Question:` 加题目，再接 `Answer:`；PIQA 的题目以 `Goal:` 开头，而 HellaSwag 和 WinoGrande 的完形填空形式，答案只是接着文本往下写，根本没有前缀。从任务训练集中精选的五个示例构成**少样本**（few-shot）提示词，彼此用空行隔开。测试划分的标签公开时用测试划分，否则用验证划分；题目超过 1,500 道的集合用 Python 的 `Random(1234)` 抽样到 1,000 道。每个输入连同其续写限制在 2,048 个词元之内。两种格式都要打分。在**完形填空格式**（cloze formulation，CF）中，每个答案的文本作为续写来打分，如上文所述。在**多项选择格式**（multiple-choice formulation，MCF）中，选项用字母标注，例如四选一时用 ` A.` 到 ` D.`，模型按 `Answer:` 之后的字母打分；OLMES 在每个标签前写一个空格，使列表中的字母和答案的字母是同一个词元。OLMES 对两种格式都打分，报告两者中较高的任务整体准确率。小模型或训练早期的模型在 MCF 中只有随机猜测的水平：OLMo-7B-0424 在训练约 4,000 亿个词元之后才开始以这种格式回答 MMLU，而它的 CF 得分那时已经在上升。强模型则会超越 CF，因为 CF 无法公平地给“以上都不是”这样的答案打分：Llama 3 70B 在 ARC-Challenge 上的 MCF 得分为 93.7%，CF 得分为 69.0%。

对于 CF，OLMES 根据在 15 个模型（从 10 亿到 700 亿参数）上的实验，为每个任务选定一种归一化方式。**逐点互信息**（pointwise mutual information，PMI）减去答案在只有提示词 `Answer:` 时的对数似然，使在任何上下文中都很可能出现的答案占不到便宜；它适合正确答案往往是不寻常短语的任务。BoolQ 的答案“yes”和“no”各是一个词元，WinoGrande 的答案则是不同提示词之后的同一段续写，所以两者都不需要归一化。有两处细节与 harness 不同：OLMES 把答案前的空格算作它的一个字符，它的无条件提示词是 `Answer:`，而不是空上下文。

| CF 的归一化方式 | OLMES 任务 |
|---|---|
| 按字符，计入空格 | ARC-Easy、HellaSwag、MMLU、PIQA、Social IQa |
| `Answer:` 之后的 PMI | ARC-Challenge、CommonsenseQA、OpenBookQA |
| 无 | BoolQ、WinoGrande |

在预训练期间，团队在每次基准评估时以 CF 给那些能及早给出信号的任务打分，提示词和规则保持固定，以便各检查点可以相互比较。模块 9 的 124M 计划每 1,000 步给 HellaSwag 的 10,042 道验证题打一次分，就像 llm.c 给它的运行打分那样。小模型的准确率会在很长时间里停留在随机水平附近，而似然类的指标，例如正确答案的平均对数概率，会先动起来。Llama 3 的团队正是用这一点预测了其旗舰模型在 ARC-Challenge 上的得分（Grattafiori 等，2024）：先从训练计算量到正确答案的归一化对数似然，在最多 $10^{22}$ FLOPs 的模型上拟合；再从这个对数似然到准确率，用在这些模型和 Llama 2 的模型上拟合的 sigmoid 函数（[基础模型与预训练，模块 10](../llm/module_10_ZH.html#beyond)）。外推跨越了四个数量级，预测略微低估了最终得分。DataDecide 在用小模型挑选数据方面也有同样的发现（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#ablations)）。

::: example 一个模型，四个 HellaSwag 得分
[llm.c 的 HellaSwag 脚本](https://github.com/karpathy/llm.c/blob/master/dev/data/hellaswag.py)在 10,042 道验证题上给 GPT-2 small 打分，把每个结尾当作原始上下文的续写，记录按总和得 28.59%，按每词元得 29.55%。它的说明还记录了 harness 的 28.92%（`acc`）和 31.14%（`acc_norm`，按字符），用的是 harness 自己的提示词，它在 [0.4.13 版](https://github.com/EleutherAI/lm-evaluation-harness/blob/v0.4.13/lm_eval/tasks/hellaswag/utils.py)中把活动标签放在前面，并去掉 WikiHow 中带方括号的残留片段。在 10,042 道题上得 29.55% 时，标准误为 $\sqrt{0.2955\times0.7045/10{,}042}\approx0.00455$，所以 95% 区间的半宽为 ±0.89 个百分点。四个得分相差 2.55 个百分点，是这个半宽的 2.9 倍；这些历史结果说明，即便题目相同，评估流程也会影响得分。要估计差值的不确定性，应逐题配对比较。模块 9 的计划沿用 llm.c，所以它的目标是 29.55%，而不是 31.14%。在 OLMES 的 1,000 道题上，30% 左右的得分半宽为 ±2.8 个百分点。harness 的标准误除以 $n-1$，在这里只让它变为原来的 $\sqrt{10{,}042/10{,}041}\approx1.00005$ 倍。
```check
p11_ = Rational(2955, 10000)
se11_ = sqrt(p11_*(1 - p11_)/10042)
rounds(se11_, "0.00455")
rounds(Rational(196, 100)*se11_*100, "0.89")
same(Rational(3114 - 2859, 100), Rational(255, 100))
rounds(Rational(255, 100)/(Rational(196, 100)*se11_*100), "2.9")
rounds(Rational(196, 100)*sqrt(Rational(3, 10)*Rational(7, 10)/1000)*100, "2.8")
rounds(sqrt(Rational(10042, 10041)), "1.00005")
```
:::

动手计算把模型导出到临时目录，题目只保存在内存中。要用 harness 复现这项测试，可把下面的片段追加到动手计算的本地副本末尾，再运行一次。每个选项开头恰好去掉一个空格，因为 YAML 会把它补回来。

```python norun
# Append to the compute block in a fresh working directory, before the process exits.
shutil.copytree(folder, "release")
os.makedirs("tasks", exist_ok=True)
with open("tasks/fineweb_cloze.jsonl", "x", encoding="utf-8") as f:
    for item in clean:
        record = {"context": item["text"], "label": item["gold"],
                  "endings": [s.removeprefix(" ") for s in item["endings"]]}
        f.write(json.dumps(record, ensure_ascii=False) + "\n")
```

将下方的 YAML 保存为 `tasks/fineweb_cloze.yaml`，把所在目录传给 `--include_path`。最后一条命令是另一个示例，用于已导出的 124M 检查点。

```bash norun
pip install "lm_eval[hf]==0.4.13"
lm-eval validate --tasks fineweb_cloze --include_path tasks/          # parses the YAML below
# the block's cloze test, on the exported model (float32, as trained)
lm-eval run --model hf --model_args pretrained=release/ dtype=float32 \
    --tasks fineweb_cloze --include_path tasks/ --device cpu --batch_size 16 \
    --output_path results/ --log_samples                                # per-item log-likelihoods too
# the 124M model's checkpoints on GPU: HellaSwag, ARC-Easy and PIQA in cloze form, zero-shot
lm-eval run --model hf --model_args pretrained=release-step-019073/ dtype=bfloat16 \
    --tasks hellaswag arc_easy piqa --num_fewshot 0 --device cuda:0 --batch_size 64 \
    --output_path results/step-019073 --seed 1234
```

```yaml norun
# tasks/fineweb_cloze.yaml: the compute block's test, one JSON object per line:
# {"context": "...", "endings": ["...", "...", "...", "..."], "label": 3}
task: fineweb_cloze
dataset_path: json
dataset_kwargs:
  data_files:
    test: tasks/fineweb_cloze.jsonl
output_type: multiple_choice
test_split: test
doc_to_text: "{{context}}"
doc_to_choice: endings          # a field of the document holding the list of choices
doc_to_target: label            # the index of the right one
target_delimiter: " "           # the default: a space between context and choice
num_fewshot: 0
# few-shot, from a separate split, never the test split:
#   data_files: {test: ..., train: tasks/fineweb_cloze_shots.jsonl}
#   fewshot_split: train
#   fewshot_config: {sampler: first_n}
#   num_fewshot: 5
metric_list:
  - metric: acc                 # the sum
  - metric: acc_norm            # per character, without the leading space
  - metric: acc_mutual_info     # minus the log-likelihood after an empty context
metadata:
  version: 1.0
```

在动手计算导出的文件夹上运行时，这个 YAML 给出的 `acc`、`acc_norm` 和 `acc_mutual_info` 与动手计算的结果完全一致，精确到 harness 打印的四位小数，标准误也相同。要做到这一点，构建题目时必须小心：上下文以文本形式存储，所以每道题的 40 个上下文词元在文本被重新编码时必须还原为同样的 40 个词元，动手计算只保留满足这一点的题目。少样本相关的字段也检查过了，而且发现了一个陷阱：当示例文件中含有测试题的副本时，harness 会把测试题本身连同答案一起放进这道题的提示词。少样本示例必须来自测试不包含的数据。

## 数据污染，以及这次运行的定律 {#checks}

出现在训练数据中的测试题可能让模型仅凭记忆就能得分（[基础模型与预训练，模块 8](../llm/module_08_ZH.html#contamination)）。标准的检查是寻找测试题与训练文档共有的长 n 元组（n-gram）。[GPT-3 的团队](https://arxiv.org/pdf/2005.14165#page=43)（Brown 等，2020）把 n 元组中的每个元定义为一个小写单词：按空白拆分，去掉标点。训练之前，他们在训练数据中搜索与所用的任何测试集或开发集共有的 13 元组，把每个冲突的 13 元组连同其周围 200 个字符的窗口一起删除；短于 200 个字符的片段被丢弃，被切成十段以上的文档整篇删除。他们忽略了出现在十篇以上训练文档中的 13 元组，这些大多是常见短语和法律套话。一个 bug 让部分重叠留了下来，所以训练之后他们还把每个基准拆开：只要一个示例的任何一个 $N$ 元组出现在训练数据中的任何地方，这个示例就是**脏的**（dirty），其中 $N$ 是以单词计的示例长度的第 5 百分位数，对自然文本至少为 8，最多为 13；然后他们比较在干净示例上的得分和在全部示例上的得分。这项检验宁可多标出：DROP 的示例有 94% 是脏的，因为训练数据中有 DROP 的文章，尽管没有它的任何问题和答案。

这件事不要指望 harness。0.4.13 版仍然保留着任务字段 `should_decontaminate` 和 `doc_to_decontamination_query`、`lm_eval/decontamination/` 中的重叠检测代码，以及构建训练集 13 元组的脚本；对于 Pile 数据集，生成这些 13 元组花了其作者约四天，排序又花了约五天。但它的评估器从不调用重叠检测代码，它的 `decontaminate` 过滤器什么也不做，它的文档描述的仍是早先的流程：“为简单起见”通篇使用 13 元组，干净的得分以 `decontaminate` 后缀报告。自己运行这项检查，采用与那段代码相同的结构：先收集测试题的 n 元组，再流式扫描训练数据，一次只需将一篇训练文档的 n 元组放进内存。

[Llama 3 的团队](https://arxiv.org/pdf/2407.21783#page=34)（Grattafiori 等，2024）则沿用 Singh 等（2024）的方法。如果一个示例中至少有 $T_D$ 比例的词元被预训练语料中出现过的 8 元组覆盖，它就算作受污染，其中 $T_D$ 按每个数据集分别选定，取能显示出最大的显著**估计性能增益**（estimated performance gain）的值，即全集得分减去未标记部分的得分。在 HellaSwag 上，85% 的示例算作受污染，8B 和 70B 模型的估计增益为 14.8 个百分点；在 Natural Questions 上，52% 的示例算作受污染，增益最多 1.6 个百分点。对于 MMLU、MMLU-Pro、HumanEval 和 MBPP，即使阈值很高，被标出的示例仍然太多，以致无法估计增益。这个差值只能描述现象。未标记的题目可能更难，而且阈值是根据得分选择的，因此无法据此确定训练中见过这些内容带来了多少收益。在运行之前就固定评估集的团队，还可以做 GPT-3 做法的前一半，即从训练数据中删除重叠部分，并且除了主混合之外，还必须检查模块 10 的退火数据。

第二项检查问的是：这次运行是否达到了它的配方应有的水平。平滑的损失曲线仍可能偏高，原因可能是数据 bug、偏离最优值的学习率或有故障的 kernel。防御手段是在运行之前写下一个预测：用同一配方的小规模运行拟合一条定律，外推到这次运行的规模和词元数，再拿最终损失与之比较。Chinchilla 的三种方法跨规模拟合这样的定律（[基础模型与预训练，模块 10](../llm/module_10_ZH.html#chinchilla)），Llama 3 的等计算量（isoFLOP）拟合确定了其旗舰模型的规模（[模块 10](../llm/module_10_ZH.html#beyond)）。只有在每种长度不需要单独一次运行时，小规模运行才能保持便宜。用余弦调度时就需要，因为余弦衰减的形状是为一种长度设计的。用预热-稳定-衰减调度（模块 4）时，可以从稳定阶段的任何检查点分出一次衰减。Hägele 等（2024）为每种模型规模（从 3,300 万到 3.6 亿参数）训练一次恒定学习率的运行，在每参数 10、20 和 30 个词元处分出占步数 20% 的冷却（cooldown），达到了单独的余弦运行所达到的水平，而计算量和 GPU 小时约为一半；他们估计，如果用 10% 的冷却，Chinchilla 自己的那套运行将花费 $2.36\times10^{23}$ FLOPs，而不是 $5.59\times10^{23}$。

动手计算在玩具规模上做了其中词元这一维。模块 4 中宽度 32 模型的 640 步运行，在其稳定阶段中 120、240 和 480 步的运行各自开始衰减的那几步，分出三次衰减，所以四次运行只花 808 步，而不是 1,480 步。在固定的模型规模下，定律为 $L(D)=E+B/D^\beta$，[基础模型与预训练，模块 10](../llm/module_10_ZH.html#power) 中定律的模型项被并入 $E$。对于长度依次翻倍、损失为 $L_1$、$L_2$ 和 $L_3$ 的三次运行，它有闭式解：每翻一倍，收益就除以 $2^\beta$，而尚未到来的收益加起来是一个几何级数，
$$
\begin{aligned}
2^\beta&=\frac{L_1-L_2}{L_2-L_3},\\
E&=L_3-\frac{L_2-L_3}{2^\beta-1},
\end{aligned}
$$
于是对任何其他长度 $D$，有 $L(D)=E+(L_3-E)(D_3/D)^\beta$（练习 11.3）。这里 $D_3$ 是用于拟合的最长训练长度。收益为正且递减，要求 $L_1-L_2>L_2-L_3>0$。若不满足，三点就不能确定形如上式且 $B,\beta>0$ 的衰减规律。

::: example 穿过三次运行的定律
动手计算的三个分支在 120、240 和 480 步之后分别结束于每词元 5.886、5.173 和 4.696 奈特。收益为 0.713 和 0.477，比值为 1.495，所以 $\beta=\log_2 1.495\approx0.58$，$E=4.696-0.477/0.495\approx3.73$。对 640 步，定律给出 $3.73+(4.696-3.73)\times(480/640)^{0.58}\approx4.548$；动手计算从未经舍入的损失算出它，打印为 4.55，$\beta$ 和 $E$ 也只打印到两位小数：穿过三个点的拟合会放大其损失的末几位数字（练习 11.3）。这次运行实测为 4.567，每词元差 0.019 奈特，即 0.42%。
```check
L1_, L2_, L3_ = Rational(5886, 1000), Rational(5173, 1000), Rational(4696, 1000)
g1_, g2_ = L1_ - L2_, L2_ - L3_
same([g1_, g2_], [Rational(713, 1000), Rational(477, 1000)])
rounds(g1_/g2_, "1.495")
beta_ = log(g1_/g2_, 2)
rounds(beta_, "0.58")
E_ = L3_ - g2_/(g1_/g2_ - 1)
rounds(E_, "3.73")
rounds(g1_/g2_ - 1, "0.495")
pred_ = E_ + (L3_ - E_)*Rational(480, 640)**beta_
rounds(pred_, "4.548")
rounds(Rational(4567 - 4548, 1000), "0.019")
rounds(Rational(19, 4567)*100, "0.42")
same(640 + 24 + 48 + 96, 808)
same(120 + 240 + 480 + 640, 1480)
```
:::

## 发布模型 {#release}

发布的模型是一个文件夹，别人的代码无需你的代码就能加载它。按 transformers 和 harness 读取的布局，它包含 `config.json`，即架构及其尺寸；权重，在 `model.safetensors` 中；分词器，即 `tokenizer.json` 和 `tokenizer_config.json`；以及模型卡，即 `README.md`。超过 `save_pretrained` 分片大小（在 transformers 5.27.1 中默认为 50 GB）的模型会被拆成编号的多个文件，列在 `model.safetensors.index.json` 中。

[PyTorch 的检查点](https://docs.pytorch.org/docs/stable/notes/serialization)通常把经 pickle 序列化的元数据和张量存储放在一个 ZIP 文件中。若沿用默认的 pickle 模块，PyTorch 2.16 的 `torch.load` 默认使用 `weights_only=True`，只允许反序列化时使用许可列表中的对象。设置 `weights_only=False` 可能允许执行任意代码。只应加载可信的检查点。[**safetensors** 格式](https://github.com/huggingface/safetensors#format)直接表示张量和可选的字符串元数据，无需 pickle 对象。下方用于教学的读取程序假定文件来源可信。它的前 8 个字节以小端无符号 64 位整数给出 JSON 文件头的长度。文件头把每个张量的名字映射到它的 `dtype`（`F32`、`BF16`……）、`shape` 和 `data_offsets`，即它的字节在后面的数据中从哪里开始、到哪里结束，还可以包含一个从字符串到字符串的 `__metadata__` 映射。接下来是张量的字节，小端、行主序，必须恰好覆盖全部数据，不留空隙。这个库用空格把文件头填充到 8 字节的倍数，先按 dtype（数据类型，最宽的在前）、再按名字给张量排序，并拒绝超过 100 MB 的文件头。读取方可以对文件做内存映射，只读一个张量而不读其他张量，这让分片作业中的每块 GPU 只读取自己的部分。动手计算手工写入和读取这种格式；安装了这个库（safetensors 0.8.0）时，`safetensors.torch.save` 在这里测试过的示例中写出了相同的字节，`load_file` 也能读取动手计算写出的文件。绑定的嵌入是同一个张量有两个名字，而库的 `save_file` 会拒绝共享内存的张量。Llama 布局只存储一次这个矩阵，名为 `model.embed_tokens.weight`，`"tie_word_embeddings": true` 告诉加载程序把它也用作 `lm_head.weight`。

transformers 的 `LlamaForCausalLM`（5.27.1 版，`models/llama/modeling_llama.py`）就是模块 4 的解码器：每个子层之前和最后都有 RMSNorm，RoPE，SwiGLU MLP，分组查询注意力，可选的绑定嵌入，除非特别要求，否则没有偏置。它的 `config.json` 包含 `LlamaConfig` 的字段；在第 5 版中，旋转位置编码的设置放在 `rope_parameters` 中，较旧文件顶层的 `rope_theta` 会在加载时被转换。权重采用 Llama 的名字，除 `lm_head` 外都在 `model.` 之下，每个都以 `.weight` 结尾；第 $i$ 个块的名字在核心代码中以 `blocks.i.` 开头，在 Llama 中以 `layers.i.` 开头：

| 核心代码 | `LlamaForCausalLM` |
|---|---|
| `tok_emb` | `embed_tokens` |
| `attn.wq`、`wk`、`wv`、`wo` | `self_attn.q_proj`、`k_proj`、`v_proj`、`o_proj` |
| `mlp.w1`、`w3`、`w2` | `mlp.gate_proj`、`up_proj`、`down_proj` |
| `norm1`、`norm2` | `input_layernorm`、`post_attention_layernorm` |
| `norm`；`head` | `norm`；`lm_head`（不绑定时） |

有一处差别不在名字上。核心代码把一个头的向量中的每一对 $(x_{2i},x_{2i+1})$ 旋转角度 $t\theta_i$，这是[基础模型与预训练，模块 17](../llm/module_17_ZH.html#positions) 书写 RoPE 的方式。[Hugging Face 的代码](https://github.com/huggingface/transformers/blob/v5.27.1/src/transformers/models/llama/modeling_llama.py#L108-L137)旋转的是 $(x_i,x_{i+d_h/2})$ 这样的对，两个分量分别来自头的前后两半（`rotate_half`），旋转角度相同。解决办法是在每个头内重排 $W_q$ 和 $W_k$ 的行：先放偶数行，再放奇数行。查询和键以同样的方式重排，所以每个分数 $q\cdot k$ 都不变，而 RoPE 不旋转的值保持原样。省掉这一步，什么都不会报错：模型照样加载、运行和生成，只是它的查询和键以错误的频率旋转。在动手计算中，这在八个留出窗口上让每词元多付 0.085 奈特，任何形状检查都发现不了这一损失。μP 模型（模块 4）还需要再折算一项：Llama 加载程序对输出乘数 $d_0/d$ 一无所知，但由于这个乘数缩放的是最终归一化的输出，把最终归一化的增益乘以它，就能得到同样的 logits。

分词器以 `tokenizer.json` 的形式随模型发布，这是 tokenizers 0.23.3 中 `Tokenizer.save` 写出的文件：词表、合并规则、预分词器、解码器和特殊词元都在一个文件里。transformers 5.27.1 单凭它就能加载分词器，但这样就不知道文本结束词元，所以 `tokenizer_config.json` 指明了它，这里同时把它作为文本开始词元，harness 用它来填充空上下文。其中的类名 `PreTrainedTokenizerFast` 会被第 5 版读作 `TokenizersBackend`。安装了 transformers 5.27.1 时，对动手计算的文件夹调用 `AutoModelForCausalLM.from_pretrained`，会构建一个权重绑定的 `LlamaForCausalLM`，其 logits 与核心模型的 logits 在 float32 舍入误差之内一致，贪心解码给出同样的词元，`AutoTokenizer` 给出同样的 id。核对程序无法导入 transformers，所以动手计算用 `llama_logits` 检查这些文件，这是照着 `modeling_llama.py` 写的前向传播。本系列 124M 模型的配置如下：

```python norun
# config.json for the series' 124M model (Module 9), saved in bf16: the fields the compute block's llama_config
# writes, which are LlamaConfig's in transformers 5.27.1 (src/transformers/models/llama/configuration_llama.py)
config = {
    "architectures": ["LlamaForCausalLM"], "model_type": "llama",
    "vocab_size": 50304,                 # GPT-2's 50,257 tokens, padded to a multiple of 64
    "hidden_size": 768, "intermediate_size": 2048, "num_hidden_layers": 12,
    "num_attention_heads": 12, "num_key_value_heads": 12, "head_dim": 64,
    "hidden_act": "silu",                # SwiGLU: down_proj(silu(gate_proj(x)) * up_proj(x))
    "max_position_embeddings": 1024, "rms_norm_eps": 1e-5,
    "rope_parameters": {"rope_type": "default", "rope_theta": 10000.0},   # q_proj and k_proj rows permuted
    "tie_word_embeddings": True,         # lm_head.weight is not stored
    "attention_bias": False, "mlp_bias": False,
    "bos_token_id": 50256, "eos_token_id": 50256,   # GPT-2's <|endoftext|>
    "dtype": "bfloat16",                 # what from_pretrained's default dtype="auto" loads
}
weights = {name: w.bfloat16() for name, w in weights.items()}   # before safetensors_bytes: 247,174,656 bytes of data

# the reader's side, with transformers 5.27.1
from transformers import AutoModelForCausalLM, AutoTokenizer
model = AutoModelForCausalLM.from_pretrained("release/")    # LlamaForCausalLM, 123,587,328 parameters, bf16
tokenizer = AutoTokenizer.from_pretrained("release/")
```

::: example 磁盘上的 124M 模型
本系列的 124M 模型存储 110 个张量：嵌入，12 个块各 9 个（四个注意力矩阵、三个 MLP 矩阵和两个归一化增益），以及最终归一化。它的 123,587,328 个数在 float32 下占 494,349,312 字节，即 494 MB，在 bf16 下占 247,174,656 字节，即 247 MB；动手计算写出的 float32 文件还包括填充后的 12,224 字节 JSON 文件头和 8 字节的长度字段。如果不绑定，输出层还要再加一个 50,304 × 768 的矩阵，在 float32 下为 154,533,888 字节。模块 9 的完整检查点带有 Adam 的两个矩，每个参数 12 字节，共 1.48 GB：float32 的发布版是它的三分之一，bf16 的发布版是它的六分之一。练习 11.2 写出文件头的开头部分。
```check
N124_ = 123587328
same(1 + 12*(4 + 3 + 2) + 1, 110)
same(4*N124_, 494349312)
same(2*N124_, 247174656)
same(50304*768*4, 154533888)
rounds(Rational(12*N124_, 10**9), "1.48")
same(Rational(4*N124_, 12*N124_), Rational(1, 3))
same(Rational(2*N124_, 12*N124_), Rational(1, 6))
import json
import math
parts124_ = {"self_attn.q_proj": [768, 768], "self_attn.k_proj": [768, 768], "self_attn.v_proj": [768, 768],
             "self_attn.o_proj": [768, 768], "mlp.gate_proj": [2048, 768], "mlp.up_proj": [2048, 768],
             "mlp.down_proj": [768, 2048], "input_layernorm": [768], "post_attention_layernorm": [768]}
shapes124_ = {"model.embed_tokens.weight": [50304, 768], "model.norm.weight": [768]}
shapes124_.update({f"model.layers.{i_}.{k_}.weight": v_ for i_ in range(12) for k_, v_ in parts124_.items()})
head124_, off124_ = {"__metadata__": {"format": "pt"}}, 0
for k_ in sorted(shapes124_):
    size124_ = 4*math.prod(shapes124_[k_])
    head124_[k_] = {"dtype": "F32", "shape": shapes124_[k_], "data_offsets": [off124_, off124_ + size124_]}
    off124_ += size124_
text124_ = json.dumps(head124_, separators=(",", ":"))
same(len(shapes124_), 110)
same(off124_, 494349312)
same(len(text124_) + (-len(text124_) % 8), 12224)
```
:::

**模型卡**（model card；Mitchell 等，2019）说明模型的用途以及它是如何衡量的，分为九节：模型详情（谁做的、何时做的、什么类型的模型、它的许可），预期用途（以及超出范围的用途），因素（模型性能可能随之变化的群体和条件），指标，评估数据，训练数据，定量分析，伦理考量，以及注意事项和建议。在 Hugging Face Hub 上，模型卡就是文件夹中的 `README.md`，它顶部的一个 YAML 块承载供机器读取的部分：`license`、`datasets`、`language`、`library_name`、`pipeline_tag`、`base_model` 和评估结果（huggingface_hub 中的 `ModelCardData`）。动手计算为它的模型写了一份模型卡，用的是它自己运行得出的数字。

**数据表**（datasheet；Gebru 等，2021）为数据集做同样的事，用七组问题追随数据集的生命周期：动机，组成，收集过程，预处理（包括清洗和标注），用途，分发，以及维护。对于预训练语料，关于组成的回答就是[基础模型与预训练，模块 9](../llm/module_09_ZH.html#documentation) 中的清单：每个来源及其快照、许可、过滤器和词元数。[FineWeb-Edu 的数据卡](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu)回答了收集方面的问题：一个教育质量分类器，用 Llama 3 70B Instruct 给 FineWeb 网页打的分训练而成（按数据卡是 500,000 个网页，按论文是 460,000 个，如模块 2 所述），保留在 0 到 5 分的量表上得分四舍五入后至少为 3 的网页，这去掉了 FineWeb 的 92%。本系列的语料：

| 问题 | 本系列的样本 |
|---|---|
| 动机 | 能离线运行的示例 |
| 组成 | 一个 FineWeb-Edu 分片的前 2,000 篇文档：id、URL、得分、文本 |
| 收集 | Common Crawl 网页，由 FineWeb-Edu 的分类器按取整后至少 3 分的标准保留 |
| 预处理 | 按每个 id 的哈希值划分；分词器在训练划分上训练（模块 2） |
| 用途 | 教学；太小，训练不出任何人会依赖的模型 |
| 分发 | ODC-By 1.0 和 Common Crawl 的条款；署名见 `data/DATA.md` |
| 维护 | 随本系列固定不变 |

许可（licence）说明别人可以拿这个模型做什么。FineWeb-Edu 以 Open Data Commons Attribution License（ODC-By）1.0 发布，其使用还受 Common Crawl 使用条款的约束。本系列的样本以同样的条款再分发，署名见 `data/DATA.md`。发布者应先核实自己是否有权授予拟议的权利，再将权重的许可记录在[模型卡](https://huggingface.co/docs/hub/model-cards)的 `license` 字段中用 Hub 的某个标识符（`apache-2.0`、`odc-by` 等）写明，或者写作 `other`，再给出 `license_name`，并把许可文本放在 `LICENSE` 文件中。模型是否构成其训练数据的衍生作品，是一个法律问题，尚无定论，而且各国不同（[基础模型与预训练，模块 9](../llm/module_09_ZH.html#documentation)）。发布时总能做到的，是在模型卡和数据表中写明训练所用的每个数据集及其许可。动手计算的模型卡写的是 Apache 2.0，作为示例。

::: compute 给模块 4 的运行打分、做检查并发布
核心代码的数据、模型和训练代码，带有模块 4 的日志行（训练损失保留 2 位小数）；模块 4 的运行没有用 μP，所以那些新增部分没有收入，`generate` 和多进程用的辅助函数也没有收入。四处新增标有“Module 11”：一个像 lm-evaluation-harness 那样分词和打分的多项选择打分器，一项 13 元组数据污染检查，一个 safetensors 的写入程序和读取程序，以及一个导出到 Hugging Face 的 Llama 布局的功能，并附有照着 transformers 的 `modeling_llama.py` 写的前向传播来检查它。运行是模块 4 的那次，随机种子也相同：宽度 32 的模型，640 步，每步 16 × 64 个词元，WSD，峰值 $2^{-8}$，裁剪阈值为 1，z-loss 为 $10^{-4}$。在 120、240 和 480 步的运行开始衰减的那几步，把一个检查点载入一个新模型，让它像那样的运行一样衰减，再用穿过这三次运行的定律预测完整的运行。测试取自留出文档：每道题是一个 10 到 40 个词的句子，在一半的词之后截断，以截断处之前的 40 个词元为上下文，句子的其余部分为正确结尾，另外三个来自其他文档的句子的结尾为错误结尾。还埋入了一道由训练文档制成的题目，供数据污染检查去发现。640 步的模型用四种规则打分，每次运行都用最好的规则打分，并给出 95% Wilson 区间。然后导出模型，把它读回一个新模型，并打印它的模型卡。输出中的“clean”仅表示上下文与正确结尾拼接后没有匹配的 13 元组，干扰项未参与这项检查。程序用同一批 254 道题选出得分最高的规则并报告结果，且每篇文档最多提供三道题。这里的 Wilson 区间只演示按题计算的方法。要验证结论，应在独立的开发集上选择规则，并考虑同一文档内各题的相关性，例如按文档重抽样。
```python
import atexit
import contextlib
import gzip
import io
import json
import math
import os
import random
import re
import shutil
import sys
import tempfile
import time
import zlib
from dataclasses import dataclass, replace

import numpy as np
import torch
import torch.distributed as dist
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
        if logging and print_log:   # Module 4: the training loss to 2 decimals, which reproduces on other CPUs
            print(f"step {stats['step']:4d}  loss {stats['loss']:.2f}  grad norm {stats['grad_norm']:.2f}  "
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




# --------------------------------------------------------------------- Module 11: multiple-choice scoring

SENTENCE = re.compile(r"[A-Z][^.!?\n]*[.!?](?=\s|$)")   # from a capital letter to . ! or ?, within one line


def candidates(docs, tok, context=40, longest=24):
    """Cloze candidates from documents: every sentence of 10 to 40 words, cut after half its words. The
    context is the 40 tokens before the cut, as text, and the ending the rest of the sentence, from the space
    before its next word. Endings longer than 24 tokens are skipped, and so are cuts with fewer than 40
    tokens before them or whose 40 tokens do not survive decoding and encoding again."""
    out = []
    for d, doc in enumerate(docs):
        text = doc["text"]
        for m in SENTENCE.finditer(text):
            words = list(re.finditer(r"\S+", m.group()))
            if not 10 <= len(words) <= 40:
                continue
            cut = m.start() + words[len(words) // 2 - 1].end()
            ending = text[cut:m.end()]
            if ending[0] != " " or ending[1].isspace() or len(tok.encode(ending).ids) > longest:
                continue
            ids = tok.encode(text[max(0, cut - 600):cut]).ids[-context:]   # 600 characters hold 40 tokens and more
            before = tok.decode(ids)   # the context as text, which must encode back to the same 40 tokens
            if len(ids) == context and tok.encode(before).ids == ids:
                out.append({"doc": d, "before": before, "ending": ending})
    return out


def encode_pair(tok, context, continuation):
    """lm-evaluation-harness's split of a pair into tokens (_encode_pair): encode the whole text, and take
    the continuation's tokens as those after the context's own encoding. (The harness first moves a context's
    trailing spaces to the continuation; these contexts end in a word.)"""
    context_ids = tok.encode(context).ids
    return context_ids, tok.encode(context + continuation).ids[len(context_ids):]


def make_item(cand, pool, rng, tok):
    """One item: a candidate's context, its own ending, and three endings of other documents' sentences, with
    the right one at a random position. Every ending is tokenized after the item's context."""
    wrong = []
    while len(wrong) < 3:
        other = rng.choice(pool)
        if other["doc"] != cand["doc"] and other["ending"] not in wrong + [cand["ending"]]:
            wrong.append(other["ending"])
    gold = rng.randrange(4)
    endings = wrong[:gold] + [cand["ending"]] + wrong[gold:]
    pairs = [encode_pair(tok, cand["before"], e) for e in endings]
    return {"text": cand["before"], "context": pairs[0][0], "endings": endings, "ending_ids": [e for _, e in pairs],
            "gold": gold}


@torch.no_grad()
def continuation_logprobs(model, rows, batch_size=64):
    """The summed log-probability of each row's continuation given its context: rows of (context ids,
    continuation ids), right-padded into batches, since padding after a row's last token changes nothing
    before it in a causal model."""
    was_training = model.training
    model.eval()
    out = []
    for first in range(0, len(rows), batch_size):
        chunk = rows[first:first + batch_size]
        x = torch.zeros(len(chunk), max(len(c) + len(e) for c, e in chunk) - 1, dtype=torch.long)
        for r, (c, e) in enumerate(chunk):
            x[r, :len(c) + len(e) - 1] = torch.tensor((c + e)[:-1])
        logp = torch.log_softmax(model(x).float(), dim=-1)
        for r, (c, e) in enumerate(chunk):
            out.append(logp[r, torch.arange(len(c) - 1, len(c) + len(e) - 1), torch.tensor(e)].sum().item())
    model.train(was_training)
    return np.array(out)


def scores(model, items, eot):
    """Each item's four endings scored under four rules: the summed log-probability (the harness's acc), the
    same divided by the ending's tokens, divided by its characters without the leading space (the harness's
    acc_norm), and minus its log-probability after end-of-text alone (acc_mutual_info, whose empty context
    the harness fills with a prefix token, here end-of-text). Returns the scores and the right endings."""
    rows = [(it["context"], e) for it in items for e in it["ending_ids"]]
    total = continuation_logprobs(model, rows).reshape(-1, 4)
    alone = continuation_logprobs(model, [([eot], e) for _, e in rows]).reshape(-1, 4)
    tokens = np.array([[len(e) for e in it["ending_ids"]] for it in items])
    chars = np.array([[len(e) - 1 for e in it["endings"]] for it in items])
    rules = {"sum (acc)": total, "per token": total / tokens, "per character (acc_norm)": total / chars,
             "pmi (acc_mutual_info)": total - alone}
    return rules, np.array([it["gold"] for it in items])


def wilson(k, n, z=1.96):
    """A 95% interval for a proportion k/n (Foundation Models, Module 13)."""
    centre = (k / n + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(k / n * (1 - k / n) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return centre - half, centre + half


# ------------------------------------------------------------------------- Module 11: contamination check

def grams(text, n=13):
    """GPT-3's n-grams for decontamination: lowercase words split on whitespace, punctuation removed."""
    words = re.sub(r"[^\w\s]", "", text.lower()).split()
    return words, [" ".join(words[i:i + n]) for i in range(len(words) - n + 1)]


def contamination(queries, docs, n=13):
    """For each query, the share of its words inside an n-gram that also occurs in the documents; and how
    many distinct n-grams the queries have and how many the documents gave. Like the harness's
    decontaminate.py, it collects the queries' n-grams and scans the documents for them, so the corpus's
    own n-grams are never held in memory."""
    wanted = set().union(*(grams(q, n)[1] for q in queries))
    found, scanned = set(), 0
    for doc in docs:
        doc_grams = grams(doc["text"], n)[1]
        scanned += len(doc_grams)
        found.update(wanted.intersection(doc_grams))
    shares = []
    for q in queries:
        words, qg = grams(q, n)
        covered = np.zeros(len(words), dtype=bool)
        for i, g in enumerate(qg):
            if g in found:
                covered[i:i + n] = True
        shares.append(covered.mean() if len(words) else 0.0)
    return np.array(shares), len(wanted), scanned


# ----------------------------------------------------------------------------------- Module 11: release

DTYPES = {torch.int64: "I64", torch.float32: "F32", torch.bfloat16: "BF16", torch.float16: "F16"}   # the library's order


def safetensors_bytes(tensors, metadata=None):
    """The safetensors format: 8 bytes holding the header's length as a little-endian unsigned 64-bit
    integer, the header (JSON: each tensor's dtype, shape and [begin, end) offsets in the data, padded with
    spaces to a multiple of 8 bytes, as the library pads it), then the tensors' bytes, row-major and
    little-endian, one after another with no gaps. As the library does, tensors go by dtype, the widest
    first, which keeps every tensor aligned to its own size, and then by name."""
    assert sys.byteorder == "little"
    header, chunks, offset = {}, [], 0
    if metadata:
        header["__metadata__"] = metadata
    for name in sorted(tensors, key=lambda k: (list(DTYPES).index(tensors[k].dtype), k)):
        t = tensors[name].detach().contiguous().cpu()
        raw = t.reshape(-1).view(torch.uint8).numpy().tobytes()
        header[name] = {"dtype": DTYPES[t.dtype], "shape": list(t.shape), "data_offsets": [offset, offset + len(raw)]}
        chunks.append(raw)
        offset += len(raw)
    text = json.dumps(header, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 8)
    return len(text).to_bytes(8, "little") + text + b"".join(chunks)


def read_safetensors(blob):
    """Tensors from safetensors bytes, checking what the format promises: a JSON header starting with "{",
    offsets that tile the data exactly, and sizes that match each dtype and shape."""
    n = int.from_bytes(blob[:8], "little")
    header = json.loads(blob[8:8 + n])
    assert blob[8:9] == b"{" and n <= 100_000_000
    metadata = header.pop("__metadata__", None)
    data, out, end = memoryview(blob)[8 + n:], {}, 0
    dtypes = {v: k for k, v in DTYPES.items()}
    for name, info in sorted(header.items(), key=lambda kv: kv[1]["data_offsets"]):
        begin, stop = info["data_offsets"]
        dtype = dtypes[info["dtype"]]
        assert begin == end and stop - begin == math.prod(info["shape"]) * dtype.itemsize
        out[name] = torch.frombuffer(bytearray(data[begin:stop]), dtype=dtype).reshape(info["shape"])
        end = stop
    assert end == len(data), "the data must be covered exactly, with no holes"
    return out, metadata


def permute_halves(w, heads):
    """Reorder each head's rows from the core's RoPE pairs (2i, 2i+1) to the pairs (i, i + head width/2)
    that Hugging Face's rotate_half turns. Queries and keys are permuted alike, so q.k is unchanged."""
    return w.view(heads, -1, 2, w.size(1)).transpose(1, 2).reshape(w.shape)


def unpermute_halves(w, heads):
    return w.view(heads, 2, -1, w.size(1)).transpose(1, 2).reshape(w.shape)


def llama_names(cfg):
    """The core's parameter names and the names transformers' LlamaForCausalLM uses (modeling_llama.py,
    transformers 5.27.1). With tied embeddings the output layer is not stored: tie_word_embeddings rebuilds it."""
    names = {"tok_emb.weight": "model.embed_tokens.weight", "norm.weight": "model.norm.weight"}
    for i in range(cfg.layers):
        b, m = f"blocks.{i}.", f"model.layers.{i}."
        names.update({b + "attn.wq.weight": m + "self_attn.q_proj.weight", b + "attn.wk.weight": m + "self_attn.k_proj.weight",
                      b + "attn.wv.weight": m + "self_attn.v_proj.weight", b + "attn.wo.weight": m + "self_attn.o_proj.weight",
                      b + "mlp.w1.weight": m + "mlp.gate_proj.weight", b + "mlp.w3.weight": m + "mlp.up_proj.weight",
                      b + "mlp.w2.weight": m + "mlp.down_proj.weight",
                      b + "norm1.weight": m + "input_layernorm.weight", b + "norm2.weight": m + "post_attention_layernorm.weight"})
    if not cfg.tied:
        names["head.weight"] = "lm_head.weight"
    return names


def llama_config(model, eot):
    """config.json for a Llama-style loader: the fields of transformers 5.27.1's LlamaConfig."""
    cfg = model.cfg
    assert (cfg.norm, cfg.pos, cfg.mlp, cfg.bias) == ("rmsnorm-pre", "rope", "swiglu", False), "not a Llama block"
    return {"architectures": ["LlamaForCausalLM"], "model_type": "llama",
            "vocab_size": cfg.vocab, "hidden_size": cfg.width, "intermediate_size": model.blocks[0].mlp.w1.out_features,
            "num_hidden_layers": cfg.layers, "num_attention_heads": cfg.heads, "num_key_value_heads": cfg.kv_heads,
            "head_dim": cfg.width // cfg.heads, "hidden_act": "silu", "max_position_embeddings": cfg.context,
            "rms_norm_eps": 1e-5, "rope_parameters": {"rope_type": "default", "rope_theta": cfg.rope_base},
            "tie_word_embeddings": cfg.tied, "attention_bias": False, "mlp_bias": False,
            "bos_token_id": eot, "eos_token_id": eot, "dtype": "float32"}


def export(model, tok, folder, card):
    """Write the model as Hugging Face expects a Llama-style model: config.json, model.safetensors (with the
    metadata transformers writes), tokenizer.json and tokenizer_config.json, and the model card as README.md."""
    eot = tok.token_to_id(EOT)
    state = model.state_dict()
    weights = {hf: state[core] for core, hf in llama_names(model.cfg).items()}
    for core, heads in (("attn.wq.weight", model.cfg.heads), ("attn.wk.weight", model.cfg.kv_heads)):
        for i in range(model.cfg.layers):
            hf = llama_names(model.cfg)[f"blocks.{i}.{core}"]
            weights[hf] = permute_halves(weights[hf], heads)
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, "model.safetensors"), "wb") as f:
        f.write(safetensors_bytes(weights, {"format": "pt"}))
    with open(os.path.join(folder, "config.json"), "w") as f:
        json.dump(llama_config(model, eot), f, indent=2)
    tok.save(os.path.join(folder, "tokenizer.json"))
    with open(os.path.join(folder, "tokenizer_config.json"), "w") as f:
        json.dump({"tokenizer_class": "PreTrainedTokenizerFast", "bos_token": EOT, "eos_token": EOT,
                   "model_max_length": model.cfg.context, "clean_up_tokenization_spaces": False}, f, indent=2)
    with open(os.path.join(folder, "README.md"), "w") as f:
        f.write(card)


def load_exported(folder):
    """A fresh core model from the exported files alone: the configuration from config.json, the weights
    from model.safetensors with the query and key rows put back in the core's order."""
    with open(os.path.join(folder, "config.json")) as f:
        c = json.load(f)
    cfg = GPTConfig(vocab=c["vocab_size"], context=c["max_position_embeddings"], width=c["hidden_size"],
                    layers=c["num_hidden_layers"], heads=c["num_attention_heads"], kv_heads=c["num_key_value_heads"],
                    hidden=c["intermediate_size"], rope_base=c["rope_parameters"]["rope_theta"], tied=c["tie_word_embeddings"])
    with open(os.path.join(folder, "model.safetensors"), "rb") as f:
        weights, _ = read_safetensors(f.read())
    torch.manual_seed(1)   # other initial weights: loading must replace every one of them
    model = GPT(cfg)
    state = {core: weights[hf] for core, hf in llama_names(cfg).items()}
    for i in range(cfg.layers):
        state[f"blocks.{i}.attn.wq.weight"] = unpermute_halves(state[f"blocks.{i}.attn.wq.weight"], cfg.heads)
        state[f"blocks.{i}.attn.wk.weight"] = unpermute_halves(state[f"blocks.{i}.attn.wk.weight"], cfg.kv_heads)
    if cfg.tied:
        state["head.weight"] = state["tok_emb.weight"]
    model.load_state_dict(state)
    return model, c


@torch.no_grad()
def llama_logits(w, c, idx):
    """Logits from the exported weights, computed the way transformers' modeling_llama.py does: RMSNorm in
    float32, RoPE as cos and sin of cat(freqs, freqs) applied with rotate_half, attention as an explicit
    softmax, the SwiGLU as down_proj(silu(gate_proj(x)) * up_proj(x))."""
    hd, B, T = c["head_dim"], idx.size(0), idx.size(1)
    inv_freq = 1.0 / (c["rope_parameters"]["rope_theta"] ** (torch.arange(0, hd, 2, dtype=torch.float) / hd))
    freqs = torch.arange(T, dtype=torch.float)[:, None] * inv_freq
    cos, sin = torch.cat((freqs, freqs), dim=-1).cos(), torch.cat((freqs, freqs), dim=-1).sin()
    rms = lambda x, g: g * (x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + c["rms_norm_eps"]))
    rotate_half = lambda x: torch.cat((-x[..., hd // 2:], x[..., :hd // 2]), dim=-1)
    mask = torch.full((T, T), float("-inf")).triu(1)
    x = w["model.embed_tokens.weight"][idx]
    for i in range(c["num_hidden_layers"]):
        p = f"model.layers.{i}."
        h = rms(x, w[p + "input_layernorm.weight"])
        q, k, v = ((h @ w[p + f"self_attn.{n}_proj.weight"].T).view(B, T, -1, hd).transpose(1, 2) for n in "qkv")
        q, k = q * cos + rotate_half(q) * sin, k * cos + rotate_half(k) * sin
        k = k.repeat_interleave(q.size(1) // k.size(1), dim=1)   # grouped-query attention: repeat_kv
        v = v.repeat_interleave(q.size(1) // v.size(1), dim=1)
        a = torch.softmax(q @ k.transpose(-1, -2) * hd ** -0.5 + mask, dim=-1)
        x = x + (a @ v).transpose(1, 2).reshape(B, T, -1) @ w[p + "self_attn.o_proj.weight"].T
        h = rms(x, w[p + "post_attention_layernorm.weight"])
        x = x + (F.silu(h @ w[p + "mlp.gate_proj.weight"].T) * (h @ w[p + "mlp.up_proj.weight"].T)) @ w[p + "mlp.down_proj.weight"].T
    head = w["model.embed_tokens.weight"] if c["tie_word_embeddings"] else w["lm_head.weight"]
    return rms(x, w["model.norm.weight"]) @ head.T


# ------------------------------------------------------------------------------- this lesson's runs

data = prepare_data(vocab_size=1024)   # Module 4's small vocabulary, so that the blocks hold most of the weights
train_docs, val_docs = split_documents(read_documents())
tok, eot, V, T = data.tokenizer, data.tokenizer.token_to_id(EOT), 1024, 64

# 1. Module 4's run (width 32, 640 steps of 16 x 64 tokens, WSD), with decays branched off its stable phase at
#    the points where runs of 120, 240 and 480 steps would start theirs: four runs for 1.26 runs' steps
cfg = GPTConfig(vocab=V, context=T, width=32, layers=2, heads=2, kv_heads=2)
tc = TrainConfig(steps=640, batch_size=16, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4)
torch.manual_seed(0)
model = GPT(cfg)
opt, loader = make_optimizer(model, tc), Loader(data.train, 16, T, seed=1)
runs, step = {}, 0
for steps in (120, 240, 480):
    start = steps - round(tc.decay_frac * steps)   # where a run of this length starts its decay
    train(model, opt, loader, tc, start=step, stop=start)
    step = start
    saved = io.BytesIO()
    save_checkpoint(saved, model, opt, loader, step)
    saved.seek(0)
    torch.manual_seed(1)   # other initial weights and another loader seed: the checkpoint must replace them
    short = GPT(cfg)
    short_opt, short_loader = make_optimizer(short, tc), Loader(data.train, 16, T, seed=2)
    load_checkpoint(saved, short, short_opt, short_loader)
    train(short, short_opt, short_loader, replace(tc, steps=steps), start=step)   # the decay of a shorter run
    runs[steps] = short
train(model, opt, loader, tc, start=step)
runs[640] = model
held = {steps: evaluate(m, data.val, data.token_bytes, T, max_windows=128) for steps, m in runs.items()}
print(f"width 32, {model.num_params():,} parameters; held-out loss after each run's decay (128 windows of {T} tokens)")
for steps, r in held.items():
    print(f"  {steps:3d} steps, {steps * 16 * T:7,} tokens: {r['loss']:.3f} nats/token, {r['bpb']:.3f} bits/byte")

# 2. The scaling-law check: fit L(D) = E + B / D^beta through the three short runs, whose lengths double,
#    and predict the full run
L1, L2, L3 = (held[steps]["loss"] for steps in (120, 240, 480))
beta = math.log2((L1 - L2) / (L2 - L3))   # each doubling of the tokens divides the gain by 2^beta
E = L3 - (L2 - L3) / (2**beta - 1)        # the floor: what the remaining doublings add up to
predicted = E + (L3 - E) * (480 / 640) ** beta
print(f"fit to 120, 240, 480 steps: beta {beta:.2f}, E {E:.2f} nats/token; predicted for 640 steps {predicted:.2f}, "
      f"measured {held[640]['loss']:.3f}")   # 2 decimals: the fit magnifies the losses' last digits

# 3. A multiple-choice test from held-out documents: which ending finishes the sentence? Plus one item made
#    from a training document, to be caught by the contamination check
rng = random.Random(0)
pool = candidates(val_docs, tok)
by_doc = {}
for cand in pool:
    by_doc.setdefault(cand["doc"], []).append(cand)
items = [make_item(cand, pool, rng, tok) for d in sorted(by_doc)
         for cand in rng.sample(by_doc[d], min(3, len(by_doc[d])))]   # up to 3 items per document
planted = make_item(dict(candidates(train_docs[:1], tok)[0], doc=-1), pool, rng, tok)
print(f"{len(items)} items from {len(by_doc)} of the {len(val_docs)} held-out documents ({len(pool)} candidate sentences), "
      f"4 endings each; context {len(items[0]['context'])} tokens")
it = items[0]
print(f"  item 1, after ...{it['text'][-40:]!r}:")
for i, e in enumerate(it["endings"]):
    print(f"    {'*' if i == it['gold'] else ' '} {e!r}")

# 4. Decontamination: 13-gram overlap of every item (context and right ending) with the training split
queries = [x["text"] + x["endings"][x["gold"]] for x in items + [planted]]
share, distinct, scanned = contamination(queries, train_docs)
flagged = np.flatnonzero(share > 0)
print(f"13-gram check: {distinct:,} distinct 13-grams in the {len(queries)} items, looked up among the {scanned:,} "
      f"of the {len(train_docs):,} training documents; items flagged: {len(flagged)}")
for i in flagged:
    print(f"  item {i + 1}{' (the planted one)' if i == len(items) else ''}: {share[i]:.0%} of its words in a shared 13-gram")
clean = [x for i, x in enumerate(items) if share[i] == 0]

# 5. Scoring: the full run under four rules, with Wilson intervals; then every run under the best rule
rules, gold = scores(model, clean, eot)
right = {rule: s.argmax(1) == gold for rule, s in rules.items()}
n = len(clean)
print(f"640-step model on the {n} clean items, chance 0.250:")
print("  rule                        accuracy   95% interval   harness stderr")
for rule, r in right.items():
    low, high = wilson(r.sum(), n)
    stderr = r.std(ddof=1) / math.sqrt(n)   # what lm-evaluation-harness reports for a mean: sample std / sqrt(n)
    print(f"  {rule:26s}  {r.mean():8.3f}   {low:.3f}-{high:.3f}   {stderr:.4f}")
lengths = np.array([[len(e) for e in x["ending_ids"]] for x in clean])
shortest = lengths == lengths.min(1, keepdims=True)
print(f"  endings of the fewest tokens: chosen by the sum in {shortest[np.arange(n), rules['sum (acc)'].argmax(1)].sum()} "
      f"items, the right ending in {shortest[np.arange(n), gold].sum()}")
best = max(right, key=lambda rule: right[rule].mean())
print(f"each run's final model: accuracy by {best}, and the right ending's mean log-probability per character")
for steps, m in runs.items():
    rs, _ = scores(m, clean, eot)
    r = rs[best].argmax(1) == gold
    low, high = wilson(r.sum(), n)
    per_char = rs["per character (acc_norm)"][np.arange(n), gold].mean()
    print(f"  {steps:3d} steps: {held[steps]['bpb']:.3f} bits/byte, accuracy {r.mean():.3f} ({low:.3f}-{high:.3f}), "
          f"log-probability {per_char:.3f} nats/character")

# 6. Release: export in Hugging Face's Llama layout, read it back into a fresh model, and compare
folder = tempfile.mkdtemp(prefix="release-")
atexit.register(shutil.rmtree, folder, ignore_errors=True)
acc, (low, high) = right[best].mean(), wilson(right[best].sum(), n)
card = f"""---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# Pretraining in Practice, Module 11: a width-32 rehearsal model

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), {cfg.layers} layers, width {cfg.width}, {cfg.heads} heads,
vocabulary {V}, context {T}: {model.num_params():,} parameters. Trained on CPU with the series' project code. Licence: Apache 2.0.
## Intended use
Teaching: a model to test an evaluation and release pipeline end to end. Not for generating text anyone relies on.
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way cloze test with a 95% Wilson interval.
## Evaluation data
{n} items from {len(by_doc)} held-out FineWeb-Edu documents (split by a hash of the document id), after removing
the items that share a 13-gram with the training split ({len(flagged)}).
## Training data
{len(train_docs):,} documents of a 2,000-document FineWeb-Edu sample ({len(data.train):,} tokens); {640 * 16 * T:,} tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use. See the corpus datasheet.
## Quantitative analyses
Held-out: {held[640]['bpb']:.3f} bits/byte on 128 windows of {T} tokens. Cloze test, {best}: {acc:.3f} ({low:.3f}-{high:.3f}); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model is too small to produce reliable text.
## Caveats and recommendations
Scores at this scale are near chance on standard benchmarks; use held-out loss and cloze-style items.
"""
export(model, tok, folder, card)
sizes = {name: os.path.getsize(os.path.join(folder, name)) for name in sorted(os.listdir(folder))}
print("exported: " + ", ".join(f"{name} {size:,} bytes" for name, size in sizes.items()))
with open(os.path.join(folder, "model.safetensors"), "rb") as f:
    blob = f.read()
weights, metadata = read_safetensors(blob)
print(f"  model.safetensors: header {int.from_bytes(blob[:8], 'little'):,} bytes, {len(weights)} tensors, "
      f"{sum(t.numel() for t in weights.values()):,} numbers, metadata {metadata}")
print("  " + blob[8:8 + 160].decode() + " ...")
fresh, hf_cfg = load_exported(folder)
probe = torch.from_numpy(data.val[:8 * T].astype(np.int64).reshape(8, T))
model.eval()
fresh.eval()
with torch.no_grad():
    ours, theirs = model(probe), fresh(probe)
print("fresh model from the files: logits identical to the trained model's:", torch.equal(ours, theirs))
print("logits computed as transformers' Llama computes them, from the files: within 1e-5:",
      (llama_logits(weights, hf_cfg, probe) - ours).abs().max().item() < 1e-5)
unpermuted = dict(weights)   # the same files with the query and key rows left as the core holds them
for i in range(cfg.layers):
    for name, heads in (("q_proj", cfg.heads), ("k_proj", cfg.kv_heads)):
        key = f"model.layers.{i}.self_attn.{name}.weight"
        unpermuted[key] = unpermute_halves(weights[key], heads)
for label, w in (("as exported", weights), ("with q and k left in the core's order", unpermuted)):
    logits = llama_logits(w, hf_cfg, probe)
    loss = F.cross_entropy(logits[:, :-1].flatten(0, 1), probe[:, 1:].flatten()).item()
    print(f"  Llama-style loss on 8 held-out windows, {label}: {loss:.3f} nats/token")
from tokenizers import Tokenizer
reread = Tokenizer.from_file(os.path.join(folder, "tokenizer.json"))
print("tokenizer.json read back: same ids on every held-out document:",
      all(reread.encode(d["text"]).ids == tok.encode(d["text"]).ids for d in val_docs))
print(card)
```
```output
width 32, 59,552 parameters; held-out loss after each run's decay (128 windows of 64 tokens)
  120 steps, 122,880 tokens: 5.886 nats/token, 3.337 bits/byte
  240 steps, 245,760 tokens: 5.173 nats/token, 2.934 bits/byte
  480 steps, 491,520 tokens: 4.696 nats/token, 2.663 bits/byte
  640 steps, 655,360 tokens: 4.567 nats/token, 2.590 bits/byte
fit to 120, 240, 480 steps: beta 0.58, E 3.73 nats/token; predicted for 640 steps 4.55, measured 4.567
254 items from 91 of the 97 held-out documents (1081 candidate sentences), 4 endings each; context 40 tokens
  item 1, after ...'lled cocoa plum. It is made into a sweet':
      ' claim for the paramount empire of his own nation.'
      ' miracle when it was built in the 1960s.'
      ' in the case of information leakage when there are smudges or worn keys?'
    * ' conserve which is largely exported from Cuba.'
13-gram check: 3,310 distinct 13-grams in the 255 items, looked up among the 1,512,713 of the 1,903 training documents; items flagged: 1
  item 255 (the planted one): 95% of its words in a shared 13-gram
640-step model on the 254 clean items, chance 0.250:
  rule                        accuracy   95% interval   harness stderr
  sum (acc)                      0.224   0.177-0.280   0.0262
  per token                      0.291   0.239-0.350   0.0286
  per character (acc_norm)       0.311   0.257-0.370   0.0291
  pmi (acc_mutual_info)          0.406   0.347-0.467   0.0309
  endings of the fewest tokens: chosen by the sum in 215 items, the right ending in 60
each run's final model: accuracy by pmi (acc_mutual_info), and the right ending's mean log-probability per character
  120 steps: 3.337 bits/byte, accuracy 0.311 (0.257-0.370), log-probability -2.238 nats/character
  240 steps: 2.934 bits/byte, accuracy 0.331 (0.276-0.391), log-probability -1.977 nats/character
  480 steps: 2.663 bits/byte, accuracy 0.346 (0.291-0.407), log-probability -1.789 nats/character
  640 steps: 2.590 bits/byte, accuracy 0.406 (0.347-0.467), log-probability -1.739 nats/character
exported: README.md 1,537 bytes, config.json 553 bytes, model.safetensors 240,272 bytes, tokenizer.json 53,365 bytes, tokenizer_config.json 181 bytes
  model.safetensors: header 2,056 bytes, 20 tensors, 59,552 numbers, metadata {'format': 'pt'}
  {"__metadata__":{"format":"pt"},"model.embed_tokens.weight":{"dtype":"F32","shape":[1024,32],"data_offsets":[0,131072]},"model.layers.0.input_layernorm.weight": ...
fresh model from the files: logits identical to the trained model's: True
logits computed as transformers' Llama computes them, from the files: within 1e-5: True
  Llama-style loss on 8 held-out windows, as exported: 4.822 nats/token
  Llama-style loss on 8 held-out windows, with q and k left in the core's order: 4.907 nats/token
tokenizer.json read back: same ids on every held-out document: True
---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# Pretraining in Practice, Module 11: a width-32 rehearsal model

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), 2 layers, width 32, 2 heads,
vocabulary 1024, context 64: 59,552 parameters. Trained on CPU with the series' project code. Licence: Apache 2.0.
## Intended use
Teaching: a model to test an evaluation and release pipeline end to end. Not for generating text anyone relies on.
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way cloze test with a 95% Wilson interval.
## Evaluation data
254 items from 91 held-out FineWeb-Edu documents (split by a hash of the document id), after removing
the items that share a 13-gram with the training split (1).
## Training data
1,903 documents of a 2,000-document FineWeb-Edu sample (3,818,871 tokens); 655,360 tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use. See the corpus datasheet.
## Quantitative analyses
Held-out: 2.590 bits/byte on 128 windows of 64 tokens. Cloze test, pmi (acc_mutual_info): 0.406 (0.347-0.467); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model is too small to produce reliable text.
## Caveats and recommendations
Scores at this scale are near chance on standard benchmarks; use held-out loss and cloze-style items.
```
:::

这次运行与模块 4 的运行分毫不差，每词元 4.567 奈特，每字节 2.590 比特，三个分支花了 168 步，约为它的四分之一。词元每翻一倍换来的收益都比上一次少，先是 0.713 奈特，然后是 0.477，用三次短程训练打印出的损失拟合，预测完整训练的损失为 4.548，比实测好 0.019。这看起来像是通过了检查，但其中部分是运气。换用另外四个随机种子（用于权重和 batch）重跑，同样的拟合给出的预测从偏高 0.003 到偏低 0.068 不等，而五个种子的最终损失分布在 0.083 的范围内，从 4.567 到 4.650。三个点恰好确定这条曲线，不留残差来警示拟合不当；而在某些种子中，120 步的运行仍处在早期的陡降阶段，那里的收益几乎不缩小，拟合出的下限便急剧下坠。在这个规模下，这项检查能发现零点几奈特的故障，却发现不了零点零几的不足。真正的检查要拟合比参数个数更多的运行，在定律成立的范围之内，并且要知道不同种子之间的离散程度。

数据污染检查标出了一道题，就是埋入的那道，它有 95% 的词落在与训练划分共有的 13 元组中；没有一道留出题目与训练划分共有 13 元组。按文档划分（模块 2）能把两者分开，但分不开多篇文档都载有的文本，这正是无论如何都要运行这项检查的原因。换用其他种子生成题目时，五个样本中有两个抽到了一个被它标出的留出句子：一部获得授权的医学百科全书的免责声明，“Any duplication or distribution of the information contained herein is strictly prohibited”，另有两个来自其他医院网站的训练网页也载有这句话。GPT-3 的团队在与十篇以上训练文档匹配的 13 元组中发现了法律套话，并忽略了它们；这里匹配的文本只见于两篇训练文档，因此不符合这一豁免条件。各打分规则的表现也有差别。按总和选择时，22.4% 的情况下选中正确结尾，并不比随机猜测好：在 254 道题中，它有 215 道选了词元最少的结尾，而正确结尾是词元最少的只有 60 道。除以词元数或字符数把准确率提高到 29.1% 和 31.1%，PMI 则提高到 40.6%；后两者的区间都高于随机水平。PMI 在这里胜出的一个可能原因是，错误结尾都是真实的句子结尾，各自单独看都很可能出现；减去结尾在没有上下文时的对数概率，剩下的就是上下文所增加的部分。在换用其他种子生成题目的五次重跑中（其中四次连运行的种子也换了），PMI 始终最好，它的区间每次都高于随机水平，而按总和选择时，每次都在 200 道以上的题目中选了最短的结尾。其他三种规则保持在 21.7% 到 32.8% 之间，排序随种子而变，按字符的区间也并不总是高于随机水平：这些试验中，PMI 的排名最稳定。

在四次运行中，按 PMI 的准确率从 31.1% 升到 40.6%，但相邻运行的区间相互重叠：从 240 步到 480 步，它只多答对了四道题，即 1.6 个百分点；而在五次重跑中，每一次它都在 480 到 640 步之间下降了 0.8 到 4.4 个百分点。正确结尾按每字符计的平均对数概率则稳步变化，从 −2.238 到 −1.977、−1.789 和 −1.739 奈特，并且在每次重跑中都逐次改进。在本例中，似然更稳定地反映了训练进展。不能只看两个区间是否重叠就判断配对比较是否显著。

**跨平台复现。** 上面是参考运行的结果。在 macOS 上复跑时，第 120 步和第 640 步按 PMI 分别答对 78 和 102 道（0.307 和 0.402），各少一道。其他两个检查点的答对题数和打印出的损失均与参考结果一致。复跑中 1,016 个选项的分词边界全部吻合，四个检查点都没有并列最高分，但第 120 步最接近的两个最高分只差约 $3.1\times10^{-5}$ 奈特。固定种子也不能保证[不同平台的 PyTorch 运算逐位一致](https://docs.pytorch.org/docs/2.16/notes/randomness.html)。排查时先比较词元 id，再逐题比较得分和前两名的分差。仅凭汇总结果无法确定哪道题的选择发生了变化。

导出的 safetensors 共 240,272 字节：8 字节的长度，2,056 字节的文件头，以及 59,552 个各占 4 字节的数。仅凭这些文件构建的模型给出的 logits 与训练好的模型逐位相同，照着 transformers 代码写的前向传播与之相差不到 $10^{-5}$。如果查询和键的行保持核心代码中的顺序，同样的前向传播在八个留出窗口上得到每词元 4.907 奈特，而不是 4.822：更差了，但没有坏到不做比较就能察觉的程度。输出末尾的模型卡，就是作为 `README.md` 放到 Hub 上的内容。

::: example 解读运行的得分
在 254 道题上，四个准确率分别对应答对 57、74、79 和 103 道：0.224、0.291、0.311 和 0.406。PMI 的 Wilson 区间从 0.347 到 0.467，按字符的区间从 0.257 起：两者都高于 0.25，而按词元的区间从 0.239 起。harness 给出的 PMI 标准误为 $\sqrt{0.406\times0.594/253}\approx0.0309$，与打印的一致。按总和选择时，85% 的题目选了最短的结尾，而正确结尾是最短结尾的只占 24%。255 道题给出 3,310 个不同的 13 元组，平均每题约 13 个。含 $w$ 个词的题目有 $\max(0,w-12)$ 个 13 元组起点。计入重复项后共有 3,334 个起点。这里 255 道题每题都至少有 13 个词，因此共有 $3{,}334+12\times255=6{,}394$ 个词，平均每题约 25 个。safetensors 文件为 $8+2{,}056+4\times59{,}552=240{,}272$ 字节。
```check
n11_ = 254
same([round(Rational(k_, n11_)*1000) for k_ in (57, 74, 79, 103)], [224, 291, 311, 406])
def wilson11_(k0_, n0_, z0_=Rational(196, 100)):
    c0_ = (Rational(k0_, n0_) + z0_**2/(2*n0_))/(1 + z0_**2/n0_)
    h0_ = z0_*sqrt(Rational(k0_, n0_)*(1 - Rational(k0_, n0_))/n0_ + z0_**2/(4*n0_**2))/(1 + z0_**2/n0_)
    return c0_ - h0_, c0_ + h0_
lo_, hi_ = wilson11_(103, n11_)
rounds(lo_, "0.347")
rounds(hi_, "0.467")
rounds(wilson11_(79, n11_)[0], "0.257")
rounds(wilson11_(74, n11_)[0], "0.239")
holds(wilson11_(79, n11_)[0] > Rational(1, 4) and wilson11_(74, n11_)[0] < Rational(1, 4))
rounds(sqrt(Rational(103, n11_)*(1 - Rational(103, n11_))/(n11_ - 1)), "0.0309")
rounds(Rational(215, 254)*100, "85")
rounds(Rational(60, 254)*100, "24")
rounds(Rational(3310, 255), "13")
same(13 + 12, 25)
same(8 + 2056 + 4*59552, 240272)
rounds(Rational(4907 - 4822, 1000), "0.085")
rounds(Rational(88 - 84, 254)*100, "1.6")
rounds(Rational(4567 - 4548, 1000), "0.019")
same(24 + 48 + 96, 168)
rounds(Rational(168, 640), "0.26")
```
:::

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 13](../llm/module_13_ZH.html#scoring) 按对数似然给答案打分，做或不做归一化，给得分加上[区间](../llm/module_13_ZH.html#sure)，并在同一批题目上比较模型；[模块 8](../llm/module_08_ZH.html#contamination) 解释数据污染和金丝雀字符串；[模块 9](../llm/module_09_ZH.html#documentation) 介绍数据表、清单以及与训练数据有关的法律；[模块 10](../llm/module_10_ZH.html#chinchilla) 拟合缩放定律，并[根据损失预测能力](../llm/module_10_ZH.html#beyond)；[模块 20](../llm/module_20_ZH.html#ablations) 用小规模训练和退火测试挑选数据。[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#standard-error) 推导标准误和[配对比较](../ai-maths/module_18_ZH.html#paired)。[AI 系列模块 8](../ai/module_08_ZH.html#s3) 对一个真实的语料去重和去污染，并[在运行中进行评估](../ai/module_08_ZH.html#s12)；[AI 系列模块 7](../ai/module_07_ZH.html#s12) 说明如何解读关于模型的一项声明。在本系列中，模块 2 建立了留出划分和每字节比特数，模块 4 训练了这里打分的运行，模块 9 规划了评估日程，模块 10 调控一次运行并对其检查点取平均，模块 12 在 124M 模型上运行本课的评估和发布。

## 练习 {#exercises}

:::: exercise HellaSwag 能分辨什么 {#ex-11-1} ★
模块 9 的 124M 计划每 1,000 步给 HellaSwag 的 10,042 道验证题打一次分。两个检查点分别得 29.0% 和 29.9%。如果当作独立样本，这个差在 95% 水平上显著吗？在 OLMES 的 1,000 道题上，差需要多大才显著？要多少道题，才能让 30% 附近一个非配对差的 95% 区间半宽为半个百分点？这对比较检查点说明了什么？
::: solution
两个标准误分别为 $\sqrt{0.29\times0.71/10{,}042}$ 和 $\sqrt{0.299\times0.701/10{,}042}$，差的标准误是它们平方和的平方根，约为 0.00643：半宽为 ±1.26 个百分点，大于 0.9 个百分点的差，所以作为独立样本，这个差不显著。在 30% 附近的 1,000 道题上，差的半宽为 $1.96\sqrt{2\times0.21/1{,}000}\approx4.0$ 个百分点。要达到 ±0.5 个百分点，需要 $n=2\times0.21\times(1.96/0.005)^2\approx64{,}500$ 道题（每个样本各需这么多），约为 HellaSwag 的六倍。各检查点是在同一批题目上打分的，所以要配对比较（[基础模型与预训练，模块 13](../llm/module_13_ZH.html#sure)）：只有它们意见不一致的题目才带来噪声，而有了 `--log_samples` 写出的每道题的对数似然，配对检验无需额外运行。
```check
s1_ = sqrt(Rational(29, 100)*Rational(71, 100)/10042)
s2_ = sqrt(Rational(299, 1000)*Rational(701, 1000)/10042)
sd_ = sqrt(s1_**2 + s2_**2)
rounds(sd_, "0.00643")
rounds(Rational(196, 100)*sd_*100, "1.26")
holds(Rational(9, 10) < Rational(196, 100)*sd_*100)
rounds(Rational(196, 100)*sqrt(2*Rational(21, 100)/1000)*100, "4.0")
nq_ = 2*Rational(21, 100)*(Rational(196, 100)/Rational(5, 1000))**2
rounds(nq_/1000, "64.5")
rounds(nq_/10042, "6.4")
```
:::
::::

:::: exercise safetensors 文件头的开头 {#ex-11-2} ★★
按动手计算的写入器的排序，写出 124M 模型（float32，绑定）文件头的前三个条目：名字、形状和数据偏移。第 10 个块的张量在顺序中落在哪里？为什么读取方必须按偏移读取？在 bf16 下这三个条目变成什么？
::: solution
所有张量都是 `F32`，所以按名字排序。`model.embed_tokens.weight` 排在最前（`e` 在 `l` 之前），形状为 [50304, 768]，偏移为 [0, 154533888]。接着是第 0 个块的张量，按字母顺序：`model.layers.0.input_layernorm.weight`，[768]，位于 [154533888, 154536960]；`model.layers.0.mlp.down_proj.weight`，[768, 2048]，位于 [154536960, 160828416]；`model.norm.weight` 排在最后。名字按字符串排序，所以 `model.layers.10.` 排在 `model.layers.1.` 之后、`model.layers.2.` 之前，因为“.”排在“0”之前：文件中的顺序与模型中的顺序毫无关系，读取方要按偏移找到每个张量。文件头之后的数据为 494,349,312 字节。在 bf16 下，dtype 为 `BF16`，每个大小都减半：[0, 77266944]、[77266944, 77268480] 和 [77268480, 80414208]。
```check
emb_ = 50304*768*4
same(emb_, 154533888)
same(emb_ + 768*4, 154536960)
same(emb_ + 768*4 + 768*2048*4, 160828416)
parts_ = ("self_attn.q_proj", "self_attn.k_proj", "self_attn.v_proj", "self_attn.o_proj", "mlp.gate_proj",
          "mlp.up_proj", "mlp.down_proj", "input_layernorm", "post_attention_layernorm")
names_ = sorted(["model.embed_tokens.weight", "model.norm.weight"]
                + [f"model.layers.{i_}.{p_}.weight" for i_ in range(12) for p_ in parts_])
same(len(names_), 110)
holds(names_[:3] == ["model.embed_tokens.weight", "model.layers.0.input_layernorm.weight", "model.layers.0.mlp.down_proj.weight"])
holds(names_[-1] == "model.norm.weight")
holds(names_.index("model.layers.1.input_layernorm.weight") < names_.index("model.layers.10.input_layernorm.weight") < names_.index("model.layers.2.input_layernorm.weight"))
same(4*123587328, 494349312)
same([emb_//2, (emb_ + 768*4)//2, (emb_ + 768*4 + 768*2048*4)//2], [77266944, 77268480, 80414208])
```
:::
::::

:::: exercise 穿过三次运行的定律有多可靠？ {#ex-11-3} ★★★
动手计算让 $L(D)=E+B/D^\beta$ 穿过 $D$、$2D$ 和 $4D$ 个词元的三次运行。(a) 证明 $2^\beta=(L_1-L_2)/(L_2-L_3)$，$E=L_3-(L_2-L_3)/(2^\beta-1)$，以及定律在 $8D$ 处预测 $L_3-(L_2-L_3)/2^\beta$。(b) 用动手计算的损失 5.886、5.173 和 4.696，如果 480 步的损失高 0.01，$E$ 和对 640 步的预测各变动多少？若改成只有 240 步的损失高 0.01 呢？(c) 对于用三次自身噪声为零点零几奈特的短运行来检验一次运行，这说明了什么？
::: solution
(a) $L(D)-L(2D)=BD^{-\beta}(1-2^{-\beta})$，$L(2D)-L(4D)=B(2D)^{-\beta}(1-2^{-\beta})$，所以两者之比为 $2^\beta$。其次，$L_3-E=B(4D)^{-\beta}$，$L_2-L_3=B(4D)^{-\beta}(2^\beta-1)$，所以 $L_3-E=(L_2-L_3)/(2^\beta-1)$。在 $8D$ 处，高出下限的那一项再除以一次 $2^\beta$：$L(8D)=E+(L_3-E)2^{-\beta}=L_3-(L_2-L_3)(1-2^{-\beta})/(2^\beta-1)=L_3-(L_2-L_3)2^{-\beta}$。(b) 按原拟合，$\beta=0.580$，$E=3.732$，对 640 步的预测为 4.548。若 480 步的损失为 4.706，则 $\beta=0.610$，$E$ 升高 0.088，预测升高 0.015。若 240 步的损失为 5.183，则 $\beta=0.530$，$E$ 降低 0.134，预测降低 0.007。(c) 在这两次扰动中，下限的变动幅度约为一次损失变动幅度的九到十三倍，并让对一次只比最后一次长三分之一的运行的预测移动最多一倍半之多。每次运行有零点零几的噪声时，三次运行无法把定律确定到零点零一的精度，而跨模型规模的拟合最倚重的下限几乎不受约束。用于真正检查的定律需要比参数个数更多的运行，用最小二乘法拟合，让残差显示出拟合不当，还需要知道不同种子之间的离散程度。
```check
x1_, x2_, x3_, B0_, D0_, b0_ = symbols("x1_ x2_ x3_ B0_ D0_ b0_", positive=True)
Lf_ = lambda D1_: B0_*D1_**(-b0_)
same(simplify((Lf_(D0_) - Lf_(2*D0_))/(Lf_(2*D0_) - Lf_(4*D0_)) - 2**b0_), 0)
same(simplify(Lf_(4*D0_) - (Lf_(2*D0_) - Lf_(4*D0_))/(2**b0_ - 1)), 0)
same(simplify(Lf_(8*D0_) - (Lf_(4*D0_) - (Lf_(2*D0_) - Lf_(4*D0_))*2**(-b0_))), 0)
def law_(a_, b_, c_):
    r_ = (a_ - b_)/(b_ - c_)
    e_ = c_ - (b_ - c_)/(r_ - 1)
    return log(r_, 2), e_, e_ + (c_ - e_)*Rational(3, 4)**log(r_, 2)
b_0, e_0, p_0 = law_(Rational(5886, 1000), Rational(5173, 1000), Rational(4696, 1000))
rounds(b_0, "0.580")
rounds(e_0, "3.732")
rounds(p_0, "4.548")
b_3, e_3, p_3 = law_(Rational(5886, 1000), Rational(5173, 1000), Rational(4706, 1000))
rounds(b_3, "0.610")
rounds(e_3 - e_0, "0.088")
rounds(p_3 - p_0, "0.015")
b_2, e_2, p_2 = law_(Rational(5886, 1000), Rational(5183, 1000), Rational(4696, 1000))
rounds(b_2, "0.530")
rounds(e_2 - e_0, "-0.134")
rounds(p_2 - p_0, "-0.007")
rounds((e_3 - e_0)/Rational(1, 100), "8.8")
rounds((e_2 - e_0)/Rational(-1, 100), "13.4")
rounds((p_3 - p_0)/Rational(1, 100), "1.5")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么用完形填空格式而不是字母选项给小模型打分？
- [ ] 字母选项需要比小模型所具有的更长的上下文
- [x] 在模型学会字母选项格式之前，它在那种格式下的得分停留在随机水平，而完形填空得分已经在上升
- [ ] 完形填空格式不需要归一化
> OLMo-7B-0424 在约 4,000 亿个词元之后才开始用字母回答 MMLU；OLMES 对两种格式都打分，报告较好的那个。

? 在 lm-evaluation-harness 0.4.13 中，`acc_norm` 把选项的对数似然除以什么？
- [ ] 它的词元数
- [ ] 它的 UTF-8 字节数
- [x] 它的字符数，不计前面的空格
> 论文称之为字节长度归一化；代码除以的是 `len(choice)`，按字节计的是 `acc_bytes`。OLMES 则把空格也计入。

? 把本项目的模型导出为 Llama 布局时，为什么要重排查询和键的行？
- [ ] 为了让权重更小
- [ ] 因为 transformers 以转置的形式存储矩阵
- [x] 核心代码的 RoPE 旋转交错的分量对，而 Hugging Face 的 RoPE 旋转每个头的前后两半；以同样的方式重排查询和键，能保持每个分数不变
> 不重排，模型照样能加载和运行，只是更差：在动手计算中为每词元 4.907 奈特，而不是 4.822。
```
