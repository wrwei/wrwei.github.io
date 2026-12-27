---
title: The modern decoder
part: 6
minutes: 90
needs: Modules 4, 5 and 12
lead: Rebuild Module 5's decoder the way Llama, Mistral, Gemma and OLMo are built, and know what each change buys.
goals:
  - Explain why pre-norm trains deep stacks without warmup where post-norm needs it, and what RMSNorm, the final norm, QK-norm and soft-capping add
  - Show that with rotary positions (RoPE) an attention score depends on two positions only through their distance
  - Size a SwiGLU MLP at equal parameters, 11,008 wide at width 4,096, and a key-value cache, 327,680 bytes per token for Llama 3 70B, an eighth of what full multi-head attention would store
---

Module 5's decoder has no normalisation, a learned vector for each position, a ReLU MLP and a key and a value for every attention head: the transformer of 2017, trimmed to fit a page. Llama, Mistral, Gemma, OLMo and DeepSeek keep its skeleton of attention and MLP blocks adding to a residual stream, and change it in five places: where and how the stream is normalised, how positions enter, the MLP's nonlinearity, how many keys and values attention keeps, and details such as biases, tied embeddings and initialisation. Each change keeps the decoder's basic computation and buys something that Modules 10 to 12 asked for: depth and learning rates that train without diverging, a little more quality for the same compute, or a cheaper token at inference. This lesson takes the changes one at a time, with the evidence for each, then makes them in Module 5's model and trains it again.

## Normalisation and depth {#norm}

The original transformer normalised the stream after each residual addition, $x\leftarrow\mathrm{Norm}(x+F(x))$, where $F$ is the attention or the MLP sublayer: **post-norm** (Vaswani and others, 2017). Llama, crediting GPT-3, normalises each sublayer's input instead, as do Gemma and the first OLMo: **pre-norm**,
$$
x\leftarrow x+F(\mathrm{Norm}(x)),
$$
with one more normalisation, the **final norm**, between the last block and the output layer.

The placement decides how gradients reach the early blocks. In pre-norm the stream runs from the embedding to the final norm with nothing on it but additions, so the gradient at the top reaches every block undiminished. In post-norm it passes through a normalisation at every sublayer. Xiong and others (2020) worked out the gradients at initialisation: in post-norm the gradient of the last layer's weights is of order $d\sqrt{\ln d}$ at any depth, while in pre-norm it shrinks like $1/\sqrt L$ with $L$ layers. Large gradients near the output, met by a large learning rate from the first step, throw training off course, which a warmup (Module 11) prevents. A post-norm translation model trained with Adam and no warmup reached a BLEU score of 8.45 on a scale of 0 to 100, against about 34 with 4,000 warmup steps, and a pre-norm one matched the second with no warmup. A post-norm BERT diverged at a learning rate of $3\times10^{-4}$, at which the pre-norm BERT trained with no warmup at all.

Pre-norm makes warmup an aid rather than a condition: Llama, Llama 2 and OLMo 2 still warm up over 2,000 steps. Its price is that nothing normalises the stream itself, so the stream grows with depth. In Xiong and others' analysis its expected squared length after $l$ layers lies between $(1+l/2)d$ and $(1+3l/2)d$ at initialisation, while post-norm resets it to $d$ after every sublayer. The final norm brings it back to a fixed size before the output layer; without it the logits would grow with depth.

**RMSNorm** (Zhang and Sennrich, 2019) is what these models normalise with. Layer normalisation subtracts a vector's mean, divides by its standard deviation and applies a learned gain and bias. RMSNorm drops the mean and the bias:
$$
\mathrm{RMSNorm}(x)=g\odot\frac{x}{\sqrt{\tfrac1d\sum_jx_j^2+\epsilon}},
$$
where $g$ is a learned gain of $d$ numbers, $\odot$ multiplies entry by entry, and a small $\epsilon$ guards against dividing by zero. When the mean is zero the two coincide, apart from layer normalisation's bias. In a transformer for translation, RMSNorm matched layer normalisation's BLEU scores and ran about 7% faster, and without any normalisation the same model failed to train. Llama, Gemma and OLMo 2 use it.

Initialisation has to fit. Each block writes twice into the stream, and $2L$ independent writes of variance $v$ add up to a variance of $2Lv$, so some recipes start the matrices that write into the stream smaller in deeper blocks: OLMo's model of April 2024 drew attention's output matrix and the MLP's last with standard deviation $1/\sqrt{2d\ell}$ in block $\ell$. OLMo 2 dropped this for a standard deviation of 0.02 for every parameter, finding that activations and gradients kept their size across depth better, and DeepSeek-V3 uses 0.006 throughout, while PaLM draws its embeddings with a standard deviation of 1, because no normalisation is applied to them. There is no settled recipe.

The instabilities of Module 12 brought more normalisation. OLMo 2 adopted Module 12's QK-norm, with RMSNorm on queries and keys, so that attention logits can grow only through the norms' gains, and its z-loss. It also moved its norms onto the sublayers' outputs, $x\leftarrow x+\mathrm{Norm}(F(x))$, which still leaves the stream's own path free of normalisation; Gemma 2 normalises both the input and the output of every sublayer. Gemma 2 also **soft-caps** logits, replacing a logit $z$ by $c\tanh(z/c)$, which is close to $z$ when $|z|$ is small and never exceeds $c$: $c=50$ for attention scores and $c=30$ for the output logits. Each device bounds a quantity that Module 12 saw run away.

