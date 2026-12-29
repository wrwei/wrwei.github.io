---
title: Turing machines and termination
part: 1
minutes: 65
needs: The language of two equal blocks in Module 2 and induction
lead: Pair each zero with a one by marking a tape. Prove that the head always comes back or the computation halts.
goals:
  - Write transitions of a deterministic tape machine
  - State a loop invariant for its tape contents
  - Use a decreasing quantity together with finite scans to prove termination
---

## The state no longer tells the whole story {#model}

A deterministic **Turing machine** has a finite control, one head and a tape with cells indexed by the integers. Initially a binary word occupies cells $0,\ldots,n-1$, everything else is blank and the head is at 0, even for $n=0$. The finite tape alphabet contains the input symbols and a separate blank $\square$. It can include other marks.

At each nonhalting state a table entry specifies the next state, the symbol written at the current cell and a move left, right or stay. There are separate halting states for accept and reject. An entire **configuration** gives the state, head position and all tape contents. Only finitely many cells can be nonblank after any finite number of steps.

## Cross out the matching symbols {#machine}

Decide $B=\{0^k1^k:k\ge0\}$. Mark a used zero with X and a used one with Y. The following table uses $q,a,D$ for next state, written symbol and direction. A dash means reject. A standalone A or R means halt and accept or reject, respectively, leaving the symbol and head position unchanged. In a triple, R means move right. Start in F, looking for the first unused zero.

| State | 0 | 1 | X | Y | $\square$ |
| --- | --- | --- | --- | --- | --- |
| F | S,X,R | — | F,X,R | C,Y,R | A |
| S | S,0,R | T,Y,L | — | S,Y,R | — |
| T | T,0,L | T,1,L | T,X,L | T,Y,L | F,$\square$,R |
| C | — | — | — | C,Y,R | A |

In state S, move right to the first unused one. Mark it and turn back in T to the blank just before the input. If F sees a Y, C checks that only Ys remain. On $0011$ the successive starts of rounds see $0011$, $X0Y1$, then $XXYY$.

## Prove both halves of the answer {#proof}

For a properly ordered input $0^a1^b$ the tape at the start of round $j+1$ is

$$
X^j0^{a-j}Y^j1^{b-j},\qquad 0\le j\le\min(a,b).
$$

Each completed pairing replaces the first unused 0 and first unused 1, maintaining the formula. If $a>b$, S runs out of ones. If $b>a$, F or C finds a surplus one. Equal counts leave only Xs and Ys in order, so F or C accepts.

What about a misplaced zero? The Xs always form an initial block because F never goes past a Y or a 1 to mark a zero. At acceptance every symbol is marked and the Xs precede the Ys. Each X has a matching Y since S must succeed before F starts again. Only zeros become X and only ones become Y. Reading back the original word proves that acceptance implies membership, even without assuming the order.

Every scan moves in one direction within the input and the two adjacent blanks. It ends in finitely many steps. Every return to the start of a round consumes one more zero. Thus only finitely many rounds are possible. Both facts are needed to prove that the machine always halts.

::: compute Run the table exactly
Here an underscore denotes a blank. Missing entries reject in one step. The assertion checks all words up to length eight against the defining formula.
```python
from itertools import product

table = {
    'F': {'0': 'SXR', 'X': 'FXR', 'Y': 'CYR', '_': 'A'},
    'S': {'0': 'S0R', '1': 'TYL', 'Y': 'SYR'},
    'T': {a: 'T' + a + 'L' for a in '01XY'} | {'_': 'F_R'},
    'C': {'Y': 'CYR', '_': 'A'},
}

def run(word):
    tape, head, state = list('_' + word + '_'), 1, 'F'
    steps = 0
    while True:
        rule = table[state].get(tape[head], 'R')
        steps += 1
        if len(rule) == 1:
            return rule, steps, ''.join(tape[1:-1])
        state, tape[head], move = rule
        head += 1 if move == 'R' else -1
        assert 0 <= head < len(tape)

for w in ['', '01', '0011', '0101', '001', '011']:
    print(repr(w), *run(w))
for n in range(9):
    for letters in product('01', repeat=n):
        w = ''.join(letters)
        assert (run(w)[0] == 'A') == (w == '0'*(n//2) + '1'*(n//2))
```
```output
'' A 1
'01' A 7 XY
'0011' A 19 XXYY
'0101' R 7 XY01
'001' R 10 XXY
'011' R 7 XY1
```
:::

The machine uses at most the input interval plus two blank cells in this example. There is no fixed bound on the input length. A finite tape alphabet therefore permits arbitrarily large working memory across runs.

::: widget name=pairing-tape
Compare $0011$ with $0101$. At which step does the control begin checking the final block? The arrow points to the next scanned cell, and the letter above it is the current state. A halted machine stays put as you increase the step limit.
:::

## Exercises {#exercises}

:::: exercise A short trace {#ex-3-1} ★
Count the steps on $01$, including the step into A.
::: solution
F marks X, S marks Y, T crosses X and then the blank. F crosses X and Y. C sees a blank and accepts. This takes $2+2+2+1=7$ steps.
```check
same(2+2+2+1,7)
```
:::
::::

:::: exercise Bad order {#ex-3-2} ★★
Why does $0101$ fail?
::: solution nocheck
After one pairing the tape is $XY01$. F skips X, then enters C on Y. The following 0 triggers rejection.
:::
::::

:::: exercise An exact running time {#ex-3-3} ★★★
How many steps does the machine take on $0^k1^k$?
::: solution
In round $j+1$ the matching one is at index $k+j$. Going out and turning takes $k+j+1$ transitions, returning through the left blank takes another $k+j+1$. The last scan takes $2k+1$. Summing from $j=0$ to $k-1$ gives $3k^2+3k+1$, also correct at $k=0$.
```check
for k in range(15):
    same(sum(2*(k+j+1) for j in range(k))+2*k+1,3*k*k+3*k+1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What determines the next transition?
- [ ] The control state alone for every machine.
- [x] The control state and current symbol.
- [ ] The number of previous steps.
> These two values index the transition table.

? What does the table do on the empty word?
- [x] Accepts in one step.
- [ ] Rejects in one step.
- [ ] Never leaves T.
> F sees a blank immediately.

? What if the number of rounds is finite but a single scan can run forever?
- [ ] The machine must halt.
- [ ] The input must be empty.
- [x] Termination still needs a proof.
> A bound on the number of rounds says nothing about an infinite scan in the last round.
```
