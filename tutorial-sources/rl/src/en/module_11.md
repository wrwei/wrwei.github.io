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

The model-free methods in Modules 4–10 learn from observed transitions. A **model** predicts the next state and reward given $(s,a)$, or their distribution if the environment is stochastic. An agent can **plan** by using those predictions to evaluate decisions. Such **model-based** methods can use a given model, as in the dynamic programming of Module 3, or learn one from experience.

**Dyna-Q** combines both kinds of update. After each real step it makes a Q-learning update from the transition, updates its model, then makes $n$ **planning updates**. In our deterministic maze it suffices to store the last outcome of each tried $(s,a)$. Each planning update samples one of these pairs uniformly, asks the model for the outcome and applies Q-learning again. Unlike sampling records uniformly from a replay buffer, this gives a rarely tried pair the same chance as a frequently tried pair. In a changing environment, a bonus in the planning reward for pairs left untried for a long time can encourage checking for changes. See [Sutton’s Dyna-Q experiments](https://papers.nips.cc/paper_files/paper/1990/file/d9fc5b73a8d78fad3d6dffe419384e70-Paper.pdf#page=5).

::: compute Dyna-Q on a maze
A 6 × 9 maze has walls, a start on the left and a goal in the top-right corner. Reaching the goal earns 1 and every other step 0, with $\gamma=0.95$, $\varepsilon=0.1$ and $\alpha=0.1$. Run Dyna-Q with 0 planning updates per step (plain Q-learning), 5 and 50, for 30 episodes, and average the number of steps per episode over 10 runs from one seeded random stream per setting.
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


reachable = {START}
for _ in range(14):
    assert GOAL not in reachable
    reachable |= {step(s, a)[0] for s in reachable for a in range(4)}
assert GOAL in reachable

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

Until the first goal, all values and rewards seen are zero. Planning cannot affect the first random walk’s distribution. It does consume random numbers, so the three samples of ten walks differ. After a goal, planning spreads the reward back through remembered transitions. In these runs, 50 planning updates per real step cut the second episode’s mean from 673 to 37 moves. By episode 3 the mean is 18. The shortest route takes 14 moves, as the reachability check verifies. Exploration can add detours. Plain Q-learning averages 20 moves by episode 30. The faster progress in real steps costs extra computation.

## Monte Carlo tree search {#mcts}

When the model is given, as the rules of a game are, an agent can plan at decision time: before each move, search ahead from the current state. **Monte Carlo tree search** (MCTS) grows a tree of positions, one simulation at a time. Here we use UCT for selection and random play to finish a simulation. Each simulation has four steps.

1. **Selection.** At a nonterminal node where all moves have been tried, follow the move with the largest [**UCT**](https://aima.cs.berkeley.edu/~russell/classes/cs294/s11/readings/Kocsis%2BSzepesvari%3A2006.pdf) score $W/N+c\sqrt{\ln N_{\rm parent}/N}$. In our win-or-lose game, $N$ counts trials of that move and $W$ counts wins for the player who made it. The parent count is the total trials there. This applies the UCB idea from [Module 1](module_01_EN.html#regret) at each node. Repeat until reaching a terminal position or one with an untried move.
2. **Expansion.** If there is an untried move, try one and add that edge to the search.
3. **Rollout.** If play has ended, use that result. Otherwise play random moves to the end.
4. **Backup.** Increment the visit count of each traversed search edge. Add a win on that edge if its mover won. Opposing players therefore count wins from opposite perspectives.

After the simulation budget runs out, play the most visited move at the root. Promising moves tend to get more visits, but a finite search can miss a decisive reply.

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
Two players take turns removing 1, 2 or 3 objects from a pile. Whoever takes the last object wins. This subtraction game is often called bounded Nim. Start with 10 objects and run two separate searches with random rollouts. The code shares statistics for all paths reaching the same pile size, so the search structure is a directed acyclic graph. This works because the legal moves and winning prospects for the player to move depend only on the pile size. We record wins from the mover’s perspective on each edge $(p,m)$.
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
    assert sum(visits[(pile, m)] for m in moves(pile)) == simulations
    assert all(0 <= wins[k] <= visits[k] for k in visits)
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

Taking 2 leaves 8, a losing position for the next player under perfect play (Exercise 11.3). Both searches favour this move. It gets 157 of 200 visits and 1,936 of 2,000. The observed win shares, 0.80 and 0.96, reflect the changing search and rollout policies. The proof of a forced win comes from the game rules.

## AlphaZero {#alphazero}

Random rollouts can be a poor guide in chess or Go. [**AlphaZero**](https://arxiv.org/abs/1712.01815) uses a neural network with two outputs for each position, a **value** $v(s)$ estimating the expected result for the player to move and a **policy** $P(s,\cdot)$ giving a prior over moves. Search evaluates a new nonterminal position with $v(s)$ and uses the game result at terminal positions. For alternating players with outcomes $+1,0,-1$, the value changes sign at each step of backup. A common form of the **PUCT** selection score is
$$
Q(s,a)+c\,P(s,a)\,\frac{\sqrt{N(s)}}{1+N(s,a)},
$$
where $N(s)=\sum_b N(s,b)$ counts trials from the position, $N(s,a)$ counts trials of move $a$, and $Q(s,a)$ is the mean backed-up value for the player making that move. For $N(s)>0$, other things equal, a larger prior increases the exploration bonus. A practical search must initialise unvisited moves and break ties. For example, if we initialise all $Q$ values to zero, at $N(s)=0$ every move scores zero. During **self-play** the network learns to predict a move distribution derived from the search’s root visit counts and the final game result from each player’s perspective. This resembles policy iteration. Search aims to improve the policy, but a finite search need not improve every decision. [MuZero](https://arxiv.org/abs/1911.08265) also learns a model for planning in a latent state space.

## Elsewhere on this site {#elsewhere}

[Module 1](module_01_EN.html#regret) introduces the UCB bonus that UCT applies at every node, and [Module 3](module_03_EN.html#iteration) plans with a perfect model by dynamic programming. AI Module 9 trains language models with "sample, verify, keep", which, like AlphaZero, uses search to produce targets for imitation, in ["The simplest reinforcement learning"](../ai/module_09_EN.html#s8). [Control Theory, Module 11](../control/module_11_EN.html#receding) plans at decision time too: model predictive control plans the next $N$ inputs with a known linear model and a quadratic cost, applies the first, measures where the system went and plans again. In that example a numerical solver handles a small quadratic programme in milliseconds. [Its terminal cost](../control/module_11_EN.html#lqr) plays the part of AlphaZero's value network, valuing the states where the plan stops: in the unconstrained double-integrator example, using the exact cost-to-go yields the optimal LQR gain even at one step. Using the ordinary state weight $Q_f=Q$, the largest componentwise gain error at 20 steps is $7.1\times10^{-4}$.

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
The three moves from a node have 16 visits in total, with $c=1$. Move $a$ has $Q=0.5$, prior $P=0.6$ and 6 visits; move $b$ has $Q=0.7$, prior $0.1$ and 9 visits. Move $d$ has $Q=0$, prior $0.3$ and 1 visit. Which does PUCT select?
::: solution
Move $a$ scores $0.5+0.6\times4/7\approx0.843$, move $b$ scores $0.7+0.1\times4/10=0.74$ and $d$ scores $0+0.3\times4/2=0.6$. PUCT selects $a$: compared with $b$, it has a lower mean value but a larger prior and fewer visits.
```check
pa = Rational(1, 2) + Rational(6, 10)*sqrt(16)/(1 + 6)
pb = Rational(7, 10) + Rational(1, 10)*sqrt(16)/(1 + 9)
rounds(pa, "0.843")
same(pb, Rational(74, 100))
pd = Rational(3, 10)*sqrt(16)/(1 + 1)
same(pd, Rational(3, 5))
same(sum([Rational(6, 10), Rational(1, 10), Rational(3, 10)]), 1)
holds(pa > pb > pd)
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

? How does our UCT search select a move at a fully expanded nonterminal node?
- [ ] At random
- [x] By the largest UCT score, the mean result plus an exploration bonus
- [ ] By the child with the most visits
> Each node is treated as a bandit over its moves.

? What does AlphaZero train its policy network towards?
- [ ] The moves of human experts
- [x] A move distribution derived from its own search’s root visit counts
- [ ] Uniform probabilities
> Search combines the policy prior with estimates from simulated play.
```
