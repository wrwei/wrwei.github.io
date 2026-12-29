---
title: Counting cameras with no loans
part: 2
minutes: 55
needs: Keys and joins from Modules 1 and 2
lead: The desk needs one line per camera, including a zero for a camera nobody borrowed. Follow individual rows through a join to see why two plausible reports disagree.
goals:
  - Predict multiplicities in a join
  - Keep unmatched rows when applying a date filter
  - Handle missing values in totals and absence tests
---

## Follow the copies {#bags}

A selection keeps rows that pass a condition. A projection keeps chosen columns. In relational algebra projection removes duplicates. SQL generally keeps duplicates unless requested otherwise with `DISTINCT`. That difference matters when we count events. Camera 17 borrowed twice by Ada contributes two copies of Ada’s name to a projection, even though we have one borrower.

An inner join on equal IDs emits one row per matching pair. For a shared key with $a$ rows on the left and $b$ on the right, each left row has $b$ partners, giving $ab$ rows. A left outer join also emits a placeholder with missing right fields for each left row without a partner, giving $a\max(1,b)$ rows for that key. Assume non-null keys here.

## Who disappeared between ON and WHERE? {#filter}

Take units 17, 18 and 19. Unit 17 went out on days 5 and 6, unit 18 on day 1, and unit 19 never. Count loans on or after day 5. Put the day condition in `ON` to decide whether a loan qualifies as a partner. Only then will 18 and 19 both get placeholders.

::: compute Compare row count and event count
```python
import sqlite3

db = sqlite3.connect(':memory:')
db.executescript('''
CREATE TABLE unit(id INTEGER PRIMARY KEY);
CREATE TABLE loan(id INTEGER PRIMARY KEY, item INTEGER, day INTEGER);
INSERT INTO unit VALUES (17),(18),(19);
INSERT INTO loan VALUES (81,17,5),(82,17,6),(83,18,1);
''')
for clause in ['AND l.day >= ?', 'WHERE l.day >= ?']:
    query = '''SELECT u.id, COUNT(*), COUNT(l.id)
               FROM unit u LEFT JOIN loan l ON u.id = l.item
            ''' + clause + ' GROUP BY u.id ORDER BY u.id'
    print(db.execute(query, (5,)).fetchall())
```
```output
[(17, 2, 2), (18, 1, 0), (19, 1, 0)]
[(17, 2, 2)]
```
`GROUP BY` collects rows by unit. `COUNT(*)` counts the placeholder itself. `COUNT(l.id)` skips NULL and counts actual loans because real loan IDs are non-null. With `WHERE`, 18 matches a loan before filtering, then loses that row. For 19 the comparison with NULL is unknown. A filter keeps only true, so both units disappear.
:::

## Ask whether any witness exists {#absence}

If only unused units matter, use a correlated test such as `WHERE NOT EXISTS (SELECT 1 FROM loan l WHERE l.item=u.id AND l.day>=5)`. For each unit the subquery must find no matching row. The selected constant has no influence. If a nullable import column includes NULL, `19 NOT IN (17,NULL)` is unknown because the comparison with NULL is unknown. A matching-row test avoids this trap for the non-null unit IDs.

## Exercises {#exercises}

:::: exercise Predict the intermediate size {#ex-3-1} ★
How many rows reach grouping in the first query? How many events are counted?
::: solution
Two matched rows plus two placeholders make four rows. The non-null loan IDs count two events.
```check
same(sum(max(1,b) for b in [2,0,0]),4)
```
:::
::::

:::: exercise An attempted repair {#ex-3-2} ★★
Keep the day test in WHERE and add `OR l.id IS NULL`. Which unit is still missing?
::: solution nocheck
18 already had a match with a real ID, so it never received a placeholder. The extra alternative rescues only 19.
:::
::::

:::: exercise Two independent histories {#ex-3-3} ★★★
Two qualifying loans and three repair visits belong to 17. Joining both histories on unit gives what loan count? Repair the report.
::: solution nocheck
Each loan pairs with all three visits, so counting its IDs gives six. Group each history by unit before the joins. Each subtotal then appears once. Replace missing subtotals by zero only where absence means zero.
:::
::::

## Check yourself {#quiz}

```quiz
? How many matches do three rows and four rows with the same key give?
- [x] 12
- [ ] 7
- [ ] 4
> Every pair qualifies.

? What does WHERE keep?
- [ ] True and unknown
- [ ] All rows with a non-null key
- [x] True only
> Unknown fails the filter.

? Which counts actual events after the left join?
- [ ] `COUNT(*)`
- [x] `COUNT(l.id)`
- [ ] `COUNT(u.id)`
> Only the loan ID is absent on placeholders among the two ID columns.
```
