---
title: Prefixes and the forwarding decision
part: 1
minutes: 45
needs: Binary place value and Module 1
lead: A router has a broad route and a narrow exception. Decide which packets follow the exception and whether two entries can safely be combined.
goals:
  - Convert an IPv4 prefix to an aligned address interval
  - Choose the longest matching prefix
  - Prove a route aggregation preserves decisions
---

## Count free bits {#ranges}

An IPv4 address has 32 bits. Dotted decimal writes four successive eight-bit groups. A prefix of length $p$ fixes the first $p$ bits, leaving $32-p$ free. The first address in a prefix has all free bits set to zero. Its numerical interval has size $2^{32-p}$ and the starting number must be a multiple of that size. Here we count addresses covered by routes, without assigning addresses to hosts.

::: example Read the last byte nocheck
Within `192.0.2.0/24` the final byte ranges from 0 to 255. The narrower `192.0.2.128/26` fixes its first two bits to 10 in binary. Six free bits cover 128 through 191. The last byte 190 begins with 10, while 192 begins with 11.
:::

## Forward one packet {#lookup}

A forwarding table maps prefixes to outgoing choices. A packet may match several entries. Select the **longest matching prefix** to apply the most specific rule. Assume at most one entry per prefix. A default `0.0.0.0/0` matches every destination. If no entry matches, the model returns no route.

::: compute Test both sides of each boundary
```python
from ipaddress import IPv4Address, IPv4Network

def choose(address, table):
    best, result = -1, None
    for prefix, port in table:
        net = IPv4Network(prefix)
        if net.prefixlen > best and IPv4Address(address) in net:
            best = net.prefixlen
            result = port
    return result

table = [('192.0.2.128/26', 'B'), ('0.0.0.0/0', 'D'),
         ('192.0.2.0/24', 'A')]
for i in (127, 128, 191, 192):
    addr = '192.0.2.' + str(i)
    print(addr, choose(addr, table))
assert choose('198.51.100.1', table) == 'D'
assert choose('198.51.100.1', table[:1]) is None
split = [('192.0.2.128/27', 'B'), ('192.0.2.160/27', 'B')] + table[1:]
for addr in IPv4Network('192.0.2.0/24'):
    assert choose(addr, split) == choose(addr, table)
```
```output
192.0.2.127 A
192.0.2.128 B
192.0.2.191 B
192.0.2.192 A
```
After any number of rows, `best` is the largest matching length already encountered, or −1 if none. A new row either improves that candidate or leaves it unchanged. This invariant explains why permuting these distinct entries cannot change the result.
:::

## Save a row without widening a route {#aggregation}

Two prefixes are siblings if they have the same length and differ only in their last fixed bit. They cover exactly their parent prefix, obtained by dropping that bit. For instance, suffixes 128–159 and 160–191 each span 32 addresses. Together they give the /26 above. Replacing them by their parent preserves the selected port if both use the same port, no incompatible parent entry exists and all more specific exceptions remain. Outside the parent nothing changes. Inside it, any exception still wins, and every other destination keeps its original port. A bitwise trie can implement lookup by following destination bits and remembering the last labelled node.

## Exercises {#exercises}

:::: exercise A smaller exception {#ex-2-1} ★
How many addresses does a /28 cover? What interval begins at last byte 160?
::: solution
Four bits are free. There are 16 values from 160 through 175, and 160 is divisible by 16.
```check
same(160+2**(32-28)-1,175)
```
:::
::::

:::: exercise A nested choice {#ex-2-2} ★★
Add `192.0.2.160/28` through C. How many addresses still use B?
::: solution
The /28 lies wholly in B’s /26 and is more specific. Of B’s original 64 addresses, 48 remain.
```check
same(64-16,48)
```
:::
::::

:::: exercise Adjacent yet different {#ex-2-3} ★★★
Can the two /26 intervals 64–127 and 128–191 be replaced by exactly one /25?
::: solution nocheck
A /25 must begin at 0 or 128 within this /24. These two intervals lie on opposite sides of that boundary. Their union has the right size but the wrong alignment.
:::
::::

## Check yourself {#quiz}

```quiz
? What does /0 fix?
- [ ] All address bits
- [ ] Only the first byte
- [x] No address bits
> Every address shares the empty prefix.

? Which port serves final byte 192 in the original /24?
- [ ] D
- [x] A
- [ ] B
> It falls just outside the /26.

? Which property permits exact aggregation here?
- [x] Sibling prefixes with identical action
- [ ] Any two adjacent ports
- [ ] Any two prefixes of equal length
> Siblings partition a parent range.
```
