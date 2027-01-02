---
title: Nine hundred lines, looks good
part: 4
minutes: 75
needs: "Modules 3 and 9, [pull requests](../git/lesson_10_EN.html#what)"
lead: A change with 900 lines is approved after five minutes. A small change gets three questions, and the answers surprise its author. Learn to ask them.
goals:
  - Split a change so that somebody can really read it
  - Find what is missing in a change, and say so in a helpful way
  - Estimate how much two reviewers have overlooked, and when the estimate fails
---

## What a second person is for {#purpose}

Before a change goes into the booking service, somebody else reads it. This is called **code review**. It finds mistakes, and it does something a test cannot do. It asks whether the change is a good idea, whether the next person will understand it, and what the author has forgotten. Afterwards two people know how this part works.

None of that happens if the change is too large. Somebody renames 40 functions, moves three files, repairs a fault and adds cancelling, all at once. Nobody can hold that in their head, so the answer is “looks good”. Split it up. First the new names, which change no answer and can be checked by machine. Then the repair with its test. Then cancelling. Each part now has one question that can be answered. [A study of reviews at Google](https://doi.org/10.1145/3183519.3183525) also found that most changes there are small.

## Read a small change {#read}

Here is the third part. The author writes “Clubs can now cancel a booking. Tests pass.” Read it as a reviewer. Take three minutes and write down your questions before you go on.

::: compute The change and its test
```python
def cancel(bookings, number, club):
    for booking in bookings:
        if booking["number"] == number:
            bookings.remove(booking)
            return "cancelled"
    return "cancelled"

def test_cancel():
    bookings = [{"number": 7, "club": "choir"}, {"number": 8, "club": "jazz"}]
    assert cancel(bookings, 7, "choir") == "cancelled"
    assert bookings == [{"number": 8, "club": "jazz"}]
    return "passes"

print("the author's test:", test_cancel())
```
```output
the author's test: passes
```
The code is tidy, and the test passes. Now turn your questions into calls.

```python
def fresh():
    return [{"number": 7, "club": "choir"}, {"number": 8, "club": "jazz"}]

bookings = fresh()
print("the choir cancels the booking of the jazz club:", cancel(bookings, 8, "choir"), bookings)
bookings = fresh()
print("nobody has number 9:", cancel(bookings, 9, "choir"), bookings)
bookings = fresh()
cancel(bookings, 7, "choir")
print("what is left of booking 7:", [booking for booking in bookings if booking["number"] == 7])
```
```output
the choir cancels the booking of the jazz club: cancelled [{'number': 7, 'club': 'choir'}]
nobody has number 9: cancelled [{'number': 7, 'club': 'choir'}, {'number': 8, 'club': 'jazz'}]
what is left of booking 7: []
```
:::

Three questions, three surprises.

- **Who may cancel?** The function receives the club and never uses it. So every club can cancel every booking. [Cybersecurity Fundamentals, Module 5](../cybersecurity/module_05_EN.html#number) is about this gap.
- **What if there is no such booking?** The answer is “cancelled”, although nothing was. Somebody who mistypes the number stays away from the rehearsal and pays for the room.
- **What do we still know afterwards?** The booking is gone without a trace. If the club asks tomorrow, nobody can say who cancelled it. And once a wrong number is answered with “unknown”, a club that [repeats its request](module_05_EN.html#receipt) after a lost reply gets “unknown” too, because nothing was kept.

Look at where these mistakes are. The first is a line that is missing. The other two are in lines that are there and look harmless, a second `return "cancelled"` and a `remove`. The author’s test passes because it never asks. So do not only ask whether each line is right. Ask what the change should do when something is missing, wrong, repeated or not allowed.

## Write so that it helps {#words}

A comment in a review reaches somebody who has just finished a piece of work. What should that person do next? If the comment does not say, it does not help.

| Instead of | Write |
| --- | --- |
| “This is wrong.” | “With number 9 this answers ‘cancelled’. Should it be ‘unknown’?” |
| “Why didn’t you think of permissions?” | “The choir can cancel booking 8 of the jazz club. I think we need to compare the clubs here.” |
| “I would do this differently.” | “Could this loop become a dictionary? Only if you like, it works as it is.” |

The good comments name a case, and they say whether something has to change or is only an idea. They are about the code and never about the person. And if everything is fine, say what you have checked. “I tried a wrong number and a foreign club” is worth more than “looks good”.

Leave spaces, names and formatting to a program. Every remark about a space costs attention that the missing line needed.

## How much have two people overlooked? {#estimate}

Two people review the same large change without talking to each other. Ana finds 12 faults and Ben finds 10. Eight of them are the same. Together they have found 14. Is that all?

There is an old trick from biology. Somebody catches fish, marks them and lets them go. In the next catch the share of marked fish shows how many live in the lake. Here Ana has “marked” 12 faults. Ben found 10, and 8 of them were marked. So Ana seems to find eight tenths of all faults. If her 12 are eight tenths, there are 15 in all, and one is still hidden.

$$
\frac{12\cdot10}{8}=15 .
$$

```check
same(Rational(12*10,8),15); same(12+10-8,14)
```

This is called **capture–recapture**, and it has been [studied for software since 1992](https://doi.org/10.1016/S0164-1212(03)00090-6). It assumes that both work independently and that all faults are equally easy to find. Are they?

::: compute Twenty faults, and two reviewers who do not talk
```python
import random

random.seed(1)

def one_review(chances):
    """The numbers of the faults that one person finds. Fault i is found with chances[i]."""
    return {i for i in range(len(chances)) if random.random() < chances[i]}

kinds = {"all equally hard": [0.55]*20, "ten easy, ten hard": [0.9]*10 + [0.2]*10}
print("20 faults              found   estimate")
for name, chances in kinds.items():
    found, estimates = [], []
    for _ in range(10_000):
        first, second = one_review(chances), one_review(chances)
        both = len(first & second)
        if both > 0:                            # without a common fault there is no estimate
            found.append(len(first | second))
            estimates.append(len(first)*len(second)/both)
    # 6.1f prints a number six characters wide with one decimal.
    print(f"{name:22}{sum(found)/len(found):6.1f}{sum(estimates)/len(estimates):11.1f}")
```
```output
20 faults              found   estimate
all equally hard        15.9       21.0
ten easy, ten hard      13.5       14.3
```
:::

In both cases each reviewer finds 11 faults on average. If all are equally hard, the estimate is about right. With easy and hard ones it says 14, and there are 20. Both reviewers find the same easy faults, so their lists agree nicely, and the agreement looks like completeness. Six or seven faults stay hidden, and almost all of them are hard ones.

If the same faults are hard for both, the estimate is usually too low. So a small number proves nothing. It means only that the easy faults are gone. A single estimate also depends on luck. Even with equally hard faults about half of all estimates say more than 20.

::: widget name=two-reviewers
Make the hard faults harder and watch the estimate. When does it claim that almost nothing is left although many faults are? What happens if both reviewers get better at hard faults?
:::

Two people who look for different things find more than two who look for the same. Ask one to look for permissions and the other for repeated and missing input. But then do not use the formula. Their lists overlap little on purpose, and the estimate becomes far too high.

## Exercises {#exercises}

:::: exercise Say it better {#ex-10-1} ★
Rewrite these comments. (a) “Did you even test this?” (b) “Too complicated.” (c) “Please fix the names.”
::: solution nocheck
(a) “For a booking that ends at 48 I get ‘invalid’. Could you add that case to the test?” (b) “I needed three attempts to understand the loop over the days. Would a function called `first_free_slot` help?” (c) “I read `n` as a number of clubs, but it is a booking number. How about `number`?” Each new version names the place, says what happened to the reader and leaves the author something to do.
:::
::::

:::: exercise Six and nine {#ex-10-2} ★★
One reviewer finds 6 faults, another 9, and 3 of them are the same. Estimate how many there are and how many are still hidden. What does the formula say if they have no fault in common, and what do you conclude from that?
::: solution
The estimate is $6\cdot9/3=18$. Together they found $6+9-3=12$, so about 6 are hidden. Without a common fault the formula divides by zero and gives no number. Perhaps there are many faults, and each person found a small part. Perhaps the two looked for different things. Either way you cannot say that the review is complete.
```check
same(Rational(6*9,3),18); same(6+9-3,12)
```
:::
::::

:::: exercise They had lunch together {#ex-10-3} ★★
Ana and Ben talk about the change before they write down their lists. Ana mentions two faults that Ben had not seen, and he adds them. What happens to the estimate from the lesson? Does the software have fewer faults now?
::: solution
Ben’s list grows to 12 and the common part to 10. The estimate falls from 15 to $12\cdot12/10=14.4$, although nothing has been found that was not known before. Together they still have 14 faults. The software has not changed. The estimate lives on independence, so the lists have to be closed before anybody talks. Talking afterwards is a good idea.
```check
same(Rational(12*12,10),Rational(144,10)); same(12+12-10,14)
```
:::
::::

:::: exercise Review this {#ex-10-4} ★★★
A change adds a limit. No club may hold more than three bookings. Write down what you would ask.

```text
def may_book(bookings, club):
    return len([b for b in bookings if b["club"] == club]) <= 3
```
::: solution
With three bookings the function says yes, and then there are four. It should be `< 3`. That is a mistake in a line that is there. Now for what is missing. Do past bookings count? After a year no club could book any more. Are `"Choir"` and `"choir"` the same club? And two requests at the same moment both see two bookings, so the check has to happen [together with the insertion](module_02_EN.html#race). The test should have cases with two, three and four bookings.
```check
may_ = lambda n_: n_<=3
same([may_(n_) for n_ in (2,3,4)],[True,True,False])
```
:::
::::

## Check yourself {#quiz}

```quiz
? A change contains 900 lines, among them new names, a repair and a new feature. What helps most?
- [ ] A reviewer with more time
- [x] Three separate changes
- [ ] A longer description
> Each part then has one question that can be answered.

? The author’s test passes. What should a reviewer look for first?
- [ ] Spaces and names
- [ ] Lines that look unusual
- [x] Cases that are missing, such as wrong, repeated or forbidden input
> No test of `cancel` asked about a wrong number, a foreign club or a repeated request.

? Two reviewers found almost the same faults. What can you conclude?
- [ ] Hardly any faults are left.
- [x] The faults that are easy for both are found. Hard ones may be left.
- [ ] One of them copied from the other.
> The same faults may be easy for both people, and both may have the same blind spot.
```
