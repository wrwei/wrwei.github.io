---
title: Glossary
lead: Look up the terms used in the lessons.
---

## What a foundation model is {#part1}

| Term | Meaning |
|---|---|
| Language model | A probability distribution over the next token, given the tokens before it. |
| Token | The unit a model reads and predicts: a word, a piece of a word, or a byte. |
| Cross-entropy | The average of $-\log p$ over the tokens of a held-out text. |
| Perplexity | $2^{\mathcal L}$: the number of equally likely choices that would be as surprising. |
| Bits per byte | The total bits of a text divided by its bytes; comparable across tokenizers. |
| n-gram model | A model that predicts from the previous $n-1$ tokens using counts. |
| Smoothing | Moving probability to events unseen in training, so that none gets zero. |
| Add-$k$ smoothing | Adding $k$ to every count; add-one, or Laplace, smoothing when $k=1$. |
| Entropy per token | A source's entropy per token, $H(\text{sentence})/\mathbb E[\text{length}]$ for independent sentences: the floor on any model's expected loss. |
| KL divergence | The extra loss from predicting with $q$ when the data follow $p$. |
| Transfer | Using what was learned on one task or data set to help with another. |
| Representation | A vector, or a whole network, that turns text into numbers a task can use. |
| Distributional hypothesis | Words used in similar contexts have similar meanings. |
| Word vector | A short vector for a word, learned from the contexts it appears in; also called an embedding. |
| Contextual representation | A vector for each occurrence of a word, computed from its sentence. |
| Fine-tuning | Updating a pretrained model's weights on a task. |
| Linear probe | A small linear classifier trained on a frozen model's features. |
| Prompting | Writing a task, with instructions and perhaps examples, into a model's input instead of changing its weights. |
| In-context learning | Doing a task from instructions and examples in the input, with no change to the weights. |
| Foundation model | A model trained on broad data, generally with self-supervision at scale, that can be adapted to many tasks. |
| Self-supervision | Training whose labels come from the data itself, such as the next token. |
| Emergence | Abilities that arise from training rather than design, some of them only at scale. |
| Homogenisation | Many applications built on a few models, so that they share those models' strengths and flaws. |
| Tokenizer | The function that cuts text into tokens from a fixed vocabulary. |
| Byte-pair encoding (BPE) | A tokenizer trained by repeatedly merging the most frequent pair of adjacent symbols. |
| Merge | One learned rule that joins two adjacent symbols into a new token. |
| Byte-level BPE | BPE whose base symbols are the 256 byte values, so that any text can be encoded. |
| Unigram tokenizer | A tokenizer that picks the most probable segmentation under token probabilities, trained by pruning a large vocabulary. |
| Viterbi algorithm | The dynamic programme that finds the most probable segmentation. |
| Tied embeddings | One matrix used both to embed input tokens and to score output tokens. |
| Fertility | The number of tokens a tokenizer uses per word of a language. |

## The model and its objective {#part2}

