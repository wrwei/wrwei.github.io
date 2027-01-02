---
title: After a bad evening
part: 4
minutes: 100
needs: "[error budgets and staged releases](module_06_EN.html#indicator), Modules 8 and 10"
lead: For more than two hours most clubs could not book. The next day somebody asks who did it. If you begin with that question, people stop telling you what happened.
goals:
  - Build a timeline and find out where the minutes went
  - Compare improvements by what they would have saved
  - Write a review that leads to changes and not to blame
---

## Friday, six o’clock {#friday}

By now the service manages many rooms. On Friday at 18:00 a new version went live for everybody. It contained a new list of free rooms. With the small test data it was fast. With the real data it took several seconds, and six out of ten requests ended in a timeout. This is what the log and the chat show afterwards.

| Time | What happened |
| --- | --- |
| 18:00 | The new version goes live for all clubs |
| 18:20 | The evening rush begins, and requests begin to fail |
| 19:05 | A club writes an angry message |
| 19:20 | Mina reads it and opens her laptop |
| 19:50 | She suspects the database and restarts it. Nothing improves |
| 20:30 | She compares the start of the failures with the time of the release |
| 20:40 | The old version is back, and everything works |

Write such a **timeline** first, and only from sources. Chats and logs show the time. What people remember often does not, and it is mixed with what they learned later. Write down what people could see at each moment, and not what you know today. Mina’s guess about the database was wrong, and at 19:50 it was reasonable.

## Where did the minutes go? {#minutes}

The **outage** lasted from 18:20 to 20:40, which is 140 minutes. Cut it into four parts.

