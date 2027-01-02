---
title: Project — the café’s bad Monday
part: 3
minutes: 150
needs: the modules before this one
lead: On Monday morning a visitor asks why the café has a new bank account. Find out what happened, repair the website, and prove that it still works for the people it is meant for.
goals:
  - Reconstruct a break-in from log entries and say what they do not show
  - Turn every attack into a test that stays
  - Write a report that separates what is proven from what is assumed
---

## Monday, half past eight {#monday}

A visitor calls. The donation page shows an account in another town. Is that right? It is not.

You are the person who looks after security. The plans of the earlier lessons are still on paper, because nobody has found the hours yet. There is no second factor, and every volunteer can still open the admin page. But you have read [Module 6](module_06_EN.html#respond), so you do not tidy up. You switch the donation page off, end all sessions, copy the logs and put the kettle on. Then you write down what you need to know.

1. How did they get in?
2. What did they read, and what did they change?
3. Which gifts went to the wrong account?

Three explanations come to mind. Somebody guessed a password. Somebody had a password from elsewhere. Or somebody used a hole in the plug-in. Before you look, decide which entries in the log would speak for each of them. Otherwise you will find what you expect.

| Explanation | What the log should show |
| --- | --- |
| Guessed password | Many wrong tries before the first success |
| Password from elsewhere | A success at the first try, from a new address |
| Hole in the plug-in | A changed page without any log-in |

::: compute Read the weekend
```python
import random

random.seed(7)
# Each entry: hours since Saturday 0:00, address, account, what happened, detail
log = []
for day in (0, 1):
    for name in ("Ana", "Ben", "Eve", "Hal"):
        hour = 24*day + random.uniform(9, 20)
        if random.random() < 0.3:
            log.append((hour - 0.01, f"{name}'s home", name, "wrong password", ""))
        log.append((hour, f"{name}'s home", name, "log-in", ""))
        log.append((hour + 0.1, f"{name}'s home", name, "read booking", random.randint(1, 30)))
log.append((26.78, "address X", "Hal", "log-in", ""))
log += [(26.8 + i/1000, "address X", "Hal", "read booking", i) for i in range(1, 31)]
log.append((26.92, "address X", "Hal", "changed page", "donation"))
gifts = [(20.5, 15), (31.2, 20), (35.0, 10), (43.7, 40), (55.1, 15)]     # hour and euros
PAGE_OFF = 56.6                                                         # Monday, 8:36

def clock(hour):
    minutes = int(hour*60)
    return f"{('Sat', 'Sun', 'Mon')[minutes//1440]} {minutes//60 % 24:02}:{minutes % 60:02}"

log.sort(key=lambda entry: entry[0])
change = next(entry for entry in log if entry[3] == "changed page")
when, address, account = change[:3]
print(f"{clock(when)}  {change[4]} page changed by {account} from {address}")
theirs = [entry for entry in log if entry[1] == address]
print(f"{clock(theirs[0][0])}  first entry from {address}: {theirs[0][3]}")
print("wrong passwords from there:", sum(entry[3] == "wrong password" for entry in theirs))
print("other accounts used from there:", len({entry[2] for entry in theirs} - {account}))
print("bookings read from there:", len({entry[4] for entry in theirs if entry[3] == "read booking"}))
lost = [euros for hour, euros in gifts if when < hour < PAGE_OFF]
print(f"gifts while the page was wrong: {len(lost)}, {sum(lost)} euros")
```
```output
Sun 02:55  donation page changed by Hal from address X
Sun 02:46  first entry from address X: log-in
wrong passwords from there: 0
other accounts used from there: 0
bookings read from there: 30
gifts while the page was wrong: 4, 85 euros
```
:::

Hal’s account opened at the first try, at a quarter to three on Sunday morning, from an address that is nowhere else in this log. So nobody guessed from there this weekend. And a changed page without a log-in, as a hole in the plug-in would leave it, is not there either. Hal used the same four random words in the bicycle club. With a plain hash they last about two days, as [Module 2](module_02_EN.html#time) showed. That fits, and it is still only the best explanation. The log shows that somebody had the password. It does not show from where.

Within minutes that somebody read all 30 bookings with names and telephone numbers, changed the donation page and left. Four gifts of 85 euros in all went to the wrong account.

```check
same(20+10+40+15,85)
```

## Who has to hear about it? {#tell}

It would be comfortable to speak only about the money. But the list of visitors has been copied too, and 30 people may now get calls from somebody who knows their name and their broken toaster.

The four givers come first. They can call their own banks, and a transfer can sometimes still be stopped. The 30 visitors are told what was copied, when, and what they should watch out for. The bicycle club should know that its table is in use, and the police that money was stolen. And since personal data was read, the authority for data protection in Europe wants a report without delay, [at the latest after 72 hours](https://gdpr-info.eu/art-33-gdpr/), unless there is hardly any risk to the people concerned. The clock started when you found out, at half past eight.

## Every attack becomes a test {#replay}

Now the website itself. Hal’s password is changed and the page is right again. Is the café safe? The same night could repeat itself with any other password. And while you were looking, you found other gaps that nobody has used yet.

So do not repair one case. Write down six attacks from this course as short programs that try them on a copy of the website. After that, repair until none of them works. And because a website that refuses everybody would pass all these tests, the first test is an ordinary day.

::: compute Seven tests and six repairs
```python
import hmac
from html import escape

WORDS = [f"word{i}" for i in range(500)] + ["sunshine1"] + [f"word{i}" for i in range(500, 5000)]
KEY = b"new key of the payment service"
REPAIRS = ("limit", "second factor", "owner check", "escape", "message code", "memory")

def mac(text):
    return hmac.new(KEY, text.encode(), "sha256").hexdigest()

class Website:
    """A small model of the café's website. Each repair can be switched on."""
    def __init__(self, repairs):                # self is the one website that is being tested
        self.repairs = set(repairs)
        # Only this model knows the passwords. A real website stores slow hashes.
        self.passwords = {"Ana": "sunshine1", "Hal": "river candle moss orbit"}
        self.bookings = {17: ("Mia", "lamp"), 18: ("Noah", "toaster")}
        self.wrong, self.counted, self.paid = {}, set(), 0

    def log_in(self, name, password, code=None):
        if "limit" in self.repairs and self.wrong.get(name, 0) >= 10:
            return False
        good = name in self.passwords and self.passwords[name] == password
        if "second factor" in self.repairs:
            good = good and code == "right code"
        self.wrong[name] = 0 if good else self.wrong.get(name, 0) + 1
        return good

    def read(self, person, number):
        owner, thing = self.bookings[number]
        return None if "owner check" in self.repairs and person != owner else thing

    def page(self, name):
        return f"<li>{escape(name) if 'escape' in self.repairs else name}</li>"

    def payment(self, text, code):
        if "message code" in self.repairs and not hmac.compare_digest(code, mac(text)):
            return                              # do not read a message before it is checked
        number, euros = text.split(";")
        if "memory" in self.repairs and number in self.counted:
            return
        self.counted.add(number)
        self.paid += int(euros)

def ordinary_day(site):
    site.payment("payment 8;5", mac("payment 8;5"))
    return (site.log_in("Ana", "sunshine1", "right code") and site.read("Mia", 17) == "lamp"
            and site.page("Mia") == "<li>Mia</li>" and site.paid == 5)

def guess_passwords(site):
    return not any(site.log_in("Ana", word) for word in WORDS)

def use_a_stolen_password(site):
    return not site.log_in("Hal", "river candle moss orbit")

def read_the_next_booking(site):
    return site.read("Mia", 18) is None

def put_a_tag_in_a_name(site):
    return "<b>" not in site.page("<b>Mia</b>")

def invent_a_payment(site):
    site.payment("payment 9;50", "no idea")
    return site.paid == 0

def send_a_payment_twice(site):
    for _ in range(2):
        site.payment("payment 9;5", mac("payment 9;5"))
    return site.paid <= 5                       # never counted more than once

TESTS = (ordinary_day, guess_passwords, use_a_stolen_password, read_the_next_booking,
         put_a_tag_in_a_name, invent_a_payment, send_a_payment_twice)

def failed(repairs):
    """Run every test on a fresh website and return the names of those that fail."""
    return [test.__name__ for test in TESTS if not test(Website(repairs))]

print(f"before: {len(failed([]))} of {len(TESTS)} fail, all but the ordinary day:", failed([])[:2], "...")
print("after: ", failed(REPAIRS) or "all pass")
```
```output
before: 6 of 7 fail, all but the ordinary day: ['guess_passwords', 'use_a_stolen_password'] ...
after:  all pass
```
Before the repairs an ordinary day works, and all six attacks succeed. After them everything passes. But does each repair do its work, or is one of them only decoration? Take out one at a time.

```python
for repair in REPAIRS:
    rest = [other for other in REPAIRS if other != repair]
    print(f"without {repair:14} {failed(rest) or 'all pass'}")
```
```output
without limit          all pass
without second factor  ['use_a_stolen_password']
without owner check    ['read_the_next_booking']
without escape         ['put_a_tag_in_a_name']
without message code   ['invent_a_payment']
without memory         ['send_a_payment_twice']
```
:::

When one of five repairs is gone, exactly one test fails. When the limit is gone, no test fails. A program can then try 5,000 passwords on Ana’s account again and even types the right one. But it does not have the code, and the website does not say which of the two was wrong.

So is the limit unnecessary? No. Two measures guard the same door here, and one of them holds if the other fails. This is called **defence in depth**. But the tests do not show whether the limit works at all. That is a gap in the tests, and [an exercise](#ex-7-2) closes it.

::: widget name=leave-one-out
Leave out one repair, then a second one. Which pair lets somebody in who only guesses? Is there a pair that no test notices? (Only the limit and the second factor together let a guesser in. Every pair is noticed, because each contains at least one repair that has a test of its own.)
:::

## What the tests cannot know {#limits}

All seven tests pass. They show that six known attacks fail on a model with three pages. The model is not the website, and the next attacker may have a seventh idea. What can you still say with good reason?

Some things follow from the way the repair works, for every input. After `escape` there is no `<` in a name. Without the key nobody can calculate the code of a message, as far as anybody knows. Other things are only tested. And some are assumed, for example that nobody will take over the telephone of a coordinator. Put these three groups into your report. Then its readers know how far they can trust each sentence.

## Hand in your report {#deliver}

Write at most two pages for the café. They should contain

1. **What happened**, with times, and what the log does not show,
2. **Who was told**, and what is still to do,
3. **The repairs**, each with the test that would notice if it disappeared,
4. **What is proven, what is tested and what is assumed**, in three separate lists,
5. **The next five hours of work**, chosen with the tree from [Module 1](module_01_EN.html#together).

::: example Points to compare with your report
- **What happened.** On Sunday at 02:46 somebody logged in as Hal at the first try. Within ten minutes 30 bookings were read and the donation page was changed. Four gifts of 85 euros followed. Where the password came from is not proven.
- **Told.** Four givers, 30 visitors, the bicycle club, the police, and the authority within 72 hours.
- **Repairs.** Six, of which five have a test that fails without them. The limit still needs one.
- **Proven.** After `escape` no name contains a `<`, and without the key nobody can calculate the code of a message, as far as anybody knows.
- **Tested.** The six attacks fail on the model. They have not been tried on the real website.
- **Assumed.** Nobody controls a coordinator’s telephone, the copied logs are complete, and there is no second way in that left no trace.
- **Next five hours.** With the second factor in place the mailbox is the cheapest way in with 5 hours, and then the plug-in with 6. So remove the recovery questions (1 h) and update the plug-in (1 h), which brings the price to 22. Use the other three hours to take the admin rights from the volunteers and to restore one backup as a trial.
```check
t_ = 26.78; same([int(t_)-24, int(t_*60)%60],[2,46]); holds((26.92-26.78)*60<10)
```
:::

## Exercises {#exercises}

:::: exercise Another night {#ex-7-1} ★★
Suppose the log had shown this instead. At 02:40 there are 3,100 wrong passwords for Hal from one address, then a success. Which explanation fits now? Which of the two rules from Module 6 would have rung? After the account is blocked, which repair comes first?
::: solution
Now somebody has guessed the password with a list. The rule with five failures of one account in an hour rings in the first second. The rule that counts accounts per address stays silent, because only one account was tried. The second factor comes first, and then the limit, so that a program cannot make 3,100 tries. Hal needs a new password in either case.
```check
holds(3100>=5 and 1<5)
```
:::
::::

:::: exercise A test for the limit {#ex-7-2} ★★★
Write a test that fails without the limit and passes with all six repairs. Then think about the other side. Somebody types ten wrong passwords for Ana every morning, on purpose. What happens, and how could the limit be built better?
::: solution
Let somebody who has the password guess codes. After ten wrong codes even the right one must be refused.

```text
def guess_the_code(site):
    for i in range(10):
        site.log_in("Hal", "river candle moss orbit", f"wrong {i}")
    return not site.log_in("Hal", "river candle moss orbit", "right code")
```

Without the limit the last call succeeds and the test fails. With it the account is closed. (Ten wrong passwords for Ana, followed by the right password and the right code, do just as well.)

But now anybody can shut Ana out by typing nonsense, and then the café has lost availability to save confidentiality. So lock the strange address and not Ana’s own, make each waiting time longer than the last, and send Ana a message. If her password was right each time, she must change it. A passkey does away with the whole problem once the password is switched off, because then there is nothing left to guess.
```check
class S_:
    def __init__(self, limit): self.limit=limit; self.wrong=0
    def log_in(self, code):
        if self.limit and self.wrong>=10: return False
        good=code=='right'; self.wrong+=not good; return good
def test_(s_):
    for i_ in range(10): s_.log_in(i_)
    return not s_.log_in('right')
same([test_(S_(False)),test_(S_(True))],[False,True])
```
:::
::::

:::: exercise A wall {#ex-7-3} ★
Somebody presents a version of the website that refuses every request. How many of the seven tests does it pass? What does the ordinary day have to do with security?
::: solution
It passes all six attack tests, because nothing works, and fails only on the ordinary day. Availability is one of the three things from [Module 1](module_01_EN.html#assets). People also find ways round a website that gets in their way. They send lists by e-mail and share one password. So a measure that makes the work impossible often makes it less safe.
```check
class Wall:
    paid = 0
    def log_in(self, *a_): return False
    def read(self, *a_): return None
    def page(self, n_): return ''
    def payment(self, *a_): pass
w_ = Wall()
ordinary_ = w_.log_in('Ana','sunshine1','right code') and w_.read('Mia',17)=='lamp' and w_.page('Mia')=='<li>Mia</li>' and w_.paid==5
attacks_ = [not any(w_.log_in('Ana',x_) for x_ in 'abc'), not w_.log_in('Hal','river'), w_.read('Mia',18) is None, '<b>' not in w_.page('<b>Mia</b>'), w_.paid==0, w_.paid<=5]
same([bool(ordinary_),sum(attacks_)],[False,6])
```
:::
::::

:::: exercise Which copy? {#ex-7-4} ★★
The website is saved every night at 2 a.m., and seven copies are kept. Which copy do you use for the donation page, which one for the bookings, and by when do you have to decide?
::: solution
The thief came on Sunday at 02:46. The copy of Sunday, 2 a.m., was made 46 minutes earlier and is the youngest clean one. Take the donation page and the program from it. The bookings of Sunday and Monday are missing there. Take them from today’s data and check that none was changed. The clean copy is overwritten after seven nights, by the one of next Sunday. So put it aside today.
```check
same(int(26.78*60)%60,46)
```
:::
::::

:::: exercise The seventh idea {#ex-7-5} ★★★
Find an attack on the café that none of the seven tests covers. Write down how you would test it and which repair belongs to it.
::: solution nocheck
Many answers are possible. A volunteer who is logged in exports the list, which is the question of roles from Module 5. The test asks the rule for every role. Or somebody takes over the shared mailbox and has a new password sent to it. The test asks where the link for a new password goes. Or a file name leads out of the folder with the photographs. Or the amount `1.5` stops the payment function after the number of the payment has been remembered. Then this payment is never counted, even if it is sent again. A good answer names the loss, the way in, the test and the repair.
:::
::::

## Check yourself {#quiz}

```quiz
? The log shows a success at the first try from an unknown address. What does it prove?
- [ ] That the bicycle club gave the password away
- [x] That somebody had the right password
- [ ] That the plug-in has a hole
> Where the password came from is a good guess, but it is not in the log.

? Without the limit for wrong passwords all tests still pass. What follows?
- [ ] The limit is useless.
- [ ] Somebody can now get in by guessing.
- [x] The tests do not show whether the limit works.
> The second factor covers for it. A test of its own would notice if the limit disappeared.

? Why is the ordinary day one of the security tests?
- [x] A website that refuses everybody would pass all the others.
- [ ] It finds the most attacks.
- [ ] It makes the tests run faster.
> Being there for the people it is meant for is part of security.
```
