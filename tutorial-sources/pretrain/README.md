# Pretraining in Practice

Twelve lessons in English and simplified Chinese on running a pretraining job with the tools real teams use: PyTorch on one device made fast, then data, sharded, tensor, pipeline and context parallelism on many devices, launched on a cluster, checkpointed, monitored, evaluated and released. One project grows through the series, from Foundation Models and Pre-training's toy decoder to a GPT-2-small-class model planned from a budget. Every checked example runs on a CPU with Python, NumPy and PyTorch; several CPU processes stand in for several GPUs. GPU figures are cited from published runs. The plan behind the series is in PLAN.md.

For the full check, use Linux with local loopback communication, PyTorch with Gloo, NumPy, tokenizers and the Calculus Python and Node dependencies. The original CPU launchers for Modules 5–8 and 12 use `fork`. Run these commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs out/site .
```

Open out/site/index.html or out/site/index_ZH.html. The English check writes the Python download, out/pretrain-code.zip. If you change an example, run the check with `--update` to record its new output, and make the same change to the code and output blocks in both languages.

On macOS, `python3 -I check_mac.py` checks the alternative launcher in Module 7. It reads the copyable code in the English and Chinese pages, applies the edits to a temporary copy of the published Python download, runs the CPU experiment over `lo0` and compares the complete output with both editions. Other platforms check the snippet and syntax only. This additional check covers Module 7 only.

To publish, build into the site with `node ../linear-algebra/tools/build.mjs ../../docs/tutorials/pretrain .` after both checks pass.
