---
title: Who may do what?
part: 2
minutes: 85
needs: "[authentication and permission](../cs/module_14_EN.html#s3), Python dictionaries and sets"
lead: Change one digit in the address of your booking, and you see the telephone number of a stranger. Nobody broke in. The page never asked whether you may.
goals:
  - Check every request against one rule that says no by default
  - Test all combinations of people, actions and bookings
  - Work out how far somebody gets with one stolen account
---

## Change 17 to 18 {#number}

Mia books a place and gets a link, `repair-cafe.example/booking?id=17`. It shows her name, her telephone number and her broken lamp. Out of curiosity she changes the 17 to 18 and reads about Noah’s toaster.

The page does ask visitors to log in. It knows that this is Mia. It just never asks whether booking 18 is hers. Logging in answers “Who are you?”, which is called **authentication**. “What may you do?” is a second question, called **authorisation**, and the server has to ask it for every single booking. This gap stands [in first place](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) on a well-known list of faults in web services.

Two repairs look good and are not enough. Leaving out the link to booking 18 does not help, because Mia never used a link. Random numbers such as `id=8f3k…` are harder to guess, and they still turn up in forwarded messages and in the history of a shared laptop. The server has to check.

## One rule that says no {#deny}

Besides the ten volunteers two coordinators organise the evenings. Write down who may do what. Anything that is not in the table is forbidden. This is called **deny by default**.

| Role | Read a booking | Cancel it | Export the list |
| --- | --- | --- | --- |
| Visitor | Only their own | Only their own | No |
| Volunteer | Only for today | No | No |
| Coordinator | Yes | Yes | Yes |
| Anybody else | No | No | No |

Put this table into one function, and let every page call it. With the rule in one place you can also test it completely. The café has 30 bookings, 12 of them for today. There are 30 visitors with one booking each, 10 volunteers, 2 coordinators and strangers, of whom one is enough for a test.

::: example How often should the answer be yes?
There are 43 people, 3 actions and 30 bookings, so $43\cdot3\cdot30=3{,}870$ possible requests. Each visitor may do two things with one booking, which makes 60. Each volunteer may read 12 bookings, which makes 120. The coordinators may do everything, which makes $2\cdot3\cdot30=180$. Together 360 answers should be yes and 3,510 no.
```check
same((30+10+2+1)*3*30,3870); same(30*2+10*12+2*3*30,360); same(3870-360,3510)
```
:::

::: compute Ask all 3,870 questions
```python
people = ([{"name": f"visitor {i}", "role": "visitor"} for i in range(30)]
          + [{"name": f"volunteer {i}", "role": "volunteer"} for i in range(10)]
          + [{"name": f"coordinator {i}", "role": "coordinator"} for i in range(2)]
          + [{"name": "stranger", "role": None}])
bookings = [{"id": i, "visitor": f"visitor {i}", "today": i < 12} for i in range(30)]
ACTIONS = ("read", "cancel", "export")

def logged_in(person, action, booking):
    return person["role"] is not None           # what the website does now

def may(person, action, booking):
    """Yes only if a line of the table allows it. Otherwise no."""
    if person["role"] == "coordinator":
        return action in ("read", "cancel", "export")
    if person["role"] == "volunteer":
        return action == "read" and booking["today"]
    if person["role"] == "visitor":
        # A real website compares account numbers here, because two people can share a name.
        return action in ("read", "cancel") and booking["visitor"] == person["name"]
    return False

for rule in (logged_in, may):
    yes = {}
    for person in people:
        for action in ACTIONS:
            for booking in bookings:
                if rule(person, action, booking):
                    yes[person["role"]] = yes.get(person["role"], 0) + 1
    print(f"{rule.__name__:10}{sum(yes.values()):5} times yes  {yes}")
```
```output
logged_in  3780 times yes  {'visitor': 2700, 'volunteer': 900, 'coordinator': 180}
may         360 times yes  {'visitor': 60, 'volunteer': 120, 'coordinator': 180}
```
:::

The old page says yes 3,780 times instead of 360. The new function agrees with the count by hand, role by role. A test like this takes a fraction of a second. Run it whenever somebody touches the rule.

Every line of the function names what is allowed, and the last one says no to everybody else. Suppose somebody adds a new action next month, say sending a letter to a visitor, and forgets the rule. Then everybody gets a no, and somebody complains the same day. With a list of things that are forbidden everybody would get a yes, and nobody would complain.

## How far does one account reach? {#reach}

All ten volunteers can change the donation page. When the website was set up, it was easier to give everybody every right. None of them has ever misused it. But in Module 1 we asked what an attacker needs, and the answer was the password of any one of the ten.

Ask of every account what it opens, and what that opens in turn. Volunteers can enter the admin page. The admin page shows the key of the server, a secret that opens all its files and the backups. The shared mailbox receives the links for new passwords. And the browser of the shared laptop remembers the password of the mailbox. The things that can be reached from a stolen account are its **blast radius**.

