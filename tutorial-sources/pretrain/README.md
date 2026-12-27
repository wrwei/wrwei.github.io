# Pretraining in Practice

Twelve lessons in English and simplified Chinese on running a pretraining job with the tools real teams use: PyTorch on one device made fast, then data, sharded, tensor, pipeline and context parallelism on many devices, launched on a cluster, checkpointed, monitored, evaluated and released. One project grows through the series, from Foundation Models and Pre-training's toy decoder to a GPT-2-small-class model planned from a budget. Every checked example runs on a CPU with Python, NumPy and PyTorch; several CPU processes stand in for several GPUs. GPU figures are cited from published runs. The plan behind the series is in PLAN.md.

With the Calculus Python and Node dependencies and a CPU build of PyTorch installed, run these commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs out/site .
```

Open out/site/index.html or out/site/index_ZH.html. The English check writes the Python download, out/pretrain-code.zip. If you change an example, run the check with `--update` to record its new output, and make the same change to the code and output blocks in both languages.

To publish, build into the site with `node ../linear-algebra/tools/build.mjs ../../docs/tutorials/pretrain .` after both checks pass.