::: example RMSNorm and the growing stream
Take $x=(1,3,-1,5)$. Its mean is 2 and its mean square $(1+9+1+25)/4=9$, so RMSNorm with unit gain divides by 3 and gives $(0.333,1,-0.333,1.667)$. Layer normalisation first subtracts the mean, giving $(-1,1,-3,3)$, whose standard deviation is $\sqrt5\approx2.236$, and returns $(-0.447,0.447,-1.342,1.342)$: RMSNorm of the centred vector. Both ignore scale. $10x$ gives the same output, so a sublayer behind either sees only the stream's direction. Now feed a stream of squared length $d$ to a pre-norm stack of 32 layers, Llama 2 7B's depth. At initialisation, Xiong and others' bounds put its expected squared length after the last layer between $17d$ and $49d$: the stream is 4.1 to 7 times longer, which the final norm divides out.
```check
x_ = Matrix([1, 3, -1, 5])
ms_ = sum(v_**2 for v_ in x_)/4
same(sum(x_)/4, 2)
same(ms_, 9)
rn_ = x_/sqrt(ms_)
same(rn_, Matrix([Rational(1, 3), 1, Rational(-1, 3), Rational(5, 3)]))
rounds(rn_[0], "0.333")
rounds(rn_[3], "1.667")
cen_ = x_ - 2*ones(4, 1)
same(cen_, Matrix([-1, 1, -3, 3]))
sd_ = sqrt(sum(v_**2 for v_ in cen_)/4)
same(sd_, sqrt(5))
rounds(sd_, "2.236")
rounds(1/sd_, "0.447")
rounds(3/sd_, "1.342")
same(cen_/sqrt(sum(v_**2 for v_ in cen_)/4), cen_/sd_)
same((10*x_)/sqrt(sum((10*v_)**2 for v_ in x_)/4), rn_)
same(1 + Rational(32, 2), 17)
same(1 + Rational(3*32, 2), 49)
rounds(sqrt(17), "4.1")
same(sqrt(49), 7)
```
:::

## Positions {#positions}

Attention on its own ignores order: permute the keys and the values together and every query's output stays the same. Module 5 adds a learned vector for each position to each token's embedding, a table of $T\times d$ numbers. The table costs parameters, 786,432 for the 1,024 positions of GPT-2 small (Module 4), and it has nothing for position $T+1$. The original transformer added fixed **sinusoidal** vectors instead: pair $i$ of the $d$ dimensions holds $\sin(t\omega_i)$ and $\cos(t\omega_i)$ at position $t$, with $\omega_i=10{,}000^{-2i/d}$, so the wavelengths run from $2\pi$ to nearly $10{,}000\times2\pi$ positions. Learned vectors did as well, a BLEU score of 25.7 against 25.8, but Vaswani and others hoped the sinusoids would extrapolate to sequences longer than any seen in training. They hardly do: Press and others (2021) found that such a model could not extrapolate more than a few dozen tokens beyond its training length.

**Rotary position embedding**, or RoPE (Su and others, 2021), adds nothing to the embeddings. In every attention layer, after the projections, it splits each query and key of $d_h$ numbers, a head's width, into $d_h/2$ pairs, and turns pair $i$ of the vector at position $t$ through the angle $t\theta_i$, with
$$
\theta_i=b^{-2i/d_h},\quad i=0,\dots,\tfrac{d_h}{2}-1,
$$
for a **base** $b$, 10,000 in the original. For one pair, a query $q=(q_1,q_2)$ at position $t$ and a key $k=(k_1,k_2)$ at position $s$ then score
$$
\begin{aligned}
q'_t\cdot k'_s={}&(q\cdot k)\cos\Delta\theta\\
&+(q_1k_2-q_2k_1)\sin\Delta\theta,
\end{aligned}
$$
with $\Delta=t-s$ (Exercise 17.3). The positions enter only through their difference: shift both and the score does not move. The values are not turned, so position decides where a query looks but not what it brings back. Rotations keep lengths, so the scores keep their scale, and RoPE has no parameters to learn.

The fast pairs, those with small $i$, separate neighbours; the slow ones turn little over thousands of tokens and separate distant positions. Pair $i$ turns once every $2\pi/\theta_i$ positions, its wavelength, and a pair whose wavelength exceeds the training length never completes a turn in training. Those unseen angles are what goes wrong when a model reads more text than it was trained on, the subject of Module 19. Meta raised Llama 3's base to 500,000 "to better support longer contexts", and OLMo 2 raised its base from 10,000 to the same value.

**ALiBi** (Press and others, 2021) adds no vectors either. It subtracts from each attention score a penalty proportional to the distance, $m(t-s)$, with a fixed slope $m$ for each head: for eight heads, $1/2,1/4,\dots,1/256$. Trained on 1,024 tokens and run on 2,048, a model of 1.3 billion parameters matched the perplexity of a sinusoidal model trained on 2,048, and it trained 11% faster. PaLM, Llama, Gemma and OLMo use RoPE.

::: example RoPE on one pair
Take the fastest pair, $\theta=1$, a query $q=(1,0)$ and a key $k=(1,1)$, whose unturned score is 1. With the query at position 5 and the key at position 3, the formula gives $\cos2+\sin2\approx0.493$. At positions 9 and 7 it gives the same, and with the key three back, at positions 6 and 3, $\cos3+\sin3\approx-0.849$. Llama's heads are 128 wide, so its slowest pair, $i=63$, has $\theta=10{,}000^{-126/128}\approx1.15\times10^{-4}$ and turns once in about 54,410 positions; at Llama 3's base of 500,000 it turns once in about 2.56 million. In this lesson's toy, $d_h=32$ and the context is 16 tokens: across the whole context the slowest pair turns through $15\times10{,}000^{-30/32}\approx0.0027$ radians, so only the faster pairs carry position.
```check
def turn_(vec_, ang_):
    return Matrix([[cos(ang_), -sin(ang_)], [sin(ang_), cos(ang_)]])*vec_
q2_, k2_ = Matrix([1, 0]), Matrix([1, 1])
score_ = lambda tq_, sk_: (turn_(q2_, tq_).T*turn_(k2_, sk_))[0]
same(q2_.dot(k2_), 1)
same(simplify(score_(5, 3) - (cos(2) + sin(2))), 0)
same(simplify(score_(9, 7) - score_(5, 3)), 0)
same(simplify(score_(6, 3) - (cos(3) + sin(3))), 0)
rounds(score_(5, 3), "0.493")
rounds(score_(6, 3), "-0.849")
rounds(10000**Rational(-126, 128)*10**4, "1.15")
rounds(2*pi*10000**Rational(126, 128), "54410")
rounds(2*pi*500000**Rational(126, 128)/10**6, "2.56")
rounds(15*10000**Rational(-30, 32), "0.0027")
same(1024*768, 786432)
```
:::

