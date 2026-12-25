---
title: "The geometry of attention: scaling and rotary positions"
part: 7
minutes: 85
needs: Module 4, dot products, and complex numbers with Euler's formula
lead: See why attention divides its scores by the square root of the head width, and how rotating vectors tells attention how far apart two tokens are.
goals:
  - Show that the dot product of two random vectors with independent unit-variance entries has variance $d_k$, and why dividing by $\sqrt{d_k}$ keeps the softmax away from saturation
  - Write the rotation of a coordinate pair as multiplication by $e^{\mathrm i\varphi}$, and show that rotating queries and keys by their positions makes their dot product depend only on the offset
  - Compute the RoPE frequencies $\theta_i=b^{-2i/d_k}$ and their wavelengths, and say what interpolating the positions changes
---

## How large is a dot product? {#scale}

Attention compares a query $q$ with each key $k$ through the dot product $q\cdot k=\sum_{i=1}^{d_k}q_ik_i$, and turns the scores into weights with a softmax over the keys. Suppose the entries of $q$ and $k$ are independent, with mean 0 and variance 1. Each product $q_ik_i$ then has mean 0 and variance $\mathbb E[q_i^2]\,\mathbb E[k_i^2]=1$, and the $d_k$ products are independent, so their variances add:
$$
\operatorname{Var}(q\cdot k)=d_k.
$$
The standard deviation is $\sqrt{d_k}$: 8 for a head of width 64, and 11.3 for width 128. Scores that far apart make the softmax nearly one-hot, and then its gradient nearly vanishes. For probabilities $p$ computed from scores $\ell_1,\dots,\ell_n$, $\ln p_i=\ell_i-\ln\sum_me^{\ell_m}$, so $\partial p_i/\partial\ell_j=p_i(\delta_{ij}-p_j)$, where $\delta_{ij}$ is 1 if $i=j$ and 0 otherwise. Every entry tends to zero as one $p_i$ tends to 1. Attention weights the values by $p$, so gradients reach the scores only through this Jacobian. Dividing by $\sqrt{d_k}$ restores unit variance whatever the head width:
$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^{\mathsf T}}{\sqrt{d_k}}\right)V.
$$
The assumptions describe initialisation. Training can make the scores larger, so the factor sets the softmax's starting temperature, not a limit on it. The same calculation sets the scale of initial weights. A unit that sums $n$ inputs with mean 0 and variance 1, using weights drawn independently with mean 0 and variance $1/n$, keeps unit variance.

::: example Two keys
Two scores 8 apart, one typical standard deviation at $d_k=64$, give softmax probabilities $0.9997$ and $0.0003$, and the derivative $p(1-p)$ of the larger one is about $0.0003$. Scaled by $1/8$ they are 1 apart: probabilities $0.731$ and $0.269$, and a derivative of $0.197$, about six hundred times larger.
```check
p8 = 1/(1 + exp(-8))
rounds(p8, "0.9997")
rounds(1 - p8, "0.0003")
rounds(p8*(1 - p8), "0.0003")
p1 = 1/(1 + exp(-1))
rounds(p1, "0.731")
rounds(1 - p1, "0.269")
rounds(p1*(1 - p1), "0.197")
rounds(p1*(1 - p1)/(p8*(1 - p8)), "586")
rounds(sqrt(128), "11.3")
```
:::

## Rotations encode offsets {#rope}

Rotary position embedding (RoPE) adds nothing to the input. Inside each attention layer it splits the query and the key into coordinate pairs $(x_{2i},x_{2i+1})$ and rotates pair $i$ by an angle proportional to the token's position: by $t\theta_i$ for a query at position $t$, by $s\theta_i$ for a key at position $s$. Write a pair as the complex number $z=x_{2i}+\mathrm i\,x_{2i+1}$. Two facts do the work. Rotation by $\varphi$ is multiplication by $e^{\mathrm i\varphi}=\cos\varphi+\mathrm i\sin\varphi$, and the two-dimensional dot product of pairs $a$ and $b$ is $\operatorname{Re}(a\bar b)$. The first holds because $(x+\mathrm iy)e^{\mathrm i\varphi}=(x\cos\varphi-y\sin\varphi)+\mathrm i(x\sin\varphi+y\cos\varphi)$, which is the rotation matrix applied to $(x,y)$. The second holds because $\operatorname{Re}\big((a_1+\mathrm ia_2)(b_1-\mathrm ib_2)\big)=a_1b_1+a_2b_2$. So pair $i$ contributes
$$
\operatorname{Re}\!\big(z_q e^{\mathrm it\theta_i}\,\overline{z_k e^{\mathrm is\theta_i}}\big)=\operatorname{Re}\!\big(z_q\bar z_k\,e^{\mathrm i(t-s)\theta_i}\big)
$$
to the score, which depends on the positions only through the offset $t-s$. Rotations preserve lengths, so the scale of the scores does not change.

