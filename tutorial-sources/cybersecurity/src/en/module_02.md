---
title: How long does a password last?
part: 1
minutes: 85
needs: "Module 1, [powers](../precalculus/module_07_EN.html#powers), Python dictionaries from [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html)"
lead: A bicycle club nearby has lost its table of passwords. Four of its six passwords could be read at once. Two of our volunteers are members there too.
goals:
  - Tell guessing at the log-in page from guessing with a stolen table
  - Store passwords so that a stolen table gives away little
  - Say what a second factor stops, and what it does not
---

## Two places to guess {#places}

Ana is one of our volunteers. Somebody who wants her password can guess in two places.

At the **log-in page** every guess goes through our server. We can count the guesses and slow them down, say to 100 an hour for each account. Whoever guesses there needs patience.

With a **stolen table** nobody counts. The thief has a copy of what the server uses to check passwords and tries guesses on a computer at home. A good graphics card tests [about twenty billion](https://hashcat.net/forum/post-56468.html) guesses a second if the table was made carelessly. In this lesson we calculate with ten billion.

Between the two lies a factor of 360 billion. So the same password can be fine in the first place and worthless in the second.

```check
same(10**10/Rational(100,3600),360*10**9)
```

## Never store the password {#hash}

A server need not know the passwords. It can store a fingerprint of each one. A **hash function** such as SHA-256 turns any text into 256 bits. The same text always gives the same bits. A small change in the text changes about half of them, and nobody knows a practical way back from the bits to the text. At log-in the server calculates the hash of what was typed and compares it with the stored one.

The bicycle club did exactly that, and still lost four passwords. How?

::: compute Read a stolen table
```python
import hashlib

def quick(password):
    return hashlib.sha256(password.encode()).hexdigest()

# All people and passwords are made up. The thief sees only the names and the hashes.
stolen = {name: quick(password) for name, password in (
    ("Ana", "sunshine1"), ("Kim", "qwerty123"), ("Leo", "sunshine1"),
    ("Pia", "T7#pLw9!xQ"), ("Hal", "river candle moss orbit"), ("Tom", "repaircafe"))}
for name, code in stolen.items():
    print(f"{name:5}{code[:16]}...")

words = ["123456", "password", "qwerty123", "sunshine1", "iloveyou", "repaircafe"]
known = {quick(word): word for word in words}
found = {name: known[code] for name, code in stolen.items() if code in known}
print(len(words), "hashes calculated, found:", found)
```
```output
Ana  284fff3bd254b48c...
Kim  daaad6e5604e8e17...
Leo  284fff3bd254b48c...
Pia  fd97acd213a1c32c...
Hal  85ce02f0cf46d45e...
Tom  f0e188d06408e873...
6 hashes calculated, found: {'Ana': 'sunshine1', 'Kim': 'qwerty123', 'Leo': 'sunshine1', 'Tom': 'repaircafe'}
```
Nobody went back from a hash to a password. The thief went forwards, from a list of likely passwords to their hashes, and looked them up. Ana and Leo even have the same hash, so the table shows that they share a password.

Two changes make this harder. First, give each person a **salt**. That is a random text stored beside the hash and mixed into it. Equal passwords then get different hashes, and a list prepared in advance is useless. Each word has to be tried again for every person. Second, use a hash that is **slow on purpose**. The function below repeats its work 600,000 times.

```python
import secrets
from hmac import compare_digest

ROUNDS = 600_000

def store(password):
    salt = secrets.token_bytes(16)
    return salt, ROUNDS, hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ROUNDS)

def check(password, entry):
    salt, rounds, code = entry                  # keep the rounds too, they will grow over the years
    # compare_digest takes equally long for every wrong hash, see Module 3
    return compare_digest(code, hashlib.pbkdf2_hmac("sha256", password.encode(), salt, rounds))

ana, leo = store("sunshine1"), store("sunshine1")
print("same password, same hash:", ana[2] == leo[2])
print("right and wrong password:", check("sunshine1", ana), check("sunshine2", ana))
print(f"work for {len(words)} words and {len(stolen)} people")
print(f"  plain hash     {len(words):>12,}")
print(f"  with salt      {len(words)*len(stolen):>12,}")
print(f"  salt and slow  {len(words)*len(stolen)*ROUNDS:>12,}")
```
```output
same password, same hash: False
right and wrong password: True False
work for 6 words and 6 people
  plain hash                6
  with salt                36
  salt and slow    21,600,000
```
:::

For one log-in the slow hash costs our server a fraction of a second. The thief pays that price for every single guess. The number 600,000 comes from [the OWASP advice on storing passwords](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Its first choice is a function called Argon2id, which also needs a lot of memory and is harder to speed up with graphics cards. Python’s standard library does not have it, but it has the second choice, `hashlib.scrypt`. In a real project use a tested library for log-ins, and do not write your own.

## How long is long enough? {#time}

Suppose a password was drawn at random from $N$ possibilities. On average somebody finds it after half of them. At $r$ guesses a second that takes $N/(2r)$ seconds.

::: example Three ways to guess
Eight random small letters have $26^8\approx2.1\cdot10^{11}$ possibilities. A stolen table with a plain hash gives them up after about 10 seconds. The slow hash allows only $10^{10}/600{,}000\approx17{,}000$ guesses a second, and the 10 seconds become 73 days. (Each round costs a little more than one plain hash, so the real times are longer still.) At the log-in page it would take 120,000 years.
```check
N_ = 26**8; rounds(N_/1e11,'2.1'); rounds(N_/2/1e10,'10'); rounds(1e10/6e5/1000,'17'); rounds(N_/2/(1e10/6e5)/86400,'73')
rounds(N_/2/(100/3600)/86400/365.2425/10000,'12')
```
:::

| Password | Log-in page | Stolen, plain hash | Stolen, slow hash |
| --- | --- | --- | --- |
| One of the 10,000 most common | 2 days | less than a millionth of a second | 0.3 s |
| 8 random small letters | 120,000 years | 10 s | 73 days |
| 4 random words from a list of 7,776 | 2 billion years | 2 days | 3,500 years |
| 15 random small letters | far longer | 2,700 years | 1.6 billion years |

```check
yr_ = 86400*365.2425; slow_ = 1e10/6e5; page_ = 100/3600
rounds(1e4/2/page_/86400,'2'); holds(1e4/2/1e10<1e-6); rounds(1e4/2/slow_,'0.3')
rounds(7776**4/2/page_/yr_/1e9,'2'); rounds(7776**4/2/1e10/86400,'2'); rounds(7776**4/2/slow_/yr_/100,'35')
rounds(26**15/2/1e10/yr_/100,'27'); rounds(26**15/2/slow_/yr_/1e9,'1.6')
```

Look at the first row. No way of storing helps a common password much. Look at the last. Length beats tricks. But all rows except the first assume that chance chose the password. A person who thinks of a word, adds a digit and turns an `a` into an `@` does what thousands have done before, and the lists know it.

::: widget name=password-time
How many random small letters last a year against a stolen table with a slow hash? How many words do? Then change to the plain hash. (Nine letters or four words with the slow hash, and thirteen letters or five words with the plain one.)
:::

## A long password used twice {#reuse}

Suppose Hal had chosen 30 random letters and used them both in the bicycle club and in our café. If the bicycle club had stored them without any hash, the thief could simply read them. Then the first guess at our log-in page would be right. No length protects against that. Trying stolen passwords at other sites is called **credential stuffing**, and programs do it at a large scale.

So the best password is one that nobody has to remember, different for each site and drawn at random by a **password manager**. That is a program that keeps all your passwords behind one long one. It fills them in only on the page with the right name. What should our rules ask for? [The American standards institute NIST](https://pages.nist.gov/800-63-4/sp800-63b.html) changed its advice in several steps. Its version of 2025 says

- at least 15 characters if the password is the only proof, and at least 8 if there is a second factor,
- compare new passwords with a list of common and stolen ones,
- no rules about digits and symbols, and no change every few months,
- but a change at once when there are signs that somebody else has it.

## A code that lasts half a minute {#second}

A second factor asks for something else, such as a code from a telephone. The server and the telephone share a secret key, which the telephone got when its owner scanned a square code once. Both calculate a hash of the key and the time and take six digits from it. The time counts in steps of 30 seconds.

::: compute Six digits from a key and a clock
```python
import hmac

def code(key, seconds):
    steps = (seconds//30).to_bytes(8, "big")           # the time in steps of 30 s
    digest = hmac.new(key, steps, "sha1").digest()     # a hash with a secret key, see Module 3
    start = digest[-1] & 15                            # the last half byte says where to read
    # Turn four bytes into a whole number and keep its last six digits.
    return f"{(int.from_bytes(digest[start:start + 4], 'big') & 0x7fffffff) % 10**6:06}"

key = b"a key for Ana only"
for seconds in (0, 29, 30, 59, 60):
    print(f"{seconds:3} s  {code(key, seconds)}")
```
```output
  0 s  329696
 29 s  329696
 30 s  658046
 59 s  658046
 60 s  848016
```
:::

```check
import hmac
def code_(key_, s_, n_=8):
    d_ = hmac.new(key_,(s_//30).to_bytes(8,'big'),'sha1').digest(); i_ = d_[-1]&15
    return f"{(int.from_bytes(d_[i_:i_+4],'big')&0x7fffffff)%10**n_:0{n_}}"
holds([code_(b'12345678901234567890',s_) for s_ in (59,1111111109,1111111111,1234567890,2000000000,20000000000)]==['94287082','07081804','14050471','89005924','69279037','65353130'])
```

This is the method of [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238), and most code apps use it. A stolen or guessed password is now worth little. The thief would also need the code of this half minute. The server should accept each code only once. And it has to be able to read the secret keys, so they must not lie in the same table as the passwords.

It does not stop everything. Suppose Ana gets a message with a link to a copy of our log-in page. Such fake messages are called **phishing**. She types her password and the code. The copy passes both on to our real page within seconds, and the thief is in. The code proves that Ana has her telephone. It does not prove which page she is looking at. **Passkeys** do, and [Module 3](module_03_EN.html#names) shows how. Until the café has them, one rule helps. Open the log-in page from your own bookmark and never from a message.

## Exercises {#exercises}

:::: exercise Four digits {#ex-2-1} ★
The cash box of the café has a lock with four random digits. How long does somebody need on average who tries one combination every 5 seconds? A bank card also has four digits. Why is that enough there?
::: solution
There are 10,000 combinations, and half of them take $5{,}000\cdot5=25{,}000$ s, almost 7 hours. The card is blocked after a few wrong digits. With three tries the chance is 3 in 10,000. The digits are not stronger, but somebody counts.
```check
same(5000*5,25000); rounds(25000/3600,'6.9'); same(Rational(3,10**4),3/Integer(10000))
```
:::
::::

:::: exercise What a salt is worth {#ex-2-2} ★★
A table has 1,000 members. The thief tries 10,000 common words on all of them. How many plain hashes does that take without a salt and with one? How long does each of the two cases take at ten billion a second? How long does it take with a salt and the slow hash?
::: solution
Without a salt 10,000 hashes are enough for everybody, which takes a millionth of a second. With a salt it is $1{,}000\cdot10{,}000=10$ million, and that still takes only a thousandth of a second. With the slow hash the thief tests about 17,000 words a second and needs 10 minutes. So a salt alone is not enough. And even the best table does not save a member whose password is on the list.
```check
same(1000*10000,10**7); same(Rational(10**7,10**10),Rational(1,1000)); same(Rational(10**4,10**10),Rational(1,10**6)); same(Rational(10**7)/(Rational(10**10,600000)),600)
```
:::
::::

:::: exercise Repair an old table {#ex-2-3} ★★★
The bicycle club still has a table with plain hashes and does not know the passwords. Members log in only once a year. Find a way to protect the whole table tonight. What does the check at log-in look like afterwards?
::: solution
Treat the old hash as if it were a password. For every member draw a salt, calculate the slow hash of the plain hash, store both and delete the plain hash. At log-in calculate the plain hash of what was typed and then the slow hash of that. When somebody logs in successfully, the server knows the password for a moment and can store it the new way. Every member must also choose a new password, and not only the four whose password is known. The thief has all the old hashes and goes on guessing at home. A new table cannot undo that. Old copies of the table in backups need the same care.
```check
import hashlib
plain_ = hashlib.sha256(b'sunshine1').hexdigest(); salt_ = b'x'*16
new_ = hashlib.pbkdf2_hmac('sha256',plain_.encode(),salt_,1000)
try_ = lambda p_: hashlib.pbkdf2_hmac('sha256',hashlib.sha256(p_).hexdigest().encode(),salt_,1000)==new_
same([try_(b'sunshine1'),try_(b'sunshine2')],[True,False])
```
:::
::::

:::: exercise Guess the code {#ex-2-4} ★★
Clocks differ a little, so our server accepts the code of the current half minute and the ones just before and after it. Somebody has the password and guesses codes. How likely is success with five tries? What if 100 tries an hour are allowed, day and night, for a year?
::: solution
Three of a million codes are right at any moment. Five tries succeed with about $5\cdot3/10^6=0.0015\%$. In a year of 8,760 hours there are 876,000 tries, and the chance that all of them fail is $(1-3/10^6)^{876{,}000}\approx7\%$. So the thief gets in with 93%. Six digits are enough only if somebody counts. Lock the second step after a few wrong codes and tell the owner, because whoever gets that far already knows the password.
```check
rounds(100*(1-(1-3e-6)**5),'0.0015'); same(8760*100,876000); rounds(100*(1-3e-6)**876000,'7'); rounds(100-100*(1-3e-6)**876000,'93')
```
:::
::::

:::: exercise Five rules on the wall {#ex-2-5} ★★
An old poster in the café says that passwords need a digit and a symbol, may have at most 12 characters, must be changed every 90 days, may not be pasted into the page, and may not be told to anybody. Which rules should go, and why?
::: solution nocheck
Only the last one stays. Digits and symbols lead to `Sunshine1!`, which is on the lists. An upper limit of 12 characters forbids the long passwords that last. Regular changes lead to `Sunshine2!` after `Sunshine1!`. And without pasting nobody can use a password manager. New rules could be a manager, a different password for each site, a second factor, and a change when there is a reason.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a salt prevent?
- [ ] That somebody guesses a common password at the log-in page
- [x] That one calculated list of hashes fits all members at once
- [ ] That the table is stolen
> The salt is stored beside the hash, and the thief sees it. But every member has to be attacked separately.

? Hal uses the same password of 30 random letters in the bicycle club and in our café. The club stored it without a hash and lost it. How long does it last here?
- [ ] Billions of years
- [ ] As long as our hash is slow
- [x] One guess
> Length helps against guessing. Nobody has to guess a password that can be read elsewhere.

? Ana types her password and her code into a copy of the log-in page. What happens?
- [ ] Nothing, because the code protects her.
- [x] The copy can pass both on and log in before the code runs out.
- [ ] The copy gets the password only.
> The code says that Ana has her telephone. It says nothing about the page that asks for it.
```
