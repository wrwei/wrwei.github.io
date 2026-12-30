---
title_html: From <em>Machine Learning</em> to <em>Large Language Models</em>
lead: Fit a line to noisy data, trace a gradient through a network and follow a language model from pretraining to its first generated token.
tags: AI · Deep learning · LLMs | 10 modules · 100–150 hours | EN / 中文
---

## How the series works {#how}

Start with [the learning problem](module_01_EN.html#s1). In [the first lab](module_01_EN.html#lab1) you fit the same 200 observations three ways. Before running the code, predict which methods should agree. Then change the learning rate until one method fails.

[Choose a route](#path) · [Set up Python](#setup) · [Download all 55 labs (ZIP)](ai-labs.zip) · [Review the notation](#notation)

Each module has five study sessions with about ten hours of scheduled work. Allow 10–15 hours including derivations, reruns and review. Tick completed sessions in the study plan. Both languages share your progress in the same browser.

- Work through the examples and two interactive demonstrations in each module.
- Run five or six CPU labs. Change one assumption and explain what changes in the output.
- Try 15 exercises with worked solutions, then take the 12-question quiz.
- Follow the reading guide into two or three research papers.

## The modules {#modules}

<!-- modules -->

## Learning path {#path}

For a first pass, follow Modules 01–10 in order. For a shorter route, use the prerequisites below to decide what to revisit.

::: figure id=fig-00-1
The arrows show where an idea is used again. The dashed route from 07 to 10 lets you preview [prefill and decoding](module_10_EN.html#s1). To follow the full serving case study, work through 08 and 09 first.
:::

### Suggested schedules

- **Full series, 100–150 hours.** Study one module a week for ten weeks or two a week for five weeks.
- **Foundations, 50–75 hours.** Modules 01–05 cover model fitting, backpropagation, convolutions, recurrent networks and other architectures.
- **Language models, 60–90 hours plus any review.** If you already understand [losses](module_01_EN.html#s5) and [evaluation](module_01_EN.html#s10), take 02, then 06–10. Before 06, review [sequence-to-sequence models](module_04_EN.html#s10) and [attention](module_04_EN.html#s11). Before 08, review [mixtures of experts](module_05_EN.html#s12).

## Two checks to make as you read {#rules}

**Reproduce a number.** When you see a cost estimate, identify the units and what is counted. In [the roofline example](module_10_EN.html#s2), keeping the operation count fixed while changing memory traffic can change the predicted bottleneck.

**Look for a failure case.** In [the leakage lab](module_01_EN.html#lab4), ask which information the model could actually have seen when it made its prediction. A high test score alone cannot answer that question.

## Who it is for {#audience}

You should be able to write a Python function, work with NumPy arrays and use the chain rule, matrix multiplication and expectation. No previous machine learning course is assumed. To prepare, review [linear algebra](../linear-algebra/index.html), [gradients](../ai-maths/module_05_EN.html), [probability](../ai-maths/module_01_EN.html) or [cross-entropy](../ai-maths/module_03_EN.html).

For array practice, review [NumPy shapes and broadcasting](../math/numpy_primer_EN.html#arrays). Before changing a column in place in Module 01, check [which slices share storage](../math/numpy_batches_EN.html#views) and when to make a copy.

## Setting up {#setup}

Extract the [lab scripts](ai-labs.zip) and open a terminal inside the `ai-labs` directory. Use Python 3.12 for the commands below. On macOS or Linux, create and activate a virtual environment.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
```

On Windows, use these commands in **Command Prompt** instead.

```text
py -3.12 -m venv .venv
.venv\Scripts\activate.bat
```

On either system, install the packages for Module 01 and run its first lab. Close each plot window to continue.

```bash
python -m pip install numpy scipy scikit-learn matplotlib
python module_01/lab1.py
```

Each script runs the main code blocks of one lab in order. Start a new Python process for each lab. Optional extensions and exercises stay on the page. The core labs run on a CPU. Timings, generated text and some numerical results can vary with software versions and hardware.

For Modules 02–06, add PyTorch. Module 06 uses `nn.RMSNorm`, introduced in [PyTorch 2.4](https://github.com/pytorch/pytorch/releases/tag/v2.4.0).

```bash
python -m pip install "torch>=2.4,<3"
```

For Modules 07–10, add the model, tokenizer and data libraries. Module 07 Lab 4 uses [chat templates](https://huggingface.co/docs/transformers/en/chat_templating) from Transformers. Transformers is also used in an optional check in [Module 06](module_06_EN.html#lab4).

```bash
python -m pip install "transformers>=5,<6" tokenizers huggingface_hub pandas pyarrow
```

The archive contains code only. Some later labs download model weights, tokenizers or datasets on first use. For example, [Module 07 Lab 4](module_07_EN.html#lab4) uses about 988 MB of weights, while [Module 08 Lab 1](module_08_EN.html#lab1) downloads about 10 MB of data. Allow extra space for cached files and working memory.

## Notation {#notation}

Vectors use bold lower case, $\mathbf{x}$, matrices use bold upper case, $\mathbf{W}$, and scalars use italic letters, $y$. A dataset $\mathcal{D}=\{(\mathbf{x}_i,y_i)\}_{i=1}^{N}$ has $N$ examples. The loss $\mathcal{L}(\theta)$ depends on parameters $\theta$ and has gradient $\nabla_\theta\mathcal{L}$.

Unless a base is given, logarithms are natural. In a tensor of shape $(B,T,d)$, the dimensions are batch size, sequence length and width. Each module includes a bilingual glossary of key terms.

## Related series {#related}

- Find the next problem to tackle on the [AI study path](../artificial-intelligence/study-path/#learn).
- Revisit the [mathematics of language models](../ai-maths/index.html) or practise [pretraining on one machine](../pretrain/index.html).
- [Compare training layouts](../ai-systems/module_08_EN.html#layouts) or [build an agent](../agent/index.html) around a language model.

## Further reading for the series {#further}

- Goodfellow, Bengio and Courville, *Deep Learning*, MIT Press, 2016. Background for Modules 01–05.
- Bishop, *Pattern Recognition and Machine Learning*, Springer, 2006. A probabilistic view of Module 01.
- Jurafsky and Martin, *Speech and Language Processing*, third edition draft. Sequences, attention and language models.
- Zhang, Lipton, Li and Smola, *Dive into Deep Learning*. Worked implementations.
