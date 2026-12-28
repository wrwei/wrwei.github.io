---
title: Planning with models, from Dyna to tree search
part: 4
minutes: 85
needs: Modules 1 and 6
lead: Use a model of the environment, learned or given, to plan ahead, from Dyna to the tree search behind AlphaZero.
goals:
  - Mix real and simulated experience with Dyna-Q
  - Run Monte Carlo tree search with UCT selection
  - Describe how AlphaZero combines tree search with a policy–value network
---

## Planning with a learned model {#dyna}

Every method since Module 4 has learned from real experience alone, using each transition once or, in DQN and PPO, replaying it as it was recorded. A **model** of the environment predicts what an action does: from $(s,a)$, the next state and reward. With a model, an agent can **plan**: generate simulated experience and learn from it as if it were real. Dynamic programming in Module 3 planned with a perfect model; **model-based** methods learn the model from experience as well.

**Dyna-Q** is the simplest combination. After each real step it does three things: a Q-learning update from the real transition, an update of the model, which here simply records the outcome of $(s,a)$, and $n$ **planning updates**, each a Q-learning update on a transition replayed from the model for a pair $(s,a)$ picked at random from those already tried. Real experience is used many times, as with DQN's replay buffer in Module 8. If the environment changes, a stored model goes out of date; one fix is a small bonus for pairs that have not been tried for a long time.

::: compute Dyna-Q on a maze
A 6 × 9 maze has walls, a start on the left and a goal in the top-right corner. Reaching the goal earns 1 and every other step 0, with $\gamma=0.95$, $\varepsilon=0.1$ and $\alpha=0.1$. Run Dyna-Q with 0 planning updates per step (plain Q-learning), 5 and 50, for 30 episodes, and average the number of steps per episode over 10 seeded runs.
```python
import random

ROWS, COLS = 6, 9
START, GOAL = (2, 0), (0, 8)
WALLS = {(1, 2), (2, 2), (3, 2), (4, 5), (0, 7), (1, 7), (2, 7)}
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]


def step(s, a):
    r, c = s[0] + MOVES[a][0], s[1] + MOVES[a][1]
    if not (0 <= r < ROWS and 0 <= c < COLS) or (r, c) in WALLS:
        r, c = s                                         # blocked: stay put
    return (r, c), (1.0 if (r, c) == GOAL else 0.0)


def greedy(Q, s, rng):
    best = max(Q[s])
    return rng.choice([a for a in range(4) if Q[s][a] == best])


def dyna_q(planning, episodes, rng, alpha=0.1, gamma=0.95, epsilon=0.1):
    Q = {(r, c): [0.0] * 4 for r in range(ROWS) for c in range(COLS)}
    model, lengths = {}, []
    for _ in range(episodes):
        s, steps = START, 0
        while s != GOAL:
            a = rng.randrange(4) if rng.random() < epsilon else greedy(Q, s, rng)
            nxt, r = step(s, a)
            Q[s][a] += alpha * (r + gamma * (0.0 if nxt == GOAL else max(Q[nxt])) - Q[s][a])
            model[(s, a)] = (nxt, r)                     # remember what this action did
            pairs = list(model)
            for _ in range(planning):                    # replay remembered transitions
                ps, pa = pairs[rng.randrange(len(pairs))]
                pn, pr = model[(ps, pa)]
                Q[ps][pa] += alpha * (pr + gamma * (0.0 if pn == GOAL else max(Q[pn])) - Q[ps][pa])
            s, steps = nxt, steps + 1
        lengths.append(steps)
    return lengths


for planning in (0, 5, 50):
    rng = random.Random(13)
    runs = [dyna_q(planning, 30, rng) for _ in range(10)]
    mean = [sum(r[i] for r in runs) / len(runs) for i in range(30)]
    print(f"{planning:2d} planning updates: steps in episodes 1, 2, 3, 5, 10 and 30:",
          [round(mean[i]) for i in (0, 1, 2, 4, 9, 29)])
```
```output
 0 planning updates: steps in episodes 1, 2, 3, 5, 10 and 30: [955, 673, 482, 408, 97, 20]
 5 planning updates: steps in episodes 1, 2, 3, 5, 10 and 30: [504, 146, 70, 25, 17, 17]
50 planning updates: steps in episodes 1, 2, 3, 5, 10 and 30: [714, 37, 18, 17, 16, 18]
```
:::

The first episode is a random walk for every method, because no reward has been seen and all values are 0. Once the goal has been reached, planning spreads its value back through the remembered transitions: with 50 planning updates per step the second episode takes 37 steps instead of 673, and from the third episode on about 17, as few as ε-greedy exploration allows on a maze whose shortest route is 14 moves. Plain Q-learning needs about 30 episodes to come that close.

