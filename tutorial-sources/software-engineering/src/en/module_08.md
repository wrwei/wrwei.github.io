---
title: Which change broke it?
part: 4
minutes: 75
needs: "Modules 1 and 3, [commits](../git/lesson_04_EN.html), [binary search](../cs/module_05_EN.html#s2)"
lead: Last month the booking service accepted a rehearsal until midnight. Today it refuses. There have been 200 changes in between, and eight tests are enough to find the one that did it.
goals:
  - Turn a complaint into a small case that fails every time
  - Find the change that introduced a fault by halving
  - Say when halving gives a wrong answer, and how to protect it
---

## First make it fail every time {#reproduce}

A club writes that the booking page “is broken again”. They sent a whole day of requests. Two came back as “busy”, which is fine, and one as “invalid”. You could start reading code now. But you would not know what to look for, and afterwards you would not know whether you had repaired it.

So first **reproduce** the fault. Build a case that fails whenever you run it. Write down the input, what should have happened and what did happen. Then make the case smaller. Take something away and run it again. If it still fails, the part you removed had nothing to do with it. If it passes, put the part back and try the next one.

::: compute Shrink a complaint
```python
def service(requests):
    """The current version. Returns the answer to each request of one day."""
    taken, answers = [], []
    for start, end in requests:
        if not 0 <= start < end < 48:
            answers.append("invalid")
        elif any(max(start, a) < min(end, b) for a, b in taken):
            answers.append("busy")
        else:
            taken.append((start, end))
            answers.append("accepted")
    return answers

def fails(requests):
    """Somebody gets "invalid" for a request that rule R1 from Module 1 allows."""
    return any(answer == "invalid" and 0 <= start < end <= 48
               for (start, end), answer in zip(requests, service(requests)))

complaint = [(30, 34), (20, 24), (34, 38), (33, 35), (38, 42), (24, 30), (42, 48), (41, 43)]
case, tries = complaint, 0
for request in complaint:
    smaller = [other for other in case if other != request]
    tries += 1
    if fails(smaller):
        case = smaller
print(f"{len(complaint)} requests, {tries} tries, left: {case}")     # f"{x}" puts the value of x into a text
print("expected: accepted   got:", service(case)[0])
```
```output
8 requests, 8 tries, left: [(42, 48)]
expected: accepted   got: invalid
```
:::

One request is left, and it points at the fault. A rehearsal that ends at boundary 48, at midnight, is refused. Rule R1 allows it. The other seven requests were noise.

Keep this case as a test. It fails today. After the repair it must pass, and it stays in the collection so that the fault cannot come back unnoticed.

## Halve the history {#bisect}

The comparison `end < 48` looks wrong, and you could change it at once. But somebody wrote it for a reason. Perhaps the same change touched other places. So ask the history when the fault came in.

