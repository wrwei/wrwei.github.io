---
title: Reading a paper and recording attribution
part: 2
minutes: 65
needs: The revised conjecture in Module 3, floor and ceiling functions
lead: An article solves a nearby optimisation problem. Translate its notation, check what follows in our variables and separate the published result from the argument you still owe.
goals:
  - Find and read a theorem in the context of its hypotheses
  - Translate between minimising leaves and bounding the number of vertices
  - Write a precise attribution and a reproducible reading note
---

## Ask a question that a search engine can recognise {#search}

Our notebook asks which triples $(n,f,d)$ occur. A paper may instead fix two of them and minimise the third. Try the terms “tree”, “order”, “diameter” and “minimum number of leaves” together. Replace “order” by “number of vertices” and try reversing the optimisation. Keep the date of your search, the queries and the items you opened. A failed search does not establish novelty.

A relevant paper is Pu Qiao and Xingzhi Zhan, [*The relation between the number of leaves of a tree and its diameter*](https://doi.org/10.21136/CMJ.2021.0492-20), *Czechoslovak Mathematical Journal* 72 (2022), 365–369. Compare the [2019 preprint](https://arxiv.org/abs/1904.12150) with the [journal text](https://dml.cz/bitstream/handle/10338.dmlcz/150406/CzechMathJ_72-2022-2_4.pdf). The theorem numbers and page references below use the journal edition.

Start by reading the definitions and theorem statements. Mark the quantities fixed before each minimisation. The article’s Theorem 2 on page 366 fixes the order and diameter and minimises the number of leaves. Theorem 3 on page 368 fixes the order and the number of leaves and minimises the diameter. This distinction matters even when the same letters occur in both questions.

## Translate before borrowing a conclusion {#translate}

In our range $n\ge3$ and $2\le d\le n-1$, put $h=\lfloor d/2\rfloor$ and $s=d-2h$. In particular $h\ge1$. In these variables [Qiao and Zhan’s Theorem 2](https://dml.cz/bitstream/handle/10338.dmlcz/150406/CzechMathJ_72-2022-2_4.pdf#page=3) gives the following minimum leaf count.

$$
L(n,d)=\left\lceil\frac{n-1-s}{h}\right\rceil.
$$

Every tree with those measurements has $f\ge L(n,d)$. For an integer $f$ the inequality $\lceil x\rceil\le f$ is equivalent to $x\le f$. Since $h$ is positive, we recover the proposed upper bound

$$
n\le1+s+fh.
$$

The value of a minimum by itself cannot tell us whether all larger integers up to a maximum are feasible. For instance the sets $\{2,4\}$ and $\{2,3,4\}$ have the same endpoints. We need to show how to realise every intermediate triple. We will also give a proof of the bound from the centre of the tree, so the reader can check the entire argument here.

::: compute Check a translation without rounding error
Compute the minimum by the separate even and odd cases and compare it with our single expression. Verify the equivalence of the inequalities for every candidate leaf count in a specified finite range. A single disagreement would force a correction to our translation or code.
```python
def ceiling(a, b):
    assert b > 0
    return -(-a // b)

for n in range(3, 41):
    for d in range(2, n):
        h, s = divmod(d, 2)
        separate = (ceiling(2*(n-1), d) if s == 0
                    else ceiling(2*(n-2), d-1))
        assert separate == ceiling(n-1-s, h)
        for f in range(2, n):
            assert (f >= separate) == (n <= 1+s+f*h)

for n, d in [(7,3), (14,5), (14,6), (15,5)]:
    h, s = divmod(d, 2)
    print(n, d, ceiling(n-1-s,h))
```
```output
7 3 5
14 5 6
14 6 5
15 5 7
```
:::

## A reading note another person can check {#attribution}

Write your note under four headings. The example separates a bibliographic record, a mathematical statement, your verification and the remaining work.

- **Source.** Qiao and Zhan (2022), Theorem 2, page 366, with the DOI above. Record whether you used the preprint or the journal edition.
- **Claim.** Among trees with fixed order and diameter, the least number of leaves depends on the parity of the diameter. Record the formula and the allowed range together.
- **Verification.** Substituting $d=2h+s$ gives the same upper bound as the conjecture. For $n=7,d=3$ the minimum is five leaves.
- **Next step.** Write a direct covering proof and an explicit construction for the intervening orders. Describe this work as a reconstruction and extension exercise. Establishing priority would require a wider review of the literature.

When another paper is mentioned by the authors but you have read only their account, say where you saw the attribution. Avoid giving the impression that you checked a proof you have yet to read.

## Exercises {#exercises}

:::: exercise Read the odd case {#ex-4-1} ★
What minimum does the translated formula give at $n=15,d=5$? What goes wrong if you forget $s$?
::: solution
It gives $\lceil13/2\rceil=7$. Omitting $s$ also gives 7 in this example. At $n=14,d=5$ the correct value is 6 and the mistaken value is 7. Include both tests.
```check
same([(n-2+1)//2 for n in (15,14)],[7,6])
same([(n-1+1)//2 for n in (15,14)],[7,7])
```
:::
::::

:::: exercise A missing hypothesis {#ex-4-2} ★★
Why require $d\le n-1$ before asking for a minimum leaf count?
::: solution nocheck
A path of length $d$ already needs $d+1$ vertices. Beyond that range there are no trees to minimise over. In range, start with a diameter path and attach any extra leaves to an internal vertex.
:::
::::

:::: exercise Edit the attribution {#ex-4-3} ★★★
Improve this sentence. “Our computations discovered and proved the minimum number of leaves.”
::: solution nocheck
One accurate version is “Our finite search suggested a parity distinction. Theorem 2 of Qiao and Zhan (2022) gives the exact minimum. We next derive the corresponding bound by counting paths from the centre.” This separates the evidence, the cited statement and the argument supplied here.
:::
::::

## Check yourself {#quiz}

```quiz
? What does the paper's second theorem minimise?
- [ ] The order for fixed diameter only.
- [ ] The number of distinct labels.
- [x] The number of leaves for fixed order and diameter.
> The theorem fixes two quantities before optimising a third.

? What licenses removing the ceiling in the inequality?
- [ ] All diameters are even.
- [x] The leaf count on the other side is an integer.
- [ ] The fraction is always integral.
> The ceiling is the least integer greater than or equal to its argument.

? Why keep both edition and theorem number in a reading note?
- [x] Another reader can find the exact claim you used.
- [ ] All editions always have identical numbering.
- [ ] The theorem number proves the result.
> Numbering can change between editions.
```
