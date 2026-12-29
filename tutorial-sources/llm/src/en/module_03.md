---
title: Tokens
part: 1
minutes: 85
needs: Module 1
lead: Train a tokenizer by hand, and weigh vocabulary size against sequence length.
goals:
  - Run byte-pair encoding merges by hand, and explain byte-level BPE and byte fallback
  - Compare byte-pair encoding with the Unigram tokenizer
  - Work out how vocabulary size trades embedding parameters against sequence length
---

## Byte-pair encoding {#bpe}

A model reads tokens from a fixed vocabulary, and a **tokenizer** cuts text into them. Whole words make a poor vocabulary: any word missing from it cannot be read, and the long tail of rare words, names and typos never ends. Single characters make sequences long and leave the model to assemble every word. Subword tokenizers sit between: frequent words become single tokens, and rare words are spelled out in pieces.

**Byte-pair encoding** (BPE), adapted from data compression to word segmentation by [Sennrich and others (2016)](https://aclanthology.org/P16-1162/), learns its pieces from a training corpus. Split each word into characters, followed by an end-of-word marker, written `_` here. Then repeat:

1. Within each distinct word, count every pair of adjacent symbols. Weight its counts by the frequency of the word, then sum across words.
2. **Merge** the most frequent pair into a new symbol, scanning each word from left to right and skipping overlaps. If two pairs are equally frequent, take the one that appears first in the text. Libraries break ties in different ways; AI Module 7 uses code-point order, so on tied counts its merges can differ from these.

Each merge adds one token to the vocabulary and removes one symbol from the corpus for each occurrence it replaces. That is as many as the pair occurred, unless the pair overlaps itself: in "aaa" the pair a + a occurs twice, but only one of the two can merge. The vocabulary is the base characters plus the merges, and training stops at a chosen size or when there are no pairs left. To tokenize new text, apply the learned merges to it in the order they were learned.

::: example Five merges by hand
The corpus is “low low low low low lower new new new newer”. It has 10 words, 7 base symbols (`l o w e r n _`) and 44 tokens in all. The most frequent pair, `w + _`, occurs 8 times in “low” and “new”. Merging it leaves 36 tokens. Then `l + o` (6 times) gives 30, `lo + w_` (5) gives 25, `n + e` (4) gives 21 and `ne + w_` (3) gives 18. Now “low” and “new” are single tokens, while “lower” and “newer” take five each, `lo w e r _` and `ne w e r _`. Applying the same string operations to “lowest” gives `lo w e s t _`. That is not a valid encoding because the base symbols lack `s` and `t`. The tokenizer would need a fallback or an unknown token.
```check
corpus = "low low low low low lower new new new newer".split()
seqs = [tuple(word_) + ("_",) for word_ in corpus]
def join_(sy, pair):
    out, i = [], 0
    while i < len(sy):
        if i + 1 < len(sy) and (sy[i], sy[i + 1]) == pair:
            out.append(sy[i] + sy[i + 1])
            i += 2
        else:
            out.append(sy[i])
            i += 1
    return tuple(out)
found, sizes = [], [sum(map(len, seqs))]
for _ in range(5):
    pairs = {}
    for sy in seqs:
        for pair in zip(sy, sy[1:]):
            pairs[pair] = pairs.get(pair, 0) + 1
    top = max(pairs.values())
    best = [pr for pr in pairs if pairs[pr] == top]
    same(len(best), 1)
    found.append((best[0][0] + best[0][1], top))
    seqs = [join_(sy, best[0]) for sy in seqs]
    sizes.append(sum(map(len, seqs)))
same(len(set("".join(corpus) + "_")), 7)
same(found, [("w_", 8), ("lo", 6), ("low_", 5), ("ne", 4), ("new_", 3)])
same(sizes, [44, 36, 30, 25, 21, 18])
same(seqs[5], ("lo", "w", "e", "r", "_"))
same(seqs[9], ("ne", "w", "e", "r", "_"))
sy = tuple("lowest") + ("_",)
for pair in [("w", "_"), ("l", "o"), ("lo", "w_"), ("n", "e"), ("ne", "w_")]:
    sy = join_(sy, pair)
same(sy, ("lo", "w", "e", "s", "t", "_"))
base_ = set("".join(corpus)) | {"_"}
holds("s" not in base_ and "t" not in base_)
```
:::

Character-level BPE can encounter a character missing from its vocabulary. [GPT-2's **byte-level BPE**](https://github.com/openai/gpt-2/blob/master/src/encoder.py) starts from all 256 byte values, so every valid UTF-8 string can be encoded. A single character may take several tokens. GPT-2 has 256 byte tokens, 50,000 merges and one end-of-text token, or 50,257 entries. It uses a regular expression to split the input first, often grouping a leading space with the following word. Merges stay within these chunks. [Llama 2](https://arxiv.org/html/2307.09288v2) uses SentencePiece BPE with **byte fallback**. It normally uses character-based pieces and can represent unknown characters with their UTF-8 bytes.

## Unigram tokenization {#unigram}

BPE builds its vocabulary up, one merge at a time. The **Unigram** tokenizer ([Kudo, 2018](https://aclanthology.org/P18-1007/)) works the other way. It gives every token in its vocabulary a probability, and scores a segmentation of a word by the product of its tokens' probabilities, as if the tokens were drawn independently. Training starts from a large set of candidate pieces, fits their probabilities, and repeatedly removes the pieces whose loss would hurt the corpus likelihood least, until the vocabulary reaches the chosen size. The [SentencePiece library](https://aclanthology.org/D18-2012/) implements both methods on raw text, with the space treated as an ordinary symbol; [T5's tokenizer](https://github.com/huggingface/transformers/blob/main/src/transformers/models/t5/tokenization_t5.py) uses a Unigram model.

A word has many segmentations, but the best one can be found without listing them all. Let $\mathrm{best}(i)$ be the probability of the best segmentation of the first $i$ characters, with $\mathrm{best}(0)=1$. Then
$$
\mathrm{best}(i)=\max_{j<i}\ \mathrm{best}(j)\,p(x_{j:i}),
$$
where $x_{j:i}$ is the piece made of characters $j+1$ to $i$, and we try each vocabulary piece ending at $i$. A prefix with no valid segmentation gets score zero. For long strings use log scores, adding them to avoid numerical underflow. Recording which $j$ won lets you read the segmentation back from the end. This dynamic programme is the **Viterbi algorithm**.

::: example The best way to cut "lowest"
The only pieces in the vocabulary that can occur in “lowest” have these probabilities: low 0.04, lo 0.03, est 0.02, west 0.005, es 0.01, st 0.01, e, s and t 0.02 each, and l, o and w 0.01 each. Filling in the table, $\mathrm{best}$ is 0.01 for "l", 0.03 for "lo" (the piece beats l + o) and 0.04 for "low". For the whole word, low + est gives $0.04\times0.02=8\times10^{-4}$, ahead of lo + west at $0.03\times0.005=1.5\times10^{-4}$ and of every split into smaller pieces.
```check
P_ = {"low": Rational(4, 100), "lo": Rational(3, 100), "est": Rational(2, 100), "west": Rational(5, 1000),
      "es": Rational(1, 100), "st": Rational(1, 100), "e": Rational(2, 100), "s": Rational(2, 100),
      "t": Rational(2, 100), "l": Rational(1, 100), "o": Rational(1, 100), "w": Rational(1, 100)}
word_ = "lowest"
best_ = [Integer(1)] + [Integer(0)]*len(word_)
for i in range(1, len(word_) + 1):
    for j in range(i):
        piece = word_[j:i]
        if piece in P_ and best_[j]*P_[piece] > best_[i]:
            best_[i] = best_[j]*P_[piece]
same(best_[1:4], [Rational(1, 100), Rational(3, 100), Rational(4, 100)])
same(best_[6], Rational(8, 10000))
same(P_["lo"]*P_["west"], Rational(15, 100000))
```
:::

## How big a vocabulary {#vocab}

A model turns each token into a vector with an embedding matrix of $V\times d$ numbers, for a vocabulary of $V$ tokens and width $d$. Its output layer scores every token with another $V\times d$ matrix, unless the two are **tied** and share one. A larger vocabulary therefore costs parameters. It can also reduce the number of tokens a text needs, and every token costs compute: about $6N$ training FLOPs per token for a model of $N$ parameters (Module 4), plus the work of comparing and mixing token representations in dense attention, which grows quadratically with sequence length at fixed width.

A tokenizer trained mostly on English may need more tokens per word in another language. This average is called **fertility**. Comparing it requires a clear definition of a word in each language. For translations it can be simpler to compare total token counts directly. Longer encodings consume more of a fixed context window and cost more under per-token billing.

::: example From 32,000 to 128,000 tokens
Llama 2 used a vocabulary of 32,000 tokens, and Llama 3 one of about 128,000, at width 4,096 in their 7 and 8 billion parameter models. Using those rounded vocabulary sizes, the larger table adds $96{,}000\times4{,}096=393{,}216{,}000$ parameters to the embedding, about 393 million, and as many again to the output layer, which these models do not tie. In return, [Meta's Llama 3 paper](https://arxiv.org/pdf/2407.21783#page=7) reports 3.94 characters per token on an English sample against 3.17 for Llama 2: 19.5% fewer tokens. For the same passage in one sequence, holding the architecture fixed, that reduces work proportional to token count outside the vocabulary layers by 19.5%, and the quadratic attention term by $1-(3.17/3.94)^2\approx35\%$.
```check
same((128000 - 32000)*4096, 393216000)
same(2*(128000 - 32000)*4096, 786432000)
same(1 - Rational(317, 394), Rational(77, 394))
rounds(1 - Rational(317, 394), "0.195")
rounds(1 - Rational(317, 394)**2, "0.35")
```
:::

::: widget name=bpe
Step through the ten-word example, then try your own text. The demo counts characters and splits words at whitespace. For Chinese, insert spaces where you want boundaries. Without spaces it treats the whole passage as one word. Try `aaa` to see why two matches allow just one replacement. The end marker defaults to `_` and changes automatically if your input contains it.
:::

::: compute Training tokenizers
Train BPE on the words of the synthetic language and watch the tokens per word fall as the vocabulary grows. Then train a byte-level BPE on a short English text, and use it to cut the same passage in English, German and Chinese. The helper splits on whitespace and prepends one space to every word, including the first. Counts include that extra byte. This teaching example cannot reconstruct arbitrary original whitespace.
```python
import random
from collections import Counter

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


def merge(symbols, pair):
    """Join every occurrence of an adjacent pair into one symbol, left to right."""
    out, i = [], 0
    while i < len(symbols):
        if i + 1 < len(symbols) and (symbols[i], symbols[i + 1]) == pair:
            out.append(symbols[i] + symbols[i + 1])
            i += 2
        else:
            out.append(symbols[i])
            i += 1
    return tuple(out)


def train_bpe(word_counts, max_merges):
    """Merge the most frequent adjacent pair, again and again; ties go to the pair seen first."""
    words, merges = dict(word_counts), []
    for _ in range(max_merges):
        pairs = Counter()
        for symbols, count in words.items():
            for pair in zip(symbols, symbols[1:]):
                pairs[pair] += count
        if not pairs:                                 # every word is now a single token
            break
        # max keeps the first of equal counts, and the Counter lists pairs in the order first seen
        best = max(pairs, key=pairs.get)
        merges.append(best)
        words = {merge(symbols, best): count for symbols, count in words.items()}
    return merges


def count_tokens(word_counts, merges):
    total = 0
    for symbols, count in word_counts.items():
        for pair in merges:
            symbols = merge(symbols, pair)
        total += count * len(symbols)
    return total


rng = random.Random(0)
text = [w for _ in range(5000) for w in sentence(rng)]
words = Counter(tuple(w) + ("_",) for w in text)       # characters, then an end-of-word marker
base = len({c for symbols in words for c in symbols})
merges = train_bpe(words, 1000)
print(f"synthetic language: {len(text):,} words, {base} base symbols; every word is one token after {len(merges)} merges")
print("first merges:", " ".join(a + b for a, b in merges[:12]))
for k in (0, 20, 40, 60, len(merges)):
    print(f"{k:5d} merges, vocabulary {base + k:3d}: {count_tokens(words, merges[:k]) / len(text):.2f} tokens per word")

TRAIN = ("The town stood on a hill above the sea, and its streets ran down to the water. In the summer the "
         "children played on the beach while their parents worked in the shops and the boats. In the winter "
         "the wind came in from the north, the rain beat on the windows, and the people stayed by their fires. "
         "Every evening the bells of the church rang over the roofs, and the lights of the houses came on one "
         "by one. Those who had lived there all their lives said that the town had not changed in a hundred "
         "years, and they were proud of it. Visitors who came for a week often stayed for the whole summer, "
         "and some of them never went home again.")
PASSAGES = {
    "English": "Every morning the old fisherman walked down to the harbour. He looked at the sea and the sky "
               "before the sun came up. If the wind was calm, he pushed his small boat into the water and rowed "
               "out past the rocks. In the evening he came home with fish for his family and his neighbours.",
    "German": "Jeden Morgen ging der alte Fischer zum Hafen hinunter. Er betrachtete das Meer und den Himmel, "
              "bevor die Sonne aufging. Wenn der Wind ruhig war, schob er sein kleines Boot ins Wasser und "
              "ruderte an den Felsen vorbei hinaus. Am Abend kam er mit Fisch für seine Familie und seine "
              "Nachbarn nach Hause.",
    "Chinese": "每天早上，老渔夫都会走到港口。太阳升起之前，他看看大海和天空。如果风很平静，他就把小船推进水里，"
               "划过礁石，驶向远方。傍晚，他带着鱼回家，分给家人和邻居。",
}


def byte_words(passage):                              # UTF-8 bytes, each word with its leading space;
    return Counter(tuple(bytes([b]) for b in (" " + w).encode("utf-8"))   # real tokenizers also
                   for w in passage.split())                                # split off punctuation


byte_merges = train_bpe(byte_words(TRAIN), 1000)
print(f"byte-level BPE trained on {len(TRAIN.split())} English words: {len(byte_merges)} merges")
print("merges " + "".join(f"{name:>9}" for name in PASSAGES))
for k in (0, 25, 50, 100, len(byte_merges)):
    print(f"{k:6d} " + "".join(f"{count_tokens(byte_words(p), byte_merges[:k]):9d}" for p in PASSAGES.values()))
print(" chars " + "".join(f"{len(p):9d}" for p in PASSAGES.values()))
```
```output
synthetic language: 39,360 words, 23 base symbols; every word is one token after 81 merges
first merges: e_ s_ th the_ ._ es_ bi og so som some_ a_
    0 merges, vocabulary  23: 4.37 tokens per word
   20 merges, vocabulary  43: 2.55 tokens per word
   40 merges, vocabulary  63: 1.85 tokens per word
   60 merges, vocabulary  83: 1.35 tokens per word
   81 merges, vocabulary 104: 1.00 tokens per word
byte-level BPE trained on 126 English words: 225 merges
merges   English   German  Chinese
     0       282      300      229
    25       201      259      229
    50       180      252      229
   100       161      239      229
   225       146      236      229
 chars       281      298       76
```
:::

On the synthetic language, the first merges produce `e_`, `s_`, `th`, `the_` and `._`. The `s_` ending occurs in both plural nouns and singular verbs. After 81 merges every word is a single token. In between, tokens per word fall from 4.37 to 1.00 as the vocabulary grows from 23 symbols to 104. The byte-level tokenizer learned its 225 merges from English alone. They cut the English passage from 282 tokens to 146, and the German, which shares many letter pairs with English, from 300 to 236. The Chinese passage gains nothing. Because it has no spaces, the code treats the whole passage as one unit. Each of its 76 characters takes three UTF-8 bytes. With the added space that makes 229 bytes, and no learned merge applies. These counts illustrate a vocabulary mismatch. They do not measure average tokens per Chinese word or predict costs for every multilingual tokenizer.

## Elsewhere on this site {#elsewhere}

[AI Module 7](../ai/module_07_EN.html#s2) runs byte-pair encoding step by step on a larger example, and [its next section](../ai/module_07_EN.html#s3) covers tokenizers in practice. [Module 4](module_04_EN.html#params) of this series counts the parameters of the embedding and output layers within a whole model.

## Exercises {#exercises}

:::: exercise Three merges {#ex-3-1} ★
A tokenizer has learned the merges e + r, then l + o, then lo + w, in that order. Tokenize "lower" and "slower", each followed by the end-of-word marker.
::: solution
`lower_` becomes `l o w er _`, then `lo w er _`, then `low er _` (3 tokens). `slower_` becomes `s l o w er _`, then `s lo w er _`, then `s low er _` (4 tokens).
```check
sy = tuple("lower") + ("_",)
for pair in [("e", "r"), ("l", "o"), ("lo", "w")]:
    sy = join_(sy, pair)
same(sy, ("low", "er", "_"))
sy = tuple("slower") + ("_",)
for pair in [("e", "r"), ("l", "o"), ("lo", "w")]:
    sy = join_(sy, pair)
same(sy, ("s", "low", "er", "_"))
```
:::
::::

:::: exercise An embedding table {#ex-3-2} ★★
GPT-2 small has a vocabulary of 50,257 tokens, width 768 and about 124 million parameters, with its input and output matrices tied. How many parameters does its embedding hold, and what fraction of the model is that? How many would the two matrices hold if they were not tied?
::: solution
$50{,}257\times768=38{,}597{,}376$ parameters, about 38.6 million, or 31% of the model. Untied, the two matrices would hold $77{,}194{,}752$.
```check
same(50257*768, 38597376)
rounds(Rational(38597376, 124*10**6), "0.31")
same(2*50257*768, 77194752)
```
:::
::::

:::: exercise Greedy against Viterbi {#ex-3-3} ★★★
A Unigram model assigns these probabilities to all pieces that can occur in “newest”: newe 0.001, new 0.03, ne 0.02, west 0.01, est 0.02, st 0.01, and 0.01 to each of n, e, w, s and t. A greedy tokenizer takes the longest piece in the vocabulary that starts the word, then repeats on the rest. How does it cut "newest", and how does the Viterbi algorithm cut it? How many times more probable is the Viterbi segmentation?
::: solution
Greedy takes newe, the longest piece that starts the word, then st: probability $0.001\times0.01=10^{-5}$. Viterbi keeps the best path to each prefix and finds new + est, $0.03\times0.02=6\times10^{-4}$, ahead of ne + west at $2\times10^{-4}$. It is 60 times as probable as the greedy one: taking the longest piece first can force a poor cut later.
```check
P2 = {"newe": Rational(1, 1000), "new": Rational(3, 100), "ne": Rational(2, 100), "west": Rational(1, 100),
      "est": Rational(2, 100), "st": Rational(1, 100), "n": Rational(1, 100), "e": Rational(1, 100),
      "w": Rational(1, 100), "s": Rational(1, 100), "t": Rational(1, 100)}
word2 = "newest"
best2 = [Integer(1)] + [Integer(0)]*len(word2)
back = [0]*(len(word2) + 1)
for i in range(1, len(word2) + 1):
    for j in range(i):
        piece = word2[j:i]
        if piece in P2 and best2[j]*P2[piece] > best2[i]:
            best2[i], back[i] = best2[j]*P2[piece], j
pieces, i = [], len(word2)
while i > 0:
    pieces.insert(0, word2[back[i]:i])
    i = back[i]
same(pieces, ["new", "est"])
same(best2[6], Rational(6, 10000))
same(P2["ne"]*P2["west"], Rational(2, 10000))
same(P2["newe"]*P2["st"], Rational(1, 100000))
same(best2[6]/(P2["newe"]*P2["st"]), 60)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a byte-level BPE do with a character it never saw in training?
- [ ] Replaces it with an unknown-token symbol
- [x] Starts from its UTF-8 bytes and applies the learned merges
- [ ] Drops it from the text
> All 256 byte values are in the base vocabulary, so every valid UTF-8 string can be encoded.

? Going from 32,000 to 64,000 tokens at width 4,096 adds how many parameters to a tied embedding?
- [ ] About 4 million
- [x] About 131 million
- [ ] About 262 million
> $32{,}000\times4{,}096=131{,}072{,}000$; an untied output layer would add as many again.

? Why might one translation cost more than another under the same per-token pricing?
- [ ] Their characters are harder to predict
- [x] One translation requires more tokens under the chosen tokenizer
- [ ] Models are smaller for those languages
> Fertility, the tokens per word, depends on how well the tokenizer's training data covered the language.
```