## Monte Carlo tree search {#mcts}

When the model is given, as the rules of a game are, an agent can plan at decision time: before each move, search ahead from the current state. **Monte Carlo tree search** (MCTS) grows a tree of positions, one simulation at a time. Each simulation has four steps:

1. **Selection.** From the root, repeatedly move to the child with the largest **UCT** score, $W/N+c\sqrt{\ln N_{\rm parent}/N}$, where $N$ is the child's number of visits and $W$ the number of those that ended in a win for the player making the move. Each node is a bandit over its moves, and UCT is the UCB rule of [Module 1](module_01_EN.html#regret).
2. **Expansion.** On reaching a position with an untried move, add the position that move leads to.
3. **Rollout.** From there, play random moves to the end of the game.
4. **Backup.** Add the result to the visits and wins of every node on the path, each from the point of view of the player who moved there.

After many simulations, play the move with the most visits. The tree grows where play is promising, and the estimates there become reliable, while weak moves are visited only enough to confirm that they are weak.

::: example Choosing a child
A node has been visited 30 times. Its three children have won 6 of 10, 9 of 15 and 1 of 5 visits. With $c=\sqrt2$ their scores are $0.6+\sqrt2\sqrt{\ln30/10}\approx1.425$, $0.6+\sqrt2\sqrt{\ln30/15}\approx1.273$ and $0.2+\sqrt2\sqrt{\ln30/5}\approx1.366$. The first child is selected: it has the same average as the second but fewer visits.
```check
c = sqrt(2)
uct = [Rational(w, n) + c*sqrt(log(30)/n) for w, n in ((6, 10), (9, 15), (1, 5))]
rounds(uct[0], "1.425")
rounds(uct[1], "1.273")
rounds(uct[2], "1.366")
holds(uct[0] > uct[2] and uct[2] > uct[1])
```
:::

::: compute Tree search for a game of Nim
In this Nim, two players take turns removing 1, 2 or 3 objects from a pile, and whoever takes the last object wins. From a pile of 10, run MCTS with random rollouts and print, for each first move, its visits and the share of those that were wins.
```python
import math
import random


def moves(pile):
    return [m for m in (1, 2, 3) if m <= pile]


def mcts(pile, simulations, rng, c=math.sqrt(2)):
    visits, wins, node_visits = {}, {}, {}

    def rollout(p, to_move):                     # random play; returns the winner (0 or 1)
        while True:
            p -= rng.choice(moves(p))
            if p == 0:
                return to_move
            to_move = 1 - to_move

    for _ in range(simulations):
        p, player, path = pile, 0, []
        while True:
            untried = [m for m in moves(p) if (p, m) not in visits]
            if untried:                              # expansion, then a rollout
                m = rng.choice(untried)
                visits[(p, m)], wins[(p, m)] = 0, 0
                path.append((p, m, player))
                p -= m
                winner = player if p == 0 else rollout(p, 1 - player)
                break
            total = node_visits[p]                   # selection by UCT
            m = max(moves(p), key=lambda m: wins[(p, m)] / visits[(p, m)]
                    + c * math.sqrt(math.log(total) / visits[(p, m)]))
            path.append((p, m, player))
            p -= m
            if p == 0:
                winner = player
                break
            player = 1 - player
        for q, m, mover in path:                     # backup
            visits[(q, m)] += 1
            node_visits[q] = node_visits.get(q, 0) + 1
            wins[(q, m)] += winner == mover
    return {m: (visits[(pile, m)], round(wins[(pile, m)] / visits[(pile, m)], 2)) for m in moves(pile)}


rng = random.Random(14)
for simulations in (200, 2000):
    print(f"{simulations} simulations, (visits, win share) for taking 1, 2, 3:", mcts(10, simulations, rng))
```
```output
200 simulations, (visits, win share) for taking 1, 2, 3: {1: (28, 0.43), 2: (157, 0.8), 3: (15, 0.2)}
2000 simulations, (visits, win share) for taking 1, 2, 3: {1: (33, 0.36), 2: (1936, 0.96), 3: (31, 0.32)}
```
:::

Taking 2 leaves 8, a multiple of 4, which is lost for the player to move (Exercise 11.3), so it is the winning move. The search finds it with a few hundred simulations and, with more, puts almost all its visits there. Its win estimate for that move rises towards 1 as the tree replaces random rollouts with good play.

## AlphaZero {#alphazero}