The frequencies are $\theta_i=b^{-2i/d_k}$ for $i=0,\dots,d_k/2-1$, with base $b=10{,}000$ in many models. They fall geometrically from 1 to nearly $1/b$. Pair $i$ completes a turn every $2\pi/\theta_i$ tokens: the fast pairs tell neighbouring tokens apart, and the slow pairs vary over thousands of tokens.

A model trained on contexts of length $L$ has only seen angles up to $L\theta_i$. At longer offsets the slow pairs reach angles it never saw. **Position interpolation** divides every position by a factor $\kappa=L_{\rm new}/L$, which keeps all angles in the trained range but shrinks the angle between neighbouring tokens by the same factor; a short fine-tuning run then adapts the model. Raising the base instead slows mainly the slow pairs.

::: example Four pairs
For $d_k=8$ and $b=10{,}000$ the frequencies are $1$, $0.1$, $0.01$ and $0.001$, with wavelengths of $6.3$, $63$, $628$ and $6{,}283$ tokens. For one pair with $\theta=1$ and $q=k=(1,0)$, positions $(t,s)=(5,3)$ and $(12,10)$ both give the score $\cos2\approx-0.416$.
```check
th = [Integer(10000)**(-Rational(2*i, 8)) for i in range(4)]
same(th, [1, Rational(1,10), Rational(1,100), Rational(1,1000)])
rounds(2*pi/th[0], "6.3")
rounds(2*pi/th[1], "63")
rounds(2*pi/th[2], "628")
rounds(2*pi/th[3], "6283")
a = symbols('a', real=True)
same(expand_complex(exp(I*5*a)*conjugate(exp(I*3*a))), expand_complex(exp(I*12*a)*conjugate(exp(I*10*a))))
rounds(cos(2), "-0.416")
```
:::

::: widget name=rope
Start with $d_k=16$ and move the offset. The first dial spins once every six tokens while the last barely moves. Then set the interpolation factor to 4. Which wavelengths change, and what happens to the score of two neighbouring tokens?
:::

::: compute Only the offset matters
Rotate a random query and key, both with $d_k=8$, by their positions, and print the score for three pairs of positions with offset 2, then the wavelengths.
```python
import cmath
import random
from math import pi

random.seed(3)
d_k, base = 8, 10_000
theta = [base ** (-2 * i / d_k) for i in range(d_k // 2)]
q = [complex(random.gauss(0, 1), random.gauss(0, 1)) for _ in theta]
k = [complex(random.gauss(0, 1), random.gauss(0, 1)) for _ in theta]

def score(t, s):
    rotated_q = [z * cmath.exp(1j * t * th) for z, th in zip(q, theta)]
    rotated_k = [z * cmath.exp(1j * s * th) for z, th in zip(k, theta)]
    return sum((a * b.conjugate()).real for a, b in zip(rotated_q, rotated_k))

for t, s in ((2, 0), (7, 5), (1002, 1000)):
    print(f"t={t}, s={s}: {score(t, s):.6f}")
print("wavelengths:", [round(2 * pi / th, 1) for th in theta])
```
```output
t=2, s=0: -2.198249
t=7, s=5: -2.198249
t=1002, s=1000: -2.198249
wavelengths: [6.3, 62.8, 628.3, 6283.2]
```
:::

## In the AI series {#ai}

