---
title: Translation rules and costs
lead: Check a local calculation against the exact machine and grammar used in the lesson.
---

## Input and scope {#frontend}

A scanned span $[i,j)$ has length $j-i>0$. Consecutive spans can have gaps only where characters were deliberately ignored. The [parser](module_02_EN.html#grammar) folds sums left, with every operand already a complete product. For `let x = a in b` check $a$ under $\Gamma$ and $b$ under $\Gamma[x\mapsto s]$ with a fresh logical slot $s$.

## Resources and data flow {#resources}

For a retained instruction defining $d$ and reading the names $U$, the live set immediately before it is $(L_{\rm after}\setminus\{d\})\cup U$. At a branch, take the union of the sets of names needed on its outgoing edges. Treat phi inputs as edge uses. A dead, pure, total instruction can be removed with no contribution to these needs.

Under the [register model](module_06_EN.html#model) each leaf needs one register. For child requirements $L,R$ the minimum peak equals $\max(L,R)$ if they differ and $L+1$ if they agree. Compute the child with the greater register requirement first. Preserve logical operand positions.

## Project machine {#stack}

| Instruction | Minimum height | Height change |
| --- | --- | --- |
| `push`, `load` | 0 | $+1$ |
| `store`, `jz` | 1 | $-1$ |
| `+`, `-`, `*` | 2 | $-1$ |
| `jmp` | 0 | 0 |

The code for each expression leaves one extra stack value. A `load` also requires that its slot has been initialised on every path that reaches it. After a conditional test pops its value, either arm starts at the original height. Both arms must end at the same height.