Random rollouts are a poor guide in games like chess or Go. **AlphaZero** replaces them with a neural network that outputs, for a position, a **value** $v(s)$, the expected result, and a **policy** $P(s,\cdot)$, a prior over moves. The search evaluates a new position with $v(s)$ instead of a rollout, and selects children by the **PUCT** score
$$
Q(s,a)+c\,P(s,a)\,\frac{\sqrt{N(s)}}{1+N(s,a)},
$$
where $N(s)$ counts the visits to the position, $N(s,a)$ those of move $a$, and $Q(s,a)$ is the average value of the simulations that took move $a$, for the player making it. It explores moves the network rates highly before others. The network learns from **self-play**: in each position of games against itself, its policy is trained towards the search's visit counts, which are a better policy than the network's own, and its value towards the final result of the game. This is policy iteration in a new form: the search improves the policy, and the network learns the improvement. MuZero goes further and learns the model too, planning in a learned representation of the game.

## Elsewhere on this site {#elsewhere}

[Module 1](module_01_EN.html#regret) introduces the UCB bonus that UCT applies at every node, and [Module 3](module_03_EN.html#iteration) plans with a perfect model by dynamic programming. AI Module 9 trains language models with "sample, verify, keep", which, like AlphaZero, improves samples by search and then imitates them, in ["The simplest reinforcement learning"](../ai/module_09_EN.html#s8). [Control Theory, Module 11](../control/module_11_EN.html#receding) plans at decision time too: model predictive control plans the next $N$ inputs with a known linear model and a quadratic cost, applies the first, measures where the system went and plans again, so its search is a quadratic programme solved exactly in milliseconds rather than a tree grown by sampling. [Its terminal cost](../control/module_11_EN.html#lqr) plays the part of AlphaZero's value network, valuing the states where the plan stops: with the exact cost-to-go there, a plan one step long already gives the best infinite-horizon controller, while without it a 20-step plan's gain is still $7.1\times10^{-4}$ from the best.

## Exercises {#exercises}

:::: exercise UCT scores {#ex-11-1} ★
A node has been visited 14 times. Its two children have won 3 of 4 and 5 of 10 visits. With $c=1$, which child does UCT select?
::: solution
$0.75+\sqrt{\ln14/4}\approx1.562$ and $0.5+\sqrt{\ln14/10}\approx1.014$, so the first child, which has both the better average and fewer visits.
```check
s1 = Rational(3, 4) + sqrt(log(14)/4)
s2 = Rational(1, 2) + sqrt(log(14)/10)
rounds(s1, "1.562")
rounds(s2, "1.014")
holds(s1 > s2)
```
:::
::::

:::: exercise A prior in the score {#ex-11-2} ★★
A node has been visited 16 times, and $c=1$. Move $a$ has $Q=0.5$, prior $P=0.6$ and 6 visits; move $b$ has $Q=0.7$, prior $0.1$ and 9 visits. Which does PUCT select?
::: solution
Move $a$ scores $0.5+0.6\times4/7\approx0.843$ and move $b$ scores $0.7+0.1\times4/10=0.74$, so PUCT selects $a$: its value so far is lower, but the network rates it highly and it has been explored less.
```check
pa = Rational(1, 2) + Rational(6, 10)*sqrt(16)/(1 + 6)
pb = Rational(7, 10) + Rational(1, 10)*sqrt(16)/(1 + 9)
rounds(pa, "0.843")
same(pb, Rational(74, 100))
holds(pa > pb)
```
:::
::::

:::: exercise Who wins at Nim {#ex-11-3} ★★★
Prove that a pile that is a multiple of 4 is lost for the player to move, and that any other pile is won.
::: solution
By induction on the pile. A pile of 0 is lost for the player to move, since the opponent has just taken the last object. Suppose the claim holds for every pile smaller than $p$. If $p$ is a positive multiple of 4, every move leaves $p-1$, $p-2$ or $p-3$, none a multiple of 4, so each is won for the opponent and $p$ is lost. Otherwise taking $p\bmod4$ objects leaves a smaller multiple of 4, lost for the opponent, so $p$ is won. From 10, the winning move takes 2.
```check
win = {0: False}
for p in range(1, 21):
    win[p] = any(not win[p - m] for m in (1, 2, 3) if m <= p)
holds(all(win[p] == (p % 4 != 0) for p in range(21)))
holds(not win[10 - 2])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does Dyna-Q do with its model?
- [ ] It replaces Q-learning altogether
- [x] It replays remembered transitions to make extra Q-learning updates
- [ ] It picks the actions to explore
> Each real step is followed by $n$ planning updates on transitions from the model.

? How does MCTS choose a child during selection?
- [ ] At random
- [x] By the largest UCT score: its average result plus a bonus that shrinks as it is visited
- [ ] By the child with the most visits
> Each node is treated as a bandit over its moves.

? What does AlphaZero train its policy network towards?
- [ ] The moves of human experts
- [x] The visit counts of its own tree search
- [ ] Uniform probabilities
> The search's visit counts are a better policy than the network's, so the network learns the improvement.
```
