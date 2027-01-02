---
title: Which door is really open?
part: 1
minutes: 80
needs: "Python functions, lists and dictionaries from [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html), [authentication and permission](../cs/module_14_EN.html#s3)"
lead: A repair café has five hours to make its website safer. Two of the best things it can do achieve nothing at all when they are done alone.
goals:
  - Name what is worth protecting, and the ways in
  - Draw an attack tree and find its cheapest path
  - Choose measures as a set, not one by one
---

## Start with what you would lose {#assets}

A repair café opens twice a month. Volunteers mend lamps, bicycles and toasters, and visitors give what they like. The café has a website with a booking page and a donation page. It also has a shared mailbox, a shared laptop and accounts for ten volunteers. You have agreed to look after its security, for a few hours now and then.

Where do you begin? Not with the tools. Begin with what the café would lose.

| What | What could go wrong | What is lost |
| --- | --- | --- |
| The bank details on the donation page | Somebody changes them, and gifts go to a stranger | **Integrity** |
| The list of visitors with telephone numbers | Somebody copies it and uses it for fraud | **Confidentiality** |
| The booking page on the day before opening | It is down, and nobody knows who is coming | **Availability** |

These are three different losses. Integrity means that data is changed only by those who may change it. Confidentiality means that it is read only by those who may read it. Availability means that it is there when it is needed. One measure rarely helps with all three. A backup brings a changed page back and does nothing for a copied list.

Who would do it? Most attacks on small sites are not personal. Programs try every site they can find, with lists of common passwords and known holes. They go where it costs them least. An attacker does not have to beat your strongest door. The cheapest one is enough.

## Draw the ways in {#tree}

Take the bank details first. How could somebody change them? Three ways come to mind. They log in as a volunteer. Or they use a known fault in the plug-in, a small program from somebody else that runs the donation page and has not been updated for years. Or they take over the shared mailbox and have a new password sent to it.

