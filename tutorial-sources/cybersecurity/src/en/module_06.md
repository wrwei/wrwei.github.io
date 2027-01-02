---
title: Which alarm is real?
part: 3
minutes: 85
needs: "[Bayes’ rule](../probabilistic-reasoning/module_01_EN.html#update), Python lists and dictionaries"
lead: The café gets an alarm for every wrong password. After two weeks nobody reads them any more. On one of those nights somebody tried ten accounts, one after the other.
goals:
  - Write log entries that answer questions later
  - Calculate how many alarms are real, and choose a rule that people will still read
  - Put the steps after a break-in in the right order, and find a clean backup
---

## Write down what you will want to know {#log}

The website writes a line in a **log** whenever somebody logs in or fails to. Each line has the time, the account, the address the request came from and the result.

What should never stand there is the password that was typed. A person who mistypes often gets most of it right, and some people type the password into the field for the name. A log full of almost correct passwords helps every thief who reads it.

Two more things make a log useful. All clocks have to agree, or nobody can put the events in order. And a copy has to go to another place at once, where the website can add lines but not change any. Whoever takes over the website would otherwise erase the traces first.

## Three rules for an alarm {#rules}

A volunteer set up an alarm for every wrong password. There were two or three a day, almost always somebody who had mistyped. So the alarms went into a folder that nobody opened.

Let us look at two weeks. Ten volunteers log in once or twice a day, and about one attempt in seven goes wrong. In the sixth night somebody tries 80 passwords for Ana’s account. In the tenth night somebody else tries one common password on every account. That second attack is called **password spraying**. Which rule notices what?

::: compute Two weeks of log entries
```python
import random
from collections import Counter

random.seed(1)
NAMES = ["Ana", "Ben", "Cem", "Dot", "Eve", "Finn", "Gul", "Hal", "Ivy", "Jan"]
failures = []                                   # (hour, account, address)
log_ins = 0
for day in range(14):
    for name in NAMES:
        for _ in range(random.choice([1, 1, 2])):
            hour = 24*day + random.randrange(8, 22)
            while random.random() < 0.15:       # mistyped, try again
                failures.append((hour, name, name + "'s address"))
            log_ins += 1
honest = len(failures)
failures += [(24*5 + 2, "Ana", "address X")]*80             # sixth night, 2 a.m.
failures += [(24*9 + 3, name, "address Y") for name in NAMES]   # tenth night, 3 a.m.
print(f"{log_ins} log-ins, {honest} honest mistakes, {len(failures) - honest} failures by attackers")

def one_account(limit):
    """Hours in which one account had at least this many failures."""
    counts = Counter((hour, name) for hour, name, _ in failures)
    return [key for key, count in counts.items() if count >= limit]

def one_address(limit):
    """Hours in which one address failed with at least this many different accounts."""
    counts = Counter((hour, address) for hour, name, address in set(failures))
    return [key for key, count in counts.items() if count >= limit]

print("every failure:", len(failures), "alarms")
print("5 failures of one account in an hour:", one_account(5))
print("5 accounts from one address in an hour:", one_address(5))
```
```output
186 log-ins, 32 honest mistakes, 90 failures by attackers
every failure: 122 alarms
5 failures of one account in an hour: [(122, 'Ana')]
5 accounts from one address in an hour: [(219, 'address Y')]
```
:::

The first rule rang 122 times, and nobody heard it. The second rule rings once and catches the night of the 80 passwords. It misses the other night, because every account failed only once. The third rule catches exactly that one. Together the two rules ring twice in two weeks, and both times something is wrong.

(Somebody with many addresses would slip past the third rule. So also count how many accounts fail in an hour altogether.)

All three rules read the same log. An alarm is a request for somebody’s time, and that time is the scarcest thing the café has.

## Right 95 times out of 100, and mostly wrong {#base}

Here is another idea. Most volunteers log in from the same places. So ring when somebody logs in from a new one. The seller says that it rings for 95% of the log-ins by thieves and for only 5% of the honest ones. That sounds excellent.

::: example How many of these alarms are real?
In a month there are 400 log-ins. Suppose 2 of them are by a thief. The alarm notices $0.95\cdot2=1.9$ of those. It also rings for $0.05\cdot398=19.9$ honest log-ins, because people travel and buy new telephones. So about 22 alarms ring, and only $1.9/21.8\approx9\%$ of them are real.
```check
real_, false_ = Rational(95,100)*2, Rational(5,100)*398
rounds(real_,'1.9'); rounds(false_,'19.9'); rounds(real_+false_,'21.8'); rounds(100*real_/(real_+false_),'8.7')
real2_, false2_ = Rational(8,10)*2, Rational(3,1000)*398
rounds(real2_,'1.6'); rounds(false2_,'1.2'); rounds(100*real2_/(real2_+false2_),'57')
```
:::

