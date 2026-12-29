---
title: Cut, admissibility and proof reconstruction
part: 2
minutes: 70
needs: Soundness, completeness and proof search for the calculus G
lead: A useful lemma may mention a formula that never appears in the final claim. Show that a classical propositional proof can dispense with the lemma, and find the cost of doing so.
goals:
  - Check semantic soundness of the cut rule
  - Show that cut and structural rules are admissible in G
  - Compare reconstruction with a direct local reduction
---

## Use an intermediate result {#cut}

A proof of $\Gamma\Rightarrow A$ supplies a lemma. A second proof of $\Pi,A\Rightarrow\Lambda$ uses that lemma as a premise. The **cut rule** connects these trees and removes the displayed occurrences of $A$. Its more general form allows additional alternatives $\Delta$ in the first conclusion.

$$
\frac{\Gamma\Rightarrow\Delta,A\qquad A,\Pi\Rightarrow\Lambda}
     {\Gamma,\Pi\Rightarrow\Delta,\Lambda}\ \mathrm{Cut}.
$$

Suppose a valuation refutes the conclusion. Then it makes $\Gamma,\Pi$ true and $\Delta,\Lambda$ false. If $A$ is false it refutes the first premise. If $A$ is true it refutes the second. Thus two valid premises give a valid conclusion. The reverse implication need not hold. With $P\Rightarrow P$ as conclusion, use the premises $P\Rightarrow Q$ and $Q\Rightarrow P$. Neither premise is valid.

## A semantic proof of admissibility {#admissible}

A rule is **admissible** in a system if, whenever its premises are derivable there, its conclusion is derivable there as well. An admissible rule may be missing from the list of primitive rules. It is a guarantee about existence of derivations.

::: theorem Elimination of cut for G
Every proof built from $G$ together with cut has an end sequent provable in $G$ alone.
:::

::: proof
Induct on the extended proof. Initial sequents are valid. The logical rules preserve validity by [Module 3](module_03_EN.html#rules) and cut preserves validity by the case analysis above. Therefore the end sequent is valid. By [completeness of G](module_04_EN.html#measure) it has a cut-free proof. The terminating search of Module 4 actually constructs one, since it cannot return a refutation of a valid end sequent.
:::

This is a reconstruction argument. Its input proof may contain clever intermediate claims. The algorithm can discard the whole tree and work from its end sequent. It gives no guarantee that the resulting proof is short. It also does not prove that every sequence of local cut rewrites terminates.

The same reasoning handles left and right **weakening**, adding an occurrence to either side, because any refutation after adding formulas still refutes the original. It handles **contraction**, replacing two identical occurrences on one side by one, because a repeated truth requirement changes no refutation. Exchange of order is built into the representation.

## Reduce one particular cut directly {#principal}

Suppose the first proof ends by introducing $A\land B$ on the right, and the second by forming that same formula on the left. Before those introductions we have proofs of

$$
\Gamma\Rightarrow\Delta,A
\qquad \Gamma\Rightarrow\Delta,B
\qquad A,B,\Pi\Rightarrow\Lambda.
$$

Cut the first with the third on $A$, obtaining $\Gamma,B,\Pi\Rightarrow\Delta,\Lambda$. Cut the second with this result on $B$. The final sides are now $\Gamma,\Gamma,\Pi$ and $\Delta,\Delta,\Lambda$. Contract the duplicated backgrounds to recover exactly the old conclusion. Each new cut formula is a proper subformula of the original, although the number of cuts has doubled.

This reduction relies on the cut formula being introduced at the last step of each proof. Other cases require additional work in a fully local proof of elimination. Our semantic argument has already covered them for the stated calculus.

::: compute How many copies of the background?
To isolate the cost of this pattern, imagine splitting a conjunction of $n$ atoms by this method before contracting the duplicated backgrounds. Each leaf carries its own copy of the left proof’s background. A balanced binary grouping limits depth but leaves $n$ copies. In the example, the background contains three formula occurrences, so each extra copy adds three occurrences.
```python
def split_cost(n):
    if n == 1:
        return 1, 0
    left, d = split_cost(n//2)
    right, e = split_cost(n-n//2)
    return left + right, 1 + max(d,e)

for n in [1, 2, 3, 4, 7, 8]:
    copies, depth = split_cost(n)
    print(n, copies, depth, 'extra occurrences', 3*(copies-1))
    assert copies == n and depth == (n-1).bit_length()
```
```output
1 1 0 extra occurrences 0
2 2 1 extra occurrences 3
3 3 2 extra occurrences 6
4 4 2 extra occurrences 9
7 7 3 extra occurrences 18
8 8 3 extra occurrences 21
```
This counts one pattern of cut splitting. It gives no lower bound on the size of the best cut-free proof of the end sequent.
:::

## Exercises {#exercises}

:::: exercise Count contractions {#ex-5-1} ★
In the displayed binary reduction take $\Gamma$ with three occurrences and $\Delta$ with two. How many one-occurrence contractions remove just the copied background?
::: solution
Each occurrence has one extra copy, so $3+2=5$ contractions suffice and are necessary if each removes a single occurrence.
```check
same((3+2)*2-(3+2),5)
```
:::
::::

:::: exercise No cut on an unknown lemma {#ex-5-2} ★★
Why does unrestricted backward cut spoil the termination measure of Module 4?
::: solution nocheck
The intermediate formula can have arbitrarily large weight, even for an atomic conclusion. For instance, in a cut for $P\Rightarrow P$ choose a long conjunction for $A$ in the premises $P\Rightarrow A$ and $A\Rightarrow P$.
:::
::::

:::: exercise Consistency {#ex-5-3} ★★★
Can the system with cut prove the empty sequent? Give an argument using elimination and the possible forms of the last rule.
::: solution nocheck
If it could, elimination would give a proof in $G$. The empty sequent has neither a shared formula nor a left $\bot$, so it is not initial. Every other rule of $G$ has a compound formula or $\bot$ in the conclusion. No last rule is possible.
:::
::::

## Check yourself {#quiz}

```quiz
? Which property was proved for the cut rule?
- [x] It is admissible in G.
- [ ] It is always invertible.
- [ ] Its formula must occur in the final sequent.
> Cut conclusions are derivable in G whenever both premises are.

? What enables reconstruction from the end sequent?
- [ ] The claim that the input tree is shortest.
- [ ] A fixed bound on all possible lemmas.
- [x] Completeness of cut-free search plus soundness with cut.
> Validity connects the extended proof to the search procedure.

? What happens in the displayed conjunction reduction?
- [ ] One cut has a larger cut formula.
- [x] Two cuts have smaller cut formulas.
- [ ] No backgrounds are copied.
> The two new formulas are the immediate conjuncts.
```
