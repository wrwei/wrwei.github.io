---
title: A risk register that changes the plan
part: 2
minutes: 55
needs: The B-first resource plan and elementary probabilities
lead: A missing test fixture may delay the bench. A distorted housing may delay the fit report. When do those delays actually move handover?
goals:
  - Describe cause, event and consequence
  - Propagate joint risks through a schedule
  - Assign a trigger, owner and response
---

## Make each entry actionable {#register}

Plan to finish at day 14, with a commitment no later than 16. Keep two days of explicit schedule reserve. Each risk below is still uncertain. If the fixture is confirmed missing, record an issue and update remaining work. Continuing to multiply a known delay by its old probability understates the forecast.

| Risk | Cause and possible effect | Owner and trigger | Response |
| --- | --- | --- | --- |
| R1 | Supplier backlog may add 4 days to D | Test lead, no dispatch note at day 4 | Reserve a loan fixture and check compatibility |
| R2 | Housing distortion may add 3 days to E | Designer, sample misses fit gauge | Prepare a tested replacement shell |

## Model the join {#joint}

Assume occurrence probabilities 0.25 and 0.20 before any response, independently for this exercise. D normally finishes at 9 and E at 11. The delays are extra elapsed time on the two separate report branches. Neither requires the shared engineer to stop another package. With indicators $X,Y$ for R1 and R2, handover finishes at $T=\max(9+4X,11+3Y)+3$. R1 alone consumes both reserve days. If both occur, E still controls the join.

::: compute Compare the original plan with a spare shell
```python
from itertools import product

for fit_delay in [3,1]:
    distribution = {}
    for x,y in product([0,1], repeat=2):
        chance = [.75,.25][x] * [.80,.20][y]
        finish = max(9 + 4*x, 11 + fit_delay*y) + 3
        distribution[finish] = distribution.get(finish,0) + chance
    expected = sum(t*p for t,p in distribution.items())
    late = sum(p for t,p in distribution.items() if t > 16)
    print(sorted((t,round(p,3)) for t,p in distribution.items()))
    print(round(expected,2), round(late,2))
```
```output
[(14, 0.6), (16, 0.2), (17, 0.2)]
15.0 0.2
[(14, 0.6), (15, 0.15), (16, 0.25)]
14.65 0
```
Assume the spare cuts R2’s added work to one day without changing its probability or consuming constrained resources. The modelled chance of missing the commitment falls from 20% to zero. With the spare, an R2 delay alone gives day 15. Whenever R1 occurs, its day 13 bench finish controls the join and delivery moves to day 16. The loan fixture response to R1 has yet to be evaluated. This result covers just the two listed delays. Verify the spare fits and compare its cost with the value of the reduced exposure.
:::

## Revisit dependence {#dependence}

If both parts travel in one shipment, ask for joint estimates. Record the source and date of each probability, the person authorised to spend reserve and a review point before procurement closes. Report residual exposure after an action separately from the original estimate.

## Exercises {#exercises}

:::: exercise Price a delay in days {#ex-4-1} ★
If only R1 occurs, how much does final delivery slip?
::: solution
D moves to 13. E remains at 11. Adding three days yields 16, two days behind plan and exactly on the commitment.
```check
same(max(9+4,11)+3,16)
```
:::
::::

:::: exercise Read the tail {#ex-4-2} ★★
Before mitigation, what is the probability of finishing on or after day 16?
::: solution
Only the no-event case finishes earlier. Its probability is $0.75(0.8)=0.6$. The requested probability is 0.4, including the on-time day 16 outcome.
```check
near(1-.75*.80,.4,1e-9)
```
:::
::::

:::: exercise A shared supplier {#ex-4-3} ★★★
Keep the original marginal probabilities but set the joint probability to 0.15. Find the unmitigated mean finish and the chance of missing 16.
::: solution
R1 alone now has probability 0.10. Any R2 still finishes at 17 with probability 0.20. Neither occurs with probability 0.70. The mean is $14(0.70)+16(0.10)+17(0.20)=14.8$. The late probability remains 0.20.
```check
near(14*.7+16*.1+17*.2,14.8,1e-9)
```
:::
::::

## Check yourself {#quiz}

```quiz
? When does an uncertain risk become an issue here?
- [ ] At final handover only
- [x] When the adverse event is confirmed
- [ ] Whenever its probability is low
> The response must address an actual condition.

? What combines the two report dates?
- [x] Take the later date.
- [ ] Add them.
- [ ] Multiply them.
> The route needs both reports.

? Which quantity changes directly in the spare scenario?
- [ ] The R2 occurrence probability
- [ ] The original planned date
- [x] Additional fit duration if R2 occurs
> The spare limits the consequence.
```