::: compute Everything that one stolen thing opens
```python
OPENS = {
    "volunteer": ["today's bookings", "admin page"],
    "coordinator": ["today's bookings", "admin page"],
    "admin page": ["all bookings", "donation page", "server key"],
    "server key": ["website files", "backups"],
    "mailbox": ["letters", "volunteer", "coordinator"],     # it receives links for new passwords
    "laptop": ["mailbox"]}                                  # its browser remembers the password
GOODS = {"today's bookings", "all bookings", "donation page", "website files", "backups", "letters"}

def reach(start, opens):
    found, waiting = {start}, [start]
    while waiting:
        for thing in opens.get(waiting.pop(), []):
            if thing not in found:
                found.add(thing)
                waiting.append(thing)
    return sorted(found & GOODS)

def without(opens, *pairs):
    """A copy in which some doors are closed."""
    return {here: [thing for thing in there if (here, thing) not in pairs]
            for here, there in opens.items()}

RIGHTS = [("volunteer", "admin page")]
RESETS = [("mailbox", "volunteer"), ("mailbox", "coordinator")]
KEY = [("admin page", "server key")]
plans = {"today": [], "volunteers are no admins": RIGHTS, "resets go to own mail": RESETS,
         "both": RIGHTS + RESETS, "both, key kept apart": RIGHTS + RESETS + KEY}
print("things reached from    volunteer  coordinator  laptop")
for name, pairs in plans.items():
    counts = [len(reach(start, without(OPENS, *pairs))) for start in ("volunteer", "coordinator", "laptop")]
    print(f"{name:26}{counts[0]:6}{counts[1]:13}{counts[2]:8}")
```
```output
things reached from    volunteer  coordinator  laptop
today                          5            5       6
volunteers are no admins       1            5       6
resets go to own mail          5            5       1
both                           1            5       1
both, key kept apart           1            3       1
```
:::

Today any volunteer’s password opens five of the six things, and the laptop opens all six. Taking away the rights of the volunteers reduces the first number to one. But the laptop still reaches everything, by way of the mailbox and a new password for a coordinator. Sending the links to each person’s own mail shuts that way, and leaves the first number at five. Only both changes together bring both numbers down to one. As in Module 1, judge the measures as a set.

The principle is called **least privilege**. Everybody gets the rights that their work needs, and no more. It is not a sign of mistrust. It protects the volunteers too, because nobody has to wonder whether it was their account.

::: widget name=blast-radius
Steal the password of a volunteer. Which single change helps most? Then steal the laptop. Does the same change help there? What does a stolen coordinator account still reach after all three changes? (Closing the admin page to volunteers helps against the password, and sending the links to each person’s own mail helps against the laptop. The coordinator still reaches three things, because their work needs them.)
:::

The coordinators remain a risk, and that is unavoidable. Somebody has to be able to change the donation page. So keep their number small, give them a second factor first, and let them do their daily work with an ordinary account.

## Shared secrets grow old {#keys}

The mailbox has one password, and ten volunteers know it. So do six people who left the café long ago. A shared secret is known to everybody who was ever told, and nobody can take it back.

Suppose three volunteers leave each year, and there are four shared passwords. After each departure all four have to be changed, and the nine others have to be told. With accounts for each person somebody switches off one account, and nobody else notices.

```check
same(3*4,12); same(3*4*9,108)
```

| Three people leave in a year | Changes | Messages to others |
| --- | --- | --- |
| Four shared passwords | 12 | 108 |
| A personal account for everybody | 3 | 0 |

So nobody will keep up with the first line. A personal account also answers the question who did something, and [the next module](module_06_EN.html) will need that.