| Term | Meaning |
|---|---|
| Decoder-only transformer | A stack of blocks with causal attention that predicts the next token at every position. |
| Embedding | The matrix that turns each token into a vector; also the vector itself. |
| Block | Attention followed by an MLP, each adding its output to the residual stream. |
| Residual stream | The running vector at each position that every block reads and adds to. |
| Causal mask | Scores of $-\infty$ for later positions, so that each position attends only to itself and earlier ones. |
| MLP | The two-layer network in each block, applied to each position on its own. |
| Logits | The scores a model gives every token of the vocabulary; their softmax is its distribution. |
| Output layer | The matrix that turns each position's final vector into logits over the vocabulary. |
| FLOP | One floating-point operation, such as an addition or a multiplication; a multiply-add counts as two. |
| Context | The tokens a model reads before predicting; its length $T$ is the most it reads at once. |
| Targets | The tokens a model must predict: its inputs shifted by one. |
| AdamW | Adam with weight decay applied directly to the weights, separately from the moving averages. |
| Temperature | A divisor of the logits before the softmax: low values sharpen the distribution, high values flatten it. |
| Greedy decoding | Always choosing the token with the largest logit. |
| Causal language modelling | Predicting each token from the tokens before it. |
| Masked language modelling | Predicting randomly selected tokens from context on both sides. |
| Encoder | A transformer whose attention looks both ways, giving a vector for each token. |
| Encoder–decoder | An encoder that reads the input and a decoder that writes the output while attending to the encoder. |
| Span corruption | Dropping spans of tokens, each replaced by a sentinel, and training the model to write the spans out. |
| Sentinel | A special token that marks where a span was dropped. |
| Prefix LM | A model that attends both ways over a prefix and only backwards after it, with the loss on the part after the prefix. |
| Denoiser | In UL2, one corruption task in a mixture of them. |
| Replaced-token detection | Labelling every token as original or replaced by a small generator, as ELECTRA does. |
| Fill-in-the-middle (FIM) | Training a decoder to write a missing middle by moving it after the suffix, behind sentinel tokens, and training left to right as usual. |
| FIM rate | The share of training documents rearranged for fill-in-the-middle. |
| PSM and SPM | The prefix–suffix–middle and suffix–prefix–middle orders of a fill-in-the-middle example. |
| FIM-for-free | Bavarian and others' finding that fill-in-the-middle at rates up to 90% leaves left-to-right performance unchanged. |
| Multi-token prediction | Training extra output heads, or modules, to predict tokens beyond the next one at every position. |
| Self-speculative decoding | Speculative decoding in which a model's own extra heads draft the tokens that its next-token head then checks. |

## Data {#part3}

| Term | Meaning |
|---|---|
| Common Crawl | A public crawl of the web, released as snapshots of billions of pages. |
| Extraction | Finding the main text of a web page in its HTML. |
| Language identification | Scoring a document per language, usually with a classifier over character n-grams. |
| Heuristic filter | A rule on cheap statistics of a document, such as its length or its share of symbols. |
| Reference text | A sample of the text a classifier filter should keep more of: its positives. |
| Quality classifier | A model that scores documents by how much they resemble reference text, or by a larger model's ratings of quality. |
| Precision | The share of removed documents that should have been removed. |
| Recall | The share of documents that should have been removed that were. |
| Exact duplicate | A document identical to another after normalisation. |
| Near duplicate | A document that shares most of its text with another. |
| Shingle | A run of $n$ consecutive words in a document. |
| Jaccard similarity | The size of the intersection of two sets over the size of their union. |
| MinHash | Estimating Jaccard similarity from how often minimum hash values agree. |
| Signature | The $k$ minimum hash values of a document. |
| Locality-sensitive hashing (LSH) | Putting signatures into buckets band by band, so that mostly similar documents are compared. |
| Band | A group of $r$ signature values; two documents become candidates if all $r$ agree in at least one band. |
| Threshold (LSH) | About $(1/b)^{1/r}$: the similarity near which the S-curve rises; pairs well above it nearly always become candidates, pairs well below rarely do. |
| Candidate pair | Two documents that share a bucket in some band, and are then compared. |
| Contamination | Test items present in the training data. |
| Decontamination | Removing training text that shares long n-grams with an evaluation set. |
| Canary string | A unique random string placed in a benchmark's files so that pipelines can filter them out and training on them can be detected. |
| Mixture weights | The share of training tokens that each source supplies. |
| Upsampling | Training on a source more often than its size alone would give. |
| Temperature sampling | Sampling sources with probabilities proportional to $q_i^{1/\tau}$, for a temperature $\tau$. |
| Epoch | One full pass over a source. |
| Synthetic data | Training text generated by a model. |
| Proxy model | A small model trained to make a decision, such as mixture weights, that is then used for a large one. |
| Model collapse | The loss of a distribution's tails when each generation of models trains on the output of the previous one in place of real data. |
| Word salad | Real words in random order: text with the form of prose but no content. |
| Datasheet | A record of why a data set was made, what it contains, how it was collected and processed, and how it may be used. |
| Data card | A structured summary of a data set, in the spirit of a datasheet. |
| Manifest | A list of every component of a corpus with its source, date, licence, filters and token count. |

## Scale {#part4}

