---
title: Pretrain once, adapt many times
part: 1
minutes: 80
needs: Module 1; the singular value decomposition helps ([Linear Algebra, Module 11](../linear-algebra/module_11_EN.html))
lead: Follow the idea that made foundation models, from word vectors to GPT-3, and see what it promises and risks.
goals:
  - Explain transfer from a pretrained model, and the difference between features, fine-tuning and prompting
  - Place word2vec, ELMo, ULMFiT, GPT, BERT, T5 and GPT-3 on one line of ideas
  - Describe the term "foundation model", with its claims and risks
---

## Representations that transfer {#transfer}

A task may have few labelled examples even when raw text is abundant. A model can learn patterns from that text and reuse them for the task. This is **transfer**. A **representation** is the numerical description the task receives, for example a vector that a network computes from a sentence.

An early approach assigned one vector to each word. They rest on the **distributional hypothesis**: words used in similar contexts tend to be related in meaning or grammatical role. Count how often each word appears near each other word, compress the table, and each word gets a short vector, its **word vector** or **embedding**. Latent semantic analysis compressed a term–document matrix with a singular value decomposition; [word2vec](https://arxiv.org/abs/1301.3781) (Mikolov and others, 2013) learned the vectors by training a shallow network to predict a word's neighbours, or a word from its neighbours, and [GloVe](https://aclanthology.org/D14-1162/) (Pennington and others, 2014) by fitting the logarithms of positive co-occurrence counts. For nonzero vectors we compare words by the **cosine similarity** of their vectors, $u\cdot v/(\|u\|\,\|v\|)$, which is 1 for vectors pointing the same way. Such vectors famously support analogies: the vector of "king" minus "man" plus "woman" can land near "queen".

::: example An analogy by hand
In a toy embedding, man is $(0.2,0.1,0.9)$, woman $(0.2,0.8,0.9)$, king $(0.9,0.1,0.8)$ and queen $(0.8,0.9,0.9)$. Then king − man + woman is $(0.9,0.8,0.8)$. Its cosine similarity with queen is 0.994, with king 0.876 and with woman 0.873, so queen is the nearest word, as the analogy hopes.
```check
man, woman = Matrix([Rational(2, 10), Rational(1, 10), Rational(9, 10)]), Matrix([Rational(2, 10), Rational(8, 10), Rational(9, 10)])
king, queen = Matrix([Rational(9, 10), Rational(1, 10), Rational(8, 10)]), Matrix([Rational(8, 10), Rational(9, 10), Rational(9, 10)])
target = king - man + woman
same(target, Matrix([Rational(9, 10), Rational(8, 10), Rational(8, 10)]))
def cos_(p_, q_):
    return p_.dot(q_)/sqrt(p_.dot(p_)*q_.dot(q_))
rounds(cos_(target, queen), "0.994")
rounds(cos_(target, king), "0.876")
rounds(cos_(target, woman), "0.873")
rounds(cos_(target, man), "0.731")
holds(max(cos_(target, w_) for w_ in (man, woman, king)) < cos_(target, queen))
```
:::

A static embedding gives “bank” one vector in both “a bank account” and “a river bank”. **Contextual** representations give each occurrence its own vector, computed from the sentence around it. [ELMo](https://aclanthology.org/N18-1202/) (Peters and others, 2018) took them from a bidirectional recurrent language model: a network that reads the text one word at a time in each direction and keeps a state vector, its hidden state, that sums up what it has read. ELMo added these hidden states as features to existing task models. Another approach transfers the network itself. [ULMFiT](https://aclanthology.org/P18-1031/) (Howard and Ruder, 2018) pretrained a recurrent language model, then **fine-tuned** all of it on each task. GPT (Radford and others, 2018) did the same with a transformer decoder of 117 million parameters, which predicts each token from the ones before it (Module 4), and [BERT](https://aclanthology.org/N19-1423/) (Devlin and others, 2019) with a transformer encoder, which sees the whole sentence at once, trained in part to predict masked tokens (Module 6). Fine-tuned BERT models topped most language-understanding benchmarks of their day.

A pretrained model has several common uses. Its **features** can be frozen, with a linear classifier, a **linear probe**, trained on top. It can be **fine-tuned**, updating some or all of its weights for the task. Or, if it is a language model, it can be **prompted**: the task is written into its input, and no weight changes at all.

::: example Ten tasks, three ways
A model of 110 million parameters and width 768 is adapted to ten classification tasks of three classes each. Storing a fully fine-tuned copy per task takes $1.1\times10^9$ backbone parameters, before classification heads. Linear probes add $768\times3+3=2{,}307$ parameters per task to one shared model, 23,070 in all. Prompting adds no trained parameters. Instructions and any examples use space in the input.
```check
same(10*110*10**6, 11*10**8)
same(768*3 + 3, 2307)
same(10*(768*3 + 3), 23070)
```
:::

## One model, every task {#one-model}

A common recipe used a separate output layer for each task. [T5](https://arxiv.org/abs/1910.10683) (Raffel and others, 2020) removed the task-specific parts: every task became text to text, with the task named in the input, such as "translate English to German: …" or "summarize: …", and the answer generated as text by one encoder–decoder model of up to 11 billion parameters. GPT-2 (Radford and others, 2019) showed that a large language model could do some tasks zero-shot, from a description in its input, and [GPT-3](https://arxiv.org/abs/2005.14165) (Brown and others, 2020) went further. GPT-3, a decoder of 175 billion parameters trained on 300 billion tokens, could do many tasks with no fine-tuning at all. It was shown a description and a few examples in its input, and continued the pattern. This is **in-context learning**: zero-shot with no examples, few-shot with some, and no gradient step in either.

What changed was scale. Across this family, few-shot performance generally improved with size. On some tasks only the larger models scored well above chance. Module 10 returns to how such abilities depend on the way they are measured. The cost changed too: by the rule of about 6 floating-point operations (FLOPs) per parameter per token (Module 4), GPT-3's training took about $3.15\times10^{23}$ FLOPs.

::: example The cost of GPT-3
$6ND=6\times175\times10^9\times300\times10^9=3.15\times10^{23}$ FLOPs, close to the $3.14\times10^{23}$ that [the paper's Table D.1](https://arxiv.org/pdf/2005.14165#page=46) estimates using more precise parameter counts. GPT, two years earlier, had 117 million parameters: GPT-3 is about 1,500 times larger.
```check
same(6*175*10**9*300*10**9, Rational(315, 100)*10**23)
rounds(Rational(175*10**9, 117*10**6), "1496")
```
:::

## What the term claims {#term}

In 2021 a group at Stanford named this kind of model. [Bommasani and others](https://arxiv.org/abs/2108.07258) defined a **foundation model** as one trained on broad data, generally with self-supervision at scale, that can be adapted to a wide range of downstream tasks. "Self-supervision" means the labels come from the data itself, as the next token does. The word "foundation" stresses that such a model is unfinished on its own: other systems are built on it.

The report singled out two properties. **Emergence**: a model's abilities are not designed in but arise from training, some of them only at large scale, which makes them hard to predict or audit. **Homogenisation**: a few models now serve as the base for very many applications. Systems that adopt the same base can share its strengths and inherit its defects, such as a bias in its data, a gap in its knowledge or a security weakness. The report also weighed concentration: only a few organisations could afford to train such models. The term was debated, and some preferred plainer names, but it stuck.

::: compute Word vectors from counts
Count how often each word of the synthetic language appears within two tokens of each other word. The pointwise mutual information of a word $w$ and a neighbour $c$ is $\log\frac{p(w,c)}{p(w)\,p(c)}$: positive when the two meet more often than chance would have them, negative when less often. Keep only its positive values (PPMI), then keep four dimensions of their singular value decomposition, and see which words end up close together.
```python
import random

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
text = [w for _ in range(20000) for w in sentence(rng)]
words = sorted(set(text))
index = {w: i for i, w in enumerate(words)}
counts = np.zeros((len(words), len(words)))
for i, w in enumerate(text):                          # neighbours up to two tokens away
    for j in range(max(0, i - 2), min(len(text), i + 3)):
        if j != i:
            counts[index[w], index[text[j]]] += 1
joint = counts / counts.sum()
independent = np.outer(joint.sum(1), joint.sum(0))   # p(w) p(c): how often the pair would meet by chance
with np.errstate(divide="ignore"):                    # log 0 = -inf for pairs that never meet
    pmi = np.log(joint / independent)                 # pointwise mutual information
ppmi = np.maximum(pmi, 0)                             # keep only pairs that meet more often than chance
U, S, Vt = np.linalg.svd(ppmi)
print("largest singular values:", " ".join(f"{s:.2f}" for s in S[:8]))
vectors = U[:, :4] * S[:4]                            # four dimensions per word
unit = vectors / np.linalg.norm(vectors, axis=1, keepdims=True)
cosine = unit @ unit.T


def nearest(w, n=3):
    order = np.argsort(-cosine[index[w]])
    return [words[o] for o in order if words[o] != w][:n]


for w in ("cat", "cats", "sees", "see", "red", "near"):
    print(f"{w:>5}: {', '.join(nearest(w))}")
classes = {"singular noun": [s for s, _ in NOUNS], "plural noun": [p for _, p in NOUNS],
           "singular verb": [s for s, _ in VERBS], "plural verb": [p for _, p in VERBS], "adjective": ADJECTIVES}
label = {w: c for c, ws in classes.items() for w in ws}
same_class = sum(label.get(nearest(w, 1)[0]) == c for w, c in label.items())
print(f"{same_class} of {len(label)} nouns, verbs and adjectives have a nearest neighbour of the same class")
for a, b in (("cat", "dog"), ("cat", "cats"), ("sees", "see")):
    print(f"cosine({a}, {b}) = {cosine[index[a], index[b]]:.3f}")
```
```output
largest singular values: 6.80 5.49 5.02 4.48 1.89 1.83 1.01 0.24
  cat: frog, bird, hen
 cats: mice, frogs, birds
 sees: follows, chases, likes
  see: follow, chase, like
  red: small, big, quiet
 near: ., the, follow
28 of 28 nouns, verbs and adjectives have a nearest neighbour of the same class
cosine(cat, dog) = 1.000
cosine(cat, cats) = 0.152
cosine(sees, see) = 0.045
```
:::

The vectors were learned from counts alone, with no labels, yet they sort the words into the classes the grammar uses. Nouns sit apart from verbs, and singular forms apart from plural, because "a" and "some" and the verb's agreement separate their contexts. Four singular values stand well above the rest, so four dimensions hold most of the structure. One thing the vectors cannot really tell apart is "cat" from "dog". The grammar uses them identically, so their contexts differ only by sampling noise, and so do their vectors, whose cosine rounds to 1.000. With the grammar's exact co-occurrence probabilities they would be identical. That is a property of the data, and a classifier restricted to those identical vectors inherits it (Exercise 2.3).

## Elsewhere on this site {#elsewhere}

[Linear Algebra, Module 11](../linear-algebra/module_11_EN.html#svd) explains the singular value decomposition used to compress the counts. [AI Module 6](../ai/module_06_EN.html#s7) compares encoders such as BERT, decoders such as GPT and encoder–decoders such as T5, and [AI Module 7](../ai/module_07_EN.html#s6) covers in-context learning and prompting. [AI Module 9](../ai/module_09_EN.html) adapts a pretrained model by post-training.

## Exercises {#exercises}

:::: exercise Cosine similarity {#ex-2-1} ★
Find the cosine similarity of $u=(1,2,2)$ and $v=(2,1,2)$.
::: solution
$u\cdot v=2+2+4=8$ and $\|u\|=\|v\|=3$, so the cosine similarity is $8/9\approx0.889$.
```check
uu, vv = Matrix([1, 2, 2]), Matrix([2, 1, 2])
same(uu.dot(vv), 8)
same(sqrt(uu.dot(uu)), 3)
same(sqrt(vv.dot(vv)), 3)
rounds(Rational(8, 9), "0.889")
```
:::
::::

:::: exercise The price of a probe {#ex-2-2} ★★
A frozen model of 7 billion parameters has width 4,096. How many parameters does a linear probe for a task with 10 classes add, and what fraction of the model is that? How many such tasks could share the model before their probes add up to 1% of it?
::: solution
$4{,}096\times10+10=40{,}970$ parameters, about $5.9\times10^{-6}$ of the model, or 0.00059%. 1% of the model is $7\times10^7$ parameters, enough for 1,708 probes: $7\times10^7/40{,}970\approx1{,}708.6$, so a 1,709th would pass 1%.
```check
same(4096*10 + 10, 40970)
rounds(Rational(40970, 7*10**9)*100, "0.00059")
rounds(Rational(7*10**7, 40970), "1708.6")
same(floor(Rational(7*10**7, 40970)), 1708)
holds(1709*40970 > 7*10**7)
```
:::
::::

:::: exercise An inherited defect {#ex-2-3} ★★★
Keep only sentences whose subject noun is “cat” (label A) or “dog” (label B), with equal numbers of each. Suppose the word vectors are built as in the compute block, but from the grammar's exact co-occurrence probabilities instead of 20,000 sampled sentences, so that "cat" and "dog" get the same vector. Using these vectors as frozen features, what is the best accuracy any probe on the subject's vector can reach? Explain why a defect in a base model can appear in every model adapted from it, and what it would take to remove this one.
::: solution
The grammar treats “cat” and “dog” identically. Their exact co-occurrence rows, and hence their word vectors, coincide. A deterministic probe that sees only this vector gives the same answer for both subjects. On the balanced task that answer is correct half the time. Randomising the answer also gives 50% accuracy in expectation, because the probability of predicting A is the same for both labels. Any system relying on this frozen vector alone inherits the blind spot. This illustrates a risk of homogenisation. A system could instead use the original word identity or fine-tune separate embeddings on labelled examples. In the compute block the sampled vectors differ slightly, so a probe with a bias can separate them. The difference comes from sampling noise and says nothing about how cats differ from dogs.
```check
same(Rational(1, 2)*1 + Rational(1, 2)*0, Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a linear probe on a frozen model train?
- [ ] Every weight of the model, for one task
- [x] Only a linear classifier on the model's features
- [ ] Nothing: the task is written into the input
> The model's weights stay fixed; only the probe's few parameters are learned.

? Which use of GPT-3 illustrates few-shot prompting instead of task-specific fine-tuning?
- [x] A task can be specified in the input, with a few examples and no change to the weights
- [ ] A transformer can be fine-tuned on each task
- [ ] Words can be represented by vectors
> The examples are part of the prompt. The model adapts its response without a gradient update.

? What does homogenisation mean for foundation models?
- [ ] Every model is trained on the same data
- [x] Many applications rely on a few base models and can inherit their strengths and flaws
- [ ] All tasks are converted to classification
> A defect in a base model can reach every system built on it.
```