## Gated MLPs and shared keys {#mlp-attention}

Module 5's MLP computes $\mathrm{ReLU}(xW_1)W_2$, with biases. A **gated MLP** computes two projections of its input and multiplies them entry by entry, one of them after a nonlinearity. **SwiGLU** (Shazeer, 2020) gates with $\mathrm{SiLU}(z)=z\,\sigma(z)$, where $\sigma$ is the logistic function:
$$
\mathrm{MLP}(x)=\big(\mathrm{SiLU}(xW_1)\odot xW_3\big)W_2.
$$
That is three matrices instead of two, so to keep the parameters and the compute the hidden width shrinks by a third, from $4d$ to $\tfrac83d$. Shazeer compared gates in T5's model at matched parameters and compute. After 524,288 steps the held-out log-perplexity, the cross-entropy per token, was 1.677 with ReLU, 1.636 with SwiGLU and 1.633 with GEGLU, which gates with GELU. He offered "no explanation as to why these architectures seem to work". PaLM, Llama and OLMo use SwiGLU, and Gemma GEGLU.

The width is rounded to suit the hardware. Llama keeps two-thirds of $4d$, and Meta's code rounds it up to a multiple of 256: 11,008 at width 4,096, in Llama 2 7B. OLMo rounds to a multiple of 128 and arrives at the same 11,008. Llama 3's MLPs are wider than parity, 3.5 times the width at 8 and 70 billion parameters and 3.25 times at 405 billion.

To generate a token, attention in each layer needs the keys and values of every earlier token. Recomputing them at every step would waste work, so they are kept: the **key-value cache**, or KV cache. Per token it holds
$$
2\,L\,h_{kv}\,d_h\ \text{numbers}
$$
for $L$ layers with $h_{kv}$ key and value heads of width $d_h$, the 2 counting keys and values; in bf16 each takes 2 bytes (Module 12). Every decoding step reads all of it, so its size limits the batch and the context, and loading it, more than arithmetic, limits the speed of generation (Shazeer, 2019). In multi-head attention $h_{kv}=h$.

**Multi-query attention** (Shazeer, 2019) keeps $h$ query heads but gives them one key head and one value head to share, which shrinks the cache $h$-fold. In his translation model, decoding a batch took 46 microseconds per token with multi-head attention and 3.8 with multi-query attention, while the log-perplexity rose from 1.424 to 1.439. **Grouped-query attention** (Ainslie and others, 2023) splits the query heads into $h_{kv}$ groups, each sharing one key and value head: one group is multi-query attention, $h$ groups are multi-head attention. Converted from a multi-head T5-XXL and trained for another 5% of its pretraining, a model with eight groups averaged 47.1 over seven tasks, against 47.2 for multi-head and 46.6 for multi-query attention, at 0.28 seconds per sample against 1.51 and 0.24. Llama 2's comparison at 30 billion parameters agreed: eight key-value heads matched multi-head attention on most tasks and beat multi-query attention on average, and the multi-head model ran out of memory at batch sizes where the other two still ran. Llama 2's 34B and 70B models use grouped-query attention, Llama 3 has 8 key-value heads at every size, Mistral 7B has 8 for its 32 query heads, and Gemma 2 shares each key-value head between two query heads. It shrinks the cache and the key and value projections, but every query head still scores every key, so the FLOPs of the scores stay the same (AI Module 6). DeepSeek-V2 and V3 go further with multi-head latent attention, which caches one compressed vector per token and layer: in DeepSeek-V3, 512 numbers, plus a key of 64 that carries RoPE.

| Model | Blocks × width | Heads (KV) | MLP |
|---|---|---|---|
| Llama 2 7B | 32 × 4,096 | 32 (32) | 11,008 |
| OLMo 2 7B | 32 × 4,096 | 32 (32) | 11,008 |
| Mistral 7B | 32 × 4,096 | 32 (8) | 14,336 |
| Llama 3 8B | 32 × 4,096 | 32 (8) | 14,336 |
| Llama 3 70B | 80 × 8,192 | 64 (8) | 28,672 |
| Llama 3 405B | 126 × 16,384 | 128 (8) | 53,248 |

Two details finish the picture. Tied embeddings (Module 3) use one matrix both to embed input tokens and to score output tokens, and Press and Wolf (2017) found that tying also lowered the perplexity of the language models they tested. The original transformer, PaLM, Gemma and the 1-billion-parameter OLMo tie them; the 7-billion-parameter OLMo does not. And the biases go: PaLM removed every bias from its matrices and norms, finding that this "result[ed] in increased training stability for large models", and OLMo, citing Llama and PaLM, does the same.

::: example Counting parameters the modern way
At width 4,096, a ReLU MLP four times wider holds $2\times4{,}096\times16{,}384=134{,}217{,}728$ weights. Two-thirds of 16,384 is 10,922.67; rounded up to a multiple of 256 it is $43\times256=11{,}008$, and three matrices of $4{,}096\times11{,}008$ hold 135,266,304 weights, 0.78% more. Llama 3's widths are $14{,}336/4{,}096=3.5$, $28{,}672/8{,}192=3.5$ and $53{,}248/16{,}384=3.25$ times the stream. The compute block below applies the same rule to Module 5's MLP, 64 wide, twice the stream's 32: two-thirds of 64 is 42.67, so its SwiGLU is 43 wide, with $3\times32\times43=4{,}128$ weights against the ReLU MLP's 4,096 and 96 biases. Tying matters most with a large vocabulary. Gemma 2's smallest model has width 2,304 and 256,128 tokens, so its tied embedding holds $256{,}128\times2{,}304=590{,}118{,}912$ parameters, and an untied output layer would add as many again.
```check
same(2*4096*16384, 134217728)
rounds(Rational(2, 3)*16384, "10922.67")
same(256*ceiling(Rational(2, 3)*16384/256), 11008)
same(43*256, 11008)
same(128*ceiling(Rational(8*4096, 3)/128), 11008)
same(3*4096*11008, 135266304)
rounds(Rational(135266304, 134217728) - 1, "0.0078")
same(Rational(14336, 4096), Rational(7, 2))
same(Rational(28672, 8192), Rational(7, 2))
same(Rational(53248, 16384), Rational(13, 4))
rounds(Rational(2, 3)*64, "42.67")
same(ceiling(Rational(2, 3)*64), 43)
same(3*32*43, 4128)
same(2*32*64, 4096)
same(64 + 32, 96)
same(256128*2304, 590118912)
```
:::

