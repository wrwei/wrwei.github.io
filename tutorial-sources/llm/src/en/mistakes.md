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