| Term | Meaning |
|---|---|
| Power law | A relation $y=cx^{-\alpha}$, a straight line on log–log axes. |
| Scaling law | A fitted formula for the loss in terms of model size, data and compute. |
| Irreducible loss | The floor $E$ of a scaling law, standing for the loss of an ideal model, the entropy of the text; a fitted $E$ only estimates it. |
| IsoFLOP profile | The final losses of models of different sizes trained with the same compute. |
| Compute-optimal | The model size and token count that give the lowest loss for a compute budget. |
| Tokens per parameter | Training tokens divided by parameters; about 20 at Chinchilla's budgets. |
| Over-training | Training a model on more tokens than is compute-optimal, so that it is cheaper to use. |
| Emergent ability | An ability absent in smaller models and present in larger ones, not predicted by extrapolation. |
| Warmup | Raising the learning rate from near zero over the first steps of a run. |
| Cosine decay | Lowering the learning rate along half a cosine from its peak to a floor. |
| Warmup–stable–decay | A schedule that holds the peak learning rate for most of a run and decays only at the end. |
| Gradient noise scale | The batch size at which a batch gradient's noise is as large as the gradient itself. |
| Critical batch size | The batch at which a run needs twice the fewest steps and twice the fewest tokens; well beyond it, larger batches barely reduce the steps. |
| Standard parametrisation | Weights initialised with variance $1/\text{fan-in}$ and one learning rate for all layers. |
| μP | The maximal update parametrisation: layers rescaled with width so that the best learning rate stays fixed. |
| μTransfer | Tuning hyperparameters on a small model in μP and using them unchanged on a large one. |
| Loss spike | A sudden jump in the training loss, which may recover or diverge. |
| Gradient clipping | Rescaling the gradient when its norm exceeds a threshold. |
| z-loss | A penalty on $(\log Z)^2$ that holds the logarithm of the softmax normaliser $Z$ near zero. |
| QK-norm | Normalising queries and keys before their dot product, which bounds attention scores. |
| bf16 | A 16-bit float with fp32's 8 exponent bits and 7 fraction bits. |
| Mixed precision | Computing in 16 bits while keeping a 32-bit master copy of the weights and the optimiser state. |
| Activation checkpointing | Keeping only some activations and recomputing the rest in the backward pass. |
| ZeRO | Sharding optimiser state, gradients and weights across data-parallel GPUs. |
| Model FLOPs utilisation | The share of a GPU's peak FLOP rate that the model's own computation achieves. |
| Data, tensor, pipeline and context parallelism | Splitting the batch, each matrix multiplication, the layers, or a long sequence across GPUs. |
| Adafactor | An optimiser that stores a weight matrix's second moment as row and column sums, $n+m$ numbers instead of $nm$. |
| Lion | An optimiser, found by program search, that steps by the sign of an interpolated momentum and keeps one state per parameter. |
| Shampoo | An optimiser that preconditions each weight matrix's gradient from the left and the right with inverse roots of accumulated $GG^\top$ and $G^\top G$. |
| SOAP | AdamW run in the eigenbasis of Shampoo's two matrices, with the basis recomputed every few steps. |
| Orthogonalisation | Replacing a matrix $U\Sigma V^\top$ by $UV^\top$: the same singular vectors, with every singular value set to 1. |
| Newton–Schulz iteration | A polynomial matrix iteration that pushes a matrix's singular values towards 1 using only matrix products. |
| Muon | An optimiser for hidden weight matrices that orthogonalises the momentum with a few Newton–Schulz steps. |
| MuonClip | Muon with QK-Clip, which rescales an attention head's query and key weights when its largest logit exceeds a threshold; used to train Kimi K2. |
| Matrix-based optimiser | An optimiser that multiplies the gradient by matrices, as Shampoo, SOAP and Muon do, instead of scaling each entry separately. |

## Using and understanding foundation models {#part5}

