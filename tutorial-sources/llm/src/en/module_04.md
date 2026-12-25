---
title: The transformer as a language model
part: 2
minutes: 85
needs: Module 1; a small neural network (AI Module 2); softmax attention helps (AI Module 6)
lead: Run a decoder by hand, and count what it costs.
goals:
  - Trace one token through the embeddings, causal attention, the MLP and the residual stream
  - Count a decoder's parameters as about $12Ld^2$ plus the embeddings
  - Estimate training compute as about 6 FLOPs per parameter per token
---

## One forward pass {#forward}

A **decoder-only transformer**, the shape of GPT and of most foundation models, computes $p(x_{t+1}\mid x_{\le t})$ at every position of a sequence at once. Each token is looked up in an **embedding** matrix of $V\times d$ numbers, for a vocabulary of $V$ tokens and width $d$, and a vector for its position is added. Some models instead bring in position inside attention, as rotary embeddings do (AI Module 6). The vectors then pass through $L$ identical **blocks**, each of which reads from a running vector per position, the **residual stream**, and adds its result back to it:

1. **Causal self-attention.** Each position forms a query $q$, a key $k$ and a value $v$ by multiplying its vector by three $d\times d$ matrices. Position $t$ scores every position $j$ by $q_t\cdot k_j/\sqrt d$, sets the scores of later positions $j>t$ to $-\infty$, turns the scores into weights with a softmax, and takes the weighted sum of the values. A fourth matrix maps the result back, and it is added to the stream.
2. **The MLP.** A two-layer network applied to each position on its own, usually four times wider inside than the stream, whose output is also added to the stream.

Real blocks normalise the stream before each step and split attention into several heads; AI Module 6 builds the modern block part by part. After the last block, a final normalisation and an **output layer** of $V\times d$ numbers turn each position's vector into logits over the vocabulary. The output matrix is often tied to the embedding (Module 3). The softmax of the logits at position $t$ is the model's distribution for token $t+1$.

The $-\infty$ scores are the **causal mask**. Since $e^{-\infty}=0$, later positions get zero weight, and the prediction at position $t$ uses only the tokens up to $t$. That is what makes it honest to train on a whole sequence at once: every position predicts a token it has not seen.

::: example Causal attention on three tokens
Three tokens have vectors $x_1=(1,0)$, $x_2=(0,1)$ and $x_3=(1,1)$, and, to keep the arithmetic short, the query, key and value matrices are all the identity. Position 1 sees only itself, so its output is $x_1$. Position 2 scores $x_2\cdot x_1/\sqrt2=0$ and $x_2\cdot x_2/\sqrt2\approx0.707$, which give weights 0.330 and 0.670 and the output $(0.330,0.670)$. Position 3 scores 0.707, 0.707 and 1.414, with weights 0.248, 0.248 and 0.503, and its output is $(0.752,0.752)$. Changing $x_3$ would change only the last output.
```check
X_ = [Matrix([1, 0]), Matrix([0, 1]), Matrix([1, 1])]
def attend(t_):
    sc = [X_[t_].dot(X_[j])/sqrt(2) for j in range(t_ + 1)]
    ws = [exp(c_)/sum(exp(c2) for c2 in sc) for c_ in sc]
    return ws, sum((ws[j]*X_[j] for j in range(t_ + 1)), zeros(2, 1))
ws, out = attend(1)
rounds(1/sqrt(2), "0.707")
rounds(ws[0], "0.330")
rounds(ws[1], "0.670")
rounds(out[1], "0.670")
ws, out = attend(2)
rounds(sqrt(2), "1.414")
rounds(ws[0], "0.248")
rounds(ws[1], "0.248")
rounds(ws[2], "0.503")
rounds(out[0], "0.752")
same(out[0], out[1])
```
:::

## Counting parameters {#params}

