---
title: Café sheet
lead: The numbers of the café and the rules of the course on one page. All numbers are invented for the lessons, unless a source is given there.
---

## The café {#cafe}

| What | Value used in the course |
| --- | --- |
| People | 10 volunteers, 2 coordinators, 30 visitors with one booking each |
| Guesses at the log-in page | 100 an hour for each account |
| Guesses with a stolen table | 10 billion a second with a plain hash, about 17,000 with the slow one |
| Slow hash | PBKDF2 with SHA-256 and 600,000 rounds |
| Log-ins | 400 a month |
| Backups | Every night, seven copies kept |

## Ways in {#ways}

- Where one branch is enough, take the cheapest. Where all are needed, [add them up](module_01_EN.html#tree).
- Close the cheapest way, then [look for the cheapest again](module_01_EN.html#together).
- A measure that gains nothing alone may still belong to the best plan.

## Passwords {#passwords}

With $N$ equally likely passwords and $r$ guesses a second, one is found after $N/(2r)$ seconds on average. Random letters give $N=26^n$ and random words from the list $N=7776^n$. People do not choose at random, so [the formula flatters them](module_02_EN.html#time).

| Situation | What to do |
| --- | --- |
| Storing passwords | A salt for each person and a slow hash, from a tested library |
| Only a password at log-in | At least 15 characters |
| Password and second factor | At least 8 characters |
| Signs that somebody else has it | Change it at once. Otherwise no regular changes |

## Messages {#messages}

| You want to | Use | It fails if |
| --- | --- | --- |
| Find accidental damage | [Checksum](module_03_EN.html#claim) | Somebody changes the text on purpose |
| Know that the other side wrote it | [MAC](module_03_EN.html#mac) and a memory for numbers | The shared key gets out |
| Let everybody check who wrote it | [Signature](module_03_EN.html#sign) | The private key gets out |
| Know whose page this is | [Certificate](module_03_EN.html#names) | You do not read the name |

## Text on its way out {#exits}

| Destination | [Keep it apart](module_04_EN.html#same) with |
| --- | --- |
| Database query | A placeholder. Names of columns from your own list |
| Web page | `escape`, and quotation marks around values. Link addresses only if they begin with `https://` |
| File name | The full path first, then a check that it lies in the folder |
| Command line | A list of words, never one line, and no name that begins with `-` |
| Language model | No safe way, so limit what it may do |

## Permissions {#permissions}

Ask for the person, the action and the object, [every time and on the server](module_05_EN.html#deny). No line in the table means no. For every account, work out [what it reaches](module_05_EN.html#reach) through others.

## Alarms {#alarms}

If a share $b$ of all events is an attack, and the alarm notices a share $h$ of the attacks and a share $f$ of the others, then the share of real alarms is

$$
\frac{hb}{hb+f(1-b)}.
$$

A limit of $n$ failures an hour leaves $n-1$ silent tries an hour. [Both sides in one picture](module_06_EN.html#base).

## After a break-in {#respond}

Stop it. Keep the evidence. Find the way in and everything that was reached. Close the way in. Restore from a copy that is older than the break-in. Tell those affected. [Why in this order?](module_06_EN.html#respond)
