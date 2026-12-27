---
title: Sequences and long context
part: 6
minutes: 90
needs: Modules 4 and 12; Module 17 for RoPE
lead: Turn documents into training sequences without waste, and extend a model to contexts far longer than most of its training saw.
goals:
  - Pack documents into sequences, and count what padding, truncation and attention across documents cost
  - Explain why long contexts come late in a run, and find the RoPE pairs that never complete a turn in training, 18 of 64 for a head of width 128 with base 10,000 at 4,096 tokens
  - Compare position interpolation, a larger RoPE base and YaRN, and test a long-context model with needles, RULER and loss by position
---

Module 5's model trained on windows of 16 tokens cut from one stream of sentences. A real corpus is a collection of documents, from a few lines to a book, and a real run must decide what the toy could ignore: how documents become training sequences, how long the sequences are, and how the model learns to use contexts far longer than most of its training saw. Llama 3 405B trained on 15.6 trillion tokens in sequences of 8,192, then on sequences lengthened in six stages to 128K tokens (131,072), over about 800 billion tokens. DeepSeek-V3 trained on 14.8 trillion tokens in sequences of 4K, then extended them to 32K and 128K in two phases of 1,000 steps. This lesson explains why runs are built this way, and what each choice costs.

## Building sequences {#packing}

A batch is an array of $B$ rows of $T$ tokens, but documents come in every length. **Padding** gives each document rows of its own, spreads a document longer than $T$ over several rows, and fills the rest of its last row with a padding token whose positions are left out of the loss. The model still computes on the padding. Krell and others (2021) found that padding made up 50% of the tokens of BERT's Wikipedia pretraining data at length 512, even after BERT's preprocessing had packed sentences together, so that skipping it doubled the throughput. **Packing** puts several documents in a row instead. Its simplest form, **concatenation**, joins the documents into one stream, each followed by an **end-of-text token**, a sentinel such as `<|endoftext|>`, and cuts the stream into rows of $T$. No compute is wasted, and the end-of-text token marks where one document stops and the next begins.

Concatenation has two costs. The first is **truncation**: a document that straddles the boundary between two rows is cut in two, and its second piece is trained without the first as context. Documents longer than $T$ must be cut anyway, but concatenation also cuts short documents that happen to straddle a boundary. **Best-fit packing** (Ding and others, 2024) cuts only the documents longer than $T$, into pieces of at most $T$ tokens, then places the pieces in rows, longest first, each into the open row with the least room that still holds it: the best-fit-decreasing heuristic for bin packing. Most documents are short, so the small ones fill the gaps. On a web corpus and a code corpus, best-fit packing needed at most 0.01% more rows than concatenation. Models of 7 and 13 billion parameters trained on rows of 2,048 or 8,192 tokens packed this way did better than with concatenation, by up to 4.7% in relative terms on reading comprehension and up to 16.8% on following a given context, and the code models made up to 58.3% fewer undefined-name errors, a form of hallucination.

The second cost is **attention across documents**. Within a packed row the causal mask lets every token attend to everything before it, including unrelated documents earlier in the row. A row of $T$ tokens has $T(T+1)/2$ causal query–key pairs, each query paired with itself and every earlier key. If the row holds pieces of documents of lengths $\ell_1,\dots,\ell_k$, the pairs within a piece number $\sum_j\ell_j(\ell_j+1)/2$, so the share of pairs that join two documents is
$$
1-\frac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}.
$$
A **document mask**, a block-diagonal causal mask, removes them: each token sees only the earlier tokens of its own document. With RoPE, whose scores depend only on offsets, a masked row then computes exactly what each document would compute alone, which is how Ding and others trained; with learned positions, the positions must also restart at each document, as Krell and others did for BERT. The evidence on the mask is mixed. The Llama 3 team found that it had limited impact in standard pretraining but was important when they continued pretraining on very long sequences. Zhao and others (2024) trained models of 1.3 billion parameters on 150 billion tokens: with the mask, the average held-out perplexity fell from 9.17 to 8.41 with rows of 2,048 tokens and from 9.07 to 8.08 with rows of 8,192, for 4% lower throughput in their implementation. DeepSeek-V3 packs documents as Ding and others do, but does not mask attention across them.