Leave out the biases and normalisation gains, which are small. Attention holds four $d\times d$ matrices, $4d^2$ parameters, and the MLP a $d\times4d$ and a $4d\times d$ matrix, $8d^2$. A block therefore holds about $12d^2$, and the stack of $L$ blocks about $12Ld^2$. To this add the embedding, $Vd$, another $Vd$ if the output layer is not tied to it, and a vector per position if positions are learned. The modern block changes the split more than the total: its gated MLP has three matrices about $\tfrac83d$ wide, again $8d^2$, and grouped-query attention, in which several query heads share each key and value head, shrinks the key and value matrices ([AI Module 6](../ai/module_06_EN.html#s9)).

::: example GPT-2 small
GPT-2 small has $L=12$ blocks of width $d=768$ and a vocabulary of 50,257 tokens, tied. Its blocks hold about $12\times12\times768^2=84{,}934{,}656$ parameters, 84.9 million, and its embedding $50{,}257\times768=38{,}597{,}376$, 38.6 million: 123.5 million in all. The model's actual count, 124,439,808, adds 786,432 for 1,024 learned positions and 121,344 for its biases and gains.
```check
same(12*12*768**2, 84934656)
same(50257*768, 38597376)
same(12*12*768**2 + 50257*768, 123532032)
same(1024*768, 786432)
same(124439808 - 123532032 - 786432, 121344)
same(12*(3*768 + 768 + 4*768 + 768 + 4*768) + 2*768, 121344)
```
:::

## Counting compute {#compute}

In the forward pass, each parameter takes part in one multiply-add per token, 2 floating-point operations (FLOPs), so a token costs about $2N$ FLOPs for a model of $N$ parameters. The backward pass needs two products per weight, one for the gradient of its input and one for its own gradient, about $4N$. Training therefore costs about $6N$ FLOPs per token, and
$$
C\approx6ND
$$
for $D$ training tokens: the rule used throughout this series. It leaves out attention's own scores and weighted sums. A position that looks back over $t$ positions spends about $4Ldt$ FLOPs on them in the forward pass, $2td$ per block for the scores and as many for the sum; averaged over a causal sequence of length $T$ that is about $2LTd$ per token, the figure Kaplan and others (2020) use. For GPT-2 small at $T=1{,}024$ the average is 18.9 million, against $2N\approx248$ million, about 8% more; the last position pays twice that, about 15%.

::: example Training GPT-2 small
A model of 124 million parameters trained on 10 billion tokens needs about $6\times124\times10^6\times10^{10}=7.44\times10^{18}$ FLOPs. An A100 GPU peaks at 312 TFLOP/s in bf16, a 16-bit number format ([Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats)), and a training run might sustain 40% of that, $1.248\times10^{14}$ FLOP/s. The run would take about 59,600 seconds, or 16.6 hours on one GPU.
```check
C = 6*124*10**6*10**10
same(C, Rational(744, 100)*10**18)
rate = Rational(4, 10)*312*10**12
same(rate, Rational(1248, 10)*10**12)
rounds(C/rate/100, "596")
rounds(C/rate/3600, "16.6")
rounds(Rational(2*12*1024*768, 10**6), "18.9")
rounds(Rational(2*12*1024*768, 2*124*10**6), "0.076")
rounds(Rational(4*12*1024*768, 2*124*10**6), "0.152")
```
:::

::: compute A decoder by hand
Build a two-block decoder in NumPy with random weights. Compute its logits for a sequence of six tokens in two ways: all positions at once with a causal mask, and one position at a time with explicit loops over the earlier positions. Then change the last token and see which positions notice.
```python
import math

import numpy as np

rng = np.random.default_rng(0)
V, d, T, L = 12, 8, 6, 2                              # vocabulary, width, sequence length, blocks


def matrix(rows, cols):
    return rng.normal(0, 1 / math.sqrt(rows), (rows, cols))


embed, pos = rng.normal(0, 1, (V, d)), rng.normal(0, 1, (T, d))
blocks = [dict(Wq=matrix(d, d), Wk=matrix(d, d), Wv=matrix(d, d), Wo=matrix(d, d),
               W1=matrix(d, 4 * d), W2=matrix(4 * d, d)) for _ in range(L)]


def norm(x):                                          # layer normalisation, without learned gains
    return (x - x.mean(-1, keepdims=True)) / np.sqrt(x.var(-1, keepdims=True) + 1e-5)


def forward(tokens):
    """Every position at once, with a causal mask."""
    n = len(tokens)
    x = embed[tokens] + pos[:n]
    future = np.triu(np.ones((n, n), dtype=bool), 1)  # True where the key comes after the query
    for b in blocks:
        h = norm(x)
        q, k, v = h @ b["Wq"], h @ b["Wk"], h @ b["Wv"]
        scores = np.where(future, -np.inf, q @ k.T / math.sqrt(d))
        weights = np.exp(scores - scores.max(1, keepdims=True))
        weights /= weights.sum(1, keepdims=True)
        x = x + weights @ v @ b["Wo"]                 # attention, added to the residual stream
        x = x + np.maximum(norm(x) @ b["W1"], 0) @ b["W2"]   # the MLP, added too
    return norm(x) @ embed.T                          # logits, with the output layer tied to the embedding


def forward_slow(tokens):
    """The same model, one position at a time, looking only at earlier positions."""
    n = len(tokens)
    x = [embed[tokens[t]] + pos[t] for t in range(n)]
    for b in blocks:
        h = [norm(xt) for xt in x]
        new = []
        for t in range(n):
            q = h[t] @ b["Wq"]
            scores = [q @ (h[j] @ b["Wk"]) / math.sqrt(d) for j in range(t + 1)]
            e = [math.exp(sc - max(scores)) for sc in scores]
            mixed = sum(e[j] / sum(e) * (h[j] @ b["Wv"]) for j in range(t + 1))
            xt = x[t] + mixed @ b["Wo"]
            new.append(xt + np.maximum(norm(xt) @ b["W1"], 0) @ b["W2"])
        x = new
    return np.array([norm(xt) @ embed.T for xt in x])


tokens = rng.integers(0, V, T)
fast, slow = forward(tokens), forward_slow(tokens)
print(f"masked and looped computations agree to 12 decimal places: {np.allclose(fast, slow, rtol=0, atol=1e-12)}")
changed = tokens.copy()
changed[-1] = (changed[-1] + 1) % V
moved = np.abs(forward(changed) - fast).max(1) > 0
print("positions whose logits change when the last token changes:", (np.flatnonzero(moved) + 1).tolist())
probs = np.exp(fast[-1] - fast[-1].max())
probs /= probs.sum()
print("untrained next-token probabilities at the last position:", " ".join(f"{q:.2f}" for q in probs))
params = sum(w.size for b in blocks for w in b.values())
print(f"parameters: blocks {params:,} = {L} x 12 x {d}^2; embedding {embed.size}; positions {pos.size}")
```
```output
masked and looped computations agree to 12 decimal places: True
positions whose logits change when the last token changes: [6]
untrained next-token probabilities at the last position: 0.03 0.01 0.00 0.03 0.03 0.00 0.01 0.18 0.00 0.02 0.69 0.00
parameters: blocks 1,536 = 2 x 12 x 8^2; embedding 96; positions 48
```
:::

The two computations agree, so the mask does exactly what the loops do: position $t$ combines the values of positions 1 to $t$ and nothing else. Changing the last token moves only the last position's logits, the property that lets a whole sequence train in one pass. The untrained model's probabilities are arbitrary; Module 5 trains one. The parameter count matches $12Ld^2$ because this toy has no biases or gains.

## Elsewhere on this site {#elsewhere}

[AI Module 6](../ai/module_06_EN.html#s2) derives scaled dot-product attention, [its section on heads and the residual stream](../ai/module_06_EN.html#s4) explains multi-head attention, and [another](../ai/module_06_EN.html#s9) builds the modern decoder block. [Its section on counting](../ai/module_06_EN.html#s11) counts parameters and FLOPs at real scale. [Maths for AI and LLMs, Module 15](../ai-maths/module_15_EN.html#scale) explains the $\sqrt d$ in the scores, and [Module 20](../ai-maths/module_20_EN.html#flops) the FLOP counts.

## Exercises {#exercises}

:::: exercise One block {#ex-4-1} ★
How many parameters do the attention matrices of one block of width 4,096 hold? How many does the whole block hold by the $12d^2$ rule?
::: solution
$4\times4{,}096^2=67{,}108{,}864$, about 67.1 million, and $12\times4{,}096^2=201{,}326{,}592$, about 201 million, for the whole block.
```check
same(4*4096**2, 67108864)
same(12*4096**2, 201326592)
```
:::
::::

:::: exercise A real run {#ex-4-2} ★★
Llama 2 7B has about 7 billion parameters and was trained on 2 trillion tokens. Estimate its training FLOPs, and the A100 GPU-hours at 40% of 312 TFLOP/s. Meta reported 184,320 GPU-hours. How close is the estimate?
::: solution
$6\times7\times10^9\times2\times10^{12}=8.4\times10^{22}$ FLOPs. At $1.248\times10^{14}$ FLOP/s that is $6.73\times10^8$ GPU-seconds, about 187,000 GPU-hours, within 1.5% of the reported figure. With the exact count, 6.74 billion (AI Module 6), the estimate is about 180,000 GPU-hours, 2.4% below it. The rule of $6ND$ at 40% utilisation is a fair first estimate of a real run.
```check
C = 6*7*10**9*2*10**12
same(C, Rational(84, 10)*10**22)
hours = C/(Rational(4, 10)*312*10**12)/3600
rounds(hours/1000, "187")
rounds(hours/184320 - 1, "0.014")
hours_exact = 6*6738415616*2*10**12/(Rational(4, 10)*312*10**12)/3600
rounds(hours_exact/1000, "180")
rounds(1 - hours_exact/184320, "0.024")
```
:::
::::

:::: exercise Why the mask is enough {#ex-4-3} ★★★
Show that, in a decoder with causal attention, position $t$'s output after any number of blocks depends only on the tokens at positions 1 to $t$.
::: solution
By induction on the blocks. Before the first block, position $t$'s vector depends only on token $t$ and its position. Suppose that after block $\ell$ every position $j$'s vector depends only on tokens 1 to $j$. In block $\ell+1$, normalisation and the MLP act on each position separately, so they keep this property. Attention at position $t$ gives weight $e^{-\infty}=0$ to every later position, so it mixes only the vectors at positions $j\le t$, each of which depends only on tokens 1 to $j$, and so on tokens 1 to $t$. The residual addition keeps the property too. So after every block, and at the output layer, position $t$ depends only on tokens 1 to $t$.
```check
same(exp(-oo), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? In a decoder, which positions can position $t$ attend to?
- [ ] All positions in the sequence
- [x] Positions 1 to $t$, including itself
- [ ] Only position $t-1$
> The causal mask sets the scores of later positions to $-\infty$, so their weights are zero.

? About how many parameters does one block of width $d$ hold, without biases and gains?
- [ ] $4d^2$
- [x] $12d^2$
- [ ] $d^2$
> $4d^2$ in attention and $8d^2$ in an MLP four times wider than the stream.

? Why does training cost about 6 FLOPs per parameter per token?
- [x] About 2 in the forward pass and 4 in the backward pass
- [ ] Each parameter is stored in six bytes
- [ ] Attention compares every pair of tokens six times
> One multiply-add per parameter forward, and two products per weight backward.
```
