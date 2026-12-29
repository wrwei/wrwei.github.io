---
title: Common mistakes
lead: When a count of roots, embeddings or subgroups seems inconsistent, first identify what is fixed and what is allowed to move.
---

## Polynomial and degree checks {#degrees}

### Assuming that a vanishing polynomial is minimal

At $\sqrt2$ the quartic $t^4-4$ vanishes, but its factor $t^2-2$ already does. To identify the [minimal polynomial](module_01_EN.html#minimal), verify monicity, the root and irreducibility over the intended field.

### Multiplying degrees computed over the original base

Both $\sqrt2$ and $\sqrt8$ have degree two over $\mathbb Q$. Since $\sqrt8=2\sqrt2$, the second step over $\mathbb Q(\sqrt2)$ has degree one. In a [tower](module_02_EN.html#tower) change the base at each step.

### Forgetting nonreal roots

The real root $\sqrt[3]2$ generates a degree-three field. The [splitting field of the cubic](module_03_EN.html#splitting) needs the other two roots and has degree six. Listing all roots before computing the degree reveals the missing step.

### Leaving coefficients unchanged when extending an embedding

Under $\sqrt2\mapsto-\sqrt2$, the polynomial $t^2-\sqrt2$ becomes $t^2+\sqrt2$. An [extension of the map](module_04_EN.html#embeddings) must send the original root to a root of the transformed polynomial.

## Symmetries and subfields {#groups}

### Assuming every root permutation preserves the field equations

For the four roots $\pm\sqrt2,\pm\sqrt3$, no base-fixing automorphism can send $\sqrt2$ to $\sqrt3$. It must preserve the equation $x^2=2$. The [sign table](module_05_EN.html#signs) contains exactly four allowed permutations.

### Interchanging subgroup order and index

In a finite Galois extension with Galois group of order six, a subgroup of order two has a fixed field of degree **three over the base**. The extension **above** that field has degree two. Label both steps in the [correspondence](module_06_EN.html#correspondence).

### Treating setwise preservation as pointwise fixing

Complex conjugation sends $\mathbb Q(\omega)$ to itself, yet exchanges $\omega$ and $\omega^2$. It preserves the subfield as a set but is absent from its [pointwise fixing subgroup](module_07_EN.html#subgroups).

### Claiming a quotient group for every subfield

In the cubic splitting field, the subgroup fixing a single root is a transposition subgroup. It moves under conjugation by a three-cycle. The corresponding cubic subfield has no Galois quotient of this form. Check [normality](module_06_EN.html#normal) before forming $G/H$.

## Geometry {#geometry}

### Stopping at a degree test

A degree divisible by three rules out a straightedge and compass construction from zero and one. A degree of four passes this test, but the [quartic $t^4-4t+2$](module_08_EN.html#quartic) has a real root that is still impossible to construct. For a positive construction, exhibit the [tower of square roots](module_08_EN.html#sufficient) and explain how each geometric operation is carried out.
