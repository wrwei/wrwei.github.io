---
title: Finite automata and what a state remembers
part: 1
minutes: 50
needs: Sets, functions and induction on the length of a list
lead: A lamp lights up whenever the last two button presses were a zero followed by a one. How much history must its controller remember?
goals:
  - Describe a decision problem as a language of finite words
  - Choose states with a precise meaning and prove the transition rule
  - Prove a lower bound by distinguishing prefixes
---

## When does the light come on? {#words}

An **alphabet** $\Sigma$ is a finite nonempty set of symbols. A **word** is a finite sequence of them. Its length $|w|$ counts symbols. Concatenation joins words in order, with the empty word $\varepsilon$ as identity. Write $\Sigma^*$ for all words, including $\varepsilon$. A **language** is any subset of $\Sigma^*$. A yes/no problem asks whether an input word belongs to such a set.

For the lamp take $\Sigma=\{0,1\}$ and $L=\{u01:u\in\Sigma^*\}$. The word $001$ belongs to $L$. The word $010$ contains the pattern but ends in $10$, so the light should be off. Test the lamp after the last press, even if there were no presses at all.

## Give each state a job {#invariant}

A **deterministic finite automaton** has a finite set $Q$ of states, a start state $s$, a total transition function $\delta:Q\times\Sigma\to Q$ and a set $F\subseteq Q$ of accepting states. Starting in $s$, take one transition per symbol from left to right. Accept exactly when the final state belongs to $F$. A language recognised this way is **regular**.

| State | Meaning after the prefix read so far | Next on 0 | Next on 1 |
| --- | --- | --- | --- |
| A | Empty or ends in 1 without ending in 01 | B | A |
| B | Ends in 0 | B | C |
| C | Ends in 01 | B | A |

Start in A and accept in C alone. The **invariant** is that the meaning of the current state describes the entire prefix read so far. Initially A describes $\varepsilon$. Appending 0 always gives B. Appending 1 makes the new ending 01 exactly when the previous ending was 0. This gives C from B, and A otherwise. Induction proves the invariant for every word, including the final prefix, which is the whole input.

::: compute Record the state before any button presses
```python
from itertools import product

moves = {'A': 'BA', 'B': 'BC', 'C': 'BA'}

def trace(word):
    states = ['A']
    for letter in word:
        states.append(moves[states[-1]][int(letter)])
    return ''.join(states)

for word in ['', '01', '010', '00101']:
    print(repr(word), trace(word), trace(word)[-1] == 'C')
for length in range(9):
    for letters in product('01', repeat=length):
        word = ''.join(letters)
        assert (trace(word)[-1] == 'C') == word.endswith('01')
```
```output
'' A False
'01' ABC True
'010' ABCB False
'00101' ABBCBC True
```
The last input visits C twice. Only its last state controls the answer. A controller that stays in C once it reaches C answers a different question. Which one?
:::

## Why two states cannot suffice {#distinguish}

Suppose two prefixes lead to the same state. Then reading the same continuation $z$ from either must lead to the same state again, by induction on $|z|$. Thus a continuation giving opposite answers **distinguishes** the prefixes and proves that they need different states.

::: example No spare state nocheck
Consider $\varepsilon,0,01$. The empty continuation separates $01$ from either of the others. The continuation $1$ separates $\varepsilon$ from $0$ because only $01$ is accepted among $1,01$. Three pairwise distinguishable prefixes require at least three states. Our construction attains this bound.
:::

A prefix need not be an accepted word. It is a history from which a future experiment can start. This distinction will let us rule out every finite controller in the next lesson.

## Exercises {#exercises}

:::: exercise Count the tests {#ex-1-1} ★
How many distinct words did the assertion cover?
::: solution
There are $2^j$ words of length $j$. Summing from $0$ to $8$ gives $2^9-1=511$, including the empty word. This finite check complements the induction.
```check
same(sum(2**j for j in range(9)),511)
```
:::
::::

:::: exercise A lamp that stays on {#ex-1-2} ★★
Replace the two transitions out of C by loops to C. Which language is accepted?
::: solution nocheck
All words containing $01$. Until the first occurrence the transitions are unchanged. The first occurrence reaches C and no subsequent letter can leave C.
:::
::::

:::: exercise One extra button {#ex-1-3} ★★★
Over $\{0,1,2\}$ must the minimum number of states for the same ending increase?
::: solution nocheck
No. Redefine A to cover every prefix neither ending in 0 nor in 01. Send all states to A on 2. The same three prefixes are still pairwise distinguishable, so the minimum is still three.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the length of the empty word?
- [ ] $1$
- [x] $0$
- [ ] It depends on the alphabet.
> It contains no symbols.

? Where does the machine finish on 011?
- [x] A
- [ ] B
- [ ] C
> The full trace is ABCA.

? Which continuation separates the prefixes 0 and 11?
- [ ] $0$
- [ ] $\varepsilon$
- [x] $1$
> Only the first prefix followed by 1 ends in 01.
```
