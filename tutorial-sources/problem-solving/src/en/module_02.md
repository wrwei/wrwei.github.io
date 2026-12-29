---
title: Invariants and a panel of lamps
part: 1
minutes: 55
needs: Even and odd numbers, rectangular arrays
lead: Every switch flips a whole row or column. Decide when a pattern is possible, then find the fewest presses that produce it.
goals:
  - Look for a quantity unchanged by every move
  - Turn a necessary condition into a construction
  - Compare all possible solutions without listing every order
---

## Can you light just one? {#panel}

A panel has $m$ rows and $n$ columns, with $m,n\ge2$. Every lamp starts off. There is one switch for each row and one for each column. Pressing a switch reverses the state of every lamp on its line. Can you turn on just the top left lamp?

If both dimensions are even, counting lit lamps modulo 2 settles this. Each move flips an even number of lamps. But a row of three lamps changes the parity of the total. Look for a smaller set of lamps on which **every** move has an even effect.

::: definition An invariant
An invariant is a quantity that has the same value before and after every allowed move. Different values rule out a path between two states. Equal values leave the question open until we prove a converse.
:::

Choose any two rows and any two columns. A switch touches zero or two of the four corners. Flipping two lamps changes the number of lit corners by $-2,0$ or $2$. Thus the corners of **every** rectangle must have an even number lit. A single lit lamp violates this on any rectangle containing it as a corner.

## Build a pattern from its border {#border}

Write $A_{ij}$ for the required state, with 1 for on and 0 for off. The symbol $\oplus$ denotes addition modulo 2. Two presses of the same switch cancel. The order of presses makes no difference because each lamp only remembers how many times it was flipped modulo 2.

::: theorem The border test
A pattern is reachable exactly when every rectangle with the top left lamp as one corner has even corner parity. Only $(m-1)(n-1)$ rectangles need checking.
:::

::: proof
Necessity follows from the invariant. Conversely, leave row 1 alone. Press precisely the columns for which $A_{1j}=1$. This sets the first row correctly. Column 1 now shows $A_{11}$ in every row. Press each row $i$ for which $A_{i1}\ne A_{11}$. This fixes the first column and preserves the first row.

The resulting interior entry is $A_{1j}\oplus A_{i1}\oplus A_{11}$. By the assumed parity on the rectangle ending at $(i,j)$, this equals $A_{ij}$. Every lamp is now correct.
:::

## A shortest solution {#shortest}

Consider this target.

$$
\begin{pmatrix}
1&1&1&0\\
0&0&0&1\\
0&0&0&1
\end{pmatrix}
$$

The proof presses three columns and two rows. But press row 1 and column 4 instead. The overlap is switched twice. All other entries match. Why does comparing just these two solutions suffice?

Any shortest solution uses each switch at most once. Its row choices $r_i$ and column choices $c_j$ satisfy $r_i\oplus c_j=A_{ij}$. Once $r_1$ is chosen, the first row forces every $c_j$, then the first column forces every $r_i$. Complementing all the choices preserves every entry. There are exactly two switch sets. If one costs $k$ presses, the optimum is $\min(k,m+n-k)$.

::: compute Check the test against every small panel
For a $3\times4$ panel there are 128 choices of switches and 4096 candidate pictures. Generate both sets independently. The two descriptions of reachability should agree.

```python
from collections import Counter
from itertools import product

m, n = 3, 4
pictures = Counter()
for s in product((0, 1), repeat=m+n):
    grid = tuple(s[i] ^ s[m+j] for i in range(m) for j in range(n))
    pictures[grid] += 1

def passes(a):
    return all((a[0] ^ a[j] ^ a[i*n] ^ a[i*n+j]) == 0
               for i in range(1, m) for j in range(1, n))

accepted = {a for a in product((0, 1), repeat=m*n) if passes(a)}
assert accepted == set(pictures)
print(len(accepted), sorted(set(pictures.values())))
```
```output
64 [2]
```

The program also records how many switch sets make each pattern. Try $m=2,n=5$. Use the proof to predict the count before you change the program.
:::

::: widget name=lamp-corners
Start with rows 011 and columns 1110. Predict whether switching lamp 1 alone or lamp 12 alone will break more of the six border tests. Explain the difference by counting rectangles through that corner. A 1 beside a row or column means its switch is pressed.
:::

## Exercises {#exercises}

:::: exercise A bad rectangle {#ex-2-1} ★
The three rows of a target are 101, 010 and 100. Find four corners witnessing impossibility.
::: solution
Choose rows 1 and 3, columns 1 and 3. The corners are 1, 1, 1 and 0, so three are lit.
```check
same((1+1+1+0)%2,1)
```
:::
::::

:::: exercise All on {#ex-2-2} ★★
How many presses are necessary and sufficient to switch on every lamp?
::: solution nocheck
All rows work, and all columns work. These sets complement each other and exhaust the two possibilities. Thus the minimum is $\min(m,n)$.
:::
::::

:::: exercise Count by the border {#ex-2-3} ★★★
How many distinct pictures are reachable on an $m\times n$ panel? Give two arguments.
::: solution
There are $2^{m+n}$ switch sets, exactly two per reachable picture, giving $2^{m+n-1}$. Alternatively the first row and first column have $m+n-1$ independent bits. Every choice extends by the construction, and the rectangle rule forces the extension.
```check
same(2**(3+4-1), 64)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How many selected corners can one switch flip?
- [ ] One or three
- [ ] Always four
- [x] Zero or two
> A switch acts along one line of the grid.

? What does an invariant alone certify if its value changes between two patterns?
- [ ] One press suffices.
- [x] There is no legal path between them.
- [ ] The starting pattern is all off.
> Every legal path keeps the same invariant value.

? On a 4 by 5 panel one solution uses six distinct switches once each. What is the minimum?
- [x] 3
- [ ] 6
- [ ] 9
> The complementary set uses $9-6=3$ switches, and there are only two sets.
```
