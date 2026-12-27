---
title: Data for one machine
part: 1
minutes: 90
needs: Foundation Models and Pre-training, Modules 1, 3 and 19; this series' Module 1
lead: Turn a web corpus into tokens on disk once, hold out whole documents, and read training batches back so that a resumed run sees exactly the batches it would have.
goals:
  - Train a byte-level BPE tokenizer with Hugging Face `tokenizers` 0.23.3, and store a corpus once as memory-mapped `uint16` tokens with end-of-text separators
  - Hold out whole documents by a stable hash of their ids, and measure held-out loss in bits per byte, which does not depend on the tokenizer
  - Make the loader's position part of the checkpoint, and say what random windows leave out: about $1/e\approx37\%$ of the tokens after one epoch's worth of batches
---

Module 1's model trained on sentences that its own code generated. A real run reads a corpus: billions of tokens cut from documents of every length, read back batch after batch, in an order that a restart must not disturb. The work divides into what is done once and what is done at every step. Once: train a tokenizer, cut the corpus into tokens, store them, and set aside held-out documents. At every step: draw a batch of windows from the stored tokens and give it to the model. This lesson builds both for one machine, on the series' corpus, a sample of FineWeb-Edu. The ideas are in Foundation Models: byte-pair encoding in [Module 3](../llm/module_03_EN.html#bpe), end-of-text tokens and document boundaries in [Module 19](../llm/module_19_EN.html#packing), bits per byte in [Module 1](../llm/module_01_EN.html#loss). This lesson is the engineering: which library and which version, what the files hold, how the split is made, and what the loader must save.

## Tokens on disk {#tokens}

The series' corpus is a sample of **FineWeb-Edu** (Penedo and others, 2024): English web pages from Common Crawl's crawls since 2013 that a classifier judged educational. Hugging Face had Llama 3 70B Instruct score 460,000 pages of one crawl from 0 to 5 for their educational value, trained a classifier on those scores, and kept the pages whose score rounds to 3 or more, 1.3 trillion tokens. The file `fineweb-edu-sample.jsonl.gz` holds the first 2,000 documents of one file of the dataset's random 10-billion-token subset, `sample/10BT/000_00000.parquet`: one JSON object per line, with the fields `id`, `url`, `score` (the classifier's, from 2.52 to 4.59 in the sample) and `text`. FineWeb-Edu is released under the Open Data Commons Attribution License (ODC-By) v1.0, and its use is also subject to Common Crawl's terms of use. The series redistributes the sample under the same terms, with that attribution in its `data/DATA.md`, so that the examples run offline. Provenance belongs with the tokens from the first day: a released model's data card names every source with its licence and terms (Module 11; [Foundation Models, Module 9](../llm/module_09_EN.html#documentation)).

The tokenizer is a byte-level BPE, trained with Hugging Face's `tokenizers` library. The series pins version 0.23.3, because version 1.0, released on 15 December 2026 and followed by 1.0.1 on 24 December, cannot train. Its package has no `tokenizers.trainers` module; its migration guide lists training among the 0.x features that are not in version 1; and its roadmap marks training from Python as planned and says, in the meantime, to train with 0.23 and load the saved `tokenizer.json` in version 1, which converts the file as it loads it. Version 1 also moves encoding to a `CompiledTokenizer` made by `tokenizer.compile()`, so even the encoding calls differ. A plain `pip install tokenizers` now installs a version that cannot run this lesson; the series' requirements say `tokenizers==0.23.3`.

`train_tokenizer` assembles GPT-2's recipe from the library's parts.

- `models.BPE()` is the model whose merges training learns ([Foundation Models, Module 3](../llm/module_03_EN.html#bpe)).
- `pre_tokenizers.ByteLevel(add_prefix_space=False)` does two things before any merge. It splits the text with GPT-2's regular expression into words with their leading space, contractions such as `'s`, numbers, punctuation and runs of white space, so that no merge crosses them. And it writes each byte of the UTF-8 text as one of 256 visible characters, GPT-2's map, which shows a space as `Ġ` and a newline as `Ċ`. `add_prefix_space=False` stops it from putting a space before the first word, as it does by default, so that decoding gives back the exact text; `decoders.ByteLevel()` undoes the map.
- `trainers.BpeTrainer(vocab_size=8192, ...)` counts everything in the vocabulary size. `initial_alphabet=pre_tokenizers.ByteLevel.alphabet()` puts all 256 bytes in it even if the training text lacks some, so that any text can be encoded, and `special_tokens=[EOT]` makes `<|endoftext|>` id 0, a token no merge produces. That leaves 8,192 − 257 = 7,935 merges.

The tokenizer is trained on the training split only, so that nothing the run learns, not even its vocabulary, has seen the held-out text. The difference shows: the training text takes 3.921 bytes per token and the held-out text 3.834, so the held-out text needs 2.3% more tokens per byte. Training is deterministic; trained twice, with one thread or four, it gives the same `tokenizer.json`. Not every id is used: 87 of the 8,192 never occur in the training tokens. Seventy are byte symbols that the text never needs alone, such as control characters and the bytes 0xC0, 0xC1 and 0xF5 to 0xFF, which UTF-8 never uses; seventeen are merges, such as `Ġinclud`, that occur only inside longer tokens. Their rows of the embedding never receive a gradient. Save the tokenizer beside the token files, as the compute block does with `tok.save`: the files hold ids, which mean nothing without the tokenizer that wrote them, and the released model needs it too.

Then the corpus is tokenized once. `encode_to_file` encodes the documents with `encode_batch`, which runs in Rust on all the machine's cores, appends the end-of-text id to each document, and writes the ids to a file of `uint16`, 2 bytes each, through `np.memmap`. It returns the file **memory-mapped** read-only: the array is the file, the operating system reads in only the pages a slice touches, and its page cache keeps them for every process that maps the same file. Once its pages are cached, reading a window is a copy from memory, whatever the size of the file. Each document ends with the end-of-text id, as in nanoGPT; llm.c puts it before each document instead. Either way, a window that crosses the boundary between two documents shows the model where one stops and the next begins. Whether attention should also be blocked there is [Foundation Models, Module 19](../llm/module_19_EN.html#packing)'s question, and the project does not block it.

One trap. By default `tokenizers` recognises a special token's text anywhere in its input, so a web page that contains the characters `<|endoftext|>`, as pages about language models do, would be encoded with the end-of-text id in its middle: a false document boundary. nanoGPT and llm.c encode GPT-2's tokens with tiktoken's `encode_ordinary`, which ignores special tokens. Here `encode_to_file` sets the tokenizer's `encode_special_tokens` while it encodes documents, which, despite its name, encodes a special token's text as ordinary text, so that only the id it appends marks an end. The sample contains no such text; the compute block counts exactly one end-of-text id per document, the check that would catch it.

`uint16` holds the integers 0 to 65,535, so it stores the ids of any vocabulary of up to 65,536 tokens, at half the size of `int32` and a quarter of `int64`. The project's 8,192 ids use 13 of its 16 bits. GPT-2's 50,257 tokens, padded to the 50,304 rows of the series' 124M model (Module 9), fit too: a 50,304-token vocabulary needs nothing more, since its 47 padding ids never occur in the data and 15,232 values are still spare. A vocabulary of more than 65,536 tokens, such as Llama 3's of about 128,000, needs `uint32` and a file twice as large. `encode_to_file` asserts the bound before it writes, because a cast does not check it: NumPy's `astype(np.uint16)` turns 70,000 into 4,464 without a warning. The model cannot index with `uint16` either: `nn.Embedding` takes `int32` or `int64` indices and `F.cross_entropy` wants `int64` targets, so the loader converts each batch as it reads it, and the file stays small.

::: example What the token files hold
The sample's 2,443,794 training and 105,081 validation tokens are 2,548,875 in all. At 2 bytes each they take 5,097,750 bytes, 51.0% of the 9,985,877 bytes of text, which is 3.918 bytes of text per token; the compute block's `train.bin` and `val.bin` are 4,887,588 and 210,162 bytes. As `int64`, the type the model indexes with, they would take 20,391,000 bytes. The 8,192 ids are $2^{13}$. The 124M model's 50,304 ids are 47 more than GPT-2's 50,257 and leave 15,232 of `uint16`'s 65,536 values unused. A wrapped cast is arithmetic modulo $2^{16}$: $70{,}000-65{,}536=4{,}464$.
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

Then keep the files. The project's `prepare_data` writes them to a temporary folder, so that runs side by side never share one, and deletes it at exit; give it a folder and it keeps them:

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

Real runs store tokens the same way, as raw arrays of token ids: nanoGPT in one file, llm.c in many. nanoGPT's `data/openwebtext/prepare.py` encodes OpenWebText with tiktoken's GPT-2 encoding, appends end-of-text to each document, holds out 0.0005 of the 8,013,769 documents (4,007) and writes one `train.bin` of `uint16` with no header: 9,035,582,198 tokens, 18.1 GB. Its `get_batch` draws random windows as the project's `Loader` does, and maps the file afresh at every batch, against a memory leak that its comment links to. llm.c's `dev/data/fineweb.py` writes **shards**, files of 100 million tokens each. Each starts with a header of 256 `int32` values, 1,024 bytes, holding a magic number (20240520), a version (1) and the number of tokens, which follow as `uint16`; its Llama 3 variant writes `uint32` tokens under magic number 20240801 and version 7. The first shard is the validation set. Any `uint16` array will do for the project's `Loader`, so it can read such a shard directly:

```python norun
# One of llm.c's shards: 256 int32 values of header, then the tokens (dev/data/data_common.py)
header = np.fromfile(path, dtype=np.int32, count=256)
assert header[0] == 20240520 and header[1] == 1         # GPT-2 tokens as uint16 (Llama 3: 20240801, 7, uint32)
tokens = np.memmap(path, dtype=np.uint16, mode="r", offset=1024, shape=(int(header[2]),))
loader = Loader(tokens, batch_size=16, context=1024)
```

At terabyte scale the format stays and the work around it changes. FineWeb-Edu's 1.3 trillion tokens take 2.6 TB as `uint16`, 13,000 of llm.c's shards. If its text has the sample's 4.6 bytes per GPT-2 token (the sample's 9,985,877 bytes are about 2.16 million GPT-2 tokens), it is about 6.0 TB; at the 7.4 MB a second at which this machine's four cores encode the sample, tokenizing it would take nine days, so it is a batch job spread over many machines, which a thousand cores finish in about an hour. The shards live on a parallel file system or an object store, which answer each request with a delay of their own, so loaders read whole shards in a shuffled order and shuffle within a buffer rather than drawing windows anywhere in the corpus, and the loader's position becomes a shard, an offset in it and a shuffle state. Building a corpus at that scale, from crawl to deduplicated shards, belongs to a possible companion series, not to this one.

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

## A held-out split and bits per byte {#split}

The held-out split answers one question: how well does the model predict text it has not trained on? Split by window, and the answer flatters the model. Cut the token stream into windows and put every twentieth in the validation set, and each held-out window sits between training windows of the same document: the model has trained on its topic, its names and its phrasing, and, if training windows may start anywhere, as the project's do, on the held-out window's own tokens inside overlapping training windows. **Split by document**, and no held-out token's document is in training. nanoGPT splits OpenWebText by document. llm.c splits by position: the first shard is the validation set, so the one document that straddles the first two shards has its beginning held out and its end trained on, a small leak, but one that a split by document cannot have.

`split_documents` holds a document out if $\text{crc32}(\text{id})/2^{32}<0.05$, a hash of its id alone. That makes the split deterministic, so every machine and every rerun makes the same one. Since it looks at one document at a time, it does not depend on the order or the size of the corpus: a document added later never moves an existing one across the split. A seeded shuffle, which nanoGPT uses, has the first property but not the others, since adding documents changes the permutation. Python's built-in `hash` fails the first: Python salts the hashes of strings with a random value in every process, unless `PYTHONHASHSEED` is set, so a split made with it would change from run to run. The share of held-out documents comes out near 5%, not at it: 97 of the 2,000.

::: example Which side of the split
The first held-out document is the corpus's 21st, `<urn:uuid:8026eb8e-2045-4425-bfb5-1eb355f7472a>`. Its CRC-32 is 102,289,864, and $102{,}289{,}864/2^{32}\approx0.0238<0.05$, so it is held out, in this corpus or any other that contains it. The first document's is 2,599,919,716, or 0.605 of $2^{32}$: training. If each document is held out with probability 0.05, 2,000 documents give $2{,}000\times0.05=100$ on average, with a standard deviation of $\sqrt{2{,}000\times0.05\times0.95}\approx9.7$, so 97 is unremarkable. The compute block's first 1,000 documents put 46 in validation, all of them among the 97.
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

The tokenizer and the split meet in the loss. Nats per token depend on the tokenizer: a tokenizer with longer tokens makes fewer, harder predictions over the same text ([Foundation Models, Module 1](../llm/module_01_EN.html#loss)). **Bits per byte** divides the total loss by the text's bytes instead, and compares models whatever their tokenizers:
$$
\text{bits per byte}=\frac{\sum_t\ell_t}{\ln 2\,\sum_t b_t},
$$
where $\ell_t$ is the loss in nats at target $t$ and $b_t$ the number of bytes its token stands for. `token_bytes` gives $b$ for every id: in the byte-level alphabet each byte is one character, so a token's length as a string is its length in bytes. End-of-text stands for no bytes, but its loss counts, since predicting where a document ends is part of predicting the text. `evaluate` scores the first 64 non-overlapping windows of the validation split, the same ones every time, and returns both measures. Bits per byte is only as good as its byte count, and the count can be checked exactly: the bytes of the validation tokens add up to the validation text's 402,835 bytes. Compare runs on the same windows: the first tokens of each window are predicted with little context, so the context length and the windows change the number.

Two baselines frame a run. The **uniform baseline** gives each of the $V$ ids probability $1/V$, so it scores $\ln V$ nats per token, 9.011 for 8,192 ids, and a model at initialisation scores about that. The **unigram baseline** predicts every token with its frequency in the training split, so it scores what a model reaches by learning frequencies alone: 7.269 nats per token, 2.735 bits per byte on the validation split. A run whose held-out loss stalls at the unigram baseline is using no context; look for targets that are not the next tokens of their inputs.

::: example Bits per byte by hand
After 40 steps, the compute block's tiny model scores 7.487 nats per token on the first 4,096 validation targets, which spell 17,071 bytes: $7.487\times4{,}096/(\ln2\times17{,}071)\approx2.592$ bits per byte. The uniform baseline over the whole validation split is $\log_2 8{,}192=13$ bits per token, and the split has 105,081 tokens for 402,835 bytes, so it scores $13\times105{,}081/402{,}835\approx3.391$ bits per byte. A tokenizer with longer tokens would cut the same bytes into fewer tokens, so a model that is just as good per byte would score more nats per token: the conversion is nats per token $=$ bits per byte $\times\ln2\times$ bytes per token, and the unigram baseline's $2.735\times\ln2\times3.834\approx7.27$ nats per token is the compute block's 7.269.
```check
rounds(Float("7.487")*4096/(log(2)*17071), "2.592")
same(log(8192, 2), 13)
rounds(log(8192), "9.011")
rounds(Rational(13*105081, 402835), "3.391")
rounds(Float("2.735")*log(2)*Float("3.834"), "7.27")
holds(abs(Float("7.269")/(log(2)*Rational(402835, 105081)) - Float("2.735")) < Float("0.001"))
```
:::

## Batches and an exact resume {#loader}

`Loader.next_batch` draws the start of every sequence in the batch uniformly from the training tokens, cuts a window of $T+1$ tokens at each, converts the windows to `int64`, and returns the first $T$ tokens of each as inputs and the last $T$ as targets, the same tokens shifted by one, as in Module 1. Windows ignore document boundaries: a window may hold the end of one document, an end-of-text token and the start of the next. That is [Foundation Models, Module 19](../llm/module_19_EN.html#packing)'s concatenation, cut at random offsets.

The starts are drawn with replacement, so one epoch's worth of batches, as many targets as the split has tokens, does not show the model every token once. Over $n$ tokens, a given token is one of the $T$ targets of a random window with probability $T/(n-T)$, so after $k$ windows it has been missed with probability
$$
\Bigl(1-\frac{T}{n-T}\Bigr)^{k}\approx e^{-kT/n},
$$
about $1/e\approx37\%$ after one epoch's worth, $kT=n$. Another 37% has been a target once and the rest more than once. When the corpus is far larger than the run, as FineWeb-Edu's 1.3 trillion tokens are beside the 10 billion of Module 9's 124M plan, this hardly matters: almost every token is seen once or never either way. When a run must see each token once per epoch, its loader reads the windows in a permutation instead, as llm.c reads the samples of its shards, and its position is its place in the permutation (Exercise 2.3).

::: example One epoch's worth of random windows
The training split has $n=2{,}443{,}794$ tokens. Batches of 16 windows of $T=128$ targets give $\lfloor n/2{,}048\rfloor=1{,}193$ batches, 19,088 windows and 2,443,264 targets in one epoch's worth. A token is missed by one window with probability $1-128/2{,}443{,}666$, and by all of them with probability $0.368$, so 36.8% of the tokens are never a target; the counts of a token's hits are close to Poisson with mean 1, so 36.8% are a target once and $1-2/e\approx26.4\%$ more than once. The compute block counts 36.9%, 36.9% and 26.2%. Three epochs' worth would still miss $e^{-3}\approx5.0\%$.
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

The loader's position, the **loader state**, is the state of its random generator. A run that stops and restarts must draw its next batch from where the generator stopped, or it trains on different data from the run it continues. `Loader.state_dict` returns `self.rng.bit_generator.state`, and `save_checkpoint` stores it with the weights, the optimiser's state, the step and torch's random state: what [Foundation Models, Module 20](../llm/module_20_EN.html#operations) lists for the checkpoint itself, with the configuration, the tokenizer and a data manifest kept beside it. Three details decide whether that works.

- **Save the whole state.** NumPy's PCG64 generator keeps a 128-bit state and a 128-bit increment, and also half of a 64-bit draw that it has not used yet (`has_uint32` and `uinteger`), because the loader's starts are drawn 32 bits at a time. A generator restored from its 128-bit numbers alone is one half-draw out, and every later batch differs.
- **Save plain types.** `torch.load(..., weights_only=True)` loads only tensors, primitive types and dictionaries, so it refuses a pickled NumPy `Generator` but accepts its state, a dictionary of a name and four integers.
- **Restore, do not rebuild.** A restart that builds the loader again from the run's seed replays the run's first batches. nanoGPT does this: its checkpoint holds the model, the optimiser, the iteration, the best validation loss and the configuration, and every start seeds torch with 1337 plus the rank, from which `get_batch` draws. So a resumed nanoGPT run draws its batches from the start of the same random sequence again. llm.c's state file stores the shard, the position in it and the shuffle state.

A loader can also keep no state: make each step's batch a function of the step number, which the checkpoint holds anyway, as PaLM's data pipeline did ([Foundation Models, Module 20](../llm/module_20_EN.html#operations)); `np.random.default_rng([seed, step])` gives each step a generator of its own.

Under data parallelism, each rank draws the starts of the whole global batch from the same seed and keeps its own slice, so the ranks agree without talking to each other and together see exactly the batch one process would (Module 5). Because every rank's generator state is then the same, a checkpoint can also resume on a different number of ranks and see the same global batches (Module 6 resumes one from four ranks on two). TorchTitan, PyTorch's reference trainer, does it differently at its commit of 23 December 2026: in a pipeline built on the Grain library, it tokenizes text as it loads it, shuffles a dataset it can index globally and gives each data-parallel rank a slice, or shuffles a streamed one within a buffer of 1,000 rows per rank by default, saves one iterator state per data-parallel rank, and refuses to resume after the data-parallel degree changes.

The loader must never keep the model waiting, and for text it does not. On this machine it assembles a batch of 16 windows of 129 tokens in 0.06–0.07 ms, about 30 million input tokens a second, roughly 7,000 to 10,000 times the 3,300–4,200 tokens a second at which the project's default model trains on one CPU thread (Module 3 measures it). On a GPU the gap narrows but stays wide: Module 9's 124M plan trains 462,877 tokens a second on each H100 at its assumed 40% MFU, 0.142 s per step for 64 sequences of 1,024 tokens per GPU, and such a batch took 0.23–0.25 ms to assemble here, under 0.2% of the step. What a GPU adds is the copy to its memory, which can run asynchronously, overlapping the computation, when it starts from **pinned memory**, host memory that the operating system may not page out; nanoGPT's `get_batch` does this with `pin_memory()` and `non_blocking=True`. A loader that tokenizes, decodes images or reads remote files needs worker processes and a queue ([Systems for AI, Module 3](../ai-systems/module_03_EN.html#feeding)).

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

::: compute Tokens, a split and an exact resume
Prepare the sample: split it by document, train the tokenizer on the training split, write both splits as `uint16` files, and check them. Then test the split rule, score the uniform and unigram baselines, count what one epoch's worth of random windows covers, check that four ranks' slices make one process's batch, and resume a loader from a checkpoint file for 100 batches, restored, rebuilt from its seed, and restored from half its state. Last, train the tiny model for 40 steps, save a checkpoint at step 20, resume it in freshly built objects with other weights and another seed, and compare. The first block is the project's data code, with `encode_to_file`'s handling of a literal end-of-text described above, this lesson's fix, now in `core.py`. The second is the project's model and training code, unchanged from the project's core, less the helpers for several processes that Module 5 uses; this lesson uses its `evaluate`, which reports bits per byte, and its `save_checkpoint` and `load_checkpoint`, which carry the loader's state. The third is the experiment.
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

Everything checks. The two files are exactly 2 bytes per token, the validation tokens' bytes add up to the text's, the first held-out document decodes to its text, and the saved tokenizer gives the same ids. The split rule picks the same 97 documents from a shuffled corpus, and a smaller corpus's held-out documents are a subset of them. One epoch's worth of random windows misses 36.9% of the tokens, as the formula says. The loader restored from the checkpoint file repeats the original run's next 100 batches exactly; the one rebuilt from the seed matches none of them, because it repeats batches 1 to 100; and the one restored from the 128-bit state alone matches none, because at step 37 the generator held a spare half-draw (`has_uint32` is 1). The training run resumed at step 20, in a model built with other weights and a loader with another seed, ends with every weight equal bit for bit to the uninterrupted run's, and its losses for steps 21 to 40 are identical. Its checkpoint is 7.6 MB, 12 bytes for each of the 631,104 parameters: the weights and Adam's two moments in fp32. Before training the model scores 9.024 nats per token, about $\ln V$; after 40 steps, 2.592 bits per byte on the first 4,096 held-out targets, still short of the unigram baseline's 2.542 on the same targets. Module 4 trains the modern decoder long enough to leave it behind.

```check
rounds(631104*12/Float(10**6), "7.6")
rounds(log(8192), "9.011")
holds(abs(Float("9.024") - log(8192)) < Float("0.02"))
holds(Float("2.592") > Float("2.542"))
```

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 3](../llm/module_03_EN.html#bpe) runs byte-pair encoding by hand and [weighs a vocabulary's size](../llm/module_03_EN.html#vocab); [Module 19](../llm/module_19_EN.html#packing) packs documents into sequences and counts what attention across documents costs; [Module 1](../llm/module_01_EN.html#loss) defines bits per byte. [Module 7](../llm/module_07_EN.html#filters) explains quality classifiers such as FineWeb-Edu's, [Module 8](../llm/module_08_EN.html#contamination) checks benchmarks against the training data, [Module 9](../llm/module_09_EN.html#documentation) documents a corpus and its licences, and [Module 20](../llm/module_20_EN.html#operations) lists what a checkpoint must hold. [AI Module 7](../ai/module_07_EN.html#lab2) writes byte-pair encoding from scratch and compares three tokenizers; [AI Module 8](../ai/module_08_EN.html#s4) places the tokenizer and packing in a pretraining data pipeline and [trains a small GPT on TinyStories](../ai/module_08_EN.html#lab2). [Systems for AI, Module 3](../ai-systems/module_03_EN.html#feeding) sizes the loader processes that keep a GPU fed. In this series, Module 5 splits the loader's batches over ranks, Module 6 resumes a checkpoint on a different number of ranks, and Module 10 changes the data mixture during a run.

## Exercises {#exercises}

:::: exercise Storage for the 124M plan {#ex-2-1} ★
Module 9's 124M plan trains on 9,999,745,024 tokens of GPT-2's vocabulary padded to 50,304. (a) Which integer type stores them, and how large is the token file? (b) As llm.c's shards of $10^8$ tokens with 1,024-byte headers, how many files, and how large is a full one? (c) The plan trains 462,877 tokens a second on each of 8 GPUs. At what rate must the loaders read? (d) What would `int64` cost, and what would `uint32`, which a vocabulary of about 128,000 tokens needs?
::: solution
(a) `uint16`, since every id is below $50{,}304\le65{,}536$: $2\times9{,}999{,}745{,}024=19{,}999{,}490{,}048$ bytes, 20.0 GB. At the sample's 4.6 bytes of text per GPT-2 token, the text itself is about 46 GB, so the token file is 43% of it. (b) $\lceil9{,}999{,}745{,}024/10^8\rceil=100$ files: 99 full ones of $2\times10^8+1{,}024=200{,}001{,}024$ bytes and a last one of 99,745,024 tokens. (c) $8\times462{,}877\times2=7{,}406{,}032$ bytes a second, 7.4 MB/s, in about 3,600 random windows of 1,025 tokens a second: easy for an SSD, or for the page cache of a machine whose memory holds the 20 GB file. (d) `int64` would take 80.0 GB, four times as much; `uint32` takes 40.0 GB and 14.8 MB/s.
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

:::: exercise Which vocabulary predicts better? {#ex-2-2} ★★
Train byte-level BPE tokenizers of 1,024, 4,096 and 16,384 tokens on the training split, as the compute block trains its 8,192, and score the unigram baseline on the validation split in nats per token and in bits per byte, with the uniform baseline's bits per byte beside it. Which vocabulary does each measure favour, and why do they disagree? Check one row against the conversion between the two measures.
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
With the compute block's 8,192 row (3.834 bytes per token, 7.269 nats per token, 2.735 and 3.391 bits per byte), the two measures run in opposite directions. Per token the unigram baseline gets worse as the vocabulary grows, from 6.046 to 7.495 nats; per byte it gets better, from 3.509 to 2.568 bits. A larger vocabulary makes longer tokens, 4.210 bytes each at 16,384 against 2.486 at 1,024, so each prediction covers more text and is harder, while the inventory of tokens itself captures structure inside words that a unigram model over short tokens cannot: a unigram model over 16,384 tokens is a better model of the bytes. Only bits per byte compares across tokenizers; the per-token figures agree with it through $\text{nats per token}=\text{bits per byte}\times\ln2\times\text{bytes per token}$, as $2.568\times\ln2\times4.210\approx7.49$ shows. The uniform baseline improves only a little per byte, from 4.022 to 3.325. A larger vocabulary is not free: the embedding has $V\times d$ parameters, 1,048,576 of the default model's 1,852,544 (57%) at 8,192 tokens, twice that at 16,384, and the output layer's softmax runs over all $V$.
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

:::: exercise Every window once {#ex-2-3} ★★★
Write an `EpochLoader` that reads every window of $T+1$ tokens, at a stride of $T$, once per epoch, in a fresh random order, from a random offset in $[0,T)$, and whose state is just two integers, the epoch and the batch within it. Rebuild the order and the offset from `np.random.default_rng([seed, epoch])` rather than saving them. Keep `Loader`'s interface, ranks included. Test it on a token array whose tokens are their own positions: one epoch should make every token a target once, except those before the offset and in the tail; a resume 37 batches before the end of an epoch should reproduce the next 100 batches across the boundary; and four ranks' slices should make one batch. What does it give up against the random windows of `Loader`, and what does the offset buy back?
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
In epoch 0 the offset is 108, so the windows start at $108+128k$. There are $\lfloor(1{,}000{,}003-1-108)/128\rfloor=7{,}811$ of them, filling 488 batches of 16, with 3 windows left over; the 488 batches make $488\times16\times128=999{,}424$ targets, each exactly once, and the 579 tokens left out, 0.06%, are the offset, the last partial batch and the tail. Against random windows, nothing is repeated within an epoch and nothing missed. The state is two integers because the order and the offset are functions of the seed and the epoch, the same idea as a batch that is a function of the step. What it gives up is variety within an epoch: every window starts at the same offset, so a token sits at the same position in its window, with the same amount of context before it, throughout the epoch. A fresh offset each epoch, 66 in epoch 1, moves every boundary, so over several epochs each token is seen with different contexts, as random windows give at every step.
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

## Check yourself {#quiz}

```quiz
? A held-out window comes from a document whose other windows are in the training split. What goes wrong?
- [ ] Nothing, as long as the window itself was never a training window
- [x] The model has trained on the rest of its document, its topic, names and phrasing, so the held-out loss flatters it
- [ ] The tokenizer cannot encode the window
> Split by document: with $\text{crc32}(\text{id})/2^{32}<0.05$ no held-out token's document is in training, and the split does not depend on the corpus's order or size.

? A run restarts from a checkpoint with the weights, the optimiser and the step, and builds its loader again from the run's seed. What does it train on?
- [ ] The batches it would have seen, since the seed is the same
- [x] The batches of its first steps again: from the restart it repeats the run's batch sequence from the beginning
- [ ] Random batches that match none of the original run's
> In the compute block the re-seeded loader matched 0 of the next 100 batches, because it repeated batches 1 to 100; restoring the generator's whole state matched all 100.

? A tokenizer has 100,000 tokens. How should its token file store the ids?
- [ ] As `uint16`, which halves the file
- [x] As `uint32`, because `uint16` holds only the ids 0 to 65,535
- [ ] As `int64`, because the model indexes with it
> A cast to `uint16` would silently wrap ids above 65,535, 70,000 becoming 4,464; `int64` is what each batch is converted to, not what the file needs.
```
