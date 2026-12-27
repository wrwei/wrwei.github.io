---
title: Glossary
lead: Look up the terms used in the lessons.
---

## One device {#part1}

| Term | Meaning |
|---|---|
| Tensor | PyTorch's array: numbers with a shape, a dtype and a device |
| dtype | A tensor's number format: float32 by default in PyTorch, float64 in NumPy; a tensor made from a NumPy array keeps the array's |
| Device | Where a tensor lives and its operations run: `cpu`, `cuda`, or `meta`, which keeps shapes and dtypes but no data |
| Asynchronous execution | On a GPU, PyTorch queues each kernel and returns at once, waiting only when a result must reach the CPU, as at `.item()` |
| TF32 | A tensor-core mode for float32 matrix products on NVIDIA GPUs since Ampere that rounds the inputs to 10 bits of fraction; off by default for matrix products |
| Autograd | PyTorch's reverse-mode automatic differentiation: the forward pass records a graph, and `backward()` walks it and adds each gradient into `.grad` |
| Saved tensors | The intermediate values autograd keeps from the forward pass for the backward pass, as Foundation Models Module 5's caches did by hand; `torch.autograd.graph.saved_tensors_hooks` sees each one (Module 3) |
| `nn.Module` | A model or layer whose parameters, buffers and submodules are registered when assigned, so that `parameters()`, `.to()` and `state_dict()` find them |
| Buffer | A tensor a module keeps but does not train; in the state dict unless registered with `persistent=False` |
| State dict | A mapping from the name of each parameter and persistent buffer to its tensor, used to save, load and port weights |
| Parameter group | A set of parameters with its own optimiser options, such as weight decay; pretraining uses one group with decay and one without |
| Optimiser state | What the optimiser keeps for each parameter between steps: for AdamW, two moments and a step count |
| Reproducible run | A run that gives the same numbers bit for bit every time on the same machine, software and thread count |
| Unit in the last place | The gap between a floating-point number and the next one; differences of a few units are rounding, not bugs |
| FineWeb-Edu | Hugging Face's corpus of English web pages from Common Crawl that a classifier judged educational, 1.3 trillion tokens; released under ODC-By v1.0 and subject to Common Crawl's terms of use; the series' sample is the first 2,000 documents of one of its files |
| Byte-level BPE | Byte-pair encoding over the 256 byte values of UTF-8 text, so that any text can be encoded; GPT-2's tokenizer and the project's |
| End-of-text token | The special token written after each document in the token stream, marking where one document ends and the next begins; id 0 in the project |
| `encode_special_tokens` | A setting of the `tokenizers` library that, when true, encodes a special token's text found in the input as ordinary text, so that a document cannot fake an end-of-text id |
| Token file | A corpus tokenized once and stored as ids, here `uint16` with an end-of-text id after each document, which every run reads |
| Memory-mapped file | A file read as an array: the operating system reads in only the pages a slice touches and keeps them in its page cache for every process |
| Shard | One of the many token files of a large corpus, such as llm.c's files of 100 million tokens behind a 1,024-byte header |
| Split by document | A held-out split that keeps each document whole on one side, so that no held-out token's document is in training |
| Stable hash split | Holding a document out when a hash of its id, here $\text{crc32}(\text{id})/2^{32}$, falls below the held-out share: the same split on every machine, whatever the corpus's order or size |
| Bits per byte | The held-out loss in bits divided by the bytes of text it covers; unlike nats per token, it does not depend on the tokenizer |
| Token bytes | The number of bytes of text that each token id stands for, 0 for end-of-text: the denominator of bits per byte |
| Unigram baseline | The loss of predicting every token by its frequency in the training split: what a model reaches by learning frequencies alone |
| Loader state | What a loader needs to continue exactly where it stopped, saved in the checkpoint; for random windows, its random generator's whole state |
| Pinned memory | Host memory that the operating system may not page out, from which a copy to a GPU can run asynchronously |
| Throughput | Tokens trained per second, measured over whole optimiser steps after warm-up, as the median of many steps |
| Model FLOPs utilisation (MFU) | Throughput times the model's FLOPs per token, divided by the device's dense peak; meaningless without the FLOP count it uses |
| Hardware FLOPs utilisation (HFU) | Like MFU but counting every FLOP executed, recomputation included, so activation checkpointing raises it above MFU |
| FlopCounterMode | PyTorch's context manager (`torch.utils.flop_counter`) that adds up the FLOPs of the matrix products and attention kernels that run, from their shapes |
| Meta device | PyTorch's device whose tensors have shapes and types but no data: for counting a large model's FLOPs without computing (Module 3) or building a model only to read its shapes (Module 4) |
| Host-device synchronisation | A point where the CPU waits for the GPU to finish its queued work, caused by `.item()`, `float()` or printing a GPU tensor |
| Autocast | `torch.autocast`: runs listed operations, the matrix products (and on the CPU attention), in bf16 and leaves the weights, gradients and optimiser state in float32 |
| Fused attention | An attention kernel such as FlashAttention that never stores the $T\times T$ probabilities and recomputes the scores in the backward pass; `scaled_dot_product_attention` chooses one |
| `torch.compile` | PyTorch's compiler: TorchDynamo captures graphs from Python bytecode, AOTAutograd traces the backward pass, TorchInductor generates fused kernels |
| Graph break | A point where TorchDynamo cannot capture the code, hands it back to Python and starts a new graph |
| Fused AdamW | AdamW's whole update in one kernel (`fused=True`), reading and writing each tensor once, against eight kernels per tensor in the for-loop version |
| Activation checkpointing | Keeping only some tensors, such as each block's input, and recomputing the rest in the backward pass, trading arithmetic for memory |
| Selective checkpointing | Recomputing only operations that hold much memory for little arithmetic, chosen per operation or per layer |
| μP (maximal update parametrisation) | Rules for initial spreads, learning rates and an output multiplier that change with the width so that every layer's features move by about the same amount per step at any width |
| μTransfer | Tuning settings on a narrow proxy under μP and using them unchanged on the wide model |
| Base width | The width at which a μP model equals the model the sweep tuned; every μP factor is 1 there |
| Width multiplier | A hidden matrix's fan-in divided by its fan-in at the base width, $m$ |
| Hidden matrix | A weight matrix both of whose dimensions grow with the width, such as every matrix inside the blocks; under μP for Adam it learns at $\eta/m$ |
| Vector-like parameter | A parameter with one dimension that grows with the width, such as the embedding, the output layer, norm gains and biases; under μP for Adam it keeps $\eta$ |
| Output multiplier | The factor $d_0/d$ by which a μP model scales the input of its output layer |
| Proxy model | The narrow model a sweep is run on, the same depth and recipe as the target at a smaller width |
| Coordinate check | Training models of several widths for a few steps and measuring how far their activations move: flat across widths under a correct μP, growing in standard parametrisation |
| Warmup–stable–decay (WSD) | A schedule that rises linearly, holds the peak rate and decays only at the end, so a decay can branch off any checkpoint of the stable phase |
| Cooldown | The decay phase of a WSD schedule, here the last 20% of the steps |
| Gradient norm | The norm of the whole gradient before clipping, logged at every step; a jump within a few steps goes with a loss spike |
| Update/weight ratio | The norm of a step's change to the weights over the norm of the weights, which follows the learning rate |
