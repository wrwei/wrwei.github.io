---
title: Common mistakes
lead: Each of these programs works on a normal day. Look for the trace that would show the difference.
---

## Time {#time}

**“Ten samples a second” as a requirement.** The second at the start of [Module 1](module_01_EN.html#logger) has ten samples and a gap of 290 ms. Name the first event, the second event, the limit, the unit and the clock.

**Pausing for the period after each job.** The work is added to every period. With a 3 ms job the log loses 1,048 samples an hour. [Wait until the next release](module_01_EN.html#drift).

**Testing `now >= start + 1000` on a clock that wraps.** It passes every test that does not cross the wrap. Subtract first, take the remainder, then compare. [Start the clock just before the wrap](module_03_EN.html#wrap) in at least one test.

## Inputs {#inputs}

**Trusting two decimal places.** The step of the converter is 0.05 °C. The sensor may still be a degree out. [Resolution is not accuracy](module_02_EN.html#scale).

**Returning 0 for a failed reading.** Zero is a winter night. Return no value, a status and the reason. One broken reading at each end of the scale gave an average of [30.81 °C](module_02_EN.html#valid) on a 20 °C day.

**Checking only the final result for overflow.** The product on the way may not fit, even if the answer does. [Work out the combined factor on paper](module_02_EN.html#word).

**Assuming that the first look sees a closed contact.** A look can land in the gap between two bounces. The limit is the length of the bounce plus one polling period, [not one polling period](module_03_EN.html#choose).

**Forgetting that a contact also bounces when it opens.** The vent moves away and the program counts another arrival. Ignore the input after [an opening too](module_03_EN.html#choose).

## Sharing the processor {#sharing}

**Waiting for a device inside a job.** All other jobs wait too. Start the operation, remember the state and [look again on the next pass](module_04_EN.html#states).

**A state with no way out.** If the flash memory never finishes, a job without a timeout stays in Writing for ever and says nothing. Add the timeout row to the table and test it.

**Arguing from low utilisation.** At 10% the motor stopped 31 ms after the contact. An average does not limit [a single wait](module_05_EN.html#policies).

**Using the longest measured time as the worst case.** It shows that the limit is at least this large. An upper limit [needs an argument](module_05_EN.html#assumptions).

**Expecting priority inheritance to remove the wait.** It removes only the jobs in between. The urgent job still waits for the rest of the locked section, so [keep that section short](module_05_EN.html#policies). With several locks it may [wait several times](module_05_EN.html#assumptions).

## Overload and evidence {#evidence}

**Dropping records in silence.** A gap without a number looks like a quiet night. Number each record when it is made and [count what you drop](module_06_EN.html#visible).

**Letting a handler and the main loop both put records in.** If the handler breaks in while the loop is filling a slot, one record is lost. Let the handler note the event and [the loop make the record](module_06_EN.html#ring).

**Making the buffer bigger when the writer is too slow.** If records arrive faster than they leave, a bigger buffer fills later. [Change the rates](module_06_EN.html#overflow).

**Testing one alignment.** The faulty controller stops the motor in time for 88 of 100 contact times on a normal night. [Sweep the alignment](module_07_EN.html#tests) or prove a limit that covers it.

**Reading a passing simulation as a statement about the device.** The replay uses the times you gave it. [Measure them](module_07_EN.html#limits) before you rely on the result.
