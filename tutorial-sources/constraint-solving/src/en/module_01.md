---
title: Who can teach at the same time?
part: 1
minutes: 40
needs: Sets, ordered pairs and Python loops
lead: A book arts studio has three classes, three periods and two rooms. A beautifully spaced timetable can still double-book a tutor. Turn the booking sheet into a precise test.
goals:
  - Choose one variable per decision
  - Describe the scope and allowed tuples of a constraint
  - Distinguish a partial assignment from a solution
---

## Read the booking sheet {#brief}

On Friday, one group folds pages in class A before binding them in class B. A second group tries cover marbling in class C. The folding tutor also teaches marbling and leaves after period 2. A substitute can teach **folding only** in period 3. Each class runs once for one whole period. Rooms are interchangeable. Changing rooms takes no time. Two classes may run together if they have different tutors and groups.

Use the class letters as variables whose values are **period numbers**. The domain $D_X$ lists the choices for $X$ before checking relationships. A domain may already incorporate restrictions on one variable, called unary constraints. Here the marbling tutor’s availability removes one choice.

| Class | Domain | Reason |
| --- | --- | --- |
| A | $\{1,2,3\}$ | A substitute can cover period 3 |
| B | $\{1,2,3\}$ | Binding tutor stays all day |
| C | $\{1,2\}$ | No substitute |

## Which combinations are allowed? {#relations}

A finite-domain **constraint satisfaction problem** (CSP) consists of variables, their finite domains and constraints. Each constraint names a scope and a relation on the variables in that scope. Fix a column order when writing the relation as a table of allowed tuples. For the ordered columns $(A,B)$, the predicate $A<B$ and the table $\{(1,2),(1,3),(2,3)\}$ express the same rule. Both allow a gap.

The second rule is $A\ne C$. The tutor cannot be in two rooms, and C is unavailable when the substitute arrives. B and C have no conflict. Because A and B cannot coincide, three classes can never occupy one period. Two rooms always suffice. A **solution** assigns every variable a value from its domain and satisfies every constraint simultaneously.

## Build a small independent test {#enumerate}

There are $3\times3\times2=18$ complete assignments before the two binary rules. Count the survivors by hand. With A in period 1, C must take 2 and B can take 2 or 3. With A in 2, C must take 1 and B must take 3. With A in 3 there is no later period.

::: compute Compare the table with the predicate
```python
from itertools import product

periods = (1, 2, 3)
allowed = {(1, 2), (1, 3), (2, 3)}
candidates = list(product(periods, periods, (1, 2)))
answers = [(a, b, c) for a, b, c in candidates if a < b and a != c]
assert all(((a, b) in allowed) == (a < b) for a, b in product(periods, repeat=2))
print(len(candidates), answers)
print([row for row in answers if row[1] == row[2]])
assert len(answers) == 3
```
```output
18 [(1, 2, 2), (1, 3, 2), (2, 3, 1)]
[(1, 2, 2)]
```
The second line is a regression test for a tempting extra rule. Making all periods distinct would lose a legal booking. Keep this example when you replace exhaustive enumeration with a faster solver.
:::

## A booking with blanks {#partial}

A **partial assignment** fixes only some variables. It passes a simple local check if all assigned values are in range and every constraint whose whole scope is assigned holds. Setting only $A=3$ passes this check. No solution extends it. In [the next lesson](module_02_EN.html#support) we will detect such stranded values before committing to them.

## Exercises {#exercises}

:::: exercise The substitute cancels {#ex-1-1} ★
If A loses period 3, how many complete assignments and how many solutions remain?
::: solution
There are $2\times3\times2=12$ assignments. None of the original three solutions uses the unavailable period for A, so all three remain.
```check
same((2*3*2,sum(i<j and i!=k for i in (1,2) for j in (1,2,3) for k in (1,2))),(12,3))
```
:::
::::

:::: exercise Read the columns backwards {#ex-1-2} ★★
Write the order relation using columns $(B,A)$. Why can a count alone miss a column swap?
::: solution
Reverse each pair to get $\{(2,1),(3,1),(3,2)\}$. Both tables have three rows. Use a directional test such as accepting binding at 3 after folding at 1.
```check
same({(j,i) for i in (1,2,3) for j in (1,2,3) if i<j},{(2,1),(3,1),(3,2)})
```
:::
::::

:::: exercise One room closes {#ex-1-3} ★★★
What is the smallest additional binary rule that enforces room capacity here? Which schedules survive?
::: solution
Only B and C can overlap. Add $B\ne C$. In $(A,B,C)$ order the remaining rows are $(1,3,2)$ and $(2,3,1)$.
```check
same([(i,j,k) for i in range(1,4) for j in range(1,4) for k in (1,2) if i<j and i!=k and j!=k],[(1,3,2),(2,3,1)])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does C represent?
- [ ] The number of rooms
- [x] The period of the marbling class
- [ ] The identity of a tutor
> One variable records one class time.

? Which booking has a legal gap?
- [x] $(1,3,2)$
- [ ] $(2,1,1)$
- [ ] $(1,3,1)$
> The first and third periods respect the order and C avoids A.

? Why may we omit room numbers?
- [ ] Every class has a different tutor.
- [ ] Three classes always require three rooms.
- [x] Rooms are interchangeable and the rules already limit concurrency to two.
> The pair A and B must run at different times, so at most one of them can accompany C.
```
