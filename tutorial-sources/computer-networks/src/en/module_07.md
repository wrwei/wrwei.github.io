---
title: Project — explain a page load
part: 3
minutes: 75
needs: Modules 1 and 6, lists and conditionals
lead: A browser fetches the same page five times. Sometimes it sends no request, sometimes only a small reply comes back, and sometimes it must transfer the entire page. Build the timeline.
goals:
  - Separate name resolution, connection setup and content transfer
  - Determine when a copy is fresh and when a validator permits reuse
  - Check a timing model against an independent version history
---

## Three reusable resources {#layers}

Model a browser making repeated GET requests for one object from a single origin. A **Domain Name System (DNS) cache** can remember the mapping from a host name to an address for a limited time. A persistent connection can serve multiple requests without new setup. A **Hypertext Transfer Protocol (HTTP) cache** can store a representation, its expiry and a version label supplied by the origin. Each resource has a different lifetime. A fresh representation can be served locally even after both other resources expire.

If the copy is stale, send a conditional request with its label, analogous to `If-None-Match` with a stored entity tag. A matching version gives a 304 response allowing reuse of the stored body. A different version or an empty cache gives 200 and a full body. Assume every version change receives a new label, one representation per object and caching explicitly enabled.

## State the timing contract {#rules}

Use visit times 0, 2, 5, 12 and 25 **seconds**. The origin serves version A for $t<10$ and B for $t\ge10$. For this simulation, test all state at the start of a visit, ignore expiry during service and anchor new deadlines at that same start. Expiry is exclusive. A network response refreshes the object for five seconds and the connection for six. Check DNS only when opening a connection. A lookup on a DNS cache miss creates an entry lasting twenty seconds. Local hits refresh nothing. Requests never overlap.

Charge 30 **milliseconds** for a DNS miss, 40 for new connection setup and 40 for a request and reply headers. Transfer a 12,000-byte body at a sustained 8 Mb/s, adding 12 ms. Assume serial phases, negligible local work and a large enough transport window. These costs form a controlled experiment. Real browser timings may differ.

::: example An expiry at exactly five seconds nocheck
The cold load costs $30+40+40+12=122$ ms. The hit at 2 costs zero in the model. At 5 the object needs validation but the connection lives until 6. The version still matches, so a 304 costs 40 ms and extends connection availability to 11.
:::

## Keep separate clocks {#simulation}

::: compute Trace the response and cost of every visit
```python
def visits(times, freshness=5, body_bytes=12000):
    dns = conn = content = 0
    cached = None
    result = []
    for t in times:
        if t < content:
            result.append(('local', cached, 0))
            continue
        ms = 40
        if t >= conn:
            if t >= dns:
                ms += 30
                dns = t+20
            ms += 40
        current = 'A' if t < 10 else 'B'
        if cached == current:
            status = '304'
        else:
            status = '200'
            ms += body_bytes*8/8000
            cached = current
        conn, content = t+6, t+freshness
        result.append((status, cached, ms))
    return result

times = [0, 2, 5, 12, 25]
rows = visits(times)
for t, (status, version, ms) in zip(times, rows):
    print(t, status, version, f"{ms:g}")
assert [v for _, v, _ in rows] == list('AAABB')
assert sum(ms for _, _, ms in rows) == 364
assert sum(ms for _, _, ms in visits(times, body_bytes=24000)) == 388
assert visits([0, 5, 10])[-1] == ('200', 'B', 52)
assert visits([0, 6])[-1] == ('304', 'A', 80)
assert visits([0, 20])[-1] == ('200', 'B', 122)
```
```output
0 200 A 122
2 local A 0
5 304 A 40
12 200 B 92
25 304 B 110
```
The rate is 8,000 bits per millisecond. Dividing the body size in bits by 8,000 preserves fractional milliseconds for other object sizes. At 12 the name is cached but the connection expired at 11. The new version needs 92 ms. At 25 the connection has been closed since 18 and the DNS entry expired at 20, so even a 304 costs 110 ms. A small reply can therefore be slower than a previous full transfer.
:::

## Challenge the freshness policy {#report}

Submit an event table with all three deadlines just before each visit. Compare freshness intervals 0, 5 and 20. Record network requests, full transfers, total milliseconds and every visit that returns an older version than the origin would supply. A locally fresh representation may legitimately lag an update. Propose a policy for a timetable that must be checked at every visit and another for immutable images. Explain what changes if the 8 Mb/s rate cannot be sustained.

## Exercises {#exercises}

:::: exercise Double the object {#ex-7-1} ★
Hold the five-second policy and bandwidth fixed. How does a 24,000-byte body change the total?
::: solution
Only times 0 and 12 transfer a body. Each costs 12 ms more, so the new total is $364+24=388$ ms.
```check
same(364+2*12000*8/8000,388)
```
:::
::::

:::: exercise Validate on every visit {#ex-7-2} ★★
Set freshness to zero. What changes at 2 and 5, and what happens to the total?
::: solution
At 2 a conditional request on the existing connection costs 40 ms. The visit at 5 still validates on a live connection. All later network decisions agree with the original trace. Total is 404 ms.
```check
same(364+40,404)
```
:::
::::

:::: exercise Stale in reality {#ex-7-3} ★★★
Set freshness to 20. Which visit returns an old version, and what does the final visit cost?
::: solution
Times 2, 5 and 12 all serve A locally. Only at 12 is the origin already on B. By 25 the connection and DNS have expired, and validation against A yields a full B response. That costs 122 ms, bringing the total to 244 ms with one outdated display.
```check
same(2*(30+40+40+12),244)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which resource maps the host name to an address?
- [x] DNS cache
- [ ] Response body
- [ ] Transport window
> Name resolution and object caching have separate entries.

? What can the client reuse after a 304 here?
- [ ] An expired connection
- [x] Stored body
- [ ] A new body sent with the 304
> The stored representation passed validation.

? Which unit is used for expiry deadlines in the script?
- [ ] Milliseconds
- [ ] Bytes
- [x] Seconds
> Service costs are reported separately in milliseconds.
```
