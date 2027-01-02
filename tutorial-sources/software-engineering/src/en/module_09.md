---
title: Change the shape, keep the answers
part: 4
minutes: 80
needs: "[the difference between refactoring and a visible change](module_04_EN.html#preserve), Python functions"
lead: Nobody knows all the rules in the price function any more, and the club wants a new discount. Write down what the function does before you touch it.
goals:
  - Record the behaviour of old code with characterisation tests
  - Improve code in small steps and compare after each one
  - Decide what to do when the old behaviour looks like a mistake
---

## A function that nobody wants to touch {#old}

A rehearsal room costs 5 euros for half an hour and 8 in the evening. At the weekend everything costs a fifth more. Members pay a tenth less, and there is a minimum price. That is what the club believes. The function that calculates the price has grown over six years, and it consists of two almost equal halves.

Now young people are to pay half. Where does that go? In both halves? Before the minimum price or after it? And will everything else stay as it is?

The safest answer is not to change the function in this state. First improve its shape without changing any answer. Module 4 called this **refactoring**. Then add the new rule in one place.

But how do you know that no answer has changed, if nobody knows the rules? Ask the function itself. Run it on many inputs and keep the answers. A test that compares with such recorded answers is called a **characterisation test**. It does not say what is right. It says what is.

## Record, change, compare {#record}

A booking has 1,176 possible times, 7 days and 2 kinds of customers.

::: example Can we try everything?
The start and the end are two different boundaries out of 49, so there are $\frac{49\cdot48}2=1{,}176$ pairs. With 7 days and members or guests that makes $1{,}176\cdot7\cdot2=16{,}464$ inputs. A computer runs all of them in a moment.
```check
same(Rational(49*48,2),1176); same(1176*7*2,16464)
```
:::

The script contains the old function with all prices in cents. Below it stands a shorter version in which the two halves have become one. Do they agree?

::: compute Two halves become one
```python
def old_price(start, end, day, member):
    total = 0
    if day < 5:
        for slot in range(start, end):
            if slot >= 36:
                total = total + 800
            else:
                total = total + 500
        if member:
            total = total - total//10
        if total < 1000:
            total = 1000
    else:
        for slot in range(start, end):
            if slot > 36:
                total = total + 960
            else:
                total = total + 600
        if member:
            total = total - total//10
        if total < 1200:
            total = 1200
    return total

INPUTS = [(start, end, day, member) for start in range(48) for end in range(start + 1, 49)
          for day in range(7) for member in (False, True)]
recorded = {one: old_price(*one) for one in INPUTS}

def compare(price):
    """List the inputs for which a new version gives another answer."""
    return [one for one in INPUTS if price(*one) != recorded[one]]

def shorter(start, end, day, member):
    weekend = day >= 5
    evening = sum(slot >= 36 for slot in range(start, end))
    total = 500*(end - start - evening) + 800*evening
    if weekend:
        total = total*6//5
    if member:
        total -= total//10
    return max(total, 1200 if weekend else 1000)

different = compare(shorter)
print(f"{len(INPUTS)} inputs, {len(different)} answers differ")
print("days:", sorted({day for _, _, day, _ in different}))
print("all contain slot 36:", all(start <= 36 < end for start, end, _, _ in different))
start, end, day, member = different[0]
print(f"for example slots {start} to {end} on day {day}:",
      old_price(start, end, day, member), "became", shorter(start, end, day, member))
```
```output
16464 inputs, 1772 answers differ
days: [5, 6]
all contain slot 36: True
for example slots 0 to 37 on day 5: 22200 became 22560
```
:::

The two halves were not equal. During the week the evening begins with slot 36, at 18:00. At the weekend the old code says `> 36`, and the evening begins half an hour later. Anybody who reads the function quickly misses that one sign. The comparison did not.

## Is it a rule or a mistake? {#decide}

Perhaps somebody mistyped. Perhaps the club agreed years ago that weekends should be cheaper until half past six. The code cannot tell you. So do not repair it in passing. Otherwise 1,772 kinds of bookings get another price, and the message of your change says that nothing has changed.

Do three things, one after the other.

1. **Keep the answer and give it a name.** The next version has a line that says when the evening begins, during the week and at the weekend.
2. **Ask.** Show the club the example from the output. It can decide, and you can write the decision down.
3. **Change it separately.** If the club wants the same hour every day, this is a small change of its own, with its own test and its own message.

To save space the next script contains a shorter `old_price`. It was compared with the long version, and all 16,464 answers are the same. In your own work, save the recorded answers in a file, so that you still have them when the old function is gone.

::: compute The oddity gets a name, and then the discount
```python
def old_price(start, end, day, member):
    rate, late, least = (500, 800, 1000) if day < 5 else (600, 960, 1200)
    first = 36 if day < 5 else 37               # the same answers as the long version
    total = sum(late if slot >= first else rate for slot in range(start, end))
    return max(total - total//10 if member else total, least)

INPUTS = [(start, end, day, member) for start in range(48) for end in range(start + 1, 49)
          for day in range(7) for member in (False, True)]
recorded = {one: old_price(*one) for one in INPUTS}

EVENING = {"week": 36, "weekend": 37}           # slot 36 at the weekend: ask the club

def price(start, end, day, member, young=False):
    weekend = day >= 5
    first = EVENING["weekend" if weekend else "week"]
    evening = sum(slot >= first for slot in range(start, end))
    total = 500*(end - start - evening) + 800*evening
    if weekend:
        total = total*6//5
    if member:
        total -= total//10
    if young:
        total //= 2
    return max(total, 1200 if weekend else 1000)

print("old rules, answers that differ:", sum(price(*one) != recorded[one] for one in INPUTS))
print("20 to 24 on day 0, guest:", price(20, 24, 0, False), " young:", price(20, 24, 0, False, True))
print("20 to 22 on day 0, guest:", price(20, 22, 0, False), " young:", price(20, 22, 0, False, True))
```
```output
old rules, answers that differ: 0
20 to 24 on day 0, guest: 2000  young: 1000
20 to 22 on day 0, guest: 1000  young: 1000
```
:::

