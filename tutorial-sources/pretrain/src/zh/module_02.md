---
title: 单台机器上的数据
part: 1
minutes: 90
needs: 基础模型与预训练，模块 1、3 和 19；本系列模块 1
lead: 把网页语料一次性转成磁盘上的词元，整篇留出文档，并把训练 batch 读回来，使恢复的训练看到的 batch 与原本会看到的完全相同。
goals:
  - 用 Hugging Face `tokenizers` 0.23.3 训练一个字节级 BPE 分词器，并把语料一次性存成内存映射的 `uint16` 词元，文档之间用文本结束词元分隔
  - 按文档 id 的稳定哈希整篇留出文档，并用不依赖于分词器的每字节比特数衡量留出损失
  - 让数据加载器的位置成为检查点的一部分，并说明随机窗口会漏掉什么：抽取相当于一轮的 batch 之后，约 $1/e\approx37\%$ 的词元从未被用到
---

模块 1 的模型在它自己的代码生成的句子上训练。真实的训练要读取语料：从各种长度的文档中切出的数十亿个词元（token），一个 batch 接一个 batch 地读回来，而且读取顺序不能被重启打乱。这项工作分为只做一次的部分和每一步都要做的部分。只做一次的是：训练分词器，把语料切成词元，存储起来，并把一部分文档留出（held-out）。每一步要做的是：从存储的词元中抽取一个由窗口组成的 batch，交给模型。本课在单台机器上构建这两部分，使用本系列的语料，即 FineWeb-Edu 的一个样本。相关的思想在基础模型与预训练中：字节对编码见[模块 3](../llm/module_03_ZH.html#bpe)，文本结束词元（end-of-text token）和文档边界见[模块 19](../llm/module_19_ZH.html#packing)，每字节比特数见[模块 1](../llm/module_01_ZH.html#loss)。本课讲的是工程：用哪个库、哪个版本，文件里存的是什么，划分如何进行，以及数据加载器（loader）必须保存什么。

## 磁盘上的词元 {#tokens}

本系列的语料是 **FineWeb-Edu**（Penedo 等，2024）的一个样本：来自 Common Crawl 自 2013 年以来各次抓取、被分类器判定为具有教育价值的英文网页。Hugging Face 让 Llama 3 70B Instruct 按教育价值给某一次抓取中的 460,000 个网页打 0 到 5 分，用这些分数训练了一个分类器，并保留得分四舍五入后不低于 3 的网页，共 1.3 万亿个词元。文件 `fineweb-edu-sample.jsonl.gz` 包含该数据集 100 亿词元随机子集中的某一个文件 `sample/10BT/000_00000.parquet` 的前 2,000 篇文档：每行一个 JSON 对象，字段为 `id`、`url`、`score`（分类器给出的分数，在样本中从 2.52 到 4.59）和 `text`。FineWeb-Edu 以开放数据共享署名许可协议（Open Data Commons Attribution License，ODC-By）v1.0 发布，其使用还受 Common Crawl 使用条款的约束。本系列按同样的条款再分发这个样本，并在 `data/DATA.md` 中注明出处，以便示例能离线运行。数据来源记录从第一天起就应该跟着词元走：发布的模型的数据卡要列出每个来源及其许可和条款（模块 11；[基础模型与预训练，模块 9](../llm/module_09_ZH.html#documentation)）。

分词器是字节级 BPE，用 Hugging Face 的 `tokenizers` 库训练。本系列固定使用 0.23.3 版，因为 2026 年 12 月 15 日发布的 1.0 版（12 月 24 日又发布了 1.0.1）无法训练。它的包里没有 `tokenizers.trainers` 模块；它的迁移指南把训练列为 1 版中没有的 0.x 功能之一；它的路线图把从 Python 训练标为计划中，并说在此期间先用 0.23 训练，再在 1 版中加载保存的 `tokenizer.json`，1 版会在加载时转换这个文件。1 版还把编码移到了由 `tokenizer.compile()` 生成的 `CompiledTokenizer` 上，所以连编码的调用方式都不同。现在直接 `pip install tokenizers` 安装的版本无法运行本课；本系列的依赖写明了 `tokenizers==0.23.3`。

`train_tokenizer` 用这个库的组件拼出 GPT-2 的配方。

- `models.BPE()` 是模型，训练学习的就是它的合并规则（[基础模型与预训练，模块 3](../llm/module_03_ZH.html#bpe)）。
- `pre_tokenizers.ByteLevel(add_prefix_space=False)` 在任何合并之前做两件事。它用 GPT-2 的正则表达式把文本切成带前导空格的单词、`'s` 之类的缩写、数字、标点和连续的空白，使任何合并都不会跨越它们。它还把 UTF-8 文本的每个字节写成 256 个可见字符之一，即 GPT-2 的映射表，其中空格显示为 `Ġ`，换行显示为 `Ċ`。`add_prefix_space=False` 阻止它像默认那样在第一个单词前加一个空格，从而使解码能还原出完全相同的文本；`decoders.ByteLevel()` 则撤销这个映射。
- `trainers.BpeTrainer(vocab_size=8192, ...)` 把所有东西都算在词表大小之内。`initial_alphabet=pre_tokenizers.ByteLevel.alphabet()` 把全部 256 个字节放进词表，即使训练文本缺少其中一些也是如此，这样任何文本都能编码；`special_tokens=[EOT]` 让 `<|endoftext|>` 的 id 为 0，这是一个任何合并都不会产生的词元。于是剩下 8,192 − 257 = 7,935 个合并。

分词器只在训练划分上训练，这样训练学到的任何东西，哪怕是词表，都没有见过留出文本。差别是看得出来的：训练文本每个词元占 3.921 字节，留出文本占 3.834 字节，所以留出文本每字节需要多 2.3% 的词元。训练是确定性的：用一个线程或四个线程训练两次，得到的 `tokenizer.json` 相同。并非每个 id 都会用到：8,192 个 id 中有 87 个从未出现在训练词元中。其中 70 个是文本从不单独需要的字节符号，例如控制字符以及 UTF-8 从不使用的字节 0xC0、0xC1 和 0xF5 到 0xFF；17 个是合并，例如 `Ġinclud`，它们只出现在更长的词元内部。它们在嵌入中对应的行永远得不到梯度。要像动手计算用 `tok.save` 所做的那样，把分词器保存在词元文件旁边：文件里存的是 id，没有写出它们的分词器，这些 id 毫无意义，而且发布的模型也需要它。

接着对语料做一次分词。`encode_to_file` 用 `encode_batch` 编码各篇文档（它用 Rust 在机器的所有核上运行），在每篇文档后追加文本结束 id，再通过 `np.memmap` 把这些 id 写进一个 `uint16` 文件，每个 2 字节。它返回以只读方式**内存映射**（memory-mapped）的文件：数组就是文件，操作系统只读入切片触及的页，它的页缓存（page cache）为映射同一文件的每个进程保留这些页。一旦页被缓存，读取一个窗口就是一次内存拷贝，与文件大小无关。像 nanoGPT 那样，每篇文档以文本结束 id 结尾；llm.c 则把它放在每篇文档之前。无论哪种方式，跨越两篇文档边界的窗口都会向模型表明一篇在哪里结束、下一篇从哪里开始。注意力是否也应该在那里被阻断，是[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing) 讨论的问题，本项目不阻断。

这里有一个陷阱。默认情况下，`tokenizers` 会在输入的任何位置识别特殊词元的文本，所以一个含有字符 `<|endoftext|>` 的网页（讲语言模型的网页就会有）在编码后，中间会出现文本结束 id：一个虚假的文档边界。nanoGPT 和 llm.c 用 tiktoken 的 `encode_ordinary` 编码 GPT-2 的词元，它会忽略特殊词元。这里 `encode_to_file` 在编码文档时设置分词器的 `encode_special_tokens`，这个设置名不副实：它把特殊词元的文本当作普通文本编码，于是只有追加的那个 id 表示文档的结束。样本中没有这样的文本；动手计算检查每篇文档恰好有一个文本结束 id，出现这种情况时，这项检查就能发现。

`uint16` 能存放 0 到 65,535 的整数，所以它能存储任何不超过 65,536 个词元的词表的 id，大小是 `int32` 的一半、`int64` 的四分之一。本项目的 8,192 个 id 用到了它 16 位中的 13 位。GPT-2 的 50,257 个词元，填充到本系列 124M 模型的 50,304 行（模块 9）之后，也放得下：50,304 个词元的词表不需要更多的位，因为它的 47 个填充 id 从不出现在数据中，而且还空余 15,232 个值。超过 65,536 个词元的词表，例如 Llama 3 约 128,000 个词元的词表，需要 `uint32`，文件也要大一倍。`encode_to_file` 在写入之前用断言检查这个上限，因为类型转换不检查它：NumPy 的 `astype(np.uint16)` 会把 70,000 变成 4,464，不给任何警告。模型也不能用 `uint16` 做索引：`nn.Embedding` 接受 `int32` 或 `int64` 索引，`F.cross_entropy` 要求 `int64` 目标，所以数据加载器在读取每个 batch 时做转换，文件则保持很小。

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

然后把文件保留下来。项目的 `prepare_data` 把它们写进一个临时文件夹，使并行的几次运行永远不会共用一个文件夹，并在退出时删除它；给它指定一个文件夹，它就会保留这些文件：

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

真实的训练也以同样的方式存储词元，即词元 id 的原始数组：nanoGPT 存成一个文件，llm.c 存成许多个。nanoGPT 的 `data/openwebtext/prepare.py` 用 tiktoken 的 GPT-2 编码对 OpenWebText 编码，在每篇文档后追加文本结束词元，从 8,013,769 篇文档中留出 0.0005（4,007 篇），并写出一个没有文件头的 `uint16` 格式的 `train.bin`：9,035,582,198 个词元，18.1 GB。它的 `get_batch` 像项目的 `Loader` 一样抽取随机窗口，并在每个 batch 都重新映射文件，以防止其注释所链接的一个内存泄漏。llm.c 的 `dev/data/fineweb.py` 写出**分片**（shard），每个文件 1 亿个词元。每个分片以 256 个 `int32` 值、即 1,024 字节的文件头开始，其中存放一个魔数（20240520）、一个版本号（1）和词元数，词元以 `uint16` 跟在后面；它的 Llama 3 变体在魔数 20240801、版本号 7 下写出 `uint32` 词元。第一个分片是验证集。项目的 `Loader` 接受任何 `uint16` 数组，所以可以直接读取这样的分片：

```python norun
# One of llm.c's shards: 256 int32 values of header, then the tokens (dev/data/data_common.py)
header = np.fromfile(path, dtype=np.int32, count=256)
assert header[0] == 20240520 and header[1] == 1         # GPT-2 tokens as uint16 (Llama 3: 20240801, 7, uint32)
tokens = np.memmap(path, dtype=np.uint16, mode="r", offset=1024, shape=(int(header[2]),))
loader = Loader(tokens, batch_size=16, context=1024)
```

到了 TB 级规模，格式不变，围绕它的工作却变了。FineWeb-Edu 的 1.3 万亿个词元用 `uint16` 存储要占 2.6 TB，相当于 13,000 个 llm.c 分片。如果它的文本与样本一样每个 GPT-2 词元对应 4.6 字节（样本的 9,985,877 字节约为 216 万个 GPT-2 词元），文本约为 6.0 TB；按这台机器的四个核编码样本时每秒 7.4 MB 的速度，对它分词需要九天，所以这是一个分布在许多机器上的批处理作业，一千个核大约一小时就能完成。分片存放在并行文件系统或对象存储上，它们响应每个请求都有各自的延迟，所以数据加载器按打乱后的顺序读取整个分片，并在一个缓冲区内打乱，而不是在语料的任意位置抽取窗口；数据加载器的位置于是变成一个分片、分片内的一个偏移量和一个打乱状态。构建这种规模的语料，从抓取到去重后的分片，属于一个可能的配套系列，而不属于本系列。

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

留出划分回答一个问题：模型对没有训练过的文本预测得有多好？按窗口划分，答案就会美化模型。把词元流切成窗口，每二十个放一个进验证集，那么每个留出窗口都夹在同一篇文档的训练窗口之间：模型已经在它的主题、其中的名字和它的措辞上训练过；如果训练窗口可以从任意位置开始（项目的训练窗口就是这样），模型甚至通过重叠的训练窗口在留出窗口自己的词元上训练过。**按文档划分**，任何留出词元所在的文档都不在训练数据中。nanoGPT 按文档划分 OpenWebText。llm.c 按位置划分：第一个分片是验证集，所以跨越前两个分片的那一篇文档，开头被留出，结尾却参与了训练，这是一个小小的泄漏，但按文档划分就不可能有这种泄漏。

`split_documents` 在 $\text{crc32}(\text{id})/2^{32}<0.05$ 时留出一篇文档，判断只依据其 id 的哈希。这使划分是确定性的，每台机器、每次重新运行都得到同样的划分。由于它一次只看一篇文档，它不依赖于语料的顺序或大小：后来加入的文档永远不会让已有的文档换到划分的另一侧。nanoGPT 使用的带随机种子的打乱具有第一个性质，但没有后两个，因为加入文档会改变排列。Python 内置的 `hash` 连第一个性质都不满足：除非设置了 `PYTHONHASHSEED`，否则 Python 在每个进程中都会给字符串的哈希加上一个随机盐值，所以用它做的划分每次运行都会变。留出文档的比例接近 5%，而不是恰好 5%：2,000 篇中有 97 篇。

::: example 在划分的哪一侧
第一篇留出文档是语料中的第 21 篇，`<urn:uuid:8026eb8e-2045-4425-bfb5-1eb355f7472a>`。它的 CRC-32 是 102,289,864，$102{,}289{,}864/2^{32}\approx0.0238<0.05$，所以它被留出，无论是在这个语料中还是在任何包含它的其他语料中。第一篇文档的 CRC-32 是 2,599,919,716，即 $2^{32}$ 的 0.605：属于训练数据。如果每篇文档以 0.05 的概率被留出，2,000 篇文档平均留出 $2{,}000\times0.05=100$ 篇，标准差为 $\sqrt{2{,}000\times0.05\times0.95}\approx9.7$，所以 97 并不出奇。动手计算中前 1,000 篇文档有 46 篇进入验证集，全都在那 97 篇之中。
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

分词器和划分在损失上交汇。每词元奈特数取决于分词器：词元较长的分词器在同一段文本上做的预测更少、更难（[基础模型与预训练，模块 1](../llm/module_01_ZH.html#loss)）。**每字节比特数**（bits per byte）则把总损失除以文本的字节数，无论模型的分词器如何，都能比较它们：
$$
\text{每字节比特数}=\frac{\sum_t\ell_t}{\ln 2\,\sum_t b_t},
$$
其中 $\ell_t$ 是目标 $t$ 上以奈特计的损失，$b_t$ 是其词元代表的字节数。`token_bytes` 给出每个 id 的 $b$：在字节级字母表中每个字节是一个字符，所以词元作为字符串的长度就是它的字节数。文本结束词元不代表任何字节，但它的损失要计入，因为预测文档在哪里结束也是预测文本的一部分。`evaluate` 对验证划分的前 64 个不重叠窗口评分，每次都是同样这些窗口，并返回两种度量。每字节比特数的好坏取决于它的字节计数，而这个计数可以精确核对：验证词元的字节数加起来正好是验证文本的 402,835 字节。要在同样的窗口上比较不同的训练：每个窗口最前面的词元是在很少的上下文下预测的，所以上下文长度和所选的窗口都会改变这个数值。

有两条基线框定一次训练。**均匀基线**（uniform baseline）给 $V$ 个 id 中的每一个分配概率 $1/V$，所以它的得分是每词元 $\ln V$ 奈特，8,192 个 id 时为 9.011，初始化时的模型大约就是这个得分。**一元基线**（unigram baseline）用每个词元在训练划分中的频率来预测它，所以它的得分就是模型仅靠学习频率所能达到的水平：在验证划分上为每词元 7.269 奈特、每字节 2.735 比特。如果一次训练的留出损失停在一元基线上，说明它没有利用上下文；这时要检查目标是不是其输入的下一个词元。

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

`Loader.next_batch` 从训练词元中均匀地抽取 batch 中每个序列的起点，在每个起点处切出一个 $T+1$ 个词元的窗口，把窗口转换成 `int64`，然后返回每个窗口的前 $T$ 个词元作为输入、后 $T$ 个作为目标，也就是错开一位的同样的词元，和模块 1 一样。窗口不理会文档边界：一个窗口可能包含一篇文档的结尾、一个文本结束词元和下一篇文档的开头。这就是[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing) 中的拼接，只是在随机偏移处切开。

起点是有放回地抽取的，所以相当于一轮（epoch）的 batch，即目标数与划分中的词元数相同，并不会让模型把每个词元都看一次。在 $n$ 个词元上，某个给定词元成为一个随机窗口的 $T$ 个目标之一的概率是 $T/(n-T)$，所以经过 $k$ 个窗口之后，它一直被漏掉的概率是
$$
\Bigl(1-\frac{T}{n-T}\Bigr)^{k}\approx e^{-kT/n},
$$
在抽满一轮的量（$kT=n$）之后约为 $1/e\approx37\%$。另有 37% 恰好成为目标一次，其余的不止一次。当语料远大于训练所用的量时，比如 FineWeb-Edu 的 1.3 万亿个词元相对于模块 9 中 124M 计划的 100 亿个词元，这几乎无关紧要：无论怎样，几乎每个词元要么被看到一次，要么从未被看到。当一次训练必须在每轮中把每个词元看一次时，它的数据加载器就改为按一个排列读取窗口，就像 llm.c 读取其分片中的样本那样，此时它的位置就是它在排列中的位置（练习 2.3）。

::: example 一轮量的随机窗口
训练划分有 $n=2{,}443{,}794$ 个词元。每个 batch 16 个窗口，每个窗口 $T=128$ 个目标，一轮的量是 $\lfloor n/2{,}048\rfloor=1{,}193$ 个 batch，即 19,088 个窗口、2,443,264 个目标。一个词元被一个窗口漏掉的概率是 $1-128/2{,}443{,}666$，被所有窗口都漏掉的概率是 $0.368$，所以 36.8% 的词元从未成为目标；一个词元被命中的次数接近均值为 1 的泊松分布，所以 36.8% 恰好成为目标一次，$1-2/e\approx26.4\%$ 不止一次。动手计算统计出的是 36.9%、36.9% 和 26.2%。三轮的量仍会漏掉 $e^{-3}\approx5.0\%$。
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

- **保存完整的状态。** NumPy 的 PCG64 生成器保存一个 128 位的状态和一个 128 位的增量，还保存一次 64 位抽取中尚未用掉的一半（`has_uint32` 和 `uinteger`），因为数据加载器的起点是每次 32 位地抽取的。只用那两个 128 位的数还原的生成器会错开半次抽取，之后的每个 batch 都不同。
- **保存简单类型。** `torch.load(..., weights_only=True)` 只加载张量、基本类型和字典，所以它拒绝被 pickle 的 NumPy `Generator`，却接受它的状态，即一个由名字和四个整数组成的字典。
- **还原，而不是重建。** 重启时如果用训练的随机种子重新构建数据加载器，就会重放训练最初的那些 batch。nanoGPT 就是这样做的：它的检查点保存模型、优化器、迭代次数、最佳验证损失和配置，而每次启动都用 1337 加 rank（进程编号）为 torch 设置随机种子，`get_batch` 就从这里抽取。所以恢复的 nanoGPT 训练会再次从同一个随机序列的开头抽取 batch。llm.c 的状态文件则保存分片、在分片中的位置和打乱状态。

数据加载器也可以不保存任何状态：让每一步的 batch 成为步数的函数（检查点本来就保存步数），PaLM 的数据流水线就是这样做的（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations)）；`np.random.default_rng([seed, step])` 为每一步提供一个自己的生成器。

在数据并行下，每个 rank 用同一个随机种子抽取整个全局 batch 的起点，再保留属于自己的那一片，这样各个 rank 无需相互通信就能保持同步，合起来看到的正好是单个进程会看到的那个 batch（模块 5）。由于此时每个 rank 的生成器状态都相同，检查点也可以在不同数量的 rank 上恢复，并看到同样的全局 batch（模块 6 把一个四 rank 的检查点恢复到两个 rank 上）。PyTorch 的参考训练器 TorchTitan 在其 2026 年 12 月 23 日的提交中采用了不同的做法：在一个基于 Grain 库构建的流水线中，它在加载文本时进行分词；对可以全局索引的数据集，它将其打乱并给每个数据并行 rank 一片，对流式数据集则默认在每个 rank 1,000 行的缓冲区内打乱；它为每个数据并行 rank 保存一个迭代器状态，并且在数据并行度改变之后拒绝恢复。

数据加载器决不能让模型等待，对文本来说它也不会。在这台机器上，它组装一个由 16 个 129 词元窗口组成的 batch 需要 0.06–0.07 ms，约合每秒 3,000 万个输入词元，大约是项目的默认模型在单个 CPU 线程上训练速度（每秒 3,300–4,200 个词元，模块 3 会测量它）的 7,000 到 10,000 倍。在 GPU 上差距缩小，但仍然很大：模块 9 的 124M 计划按假定的 40% 模型浮点运算利用率（MFU），在每块 H100 上每秒训练 462,877 个词元，每块 GPU 上 64 个 1,024 词元的序列每步用时 0.142 s，而在这里组装这样一个 batch 用了 0.23–0.25 ms，不到一步的 0.2%。GPU 增加的是向其显存的拷贝；当拷贝从**锁页内存**（pinned memory），即操作系统不能换出的主机内存开始时，它可以异步进行，与计算重叠。nanoGPT 的 `get_batch` 就用 `pin_memory()` 和 `non_blocking=True` 这样做。要分词、解码图像或读取远程文件的数据加载器，需要工作进程和一个队列（[AI 系统，模块 3](../ai-systems/module_03_ZH.html#feeding)）。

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
half = Loader(data.train, B, T, seed=12345)                   # the 128-bit state without the spare half-draw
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

所有检查都通过了。两个文件正好每个词元 2 字节，验证词元的字节数加起来等于文本的字节数，第一篇留出文档解码后就是它的原文，保存的分词器给出同样的 id。划分规则从打乱后的语料中选出同样的 97 篇文档，较小语料的留出文档是它们的子集。一轮量的随机窗口漏掉了 36.9% 的词元，与公式相符。从检查点文件还原的数据加载器准确地重复了原训练接下来的 100 个 batch；用随机种子重建的那个一个也对不上，因为它重复的是第 1 到第 100 个 batch；只用 128 位状态还原的那个也一个都对不上，因为在第 37 步时生成器持有一个备用的半次抽取（`has_uint32` 为 1）。在第 20 步恢复的训练，用的是以其他权重构建的模型和以其他随机种子构建的数据加载器，最终每个权重都与不中断的训练逐位相等，第 21 到 40 步的损失也完全相同。它的检查点是 7.6 MB，631,104 个参数每个 12 字节：fp32 的权重和 Adam 的两个矩。训练之前模型的得分是每词元 9.024 奈特，约为 $\ln V$；40 步之后，在前 4,096 个留出目标上为每字节 2.592 比特，仍不及一元基线在同样目标上的 2.542。模块 4 会把现代解码器训练得足够久，从而超过这条基线。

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
(a) `uint16`，因为每个 id 都小于 $50{,}304\le65{,}536$：$2\times9{,}999{,}745{,}024=19{,}999{,}490{,}048$ 字节，即 20.0 GB。按样本中每个 GPT-2 词元对应 4.6 字节文本计算，文本本身约 46 GB，所以词元文件是文本的 43%。(b) $\lceil9{,}999{,}745{,}024/10^8\rceil=100$ 个文件：99 个满的，每个 $2\times10^8+1{,}024=200{,}001{,}024$ 字节，最后一个有 99,745,024 个词元。(c) 每秒 $8\times462{,}877\times2=7{,}406{,}032$ 字节，即 7.4 MB/s，相当于每秒约 3,600 个 1,025 词元的随机窗口：对 SSD 来说很轻松，对内存装得下这个 20 GB 文件的机器的页缓存来说也一样。(d) `int64` 要占 80.0 GB，是四倍；`uint32` 要占 40.0 GB，读取速度需 14.8 MB/s。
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
加上动手计算中 8,192 的那一行（每词元 3.834 字节，每词元 7.269 奈特，每字节 2.735 和 3.391 比特），两种度量的走向相反。按词元算，一元基线随词表增大而变差，从 6.046 奈特升到 7.495 奈特；按字节算，它却变好，从 3.509 比特降到 2.568 比特。更大的词表产生更长的词元，16,384 时每个 4.210 字节，而 1,024 时为 2.486 字节，所以每次预测覆盖更多文本，也就更难；同时，词元的集合本身捕捉了单词内部的结构，这是基于短词元的一元模型做不到的：基于 16,384 个词元的一元模型是更好的字节模型。只有每字节比特数能在不同分词器之间比较；按词元的数字通过 $\text{每词元奈特数}=\text{每字节比特数}\times\ln2\times\text{每词元字节数}$ 与它吻合，如 $2.568\times\ln2\times4.210\approx7.49$ 所示。均匀基线按字节只改善了一点，从 4.022 到 3.325。更大的词表并非没有代价：嵌入有 $V\times d$ 个参数，在 8,192 个词元时占默认模型 1,852,544 个参数中的 1,048,576 个（57%），16,384 时翻倍，而输出层的 softmax 要在全部 $V$ 个词元上计算。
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
编写一个 `EpochLoader`：它以 $T$ 为步长，每轮把每个 $T+1$ 词元的窗口读一次，每轮用新的随机顺序，从 $[0,T)$ 中的一个随机偏移开始，而它的状态只有两个整数，即轮次和该轮中的 batch 序号。用 `np.random.default_rng([seed, epoch])` 重建顺序和偏移，而不是保存它们。保持 `Loader` 的接口，包括 rank。在一个每个词元都等于其自身位置的词元数组上测试它：一轮应当让每个词元恰好成为目标一次，偏移之前和末尾的词元除外；在一轮结束前 37 个 batch 处恢复，应当重现跨越轮次边界的接下来 100 个 batch；四个 rank 的切片应当拼成一个 batch。与 `Loader` 的随机窗口相比，它放弃了什么？偏移又换回了什么？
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
第 0 轮的偏移是 108，所以窗口从 $108+128k$ 开始。这样的窗口共有 $\lfloor(1{,}000{,}003-1-108)/128\rfloor=7{,}811$ 个，填满 488 个 16 窗口的 batch，剩下 3 个窗口；这 488 个 batch 共有 $488\times16\times128=999{,}424$ 个目标，每个恰好一次，被漏掉的 579 个词元（0.06%）是偏移、最后那个不完整的 batch 和末尾。与随机窗口相比，一轮之内没有任何重复，也没有任何遗漏。状态只需两个整数，是因为顺序和偏移都是随机种子和轮次的函数，这与 batch 作为步数的函数是同一个思路。它放弃的是一轮之内的多样性：每个窗口都从同一个偏移开始，所以在整轮中，一个词元在其窗口中总处于同一位置，前面的上下文也一样多。每轮用新的偏移（第 1 轮是 66）会移动每一条边界，因此经过几轮之后，每个词元会在不同的上下文中被看到，就像随机窗口在每一步所提供的那样。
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
- [x] 模型已经在这篇文档的其余部分上训练过，包括它的主题、名字和措辞，所以留出损失会美化模型
- [ ] 分词器无法编码这个窗口
> 按文档划分：用 $\text{crc32}(\text{id})/2^{32}<0.05$，任何留出词元所在的文档都不在训练数据中，而且划分不依赖于语料的顺序或大小。

? 一次训练从包含权重、优化器和步数的检查点重启，并用训练的随机种子重新构建数据加载器。它会在什么数据上训练？
- [ ] 它本来会看到的那些 batch，因为随机种子相同
- [x] 再次用最初几步的 batch：从重启处开始，它从头重复训练的 batch 序列
- [ ] 与原训练的任何 batch 都对不上的随机 batch
> 在动手计算中，重新设置随机种子的数据加载器与接下来的 100 个 batch 一个也对不上，因为它重复了第 1 到第 100 个 batch；还原生成器的完整状态则 100 个全部吻合。

? 一个分词器有 100,000 个词元。它的词元文件应当如何存储 id？
- [ ] 用 `uint16`，文件可以减半
- [x] 用 `uint32`，因为 `uint16` 只能存放 0 到 65,535 的 id
- [ ] 用 `int64`，因为模型用它做索引
> 转换为 `uint16` 会悄悄地让大于 65,535 的 id 回绕，70,000 变成 4,464；`int64` 是每个 batch 被转换成的类型，而不是文件所需要的类型。
```
