Did the locker respond in time?
A counter shows 95 quick directions. One student saw the same direction twice. Can the team sign off the batch?

## Decide what to count {#rule}

A student taps a card to collect a microphone. The locker can tell the student to collect it (`READY`), seek help (`REFER`) or keep waiting (`WAIT`). The [locker case](../mbse/case_EN.html#rules) gives us a testable requirement, **R-TIME**.

> In a batch of 100 registered attempts, at least 95 must receive a readable READY or REFER within 2,000 ms of registration. Exactly 2,000 ms counts. If neither appears, the attempt is late.

The [SysML v2 requirement](../sysml/SysMLv2_Module5_Requirements_EN.html#practice) takes two integers, `attempts` and `timely`. Our job is to derive them from observations. A single attempt may have several display events or none. Start with the registration list so every attempt gets one vote. This lab uses a **new simulated batch** for build B. The original teaching record had 97 timely attempts.

You will build a small model of the observations, write a query and decide when to withhold a verdict. Review [containment](module_02_EN.html#s3), [Flexmi elements](module_03_EN.html#s2), [quantifiers](module_04_EN.html#s3) and [EVL dependencies](module_05_EN.html#s4) as needed. You can explore all the results here without installing software.

## Trace a borderline attempt {#trace-data}

For this test a witness records the first instant each complete message becomes readable. The importer subtracts the registration timestamp for the same attempt, using one clock with integer millisecond readings. For attempt 95 a registration at 42,000 ms followed by REFER at 44,000 ms gives 2,000 ms. An earlier WAIT at 42,300 ms gives 300 ms but cannot finish the wait.

Here is the corresponding fragment of `models/2000-base.flexmi`. The complete file groups registrations before displays. The number joins each display to its registration regardless of file order.

```flexmi
<registration number="95"/>
<display attempt="95" kind="WAIT" delayMs="300"/>
<display attempt="95" kind="REFER" delayMs="2000"/>
```

| Registered attempts | Observations in the baseline | Timely attempts |
| --- | --- | ---: |
| 1–94 | READY for odd numbers, REFER for even numbers, all at 1,500 ms | 94 |
| 95 | WAIT then REFER at the limit | 1 |
| 96 and 97 | READY at 2,200 ms and REFER at 3,000 ms respectively | 0 |
| 98–100 | No display before observation ended | 0 |

So `attempts = 94 + 1 + 2 + 3 = 100` and `timely = 94 + 1 = 95`. We assume a complete log covers **at least the whole deadline window** for every registration. If the recorder stopped early, a missing message would have a second explanation. We would need to check coverage before interpreting the silence.

## Model the observations {#model}

In `locker.emf` the batch owns two collections. Separate observations can describe the same attempt. A raw numeric key lets us keep and report an unknown attempt number such as 101. A reference resolved on import could lose that evidence.

{{locker.emf}}

For this fixture we assign the numbers 1 through 100 exactly once. Real systems may use sparse identifiers. In that case, test membership in the registered set directly. We keep `delayMs` as text so an omitted value cannot turn into a plausible zero through an integer default. Our import convention accepts one to six decimal digits, including zero. It rejects negative and malformed delays before any conversion. That six-digit limit belongs to this data format.

The following shared operations in `checks.eol` run on the loaded model.

{{checks.eol}}

**Why is the join safe?** A collection of 100 distinct integers in the range 1–100 contains every integer in that range. Once `usable()` succeeds, an in-range display key therefore has exactly one registration. Checking the registration count alone would let 99 appear twice while 100 disappeared.

**Why does `exists` work?** For a given registration, keep the delays of just the READY and REFER displays. If the collection is empty, the predicate is false. Otherwise the smallest delay is at most 2,000 exactly when some delay is at most 2,000. This gives the first-direction timing test without sorting the log. An extra quick display cannot select the same registration a second time. Calculating which message appeared first, or whether it was correct, would require a different query.

## Separate the verdicts {#verdict}

First read `tally.eol`. The first condition checks how many batches loaded before asking for the first one. Only usable evidence yields a pair of counts.

{{tally.eol}}

Next read `rules.evl`. The global constraint also catches an empty set of batches, where a rule inside `context Batch` alone would have no instance to check. After the batch count check, `OnTime` depends on `Usable`. The guard skips the timing test when we cannot trust the inputs.

{{rules.evl}}

| Observation | Meaning for the review |
| --- | --- |
| All constraints satisfied | This usable batch meets R-TIME. |
| `Error [OnTime]` | The batch was usable and fewer than 95 were timely. |
| `Error [Usable]` or `Error [OneBatch]` | Withhold the timing verdict and investigate the evidence. |

These rules assume a successful, warning-free import and a trusted measurement process. An incorrect `completeLog="true"` can fool both programs. Compare the recording interval with an independent registration record and inspect import diagnostics before using the result. The two programs share operations, so agreement alone cannot catch a mistake in `timely()`. The hand calculation above gives us an independent check.

## Try a counterexample {#experiment}

Choose **2,001 ms**, then repeat a direction for attempt 1. Predict the two reports first. Each selection displays the outputs captured from Eclipse Epsilon 2.8.0 on that particular file when the site was built. The browser switches between 32 recorded runs of each program.

{{experiment}}

At 2,001 ms, 94 attempts qualify. The repeat gives **95 quick directions for 94 attempts**. A query that counts display rows would pass the batch incorrectly. Change the delay back to 2,000 ms, then mark the log incomplete. Even with 95 apparent successes, the evidence fails our coverage rule. Repair the evidence before issuing a verdict.

## Reproduce and extend {#run}

[Download the project](downloads/locker.zip), extract it and open a terminal in the directory containing `HOWTO.txt`. This optional step needs JDK 17 or later and Maven 3.9. The first build downloads dependencies. Run each command on one line.

```bash
mvn -q -f runner/pom.xml package
java -jar runner/target/mde-runner.jar jobs/2000-base-eol.properties jobs/2000-base-evl.properties
```

Open `out/2000-base-eol/output.txt` and `out/2000-base-evl/output.txt`. Each directory also contains `status.txt`. The word `ok` means the runner completed the program. EVL can still report a violation. If you see a load warning or an execution error, resolve it before interpreting any count.

Replace `2000-base` in both job names with `2001-repeat`. The properties files point to the matching model and separate output directories. To try your own case, edit that Flexmi file and rerun the Java command. Save your earlier reports first if you want to compare them.

::: exercise #e1 level=1 kind=conceptual minutes=3
Someone divides the 95 timely attempts in the baseline by the 97 attempts that received a direction. What question does that answer, and why is it risky?
:::

::: solution
It estimates the timely fraction **among attempts that got a direction**, about 97.94%. The agreed denominator includes attempts 98–100. Omitting silent attempts makes performance look better. With just 94 timely and the same 97 responses, the conditional figure would still be about 96.91%, even though R-TIME fails.
:::

::: exercise #e2 level=2 kind=coding minutes=5
Start with `2001-repeat`. Append a readable REFER for 96 at 1,900 ms just before `</batch>`. Its READY at 2,200 ms now appears earlier in the file. Predict the new counts and explain why.
:::

::: solution
Add the following element.

```flexmi
<display attempt="96" kind="REFER" delayMs="1900"/>
```

Attempt 96 now has a qualifying direction. The order of entries is irrelevant to `exists`. The 94 earlier successes plus 96 give 95 of 100. Evaluate the correctness of the two directions separately.
:::

::: exercise #e3 level=3 kind=project minutes=6
An importer receives registration numbers 101–200 instead of 1–100. How would you generalise the check while still rejecting an orphan? Give one test that would catch a partial change.
:::

::: solution
Keep both cardinality checks. Replace the range check for registrations with the agreed identifier policy, for example positive integers. Remove the old display range test in `wellFormed()` and check `ids.includes(d.attempt)` for each display inside `usable()`. Shift every registration and display key by 100 and expect the original verdict. Then change just one display key to 1. It is positive but has no parent registration, so the verdict must be inconclusive.
:::

## Check your reasoning {#quiz}

```quiz
? A complete log contains only WAIT for attempt 95. How does it contribute?
- [ ] Remove it from both counts.
- [x] Count one attempt and zero timely directions for that attempt.
- [ ] Count it as timely if WAIT appeared before the deadline.
> WAIT cannot complete the task. The registration remains in the denominator.

? The EVL output says Error [Usable]. What follows?
- [ ] The locker was too slow.
- [ ] OnTime passed.
- [x] Investigate the evidence before judging timing.
> The timing guard prevents an unsupported conclusion.

? Which observation would be needed for a separate claim that every READY directed the student to the correct kit?
- [x] The expected item and the item in the assigned bay at each READY
- [ ] The total number of READY messages
- [ ] An average delay below 2,000 ms
> Neither a count nor a delay identifies the item.
```

Return to the [SysML verification case](../sysml/SysMLv2_Module9_Verification_EN.html#practice) with the baseline counts and a record of their origin. Keep the build, batch, source file and coverage check together. For a worked example of checking the assigned kit, follow the [MBSE evidence review](../mbse/MBSE_Module12_Future_EN.html#lab).