| Term | Meaning |
|---|---|
| Benchmark | A set of questions with known answers, used to compare models. |
| Few-shot prompt | A prompt that shows some solved examples before the question; a zero-shot prompt shows none. |
| Length normalisation | Dividing an answer's log-likelihood by its number of tokens or characters. |
| Standard error | The standard deviation of an estimate, such as an accuracy, across samples of questions. |
| Paired comparison | Comparing two models on the same questions, so that only their disagreements carry noise. |
| Wilson interval | A confidence interval for a proportion: every value whose own normal interval contains the observed proportion. It stays sensible near 0 and 1. |
| Full fine-tuning | Updating every weight of a pretrained model on a task. |
| LoRA | Learning a weight update as the product of two thin matrices, with the pretrained weights frozen. |
| QLoRA | LoRA on a model whose frozen weights are stored in 4 bits. |
| Distillation | Training a student model to match a teacher's softened distribution. |
| Soft targets | A teacher's probabilities at a temperature, used as a student's targets. |
| Forgetting | The loss of earlier abilities when a model trains on new data. |
| Replay | Mixing a share of the original data into continued training, to limit forgetting. |
| Vision transformer | A transformer that reads an image as a sequence of patches. |
| CLIP | Image and text encoders trained together to match images with their captions. |
| Vision–language model | A language model that reads an image encoder's outputs, through a connector, as tokens. |
| Mixture of experts | A layer of several MLPs, the experts, of which a router chooses a few for each token. |
| Active parameters | The parameters used for one token; in a mixture of experts, fewer than the total. |
| Load-balancing loss | An auxiliary loss that pushes a router to spread tokens evenly over its experts. |
| State-space model | A sequence model built on a linear recurrence, computable as a convolution when its matrices do not depend on the input. |
| Logit lens | Applying the output layer to the residual stream after an intermediate block. |
| Probe | A small classifier trained to read a property from a model's activations. |
| Activation patching | Copying an activation from one run into another to test whether it carries some information. |
| Superposition | Storing more features than dimensions, as non-orthogonal directions, which works when features are sparse. |
| Sparse autoencoder | A model that rewrites activations as many mostly-zero numbers, each a candidate feature. |
| Memorisation | A model's ability to reproduce passages of its training data word for word. |
| Model card | A document released with a model stating its uses, training, evaluations, limits and ethical considerations. |

## Pretraining in depth {#part6}