[Module 6](../ai/module_06_EN.html#s2) of the AI series derives the scale in "Why the scores are scaled". [Its section on position](../ai/module_06_EN.html#s6) proves the offset property of RoPE, works the frequencies in "What the frequencies do" and compares ways of extending a trained context; [Lab 2](../ai/module_06_EN.html#lab2) checks RoPE numerically. [Module 8](../ai/module_08_EN.html#s7) returns to growing attention logits in "QK-norm and attention-logit growth".

[Module 17 of the Foundation Models and Pre-training series](../llm/module_17_EN.html#positions) trains a small decoder with RoPE in place of learned positions, and [its Module 19](../llm/module_19_EN.html#extend) works out which pairs a long context pushes past the angles seen in training.

## Exercises {#exercises}

:::: exercise A wider head {#ex-15-1} ★
For $d_k=128$, what is the standard deviation of $q\cdot k$ under the assumptions of the first section, and what is the variance after the division by $\sqrt{d_k}$?
::: solution
The variance is $128$ and the standard deviation $\sqrt{128}\approx11.3$. After the division the variance is $128/128=1$.
```check
rounds(sqrt(128), "11.3")
same(Integer(128)/sqrt(128)**2, 1)
```
:::
::::

:::: exercise Rotate by hand {#ex-15-2} ★★
One pair has $\theta=\pi/2$ and $q=k=(1,0)$. Rotate the query at position $t=3$ and the key at position $s=1$, and compute their dot product. Compare it with the score at positions $(t,s)=(2,0)$.
::: solution
The query turns by $3\pi/2$ to $(0,-1)$ and the key by $\pi/2$ to $(0,1)$, so the dot product is $-1$. At positions $(2,0)$ the query turns by $\pi$ to $(-1,0)$ and the key stays at $(1,0)$: again $-1$, since the offset is 2 in both cases.
```check
R = lambda ang: Matrix([[cos(ang), -sin(ang)], [sin(ang), cos(ang)]])
v = Matrix([1, 0])
same(R(3*pi/2)*v, Matrix([0, -1]))
same(R(pi/2)*v, Matrix([0, 1]))
same((R(3*pi/2)*v).dot(R(pi/2)*v), -1)
same((R(pi)*v).dot(R(0)*v), -1)
```
:::
::::

:::: exercise Which pairs turn {#ex-15-3} ★★★
With $d_k=128$ and $b=10{,}000$, which pairs complete at least one full turn within 4,096 tokens? What changes with interpolation factor $\kappa=4$?
::: solution
Pair $i$ completes a turn within 4,096 tokens when $2\pi/\theta_i\le4096$, that is $10000^{2i/128}\le4096/(2\pi)\approx651.9$. This holds for $2i/128\le\ln651.9/\ln10000\approx0.704$, so for $i\le45$: 46 of the 64 pairs. With $\kappa=4$ every wavelength is four times longer. The condition becomes $10000^{2i/128}\le1024/(2\pi)\approx163.0$, which holds for $i\le35$, so 36 pairs. What interpolation buys is the longer context: over 16,384 tokens the angles are exactly those of the 4,096 trained tokens, the same 46 pairs turn, and no pair meets an unseen angle. The price is that neighbouring tokens are four times closer in every pair.
```check
limit1 = 4096/(2*pi)
rounds(limit1, "651.9")
rounds(log(limit1)/log(10000), "0.704")
holds(Integer(10000)**(Rational(2*45, 128)) <= limit1)
holds(Integer(10000)**(Rational(2*46, 128)) > limit1)
limit4 = 1024/(2*pi)
rounds(limit4, "163.0")
holds(Integer(10000)**(Rational(2*35, 128)) <= limit4)
holds(Integer(10000)**(Rational(2*36, 128)) > limit4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why are attention scores divided by $\sqrt{d_k}$?
- [ ] To make the keys unit vectors
- [x] The dot product of two random vectors with independent unit-variance entries has variance $d_k$, and the division restores unit variance
- [ ] To make the softmax probabilities sum to one
> Without it, wide heads give scores spread so far apart that the softmax saturates.

? Why does RoPE make the score depend only on $t-s$?
- [x] Rotating the query by $t\theta$ and the key by $s\theta$ multiplies $z_q\bar z_k$ by $e^{\mathrm i(t-s)\theta}$
- [ ] It adds the offset to the input
- [ ] It rotates the values as well
> $z_qe^{\mathrm it\theta}\,\overline{z_ke^{\mathrm is\theta}}=z_q\bar z_k\,e^{\mathrm i(t-s)\theta}$.

? Which pairs have the longest wavelengths?
- [ ] The first pairs, with $i$ small
- [x] The last pairs, with $i$ close to $d_k/2$
- [ ] All pairs share one wavelength
> $\theta_i=b^{-2i/d_k}$ falls as $i$ grows, so $2\pi/\theta_i$ grows.
```
