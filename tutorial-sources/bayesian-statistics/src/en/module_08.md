---
title: Predicting defects in a new batch
part: 3
minutes: 135
needs: Modules 2 and 4–7, beta–binomial probabilities and basic logarithms
lead: Make a screening decision for a batch that has never been inspected. Compare models on a prespecified loss, test sensitivity to the hyperprior and score the predictions on an untouched batch.
goals:
  - Carry a prediction from a written observation plan to an implementable decision
  - Check a hierarchical replication and measure decision sensitivity
  - Use a proper predictive score and interpret the limits of one held-out result
---

## The decision before any new data {#brief}

The workshop will receive one new batch. Define $J$ as the number of defective items among twenty selected by the same fixed protocol as before. An optional screening step costs one unit. If screening is omitted and $J\ge5$, the workshop incurs a loss of ten units. Screening prevents this loss completely. Assume the defect count is eventually measured independently of that decision, for example by a separate quality audit using the original condition of each item. All numbers and records are synthetic.

The training counts are $y=(0,1,0,2,0,8,1,4)$. No batch has been omitted, all eight have twenty observations, and the future batch is assumed to follow the same production process. Before revealing the ninth count, record for each candidate model the entire distribution of $J$, its mean, the tail probability $q=P(J\ge5\mid y)$ and the resulting action. For scoring, use the negative logarithm of the probability given to the actual ninth count.

::: example Where the decision changes
The expected loss of screening is one. The expected loss of skipping is $10q$. Thus the critical probability is $q_*=0.1$. For $q>q_*$ screen, for $q<q_*$ skip and at equality either action is optimal. At a forecast probability of $0.18$, failing to screen incurs an expected extra loss of $0.8$. At $0.05$, screening incurs an expected extra loss of $0.5$. These differences are conditional on the forecast law being used.
```check
same(10*Rational(18,100)-1,Rational(4,5))
same(1-10*Rational(5,100),Rational(1,2))
```
:::

## Compare two ways to share information {#candidates}

