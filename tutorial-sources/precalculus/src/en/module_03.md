---
title: Functions, inverses and graph transformations
part: 1
minutes: 55
needs: Modules 1 and 2
lead: A machine squares its input and adds one. Can you recover the input from the output? The answer depends on which numbers were allowed to go in.
goals:
  - Determine the domain and range of a function
  - Compose two rules and reverse them in the right order
  - Use the position of a known point to predict a transformed graph
---

## The inputs are part of the rule {#domain}

A **function** assigns each input in its **domain** exactly one output. The **range** consists of the outputs actually reached. Two different inputs may give the same output. The notation $f:D\to E$ says the inputs come from $D$ and all the outputs lie in $E$. This target set $E$, called the codomain, may be larger than the range.

Take $f(x)=x^2+1$ on the real line. The output is at least 1. Conversely, every $y\ge1$ is attained at $x=\sqrt{y-1}$. Establishing both directions shows that the range is exactly $[1,\infty)$. Finding only a lower bound would not settle whether some heights were skipped.

A vertical line in the coordinate plane fixes one input. If it meets a graph twice, the graph gives two outputs for that input and cannot describe a function of $x$. A horizontal line fixes one output. If it meets the graph twice, reversing the input and output would cause precisely that problem.

## Apply one function after another {#composition}

Let $u(x)=x-3$ and $v(x)=\sqrt{x}$. A **composition** $(v\circ u)(x)$ first applies $u$ and then applies $v$. Its domain includes exactly the allowed inputs of $u$ whose intermediate value lies in the domain of $v$.

$$
(v\circ u)(x)=\sqrt{x-3},\quad x\ge3,
\qquad
(u\circ v)(x)=\sqrt{x}-3,\quad x\ge0.
$$

At $x=4$ the first produces 1 and the second produces $-1$. At $x=1$ only the second is defined. Try writing the two instructions on cards and physically swapping them.

## Reverse only what can be undone {#inverse}

An **inverse function** $f^{-1}$ takes each output back to the unique input that produced it. Such an inverse on the range exists exactly when the function is **one-to-one**. For $f(x)=x^2+1$, both 2 and $-2$ give 5. We need extra information to choose between them.

Restrict the domain to $[0,\infty)$. For $0\le a<b$ the difference $b^2-a^2=(b-a)(b+a)>0$, so distinct inputs now give distinct outputs. Solve $y=x^2+1$ for the nonnegative $x$. Undo the addition first and take the nonnegative square root second.

$$
f^{-1}(y)=\sqrt{y-1},\qquad y\ge1.
$$

Check both compositions. For $x\ge0$, $f^{-1}(f(x))=\sqrt{x^2}=x$. For $y\ge1$, $f(f^{-1}(y))=y-1+1=y$. Interchanging coordinates reflects the graph across $y=x$. The notation $f^{-1}(x)$ for this inverse differs from the reciprocal $1/f(x)$.

::: compute A failed round trip
Predict the result in the last column for each negative number. Then try replacing the square root by its negative. Which half-line works now?
```python
from math import isqrt

def f(x):
    return x*x + 1

def reverse(y):
    root = isqrt(y-1)
    if root*root != y-1:
        raise ValueError("this experiment uses perfect squares")
    return root

for x in range(-3, 4):
    result = reverse(f(x))
    print(x, f(x), result)
    assert result == abs(x)
```
```output
-3 10 3
-2 5 2
-1 2 1
0 1 0
1 2 1
2 5 2
3 10 3
```
These integer squares allow an exact integer square root. For other real inputs use the real square root. The proof above covers every real input in the restricted domain.
:::

## Move a point before moving a whole graph {#transform}

Suppose $(a,b)$ lies on $y=f(x)$. On the graph of $g(x)=-2f(x-3)+4$, the input $x=a+3$ makes the inner argument equal to $a$. So the corresponding point is $(a+3,4-2b)$. This explains why subtracting 3 **inside** moves the graph right. The factor outside reflects and stretches the heights, then the addition moves them up.

::: example The reciprocal graph nocheck
Take $f(x)=1/x$. Then $g(x)=4-2/(x-3)$ excludes $x=3$ and can never equal 4. For any other height $y$, solving gives $x=3+2/(4-y)$, which is allowed. Thus the range excludes exactly 4. At large distances from $x=3$, the gap from 4 has size $2/|x-3|$. At very small distances it becomes large. The lines $x=3$ and $y=4$ are the vertical and horizontal **asymptotes**.
:::

## Exercises {#exercises}

:::: exercise Composition changes the domain {#ex-3-1} ★
Find the real domain of $1/\sqrt{5-2x}$. How does this compare with the domain of $\sqrt{5-2x}$ alone?
::: solution nocheck
A square root in the denominator must be strictly positive, so $5-2x>0$ gives $x<5/2$. The square root alone permits zero and adds the endpoint $5/2$.
:::
::::

:::: exercise Which inverse? {#ex-3-2} ★★
Find the inverse of $x^2+1$ restricted to $x\le0$. Evaluate it at 10.
::: solution
Choose the nonpositive input, so the inverse is $-\sqrt{y-1}$ for $y\ge1$. At 10 it gives $-3$, and $(-3)^2+1=10$.
```check
same((-3)**2+1,10)
```
:::
::::

:::: exercise Which points are missing? {#ex-3-3} ★★★
Consider $h(x)=(x^2-1)/(x-1)$. Give its domain and range. Is there a vertical asymptote at the excluded input?
::: solution nocheck
For $x\ne1$ the rule is $x+1$. Thus the domain excludes 1 and the range excludes 2. The graph is the line with $(1,2)$ removed. Near 1 the heights stay near 2 since $|h(x)-2|=|x-1|$. This is a hole in the graph with no vertical asymptote.
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition lets a function have an inverse on its range?
- [ ] All outputs are positive
- [x] Distinct inputs have distinct outputs
- [ ] Its graph crosses the vertical axis
> Otherwise a single output would have to be sent back to two different inputs.

? If $f(2)=7$, what value does $g(x)=f(x-3)$ take at 5?
- [x] $7$
- [ ] $4$
- [ ] $10$
> The argument of $f$ is $5-3=2$.

? What is the first operation in $(v\circ u)(x)$?
- [ ] Apply $v$ to $x$
- [ ] Multiply $u(x)$ by $v(x)$
- [x] Apply $u$ to $x$
> The notation abbreviates $v(u(x))$.
```
