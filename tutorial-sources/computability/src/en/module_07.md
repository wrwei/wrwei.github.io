---
title: Mapping reductions and Rice’s theorem
part: 3
minutes: 70
needs: The halting language and its complement in Module 6
lead: Could an analyser always tell whether a machine accepts even one word? Turn a question about one run into a question about an entire language.
goals:
  - Check the direction and totality of a reduction
  - Classify the empty-language problem and its complement
  - Prove Rice’s theorem and identify its scope
---

## Translate the question {#direction}

A **mapping reduction** $A\le_m B$ is a total computable function $f$ on words such that

$$
x\in A\quad\Longleftrightarrow\quad f(x)\in B.
$$

Here computable means a machine can finish writing the finite output for every input, using a fixed convention such as a delimited block on its tape. Given a decider for $B$, compute $f(x)$ and feed it to that decider. The result decides $A$. The same argument with a recogniser preserves recognisability because the translation terminates on every input and preserves both answers.

To show a new problem undecidable, start with a known undecidable $A$ and translate **from** $A$ **to** the new problem. Translating a simple question to a difficult one alone says little about the simple question.

## Does this machine accept anything? {#emptiness}

Let $N$ be the set of valid machine descriptions with $L(M)\ne\varnothing$. All malformed descriptions lie outside $N$. Dovetail simulations on every word and accept on the first acceptance. This recognises $N$ by [fair search](module_04_EN.html#enumerate).

We show $H\le_m N$. On a malformed pair output a fixed reject-all machine. For a valid pair $\langle M,w\rangle$ write the description of a new machine $T$ with the following instructions on input $y$.

1. Ignore $y$. Simulate the fixed machine $M$ on the fixed word $w$.
2. If that simulation ever halts, accept. A simulated rejection also triggers acceptance.

**Writing the description** takes finite time. Give $T$ a fixed routine that erases $y$ by scanning to the first blank. Starting on the now blank tape, a chain of states writes the bits of $\langle M,w\rangle$, returns the head to the first bit and starts a fixed interpreter. The translator builds this chain with one writing state per bit. Erasing first prevents any suffix of a long $y$ from changing the encoded input. Redirect both of the interpreter’s halting outcomes to acceptance. The translator never waits for the simulation it describes. This justifies a total computable $f$.

If the original pair belongs to $H$, every $y$ is accepted. Otherwise no $y$ is accepted. This proves both directions and makes $N$ undecidable. The same $f$ reduces $\overline H$ to $\overline N$, so $\overline N$ has no recogniser. All outputs are valid descriptions. The set of **valid** descriptions with empty language likewise has no recogniser, even with all malformed descriptions excluded.

::: compute A finite version with an exact stopping rule
Restrict the target to finite automata. The language is nonempty exactly when an accepting state is reachable. A breadth-first search can return a shortest accepted word or finish with a proof of emptiness. The empty word and the absence of a witness have distinct outputs.
```python
from collections import deque

def witness(table, accepting):
    frontier = deque([(0, '')])
    seen = {0}
    while frontier:
        q, word = frontier.popleft()
        if q in accepting:
            return word
        for a, p in enumerate(table[q]):
            if p not in seen:
                seen.add(p)
                frontier.append((p, word + str(a)))
    return None

table = [(1, 0), (1, 2), (1, 0), (3, 3)]
for accepting in [{0}, {2}, {3}]:
    print(repr(witness(table, accepting)))
```
```output
''
'01'
None
```
:::

## What else can be inferred from a language? {#rice}

A property is **extensional** here if machines accepting the same language have the same property. It is **nontrivial** if some recognisable language has the property and another recognisable language lacks it.

::: theorem Rice’s theorem for recognised languages
No procedure can decide a nontrivial extensional language property on all valid Turing machine descriptions.
:::

::: proof
Suppose the property $P$ excludes the empty language. Fix a recogniser $R$ for one language that has $P$. Modify the construction above. Save the input $y$ and simulate $M$ on $w$. When that simulation halts, run $R$ on the saved $y$ and adopt its outcome. If the pair is malformed, produce a reject-all machine as before.

The resulting language is $L(R)$ on a yes instance of $H$ and empty otherwise. A decider for $P$ would decide $H$. If the empty language has $P$, the opposite property excludes it and is also nontrivial. Swapping the proposed decider’s outcomes on valid descriptions gives the same contradiction.
:::

For example, “the language is finite” qualifies because the empty and universal languages differ on it. “The description has more than five working states” is a syntax question. “The machine always halts” concerns behaviour even on nonmembers. A machine rejecting everything and one running forever recognise the same empty language but differ on totality. Rice’s theorem in this form leaves that question open.

## Exercises {#exercises}

:::: exercise A shortest word {#ex-7-1} ★
Which states are reachable in the code? What is the smallest upper bound on shortest accepted length across nonempty choices of language for this table?
::: solution
States 0, 1 and 2 have shortest distances 0, 1 and 2. State 3 is unreachable. Accepting only at 2 shows that the upper bound of two is attained.
```check
same(max([0,1,2]),2)
```
:::
::::

:::: exercise An incorrect translator {#ex-7-2} ★★
A proposed translator first runs $M$ on $w$, then prints an accept-all machine. What goes wrong?
::: solution nocheck
On a nonhalting run the translator never outputs any instance. Place the simulation inside the machine being described. The translation must finish even when the answer to the source problem is no.
:::
::::

:::: exercise Decide totality? {#ex-7-3} ★★★
Prove directly that deciding whether a machine halts on every word is impossible.
::: solution nocheck
For a valid pair use the same machine $T$ that ignores its input and accepts after the fixed simulation halts. It halts on every word exactly for members of $H$. Map malformed pairs to a machine that always loops. A totality test would now decide $H$.
:::
::::

## Check yourself {#quiz}

```quiz
? If A reduces to B and B is decidable, what follows?
- [x] A is decidable.
- [ ] A is finite.
- [ ] B is regular.
> Compute the translation and then decide B.

? Which property fits Rice’s theorem here?
- [ ] The machine visits its start state twice on some input.
- [ ] The table has six entries.
- [x] The language contains the word 01.
> Membership of one fixed word depends on the language and varies among languages.

? What does the machine constructed by the reduction from $H$ to $N$ do when the simulated machine rejects?
- [ ] Loops forever.
- [x] Accepts its input.
- [ ] Rejects its input.
> The source question asks whether either kind of halt occurs.
```