::: example Four parts of 140 minutes
Nobody **noticed** for 45 minutes, until 19:05. It took 15 minutes until somebody **answered**. The **search** took 70 minutes, until 20:30, and the **repair** 10. In the evening 12 requests arrive in a minute, and 60% of them failed. That makes $140\cdot12\cdot0.6=1{,}008$ bad requests. The objective from [Module 6](module_06_EN.html#indicator) allows one bad request in 200. In a month with 40,000 requests that is a budget of 200. One evening used it up five times over.
```check
same(45+15+70+10,140); same(140*12*Rational(6,10),1008); same(40000/Integer(200),200); rounds(Rational(1008,200),'5.0')
```
:::

Repairing took the least time by far. So a faster repair is not what the club needs most. Four ideas are on the table.

- An **alarm** rings when more than 5% of the requests fail. It would have rung after 5 minutes instead of 45.
- Somebody is **on duty** on Friday evenings and answers within 5 minutes instead of 15.
- A rule says **go back first**, search later. If a release is less than a day old and the old version [can still read the data](module_06_EN.html#ex-6-3), switch back at once. That cuts the search to 5 minutes.
- A **staged release** gives the new version to a tenth of the clubs for the first evening.

Which one would you choose if there is time for only one? For two?

::: compute Replay the evening with other rules
```python
from itertools import combinations

EVENING = {"notice": 45, "answer": 15, "search": 70, "repair": 10, "share": 1.0}
IDEAS = {"alarm": {"notice": 5}, "on duty": {"answer": 5},
         "go back first": {"search": 5}, "staged release": {"share": 0.1}}

def bad_requests(chosen):
    """12 requests a minute, 60% of them fail on the new version."""
    evening = dict(EVENING)
    for name in chosen:
        evening.update(IDEAS[name])
    minutes = sum(evening[part] for part in ("notice", "answer", "search", "repair"))
    return round(minutes*12*0.6*evening["share"])

print(f"{'as it was':32}{bad_requests([]):6}")
for name in IDEAS:
    print(f"{name:32}{bad_requests([name]):6}")
for pair in combinations(IDEAS, 2):
    print(f"{' + '.join(pair):32}{bad_requests(pair):6}")
print(f"{'all four':32}{bad_requests(IDEAS):6}")
```
```output
as it was                         1008
alarm                              720
on duty                            936
go back first                      540
staged release                     101
alarm + on duty                    648
alarm + go back first              252
alarm + staged release              72
on duty + go back first            468
on duty + staged release            94
go back first + staged release      54
all four                            18
```
:::

As a single idea the staged release helps most. It does not shorten the evening, but fewer clubs notice it. It is the only single idea that keeps the evening within the budget of 200. The best pair is the staged release with going back first, which leaves 54. Without a staged release the best pair is the alarm with going back first, and its 252 are still too many.

But look at what the model assumes. With a staged release only a tenth of the clubs would have been affected, and perhaps nobody would have written at 19:05. A small outage is harder to notice. So the staged release needs the alarm even more, and the alarm has to compare the new version with the old one.

```check
def bad_(n_=45,a_=15,s_=70,r_=10,q_=1): return round((n_+a_+s_+r_)*12*0.6*q_)
same([bad_(),bad_(n_=5),bad_(a_=5),bad_(s_=5),bad_(q_=0.1)],[1008,720,936,540,101])
same([bad_(n_=5,s_=5),bad_(n_=5,q_=0.1),bad_(s_=5,q_=0.1)],[252,72,54]); same(bad_(5,5,5,10,0.1),18)
```

::: widget name=outage-minutes
Move the four times and the share of clubs on the new version. Which change brings the evening back into the monthly budget of 200? Is there a way without a staged release? (Yes. With noticing, answering and searching at 5 minutes each and the repair still at 10, the evening lasts 25 minutes and has 180 bad requests. So the three other ideas together are enough.)
:::

## Why did it look right? {#why}

It would be easy to write “Cause: Mina released a slow version”. It is even true. But what would you change then? You would ask Mina to be more careful, and the next slow version would come from somebody else.

Ask instead what made the decision look right at that moment. The tests passed, because the test data has 50 bookings and the real one 80,000. The reviewer had asked about permissions and not about speed. The release went to everybody, because there was no other way. It happened on a Friday evening, because nobody had written down that this is a bad time. No single one of these facts caused the evening. If just one of them had been different, it would have been harmless or much shorter.

Such a review is called **blameless**. Many teams call the document a *postmortem*. It does not mean that nobody is responsible. It means that people can say what they did and what they thought. In a team that looks for somebody to blame, people say little, and you learn only what is in the log. [The book on site reliability by engineers at Google](https://sre.google/sre-book/postmortem-culture/) describes how they do it, and [Human Factors](../human-factors/index.html) explains why careful people make mistakes.

## From a list of wishes to changes {#actions}

A review that ends with “test more carefully” has changed nothing. An entry helps if somebody can tell in a month whether it has been done.

| Wish | Change |
| --- | --- |
| Test more carefully | A test measures the list of free rooms with 80,000 bookings, always on the same computer, and fails above 200 ms. Ben, by Wednesday |
| Notice problems sooner | An alarm rings above 5% failures in five minutes, and we set it off once on purpose. Mina, by Friday |
| Be careful with releases | New versions go to a tenth of the clubs for one day. Ana, before the next release |
| React faster | A page on the wall says how to go back, and two people have tried it. Ben, by Monday |

Three or four such changes are enough. A list of twenty is a list of wishes again. Look at it four weeks later. For each one that has not been done, decide whether to do it now, make it smaller or drop it.

## Hand in your review {#deliver}

Write at most one page about this Friday, for people who were not there. It should contain

1. **What the clubs noticed**, with a number,
2. **The timeline**, without opinions,
3. **What made the decisions look right**, with at least three conditions,
4. **What went well**, because that should stay,
5. **At most four changes**, each with a name, a date and a way to check it.

::: example Points to compare with your review nocheck
- **Effect.** From 18:20 to 20:40 about 1,000 requests failed, five times the monthly budget.
- **Conditions.** Small test data, a review without a question about speed, a release to everybody at once, no alarm, and no rule for going back.
- **Went well.** The old version was still there, and going back took ten minutes. The log and the chat show when everything happened.
- **Changes.** A test with real size and a staged release come first. They would have prevented the evening or kept it within the budget. The alarm comes third, and it also catches what nobody has thought of.
:::

## Exercises {#exercises}

:::: exercise Read a timeline {#ex-12-1} ★
Another evening. At 20:00 the failures begin, at 20:04 an alarm rings, at 20:10 somebody answers, at 21:40 the cause is found, and at 21:45 the service works again. How long is each of the four parts? Where would you begin?
::: solution
Noticing took 4 minutes, answering 6, the search 90 and the repair 5, which makes 105 in all. The search is by far the longest part. So begin there. If there was a release shortly before, the rule to go back first would help. A better alarm could save 4 minutes at the most.
```check
same(4+6+90+5,105)
```
:::
::::

:::: exercise Two ideas for the price of one {#ex-12-2} ★★
The team has time for two ideas and cannot build a staged release before summer. Which pair is best, and how far is it from the budget of 200? Compare what the pair saves with what each idea saves alone. What do you notice?
::: solution
The alarm and going back first leave $5+15+5+10=35$ minutes and 252 bad requests. That is 52 above the budget. Alone the alarm saves 288 requests and going back first 468, and together they save 756, which is exactly the sum. The parts of the time are added, so the savings add up too. With the staged release this is different. Alone it saves 907 and the alarm 288, which would make 1,195, more than there were. Together they save 936, because one of them multiplies.
```check
same(5+15+5+10,35); same(round(35*7.2),252); same([1008-720,1008-540,1008-252],[288,468,756]); same([1008-101,907+288,1008-72],[907,1195,936])
```
:::
::::

:::: exercise How short is short enough? {#ex-12-3} ★★
All clubs are on the new version. How many minutes may pass from the first failure to the end so that the evening stays within the budget of 200 bad requests? What follows for the four parts?
::: solution
In a minute $12\cdot0.6=7.2$ requests fail. So at most $200/7.2\approx27.8$ minutes may pass, and with whole minutes 27. Going back alone takes 10. That leaves 17 minutes for noticing, answering and searching, on a Friday evening. Every part has to be fast, and one bad guess spoils it. That is why it is better to let fewer clubs meet a new version.
```check
rounds(200/7.2,'27.8'); same(floor(Rational(2000,72)),27); same(27-10,17)
```
:::
::::

:::: exercise Rewrite the sentence {#ex-12-4} ★★
A draft says “Mina lost 40 minutes because she wrongly restarted the database.” Rewrite the sentence so that the team can learn something from it. Which change could follow from your version?
::: solution nocheck
You have to ask Mina what she saw. Her answer might lead to this. “At 19:50 the only sign was a slow answer, and in the last two outages the database was the cause. So it was restarted first. The time of the release was in another window and was noticed at 20:30.” Now one can see what was missing. A possible change is that the page with the failures also shows a line for each release. Then the next person sees the connection in the first minute, whoever it is.
:::
::::

## Check yourself {#quiz}

```quiz
? An outage lasted 140 minutes, and the repair took 10 of them. What follows?
- [ ] The repair must become faster.
- [x] The largest savings are in noticing and searching.
- [ ] The repair was done badly.
> First look where the time went, then choose what to improve.

? Why does a review avoid the question who was to blame?
- [ ] Nobody is responsible for anything.
- [x] People then say what they saw and thought, and the conditions can be changed.
- [ ] The log does not contain any names.
> A name explains one evening. A condition explains the next one too.

? Which entry is a useful change?
- [ ] Everybody pays more attention to speed.
- [ ] We should talk about alarms some time.
- [x] A test fails if the list of free rooms takes more than 200 ms with 80,000 bookings.
> In a month somebody can check whether it exists.
```
