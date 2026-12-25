---
title: Common mistakes
lead: Diagnose the errors that most often derail a solution or an experiment.
---

## What a foundation model is {#part1}

- **Compare perplexities across tokenizers.** A model with longer tokens makes fewer, harder predictions. In the example, the model with the worse perplexity per token, 12.1 against 6.96, predicted the text better: 0.9 bits per byte against 0.933. See [Module 1](module_01_EN.html#loss).
- **Evaluate an unsmoothed n-gram model on new text.** One pair unseen in training gives the text probability zero and an infinite loss; 1.78% of the held-out 4-grams in Module 1 were unseen. See [Module 1](module_01_EN.html#ngrams).
- **Celebrate a loss below the entropy.** No model can expect to average below 2.4648 bits per token on the synthetic language, though a finite test set fluctuates around its expectation: the grammar itself scored 2.4640 on Module 1's 2,000 held-out sentences. A loss further below the floor than such noise means the test text was seen in training, or the loss was computed wrongly. See [Module 1](module_01_EN.html#floor).
- **Expect a probe to recover what frozen features lack.** Built from the grammar's exact co-occurrence probabilities, Module 2's word vectors give "cat" and "dog" one vector, so no probe on it can tell them apart, and every model adapted from it inherits the blind spot. See [Module 2](module_02_EN.html#term).
- **Assume a token is a word.** A byte-level tokenizer trained on English cut a 76-character Chinese passage into 229 tokens, and the same story in English into 146. See [Module 3](module_03_EN.html#vocab).
- **Forget the output matrix when sizing a vocabulary.** Going from 32,000 to 128,000 tokens at width 4,096 adds 393 million parameters to the embedding, and 786 million when the output layer is not tied to it. See [Module 3](module_03_EN.html#vocab).

## The model and its objective {#part2}

- **Train without the causal mask.** Each position could then see the token it must predict, so the training loss falls without the model learning to predict anything new. The mask is what lets every position of a sequence train at once. See [Module 4](module_04_EN.html#forward).
- **Count only $12Ld^2$ for a small model.** In GPT-2 small the embedding is 38.6 of 124 million parameters, 31% of the model. See [Module 4](module_04_EN.html#params).
- **Take a low loss as proof that every structure is learned.** The one-block model reached 2.512 bits per token, 0.047 above the floor, yet got the verb's number after a near phrase right only half the time. Measure the structure itself. See [Module 5](module_05_EN.html#training).
- **Sample at a high temperature to get variety.** At temperature 3 the two-block model, grammatical at temperature 1, dropped determiners and put nouns where verbs belong. See [Module 5](module_05_EN.html#sampling).
- **Compare objectives by their loss positions alone.** ELECTRA's discriminator gets a loss at every position, but each is a yes-or-no question, while a causal model chooses among the whole vocabulary. See [Module 6](module_06_EN.html#electra).
- **Leave fill-in-the-middle to fine-tuning.** In pretraining it cost nothing in left-to-right performance at rates up to 90%; added afterwards, it caught up only in the most aggressive of Bavarian and others' 16 fine-tuning settings, 50 billion more tokens at a rate of 90%. See [Module 6](module_06_EN.html#fim).
- **Expect multi-token prediction to help every model.** Predicting four tokens was worse than predicting one for Gloeckle and others' smallest code models and gained nothing on multiple-choice language benchmarks; its gains came only at larger sizes, such as 12% more HumanEval problems solved at 13 billion parameters. See [Module 6](module_06_EN.html#fim).

## Data {#part3}

- **Trust heuristic rules to judge content.** Rules judge form: in Module 7 they kept 296 of 300 pages of word salad. See [Module 7](module_07_EN.html#shift).
- **Assume a quality classifier selects only for quality.** Trained on dialect A, it cut dialect B from a third of the prose to 2.8% when keeping the top 30%. See [Module 7](module_07_EN.html#shift).
- **Compare every pair of documents to find duplicates.** 340 documents already make 57,630 pairs; banding reduced them to 27 candidates and still found 25 of the 26 pairs at 0.5 or above, 19 of them identical copies. See [Module 8](module_08_EN.html#minhash).
- **Trust a benchmark that may be in the training data.** A score of 73.6% was 3.6 points above the 70% on the clean items. Report the clean score beside the full one, and treat a benchmark you did not decontaminate against as contaminated. See [Module 8](module_08_EN.html#contamination).
- **Upsample a small source without counting its epochs.** Taking 10% of 2 trillion tokens from a 5-billion-token encyclopaedia means 40 epochs, far beyond the four or so that cost little. See [Module 9](module_09_EN.html#repetition).
- **Expect mixing to be free.** With half its training in dialect B, the model's loss on dialect A rose from 2.500 to 2.589 bits, because it could not always tell the dialects apart. See [Module 9](module_09_EN.html#mixtures).

## Scale {#part4}

- **Fit a power law to the loss without its floor.** The loss flattens towards the entropy, so on log–log axes it bends; fit $E+A/N^\alpha$, or subtract the floor first. See [Module 10](module_10_EN.html#power).
- **Plan with the constants printed in a paper.** Hoffmann and others' rounded constants put the optimum at Gopher's budget at 93 tokens per parameter, the unrounded ones at 59 and the refit at about 18. See [Module 10](module_10_EN.html#ex-10-3).
- **Compare scaling exponents measured with different parameter counts.** Counted without the embedding, as Kaplan and others counted both size and compute, the same optimal models grow as $C^{0.54}$ instead of $C^{0.51}$, and as $C^{0.70}$ at budgets a thousand times smaller. See [Module 10](module_10_EN.html#beyond).
- **Call an ability emergent from an exact-match score alone.** On a twenty-token answer, per-token accuracy rising from 0.80 to 0.95 makes exact match jump thirty-fold, from 0.0115 to 0.358. See [Module 10](module_10_EN.html#beyond).
- **Reuse a small model's learning rate on a wider one in standard parametrisation.** Tuned at width 32, $2^{-8}$ left the width-512 model at 0.712, worse than the narrow one; in μP it gave the best result, 0.557. See [Module 11](module_11_EN.html#mup).
- **Buy speed with batches far above the noise scale.** Doubling the batch from 2 to 4 million tokens saved 17% of the steps for 67% more tokens. See [Module 11](module_11_EN.html#batch).
- **Expect clipping or a z-loss to fix a bad learning rate.** At 17 times Module 5's rate, clipping removed every spike, but every run still ended worse than Module 5's 2.479 bits. See [Module 12](module_12_EN.html#spikes).
- **Size a run from its weights alone.** Mixed-precision AdamW needs 16 bytes per parameter, 112 GB for 7 billion parameters, before activations. See [Module 12](module_12_EN.html#memory).
- **Credit a new optimiser with a speed-up measured against an untuned AdamW.** Tuning only AdamW's learning rate gave up to a twofold speed-up in Wen and others' runs; against a tuned AdamW no optimiser exceeded 1.4 times, and Muon and SOAP fell to about 1.1 times at 1.2 billion parameters. See [Module 11](module_11_EN.html#optimisers).
- **Rank optimisers before the learning rate has decayed.** Wen and others found that rankings could flip during the final decay; Liu and others' comparison of Moonlight with an AdamW twin was made at 1.2 trillion tokens, before it. See [Module 11](module_11_EN.html#optimisers).
- **Reuse AdamW's learning rate and weight decay with Lion.** Its sign update is larger: Chen and others advise a learning rate 3 to 10 times smaller and a decay 3 to 10 times larger, and Wen and others found Lion's best decay about 0.6, against AdamW's 0.1. See [Module 11](module_11_EN.html#optimisers).

## Using and understanding foundation models {#part5}

- **Score multiple-choice answers by total log-probability alone.** It penalises every extra token: Module 13's two-block model fell from 100% to 94.7% when long right answers lost to short wrong ones. See [Module 13](module_13_EN.html#scoring).
- **Report a benchmark score without its interval.** 70% on 1,000 questions is uncertain by ±2.8 points, and on 100 questions by ±9. See [Module 13](module_13_EN.html#sure).
- **Compare two models on separate question sets.** On the same questions, only their disagreements carry noise: in Module 13's example pairing halved the standard error. See [Module 13](module_13_EN.html#sure).
- **Distil at a temperature without the $\tau^2$ factor.** The soft loss's gradient shrinks as $1/\tau^2$, so without it, changing $\tau$ silently shifts the balance between the soft and hard losses, and with plain gradient descent the learning rate too. See [Module 14](module_14_EN.html#distillation).
- **Continue pretraining on new data alone.** The model forgets; replaying 5% to 25% of the original data let Ibrahim and others match retraining from scratch. See [Module 14](module_14_EN.html#forgetting).
- **Count a mixture of experts' cost by its total parameters.** Mixtral holds 46.7 billion but uses 12.9 billion per token; its memory, though, must hold all 46.7. See [Module 15](module_15_EN.html#moe).
- **Read a probe's accuracy as proof that the model uses a feature.** A probe shows that information is readable; changing the activation shows whether the model relies on it. See [Module 16](module_16_EN.html#lens).
- **Look for features one neuron at a time.** In superposition, features are directions shared across neurons: the toy model stored five features in two dimensions. See [Module 16](module_16_EN.html#superposition).

## Pretraining in depth {#part6}

- **Give a SwiGLU MLP the width of the ReLU MLP it replaces and count it as the same size.** Three matrices $4d$ wide hold $12d^2$ weights, 50% more than a two-matrix MLP's $8d^2$; at equal parameters the width is about $\tfrac83d$, 11,008 at width 4,096 in Llama 2 7B. A wider MLP, such as Llama 3's at 3.5 times the stream, is a choice to spend more parameters. See [Module 17](module_17_EN.html#mlp-attention).
- **Expect grouped-query attention to cut attention's FLOPs.** It shrinks the KV cache and the key and value projections, 8 times in Llama 3 70B (327,680 bytes per token against 2,621,440), but every query head still scores every key. See [Module 17](module_17_EN.html#mlp-attention).
- **Turn only the queries with RoPE, or turn the values.** The score depends on the distance alone only when queries and keys both turn: the pair in the lesson scores 0.493 at positions 5 and 3 and again at 9 and 7. Turning only the query brings back its absolute position, and values carry content, not position. See [Module 17](module_17_EN.html#positions).
- **Add pre-norm and keep the old initialisation.** Module 5's weights were drawn for a model without norms; with pre-norm, each sublayer wrote an output several times larger than the embedding beneath it, and the model trailed after 100 steps, 2.914 bits against 2.807. Starting the matrices that write into the stream smaller removed most of the lag. See [Module 17](module_17_EN.html#rebuilt).
- **Read a smooth loss curve as smooth learning.** An average over many predictions can hide a sudden change: in Module 18's compute block, between steps 200 and 400, the loss on copyable targets fell from 2.89 to 1.18 nats and the loss on all targets by only 0.43. See [Module 18](module_18_EN.html#induction).
- **Test for an induction head with a fixed copy distance.** One layer with learned positions can copy from a fixed offset by position alone; Module 18's sequences vary the distance from 3 to 8 tokens, so that only a two-layer circuit finds the source. See [Module 18](module_18_EN.html#induction).
- **Take a fact the model can recite for one it can answer questions about.** Pretrained on one biography per person, Allen-Zhu and Li's model predicted the facts in the biographies with over 99% accuracy but answered 9.7% of questions about the people left out of fine-tuning; with five varied biographies each, 96.6%. See [Module 18](module_18_EN.html#memory).
- **Forecast which sequences a large model memorises from a small one.** Of the sequences the 70-million-parameter Pythia model memorised, 95.6% were memorised by the 12-billion-parameter model too, but they were only 19.7% of what the large model memorised. See [Module 18](module_18_EN.html#memory).
- **Pad every document to the context length.** With Module 19's simulated documents, padding wasted 54.9% of the compute at 2,048 tokens and 85.5% at 8,192, while best-fit packing wasted 0.002% and 0.003%. See [Module 19](module_19_EN.html#packing).
- **Extend a RoPE model by raising its maximum length alone.** Pairs whose wavelength exceeds the training length meet angles they never saw, 18 of 64 for a head of width 128 at base 10,000 trained on 4,096 tokens, and LLaMA 7B's perplexity passed 1,000 beyond its 2,048 tokens. Interpolate or raise the base, then train at the new length. See [Module 19](module_19_EN.html#extend).
- **Upsample long documents without regard to their source.** It shifts the mixture towards the sources that hold them: in Module 19's example, books grew from 10% to 35.9% of the tokens, where upsampling long documents within each source kept them at 10%. See [Module 19](module_19_EN.html#long-eval).
- **Take a perfect needle test as proof of long-context ability.** Yi-34B found the vanilla needle almost every time up to 128K tokens, yet its RULER effective length was 32K of the 200K it claimed. See [Module 19](module_19_EN.html#long-eval).
- **Judge an anneal only on text like its own data.** In Module 20's toy, annealing on clean text gave the best model of clean text, 2.476 bits against 2.562 for a plain decay, and the worst of web text, 3.460 against 2.915; half web text in the anneal kept half the gain and cost 0.010 bits on web text. See [Module 20](module_20_EN.html#stages).
- **Save only the weights.** A restart then begins Adam's moments from zero and loses its place in the data; the state to save is 12 bytes per parameter, 4.86 TB for Llama 3 405B. See [Module 20](module_20_EN.html#operations).
- **Checkpoint by habit rather than by the failure rate.** At Llama 3's one interruption every 3.1 hours and a one-minute save, Young's rule gives 19.3 minutes and costs 10.4% of the run; saving every hour costs 17.8%. See [Module 20](module_20_EN.html#operations).
- **Treat a small-scale ranking of data as settled.** Rankings by 150-million-parameter models matched those of 1-billion-parameter models for about 80% of pairs of corpora, and seeds alone gave some 1-billion-parameter models' accuracy a standard deviation of up to 2 points; score small models by the likelihood of the right answer, and check close calls at a larger scale. See [Module 20](module_20_EN.html#ablations).
