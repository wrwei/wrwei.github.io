---
title: Release evidence and reliability budgets
part: 3
minutes: 55
needs: Modules 3–5 and percentages
lead: A new version passes every test but takes too long to answer. Define a user-visible measure, inspect a small rollout and decide whether to proceed.
goals:
  - Select an observable service-level indicator and a denominator
  - Calculate a failure budget for a fixed window
  - Connect a release decision to monitoring and a tested recovery path
---

## Before sending any traffic {#change}

For the booking service, a small change adds receipt lookup to every request. Write a change proposal naming R4, the expected benefit, the additional storage access and the rollback path. In review, ask a colleague to trace the lost-response history and check that both versions can read the same committed records. A reviewer should be able to identify the exact behaviour change from the proposal and tests.

**Continuous integration** runs repeatable checks on proposed changes and their integration with the shared version. For this service, build from a clean checkout, run the policy tests, start a fresh database, test the migration and replay a lost response. Associate the results with the exact artifact tested. Deploy the same artifact and check that its runtime dependencies match the tested versions.

## Define a good event {#indicator}

For a controlled replay of valid requests with known expected answers, count a request as good if the correct response arrives within 200 ms, including exactly 200. A timely, correct `busy` counts. A timeout, an incorrect answer or a late reply counts as one bad event. Include every issued request once. This measures per-attempt quality. A user-journey metric would group retries by request ID.

For $N>0$ events define the **service-level indicator** as $G/N$, where $G$ is the number of good events. Set the **objective** for this exercise at 99.5% over a fixed window. The **error budget** permits at most $\lfloor N/200\rfloor$ bad events. For 1,000 requests the sixth bad event misses the objective. A window with no observations has no measured rate.

## Stage the release {#compare}

A **canary** exposes a candidate to a limited share of traffic. Here we rehearse with two independent copies of the same starting state and matched request sequences so the baseline and candidate do not compete for rooms. Workloads and thresholds are illustrative.

::: compute Count each failed request only once
```python
def report(rows):
    n = len(rows)
    if n == 0:
        return "no observations"
    good = sum(ms is not None and 0 <= ms <= 200 and actual == expected
               for ms, actual, expected in rows)
    bad = n - good
    return n, bad, n // 200, 200 * bad <= n

base = [(200, "busy", "busy")] * 398 + [(None, None, "busy")] * 2
candidate = base.copy()
candidate[0] = (201, "accepted", "busy")
print(report(base))
print(report(candidate))
print(report([]))
assert report(base)[-1] and not report(candidate)[-1]
```
```output
(400, 2, 2, True)
(400, 3, 2, False)
no observations
```
Each row records elapsed milliseconds (or `None` for a timeout), the actual response and the expected response. Each version gets 400 attempts and a budget of two failures. The candidate has two timeouts and one response that is both late and wrong, for three failures in total. The integer comparison avoids rounding a percentage before applying a threshold. The wrong answer alone warrants investigation even if a larger window could absorb it.
:::

Hold the rollout, preserve request IDs and trace timings, then reproduce the mismatch with the earlier layers of tests. In production the expected answer is rarely available for every request. Measure latency and errors directly, audit invariants separately and use synthetic probes with known expectations. A small successful replay alone gives no statistical guarantee about tomorrow's traffic.

## Exercises {#exercises}

:::: exercise A partial budget {#ex-6-1} ★
How many bad events can 799 requests tolerate?
::: solution
Three. Four would require at least $200\cdot4=800$ attempts. Rounding 3.995 upwards would allow a breach.
```check
same(799//200,3)
```
:::
::::

:::: exercise Combine unequal windows {#ex-6-2} ★★
One group has 99 good out of 100. Another has 900 good out of 900. Is the combined rate 99.5%?
::: solution nocheck
No. Add counts first. There are 999 good out of 1,000, giving 99.9%. Averaging the two percentages would give equal weight to unequal groups.
:::
::::

:::: exercise Two kinds of recovery {#ex-6-3} ★★★
The older artifact can run but ignores receipts. Is deploying it sufficient after new bookings have been committed under R4?
::: solution nocheck
No. A client retrying a committed request may now get a refusal in place of the original success. Retain a version that understands the receipt contract or keep a compatible layer in front of the older implementation. Rehearse that recovery with committed state.
:::
::::

## Check yourself {#quiz}

```quiz
? What is a good refusal in this exercise?
- [ ] Any refusal
- [ ] A refusal in 240 ms
- [x] An expected refusal in 180 ms
> Correctness and latency both matter.

? How many bad events can a single late, wrong response contribute?
- [x] One
- [ ] Two
- [ ] Zero
> The denominator counts requests.

? Which rollout result proves future reliability?
- [ ] A single green test
- [x] Neither one passing test nor a small passing replay
- [ ] A small passing replay
> Future workloads can differ.
```
