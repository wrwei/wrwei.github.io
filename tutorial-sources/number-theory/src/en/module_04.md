---
title: Integer equations and the last impossible fare
part: 2
minutes: 55
needs: Modules 1 and 2, linear equations
lead: Pay a fare with two kinds of token. Learn why finding one integer solution is easier than finding a solution you can actually use.
goals:
  - Use the gcd to decide whether integer solutions exist
  - Describe every solution using one integer parameter
  - Prove a sharp upper bound on amounts that cannot be paid with two coprime denominations
---

## When does a solution exist? {#existence}

A fare costs 34 units. Tokens are worth 4 and 7 units, and no change is given. With $x$ small and $y$ large tokens, the equation is $4x+7y=34$. We could start by trying values of $y$. To see the structure of the problem, first allow debts, so $x,y$ can be arbitrary integers.

::: theorem Linear Diophantine equations
For positive integers $a,b$ and any integer $c$, the equation $ax+by=c$ has an integer solution exactly when $d=\gcd(a,b)$ divides $c$.
:::

::: proof
Both terms on the left are multiples of $d$, which proves necessity. Conversely write $d=au+bv$ by Bézout. If $c=kd$, then $(ku,kv)$ solves the equation.
:::

## From one solution to all of them {#family}

Fix one solution $(x_0,y_0)$. Subtract its equation from that of any other solution, then divide by $d$. With $A=a/d$ and $B=b/d$ this gives

$$
A(x-x_0)=B(y_0-y).
$$

Since $\gcd(A,B)=1$, the [cancellation rule](module_02_EN.html#ex-2-3) gives $B\mid(x-x_0)$. Write $x-x_0=Bt$ and substitute to obtain

$$
x=x_0+Bt,\qquad y=y_0-At,\qquad t\in\mathbb Z.
$$

Substitution verifies every pair. The step exchanges $A$ large tokens for $B$ small ones at equal value when $b>a$.

::: example Pay exactly 34 nocheck
Because $1=2\cdot4-7$, a first solution is $(68,-34)$. All are $(68+7t,-34-4t)$. Nonnegativity requires $t\ge-68/7$ and $t\le-34/4$. The only integer in this interval is $-9$, giving $(5,2)$.
:::

## The largest gap {#gap}

With 4 and 7, the smallest payable values leaving remainders $0,1,2,3$ upon division by 4 are $0,21,14,7$. Adding small tokens covers all later amounts in each column. The last missed amount is $21-4=17$.

::: theorem Two denominations
For coprime $a,b>1$, the largest nonnegative integer that cannot be written $ax+by$ with nonnegative integers $x,y$ is $ab-a-b$.
:::

::: proof
The $a$ amounts $0,b,2b,\ldots,(a-1)b$ leave distinct remainders on division by $a$. Equal remainders would imply $a\mid(i-j)b$, hence $a\mid i-j$, impossible for distinct indices from 0 through $a-1$. Thus every remainder occurs.

For the remainder represented by $jb$, any payment $ax+by$ with that remainder satisfies $a\mid(y-j)$ and $y\ge0$, so $y\ge j$. Hence $jb$ is the smallest payment in its column. All later entries follow by adding multiples of $a$. The preceding entry is $jb-a$, largest at $j=a-1$. This gives $(a-1)b-a=ab-a-b$, which is positive since $(a-1)(b-1)\ge2$ for distinct integers greater than 1.
:::

::: compute Independent enumeration
The loop uses only the fare as an upper bound and knows nothing about the formula.
```python
def payments(n, a=4, b=7):
    return [(x, (n-a*x)//b) for x in range(n//a+1)
            if (n-a*x) % b == 0]

print(payments(34))
print([n for n in range(35) if not payments(n)])
```
```output
[(5, 2)]
[1, 2, 3, 5, 6, 9, 10, 13, 17]
```
Try 6 and 10. Which remainder classes modulo 6 will stay empty, however far you search?
:::

## Exercises {#exercises}

:::: exercise A failed payment {#ex-4-1} ★
Can $6x+10y=17$ be solved if negative tokens are allowed?
::: solution
No. Both terms are even, so their sum cannot be 17. Equivalently the gcd 2 does not divide 17.
```check
same(17%2,1)
```
:::
::::

:::: exercise How many payments? {#ex-4-2} ★★
List all nonnegative integer solutions of $4x+7y=56$.
::: solution
Starting with $(0,8)$ gives $(7t,8-4t)$. We need an integer $t$ with $0\le t\le2$, giving $(0,8),(7,4),(14,0)$.
```check
same([(x,y) for x in range(15) for y in range(9) if 4*x+7*y==56],[(0,8),(7,4),(14,0)])
```
:::
::::

:::: exercise Four consecutive amounts {#ex-4-3} ★★★
Without using the gap formula, show that 17 is the last missed fare for 4 and 7.
::: solution
For 17 the possible counts of 7 are 0, 1 and 2, leaving 17, 10 or 3. None is divisible by 4. But $18=4+14$, $19=12+7$, $20=5\cdot4$, $21=3\cdot7$. Every larger integer is one of these four plus a nonnegative multiple of 4.
```check
same([n for n in range(17,22) if not any((n-7*y)%4==0 for y in range(n//7+1))],[17])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which amounts have integer representations with 6 and 10?
- [ ] All positive integers
- [ ] Only multiples of 60
- [x] All even integers
> The gcd is 2 and negative coefficients are allowed.

? Which change preserves $4x+7y$?
- [ ] $(x+4,y-7)$
- [x] $(x+7,y-4)$
- [ ] $(x+7,y+4)$
> The two changes contribute 28 and $-28$.

? Which condition ensures a last impossible positive fare for $a,b>1$?
- [x] $\gcd(a,b)=1$
- [ ] $a<b$
- [ ] Both are even
> A common divisor greater than 1 would rule out infinitely many amounts.
```