::: example Five documents in rows of eight
Ding and others illustrate packing with five documents of 14, 7, 5, 2 and 3 tokens and rows of $T=8$. Padding needs six rows, two for the long document and one for each of the others: 48 slots for 31 tokens, of which 17, or 35.4%, are padding. Concatenation needs only $\lceil31/8\rceil=4$ rows but cuts three documents: the one of 14 tokens, which no row can hold, and those of 7 and 5, which straddle row boundaries. Best-fit packing cuts the long document into 8 and 6 and places the pieces 8, 7, 6, 5, 3 and 2 in turn: the first four each open a row, the 3 goes into the row holding 5, the only one with room for it, and the 2 into the row holding 6. The rows are (8), (7), (6, 2) and (5, 3): four rows, one slot of padding, and only the long document cut. Without a document mask, the row (6, 2) has $8\times9/2=36$ causal pairs, of which $6\times7/2+2\times3/2=24$ lie within a document, so a third of its pairs join two documents.
```check
docs_ = [14, 7, 5, 2, 3]
same(sum(docs_), 31)
same(sum(ceiling(Rational(n_, 8)) for n_ in docs_), 6)
same(6*8 - 31, 17)
rounds(Rational(17, 48), "0.354")
same(ceiling(Rational(31, 8)), 4)
starts_ = [sum(docs_[:j_]) for j_ in range(5)]
same([n_ for s_, n_ in zip(starts_, docs_) if s_//8 != (s_ + n_ - 1)//8], [14, 7, 5])
def best_fit_rows_(items_, T_):
    chunks_ = []
    for n_ in items_:
        chunks_ += [T_]*(n_//T_) + ([n_ % T_] if n_ % T_ else [])
    rows_ = []
    for n_ in sorted(chunks_, reverse=True):
        fits_ = [r_ for r_ in rows_ if T_ - sum(r_) >= n_]
        if fits_:
            min(fits_, key=lambda r_: T_ - sum(r_)).append(n_)
        else:
            rows_.append([n_])
    return rows_
same(best_fit_rows_(docs_, 8), [[8], [7], [6, 2], [5, 3]])
same(4*8 - 31, 1)
same(8*9//2, 36)
same(6*7//2 + 2*3//2, 24)
same(Rational(36 - 24, 36), Rational(1, 3))
```
:::

## Extending the context {#extend}

Why not train on long sequences from the start? Module 4 counted attention's own work: a position that sees $t$ tokens spends about $4Ldt$ FLOPs on its scores and weighted sums in the forward pass, $2LTd$ per token on average over a causal sequence of $T$ tokens, against $2N\approx24Ld^2$ for the weights. Attention's share of the forward FLOPs is therefore
$$
\frac{2LTd}{24Ld^2+2LTd}=\frac{T}{12d+T},
$$
which grows with $T$ until attention dominates. The Llama 3 paper gives this growth as the reason it trained on long sequences only at the end. Xiong and others (2023) computed what the order saves. A model of 7 billion parameters trained on sequences of 32,768 tokens throughout took $3.78\times10^{22}$ FLOPs; one trained on 4,096 tokens for the first 80% of the same number of tokens and on 32,768 for the rest took 40% fewer, and reached the same or slightly lower perplexity on three validation sets. Their counts make a token's cost proportional to $6d+T$, charging attention for every entry of the $T\times T$ matrix of scores, twice the causal count above; by that count, $12d+T$ with the model's width of 4,096, the saving would be 28%. The activations grow with $T$ as well (Module 12). Llama 3 split each 128K sequence across 16 GPUs to fit it in memory, by context parallelism: it cut the sequence into 32 chunks and gave GPU $i$ chunks $i$ and $31-i$, one early and one late, which evens out the work, since under the causal mask late tokens attend to more keys.
```check
rounds(Rational(2270, 3783), "0.60")
d7_ = 4096
same(Rational(8, 10)*Rational(6*d7_ + 4096, 6*d7_ + 32768) + Rational(2, 10), Rational(6, 10))
rounds(1 - Rational(8, 10)*Rational(12*d7_ + 4096, 12*d7_ + 32768) - Rational(2, 10), "0.28")
same(2*16, 32)
```

::: example Attention at 8K and 128K
A decoder of width $d=4{,}096$, that of Llama 3 8B, spends $8{,}192/(49{,}152+8{,}192)=1/7\approx14.3\%$ of its forward FLOPs per token on attention at $T=8{,}192$, and $131{,}072/(49{,}152+131{,}072)\approx72.7\%$ at $T=131{,}072$. A token at the longer length costs $180{,}224/57{,}344\approx3.14$ times as much. Llama 3 8B's grouped-query attention and wider MLP move its parameter count away from $12Ld^2$, so these shares are estimates.
```check
d8_ = 4096
same(12*d8_, 49152)
same(Rational(8192, 12*d8_ + 8192), Rational(1, 7))
rounds(Rational(8192, 12*d8_ + 8192), "0.143")
rounds(Rational(131072, 12*d8_ + 131072), "0.727")
same(12*d8_ + 131072, 180224)
same(12*d8_ + 8192, 57344)
rounds(Rational(180224, 57344), "3.14")
```
:::

Positions add a second problem. Module 17 introduces rotary position embeddings (RoPE; Su and others, 2021). Inside every attention layer, the query and key of a head of width $d_h$ are split into $d_h/2$ pairs of coordinates, and pair $i$ is rotated by the angle $t\theta_i$ at position $t$, with
$$
\theta_i=b^{-2i/d_h},\qquad i=0,\dots,d_h/2-1,
$$
for a base $b$, 10,000 in the original. The score between a query at $t$ and a key at $s$ then depends on the positions only through the angles $(t-s)\theta_i$. Pair $i$ completes a turn every $\lambda_i=2\pi/\theta_i$ tokens, its **wavelength**, which runs from $2\pi\approx6.28$ tokens for pair 0 to $2\pi b^{1-2/d_h}$ for the last, 54,410 tokens for a head of width 128 at base 10,000.

