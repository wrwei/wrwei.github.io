---
title: Common mistakes
lead: Diagnose the errors that most often derail a solution or an experiment.
---

## What a foundation model is {#part1}

- **Compare perplexities across tokenizers.** A model with longer tokens makes fewer, harder predictions. In the example, the model with the worse perplexity per token, 12.1 against 6.96, predicted the text better: 0.9 bits per byte against 0.933. See [Module 1](module_01_EN.html#loss).
- **Evaluate an unsmoothed n-gram model on new text.** One pair unseen in training gives the text probability zero and an infinite loss; 1.78% of the held-out 4-grams in Module 1 were unseen. See [Module 1](module_01_EN.html#ngrams).
- **Celebrate a loss below the entropy.** No model can average below 2.4648 bits per token on the synthetic language. A lower number means the test text was seen in training, or the loss was computed wrongly. See [Module 1](module_01_EN.html#floor).
- **Expect a probe to recover what frozen features lack.** "cat" and "dog" share one vector in Module 2, so no probe on that vector can tell them apart, and every model adapted from it inherits the blind spot. See [Module 2](module_02_EN.html#term).
- **Assume a token is a word.** A byte-level tokenizer trained on English cut a 76-character Chinese passage into 229 tokens, and the same story in English into 146. See [Module 3](module_03_EN.html#vocab).
- **Forget the output matrix when sizing a vocabulary.** Going from 32,000 to 128,000 tokens at width 4,096 adds 393 million parameters to the embedding, and 786 million when the output layer is not tied to it. See [Module 3](module_03_EN.html#vocab).

## The model and its objective {#part2}

- **Train without the causal mask.** Each position could then see the token it must predict, so the training loss falls without the model learning to predict anything new. The mask is what lets every position of a sequence train at once. See [Module 4](module_04_EN.html#forward).
- **Count only $12Ld^2$ for a small model.** In GPT-2 small the embedding is 38.6 of 124 million parameters, 31% of the model. See [Module 4](module_04_EN.html#params).
- **Take a low loss as proof that every structure is learned.** The one-block model reached 2.512 bits per token, 0.047 above the floor, yet got the verb's number after a near phrase right only half the time. Measure the structure itself. See [Module 5](module_05_EN.html#targets).
- **Sample at a high temperature to get variety.** At temperature 3 the two-block model, grammatical at temperature 1, dropped determiners and put nouns where verbs belong. See [Module 5](module_05_EN.html#sampling).
- **Compare objectives by their loss positions alone.** ELECTRA's discriminator gets a loss at every position, but each is a yes-or-no question, while a causal model chooses among the whole vocabulary. See [Module 6](module_06_EN.html#electra).
