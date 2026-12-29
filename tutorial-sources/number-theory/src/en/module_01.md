---
title: Division, common measures and Bézout's identity
part: 1
minutes: 55
needs: Integer arithmetic, inequalities and the least element principle
lead: Cut a rectangle into the largest equal squares that fit its sides. Explain why repeatedly taking remainders must find the answer.
goals:
  - Find the unique quotient and remainder even for a negative dividend
  - Prove that taking a remainder preserves the common divisors
  - Write a greatest common divisor as an integer linear combination
---

## Which tile will fit? {#division}

A floor measures 84 by 30 centimetres. We want an aligned grid of identical square tiles with a whole number of centimetres per side and no gaps or cuts. The side length must divide both dimensions. We write $d\mid a$ if some integer $k$ satisfies $a=dk$. The largest positive common divisor of 84 and 30 is the side we want.

::: theorem Division with remainder
Given an integer $a$ and a positive integer $b$, there are unique integers $q,r$ satisfying

$$
a=bq+r,\qquad 0\le r<b.
$$
:::

::: proof
The set of nonnegative integers of the form $a-bq$ is nonempty since $q$ can be arbitrarily negative. By the least element principle, it has a smallest member $r$. If $r\ge b$, replacing $q$ by $q+1$ gives a smaller nonnegative member. Thus $r<b$.

Two such representations would give $b(q-q')=r'-r$. The only multiple of $b$ strictly between $-b$ and $b$ is zero. This forces first $r=r'$ and then $q=q'$.
:::

For instance $-17=5(-4)+3$. The expression $5(-3)-2$ has the same value but violates the lower bound on $r$.

## A quantity that stays the same {#euclid}

A divisor of $a$ and $b$ divides every integer combination $xa+yb$, since writing $a=du,b=dv$ gives $xa+yb=d(xu+yv)$. In particular it divides $r=a-bq$. Conversely, a divisor of $b$ and $r$ divides $a=bq+r$. The two pairs have exactly the same common divisors.

$$
84=2\cdot30+24,\quad30=1\cdot24+6,\quad24=4\cdot6+0.
$$

The pairs $(84,30),(30,24),(24,6),(6,0)$ therefore have the same greatest common divisor, written $\gcd(84,30)=6$. Every positive integer divides zero, so $\gcd(6,0)=6$. A grid of 14 by 5 tiles works. In general, successive nonzero remainders strictly decrease, so this **Euclidean algorithm** must stop.

## Working backwards {#bezout}

::: example An independent check nocheck
The penultimate division gives $6=30-24$. Substitute $24=84-2\cdot30$ to get $6=3\cdot30-84$. Anyone can now check that 6 divides each input and every common divisor divides 6. These two facts certify the answer.
:::

This works in general. Start with positive $a,b$. The starting values are the integer combinations $1\cdot a+0\cdot b$ and $0\cdot a+1\cdot b$. To obtain each new remainder, subtract an integer multiple of one previous combination from another. The result is again an integer combination. The last nonzero value gives **Bézout's identity** $\gcd(a,b)=xa+yb$ for some integers $x,y$. Negating coefficients as needed extends the result to signed inputs. If exactly one input is zero, its partner's absolute value is the gcd and the identity is immediate.

::: compute Trace a cut
Predict the width of each leftover strip before running the loop. Check the backwards calculation separately.
```python
a, b = 84, 30
while b:
    q, r = divmod(a, b)
    print(a, "=", q, "*", b, "+", r)
    a, b = b, r
print("gcd", a)
print(3 * 30 - 84)
```
```output
84 = 2 * 30 + 24
30 = 1 * 24 + 6
24 = 4 * 6 + 0
gcd 6
6
```
Change the dimensions to 91 and 35. Write a new expression for the last nonzero remainder using only the original lengths.
:::

## Exercises {#exercises}

:::: exercise Negative dividend {#ex-1-1} ★
Find the quotient and remainder for $-61$ divided by 8.
::: solution
Since $-64\le -61<-56$, the quotient is $-8$ and the remainder is 3. Check $8(-8)+3=-61$.
```check
same(-61//8,-8)
same(-61%8,3)
```
:::
::::

:::: exercise Another floor {#ex-1-2} ★★
Certify $\gcd(91,35)$ with a linear combination.
::: solution
The remainders are $21,14,7,0$. Reversing gives $7=21-14=2\cdot21-35=2\cdot91-5\cdot35$. Both lengths are divisible by 7, and every common divisor divides this combination.
```check
same(2*91-5*35,7)
same(91%7+35%7,0)
```
:::
::::

:::: exercise Consecutive integers {#ex-1-3} ★★★
Prove that any two consecutive integers have greatest common divisor 1, even if one is negative.
::: solution nocheck
A common divisor of $n$ and $n+1$ divides $(n+1)-n=1$. The only positive possibility is 1 and it always works.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the remainder on dividing $-2$ by 7?
- [ ] $-2$
- [x] 5
- [ ] 2
> We have $-2=7(-1)+5$ with $0\le5<7$.

? Which statement explains termination?
- [x] The positive remainders strictly decrease
- [ ] The quotients always increase
- [ ] All inputs are positive
> A strictly decreasing sequence of positive integers cannot be infinite.

? A positive integer $c$ is an integer linear combination of $a,b$. What else proves $c$ is their gcd?
- [ ] $c$ is even
- [ ] $c$ is less than both inputs
- [x] $c$ divides both inputs
> Every common divisor divides the combination. We also need the candidate to be a common divisor.
```
