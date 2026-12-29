---
title: Small tests for bad arguments
lead: Change one assumption at a time to find the step that needs repair.
---

## Dividing by the wrong number {#symmetry}

Can we count unordered pairs with repetition from two letters by taking $2^2/2$? List the four words AA, AB, BA, BB. Only AB and BA merge. There are three outcomes. Dividing a total by a common multiplicity requires every outcome to have that many representations.

## Forgetting the empty strip {#empty}

For [tilings](module_04_EN.html#tiles), two unit tiles or one double tile cover a strip of length 2. If $T_0=0$, the recurrence gives only one tiling. Removing the double tile leaves a completed choice with no tiles, counted once.

## Checking each person separately {#hall}

Two applicants can each have an available slot yet both need the same one. The two-person set has only one neighbour. Check [Hall's condition](module_07_EN.html#hall) on subsets, including the full set.

## Declaring a flow final too soon {#residual}

Try the [five-arc network](module_08_EN.html#residual). An early choice blocks every forward path, yet cancelling one arc permits a second unit. Search the residual graph before you claim a maximum.
