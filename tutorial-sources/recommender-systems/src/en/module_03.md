---
title: Can two numbers describe a sketchbook?
part: 2
minutes: 60
needs: Dot products, squares and the save matrix from Module 1
lead: Replace a large table of pairwise similarities with a short vector for every member and every card. Train both sides and inspect why a negative score can still win.
goals:
  - Compute scores from a low-rank factorisation
  - Give unobserved interactions less influence than saves
  - Check a simultaneous update and interpret the fitted scores
---

## Learn a common space {#factors}

Give member $u$ a vector $p_u$ and card $i$ a vector $q_i$, each with $d$ coordinates. Score the pair by $\hat r_{ui}=p_u^\top q_i$. Stacking vectors as rows of matrices P and Q gives the whole predicted matrix $PQ^\top$. Its rank is at most $d$ because every column is a combination of the same $d$ columns of P. **Matrix factorisation** learns the two collections of vectors from interactions. [Google’s worked introduction](https://developers.google.com/machine-learning/recommendation/collaborative/matrix) provides another view of this geometry.

With nine members, six cards and two coordinates, there are $2(9+6)=30$ factor values for 54 possible scores. A change to a card vector can alter scores for many members. The coordinates are latent. Swapping the two coordinates on both sides preserves all dot products, so naming the first coordinate “architecture” requires more evidence.

## Why train on blanks at all? {#loss}

Suppose the fit term includes only observed saves, all of which have target one. Assign $(1,0)$ to every member and every card. This gives zero fitting error on the saves and exactly the same score to every unseen card. The data term has failed to reward discrimination. For explicit ratings with varied values a loss over rated pairs alone can be meaningful.

For this exercise take $y=R_{ui}$ and confidence weight $w=1+3y$. Every pair appears, with weight four for a save and one for a blank. The weights are a modelling choice. They let a low target exert some pressure on unseen cards without claiming a measured dislike. For one pair with vectors p and q, add this term to the objective

$$
\ell=\tfrac12 w(y-p^\top q)^2+\tfrac{\lambda}{2}(\lVert p\rVert^2+\lVert q\rVert^2).
$$

The squared lengths penalise large factors. The lab applies regularisation **per pair**, so each member pays it six times and each card nine times per pass. This is one small weighted model inspired by [implicit-feedback factorisation](https://yifanhu.net/PUB/cf.pdf). The lab deliberately visits all 54 entries. A large catalogue would make this dense loop costly.

## Check the two updates by hand {#update}

Let $g=w(y-p^\top q)$. Increasing $p_k$ by a small amount changes the dot product at rate $q_k$. The corresponding slope of the loss is $-gq_k+\lambda p_k$. Take a step of size $\eta$ against that slope and apply the symmetric rule to q. Use the **old** vectors for both calculations.

$$
p'=p+\eta(gq-\lambda p),\qquad q'=q+\eta(gp-\lambda q).
$$

For a save with $p=(1,0.5)$, $q=(0,1)$, $\lambda=0.1$ and $\eta=0.1$, the old dot product is 0.5 and $g=2$. The next vectors are $(0.99,0.695)$ and $(0.2,1.09)$. Starting both sides at zero would give no change even on a save.

## Fit all 54 cells {#train}

::: compute Run one hundred passes with a fixed initialisation
```python
from random import Random

saves = ['A', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
cards = 'ABCDEF'
pairs = [(u, i, int(i in row)) for u,row in enumerate(saves) for i in cards]
ridge = 0.1

def dot(p, q):
    return sum(x*y for x,y in zip(p, q))

def step(p, q, y, rate):
    g = (1+3*y) * (y-dot(p,q))
    new_p = [x + rate*(g*z - ridge*x) for x,z in zip(p,q)]
    new_q = [z + rate*(g*x - ridge*z) for x,z in zip(p,q)]
    return new_p, new_q

p, q = step([1,0.5], [0,1], 1, 0.1)
assert [round(x,3) for x in p+q] == [0.99, 0.695, 0.2, 1.09]
rng = Random(4)
def vector():
    return [rng.uniform(-0.2,0.2) for _ in range(2)]

members = [vector() for _ in saves]
items = {i: vector() for i in cards}

def loss():
    total = 0
    for u,i,y in pairs:
        p,q = members[u], items[i]
        total += (1+3*y)*(y-dot(p,q))**2 + ridge*(dot(p,p)+dot(q,q))
    return total/2

start = loss()
for epoch in range(100):
    rate = 0.04/(1+epoch/50)
    for u,i,y in pairs:
        members[u], items[i] = step(members[u], items[i], y, rate)

print(round(start,3), round(loss(),3))
for u in (0,3,6,7,8):
    scores = {i:dot(members[u], items[i]) for i in cards if i not in saves[u]}
    order = sorted(scores, key=lambda i: (-scores[i], i))
    print(u+1, [(i,round(scores[i],3)) for i in order[:2]])
print('7', [(i, round(dot(members[6], items[i]), 3)) for i in cards])
assert loss() < start
assert step([0,0],[0,0],1,0.1) == ([0,0],[0,0])
```
```output
38.085 8.22
1 [('B', 0.61), ('E', 0.369)]
4 [('B', 0.706), ('F', 0.35)]
7 [('B', -0.019), ('A', -0.064)]
8 [('D', 0.654), ('B', 0.056)]
9 [('D', 0.653), ('B', 0.057)]
7 [('A', -0.064), ('B', -0.019), ('C', 1.076), ('D', 0.774), ('E', -0.171), ('F', 0.943)]
```
The first line compares the objective before and after training. The last line shows all six scores for member 7 before filtering. Every positive score belongs to a card already saved, C, D or F. Of the three remaining cards B and A have the least negative scores. Dot products can fall outside the interval from zero to one. Members 8 and 9 have identical histories but slightly different scores after finite training from different initial vectors. The two lists agree. A smaller training objective alone tells us little about next week’s saves.
:::

## Exercises {#exercises}

:::: exercise Count parameters {#ex-3-1} ★
For 50 members, 20 cards and three coordinates per vector, compare the number of factor values with the number of possible scores. Ignore biases.
::: solution
The vectors require $3(50+20)=210$ values. The dense score table contains $50\times20=1000$ entries. This comparison concerns dense scores. The sparse event log may occupy less space than either.
```check
same((3*(50+20),50*20),(210,1000))
```
:::
::::

:::: exercise Change a save to a blank {#ex-3-2} ★★
Repeat the hand calculation with $y=0$. What is the new first coordinate of q?
::: solution
Now the weight is one and $g=-0.5$. The old first coordinate of q is zero, so its penalty contributes nothing on this coordinate. We get $0+0.1(-0.5)(1)=-0.05$.
```check
same(Rational(1,10)*(-Rational(1,2)),-Rational(1,20))
```
:::
::::

:::: exercise Expose an in-place update {#ex-3-3} ★★★
For the original save, a programmer computes q’s first coordinate using the new p but the old g. What number exposes the bug?
::: solution
They obtain $0.1\times2\times0.99=0.198$ where the simultaneous step gives 0.2. Both numbers look plausible, so keep the one-pair example as a test.
```check
same(Rational(1,10)*2*Rational(99,100),Rational(198,1000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why avoid an all-zero initialisation?
- [x] Both factor gradients vanish there.
- [ ] It produces a perfect ranking.
- [ ] It doubles the number of parameters.
> The data update on each side is proportional to the other vector.

? What can a negative score mean here?
- [ ] The member explicitly rejected the card.
- [ ] The save probability is negative.
- [x] A dot product is below zero.
> The model supplies a ranking score with no probability constraint.

? How often does one card incur its regulariser in a pass?
- [ ] Once
- [x] Nine times
- [ ] Six times
> The card is paired with all nine members.
```