::: example Llama 3 70B's cache
Llama 3 70B has $L=80$ layers and 8 key-value heads, each $8{,}192/64=128$ wide. In bf16 each token adds $2\times80\times8\times128\times2=327{,}680$ bytes to the cache. With a key and value head for each of its 64 query heads it would add 2,621,440, eight times as much. A sequence of 8,192 tokens fills 2.68 GB, against 21.5 GB, and a batch of 32 such sequences 85.9 GB, against 687 GB. Llama 3 405B stores 516,096 bytes per token, less than the 524,288 of Llama 2 7B, which has full multi-head attention. DeepSeek-V3 caches $512+64=576$ numbers per token in each of its 61 layers, 35,136 in all, against 1,998,848 for full multi-head attention with its 128 heads of 128: 57 times fewer.
```check
same(Rational(8192, 64), 128)
same(Rational(4096, 32), 128)
same(Rational(16384, 128), 128)
kv70_ = 2*80*8*128*2
same(kv70_, 327680)
same(2*80*64*128*2, 2621440)
same(Rational(2621440, kv70_), 8)
rounds(kv70_*8192/Rational(10**9), "2.68")
rounds(2621440*8192/Rational(10**9), "21.5")
rounds(32*kv70_*8192/Rational(10**9), "85.9")
rounds(32*2621440*8192/Rational(10**9), "687")
same(2*126*8*128*2, 516096)
same(2*32*32*128*2, 524288)
holds(516096 < 524288)
same(512 + 64, 576)
same(576*61, 35136)
same(2*128*128*61, 1998848)
rounds(Rational(1998848, 35136), "57")
```
:::

## Module 5's model, rebuilt {#rebuilt}

