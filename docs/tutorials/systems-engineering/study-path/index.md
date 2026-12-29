# A path through systems engineering

[Systems Engineering](../index.md) · [中文版](zh/index.md){ hreflang=zh-CN } · [Find a lesson](#lessons)

**Try this first.** A student taps a card at 08:57. A locker opens two seconds later. The microphone is missing, a replacement arrives at 09:08 and class starts at nine. Did the service pass?

<details class="rw-path-check" markdown="1">
<summary>Decide what the two clocks measure</summary>

The door met a rule of at most two seconds from tap to opening. The student missed the goal of having a complete kit by nine. Put both events on a timeline. Record where the spare came from, who noticed the omission and when a check could have prevented it. Start with the first route if the system boundary is unclear. If you already have a model, try the second.

</details>

## 1. What should the service promise? {#needs}

The locker responds within two seconds in 97 of 100 trials. Three responses falsely direct a student to an empty bay. The proposed timing target is 95%. Is this enough evidence to open the service?

<details class="rw-path-check" markdown="1">
<summary>Separate a fast answer from a correct one</summary>

The observed timing proportion passes. If the other 97 directions were correct, the number both timely and correct could be anywhere from 94 to 97. Inspect the joint records. A rule forbidding false directions would fail independently. Decide whether staff assistance counts and which hours the sample represents.

</details>

Use [Systems Thinking and Life Cycles](../../systems-thinking/index.html) to sketch the service, [Requirements Engineering](../../requirements-engineering/index.html) to specify the observations and [System Architecture and Interfaces](../../systems-architecture/index.html) to allocate the response budget. Bring a timeline and one example that must fail.

## 2. What can a model tell you? {#models}

A diagram links every requirement to a test. One test checks the door lamp. The linked requirement concerns the microphone. What could a model query miss?

<details class="rw-path-check" markdown="1">
<summary>Try a bad link</summary>

A query for missing links reports none. Replace the microphone with an empty case in a trial. A lamp-only test would still pass. Record the observed property, expected result and configuration on the test. Review their meaning before relying on link counts.

</details>

Start with the [life cycle](../../mbse/MBSE_Module2_SELifecycle_EN.html) in [Model-Based Systems Engineering](../../mbse/index.html). In the [locker case](../../mbse/case_EN.html#rules), follow an incorrect link and a stale result through the [build B review](../../mbse/MBSE_Module12_Future_EN.html#lab). In [SysML v2](../../sysml/index.html), trace the locker’s [timing requirement](../../sysml/SysMLv2_Module5_Requirements_EN.html#practice) into a [verification case](../../sysml/SysMLv2_Module9_Verification_EN.html#practice). Use the [model index](../../sysml/examples_EN.html) to find other examples.

Where did the two counts in the verification case come from? Start with [Model-Driven Engineering with Eclipse Epsilon](../../mde/index.html). After [model validation](../../mde/module_05_EN.html), use the [locker timing lab](../../mde/locker_EN.html#experiment) to compare a repeated direction, a missing response and a gap in the log. [Find related examples](../../mde/index.html#examples) by language, name or file.

## 3. Which change should we fund? {#choice}

An extra desk costs 80 points and avoids four missed classes. Better inspection costs 50 and avoids three. You can choose one. Each missed class costs the same number of points. When does the desk win?

<details class="rw-path-check" markdown="1">
<summary>Price the extra class</summary>

The desk costs 30 more and saves one additional class. It wins above 30 points per class and ties at 30. Test whether the estimates still hold when several classes arrive together and one person staffs both desks.

</details>

Work through [Engineering Decisions and Trade Studies](../../decision-analysis/index.html), build a queue in [Modelling and Simulation](../../systems-simulation/index.html), then negotiate staff time in [Technical Planning, Risk and Change](../../engineering-management/index.html). For the underlying mathematics see [Optimisation](../../optimisation/index.html) and [Mathematical Modelling](../../mathematical-modelling/index.html).

## 4. What would justify accepting a design? {#evidence}

A caption board has a 300 ms limit. A measured delay is 296 ms. Each of two timestamps could differ from the true time by up to 3 ms in either direction. Can the test settle the claim?

<details class="rw-path-check" markdown="1">
<summary>Allow the clocks to disagree</summary>

The errors can act in opposite directions. The true delay could be as low as 290 ms or as high as 302 ms. This interval straddles the limit. Tighten the timing evidence and also ask an audience member to identify the speaker. Each check addresses a different claim.

</details>

Build an evidence record in [Integration, Verification and Validation](../../systems-integration/index.html). Test a shared dependency in [Reliability and Maintainability](../../reliability-engineering/index.html), then try to disprove a proposed safeguard in [System Safety and Assurance](../../system-safety/index.html). The safety exercises concern a fictional puzzle club.

Which decisions could a log of sensor readings hide? In the [Isabelle trace lab](../../formal-methods/model-verification/exercises.md#trace-lab), compare two runs that produce the same angle readings. Decide what else to log, then check what the model’s proof actually guarantees.

## 5. Who is left without a service? {#people}

Four guides are scheduled for five tours. One is down for a single tour. The groups request 4, 3, 1, 1 and 1 guides. Does 95% equipment availability tell us how many visitors go without?

<details class="rw-path-check" markdown="1">
<summary>Move a single outage</summary>

There are 19 usable opportunities out of 20. If the outage hits the first tour, one visitor misses out. On any other tour everyone can get a guide, assuming each device is suitable and staff can issue it. Ask whether the same people can use the alternative if it requires a different set of controls.

</details>

Test the alternative with [Human Factors Engineering](../../human-factors/index.html), schedule repairs in [Operations and Life Cycle Support](../../lifecycle-support/index.html) and negotiate recovery between providers in [Systems of Systems and Resilience](../../systems-of-systems/index.html). Finish with an agreement that names a trigger, a decision maker and an observed outcome.

## Find a lesson {#lessons}

Find all 115 modules below. The three courses in [the modelling route](#models) use their own examples and tools. The other twelve each include seven Python labs and end with a project. If you can write a loop but need practice reading files or testing a command, try [Practical Python](../../practical-python/index.html).

<!-- course links -->

<details class="rw-path-check" markdown="1">
<summary>Systems Thinking and Life Cycles</summary>

1. [Whose clock measures success?](../../systems-thinking/module_01_EN.html) · 40 min
2. [Where does responsibility stop?](../../systems-thinking/module_02_EN.html) · 45 min
3. [Why two full shelves can halt circulation](../../systems-thinking/module_03_EN.html) · 50 min
4. [When yesterday’s queue drives today’s shift](../../systems-thinking/module_04_EN.html) · 55 min
5. [What should the pilot decide?](../../systems-thinking/module_05_EN.html) · 50 min
6. [Who accepts the last return?](../../systems-thinking/module_06_EN.html) · 50 min
7. [Project — should the desk change its shifts?](../../systems-thinking/module_07_EN.html) · 85 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Requirements Engineering</summary>

1. [Who gets a say in collection?](../../requirements-engineering/module_01_EN.html) · 45 min
2. [What happens when the bay stays silent?](../../requirements-engineering/module_02_EN.html) · 50 min
3. [Write one testable obligation at a time](../../requirements-engineering/module_03_EN.html) · 50 min
4. [How many late responses are too many?](../../requirements-engineering/module_04_EN.html) · 55 min
5. [Would the test catch a bad release?](../../requirements-engineering/module_05_EN.html) · 55 min
6. [Which evidence expires after a change?](../../requirements-engineering/module_06_EN.html) · 55 min
7. [Project — chair the acceptance review](../../requirements-engineering/module_07_EN.html) · 85 min

</details>

<details class="rw-path-check" markdown="1">
<summary>System Architecture and Interfaces</summary>

1. [What has to happen before a bay can open?](../../systems-architecture/module_01_EN.html) · 45 min
2. [Who owns the decision?](../../systems-architecture/module_02_EN.html) · 50 min
3. [Can two teams implement the same interface?](../../systems-architecture/module_03_EN.html) · 55 min
4. [Where did the two seconds go?](../../systems-architecture/module_04_EN.html) · 55 min
5. [Can a lightly used link still miss its budget?](../../systems-architecture/module_05_EN.html) · 55 min
6. [What survives a shared failure?](../../systems-architecture/module_06_EN.html) · 55 min
7. [Project — defend a six-kiosk design](../../systems-architecture/module_07_EN.html) · 85 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Model-Based Systems Engineering</summary>

1. [What is MBSE?](../../mbse/MBSE_Module1_WhatIsMBSE_EN.html)
2. [The systems engineering life cycle](../../mbse/MBSE_Module2_SELifecycle_EN.html)
3. [Modelling languages](../../mbse/MBSE_Module3_PillarLanguage_EN.html)
4. [Modelling methods](../../mbse/MBSE_Module4_PillarMethod_EN.html)
5. [Modelling tools](../../mbse/MBSE_Module5_PillarTool_EN.html)
6. [OOSEM](../../mbse/MBSE_Module6_OOSEM_EN.html)
7. [MagicGrid](../../mbse/MBSE_Module7_MagicGrid_EN.html)
8. [IBM Harmony](../../mbse/MBSE_Module8_Harmony_EN.html)
9. [Aerospace and defence](../../mbse/MBSE_Module9_AerospaceDef_EN.html)
10. [Automotive systems and Industry 4.0](../../mbse/MBSE_Module10_Automotive_EN.html)
11. [Building an MBSE practice](../../mbse/MBSE_Module11_Practice_EN.html)
12. [The future of MBSE](../../mbse/MBSE_Module12_Future_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>SysML v2</summary>

1. [Foundations](../../sysml/SysMLv2_Module1_Foundations_EN.html)
2. [Core language concepts](../../sysml/SysMLv2_Module2_CoreLanguage_EN.html)
3. [Structure modelling](../../sysml/SysMLv2_Module3_StructureModelling_EN.html)
4. [Behaviour modelling](../../sysml/SysMLv2_Module4_BehaviourModelling_EN.html)
5. [Requirements and constraints](../../sysml/SysMLv2_Module5_Requirements_EN.html)
6. [Use, analysis and verification cases](../../sysml/SysMLv2_Module6_Cases_EN.html)
7. [Analysis and trade studies](../../sysml/SysMLv2_Module7_Analysis_EN.html)
8. [Variability and configuration](../../sysml/SysMLv2_Module8_Variability_EN.html)
9. [Verification and validation](../../sysml/SysMLv2_Module9_Verification_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Model-Driven Engineering with Eclipse Epsilon</summary>

1. [What is model-driven engineering?](../../mde/module_01_EN.html)
2. [Metamodelling](../../mde/module_02_EN.html)
3. [Building and viewing models](../../mde/module_03_EN.html)
4. [Querying models](../../mde/module_04_EN.html)
5. [Validating models](../../mde/module_05_EN.html)
6. [Generating code and text](../../mde/module_06_EN.html)
7. [Model-to-model transformation](../../mde/module_07_EN.html)
8. [MDE meets LLMs](../../mde/module_08_EN.html)
9. [From Playground to real projects](../../mde/module_09_EN.html)
10. [Capstone: MiniJDL](../../mde/module_10_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Engineering Decisions and Trade Studies</summary>

1. [Which designs deserve a comparison?](../../decision-analysis/module_01_EN.html) · 45 min
2. [Put costs on one date](../../decision-analysis/module_02_EN.html) · 50 min
3. [How much is another hour worth?](../../decision-analysis/module_03_EN.html) · 50 min
4. [When does the ranking change?](../../decision-analysis/module_04_EN.html) · 55 min
5. [Choose before demand is known](../../decision-analysis/module_05_EN.html) · 55 min
6. [Is the timetable pilot worth running?](../../decision-analysis/module_06_EN.html) · 55 min
7. [Project — sign a conditional recommendation](../../decision-analysis/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Modelling and Simulation</summary>

1. [What should one run represent?](../../systems-simulation/module_01_EN.html) · 45 min
2. [Stock, flow and the clock step](../../systems-simulation/module_02_EN.html) · 50 min
3. [An event calendar for a small room](../../systems-simulation/module_03_EN.html) · 60 min
4. [Verify a queue two ways](../../systems-simulation/module_04_EN.html) · 55 min
5. [Calibrate on one class and validate on another](../../systems-simulation/module_05_EN.html) · 55 min
6. [Compare crews on matched classes](../../systems-simulation/module_06_EN.html) · 60 min
7. [Project — plan a return window](../../systems-simulation/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Technical Planning, Risk and Change</summary>

1. [Plan the handover before the work](../../engineering-management/module_01_EN.html) · 45 min
2. [Find the path that sets the date](../../engineering-management/module_02_EN.html) · 55 min
3. [One engineer, two parallel jobs](../../engineering-management/module_03_EN.html) · 55 min
4. [A risk register that changes the plan](../../engineering-management/module_04_EN.html) · 55 min
5. [Report progress at a common cut-off](../../engineering-management/module_05_EN.html) · 55 min
6. [Change a controlled configuration](../../engineering-management/module_06_EN.html) · 60 min
7. [Project — chair a readiness review](../../engineering-management/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Integration, Verification and Validation</summary>

1. [Which promise did the board keep?](../../systems-integration/module_01_EN.html) · 45 min
2. [In what order should parts meet?](../../systems-integration/module_02_EN.html) · 50 min
3. [A test that can fail for the right reason](../../systems-integration/module_03_EN.html) · 50 min
4. [Is 296 milliseconds fast enough?](../../systems-integration/module_04_EN.html) · 55 min
5. [Who really understood the label?](../../systems-integration/module_05_EN.html) · 50 min
6. [Which results survive a change?](../../systems-integration/module_06_EN.html) · 55 min
7. [Project — recommend a rehearsal build](../../systems-integration/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Reliability and Maintainability</summary>

1. [Does the whole show have to run?](../../reliability-engineering/module_01_EN.html) · 45 min
2. [From an hourly rate to a mission probability](../../reliability-engineering/module_02_EN.html) · 55 min
3. [What can a second renderer save?](../../reliability-engineering/module_03_EN.html) · 55 min
4. [How long until the sky moves again?](../../reliability-engineering/module_04_EN.html) · 50 min
5. [A repairable gallery over time](../../reliability-engineering/module_05_EN.html) · 60 min
6. [What do surviving units tell us?](../../reliability-engineering/module_06_EN.html) · 60 min
7. [Project — bid for a gallery upgrade](../../reliability-engineering/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>System Safety and Assurance</summary>

1. [A lost mosaic and a hazardous state](../../system-safety/module_01_EN.html) · 45 min
2. [Follow one failure through the club](../../system-safety/module_02_EN.html) · 50 min
3. [Which combinations open the gate?](../../system-safety/module_03_EN.html) · 55 min
4. [How often could a pattern disappear?](../../system-safety/module_04_EN.html) · 60 min
5. [When correct actions come in the wrong order](../../system-safety/module_05_EN.html) · 55 min
6. [What would make the argument fail?](../../system-safety/module_06_EN.html) · 55 min
7. [Project — challenge the mosaic handover](../../system-safety/module_07_EN.html) · 85 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Human Factors Engineering</summary>

1. [What counts as a successful return?](../../human-factors/module_01_EN.html) · 45 min
2. [Who should handle an exception?](../../human-factors/module_02_EN.html) · 55 min
3. [When should a warning interrupt?](../../human-factors/module_03_EN.html) · 55 min
4. [Can a visitor tell what happened?](../../human-factors/module_04_EN.html) · 55 min
5. [Can the same person complete every step?](../../human-factors/module_05_EN.html) · 55 min
6. [Did the redesign help?](../../human-factors/module_06_EN.html) · 60 min
7. [Project — decide whether to open the kiosk](../../human-factors/module_07_EN.html) · 75 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Operations and Life Cycle Support</summary>

1. [Can the museum take over the fleet?](../../lifecycle-support/module_01_EN.html) · 45 min
2. [Can high availability hide unmet demand?](../../lifecycle-support/module_02_EN.html) · 55 min
3. [How many spares should the depot hold?](../../lifecycle-support/module_03_EN.html) · 55 min
4. [Why did a two-hour repair take a day?](../../lifecycle-support/module_04_EN.html) · 55 min
5. [Replace at a set age or wait for failure?](../../lifecycle-support/module_05_EN.html) · 55 min
6. [When can we retire the old player?](../../lifecycle-support/module_06_EN.html) · 55 min
7. [Project — keep the exhibition open](../../lifecycle-support/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Systems of Systems and Resilience</summary>

1. [Who can deliver a festival journey?](../../systems-of-systems/module_01_EN.html) · 55 min
2. [Two valid tickets, one disputed entry](../../systems-of-systems/module_02_EN.html) · 55 min
3. [When does the connection disappear?](../../systems-of-systems/module_03_EN.html) · 55 min
4. [Where does the queue move?](../../systems-of-systems/module_04_EN.html) · 55 min
5. [When has service recovered?](../../systems-of-systems/module_05_EN.html) · 55 min
6. [Which partner upgrades first?](../../systems-of-systems/module_06_EN.html) · 55 min
7. [Project — negotiate a festival service agreement](../../systems-of-systems/module_07_EN.html) · 80 min

</details>
