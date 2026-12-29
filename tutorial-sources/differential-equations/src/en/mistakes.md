---
title: Common mistakes
lead: Check a proposed solution against the original equation, its data and the interval it claims to cover.
---

## Solving and matching {#solving}

### Dividing by a possible zero {#division}

Dividing $u'=u(1-u)$ by $u(1-u)$ removes both constant solutions. If $u(0)=1$ the answer is precisely one of them. List [equilibria](module_01_EN.html#separation) first.

### Resetting the state after a switch {#switch}

At the instant the [heater](module_02_EN.html#forcing) switches off, the forcing changes to zero and the temperature stays at the value already reached. Start the next interval from that value and measure elapsed time from the switch.

### Counting a repeated exponential twice {#roots}

For $x''+4x'+4x=0$, two multiples of $e^{-2t}$ together give just one free coefficient. Use $te^{-2t}$ for the [second solution](module_03_EN.html#damping).

## Stability and boundaries {#stability}

### Exponentiating each matrix entry {#matrix}

The [matrix exponential](module_04_EN.html#exponential) of the zero matrix is the identity. Entrywise exponentiation would give ones everywhere. Check $M(0)=I$ and $M'(t)=AM(t)$ for any proposed expression for $e^{At}$.

### Calling every zero eigenvalue unstable {#zero}

For $x'=-x^3$ the origin attracts, although the derivative there is zero. Use the [phase line](module_05_EN.html#linearisation) to see the sign on either side.

### Counting conditions without checking compatibility {#boundary}

For $u''+u=0$ and $u(0)=0$, every solution has $u(\pi)=0$. A second boundary value of 1 is impossible. A second value of zero leaves the amplitude free. See the [boundary problem](module_06_EN.html#eigenvalues).

## Fields {#fields}

### Using a positive heat exponent {#growth}

A sine wave has negative second derivative wherever its value is positive. For $u_t=\kappa u_{xx}$ its amplitude therefore decays as $e^{-\kappa k^2 t}$. Check a [single mode](module_07_EN.html#separation) before fitting a whole series.

### Forgetting the initial velocity {#velocity}

Both $u=0$ and $u=\sin x\sin t$ solve $u_{tt}=u_{xx}$ with fixed ends at 0 and $\pi$ and zero initial displacement. Their [initial velocities](module_08_EN.html#standing) differ. A photograph of a string cannot determine its entire future motion.
