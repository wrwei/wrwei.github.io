---
title: Common mistakes
lead: Try these small counterexamples before using an algebraic shortcut in a proof.
---

## Groups and their actions {#groups}

### Swapping a pair of factors {#order}

Associativity changes parentheses. To exchange $a$ and $b$ you need $ab=ba$ for that pair. On the [triangle](module_01_EN.html#triangle), $rs$ sends $0$ to $1$ and $sr$ sends it to $2$.

### Using closure under addition alone {#closure}

The nonnegative integers contain zero and are closed under addition but lack an additive inverse for $1$. For a nonempty subset of an additive abelian group, use the [difference test](module_02_EN.html#test).

### Reversing Lagrange’s theorem {#divisibility}

Every element order divides the order of a finite group. A divisor of the group order need not occur as the order of any element. In the [bit-pair group](module_03_EN.html#lagrange) the order of the group is four while every nonidentity element has order two.

### Ignoring the representative {#representatives}

The integers $0$ and $12$ represent one reading on a twelve-mark clock. Their remainders modulo five differ. A [map on classes](module_04_EN.html#maps) needs to give the same answer for both representatives.

### Dividing by all the symmetries {#orbits}

On a four-mark dial, $1111$ has one orientation and $1000$ has four. Count distinct images with [orbit–stabiliser](module_05_EN.html#stabiliser), or average fixed-point counts to count all orbits.

## Multiplication and polynomials {#rings}

### Cancelling a nonzero zero divisor {#cancel}

Modulo twelve, $4\cdot2=4\cdot5$ although $2\ne5$. [Module 6](module_06_EN.html#units) shows why you can reduce the modulus to three when cancelling four here.

### Checking only products within the ideal {#ideal}

Diagonal pairs stay diagonal when multiplied together. Multiplication by $(1,0)$ takes $(1,1)$ off the diagonal, so this set fails the [ideal condition](module_07_EN.html#ideals).

### Treating every root-free polynomial as irreducible {#roots}

The polynomial $(t^2+1)(t^2+2)$ has no rational root but is already factored over the rationals. For [degrees two and three](module_08_EN.html#irreducible) every proper factorisation includes a linear factor, so a root test suffices there.

### Forgetting the coefficient field {#field}

Over $\Q$, the quotient by $(t^2-2)$ is a field. Over $\R$ the classes of $t-\sqrt2$ and $t+\sqrt2$ are nonzero and their product is zero. Check the [field criterion](module_08_EN.html#irreducible) using factors with coefficients in the chosen field.
```check
same((4*2)%12,(4*5)%12)
same((t-sqrt(2))*(t+sqrt(2)),t**2-2)
```
