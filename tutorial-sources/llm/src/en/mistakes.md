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
