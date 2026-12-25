"""Calculus, Module 1: Exploring and exploiting with bandits

The Python of the module page, one cell (# %%) per box, in page order. Run it with
    python module_01.py
or open it in an editor that runs # %% cells (VS Code, Spyder, JupyterLab with jupytext).
"""

# %% Section 1.3: Three methods on three arms
import math
import random

ARMS = (0.2, 0.5, 0.6)          # the probability that each arm pays 1
BEST = max(ARMS)


def run(choose, steps, rng):
    counts = [0] * len(ARMS)
    wins = [0] * len(ARMS)
    values = [0.0] * len(ARMS)
    regret = 0.0
    for t in range(1, steps + 1):
        a = choose(t, counts, wins, values, rng)
        r = 1 if rng.random() < ARMS[a] else 0
        counts[a] += 1
        wins[a] += r
        values[a] += (r - values[a]) / counts[a]
        regret += BEST - ARMS[a]
    return regret


def epsilon_greedy(t, counts, wins, values, rng, epsilon=0.1):
    if rng.random() < epsilon:
        return rng.randrange(len(ARMS))
    return max(range(len(ARMS)), key=lambda a: values[a])


def ucb(t, counts, wins, values, rng, c=math.sqrt(2)):
    for a in range(len(ARMS)):
        if counts[a] == 0:
            return a
    return max(range(len(ARMS)), key=lambda a: values[a] + c * math.sqrt(math.log(t) / counts[a]))


def thompson(t, counts, wins, values, rng):
    draws = [rng.betavariate(1 + wins[a], 1 + counts[a] - wins[a]) for a in range(len(ARMS))]
    return max(range(len(ARMS)), key=lambda a: draws[a])


print("mean regret      after 1,000   after 4,000")
for name, choose in (("epsilon-greedy", epsilon_greedy), ("UCB", ucb), ("Thompson", thompson)):
    results = []
    for steps in (1000, 4000):
        rng = random.Random(1)
        results.append(sum(run(choose, steps, rng) for _ in range(100)) / 100)
    print(f"{name:14s} {results[0]:12.1f} {results[1]:13.1f}")
