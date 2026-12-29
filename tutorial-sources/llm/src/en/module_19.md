---
title: Sequences and long context
part: 6
minutes: 90
needs: Modules 4 and 12; Module 17 for RoPE
lead: Pack documents into training rows, calculate how far a rotary position pair turns and test how much of a long input a model uses.
goals:
  - Pack documents into sequences, and count what padding, truncation and attention across documents cost
  - Explain why long contexts come late in a run, and find the RoPE pairs that never complete a turn in training, 18 of 64 for a head of width 128 with base 10,000 at 4,096 tokens
  - Compare position interpolation, a larger RoPE base and YaRN, and test a long-context model with needles, RULER and loss by position
---

Module 5 cut one stream of sentences into windows of 16 tokens. What happens if a document crosses a window boundary, or if the last sentence of a book depends on the first? The [Llama 3 report](https://arxiv.org/html/2407.21783v3) describes a 405B model that started at 4K tokens, spent most of standard pretraining at 8K and reached 128K (131,072) in six further stages. [DeepSeek-V3](https://arxiv.org/html/2412.19437v1) went from 4K to 32K and then 128K after pretraining on 14.8 trillion tokens. Which tokens can see each other? How does the model represent their positions? How can we tell which information it uses?

## Building sequences {#packing}

A batch has $B$ rows of $T$ tokens. Count the **end-of-text token** (for instance `<|endoftext|>`) in each document's length. **Padding** gives each document as many rows of its own as it needs, then fills its last row with dummy tokens. Exclude these targets from the loss. Dense kernels may still process every slot. [Krell and colleagues](https://arxiv.org/abs/2107.02027) found that half the slots in a BERT pretraining dataset built from Wikipedia were padding at length 512.

**Packing** fits several documents into one row. Simple **concatenation** joins the documents in order and slices the stream every $T$ tokens. Only the last row can be short. Pad its remaining slots, carry its contents over to the next batch or explicitly discard the tail. The end marker signals a boundary but leaves earlier text visible.

A cut breaks the context even if you keep every token. The second piece starts a new row without the first piece as context. To reduce this **truncation**, use **best-fit decreasing**. Split documents longer than $T$ into full rows and a possible remainder. Take the remaining pieces longest first. Put each in the tightest open row that can hold it, opening a new row only when necessary. [Ding and colleagues](https://arxiv.org/abs/2404.10830) studied this packing strategy. It keeps short documents intact but is a heuristic and can leave gaps.

The second cost is **attention across documents**. Within a packed row the causal mask lets every token attend to everything before it, including unrelated documents earlier in the row. A row of $T$ tokens has $T(T+1)/2$ causal query–key pairs, each query paired with itself and every earlier key. If the row holds pieces of documents of lengths $\ell_1,\dots,\ell_k$, the pairs within a piece number $\sum_j\ell_j(\ell_j+1)/2$, so the share of pairs that join two documents is
$$
1-\frac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}.
$$
A **document mask** preserves only the causal triangle of each piece. A token sees itself and the preceding tokens in that piece. With fixed RoPE frequencies a common shift of a piece's positions preserves all relative rotations. For learned absolute positions restart the index in each piece to reproduce separate forward passes.

Check the training targets too. In the row `A EOT B EOT`, the ordinary shifted loss still asks the first `EOT` to predict `B`. Exclude that transition to reproduce independent next-token losses. If each document starts with a beginning marker, retain the prediction from that marker to its first word. The Llama 3 team found the attention mask particularly helpful during long-context training.

::: example Five documents in rows of eight
Take lengths 14, 7, 5, 2 and 3, including end markers, with $T=8$. Padding needs six rows. Of 48 slots, 17 (35.4%) are empty. Concatenation needs $\lceil31/8\rceil=4$ rows with one empty slot and cuts the documents of lengths 14, 7 and 5. Best fit processes 8, 7, 6, 5, 3 and 2 in that order. The first four open rows. The 3 fits beside the 5 and the 2 beside the 6. We get (8), (7), (6, 2) and (5, 3), again with one empty slot. Only the 14 was split. In (6, 2), $6\times7/2+2\times3/2=24$ of the $8\times9/2=36$ causal pairs stay within a document. A document mask removes the other third.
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

Why save long sequences for later? In Module 4's model, a position with $t$ visible keys costs about $4Ldt$ FLOPs for scores and weighted sums in the forward pass. Averaging $t$ from 1 to $T$ gives $2Ld(T+1)$ FLOPs per token. For large $T$ use $2LTd$, and estimate the projections and other weights at $2N\approx24Ld^2$. The share spent on scores and weighted sums is approximately
$$
\frac{2LTd}{24Ld^2+2LTd}=\frac{T}{12d+T},
$$
which rises with $T$. [Xiong and colleagues](https://arxiv.org/abs/2309.16039) compared a 7B model trained at length 32,768 throughout with one trained at 4,096 for the first 80% of tokens and 32,768 for the rest. They reported a 40% saving at comparable perplexity. Charging for the full attention square gives cost proportional to $6d+T$ and reproduces 40%. Counting just the causal triangle gives $12d+T$ and a 28% saving at $d=4{,}096$. Actual time depends on the kernel. Activation memory also grows. Llama 3 split a 128K sequence into 32 equal chunks. GPU $i$ handled chunks $i$ and $31-i$, pairing an early chunk with a late one to balance causal work across 16 GPUs.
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
where the original base was $b=10{,}000$. For fixed query and key contents the positional contribution to their score depends on $(t-s)\theta_i$. The **wavelength** $\lambda_i=2\pi/\theta_i$ is the distance for a full rotation if we vary the offset continuously. It ranges from $2\pi$ to $2\pi b^{1-2/d_h}$, about 6.28 to 54,410 token spacings for $d_h=128$. Actual offsets are integers. A wavelength of 6.28 does not make the rotation repeat after six tokens.

A length-$T$ row allows offsets $0,\ldots,T-1$. The unwrapped angle spans a complete turn exactly when $(T-1)\theta_i\ge 2\pi$. Even then, the model samples at most $T$ distinct phases for that pair. To see the difference, take pair 0 and eight tokens. The angle runs from 0 to 7 radians, more than a turn, but the samples are just 0, 1, …, 7. Neither a full turn nor a small angle guarantees reliable extrapolation. [Chen and colleagues](https://arxiv.org/abs/2306.15595) found that even after 10,000 steps of direct fine-tuning on 8,192 tokens, LLaMA 7B's passkey retrieval range had only increased from 2,048 to 2,560.

::: example Which pairs span less than a turn?
With $d_h=128$ and base 10,000, the 64 wavelengths are $2\pi\times10{,}000^{i/64}$. In 4,096 tokens, a pair falls short of one turn when $10{,}000^{i/64}>4{,}095/(2\pi)\approx651.7$, or $i>64\log(4{,}095/(2\pi))/\log10{,}000\approx45.03$. Wavelengths 45 and 46 are about 4,080 and 4,712. Pairs 46 through 63, 18 in all, fall short. Pair 63 spans $4{,}095\,\theta_{63}\approx0.473$ radians (27°). At length 131,072 it would span 15.1 radians, about 2.4 turns.
```check
rounds(4095/(2*pi), "651.7")
rounds(64*log(4095/(2*pi))/log(10000), "45.03")
rounds(2*pi*10000**Rational(45, 64), "4080")
rounds(2*pi*10000**Rational(46, 64), "4712")
rounds(2*pi*10000**Rational(63, 64), "54410")
holds(2*pi*10000**Rational(45, 64) < 4095)
holds(2*pi*10000**Rational(46, 64) > 4095)
same(63 - 46 + 1, 18)
th63_ = 10000**Rational(-63, 64)
rounds(4095*th63_, "0.473")
rounds(4095*th63_*180/pi, "27")
rounds(131071*th63_, "15.1")
rounds(131071*th63_/(2*pi), "2.4")
```
:::

Three remedies change the angles that a long sequence produces, and each is followed by training at the new length.

- **Position interpolation** divides each position by $\kappa=T'/T$. The new maximum offset is $(T'-1)/\kappa=T-1/\kappa$. At 4,096 → 32,768 this gives 4,095.875, slightly beyond the original 4,095. To align endpoints exactly one could multiply by $(T-1)/(T'-1)$ instead. Both shrink the difference between neighbours. Chen and colleagues extended LLaMA to 32,768 tokens with 1,000 steps. For the 7B model extended to 8,192, perplexity on PG-19 fell from 16.10 before fine-tuning to 7.12 after 200 steps.
- **A larger base** slows the pairs unequally. Raising $b$ to $b'$ multiplies $\theta_i$ by $(b/b')^{2i/d_h}$: pair 0 keeps $\theta_0=1$, while the slowest pair slows by almost $b'/b$. Xiong and others raised the base from 10,000 to 500,000 and continued pretraining Llama 2 on 400 billion tokens, in sequences of 32,768 tokens for the 7B and 13B models and 16,384 for the 34B and 70B. In their comparisons it did better than position interpolation, and the exact base mattered little. Exercise 19.3 shows what the change does to the angles. Llama 3 used a base of 500,000 from the start of pretraining, citing Xiong and others' finding that it works up to 32,768 tokens.
- **[YaRN](https://arxiv.org/abs/2309.00071)** uses a scale statistic $r_i=T/\lambda_i$. This convention differs slightly from the actual span $(T-1)/\lambda_i$. In the paper's Llama recipe, divide frequencies by $\kappa$ for $r_i\le1$, keep them unchanged for $r_i\ge32$, and blend the two frequencies linearly in $r_i$ between those thresholds. The authors also divide the attention logits by a temperature $\tau$ fitted as $\sqrt{1/\tau}=0.1\ln\kappa+1$. After 400 steps at $\kappa=16$ and 200 more at $\kappa=32$ on 64K sequences, their 7B model reached perplexity 2.37 on the 128K mathematical text evaluation.

## Try changing the window {#rope-window}

::: widget name=rope-window
Set the target to 32K. Compare pairs 0, 34, 35 and 63 when the base changes. Then try both interpolation rules. Which preserves the original endpoint? The diagram counts turns of a single coordinate pair. It cannot tell you a model's retrieval accuracy.
:::

Real runs extend in stages, and Module 20 follows such runs from start to finish. Llama 3 405B went from 8K to 128K tokens in six stages over about 800 billion tokens, moving on only when its short-context evaluations had fully recovered and it solved needle-in-a-haystack retrieval, described below, perfectly up to the current length; it then finished pretraining at 128K. DeepSeek-V3 applied YaRN with $\kappa=40$ and the thresholds of 1 and 32 turns in two phases of 1,000 steps at its final pretraining learning rate: 1,920 sequences of 32K tokens per step, then 480 of 128K, about 63 billion tokens each, together under 1% of its 14.8 trillion pretraining tokens.
```check
same(1000*1920*32768, 1000*480*131072)
rounds(Rational(1000*1920*32768, 10**9), "63")
holds(Rational(2*1000*1920*32768, 148*10**11) < Rational(1, 100))
same(2*65536, 131072)
same(Rational(32767, 8), Rational(4095875, 1000))
same(32767*Rational(4095,32767), 4095)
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
    fewer = ", ".join(str((wavelength > T - 1).sum()) for T in (4096, 8192, 131072))
    more = ", ".join(str(((T - 1) / wavelength > 32).sum()) for T in (4096, 8192, 131072))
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

Just 2.19% of documents contain more than 8,192 tokens, yet they account for 30.78% of tokens. Padding occupies 54.9% of slots at length 2,048 and 85.5% at 8,192. Concatenation cuts 34,219 and 12,607 documents respectively. Best fit cuts only the 13,693 and 2,187 longer than a row, leaving 0.002% and 0.003% of slots empty. Counting only full concatenated rows, 29.0% and 55.3% of causal pairs cross a document boundary. The fraction removed by a mask need not equal the fraction of compute saved. A dense kernel may calculate the masked entries anyway.

In rows of 131,072 tokens, 92.4% of the pairs join two documents. Masked, such rows teach little about long range: of the pairs at least 8,192 tokens apart, only 3.7% lie within one document, since few documents are long: those over 32K tokens hold 8.0% of the tokens. Repeating those documents ten times raises their share to 46.7% and the far pairs within one document to 17.9%. Which documents to repeat is the subject of the next section.

At base 10,000, 18 pairs span less than one turn at 4K and 14 at 8K. At 128K every pair spans at least a turn. With base 500,000, the longest wavelength is about 2,559,196. Now 29 pairs fall short at 8K and 15 at 128K. With interpolation, pair 63's span stays near 0.473 radians to three decimal places while pair 0's step drops from 57.30° to 1.79° at $\kappa=32$. The apparent equality in the angle column comes from rounding.

## Long-context data and evaluation {#long-eval}

A long row of masked short documents gives few examples of distant dependencies within one document. [Fu and colleagues](https://arxiv.org/abs/2402.10171) used **per-source length upsampling** to extend Llama 2. Keep each source's share of tokens from Module 9, but give longer documents extra weight within each source. With global upsampling, sources rich in long documents also gain weight. The next example quantifies that shift. In the authors' needle retrieval experiment, average accuracy rose from 37.8% after 100 million training tokens to 81.1% after 500 million and 88.0% after 5 billion. These averages combine many lengths and depths. They give no guarantee at any particular depth.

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

- **Loss by position.** Average the loss at each position across documents. A downward trend may also reflect changes in what is being predicted. Compare the loss on the *same* target tokens with full and shortened histories. A lower loss with the full history is evidence that the extra context helps on average. Rare retrieval failures can still be hidden by easy tokens.
- **Needle in a haystack** (Kamradt, 2023). Hide a short fact, the needle, at a chosen depth in long filler text, such as essays by Paul Graham, and ask for it at the end; repeat over lengths and depths, and draw the grid of successes. The depth matters: Liu and others (2023) found that models often used information at the beginning or end of a long input better than in its middle. Passkey retrieval, which Chen and others used, is a test of the same kind. Llama 3 used needle retrieval as a criterion for each stage, and reports retrieving every needle at every depth and length.
- **[RULER](https://arxiv.org/html/2404.06654v3)** tests 13 synthetic tasks spanning retrieval, variable tracking, aggregation and question answering. Its authors compare average scores from 4K to 128K against Llama 2 7B's 85.6 at 4K. Take the longest tested length above that threshold as an **effective context length** for this benchmark. Of 17 models advertising at least 32K, only 10 cleared the threshold at 32K. Yi-34B could retrieve a simple needle nearly perfectly through 128K but scored 87.5 at 32K and 83.2 at 64K across the tasks. Its effective length here was 32K despite an advertised 200K window.

A long-context stage is judged by all three, and by the short-context evaluations it must not spoil, as Llama 3's criteria required.
```check
at_32k_ = [95.9, 93.2, 94.8, 94.1, 92.0, 89.9, 87.4, 85.4, 90.9, 87.5, 86.8, 75.4, 69.1, 63.1, 63.0, 59.3, 56.6]
same(len(at_32k_), 17)
same(sum(score_ > 85.6 for score_ in at_32k_), 10)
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
Seven documents have 900, 700, 500, 400, 300, 200 and 100 tokens, end-of-text tokens included, and rows hold $T=1{,}024$. What fraction of slots go to padding? Concatenated in this order, how many rows do they fill, and which documents are cut? How many rows does best-fit packing use, and how many documents does it cut? Without a document mask, what share of the causal pairs in the first concatenated row join two documents?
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
A model with heads of width $d_h=128$ was trained on 4,096 tokens with base 10,000. To run it at 32,768 tokens, its base is raised to 500,000 and pretraining continues, as Xiong and others did with Llama 2. Pair $i$ now turns by $\theta'_i=500{,}000^{-i/64}$ radians per token instead of $\theta_i=10{,}000^{-i/64}$. For which pairs does the maximum unwrapped angle at 32,768 tokens exceed the largest angle the pair reached in training? Does any pair meet an angle it never met in training? Compare the steps per token of pairs 0 and 1 with those under position interpolation by $\kappa=8$.
::: solution
In training, pair $i$ reached at most $4{,}095\,\theta_i$; now it reaches $32{,}767\,\theta'_i$. The new largest angle is the larger when
$$
\frac{32{,}767}{4{,}095}>\Big(\frac{500{,}000}{10{,}000}\Big)^{i/64}=50^{i/64},
$$
so $i<64\ln(32{,}767/4{,}095)/\ln50\approx34.02$, or pairs 0 to 34. Pairs 35 to 63 stay within their old unwrapped spans. Pair 63 reaches 0.080 radians compared with 0.473 before. Yet even this pair meets a new phase. At offset 1 its new angle lies strictly between zero and its first old positive angle, and none of its training angles wrapped around. A full turn also leaves gaps. Pair 0 at offset 4,096 cannot match an earlier integer offset modulo $2\pi$, since no positive integer is an integer multiple of $2\pi$.

Pair 0 still advances 57.3° per token. Pair 1 slows from 49.6° to 46.7°. Interpolation by 8 would give 7.2° and 6.2° respectively. The larger base thus preserves much more local angular resolution in the fastest pairs. Retrieval at a new length still needs testing.
```check
holds(Rational(32767, 4095) > 50**Rational(34, 64))
holds(Rational(32767, 4095) < 50**Rational(35, 64))
rounds(64*log(Rational(32767, 4095))/log(50), "34.02")
holds(2*pi*10000**Rational(45, 64) < 4095)
holds(500000**Rational(-63, 64) < 10000**Rational(-63, 64))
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
- [x] Each token can attend to itself and earlier tokens in its own document in this row
- [ ] It removes the padding from the rows
> In the simulated rows of 8,192 tokens, 55.3% of the causal query–key pairs joined two different documents.

? A RoPE head has width 128 and base 10,000. Which pairs span less than one full turn in a row of 4,096 tokens?
- [ ] All of them
- [ ] The fastest pairs, whose wavelengths are shortest
- [x] Pairs 46 to 63, whose wavelengths exceed 4,095 token spacings
> The maximum offset is 4,095. Even pairs spanning a full turn sample only finitely many phases.

? A model retrieves a needle perfectly at every depth up to 128K tokens. What does that show?
- [ ] That it uses its whole context as well as its first 4K tokens
- [x] That it can find one distinctive fact; harder tasks over the same lengths can fail far sooner
- [ ] That its effective context length on RULER is 128K
> Yi-34B retrieved the vanilla needle almost every time up to 128K tokens, yet its RULER effective length was 32K.
```
