# GPU Kernels with Triton

Sources of the tutorial series published at `docs/tutorials/triton` (English and Chinese). See `PLAN.md`.

- `src/en`, `src/zh`: lessons, introduction and reference pages.
- `project/`: the kernel library the lessons build, with its tests and notes.

Check a lesson from this folder:

    python3 -I ../linear-algebra/tools/check.py --course . --module 01

Checked code runs Triton 3.9.0 kernels in its interpreter (`TRITON_INTERPRET=1`) on CPU tensors with the
CPU build of PyTorch 2.16, and compiles kernels for named GPUs with `triton.compile` and a `GPUTarget`;
no GPU is needed.
