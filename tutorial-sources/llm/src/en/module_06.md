---
title: Pretraining objectives
part: 2
minutes: 95
needs: Module 5
lead: Compare ways of turning raw text into training signals and see which tasks each suits.
goals:
  - Describe causal language modelling, masked language modelling, span corruption, the prefix LM, replaced-token detection, fill-in-the-middle and multi-token prediction
  - Count which positions contribute directly to each objective
  - Explain which objectives suit encoders, decoders and encoder–decoders
---

## Masked language modelling {#mlm}

Self-supervised pretraining gets its targets from the text itself. In **causal language modelling**, the decoder uses the visible prefix to predict the next token, as in Modules 4 and 5. Changing which parts of a text the model sees, and which it must predict, gives other useful training tasks.

[BERT](https://aclanthology.org/N19-1423/) (Devlin and others, 2019) used **masked language modelling** with a bidirectional encoder. About 15% of the eligible tokens are selected. Of those, 80% are replaced by `[MASK]`, 10% by a random token and 10% deliberately left unchanged. The model predicts the original at every selected position. A random replacement can even match the original. These alternatives reduce reliance on a marker that is usually absent in downstream tasks. BERT also learned to distinguish a true next segment from a randomly sampled one. [RoBERTa](https://arxiv.org/abs/1907.11692) (Liu and others, 2019) dropped that task, used dynamic masking, larger batches and much more data, and reported better benchmark scores. Several changes were made together.

Seeing context on both sides can resolve ambiguity. Only the selected positions contribute direct masked-token losses, but other positions can receive gradients through attention. A causal model instead trains on each position with an available next-token target.

::: example BERT's fifteen per cent
Consider 1,000 eligible tokens. In expectation 150 are selected. The three branches send 120 to `[MASK]`, 15 to random replacement and 15 to deliberate retention, or 12%, 1.5% and 1.5% of all tokens. All 150 selected positions contribute to the loss. A causal model given a start marker can predict all 1,000 tokens.
```check
same(Rational(15, 100)*1000, 150)
same(Rational(8, 10)*150, 120)
same(Rational(1, 10)*150, 15)
same(Rational(120, 1000), Rational(12, 100))
same(Rational(1, 10)*Rational(15, 100), Rational(15, 1000))
```
:::

## Spans and prefixes {#spans}

[T5](https://arxiv.org/pdf/1910.10683#page=13) (Raffel and others, 2020) compared several objectives and used **span corruption**. About 15% of the tokens are removed in contiguous spans of mean length 3. Each span is replaced by a distinct **sentinel**, a special token written here as `<0>`, `<1>` and so on. The encoder reads the corrupted text. Following the paper's illustration, the decoder emits each sentinel with its missing span and ends with a final sentinel. Compared with reconstructing the whole original sequence, this shortens the decoder target.

A **prefix LM** uses bidirectional attention within a prefix. The continuation can attend to the whole prefix and to its own history. The loss covers only the continuation. [UL2](https://arxiv.org/abs/2205.05131) (Tay and others, 2022) combined several denoising tasks, including ordinary span corruption, sequential prediction of a continuation and more extreme corruption with longer spans or higher masking rates. A mode token indicates the task family.

::: example Corrupting two spans
Corrupt "small cat" and "a bird" in "the small cat near some dogs sees a bird .". The input becomes `the <0> near some dogs sees <1> .`, 8 tokens instead of 10, and the target is `<0> small cat <1> a bird <2>`, 7 tokens. The loss covers the 7 target tokens.
```check
sentence_ = "the small cat near some dogs sees a bird .".split()
inp = sentence_[:1] + ["<0>"] + sentence_[3:7] + ["<1>"] + sentence_[9:]
tgt = ["<0>"] + sentence_[1:3] + ["<1>"] + sentence_[7:9] + ["<2>"]
holds(" ".join(inp) == "the <0> near some dogs sees <1> .")
holds(" ".join(tgt) == "<0> small cat <1> a bird <2>")
same((len(sentence_), len(inp), len(tgt)), (10, 8, 7))
```
:::

## Replaced-token detection {#electra}

[ELECTRA](https://arxiv.org/abs/2003.10555) (Clark and others, 2020) turned masking around. A small masked language model, the generator, fills the masked positions with plausible tokens. A larger model, the discriminator, then reads the result and labels every token as original or replaced. If the generator draws the original token, its label is “original”. The discriminator is kept for downstream tasks. **Replaced-token detection** gives a loss at every position, as causal modelling does, though each is a yes-or-no question rather than a choice among the whole vocabulary. Its authors reported that ELECTRA-Small, trained on one GPU for four days, outperformed the original GPT, which had used about 30 times more compute, on the GLUE understanding benchmark.

Why are causal decoders common in generative systems? The same next-token distribution serves both training and generation. Instructions and examples can be supplied directly in a prompt (Module 2). Encoders remain useful for tasks such as retrieval and classification. [Raffel and others](https://arxiv.org/abs/1910.10683) found strong results with encoder–decoders fine-tuned after denoising. [Wang and others](https://arxiv.org/abs/2204.05832) found causal decoders strongest for zero-shot prompting immediately after pretraining in their comparison. Which model performs best depends on how it will be used.

::: compute Five objectives, one text
Construct input and target sequences for one synthetic sentence. The symbol `·` marks positions omitted from the loss. These examples construct labels only. A prefix LM would also need an attention mask that lets prefix positions see one another while hiding the continuation. Random words stand in for ELECTRA's generator. Then count inputs and loss positions per original token over chunks of 64 tokens.
```python
import random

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


WORDS = sorted({w for pair in NOUNS + VERBS for w in pair} | set(ADJECTIVES) | {"the", "a", "some", "near", "."})


def causal_lm(tokens, rng):
    """Predict every token from the ones before it; <s> starts the sequence."""
    return ["<s>"] + tokens[:-1], tokens


def masked_lm(tokens, rng, rate=0.15):
    """BERT: select 15%; of those, 80% become [MASK], 10% a random word, 10% stay. Predict the selected."""
    inputs, targets = [], []
    for w in tokens:
        if rng.random() < rate:
            u = rng.random()
            inputs.append("[MASK]" if u < 0.8 else rng.choice(WORDS) if u < 0.9 else w)
            targets.append(w)
        else:
            inputs.append(w)
            targets.append("·")                       # no loss at this position
    return inputs, targets


def span_corruption(tokens, rng, rate=0.15, mean_span=3):
    """T5: drop about 15% of the tokens in spans of mean length 3, each replaced by a sentinel."""
    n = len(tokens)
    noise = max(1, round(rate * n))
    spans = max(1, round(noise / mean_span))

    def split(total, parts):                          # a random split of total into parts positive pieces
        cuts = sorted(rng.sample(range(1, total), parts - 1))
        return [b - a for a, b in zip([0] + cuts, cuts + [total])]

    inputs, targets, i = [], [], 0
    for k, (keep, drop) in enumerate(zip(split(n - noise, spans), split(noise, spans))):
        inputs += tokens[i:i + keep] + [f"<{k}>"]
        targets += [f"<{k}>"] + tokens[i + keep:i + keep + drop]
        i += keep + drop
    return inputs, targets + [f"<{spans}>"]


def prefix_lm(tokens, rng):
    """Attention both ways over <s> and the prefix, only backwards after it; predict the rest from left to right."""
    cut = rng.randrange(1, len(tokens))
    return ["<s>"] + tokens[:-1], ["·"] * cut + tokens[cut:]


def replaced_token(tokens, rng, rate=0.15):
    """ELECTRA, with random words standing in for its small generator: label every position."""
    inputs = [rng.choice(WORDS) if rng.random() < rate else w for w in tokens]
    return inputs, ["replaced" if a != b else "original" for a, b in zip(inputs, tokens)]


OBJECTIVES = {"causal LM": causal_lm, "masked LM": masked_lm, "span corruption": span_corruption,
              "prefix LM": prefix_lm, "replaced token": replaced_token}
example = sentence(random.Random(7))
print("sentence:", " ".join(example))
for name, objective in OBJECTIVES.items():
    inputs, targets = objective(example, random.Random(4))
    print(f"{name}\n  input : {' '.join(inputs)}\n  target: {' '.join(targets)}")

rng = random.Random(0)
stream = [w for _ in range(4000) for w in sentence(rng)]
chunks = [stream[i:i + 64] for i in range(0, len(stream) - 63, 64)]
n = 64 * len(chunks)
print(f"over {len(chunks)} chunks of 64 tokens, per token of text:")
print("objective        loss positions  input tokens")
for name, objective in OBJECTIVES.items():
    r, losses, length = random.Random(1), 0, 0
    for chunk in chunks:
        inputs, targets = objective(chunk, r)
        losses += sum(t != "·" for t in targets)
        length += len(inputs)
    print(f"{name:16s} {losses / n:15.3f} {length / n:13.3f}")
```
```output
sentence: the cats near a fox see some small cats .
causal LM
  input : <s> the cats near a fox see some small cats
  target: the cats near a fox see some small cats .
masked LM
  input : the [MASK] near [MASK] fox see some small cats .
  target: · cats · a · · · · · ·
span corruption
  input : the cats near a fox see some small <0>
  target: <0> cats . <1>
prefix LM
  input : <s> the cats near a fox see some small cats
  target: · · · · fox see some small cats .
replaced token
  input : the near near a fox see some small cats .
  target: original replaced original original original original original original original original
over 489 chunks of 64 tokens, per token of text:
objective        loss positions  input tokens
causal LM                  1.000         1.000
masked LM                  0.151         1.000
span corruption            0.219         0.891
prefix LM                  0.486         1.000
replaced token             1.000         1.000
```
:::

For 64 tokens, the span example rounds the removed count to 10 and divides them into 3 spans. This leaves $64-10+3=57$ encoder tokens and $10+3+1=14$ decoder targets. The input column counts only the encoder side for this objective. The other rows use one input stream. The random prefix length is uniform from 1 to 63, so the expected target share is one half. The observed 0.486 is a sample average. These counts do not compare compute or information directly. A causal prediction chooses among the entire vocabulary, while the ELECTRA discriminator makes a binary decision.
```check
same(64 - 10 + 3, 57)
same(10 + 3 + 1, 14)
rounds(Rational(57, 64), "0.891")
rounds(Rational(14, 64), "0.219")
same(sum(Rational(64 - k, 64) for k in range(1, 64))/63, Rational(1, 2))
```

## Filling the middle and predicting further ahead {#fim}

A causal decoder always generates after its input. A coding assistant often has to write in the middle of a file, with code after the cursor as well as before it: an import, a docstring, the rest of a half-written function. **Fill-in-the-middle** (FIM, [Bavarian and others, 2022](https://arxiv.org/abs/2207.14255)) teaches a decoder to do this without changing its architecture or its objective, only its data. With some probability, the **FIM rate**, a document is cut at two random character positions into a prefix, a middle and a suffix. The middle moves to the end, and each piece goes behind a new sentinel token: `<PRE>` prefix `<SUF>` suffix `<MID>` middle `<EOT>`, the **PSM** order. The model then trains left to right as usual, with the loss on all three pieces. By the time it reaches the middle it has read both sides, so it learns to write a middle that joins them, and to emit `<EOT>` where the middle meets the suffix. To fill a gap, prompt it with `<PRE>` prefix `<SUF>` suffix `<MID>` and sample until `<EOT>`. The **SPM** order, `<PRE>` `<SUF>` suffix `<MID>` prefix middle `<EOT>`, puts the suffix first, so that the prefix runs straight on into the middle. Attention looks only backwards, so the keys and values computed for a suffix placed first do not depend on the prefix, and an assistant can keep them while the user extends the prefix. SPM also scored slightly higher on the paper's infilling tests.

Bavarian and others trained models of eight sizes, from 50 million to 6.9 billion parameters, on 100 billion tokens of code and again on natural language, with and without FIM at a rate of 50%, half of it in each order. The FIM models learned to infill with comparable left-to-right loss and benchmark scores in these runs, a property the authors called **FIM-for-free**. Their explanation is that each piece is still predicted from left to right, so the model learns from as many tokens as before. In an ablation the left-to-right loss was unharmed up to a FIM rate of 90% and suffered only at 100%, while infilling kept improving with the rate. They recommend a rate of 50% to 90%, with cuts at characters rather than tokens, so that the model also learns to start and stop in the middle of a token, as a cursor can. Learning the skill later is not free: a left-to-right model fine-tuned with FIM caught up with one pretrained with it only in the most aggressive of their 16 settings: 50 billion more tokens, half its pretraining, at a FIM rate of 90% and the pretraining learning rate. [DeepSeek-V3](https://arxiv.org/pdf/2412.19437#page=22) (DeepSeek-AI, 2024) applied FIM, in PSM order, to 10% of its documents.

::: example Moving the middle
The synthetic language's tokens are words, so cut between words. Split "the small cat near some dogs sees a bird ." into the prefix "the small cat", the middle "near some dogs" and the suffix "sees a bird .". In PSM order the sequence is `<PRE> the small cat <SUF> sees a bird . <MID> near some dogs <EOT>`, 14 tokens for 10 words. Each word is still a target once, but its context changes. "near" is predicted from 7 words, the prefix and the whole suffix, where left to right it saw 3. "sees" is predicted from the 3 words of the prefix, where left to right it saw 6, so it no longer depends on the middle. After "dogs" the target is `<EOT>`: the middle is complete. In this grammar the only middles that keep it one sentence are an empty one and a near phrase, and the model must learn to write one that fits both sides. At inference the prompt is the first 10 tokens, up to `<MID>`. In SPM order, `<PRE> <SUF> sees a bird . <MID> the small cat near some dogs <EOT>`, even "the" sees the 4 words of the suffix.
```check
fim_ = "the small cat near some dogs sees a bird .".split()
pre_, mid_, suf_ = fim_[:3], fim_[3:6], fim_[6:]
psm_ = ["<PRE>"] + pre_ + ["<SUF>"] + suf_ + ["<MID>"] + mid_ + ["<EOT>"]
holds(" ".join(psm_) == "<PRE> the small cat <SUF> sees a bird . <MID> near some dogs <EOT>")
same((len(fim_), len(psm_)), (10, 14))
holds(sorted(w_ for w_ in psm_ if w_[0] != "<") == sorted(fim_))
def seen_(seq_, word_):                     # the words before word_, sentinels left out
    return [w_ for w_ in seq_[:seq_.index(word_)] if w_[0] != "<"]
same((len(seen_(psm_, "near")), len(seen_(fim_, "near"))), (7, 3))
same((len(seen_(psm_, "sees")), len(seen_(fim_, "sees"))), (3, 6))
holds(psm_[psm_.index("dogs") + 1] == "<EOT>")
same(len(psm_[:psm_.index("<MID>") + 1]), 10)
spm_ = ["<PRE>", "<SUF>"] + suf_ + ["<MID>"] + pre_ + mid_ + ["<EOT>"]
holds(" ".join(spm_) == "<PRE> <SUF> sees a bird . <MID> the small cat near some dogs <EOT>")
same(len(seen_(spm_, "the")), 4)
```
:::

**Multi-token prediction** ([Gloeckle and others, 2024](https://arxiv.org/abs/2404.19737)) asks more of each position. A shared trunk feeds $n$ output heads, each a transformer layer, all using the same output matrix. Head $i$ gives a distribution $p_i$ over token $t+i$, and the loss adds the $n$ cross-entropies, omitting terms whose targets lie beyond the sequence:
$$
\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t}).
$$
The authors kept parameter counts equal by moving a layer from the trunk to each extra head. Predicting four tokens instead of one hurt the smallest code models. At 13 billion parameters, [Table S7](https://arxiv.org/pdf/2404.19737#page=16) shows that pass@1 rose from 14.1% to 15.8% on HumanEval and from 26.0% to 30.5% on MBPP. These are relative gains of about 12% and 17%, respectively. Four-token prediction did slightly worse on multiple-choice language benchmarks but improved summarisation.
```check
rounds(100*Rational(158-141, 141), "12")
rounds(100*Rational(305-260, 260), "17")
```

After training, the extra heads can be discarded or used for greedy **self-speculative decoding**. They propose the next few tokens. The next forward pass checks them with the next-token head and accepts the matching tokens up to the first disagreement. With four heads on a 7-billion-parameter model, generation ran 3.0 times faster on code, accepting an average of 2.5 out of 3 proposals, and 2.7 times faster on text.

[DeepSeek-V3](https://arxiv.org/pdf/2412.19437#page=23) predicts one extra token, and lets that prediction see the token before it. Its multi-token prediction module, a transformer block that shares the main model's embedding and output layer, combines the main model's representation at position $t$ with the embedding of token $t+1$ and predicts token $t+2$. The module's cross-entropy, weighted by $\lambda=0.3$ for the first 10 trillion training tokens and 0.1 for the last 4.8 trillion, is added to the main loss. In [DeepSeek's ablations](https://arxiv.org/pdf/2412.19437#page=26) at two scales the module improved most benchmarks, HumanEval from 44.5% to 53.7% for the larger model, at no cost in inference, where it can be discarded. Kept, it drafts the token after next for speculative decoding: [DeepSeek reports](https://arxiv.org/pdf/2412.19437#page=35) accepting 85% to 90% of those drafts and achieving 1.8 times the original decoding throughput.

## Elsewhere on this site {#elsewhere}

[AI Module 6](../ai/module_06_EN.html#s7) compares the three shapes of model these objectives train: encoders, decoders and encoder–decoders. [AI Module 7](../ai/module_07_EN.html#s1) follows decoders trained by causal language modelling to real scale. [AI Module 10](../ai/module_10_EN.html#s9) explains speculative decoding, which multi-token heads can drive.

## Exercises {#exercises}

:::: exercise Masks in a long sequence {#ex-6-1} ★
In the simplified BERT scheme here, each of 512 eligible tokens has selection probability 15%. What are the expected counts selected and assigned to the `[MASK]`, random and unchanged branches?
::: solution
The expected number selected is $0.15\times512=76.8$. The `[MASK]` branch gets $0.8\times76.8=61.44$ tokens on average. The random and unchanged branches get 7.68 each.
```check
same(Rational(15, 100)*512, Rational(768, 10))
same(Rational(8, 10)*Rational(768, 10), Rational(6144, 100))
same(Rational(1, 10)*Rational(768, 10), Rational(768, 100))
```
:::
::::

:::: exercise Span corruption by hand {#ex-6-2} ★★
Corrupt the spans "big dogs" and "small cat" in "some big dogs chase a small cat .". Write the input and the target, and count their tokens.
::: solution
The input is `some <0> chase a <1> .`, 6 tokens, and the target is `<0> big dogs <1> small cat <2>`, 7 tokens.
```check
words6 = "some big dogs chase a small cat .".split()
inp6 = words6[:1] + ["<0>"] + words6[3:5] + ["<1>"] + words6[7:]
tgt6 = ["<0>"] + words6[1:3] + ["<1>"] + words6[5:7] + ["<2>"]
holds(" ".join(inp6) == "some <0> chase a <1> .")
holds(" ".join(tgt6) == "<0> big dogs <1> small cat <2>")
same((len(inp6), len(tgt6)), (6, 7))
```
:::
::::

:::: exercise Generating with a masked model {#ex-6-3} ★★★
Why is ordinary left-to-right generation a better match to causal training than to BERT's masked objective? What can go wrong if you fill two masks independently?
::: solution
A causal model learns $p(x_t\mid x_{<t})$. To generate, sample $x_1$, then $x_2$ given $x_1$, and continue. These are the same prediction tasks as in training. A masked model normally predicts selected tokens using context on both sides. You can append a `[MASK]` to a prefix, sample its replacement and repeat. This also defines a distribution by the chain rule, but repeated end-of-prefix masking differs from ordinary BERT training.

Now consider “the `[MASK]` `[MASK]` a bird .” in our grammar. The missing noun and verb must agree. Each position alone has equal probability of singular or plural. Even with perfect marginal predictions, independent draws disagree half the time. Filling one mask and recomputing the other lets the second prediction use the first.
```check
same(Rational(1, 2)*Rational(1, 2) + Rational(1, 2)*Rational(1, 2), Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? In the simplified BERT scheme, what share of eligible tokens goes to the `[MASK]` branch on average?
- [ ] 15%
- [x] 12%
- [ ] 1.5%
> The mask branch gets 80% of the selected 15%. The random and keep branches each get 1.5% of all eligible tokens.

? Why does ELECTRA's discriminator learn from more positions than BERT?
- [ ] It reads longer sequences
- [x] It labels every token as original or replaced, so every position gives a loss
- [ ] It uses a larger vocabulary
> BERT's masked-token loss uses only the roughly 15% of eligible positions selected for prediction.

? With a start token, which objective trains the model to predict each token from the preceding tokens alone?
- [x] Causal language modelling
- [ ] Masked language modelling
- [ ] Replaced-token detection
> Its conditionals multiply by the chain rule into the probability of any sequence, so sampling them generates text.
```
