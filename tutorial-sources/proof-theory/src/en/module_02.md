---
title: Substitution and local proof reductions
part: 1
minutes: 65
needs: The five forms of rule in Module 1 and weakening
lead: Replace a temporary assumption by a proof. One carefully chosen example shows why a name may have to change first.
goals:
  - Perform capture-free substitution in proof expressions
  - Prove substitution by induction on the derivation
  - Check the formula before and after removing an introduction followed by an elimination
---

## Plug a proof into an open assumption {#capture}

Write $t[s/x]$ for replacing every free occurrence of the proof name $x$ in $t$ with $s$. Free names of $s$ must stay free at each insertion point. This is **capture-free substitution**. It is the proof-level counterpart of [substitution in a formula](../set-theory-logic/module_06_EN.html#substitution).

::: example Two possible sources of a proof nocheck
Let $t=\lambda y^P.x$ with open assumption $x:P$. Substitute the proof $s=y$ from another context where $y:P$ is open. A textual replacement yields $\lambda y^P.y$, the identity. It now returns its newly supplied argument. The original body ignored that argument.

Rename the binder to $z$ first. We get $(\lambda z^P.x)[y/x]=\lambda z^P.y$. This expression still uses the external proof $y$ whatever $z$ may be. In the context $y:P$ a binder must use a fresh name. Rename the captured identity to $\lambda z^P.z$ and compare it with $\lambda z^P.y$. Both have type $P\to P$, but only the second retains the free assumption $y$. Checking only the final formula misses the mistake.
:::

Recurse into both parts of a pair or an application and into the argument of a projection. At a binder for $x$ stop, since the occurrences below it that it binds are not free for substitution. At any other binder choose a fresh name if needed before descending into the body.

## Preserve the result {#substitution}

::: theorem Substitution lemma
If $\Gamma,x:A\vdash t:B$ and $\Gamma\vdash s:A$, then $\Gamma\vdash t[s/x]:B$.
:::

::: proof
Use induction on the first derivation, allowing any surrounding context. An assumption named $x$ is replaced by the given proof $s$. Any other assumption still appears in $\Gamma$. For pairing and application use the hypothesis on each premise and reapply the same rule. For a projection transform the single premise and project again.

For implication introduction choose the temporary name $z$ fresh for $s$ and the context. The premise has the form $\Gamma,x:A,z:C\vdash u:D$. By [weakening](module_01_EN.html#weakening) we have $\Gamma,z:C\vdash s:A$. The induction hypothesis in this larger context gives $\Gamma,z:C\vdash u[s/x]:D$. Discharge $z$. The result is precisely the required substituted abstraction, since $z$ cannot capture a free name in $s$.
:::

## Remove a detour {#beta}

Suppose the last step of a proof projects from a pair constructed one step earlier. One of the two subproofs already proves the desired conclusion. Similarly, applying a newly introduced implication to an argument can be replaced by substitution. These are **local reductions**.

$$
\begin{aligned}
\pi_1\langle s,t\rangle&\longrightarrow s,\\
\pi_2\langle s,t\rangle&\longrightarrow t,\\
(\lambda x^A.t)\,s&\longrightarrow t[s/x].
\end{aligned}
$$

The pair rules preserve the derived formula by inspection of their premises. The implication rule does so by the substitution lemma. Replacing such a subtree anywhere in a derivation leaves the rule above it applicable with the same context and result formula. Repeating along the path to the root proves preservation for a reduction at any depth.

::: compute The proof can grow
Count one node for each assumption, binder, pair, projection or application. Take the proof of $A\to A\land A$ that duplicates its argument. Pass it a chain of $n$ applications of a fixed open assumption $f:A\to A$ starting at $a:A$.
```python
def size(t):
    if isinstance(t, str):
        return 1
    if t[0] == 'lam':
        return 1 + size(t[2])
    return 1 + sum(size(child) for child in t[1:])

duplicate = ('lam', 'x', ('pair', 'x', 'x'))
arg = 'a'
for n in range(5):
    before = ('app', duplicate, arg)
    after = ('pair', arg, arg)
    print(n, size(arg), size(before), size(after))
    arg = ('app', 'f', arg)
```
```output
0 1 6 3
1 3 8 7
2 5 10 11
3 7 12 15
4 9 14 19
```
Replacing two assumption leaves by two copies of the argument increases the size for sufficiently large arguments. We have proved that these transformations preserve typing. A proof that every sequence of reductions terminates would require a separate argument.
:::

## Exercises {#exercises}

:::: exercise The first increase {#ex-2-1} ★
For which $n$ in the experiment does the reduction first make the tree larger?
::: solution
The argument has $m=2n+1$ nodes. Before reduction the size is $m+5$. Afterwards it is $2m+1$. The difference is $m-4=2n-3$, first positive at $n=2$.
```check
same(next(n for n in range(10) if 2*(2*n+1)+1>(2*n+1)+5),2)
```
:::
::::

:::: exercise A discarded argument {#ex-2-2} ★★
Reduce $(\lambda x^P.\lambda z^Q.z)\,p$ with $p:P$. Which assumption is no longer used?
::: solution nocheck
The result is $\lambda z^Q.z$. The body had no free $x$, so no copy of $p$ was inserted. The resulting expression is closed even though it remains derivable under $p:P$.
:::
::::

:::: exercise Two ways through the same expression {#ex-2-3} ★★★
For $u:P\land Q$, reduce $\pi_1((\lambda x^P.\langle x,x\rangle)(\pi_1 u))$. Is there a reduction inside the argument at the start?
::: solution nocheck
Substitution gives $\pi_1\langle\pi_1 u,\pi_1 u\rangle$, then projection gives $\pi_1 u$. The argument $\pi_1u$ cannot reduce by the stated rules because $u$ is a name. If $u$ were replaced by an explicit pair of proofs, its projection could reduce first or after duplication.
:::
::::

## Check yourself {#quiz}

```quiz
? What must be protected during substitution?
- [ ] The original spelling of every bound name.
- [ ] The number of occurrences of the replaced name.
- [x] The free names of the proof being inserted.
> Bound names can change to keep the inserted names free.

? What justifies reducing an application of a freshly formed abstraction?
- [ ] The finite size of the formula alone.
- [x] The substitution lemma.
- [ ] Commutativity of application.
> The lemma supplies the proof of the same result type.

? What has the size experiment established?
- [x] A single valid reduction can increase tree size.
- [ ] There is an infinite reduction sequence.
- [ ] No reduction sequence terminates.
> Growth of one measure only defeats that particular decreasing-measure argument.
```
