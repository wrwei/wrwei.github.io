---
title: Pushdown automata and pending obligations
lead: Recognise a palindrome around a marker. Then turn a grammar into a machine whose stack lists what it still expects to read.
part: 2
minutes: 55
needs: Stacks, nondeterminism and context-free grammars
goals:
  - Trace a computation by state, unread input and stack
  - Recognise a word and its reversal separated by a marker
  - Simulate a leftmost derivation with a stack
---

## A marker separates two jobs {#memory}

A **pushdown automaton** (PDA) has finite control, a finite stack alphabet and one stack of unbounded height. A transition inspects the state and top symbol, optionally reads one input symbol, changes state and replaces the top by a finite string. We use acceptance by empty stack after consuming all input. A computation may be nondeterministic. One successful finite run suffices.

For $\{w\#w^R:w\in\{a,b\}^*\}$, start with bottom marker Z. Push each letter before `#`. At the marker switch from storing to matching. Pop one identical letter per remaining input symbol. In the matching phase the machine may remove Z silently when exposed. An early removal leaves no move for extra input.

## Read the stored word backwards {#invariant}

On `ab#ba`, the stack above Z, written bottom first, passes through `a`, `ab`, `ab`, `a` and the empty word. After $k$ matches, the popped sequence must be the reverse of the last $k$ letters of $w$. This invariant follows from last-in, first-out access. It proves rejection on mismatch and explains why equal counts alone are insufficient.

::: compute Test both the order and the marker
```python
from itertools import product
def accepts(word):
    stack, matching = [], False
    for c in word:
        if c == '#' and not matching:
            matching = True
        elif c not in 'ab':
            return False
        elif not matching:
            stack.append(c)
        elif not stack or stack.pop() != c:
            return False
    return matching and not stack
for word in ['#', 'ab#ba', 'ab#ab', 'a##a', 'aa']:
    print(word, accepts(word))
for n in range(7):
    for chars in product('ab#',repeat=n):
        w = ''.join(chars)
        u, sep, v = w.partition('#')
        assert accepts(w) == (bool(sep) and v == u[::-1])
```
```output
# True
ab#ba True
ab#ab False
a##a False
aa False
```
:::

The code uses an empty Python list for the exposed bottom and tests acceptance at the end. Removing the marker from the language gives even palindromes $ww^R$. A nondeterministic machine can guess the switch by a silent transition. A wrong guess may fail while a different one succeeds.

## A stack of predictions {#grammar}

To simulate a grammar, begin with the start nonterminal on the stack. Write the top on the left. Replace a nonterminal silently by the right side of any of its productions. A terminal must match and consume the next input symbol, popping that terminal. For an implementation pushing symbols individually, push the rightmost one first.

At each step, the consumed prefix followed by the stack spells a sentential form reachable by a leftmost derivation. Expanding the top uses the next production, while matching a terminal moves only the boundary. A successful computation therefore gives a derivation. Conversely, any parse tree for a word gives a leftmost derivation. Follow it, matching exposed terminals as they appear. This gives a successful run for its word. Unrestricted depth-first simulation can nevertheless loop on left-recursive rules.

## Exercises {#exercises}

:::: exercise Maximum height {#ex-5-1} ★
What is the peak stack height including Z on `abba#abba`?
::: solution
Four letters are stored before the marker. Including Z gives five. Afterwards only pops are needed.
```check
same(len('abba')+1,5)
```
:::
::::

:::: exercise A reversed push {#ex-5-2} ★★
With $S\to aSb$ or $\varepsilon$, describe the first expansion and match on `aabb`.
::: solution nocheck
Replace S by `aSb` with a on top. Match a, leaving `Sb` and unread `abb`. The next expansion puts another a on top of `Sbb`.
:::
::::

:::: exercise A loop with a solution {#ex-5-3} ★★★
Give a grammar generating `a` in which always trying the first rule can diverge before reading any input.
::: solution nocheck
Use $S\to Sa$ first and $S\to a$ second. Repeatedly expanding S grows the pending suffix forever. Choosing the second rule first lets the machine match `a` and empty the stack.
:::
::::

## Check yourself {#quiz}

```quiz
? Which input does the marked machine accept?
- [ ] `ab#ba#`
- [ ] `a#aab`
- [x] `ba#ab`
> Exactly one marker separates a word and its reversal.

? What must an accepting run consume?
- [x] All input
- [ ] Only the marker
- [ ] Only a proper prefix
> An empty stack with leftover input fails.

? Which move can expand a nonterminal?
- [ ] Popping a matching terminal
- [x] A silent production step
- [ ] Reading two symbols at once
> Expansion changes the expected string without advancing the input.
```