Some steps are alternatives. A password can be guessed, asked for in a fake message or found on the shared laptop, and one of these is enough. Other steps belong together. Somebody who gets into the mailbox by answering its recovery questions (“What was your first pet called?”) still has to ask the website for a new password. A drawing of all this is called an **attack tree**. [Bruce Schneier’s article of 1999](https://www.schneier.com/academic/archives/1999/12/attack_trees.html) made it well known.

Write beside each step how many hours of work it costs the attacker. Then two rules give the cheapest way in. Where one branch is enough, take the cheapest. Where all are needed, add them up.

::: example The cheapest way in today
| Way in | Steps and hours | Sum |
| --- | --- | --- |
| Log in | Guess a common password 2, or a fake message 3, or the laptop 10. Then the second factor 0 | 2 |
| Plug-in | Use the known hole 6 | 6 |
| Mailbox | Recovery questions 4, reset the password 1 | 5 |

A second factor is an extra proof at log-in, such as a code from a telephone. The café has none yet, so that step costs nothing. The cheapest way in takes two hours.
```check
same([min(2,3,10)+0,6,4+1],[2,6,5]); same(min(2,6,5),2)
```
:::

## Spend five hours {#measures}

You have found six things the café could do. The hours are estimates, and we will question them at the end.

| Measure | Costs us | The attacker then needs |
| --- | --- | --- |
| Longer passwords | 2 h | 200 h to guess one |
| Second factor | 3 h | 20 h to get past it |
| Update the plug-in | 1 h | 80 h to find a new hole |
| No recovery questions for the mailbox | 1 h | 60 h to take it over |
| Encrypt the laptop | 2 h | 90 h to get at its passwords |
| Practise with fake messages | 3 h | 6 h until somebody falls for one |

The café can spare five hours. Which measures would you choose? Write them down before you run the script.

::: compute What each measure does, alone and together
```python
from itertools import combinations

def tree(work):
    """All ways to the bank details. "any" needs one of its branches, "all" needs every one."""
    password = ("any", [("guess a common password", work["guess"]),
                        ("ask for it in a fake message", work["message"]),
                        ("find it on the shared laptop", work["laptop"])])
    return ("any", [("all", [password, ("pass the second factor", work["factor"])]),
                    ("use the hole in the plug-in", work["plug-in"]),
                    ("all", [("answer the recovery questions", work["recovery"]),
                             ("reset the password of the page", work["reset"])])])

def cheapest(node):
    """Return the hours of the cheapest way through this part of the tree, and its steps."""
    kind, rest = node
    if kind == "any":                           # min compares the hours first
        return min(cheapest(branch) for branch in rest)
    if kind == "all":
        parts = [cheapest(branch) for branch in rest]
        return sum(hours for hours, _ in parts), [step for _, steps in parts for step in steps]
    return rest, [kind]                         # a single step with its hours

TODAY = {"guess": 2, "message": 3, "laptop": 10, "factor": 0,
         "plug-in": 6, "recovery": 4, "reset": 1}
MEASURES = {                                    # our hours, and what the attacker then needs
    "longer passwords": (2, {"guess": 200}),
    "second factor": (3, {"factor": 20}),
    "update the plug-in": (1, {"plug-in": 80}),
    "no recovery questions": (1, {"recovery": 60}),
    "encrypt the laptop": (2, {"laptop": 90}),
    "practise": (3, {"message": 6})}

def after(chosen):
    work = dict(TODAY)                          # a copy, so that TODAY stays as it is
    for name in chosen:
        work.update(MEASURES[name][1])
    return cheapest(tree(work))

hours, steps = after([])
print(f"today: {hours} h, {' + '.join(steps)}")
for name in MEASURES:
    print(f"only {name:22} {after([name])[0]:2} h")
```
```output
today: 2 h, guess a common password + pass the second factor
only longer passwords        3 h
only second factor           5 h
only update the plug-in      2 h
only no recovery questions   2 h
only encrypt the laptop      2 h
only practise                2 h
```
The update of the plug-in and the mailbox without recovery questions look like a waste of time. Now try every set of measures that fits into the budget.

```python
def ours(chosen):
    return sum(MEASURES[name][0] for name in chosen)

sets = [chosen for size in range(7) for chosen in combinations(MEASURES, size)]
print(len(sets), "sets of measures")
for budget in range(8):
    fitting = [chosen for chosen in sets if ours(chosen) <= budget]
    best = max(fitting, key=lambda chosen: (after(chosen)[0], -ours(chosen)))
    print(f"{budget} h: attacker needs {after(best)[0]:2} h   {', '.join(best) or 'nothing'}")
```
```output
64 sets of measures
0 h: attacker needs  2 h   nothing
1 h: attacker needs  2 h   nothing
2 h: attacker needs  3 h   longer passwords
3 h: attacker needs  5 h   second factor
4 h: attacker needs  6 h   second factor, no recovery questions
5 h: attacker needs 22 h   second factor, update the plug-in, no recovery questions
6 h: attacker needs 22 h   second factor, update the plug-in, no recovery questions
7 h: attacker needs 23 h   longer passwords, second factor, update the plug-in, no recovery questions
```
:::

## Close the cheapest door, then look again {#together}

Alone, the second factor raises the price from 2 to 5 hours. The other two measures in the best plan change nothing when they are done alone, because no attacker would take those ways today. Together the three raise it to 22 hours. So judge measures as a set, and do not throw one out because it does nothing by itself.

Here you need not try all 64 sets. Close the cheapest way in, and then look for the cheapest one again. Today that is a guessed password. Longer passwords would close only this way. The second factor closes all three ways to a password, so it comes first. After it the mailbox is cheapest with 5 hours, and after that the plug-in with 6. Three steps, and you have the best plan for five hours. (The rule works here. It does not find the best plan every time.)

::: widget name=open-doors
Choose up to three measures and watch the five ways in. Start with the update of the plug-in and the mailbox without recovery questions. Then add the second factor. Can any other three measures do better than 22 hours? (No. Without the second factor the fake message is never more than 6 hours away. With it, the mailbox costs 5 hours and the plug-in 6 until both are closed.)
:::

Notice what the best plan leaves out. Nobody has to choose a longer password, and nobody has to practise with fake messages. They come next, and they gain little. Seven hours of work bring the price to 23 hours, one more than five.

## Ask which guess matters {#estimates}

All these hours are guesses. That is no reason to drop the tree. It is a reason to ask which of the guesses decides. Change one number at a time and see whether your plan changes with it.

Suppose the hole in the plug-in is harder to use than we think. While it takes less than 22 hours, the update stays in the plan. From 22 hours on the update adds nothing, because a guessed password and the second factor cost 22 hours anyway. So that is a number worth checking. Look up the version of the plug-in and [the public list of known holes](https://nvd.nist.gov/vuln/search). It takes ten minutes. Finding nothing there does not prove that there is no hole.

```check
def need_(guess=2,message=3,laptop=10,factor=0,plug=6,recovery=4,reset=1): return min(min(guess,message,laptop)+factor,plug,recovery+reset)
same([need_(),need_(guess=200),need_(factor=20),need_(plug=80),need_(recovery=60),need_(laptop=90),need_(message=6)],[2,3,5,2,2,2,2])
same([need_(factor=20,recovery=60),need_(factor=20,recovery=60,plug=80)],[6,22])
same([need_(factor=20,recovery=60,plug=p_) for p_ in (6,21,22,40)],[6,21,22,22])
holds(max(need_(guess=g_,message=m_,laptop=l_,plug=p_,recovery=r_) for g_ in (2,200) for m_ in (3,6) for l_ in (10,90) for p_ in (6,80) for r_ in (4,60))==6)
same(2**6,64)
```

The tree has limits. It shows only the ways somebody has thought of, and it says nothing about how bad the loss would be. Draw one for each thing you want to protect. Hours are not the only price either. A program that tries a million sites gives up after seconds, and a person with a grudge may spend weeks. Take the tree out again whenever something changes, such as a new volunteer, a new program or a real attack.

## Exercises {#exercises}

:::: exercise By hand {#ex-1-1} ★
The café does only two things. It asks for longer passwords and updates the plug-in. What is the cheapest way in now? How many hours of our work does this plan cost, and what does it gain?
::: solution
Guessing now costs 200 hours and the plug-in 80. A fake message still costs 3 and the mailbox 5. So the cheapest way is the fake message with 3 hours. The plan costs 3 hours of our work and gains one hour. The second factor alone costs the same and brings the price to 5 hours.
```check
same(need_(guess=200,plug=80),3); same(need_(factor=20),5)
```
:::
::::

:::: exercise A bad first step {#ex-1-2} ★★
Another volunteer starts with longer passwords, because everybody talks about them. Then the second factor is added, and the five hours are used up. What does the attacker need now? Why is that so much less than 22 hours?
::: solution
The attacker needs 5 hours, by way of the mailbox. Both measures guard the same way in, the log-in. The second factor alone would have closed it. The two hours for longer passwords would have been enough for the mailbox and the plug-in, which are now the open doors.
```check
same(need_(guess=200,factor=20),5)
```
:::
::::

:::: exercise When practice pays {#ex-1-3} ★★
Practising with fake messages belongs to no best plan up to nine hours. With ten hours it belongs to the best plan, together with everything except the encrypted laptop. What does the attacker need then? Explain why it gains nothing in the best plans before that.
::: solution
With the second factor the fake message costs $3+20=23$ hours and guessing $2+20=22$. Practice raises the first number only. While short passwords can be guessed, the cheapest way stays at 22 hours. With longer passwords guessing costs 220 hours, the fake message becomes the cheapest way at 23, and practice raises it to $6+20=26$. The plan takes $2+3+1+1+3=10$ hours.
```check
same([need_(factor=20,plug=80,recovery=60),need_(factor=20,plug=80,recovery=60,guess=200),need_(factor=20,plug=80,recovery=60,message=6),need_(factor=20,plug=80,recovery=60,guess=200,message=6)],[22,23,22,26]); same(2+3+1+1+3,10)
```
:::
::::

:::: exercise Four hours are not enough {#ex-1-4} ★★★
Show without a list of all sets that no plan of at most four hours makes the attacker need more than 6 hours.
::: solution
To push the price above 6 hours, every way in must cost more than 6. The plug-in costs exactly 6, so it has to be updated, and that takes 1 hour. The mailbox costs 5, so its recovery questions have to go, and that takes 1 hour. The fake message costs 3, and practice raises it only to 6. So the second factor is needed, and that takes 3 hours. Together that is 5 hours.
```check
M_ = {'g':(2,{'guess':200}),'f':(3,{'factor':20}),'p':(1,{'plug':80}),'r':(1,{'recovery':60}),'l':(2,{'laptop':90}),'m':(3,{'message':6})}
import itertools
plans_ = [c_ for k_ in range(7) for c_ in itertools.combinations(M_,k_)]
price_ = lambda c_: need_(**{k_:v_ for n_ in c_ for k_,v_ in M_[n_][1].items()})
hours_ = lambda c_: sum(M_[n_][0] for n_ in c_)
same([max(price_(c_) for c_ in plans_ if hours_(c_)<=b_) for b_ in range(13)],[2,2,3,5,6,22,22,23,23,23,26,26,26])
same(max(price_(c_) for c_ in plans_ if len(c_)<=3),22)
```
:::
::::

:::: exercise A tree for the booking page {#ex-1-5} ★★
Draw a tree for the third row of the first table. The booking page is down on the day before opening. Find at least three ways it can happen, including one without an attacker. Which of your ways would you close first?
::: solution nocheck
Here is one answer. Somebody floods the page with requests. Somebody logs in as a volunteer and deletes the bookings. Or nobody renews the name of the website, and it expires. The last one needs no attacker at all, so its price is zero. Automatic renewal closes it in a quarter of an hour. Then comes the log-in, which the second factor already guards. Against a flood the café needs help from the company that runs its server, and a printed list of bookings keeps the evening going.
:::
::::

## Check yourself {#quiz}

```quiz
? An attacker needs all three steps of a branch. How do you get its price?
- [ ] Take the cheapest step.
- [x] Add up the three steps.
- [ ] Take the most expensive step.
> The cheapest branch counts only where one of several is enough.

? A measure leaves the cheapest way in as cheap as before. What follows?
- [ ] It is a waste of time.
- [x] It may still belong to the best set.
- [ ] It makes the attack easier.
> The update of the plug-in gains nothing alone and 16 hours once the other doors are closed.

? You are unsure about one of your estimates. What do you do first?
- [ ] Give up the tree until all numbers are known.
- [ ] Look for the exact value of every number.
- [x] Check whether another value would change the plan.
> Only a guess that can change the decision is worth the work of finding out.
```
