---
icon: material/brain
---

# Artificial Intelligence

[中文](zh/index.md){ hreflang=zh-CN } · [A path through artificial intelligence](study-path/index.md) · [人工智能学习路线](study-path/zh/index.md)

Start with machine learning foundations to train your first model. To evaluate predictions, reason from evidence, retrieve information, make decisions, train a language model or speed up a computation, try a problem in the study path. [Maths for AI and LLMs](../ai-maths/index.html) covers the calculations behind these methods.

## Machine learning foundations

### AI: From Machine Learning to Large Language Models

**10 modules** · [English](../ai/index.html) · [中文](../ai/index_ZH.html)

Train and evaluate models, from linear predictors to neural networks and transformers.
Explore pretraining, post-training and serving with derivations, CPU labs, interactive
demonstrations, paper guides and worked exercises. Allow 10 to 15 hours per module. [Set up Python](../ai/index.html#setup), download [all 55 lab scripts](../ai/ai-labs.zip) and try [linear regression three ways](../ai/module_01_EN.html#lab1).

### Supervised Learning for Tabular Data

**7 modules** · [English](../tabular-learning/index.html) · [中文](../tabular-learning/index_ZH.html)

Predict the time needed to print prototype cards. Build baselines, compare neighbours with trees and check whether combining several predictors helps.

### Unsupervised Learning

**7 modules** · [English](../unsupervised-learning/index.html) · [中文](../unsupervised-learning/index_ZH.html)

Compare cargo bike journeys with no labels to learn from. Explore how units, distances and the choice of representation change clusters and the conclusions you can draw.

### Evaluating Machine Learning Models

**7 modules** · [English](../model-evaluation/index.html) · [中文](../model-evaluation/index_ZH.html)

Decide which library requests to send to staff. Check for leakage, rank requests, assess probabilities, audit missed cases and defend a decision for two branches.

## Knowledge, reasoning and retrieval

### Knowledge Representation and Reasoning

**7 modules** · [English](../knowledge-representation/index.html) · [中文](../knowledge-representation/index_ZH.html)

Two prints share a title. Decide which one a museum can include in a guide, explain each inference and trace what changes when the museum withdraws a credit.

### Constraint Satisfaction

**7 modules** · [English](../constraint-solving/index.html) · [中文](../constraint-solving/index_ZH.html)

Fit book arts workshops into a shared studio. Follow constraint propagation, undo a failed choice and find every timetable with the lowest penalty.

### Probabilistic Reasoning

**7 modules** · [English](../probabilistic-reasoning/index.html) · [中文](../probabilistic-reasoning/index_ZH.html)

Rain or the sprinkler? Build a Bayesian network for a wet courtyard, update beliefs with new evidence and decide how much to pay for a gardener’s log.

### Information Retrieval

**7 modules** · [English](../information-retrieval/index.html) · [中文](../information-retrieval/index_ZH.html)

Find a recording of an owl in the rain. Build a positional index, compare BM25 with vector retrieval and test whether merging the rankings helps listeners.

## Decision-making and agents

### Search and Planning

**7 modules** · [English](../ai-search/index.html) · [中文](../ai-search/index_ZH.html)

Help a travelling shadow show get its projector on stage. Compare routes, derive a lower bound and build a plan that still works when a slide’s location is unknown.

### Reinforcement Learning

**12 modules** · [English](../rl/index.html) · [中文](../rl/index_ZH.html)

Is the shortest route still best when the agent explores? Compare [SARSA and Q-learning on a cliff](../rl/module_06_EN.html#cliff), try [PPO clipping](../rl/module_10_EN.html#trust) and test a policy trained on demonstrations. The [twelve Python labs](../rl/rl-code.zip) run locally with NumPy.

### AI Agents

**15 modules** · [English](../agent/index.html) · [中文](../agent/index_ZH.html)

Build agents that call tools, retrieve information and keep track of previous work. Learn how to
connect services through MCP, coordinate multiple agents, evaluate behaviour and deploy an agent.

### Robotics

**7 modules** · [English](../robotics/index.html) · [中文](../robotics/index_ZH.html)

Send a small cart through a greenhouse to water pots at night. Track its wheels, steer its arm and find it again after somebody has moved it. How many clean nights would prove that it can be left alone?

## Applications of AI

### Computer Vision

**7 modules** · [English](../computer-vision/index.html) · [中文](../computer-vision/index_ZH.html)

Three trays hold six glass tiles in total. How could six detected boxes still leave two tiles out? Trace coordinates, masks, connected components and matching rules.

### Speech Recognition

**7 modules** · [English](../speech-recognition/index.html) · [中文](../speech-recognition/index_ZH.html)

Transcribe a mosaic maker’s spoken colours. Track a repeated word through acoustic features, time alignment and decoding, then decide which row needs review.

### Natural Language Processing

**7 modules** · [English](../natural-language-processing/index.html) · [中文](../natural-language-processing/index_ZH.html)

Help a botanic garden answer questions in English and Chinese. Track a name through text normalisation, train an intent classifier and decode a legal sequence of tags.

### Recommender Systems

**7 modules** · [English](../recommender-systems/index.html) · [中文](../recommender-systems/index_ZH.html)

Choose two drawing prompts for a sketch club. Compare neighbours and learned vectors, give new cards a chance and check what past exposure hides in the logs.

## Language models and training

### Foundation Models and Pre-training

**20 modules** · [English](../llm/index.html) · [中文](../llm/index_ZH.html)

Train two small decoders and check whether they learn subject–verb agreement. Then [extend the context](../llm/module_19_EN.html#rope-window) and [schedule checkpoints](../llm/module_20_EN.html#checkpoint-lab). Download the [20 NumPy labs](../llm/llm-code.zip) to reproduce the results.

### Pretraining in Practice

**12 modules** · [English](../pretrain/index.html) · [中文](../pretrain/index_ZH.html)

[Download the CPU labs](../pretrain/pretrain-code.zip) and [run them on Linux or macOS](../pretrain/module_07_EN.html#mac-launch). Train a decoder with PyTorch, recover from an interrupted run and plan an eight-GPU job for a model with 124 million parameters.

## Systems and performance

### Systems for AI

**8 modules** · [English](../ai-systems/index.html) · [中文](../ai-systems/index_ZH.html)

Trace a lost update, step through a collective and [choose a layout for 32 GPUs](../ai-systems/module_08_EN.html#layouts). Test how the choice changes with the memory budget. The [eight Python labs](../ai-systems/ai-systems-code.zip) run on a CPU with NumPy.

### GPU Kernels with Triton

**12 modules** · [English](../triton/index.html) · [中文](../triton/index_ZH.html)

Split a [softmax row into two blocks](../triton/module_02_EN.html#online-lab), then trace FlashAttention. Use the [CPU labs](../triton/index.html#setup) to compare kernels with PyTorch and inspect GPU instructions. The capstone weighs the cost of integrating the kernels into a training step.