| Term | Meaning |
|---|---|
| Post-norm | Normalising the stream after each residual addition, $x\leftarrow\mathrm{Norm}(x+F(x))$, as the original transformer did; without a warmup it trains badly or diverges. |
| Pre-norm | Normalising each sublayer's input, $x\leftarrow x+F(\mathrm{Norm}(x))$, which leaves the stream's own path free of normalisation. |
| Final norm | The normalisation between a pre-norm model's last block and its output layer, which undoes the stream's growth with depth. |
| RMSNorm | Normalisation that divides a vector by its root mean square and multiplies it by a learned gain, without subtracting the mean. |
| Logit soft-capping | Replacing a logit $z$ by $c\tanh(z/c)$, which keeps it between $-c$ and $c$; Gemma 2 caps attention scores at 50 and output logits at 30. |
| Sinusoidal positions | Fixed vectors of sines and cosines at geometrically spaced frequencies, added to the embeddings by the original transformer. |
| Rotary position embedding (RoPE) | Turning each pair of query and key dimensions through an angle proportional to the position, so that a score depends on two positions only through their distance. |
| RoPE base | The constant $b$ in RoPE's frequencies $b^{-2i/d_h}$; a larger base slows the slowest pairs. |
| ALiBi | Positions entered as a penalty on attention scores proportional to the distance, with a fixed slope for each head. |
| Gated MLP | An MLP that multiplies two projections of its input entry by entry, one of them after a nonlinearity. |
| SwiGLU | A gated MLP whose gate is $\mathrm{SiLU}(z)=z\,\sigma(z)$, about $\tfrac83d$ wide to match a ReLU MLP four times wider. |
| KV cache | The keys and values of earlier tokens, kept in every layer so that generating a token need not recompute them. |
| Multi-query attention | Attention in which all query heads share one key head and one value head. |
| Grouped-query attention | Attention in which each group of query heads shares one key and value head, between multi-head and multi-query attention. |
| In-context learning score | The mean loss on the 500th token of a context minus that on the 50th, a measure of how much a model gains from its context (Olsson and others, 2022). |
| Induction head | An attention head that, at a token A, attends to the token that followed an earlier A and copies it, completing [A][B] … [A] with [B]. |
| Previous-token head | An attention head that attends to the position just before its own and copies that token into the residual stream. |
| K-composition | A later attention head's keys reading what an earlier head wrote into the residual stream, as an induction head reads a previous-token head. |
| Phase change | The narrow window early in training in which induction heads form, the in-context learning score falls to about $-0.4$ nats and the loss curve shows a bump (Olsson and others, 2022). |
| Smeared keys | Keys mixed with the previous position's key by a learned weight, which lets a single attention layer express an induction head. |
| Copyable target | In a sequence with a repeated stretch, a token that copying what followed the earlier occurrence of the current token predicts. |
| Extractable | Of a string in the training data: reproduced by greedy decoding when the model is prompted with the tokens that precede it there. |
| Relevant documents | For a factual question, the pretraining documents in which its main entity and its answer appear together (Kandpal and others, 2023). |
| Knowledge extraction | Using a stored fact to answer a question worded differently from the text the fact was learned from. |
| Knowledge augmentation | Rewriting the pretraining text about an entity in varied wordings and orders, which lets questions retrieve its facts (Allen-Zhu and Li, 2023). |
| Padding | Filling the rest of a row with tokens left out of the loss; the model still computes on them. |
| Packing | Putting several documents in one training row. |
| Concatenation | Packing by joining documents, each followed by an end-of-text token, into one stream cut into rows of $T$. |
| End-of-text token | A sentinel, such as `<\|endoftext\|>`, after every document to mark where it ends. |
| Truncation | Cutting a document across two rows, so that its second piece trains without the first as context. |
| Best-fit packing | Cutting only documents longer than $T$, then placing the pieces, longest first, in the open row with the least room that holds each (Ding and others, 2024). |
| Document mask | A block-diagonal causal mask: each token attends only to the earlier tokens of its own document. |
| Attention across documents | Attention between unrelated documents in a packed row, which the causal mask alone allows. |
| Wavelength | For RoPE pair $i$, $2\pi/\theta_i$: the number of tokens over which the pair completes one turn. |
| Position interpolation | Dividing every position by $\kappa=T'/T$, so that a RoPE model run on $T'$ tokens stays within the offsets it was trained on (Chen and others, 2023). |
| YaRN | Extending a RoPE model by interpolating the pairs that turn less than once within the training length, leaving those that turn more than 32 times, blending the rest, and adding an attention temperature (Peng and others, 2023). |
| Per-source length upsampling | Upsampling long documents within each source while keeping each source's share of the mixture (Fu and others, 2024). |
| Needle in a haystack | A test that hides a fact at a chosen depth in long filler text and asks for it at the end (Kamradt, 2023). |
| Effective context length | In RULER, the longest length at which a model's average score beats Llama 2 7B's at 4K, 85.6% (Hsieh and others, 2024). |
| Main phase | The longest stage of a run, on the broad mixture at a high learning rate that is held or decays slowly. |
| Annealing | The last phase of a run, in which the learning rate falls to zero or near it, often while high-quality and target-domain data are upsampled. |
| Mid-training | OLMo 2's name for a short stage after the main phase, on a focused mixture while the learning rate decays to zero. |
| Long-context stage | A late stage of pretraining on longer sequences, which extends the context window. |
| Checkpoint averaging | Averaging the weights of several checkpoints of one run; it removes much of the noise that a decay of the learning rate removes. |
| Souping | Averaging the weights of several runs that start from the same checkpoint, such as mid-training runs with different data orders. |
| Decision accuracy | The share of pairs of corpora that small experiments put in the same order as the large target models (Magnusson and others, 2025). |
| Microannealing | OLMo 2's annealing test: judging a data source by annealing a trained model on a short mixture of it and web text, half and half. |
| Silent data corruption | Hardware computing wrong values without raising an error. |
| Effective training time | The share of elapsed time spent on useful training, after saves, lost work and restarts. |
| Mean time between failures | The average running time between interruptions of a job; it falls in inverse proportion to the number of GPUs. |
| Young's interval | The checkpoint interval $\sqrt{2\delta M}$ that balances the cost of saving against the work lost to failures. |
| Spike score | OLMo 2's measure of spikes: the percentage of values in a series more than seven standard deviations from the rolling average of the previous 1,000. |
| Rollback | Restarting from a checkpoint before a problem, such as a loss spike, often skipping the batches around it. |
