---
title: Which hidden path explains the frames?
part: 2
minutes: 55
needs: Module 3, conditional probability and products
lead: The most likely state in the first frame is red, yet the most probable complete path begins in blue. Explain how both answers can be right.
goals:
  - Specify a hidden Markov model with two states
  - Compare sums of path weights with maximum weights
  - Distinguish a state sequence from a word transcript
---

## Give every choice a probability {#model}

For a new experiment, consider three frames. The unobserved state $S_t$ indicates which colour word is being spoken during frame $t$. An imaginary detector emits either a low-band observation L or a high-band observation H. The observations are `LHH`. We specify all probabilities directly. No one has trained this detector on speech.

| State | Start | Next R | Next B | Emit L | Emit H |
| --- | --- | --- | --- | --- | --- |
| R | 1/2 | 4/5 | 1/5 | 3/4 | 1/4 |
| B | 1/2 | 1/5 | 4/5 | 1/4 | 3/4 |

The start column sums to one. Each pair of transitions in a row sums to one, as does each pair of emissions. Assume the next state depends on the past only through the current state, and observations are independent given the state sequence, each using only its own state. These are the assumptions of this [hidden Markov model](https://web.stanford.edu/~jurafsky/slp3/A.pdf). We fix the number of frames, so there is no end transition.

## Use a common denominator {#weight}

A full path and its observations have joint probability equal to the initial probability times two transitions times three emissions. The common denominator is $2\cdot5^2\cdot4^3=3200$. For `RBB` the numerator is $3\cdot1\cdot3\cdot4\cdot3=108$. For `BBB` it is $1\cdot4\cdot3\cdot4\cdot3=144$. Starting in B makes L less likely, but staying there is four times as likely as switching from R.

## Two calculations on one graph {#recurrence}

For each possible ending state keep the total joint weight of prefixes ending there. Extend each predecessor by a transition and the new emission, then **sum** its contributions. This is the forward algorithm. Replace the sum by a **maximum** and keep the winning predecessor for Viterbi decoding. Both work because the same continuation multiplies all prefixes in a given state by the same nonnegative factor.

::: compute Check both recursions by enumerating eight paths
```python
from itertools import product
from math import prod

states = "RB"
obs = "LHH"

def emit(s, x):
    return 3 if (s, x) in [("R","L"), ("B","H")] else 1

def step(a, b):
    return 4 if a == b else 1

def weights(combine):
    row = {s: emit(s, obs[0]) for s in states}
    for x in obs[1:]:
        row = {s: emit(s,x)*combine(row[p]*step(p,s) for p in states)
               for s in states}
    return row

def joint(path):
    return (prod(emit(s,x) for s,x in zip(path,obs))
            * prod(step(a,b) for a,b in zip(path,path[1:])))

paths = {"".join(p): joint(p) for p in product(states, repeat=len(obs))}
total = sum(paths.values())
best = max(paths, key=paths.get)
red = sum(v for p,v in paths.items() if p[0] == "R")
print(weights(sum), weights(max))
print(best, paths[best], red, total)
assert sum(weights(sum).values()) == total
assert max(weights(max).values()) == paths[best]
```
```output
{'R': 73, 'B': 291} {'R': 48, 'B': 144}
BBB 144 201 364
```
The lab keeps just the two winning weights and recovers the path by enumeration. The evidence probability is $364/3200$. After conditioning on the evidence, `BBB` has probability $144/364$. Yet paths starting with R together hold $201/364$, more than half. Deciding one frame and deciding a whole path are different tasks.
:::

## Where does one word end? {#boundary}

The path `BBB` could cover one long word or several consecutive identical words. The model has no way to mark that distinction. Next we introduce a symbol that can separate repetitions and a rule for summing paths that give the same transcript. For longer sequences the integer numerators grow. Practical implementations can work with log probabilities and a stable log-sum-exp for sums.

## Exercises {#exercises}

:::: exercise Update once {#ex-4-1} ★
What forward weights do you get after `LH`?
::: solution
For R, $(3\cdot4+1)\cdot1=13$. For B, $(3+1\cdot4)\cdot3=21$. The common denominator at this point is $2\cdot5\cdot4^2=160$.
```check
same(((3*4+1)*1,(3+4)*3,2*5*4**2),(13,21,160))
```
:::
::::

:::: exercise Condition on the last frame {#ex-4-2} ★★
Given all three observations, what is the probability of ending in B?
::: solution
The B column holds $(13+21\cdot4)\cdot3=291$. Divide by the evidence numerator to get $291/364$.
```check
same(Rational((13+21*4)*3,73+291),Rational(291,364))
```
:::
::::

:::: exercise Remove persistence {#ex-4-3} ★★★
Set every transition probability to one half. Which path now wins?
::: solution
All paths have equal prior mass. Match the more likely emission at each frame to get `RBB`, with joint probability $(1/2)^3(3/4)^3=27/512$.
```check
same(Rational(1,2)**3*Rational(3,4)**3,Rational(27,512))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation preserves total evidence mass?
- [ ] Keeping only the largest prefix
- [x] Summing competing prefixes
- [ ] Ignoring transitions
> The paths are mutually exclusive possibilities.

? What does the number 144 represent?
- [x] A joint weight with its denominator omitted
- [ ] A posterior probability
- [ ] A frame count
> Divide by 3200 for the joint probability.

? Which detail is missing even with a known state path?
- [ ] Whether the first state is red
- [ ] How many frames the path has
- [x] Boundaries between identical successive words
> A state can persist through a repetition.
```
