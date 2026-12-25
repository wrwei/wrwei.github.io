# Reinforcement Learning

Twelve lessons in English and simplified Chinese, from bandits and Markov decision processes to PPO, planning with tree search, and imitation. Each lesson has worked examples whose numbers are checked, three exercises with solutions, three self-check questions and a runnable Python example that needs only NumPy. Interactive demonstrations cover a bandit, a slippery gridworld and the cliff, where SARSA and Q-learning learn different paths. The plan behind the series is in PLAN.md.

With the Calculus Python and Node dependencies installed, run these commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs out/site .
```

Open out/site/index.html or out/site/index_ZH.html. The English check writes the Python download, out/rl-code.zip. If you change an example, run the check with `--update` to record its new output, and make the same change to the code and output blocks in both languages. The demonstrations live in ../math/assets/widgets.js, which other series share.

To publish, build into the site with `node ../linear-algebra/tools/build.mjs ../../docs/tutorials/rl .` after both checks pass.
