---
title: Common mistakes in recommendation
lead: Keep the first failing member ID, the catalogue version and the ordered list. These small tests locate the stage that changed the decision.
---

## The input tells a different story {#log}

**The archway has six fans.** Replay [the three A events](module_01_EN.html#baseline) for member 1. They count once for popularity. Deduplicate by member and card after applying the time cutoff. Keep the raw events separately if repetition will inform confidence.

**The ducks received a negative rating.** Locate an actual rating event. A [blank in the save grid](module_01_EN.html#matrix) can arise without a display. Distinguish the value used for fitting, the confidence weight and any expressed opinion.

**A member receives an empty list despite four available alternatives.** Replay member 4’s filter before truncating to two. The two most popular cards are already in that member’s sketchbook.

## The ranking looks implausible {#score}

**The eaves look like a well-established neighbour.** Print the shared saver count next to the [cosine score](module_02_EN.html#columns). E shares just one saver with A. A minimum count may remove that link but can also exclude small audiences entirely.

**The factor model stops learning immediately.** Test [one update](module_03_EN.html#update). Two zero vectors stay zero. With the stated nonzero example, q’s first coordinate should become 0.2. A value of 0.198 suggests p was overwritten too soon.

**The new card loses even at full content weight.** Check the [shortlist](module_04_EN.html#candidates). A neighbour-only first stage drops G before tags are consulted. Compare the released catalogue, the shortlist and the final two positions separately.

## The winning policy changes with the report {#evaluation}

**Offline results seem unusually good.** Inspect timestamps across all members, including the events used for shared popularity and similarity counts. Rebuild the [global snapshot](module_05_EN.html#clock) and check that the greenhouse could actually have appeared on that date.

**A perfect shortlist score hides a miss.** Restore D to [member m’s target](module_05_EN.html#ceiling) even though the shortlist omitted it. Report the best achievable number of hits from the shortlist and the actual result against the full target.

**One save proves that the new card is better.** Inspect [the display weights](module_06_EN.html#trial). A greenhouse-only policy uses just two visits with nonzero weight. Check whether the old display could even produce the actions you want to evaluate. One position cannot reproduce a two-card list.

**Two policies tie, so they must help the same members.** Compare [the project groups](module_07_EN.html#decision) and both recall definitions. A two-target member contributes twice as much as a one-target member to the pooled denominator. Keep members with no targets in the coverage audit.
