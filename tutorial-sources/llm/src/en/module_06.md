---
title: Pretraining objectives
part: 2
minutes: 95
needs: Module 5
lead: Compare the ways of turning raw text into a training signal, and see why decoders won.
goals:
  - Describe causal language modelling, masked language modelling, span corruption, the prefix LM, replaced-token detection, fill-in-the-middle and multi-token prediction
  - Compute how much of each sequence each objective learns from
  - Explain which objectives suit encoders, decoders and encoder–decoders
---

## Masked language modelling {#mlm}

Pretraining needs a task whose answers come free with the text. Predicting the next token is one; Modules 4 and 5 used it. This is **causal language modelling**, and it suits a decoder whose attention looks only backwards. It is not the only choice, and for a few years it was not the favourite.

BERT (Devlin and others, 2019) used **masked language modelling** with an encoder, whose attention looks both ways. It selects 15% of the tokens at random. Of those, 80% are replaced by a special [MASK] token, 10% by a random token, and 10% are left as they are, and the model must predict the original token at every selected position. Leaving some selected tokens unchanged, or replaced by random ones, matters because [MASK] never appears when the model is later fine-tuned. Since any token it sees, not only a [MASK], may be one it will be asked to predict, it must keep a good representation of every token. BERT also predicted whether two sentences followed each other. RoBERTa (Liu and others, 2019) dropped that task, drew fresh masks every time a sequence was seen, and trained for longer, in bigger batches, on ten times as much text, with clearly better results.

Seeing both sides makes each prediction easier and the representations richer, which is why encoders did so well on understanding tasks. The price is that only the selected 15% of positions give a loss. A causal model learns from every position.

::: example BERT's fifteen per cent
In 1,000 tokens, BERT selects about 150. About 120 become [MASK], 15 become random tokens and 15 stay: 12%, 1.5% and 1.5% of all the tokens. The loss comes from the 150 selected positions, against 1,000 for a causal language model on the same text.
```check
same(Rational(15, 100)*1000, 150)
same(Rational(8, 10)*150, 120)
same(Rational(1, 10)*150, 15)
same(Rational(120, 1000), Rational(12, 100))
same(Rational(1, 10)*Rational(15, 100), Rational(15, 1000))
```
:::

## Spans and prefixes {#spans}

T5 (Raffel and others, 2020) compared many objectives in one encoder–decoder model and settled on **span corruption**. It drops about 15% of the tokens in contiguous spans of mean length 3 and replaces each span with a **sentinel**, a special token such as <0> or <1>. The encoder reads the corrupted text, and the decoder writes out the missing spans, each after its sentinel, ending with one more sentinel. The targets are short, so training is cheaper, and the decoder learns to generate text, not just to fill single slots.

A **prefix LM** is halfway between an encoder and a decoder: attention looks both ways over a prefix and only backwards after it, and the loss covers the part after the prefix. UL2 (Tay and others, 2022) trained one model on a mixture of such tasks, called denoisers. These were ordinary span corruption, prefix language modelling, and extreme corruption with long spans or high rates, with a token at the start telling the model which task it faces.

::: example Corrupting two spans
Corrupt "small cat" and "a bird" in "the small cat near some dogs sees a bird .". The input becomes "the <0> near some dogs sees <1> .", 8 tokens instead of 10, and the target is "<0> small cat <1> a bird <2>", 7 tokens. The loss covers the 7 target tokens.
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

ELECTRA (Clark and others, 2020) turned masking around. A small masked language model, the generator, fills the masked positions with plausible tokens. A larger model, the discriminator, then reads the result and labels every token as original or replaced. The discriminator is the model that is kept. **Replaced-token detection** gives a loss at every position, as causal modelling does, though each is a yes-or-no question rather than a choice among the whole vocabulary. Its authors reported that ELECTRA-Small, trained on one GPU for four days, outperformed the original GPT, which had used about 30 times more compute, on the GLUE understanding benchmark.

