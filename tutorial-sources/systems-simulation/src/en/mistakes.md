---
title: Common simulation mistakes
lead: Find the first event where two plausible results diverge.
---

## Diagnose the clock {#clock}

**The room empties before the last inspection.** Check whether capacity counts the job in service. A service start moves a student within the room. Only departure frees a place.

**Events balance but turnover looks too fast.** Try the [late batch](module_02_EN.html#steps). A coarse step can bring arrivals forward while preserving total work.

**Two runs end with the same count.** Compare IDs at each tied time. Reversing simultaneous arrivals can swap the refused student while leaving every total unchanged.

## Diagnose the evidence {#data}

**The average wait fell when we shrank the room.** Compute refusals too. Excluding the people who would have waited longest can make admitted waits look better.

**The model fits every observed class.** Check whether those classes were used for [calibration](module_05_EN.html#fit). Reserve new observations for validation.

**The confidence interval is narrow.** Vary the appointment pattern as well as the seed. A precise estimate for the wrong timetable can still mislead the staffing decision.
