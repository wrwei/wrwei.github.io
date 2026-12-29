---
title: Common mistakes
lead: Check the context of a claim before using it to justify a proof step.
---

## Assumptions and names {#names}

**Discharging by formula alone.** In a named proof $x:P$ and $y:P$ can be distinct obligations. Binding $x$ leaves uses of $y$ untouched. A proof of $P$ under $y:P$ need not be closed.

**Capturing a free name.** Before substituting $y$ for $x$ in $\lambda y^P.x$, rename the binder. Otherwise an external proof silently becomes a bound argument.

**Generalising a special case.** From $P(a)\Rightarrow P(a)$ one cannot infer $P(a)\Rightarrow\forall x\,P(x)$. Check freshness against the entire conclusion.

## Search and semantics {#search}

**Closing one child.** A two-premise rule needs both proofs. One refutation is enough to reject the parent. Count children before comparing them in pairs.

**Applying propositional bounds to first-order search.** Repeated instantiation can enlarge a branch. Check which measure actually decreases at each step.

**Reading absence of evidence as negation.** In the ordered models of Module 6, a world forces $\neg P$ only if no extension forces $P$. A world can force neither formula.