So why did decoders trained by causal language modelling win? They learn from every position, with the richest kind of answer. The same objective that trains them also lets them generate, so one model can do any task written as text, and from GPT-3 on, many tasks needed only a prompt (Module 2). The objective is simple, with no masking scheme to tune, and it scales. Encoders trained by masking remain useful where text must be turned into vectors or labels cheaply, as in search and classification. The victory is not uniform, though: in controlled comparisons an encoder–decoder trained by denoising did best on tasks fine-tuned after pretraining (Raffel and others, 2020), and a causal decoder did best when prompted straight after pretraining (Wang and others, 2022). Generality and simplicity decided it.

::: compute Five objectives, one text
Build the training pair of each objective for one sentence of the synthetic language. Then, over chunks of 64 tokens, count how many positions carry a loss and how long each input is, per token of text.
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

On one sentence the objectives look alike, but the counts differ. A causal model and ELECTRA's discriminator get a loss at every position. BERT's masking gives one at 15%. A prefix LM gives one at about half, depending on where the prefix ends. T5's span corruption shortens the input to 89% of the text, and its targets, the dropped tokens plus their sentinels, are 22% as long. Each loss position is a different kind of question, though. A causal model chooses among the whole vocabulary at every position, while ELECTRA's discriminator answers yes or no.

## Filling the middle and predicting further ahead {#fim}

A causal model can only continue text. A coding assistant often has to write in the middle of a file, with code after the cursor as well as before it: an import, a docstring, the rest of a half-written function. **Fill-in-the-middle** (FIM; Bavarian and others, 2022) teaches a decoder to do this without changing its architecture or its objective, only its data. With some probability, the **FIM rate**, a document is cut at two random character positions into a prefix, a middle and a suffix. The middle moves to the end, and each piece goes behind a new sentinel token: `<PRE>` prefix `<SUF>` suffix `<MID>` middle `<EOT>`, the **PSM** order. The model then trains left to right as usual, with the loss on all three pieces. By the time it reaches the middle it has read both sides, so it learns to write a middle that joins them, and to emit `<EOT>` where the middle meets the suffix. To fill a gap, prompt it with `<PRE>` prefix `<SUF>` suffix `<MID>` and sample until `<EOT>`. The **SPM** order, `<PRE>` `<SUF>` suffix `<MID>` prefix middle `<EOT>`, puts the suffix first, so that the prefix runs straight on into the middle. Attention looks only backwards, so the keys and values computed for a suffix placed first do not depend on the prefix, and an assistant can keep them while the user extends the prefix. SPM also infilled slightly better.

Bavarian and others trained models of eight sizes, from 50 million to 6.9 billion parameters, on 100 billion tokens of code and again on natural language, with and without FIM at a rate of 50%, half of it in each order. The FIM models learned to infill and matched the others' left-to-right loss and benchmark scores, a property the authors called **FIM-for-free**. Their explanation is that each piece is still predicted from left to right, so the model learns from as many tokens as before. In an ablation the left-to-right loss was unharmed up to a FIM rate of 90% and suffered only at 100%, while infilling kept improving with the rate. They recommend a rate of 50% to 90%, with cuts at characters rather than tokens, so that the model also learns to start and stop in the middle of a token, as a cursor can. Learning the skill later is not free: a left-to-right model fine-tuned with FIM caught up with one pretrained with it only in the most aggressive of their 16 settings: 50 billion more tokens, half its pretraining, at a FIM rate of 90% and the pretraining learning rate. DeepSeek-V3 (DeepSeek-AI, 2024) applied FIM, in PSM order, to 10% of its documents.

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

**Multi-token prediction** (Gloeckle and others, 2024) asks more of each position. A shared trunk feeds $n$ output heads, each a transformer layer, all using the same output matrix. Head $i$ gives a distribution $p_i$ over token $t+i$, and the loss adds the $n$ cross-entropies:
$$
\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t}).
$$
They compared models with equal parameter counts, taking each extra head's layer from the trunk. On code, the gain grew with size: predicting four tokens was worse than predicting one for the smallest models, but at 13 billion parameters it solved 12% more HumanEval problems and 17% more MBPP problems than next-token prediction at the first attempt. On multiple-choice language benchmarks it gained nothing, and four tokens did slightly worse, though it improved summarisation. After training the extra heads can be dropped, or used for **self-speculative decoding**: they propose the next few tokens, the next forward pass checks them with the next-token head, and the proposals it agrees with, up to the first disagreement, are kept. With four heads on a 7-billion-parameter model, generation ran 3.0 times faster on code, accepting on average 2.5 of every 3 proposals, and 2.7 times faster on text.

