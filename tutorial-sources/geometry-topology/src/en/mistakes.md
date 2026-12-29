---
title: Common mistakes
lead: A small counterexample often isolates exactly which condition a proof needs.
---

## Measuring shapes {#geometry}

### Certifying a rigid motion by area alone {#area}

The [shear](module_01_EN.html#orientation) $(x,y)\mapsto(x+y,y)$ has determinant one yet sends $(0,1)$ to $(1,1)$, increasing its distance from zero. For an affine map check the orthogonality of the linear part.

### Reading length from the trace {#trace}

The same unit circle can be traversed once or twice. A [change of clock](module_02_EN.html#length) by an increasing bijection preserves length. Adding another traversal changes it. Check regularity separately before dividing by speed to obtain curvature.

### Assuming the open unit ball is always round {#ball}

The [maximum metric](module_03_EN.html#metric) gives an axis-aligned square in the plane. For the discrete metric, the open unit ball is a singleton. Increasing the radius beyond one makes that ball the entire space. State the metric before drawing a ball.

## Testing sets and maps {#topology}

### Treating open and closed as opposites {#relative}

In $\R$, $[0,1)$ is neither open nor closed. In the [subspace](module_04_EN.html#relative) $[0,2]$ it is open. In itself it is both open and closed. Always specify the ambient space.

### Using a minimum of infinitely many positive radii {#intersection}

The radii $1/n$ have no positive common lower bound. The [intersection](module_04_EN.html#open) of the open intervals $(-1/n,1/n)$ for all positive integers is a single point.

### Assuming a continuous bijection has a continuous inverse {#inverse}

The circular [angle coordinate](module_05_EN.html#homeomorphism) jumps at the seam. Compactness of the domain together with a metric on the target would guarantee continuity of the inverse. The half-open parameter interval lacks compactness.

### Replacing every cover with one convenient cover {#compactness}

Every space has a cover consisting of the space itself. To prove [compactness](module_06_EN.html#covers), start with an arbitrary open cover. To disprove it, give one open cover and show that every finite selection misses some point.

### Splitting a set into pieces that touch {#separation}

The sets $[0,1/2]$ and $(1/2,1]$ are disjoint and cover $[0,1]$, but the first lacks a relative neighbourhood of $1/2$ inside itself. A [separation](module_07_EN.html#separation) needs both pieces to be relatively open.

### Counting vertices before gluing {#gluing}

A square's four corners represent one point after the [torus identifications](module_08_EN.html#torus). Label the corners and edges, follow each identification and count equivalence classes. Check that face interiors really are disks before applying the formula.