Honest log-ins are two hundred times as frequent as thefts. So 5% of the many outweigh 95% of the few. How frequent something is before any alarm rings is called its **base rate**. [Bayes’ rule](../probabilistic-reasoning/module_01_EN.html#update) is the same calculation as a formula. Many alarms end in an unread folder because nobody did it beforehand.

What can you do? First, join two signs. Ring only if the address is new **and** it is between midnight and six in the morning. Suppose that still rings for 80% of the log-ins by thieves and for 0.3% of the honest ones. Then 1.6 real alarms stand against 1.2 false ones, and more than half are real. Second, make the check cheap. Send the volunteer a message that says “Was this you, at 3 a.m. from a new place?” Put no link into it, because thieves send such messages too. The owner of the account answers in five seconds what you could not find out in an hour.

::: widget name=alarm-threshold
After how many failures in an hour should the alarm ring? Move the limit and watch both curves. What does a patient attacker do who knows the limit? (No limit is perfect. Three gives about one false alarm a month. The attacker makes one try less than the limit, every hour. With a limit of 5 that makes 2,880 tries a month, more than a quarter of the 10,000 common passwords.)
:::

So every limit leaves a gap below it. A second rule with a limit per day closes most of it, and a second factor makes the guessed password worthless.

## First stop it, then look, then clean {#respond}

One morning the third rule has rung, and one of the ten attempts was right. Ivy’s account was open from 3 a.m. What do you do first? In the excitement people begin to tidy up. They delete strange files, restore the website and change Ivy’s password. An hour later the thief is back, and nobody can say how.

Keep to this order.

1. **Stop it.** Block Ivy’s account and end all open sessions. A new password alone is not enough, because whoever is logged in often stays logged in. (A **session** is the time between logging in and logging out.)
2. **Keep the evidence.** Copy the logs and the changed files before anybody touches them.
3. **Find the way in and everything that was reached.** The blast radius from [Module 5](module_05_EN.html#reach) tells you where to look.
4. **Close the way in.** Otherwise the next steps are in vain.
5. **Restore.** Bring back clean data, and change every secret that could have been read.
6. **Tell those who are affected, and write down what you learned.** Do not wait with this until the other steps are done. If personal data was read, changed or lost, European law wants a report to the authority without delay, at the latest [72 hours](https://gdpr-info.eu/art-33-gdpr/) after you found out. Details may follow later. Only if there is hardly any risk to people is no report needed.

Before all this comes a step for quiet days. Write down who decides, whom to call and where the backups are, and print it. [The American institute NIST](https://csrc.nist.gov/pubs/sp/800/61/r3/final) publishes recommendations for such a plan.

## Which backup is clean? {#backup}

The website is saved every night, and seven copies are kept. Suppose the logs show that a thief changed the bank details twelve days ago. Then all seven copies contain the wrong details.

So it matters not only how often you save but also how far back the copies go. Keep a few older ones too, and let them lie further apart. The script compares four plans on a day when each of them has just made a copy. What is the age of the youngest copy that is older than the break-in?

::: compute How far back do the copies go?
```python
PLANS = {"7 daily": [(1, 7)], "30 daily": [(1, 30)],
         "7 daily, 4 weekly": [(1, 7), (7, 4)],
         "7 daily, 4 weekly, 6 monthly": [(1, 7), (7, 4), (30, 6)]}

def ages(plan):
    """The ages of the copies in days. (7, 4) means every 7 days, and 4 of them are kept."""
    return sorted({every*i for every, kept in plan for i in range(kept)})

print("break-in noticed after       2 days  12 days  40 days  100 days")
for name, plan in PLANS.items():
    row = []
    for days in (2, 12, 40, 100):
        clean = [age for age in ages(plan) if age > days]
        row.append(f"{clean[0]} days" if clean else "none")
    print(f"{name:28}{row[0]:>7}{row[1]:>9}{row[2]:>9}{row[3]:>10}   {len(ages(plan))} copies")
```
```output
break-in noticed after       2 days  12 days  40 days  100 days
7 daily                      3 days     none     none      none   7 copies
30 daily                     3 days  13 days     none      none   30 copies
7 daily, 4 weekly            3 days  14 days     none      none   10 copies
7 daily, 4 weekly, 6 monthly 3 days  14 days  60 days  120 days   15 copies
```
:::

Last night’s copy counts as daily, weekly and monthly, so the last plan keeps 15 copies and not 17. They reach back five months, and thirty daily ones only one month. The price is that an old copy lacks the changes since then. So do not restore everything from it. Take the bank details and the program from the clean copy, and the bookings from today’s copy after checking them.

Where should the copies be? Advice for small organisations often says [3-2-1](https://www.cisa.gov/back-business-data). Keep three copies, the original among them, on two kinds of storage, one of them somewhere else. And make sure that the account that runs the website cannot delete them. Otherwise a thief deletes the website and its backups with the same key.

One question is left. Has anybody ever restored one? A backup that was never tried is a hope. Twice a year bring one back on an empty computer, look at ten bookings and note how long it took.

## Exercises {#exercises}

:::: exercise A quieter café {#ex-6-1} ★
In December there are only 100 log-ins, and one is by a thief. The alarm for new places works as in the example. What share of its alarms is real? Why is it larger than before?
::: solution
It notices $0.95$ thefts and rings for $0.05\cdot99=4.95$ honest log-ins. So $0.95/5.9\approx16\%$ are real. The alarm is the same. But one theft in 100 log-ins is twice as frequent as two in 400, and the share of real alarms almost doubles.
```check
same(Rational(5,100)*99,Rational(495,100)); rounds(100*0.95/5.9,'16'); same(Rational(1,100)/Rational(2,400),2)
```
:::
::::

:::: exercise Below the limit {#ex-6-2} ★★
An attacker knows the rule with five failures per account and hour and wants to try 10,000 common passwords on one account. How long does it take if the alarm must never ring? Add a limit of 20 failures a day. How long does it take now, and what does that mean together with a second factor?
::: solution
At four an hour it takes 2,500 hours, about 104 days. With 19 a day it takes 527 days. That is slower but not impossible, and there are ten accounts that can be tried side by side. So rules for alarms slow an attacker down and make noise. The second factor makes the result useless. Each measure covers what the other leaves open.
```check
same(10000/Integer(4),2500); rounds(2500/24,'104'); same(ceiling(Rational(10000,19)),527)
```
:::
::::

:::: exercise In the right order {#ex-6-3} ★
Somebody has written down what was done after a break-in. Put it into a better order and say what went wrong. “I restored the website from last night’s copy, then I changed Ivy’s password, then I deleted the strange files, and in the evening I wanted to look at the logs.”
::: solution nocheck
First block the account and end the sessions. Then copy logs, strange files and the changed pages. Then find out when the thief came in, because only that tells which copy is clean. Then close the way in, restore and change the secrets. Last night’s copy may already have contained the changes. The deleted files were evidence. And the restored website had the same hole as before, so the evening logs probably show the next visit.
:::
::::

:::: exercise Fewer copies, longer memory {#ex-6-4} ★★
The café has room for ten copies and wants to find a clean one even if a break-in is noticed after 60 days. If it is noticed within 5 days, at most one day of changes before the break-in may be lost. Find a plan and check it.
::: solution
Seven daily copies and three more at 30, 60 and 90 days are enough. They have the ages 0 to 6, 30, 60 and 90, which makes ten. Noticed after 5 days, the copy that is 6 days old is clean and only one day older than the break-in. Noticed after 60 days, the copy from day 90 is clean. Once a month a new old copy is set aside, and the oldest may go only when the new one has left the seven daily ones. The gap is between 6 and 30 days. If the break-in is noticed after 10 days, the clean copy is 30 days old, and 20 days of changes before the break-in are missing. Whether that is acceptable is for the café to decide.
```check
ages_ = list(range(7))+[30,60,90]; clean_ = lambda d_: min(a_ for a_ in ages_ if a_>d_)
same(len(ages_),10); same([clean_(d_)-d_ for d_ in range(6)],[1]*6); same([clean_(60),clean_(10)-10],[90,20])
```
:::
::::

:::: exercise Two disks {#ex-6-5} ★★
A backup disk fails in 5% of all restores, for whatever reason. The café keeps two disks. How likely is it that both fail? Both lie in the drawer beside the server. What does that do to your result?
::: solution
If the failures have nothing to do with each other, both fail with $0.05^2=0.25\%$. But a fire, a burst pipe or a thief takes both at once, and so does a fault in the program that writes them. Then the probability is that of the common cause, and the second disk adds almost nothing. That is why one copy should be somewhere else and on another kind of storage. [Reliability and Maintainability](../reliability-engineering/module_03_EN.html) treats such common causes.
```check
same(Rational(5,100)**2,Rational(25,10000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? One common password is tried once on each of ten accounts. Which rule notices it?
- [ ] Five failures of one account in an hour
- [x] Five accounts from one address in an hour
- [ ] Neither, because each account failed only once
> Count what the attack repeats. Here that is the address, not the account.

? An alarm rings for 95% of the log-ins by thieves and for 5% of the honest ones. Most of its alarms are false. Why?
- [x] There are far more honest log-ins than thefts.
- [ ] The alarm is broken.
- [ ] Thieves hide better than the seller thought.
> A small share of very many can be more than a large share of very few.

? You find a stranger logged in as Ivy. What comes first?
- [ ] Delete what the stranger has changed.
- [ ] Restore last night’s backup.
- [x] Block the account and end its open sessions.
> Stop the damage, then keep the evidence. Cleaning up comes after you know the way in.
```