DeepSeek-V3 predicts one extra token, and lets that prediction see the token before it. Its multi-token prediction module, a transformer block that shares the main model's embedding and output layer, combines the main model's representation at position $t$ with the embedding of token $t+1$ and predicts token $t+2$. The module's cross-entropy, weighted by $\lambda=0.3$ for the first 10 trillion training tokens and 0.1 for the last 4.8 trillion, is added to the main loss. In DeepSeek's ablations at two scales the module improved most benchmarks, HumanEval from 44.5% to 53.7% for the larger model, at no cost in inference, where it can be discarded. Kept, it drafts the token after next for speculative decoding: 85% to 90% of its drafts were accepted, and generation ran at 1.8 times as many tokens per second.

## Elsewhere on this site {#elsewhere}

[AI Module 6](../ai/module_06_EN.html#s7) compares the three shapes of model these objectives train: encoders, decoders and encoder–decoders. [AI Module 7](../ai/module_07_EN.html#s1) follows decoders trained by causal language modelling to real scale. [AI Module 10](../ai/module_10_EN.html#s9) explains speculative decoding, which multi-token heads can drive.

## Exercises {#exercises}

:::: exercise Masks in a long sequence {#ex-6-1} ★
BERT reads sequences of 512 tokens. On average, how many tokens of one sequence are selected, and how many become [MASK], random tokens and unchanged tokens?
::: solution
$0.15\times512=76.8$ tokens are selected on average: $0.8\times76.8=61.44$ become [MASK], and 7.68 each become random tokens or stay as they are.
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
The input is "some <0> chase a <1> .", 6 tokens, and the target is "<0> big dogs <1> small cat <2>", 7 tokens.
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

:::: exercise Why BERT cannot simply write {#ex-6-3} ★★★
Explain why a masked language model such as BERT cannot generate text from left to right without changes, while a causal language model can.
::: solution
A causal model is trained to give $p(x_t\mid x_{<t})$ at every position, and these conditionals multiply into the probability of a whole sequence by the chain rule. To generate, sample $x_1$, then $x_2$ given $x_1$, and so on: each step is exactly what the model was trained to do. A masked model is trained to predict a masked token from context on both sides, with only about 15% of the positions masked. At generation time there is no right-hand context, and its representations, built with attention in both directions, depend on tokens that do not exist yet. Its predictions for several masked positions are also made separately, so they need not fit together into a joint distribution. In the synthetic language, "the [MASK] [MASK] a bird ." can only be filled by a noun and a verb of the same number; drawn separately, each number equally likely at each position, they disagree half the time. To generate with it you must change something: retrain with a causal mask, or fill masks one at a time over many rounds, which is slower and lacks the chain rule's guarantee.
```check
same(Rational(1, 2)*Rational(1, 2) + Rational(1, 2)*Rational(1, 2), Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Under BERT's scheme, what share of all tokens is replaced by [MASK]?
- [ ] 15%
- [x] 12%
- [ ] 1.5%
> 80% of the selected 15%; another 1.5% become random tokens and 1.5% stay.

? Why does ELECTRA's discriminator learn from more positions than BERT?
- [ ] It reads longer sequences
- [x] It labels every token as original or replaced, so every position gives a loss
- [ ] It uses a larger vocabulary
> BERT's loss comes only from the 15% of positions selected for masking.

? Which objective gives a loss at every position and also lets the model generate text?
- [x] Causal language modelling
- [ ] Masked language modelling
- [ ] Replaced-token detection
> Its conditionals multiply by the chain rule into the probability of any sequence, so sampling them generates text.
```