::: compute Module 5's model, rebuilt
Train Module 5's two-block model as it is, with each change on its own, and with all three, under Module 5's settings: AdamW at $3\times10^{-3}$, 1,000 steps of 32 sequences, the same batches. Pre-norm puts an RMSNorm with a learned gain before each sublayer and a final one before the output layer. RoPE, with base 10,000, replaces the position table by turning queries and keys. SwiGLU replaces the ReLU MLP of width 64 by a gated one of width 43 without biases. Train one block with and without pre-norm too. Then stress the norms: four blocks for 300 steps at a learning rate of 0.03, ten times Module 5's, with no norm, with post-norm, with post-norm and a warmup over all 300 steps, and with pre-norm. Module 5's block is split in two so that norms can wrap each sublayer, and the parameters' names record the architecture; the rest is Module 5's code, except that weight gradients take one matrix product in place of einsum, which is faster. With one head, the model cannot share keys and values. The hand-written gradients of RMSNorm, RoPE and SwiGLU were checked against finite differences, as Module 5 checks its own, before these runs.
```python
import math
import os
import random

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: small matrices run best on one thread
import numpy as np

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
ENTROPY = 2.4648                                      # bits per token, from Module 1
GATED = 43                                            # SwiGLU width: 3 x 32 x 43 weights, against 2 x 32 x 64
ANGLES = np.arange(T)[:, None] * 10000.0 ** (-np.arange(0, d, 2) / d)   # RoPE: position t times theta_i
COS, SIN = np.cos(ANGLES), np.sin(ANGLES)


def init(layers, norm=None, rope=False, swiglu=False, seed=0):
    """Module 5's weights. norm is None, "pre" or "post"; the parameters' names record the architecture."""
    gen = np.random.default_rng(seed)
    p = dict(E=gen.normal(0, 0.1, (V, d)), P=gen.normal(0, 0.1, (T, d)),
             U=gen.normal(0, 1 / math.sqrt(d), (d, V)), c=np.zeros(V))
    if rope:
        del p["P"]                                    # no position table: positions enter as rotations
    width = GATED if swiglu else f
    for l in range(layers):
        shapes = dict(Wq=(d, d), Wk=(d, d), Wv=(d, d), Wo=(d, d), W1=(d, width), W2=(width, d))
        if swiglu:
            shapes["W3"] = (d, width)
        for name, (rows, cols) in shapes.items():
            p[f"{l}{name}"] = gen.normal(0, 1 / math.sqrt(rows), (rows, cols))
        if not swiglu:
            p[f"{l}b1"], p[f"{l}b2"] = np.zeros(f), np.zeros(d)
        if norm:
            p[f"{l}g1"], p[f"{l}g2"] = np.ones(d), np.ones(d)   # RMSNorm gains, one per sublayer
    if norm == "pre":
        p["g"] = np.ones(d)                           # the final norm, before the output layer
    return p


def outer(a, b):
    """A weight's gradient: inputs times output gradients, summed over batch and positions (einsum in Module 5)."""
    return a.reshape(-1, a.shape[-1]).T @ b.reshape(-1, b.shape[-1])


def rms(x, gain):
    """RMSNorm: each position's vector divided by its root mean square, times a learned gain."""
    r = np.sqrt((x ** 2).mean(-1, keepdims=True) + 1e-5)
    return gain * x / r, (x / r, r, gain)


def rms_backward(cache, dy):
    unit, r, gain = cache
    u = dy * gain
    return (u - unit * (u * unit).mean(-1, keepdims=True)) / r, (dy * unit).sum((0, 1))


def rotate(x, sign=1):
    """RoPE: turn the pair (x[2i], x[2i+1]) at position t through the angle t theta_i; sign -1 turns it back."""
    n = x.shape[1]
    c, s = COS[:n], sign * SIN[:n]
    out = np.empty_like(x)
    out[..., 0::2] = x[..., 0::2] * c - x[..., 1::2] * s
    out[..., 1::2] = x[..., 0::2] * s + x[..., 1::2] * c
    return out


def attention(p, l, h):
    n = h.shape[1]
    q, k, v = h @ p[f"{l}Wq"], h @ p[f"{l}Wk"], h @ p[f"{l}Wv"]
    if "P" not in p:
        q, k = rotate(q), rotate(k)                   # queries and keys turn; values do not
    s = np.where(np.triu(np.ones((n, n), dtype=bool), 1), -np.inf, q @ k.transpose(0, 2, 1) / math.sqrt(d))
    a = np.exp(s - s.max(-1, keepdims=True))
    a /= a.sum(-1, keepdims=True)
    o = a @ v
    return o @ p[f"{l}Wo"], (h, q, k, v, a, o)


def attention_backward(p, l, cache, dout, g):
    h, q, k, v, a, o = cache
    g[f"{l}Wo"] = outer(o, dout)
    do = dout @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)   # back through the softmax
    dq, dk = ds @ k, ds.transpose(0, 2, 1) @ q
    if "P" not in p:
        dq, dk = rotate(dq, -1), rotate(dk, -1)      # a rotation's transpose turns back
    for name, grad in (("Wq", dq), ("Wk", dk), ("Wv", dv)):
        g[f"{l}{name}"] = outer(h, grad)
    return dq @ p[f"{l}Wq"].T + dk @ p[f"{l}Wk"].T + dv @ p[f"{l}Wv"].T


def mlp(p, l, h):
    if f"{l}W3" in p:                                 # SwiGLU: (silu(h W1) * h W3) W2, without biases
        z, u = h @ p[f"{l}W1"], h @ p[f"{l}W3"]
        gate = 1 / (1 + np.exp(-z))
        r = z * gate * u
        return r @ p[f"{l}W2"], (h, z, u, gate, r)
    z = h @ p[f"{l}W1"] + p[f"{l}b1"]                 # Module 5's ReLU MLP
    r = np.maximum(z, 0)
    return r @ p[f"{l}W2"] + p[f"{l}b2"], (h, z, None, None, r)


def mlp_backward(p, l, cache, dout, g):
    h, z, u, gate, r = cache
    g[f"{l}W2"] = outer(r, dout)
    dr = dout @ p[f"{l}W2"].T
    if u is None:
        g[f"{l}b2"] = dout.sum((0, 1))
        dz = dr * (z > 0)
        g[f"{l}b1"] = dz.sum((0, 1))
        dh = dz @ p[f"{l}W1"].T
    else:
        du = dr * z * gate
        dz = dr * u * gate * (1 + z * (1 - gate))     # silu'(z) = sigmoid(z) (1 + z (1 - sigmoid(z)))
        g[f"{l}W3"] = outer(h, du)
        dh = dz @ p[f"{l}W1"].T + du @ p[f"{l}W3"].T
    g[f"{l}W1"] = outer(h, dz)
    return dh


def block(p, l, x):
    """Module 5: x + F(x). Pre-norm: x + F(norm(x)). Post-norm: norm(x + F(x)). F is attention, then the MLP."""
    norm, caches = None if f"{l}g1" not in p else "pre" if "g" in p else "post", []
    for i, sublayer in ((1, attention), (2, mlp)):
        h, before = rms(x, p[f"{l}g{i}"]) if norm == "pre" else (x, None)
        y, cache = sublayer(p, l, h)
        x, after = rms(x + y, p[f"{l}g{i}"]) if norm == "post" else (x + y, None)
        caches.append((before, cache, after))
    return x, caches


def block_backward(p, l, caches, dout, g):
    """Gradients of one block's weights, given the gradient at its output; returns the gradient at its input."""
    for i, backward in ((2, mlp_backward), (1, attention_backward)):
        before, cache, after = caches[i - 1]
        if after:
            dout, g[f"{l}g{i}"] = rms_backward(after, dout)
        dh = backward(p, l, cache, dout, g)
        if before:
            dh, g[f"{l}g{i}"] = rms_backward(before, dh)
        dout = dout + dh
    return dout


def forward(p, X):
    x = p["E"][X] + (p["P"][:X.shape[1]] if "P" in p else 0)
    caches = []
    for l in range(sum(name.endswith("Wq") for name in p)):
        x, cache = block(p, l, x)
        caches.append(cache)
    x, final = rms(x, p["g"]) if "g" in p else (x, None)
    logits = x @ p["U"] + p["c"]
    logp = logits - logits.max(-1, keepdims=True)
    return logp - np.log(np.exp(logp).sum(-1, keepdims=True)), (X, x, caches, final)


def loss_and_grads(p, X, Y):
    logp, (X, x, caches, final) = forward(p, X)
    loss = -np.take_along_axis(logp, Y[..., None], -1).mean()
    dl = np.exp(logp)                                 # softmax minus one-hot, averaged
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": outer(x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    if final:
        dx, g["g"] = rms_backward(final, dx)
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    if "P" in p:
        g["P"] = dx.sum(0)
    g["E"] = np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T - 1, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p):                                 # positions with at least 8 tokens of context
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def agreement(p):
    """Average share of the verb probability on the right number, without and with a near phrase."""
    logp, _ = forward(p, HX)
    share = {False: [], True: []}
    for b in range(n_held):
        for t in range(8, T):
            stops = np.flatnonzero(HX[b, :t + 1] == index["."])
            if stops.size == 0 or not any(HY[b, t] in group for group in verbs):
                continue
            probs = np.exp(logp[b, t])
            right = probs[verbs[int(HY[b, t] in verbs[1])]].sum() / probs[verbs[0] + verbs[1]].sum()
            share[index["near"] in HX[b, stops[-1]:t + 1]].append(right)
    return np.mean(share[False]), np.mean(share[True])


def train_model(layers, steps=1000, lr=3e-3, warmup=0, beta1=0.9, beta2=0.95, decay=0.1, **arch):
    """Module 5's run, with an optional linear warmup; also returns the training loss of every step, in bits."""
    p, rs = init(layers, **arch), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve, losses = [held_out_bits(p)], []
    for step in range(1, steps + 1):
        loss, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        losses.append(loss / math.log(2))
        rate = lr * min(1.0, step / warmup) if warmup else lr
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= rate * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return p, curve, losses


print(f"Module 5's settings; held-out bits per token after 0, 100, 300 and 1000 steps (floor {ENTROPY}),")
print("and the share of the verb probability on the right number after a near phrase")
for label, layers, arch in (("Module 5", 2, {}), ("+ pre-norm", 2, dict(norm="pre")),
                            ("+ RoPE", 2, dict(rope=True)), ("+ SwiGLU", 2, dict(swiglu=True)),
                            ("all three", 2, dict(norm="pre", rope=True, swiglu=True)),
                            ("one block", 1, {}), ("one block + pre-norm", 1, dict(norm="pre"))):
    p, curve, _ = train_model(layers, **arch)
    size = sum(w.size for w in p.values())
    print(f"{label:20s} {size:6,d} parameters: " + "  ".join(f"{c:.3f}" for c in curve) + f"; {agreement(p)[1]:.3f}")

print("four blocks, learning rate 0.03, 300 steps; held-out bits after 0, 100 and 300 steps,")
print("and the highest training loss of the run")
for label, arch, warmup in (("Module 5, no norm", {}, 0), ("post-norm", dict(norm="post"), 0),
                            ("post-norm, warmup", dict(norm="post"), 300), ("pre-norm", dict(norm="pre"), 0)):
    p, curve, losses = train_model(4, steps=300, lr=0.03, warmup=warmup, **arch)
    worst = int(np.argmax(losses))
    print(f"{label:18s} " + "  ".join(f"{c:.3f}" for c in curve) + f"; highest {losses[worst]:.2f} at step {worst + 1}")
```
```output
Module 5's settings; held-out bits per token after 0, 100, 300 and 1000 steps (floor 2.4648),
and the share of the verb probability on the right number after a near phrase
Module 5             19,233 parameters: 5.070  2.807  2.520  2.479; 0.996
+ pre-norm           19,393 parameters: 5.689  2.914  2.810  2.500; 0.944
+ RoPE               18,721 parameters: 5.053  2.616  2.529  2.478; 0.994
+ SwiGLU             19,105 parameters: 5.044  2.733  2.540  2.480; 0.986
all three            18,753 parameters: 5.632  2.584  2.510  2.474; 0.985
one block            10,945 parameters: 5.041  2.854  2.573  2.512; 0.500
one block + pre-norm 11,041 parameters: 5.637  2.917  2.598  2.491; 0.915
four blocks, learning rate 0.03, 300 steps; held-out bits after 0, 100 and 300 steps,
and the highest training loss of the run
Module 5, no norm  5.372  2.687  2.575; highest 12.67 at step 3
post-norm          5.972  4.595  4.589; highest 6.35 at step 168
post-norm, warmup  5.972  2.654  2.819; highest 6.05 at step 1
pre-norm           6.041  2.980  2.607; highest 5.99 at step 1
```
:::

