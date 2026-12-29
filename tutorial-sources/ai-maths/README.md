# Maths for AI and LLMs

Twenty lessons in English and Simplified Chinese follow the maths from token
probabilities through optimisation, generative models, attention, evaluation
and the cost of inference. Each lesson includes worked exercises, a self-check
quiz and a Python example. Interactive demonstrations cover Bayes' rule, KL
divergence and quadratic gradient descent.

With the Calculus Python and Node dependencies installed, run these commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs out/site .
```

Open out/site/index.html or out/site/index_ZH.html. The English check writes the shared Python download. If you change an example, update the corresponding code blocks and expected outputs in both languages.
