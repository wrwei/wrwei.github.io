---
title: 单台机器上的数据
part: 1
minutes: 90
needs: [基础模型与预训练，模块 1](../llm/module_01_ZH.html)、[3](../llm/module_03_ZH.html) 和 [19](../llm/module_19_ZH.html)；本系列模块 1
lead: 把网页语料一次性转成磁盘上的词元，整篇留出文档，并把训练 batch 读回来，使恢复的训练看到的 batch 与原本会看到的完全相同。
goals:
  - 用 Hugging Face `tokenizers` 0.23.3 训练一个字节级 BPE 分词器，并把语料一次性存成内存映射的 `uint16` 词元，文档之间用文本结束词元分隔
  - 按文档 ID 的稳定哈希值整篇留出文档，在同一文本上用每字节比特数比较不同分词方案
  - 从检查点恢复数据加载器，并解释为什么随机抽取相当于一轮的窗口后，约 $1/e\approx37\%$ 的位置从未作为预测目标
---

模块 1 的模型在它自己的代码生成的句子上训练。真实的训练要读取语料：从各种长度的文档中切出的数十亿个词元（token），一个 batch 接一个 batch 地读回来，而且读取顺序不能被重启打乱。这项工作分为只做一次的部分和每一步都要做的部分。只做一次的是：训练分词器，把语料切成词元，存储起来，并把一部分文档留出（held-out）。每一步要做的是：从存储的词元中抽取一个由窗口组成的 batch，交给模型。本课在单台机器上构建这两部分，使用本系列的语料，即 FineWeb-Edu 的一个样本。相关的思想在基础模型与预训练中：字节对编码见[模块 3](../llm/module_03_ZH.html#bpe)，文本结束词元（end-of-text token）和文档边界见[模块 19](../llm/module_19_ZH.html#packing)，每字节比特数见[模块 1](../llm/module_01_ZH.html#loss)。本课讲的是工程：用哪个库、哪个版本，文件里存的是什么，划分如何进行，以及数据加载器（loader）必须保存什么。

## 磁盘上的词元 {#tokens}

本系列的语料是 [**FineWeb-Edu**](https://arxiv.org/pdf/2406.17557#page=8)（Penedo 等，2024）的一个样本：来自 Common Crawl 自 2013 年以来各次抓取、被分类器判定为具有教育价值的英文网页。Hugging Face 让 Llama 3 70B Instruct 按教育价值给某一次抓取中的 460,000 个网页打 0 到 5 分，用这些分数训练了一个分类器，并保留得分四舍五入后不低于 3 的网页，共 1.3 万亿个词元。文件 `fineweb-edu-sample.jsonl.gz` 包含该数据集 100 亿词元随机子集中的某一个文件 `sample/10BT/000_00000.parquet` 的前 2,000 篇文档：每行一个 JSON 对象，字段为 `id`、`url`、`score`（分类器给出的分数，在样本中从 2.52 到 4.59）和 `text`。[数据集说明](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu)指出，FineWeb-Edu 以开放数据共享署名许可协议（Open Data Commons Attribution License，ODC-By）v1.0 发布，其使用还受 Common Crawl 使用条款的约束。本系列按同样的条款再分发这个样本，并在 `data/DATA.md` 中注明出处，以便示例能离线运行。数据来源记录从第一天起就应该跟着词元走：发布的模型的数据卡要列出每个来源及其许可和条款（模块 11；[基础模型与预训练，模块 9](../llm/module_09_ZH.html#documentation)）。

这里的字节级 BPE 分词器用 Hugging Face 的 `tokenizers` 库训练。请安装项目指定的 `tokenizers==0.23.3`。[v1 迁移指南](https://huggingface.co/docs/tokenizers/main/en/migration)介绍了不同的 Python 接口。1.0.0 和 [1.0.1](https://pypi.org/project/tokenizers/1.0.1/) 均不含 `tokenizers.trainers` 模块。若要在 v1 中推理，[路线图](https://huggingface.co/docs/tokenizers/main/en/roadmap)建议先用 0.23 训练，再在 v1 中加载生成的 `tokenizer.json`，并调用 `tokenizer.compile()` 得到负责编码的 `CompiledTokenizer`。直接运行 `pip install tokenizers` 可能装到不兼容的版本。

`train_tokenizer` 沿用 GPT-2 的分词思路，重新学习词表，并为文本结束词元分配不同的 ID。

- `models.BPE()` 是模型，训练学习的就是它的合并规则（[基础模型与预训练，模块 3](../llm/module_03_ZH.html#bpe)）。
- `pre_tokenizers.ByteLevel(add_prefix_space=False)` 在任何合并之前做两件事。它用 GPT-2 的正则表达式把文本切成带前导空格的单词、`'s` 之类的缩写、数字、标点和连续的空白，使任何合并都不会跨越它们。它还把 UTF-8 文本的每个字节写成 256 个可见字符之一，即 GPT-2 的映射表，其中空格显示为 `Ġ`，换行显示为 `Ċ`。`add_prefix_space=False` 阻止它像默认那样在第一个单词前加一个空格，从而使解码能还原出完全相同的文本；`decoders.ByteLevel()` 则撤销这个映射。
- `trainers.BpeTrainer(vocab_size=8192, ...)` 把所有东西都算在词表大小之内。`initial_alphabet=pre_tokenizers.ByteLevel.alphabet()` 把全部 256 个字节放进词表，即使训练文本缺少其中一些也是如此，这样任何文本都能编码；`special_tokens=[EOT]` 让 `<|endoftext|>` 的 id 为 0，这是一个任何合并都不会产生的词元。于是剩下 8,192 − 257 = 7,935 个合并。

只用训练文档训练分词器。计入文本结束词元后，样本中每个训练词元对应 3.921 字节，每个留出词元对应 3.834 字节。换算成每字节词元数，留出文本高出 2.3%。文档构成也会影响这一比率。在本次实验中，用一个或四个线程重复训练得到的 `tokenizer.json` 相同。8,192 个 ID 中有 87 个从未出现在训练词元流里。其中 70 个是字节符号，例如未用到的控制字符以及合法 UTF-8 编码不会使用的 0xC0、0xC1 和 0xF5 到 0xFF。另有 17 个是被更长词元吸收的合并片段，例如 `Ġinclud`。对应的嵌入行不会从输入查表操作获得梯度。默认解码器将嵌入与输出投影绑定，因此 softmax 损失仍能更新这些行。用 `tok.save` 把分词器和词元文件保存在一起。加载器读入的 ID 和发布的模型都依赖于这套映射。

`encode_to_file` 调用 `encode_batch`，可在 Rust 中并行编码文档。它在每篇文档末尾追加一个文本结束 ID，再通过 `np.memmap` 写入 `uint16` 文件，每个 ID 占 2 字节。返回的数组以只读方式做**内存映射**（memory mapping）。操作系统可以按需调入数据页、预读并在进程间共享缓存页。读取已缓存的窗口无须访问磁盘，未命中缓存时仍可能很慢。准备数据时，编码结果会暂存在内存中，处理大语料时可分批编码。nanoGPT 把结束标记放在文档末尾，llm.c 放在开头。两种约定都能标出跨文档窗口里的分界。本项目允许跨文档注意力（[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing)）。

这里有一个陷阱。默认情况下，`tokenizers` 会在输入的任何位置识别特殊词元的文本，所以一个含有字符 `<|endoftext|>` 的网页（讲语言模型的网页就会有）在编码后，中间会出现文本结束 id：一个虚假的文档边界。nanoGPT 和 llm.c 用 tiktoken 的 `encode_ordinary` 编码 GPT-2 的词元，它会忽略特殊词元。这里 `encode_to_file` 在编码文档时设置分词器的 `encode_special_tokens`，这个设置名不副实：它把特殊词元的文本当作普通文本编码，于是只有追加的那个 id 表示文档的结束。样本中没有这样的字面文本。动手计算分别核对训练集和验证集中的标记总数与文档数。由于每篇文档末尾都已追加一个标记，若出现额外的标记，核对就会失败。

`uint16` 能表示 0 到 65,535 的编号。若编号从零开始且连续，词表最多可有 65,536 个词元，存储开销是 `int32` 的一半、`int64` 的四分之一。本项目的 8,192 个编号需要 13 位。GPT-2 的 50,257 个词元也能存下，即使为模块 9 中 50,304 行的模型预留 47 个填充编号，仍有 15,232 个值可用。对于 Llama 3 这样约有 128,000 个词元的词表，改用 `uint32`，文件大小翻倍。`encode_to_file` 针对本例的连续编号，用断言检查词表上限。在生产环境中，缩窄类型之前应显式检查实际编号范围，因为 Python 可以禁用断言，而 NumPy 的 `astype(np.uint16)` 会把 70,000 转换成 4,464。读取时，将每个批次转换为 `int64`。[`nn.Embedding`](https://docs.pytorch.org/docs/2.16/generated/torch.nn.Embedding.html) 接受 `int32` 或 `int64` 索引。[`F.cross_entropy`](https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html) 对这里的类别索引目标要求使用 `int64`。

::: example 词元文件里存了什么
样本的 2,443,794 个训练词元和 105,081 个验证词元共 2,548,875 个。每个 2 字节，共占 5,097,750 字节，是 9,985,877 字节文本的 51.0%，即每个词元对应 3.918 字节文本；动手计算中的 `train.bin` 和 `val.bin` 分别为 4,887,588 和 210,162 字节。如果用模型做索引的类型 `int64` 存储，它们要占 20,391,000 字节。8,192 个 id 就是 $2^{13}$ 个。124M 模型的 50,304 个 id 比 GPT-2 的 50,257 个多 47 个，在 `uint16` 的 65,536 个值中留下 15,232 个不用。回绕的类型转换就是模 $2^{16}$ 的算术：$70{,}000-65{,}536=4{,}464$。
```check
tok_total_ = 2443794 + 105081
same(tok_total_, 2548875)
same(2*tok_total_, 5097750)
rounds(Rational(2*tok_total_, 9985877)*100, "51.0")
rounds(Rational(9985877, tok_total_), "3.918")
same(2*2443794, 4887588)
same(2*105081, 210162)
same(8*tok_total_, 20391000)
same(2**13, 8192)
same(50304 - 50257, 47)
same(2**16 - 50304, 15232)
same(70000 % 2**16, 4464)
holds(50304 <= 2**16 and 128000 > 2**16)
rounds(Rational(9583042, 2443794)/Rational(402835, 105081) - 1, "0.023")
same(8192 - 257, 7935)
```
:::

默认情况下，`prepare_data` 会新建临时目录，并在程序正常退出时清理。要保留文件，请先创建目标目录。准备数据的步骤只需运行一次，再次运行会覆盖原文件。

```python norun
# Prepare once and keep the files; every later run maps them
data = prepare_data(out_dir="data")                      # data/train.bin and data/val.bin
data.tokenizer.save("data/tokenizer.json")              # the ids mean nothing without it

# in every training run, a new process:
tok = Tokenizer.from_file("data/tokenizer.json")
train = np.memmap("data/train.bin", dtype=np.uint16, mode="r")
val = np.memmap("data/val.bin", dtype=np.uint16, mode="r")
nbytes = token_bytes(tok)                                # and the validation text's bytes are nbytes[val].sum()
```

[nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/data/openwebtext/prepare.py) 用 `data/openwebtext/prepare.py` 和 GPT-2 的分词器编码 OpenWebText。从 8,013,769 篇文档中按 0.0005 的比例留出 4,007 篇。其报告的 `train.bin` 含 9,035,582,198 个 `uint16` ID，无文件头，共 18.1 GB。`get_batch` 为每个批次重新映射文件。[llm.c](https://github.com/karpathy/llm.c/blob/master/dev/data/fineweb.py) 的 `dev/data/fineweb.py` 默认将词元写成每个最多 1 亿词元的**分片**（shard）。首个分片用于验证。每个[文件头](https://github.com/karpathy/llm.c/blob/master/dev/data/data_common.py)有 256 个 `int32` 值（1,024 字节），其中包括魔数、版本和词元数。GPT-2 使用魔数 20240520、版本 1 和 `uint16`。Llama 3 使用魔数 20240801、版本 7 和 `uint32`。若机器字节序与文件一致，本项目的 `Loader` 可直接读取 GPT-2 分片。模型须使用相同的 ID 映射和足够大的词表。

```python norun
# One of llm.c's shards: 256 int32 values of header, then the tokens (dev/data/data_common.py)
header = np.fromfile(path, dtype=np.int32, count=256)
assert header[0] == 20240520 and header[1] == 1         # GPT-2 tokens as uint16 (Llama 3: 20240801, 7, uint32)
tokens = np.memmap(path, dtype=np.uint16, mode="r", offset=1024, shape=(int(header[2]),))
loader = Loader(tokens, batch_size=16, context=1024)
```

若每个 ID 占 2 字节，1.3 万亿个词元共占 2.6 TB，相当于 13,000 个完整的 llm.c 分片。样本的 9,985,877 字节对应约 216 万个 GPT-2 词元。若每个词元同样对应 4.6 字节，全部文本约占 6.0 TB。按作者在四个核上测得的 7.4 MB/s 计算，编码约需九天。若能理想地线性扩展到一千个核，则约需一小时，尚未计入存储、协调等开销。存储访问延迟较高时，可以先打乱分片顺序，再在缓冲区内打乱记录。恢复时需要保存分片编号、片内偏移量以及重建打乱顺序所需的状态。

```check
same(9035582198*2, 18071164396)
rounds(Float(9035582198*2)/10**9, "18.1")
rounds(Rational(5, 10000)*8013769, "4007")
same(256*4, 1024)
rounds(Float("1.3e12")*2/10**12, "2.6")
same(Rational(13, 10)*10**12/10**8, 13000)
bpt_gpt2_ = Rational(9985877, 2160000)
rounds(bpt_gpt2_, "4.6")
text_tb_ = Rational(13, 10)*10**12*bpt_gpt2_
rounds(text_tb_/10**12, "6.0")
rounds(Rational(9985877, 135)/10**4, "7.4")
rate_ = Rational(9985877*100, 135)
rounds(text_tb_/rate_/86400, "9")
rounds(text_tb_/(1000*rate_/4)/3600, "0.9")
```

## 留出划分与每字节比特数 {#split}

留出评估要回答的是模型对新文档的预测能力。每隔二十个窗口留出一个，可能把同一篇文档的相邻段落分别放入训练集和验证集。重叠窗口甚至会让同一位置的目标词元同时出现在两边。应在分词前**按文档划分**。这样同一文档 ID 不会跨越划分，不过 ID 不同的近重复文档仍可能造成泄漏。nanoGPT 按文档划分 OpenWebText。像 llm.c 那样留出首个分片，可能切开跨越分片边界的文档。

`split_documents` 在 $\text{crc32}(\text{id})/2^{32}<0.05$ 时留出一篇文档，判断只依据其 id 的哈希。这使划分是确定性的，每台机器、每次重新运行都得到同样的划分。由于它一次只看一篇文档，它不依赖于语料的顺序或大小：后来加入的文档永远不会让已有的文档换到划分的另一侧。nanoGPT 使用的带随机种子的打乱具有第一个性质，但没有后两个，因为加入文档会改变排列。Python 内置的 `hash` 连第一个性质都不满足：除非设置了 `PYTHONHASHSEED`，否则 Python 在每个进程中都会给字符串的哈希加上一个随机盐值，所以用它做的划分每次运行都会变。留出文档的比例接近 5%，而不是恰好 5%：2,000 篇中有 97 篇。

::: example 在划分的哪一侧
第一篇留出文档是语料中的第 21 篇，`<urn:uuid:8026eb8e-2045-4425-bfb5-1eb355f7472a>`。它的 CRC-32 是 102,289,864，$102{,}289{,}864/2^{32}\approx0.0238<0.05$，所以它被留出，无论是在这个语料中还是在任何包含它的其他语料中。第一篇文档的 CRC-32 是 2,599,919,716，即 $2^{32}$ 的 0.605：属于训练数据。若假设每篇文档以 0.05 的概率独立地被留出，2,000 篇文档平均留出 $2{,}000\times0.05=100$ 篇，标准差为 $\sqrt{2{,}000\times0.05\times0.95}\approx9.7$，所以 97 并不出奇。动手计算中前 1,000 篇文档有 46 篇进入验证集，全都在那 97 篇之中。
```check
import zlib
same(zlib.crc32(b"<urn:uuid:8026eb8e-2045-4425-bfb5-1eb355f7472a>"), 102289864)
rounds(Rational(102289864, 2**32), "0.0238")
holds(Rational(102289864, 2**32) < Rational(5, 100))
same(zlib.crc32(b"<urn:uuid:0d8a309d-25c5-405d-a08a-c11239f0d717>"), 2599919716)
rounds(Rational(2599919716, 2**32), "0.605")
same(2000*Rational(5, 100), 100)
rounds(sqrt(2000*Rational(5, 100)*Rational(95, 100)), "9.7")
holds(abs(97 - 100) < sqrt(95))
```
:::

同一段文本若切成较长的词元，通常需要预测的次数就少。因此用每词元奈特数比较不同分词器可能产生误导（[基础模型与预训练，模块 1](../llm/module_01_ZH.html#loss)）。**每字节比特数**（bits per byte，BPB）提供了共同的计量单位。比较时应使用相同的文本和边界规则，并尽量匹配上下文。这里对每种分词器给出的一种编码计分，编码不同，损失也可能不同。
$$
\mathrm{BPB}=\frac{\sum_t\ell_t}{\ln 2\,\sum_t b_t}.
$$
其中 $\ell_t$ 为目标 $t$ 上以奈特计的损失，$b_t$ 为它代表的文本字节数。`token_bytes` 统计字节级表示中的字符数，每个字符对应一个原始字节。文本结束词元对应零字节，预测它的损失仍计入总损失。全部验证词元对应 402,835 字节。默认情况下，`evaluate` 从词元流开头选取最多 64 个完整窗口。各窗口的目标区间互不重叠。首个词元只提供上下文，末尾不完整的窗口不计分。比较时要保证计分的目标字节相同，且字节数非零。

**均匀基线**（uniform baseline）给 $V$ 个 ID 各分配概率 $1/V$，因此每词元损失为 $\ln V$ 奈特，8,192 个 ID 时为 9.011。**一元基线**（unigram baseline）先把每个词元在训练集中的计数加一，再归一化。即使训练中未出现的词元也有正概率。整个验证集上的得分为每词元 7.269 奈特，即每字节 2.735 比特。模型得分接近这条基线，说明它在所测目标上的整体优势很小。先检查目标是否正确错开了一位、掩码是否正确，再判断模型如何利用上下文。

::: example 手算每字节比特数
训练 40 步后，动手计算中的微型模型在前 4,096 个验证目标上的得分为每词元 7.487 奈特，这些目标共 17,071 字节，所以每字节比特数为 $7.487\times4{,}096/(\ln2\times17{,}071)\approx2.592$。整个验证划分上的均匀基线是每词元 $\log_2 8{,}192=13$ 比特，验证划分有 105,081 个词元、402,835 字节，所以它的每字节比特数为 $13\times105{,}081/402{,}835\approx3.391$。词元更长的分词器会把同样的字节切成更少的词元，所以一个按字节算同样好的模型，按词元算的奈特数会更高：换算关系是每词元奈特数 $=$ 每字节比特数 $\times\ln2\times$ 每词元字节数；按此换算，一元基线为每词元 $2.735\times\ln2\times3.834\approx7.27$ 奈特，正是动手计算中的 7.269。
```check
rounds(Float("7.487")*4096/(log(2)*17071), "2.592")
same(log(8192, 2), 13)
rounds(log(8192), "9.011")
rounds(Rational(13*105081, 402835), "3.391")
rounds(Float("2.735")*log(2)*Float("3.834"), "7.27")
holds(abs(Float("7.269")/(log(2)*Rational(402835, 105081)) - Float("2.735")) < Float("0.001"))
```
:::

## batch 与精确恢复 {#loader}

`Loader.next_batch` 从所有合法起点中均匀抽取 batch 中每个序列的起点，在每个起点处切出一个 $T+1$ 个词元的窗口，把窗口转换成 `int64`，然后返回每个窗口的前 $T$ 个词元作为输入、后 $T$ 个作为目标，也就是错开一位的同样的词元，和模块 1 一样。窗口不理会文档边界：一个窗口可能包含一篇文档的结尾、一个文本结束词元和下一篇文档的开头。这就是[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing) 中的拼接，只是在随机偏移处切开。

有放回抽样即使抽取相当于一轮的窗口也会漏掉一些位置。设有 $n>T$ 个词元，从零开始编号。合法起点共有 $n-T$ 个。起点为 $s$ 的窗口预测位置 $s+1$ 至 $s+T$。恰有 $\min(j,n-j,T,n-T)$ 个起点会把位置 $j$ 纳入预测目标。因此位置零永远不是目标。对于内部位置 $T\le j\le n-T$，每次命中的概率为 $T/(n-T)$。独立抽取 $k$ 次后，该位置仍未命中的概率为
$$
\Bigl(1-\frac{T}{n-T}\Bigr)^{k}\approx e^{-kT/n},
$$
近似式适用于 $T\ll n$ 且 $kT$ 与 $n$ 同量级的情况。当 $kT\approx n$ 时，内部位置的命中次数近似服从均值为一的泊松分布。一次也没命中的概率约为 $1/e\approx37\%$，恰好一次的概率也差不多。边界位置很少，对平均比例影响很小。从 1.3 万亿个词元中抽取 100 亿个训练目标时，大多数位置最多命中一次。练习 2.3 演示怎样打乱窗口顺序，避免在同一轮内重复预测同一位置。

::: example 相当于一轮的随机窗口
训练划分有 $n=2{,}443{,}794$ 个词元。每个 batch 16 个窗口，每个窗口 $T=128$ 个目标，一轮的量是 $\lfloor n/2{,}048\rfloor=1{,}193$ 个 batch，即 19,088 个窗口、2,443,264 个目标。一个内部位置被一个窗口漏掉的概率是 $1-128/2{,}443{,}666$，被所有窗口都漏掉的概率是 $0.368$，所以预计约 36.8% 的位置从未成为目标；一个词元被命中的次数接近均值为 1 的泊松分布，所以 36.8% 恰好成为目标一次，$1-2/e\approx26.4\%$ 不止一次。动手计算统计出的是 36.9%、36.9% 和 26.2%。三轮的量仍会漏掉 $e^{-3}\approx5.0\%$。
```check
n_tr_ = 2443794
same(floor(Rational(n_tr_, 16*128)), 1193)
same(1193*16, 19088)
same(1193*16*128, 2443264)
same(n_tr_ - 128, 2443666)
p_miss_ = (1 - Rational(128, n_tr_ - 128))**19088
rounds(p_miss_, "0.368")
rounds(19088*Rational(128, n_tr_ - 128)*(1 - Rational(128, n_tr_ - 128))**19087, "0.368")
rounds(exp(-1), "0.368")
rounds(1 - 2*exp(-1), "0.264")
rounds(exp(-3), "0.050")
```
:::

数据加载器的位置，即**数据加载器状态**（loader state），就是它的随机数生成器的状态。一次停止后又重启的训练，必须从生成器停下的地方抽取下一个 batch，否则它训练所用的数据就与它所延续的训练不同。`Loader.state_dict` 返回 `self.rng.bit_generator.state`，`save_checkpoint` 把它与权重、优化器状态、步数和 torch 的随机状态一起保存：这正是[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations) 为检查点本身列出的内容，配置、分词器和数据清单则保存在它旁边。有三个细节决定这样做能否奏效。

- **保存完整状态。** [NumPy 的 PCG64](https://numpy.org/doc/stable/reference/random/bit_generators/pcg64.html) 保存一个 128 位状态和一个 128 位增量。它还可能缓存一次 64 位抽样中尚未用掉的 32 位（`has_uint32` 和 `uinteger`）。本例在第 37 步恰好有这部分缓存。若将其丢弃，后续批次都可能改变。
- **使用简单类型保存。** [PyTorch 的受限加载方式](https://docs.pytorch.org/docs/2.16/notes/serialization.html#torch-load-with-weights-only-true) `torch.load(..., weights_only=True)` 可以读入这里的 PCG64 状态。它由字符串和整数构成的嵌套字典表示。经 pickle 序列化的 NumPy `Generator` 不在默认允许列表内。
- **恢复读取位置。** 用初始种子重建本课的加载器会重放最初的批次。[nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/train.py) 用 1337 加进程编号作为 torch 的种子。`get_batch` 使用这个生成器，但检查点没有保存其状态，因此重启后无法保证接上原来的批次序列。评估等环节的随机抽样也会影响该序列。llm.c 保存分片、读取位置及打乱顺序所需的状态。

数据加载器也可以不保存任何状态：让每一步的 batch 成为步数的函数（检查点本来就保存步数），PaLM 的数据流水线就是这样做的（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations)）；`np.random.default_rng([seed, step])` 为每一步提供一个自己的生成器。

数据并行时，各进程（rank）抽取同一组全局起点，只保留自己的切片（模块 5）。若全局批量大小不变且能被新的进程数整除，恢复相同的生成器状态就能重现原来的全局批次。模块 6 从四个进程改为两个。这并不保证分布式更新的数值结果完全一致。[TorchTitan 的 ParallelAwareDataloader](https://github.com/pytorch/torchtitan/blob/main/torchtitan/components/dataloader.py) 则按数据并行进程保存迭代器状态，在恢复这份状态前核对数据并行度。

在作者的文件缓存测试中，组装 16 个长度为 129 的窗口用时 0.06–0.07 ms，相当于每秒约 3,000 万个输入词元。这个速度约为默认模型单线程训练速度（每秒 3,300–4,200 个词元，模块 3）的 7,000 至 10,000 倍。模块 9 假设 H100 的 MFU 为 40%，每块 GPU 每秒处理 462,877 个词元。因此每步处理 64 条长度为 1,024 的序列约需 0.142 s。这里组装这样一个批次用时 0.23–0.25 ms，不到估算单步时间的 0.2%，未计数据传输。**锁页内存**（pinned memory）让主机内存页常驻。配合使用 `pin_memory()` 和 `non_blocking=True`，主机可以在复制期间继续工作。要让[复制与独立的 GPU 计算重叠](https://docs.pytorch.org/tutorials/intermediate/pinmem_nonblock.html)，还需要不同的执行流和相应的硬件支持。下方代码只用了一个流。若流水线较慢，可以考虑增加工作进程和预取（[AI 系统，模块 3](../ai-systems/module_03_ZH.html#feeding)）。

```check
same(16*128, 2048)
holds(29*10**6 < 2048/Rational(7, 100000) < 2048/Rational(6, 100000) < 35*10**6)
holds(6900 < 2048/Rational(7, 100000)/4200 < 7100)
holds(10000 < 2048/Rational(6, 100000)/3300 < 10500)
same(64*1024, 65536)
rounds(Rational(65536, 462877), "0.142")
holds(Rational(25, 100)/142 < Rational(2, 1000))
```

```python norun
# On a GPU: the same Loader; the copy to the device runs asynchronously from pinned memory (as in nanoGPT)
loader = Loader(np.memmap("data/train.bin", dtype=np.uint16, mode="r"), batch_size=64, context=1024)
x, y = loader.next_batch()
x, y = x.pin_memory().to("cuda", non_blocking=True), y.pin_memory().to("cuda", non_blocking=True)

# How long the loader takes on your machine (timings vary from run to run; checked output prints none)
t0 = time.perf_counter()
for _ in range(2000):
    loader.next_batch()
print(f"{(time.perf_counter() - t0) / 2000 * 1e3:.3f} ms per batch")
```

::: compute 词元、划分与精确恢复
准备样本：按文档划分，在训练划分上训练分词器，把两个划分写成 `uint16` 文件，并做检查。然后测试划分规则，计算均匀基线和一元基线的得分，统计一轮量的随机窗口覆盖了多少，检查四个 rank 的切片能拼成单进程的 batch，并从检查点文件恢复一个数据加载器再取 100 个 batch，分别采用还原、用随机种子重建、只还原一半状态三种方式。最后，把微型模型训练 40 步，在第 20 步保存检查点，在新构建的、权重不同且随机种子不同的对象中恢复它，并做比较。第一段代码是项目的数据代码，其中 `encode_to_file` 对字面出现的文本结束字符串的处理如上所述，这是本课的修正，现已并入 `core.py`。第二段是项目的模型和训练代码，与项目的核心代码相同，只是去掉了模块 5 使用的多进程辅助函数；本课用到其中报告每字节比特数的 `evaluate`，以及携带数据加载器状态的 `save_checkpoint` 和 `load_checkpoint`。第三段是实验。
```python
import atexit
import contextlib
import gzip
import json
import math
import os
import shutil
import tempfile
import time
import zlib
from dataclasses import dataclass

import numpy as np
import torch
import torch.distributed as dist
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

torch.set_num_threads(1)   # reduce thread-count variation; results can still depend on hardware and libraries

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
    Uses tokenizers 0.23.3. Versions 1.0.0 and 1.0.1 lack the Python trainer API."""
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
        """Gaussian (std 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L) to limit variance growth with depth at initialisation.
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
    which encourages a softmax log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


@torch.no_grad()
def generate(model, idx, n_new, temperature=1.0, top_k=None, seed=0):
    """Append n_new tokens to idx (batch, length), each drawn from the model's distribution at the last
    position, with the logits divided by the temperature and, if top_k is set, scores at or above the kth largest."""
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
    min_lr_ratio: float = 0.0   # target rate as a share of lr; WSD reaches it just beyond the last update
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
    at every step. A tied output can give a row gradients even when its ID is absent from the inputs.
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
    seconds since start; the update ratio is measured on logging steps only. Printed lines omit
    timings, which vary from run to run. Numerical results can also depend on the hardware and libraries."""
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
    per token, and bits per byte (total bits divided by the bytes of the scored targets).
    max_windows=None scores all complete windows, omitting the first token and any incomplete tail."""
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
    """Resume this CPU run in the same configuration: weights, optimiser moments, the step (which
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
```
```python
from tokenizers import Tokenizer, pre_tokenizers

# --- tokens on disk
data = prepare_data()            # split by document, train the tokenizer on the training split, write both files
tok, eot = data.tokenizer, data.tokenizer.token_to_id(EOT)
V = tok.get_vocab_size()
docs = read_documents()
train_docs, val_docs = split_documents(docs)
train_bytes = sum(len(d["text"].encode("utf-8")) for d in train_docs)
print(f"corpus      {len(docs):,} documents, {sum(len(d['text']) for d in docs):,} characters, "
      f"{train_bytes + data.val_bytes:,} bytes of UTF-8; scores {min(d['score'] for d in docs):.2f} to "
      f"{max(d['score'] for d in docs):.2f}")
print(f"split       training {len(train_docs):,} documents ({train_bytes:,} bytes), "
      f"validation {len(val_docs):,} ({data.val_bytes:,} bytes)")
byte_ids = {tok.id_to_token(i) for i in range(1, 257)} == set(pre_tokenizers.ByteLevel.alphabet())
print(f"tokenizer   {V:,} ids: end-of-text {eot}, the 256 byte symbols 1-256 ({byte_ids}), {V - 257:,} merges "
      f"257-{V - 1}; the longest token is {data.token_bytes.max()} bytes")
unused = np.flatnonzero(np.bincount(data.train, minlength=V) == 0)
print(f"unused ids  {len(unused)} never occur in the training tokens: {np.sum(unused <= 256)} byte symbols and "
      f"{np.sum(unused > 256)} merges, such as {tok.id_to_token(int(unused[unused > 256][0]))}")
print(f"tokens      training {len(data.train):,}, validation {len(data.val):,}; {data.train.dtype}, "
      f"{data.train.itemsize} bytes each; largest id {int(data.train.max()):,}")
print(f"on disk     train.bin {os.path.getsize(data.train.filename):,} bytes, val.bin "
      f"{os.path.getsize(data.val.filename):,} bytes")
print(f"bytes/token training {train_bytes / len(data.train):.3f}, validation {data.val_bytes / len(data.val):.3f} "
      f"(end-of-text tokens counted, 0 bytes each)")
first = data.val[:int(np.argmax(data.val == eot))]            # the first validation document's tokens
print(f"first validation document, {len(first)} tokens: " + " | ".join(tok.id_to_token(int(i)) for i in first[:14]))
folder = tempfile.mkdtemp(prefix="module02-")
atexit.register(shutil.rmtree, folder, ignore_errors=True)
tok.save(os.path.join(folder, "tokenizer.json"))              # the token files mean nothing without it
reloaded = Tokenizer.from_file(os.path.join(folder, "tokenizer.json"))
print("checks      one end-of-text per document:", int((data.train == eot).sum()) == len(train_docs)
      and int((data.val == eot).sum()) == len(val_docs),
      "| validation token bytes = its UTF-8 bytes:", int(data.token_bytes[data.val].sum()) == data.val_bytes,
      "| decodes to the text:", tok.decode(first.tolist()) == val_docs[0]["text"],
      "| reloaded tokenizer gives the same ids:", reloaded.encode(val_docs[0]["text"]).ids == first.tolist())
page = "Models end each document with <|endoftext|> in their training data."
default = tok.encode(page).ids.count(eot)
tok.encode_special_tokens = True
as_text = tok.encode(page).ids.count(eot)
tok.encode_special_tokens = False
print(f"literal     a text containing '{EOT}': {default} end-of-text id by default, {as_text} with encode_special_tokens")

# --- the split: by document, by a hash of each id
for d in (docs[0], val_docs[0]):
    h = zlib.crc32(d["id"].encode())
    print(f"hash        document {docs.index(d) + 1} {d['id']}: crc32 {h:,}, {h / 2**32:.4f} of 2**32, "
          + ("validation" if h / 2**32 < 0.05 else "training"))
val_ids = {d["id"] for d in val_docs}
order = np.random.default_rng(0).permutation(len(docs))
print("split rule  the same validation documents after shuffling the corpus:",
      {d["id"] for d in split_documents([docs[i] for i in order])[1]} == val_ids,
      f"| the first 1,000 documents put {len(split_documents(docs[:1000])[1])} in validation, all among the {len(val_ids)}:",
      {d["id"] for d in split_documents(docs[:1000])[1]} <= val_ids)

# --- baselines in bits per byte on the validation split
counts = np.bincount(data.train, minlength=V) + 1.0           # token frequencies in training, add-one
unigram = -np.log(counts / counts.sum())[data.val].sum()       # nats over the validation tokens
print(f"baselines   uniform over {V:,} ids: {math.log(V):.3f} nats/token, "
      f"{math.log2(V) * len(data.val) / data.val_bytes:.3f} bits/byte; unigram: {unigram / len(data.val):.3f} "
      f"nats/token, {unigram / math.log(2) / data.val_bytes:.3f} bits/byte")

# --- the sampler: how much of the data one epoch's worth of random windows covers
B, T = 16, 128
n, steps = len(data.train), len(data.train) // (B * T)
rng = np.random.default_rng(0)
starts = np.concatenate([rng.integers(0, n - T, B) for _ in range(steps)])   # as Loader.next_batch draws them
seen = np.zeros(n + 1, dtype=np.int64)
np.add.at(seen, starts + 1, 1)                                 # a window's targets are tokens s+1 to s+T
np.add.at(seen, starts + T + 1, -1)
seen = np.cumsum(seen)[:n]
print(f"coverage    {steps:,} batches of {B} x {T} = {steps * B * T:,} targets: never a target {np.mean(seen == 0):.1%}, "
      f"once {np.mean(seen == 1):.1%}, twice or more {np.mean(seen >= 2):.1%}")

# --- four ranks draw the same global batch and keep their slices
one = Loader(data.train, B, T, seed=0)
ranks = [Loader(data.train, B, T, seed=0, rank=r, world_size=4) for r in range(4)]
print("ranks       4 ranks' slices make one process's batch, 10 batches running:",
      all(torch.equal(one.next_batch()[0], torch.cat([r.next_batch()[0] for r in ranks])) for _ in range(10)))

# --- the loader's position in a checkpoint: the next 100 batches
loader = Loader(data.train, B, T, seed=0)
batches = [loader.next_batch() for _ in range(37)]            # 37 steps of a run
torch.save({"loader": loader.state_dict(), "step": 37}, os.path.join(folder, "loader.pt"))
batches += [loader.next_batch() for _ in range(100)]          # what the run would see next
saved = torch.load(os.path.join(folder, "loader.pt"), weights_only=True)["loader"]
resumed = Loader(data.train, B, T, seed=12345)                # another seed: the state must overwrite it
resumed.load_state_dict(saved)
reseeded = Loader(data.train, B, T, seed=0)                   # a restart that rebuilds the loader instead
half = Loader(data.train, B, T, seed=12345)                   # restore state and increment but discard the cached bits
half.rng.bit_generator.state = {"bit_generator": "PCG64", "state": saved["rng"]["state"], "has_uint32": 0, "uinteger": 0}


def same_batches(a, b):
    return sum(torch.equal(x1, x2) and torch.equal(y1, y2) for (x1, y1), (x2, y2) in zip(a, b))


after_resume = [resumed.next_batch() for _ in range(100)]
after_reseed = [reseeded.next_batch() for _ in range(100)]
after_half = [half.next_batch() for _ in range(100)]
print(f"resume      of the next 100 batches: restored {same_batches(after_resume, batches[37:])} identical; "
      f"re-seeded {same_batches(after_reseed, batches[37:])}, as it repeats batches 1-100 "
      f"({same_batches(after_reseed, batches[:100])} of 100); the 128-bit state alone {same_batches(after_half, batches[37:])}")
state = saved["rng"]
print(f"state       {{'bit_generator': {state['bit_generator']!r}, 'state': {{'state': <int>, 'inc': <int>}}, "
      f"'has_uint32': {state['has_uint32']}, 'uinteger': {state['uinteger']}}}; the ints are below 2**128:",
      max(state["state"].values()) < 2**128)

# --- a training run resumed from its checkpoint, against the same run uninterrupted
cfg = GPTConfig(context=64, width=64, layers=2, heads=4)       # the tiny model
tc = TrainConfig(steps=40, batch_size=16, warmup=10)
torch.manual_seed(0)
model = GPT(cfg)
opt = make_optimizer(model, tc)
loader = Loader(data.train, tc.batch_size, cfg.context, seed=1)
before = evaluate(model, data.val, data.token_bytes, cfg.context)
path = os.path.join(folder, "step20.pt")
history = train(model, opt, loader, tc, stop=20)
save_checkpoint(path, model, opt, loader, 20)                # weights, optimiser, step, loader, random state
history += train(model, opt, loader, tc, start=20)          # carry on in memory: the uninterrupted run
after = evaluate(model, data.val, data.token_bytes, cfg.context)

torch.manual_seed(1)                                         # a new process: other weights, another loader seed
model2 = GPT(cfg)
opt2 = make_optimizer(model2, tc)
loader2 = Loader(data.train, tc.batch_size, cfg.context, seed=2)
start = load_checkpoint(path, model2, opt2, loader2)
history2 = train(model2, opt2, loader2, tc, start=start)
print(f"training    {model.num_params():,} parameters, {tc.steps} steps of {tc.batch_size} x {cfg.context}; loss at steps "
      + ", ".join(f"{h['step']} {h['loss']:.2f}" for h in history[9::10]))
print(f"            checkpoint {os.path.getsize(path) / 1e6:.1f} MB; resumed at step {start}: weights equal bit for bit:",
      all(torch.equal(a, b) for a, b in zip(model.state_dict().values(), model2.state_dict().values())),
      "| losses of steps 21-40 identical:", [h["loss"] for h in history[20:]] == [h["loss"] for h in history2])
targets = data.val[1:after["tokens"] + 1]                     # the targets evaluate() scores: windows from the start
print(f"held-out    {after['tokens']:,} tokens, {after['bytes']:,} bytes: before training {before['loss']:.3f} nats/token, "
      f"{before['bpb']:.3f} bits/byte; after {after['loss']:.3f}, {after['bpb']:.3f}; the unigram baseline on them "
      f"{-np.log(counts / counts.sum())[targets].sum() / math.log(2) / after['bytes']:.3f} bits/byte")
```
```output
corpus      2,000 documents, 9,951,411 characters, 9,985,877 bytes of UTF-8; scores 2.52 to 4.59
split       training 1,903 documents (9,583,042 bytes), validation 97 (402,835 bytes)
tokenizer   8,192 ids: end-of-text 0, the 256 byte symbols 1-256 (True), 7,935 merges 257-8191; the longest token is 16 bytes
unused ids  87 never occur in the training tokens: 70 byte symbols and 17 merges, such as Ġinclud
tokens      training 2,443,794, validation 105,081; uint16, 2 bytes each; largest id 8,191
on disk     train.bin 4,887,588 bytes, val.bin 210,162 bytes
bytes/token training 3.921, validation 3.834 (end-of-text tokens counted, 0 bytes each)
first validation document, 164 tokens: - | ĠEn | ter | Ġa | Ġword | Ġfor | Ġthe | Ġd | ictionary | Ġdefinition | . | Ċ | From | ĠThe
checks      one end-of-text per document: True | validation token bytes = its UTF-8 bytes: True | decodes to the text: True | reloaded tokenizer gives the same ids: True
literal     a text containing '<|endoftext|>': 1 end-of-text id by default, 0 with encode_special_tokens
hash        document 1 <urn:uuid:0d8a309d-25c5-405d-a08a-c11239f0d717>: crc32 2,599,919,716, 0.6053 of 2**32, training
hash        document 21 <urn:uuid:8026eb8e-2045-4425-bfb5-1eb355f7472a>: crc32 102,289,864, 0.0238 of 2**32, validation
split rule  the same validation documents after shuffling the corpus: True | the first 1,000 documents put 46 in validation, all among the 97: True
baselines   uniform over 8,192 ids: 9.011 nats/token, 3.391 bits/byte; unigram: 7.269 nats/token, 2.735 bits/byte
coverage    1,193 batches of 16 x 128 = 2,443,264 targets: never a target 36.9%, once 36.9%, twice or more 26.2%
ranks       4 ranks' slices make one process's batch, 10 batches running: True
resume      of the next 100 batches: restored 100 identical; re-seeded 0, as it repeats batches 1-100 (100 of 100); the 128-bit state alone 0
state       {'bit_generator': 'PCG64', 'state': {'state': <int>, 'inc': <int>}, 'has_uint32': 1, 'uinteger': 526952372}; the ints are below 2**128: True
training    631,104 parameters, 40 steps of 16 x 64; loss at steps 10 8.53, 20 7.80, 30 7.55, 40 7.57
            checkpoint 7.6 MB; resumed at step 20: weights equal bit for bit: True | losses of steps 21-40 identical: True
held-out    4,096 tokens, 17,071 bytes: before training 9.024 nats/token, 3.124 bits/byte; after 7.487, 2.592; the unigram baseline on them 2.542 bits/byte
```
:::

所有检查都通过了。两个文件正好每个词元 2 字节，验证词元的字节数加起来等于文本的字节数，第一篇留出文档解码后就是它的原文，保存的分词器给出同样的 id。划分规则从打乱后的语料中选出同样的 97 篇文档，较小语料的留出文档是它们的子集。抽取相当于一轮的随机窗口后，36.9% 的位置没有成为目标，与估计值 36.8% 接近。从检查点文件还原的数据加载器准确地重复了原训练接下来的 100 个 batch；用随机种子重建的那个一个也对不上，因为它重复的是第 1 到第 100 个 batch；日志中标为“仅还原 128 位状态”的最后一组其实保留了状态和增量，只丢弃了第 37 步尚未用掉的半次抽样结果（`has_uint32` 为 1），也没有一个批次对得上。在第 20 步恢复的训练，用的是以其他权重构建的模型和以其他随机种子构建的数据加载器，最终每个权重都与不中断的训练逐位相等，第 21 到 40 步的损失也完全相同。检查点大小为 7.6 MB，主要由 631,104 个参数的 fp32 权重和 Adam 的两个 fp32 矩构成，每个参数共 12 字节。训练之前模型的得分是每词元 9.024 奈特，约为 $\ln V$；40 步之后，在前 4,096 个留出目标上为每字节 2.592 比特，仍不及一元基线在同样目标上的 2.542。模块 4 换用另一套词表，将更长的训练与对应的基线进行比较。

```check
rounds(631104*12/Float(10**6), "7.6")
rounds(log(8192), "9.011")
holds(abs(Float("9.024") - log(8192)) < Float("0.02"))
holds(Float("2.592") > Float("2.542"))
```

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 3](../llm/module_03_ZH.html#bpe) 手工运行字节对编码，并[权衡词表的大小](../llm/module_03_ZH.html#vocab)；[模块 19](../llm/module_19_ZH.html#packing) 把文档打包成序列，并计算跨文档注意力的代价；[模块 1](../llm/module_01_ZH.html#loss) 定义每字节比特数。[模块 7](../llm/module_07_ZH.html#filters) 讲解 FineWeb-Edu 所用的那类质量分类器，[模块 8](../llm/module_08_ZH.html#contamination) 对照训练数据检查基准，[模块 9](../llm/module_09_ZH.html#documentation) 为语料及其许可编写文档，[模块 20](../llm/module_20_ZH.html#operations) 列出检查点必须包含的内容。[AI 系列模块 7](../ai/module_07_ZH.html#lab2) 从零编写字节对编码并比较三种分词器；[AI 系列模块 8](../ai/module_08_ZH.html#s4) 把分词器和打包放进预训练数据流水线中，并[在 TinyStories 上训练一个小型 GPT](../ai/module_08_ZH.html#lab2)。[AI 系统，模块 3](../ai-systems/module_03_ZH.html#feeding) 估算让 GPU 不断得到数据所需的数据加载进程数量。在本系列中，模块 5 把数据加载器的 batch 分给各个 rank，模块 6 在不同数量的 rank 上恢复检查点，模块 10 在训练过程中改变数据混合。

## 练习 {#exercises}

:::: exercise 124M 计划的存储 {#ex-2-1} ★
模块 9 的 124M 计划在 9,999,745,024 个词元上训练，词表是填充到 50,304 的 GPT-2 词表。(a) 用哪种整数类型存储这些词元？词元文件有多大？(b) 如果存成 llm.c 那样每个 $10^8$ 个词元、带 1,024 字节文件头的分片，有多少个文件？一个满的文件有多大？(c) 该计划在 8 块 GPU 上每块每秒训练 462,877 个词元。数据加载器必须以多快的速度读取？(d) 用 `int64` 要占多少？用约 128,000 个词元的词表所需的 `uint32` 呢？
::: solution
(a) `uint16`，因为每个 id 都小于 $50{,}304\le65{,}536$：$2\times9{,}999{,}745{,}024=19{,}999{,}490{,}048$ 字节，即 20.0 GB。按样本中每个 GPT-2 词元对应 4.6 字节文本计算，文本本身约 46 GB，所以词元文件是文本的 43%。(b) $\lceil9{,}999{,}745{,}024/10^8\rceil=100$ 个文件：99 个满的，每个 $2\times10^8+1{,}024=200{,}001{,}024$ 字节，最后一个有 99,745,024 个词元。(c) 每秒 $8\times462{,}877\times2=7{,}406{,}032$ 字节，即 7.4 MB/s，相当于每秒约 3,600 个 1,025 词元的随机窗口：这里只计目标字节。每个窗口还要读取一个额外的输入 ID，实际 I/O 量取决于页面大小和缓存命中情况。(d) `int64` 要占 80.0 GB，是四倍；`uint32` 要占 40.0 GB，读取速度需 14.8 MB/s。
```check
D124_ = 9999745024
holds(50304 <= 2**16)
same(2*D124_, 19999490048)
rounds(2*D124_/Float(10**9), "20.0")
rounds(D124_*Rational(9985877, 2160000)/10**9, "46")
rounds(Rational(2*2160000, 9985877)*100, "43")
same(ceiling(Rational(D124_, 10**8)), 100)
same(2*10**8 + 1024, 200001024)
same(D124_ - 99*10**8, 99745024)
same(8*462877*2, 7406032)
rounds(Rational(7406032, 10**6), "7.4")
holds(3550 < Rational(8*462877, 1024) < 3650)
rounds(8*D124_/Float(10**9), "80.0")
rounds(4*D124_/Float(10**9), "40.0")
rounds(8*462877*4/Float(10**6), "14.8")
```
:::
::::

:::: exercise 哪个词表预测得更好？ {#ex-2-2} ★★
像动手计算训练其 8,192 词元的分词器那样，在训练划分上训练 1,024、4,096 和 16,384 个词元的字节级 BPE 分词器，并在验证划分上计算一元基线的每词元奈特数和每字节比特数，旁边列出均匀基线的每字节比特数。每种度量偏向哪个词表？为什么它们的结论不同？用两种度量之间的换算关系核对其中一行。
::: solution
```python
import gzip
import json
import math
import zlib

import numpy as np

EOT = "<|endoftext|>"


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode(tok, texts):
    """Each document's ids and an end-of-text id, as encode_to_file writes them, in one int64 array."""
    tok.encode_special_tokens = True
    eot = tok.token_to_id(EOT)
    ids = np.concatenate([np.array(e.ids + [eot], dtype=np.int64) for e in tok.encode_batch(texts)])
    tok.encode_special_tokens = False
    return ids


train_docs, val_docs = split_documents(read_documents())
train_texts, val_texts = [d["text"] for d in train_docs], [d["text"] for d in val_docs]
val_bytes = sum(len(t.encode("utf-8")) for t in val_texts)
print("     V  bytes/token   unigram nats/token  unigram bits/byte  uniform bits/byte")
for V in (1024, 4096, 16384):                    # the compute block printed 8,192's row
    tok = train_tokenizer(train_texts, V)
    ids_train, ids_val = encode(tok, train_texts), encode(tok, val_texts)
    assert token_bytes(tok)[ids_val].sum() == val_bytes
    counts = np.bincount(ids_train, minlength=V) + 1.0
    nats = -np.log(counts / counts.sum())[ids_val].sum()
    print(f"{V:6,} {val_bytes / len(ids_val):10.3f} {nats / len(ids_val):17.3f} {nats / math.log(2) / val_bytes:18.3f} "
          f"{math.log2(V) * len(ids_val) / val_bytes:18.3f}")
```
```output
     V  bytes/token   unigram nats/token  unigram bits/byte  uniform bits/byte
 1,024      2.486             6.046              3.509              4.022
 4,096      3.386             6.950              2.961              3.544
16,384      4.210             7.495              2.568              3.325
```
加上动手计算中 8,192 的那一行（每词元 3.834 字节，每词元 7.269 奈特，每字节 2.735 和 3.391 比特），两种度量的走向相反。按词元算，一元基线随词表增大而变差，从 6.046 奈特升到 7.495 奈特；按字节算，它却变好，从 3.509 比特降到 2.568 比特。更大的词表产生更长的词元，16,384 时每个 4.210 字节，而 1,024 时为 2.486 字节，所以每次预测覆盖更多文本，也就更难；同时，词元的集合本身捕捉了单词内部的结构，这是基于短词元的一元模型做不到的：在这个验证集上，词表大小为 16,384 的一元模型每字节所需的比特更少。设 $\bar\ell$ 为每个词元平均对应的奈特数，$\bar b$ 为每个词元的平均字节数。则 $\bar\ell=\mathrm{BPB}\times\ln2\times\bar b$，如 $2.568\times\ln2\times4.210\approx7.49$ 所示。均匀基线按字节只改善了一点，从 4.022 到 3.325。更大的词表并非没有代价：嵌入有 $V\times d$ 个参数，在 8,192 个词元时占默认模型 1,852,544 个参数中的 1,048,576 个（57%），16,384 时翻倍，而输出层的 softmax 要在全部 $V$ 个词元上计算。
```check
rounds(Float("2.568")*log(2)*Float("4.210"), "7.49")
rounds(Float("3.509")*log(2)*Float("2.486"), "6.05")
same(8192*128, 1048576)
blkd_ = 2*128**2 + 2*128*128 + 3*128*352
same(4*(blkd_ + 2*128) + 8192*128 + 128, 1852544)
rounds(Rational(1048576, 1852544)*100, "57")
holds(Float("7.495") > Float("6.046") and Float("2.568") < Float("3.509"))
```
:::
::::

:::: exercise 每个窗口一次 {#ex-2-3} ★★★
编写 `EpochLoader`。每轮从 $[0,T)$ 中随机选一个初始偏移，以 $T$ 为步长生成含 $T+1$ 个词元的窗口，打乱顺序，丢弃最后不满一个批次的窗口。假设在任意偏移下都有足够词元组成完整批次。用 `np.random.default_rng([seed, epoch])` 重建偏移和排列，保留 `Loader` 的接口，包括进程切分。状态只保存轮次和批次序号。用词元值等于位置编号的数组检查目标是否重复。在本轮结束前 37 个批次处恢复，比较跨越轮次边界的后续 100 个批次。检查四个进程的切片能否还原全局批次。哪些位置会漏掉？为什么每轮改变偏移？
::: solution
```python
import numpy as np
import torch

torch.set_num_threads(1)


class EpochLoader:
    """Every window of context + 1 tokens once per epoch, in a fresh random order, from a random offset. The
    order and the offset are rebuilt from (seed, epoch), so the position is two integers: epoch and batch."""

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

    def state_dict(self):
        return {"epoch": self.epoch, "batch": self.batch}

    def load_state_dict(self, state):
        self.epoch, self.batch = state["epoch"], state["batch"]
        self.plan()


n, B, T = 1_000_003, 16, 128
tokens = np.arange(n, dtype=np.int64)               # each token is its own position, so batches show coverage
loader = EpochLoader(tokens, B, T, seed=0)
seen = np.zeros(n, dtype=np.int64)
for _ in range(loader.batches):
    x, y = loader.next_batch()
    np.add.at(seen, y.flatten().numpy(), 1)
print(f"epoch 0: offset {loader.offset}, {loader.batches} batches of {B} x {T}; targets seen once "
      f"{np.mean(seen == 1):.2%}, never {np.mean(seen == 0):.2%}, more than once {np.mean(seen > 1):.0%}")

loader = EpochLoader(tokens, B, T, seed=0)
for _ in range(loader.batches - 37):                # stop 37 batches before the end of epoch 0
    loader.next_batch()
state = loader.state_dict()
expected = [loader.next_batch() for _ in range(100)]
resumed = EpochLoader(tokens, B, T, seed=0)
resumed.load_state_dict(state)
got = [resumed.next_batch() for _ in range(100)]
print(f"state {state}; the next 100 batches, across the end of epoch 0, identical after a resume:",
      all(torch.equal(a[0], b[0]) and torch.equal(a[1], b[1]) for a, b in zip(expected, got)),
      f"| epoch 1 starts at offset {resumed.offset}")
one = EpochLoader(tokens, B, T, seed=0)
ranks = [EpochLoader(tokens, B, T, seed=0, rank=r, world_size=4) for r in range(4)]
print("4 ranks' slices make one process's batch, 10 batches running:",
      all(torch.equal(one.next_batch()[0], torch.cat([r.next_batch()[0] for r in ranks])) for _ in range(10)))
```
```output
epoch 0: offset 108, 488 batches of 16 x 128; targets seen once 99.94%, never 0.06%, more than once 0%
state {'epoch': 0, 'batch': 451}; the next 100 batches, across the end of epoch 0, identical after a resume: True | epoch 1 starts at offset 66
4 ranks' slices make one process's batch, 10 batches running: True
```
第 0 轮的偏移为 108，起点为 $108+128k$，共有 $\lfloor(1{,}000{,}003-1-108)/128\rfloor=7{,}811$ 个完整窗口。打乱后可组成 488 个批次，每批 16 个窗口，丢弃 3 个窗口。$488\times16\times128=999{,}424$ 个目标位置互不重复。未作为目标的 579 个位置（0.06%）包括开头至首个输入的 109 个位置、被丢弃窗口中的 384 个目标和末尾的 86 个位置。丢弃的三个窗口可以位于原始序列的任意窗口位置。只要配置不变，种子和轮次就能确定顺序和偏移，因此只需保存轮次和批次序号。每个保留的目标在本轮只有一种上下文。更换偏移（第 1 轮为 66）可以改变可见的上下文，不过偏移也可能重复。
```check
w0_ = (1000003 - 1 - 108)//128
same(w0_, 7811)
same(w0_//16, 488)
same(w0_ - 488*16, 3)
same(488*16*128, 999424)
same(1000003 - 999424, 579)
rounds(Rational(579, 1000003)*100, "0.06")
same(488 - 37, 451)
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个留出窗口来自某篇文档，而这篇文档的其他窗口都在训练划分中。会出什么问题？
- [ ] 没问题，只要这个窗口本身从未作为训练窗口
- [x] 训练集含同一文档的相关段落，可能让损失低估模型预测全新文档时的难度
- [ ] 分词器无法编码这个窗口
> 按文档划分：用 $\text{crc32}(\text{id})/2^{32}<0.05$，任何留出词元所在的文档都不在训练数据中，而且划分不依赖于语料的顺序或大小。

? 模型、优化器和步数都已恢复。用原来的种子重建本例中有状态的加载器，但不将它推进到原来的位置。接下来会读到哪些批次？
- [ ] 它本来会看到的那些 batch，因为随机种子相同
- [x] 再次用最初几步的 batch：从重启处开始，它从头重复训练的 batch 序列
- [ ] 与原训练的任何 batch 都对不上的随机 batch
> 重新设种子的加载器重放了第 1 至 100 个批次，与原本接下来的 100 个批次匹配了 0 个。恢复生成器的完整状态后，100 个全部匹配。

? 一个分词器有 100,000 个词元。它的词元文件应当如何存储 id？
- [ ] 用 `uint16`，文件可以减半
- [x] 用 `uint32`，因为 `uint16` 只能存放 0 到 65,535 的 id
- [ ] 用 `int64`，因为模型用它做索引
> 转换为 `uint16` 会悄悄地让大于 65,535 的 id 回绕，70,000 变成 4,464；`int64` 是每个 batch 被转换成的类型，而不是文件所需要的类型。
```