With the name in place all 16,464 old answers are the same again. The new rule stands in one place, and it raises a question that the old code would have hidden. For a short rehearsal the young people pay the minimum price, just like everybody else. Is that intended? Ask again.

## Small steps, and what to record {#steps}

It is tempting to rewrite everything at once. Then one comparison fails with 1,772 differences, and you look for the cause in forty new lines. If you change one thing and compare, the cause is in the change you have just made. Save every step as a commit. If you get lost, go back one step and not to the beginning.

Often you cannot try all inputs. A function may take texts or dates, or it may send letters. Then take a sample, and choose it with care. Random inputs find differences that concern many cases. They hardly ever find a rule that concerns three. So add the boundaries of every comparison in the old code, the smallest and the largest values, and real inputs from the last months.

::: widget name=sample-answers
Pick a slip that could happen while rewriting. How many of the 16,464 answers does it change? How many random inputs do you need to notice it with a probability of 95%? Which slip needs the most, and which input would show it at once? (The weekend minimum of 11.90 euros needs 186, and half an hour on a Saturday morning shows it at once.) A slip that changes only four answers is not in the list. [An exercise](#ex-9-3) is about one.
:::

## Exercises {#exercises}

:::: exercise What the test says {#ex-9-1} ★
A characterisation test fails after your change. Name three possible reasons. In which of them is the new code right?
::: solution nocheck
You made a mistake in the new code. Or the old code contained a mistake that you have repaired without noticing. Or the recorded answers depend on something else, such as today’s date, and would fail without any change. In the second case the new code may be right, and it is still not a refactoring. In the third it may be right as well, and the test needs a fixed date. Separate the repair from the change of shape and ask whoever depends on the answer.
:::
::::

:::: exercise Count the surprise {#ex-9-2} ★★
Check the number 1,772 without the script. How many pairs of start and end contain slot 36? Why are four of the inputs with these pairs missing from the list of differences?
::: solution
The start is one of 0 to 36 and the end one of 37 to 48, which makes $37\cdot12=444$ pairs. With 2 days at the weekend and 2 kinds of customers that is 1,776 inputs. The booking from 36 to 37 costs 600 cents in the old version and 960 in the new one. Both lie below the minimum price of 1,200, so the answer is the same. That concerns 2 days and 2 kinds of customers, and $1{,}776-4=1{,}772$.
```check
same(37*12,444); same(444*4,1776)
def o_(s_,e_,d_,m_,w_=37):
    r_, l_, t_ = (500,800,1000) if d_<5 else (600,960,1200)
    x_ = sum(l_ if k_>=(36 if d_<5 else w_) else r_ for k_ in range(s_,e_)); return max(x_-x_//10 if m_ else x_,t_)
all_ = [(s_,e_,d_,m_) for s_ in range(48) for e_ in range(s_+1,49) for d_ in range(7) for m_ in (0,1)]
same(sum(o_(*i_)!=o_(*i_,w_=36) for i_ in all_),1772)
```
:::
::::

:::: exercise A hundred random inputs {#ex-9-3} ★★
Somebody tests the first rewrite with 100 random inputs out of the 16,464. How likely is it that the difference goes unnoticed? What about a slip that changes only 4 of the inputs?
::: solution
One input shows the difference with the probability $1{,}772/16{,}464\approx10.8\%$. All 100 miss it with a probability of about $0.892^{100}\approx0.001\%$. For a slip with 4 changed inputs it is $(1-4/16{,}464)^{100}\approx97.6\%$. So many random inputs are good against broad mistakes, and for narrow ones you need the boundaries.
```check
rounds(100*Rational(1772,16464),'10.8'); rounds(100*(1-1772/16464)**100,'0.001'); rounds(100*(1-4/16464)**100,'97.6')
```
:::
::::

:::: exercise Before or after the minimum? {#ex-9-4} ★★
In the new function the discount for young people comes before the minimum price. Somebody moves the line behind `max(...)`. For which bookings does the price of a young guest change during the week? Is this a refactoring?
::: solution
It is no refactoring, because answers change. Before the move a young guest pays $\max(t/2,1000)$ cents and after it $\max(t,1000)/2$. For $t\ge2000$ both are $t/2$. For a smaller $t$ the first is 1,000 and the second is $\max(t,1000)/2$, which is between 500 and 1,000. So all bookings with a full price below 20 euros become cheaper. During the day these are the ones with up to three slots, and in the evening those with up to two.
```check
b_ = lambda t_: max(Rational(t_,2),1000); a_ = lambda t_: max(t_,1000)/Integer(2)
holds(all((b_(t_)!=a_(t_))==(t_<2000) for t_ in range(500,6000,100)))
same([500*3<2000,500*4<2000,800*2<2000,800*3<2000],[True,False,True,False])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a characterisation test show?
- [ ] That the old code is right
- [x] That the new code answers like the old one on the recorded inputs
- [ ] That the code is easy to read
> It records what is, and not what should be.

? While refactoring you find a mistake in the old code. What do you do?
- [ ] Repair it in the same change and mention it in passing.
- [x] Keep the behaviour, give it a name, ask, and repair it in a change of its own.
- [ ] Undo the refactoring.
> Otherwise nobody can tell which answers changed on purpose.

? Why compare after every small step?
- [x] A difference then comes from the one thing you have just changed.
- [ ] The comparison becomes faster.
- [ ] More tests are always better.
> After forty changed lines you would have to search again.
```
