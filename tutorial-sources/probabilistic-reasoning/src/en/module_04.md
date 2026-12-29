---
title: Eliminate hidden variables one at a time
part: 2
minutes: 65
needs: The fork and the wetness table from Modules 2 and 3
lead: The gate reports umbrellas and the paving stones are wet. Before opening the microphone file, predict whether it contains tapping. Two hidden variables stand between the evidence and the answer.
goals:
  - Restrict factors to the observed entries
  - Carry out variable elimination and recover the probability of the evidence
  - Compare two elimination orders with full enumeration
---

## Decide what to retain {#scope}

Combine the models. The arrows out of rain go to $U,D,W$. The sprinkler also points to $W$. The prior factors are independent, and for fixed parents the three observations are generated independently. In particular, the sprinkler has no effect on the hall microphone in this model. Our query is $P(D\mid u,w)$. Keep $D$ as a variable, fix $U=W=1$ and eliminate $R,S$.

A **factor** is a table of numbers indexed by variables called its scope. Restrict a table by selecting the rows consistent with the evidence and dropping the fixed indices. The remaining entries need not sum to one. For example, the umbrella likelihoods add to 0.9 across the two rain states. Each refers to a different conditioning event.

| Original table | Scope after restriction | Entries left |
| --- | --- | --- |
| $P(R)$ | $R$ | 2 |
| $P(S)$ | $S$ | 2 |
| $P(U\mid R)$ | $R$ | 2 |
| $P(W\mid R,S)$ | $R,S$ | 4 |
| $P(D\mid R)$ | $D,R$ | 4 |

## Multiply matching rows, then sum {#multiply}

To eliminate a variable, gather **all** factors mentioning it. Multiply entries that agree on their shared indices. Sum this product over the chosen variable and replace the gathered factors by the result. Leave the other factors alone. This is the distributive law applied repeatedly. It lets a small result serve several later calculations.

Start with $S$. Only its prior and the wetness likelihood mention it. The message left for each rain state is $g(R)=\sum_S P(S)P(w\mid R,S)$. For no rain, $0.75(0.05)+0.25(0.60)=0.1875$. For rain the same calculation gives 0.8375.

Combine this with the rain prior and umbrella likelihood. In order of increasing rain state the masses $P(R,u,w)$ are $(0.015,0.134)$. Their sum is the probability of our evidence, 0.149. We can already read off $P(r\mid u,w)=134/149$. To eliminate $R$, include the microphone table too. The tapping mass is $0.015(0.25)+0.134(0.75)=0.10425$. Divide by 0.149 to obtain $417/596$, about 70%.

## What does the order cost? {#orders}

Eliminating the sprinkler first requires a product over $R,S$, then one over $D,R$. Each product has four entries if materialised. Eliminating rain first brings $S,D$ together through the wetness and microphone tables. The product over $R,S,D$ has eight entries, and the message left for $S,D$ has four. Both methods give the same answer. For a dense product of $k$ binary variables the size is $2^k$, so inspect the largest intermediate scope before allocating a table.

::: compute Compare unnormalised answers from three routes
```python
from fractions import Fraction as F
from itertools import product

bits = (0, 1)
rain = [F(4, 5), F(1, 5)]
spray = [F(3, 4), F(1, 4)]
gate = [F(1, 10), F(4, 5)]
wet = [[F(1, 20), F(3, 5)], [F(4, 5), F(19, 20)]]
tap = [[F(3, 4), F(1, 4)], [F(1, 4), F(3, 4)]]

g = [sum(spray[s]*wet[r][s] for s in bits) for r in bits]
mass = [rain[r]*gate[r]*g[r] for r in bits]
first_s = [sum(mass[r]*tap[r][d] for r in bits) for d in bits]

h = {(s, d): sum(rain[r]*gate[r]*wet[r][s]*tap[r][d]
                 for r in bits) for s, d in product(bits, repeat=2)}
first_r = [sum(spray[s]*h[s, d] for s in bits) for d in bits]

direct = [0, 0]
for r, s, d in product(bits, repeat=3):
    direct[d] += rain[r]*spray[s]*gate[r]*wet[r][s]*tap[r][d]
assert direct == first_r == first_s
z = sum(direct)
assert z == sum(mass) == F(149, 1000)
print(*g)
print(z, mass[1]/z)
print(*(x/z for x in direct))
```
```output
3/16 67/80
149/1000 134/149
179/596 417/596
```
Rows of `tap` follow rain state and columns follow the microphone report, both starting at zero. Checking the unnormalised vectors catches a factor accidentally dropped from every entry. A comparison after normalisation could hide that error. If the evidence has zero mass, stop before division.
:::

## Exercises {#exercises}

:::: exercise Read the sprinkler message {#ex-4-1} ★
Reconstruct $g(1)$ from the two rainy rows in [Module 3](module_03_EN.html). Why avoid a simple average?
::: solution
The sprinkler runs in a quarter of intervals independently of rain. The weighted value is $0.75(0.80)+0.25(0.95)=0.8375$. A simple average assigns equal prior weight to the timer states.
```check
same(Rational(3*80+95,400),Rational(8375,10000))
```
:::
::::

:::: exercise Eliminate an unobserved leaf {#ex-4-2} ★★
For a query about rain alone, how much does summing out the unobserved microphone change each rain mass?
::: solution
Each microphone row sums to one, $0.75+0.25=1$. Both masses stay the same. Selecting only the silent column would add new evidence.
```check
same([Rational(3,4)+Rational(1,4),Rational(1,4)+Rational(3,4)],[1,1])
```
:::
::::

:::: exercise Query the log instead {#ex-4-3} ★★★
Find $P(s\mid u,w)$ and explain why it differs from the sprinkler prior.
::: solution
With the sprinkler on, the dry-weather term is $0.8(0.25)(0.1)(0.6)=0.012$ and the rainy term is 0.038. Divide their sum by 0.149 to get $50/149$. Wetness supplies evidence about the timer even though it was set independently of rain.
```check
same(Rational(12+38,149),Rational(50,149))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which variables index the wetness likelihood after observing wet stones?
- [ ] $W$
- [x] $R,S$
- [ ] $D,U$
> Fixing the child leaves both parents free.

? How many entries does the first message have if rain is eliminated first?
- [x] 4
- [ ] 8
- [ ] 2
> The sum over rain leaves one entry per sprinkler and microphone pair.

? What must the two joint masses for the microphone outcomes add to?
- [ ] 1
- [ ] 0.10425
- [x] 0.149
> Their sum removes the unobserved report and leaves the evidence probability.
```
