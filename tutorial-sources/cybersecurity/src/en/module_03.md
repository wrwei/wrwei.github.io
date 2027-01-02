---
title: Who sent this message?
part: 2
minutes: 95
needs: "[hashes from Module 2](module_02_EN.html#hash), [names and HTTPS](../cs/module_11_EN.html#s5)"
lead: A message tells the website that order 17 has been paid. Anybody can send such a message. And the padlock in the browser promises less than most people think.
goals:
  - Choose between a checksum, a message code and a signature
  - Stop an old message from being used twice
  - Say what the padlock promises, and why a passkey does not work on a fake page
---

## A message that anybody can write {#claim}

Visitors can now order spare parts on the café’s website. The money goes through a payment service. When somebody has paid, the service sends our website a short message, for example `payment=803;order=17;paid=2.00`. Then a volunteer hands over the part.

Anybody can find out the address that receives these messages. So what stops somebody from sending `payment=803;order=17;paid=20.00` after paying two euros?

A hash beside the message seems to help. Whoever changes the text by accident gets a different hash, and the website notices. That is a **checksum**, and it is good at finding damage. But an attacker does not act by accident. Whoever changes the text calculates the new hash as well. A hash needs no secret, so everybody can make one.

## A secret makes the difference {#mac}

Let the payment service and our website share a secret key, and mix it into the hash. The result is a **message authentication code**, or MAC. Whoever knows the key can calculate it. Nobody else can, even after seeing many messages with their codes. The usual method is called [HMAC](https://www.rfc-editor.org/rfc/rfc2104), and Python has it in the library. Do not build your own by putting the key in front of the text and hashing both. With SHA-256 somebody could then add to the end of a message without knowing the key.

One gap remains. An attacker who catches a genuine message can send it again, unchanged. Its code is still right. Against such a **replay** the website must remember which payments it has already counted.

The script tries four ways to protect the message against four things that may arrive. Which attempts will each of them let through?

::: compute Four ways to protect one message
```python
import hashlib, hmac

KEY = b"known only to the payment service and to us"

def checksum(text):
    return hashlib.sha256(text.encode()).hexdigest()

def mac(text):
    return hmac.new(KEY, text.encode(), "sha256").hexdigest()

def website(protection):
    """Return a function that decides whether the website believes a message."""
    counted = set()
    def believes(text, code):
        if protection == "checksum" and code != checksum(text):
            return False
        if "MAC" in protection and not hmac.compare_digest(code, mac(text)):
            return False
        if "memory" in protection:
            payment = text.split(";")[0]
            if payment in counted:
                return False
            counted.add(payment)
        return True
    return believes

real, forged = "payment=803;order=17;paid=2.00", "payment=803;order=17;paid=20.00"
print("                  real  changed  changed, new hash  sent twice")
for protection in ("nothing", "checksum", "MAC", "MAC and memory"):
    believes = website(protection)
    code = checksum(real) if protection == "checksum" else mac(real)
    tries = (real, code), (forged, code), (forged, checksum(forged)), (real, code)
    answers = ["yes" if believes(*one) else "no" for one in tries]
    print(f"{protection:16}{answers[0]:>6}{answers[1]:>9}{answers[2]:>19}{answers[3]:>12}")
```
```output
                  real  changed  changed, new hash  sent twice
nothing            yes      yes                yes         yes
checksum           yes       no                yes         yes
MAC                yes       no                 no         yes
MAC and memory     yes       no                 no          no
```
:::

Only the last line lets the real message through once and nothing else. Notice the order in the code. The website checks the MAC first and only then remembers the number. The other way round, an attacker could send a forged message with number 804, and the real payment 804 would be turned away later.

The function `compare_digest` takes equally long for every wrong code of the same length. An ordinary comparison may stop at the first wrong character, and the time it takes could give away how much of a guess was right.

::: widget name=who-sent-it
Pick a protection and an attack. Which attacks does the checksum stop? Which one does only the memory stop? Find the one that no protection here can stop. (The checksum stops only damage. The memory stops the repeated message. A stolen key defeats them all.)
:::

## A secret that only one side has {#sign}

With a MAC both sides hold the same key. That has two consequences. In a quarrel the payment service can say that we wrote the message ourselves. We have the key, so nobody can prove the opposite. And if ten volunteers are to check notes from the treasurer, all ten need the key. Then each of them could forge such a note.

A **digital signature** uses two keys that belong together. The treasurer signs with a private key. Everybody can check the signature with the public key, and nobody can sign with that one.

How can that work? One method needs nothing but a hash function. [Leslie Lamport described it in 1979](https://www.microsoft.com/en-us/research/publication/constructing-digital-signatures-one-way-function/). The treasurer draws 256 pairs of long random numbers and keeps them private. The hashes of all these numbers are published. To sign a text, the treasurer calculates its hash, which has 256 bits. Pair 1 belongs to the first bit, pair 2 to the second, and so on. For a 0 the treasurer shows the first number of the pair and for a 1 the second. If the hash begins with 0 1 1, that means the first number of pair 1 and the second numbers of pairs 2 and 3. Anybody can hash the shown numbers and compare them with the published hashes.

::: compute Sign with a hash function
```python
import hashlib, random

rng = random.Random(1)          # so that every run is the same; a real key needs the module secrets

def sha(data):
    return hashlib.sha256(data).digest()

def new_keys():
    private = [(rng.randbytes(32), rng.randbytes(32)) for _ in range(256)]
    return private, [(sha(zero), sha(one)) for zero, one in private]

def bits(text):
    number = int.from_bytes(sha(text.encode()), "big")
    return [number >> i & 1 for i in range(256)]            # the 256 bits of the hash

def sign(private, text):
    return [pair[bit] for pair, bit in zip(private, bits(text))]

def check(public, text, signature):
    return all(sha(part) == pair[bit]
               for part, pair, bit in zip(signature, public, bits(text)))

private, public = new_keys()
note = "Gifts go to account 1234"
signature = sign(private, note)
changed = "Gifts go to account 9999"
missing = sum(a != b for a, b in zip(bits(note), bits(changed)))
print("note:", check(public, note, signature))
print("changed note:", check(public, changed, signature))
print("numbers the forger does not have:", missing)
```
```output
note: True
changed note: False
numbers the forger does not have: 131
```
:::

The changed note has a different hash, and about half of its bits differ. For each of these bits the forger would need the other number of the pair, and the treasurer has never shown it.

A key of this kind may be used only once, and [an exercise](#ex-3-3) shows why. The signatures in everyday use have short keys that can sign as often as you like. They rest on hard problems of number theory. For you as a user the rules are the same. Keep the private key secret, publish the other one, and check the signature before you trust the text.

## Whose key is it? {#names}

A public key is just a number. Who says that it belongs to the café? Another signature does. A **certificate** is a signed statement such as “this public key belongs to repair-cafe.example”. Browsers come with a list of organisations whose signatures they accept. These organisations check that whoever asks for a certificate controls the name.

When you open our page, the server proves that it holds the private key for the name in the address bar. After that nobody on the way can read or change what you send. This is what the **padlock** stands for, and it is a lot. (Some browsers now show a different sign there.) But it says nothing about whether the owner of the name is honest, or whether it is the name you wanted. Anybody can register `repair-cafe-login.example` and get a proper certificate for it in minutes.

Suppose Ana lands on that page. It has a padlock too. She types her password and the code from her telephone, and both are passed on, as in [Module 2](module_02_EN.html#second). A person compares names badly. A computer does it well, and that is the idea of a **passkey**. Ana’s telephone makes a new pair of keys for every website and stores it with the name. At log-in the website sends a random number, the browser adds the name from the address bar, and the telephone signs both.

::: compute A passkey and a page with the wrong name
```python
import hashlib, random

rng = random.Random(1)                          # a real key needs the module secrets

def sha(data):                                  # from here to check: as in the box above
    return hashlib.sha256(data).digest()

def new_keys():
    private = [(rng.randbytes(32), rng.randbytes(32)) for _ in range(256)]
    return private, [(sha(zero), sha(one)) for zero, one in private]

def bits(text):
    number = int.from_bytes(sha(text.encode()), "big")
    return [number >> i & 1 for i in range(256)]

def sign(private, text):
    return [pair[bit] for pair, bit in zip(private, bits(text))]

def check(public, text, signature):
    return all(sha(part) == pair[bit]
               for part, pair, bit in zip(signature, public, bits(text)))

REAL, FAKE = "repair-cafe.example", "repair-cafe-login.example"
private, public = new_keys()
telephone = {REAL: private}                     # one private key for each name

def answer(address_bar, number):
    """What the telephone sends for the page that the browser shows."""
    key = telephone.get(address_bar)
    return sign(key, f"{address_bar} {number}") if key else None

def log_in(number, reply):
    return reply is not None and check(public, f"{REAL} {number}", reply)

number = rng.randrange(10**12)                  # the real website asks with a random number
print("on the real page:", log_in(number, answer(REAL, number)))
print("fake page passes the number on:", log_in(number, answer(FAKE, number)))
telephone[FAKE] = new_keys()[0]                 # Ana even makes a passkey for the fake page
print("with a key for the fake page:", log_in(number, answer(FAKE, number)))
```
```output
on the real page: True
fake page passes the number on: False
with a key for the fake page: False
```
:::

The fake page gets nothing that it can use. Either the telephone has no key for that name, or it signs the wrong name with a key that our website does not know. With a passkey Ana cannot make this mistake, however tired she is. But the website must then stop accepting her password and code, or the fake page simply asks for those. The random number takes care of replays, because an old answer fits no new number. The standard behind passkeys is called [WebAuthn](https://www.w3.org/TR/webauthn/). Our script uses each key only once. Real passkeys use the other kind, which can sign as often as needed.

## Exercises {#exercises}

:::: exercise Four jobs, four tools {#ex-3-1} ★
Choose a tool for each job and give a reason. (a) Find out whether a large file was damaged on a USB stick. (b) Protect messages between the payment service and the website. (c) Let all visitors check a notice from the treasurer. (d) Store the passwords of the volunteers.
::: solution nocheck
(a) A checksum is enough, because chance does not recalculate it. (b) A MAC with a shared key, plus a memory for payment numbers. Only these two sides need to check it. (c) A signature. Two hundred visitors can check it without being able to forge it. (d) A slow hash with a salt for each person, as in Module 2. A plain checksum would help whoever steals the table.
:::
::::

:::: exercise A shorter code {#ex-3-2} ★★
To save space somebody cuts the MAC to its first 32 bits. An attacker sends 100 guesses a second. How long does it take on average until a forged message gets through? Would 64 bits be enough?
::: solution
There are $2^{32}$ codes, and on average half of them are needed. That takes $2^{31}/100\approx21$ million seconds, or about 250 days. Somebody who runs a website for years should not rely on that. With 64 bits it takes $2^{63}/100$ seconds, about 2.9 billion years. Here each guess has to go through our website, so nobody can speed it up at home. The standard asks for at least half of the hash, here 128 bits, so it is best to leave the code whole.
```check
rounds(2**31/100/1e6,'21'); rounds(2**31/100/86400,'249'); rounds(2**63/100/86400/365.2425/1e9,'2.9')
```
:::
::::

:::: exercise One key, two notes {#ex-3-3} ★★★
The treasurer signs two different notes with the same key from the second script. How many of the 512 private numbers have then been shown, on average? How likely is it that somebody can sign a third text of their choice with them? What about after three notes, if the forger tries ten billion variants of the text in a second?
::: solution
In each pair the first note shows one number. The second note shows the other one with probability $\frac12$. That makes $256+128=384$ numbers on average. For a new text the needed number of a pair is missing only if both notes showed the other one, which has probability $\frac14$. So all 256 are there with probability $(3/4)^{256}\approx10^{-32}$, which is hopeless. After three notes it is $(7/8)^{256}\approx1.4\cdot10^{-15}$. So about $7\cdot10^{14}$ variants are needed, and at ten billion a second that takes about 20 hours. After four notes it takes a fraction of a second. So use such a key once.
```check
same(256+Rational(256,2),384); rounds((3/4)**256*1e32,'1.0'); rounds((7/8)**256*1e15,'1.4'); rounds((8/7)**256/1e14,'7.0'); rounds((8/7)**256/1e10/3600,'19'); holds((16/15)**256/1e10<0.01)
import hashlib, random
r_ = random.Random(3); known_ = []
for _ in range(400):
    a_, b_ = (int.from_bytes(hashlib.sha256(r_.randbytes(9)).digest(),'big') for _ in 'ab'); known_.append(256+bin(a_^b_).count('1'))
holds(383<sum(known_)/400<385)
```
:::
::::

:::: exercise How long must the website remember? {#ex-3-4} ★★
The list of counted payments grows for ever. Somebody suggests that each message should carry the time, and the website should refuse messages older than five minutes. What may the website then forget, and what must it never forget? At most 40 messages arrive in a minute. How long does the list get? What goes wrong if the clock of the website is six minutes fast?
::: solution
A message older than five minutes is refused anyway, and one from the future must be refused too. So the website may forget after five minutes which messages it has seen. That leaves at most $5\cdot40=200$. But it must never forget which orders are paid. That belongs to the order itself. The time must be part of the text that the MAC protects, or the attacker writes a new one. If our clock is six minutes fast, every genuine message looks at least six minutes old and is refused. So let the clock set itself from a time server, and let the service send a payment again, with a new time, until we confirm it. If the first message did arrive, the order is already marked as paid, and nothing is counted twice.
```check
same(5*40,200)
```
:::
::::

:::: exercise What the padlock said {#ex-3-5} ★
Ben gets a message with a link, sees a padlock on the page and concludes that the page is safe. Correct his sentence. What should he look at, and what would help him more than looking?
::: solution nocheck
The padlock means that the connection leads to the owner of the name in the address bar and that nobody on the way reads along. It does not say who that owner is. Ben should compare the name, letter by letter, with the one he expects. It helps more not to depend on his eyes. He can open the page from his own bookmark, let the password manager fill in the password, which it does only for the right name, or use a passkey.
:::
::::

## Check yourself {#quiz}

```quiz
? An attacker changes a message and the SHA-256 checksum beside it. What does the receiver notice?
- [x] Nothing, because anybody can calculate a fitting checksum.
- [ ] The change, because SHA-256 cannot be forged.
- [ ] The change, but only if the message is long.
> A checksum has no secret. It finds accidents.

? Why is a MAC unsuitable for a notice that 200 visitors should be able to check?
- [ ] It is too slow.
- [ ] It can only protect numbers.
- [x] Everybody who can check it could also forge it.
> Checking a MAC needs the same secret key as making one. A signature separates the two.

? A page shows a padlock. What do you know?
- [ ] Its owner is honest.
- [x] The connection leads to the owner of the name in the address bar.
- [ ] The page cannot contain false statements.
> A fake page can have a proper certificate for its own name.
```