The **pooled model** uses one common defect probability for every batch and the prior $\operatorname{Beta}(1,9)$. Its posterior is $\operatorname{Beta}(17,153)$, so $J$ has a beta–binomial law with twenty trials and these two updated shapes. By the [predictive variance formula](module_02_EN.html#spread) its mean is two and its variance is $20(0.1)(0.9)(190/171)=2$.

The **hierarchical model** uses the [24 population settings](module_06_EN.html#marginal) with equal prior mass. Denote each setting by $h=(\mu,\kappa)$. Let $b_h(j)$ be the beta–binomial mass for twenty items, with shapes $\mu\kappa$ and $(1-\mu)\kappa$. Since this is a new batch, its own probability is a fresh draw from the population. Conditional on the training record,

$$
w_h^*=\frac{w_h\prod_i b_h(y_i)}{\sum_vw_v\prod_i b_v(y_i)},\qquad P(J=j\mid y)=\sum_h w_h^* b_h(j).
$$

In the pooled model, all the old and new items share one unknown defect probability. The second couples them through a fresh latent probability with a population distribution learned from those batches. A poor previous batch can increase predicted heterogeneity even when the grand total looks ordinary.

## Would new repetitions reproduce the original warning? {#replication}

The pooled posterior predictive probability of a maximum at least eight across eight replicate batches was about $0.00769$ in [Module 5](module_05_EN.html#exact). For the hierarchical model, draw one population setting from its posterior, then eight **new** batch probabilities and corresponding counts. The count CDF through seven at a fixed setting is $F_h(7)=\sum_{j=0}^7b_h(j)$. Conditional independence gives

$$
P\left(\max_{1\le i\le8}Y_i^{\mathrm{rep}}\ge8\mid y\right)=1-\sum_h w_h^*F_h(7)^8.
$$

This replication assesses the predicted variation of new batches. Drawing from each observed batch's updated beta distribution instead would assess another inspection of those exact batches. The data prompted the model revision. A better fit to that same feature is welcome but cannot serve as independent evidence about future performance.

## Fit and freeze the forecasts {#calculation}

::: compute A complete analysis from counts to losses
Use exact finite sums evaluated in floating point. Each vector of four numbers gives relative prior weights for concentrations $3,10,30,100$, in that order, with population means still equally weighted. The last vector is deliberately extreme. Before evaluating the last lines, predict which assumptions will bring the decision close to a tie.
```python
from itertools import product
from math import comb, exp, fsum, lgamma, log

train = [0, 1, 0, 2, 0, 8, 1, 4]
means = (0.025, 0.05, 0.1, 0.15, 0.2, 0.3)
strengths = (3, 10, 30, 100)
grid = list(product(means, strengths))

def beta_binomial(a, b, n=20):
    def lb(x, y):
        return lgamma(x)+lgamma(y)-lgamma(x+y)
    law = [comb(n,k)*exp(lb(a+k,b+n-k)-lb(a,b)) for k in range(n+1)]
    assert abs(fsum(law)-1) < 1e-10
    return law

component = {(u,s): beta_binomial(u*s,(1-u)*s) for u,s in grid}

def forecast(weights):
    prior = dict(zip(strengths, weights))
    logs = {h: log(prior[h[1]])+fsum(log(component[h][k]) for k in train)
            for h in grid}
    offset = max(logs.values())
    w = {h: exp(v-offset) for h,v in logs.items()}
    normal = fsum(w.values())
    law = [fsum(w[h]*component[h][j] for h in grid)/normal for j in range(21)]
    check = 1-fsum(w[h]*fsum(component[h][:8])**8 for h in grid)/normal
    return law, check

def report(name, law):
    mean = fsum(j*p for j,p in enumerate(law))
    q = fsum(law[5:])
    action = "screen" if 10*q > 1 else ("skip" if 10*q < 1 else "tie")
    print(f"{name:8} {mean:.4f} {q:.5f} {10*q:.4f} {action}")

pooled = beta_binomial(1+sum(train), 9+20*len(train)-sum(train))
report("pooled", pooled)
primary, check = forecast((1,1,1,1))
report("primary", primary)
print(f"replicated maximum tail {check:.5f}")
for name, weights in (("wide",(10,5,1,1)), ("narrow",(1,1,10,100)),
                      ("extreme",(1,1,1,1000))):
    report(name, forecast(weights)[0])

held_out = 3
for name, law in (("pooled", pooled), ("primary", primary)):
    print(name, f"{law[held_out]:.5f} {-log(law[held_out]):.5f}")
```
```output
pooled   2.0000 0.05265 0.5265 skip
primary  2.3209 0.17699 1.7699 screen
replicated maximum tail 0.40006
wide     2.4699 0.19874 1.9874 screen
narrow   2.0814 0.11481 1.1481 screen
extreme  2.0215 0.07853 0.7853 skip
pooled 0.18080 1.71037
primary 0.08685 2.44357
```
In the decision rows the numbers are the predictive mean, the chance of at least five defects and the expected loss of skipping screening. The two main models differ by about one third of an item in mean count. Their tail probabilities differ by more than a factor of three. The decision depends on that tail.
:::

## Which assumptions could reverse the decision? {#sensitivity}

The hierarchical model reproduces the warning feature with probability about $0.40006$. For the new batch the primary forecast gives $q\approx0.17699$, favouring screening. A hyperprior tilted towards smaller concentrations also favours screening. Assigning relative weights $1,1,10,100$ to increasing concentrations lowers the tail to about $0.11481$. Screening remains preferred, though its advantage shrinks to about $0.148$ expected loss units.

The extreme case puts prior probability $1000/1003$ on $\kappa=100$. Now $q\approx0.07853$ and skipping becomes optimal for that model. This is useful sensitivity information. Establishing whether such strong homogeneity is plausible would require knowledge of the production process. Do not select the prior according to which action is convenient.

Costs are assumptions too. At the primary forecast and fixed loss ten, the break-even screening price is around $1.77$. If screening prevents only a fraction $e$ of the expected loss and costs one unit, its expected loss becomes $1+(1-e)10q$. It beats skipping only when $e>1/(10q)$, about $0.565$ here. The mathematical conclusion is conditional on the intervention working as described.

## Open the ninth record {#score}

The ninth inspection found three defects. The final two lines of the script report the assigned probability of three and the **logarithmic loss** $-\log P(J=3\mid y)$. Lower is better. The pooled model assigns about $0.181$ to this count, versus $0.087$ for the primary hierarchical model. The pooled model therefore wins this single score. Screening would also have cost one unit without preventing any loss on this occasion.

::: theorem Why use logarithmic loss?
For a finite outcome space with true probability vector $r$, the expected logarithmic loss is uniquely minimised by forecasting $r$. Use the convention that an outcome with positive true mass and zero forecast mass incurs infinite expected loss.
:::

**Proof.** For a candidate mass function $s$ positive wherever $r$ is positive, the excess expected loss is

$$
\sum_{j:r_j>0}r_j\log(r_j/s_j)\ge\sum_{j:r_j>0}(r_j-s_j)\ge0.
$$

The first inequality applies $-\log u\ge1-u$ and the second uses total mass one. Equality requires $s_j=r_j$ wherever $r_j>0$ and no remaining forecast mass elsewhere. This is **strict propriety**, an expectation statement. A single realised outcome can reward a weaker prediction.

## A decision record that can be revisited {#report}

A concise report would recommend screening under the primary hierarchical model and stated losses, with a predicted probability near 18 percent of finding at least five defective items among twenty. It would state that strong prior concentration, weaker intervention effectiveness or a higher screening cost can reverse this choice. Report the ninth-batch score as well as the original discrepancy. The former favoured the pooled model and the latter motivated allowing heterogeneity.

For continuing evaluation, record each forecast and decision before revealing the next batch. Update both models after scoring, compare accumulated losses over many batches and investigate shifts in the inspection process. If screening hides the unscreened outcome, redesign the evaluation so that decisions do not silently select which labels can be observed.

## Exercises {#exercises}

:::: exercise What if the screening cost changes? {#ex-8-1} ★
At screening price $1.5$ and preventable loss ten, compare the primary and narrow hierarchical forecasts in the output.
::: solution
The new threshold is $0.15$. The primary tail is about $0.177$, so screen. The narrow case gives about $0.115$, so skip. A sensitivity report needs to connect changed predictions to the decision boundary.
```check
same(Rational(15,10)/10,Rational(15,100))
holds(Rational(17699,100000)>Rational(15,100))
holds(Rational(11481,100000)<Rational(15,100))
```
:::
::::

:::: exercise Why is one decision loss insufficient for judging a probability? {#ex-8-2} ★★
Two models predict tail probabilities $0.11$ and $0.90$ respectively. Under the original loss they both screen. If the ninth count is three, compare their realised decision losses and their negative log scores for the binary high-defect event.
::: solution
Both incur the same screening loss of one. The high-defect event did not occur, so binary logarithmic losses are $-\log(0.89)\approx0.1165$ and $-\log(0.10)\approx2.3026$. Scoring the event probes information that the thresholded action discards.
```check
rounds(-log(Rational(89,100)),"0.1165")
rounds(-log(Rational(10,100)),"2.3026")
```
:::
::::

:::: exercise Update after the score is recorded {#ex-8-3} ★★★
Given the ninth count of three, derive the hyperparameter weights for predicting batch ten. What changes if the next inspection instead samples twenty more items from batch nine?
::: solution nocheck
Multiply each previous posterior weight $w_h^*$ by $b_h(3)$ and normalise. For batch ten, average the original component predictive laws against these new weights. For more items from batch nine, keep the same updated weights but use component shapes $\mu\kappa+3$ and $(1-\mu)\kappa+17$ because those items share a probability with the ninth inspection.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the main prediction target?
- [ ] The old training total
- [x] The defect count among twenty items inspected in one new batch
- [ ] The posterior mode of the concentration
> The loss is determined by a future count and the action.

? Why is the maximum check on the training data insufficient for independent evaluation?
- [ ] There are no maximum counts
- [ ] A model cannot generate batches
- [x] That feature helped motivate the revised model
> A held-out batch provides evidence outside the data used to revise the model.

? What does strict propriety guarantee for the logarithmic loss?
- [x] Forecasting the true distribution minimises expected loss uniquely
- [ ] One forecast always wins on every realised outcome
- [ ] The model with lower training loss is true
> The guarantee averages over outcomes under the true distribution.
```
