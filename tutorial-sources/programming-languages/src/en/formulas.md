---
title: Evaluation and typing rules
lead: Check the hypotheses of a rule before using the expression below the line.
---

## Names and values {#names}

$FV(x)=\{x\}$, $FV(\lambda x.b)=FV(b)\setminus\{x\}$ and $FV(f\,a)=FV(f)\cup FV(a)$. Integer literals contribute no names. In $b[x:=v]$ replace only free occurrences, renaming any binder that would capture an incoming name.

Under call by value, first evaluate the argument to a value $v$, then reduce $(\lambda x.b)\,v$ to $b[x:=v]$. Under call by name, substitute the argument expression directly. The following rule describes call by value with lexical closures.

$$

\frac{\rho\vdash f\Downarrow(x,b,\sigma)\qquad\rho\vdash a\Downarrow u\qquad\sigma[x\mapsto u]\vdash b\Downarrow v}

{\rho\vdash f\,a\Downarrow v}.

$$

## Reconstruct a type {#types}

| Expression | Required types in $\Gamma$ | Result |
| --- | --- | --- |
| Integer literal $n$ | None | $\mathrm{Int}$ |
| $x$ | $x$ has an entry | $\Gamma(x)$ |
| $a+b$ | $a,b:\mathrm{Int}$ | $\mathrm{Int}$ |
| $\lambda x:A.b$ | $\Gamma[x\mapsto A]\vdash b:B$ | $A\to B$ |
| $f\,a$ | $f:A\to B,\;a:A$ | $B$ |
| $(a,b)$ | $a:A,\;b:B$ | $A\times B$ |
| $\mathrm{fst}\ p$ | $p:A\times B$ | $A$ |
| $\mathrm{snd}\ p$ | $p:A\times B$ | $B$ |

## Use safety at the next step {#safety}

For closed, well-typed $e$ of type $T$, progress gives a value or a possible step. If $e\to e'$, preservation gives $\varnothing\vdash e':T$. Iterate this implication over a finite run before invoking progress at its endpoint. See [Module 6](module_06_EN.html#preservation).
