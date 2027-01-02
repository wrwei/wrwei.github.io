# A path through artificial intelligence

[Artificial Intelligence](../index.md) · [中文版](zh/index.md){ hreflang=zh-CN } · [Find a lesson](#lessons)

**Try this first.** A library receives 1,000 book requests. Twenty concern titles missing from the catalogue. A program replies “listed” to every request. Its dashboard reports 98% accuracy. Would you let it handle the missing-title queue?

<details class="rw-path-check" markdown="1">
<summary>Identify the errors that matter</summary>

It misses all twenty cases the queue exists to catch. The proportion of genuinely missing titles it flags, called recall for this class, is zero. It flags nothing, so the fraction of flags that are correct has a zero denominator. Before choosing a model, specify what happens when the system wrongly sends a request to staff and when it wrongly tells a reader that a book is listed.

</details>

If you are new to Python, start with [Computer Science Fundamentals](../../cs/index.html). For practice reading data files and testing a program, try [Practical Python](../../practical-python/index.html). Review [Probability and Mathematical Statistics](../../probability-statistics/index.html) for conditional fractions and [Maths for AI and LLMs](../../ai-maths/index.html) for the calculations behind model fitting. Each route below begins with a question you can check by hand.

## 1. Can we trust a prediction? {#learn}

A second program flags 30 requests, including 15 of the 20 requests for missing titles. A needless referral costs one minute and a missed title costs five. Which system costs less on this batch?

<details class="rw-path-check" markdown="1">
<summary>Reconstruct the counts</summary>

There are 15 false alarms and five misses, for a total of 40 minutes. The original costs 100 minutes. Both have 98% accuracy. Each makes twenty errors, but the errors move between groups. To check whether the saving carries over, freeze the rule and repeat on a later batch that played no part in tuning it.

</details>

In [AI: From Machine Learning to Large Language Models](../../ai/index.html), start with [model fitting](../../ai/module_01_EN.html) and [backpropagation](../../ai/module_02_EN.html). Compare the assumptions behind [convolutions](../../ai/module_03_EN.html) and [sequence models](../../ai/module_04_EN.html) before studying [attention](../../ai/module_06_EN.html). Try the [leakage lab](../../ai/module_01_EN.html#lab4). Can you trust the score if the test set influenced feature selection?

For a small dataset, fit [a predictor of print time](../../tabular-learning/index.html) in Supervised Learning for Tabular Data. If there are no labels, try [Unsupervised Learning](../../unsupervised-learning/index.html) and check what changes when you rescale one measurement. Follow the library decision all the way to a [branch audit](../../model-evaluation/module_07_EN.html) in [Evaluating Machine Learning Models](../../model-evaluation/index.html).

## 2. What can we infer from a search result? {#reason}

Two prints share the title *Dawn*. Only one appears in the first three search results. A guide accepts every print that has both a northern studio credit and a photograph. We know the returned print has a northern credit. Does it qualify? What can we conclude about the missing print?

<details class="rw-path-check" markdown="1">
<summary>Try two possible catalogues</summary>

In one catalogue the returned print has a photograph and qualifies. In another it has no photograph and is ineligible. Both fit the evidence and the rule. The missing print could satisfy both conditions and still rank fourth. Check the two print IDs separately, then look for evidence of a photograph. The rule supplies a sufficient condition, so even a confirmed lack of a photograph would leave other ways of qualifying open.

</details>

Build the [museum catalogue](../../knowledge-representation/index.html) in Knowledge Representation and Reasoning and [test the rule](../../knowledge-representation/module_02_EN.html#entailment). Use [Constraint Satisfaction](../../constraint-solving/index.html) when several choices must work together, as in a [shared studio timetable](../../constraint-solving/module_05_EN.html#experiment). With uncertain observations and an explicit probability model, try the [wet courtyard](../../probabilistic-reasoning/module_03_EN.html#lab) in [Probabilistic Reasoning](../../probabilistic-reasoning/index.html).

For the missing record, follow a sound archive through [Information Retrieval](../../information-retrieval/index.html). Compare [two candidate lists](../../information-retrieval/module_05_EN.html#fusion) before building an agent that [uses retrieved evidence](../../agent/module_08_EN.html).

## 3. Which action should an agent take? {#act}

A reader can take an immediate reward of three and stop, or spend one step gathering information for zero reward and then receive four for certain. How does the choice change if next-step rewards are multiplied by 0.9 or by 0.5?

<details class="rw-path-check" markdown="1">
<summary>Compare returns from the same starting time</summary>

The delayed return is 3.6 or 2 respectively. Waiting wins in the first case and stopping in the second. At 0.75 the actions tie. A real information request can fail or change what is known. Specify what the agent will observe before asking it to choose the next action.

</details>

If actions and their effects are given, start with [Search and Planning](../../ai-search/index.html) and try to construct a valid sequence before optimising it. In [Reinforcement Learning](../../rl/index.html), use [value functions](../../rl/module_02_EN.html) to [compare two trained policies under action noise](../../rl/module_06_EN.html#frozen). Then try [planning with a model](../../rl/module_11_EN.html). In [AI Agents](../../agent/index.html), trace a [tool call](../../agent/module_06_EN.html) through to its result, then design an [evaluation](../../agent/module_14_EN.html) that can detect a plausible but incorrect answer.

An agent with wheels has to estimate where it is before it can act. In [Robotics](../../robotics/index.html), the right wheel of a small cart is 1% larger than the left one. Guess how far to the side it ends up after 20 m, then [compare your guess](../../robotics/module_02_EN.html#drift). Later you will [find it again](../../robotics/module_05_EN.html#particles) with five hundred guesses.

## 4. When do two tiles become one? {#applications}

A camera sees two bright pixels touching at a corner on an otherwise dark mat. A maker says “red red” and the speech recogniser produces the path `R_R`, where the underscore stands for a blank. How many regions will the camera software find? How many words should the decoder write?

<details class="rw-path-check" markdown="1">
<summary>Follow each rule in order</summary>

Keep even single-pixel regions. If a step can cross only a shared edge, there are two regions. Allow diagonal steps and there is one. Neither count proves how many physical pieces are on the mat. The speech decoder first merges runs of the same symbol and then removes blanks. The blank keeps the two copies of R separate, so the result is two words. Removing blanks first would lose a word.

</details>

Start with [Computer Vision](../../computer-vision/index.html). Switch the neighbourhood in the [mask experiment](../../computer-vision/module_04_EN.html#experiment) and check the [object count](../../computer-vision/module_07_EN.html#handover). In [Speech Recognition](../../speech-recognition/index.html), try a [different probability of blank](../../speech-recognition/module_05_EN.html#mass) and measure [word errors](../../speech-recognition/module_07_EN.html#edits).

For written text, use [Natural Language Processing](../../natural-language-processing/index.html) to trace a place name through [segmentation](../../natural-language-processing/module_02_EN.html#boundaries) and [sequence tagging](../../natural-language-processing/module_05_EN.html#trace). If the input is a history of choices, try [Recommender Systems](../../recommender-systems/index.html). Decide how a [new sketch card](../../recommender-systems/module_04_EN.html#experiment) could reach a reader before anyone has saved it.

## 5. What did the language model learn? {#train}

The test set contains 100 book descriptions. Twelve are also in the training data. The model answers a question correctly for each of the twelve and for 66 other descriptions. Which score would you report?

<details class="rw-path-check" markdown="1">
<summary>Separate overlap from generalisation</summary>

Report 78 out of 100 overall and 66 out of 88, or 75%, after removing the known overlap. The three percentage point gap describes these subsets. It cannot establish how many answers were memorised. Check for paraphrases, keep descriptions of the same book together and rebuild the split before the next experiment.

</details>

Use [Foundation Models and Pre-training](../../llm/index.html) to study [contamination](../../llm/module_08_EN.html) and [base-model evaluation](../../llm/module_13_EN.html). In the [RoPE experiment](../../llm/module_19_EN.html#rope-window), compare the angular spans of pairs 34 and 35. In the [checkpoint experiment](../../llm/module_20_EN.html#checkpoint-lab), change only the restart time and explain why the best interval stays fixed.

In [Pretraining in Practice](../../pretrain/index.html), [check the PyTorch port](../../pretrain/module_01_EN.html#tensors) and [restore the data loader](../../pretrain/module_02_EN.html#loader). Follow the [local launch instructions](../../pretrain/module_07_EN.html#mac-launch), then [interrupt a run](../../pretrain/module_08_EN.html#alive). Which step repeats after a failure at step 17 if the last checkpoint finished step 10? Check the recovered weights before tackling the [124M model project](../../pretrain/module_12_EN.html).

## 6. Will a faster kernel help? {#systems}

A training step takes 100 ms. One operation takes 40 ms, and the rest runs in sequence. A new kernel halves the operation’s time. What speed-up should you expect for the full step?

<details class="rw-path-check" markdown="1">
<summary>Put the unchanged work back in</summary>

The new time is 60 plus 20, or 80 ms. The step now runs 1.25 times as fast, assuming no other changes or new overhead. With overlap, part of the original operation may have been hidden behind other work. Check the timeline, verify numerical agreement and measure the complete step again.

</details>

Begin with [Systems for AI](../../ai-systems/index.html), especially [performance measurement](../../ai-systems/module_06_EN.html). In the [training layout experiment](../../ai-systems/module_08_EN.html#layouts), keep compute speed fixed and see which candidates fit a 40 GB budget. Continue to [GPU Kernels with Triton](../../triton/index.html) for a [first kernel](../../triton/module_01_EN.html), a [softmax experiment](../../triton/module_02_EN.html#online-lab) and a [full training comparison](../../triton/module_12_EN.html). Separate experiments you can reason through on paper from timing claims that require the target device.

## Find a lesson {#lessons}

Open a course below to jump to any module. The course home pages explain prerequisites and available labs.

<!-- course links -->

<details class="rw-path-check" markdown="1">
<summary>AI: From Machine Learning to Large Language Models</summary>

1. [Machine learning foundations](../../ai/module_01_EN.html)
2. [Neural networks and backpropagation](../../ai/module_02_EN.html)
3. [Convolutional networks](../../ai/module_03_EN.html)
4. [Recurrent networks and sequences](../../ai/module_04_EN.html)
5. [Other networks worth knowing](../../ai/module_05_EN.html)
6. [The transformer](../../ai/module_06_EN.html)
7. [Large language models](../../ai/module_07_EN.html)
8. [LLM pretraining](../../ai/module_08_EN.html)
9. [LLM post-training](../../ai/module_09_EN.html)
10. [Inference and serving](../../ai/module_10_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Supervised Learning for Tabular Data</summary>

1. [Minutes or a long-job flag?](../../tabular-learning/module_01_EN.html)
2. [Which old job resembles a new one?](../../tabular-learning/module_02_EN.html)
3. [Find a useful first split](../../tabular-learning/module_03_EN.html)
4. [When should the tree stop growing?](../../tabular-learning/module_04_EN.html)
5. [How much does one missing job matter?](../../tabular-learning/module_05_EN.html)
6. [Can tomorrow's file change today's neighbour?](../../tabular-learning/module_06_EN.html)
7. [Project — release a print-time estimator](../../tabular-learning/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Unsupervised Learning</summary>

1. [What counts as a similar ride?](../../unsupervised-learning/module_01_EN.html)
2. [Two centres for seven journeys](../../unsupervised-learning/module_02_EN.html)
3. [A hierarchy of replay sets](../../unsupervised-learning/module_03_EN.html)
4. [Where does a dense group end?](../../unsupervised-learning/module_04_EN.html)
5. [What survives a projection?](../../unsupervised-learning/module_05_EN.html)
6. [Can we trust a grouping without labels?](../../unsupervised-learning/module_06_EN.html)
7. [Project — choose two journeys to replay](../../unsupervised-learning/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Evaluating Machine Learning Models</summary>

1. [Which error did the library pay for?](../../model-evaluation/module_01_EN.html)
2. [What is a genuinely new request?](../../model-evaluation/module_02_EN.html)
3. [Who goes to the front of the queue?](../../model-evaluation/module_03_EN.html)
4. [How many referrals can the desk accept?](../../model-evaluation/module_04_EN.html)
5. [Does a score of 0.75 mean three in four?](../../model-evaluation/module_05_EN.html)
6. [How many errors never reach the desk?](../../model-evaluation/module_06_EN.html)
7. [Project — should the library switch on referrals?](../../model-evaluation/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Knowledge Representation and Reasoning</summary>

1. [Two prints called Dawn](../../knowledge-representation/module_01_EN.html)
2. [Which claims follow from the records?](../../knowledge-representation/module_02_EN.html)
3. [Derive every supported tag](../../knowledge-representation/module_03_EN.html)
4. [Which studio connects the print to the north?](../../knowledge-representation/module_04_EN.html)
5. [When does a blank mean no?](../../knowledge-representation/module_05_EN.html)
6. [Check a proof and challenge an explanation](../../knowledge-representation/module_06_EN.html)
7. [Project — audit the museum guide](../../knowledge-representation/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Constraint Satisfaction</summary>

1. [Who can teach at the same time?](../../constraint-solving/module_01_EN.html)
2. [When does a period lose its last support?](../../constraint-solving/module_02_EN.html)
3. [How do we undo a failed booking?](../../constraint-solving/module_03_EN.html)
4. [Which class should choose first?](../../constraint-solving/module_04_EN.html)
5. [Why can two classes reserve two periods?](../../constraint-solving/module_05_EN.html)
6. [What is the cost of pleasing a tutor?](../../constraint-solving/module_06_EN.html)
7. [Project — publish the studio’s open day](../../constraint-solving/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Probabilistic Reasoning</summary>

1. [What does an open umbrella tell us?](../../probabilistic-reasoning/module_01_EN.html)
2. [When can two reports be multiplied?](../../probabilistic-reasoning/module_02_EN.html)
3. [Why a wet courtyard connects two independent events](../../probabilistic-reasoning/module_03_EN.html)
4. [Eliminate hidden variables one at a time](../../probabilistic-reasoning/module_04_EN.html)
5. [Sample possible mornings without losing the evidence](../../probabilistic-reasoning/module_05_EN.html)
6. [Filter a sequence of gate reports](../../probabilistic-reasoning/module_06_EN.html)
7. [Project — is the sprinkler log worth opening?](../../probabilistic-reasoning/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Information Retrieval</summary>

1. [What should the search return?](../../information-retrieval/module_01_EN.html)
2. [Build an index that remembers positions](../../information-retrieval/module_02_EN.html)
3. [Why does the roof come first?](../../information-retrieval/module_03_EN.html)
4. [Control repetition with BM25](../../information-retrieval/module_04_EN.html)
5. [Retrieve by meaning and combine the lists](../../information-retrieval/module_05_EN.html)
6. [Measure what the listener finds](../../information-retrieval/module_06_EN.html)
7. [Project — should the archive switch?](../../information-retrieval/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Search and Planning</summary>

1. [What must the cart remember?](../../ai-search/module_01_EN.html)
2. [Fewest moves or shortest time?](../../ai-search/module_02_EN.html)
3. [When A* must revisit a room](../../ai-search/module_03_EN.html)
4. [Build a heuristic by relaxing the task](../../ai-search/module_04_EN.html)
5. [Plan with preconditions and effects](../../ai-search/module_05_EN.html)
6. [Plan for both answers to a question](../../ai-search/module_06_EN.html)
7. [Project — open the shadow show on time](../../ai-search/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Reinforcement Learning</summary>

1. [Exploring and exploiting with bandits](../../rl/module_01_EN.html)
2. [Markov decision processes and value functions](../../rl/module_02_EN.html)
3. [Policy iteration and value iteration](../../rl/module_03_EN.html)
4. [Monte Carlo methods](../../rl/module_04_EN.html)
5. [Temporal-difference learning](../../rl/module_05_EN.html)
6. [Q-learning and SARSA](../../rl/module_06_EN.html)
7. [Value-function approximation](../../rl/module_07_EN.html)
8. [Deep Q-networks](../../rl/module_08_EN.html)
9. [Policy gradients and actor–critic](../../rl/module_09_EN.html)
10. [Trust regions and PPO in practice](../../rl/module_10_EN.html)
11. [Planning with models, from Dyna to tree search](../../rl/module_11_EN.html)
12. [From control to language models and agents](../../rl/module_12_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>AI Agents</summary>

1. [What is an AI Agent?](../../agent/module_01_EN.html)
2. [Environment Setup & API Configuration](../../agent/module_02_EN.html)
3. [Prompt Engineering](../../agent/module_03_EN.html)
4. [Your First API Call](../../agent/module_04_EN.html)
5. [Building the Agent Loop](../../agent/module_05_EN.html)
6. [Tool Use & Function Calling](../../agent/module_06_EN.html)
7. [Memory & Context Management](../../agent/module_07_EN.html)
8. [RAG — Retrieval-Augmented Generation](../../agent/module_08_EN.html)
9. [MCP — Building Your Own Servers](../../agent/module_09_EN.html)
10. [LangChain & CrewAI](../../agent/module_10_EN.html)
11. [Multi-Agent Orchestration](../../agent/module_11_EN.html)
12. [A2A Protocol](../../agent/module_12_EN.html)
13. [Safety & Guardrails](../../agent/module_13_EN.html)
14. [Testing & Evaluation](../../agent/module_14_EN.html)
15. [Deployment & Best Practices](../../agent/module_15_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Robotics</summary>

1. [Where is the pot from here?](../../robotics/module_01_EN.html)
2. [One per cent makes five metres](../../robotics/module_02_EN.html)
3. [Two answers, one bench](../../robotics/module_03_EN.html)
4. [Back to the line without a sideways step](../../robotics/module_04_EN.html)
5. [Which of the two benches is this?](../../robotics/module_05_EN.html)
6. [Will the cart fit?](../../robotics/module_06_EN.html)
7. [Project — water three pots and defend the claim](../../robotics/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Computer Vision</summary>

1. [Where is the tile in this photograph?](../../computer-vision/module_01_EN.html)
2. [What disappears in a thumbnail?](../../computer-vision/module_02_EN.html)
3. [Which pixels are glass?](../../computer-vision/module_03_EN.html)
4. [How many pieces does the mask contain?](../../computer-vision/module_04_EN.html)
5. [Find repeated tiles with a sliding window](../../computer-vision/module_05_EN.html)
6. [Two boxes, two tiles, one missed detection](../../computer-vision/module_06_EN.html)
7. [Project — can the workshop trust the count?](../../computer-vision/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Speech Recognition</summary>

1. [How many chances to hear a word?](../../speech-recognition/module_01_EN.html)
2. [Same energy, different sounds](../../speech-recognition/module_02_EN.html)
3. [Align a slow word with a fast one](../../speech-recognition/module_03_EN.html)
4. [Which hidden path explains the frames?](../../speech-recognition/module_04_EN.html)
5. [When does red mean red twice?](../../speech-recognition/module_05_EN.html)
6. [Decode before the transcript is known](../../speech-recognition/module_06_EN.html)
7. [Project — protect the repeated tiles](../../speech-recognition/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Natural Language Processing</summary>

1. [What exactly should the garden desk highlight?](../../natural-language-processing/module_01_EN.html)
2. [Which word boundaries let us mark the name?](../../natural-language-processing/module_02_EN.html)
3. [Does the visitor want a map or opening times?](../../natural-language-processing/module_03_EN.html)
4. [Turn place names into a sequence of labels](../../natural-language-processing/module_04_EN.html)
5. [Find the best legal name sequence](../../natural-language-processing/module_05_EN.html)
6. [Which mistakes disappear in an average?](../../natural-language-processing/module_06_EN.html)
7. [Project — should the desk hide a place name?](../../natural-language-processing/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Recommender Systems</summary>

1. [Who gets the two sketch cards?](../../recommender-systems/module_01_EN.html)
2. [What do archways and eaves have in common?](../../recommender-systems/module_02_EN.html)
3. [Can two numbers describe a sketchbook?](../../recommender-systems/module_03_EN.html)
4. [A new member and a card nobody has saved](../../recommender-systems/module_04_EN.html)
5. [Could the club have known that on Friday?](../../recommender-systems/module_05_EN.html)
6. [Who had a chance to see the greenhouse?](../../recommender-systems/module_06_EN.html)
7. [Project — choose the Friday sketch feed](../../recommender-systems/module_07_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Foundation Models and Pre-training</summary>

1. [Predicting the next token](../../llm/module_01_EN.html)
2. [Pretrain once, adapt many times](../../llm/module_02_EN.html)
3. [Tokens](../../llm/module_03_EN.html)
4. [The transformer as a language model](../../llm/module_04_EN.html)
5. [Training a tiny language model](../../llm/module_05_EN.html)
6. [Pretraining objectives](../../llm/module_06_EN.html)
7. [Where pretraining data comes from](../../llm/module_07_EN.html)
8. [Duplicates and contamination](../../llm/module_08_EN.html)
9. [Mixtures, repetition and documentation](../../llm/module_09_EN.html)
10. [Scaling laws](../../llm/module_10_EN.html)
11. [Optimisation at scale](../../llm/module_11_EN.html)
12. [Stability, precision and the cost of a run](../../llm/module_12_EN.html)
13. [Evaluating a base model](../../llm/module_13_EN.html)
14. [Adapting a foundation model](../../llm/module_14_EN.html)
15. [Beyond text and beyond the transformer](../../llm/module_15_EN.html)
16. [Inside a foundation model, and releasing one](../../llm/module_16_EN.html)
17. [The modern decoder](../../llm/module_17_EN.html)
18. [What pretraining learns](../../llm/module_18_EN.html)
19. [Sequences and long context](../../llm/module_19_EN.html)
20. [Anatomy of a pretraining run](../../llm/module_20_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Pretraining in Practice</summary>

1. [From NumPy to PyTorch](../../pretrain/module_01_EN.html)
2. [Data for one machine](../../pretrain/module_02_EN.html)
3. [Making one device fast](../../pretrain/module_03_EN.html)
4. [The modern decoder, trained](../../pretrain/module_04_EN.html)
5. [Data parallelism](../../pretrain/module_05_EN.html)
6. [Sharding: ZeRO and FSDP](../../pretrain/module_06_EN.html)
7. [Tensor, pipeline and context parallelism](../../pretrain/module_07_EN.html)
8. [Clusters and jobs](../../pretrain/module_08_EN.html)
9. [Planning a run](../../pretrain/module_09_EN.html)
10. [Running and steering it](../../pretrain/module_10_EN.html)
11. [Evaluating and releasing](../../pretrain/module_11_EN.html)
12. [Capstone: a 124M model from budget to model card](../../pretrain/module_12_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Systems for AI</summary>

1. [Threads, processes and asyncio in Python](../../ai-systems/module_01_EN.html)
2. [Atomics, memory order and lock-free updates](../../ai-systems/module_02_EN.html)
3. [Queues, pipelines and backpressure](../../ai-systems/module_03_EN.html)
4. [How a GPU runs a kernel](../../ai-systems/module_04_EN.html)
5. [Fast kernels through tiling and fusion](../../ai-systems/module_05_EN.html)
6. [Measuring performance honestly](../../ai-systems/module_06_EN.html)
7. [The cost of communication](../../ai-systems/module_07_EN.html)
8. [Anatomy of a training step](../../ai-systems/module_08_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>GPU Kernels with Triton</summary>

1. [A first kernel](../../triton/module_01_EN.html)
2. [Reductions: softmax and normalisation](../../triton/module_02_EN.html)
3. [What the compiler makes of it](../../triton/module_03_EN.html)
4. [Matrix multiplication](../../triton/module_04_EN.html)
5. [Backward passes and autograd](../../triton/module_05_EN.html)
6. [A fused cross-entropy](../../triton/module_06_EN.html)
7. [FlashAttention: the forward pass](../../triton/module_07_EN.html)
8. [FlashAttention: the backward pass and variants](../../triton/module_08_EN.html)
9. [Measuring a kernel on a GPU](../../triton/module_09_EN.html)
10. [Kernels inside PyTorch](../../triton/module_10_EN.html)
11. [Low precision and new hardware](../../triton/module_11_EN.html)
12. [Capstone: a faster 124M model](../../triton/module_12_EN.html)

</details>