Programs have secrets as well. The key of the payment service from [Module 3](module_03_EN.html#mac) stood in the source code of the website, and the code is public on GitHub. Deleting the line does not help, because [the history keeps every version](../git/lesson_11_EN.html#revert). Treat such a key as stolen. Make a new one, switch off the old one, and keep the new one outside the repository, in a file or a setting on the server.

## Exercises {#exercises}

:::: exercise The missing button {#ex-5-1} ★
Only coordinators see a button for exporting the list. The button leads to `/export`. A volunteer types that address and gets the list. What is missing, and where does it belong?
::: solution
Hiding a button is a matter of appearance. The check is missing on the server, in the code that answers `/export`. It has to call the same rule as all other pages, here with the action `export`. Hide the button all the same, because a button that always says no is annoying.
```check
may_ = lambda role_, action_: role_=='coordinator' and action_=='export'
same([may_('volunteer','export'),may_('coordinator','export')],[False,True])
```
:::
::::

:::: exercise Hard to guess {#ex-5-2} ★★
Instead of checking, the café gives each of its 30 bookings a random number with six digits. Somebody tries 100 numbers an hour. How likely is it that at least one booking is found within ten days? Would random numbers with 30 digits solve the problem?
::: solution
In ten days there are 24,000 tries. Each one hits a booking with the probability $30/10^6$. At least one hit has the probability $1-(1-30/10^6)^{24{,}000}\approx51\%$. With 30 digits guessing is hopeless. But the number is part of a link. It stands in the history of browsers, in logs and in forwarded messages, and whoever has it gets in. Long random numbers are a good addition and no replacement for the check.
```check
same(100*24*10,24000); rounds(100*(1-(1-30e-6)**24000),'51')
```
:::
::::

:::: exercise Draw it by hand {#ex-5-3} ★★
The café buys a tablet for the entrance. It stays logged in as a volunteer all day, and its browser remembers the password of the mailbox. Use the situation called “today” in the script. What does a stolen tablet reach? What does it reach after the two changes called “both”? Name one more change that would help.
::: solution
Today it reaches all six things. The account opens five of them, and the mailbox opens everything. After both changes it reaches today’s bookings through the account and the letters through the mailbox. The tablet needs neither the mailbox nor the whole volunteer account. Give it an account of its own that can only show and tick off today’s bookings, and let it log out in the evening.
```check
G_ = {'v':['day','adm'],'c':['day','adm'],'adm':['all','don','key'],'key':['web','bak'],'m':['let','v','c'],'l':['m'],'t':['v','m']}
def go_(s_,g_):
    f_={s_}; w_=[s_]
    while w_:
        for x_ in g_.get(w_.pop(),[]):
            if x_ not in f_: f_.add(x_); w_.append(x_)
    return f_&{'day','all','don','web','bak','let'}
cut_ = lambda *p_: {k_:[x_ for x_ in v_ if (k_,x_) not in p_] for k_,v_ in G_.items()}
both_ = cut_(('v','adm'),('m','v'),('m','c'))
same(len(go_('t',G_)),6); holds(go_('t',both_)=={'day','let'})
same([len(go_(s_,G_)) for s_ in 'vcl'],[5,5,6]); same([len(go_(s_,both_)) for s_ in 'vcl'],[1,5,1])
same(len(go_('c',cut_(('v','adm'),('m','v'),('m','c'),('adm','key')))),3)
```
:::
::::

:::: exercise The last day {#ex-5-4} ★★
Dot leaves the café on good terms. She had a personal account, knew the password of the mailbox and once copied the key of the payment service to her own computer. List what has to be done today. Why is “we trust her” not an argument against it?
::: solution nocheck
Switch off her account and end its sessions. (A session is the time between logging in and logging out.) Change the password of the mailbox and tell the others, or better, use the occasion to give everybody access with their own account. Make a new key for the payment service and switch off the old one. This is not about Dot. Her computer may be stolen or sold, and then her old rights are in other hands. Without rights she cannot be suspected either.
:::
::::

:::: exercise A tidier rule {#ex-5-5} ★★★
A volunteer replaces the whole rule by the line `return action not in FORBIDDEN[person["role"]]`, with a table of what each role must not do, and says that nothing has changed. What does the test with its 3,870 questions say? Later the website learns the new action `delete`, and nobody touches the tables. How many of the 43 people may then delete bookings in each version? Write a test that would have caught this.
::: solution
The new line never looks at the booking. Every visitor may now read and cancel all 30, and every volunteer may read all 30. Among the people with accounts the test counts 2,280 times yes instead of 360, and at the stranger the program stops with an error, because that role is not in the table. With the original function nobody may `delete`, because no line allows it. With the table of forbidden things all 42 people with an account may. The test should contain an action that does not exist. For every role and every booking `may(person, "no such action", booking)` has to be no. That test fails on the new version from the first day on.
```check
bad_ = {'visitor':{'export'},'volunteer':{'cancel','export'},'coordinator':set()}
roles_ = ['visitor']*30+['volunteer']*10+['coordinator']*2
same(sum('delete' not in bad_[r_] for r_ in roles_),42); same(30*sum(a_ not in bad_[r_] for r_ in roles_ for a_ in ('read','cancel','export')),2280)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Mia is logged in and opens booking 18. What must the server check?
- [ ] Only that she is logged in
- [x] Whether Mia may read booking 18
- [ ] Whether she came from a link on the website
> Logging in says who she is. The permission depends on the person, the action and the booking.

? What does “deny by default” mean?
- [ ] Every request is refused until somebody complains.
- [x] A request is refused unless a rule allows it.
- [ ] Every user has to be approved twice.
> A forgotten rule then leads to a no, which is noticed, and not to a silent yes.

? A password stood in a public Git repository for an hour and was then deleted. What now?
- [ ] Nothing, because it is gone.
- [ ] Delete the repository.
- [x] Make a new password and switch off the old one.
> The history and every copy still contain it. Programs search public repositories for such keys all the time.
```
