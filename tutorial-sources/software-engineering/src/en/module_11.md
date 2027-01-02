---
title: Forty packages you did not write
part: 4
minutes: 80
needs: "Modules 2 and 9, Python dictionaries and tuples"
lead: On Monday the booking service does not start on the new server. Nobody has changed a line. Somebody else has, and the installer fetched it without asking.
goals:
  - Read a version number and a range, and say what they promise
  - Explain why a set of packages can have no solution
  - Fix versions with a lock file and update on purpose
---

## Nobody has changed anything {#nobody}

The booking service uses a package called `calendar`, which knows about weeks and holidays. It also uses `mailer`, which sends the confirmations. Both use a third package called `timezone`, and nobody in the team has ever heard of it.

On Friday everything ran. On Monday somebody sets up a new server, installs the same list and gets an error at the start. The list says `calendar` from 2.0 on and below 3, and `mailer` from 1.4 on and below 2. On Sunday version 2.2 of `calendar` was published, and in it a function that the service calls has a new name. So the same list means something else on Monday than it did on Friday.

A project soon has forty such **dependencies**, and most of them are packages that your packages use. They save you years of work. They also mean that forty groups of strangers can change your program.

## What a version number promises {#numbers}

Many packages follow [semantic versioning](https://semver.org). A version has three numbers, such as 2.1.4.

- The **last** one goes up for repairs.
- The **middle** one goes up for new functions, and the old ones still work.
- The **first** one goes up when something that worked before may stop working.

So a program that runs with 2.1 should run with 2.3 and may fail with 3.0. That is why people ask for a range, for example “at least 2.0 and below 3”. It lets repairs in and keeps the big changes out.

While the first number is 0, the promise does not hold yet, and every new version may break something. And it is a promise by people, not a law. In our story the author of `calendar` should have called the new version 3.0. So the range says what you hope, and your tests say what is true.

## When nothing fits {#solve}

Each package brings its own ranges. In Python all of them have to agree on **one** version of `timezone`, because a program can load only one. (Some other languages allow several.) The installer searches for a choice that satisfies everybody. Sometimes there is none.

The script tries all $3\cdot2\cdot3=18$ choices and keeps those in which every range is respected. In Python `A | B` joins two dictionaries, and `B` wins if a key is in both.

```check
same(3*2*3,18)
```

::: compute Choose one version of each package
```python
from itertools import product

# What each version asks of other packages: at least the first version, below the second.
PACKAGES = {
    "calendar": {(2, 0): {"timezone": ((1, 0), (2, 0))},
                 (2, 1): {"timezone": ((2, 0), (3, 0))},
                 (2, 2): {"timezone": ((2, 1), (3, 0))}},
    "mailer": {(1, 4): {"timezone": ((1, 0), (2, 0))},
               (1, 5): {"timezone": ((1, 3), (3, 0))}},
    "timezone": {(1, 3): {}, (2, 0): {}, (2, 1): {}}}
BOOKING = {"calendar": ((2, 0), (3, 0)), "mailer": ((1, 4), (2, 0))}

def solutions(wishes, packages):
    """All choices in which every range is respected, the newest versions last."""
    names, found = list(packages), []
    for versions in product(*packages.values()):
        chosen = dict(zip(names, versions))
        ranges = [wishes] + [packages[name][chosen[name]] for name in names]
        if all(low <= chosen[name] < high for asks in ranges for name, (low, high) in asks.items()):
            found.append(chosen)
    return found

def show(chosen):
    return ", ".join(f"{name} {a}.{b}" for name, (a, b) in chosen.items())

everything = solutions(BOOKING, PACKAGES)
print(len(everything), "of 18 choices fit. The newest:", show(everything[-1]))
old_mailer = BOOKING | {"mailer": ((1, 4), (1, 5))}        # 1.5 has a fault, so stay below it
print("with mailer below 1.5:", [show(chosen) for chosen in solutions(old_mailer, PACKAGES)])
both = old_mailer | {"calendar": ((2, 1), (3, 0))}         # and we need a function from 2.1
print("and calendar from 2.1 on:", solutions(both, PACKAGES) or "no solution")
```
```output
5 of 18 choices fit. The newest: calendar 2.2, mailer 1.5, timezone 2.1
with mailer below 1.5: ['calendar 2.0, mailer 1.4, timezone 1.3']
and calendar from 2.1 on: no solution
```
:::

The last request looks harmless. We want one package a little older and another a little newer. But the old `mailer` needs `timezone` 1 and the new `calendar` needs `timezone` 2. Neither of the two is wrong, and neither mentions the other. This shape is called a **diamond**, because two ways lead from your program to the same package.

What can you do? Look for a version of `mailer` in which the fault is repaired. Do without the new function for a while. Or ask the authors of `mailer` whether it also runs with `timezone` 2. You can also force the installer to ignore a range. Then the program may start, and fail later when it uses the part that does not fit.

::: widget name=diamond
Choose the three versions yourself. Which of the 18 choices satisfy both ranges in the picture? Set the mailer to 1.4 and try to use the newest calendar. Which two versions can never be used together? (Five choices fit. The mailer 1.4 fits neither calendar 2.1 nor 2.2.)
:::

## Write down what you have {#lock}

The range says what would be acceptable. It does not say what you have tested. For that there is a second file, the **lock file**. A tool writes into it the exact version of each of the forty packages, often with a [hash](../cybersecurity/module_02_EN.html#hash), a short fingerprint of its content. In Python, uv and Poetry write such a file. With plain `pip` you can at least record the versions after the tests with `pip freeze > requirements.txt`. Everybody who installs from it gets the same packages, on the new server, on your laptop and in a year’s time.

::: compute The same list on two days
```python
from itertools import product

RANGE = ((2, 0), (3, 0))
PUBLISHED = {"Friday": [(2, 0), (2, 1)], "Monday": [(2, 0), (2, 1), (2, 2)]}

def newest(available):
    low, high = RANGE
    return max(version for version in available if low <= version < high)

lock = newest(PUBLISHED["Friday"])              # written on the day the tests passed
for day, available in PUBLISHED.items():
    print(f"{day}: from the range {newest(available)}, from the lock file {lock}")

def month(packages, chance):
    """The probability that at least one package brings an update that breaks something."""
    return 1 - (1 - chance)**packages
for packages in (5, 40, 200):
    # .0% prints a share as a percentage without decimals.
    print(f"{packages:3} packages, 1% each: trouble in {month(packages, 0.01):.0%} of all months")
```
```output
Friday: from the range (2, 1), from the lock file (2, 1)
Monday: from the range (2, 2), from the lock file (2, 1)
  5 packages, 1% each: trouble in 5% of all months
 40 packages, 1% each: trouble in 33% of all months
200 packages, 1% each: trouble in 87% of all months
```
:::

The 1% is invented, and the packages are assumed to break independently. Each single one is reliable. With forty of them something breaks in every third month all the same. The lock file does not prevent that. It decides **when** it happens. Without it the trouble comes on the day somebody sets up a server. With it the trouble comes when you update, with time and tests at hand.

But do not leave the lock file alone for a year. Old versions have [known holes](../cybersecurity/module_01_EN.html#estimates), and a large jump is harder than many small ones. So update every week or two, one package at a time if something fails. Run all tests, above all the [recorded answers](module_09_EN.html#record). Then save the new lock file with a message, like any other change.

## Should you add another one? {#choose}

The next dependency is one line, and it may stay for ten years. Ask four questions first. How long would it take to write the part you need? Who looks after the package, and when was it last changed? How many others does it bring along? And how would you get rid of it?

The last question has an answer from [Module 2](module_02_EN.html#responsibilities). Call the package in one place only, behind a function of your own. Then `calendar` can change or disappear, and you change one file.

## Exercises {#exercises}

:::: exercise Inside or outside? {#ex-11-1} ★
A program asks for a package from 1.4 on and below 2. Which of the versions 1.3.9, 1.4.0, 1.10.2 and 2.0.0 may be installed? Somebody compares versions as texts. What goes wrong?
::: solution
1.4.0 and 1.10.2 may be installed. As texts, “1.10.2” comes before “1.4.0”, because the character 1 comes before 4. The newest version would be turned away. Compare the numbers one after the other, as tuples do in Python.
```check
v_ = [(1,3,9),(1,4,0),(1,10,2),(2,0,0)]
holds([x_ for x_ in v_ if (1,4)<=x_<(2,)]==[(1,4,0),(1,10,2)]); holds('1.10.2'<'1.4.0' and (1,10,2)>(1,4,0))
```
:::
::::

:::: exercise All solutions {#ex-11-2} ★★
Find the five solutions of the first script by hand. Start with `timezone`, because both others depend on it. Why is that a good place to begin?
::: solution
With `timezone` 1.3 only `calendar` 2.0 fits, with either `mailer`. That makes two. With 2.0 only `calendar` 2.1 and `mailer` 1.5 fit, which makes one. With 2.1 both `calendar` 2.1 and 2.2 fit, each with `mailer` 1.5, which makes two. It is a good start because every choice of `timezone` rules out most of the rest at once. The package with the most demands on it leaves the least freedom.
```check
C_ = {(2,0):((1,0),(2,0)),(2,1):((2,0),(3,0)),(2,2):((2,1),(3,0))}; M_ = {(1,4):((1,0),(2,0)),(1,5):((1,3),(3,0))}
ok_ = [(t_,c_,m_) for t_ in ((1,3),(2,0),(2,1)) for c_ in C_ for m_ in M_ if C_[c_][0]<=t_<C_[c_][1] and M_[m_][0]<=t_<M_[m_][1]]
same([sum(o_[0]==t_ for o_ in ok_) for t_ in ((1,3),(2,0),(2,1))],[2,1,2])
```
:::
::::

:::: exercise Once a year or every month? {#ex-11-3} ★★
Each of 40 packages publishes a breaking update in any month with a probability of 1%. One team updates every month, another once a year. How many breaking updates meet each team at once, on average? Why does the second team not save any work?
::: solution
The first team meets $40\cdot0.01=0.4$ at a time, so most months are quiet. The second meets $12\cdot0.4=4.8$ on one day. In a year both deal with the same number. But five breaks at once hide each other, and nobody knows which package caused which failure. The first team also gets repairs for security holes eleven months earlier in the best case.
```check
same(40*Rational(1,100),Rational(2,5)); same(12*Rational(2,5),Rational(48,10)); rounds(100*(1-0.99**40),'33'); rounds(100*(1-0.99**200),'87'); rounds(100*(1-0.99**5),'5')
```
:::
::::

:::: exercise The stranger in the lock file {#ex-11-4} ★★
A colleague updates one package and sends you the new lock file for review. Besides that package three others have changed, and one is new. What do you ask, and what can you check yourself?
::: solution nocheck
Ask whether the other changes were necessary. Often the updated package brought them, and that is fine. Look up the new one, who publishes it, since when, and what it is for. Names that differ from a well-known package by one letter are a known trick. Run the tests with the new lock file. And check that the hashes are there, because they notice if the content behind a version has been exchanged.
:::
::::

## Check yourself {#quiz}

```quiz
? A package goes from 2.3.1 to 3.0.0. What does its author tell you?
- [ ] It has many new functions.
- [x] Something that worked before may stop working.
- [ ] The old version contained a fault.
> The first number announces a break. Read the notes before you move.

? What does a lock file do that a range cannot?
- [ ] It keeps faults out.
- [x] It makes sure that everybody installs exactly what was tested.
- [ ] It updates the packages automatically.
> A range describes what would be acceptable. The lock file records what was chosen.

? Two packages need different versions of a third one. What is true?
- [ ] One of the two has a fault.
- [ ] The installer should take the newer version.
- [x] There may be no valid choice, although each package is fine by itself.
> The conflict belongs to the combination.
```