A model trained on sequences of $T$ tokens meets offsets from 0 to $T-1$. A pair whose wavelength is shorter than $T$ has turned full circle in training and met every angle. A pair whose wavelength is longer has met only the arc from 0 to $(T-1)\theta_i$, and longer offsets give it angles the model has never seen. Chen and others (2023) showed the result. LLaMA 7B, trained on 2,048 tokens, reached perplexities above 1,000 at 4,096 tokens and beyond, which they call comparable to untrained models. Training directly on longer sequences helped only slowly: after 10,000 steps on 8,192 tokens, the longest distance at which the model could retrieve a passkey hidden in filler text had grown from 2,048 tokens to 2,560.

::: example Which pairs never turn
A head of width $d_h=128$ has 64 pairs. With base 10,000, pair $i$ has wavelength $2\pi\times10{,}000^{i/64}$, longer than $T=4{,}096$ when $10{,}000^{i/64}>4{,}096/2\pi\approx651.9$, that is, when $i>64\log651.9/\log10{,}000\approx45.03$. Pair 45 turns every 4,080 tokens and pair 46 every 4,712, so pairs 46 to 63, 18 of the 64, never complete a turn in training. The slowest, pair 63, reaches at most $4{,}095\,\theta_{63}\approx0.473$ radians, about 27°. Run at 131,072 tokens, it would turn through 15.1 radians, 2.4 full turns, and most of the angles it passes would be new.
```check
rounds(4096/(2*pi), "651.9")
rounds(64*log(4096/(2*pi))/log(10000), "45.03")
rounds(2*pi*10000**Rational(45, 64), "4080")
rounds(2*pi*10000**Rational(46, 64), "4712")
rounds(2*pi*10000**Rational(63, 64), "54410")
holds(2*pi*10000**Rational(45, 64) < 4096)
holds(2*pi*10000**Rational(46, 64) > 4096)
same(63 - 46 + 1, 18)
th63_ = 10000**Rational(-63, 64)
rounds(4095*th63_, "0.473")
rounds(4095*th63_*180/pi, "27")
rounds(131071*th63_, "15.1")
rounds(131071*th63_/(2*pi), "2.4")
```
:::

Three remedies change the angles that a long sequence produces, and each is followed by training at the new length.

