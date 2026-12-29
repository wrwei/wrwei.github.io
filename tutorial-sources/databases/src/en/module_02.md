---
title: What belongs in the same table?
part: 1
minutes: 55
needs: Keys and references from Module 1
lead: A room changes extension. Three records still list the old number. Use functional dependencies to decide which facts to separate, then check that joining them recovers exactly the original rows.
goals:
  - Derive a key using attribute closure
  - Explain an update anomaly and apply BCNF
  - Prove a decomposition lossless or exhibit a spurious row
---

## Which changes must travel together? {#rules}

Consider a current directory $D(I,M,R,E)$ with unit number, model, home room and extension. There are no missing values. A **functional dependency** $X\to Y$ says that whenever two rows agree on all columns of $X$, they agree on all of $Y$. Each unit has one model and one home room at a time. Each room has one shared extension. Different rooms may forward to the same extension.

| I | M | R | E |
| --- | --- | --- | --- |
| 17 | M5 | A | 31 |
| 18 | M5 | B | 42 |
| 19 | T2 | A | 31 |

Our rules are $I\to MR$ and $R\to E$, where juxtaposition denotes a set of columns. Changing just the first 31 to 55 violates the latter. Changing rooms for unit 17 requires looking up another fact, the destination phone number. Deleting the last unit in B would erase its extension. These are update and deletion anomalies.

## From rules to keys {#closure}

Start the **closure** $X^+$ with $X$. Whenever it contains the left side of a rule, add its right side. Repeat until a full pass adds nothing. Every addition follows from agreement on the columns already collected, and only finitely many columns can be added.

Starting at $I$ gives $I, IMR, IMRE$. No rule produces $I$, so every key needs $I$ and the singleton $I$ suffices. Starting at $R$ gives only $RE$. A relation is in **Boyce–Codd normal form** (BCNF) if every nontrivial dependency has a superkey on its left. Nontrivial means the right side contains a column outside the left side. Here $R\to E$ fails the test.

## A test for a safe split {#join}

Project onto $U(I,M,R)$ and $P(R,E)$, keeping distinct rows. A natural join pairs rows that agree on the shared attributes and combines their columns. Every original row survives through its projections. Conversely, a joined row takes its unit facts from one original row and its extension from a row with the same room. By $R\to E$ those extensions must agree. Thus no new row can appear. This **lossless** split also lets each original rule be checked within one table. Under the stated dependencies both tables satisfy BCNF.

::: compute Try using the model as the join key
```python
rows = {(17,'M5','A',31), (18,'M5','B',42), (19,'T2','A',31)}
units = {(i,m,r) for i,m,r,e in rows}
phones = {(r,e) for i,m,r,e in rows}
good = {(i,m,r,e) for i,m,r in units for s,e in phones if r == s}
models = {(i,m) for i,m,r,e in rows}
sites = {(m,r,e) for i,m,r,e in rows}
bad = {(i,m,r,e) for i,m in models for n,r,e in sites if m == n}
assert good == rows
print(sorted(bad - rows))
```
```output
[(17, 'M5', 'B', 42), (18, 'M5', 'A', 31)]
```
Both M5 cameras now appear in both rooms. Equal row counts in one test instance would be weaker evidence than the argument using the dependency. A single extra row suffices to refute a general lossless claim.
:::

## Exercises {#exercises}

:::: exercise Try the reverse direction {#ex-2-1} ★
Does $E\to R$ follow? Give a legal change that settles it.
::: solution nocheck
Change B’s extension to 31. A and B then share an extension while each room still determines a single extension.
:::
::::

:::: exercise Find a key for a history {#ex-2-2} ★★
Add day $T$ and replace the first rule by $IT\to MR$. Keep $R\to E$. Which columns form the candidate key?
::: solution nocheck
$IT$ determines $MR$ and then $E$. Neither $I$ nor $T$ occurs on any right side, so neither can be dropped. This assumes at most one recorded location per unit per day. Keeping $R\to E$ also assumes a room’s extension never changes over the recorded history. If it can change from day to day, use $RT\to E$ instead.
:::
::::

:::: exercise When room numbers repeat {#ex-2-3} ★★★
Room A can occur in two buildings with different phones. How should the split change?
::: solution nocheck
Include building $B$ in the unit location and the phone key. The shared pair $BR$ now determines $E$. Joining on $R$ alone would let each A receive the other building’s phone.
:::
::::

## Check yourself {#quiz}

```quiz
? What does the sample refute?
- [ ] $I\to M$
- [ ] $R\to E$
- [x] $M\to R$
> Model M5 occurs in two rooms.

? Under the original rules what is $R^+$?
- [ ] $R$
- [x] $RE$
- [ ] $IMRE$
> Only the phone rule adds an attribute.

? Why is the first split lossless?
- [x] The shared room determines the phone row.
- [ ] Each table is smaller.
- [ ] Models are unique.
> Matching on the room cannot introduce another extension.
```
