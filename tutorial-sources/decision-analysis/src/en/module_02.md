---
title: Put costs on one date
part: 1
minutes: 50
needs: The four feasible designs from Module 1 and exponentiation
lead: The locker bank costs most to install. Its running bill is smaller. How much of the difference can the print room recover during its lease?
goals:
  - Set a common cost boundary
  - Discount dated payments and credits
  - Solve for a break-even running cost
---

## Follow the packs for two years {#ledger}

Use thousands of fictional credits in constant purchasing power. Fit-out includes training. Annual bills cover labour, licences and servicing, with removal in the final bill. Salvage is received separately. Leave out a completed survey paid for whichever design we choose. Keep labour even if a department supplies it internally, because it gives up other work.

| Design | Now | Year 1 | Year 2 | Salvage at end |
| --- | --- | --- | --- | --- |
| A | 10 | 11 | 12.10 | 0 |
| B | 31 | 5.5 | 6.05 | 1.21 |
| C | 21 | 7.7 | 8.47 | 0 |
| D | 22 | 7.7 | 8.47 | 0 |

## Work backwards {#present}

Assume a real annual comparison rate $r=0.10$ for this exercise. One unit now corresponds to $1+r$ in a year, so divide a future amount by that factor once per year. With installation $I$, bills $F_1,F_2$ and salvage $S$, present cost is

$$
K=I+\frac{F_1}{1+r}+\frac{F_2-S}{(1+r)^2}.
$$

::: compute Recalculate the ledger at two rates
```python
ledger = {'A': (10, 11, 12.10, 0), 'B': (31, 5.5, 6.05, 1.21),
          'C': (21, 7.7, 8.47, 0), 'D': (22, 7.7, 8.47, 0)}

def present(row, rate):
    initial, first, last, salvage = row
    factor = 1 + rate
    return initial + first / factor + (last - salvage) / factor**2

for name, row in ledger.items():
    print(name, *(f'{present(row, r):.2f}' for r in [0, 0.1]))
```
```output
A 33.10 30.00
B 41.34 40.00
C 37.17 35.00
D 38.17 36.00
```
At 10% the locker bank recovers 11 of its extra 21 over the desk. Its discounted net running bill is $5+4=9$, compared with 20. Increasing the rate shrinks the present value of those savings.
:::

## How much overtime would change the order? {#switch}

If A alone needs the same extra bill $x$ at each year end, C catches it when $x(1/1.1+1/1.1^2)=5$. This gives about 2.88 per year. Ask the staffing team whether this lies inside its plausible range. A quote for the first year alone would require a different test.

## Exercises {#exercises}

:::: exercise Move a credit {#ex-2-1} ★
What is B’s salvage worth today at 10%?
::: solution
Divide twice to obtain $1.21/1.1^2=1$. Deduct it once from cost.
```check
same(Rational(121,100)/Rational(11,10)**2,1)
```
:::
::::

:::: exercise Bring the bill forward {#ex-2-2} ★★
C pays its first annual bill at order instead. What changes?
::: solution
Replace a present cost of 7 by 7.7. The total rises to 35.7 even though the invoice amount was unchanged.
```check
near(35+7.7-7.7/1.1,35.7,1e-8)
```
:::
::::

:::: exercise Competing offers {#ex-2-3} ★★★
A may incur 3 extra each year. C requires a new 0.5 adapter now. Which costs less at 10%?
::: solution
If both occur, A reaches about $30+3(1/1.1+1/1.1^2)\approx35.21$ to two decimals. C costs 35.50. A remains cheaper by about 0.29. The old threshold assumed C unchanged.
```check
rounds(30+3*(1/1.1+1/1.1**2),'35.21')
```
:::
::::

## Check yourself {#quiz}

```quiz
? What sign does a resale receipt take in the cost sum?
- [ ] Positive
- [x] Negative
- [ ] Zero
> It reduces net outlay.

? Which comparison is fair here?
- [x] Two years for every option
- [ ] One year for A and two for C
- [ ] Installation alone for B
> All must provide the service for the same lease.

? What is held fixed in a one-way overtime test?
- [ ] Total cost of A
- [ ] Annual overtime charge
- [x] The other inputs
> Moving two inputs can shift the crossing.
```