- **Position interpolation** (Chen and others, 2023) divides every position by an extension factor $\kappa=T'/T$ to run at length $T'$ (the papers write $s$, which here is a key's position). The largest offset, $T'-1$, becomes $(T'-1)/\kappa$, less than $T$, so the angles stay within the span that training covered. The price is resolution: neighbouring tokens are now $1/\kappa$ apart, so every pair, the fastest included, turns $\kappa$ times less per token. Chen and others extended LLaMA models from 2,048 tokens to as many as 32,768 with 1,000 steps of training. Extended to 8,192, LLaMA 7B's perplexity on books (PG-19) was 16.10 before any training and 7.12 after 200 steps, already below the original's 7.20 at 2,048, and after 200 steps it found the passkey anywhere in the window. Within the original window the extended models lost a little: up to 2% on standard benchmarks for those extended to 8,192. Peng and others (2023) report that earlier fine-tunes with interpolation reached only about $\kappa=8$ before the model's outputs began to degrade.
- **A larger base** slows the pairs unequally. Raising $b$ to $b'$ multiplies $\theta_i$ by $(b/b')^{2i/d_h}$: pair 0 keeps $\theta_0=1$, while the slowest pair slows by almost $b'/b$. Xiong and others raised the base from 10,000 to 500,000 and continued pretraining Llama 2 on 400 billion tokens, in sequences of 32,768 tokens for the 7B and 13B models and 16,384 for the 34B and 70B. In their comparisons it did better than position interpolation, and the exact base mattered little. Exercise 19.3 shows what the change does to the angles. Llama 3 used a base of 500,000 from the start of pretraining, citing Xiong and others' finding that it works up to 32,768 tokens.
- **YaRN** (Peng and others, 2023) sorts the pairs by the number of turns $r_i=T/\lambda_i$ they make within the training length. Pairs with $r_i<1$ are interpolated by $\kappa$, as in position interpolation; pairs with $r_i>32$, which have met every angle many times, are left alone; those between get a blend that moves linearly with $r_i$. Its authors chose these thresholds for Llama models. YaRN also divides the attention logits by a temperature $\tau$, which they fitted on LLaMA models as $\sqrt{1/\tau}=0.1\ln\kappa+1$. Fine-tuned this way for 400 steps on 64K-token pieces of books with $\kappa=16$, then for 200 more with $\kappa=32$, Llama 2 7B kept lowering its perplexity on long mathematical documents up to 131,072 tokens, twice the length it was trained on, reaching 2.37.

Real runs extend in stages, and Module 20 follows such runs from start to finish. Llama 3 405B went from 8K to 128K tokens in six stages over about 800 billion tokens, moving on only when its short-context evaluations had fully recovered and it solved needle-in-a-haystack retrieval, described below, perfectly up to the current length; it then finished pretraining at 128K. DeepSeek-V3 applied YaRN with $\kappa=40$ and the thresholds of 1 and 32 turns in two phases of 1,000 steps at its final pretraining learning rate: 1,920 sequences of 32K tokens per step, then 480 of 128K, about 63 billion tokens each, together under 1% of its 14.8 trillion pretraining tokens.
```check
same(1000*1920*32768, 1000*480*131072)
rounds(Rational(1000*1920*32768, 10**9), "63")
holds(Rational(2*1000*1920*32768, 148*10**11) < Rational(1, 100))
same(2*65536, 131072)
```

::: compute Packing documents, and RoPE's wavelengths
Draw 100,000 documents and fill rows of 2,048 and 8,192 tokens three ways: by padding, by concatenation and by best-fit packing. The lengths follow a log-normal distribution: the logarithm of a length is normal, with standard deviation $\sigma=1.5$, and the median length is 400 tokens, to which each document adds an end-of-text token. That is an assumption, not a measurement of any corpus. A log-normal is a simple distribution that is positive, spans orders of magnitude and has a long right tail, many short documents and a few as long as books, and these parameters put about 2% of the documents above 8,192 tokens. Count the padding, the documents cut and the query–key pairs that join two documents, then count pairs in rows of 131,072 tokens, as drawn and with the documents over 32K tokens repeated ten times. Last, list the wavelengths of the 64 pairs of a head of width 128 at bases 10,000 and 500,000, count those that turn less than once or more than 32 times within 4K, 8K and 128K tokens, and see what position interpolation does to the slowest pair's largest angle and to the fastest pair's step. The block trains no model: in the synthetic language nothing beyond the current sentence, about eight tokens, helps predict the next word, so it has no long context to learn.
```python
import bisect
import math

import numpy as np

# (a) Documents: log-normal lengths with a median of 400 tokens and sigma 1.5, plus an end-of-text token each
rng = np.random.default_rng(0)
N_DOCS = 100_000
lengths = np.maximum(1, np.round(rng.lognormal(math.log(400), 1.5, N_DOCS))).astype(int) + 1
total = int(lengths.sum())
print(f"{N_DOCS:,} documents, {total:,} tokens: median {np.median(lengths):.0f}, mean {lengths.mean():.0f},"
      f" longest {lengths.max():,}")
for limit in (2048, 8192, 32768, 131072):
    over = lengths > limit
    print(f"  longer than {limit:7,}: {over.mean():6.2%} of the documents, {lengths[over].sum() / total:6.2%} of the tokens")


def pieces(docs, T):
    """Concatenate the documents and cut rows of T tokens: the row and the length of every piece of a document."""
    ends = np.cumsum(docs)
    cuts = np.concatenate(([0], np.union1d(ends, np.arange(T, ends[-1], T))))
    return cuts[:-1] // T, np.diff(cuts)


def full_rows(docs, T):
    """The row and the length of every piece of a document in the full rows."""
    rows, n = pieces(docs, T)
    keep = rows < docs.sum() // T
    return rows[keep], n[keep]


def across_share(docs, T):
    """The share of the causal query-key pairs in full rows that join two different documents."""
    rows, n = full_rows(docs, T)
    return 1 - np.bincount(rows, weights=n * (n + 1) / 2).mean() / (T * (T + 1) / 2)


def far_share(docs, T, far):
    """The share of the pairs at least `far` tokens apart in full rows that lie within one document."""
    rows, n = full_rows(docs, T)
    pairs = np.where(n > far, (n - far) * (n - far + 1) / 2, 0)
    return np.bincount(rows, weights=pairs).mean() / ((T - far) * (T - far + 1) / 2)


def best_fit(docs, T):
    """Best-fit decreasing (Ding and others, 2024): cut only documents longer than T, then put each piece,
    longest first, into the open row with the least room that still holds it. Returns the number of rows."""
    rows = int((docs // T).sum())                     # each full chunk of a long document fills a row
    rooms, count = [], {}                             # the distinct free rooms of open rows, sorted; rows per room
    for n in sorted((docs[docs % T > 0] % T).tolist(), reverse=True):
        j = bisect.bisect_left(rooms, n)
        if j == len(rooms):                           # no open row has room: open a new one
            rows, room = rows + 1, T
        else:
            room = rooms[j]
            count[room] -= 1
            if count[room] == 0:
                del rooms[j], count[room]
        room -= n
        if room > 0:
            if room not in count:
                bisect.insort(rooms, room)
            count[room] = count.get(room, 0) + 1
    return rows


print("      T  padding waste  cut by concatenation  longer than T  best fit: extra rows, waste  pairs across documents")
for T in (2048, 8192):
    padded = int(np.ceil(lengths / T).sum())          # one document per row; a long one over several rows
    starts = np.cumsum(lengths) - lengths
    cut = int((starts // T != (starts + lengths - 1) // T).sum())
    rows, concatenated = best_fit(lengths, T), math.ceil(total / T)
    print(f"{T:7,} {1 - total / (padded * T):13.1%} {cut:21,} {(lengths > T).sum():14,}"
          f" {rows - concatenated:20d}, {1 - total / (rows * T):.3%} {across_share(lengths, T):23.1%}")
print("pieces of documents per concatenated row: "
      + ", ".join(f"{pieces(lengths, T)[1].size / math.ceil(total / T):.1f} at {T:,}" for T in (2048, 8192)))

# Rows of 131,072: share of tokens in documents over 32K, pairs across documents, far pairs within one document
print("rows of 131,072                    over 32K  across  8,192+ apart, same document")
upsampled = rng.permutation(np.concatenate([lengths] + [lengths[lengths > 32768]] * 9))
for label, docs in (("as drawn", lengths), ("documents over 32K repeated x10", upsampled)):
    print(f"{label:33s} {docs[docs > 32768].sum() / docs.sum():8.1%} {across_share(docs, 131072):7.1%}"
          f" {far_share(docs, 131072, 8192):17.1%}")

# (b) RoPE: the wavelength 2 pi / theta_i of each pair of a head of width 128, theta_i = base^(-2i/128)
d_head = 128
i = np.arange(d_head // 2)
print("base     shortest    longest  turning less than once at 4K, 8K, 128K  more than 32 times")
for base in (10_000, 500_000):
    wavelength = 2 * np.pi * base ** (2 * i / d_head)
    fewer = ", ".join(str((wavelength > T).sum()) for T in (4096, 8192, 131072))
    more = ", ".join(str((T / wavelength > 32).sum()) for T in (4096, 8192, 131072))
    print(f"{base:7,} {wavelength[0]:10.2f} {wavelength[-1]:10,.0f} {fewer:>31s} {more:>27s}")

theta = 10_000.0 ** (-2 * i / d_head)                 # base 10,000, trained on 4,096 tokens
print("interpolation   length  largest offset  slowest pair's largest angle  fastest pair's step")
for kappa, length in ((1, 4096), (1, 131072), (4, 16384), (16, 65536), (32, 131072)):
    offset = (length - 1) / kappa                     # position interpolation divides every position by kappa
    print(f"{'none' if kappa == 1 else kappa:>13} {length:8,} {offset:15.2f} {offset * theta[-1]:22.3f} radians"
          f" {math.degrees(theta[0] / kappa):12.2f} degrees")
```
```output
100,000 documents, 123,727,867 tokens: median 399, mean 1237, longest 483,789
  longer than   2,048: 13.69% of the documents, 65.87% of the tokens
  longer than   8,192:  2.19% of the documents, 30.78% of the tokens
  longer than  32,768:  0.17% of the documents,  8.05% of the tokens
  longer than 131,072:  0.01% of the documents,  1.17% of the tokens
      T  padding waste  cut by concatenation  longer than T  best fit: extra rows, waste  pairs across documents
  2,048         54.9%                34,219         13,693                    1, 0.002%                   29.0%
  8,192         85.5%                12,607          2,187                    0, 0.003%                   55.3%
pieces of documents per concatenated row: 2.7 at 2,048, 7.6 at 8,192
rows of 131,072                    over 32K  across  8,192+ apart, same document
as drawn                              8.0%   92.4%              3.7%
documents over 32K repeated x10      46.7%   77.1%             17.9%
base     shortest    longest  turning less than once at 4K, 8K, 128K  more than 32 times
 10,000       6.28     54,410                       18, 14, 0                  21, 26, 46
500,000       6.28  2,559,196                      32, 29, 15                  15, 19, 32
interpolation   length  largest offset  slowest pair's largest angle  fastest pair's step
         none    4,096         4095.00                  0.473 radians        57.30 degrees
         none  131,072       131071.00                 15.136 radians        57.30 degrees
            4   16,384         4095.75                  0.473 radians        14.32 degrees
           16   65,536         4095.94                  0.473 radians         3.58 degrees
           32  131,072         4095.97                  0.473 radians         1.79 degrees
```
:::

The documents are lopsided: the 2.19% longer than 8,192 tokens hold 30.78% of the tokens. Padding wastes 54.9% of the compute at 2,048 tokens and 85.5% at 8,192, since most rows hold one short document. Concatenation wastes nothing, but at 2,048 it cuts 34,219 of the 100,000 documents, though only 13,693 are longer than a row; at 8,192 it cuts 12,607, of which 2,187 had to be cut. Best-fit packing cuts only those, and needs one row more than concatenation at 2,048 and none at 8,192, wasting 0.002% and 0.003% of the slots, as Ding and others found at scale. Without a document mask, 29.0% of the query–key pairs in a concatenated row of 2,048 tokens join two documents, and 55.3% in a row of 8,192, which holds pieces of 7.6 documents on average. The longer the rows, the more of attention's pairs a document mask removes, consistent with Llama 3's finding that the mask mattered most on very long sequences.

In rows of 131,072 tokens, 92.4% of the pairs join two documents. Masked, such rows teach little about long range: of the pairs at least 8,192 tokens apart, only 3.7% lie within one document, since few documents are long: those over 32K tokens hold 8.0% of the tokens. Repeating those documents ten times raises their share to 46.7% and the far pairs within one document to 17.9%. Which documents to repeat is the subject of the next section.

With base 10,000, 18 of the 64 pairs never complete a turn within 4,096 tokens and 14 within 8,192: these are the pairs that meet new angles when the context grows, and the ones YaRN interpolates fully. At 128K every pair turns at least once. With base 500,000 the longest wavelength is 2,559,196 tokens: 29 pairs never turn within 8,192 tokens, Llama 3's length for most of its pretraining, and 15 do not turn even within 128K. A large base from the start thus leaves more pairs that meet new angles when the context grows, not fewer; it does not spare the model training at long lengths, and Llama 3 still spent about 800 billion tokens on it. The pairs that YaRN leaves alone, those turning more than 32 times, number 21 at 4K with base 10,000 and 15 with base 500,000. Position interpolation holds the slowest pair's largest angle at 0.473 radians whatever the length, where running at 131,072 tokens without it would take that pair to 15.136 radians. But the fastest pair's step falls from 57.30° per token to 14.32° at $\kappa=4$ and to 1.79° at $\kappa=32$, so at $\kappa=32$ neighbouring tokens differ by a thirty-second of the angle they differed by in training.

## Long-context data and evaluation {#long-eval}

Long documents are rare, so a long-context stage must seek them out: rows packed from ordinary data hold mostly short documents, which teach nothing about long range when masked, and unmasked teach only attention across unrelated text. Fu and others (2024) studied the data for extending Llama 2 7B and 13B from 4K to 128K tokens. They continued pretraining on 5 billion tokens of SlimPajama, an open reproduction of LLaMA's data, in sequences of 80K tokens for the 7B model and 64K for the 13B, with the RoPE base raised as Xiong and others did. Their recipe, **per-source length upsampling**, keeps each source's share of the tokens, the mixture weights of Module 9, and upsamples the long documents within each source. The alternatives change the mixture. Upsampling long documents whatever their source shifts it towards the sources that hold them, as the example below shows. Upsampling those sources themselves, such as books, changed the losses over the first 4K tokens of each sequence: lower on books by 0.175 but higher on code by 0.029 and on StackExchange by 0.021, while per-source upsampling raised no source's loss by more than 0.008. Quantity mattered less than one might expect. A needle hidden anywhere in up to 128K tokens was retrieved 37.8% of the time after 100 million tokens of training, 81.1% after 500 million and 88.0% after 5 billion, and no better after 10 billion. Xiong and others add a caution: removing most of the long documents from their continued pretraining kept most of its gains, and the data's quality mattered more than its length.

::: example Two ways to upsample
A mixture has 90% web text and 10% books. Documents longer than 32K tokens hold 1% of the web tokens and 50% of the book tokens, so 5.9% of all tokens. Repeating every long document ten times, whatever its source, gives web text $0.9\times(0.99+0.1)=0.981$ of the original mass and books $0.1\times(0.5+5)=0.55$. Books become $0.55/1.531\approx35.9\%$ of the training tokens, and long documents 38.5%. Upsampling within each source instead keeps books at 10%: inside the web text long documents now hold $0.1/1.09\approx9.2\%$ of the tokens, inside the books $5/5.5\approx90.9\%$, and overall $0.9\times0.1/1.09+0.1\times5/5.5\approx17.3\%$. The long documents' share has nearly tripled while the mixture stays as it was.
```check
web_, book_ = Rational(9, 10), Rational(1, 10)
rounds(web_*Rational(1, 100) + book_*Rational(1, 2), "0.059")
mw_, mb_ = web_*(Rational(99, 100) + Rational(10, 100)), book_*(Rational(1, 2) + 5)
same(mw_, Rational(981, 1000))
same(mb_, Rational(55, 100))
same(mw_ + mb_, Rational(1531, 1000))
rounds(mb_/(mw_ + mb_), "0.359")
rounds((web_*Rational(10, 100) + book_*5)/(mw_ + mb_), "0.385")
rounds(Rational(1, 10)/Rational(109, 100), "0.092")
rounds(5/Rational(55, 10), "0.909")
long_ = web_*Rational(1, 10)/Rational(109, 100) + book_*5/Rational(55, 10)
rounds(long_, "0.173")
rounds(long_/Rational(59, 1000), "2.94")
```
:::

Three measurements tell whether a model uses its long context.

- **Loss by position.** Average the loss at each position over many long documents. A model that uses its context keeps predicting better as the position grows; one that does not levels off (Module 18 measures loss along the context). Xiong and others found their long models' validation loss falling with the context length $c$ as a power law plus a constant, $L(c)=(\alpha/c)^\beta+\gamma$, all the way to 32,768 tokens. But the loss averages over many tokens that need no distant context, and Fu and others found data mixtures with similar loss and very different ability to retrieve.
- **Needle in a haystack** (Kamradt, 2023). Hide a short fact, the needle, at a chosen depth in long filler text, such as essays by Paul Graham, and ask for it at the end; repeat over lengths and depths, and draw the grid of successes. The depth matters: Liu and others (2023) found that models often used information at the beginning or end of a long input better than in its middle. Passkey retrieval, which Chen and others used, is a test of the same kind. Llama 3 used needle retrieval as a criterion for each stage, and reports retrieving every needle at every depth and length.
- **RULER** (Hsieh and others, 2024) asks for more: 13 synthetic tasks in four groups, at lengths from 4K to 128K. They retrieve with several needles and distractors, trace chains of variable assignments, aggregate, for instance by finding the most frequent words in a long list, and answer questions among distracting documents. A model's **effective context length** is the longest length at which its average score beats Llama 2 7B's at 4K, 85.6%. All 17 models tested claimed at least 32K, yet only 10 held that score at 32K, and almost all fell below it before the length they claimed. Yi-34B retrieved the vanilla needle almost every time at every length up to 128K, yet its effective length was 32K of the 200K it claimed; GPT-4's was 64K of 128K, and Llama 3.1 8B's 32K of 128K.

A long-context stage is judged by all three, and by the short-context evaluations it must not spoil, as Llama 3's criteria required.
```check
effective_ = [256, 64, 64, 32, 32, 64, 32, 16, 32, 32, 32, 16, 2, 8, 4, 2, 2]   # RULER's 17 effective lengths, in K
same(len(effective_), 17)
same(sum(1 for e_ in effective_ if e_ >= 32), 10)
```

## Elsewhere on this site {#elsewhere}

[Module 4](module_04_EN.html#compute) counts attention's own FLOPs, [Module 12](module_12_EN.html#memory) the memory of a training step, and [its section on the bill](module_12_EN.html#bill) the forms of parallelism, context parallelism among them; [Module 9](module_09_EN.html#mixtures) sets the mixture weights that per-source upsampling keeps. [Maths for AI and LLMs, Module 15](../ai-maths/module_15_EN.html#rope) proves RoPE's offset property and lets you turn its pairs and set an interpolation factor. [AI Module 6](../ai/module_06_EN.html#s6) derives sinusoidal positions, RoPE and ALiBi, with the NTK-aware base and YaRN, and [its section on FlashAttention](../ai/module_06_EN.html#s10) computes attention tile by tile. [AI Module 7](../ai/module_07_EN.html#s9) discusses the context window as a user meets it, and [AI Module 8](../ai/module_08_EN.html#s4) packs TinyStories and [extends a context in mid-training](../ai/module_08_EN.html#s14). [AI Module 10](../ai/module_10_EN.html#s3) sizes the KV cache that a long context fills at inference. [Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash) counts the memory traffic FlashAttention saves, and [Module 8](../ai-systems/module_08_EN.html#memory) the activations a training step stores per token. [Pretraining in Practice, Module 2](../pretrain/module_02_EN.html#tokens) stores a real corpus as one memory-mapped stream of tokens with an end-of-text id after each document, and draws training windows that cross document boundaries, as concatenation does; [its Module 7](../pretrain/module_07_EN.html#pipeline) splits long sequences over GPUs by context parallelism, balances the causal mask's work with Llama 3's head-and-tail chunks, and counts what Llama 3 405B's 131,072-token stage sends. [GPU Kernels with Triton, Module 8](../triton/module_08_EN.html#variants) adds this lesson's document mask and a sliding window to FlashAttention's kernels, skips the key blocks that either hides and checks each mask against a dense one; for a row of four documents it computes 22 of the 36 tiles that the causal mask alone would leave.

## Exercises {#exercises}

:::: exercise Attention in a wider model {#ex-19-1} ★
Llama 3 405B has width $d=16{,}384$. By Module 4's formulas, what share of its forward FLOPs per token goes to attention's scores and weighted sums at $T=8{,}192$ and at $T=131{,}072$? How many times as much does a token cost at the longer length? Compare with the decoder of width 4,096 in the example.
::: solution
Here $12d=196{,}608$. At 8,192 attention takes $8{,}192/204{,}800=4\%$, and at 131,072 it takes $131{,}072/327{,}680=40\%$; a token costs $327{,}680/204{,}800=1.6$ times as much. The decoder of width 4,096 spent 14.3% and 72.7%, and its tokens cost 3.14 times as much. Per token the weights cost $24Ld^2$ and attention $2LTd$, so attention's ratio to the weights, $T/12d$, falls as the model widens: a wide model feels a long context less.
```check
d405_ = 16384
same(12*d405_, 196608)
same(12*d405_ + 8192, 204800)
same(12*d405_ + 131072, 327680)
same(Rational(8192, 12*d405_ + 8192), Rational(4, 100))
same(Rational(131072, 12*d405_ + 131072), Rational(40, 100))
same(Rational(12*d405_ + 131072, 12*d405_ + 8192), Rational(16, 10))
```
:::
::::

:::: exercise Packing seven documents {#ex-19-2} ★★
Seven documents have 900, 700, 500, 400, 300, 200 and 100 tokens, end-of-text tokens included, and rows hold $T=1{,}024$. What share of the compute does padding waste? Concatenated in this order, how many rows do they fill, and which documents are cut? How many rows does best-fit packing use, and how many documents does it cut? Without a document mask, what share of the causal pairs in the first concatenated row join two documents?
::: solution
Padding gives each document a row: 7,168 slots for 3,100 tokens, so 4,068 slots, 56.8%, are padding. Concatenated, the documents start at 0, 900, 1,600, 2,100, 2,500, 2,800 and 3,000 and fill $\lceil3{,}100/1{,}024\rceil=4$ rows, whose boundaries at 1,024, 2,048 and 3,072 fall inside the documents of 700, 500 and 100 tokens: three are cut, though none is longer than a row. Best fit puts 900, 700 and 500 into three new rows, leaving 124, 324 and 524 slots; 400 goes into the third row, leaving 124, and 300 into the second, leaving 24; 200 fits nowhere and opens a fourth row; 100 goes into the first of the two rows with 124 left. That is four rows, as many as concatenation, and no document cut. The first concatenated row holds 900 tokens of the first document and 124 of the second, so a share $(900\times901+124\times125)/(1{,}024\times1{,}025)\approx0.787$ of its pairs lie within a document, and 21.3% join two.
```check
docs7_ = [900, 700, 500, 400, 300, 200, 100]
same(sum(docs7_), 3100)
same(7*1024, 7168)
same(7*1024 - 3100, 4068)
rounds(Rational(4068, 7168), "0.568")
starts7_ = [sum(docs7_[:j_]) for j_ in range(7)]
same(starts7_, [0, 900, 1600, 2100, 2500, 2800, 3000])
same(ceiling(Rational(3100, 1024)), 4)
same([n_ for s_, n_ in zip(starts7_, docs7_) if s_//1024 != (s_ + n_ - 1)//1024], [700, 500, 100])
same(best_fit_rows_(docs7_, 1024), [[900, 100], [700, 300], [500, 400], [200]])
same([1024 - 900, 1024 - 700, 1024 - 500], [124, 324, 524])
same([524 - 400, 324 - 300], [124, 24])
rounds(Rational(900*901 + 124*125, 1024*1025), "0.787")
rounds(1 - Rational(900*901 + 124*125, 1024*1025), "0.213")
```
:::
::::

:::: exercise A larger base instead of interpolation {#ex-19-3} ★★★
A model with heads of width $d_h=128$ was trained on 4,096 tokens with base 10,000. To run it at 32,768 tokens, its base is raised to 500,000 and pretraining continues, as Xiong and others did with Llama 2. Pair $i$ now turns by $\theta'_i=500{,}000^{-i/64}$ radians per token instead of $\theta_i=10{,}000^{-i/64}$. For which pairs does the largest angle at 32,768 tokens exceed the largest angle the pair reached in training? Does any pair meet an angle it never met in training? Compare the steps per token of pairs 0 and 1 with those under position interpolation by $\kappa=8$.
::: solution
In training, pair $i$ reached at most $4{,}095\,\theta_i$; now it reaches $32{,}767\,\theta'_i$. The new largest angle is the larger when
$$
\frac{32{,}767}{4{,}095}>\Big(\frac{500{,}000}{10{,}000}\Big)^{i/64}=50^{i/64},
$$
that is, when $i<64\ln(32{,}767/4{,}095)/\ln50\approx34.02$: pairs 0 to 34. None of them meets a new angle. The example showed that only pairs 46 to 63 have wavelengths longer than 4,096 tokens, so pairs 0 to 34 turned full circle in training and met every angle. Pairs 35 to 63 stay below the largest angle they reached in training: the slowest reaches 0.080 radians at 32,768 tokens, against 0.473 in training. Pair 0 has $\theta_0=1$ at any base and still turns 57.3° per token, and pair 1 slows only from 49.6° to 46.7°. Position interpolation by 8 would slow every pair eightfold, pair 0 to 7.2° and pair 1 to 6.2°. The larger base interpolates the slow pairs strongly and the fast ones hardly at all, what Peng and others call spreading the interpolation pressure across the dimensions. Every angle the model meets is familiar, but most now stand for different offsets than in training, so the model must still train at the new length.
```check
holds(Rational(32767, 4095) > 50**Rational(34, 64))
holds(Rational(32767, 4095) < 50**Rational(35, 64))
rounds(64*log(Rational(32767, 4095))/log(50), "34.02")
holds(2*pi*10000**Rational(45, 64) < 4096)
rounds(32767*500000**Rational(-63, 64), "0.080")
rounds(4095*10000**Rational(-63, 64), "0.473")
rounds(180/pi, "57.3")
rounds(10000**Rational(-1, 64)*180/pi, "49.6")
rounds(500000**Rational(-1, 64)*180/pi, "46.7")
rounds(180/pi/8, "7.2")
rounds(10000**Rational(-1, 64)*180/pi/8, "6.2")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Rows of 8,192 tokens are filled by concatenating short documents. What does a document mask change?
- [ ] It removes the end-of-text tokens
- [x] Each token attends only to earlier tokens of its own document, not to the unrelated documents before it in the row
- [ ] It removes the padding from the rows
> In the simulated rows of 8,192 tokens, 55.3% of the causal query–key pairs joined two different documents.

? A RoPE model trained on 4,096 tokens runs on 16,384 without any change. Which of its pairs meet angles they never met in training?
- [ ] All of them
- [ ] The fastest pairs, whose wavelengths are shortest
- [x] Those whose wavelength exceeds 4,096 tokens, which never completed a turn in training
> Faster pairs turned full circle in training and met every angle; for a head of width 128 at base 10,000, the 18 slowest did not.

? A model retrieves a needle perfectly at every depth up to 128K tokens. What does that show?
- [ ] That it uses its whole context as well as its first 4K tokens
- [x] That it can find one distinctive fact; harder tasks over the same lengths can fail far sooner
- [ ] That its effective context length on RULER is 128K
> Yi-34B retrieved the vanilla needle almost every time up to 128K tokens, yet its RULER effective length was 32K.
```
