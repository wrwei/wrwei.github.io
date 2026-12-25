# Foundation Models and Pre-training

Sixteen lessons in English and simplified Chinese on the life of a foundation model: how a language model is measured, how pretraining grew into foundation models, tokenizers, the transformer as a language model, pretraining objectives, data collection, deduplication and mixtures, scaling laws, optimisation and stability at scale, evaluation, adaptation, multimodal and non-transformer models, and interpretability and release. A synthetic language with an exactly known entropy runs through the series. Each lesson has worked examples whose numbers are checked, three exercises with solutions, three self-check questions and a runnable Python example that needs only NumPy. The plan behind the series is in PLAN.md.

With the Calculus Python and Node dependencies installed, run these commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs out/site .
```

Open out/site/index.html or out/site/index_ZH.html. The English check writes the Python download, out/llm-code.zip. If you change an example, run the check with `--update` to record its new output, and make the same change to the code and output blocks in both languages. The demonstrations live in ../math/assets/widgets.js, which other series share.

To publish, build into the site with `node ../linear-algebra/tools/build.mjs ../../docs/tutorials/llm .` after both checks pass.