At Module 5's settings the changes barely matter, and they could not matter much: Module 5's two blocks end 0.014 bits above the floor. The five two-block variants end within 0.026 bits of one another, from 2.474 with all three changes to 2.500 with pre-norm alone, and all but pre-norm alone put 0.985 or more of the verb probability on the right number after a near phrase. Another random seed moves such a loss by around a hundredth of a bit (Module 5), and runs with other seeds reordered the variants, so the table does not rank them. Two patterns held in those runs. RoPE learns faster at first, 0.191 bits ahead of the position table after 100 steps, presumably because relative position is built into its scores instead of learned from a random table. And pre-norm starts behind, at 5.689 bits against 5.070 before training and 2.914 against 2.807 after 100 steps.

That slow start comes from Module 5's initial weights, chosen for a model without norms. Its embeddings are small, with a standard deviation of 0.1, while a pre-norm sublayer reads a normalised input and writes an output several times larger, so at first a token's own embedding is a small part of the stream; and the final norm hands the untrained output layer a stream several times larger than Module 5's, which raises the loss before training. In further runs, starting the matrices that write into the stream, attention's output matrix and the MLP's last, several times smaller removed most of the lag, as did smaller gains in the norms before each sublayer; drawing the embeddings larger did not. A change of architecture can call for a change of initialisation.

One block shows the largest effect. As Module 5 left it, a single block splits the verb probability evenly between the two numbers after a near phrase, 0.500; with pre-norm it puts 0.915 on the right one and ends 0.021 bits lower, at 2.491. Module 5 noted that one block is only slow to learn this, not unable, and the norm speeds it up. In further runs this held with other seeds, RoPE or SwiGLU alone left one block at chance, and normalising only the attention's input did most of the work. A likely reason is the size of what attention adds to the stream, worked out in the example below. Multiplying the attention output of Module 5's single block by seven, its size behind a norm, let the block learn the agreement with every seed tried, while multiplying its scores by fifty rarely did, and dividing a pre-norm block's scores by fifty did not stop it. The experiment does not prove the mechanism.

The stress test shows what the norms are for. At ten times Module 5's learning rate, the unnormalised model's training loss jumped to 12.67 bits at step 3, far above the 5.372 it scored before training, and then recovered. Post-norm without warmup never got beyond word frequencies: it sat at 4.595 bits after 100 steps and 4.589 after 300, within 0.003 of the unigram model's 4.586 (Module 1). With a warmup over all 300 steps it learned, reaching 2.654 bits at step 100; in this run it slipped back to 2.819 as the rate climbed, though with most other seeds it kept improving. Pre-norm never rose above the loss of its first step, with no warmup at all: Xiong and others' findings, in miniature. It was not faster: it ended at 2.607 bits, behind the unnormalised model's 2.575, and with other seeds it ended further behind, by up to half a bit. Four blocks of width 32 survive without norms, while Zhang and Sennrich's translation transformer did not train without them at all.

