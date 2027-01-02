---
title: 综合项目：一个 124M 模型，从预算到模型卡
part: 3
minutes: 95
needs: 本系列模块 1 到 11；[基础模型与预训练，模块 13](../llm/module_13_ZH.html) 和 [20](../llm/module_20_ZH.html)
lead: 把 124M 模型的训练计划写成适用于八块 GPU 的单节点脚本。先在 CPU 上演练训练与故障恢复，再对照预算检查最初一百步，并核对模型卡中每项指标的来源。
goals:
  - 把模块 9 的计划变成适用于单台配备八块 H100 的服务器的数据准备、作业提交和训练脚本，并按模块 9 的假设估算花费：19,073 步、每步 524,288 个词元，按每 GPU 小时 USD 2.50 计，约 46 分钟、USD 15
  - 在启动后的最初一百步里对照计划检查运行：从第 1 步约 10.98 的损失（即 ln V 加上 logits 方差的一半），到吞吐量、内存、第一个检查点和一次试验性的恢复，并知道每种故障由哪个模块讲解
  - 把这次运行与已发表的 GPT-2 small 复现结果相对照，用区间和数据污染检查评估它，并连同一份数字来自运行本身的模型卡一起发布
---

前十一个模块造好了各个部件：数据文件和精确恢复（exact resume；模块 2），快速的训练步（模块 3），现代解码器及其配方（recipe；模块 4），数据并行（模块 5），分布式检查点（模块 6），能挺过故障的启动（模块 8），计划（模块 9），对运行的监视（模块 10），以及评估和发布（模块 11）。本课把它们组装成一份读者可以在一个租来的八块 H100 节点上运行的配方：模块 9 的 124M 计划，用 GPT-2 的分词器在 FineWeb-Edu 上训练，使它的曲线和得分能与已发表的各次 GPT-2 small 复现（reproduction）相对照。配方由三个文件和一个模块组成。数据步骤（data step）在租用 GPU 之前、在任何一台有 CPU 的机器上运行；作业脚本检查软件和数据，然后启动 `torchrun`；训练脚本负责训练、监视、保存检查点、评估和发布；而本课末尾的动手计算保存为 `capstone.py`，包含这两个脚本导入的每一个函数。H100 上的耗时是估计值。参考机器上的演练（rehearsal）用两个 CPU 进程，在不到一分钟内测试了两条路径共用的函数：数据，一次先崩溃、后又触发尖峰规则（spike rule）的短运行（两次都得到恢复），带区间的评估，数据污染检查，一次重新加载后 logits 完全相同的导出，以及一份模型卡。[基础模型与预训练，模块 20](../llm/module_20_ZH.html#stages) 跟随一次大规模运行从预热走到发布权重；本课则把一次小规模的运行真正做完。

## 配方 {#recipe}

配方从每个模块各取一个部件，并尽量少做改动。

| 部件 | 在配方中 | 模块 |
|---|---|---|
| 数据 | FineWeb-Edu，GPT-2 的分词器，`uint16` 文件，按文档划分，`EpochLoader` | 2 |
| 训练步 | bf16 自动混合精度（autocast），模型和损失都经过编译，融合 AdamW，延后读取指标 | 3 |
| 模型与配方 | 现代解码器；预热-稳定-衰减（WSD）、梯度裁剪、z-loss | 4 |
| 并行布局 | 8 块 GPU 上的 DDP，$B=b\,m\,W=64\times1\times8$ | 5, 9 |
| 检查点 | DCP，异步，每 1,000 步一次，保留最近 3 个 | 6, 9 |
| 启动 | Slurm 或裸节点，`torchrun --max-restarts`，飞行记录器 | 8 |
| 监视 | 每步一行日志，尖峰规则，回滚 | 10 |
| 发布 | 每字节比特数，带区间的 HellaSwag，13 元组，safetensors，模型卡 | 11 |

并行布局由模块 9 选定：完整的训练状态放得进每块 GPU，所以采用数据并行，每块 GPU $b=64$ 个序列，$m=1$，$W=8$，不做分片。模块 9 的激活值估计，即每层每词元（token）$12d+4d_{kv}+6d_{\rm ff}$ 字节，描述的是编译后的代码；对本配方所运行的代码，即在自动混合精度下以 fp32 权重编译的代码，模块 9 统计出 $16d+4d_{kv}+6d_{\rm ff}+4h+8$，对 eager 代码，模块 3 统计出 $32d+4d_{kv}+8d_{\rm ff}+4h+8$。用 z-loss 时，损失还保留 fp32 的 logits，每词元合计 $8V$ 字节，而它的反向传播在开始时还需要更多。若编译后损失的显存占用与 CPU 测试的估计相符，按第一个例题的估算，$b=64$ 放得下。脚本分别编译模型和损失，实际显存峰值要在最初几个 GPU 训练步中测量。

模块 4 把峰值学习率留给一次最大更新参数化（μP）扫描来定。本配方以标准参数化（standard parametrisation）运行，学习率为 $6\times10^{-4}$，即 GPT-3 Small 的学习率（Brown 等，2020），llm.c 和 Karpathy 的 build-nanogpt 训练 GPT-2 small 时也用它，模块 5 的脚本也采用了它；做过模块 4 扫描的读者则改用模块 4 的代码，设置 `mup_base_width` 和扫描得到的学习率，并像模块 4 那样，在 `fast_step` 中把每个参数组的学习率乘以它的 `lr_mult`，否则 μP 就被抵消了。预热沿用模块 4 的 715 步，约合 GPT-3 的 3.75 亿个词元。[build-nanogpt](https://github.com/karpathy/build-nanogpt/blob/master/train_gpt2.py) 是 Karpathy 讲解如何复现 GPT-2 small 的那堂课的代码，它在同样的 `sample-10BT` 上训练同样的 19,073 步、每步 524,288 个词元，正如它的注释所说，“~1 epoch, if data is 10B tokens”，预热也相同，但它沿余弦衰减到峰值的十分之一，而本配方采用 WSD 在最后 20% 的步数上的线性衰减。参数保持 fp32，由自动混合精度以 bf16 计算，所以模块 6 对 RoPE 的修正（在 FSDP2 把参数和 RoPE 表转换为 bf16 时才需要）在这里无事可做：自动混合精度让这些表保持 fp32（模块 3）。

::: example 用数字看配方
计划是 19,073 步，每步 $512\times1{,}024=524{,}288$ 个词元，共 9,999,745,024 个词元。预热为 $375{,}000{,}000/524{,}288\approx715$ 步，衰减从零开始计数的第 $19{,}073-3{,}815=15{,}258$ 步开始。在假定的 40% 模型浮点运算利用率（MFU）下，一块 GPU 每秒训练 $0.4\times989\times10^{12}/854{,}654{,}976\approx462{,}877$ 个词元，整个节点 370 万个，所以一步需要 0.142 s，训练需要 45 分钟；模块 9 加上评估和暂停，得到 46 分钟、6.1 GPU 小时，按每 GPU 小时 USD 2.50 计为 USD 15，连同预留为 USD 19。模块 9 在 $b=64$ 时估计的 34.5 GB 包括 $16N=1.98$ GB 的训练状态。下面更详细的估算另计自动混合精度下 bf16 权重副本的 $2N$ 字节。峰值出现在反向传播开始时：此时它要保留的一切仍被持有，而损失正在生成 logits 的梯度。eager 计算的损失此时持有每词元 $22V$ 字节：bf16 的 logits、它们的 fp32 副本和对数概率，共 $10V$；以及 log-sum-exp 梯度的三个 fp32 临时张量，共 $12V$。在 $b=64$ 时这是 72.5 GB，再按编译后的统计，即每层 $16d+4d_{kv}+6d_{\rm ff}+4h+8=27{,}704$ 字节，这一步要申请 96.5 GB，超过 GPU 的容量。按 CPU 测试中编译后的损失每词元约占 $4.5V$ 字节外推，得到 14.8 GB。这使按编译统计的总量为 38.8 GB，按 eager 统计（每层 44,088 字节）的总量为 51.7 GB。两者都在 72 GB 的上限之内；此外，除非设置 `gradient_as_bucket_view=True`，DDP 的桶还要再加一份梯度副本，即 0.49 GB。一个 DCP 检查点写出权重和 Adam 的矩，每个参数 12 字节，共 1.48 GB，绑定的矩阵还要再写一次（模块 6），多 0.155 GB：共 1.64 GB，保留的三个共 4.91 GB。下一次异步保存期间还要为第四份及元数据预留空间。数据的 100 亿个词元以 `uint16` 存储占 20 GB，0.5% 的留出（held-out）比例划出约 5,000 万个词元，每次评估 1,024 个窗口读取其中的 1,048,576 个。按 `token_count` 字段，样本在 9,672,101 篇文档中共有 9,972,918,177 个 GPT-2 词元；每篇之后加一个文本结束词元，再留出 0.5%，训练划分约有 99.3 亿个词元，即 18,945 个 512 窗口的 batch，所以约有最后 128 步进入重新打乱顺序的第二轮（模块 2）。确切步数取决于文档长度、起始偏移及舍弃的尾批。
```check
N12_, f12_, V12_ = 123587328, 854654976, 50304
same(512*1024, 524288)
same(19073*524288, 9999745024)
rounds(Rational(375*10**6, 524288), "715")
same(round(Rational(2, 10)*19073), 3815)
same(19073 - 3815, 15258)
r12_ = Rational(4, 10)*989*10**12/f12_
rounds(r12_, "462877")
rounds(8*r12_/10**6, "3.70")
rounds(524288/(8*r12_), "0.142")
rounds(19073*524288/(8*r12_)/60, "45")
rounds(Rational(16*N12_, 10**9), "1.98")
rounds((16*N12_ + 64*1024*(12*24576 + 4*V12_))/Float(10**9), "34.5")
same(2 + 4 + 4, 10)
same(3*4, 12)
same(10 + 12, 22)
rounds(Rational(22*V12_*64*1024, 10**9), "72.5")
same(16*768 + 4*768 + 6*2048 + 4*12 + 8, 27704)
rounds((18*N12_ + 64*1024*(12*27704 + 22*V12_))/Float(10**9), "96.5")
holds((18*N12_ + 64*1024*(12*27704 + 22*V12_)) > 80*10**9)
rounds(Rational(9, 2)*V12_*64*1024/10**9, "14.8")
rounds((18*N12_ + 64*1024*(12*27704 + Rational(9, 2)*V12_))/Float(10**9), "38.8")
same(32*768 + 4*768 + 8*2048 + 4*12 + 8, 44088)
rounds((18*N12_ + 64*1024*(12*44088 + Rational(9, 2)*V12_))/Float(10**9), "51.7")
rounds(Rational(4*N12_, 10**9), "0.49")
rounds(Rational(12*N12_, 10**9), "1.48")
rounds(Rational(4*V12_*768, 10**9), "0.155")
ck12_ = 12*N12_ + 4*V12_*768
rounds(Rational(ck12_, 10**9), "1.64")
rounds(Rational(3*ck12_, 10**9), "4.91")
same(2*10**10/10**9, 20)
same(Rational(5, 1000)*10**10, 5*10**7)
same(1024*1024, 1048576)
tot12_ = 9972918177 + 9672101
rounds(Rational(5, 1000)*tot12_/10**6, "50")
rounds(Rational(995, 1000)*tot12_/10**9, "9.93")
same(floor(floor(Rational(995, 1000)*tot12_/1024)/512), 18945)
same(19073 - 18945, 128)
```
:::

数据步骤生成 GPU 要读取的一切。按数据卡的说法，[FineWeb-Edu 的 `sample-10BT`](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu/tree/main/sample/10BT) 是约 100 亿个 GPT-2 词元的随机样本，由 14 个 Parquet 文件组成，在 Hub 的列表中为 28.5 GB。[llm.c 的 `dev/data/fineweb.py`](https://github.com/karpathy/llm.c/blob/master/dev/data/fineweb.py)（选教育语料时）与 [build-nanogpt 的 `fineweb.py`](https://github.com/karpathy/build-nanogpt/blob/master/fineweb.py) 通过 tiktoken 的 `encode_ordinary` 用 GPT-2 的分词器对它分词，在每篇文档之前放一个文本结束词元，并写出每个含 1 亿个 `uint16` 词元的分片，其中第一个分片是验证集，即按位置划分。本配方保留模块 2 的选择：每篇文档之后跟一个文本结束词元，按每篇文档 id 的哈希值划分（这里留出 0.5%），每个划分一个文件。它用 `tokenizers` 0.23.3 加载 GPT-2 自己的 `tokenizer.json`，并像 `encode_to_file` 那样，设置 `encode_special_tokens` 后编码。两种做法结果一致：`openai-community/gpt2` 的 Hugging Face 文件 `vocab.json` 和 `merges.txt`，其 SHA-256 哈希值与 tiktoken 为 OpenAI 的 `encoder.json` 和 `vocab.bpe` 固定的哈希值完全相同；在本系列样本的 2,000 篇文档上，`tokenizers` 和 tiktoken 给出了完全相同的 id，共 2,158,735 个词元，每个词元 4.626 字节文本。GPT-2 的 50,257 个 id 放得进 `uint16`，文本结束词元的 id 为 50,256，额外的 47 个词表行不会作为输入或目标出现，却会参与输出层的 softmax。生成文本时要屏蔽这些行对应的 logits。CPU 演练用模块 2 的 `train_tokenizer` 训练自己的字节级分词器，采用 GPT-2 的预分词器和字节字母表，所以它之后的每个函数，即 `encode_to_file`、`token_bytes`、每字节比特数、打分器和导出，在两种分词器上都原样运行；不同的只有词表和文本结束 id。

同一遍处理还在租用任何 GPU 之前检查 HellaSwag 是否受到数据污染。模块 11 的 `contamination` 收集 10,042 道验证题（上下文加正确结尾）的 13 元组，再让训练文档以流的方式从它们旁边经过。在本机的四个核上，GPT-2 的分词器以每秒 6 到 8 MB 文本的速度对样本编码，而 13 元组扫描是单核上的纯 Python，每秒读约 220 万个词。按样本每词元 4.626 字节，以及演练的训练划分中 9,583,042 字节对应 1,512,713 个 13 元组（另按每篇文档补计约 12 个词）所推算的每词 6.24 字节（模块 2），100 亿个词元是 46 GB 文本、74 亿个词：约两小时编码、一小时扫描，与 GPU 相比很便宜，在核数更多的机器上还会更短。

```check
rounds(Rational(9985877, 2158735), "4.626")
same(50304 - 50257, 47)
holds(50256 < 50257 <= 2**16)
txt12_ = 10**10*Rational(9985877, 2158735)
rounds(txt12_/10**9, "46")
rounds(Rational(9583042, 1512713 + 12*1903), "6.24")
rounds(txt12_/Rational(624, 100)/10**9, "7.4")
rounds(txt12_/(8*10**6)/3600, "1.6")
rounds(txt12_/(6*10**6)/3600, "2.1")
rounds(txt12_/Rational(624, 100)/(Rational(22, 10)*10**6)/3600, "0.94")
```

```python norun
# prepare_124m.py: the 124M run's data, on any machine with CPUs, before the GPUs are rented. One pass over
# FineWeb-Edu's sample-10BT: split by document as Module 2 splits the sample, tokenized with GPT-2's own
# tokenizer into uint16 files, and every training document checked for 13-grams shared with HellaSwag's
# validation items (Module 11). Needs capstone.py (this lesson's compute block), tokenizers 0.23.3 and datasets 5.2.0.
import json
import os
import zlib

import numpy as np
from datasets import load_dataset
from tokenizers import Tokenizer

from capstone import EOT, contamination, token_bytes

VAL_SHARE = 0.005                                        # about 50 million tokens held out, by document
os.makedirs("data", exist_ok=True)
tok = Tokenizer.from_pretrained("openai-community/gpt2")   # GPT-2's tokenizer.json: the ids tiktoken gives llm.c
assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
tok.save("data/tokenizer.json")
np.save("data/token_bytes.npy", token_bytes(tok))        # bytes per id, for bits per byte (Module 2)
tok.encode_special_tokens = True                         # "<|endoftext|>" inside a document is text
eot = tok.token_to_id(EOT)                               # 50,256
files = {s: open(f"data/{s}.bin", "wb") for s in ("train", "val")}
meta = {s: {"documents": 0, "tokens": 0, "bytes": 0} for s in files}


def write(batch):
    for (split, text), e in zip(batch, tok.encode_batch([text for _, text in batch])):   # every core, in Rust
        ids = np.array(e.ids + [eot], dtype=np.uint16)   # each document followed by end-of-text
        files[split].write(ids.tobytes())
        meta[split]["documents"] += 1
        meta[split]["tokens"] += len(ids)
        meta[split]["bytes"] += len(text.encode("utf-8"))


def training_documents():
    """Stream the sample once, writing every document's tokens to its split, and pass the training ones on."""
    batch = []
    for doc in load_dataset("HuggingFaceFW/fineweb-edu", name="sample-10BT", split="train", streaming=True):
        split = "val" if zlib.crc32(doc["id"].encode()) / 2**32 < VAL_SHARE else "train"   # Module 2's rule
        batch.append((split, doc["text"]))
        if len(batch) == 10_000:
            write(batch)
            batch = []
        if split == "train":
            yield doc
    write(batch)


hella = load_dataset("Rowan/hellaswag", split="validation")   # 10,042 items, where lm-evaluation-harness finds them
items = []
for x in hella:                                          # each ending after a space, as llm.c scores HellaSwag
    endings = [" " + e for e in x["endings"]]
    items.append({"context": tok.encode(x["ctx"]).ids, "endings": endings,
                  "ending_ids": [tok.encode(e).ids for e in endings], "gold": int(x["label"])})
queries = [x["ctx"] + " " + x["endings"][int(x["label"])] for x in hella]
share, distinct, scanned = contamination(queries, training_documents())   # tokenizes while it scans
for f in files.values():
    f.close()
with open("data/meta.json", "w") as f:
    json.dump(meta, f, indent=2)
with open("data/hellaswag.json", "w") as f:
    json.dump({"items": items, "flagged": np.flatnonzero(share > 0).tolist(), "share": share.tolist()}, f)
print(meta, f"HellaSwag items sharing a 13-gram with the training documents: {int((share > 0).sum())} of {len(items)}")
```

在一台只有 CPU 的机器上运行数据步骤，并登录 Hugging Face Hub（`hf auth login`），因为 Hub 会限制大量的匿名下载；在 GPU 节点上，它的三个小时会比训练本身还贵。然后用 `rsync` 或经由对象存储，把 20 GB 的 `data/` 连同 `capstone.py`、`train_124m.py` 和 `job_124m.sh` 拷贝到节点的本地磁盘：按 1 Gbit/s 计，理想传输时间约为 160 秒。启动前要对照元数据核实文件大小。节点需要本系列固定的版本（`pip install torch==2.16.0 tokenizers==0.23.3 numpy`，或者一个包含这些版本的容器镜像）。运行目录则应放在比节点存在得更久的存储上：被收回的租用节点会把它的本地磁盘一起带走，而在另一个节点上重启或 Slurm 的重新排队，只能从幸存下来的检查点恢复。

```check
holds(Rational(20*10**9*8, 10**9)/60 < 3)
holds(3*8*Rational(5, 2) > 15)
```

作业脚本在 Slurm 集群上用 `sbatch` 运行，或者在没有调度器的租用节点上用 `bash` 运行，对后者而言 `#SBATCH` 行只是注释。它检查配方所针对的版本和数据步骤的文件，设置模块 8 的变量，并启动一个带八个工作进程的 `torchrun`。`--standalone` 在节点自身上启动会合，`--max-restarts=3` 在任何一个工作进程失败时重启全部八个，每个都从最新的完整检查点恢复；`--requeue` 允许按集群策略重新排队。在其他节点恢复时，要先确保同一份数据和脚本仍可用。每个标志都出现在 PyTorch 2.16 的 `torch/distributed/run.py` 和 Slurm 的手册页中，模块 8 已经核对过。

```bash norun
#!/bin/bash
#SBATCH --job-name=pretrain-124m
#SBATCH --nodes=1                    # one node of eight H100 80GB GPUs: Module 9's plan
#SBATCH --ntasks-per-node=1          # one torchrun, which starts the eight workers
#SBATCH --gpus-per-node=8
#SBATCH --exclusive
#SBATCH --time=02:00:00              # 46 planned minutes, compilation, evaluations and restarts
#SBATCH --requeue                    # after a node failure Slurm may run the script again, same job ID
#SBATCH --output=%x-%j.out
# job_124m.sh: sbatch job_124m.sh on a Slurm cluster, or bash job_124m.sh on a rented node. First a smoke test
# of 200 steps that saves at step 100 and runs every evaluation and the release (the run-day checklist):
#   STOP_AT=200 CKPT_EVERY=100 EVAL_EVERY=100 HELLA_EVERY=200 RELEASE=1 RUN_DIR=smoke bash job_124m.sh
set -euo pipefail
cd "${SLURM_SUBMIT_DIR:-$PWD}"       # train_124m.py, capstone.py and data/ are here
python - <<'EOF'
import torch, tokenizers   # the versions the series pins (Modules 2 and 8)
assert torch.__version__.startswith("2.16"), torch.__version__
assert tokenizers.__version__ == "0.23.3", tokenizers.__version__
print(torch.__version__, torch.version.cuda, torch.cuda.nccl.version(), torch.cuda.device_count(), "GPUs")
EOF
for f in train.bin val.bin tokenizer.json token_bytes.npy meta.json hellaswag.json; do
    test -s "data/$f" || { echo "data/$f is missing: run prepare_124m.py first"; exit 1; }
done
export NCCL_DEBUG=WARN                         # INFO to see the network and transports NCCL chose
export TORCH_NCCL_ASYNC_ERROR_HANDLING=3       # on a timeout, dump and abort; torchrun passes 1 unless it is set
mkdir -p "${RUN_DIR:-run}/fr"
export TORCH_FR_DUMP_TEMP_FILE="$(cd "${RUN_DIR:-run}/fr" && pwd)/rank-"   # accepts an absolute RUN_DIR too
torchrun --standalone --nproc-per-node=8 --max-restarts=3 train_124m.py
```

训练脚本就是把演练中的 `train_worker` 搬到 GPU 上，用的是同样的函数，从 `capstone.py` 导入。有五处不同。每个工作进程从 `LOCAL_RANK` 取得自己的 GPU，并通过一个键名带有尝试编号的键值存储加入一个进程组，GPU 张量用 NCCL，CPU 张量用 gloo，异步保存需要后者（模块 8）。`torchrun` 2.16 交给每次尝试的是同一个存储，其中仍留着死掉的那次尝试的键，重启后的 gloo 组可能从中读到某个已死工作进程的地址，于是建立不起来，或者挂起；在两个 CPU 进程上，不加前缀的三次试验每次都发生了这种情况，加了前缀则一次也没有。模型先用 DDP 包装，再编译：编译 DDP 模块让 Dynamo 在 DDP 的桶边界处拆分计算图，使梯度的全归约（all-reduce）仍与反向传播重叠（`optimize_ddp`，在 2.16 的 `torch/_dynamo/config.py` 中默认开启）；损失也经过编译，原因是第一个例题中的内存。`fast_step` 在 GPU 上以 bf16 自动混合精度运行，并把损失和梯度范数留在 GPU 上。日志加上作业的数字：每步的时间、每秒词元数、按模块 3 的统计方法得出的 MFU，以及峰值内存。最后，已由数据步骤分好词的 HellaSwag 每 1,000 步由模块 11 的打分器打一次分，每个 rank（进程编号）负责每八道题中的一道。本页未实测 GPU 脚本。CPU 演练验证了共用的训练函数，未涉及编译、CUDA 事件和 GPU 启动脚本。

```python norun
# train_124m.py: Module 9's 124M plan on one node of eight H100s, started by job_124m.sh with
#   torchrun --standalone --nproc-per-node=8 --max-restarts=3 train_124m.py
# capstone.py is this lesson's compute block saved under that name (the page's Python download): the script
# imports its functions, and the rehearsal at its end runs only when capstone.py itself is run.
import datetime
import json
import os


import numpy as np
import torch
import torch.distributed as dist
from tokenizers import Tokenizer
from torch.distributed.elastic.multiprocessing.errors import record
from torch.nn.parallel import DistributedDataParallel as DDP

from capstone import (EOT, GPT, EpochLoader, GPTConfig, SpikeRule, TrainConfig, Watch, evaluate, export, fast_step,
                      lm_loss, make_optimizer, model_card, multiple_choice, resume, save_next, wilson)

RUN = os.environ.get("RUN_DIR", "run")              # checkpoints/, metrics.jsonl, rollback.json, release/
STOP = int(os.environ.get("STOP_AT", 19_073))       # a smoke test stops early, on the real schedule
EVERY = int(os.environ.get("CKPT_EVERY", 1_000))    # a full checkpoint every 1,000 steps (Module 9)
EVAL_EVERY = int(os.environ.get("EVAL_EVERY", 250)) # held-out bits per byte (a smoke test shortens both)
HELLA_EVERY = int(os.environ.get("HELLA_EVERY", 1_000))
KEEP, GRACE, PEAK = 3, 100, 989e12
cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # 123,587,328 parameters
tc = TrainConfig(steps=19_073, batch_size=512, accum=1,        # b x W = 64 x 8 per micro-batch, m = 1: B = 512
                 lr=6e-4, warmup=715, decay_frac=0.2,          # GPT-3 Small's rate; WSD decays from step 15,258
                 clip=1.0, z_loss=1e-4, bf16=True, fused=True)


@record                                             # a failed rank's traceback goes into torchrun's error summary
def main():
    local_rank, attempt = int(os.environ["LOCAL_RANK"]), int(os.environ["TORCHELASTIC_RESTART_COUNT"])
    device = torch.device("cuda", local_rank)
    torch.cuda.set_device(device)
    # torchrun gives every attempt the same store: the prefix keeps this attempt's keys apart from a dead one's
    store = dist.PrefixStore(f"attempt_{attempt}", dist.TCPStore(os.environ["MASTER_ADDR"], int(os.environ["MASTER_PORT"]),
                                                                 is_master=False, timeout=datetime.timedelta(minutes=10)))
    dist.init_process_group("cpu:gloo,cuda:nccl", store=store, rank=int(os.environ["RANK"]),
                            world_size=int(os.environ["WORLD_SIZE"]), timeout=datetime.timedelta(minutes=10), device_id=device)
    rank, world = dist.get_rank(), dist.get_world_size()
    tokens = {s: np.memmap(f"data/{s}.bin", dtype=np.uint16, mode="r") for s in ("train", "val")}
    nbytes, tok = np.load("data/token_bytes.npy"), Tokenizer.from_file("data/tokenizer.json")
    with open("data/hellaswag.json") as f:
        hella = json.load(f)                            # items tokenized by the data step, and its 13-gram flags
    with open("data/meta.json") as f:
        meta = json.load(f)
    if rank == 0:
        print(torch.__version__, torch.version.cuda, torch.cuda.nccl.version(), "attempt", attempt, flush=True)
    torch.manual_seed(0)                                # the same model on every rank
    raw = GPT(cfg).to(device)
    model = torch.compile(DDP(raw, device_ids=[local_rank], forward_sync_buffers=False))   # DDP, then compile
    loss_fn = torch.compile(lm_loss)                    # eager, its backward pass would hold 72.5 GB at b = 64
    opt = make_optimizer(raw, tc)                       # fused AdamW, decay on the matrices only
    loader = EpochLoader(tokens["train"], tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    group = dist.new_group(backend="gloo")              # the asynchronous saves' own collectives (Module 6)
    rule = SpikeRule(after=2 * tc.warmup)               # Module 10: 4 times the median gradient norm, or 0.5 nats
    start, skipped = resume(RUN, raw, opt, loader, rule)
    watch = Watch(RUN, rule, tc, rank, attempt, start, skipped, GRACE)
    eot, gpu, saving, pending = tok.token_to_id(EOT), dict(device=device, bf16=True), None, None
    slots = [torch.empty(2, dtype=torch.float32, pin_memory=True) for _ in range(2)]

    def report(number, host, begin, ready, peak, drawn):
        ready.synchronize()                    # only wait through this step's copy
        elapsed = begin.elapsed_time(ready) / 1000
        rate = tc.batch_size * tc.accum * cfg.context / elapsed
        watch(number, host[0], host[1], drawn=drawn, seconds=elapsed, tokens_per_s=rate,
              mfu=rate * raw.flops_per_token() / (world * PEAK), memory_gb=peak)

    for step in range(start, STOP):
        begin = torch.cuda.Event(enable_timing=True)
        begin.record()
        loss, grad_norm = fast_step(model, opt, loader, tc, step, device, loss_fn)
        host = slots[step % 2]                  # don't overwrite the preceding step's copy
        host.copy_(torch.stack((loss, grad_norm)), non_blocking=True)
        ready = torch.cuda.Event(enable_timing=True)
        ready.record()
        if pending:
            report(*pending, drawn=step + 1)
        pending = (step + 1, host, begin, ready, torch.cuda.max_memory_allocated() / 1e9)
        if (step + 1) % EVERY == 0 or step + 1 == STOP:
            report(*pending, drawn=step + 1)    # check before saving and at the end
            pending = None
        if watch.alarm is None and (step + 1) % EVERY == 0:
            saving = save_next(saving, RUN, raw, opt, loader, step + 1, group, KEEP, rank)
        if (step + 1) % EVAL_EVERY == 0:                # 1,024 held-out windows, shared by the ranks
            r = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=1024, rank=rank, world=world, **gpu)
            watch.log({"step": step + 1, "held_out": r["bpb"]})
        if (step + 1) % HELLA_EVERY == 0:
            counts = multiple_choice(raw, hella["items"], eot, rank, world, **gpu)
            watch.log({"step": step + 1, "hellaswag": {name: k / n for name, (k, n) in counts.items()}})
    # The final step was reported in the loop, even if it was not a checkpoint step.

    save_next(saving, RUN, raw, opt, loader, None, group, KEEP, rank)
    if watch.alarm is not None:
        raise RuntimeError("Unresolved spike at stop. Inspect the log before release.")
    if STOP == tc.steps or os.environ.get("RELEASE") == "1":   # the finished run, or a smoke test: evaluate, release
        final = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=None, rank=rank, world=world, **gpu)
        flagged = set(hella["flagged"])
        clean = [x for i, x in enumerate(hella["items"]) if i not in flagged]
        if not clean:
            raise ValueError("No unflagged HellaSwag items. Report full results separately.")
        both = {name: multiple_choice(raw, items, eot, rank, world, **gpu)
                for name, items in (("all", hella["items"]), ("clean", clean))}
        if rank == 0:
            with open(f"{RUN}/metrics.jsonl") as f:
                hours = sum(json.loads(line).get("seconds", 0) for line in f) * world / 3600
            k, n = both["clean"]["per token"]           # llm.c's rule, by which GPT-2 small scores 29.55%
            low, high = wilson(k, n)
            k_all, n_all = both["all"]["per token"]
            card = model_card({
                "name": "Pretraining in Practice: the series' 124M model", "cfg": cfg, "params": raw.num_params(),
                "steps": STOP, "batch": tc.batch_size * tc.accum, "lr": tc.lr, "tc": tc,
                "hardware": f"DDP on {world} H100 80GB GPUs, bf16 autocast, torch.compile; {hours:.1f} estimated GPU-hours in logged training steps",
                "use": "Research and teaching: a base model to set beside GPT-2 small. Not for text anyone relies on.",
                "task": "HellaSwag validation, zero-shot, scored as llm.c scores it", "items": n,
                "flagged": len(flagged), "held_docs": meta["val"]["documents"], "held_tokens": final["tokens"],
                "data": "FineWeb-Edu sample-10BT in GPT-2's tokenizer", "train_docs": meta["train"]["documents"],
                "train_tokens": meta["train"]["tokens"], "seen": STOP * tc.batch_size * tc.accum * cfg.context,
                "bpb": final["bpb"], "nats": final["loss"], "rule": "per token", "acc": k / n, "low": low, "high": high,
                "caveat": f"On all {n_all:,} HellaSwag items: {k_all / n_all:.3f}. The historical GPT-2 small score is 0.2955 on the full set."})
            card = card.replace("English educational web text only; nothing else was measured.",
                                "Evaluated on held-out FineWeb-Edu text and HellaSwag validation items.")
            export(raw, tok, f"{RUN}/release", card)    # float32 safetensors, config.json, tokenizer files, README.md
            with open(f"{RUN}/results.json", "w") as f:
                json.dump({"held_out": final, "hellaswag": both, "gpu_hours": hours}, f, indent=2)
    dist.destroy_process_group()


if __name__ == "__main__":
    main()
```

GPU 循环交替使用两块锁页的 CPU 缓冲区，暂存 `fast_step` 返回的损失和梯度范数。对 CUDA 张量调用 `.item()` 会[同步相应的流](https://github.com/pytorch/pytorch/blob/main/aten/src/ATen/native/cuda/CUDAScalar.cu)。即便推迟调用，也可能等到后加入的内核执行完毕。因此脚本先排入一次[非阻塞拷贝](https://docs.pytorch.org/docs/main/notes/cuda.html)，紧接着记录一个 [CUDA 事件](https://docs.pytorch.org/docs/stable/generated/torch.cuda.Event.html)，再提交下一步。主机通常在提交下一步后才等待上一步的事件，等到事件完成即可安全读取 CPU 缓冲区。这样有机会重叠执行，但不能保证 GPU 始终忙碌。事件间隔包括训练流上两个标记之间的工作和停顿。测量端到端吞吐量时，还应连续计时多步，并在计时的起止两端同步。

因此 `Watch` 的告警可能晚一次更新。GPU 循环在每次保存检查点前和最后一步都会读完待处理的指标。若结束时告警仍未解除，脚本会暂停发布。回滚时选取告警之前最近的完整检查点，删除更晚的检查点，把检查点编号及此后抽取的微批量数写入 `rollback.json`。重启时 `resume` 恢复检查点并跳过这些微批量。本例假设告警前已有完整检查点，且日志完好。基线按此前最多 50 个已记录的训练步重建，如果近期有过已解除的告警，重建的历史就可能与连续训练时略有不同。

## 运行当天 {#runday}

有两处实现细节会影响模块 9 的预算。脚本直接评估当前权重，保存完整的 DCP 检查点，省去了单独的 bf16 快照。基准打分器为计算 PMI 还要额外计算一次无条件似然。应在冒烟测试中测量完整评估的耗时，再判断计划中的预留时间是否足够。

一次运行在最初一百步里修正起来最便宜。先运行一次 200 步的冒烟测试（smoke test），用真实的调度，在第 100 步保存，并提前运行评估和发布（`STOP_AT=200 CKPT_EVERY=100 EVAL_EVERY=100 HELLA_EVERY=200 RELEASE=1 RUN_DIR=smoke`），以覆盖正常的评估与导出流程。第 200 步时尖峰规则还未启用，所以回滚要另行演练；在投入长时间运行之前，检查它日志中的五项内容。

1. **第 1 步的损失。** 先近似假设初始 logits 相互独立且服从零均值高斯分布。每个 logit 是最终归一化的输出（其各分量的大小约为 1）与一个标准差为 0.02 的嵌入行的点积，所以 logits 的标准差为 $\sigma=0.02\sqrt d\approx0.554$，且几乎与目标无关。对 $V$ 个这样的 logits，交叉熵的期望约为
$$
\ell_1\approx\ln V+\tfrac12\sigma^2,
$$
对 $V=50{,}304$ 为 10.98 奈特，而单是 $\ln V$ 就有 10.83。动手计算以完整大小构建 124M 模型，在一个留出窗口上测得 10.95；llm.c 的 GPT-2 日志从 11.0092 开始。当 logits 足够多时，它们的指数均值接近 $\exp(\sigma^2/2)$。对指数和取对数，再利用目标 logit 均值为零的假设，就得到上述估计。权重绑定和词元重复可能使这些假设失效。如果初始损失远离 11，例如为 7 或 15，就应解码一个 batch，检查词表和文本结束 id。
2. **吞吐量和 MFU。** 要留出编译和预热时间。按 40% 的 `mfu` 估算，日志中的 `tokens_per_s` 是**整个节点**每秒约 370 万个词元，相当于每块 GPU 每秒 462,877 个，每步 0.142 s。按模块 9 计划的额外开销，预算要求至少达到 32.0%。低于此值时，先用模块 3 的工具对训练步做性能剖析。
3. **内存。** `memory_gb` 是 rank 0 至今分配给张量的显存峰值。可与模块 9 估计的 34.5 GB、编译模型块后的 38.8 GB 及只编译损失、模型块保持 eager 时的 51.7 GB 对照。若峰值偏高，应检查计算图中断和临时工作区。损失若以 eager 计算，总需求可能达到 96.5 GB。还应检查其他 rank 及 PyTorch 分配器之外的显存占用。如果峰值超过 72 GB，就把 $b$ 减半、$m$ 加倍，这样 $B$ 不变（模块 3）。
4. **第一个检查点。** `smoke/checkpoints/step000100` 含有一个 `.metadata` 文件，共 1.64 GB。把快照暂存到主机内存时训练可能暂停。若上一次保存尚未完成，等待它时也可能暂停。
5. **一次试验性的恢复。** 冒烟测试完成后，将 `step000200` 移出检查点目录，再运行一次冒烟测试。它从第 100 步恢复，于是日志中第 101 到 200 步出现两次。在许多步里两者应当非常接近，但不会逐位相同：在 GPU 上，有些 kernel 做加法的顺序每次运行都不同，PyTorch 2.16 关于 `scaled_dot_product_attention` 的文档也提醒，在 CUDA 上它可能选择非确定性的算法。动手计算在 CPU 上展示逐位相同的版本。

::: example 最初一百步应当显示什么
$\ln50{,}304=10.826$，$\sigma=0.02\sqrt{768}=0.554$，所以 $\sigma^2/2=0.154$，第一个损失应当在 10.98 附近。GPT-2 自己的词表有 50,257 个真实词元，$\ln50{,}257=10.825$，llm.c 的第一个验证损失 11.0092 比它高 0.18。按每步 0.142 s，冒烟测试的前一百步在编译之后需要 14.2 s。在 32% 的 MFU 下，一块 GPU 每秒训练 $0.32\times989\times10^{12}/854{,}654{,}976\approx370{,}301$ 个词元，一步需要 0.177 s。按模块 9 的 2 GB/s 同步写入一个 1.64 GB 的检查点，会让运行暂停 0.82 s；异步保存则把它拷贝到主机内存，在 PCIe 5.0 的 64 GB/s 上至少需要 25.6 ms（模块 8），实际上更长，因为 2.16 的 `async_save` 会暂存到普通的、未锁页的内存中，除非给它一个会锁页的暂存器（stager）。
```check
rounds(log(50304), "10.826")
rounds(log(50304), "10.83")
rounds(Rational(2, 100)*sqrt(768), "0.554")
rounds((Rational(2, 100)*sqrt(768))**2/2, "0.154")
rounds(log(50304) + Rational(4, 10000)*768/2, "10.98")
rounds(log(50257), "10.825")
rounds(Float("11.0092") - log(50257), "0.18")
rounds(100*524288/(8*r12_), "14.2")
r32_ = Rational(32, 100)*989*10**12/f12_
rounds(r32_, "370301")
rounds(524288/(8*r32_), "0.177")
rounds(Rational(ck12_, 2*10**9), "0.82")
rounds(Rational(ck12_, 64*10**9)*1000, "25.6")
same(2*715, 1430)
```
:::

然后是长时间运行：`bash job_124m.sh`，或者 `sbatch`。rank 0 将每个已记录训练步的指标写入 `run/metrics.jsonl`，每步一行 JSON：步数、损失、梯度范数、学习率和尝试编号，模块 8 的作业数字（秒数、每秒词元数、MFU、峰值内存），每 250 步另写一行记录留出的每字节比特数，每 1,000 步另写一行记录 HellaSwag 在模块 11 的四种规则下的准确率。同样的记录也可以送入 TensorBoard、Weights & Biases 或 MLflow（模块 10）。尖峰规则沿用模块 10 的，在 1,430 步之后启用，即预热的两倍：梯度范数超过最近 50 个未被标出的步的中位数的四倍，或者损失与它们的平均值相差超过 0.5 奈特的一步，会打开一次告警；告警未解除期间不保存检查点；如果接下来 100 步中的最后一步仍被标出，运行就回滚。

一个有用的参照是 [2024 年 10 月 13 日的 llm.c 运行](https://github.com/KellerJordan/modded-nanogpt/tree/master/records/track_1_short/2024-10-13_llmc)，硬件为八块 H100。GPT-2 small 规模相近，按这里的口径计算，矩阵 FLOPs 也相同，但采用可学习的位置嵌入、GELU MLP、LayerNorm 和偏置。[验证日志](https://github.com/KellerJordan/modded-nanogpt/blob/master/records/track_1_short/2024-10-13_llmc/main.log)覆盖 19,560 步，最终损失为每词元 3.2722 奈特。下面按每步 140 ms 估算，验证范围按 FineWeb 验证分片的前 $10\times2^{20}$ 个词元理解。[NanoGPT 速通项目](https://github.com/KellerJordan/modded-nanogpt)以 3.28 为目标，后来又改变了架构、优化器和训练调度。阅读记录时要区分这条历史基线与后来的成绩。

| 步 | 词元数 | 验证损失 |
|---|---|---|
| 0 | 0 | 11.0092 |
| 250 | 1.31 亿 | 6.1710 |
| 1,000 | 5.24 亿 | 4.3170 |
| 2,000 | 10.5 亿 | 3.8585 |
| 5,000 | 26.2 亿 | 3.5535 |
| 10,000 | 52.4 亿 | 3.3924 |
| 15,000 | 78.6 亿 | 3.3003 |
| 19,560 | 102.6 亿 | 3.2722 |

把配方的曲线与它相对照之前，有三点要注意。第一，数据：llm.c 的绘图笔记本把 OpenAI 的 GPT-2 small 检查点画在 3.424958，与 llm.c 各次运行的验证损失并列，这些验证损失由它的 124M 脚本在 FineWeb 上测得；build-nanogpt 的笔记本则把同一个检查点画在 3.2924，与它自己的运行在 FineWeb-Edu 上的验证损失并列。同一个模型在 FineWeb-Edu 上低 0.13 奈特，所以在 FineWeb-Edu 上的运行可能落在 llm.c 的曲线下方，却并不更好。要在同样的词元上比较：用同一个分词器，在配方自己的留出划分上给 GPT-2 的检查点打分。第二，调度：[llm.c 脚本](https://github.com/karpathy/llm.c/blob/master/scripts/run_gpt2_124M.sh)从 700 个预热步结束时起沿余弦衰减到零，而 WSD 一直保持峰值学习率到第 15,258 步，所以配方的损失在中途可能高于余弦运行，在最后 3,815 步才降下来（[基础模型与预训练，模块 11](../llm/module_11_ZH.html#schedules)）；要在结束时比较。第三，参照：按 [nanoGPT 配置](https://github.com/karpathy/nanoGPT/blob/master/config/train_gpt2.py)和 [README 表格](https://github.com/karpathy/nanoGPT#reproducing-gpt-2)，它在八块 A100 40GB GPU 上用约四天，在 OpenWebText 上以 600,000 步、每步 491,520 个词元，共约 2,950 亿个词元训练 GPT-2 small，损失约为 2.85，而 OpenAI 的检查点在同一个验证划分上得 3.12；它的 README 把这一差距归因于 WebText 与 OpenWebText 之间的差别，因为在 OpenWebText 上微调过的检查点同样达到约 2.85。一个数字只有与它的数据和词元放在一起才有意义。

HellaSwag 给出基准曲线。模型从随机水平 25% 起步，爬升得很慢；正如模块 11 所发现的，似然比准确率先动起来。复现要达到的标杆是 OpenAI 的 GPT-2 small：像 [llm.c 的 HellaSwag 脚本](https://github.com/karpathy/llm.c/blob/master/dev/data/hellaswag.py)那样，按每个结尾每词元的对数概率打分时，它在 10,042 道验证题上得 29.55%，即答对 2,967 道（模块 11 列出了其他规则下的得分）。llm.c 和 build-nanogpt 的绘图笔记本把 GPT-2 small 画在 0.294463，把 GPT-3 Small 画在 0.337，这是 [GPT-3 论文](https://arxiv.org/pdf/2005.14165#page=63)报告的它在训练 3,000 亿个词元之后的零样本得分。在 29.55% 时，10,042 道题上 95% 区间的半宽为 0.89 个百分点（模块 11），但仅凭 30% 的得分无法判断两者是否有显著差别。需要在同一批题目上做配对比较（paired comparison）（练习 12.3）。

::: example 解读 llm.c 在八块 H100 上的运行
日志的 19,560 步、每步 524,288 个词元，共 10,255,073,280 个词元，即 102.6 亿个。按每步 140 ms，它们用了 2,738 s，即 45.6 分钟：6.09 GPU 小时，按本系列的价格为 USD 15.2。每块 GPU 每秒训练 $524{,}288/(0.14\times8)\approx468{,}114$ 个词元，按本系列的统计方法每词元 854,654,976 FLOPs（模块 3 表明 GPT-2 small 的这个数相同），这是 $4.00\times10^{14}$ FLOP/s，即 989 TFLOP/s 的 40.5%：这次历史运行的估算值接近模块 9 的规划假设，不能当作上文 Python 脚本的实测结果。运行在第 8,500 到 8,750 步之间，即全程的 43% 到 45% 处，越过了 GPT-2 检查点的 3.4250，最终比它低 0.153 奈特。最后四分之一，从第 14,750 步起，只改进了 0.032 奈特。
```check
same(19560*524288, 10255073280)
rounds(Float(10255073280)/10**9, "10.26")
rounds(19560*Rational(14, 100), "2738")
rounds(19560*Rational(14, 100)/60, "45.6")
rounds(19560*Rational(14, 100)/3600*8, "6.09")
rounds(19560*Rational(14, 100)/3600*8*Rational(5, 2), "15.2")
tl_ = Rational(524288, 8)/Rational(14, 100)
rounds(tl_, "468114")
rounds(tl_*f12_/10**14, "4.00")
rounds(tl_*f12_/(989*10**12)*100, "40.5")
holds(Float("3.4289") > Float("3.424958") > Float("3.4224"))
rounds(Rational(8500, 19560)*100, "43")
rounds(Rational(8750, 19560)*100, "45")
rounds(Float("3.424958") - Float("3.2722"), "0.153")
rounds(Float("3.3038") - Float("3.2722"), "0.032")
holds(abs(19560*Rational(3, 4) - 14750) < 250)
rounds(Float("3.424958") - Float("3.2924"), "0.13")
same(600000*491520, 294912000000)
rounds(Float(294912000000)/10**9, "295")
same(round(Rational(2955, 10000)*10042), 2967)
rounds(Rational(2967, 10042), "0.2955")
rounds(Rational(196, 100)*sqrt(Rational(2955, 10000)*Rational(7045, 10000)/10042)*100, "0.89")
same(250*524288, 131072000)
same(1000*524288, 524288000)
rounds(Float(2000*524288)/10**9, "1.05")
rounds(Float(5000*524288)/10**9, "2.62")
rounds(Float(10000*524288)/10**9, "5.24")
rounds(Float(15000*524288)/10**9, "7.86")
```
:::

出了问题时，讲解它的那个模块会告诉你该怎么做。

| 情况 | 先看 | 模块 |
|---|---|---|
| 第 1 步的损失远离 11 | 解码后的 batch、词表、文件 | 2, 4 |
| MFU 一直低于 32% | 性能剖析：编译、融合 AdamW、主机等待 | 3 |
| 峰值内存超过 72 GB | $b$ 减半、$m$ 加倍；然后用激活检查点 | 3, 9 |
| 某个 rank 崩溃 | `torchrun` 从最新的检查点重启全部八个 | 8 |
| 没有进展，然后超时 | 飞行记录器的转储，`torchfrtrace --allow-incomplete-ranks`，`py-spy` | 8 |
| 某个节点上的步变慢 | 每个 rank 到达各次集合通信的时刻 | 8 |
| 梯度范数跳升 | 宽限期；然后回滚并跳过 | 10 |
| 损失降得快得可疑 | 数据 bug：按位置把这个 batch 再抽取一次 | 10 |
| 恢复的运行偏离它的日志 | 检查点中的数据加载器状态和优化器 | 2, 6 |
| 某项得分跳升，而损失无法解释 | 13 元组检查；给干净的题目打分 | 11 |
| 最终损失偏离根据短运行拟合的定律 | 分出的衰减、配方、数据 | 11 |
| 磁盘写满 | 为三份保留的检查点和一份正在写入的检查点预留空间 | 9 |

## 评估与发布 {#release}

训练结束后，脚本对所有完整留出窗口打分，约含 5,000 万个目标词元，以每词元奈特数和每字节比特数报告**留出损失**（模块 2）。要与 GPT-2 比较，就用它的检查点对 `val.bin` 的同一批窗口打分。跨分词器比较时，每字节比特数可以统一单位，但仍需对齐文本和打分边界。

**HellaSwag** 使用每个结尾（含前导空格）的每词元对数概率。GPT-2 small 的历史参照值 29.55% 是按这套 llm.c 规则在全部验证题上测得的。harness 的 31.14% 则使用不同的预处理和按字符归一化（模块 11）。报告全集结果，另报告通过**数据污染检查**（检查上下文加正确结尾）的题目的得分及 Wilson 区间。只在相同子集上比较模型。发布前，按模块 11 的方法用 transformers 加载文件夹，在同一批留出窗口上用相同的数值精度核对结果。

HellaSwag 很适合说明为什么需要这项检查。按数据集的 `source_id` 字段，10,042 道验证题中有 6,799 道的上下文取自 WikiHow 文章，3,243 道取自 ActivityNet 视频字幕。[GPT-3 团队](https://arxiv.org/pdf/2005.14165#page=45)以 $N=13$ 对照自己的训练语料，标出 152 道题。GPT-3 175B 在少样本设置下，在这些题上得 86.2%，在未标记的题上得 79.2%，在全部题上得 79.3%。[Llama 3 团队](https://arxiv.org/pdf/2407.21783#page=34)用 8 元组检验标出 HellaSwag 的 85%。对 8B 和 70B 模型，全集准确率比未标记题目的准确率高 14.8 个百分点（模块 11）。题目来源或难度的差异也可能造成这种差距，无法据此分离出训练时见过相关内容的影响。

::: example HellaSwag 的暴露程度
10,042 道题中有 6,799 道，即 67.7%，来自 WikiHow。GPT-3 的 152 道脏题占整个集合的 1.5%，得分比干净题目高 7.0 个百分点，但干净题目的得分 79.2% 与全部题目的得分只差 0.1。如果数据步骤标出 1,000 道题，剩下的 9,042 道干净题目在 29.55% 附近仍给出 0.94 个百分点的半宽，而全部 10,042 道为 0.89。
```check
same(6799 + 3243, 10042)
rounds(Rational(6799, 10042)*100, "67.7")
rounds(Rational(152, 10042)*100, "1.5")
rounds(Float("86.2") - Float("79.2"), "7.0")
rounds(Float("79.3") - Float("79.2"), "0.1")
rounds(Rational(196, 100)*sqrt(Rational(2955, 10000)*Rational(7045, 10000)/9042)*100, "0.94")
```
:::

发布沿用模块 11 的做法，只是规模是完整的：`model.safetensors`，含 124M 模型的 110 个 float32 张量，494,349,312 字节的数据，一个 12,224 字节的文件头，以及给出文件头长度的 8 个字节；`config.json`，含模块 11 的 Llama 字段，并以 GPT-2 的文本结束词元（id 50,256）作为开始和结束词元；GPT-2 的 `tokenizer.json` 和一个 `tokenizer_config.json`；以及作为 `README.md` 的模型卡。写出之前转换为 bf16，权重只占一半，即 247 MB。模型卡上的数字不是手工填写的。`model_card` 根据运行的结果构建它：见过的词元数、日志累计的 GPU 小时、留出的每字节比特数、HellaSwag 得分及其区间，以及 13 元组检查剔除的题目数，其中词元数按最终保留的训练轨迹计算。GPU 小时按历次尝试中已记录的训练步时长之和乘以 GPU 数估算，可能包含重算的工作，却漏掉未记录的训练步、评估、保存检查点的停顿和重启开销。实际成本以计费记录为准。FineWeb-Edu 的许可，即 ODC-By 1.0 加上 Common Crawl 的使用条款，写进模型卡；权重自己的许可由发布者选择，这里与模块 11 一样是 Apache 2.0。

```check
same(8 + 12224 + 494349312, 494361544)
same(4*N12_, 494349312)
rounds(Rational(2*N12_, 10**6), "247")
```

动手计算以玩具规模、在两个 CPU 进程上，通过这两个脚本导入的函数，演练共用的逻辑。

::: compute 在两个 CPU 进程上演练配方
`capstone.py`：数据步骤和训练脚本导入的函数，以及在直接运行这个文件时执行的整个配方的演练。每个部分都从构建它的模块复制而来，名字不变。数据代码是模块 2 的，与核心代码中的相同；`EpochLoader` 是模块 2 的练习 2.3，加了一个用于回滚的 `skip` 方法。模型和 `lm_loss` 是核心代码的，按模块 4 的配置，不用 μP。`TrainConfig` 和 `make_optimizer` 带有模块 3 的 `fused` 选项；`fast_step` 是模块 3 基准测试工具中的训练步，加上模块 5 的 DDP 相关代码行和一个 `loss_fn` 参数，GPU 脚本通过它传入编译后的损失；`evaluate` 现在把窗口分给各个 rank，并在指定的设备上运行。`save_sharded` 和 `load_sharded` 是模块 6 的，`checkpoints` 是模块 8 针对 DCP 文件夹的 `latest_checkpoint`，`SpikeRule` 是模块 10 的，`launch` 和 `JobFailed` 是模块 8 的。模块 11 的打分器现在接受一个设备参数，除此之外，它和模块 11 的 13 元组检查、safetensors 写入程序和读取程序以及 Llama 导出都没有改动。模块 12 新增 `resume`、`Watch`、`save_next`、`multiple_choice` 和 `model_card`，并围绕它们重建了模块 8 的 `train_worker` 及其监督程序 `run_with_restarts`。核心代码的 `Loader`、`train_step`、`train`、`clip_gradients`、检查点函数和 `generate` 没有收入。演练用 1,024 个词元的词表准备数据，并以完整大小构建 124M 模型，以得到它的第一个损失。然后它对宽度 32 的模型运行模块 4 的配方：640 步，每步 16 × 64 个词元，WSD 在 64 步预热之后峰值为 $2^{-8}$，从第 512 步开始衰减，裁剪阈值为 1，z-loss 为 $10^{-4}$，融合 AdamW；在两个进程上用 DDP 运行，$b=4$，$m=2$，$W=2$，每 80 步保存一次，保留三个检查点，每 128 步做一次留出评估，宽限期为 10 步。注入两个故障：rank 1 在第一次尝试的第 300 步抛出一个错误；第 840 到 863 个微批量，即第 421 到 432 步，读的是一个崩溃的写入程序留成全零的分片，即模块 10 的数据 bug。然后它给所有完整留出窗口打分，构建模块 11 的完形填空测试（其中埋入一道由训练文档制成的题目），检查各题的 13 元组，给干净的题目打分，导出模型，重新加载它，并打印它的模型卡。参考演练约用 30 秒，使用 CPU 进程、本地监督程序和完形填空测试，不涉及 `torch.compile` 和 GPU 事件缓冲区。CPU 循环即使在检查点处也晚一步读取指标，到循环结束才处理最后一步，这一点与 GPU 循环不同。
```python
import atexit
import contextlib
import datetime
import glob
import gzip
import json
import math
import os
import queue
import random
import re
import shutil
import socket
import statistics
import sys
import tempfile
import time
import traceback
import zlib
from collections import deque
from dataclasses import dataclass

os.environ.setdefault("TORCH_CPP_LOG_LEVEL", "ERROR")   # before torch: silences gloo's IPv6 warnings
import numpy as np
import torch
import torch._C._distributed_c10d as c10d
import torch._dynamo   # DDP imports it on first use: importing it once here spares every forked rank the import
import torch.distributed as dist
import torch.distributed.checkpoint as dcp
import torch.multiprocessing as mp
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint
from torch.distributed.checkpoint.state_dict import get_state_dict, set_state_dict
from torch.nn.parallel import DistributedDataParallel as DDP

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


class EpochLoader:
    """Module 2, Exercise 2.3, in place of the core's Loader: every window of context + 1 tokens once per epoch,
    in a fresh random order, from a random offset. The order and the offset are rebuilt from (seed, epoch), so
    the position is two integers: epoch and batch."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context, self.seed = tokens, batch_size, context, seed
        self.rank, self.world_size = rank, world_size
        self.epoch, self.batch = 0, 0
        self.plan()

    def plan(self):
        rng = np.random.default_rng([self.seed, self.epoch])
        self.offset = int(rng.integers(0, self.context))            # windows start at offset + k x context
        windows = (len(self.tokens) - 1 - self.offset) // self.context
        self.order = rng.permutation(windows)
        self.batches = windows // self.batch_size                    # the last partial batch is dropped

    def next_batch(self):
        if self.batch == self.batches:                              # the epoch is over: start the next
            self.epoch, self.batch = self.epoch + 1, 0
            self.plan()
        rows = self.order[self.batch * self.batch_size:(self.batch + 1) * self.batch_size]
        self.batch += 1
        local = self.batch_size // self.world_size
        starts = self.offset + self.context * rows[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]

    def skip(self, n):
        """Module 12: pass over n batches without reading them, as a rollback skips the data of a spike."""
        for _ in range(n):
            if self.batch == self.batches:
                self.epoch, self.batch = self.epoch + 1, 0
                self.plan()
            self.batch += 1

    def state_dict(self):
        return {"epoch": self.epoch, "batch": self.batch}

    def load_state_dict(self, state):
        self.epoch, self.batch = state["epoch"], state["batch"]
        self.plan()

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
    fused: bool = False         # Module 3: AdamW's whole update in one fused kernel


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
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8,
                             fused=tc.fused or None)   # None: PyTorch's default, the for-loop on a CPU



def fast_step(model, opt, loader, tc, step, device, loss_fn=lm_loss):
    """Module 3's fast_step with Module 5's DDP lines: one optimiser step with no wait for the device. The
    micro-batches go to the device, autocast runs there, the gradients are all-reduced once per step (no_sync
    on all micro-batches but the last), the loss is averaged over the ranks on the device, and PyTorch's
    clip_grad_norm_ keeps the norm there. loss_fn is lm_loss, or on a GPU lm_loss compiled. Returns the loss and the
    gradient norm as tensors: read them later."""
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    loss = torch.zeros((), device=device)
    for i in range(tc.accum):                                    # m micro-batches of b sequences
        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
        last = i == tc.accum - 1
        with contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync():
            with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = loss_fn(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.detach() / tc.accum
    if dist.is_initialized():
        dist.all_reduce(loss, op=dist.ReduceOp.AVG)              # the loss over all ranks' sequences
    # clip 0 means no clipping, as in the core; clip_grad_norm_ with max_norm 0 would zero every gradient
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))
    opt.step()
    opt.zero_grad(set_to_none=True)
    return loss, grad_norm


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64, rank=0, world=1,
             device=torch.device("cpu"), bf16=False):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split. Module 12: each of the world
    ranks scores every world-th window, on its device, and the sums are all-reduced."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    mine = range(rank, n, world)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, len(mine), batch_size):
        rows = mine[first:first + batch_size]
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]).to(device), torch.from_numpy(w[:, 1:]).to(device)
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=bf16):
            logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    if world > 1:
        sums = torch.tensor([nats, nbytes], dtype=torch.float64)
        dist.all_reduce(sums)                              # a CPU tensor: gloo's side of "cpu:gloo,cuda:nccl"
        nats, nbytes = sums[0].item(), int(sums[1].item())
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


# -------------------------------------------------------------------------------- checkpoints (Modules 6, 8)

def save_sharded(path, model, opt, loader, step, group):
    """Module 6. Start writing a checkpoint: each rank its share, rank 0 the metadata. Returns a future at once;
    the state is copied first, so training may go on and change the weights while the files are written. Under
    DDP every rank holds the same whole tensors, and DCP's planner gives each tensor to one rank to write."""
    model_state, optim_state = get_state_dict(model, opt)
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": step}
    return dcp.async_save(state, checkpoint_id=path, process_group=group)


def load_sharded(path, model, opt, loader):
    """Module 6. Load a checkpoint saved on any number of ranks into this run; return the step to resume at."""
    model_state, optim_state = get_state_dict(model, opt)   # the shapes to fill
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": 0}
    dcp.load(state, checkpoint_id=path)
    set_state_dict(model, opt, model_state_dict=state["model"], optim_state_dict=state["optim"])
    loader.load_state_dict(state["loader"])
    return state["step"]


def checkpoints(folder):
    """Module 8's latest_checkpoint for DCP: the complete checkpoints, oldest first. DCP writes .metadata last,
    so a folder without it is a save that a failure interrupted."""
    return sorted(p for p in glob.glob(os.path.join(folder, "step*")) if os.path.exists(os.path.join(p, ".metadata")))



# ------------------------------------------------------------------------------------ the spike rule (Module 10)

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


# ------------------------------------------------------------------------------- many processes (Module 8)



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


def last_collective():
    """The newest entry of this process's flight recorder: (sequence number, operation, state)."""
    entries = json.loads(c10d._dump_fr_trace_json())["entries"]
    return (entries[-1]["collective_seq_id"], entries[-1]["profiling_name"], entries[-1]["state"]) if entries else None


class JobFailed(RuntimeError):
    """A launch in which some rank failed. failures: rank -> (seconds after the start, the step it failed
    in, its error, its flight recorder's last collective); killed: ranks stopped without a report."""

    def __init__(self, failures, killed):
        self.failures, self.killed = failures, killed
        self.first = min(failures, key=lambda r: failures[r][0])   # the earliest failure: the likely root cause
        super().__init__(f"rank {self.first} failed first: {failures[self.first][2]}")


def run_rank(rank, world_size, fn, args, reports, start, timeout):
    """Report a failure with its step and last collective to the parent."""
    try:
        torch.set_num_threads(1)
        dist.init_process_group("gloo", rank=rank, world_size=world_size,
                                timeout=datetime.timedelta(seconds=timeout))
        result = to_numpy(fn(rank, world_size, *args))
        dist.destroy_process_group()
        reports.put((rank, result, None))
    except BaseException as e:
        reports.put((rank, None, (time.monotonic() - start, getattr(e, "step", None),
                                  f"{type(e).__name__}: {e}", last_collective())))


def launch(fn, world_size, *args, port=None, timeout=60, grace=5.0):
    """After the first failure, allow other ranks a grace period to report."""
    os.environ.update(MASTER_ADDR="127.0.0.1", MASTER_PORT=str(port or free_port()),
                      TOKENIZERS_PARALLELISM="false")
    if sys.platform == "darwin":
        os.environ["GLOO_SOCKET_IFNAME"] = "lo0"
    ctx = mp.get_context("fork" if sys.platform.startswith("linux") else "spawn")
    reports, start = ctx.Queue(), time.monotonic()
    procs, results, failures = [], {}, {}
    deadline = None
    try:
        for rank in range(world_size):
            p = ctx.Process(target=run_rank, args=(rank, world_size, fn, args, reports, start, timeout))
            p.start()
            procs.append(p)
        while len(results) + len(failures) < world_size:
            if deadline is not None and time.monotonic() >= deadline:
                break
            try:
                rank, result, failure = reports.get(timeout=0.1)
            except queue.Empty:
                # A process can die without posting a report.
                if deadline is None and any(p.exitcode is not None for r, p in enumerate(procs)
                                            if r not in results):
                    deadline = time.monotonic() + grace
                continue
            if failure is None:
                results[rank] = result
            else:
                failures[rank] = failure
                deadline = deadline or time.monotonic() + grace
        missing = [r for r in range(world_size) if r not in results and r not in failures]
        if missing and not failures:
            raise RuntimeError(f"no failure report from ranks {missing}")
        if failures:
            raise JobFailed(failures, missing)
        return [results[r] for r in range(world_size)]
    finally:
        for r, p in enumerate(procs):
            if r in results or r in failures:
                p.join(timeout=10)
            if p.is_alive():
                p.kill()
            p.join()
        reports.close()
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
def continuation_logprobs(model, rows, batch_size=64, device=torch.device("cpu"), bf16=False):
    """The summed log-probability of each row's continuation given its context: rows of (context ids,
    continuation ids), right-padded into batches, since padding after a row's last token changes nothing
    before it in a causal model. Module 12: on the given device, read back once per batch."""
    was_training = model.training
    model.eval()
    out = []
    for first in range(0, len(rows), batch_size):
        chunk = rows[first:first + batch_size]
        x = torch.zeros(len(chunk), max(len(c) + len(e) for c, e in chunk) - 1, dtype=torch.long)
        for r, (c, e) in enumerate(chunk):
            x[r, :len(c) + len(e) - 1] = torch.tensor((c + e)[:-1])
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=bf16):
            logp = torch.log_softmax(model(x.to(device)).float(), dim=-1)
        sums = [logp[r, torch.arange(len(c) - 1, len(c) + len(e) - 1), torch.tensor(e)].sum() for r, (c, e) in enumerate(chunk)]
        out += torch.stack(sums).tolist()
    model.train(was_training)
    return np.array(out)


def scores(model, items, eot, **device):
    """Each item's four endings scored under four rules: the summed log-probability (the harness's acc), the
    same divided by the ending's tokens, divided by its characters without the leading space (the harness's
    acc_norm), and minus its log-probability after end-of-text alone (acc_mutual_info, whose empty context
    the harness fills with a prefix token, here end-of-text). Returns the scores and the right endings."""
    rows = [(it["context"], e) for it in items for e in it["ending_ids"]]
    total = continuation_logprobs(model, rows, **device).reshape(-1, 4)
    alone = continuation_logprobs(model, [([eot], e) for _, e in rows], **device).reshape(-1, 4)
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




# ----------------------------------------------------------------------------------------- Module 12: the run

class Rollback(RuntimeError):
    """The spike rule still flags the run at the end of its grace period (Module 10)."""


def resume(run, model, opt, loader, rule):
    """What every attempt does first: load the newest complete checkpoint, pass over the batches that a rollback
    asked to skip (once, from the checkpoint it named), and give the spike rule its baseline from the log of the
    50 steps before the checkpoint. Returns the step to resume at and the batches skipped."""
    done, start, skipped = checkpoints(os.path.join(run, "checkpoints")), 0, 0
    if done:
        start = load_sharded(done[-1], model, opt, loader)
    if os.path.exists(os.path.join(run, "rollback.json")):
        with open(os.path.join(run, "rollback.json")) as f:
            r = json.load(f)
        if r["back"] == start:
            skipped = r["skip"]
            loader.skip(skipped)
    logged = {}
    if os.path.exists(os.path.join(run, "metrics.jsonl")):
        with open(os.path.join(run, "metrics.jsonl")) as f:
            for line in f:
                s = json.loads(line)
                if "loss" in s:
                    logged[s["step"]] = s                  # a step computed twice: its latest record
    for s in sorted(logged):
        if start - 50 < s <= start:
            rule.check(logged[s])
    return start, skipped


class Watch:
    """Module 10's watch, one step late, so that reading a step's numbers never leaves the device idle: log each
    finished step (rank 0), check it with the rule, keep checkpoints from being saved while an alarm is open,
    and roll back if the rule still flags the run `grace` steps after the alarm."""

    def __init__(self, run, rule, tc, rank, attempt, start, skipped, grace):
        self.run, self.rule, self.tc, self.rank, self.attempt = run, rule, tc, rank, attempt
        self.start, self.skipped, self.grace, self.alarm = start, skipped, grace, None
        self.out = open(os.path.join(run, "metrics.jsonl"), "a") if rank == 0 else None

    def log(self, record):
        if self.out:
            self.out.write(json.dumps(record) + "\n")
            self.out.flush()

    def __call__(self, step, loss, grad_norm, drawn, **extra):
        stats = {"step": step, "loss": loss.item(), "grad_norm": grad_norm.item(),
                 "lr": learning_rate(step - 1, self.tc), "attempt": self.attempt, **extra}
        reason = self.rule.check(stats)
        self.log(stats)
        if reason and self.alarm is None:
            self.alarm, self.first = step, reason
        if self.alarm is None or step < self.alarm + self.grace:
            return
        if not reason:
            self.alarm = None                              # recovered: carry on
            return
        folder = os.path.join(self.run, "checkpoints")
        back = int([p for p in checkpoints(folder) if int(p[-6:]) < self.alarm][-1][-6:])
        if self.rank == 0:                                 # newer checkpoints may hold the bad steps
            for p in checkpoints(folder):
                if int(p[-6:]) >= self.alarm:
                    shutil.rmtree(p)
            with open(os.path.join(self.run, "rollback.json"), "w") as f:   # skip every batch drawn since `back`
                json.dump({"back": back, "skip": (drawn - back) * self.tc.accum + (self.skipped if back == self.start else 0),
                           "alarm": self.alarm, "first": self.first, "last": reason}, f)
        dist.barrier()
        raise Rollback(f"step {step} still flagged ({reason}): back to step {back}")


def save_next(saving, run, model, opt, loader, step, group, keep, rank):
    """Wait for the save in flight, keep the newest `keep` checkpoints, and start saving `step` (None: no new save)."""
    if saving is not None:
        saving.result()
        if rank == 0:
            for old in checkpoints(os.path.join(run, "checkpoints"))[:-keep]:
                shutil.rmtree(old)
    if step is not None:
        return save_sharded(os.path.join(run, "checkpoints", f"step{step:06d}"), model, opt, loader, step, group)


def multiple_choice(model, items, eot, rank=0, world=1, **device):
    """Module 11's scorer over the ranks: each scores every world-th item; returns, for each rule, how many items
    it answered right and how many there were, summed over the ranks."""
    rules, gold = scores(model, items[rank::world], eot, **device)
    counts = torch.tensor([[(s.argmax(1) == gold).sum(), len(gold)] for s in rules.values()], dtype=torch.float64)
    if world > 1:
        dist.all_reduce(counts)
    return {rule: (int(c[0]), int(c[1])) for rule, c in zip(rules, counts)}


def train_worker(rank, world, run, cfg, tc, every, keep, grace, eval_every, attempt=0, faults={}, loader_class=EpochLoader):
    """One rank of the run, the GPU script's loop on a CPU: build, resume, train with fast_step under the watch,
    evaluate and save asynchronously. faults maps (attempt, step, rank) to "raise", and attempt plays the part of
    TORCHELASTIC_RESTART_COUNT; loader_class lets the rehearsal inject a data bug."""
    device = torch.device("cpu")
    tokens = {s: np.memmap(os.path.join(run, "data", f"{s}.bin"), dtype=np.uint16, mode="r") for s in ("train", "val")}
    nbytes = np.load(os.path.join(run, "data", "token_bytes.npy"))
    torch.manual_seed(0)                                   # the same model on every rank
    raw = GPT(cfg).to(device)
    model = DDP(raw, forward_sync_buffers=False)           # the RoPE tables are constants: nothing to broadcast
    opt = make_optimizer(raw, tc)
    loader = loader_class(tokens["train"], tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    group = dist.new_group(backend="gloo")                 # the asynchronous saves' own collectives (Module 6)
    rule = SpikeRule(after=2 * tc.warmup)
    start, skipped = resume(run, raw, opt, loader, rule)
    watch = Watch(run, rule, tc, rank, attempt, start, skipped, grace)
    saving, pending = None, None
    for step in range(start, tc.steps):
        try:
            if faults.get((attempt, step + 1, rank)) == "raise":
                raise RuntimeError("injected fault: uncorrectable ECC error")
            loss, grad_norm = fast_step(model, opt, loader, tc, step, device)
            if pending:
                watch(*pending, drawn=step + 1)
            pending = (step + 1, loss, grad_norm)
        except Exception as e:
            e.step = step + 1                              # tell launch which step failed
            raise
        if watch.alarm is None and (step + 1) % every == 0:
            saving = save_next(saving, run, raw, opt, loader, step + 1, group, keep, rank)
        if (step + 1) % eval_every == 0:
            r = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=256, rank=rank, world=world)
            watch.log({"step": step + 1, "held_out": r["bpb"]})
    watch(*pending, drawn=tc.steps)
    save_next(saving, run, raw, opt, loader, None, group, keep, rank)
    final = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=None, rank=rank, world=world)
    return {"start": start, "final": final, "worst": rule.worst, "weights": raw.state_dict() if rank == 0 else None}


def run_with_restarts(world, run, *args, faults={}, loader_class=EpochLoader, max_restarts=3):
    """Module 8's supervisor, what torchrun --max-restarts does: on any failure stop every rank and start them all
    again; each attempt resumes from the newest complete checkpoint. Returns rank 0's result and the failures."""
    failures = []
    for attempt in range(max_restarts + 1):
        done = checkpoints(os.path.join(run, "checkpoints"))
        start = int(done[-1][-6:]) if done else 0
        try:
            return launch(train_worker, world, run, *args, attempt, faults, loader_class, timeout=10, grace=2.0)[0], failures
        except JobFailed as e:
            failures.append((attempt, start, e))
    raise RuntimeError(f"failed {max_restarts + 1} times")



def model_card(r):
    """Module 12: Module 11's model card, every number filled from the run's own results, a dict that the GPU
    script and the rehearsal fill alike."""
    c, t = r["cfg"], r["tc"]
    return f"""---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# {r['name']}

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), {c.layers} layers, width {c.width}, {c.heads} heads,
vocabulary {c.vocab:,}, context {c.context:,}: {r['params']:,} parameters. Trained with the code of Pretraining in
Practice, Module 12: {r['steps']:,} steps of {r['batch']} sequences, AdamW ({t.beta1}, {t.beta2}) at a peak rate of {r['lr']:.2e},
warmup-stable-decay, clipping at {t.clip}, z-loss {t.z_loss:g}; {r['hardware']}. Licence: Apache 2.0.
## Intended use
{r['use']}
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way multiple-choice test with a 95% Wilson interval.
## Evaluation data
{r['task']}: {r['items']:,} items, after removing the {r['flagged']} that share a 13-gram with the training data.
Held-out text: {r['held_docs']:,} documents set aside by a hash of their ids, {r['held_tokens']:,} tokens.
## Training data
{r['data']}: {r['train_docs']:,} documents, {r['train_tokens']:,} tokens; {r['seen']:,} tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use.
## Quantitative analyses
Held-out: {r['bpb']:.3f} bits per byte ({r['nats']:.3f} nats per token). {r['task']}, {r['rule']}: {r['acc']:.3f}
({r['low']:.3f}-{r['high']:.3f}); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model was not tested for them.
## Caveats and recommendations
{r['caveat']}
"""



# ------------------------------------------------------------------------------ the rehearsal, end to end

EOT_ID, BAD = 0, range(840, 864)   # micro-batches of steps 421-432: a shard that a crashed writer left as zeros

class FaultyLoader(EpochLoader):
    """Module 10's data bug, injected: micro-batches BAD of the first epoch read zeros, end-of-text tokens."""

    def next_batch(self):
        bad = self.epoch == 0 and self.batch in BAD
        x, y = super().next_batch()
        return (x.fill_(EOT_ID), y.fill_(EOT_ID)) if bad else (x, y)


if __name__ == "__main__":   # the GPU script imports this file's functions; the rehearsal runs only as a script
    root = tempfile.mkdtemp(prefix="module12-")
    atexit.register(shutil.rmtree, root, ignore_errors=True)
    run = os.path.join(root, "run")
    os.makedirs(os.path.join(run, "data"))

    # 1. Data (Module 2): split by document, a tokenizer trained on the training split, token files
    data = prepare_data(vocab_size=1024, out_dir=os.path.join(run, "data"))
    data.tokenizer.save(os.path.join(run, "data", "tokenizer.json"))
    np.save(os.path.join(run, "data", "token_bytes.npy"), data.token_bytes)
    train_docs, val_docs = split_documents(read_documents())
    tok, eot = data.tokenizer, data.tokenizer.token_to_id(EOT)
    print(f"1 data      {len(train_docs):,} training documents, {len(data.train):,} tokens; {len(val_docs)} held out, "
          f"{len(data.val):,} tokens, {data.val_bytes:,} bytes; vocabulary {tok.get_vocab_size():,}, end-of-text id {eot}")
    ends = int((data.train == eot).sum()) == len(train_docs) and int((data.val == eot).sum()) == len(val_docs)
    print(f"            one end-of-text per document: {ends}; held-out token bytes add up to its text: "
          f"{int(data.token_bytes[data.val].sum()) == data.val_bytes}")

    # 2. The run: Module 4's recipe on 2 processes with DDP, a crash in step 300, a restart from the newest checkpoint
    cfg = GPTConfig(vocab=1024, context=64, width=32, layers=2, heads=2, kv_heads=2)
    tc = TrainConfig(steps=640, batch_size=8, accum=2, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4,
                     fused=True)
    W, EVERY, KEEP, GRACE, EVAL_EVERY = 2, 80, 3, 10, 128
    assert eot == EOT_ID

    torch.manual_seed(0)
    probe = GPT(cfg)
    print(f"2 launch    width {cfg.width}, {cfg.layers} blocks, {probe.num_params():,} parameters, "
          f"{probe.flops_per_token():,} FLOPs per token; DDP on {W} processes, B = b m W = {tc.batch_size // W} x "
          f"{tc.accum} x {W} = {tc.batch_size * tc.accum} sequences of {cfg.context} tokens; {tc.steps} steps, "
          f"warmup {tc.warmup}, decay from step {tc.steps - round(tc.decay_frac * tc.steps)}; a checkpoint every "
          f"{EVERY} steps, the newest {KEEP} kept")
    big = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # the series' 124M model
    torch.manual_seed(0)
    full = GPT(big)
    window = torch.from_numpy(data.val[:big.context + 1].astype(np.int64))[None]
    with torch.no_grad():
        first = F.cross_entropy(full(window[:, :-1]).flatten(0, 1), window[0, 1:]).item()
    print(f"            the 124M model at full size: {full.num_params():,} parameters, {full.flops_per_token():,} FLOPs per "
          f"token; at initialisation, loss {first:.2f} on one held-out window of {big.context:,} tokens; ln V = "
          f"{math.log(big.vocab):.2f}, ln V + (0.02 sqrt d)^2 / 2 = {math.log(big.vocab) + 0.02**2 * big.width / 2:.2f}")
    del full
    result, failures = run_with_restarts(W, run, cfg, tc, EVERY, KEEP, GRACE, EVAL_EVERY, faults={(0, 300, 1): "raise"},
                                         loader_class=FaultyLoader)
    with open(os.path.join(run, "metrics.jsonl")) as f:
        records = [json.loads(line) for line in f]
    logged = {}
    for r in records:
        if "loss" in r:
            logged.setdefault(r["attempt"], {})[r["step"]] = r
    latest = {s: r for a in sorted(logged) for s, r in logged[a].items()}   # each step as the finished run took it
    held = {r["step"]: r["held_out"] for r in records if "held_out" in r}
    for attempt, start, e in failures:
        first = e.failures[e.first]
        print(f"{'3' if attempt == 0 else ' '} attempt {attempt} from step {start}: failed in step {first[1]}: {first[2]}")
        if "injected" in first[2]:
            twice = sorted(set(logged[attempt]) & set(logged[attempt + 1]))
            print(f"            steps {twice[0]}-{twice[-1]}, logged by attempts {attempt} and {attempt + 1}, identical bit for bit: "
                  f"{all(logged[attempt][s] == dict(logged[attempt + 1][s], attempt=attempt) for s in twice)}")
        else:
            with open(os.path.join(run, "rollback.json")) as f:
                r = json.load(f)
            print(f"            the alarm, at step {r['alarm']}: {r['first']}; skipped: {r['skip']} micro-batches")
    print(f"  attempt {len(failures)} from step {result['start']}: finished step {tc.steps}; checkpoints kept: "
          + " ".join(os.path.basename(p) for p in checkpoints(os.path.join(run, "checkpoints"))))
    print(f"  loss at step 1 {latest[1]['loss']:.2f}, ln V = {math.log(cfg.vocab):.2f}")
    for s in range(64, tc.steps + 1, 64):
        r = latest[s]
        extra = f"  held-out {held[s]:.3f} bits/byte" if s in held else ""
        print(f"  step {s:3d}  loss {r['loss']:.2f}  grad norm {r['grad_norm']:.2f}  lr {r['lr']:.1e}{extra}")
    print(f"  spike rule, armed after step {2 * tc.warmup}, in the finished run: at most {result['worst'][0]:.2f} times "
          f"the median gradient norm and {result['worst'][1]:.2f} nats from the mean loss")
    final = result["final"]
    print(f"4 held out  whole split, {final['tokens']:,} tokens: {final['loss']:.3f} nats/token, {final['bpb']:.3f} bits/byte")

    # 5. A multiple-choice test from the held-out documents (Module 11), one item planted from a training document
    model = GPT(cfg)
    model.load_state_dict({k: torch.from_numpy(v) for k, v in result["weights"].items()})
    rng = random.Random(0)
    pool = candidates(val_docs, tok)
    by_doc = {}
    for cand in pool:
        by_doc.setdefault(cand["doc"], []).append(cand)
    items = [make_item(cand, pool, rng, tok) for d in sorted(by_doc)
             for cand in rng.sample(by_doc[d], min(3, len(by_doc[d])))]
    planted = make_item(dict(candidates(train_docs[:1], tok)[0], doc=-1), pool, rng, tok)
    queries = [x["text"] + x["endings"][x["gold"]] for x in items + [planted]]
    share, distinct, scanned = contamination(queries, train_docs)
    flagged = np.flatnonzero(share > 0)
    clean = [x for i, x in enumerate(items) if share[i] == 0]
    print(f"5 13-grams  {len(items) + 1} items ({len(items)} from {len(by_doc)} held-out documents, 1 planted): "
          f"{distinct:,} distinct 13-grams against the {scanned:,} of the training split; flagged: "
          + ", ".join(f"item {i + 1}{' (the planted one)' if i == len(items) else ''}, {share[i]:.0%} of its words" for i in flagged))
    counts = multiple_choice(model, clean, eot)
    print(f"6 cloze     {len(clean)} clean items, 4 endings each, chance 0.250")
    for rule, (k, n) in counts.items():
        low, high = wilson(k, n)
        print(f"            {rule:26s} {k / n:.3f}  ({low:.3f}-{high:.3f})")

    # 7. Release (Module 11): safetensors, config.json, tokenizer files and the card, filled from the run's results
    best = max(counts, key=lambda rule: counts[rule][0])
    k, n = counts[best]
    low, high = wilson(k, n)
    card = model_card({
        "name": "Pretraining in Practice, Module 12: the CPU rehearsal", "cfg": cfg, "params": model.num_params(),
        "steps": tc.steps, "batch": tc.batch_size * tc.accum, "lr": tc.lr, "tc": tc,
        "hardware": f"DDP on {W} CPU processes (gloo), float32, {len(failures)} restarts",
        "use": "Teaching: a rehearsal of the 124M recipe, end to end. Not for generating text anyone relies on.",
        "task": "Cloze test from held-out sentences", "items": n, "flagged": len(flagged),
        "held_docs": len(val_docs), "held_tokens": final["tokens"],
        "data": "The first 2,000 documents of one FineWeb-Edu shard, 95% for training",
        "train_docs": len(train_docs), "train_tokens": len(data.train), "seen": tc.steps * tc.batch_size * tc.accum * cfg.context,
        "bpb": final["bpb"], "nats": final["loss"], "rule": best, "acc": k / n, "low": low, "high": high,
        "caveat": "A model of this size is near chance on standard benchmarks; judge it by held-out loss."})
    folder = os.path.join(root, "release")
    export(model, tok, folder, card)
    sizes = {name: os.path.getsize(os.path.join(folder, name)) for name in sorted(os.listdir(folder))}
    print("7 release   " + ", ".join(f"{name} {size:,} bytes" for name, size in sizes.items()))
    fresh, hf_cfg = load_exported(folder)
    with open(os.path.join(folder, "model.safetensors"), "rb") as f:
        weights, _ = read_safetensors(f.read())
    probe = torch.from_numpy(data.val[:8 * cfg.context].astype(np.int64).reshape(8, cfg.context))
    model.eval()
    fresh.eval()
    with torch.no_grad():
        ours = model(probe)
        same_logits = torch.equal(ours, fresh(probe))
    from tokenizers import Tokenizer
    reread = Tokenizer.from_file(os.path.join(folder, "tokenizer.json"))
    print(f"            reloaded from the files: logits identical {same_logits}; as transformers' Llama computes them, "
          f"within 1e-5: {(llama_logits(weights, hf_cfg, probe) - ours).abs().max().item() < 1e-5}; tokenizer ids "
          f"identical on every held-out document: {all(reread.encode(d['text']).ids == tok.encode(d['text']).ids for d in val_docs)}")
    with open(os.path.join(folder, "README.md")) as f:
        print(f.read())
```
```output
1 data      1,903 training documents, 3,818,871 tokens; 97 held out, 162,036 tokens, 402,835 bytes; vocabulary 1,024, end-of-text id 0
            one end-of-text per document: True; held-out token bytes add up to its text: True
2 launch    width 32, 2 blocks, 59,552 parameters, 405,504 FLOPs per token; DDP on 2 processes, B = b m W = 4 x 2 x 2 = 16 sequences of 64 tokens; 640 steps, warmup 64, decay from step 512; a checkpoint every 80 steps, the newest 3 kept
            the 124M model at full size: 123,587,328 parameters, 854,654,976 FLOPs per token; at initialisation, loss 10.95 on one held-out window of 1,024 tokens; ln V = 10.83, ln V + (0.02 sqrt d)^2 / 2 = 10.98
3 attempt 0 from step 0: failed in step 300: RuntimeError: injected fault: uncorrectable ECC error
            steps 241-298, logged by attempts 0 and 1, identical bit for bit: True
  attempt 1 from step 240: failed in step 432: Rollback: step 431 still flagged (gradient norm 4.12 is 5 times the median 0.78): back to step 400
            the alarm, at step 421: gradient norm 29.53 is 38 times the median 0.78; skipped: 64 micro-batches
  attempt 2 from step 400: finished step 640; checkpoints kept: step000480 step000560 step000640
  loss at step 1 6.94, ln V = 6.93
  step  64  loss 6.03  grad norm 0.20  lr 3.9e-03
  step 128  loss 5.62  grad norm 0.40  lr 3.9e-03  held-out 3.226 bits/byte
  step 192  loss 5.38  grad norm 0.63  lr 3.9e-03
  step 256  loss 4.99  grad norm 0.72  lr 3.9e-03  held-out 2.918 bits/byte
  step 320  loss 4.96  grad norm 0.71  lr 3.9e-03
  step 384  loss 4.85  grad norm 0.79  lr 3.9e-03  held-out 2.778 bits/byte
  step 448  loss 4.67  grad norm 0.78  lr 3.9e-03
  step 512  loss 4.60  grad norm 0.81  lr 3.9e-03  held-out 2.690 bits/byte
  step 576  loss 4.65  grad norm 0.83  lr 2.0e-03
  step 640  loss 4.46  grad norm 0.79  lr 3.1e-05  held-out 2.616 bits/byte
  spike rule, armed after step 128, in the finished run: at most 1.74 times the median gradient norm and 0.23 nats from the mean loss
4 held out  whole split, 161,984 tokens: 4.568 nats/token, 2.651 bits/byte
5 13-grams  255 items (254 from 91 held-out documents, 1 planted): 3,310 distinct 13-grams against the 1,512,713 of the training split; flagged: item 255 (the planted one), 95% of its words
6 cloze     254 clean items, 4 endings each, chance 0.250
            sum (acc)                  0.224  (0.177-0.280)
            per token                  0.260  (0.210-0.317)
            per character (acc_norm)   0.315  (0.261-0.374)
            pmi (acc_mutual_info)      0.390  (0.332-0.451)
7 release   README.md 1,740 bytes, config.json 553 bytes, model.safetensors 240,272 bytes, tokenizer.json 53,365 bytes, tokenizer_config.json 181 bytes
            reloaded from the files: logits identical True; as transformers' Llama computes them, within 1e-5: True; tokenizer ids identical on every held-out document: True
---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# Pretraining in Practice, Module 12: the CPU rehearsal

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), 2 layers, width 32, 2 heads,
vocabulary 1,024, context 64: 59,552 parameters. Trained with the code of Pretraining in
Practice, Module 12: 640 steps of 16 sequences, AdamW (0.9, 0.95) at a peak rate of 3.91e-03,
warmup-stable-decay, clipping at 1.0, z-loss 0.0001; DDP on 2 CPU processes (gloo), float32, 2 restarts. Licence: Apache 2.0.
## Intended use
Teaching: a rehearsal of the 124M recipe, end to end. Not for generating text anyone relies on.
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way multiple-choice test with a 95% Wilson interval.
## Evaluation data
Cloze test from held-out sentences: 254 items, after removing the 1 that share a 13-gram with the training data.
Held-out text: 97 documents set aside by a hash of their ids, 161,984 tokens.
## Training data
The first 2,000 documents of one FineWeb-Edu shard, 95% for training: 1,903 documents, 3,818,871 tokens; 655,360 tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use.
## Quantitative analyses
Held-out: 2.651 bits per byte (4.568 nats per token). Cloze test from held-out sentences, pmi (acc_mutual_info): 0.390
(0.332-0.451); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model was not tested for them.
## Caveats and recommendations
A model of this size is near chance on standard benchmarks; judge it by held-out loss.
```
:::

数据与模块 2 的一模一样，精确到最后一个词元：1,903 篇训练文档和 97 篇留出文档，每篇之后一个文本结束词元，留出词元的字节数加起来等于文本的字节数。在 CPU 上以完整大小构建的 124M 模型，具有模块 9 做计划时所用的 123,587,328 个参数和每词元 854,654,976 FLOPs，在演练自己词元的一个窗口上从 10.95 奈特开始，而公式给出 10.98；这只是用有效 id 检查了输出尺度，尚未验证 GPT-2 分词器，也不能保证重复性很强的输入会给出同样的值。小规模运行从 6.94 开始，而 $\ln1{,}024=6.93$。

崩溃的代价正如模块 8 所说：上一个检查点以来的工作。rank 1 在第 300 步的错误结束了第 0 次尝试，监督程序把两个 rank 都重新启动，第 1 次尝试从第 240 步的检查点恢复。第 0 次尝试的日志结束于第 298 步，比它实际做的工作少一步，因为每一步的数字是在下一步期间读取的。两次尝试共同记录的 58 步，损失、梯度范数和学习率完全一致。比对的是日志，未逐一核对参数。在本次实验中，检查点保存了权重、Adam 的矩、步数和数据加载器的两个整数，而在两个 rank 上，每个梯度是两个数之和，无论按什么顺序相加都相同，这就是这次运行在重启之后不需要舍弃传播的原因，而模块 8 的四个 rank 需要。在四个 rank 上重跑，重放的步就不再逐位相同；在两个 rank 上换用另外六个随机种子重跑，每次都逐位相同。

数据 bug 像在模块 10 中那样触发了规则。第 421 步，梯度范数跳到 29.53，是其中位数的 38 倍，告警打开；十步之后，数据仍是全零，梯度范数是中位数的 5 倍，监视机制让运行回滚。告警期间没有保存检查点，所以告警之前最新的检查点是第 400 步的，此后抽取的 64 个微批量，即第 401 到 432 步的微批量，被跳过。第 2 次尝试从那里恢复，没有再出现告警就跑完了，它健康的步最多是梯度范数中位数的 1.74 倍，与平均损失最多相差 0.23 奈特，远在规则的系数 4 和 0.5 奈特的范围之内。换用另外六个随机种子时，告警每次都在第 421 步打开，为中位数的 34 到 58 倍，运行回到第 400 步并跳过同样的 64 个微批量，健康的步保持在中位数的 2.37 倍和 0.30 奈特之内。在前 256 个留出窗口上，每字节比特数从第 128 步的 3.226 降到衰减开始的第 512 步的 2.690，再降到第 640 步的 2.616：衰减的 128 步改进了 0.074，与它之前以峰值学习率训练的 128 步的 0.088 大致相当，但前后两个阶段的比较无法分离出衰减本身的效果。要测量这项收益，可用模块 10 的配对分支。另外六个种子给出的衰减收益为 0.062 到 0.085，之前那些步的收益为 0.060 到 0.095。在全部 2,531 个完整留出窗口上（162,036 个词元中有 161,984 个目标词元），训练好的模型得每词元 4.568 奈特，每字节 2.651 比特。

评估在这个模型上重复了模块 11 的发现。13 元组检查发现了埋入的题目，此外什么也没有标出（换用其他种子生成题目时，它还会标出模块 11 在留出网页和训练网页上都发现过的那句医学免责声明）。在 254 道干净题目上，PMI 得分最高，为 0.390，区间为 0.332 到 0.451，远高于随机水平；按字符的区间为 0.261 到 0.374，只是勉强高于随机水平；按词元的得分在 0.260 左右，区间包含随机水平。换用另外六个种子重跑，PMI 仍是最好的规则，得 0.374 到 0.419，也是唯一一个区间每次都高于随机水平的规则；按字符和按词元各有两次高于随机水平。这对 124M 运行是一个提醒：它的 HellaSwag 得分在 30% 左右，只比随机水平高几个百分点，所以规则必须在运行之前固定，就像 llm.c 那样，并且要连同区间一起报告。导出的模型重新加载后 logits 完全相同，Hugging Face 计算 Llama 的方式与之相差不到 $10^{-5}$，分词器文件给出同样的 id，模型卡打印的每个数字都来自运行自己的结果：见过的 655,360 个词元，每字节 2.651 比特，PMI 的 0.390 及其区间，以及被剔除的那一道题。

这些结果用于探索。选出最高分规则和报告分数用的是同一批题。与模块 11 类似，macOS 上复跑时，PMI 少答对一道，254 道中答对 98 道（0.386，Wilson 区间为 0.328 到 0.447），打印的留出损失相同。

::: example 解读演练
$m=2$ 时，第 $s$ 步抽取第 $2(s-1)$ 和第 $2s-1$ 个微批量，所以第 840 到 863 个微批量就是第 421 到 432 步，回滚跳过了 $(432-400)\times2=64$ 个微批量。告警时的梯度范数是中位数的 $29.53/0.78\approx38$ 倍，最后一个被标出的步是 $4.12/0.78\approx5$ 倍。运行计算了第 1 到 299 步、第 241 到 432 步和第 401 到 640 步：用 731 步完成 640 步，59 步损失于崩溃，32 步损失于回滚，比平安无事的运行多 14.2%。最终保留的更新用了 $640\times16\times64=655{,}360$ 个目标词元。计入被丢弃的更新，完成的训练步共处理 $731\times1{,}024=748{,}544$ 个目标词元。PMI 的 0.390 是 254 道题中答对 99 道。safetensors 文件在 2,056 字节的文件头及其 8 字节的长度之后存放 $4\times59{,}552$ 字节的权重：共 240,272 字节。
```check
same(2*(421 - 1), 840)
same(2*432 - 1, 863)
same((432 - 400)*2, 64)
rounds(Rational(2953, 78), "38")
rounds(Rational(412, 78), "5")
same(299 + (432 - 240) + (640 - 400), 731)
same(299 - 240, 59)
same(432 - 400, 32)
same(640 + 59 + 32, 731)
rounds(Rational(731 - 640, 640)*100, "14.2")
same(640*16*64, 655360)
same(4*2*2, 16)
same(round(Rational(390, 1000)*254), 99)
rounds(Rational(99, 254), "0.390")
same(8 + 2056 + 4*59552, 240272)
same(298 - 241 + 1, 58)
rounds(Float("2.690") - Float("2.616"), "0.074")
rounds(Float("2.778") - Float("2.690"), "0.088")
rounds(log(1024), "6.93")
rounds(log(50304) + Rational(4, 10000)*768/2, "10.98")
```
:::

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 20](../llm/module_20_ZH.html#stages) 跟随大规模运行走过各个阶段，[用小规模运行挑选数据](../llm/module_20_ZH.html#ablations)，并[让运行持续下去](../llm/module_20_ZH.html#operations)；[模块 13](../llm/module_13_ZH.html#scoring) 给模型的答案打分，并[给得分加上区间](../llm/module_13_ZH.html#sure)；[模块 11](../llm/module_11_ZH.html#schedules) 解释那些让曲线在运行中途出现差别的调度；[模块 12](../llm/module_12_ZH.html#spikes) 解释规则所要发现的尖峰；[模块 8](../llm/module_08_ZH.html#contamination) 解释数据污染。[AI 系列模块 8](../ai/module_08_ZH.html#s13) 在一块 GPU 上运行一个小规模预训练作业，[运营一次长时间的运行](../ai/module_08_ZH.html#s11)，并[在运行中进行评估](../ai/module_08_ZH.html#s12)，[它的实验 2](../ai/module_08_ZH.html#lab2) 在 TinyStories 上预训练一个小 GPT。[AI 系统，模块 6](../ai-systems/module_06_ZH.html#mfu) 根据步时间计算 MFU，这正是运行当天的检查所读取的数字。[用 Triton 编写 GPU kernel，模块 6](../triton/module_06_ZH.html#logits) 逐个张量核对 eager 损失每个词元 $22V$ 字节的来由，并且不编译损失，而是写一个 kernel，一遍算出损失、z-loss 和它们的梯度，再[把输出层和它一起分块](../triton/module_06_ZH.html#chunked)，使任何时候只存在 103 MB 的 logits，而不是 6.59 GB。[它的综合项目模块 12](../triton/module_12_ZH.html#speed) 用一个开关把这个 kernel 以及 RMSNorm、SwiGLU 和注意力的 kernel 放进本课的模型，并在 H100 的屋顶线模型上核算一个训练步：eager 模式 220 ms，编译后 86 ms，使用按原样编写的这些 kernel 为 98 ms；它们赢得的主要是内存，每个微批量中编译后损失占用的 14.8 GB 降到 0.36 GB。在本系列中，[模块 2](module_02_ZH.html#loader) 制作了数据和可恢复的数据加载器，[模块 3](module_03_ZH.html#measure) 制作了快速的训练步和 FLOPs 统计，[模块 4](module_04_ZH.html#run) 给出了配方，[模块 5](module_05_ZH.html#ddp) 实现了数据并行，[模块 6](module_06_ZH.html#dcp) 实现了分布式检查点，[模块 8](module_08_ZH.html#alive) 实现了重启和飞行记录器，[模块 9](module_09_ZH.html#schedule) 制定了计划，[模块 10](module_10_ZH.html#spikes) 建立了监视和回滚，[模块 11](module_11_ZH.html#release) 完成了评估和发布，本课则把它们从头到尾运行一遍。

## 练习 {#exercises}

:::: exercise 解读一次冒烟测试 {#ex-12-1} ★
配方的一次冒烟测试记录的第一个损失为 10.97，第 10 到 100 步每步时间的中位数为 0.205 s，每块 GPU 的峰值内存为 52.3 GB，并在第 100 步写出了检查点。运行当天的检查哪些通过了？每块 GPU 每秒的词元数和 MFU 是多少？按这个速度，19,073 步需要多长时间？对照模块 9 的 USD 19 预算，它们的 GPU 小时要花多少钱？你首先看什么？
::: solution
第一个损失接近 10.98，52.3 GB 低于 72 GB：两项都通过，也已经保存检查点，但还要验证其完整性并测试恢复。速度没有通过。8 块 GPU 用 0.205 s 完成一步 524,288 个词元，即每块 GPU 每秒 319,688 个词元；按每词元 854,654,976 FLOPs 计，这是 989 TFLOP/s 的 27.6%，低于模块 9 的下限 32%。若中位数代表持续性能，19,073 步约需 3,910 s，即 65.2 分钟、8.69 GPU 小时，单是训练就要 USD 21.7，超过 USD 19 的预算。首先看模块 3 列出的那些：训练步是否经过编译（`TORCH_LOGS=graph_breaks,recompiles` 会显示计算图中断和重新编译），内存也指向这一点，因为 52.3 GB 接近按 eager 统计的 51.7 GB，而远离按编译统计的 38.8 GB；AdamW 是否融合；除了监视机制那一次晚一步的读取之外，是否还有别的东西每步都读取张量；然后用模块 3 的基准测试工具对几步做性能剖析。
```check
rounds(Rational(524288, 8)/Rational(205, 1000), "319688")
mfu1_ = Rational(524288, 8)/Rational(205, 1000)*f12_/(989*10**12)
rounds(mfu1_*100, "27.6")
holds(mfu1_ < Rational(32, 100))
rounds(19073*Rational(205, 1000), "3910")
rounds(19073*Rational(205, 1000)/60, "65.2")
rounds(19073*Rational(205, 1000)*8/3600, "8.69")
rounds(19073*Rational(205, 1000)*8/3600*Rational(5, 2), "21.7")
holds(19073*Rational(205, 1000)*8/3600*Rational(5, 2) > 19)
holds(Float("52.3") < 72)
holds(abs(Float("52.3") - Float("51.7")) < abs(Float("52.3") - Float("38.8")))
```
:::
::::

:::: exercise 每词元奈特数与每字节比特数 {#ex-12-2} ★★
build-nanogpt 的笔记本把 OpenAI 的 GPT-2 small 画在它的 FineWeb-Edu 验证分片上每词元 3.2924 奈特处。(a) 按样本中每个 GPT-2 词元 4.626 字节文本计，这是每字节多少比特？(b) llm.c 的运行在 FineWeb 上最终比同一个检查点低每词元 0.1528 奈特。如果配方的运行在 FineWeb-Edu 上最终也比它低这么多，模型卡上报告的每词元奈特数和每字节比特数各是多少？(c) 为什么这两个数都不能与演练的每字节 2.651 比特相对照？为什么 (a) 只是一个估计？
::: solution
(a) 一个 4.626 字节的词元为 3.2924 奈特，即每字节 $3.2924/(\ln2\times4.626)\approx1.027$ 比特。(b) 每词元 $3.2924-0.1528=3.1396$ 奈特，即每字节 0.979 比特。(c) 每字节比特数统一了单位，但还要对齐文本、边界和打分规则：演练的模型有 59,552 个参数，见过 655,360 个词元，它的留出文本是样本中的 97 篇文档，而不是验证分片。而且每词元 4.626 字节是样本的比例，来自一个分片的 2,000 篇文档；验证分片自己的比例（任何运行都可以用 `token_bytes` 统计出来）才给出精确的换算。同样的提醒也适用于 (b)：复现结果与 GPT-2 检查点之间的差距取决于数据，因为 GPT-2 是在 WebText 上训练的，而 FineWeb 和 FineWeb-Edu 都不是 WebText。
```check
bpt12_ = Rational(9985877, 2158735)
rounds(Float("3.2924")/(log(2)*bpt12_), "1.027")
rounds(Float("3.2924") - Float("0.152758"), "3.1396")
rounds((Float("3.2924") - Float("0.152758"))/(log(2)*bpt12_), "0.979")
```
:::
::::

:::: exercise 这次运行胜过 GPT-2 了吗？ {#ex-12-3} ★★★
假设按 llm.c 的规则，124M 运行在 HellaSwag 的 10,042 道验证题中答对 3,064 道，而 GPT-2 small 答对 2,967 道。(a) 给出两者的 95% Wilson 区间。它们重叠吗？(b) 把两个得分当作独立样本，差的 $z$ 是多少？(c) 在同一批题目上打分时，有 1,290 道题运行答对而 GPT-2 答错，有 1,193 道题运行答错而 GPT-2 答对。McNemar 检验 $z=(n_{10}-n_{01})/\sqrt{n_{10}+n_{01}}$ 给出什么结果？(d) 模型卡可以声称什么？（这些计数是为本练习编造的。）
::: solution
(a) 10,042 道中答对 3,064 道为 30.51%，Wilson 区间为 29.62% 到 31.42%；2,967 道为 29.55%，区间为 28.66% 到 30.45%。两者重叠。(b) 差为 0.97 个百分点，除以作为独立样本时的标准误 $\sqrt{p_1q_1/n+p_2q_2/n}$，得 $z\approx1.49$。(c) 答对题数之差为 $1{,}290-1{,}193=97$，与 $3{,}064-2{,}967$ 是同样的 97 道，但未做连续性校正的 McNemar 统计量只使用两模型一对一错的 2,483 道题：$z=97/\sqrt{2{,}483}\approx1.95$，略低于 1.96，按正态近似，双侧 $p$ 约为 0.0516。本例中两模型的答对指标呈正相关，因此配对使 $z$ 提高约 31%（[基础模型与预训练，模块 13](../llm/module_13_ZH.html#sure)）。(d) 报告实测的 30.5%（29.6% 到 31.4%）、对照的 29.55% 和 0.97 个百分点的差值。在双侧 5% 显著性水平下，检验既不能证明优于对照，也不能证明等效。汇总前要为两个模型保留题目 id 和逐题正误。当前脚本只保存合计数，无法由此还原配对计数。还应报告两个模型在相同未标记子集上的结果。
```check
def wil12_(k0_, n0_, z0_=Rational(196, 100)):
    c0_ = (Rational(k0_, n0_) + z0_**2/(2*n0_))/(1 + z0_**2/n0_)
    h0_ = z0_*sqrt(Rational(k0_, n0_)*(1 - Rational(k0_, n0_))/n0_ + z0_**2/(4*n0_**2))/(1 + z0_**2/n0_)
    return c0_ - h0_, c0_ + h0_
rounds(Rational(3064, 10042)*100, "30.51")
rounds(wil12_(3064, 10042)[0]*100, "29.62")
rounds(wil12_(3064, 10042)[1]*100, "31.42")
rounds(Rational(2967, 10042)*100, "29.55")
rounds(wil12_(2967, 10042)[0]*100, "28.66")
rounds(wil12_(2967, 10042)[1]*100, "30.45")
holds(wil12_(3064, 10042)[0] < wil12_(2967, 10042)[1])
rounds(Rational(3064 - 2967, 10042)*100, "0.97")
p1_, p2_ = Rational(3064, 10042), Rational(2967, 10042)
z1_ = (p1_ - p2_)/sqrt(p1_*(1 - p1_)/10042 + p2_*(1 - p2_)/10042)
rounds(z1_, "1.49")
same(1290 - 1193, 3064 - 2967)
same(1290 + 1193, 2483)
z2_ = Rational(97)/sqrt(2483)
rounds(z2_, "1.95")
holds(z2_ < Rational(196, 100))
rounds(erfc(z2_/sqrt(2)), "0.05")
rounds(z2_/z1_, "1.3")
rounds(Rational(3064, 10042)*100, "30.5")
rounds(wil12_(3064, 10042)[0]*100, "29.6")
rounds(wil12_(3064, 10042)[1]*100, "31.4")
```
:::
::::

## 自测 {#quiz}

```quiz
? 配方的一次冒烟测试在第 1 步记录到 10.98。这说明什么？
- [ ] 模型已经从数据中学到了一些东西
- [x] 这正是构建正确的模型在训练之前应当给出的值：$\ln V=10.83$ 加上标准差为 $0.02\sqrt{768}\approx0.554$ 的 logits 的方差的一半
- [ ] 学习率太低
> 动手计算的 124M 模型在一个留出窗口上从 10.95 开始，llm.c 的 GPT-2 日志从 11.0092 开始。第一个损失若为 7 或 15，就指向数据或模型的构建。

? 为什么训练脚本通常晚一步读取每一步的损失和梯度范数？
- [ ] 为了平滑记录的曲线
- [x] 先把两个标量的拷贝排在下一步之前，稍后再等待相应的事件，使拷贝有机会与其他工作重叠
- [ ] 因为损失每隔一步才做一次 all-reduce
> 主机必须等拷贝完成，才能读取锁页缓冲区。GPU 脚本在保存检查点及发布前都会先检查当前步。

? llm.c 的运行在 FineWeb 上最终为每词元 3.2722 奈特，配方的一次运行在它的 FineWeb-Edu 留出划分上最终为 3.25。配方胜过 llm.c 了吗？
- [ ] 是的，每词元低 0.02 奈特
- [x] 这两个数不可比：OpenAI 的 GPT-2 检查点本身在 FineWeb-Edu 上的得分就比在 FineWeb 上低 0.13
- [ ] 只有把两者都换算成每字节比特数之后才算
> 要在同样的词元上比较：在配方自己的留出划分上给 GPT-2 的检查点打分，再把运行与它相对照。每字节比特数能统一单位，但无法消除数据差异。
```
