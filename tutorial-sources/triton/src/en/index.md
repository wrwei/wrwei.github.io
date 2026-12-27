---
title: GPU Kernels with Triton
lead: Write GPU kernels in Triton, prove them correct, read what the compiler made of them, and know how fast they can be.
---

## Start here {#start}

Systems for AI explains why tiling, fusion and FlashAttention make a GPU fast; Pretraining in Practice switches them on. This series writes them. Part 1 teaches Triton's programming model: a grid of programs over blocks of a tensor, reductions, what the compiler produces, and matrix multiplication on tensor cores. Part 2 writes the kernels that training a transformer needs: backward passes, a fused cross-entropy that never holds all the logits, and FlashAttention's forward and backward passes. Part 3 measures kernels on a GPU, plugs them into PyTorch and `torch.compile`, handles low precision and new hardware, and ends by speeding up the 124M model of Pretraining in Practice with kernels of your own.

Every checked example runs on an ordinary computer. Triton's interpreter runs the same kernel source that a GPU would, on CPU tensors, so each kernel is tested against PyTorch here; and Triton compiles each kernel for a named GPU (A100, H100, Blackwell) without one, so the lessons can read and check the instructions, registers and shared memory it produced. Speeds come from counting the bytes and arithmetic a kernel needs, and from published measurements, never from a stopwatch on this machine. Each module has worked examples whose numbers are checked, three exercises with solutions and a short self-check.

You need Python and PyTorch, and [Systems for AI](../ai-systems/index.html), at least Modules 4 to 6, or [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html). No CUDA C++ is assumed.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises.
