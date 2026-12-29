---
title: Does the whole show have to run?
part: 1
minutes: 45
needs: Fractions, intervals and Python loops
lead: A digital sky gallery runs for 98% of its opening minutes. Two of its five shows still suffer interruptions. Can both reports be true?
goals:
  - Specify a mission and failure boundary
  - Compute observed availability from overlapping outages
  - Distinguish time served from uninterrupted success
---

## Define what a visitor buys {#mission}

The gallery promises a continuous sky sequence for each booked hour. A frozen image or a blank screen counts as loss of service. A visitor who sees a freeze experiences an interrupted mission even if the sequence resumes a minute later. Decide up front whether a distraction such as a missing decorative border counts. Here it does not.

**Reliability** $R(t)$ is the probability of uninterrupted success for duration $t$, starting operational under specified conditions. **Availability** $A(t)$ is the probability of being operational at time $t$. A repaired system may be available then even though its mission failed. A log also gives a descriptive time fraction, the proportion of required time actually served. These probabilities and fractions answer different questions.

## Count a lost minute once {#log}

The gallery runs five consecutive 60-minute shows with no breaks. In minutes from opening, the renderer freezes during $[25,28)$ and the board goes blank during $[27,29)$ and $[181,183)$. Use half-open intervals throughout. A recovery at minute 29 makes the next minute fully available. All changes here occur on minute boundaries.

::: compute Overlay outages on the booking calendar
```python
outages = [(25, 28), (27, 29), (181, 183)]
lost = set()
for start, end in outages:
    lost.update(range(start, end))

success = []
for start in range(0, 300, 60):
    missed = len(lost.intersection(range(start, start + 60)))
    success.append(missed == 0)
    print(start, missed)
print('time', 1 - len(lost) / 300)
print('shows', sum(success) / len(success))
assert len(lost) == 6 and sum(success) == 3
```
```output
0 4
60 0
120 0
180 2
240 0
time 0.98
shows 0.6
```
The raw durations sum to seven minutes. The overlap at minute 27 reduces the union to six. Three whole shows succeed. Their fraction is an observation on this schedule. Inferring a future reliability requires a model for future conditions and the dependence between shows.
:::

## Choose the denominator {#window}

If the gallery closes for a scheduled break, state whether the promise covers that break. Exclude it from both required time and counted downtime when it lies outside the promise. A freeze crossing reopening still costs the portion inside the new window.

## Exercises {#exercises}

:::: exercise A boundary {#ex-1-1} ★
A freeze occupies $[59,60)$. How many shows lose service because of it?
::: solution nocheck
Only the first. The interval ends exactly when the second begins.
:::
::::

:::: exercise Same time, different outcome {#ex-1-2} ★★
Move the six lost minutes to $[10,16)$. Recompute both fractions.
::: solution
Time served stays at $294/300=0.98$. Only one show is interrupted, so $4/5=0.8$ succeed.
```check
same(Rational(294,300),Rational(98,100))
same(Rational(4,5),Rational(80,100))
```
:::
::::

:::: exercise A break {#ex-1-3} ★★★
Exclude $[180,190)$ from the service promise. Using the original log, compute the time fraction and explain why the original mission count needs review.
::: solution
The late outage lies entirely in the break. Four lost minutes remain in 290 required minutes, giving $286/290$. The fourth booked hour now has a gap in the promise. Define a shorter mission or reschedule it before comparing shows.
```check
same(290-4,286)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which event restores availability?
- [ ] Booking a show
- [x] Restoring the moving image
- [ ] Logging a failure
> Service resumes when the required function returns.

? Which minute is counted twice in the raw sum?
- [ ] 25
- [ ] 28
- [x] 27
> Both components are down then.

? Does an instant repair erase a recorded interruption?
- [x] No, continuity was broken
- [ ] Yes, if the show ends on time
- [ ] Yes, if uptime exceeds 95%
> Success requires continuity throughout the hour.
```