That is as far as the toy goes. At 19,233 parameters and 0.014 bits from the floor, it shows what norms do to stability, but not what norms, RoPE or SwiGLU are worth to a model of billions of parameters. That evidence is the large-scale work cited above.

::: example How large attention's output starts
In Module 5's model a token's embedding and its position's each have entries of standard deviation 0.1, so the stream starts with entries of variance $0.1^2+0.1^2=0.02$, a standard deviation of about 0.14. A value entry sums $d$ products of a stream entry and a weight of variance $1/d$, so it has about the same variance. Attention averages values, and its output matrix keeps their scale, so what the first block's attention adds to the stream has entries no larger than the embedding's, and smaller where it averages many positions. Behind RMSNorm the stream's entries have a root mean square of 1, so the values have a standard deviation of 1, about seven times more, beside an embedding that is still 0.14. The scores grow more: a score sums $d$ products of query and key entries and divides by $\sqrt d$, so its standard deviation is about the stream's variance, 0.02 in Module 5 against about 1 behind a norm, fifty times more. The further runs above point to the factor of seven, not the fifty.
```check
sig2_ = Rational(1, 10)**2 + Rational(1, 10)**2
same(sig2_, Rational(2, 100))
rounds(sqrt(sig2_), "0.14")
rounds(1/sqrt(sig2_), "7")
same(1/sig2_, 50)
rounds(Rational(2479, 1000) - Rational(24648, 10000), "0.014")
same(Rational(2512 - 2491, 1000), Rational(21, 1000))
same(Rational(2500 - 2474, 1000), Rational(26, 1000))
same(Rational(2807 - 2616, 1000), Rational(191, 1000))
same(Rational(4589 - 4586, 1000), Rational(3, 1000))
same(Rational(3, 100)/Rational(3, 1000), 10)
holds(min(Rational(996, 1000), Rational(994, 1000), Rational(986, 1000), Rational(985, 1000)) >= Rational(985, 1000))
```
:::

## Elsewhere on this site {#elsewhere}

