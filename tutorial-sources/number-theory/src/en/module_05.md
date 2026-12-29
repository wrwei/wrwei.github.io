---
title: Congruences and overlapping schedules
part: 2
minutes: 50
needs: Modules 3 and 4
lead: A market opens every six days and a bus runs every eight days. Decide whether the two schedules meet and how long it takes for a meeting to repeat.
goals:
  - Translate a periodic event into a congruence
  - Check when cancellation changes the modulus
  - Prove the two-modulus Chinese remainder theorem and its generalisation
---

## Same place in a cycle {#congruence}

Number the days $0,1,2,\ldots$. Market days are $2,8,14,\ldots$ and bus days are $4,12,20,\ldots$. Both include day 20. A pair of congruences lets us describe every meeting, including ones beyond the printed timetable.

::: definition Congruence
For a positive integer $m$ and integers $a,b$, write $a\equiv b\pmod m$ when $m\mid(a-b)$. Equivalently, division by $m$ gives the same remainder for $a$ and $b$.
:::

To see the equivalence, subtract the two divisions with remainder. The difference of the remainders must be a multiple of $m$ and has absolute value less than $m$, so is zero. Conversely, equal remainders cancel in the subtraction.

Congruences with the same modulus can be added and multiplied. If $a\equiv b$ and $c\equiv d$, the sum difference $(a-b)+(c-d)$ and the product difference $ac-bd=c(a-b)+b(c-d)$ are both multiples of $m$.

## Cancellation needs care {#cancel}

We have $2\cdot1\equiv2\cdot4\pmod6$, yet 1 and 4 leave different remainders modulo 6. They agree modulo 3. Put $g=\gcd(c,m)$ for positive $c$. Then

$$
ca\equiv cb\pmod m
\iff \frac{m}{g}\mid\frac{c}{g}(a-b)
\iff a\equiv b\pmod{m/g}.
$$

The second equivalence uses coprimality of $m/g,c/g$. In particular, cancellation retains the original modulus if the common factor and modulus are coprime.

## Solve the schedules {#calendar}

::: example Market and bus nocheck
Write a market day as $t=2+6k$. To catch the bus we need $2+6k\equiv4\pmod8$, hence $6k\equiv2\pmod8$. Divide both sides and the modulus by 2 to obtain $3k\equiv1\pmod4$. Since $3\cdot3\equiv1\pmod4$, multiplying by 3 gives $k\equiv3\pmod4$. Thus $t=20+24j$ with integer $j$. For future dates take $j\ge0$.
:::

## What if the periods share factors? {#crt}

::: theorem Two simultaneous congruences
For positive integers $m,n$ and integers $r,s$, there is an integer $t$ with $t\equiv r\pmod m$ and $t\equiv s\pmod n$ exactly when $\gcd(m,n)\mid(s-r)$. If it exists, the solution is unique modulo $\operatorname{lcm}(m,n)$.
:::

::: proof
Write $t=r+mk=s+n\ell$. The equation $mk-n\ell=s-r$ is solvable under exactly the stated condition by [Module 4](module_04_EN.html#existence), using $-\ell$ as the second unknown. Any two solutions for $t$ differ by a multiple of both periods, hence by a multiple of their lcm. Adding any multiple of that lcm to a solution preserves both congruences.
:::

For coprime periods the condition holds for every pair of remainders and the period is $mn$. This is the two-modulus **Chinese remainder theorem**. For several pairwise coprime moduli, combine the first two, then the next. Their product stays coprime to each unused modulus because no prime factor is shared.

::: compute Change just one day
Move every bus trip one day later. Predict the new output from the parity of the two schedules.
```python
for offset in (4, 5):
    meetings = [t for t in range(100)
                if t % 6 == 2 and t % 8 == offset]
    print(offset, meetings)
```
```output
4 [20, 44, 68, 92]
5 []
```
The empty list alone would only rule out meetings in the first hundred days. The divisibility condition rules them out forever.
:::

::: widget name=calendar
The market opens every six days. The calendar displays days $0$ through $\operatorname{lcm}(6,n)-1$. Why does this shorter search settle the question for all time? Set the bus to run every nine days and the first market day to 2. Predict which of the six bus offsets on the slider give a meeting before moving the slider.
:::

## Exercises {#exercises}

:::: exercise Negative time {#ex-5-1} ★
Which remainder modulo 7 represents two days before day zero?
::: solution
Since $-2-5=-7$, we have $-2\equiv5\pmod7$.
```check
same(-2%7,5)
```
:::
::::

:::: exercise Short weeks {#ex-5-2} ★★
Find all $t$ with $t\equiv1\pmod3$ and $t\equiv2\pmod5$.
::: solution
The candidates $1,4,7$ show that 7 works. The moduli are coprime, so the theorem gives $t=7+15j$ for any integer $j$.
```check
same([t for t in range(15) if t%3==1 and t%5==2],[7])
```
:::
::::

:::: exercise Changing the modulus {#ex-5-3} ★★★
Solve $6x\equiv12\pmod{15}$ and list all possible remainders modulo 15.
::: solution
Write $12=6\cdot2$. The gcd of 6 and 15 is 3, so $x\equiv2\pmod5$. This gives $2,7,12$ modulo 15. Keeping modulus 15 after cancellation would miss two answers.
```check
same([k for k in range(15) if (6*k-12)%15==0],[2,7,12])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which difference is divisible by 9?
- [x] $17-(-1)$
- [ ] $17-1$
- [ ] $17-9$
> The difference is 18, so $17\equiv-1\pmod9$.

? For which modulus can the factor 3 always be cancelled without changing the modulus?
- [ ] 12
- [ ] 15
- [x] 10
> Only 10 is coprime to 3.

? Two schedules of periods 6 and 8 meet today. How many days until the next meeting?
- [ ] 48
- [x] 24
- [ ] 14
> Their least common multiple is 24.
```