Version 0 is from last month and accepts the request. Version 200 is from today and refuses it. Test the one in the middle. If version 100 is good, the fault came in later. If it is bad, it came in earlier or right there. Either way half of the versions are out of the question. This is a [binary search](../cs/module_05_EN.html#s2).

::: example How many tests?
Each test halves the number of changes that are still possible. From 200 it goes to at most 100, 50, 25, 13, 7, 4, 2 and 1. That makes 8 tests, because $2^7=128<200\le256=2^8$. For 100,000 changes 17 tests are enough.
```check
same([2**7<200<=2**8,2**16<100000<=2**17],[True,True]); same(ceiling(log(200,2)),8); same(ceiling(log(100000,2)),17)
```
:::

::: compute Find the first bad version
```python
FIRST_BAD = 137                                 # known to this model and not to the search

def accepts_midnight(version):
    """Build the version and run the small case. Here the model just knows the answer."""
    return version < FIRST_BAD

good, bad, tested = 0, 200, []
while bad - good > 1:
    middle = (good + bad)//2
    tested.append(middle)
    if accepts_midnight(middle):
        good = middle
    else:
        bad = middle
print("tested:", tested)
print(f"version {good} is good, version {bad} is bad, {len(tested)} tests")
```
```output
tested: [100, 150, 125, 137, 131, 134, 135, 136]
version 136 is good, version 137 is bad, 8 tests
```
:::

The loop keeps one promise all the time. `good` is a version that was tested and passed, and `bad` is one that was tested and failed. When they are neighbours, the change between them did it.

Git does this work for you with [`git bisect`](https://git-scm.com/docs/git-bisect). Put the small case into a file `small_case.py` outside the project, because old versions do not contain it, and let it end with an error if the case fails. Begin it with `import sys` and `sys.path.insert(0, ".")`, so that it imports the version in the current folder. Here `v1.0` stands for the good version.

```text
git bisect start
git bisect bad
git bisect good v1.0
git bisect run python ../small_case.py
git bisect reset
```

Now read that one change. It is titled “Reject bookings on the next day”. Somebody wanted to forbid bookings that run past midnight and wrote `<` where `<=` was meant. With that knowledge you can repair it without bringing the old problem back. Write a test for both, one request that ends at 48 and one that ends at 49.

## When halving goes wrong {#flaky}

Halving relies on two things. There is one switch from good to bad, and every test tells the truth. Neither is certain.

If a fault came in, was repaired and came back, the search still ends at a change that turned good into bad, but perhaps not at the first one. [An exercise](#ex-8-2) shows this. A wrong test does more harm.

Some versions cannot be tested at all, because they do not even start. Skip such a version and take its neighbour. And some faults show only now and then, for example when two requests arrive at the same moment. A test that sometimes fails although nothing has changed is called **flaky**. Then a bad version can pass by luck. The search takes it for good and throws away the earlier versions, where the fault came in. It ends at an innocent change, and nothing warns you.

::: example A fault that shows three times out of ten
Suppose a bad version fails only 30% of its runs. One run misses the fault with a probability of 70%. Run the case several times and call a version good only if all runs pass. If the runs are independent, a bad version still passes 13 runs with a probability of $0.7^{13}\approx1\%$. Each of the 8 tests can go wrong in this way, which adds up to about 8% at most. So the whole search is right with a probability of at least 92%.
```check
rounds(100*0.7**13,'1.0'); holds(0.7**12>0.01>0.7**13); rounds(100*(1-8*0.7**13),'92')
```
:::

All this holds only if a good version never fails. If your case can also fail because the network is down, more runs make things worse. Then look at the message, and count only the failure you are looking for.

Before the search, run the newest version until you know how often it fails. After the search, check the result. Take the change out of today’s version and see whether the fault disappears. Run this check as many times as you ran each version in the search, because with a fault like this one pass proves nothing.

::: widget name=bisect-history
Where does the search end if the fault shows in every run? Lower the rate to 30% and leave one run for each test. Then raise the number of runs. How many do you need until the search is right nine times out of ten? (With version 137 nine runs are enough. Only the tests of bad versions can go wrong, and there are two of them on the way.)
:::

## Exercises {#exercises}

:::: exercise By hand {#ex-8-1} ★
There are 30 changes from a good version 0 to a bad version 30. The fault came in with version 11. Write down the versions that are tested, always taking the middle and rounding down. How many tests would a search from the front need?
::: solution
The tests are 15 (bad), 7 (good), 11 (bad), 9 (good) and 10 (good). Then 10 is good and 11 is bad, after 5 tests. A search from the front tests versions 1 to 11 and needs 11.
```check
def go_(first_, n_):
    g_, b_, out_ = 0, n_, []
    while b_-g_>1:
        m_ = (g_+b_)//2; out_.append(m_)
        if m_<first_: g_ = m_
        else: b_ = m_
    return out_, b_
same(list(go_(11,30)[0]),[15,7,11,9,10]); same(go_(11,30)[1],11); same(max(len(go_(f_,200)[0]) for f_ in range(1,201)),8)
```
:::
::::

:::: exercise Two switches {#ex-8-2} ★★
The fault came in with version 40, was repaired by accident in version 90 and came back in version 150. Version 0 is good and version 200 is bad. Where does the search end? Is the answer wrong?
::: solution
Version 100 is good, 150 is bad, 125, 137, 143, 146, 148 and 149 are good. The search ends at version 150. That change did bring the fault back, so the answer is useful. But it does not tell you about version 40. The search always finds one place where good turns into bad, and not necessarily the first. Read the change, and ask whether the same mistake was there before.
```check
bad_ = lambda v_: 40<=v_<90 or v_>=150
g_, b_, out_ = 0, 200, []
while b_-g_>1:
    m_ = (g_+b_)//2; out_.append(m_)
    if bad_(m_): b_ = m_
    else: g_ = m_
same(out_,[100,150,125,137,143,146,148,149]); same(b_,150)
```
:::
::::

:::: exercise Two faults in one complaint {#ex-8-3} ★★★
Another complaint consists of the requests A, B, C and D. The case fails if A and B are both there. It also fails if C and D are both there. Apply the method of the first script. What is left? Is it the smallest possible case, and does it show both faults?
::: solution
Without A the pair C, D still fails, so A goes. Without B the pair still fails, so B goes. Without C or D nothing fails, so both stay. C and D are left. This is as small as a case can get here, because no single request fails alone. It shows only one of the two faults. Repair that one, run the whole complaint again, and the other fault shows up.
```check
f_ = lambda s_: {'A','B'}<=set(s_) or {'C','D'}<=set(s_)
c_ = list('ABCD')
for r_ in 'ABCD':
    t_ = [o_ for o_ in c_ if o_!=r_]
    if f_(t_): c_ = t_
holds(c_==['C','D']); holds(f_('AB') and not f_('A'))
```
:::
::::

:::: exercise Ten versions that do not start {#ex-8-4} ★★
The search has narrowed the history to versions 120 (good) to 140 (bad). Versions 125 to 134 do not start, because a file was missing for a while. What can the search still find out? What would help?
::: solution
Testing 121 to 124 and 135 to 139 is possible. If 124 is good and 135 is bad, the fault came in with one of the versions 125 to 135, and no test can say which. Eleven changes are left to read, which is much better than 200. It helps to add the missing file to each of these versions for the test. And it helps the next person if every version in the history at least starts.
```check
same(135-125+1,11)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why shrink a failing case before looking for the cause?
- [ ] The smallest case shows every fault in the program.
- [x] What is left points to the fault, and every later test becomes simpler.
- [ ] Long cases are not allowed in a test suite.
> In the complaint one of eight requests mattered.

? A history has 1,000 changes. How many tests does halving need at most?
- [x] 10
- [ ] 500
- [ ] 32
> $2^{10}=1{,}024$ is the first power of two that reaches 1,000.

? The fault shows in only one run out of ten. You test each version once. What can happen?
- [ ] The search takes longer but ends at the right change.
- [x] A bad version passes, and the search ends at the wrong change.
- [ ] A good version fails, and the search stops.
> A lucky run sends the search into the wrong half. Repeat each test, or find a case that always fails.
```