[Module 4](module_04_EN.html#forward) runs the plain decoder that this lesson rebuilds, [Module 12](module_12_EN.html#spikes) covers QK-norm and the z-loss, [Module 15](module_15_EN.html#moe) replaces the MLP by a mixture of experts, as DeepSeek-V3 does in all but its first three blocks, and [Module 19](module_19_EN.html#extend) extends RoPE to long contexts. [AI Module 6](../ai/module_06_EN.html#s5) derives why pre-norm trains and sizes SwiGLU, [its section on position](../ai/module_06_EN.html#s6) covers sinusoids, RoPE, ALiBi and extending the context, with [a lab](../ai/module_06_EN.html#lab2) that tests RoPE numerically, and [another section](../ai/module_06_EN.html#s9) assembles the modern block, with grouped-query attention and the KV cache. [Maths for AI and LLMs, Module 15](../ai-maths/module_15_EN.html#rope) proves RoPE's offset property, with an interactive view of the turning pairs. [AI Module 10](../ai/module_10_EN.html#s3) follows the KV cache into serving, and [Systems for AI, Module 8](../ai-systems/module_08_EN.html#memory) counts the activations that a block with RMSNorm and SwiGLU saves for the backward pass. [Pretraining in Practice, Module 4](../pretrain/module_04_EN.html#model) builds that series' 124M model from this decoder's parts, in GPT-2 small's shape, and says what each part costs or saves; [its Module 11](../pretrain/module_11_EN.html#release) exports the weights in Hugging Face's Llama layout, reordering each head's query and key rows because that code pairs coordinates from the two halves of a head where this lesson pairs neighbours. [GPU Kernels with Triton, Module 2](../triton/module_02_EN.html#norms) writes RMSNorm as a GPU kernel, and [its Module 5](../triton/module_05_EN.html#derive) derives the backward passes of RMSNorm and SwiGLU and keeps only 4 bytes per row for RMSNorm's backward pass, where eager operators keep 3,076 at width 768; [its Module 7](../triton/module_07_EN.html#online) and [Module 8](../triton/module_08_EN.html#variants) write FlashAttention's forward and backward passes with grouped-query attention, and turn queries and keys by RoPE inside the kernels, pairing neighbours as this lesson does.

## Exercises {#exercises}

:::: exercise A cache with a window {#ex-17-1} ★
Mistral 7B has 32 layers and 8 key-value heads of width 128, and each layer attends only to the last 4,096 positions, so its cache can be a rolling buffer that keeps 4,096 tokens. In bf16, how much cache does one sequence of 32,768 tokens need with a full cache, with a full cache under multi-head attention with 32 key-value heads, and with the rolling buffer? Compare the first and the last with the reduction that Mistral's paper reports for 32k tokens, 8 times.
::: solution
Each token adds $2\times32\times8\times128\times2=131{,}072$ bytes, so 32,768 tokens take 4,294,967,296 bytes, 4.29 GB. With 32 key-value heads the cache would be four times larger, 17.2 GB. The rolling buffer keeps 4,096 tokens, 0.537 GB, a factor of $32{,}768/4{,}096=8$ below the full cache: the reduction the paper reports. The window caps the cache at any length; grouped-query attention divides it by 4 at every length.
```check
kvm_ = 2*32*8*128*2
same(kvm_, 131072)
same(kvm_*32768, 4294967296)
rounds(kvm_*32768/Rational(10**9), "4.29")
same(Rational(32, 8), 4)
rounds(4*kvm_*32768/Rational(10**9), "17.2")
rounds(kvm_*4096/Rational(10**9), "0.537")
same(Rational(32768, 4096), 8)
```
:::
::::

:::: exercise SwiGLU at parity {#ex-17-2} ★★
A model of width 5,120, like the 13-billion-parameter Llama, replaces a ReLU MLP four times wider by SwiGLU. Find the hidden width that keeps the parameter count, then round it as Meta's code does, truncating $8d/3$ to a whole number and rounding up to a multiple of 256, and as OLMo does, up to a multiple of 128. How many parameters per block does the Llama rounding add, and why round at all?
::: solution
$8\times5{,}120/3=13{,}653.33$. Truncated to 13,653 and rounded up to a multiple of 256, it becomes $54\times256=13{,}824$; rounded up to a multiple of 128, $107\times128=13{,}696$. The Llama width holds $3\times5{,}120\times13{,}824=212{,}336{,}640$ parameters against $2\times5{,}120\times20{,}480=209{,}715{,}200$ for the ReLU MLP: 2,621,440 more per block, 1.25%. The rounding buys speed: matrix multiplications run fastest when their dimensions are multiples of the sizes the hardware works in, which is why OLMo says it rounds "to improve throughput".
```check
rounds(Rational(8*5120, 3), "13653.33")
same(floor(Rational(8*5120, 3)), 13653)
same(256*ceiling(Rational(13653, 256)), 13824)
same(54*256, 13824)
same(128*ceiling(Rational(8*5120, 3)/128), 13696)
same(107*128, 13696)
same(3*5120*13824, 212336640)
same(4*5120, 20480)
same(2*5120*20480, 209715200)
same(212336640 - 209715200, 2621440)
rounds(Rational(212336640, 209715200) - 1, "0.0125")
```
:::
::::

:::: exercise Why RoPE sees only the offset {#ex-17-3} ★★★
A query $q=(q_1,q_2)$ at position $t$ and a key $k=(k_1,k_2)$ at position $s$ are turned through the angles $t\theta$ and $s\theta$ by the rotation matrix $R(\varphi)$, whose rows are $(\cos\varphi,-\sin\varphi)$ and $(\sin\varphi,\cos\varphi)$. Show that their dot product is $(q\cdot k)\cos\Delta\theta+(q_1k_2-q_2k_1)\sin\Delta\theta$ with $\Delta=t-s$, and so is unchanged when both positions shift by the same amount. What goes wrong if only the query is turned?
::: solution
A rotation's transpose turns back, $R(\varphi)^\top=R(-\varphi)$, and rotations add their angles, so $R(t\theta)^\top R(s\theta)=R((s-t)\theta)=R(-\Delta\theta)$. The score is therefore $(R(t\theta)q)^\top R(s\theta)k=q^\top R(-\Delta\theta)k$. Writing $\varphi=-\Delta\theta$,
$$
\begin{aligned}
&q^\top R(\varphi)k\\
&=q_1(k_1\cos\varphi-k_2\sin\varphi)\\
&\quad+q_2(k_1\sin\varphi+k_2\cos\varphi),
\end{aligned}
$$
which collects to $(q\cdot k)\cos\varphi-(q_1k_2-q_2k_1)\sin\varphi$, and $\cos\varphi=\cos\Delta\theta$, $\sin\varphi=-\sin\Delta\theta$ give the claim. Shifting both positions by the same amount leaves $\Delta$, and so the score, unchanged. Each turned vector also keeps its length, so the scores keep their scale. If only the query is turned, the score is $q^\top R(-t\theta)k$, which depends on the query's own position $t$ and not on the distance to the key: the absolute position comes back, and the property is lost.
```check
q1_, q2s_, k1_, k2s_, t_, s_, th_, sh_ = symbols("q1_ q2s_ k1_ k2s_ t_ s_ th_ sh_", real=True)
def R_(ang_):
    return Matrix([[cos(ang_), -sin(ang_)], [sin(ang_), cos(ang_)]])
qv3_, kv3_ = Matrix([q1_, q2s_]), Matrix([k1_, k2s_])
sc_ = ((R_(t_*th_)*qv3_).T*(R_(s_*th_)*kv3_))[0]
claim_ = (q1_*k1_ + q2s_*k2s_)*cos((t_ - s_)*th_) + (q1_*k2s_ - q2s_*k1_)*sin((t_ - s_)*th_)
same(simplify(expand_trig(sc_ - claim_)), 0)
same(simplify(expand_trig(sc_.subs({t_: t_ + sh_, s_: s_ + sh_}) - sc_)), 0)
same(simplify(R_(t_*th_).T*R_(s_*th_) - R_((s_ - t_)*th_)), zeros(2, 2))
same(simplify((R_(t_*th_)*qv3_).dot(R_(t_*th_)*qv3_) - qv3_.dot(qv3_)), 0)
only_ = ((R_(t_*th_)*qv3_).T*kv3_)[0]
same(simplify(expand_trig(only_ - ((q1_*k1_ + q2s_*k2s_)*cos(t_*th_) + (q1_*k2s_ - q2s_*k1_)*sin(t_*th_)))), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Where does a pre-norm block normalise, and what does the model add after its last block?
- [ ] After each residual addition, and nothing after the last block
- [x] The input of each sublayer, and a final norm before the output layer
- [ ] Only the embeddings, before the first block
> The stream's own path carries no normalisation and grows with depth; the final norm brings it back to a fixed size before the logits.

? With RoPE, what does the score between a query at position $t$ and a key at position $s$ depend on?
- [ ] $t$ and $s$ separately
- [x] The query, the key and $t-s$
- [ ] Only $t-s$, whatever the query and the key
> Turning both vectors by their own positions leaves, in each pair, a rotation through the difference of the two angles.

? Llama 3 70B has 64 query heads and 8 key-value heads. What does that make 8 times smaller than full multi-head attention would?
- [ ] The FLOPs of the attention scores
- [ ] The number of query heads
- [x] The key-value cache and the key and value projections
> Every query head still scores every key; only the stored keys and values, and the matrices that make them, are shared.
```
