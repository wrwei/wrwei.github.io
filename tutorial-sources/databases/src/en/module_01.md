---
title: Which camera did you borrow?
part: 1
minutes: 45
needs: Tables and simple queries from Computer Science Fundamentals 12
lead: Two cameras have the same model name. A clerk later corrects a borrower’s name. Can the desk reconstruct who borrowed which camera without rewriting the past?
goals:
  - State exactly what one row represents
  - Separate candidate keys, references and business rules
  - Test which invalid loans a schema rejects
---

## Choose the unit of observation {#facts}

The media desk owns two cameras with model code M5. Ada checks out unit 17 on Monday and returns it on Tuesday. Ben checks out the same unit on Friday. If we record only M5 and Ada, how can we tell which unit left the desk or when it went out? Before choosing columns, finish the sentence “One row records …”.

| Relation | One row | Example |
| --- | --- | --- |
| Unit | One physical object with its current model code | (17, M5) |
| Loan | One checkout event with a borrower and day | (81, 17, Ada, 1) |
| Return | At most one recorded return of a loan | (81, 2) |

Number the days consecutively, starting with Monday as day 1. A **schema** declares what rows may look like and the constraints on them. An **instance** is the data at a particular time. A relation in the mathematical model is a set of tuples. SQL tables can contain duplicate rows unless constraints rule them out. Row order has no meaning here.

## What should survive a correction? {#identity}

A **candidate key** is a minimal collection of columns whose values identify a row in every legal instance. Removing any one of its columns destroys that guarantee. Different candidate keys can have different numbers of columns. Choose one candidate as the **primary key**. Loan 81 retains that number if the clerk corrects Ada’s name. Even (unit, day) can repeat if a camera goes out twice in one day. A column that happens to be unique in today’s data needs an enduring rule behind it.

A single-column **foreign key** requires each non-null value to match a key in the referenced table. Require a non-null unit number as well so that every loan identifies an existing unit. These conditions allow any number of historical loans per unit. A return uses the loan number as both primary key and foreign key. This permits zero or one return for an existing loan.

## Ask the database to refuse a row {#constraints}

::: compute Try one valid insertion and five invalid ones
```python
import sqlite3

db = sqlite3.connect(':memory:')
db.execute('PRAGMA foreign_keys = ON')
db.executescript('''
CREATE TABLE unit(id INTEGER PRIMARY KEY, model TEXT NOT NULL);
CREATE TABLE loan(id INTEGER PRIMARY KEY,
    item INTEGER NOT NULL REFERENCES unit(id),
    who TEXT NOT NULL, day INTEGER NOT NULL,
    CHECK(typeof(day) = 'integer' AND day >= 1));
INSERT INTO unit VALUES(17, 'M5');
''')
for row in [(81,17,'Ada',1), (81,17,'Ben',5),
            (82,18,'Ben',5), (83,17,'Ben',0),
            (84,17,'Ben',1.5), (85,17,'Ben','bad')]:
    try:
        db.execute('INSERT INTO loan VALUES(?,?,?,?)', row)
        print(row[0], 'accepted')
    except sqlite3.IntegrityError:
        print(row[0], 'rejected')
assert db.execute('SELECT COUNT(*) FROM loan').fetchone() == (1,)
```
```output
81 accepted
81 rejected
82 rejected
83 rejected
84 rejected
85 rejected
```
The second attempt repeats a primary key. The third refers to a missing camera. The last three supply invalid days. In an ordinary SQLite table, declaring a column `INTEGER` still allows some values to be stored as real numbers or text. `typeof(day)` checks the stored type, and `day >= 1` rules out zero and negative days. The experiment binds data through placeholders and explicitly enables foreign keys on this connection.
:::

::: pitfall
After the loop, try inserting (82,17,'Ben',5) without recording Ada’s return. The database accepts it. The assertion in the example checks the count before this extra insertion. The rule “one active loan per item” concerns several rows and a missing return. We will enforce that rule in the [project](module_07_EN.html).
:::

## Exercises {#exercises}

:::: exercise One camera, two facts {#ex-1-1} ★
Write the two Loan rows for the story using IDs 81 and 82. How many Unit rows describe camera 17?
::: solution nocheck
(81,17,Ada,1) and (82,17,Ben,5) both reference the same single unit row. A new event adds no new physical object.
:::
::::

:::: exercise An oversized key {#ex-1-2} ★★
If loan numbers are unique, is (loan number, unit) a candidate key?
::: solution nocheck
It identifies a row but is not minimal. Removing the unit leaves the unique loan number. Such a set of identifying columns is called a superkey.
:::
::::

:::: exercise An impossible history {#ex-1-3} ★★★
Suppose loan 81 has no return recorded yet. Try to record a return on day 0. Would a primary and foreign key on the loan number alone prevent it? Where should a check look?
::: solution nocheck
The reference exists and the number is unused in Return. Compare the proposed day against the referenced loan’s day in the same transaction. Protect later edits of the checkout day too, or an initially valid history could become invalid.
:::
::::

## Check yourself {#quiz}

```quiz
? Which identifies one checkout across name corrections?
- [ ] Model code
- [x] Loan ID
- [ ] Borrower name
> A checkout keeps its event ID.

? What stops a reference to missing unit 18?
- [x] An enforced foreign key
- [ ] A positive day
- [ ] A unique loan ID alone
> The reference must match a unit.

? Which row can still pass after Ada checks out item 17?
- [ ] (81,17,Ben,5)
- [ ] (82,18,Ben,5)
- [x] (82,17,Ben,5)
> The shown schema allows another loan for the same unit.
```
