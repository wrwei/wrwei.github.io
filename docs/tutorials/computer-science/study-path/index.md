# A path through computer science

[Computer Science](../index.md) · [中文版](zh/index.md){ hreflang=zh-CN } · [Find a lesson](#lessons)

**Try this first.** You have a list of arrivals `[7, 2, 7, 5, 2]`. Keep the first appearance of each badge number, in arrival order. What should come out? What information do you need to remember as you read?

<details class="rw-path-check" markdown="1">
<summary>Check your answer and choose a starting point</summary>

The result is `[7, 2, 5]`. On seeing a new badge, append it to the result and mark it as seen. Skip later appearances. Before each step, the result lists the first appearances in the part already read. The set of seen badges contains exactly the entries in that result. This claim is true at the start and remains true in both cases.

- New to programming? Start with [Computer Science Fundamentals](../../cs/index.html). Try the [Python primer](../../math/python_primer_EN.html#setup) if you need help running a file. Write the loop in [Module 3](../../cs/module_03_EN.html) and save each working version with [Git](../../git/index.html).
- Can you read those badges from a file? After Module 3, try [Practical Python](../../practical-python/index.html). Change the rule so a repeated identifier invalidates the file. [Preview one record](../../practical-python/module_03_EN.html#pull) and work out how to include it exactly once in the report.
- Want to show the results in a browser? [Web Programming Fundamentals](../../web-programming/index.html) starts with a local HTML file. Build the page using the supplied data or the output from Practical Python. Then [race two file reads](../../web-programming/module_06_EN.html#revision) and decide which result should be displayed.
- Can you trust the file you just opened? [Run the command and viewer together](../../web-programming/handoff_EN.html). Keep a valid file on disk, make a later command fail and find evidence of which report the viewer loaded.
- If you searched the result list on each step, count the comparisons when every badge differs. Review [efficiency](../../cs/module_05_EN.html) and [hash tables](../../cs/module_06_EN.html) to see why a set helps.
- To practise justifying the claim about every step, start with [proof and induction](../../cs/module_04_EN.html).

</details>

Pick one question below. Write down your prediction before opening the answer. Each route ends with something you can test or prove. The [lesson list](#lessons) gives direct links if you already know the earlier material.

## How do I know what to build?

Two groups request the same room, one from slot 8 to 10 and the next from 10 to 12. Can the service accept both?

<details class="rw-path-check" markdown="1">
<summary>Test a boundary case</summary>

If a booking includes its start and excludes its end, the first occupies slots 8 and 9, the second 10 and 11. Both fit. Requiring one empty slot for cleaning changes the answer. Turn both interpretations into test cases and ask which rule the room owner wants.

</details>

Use [Object-Oriented Design](../../ood/index.html) to decide which object owns the booking rule. Work through [Software Engineering](../../software-engineering/index.html) to turn a requirement into tests and a release decision. Review [SQL transactions](../../cs/module_12_EN.html) before testing the service across restarts. Later in that course, 200 changes lie between a version that worked and one that does not. Guess how many tests you need to [find the one that broke it](../../software-engineering/module_08_EN.html#bisect).

## How hard is a problem?

Two talks each have value 4 and run from 0 to 2 and 2 to 4 in the same room. A third runs from 0 to 4 and has value 7. With no changeover time, does choosing the most valuable talk first work?

<details class="rw-path-check" markdown="1">
<summary>Find a counterexample</summary>

The single talk gives 7, but the first two give 8. Checking that a proposed schedule fits and sums to 8 is easy. Proving that no better schedule exists takes another argument. Here the long talk excludes both short talks, so those two cases exhaust the possibilities for an optimum.

</details>

1. Review [trees and graphs](../../cs/module_07_EN.html) and [algorithm design](../../cs/module_08_EN.html). In [Data Structures and Algorithms](../../data-structures-algorithms/index.html), add travel time between venues.
2. Begin with [finite automata](../../computability/module_01_EN.html) and [their memory limits](../../computability/module_02_EN.html). Use [Formal Languages and Automata](../../formal-languages/index.html) to compare machines with and without a stack.
3. Return to [Computability, Modules 3–8](../../computability/module_03_EN.html) for Turing machines, undecidability and reductions. In [Computational Complexity](../../computational-complexity/index.html), investigate how efficiently a solution can be found or checked.

## What does a program mean?

A function ignores its argument and always returns 5. We call it with an expression that runs forever as its argument. Do we get 5?

<details class="rw-path-check" markdown="1">
<summary>Compare two evaluation rules</summary>

Under call by value, evaluating the argument never finishes, so the function body never runs. Under call by name, the body can return 5 without using the argument. Removing the argument evaluation in a compiler for the first language would change what the caller observes.

</details>

Start with the [expression interpreter](../../cs/module_13_EN.html). Study evaluation and types in [Programming Language Theory](../../programming-languages/index.html), then build and test a translator in [Compilers](../../compilers/index.html). To prove that translation preserves meaning, follow [Formal Methods with Isabelle](../../formal-methods/index.html). Try the same idea on a [model of a hinged lid](../../formal-methods/model-verification/index.md).

## What can run at the same time?

Two workers each add one to a shared counter that starts at zero. Reads and writes are individually atomic. How could the final value be 1?

<details class="rw-path-check" markdown="1">
<summary>Write a possible schedule</summary>

Both workers read 0 before either writes. Each computes 1 and stores 1. A lock around just the store still allows this sequence. A single shared lock held from before the read until after the write prevents it.

</details>

[Replay three schedules](../../cs/module_10_EN.html#experiment) and trace the two saved values. Review [binary representation](../../cs/module_02_EN.html), [instructions](../../cs/module_09_EN.html) and [processes](../../cs/module_10_EN.html). Follow an instruction through [Computer Architecture](../../computer-architecture/index.html), simulate a scheduler in [Operating Systems](../../operating-systems/index.html), then use [Concurrency and Parallel Computing](../../concurrency/index.html) to filter frames in parallel and preserve their order.

What if the right answer can come too late? In [Embedded and Real-Time Systems](../../embedded-systems/index.html) a processor has nothing to do for nine tenths of the time and still stops a motor 21 ms after its deadline. [Trace the three jobs](../../embedded-systems/module_05_EN.html#policies) to find out which rule is to blame.

## What happens when a reply goes missing?

A customer submits a ticket request. The screen times out. Is it safe to submit the same details under a new request number?

<details class="rw-path-check" markdown="1">
<summary>Distinguish two possible histories</summary>

The first request might never have arrived, or the sale might have committed and the reply been lost. A new number could buy a second ticket. Retry with the same number under a service contract that stores the number, request and outcome atomically with the sale and checks for reuse. This protection lasts only while the service remembers the request.

</details>

In the [library catalogue](../../cs/module_14_EN.html#experiment), compare a retry with a second loan. Follow a request through [networks](../../cs/module_11_EN.html) and [databases](../../cs/module_12_EN.html). In [Computer Networks](../../computer-networks/index.html) reconstruct a page load. In [Databases](../../databases/index.html) interrupt a checkout. Bring the two ideas together in [Distributed Systems](../../distributed-systems/index.html) by designing two ticket desks that can keep selling while disconnected.

## Who else can get in?

Every volunteer at a repair café has a long password. Two of them also use theirs at a swimming club. The club stores its members’ passwords exactly as they were typed, and somebody copies the whole table. How much do the long passwords help?

<details class="rw-path-check" markdown="1">
<summary>Count the guesses</summary>

For those two, not at all. The stranger has nothing left to guess and needs one try at the café’s login page. A different password for each site would stop this, and so would a second factor. Counting wrong passwords would not, because there are none.

</details>

[Computer Science Fundamentals, Module 14](../../cs/module_14_EN.html#s3) separates logging in from being allowed to do something. In [Cybersecurity Fundamentals](../../cybersecurity/index.html) look after the café’s website. [Choose what to do with five hours](../../cybersecurity/module_01_EN.html#measures), then work out [who really sent a message](../../cybersecurity/module_03_EN.html#claim) and [which alarm deserves a look](../../cybersecurity/module_06_EN.html#base).

## Find a lesson {#lessons}

The 21 entries below cover 165 lessons and three pages for the applied Isabelle project. For a quick experiment, [choose a topic in Computer Science Fundamentals](../../cs/index.html#labs). Predict what will happen, then change the input and compare.

<!-- course links -->

<details class="rw-path-check" markdown="1">
<summary>Computer Science Fundamentals</summary>

1. [What is computation?](../../cs/module_01_EN.html)
2. [Representing information](../../cs/module_02_EN.html)
3. [Programming foundations](../../cs/module_03_EN.html)
4. [Mathematical foundations](../../cs/module_04_EN.html)
5. [Algorithms and efficiency](../../cs/module_05_EN.html)
6. [Core data structures](../../cs/module_06_EN.html)
7. [Recursion, trees and graphs](../../cs/module_07_EN.html)
8. [Algorithm design](../../cs/module_08_EN.html)
9. [Computer architecture](../../cs/module_09_EN.html)
10. [Operating systems](../../cs/module_10_EN.html)
11. [Networks and the web](../../cs/module_11_EN.html)
12. [Databases](../../cs/module_12_EN.html)
13. [Languages and limits of computation](../../cs/module_13_EN.html)
14. [Software, security and integration](../../cs/module_14_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Git and GitHub, Step by Step</summary>

1. [What are Git and GitHub?](../../git/lesson_01_EN.html)
2. [Install and set up](../../git/lesson_02_EN.html)
3. [Your first repository](../../git/lesson_03_EN.html)
4. [Saving changes and looking back](../../git/lesson_04_EN.html)
5. [Branches: try ideas safely](../../git/lesson_05_EN.html)
6. [Merge conflicts, calmly](../../git/lesson_06_EN.html)
7. [Put your project on GitHub](../../git/lesson_07_EN.html)
8. [Publish your page with GitHub Pages](../../git/lesson_08_EN.html)
9. [Working from two places: pull, push, clone](../../git/lesson_09_EN.html)
10. [Pull requests](../../git/lesson_10_EN.html)
11. [Undo and fix mistakes](../../git/lesson_11_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Practical Python</summary>

1. [Turn a row of text into an observation](../../practical-python/module_01_EN.html) · 60 min
2. [Read a CSV file and locate a bad record](../../practical-python/module_02_EN.html) · 65 min
3. [Iterators, generators and the last row](../../practical-python/module_03_EN.html) · 60 min
4. [Count once and sort by station](../../practical-python/module_04_EN.html) · 60 min
5. [Turn the report into a Python command](../../practical-python/module_05_EN.html) · 55 min
6. [Test the command from another process](../../practical-python/module_06_EN.html) · 60 min
7. [Project · Keep the last good report](../../practical-python/module_07_EN.html) · 75 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Web Programming Fundamentals</summary>

1. [Write an observation report in HTML](../../web-programming/module_01_EN.html) · 60 min
2. [Make the report fit the screen](../../web-programming/module_02_EN.html) · 65 min
3. [Calculate the totals with JavaScript](../../web-programming/module_03_EN.html) · 60 min
4. [Build the table from station records](../../web-programming/module_04_EN.html) · 60 min
5. [Filter and sort without losing a station](../../web-programming/module_05_EN.html) · 65 min
6. [Open a report without losing the last good one](../../web-programming/module_06_EN.html) · 80 min
7. [Test the observation viewer end to end](../../web-programming/module_07_EN.html) · 90 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Object-Oriented Design</summary>

1. [Objects & Classes](../../ood/OOD_Module1_Objects_Classes.html)
2. [Encapsulation](../../ood/OOD_Module2_Encapsulation_EN.html)
3. [Inheritance & Hierarchies](../../ood/OOD_Module3_Inheritance_EN.html)
4. [Polymorphism](../../ood/OOD_Module4_Polymorphism_EN.html)
5. [Composition & Aggregation](../../ood/OOD_Module5_Composition_EN.html)
6. [Interfaces & Contracts](../../ood/OOD_Module6_Interfaces_EN.html)
7. [Design Patterns](../../ood/OOD_Module7_Patterns_EN.html)
8. [OOD in Practice](../../ood/OOD_Module8_Practice_EN.html)
9. [SOLID Principles](../../ood/OOD_Module9_SOLID_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Software Engineering</summary>

1. [Turn a request into acceptance criteria](../../software-engineering/module_01_EN.html) · 50 min
2. [Design the boundary that owns the invariant](../../software-engineering/module_02_EN.html) · 55 min
3. [Tests with an independent oracle](../../software-engineering/module_03_EN.html) · 60 min
4. [Change a data format while old clients still run](../../software-engineering/module_04_EN.html) · 55 min
5. [A retry is part of the interface](../../software-engineering/module_05_EN.html) · 55 min
6. [Release evidence and reliability budgets](../../software-engineering/module_06_EN.html) · 55 min
7. [Project — release a rehearsal-room booking service](../../software-engineering/module_07_EN.html) · 85 min
8. [Which change broke it?](../../software-engineering/module_08_EN.html) · 75 min
9. [Change the shape, keep the answers](../../software-engineering/module_09_EN.html) · 80 min
10. [Nine hundred lines, looks good](../../software-engineering/module_10_EN.html) · 75 min
11. [Forty packages you did not write](../../software-engineering/module_11_EN.html) · 80 min
12. [After a bad evening](../../software-engineering/module_12_EN.html) · 100 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Data Structures and Algorithms</summary>

1. [Binary search with duplicates](../../data-structures-algorithms/module_01_EN.html) · 50 min
2. [Growing arrays and rebuilding tables](../../data-structures-algorithms/module_02_EN.html) · 50 min
3. [AVL trees and rank queries](../../data-structures-algorithms/module_03_EN.html) · 65 min
4. [Priority queues and shortest paths](../../data-structures-algorithms/module_04_EN.html) · 60 min
5. [Minimum spanning trees and disjoint sets](../../data-structures-algorithms/module_05_EN.html) · 55 min
6. [Weighted intervals and dynamic programming](../../data-structures-algorithms/module_06_EN.html) · 55 min
7. [Project — a programme across venues](../../data-structures-algorithms/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Formal Languages and Automata</summary>

1. [Many possible runs, one definite answer](../../formal-languages/module_01_EN.html) · 55 min
2. [Regular expressions in both directions](../../formal-languages/module_02_EN.html) · 55 min
3. [Closure, minimisation and the pumping test](../../formal-languages/module_03_EN.html) · 60 min
4. [Context-free grammars and ambiguity](../../formal-languages/module_04_EN.html) · 55 min
5. [Pushdown automata and pending obligations](../../formal-languages/module_05_EN.html) · 55 min
6. [How far context-free grammars reach](../../formal-languages/module_06_EN.html) · 65 min
7. [Project — a parser that explains its answer](../../formal-languages/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Computational Complexity</summary>

1. [Input length and the meaning of efficient](../../computational-complexity/module_01_EN.html) · 50 min
2. [Certificates, NP and coNP](../../computational-complexity/module_02_EN.html) · 50 min
3. [Polynomial reductions and the direction of implication](../../computational-complexity/module_03_EN.html) · 60 min
4. [From a verifier to clauses](../../computational-complexity/module_04_EN.html) · 70 min
5. [Space, reachability and repeated configurations](../../computational-complexity/module_05_EN.html) · 55 min
6. [When a small budget helps](../../computational-complexity/module_06_EN.html) · 60 min
7. [Project — a test suite with a budget](../../computational-complexity/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Programming Language Theory</summary>

1. [From notation to syntax trees](../../programming-languages/module_01_EN.html) · 45 min
2. [Names, scope and capture-free substitution](../../programming-languages/module_02_EN.html) · 50 min
3. [Small steps and evaluation order](../../programming-languages/module_03_EN.html) · 55 min
4. [Closures and lexical scope](../../programming-languages/module_04_EN.html) · 55 min
5. [Type judgements and a checker](../../programming-languages/module_05_EN.html) · 60 min
6. [Why a well-typed closed program cannot get stuck](../../programming-languages/module_06_EN.html) · 75 min
7. [Project — add pairs without breaking safety](../../programming-languages/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Compilers</summary>

1. [From characters to tokens](../../compilers/module_01_EN.html) · 45 min
2. [A parser with a stopping rule](../../compilers/module_02_EN.html) · 65 min
3. [Resolve each use to its declaration](../../compilers/module_03_EN.html) · 50 min
4. [Intermediate code and control flow](../../compilers/module_04_EN.html) · 60 min
5. [Optimisation under an explicit contract](../../compilers/module_05_EN.html) · 60 min
6. [Choose an order that fits the registers](../../compilers/module_06_EN.html) · 65 min
7. [Project — a compiler with two paths to the answer](../../compilers/module_07_EN.html) · 90 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Formal Methods with Isabelle</summary>

1. [Formal methods, what and why](../../formal-methods/module_01_EN.html)
2. [Propositional logic](../../formal-methods/module_02_EN.html)
3. [Predicate logic](../../formal-methods/module_03_EN.html)
4. [Sets, relations and functions](../../formal-methods/module_04_EN.html)
5. [Induction and recursion](../../formal-methods/module_05_EN.html)
6. [What is a proof? Natural deduction](../../formal-methods/module_06_EN.html)
7. [Natural deduction in Isabelle](../../formal-methods/module_07_EN.html)
8. [Functional programming in HOL](../../formal-methods/module_08_EN.html)
9. [Proof automation](../../formal-methods/module_09_EN.html)
10. [Structured proofs in Isar](../../formal-methods/module_10_EN.html)
11. [Induction in depth](../../formal-methods/module_11_EN.html)
12. [Verifying functional programs](../../formal-methods/module_12_EN.html)
13. [Modelling systems: state machines and invariants](../../formal-methods/module_13_EN.html)
14. [Capstone: a verified compiler](../../formal-methods/module_14_EN.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Isabelle for model verification</summary>

1. [Isabelle for model verification](../../formal-methods/model-verification/index.md)
2. [Isabelle exercises](../../formal-methods/model-verification/exercises.md)
3. [Isabelle quick reference](../../formal-methods/model-verification/reference.md)

</details>

<details class="rw-path-check" markdown="1">
<summary>Computer Architecture</summary>

1. [One adder, two interpretations](../../computer-architecture/module_01_EN.html) · 45 min
2. [From an instruction byte to a running loop](../../computer-architecture/module_02_EN.html) · 45 min
3. [When fewer instructions take longer](../../computer-architecture/module_03_EN.html) · 55 min
4. [Pipelines, forwarding and lost slots](../../computer-architecture/module_04_EN.html) · 55 min
5. [Caches and colliding addresses](../../computer-architecture/module_05_EN.html) · 55 min
6. [Vector lanes and the memory limit](../../computer-architecture/module_06_EN.html) · 55 min
7. [Project — explain a matrix scan](../../computer-architecture/module_07_EN.html) · 75 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Operating Systems</summary>

1. [What a process owns](../../operating-systems/module_01_EN.html) · 45 min
2. [Scheduling a single core](../../operating-systems/module_02_EN.html) · 45 min
3. [Blocking without losing a wake-up](../../operating-systems/module_03_EN.html) · 55 min
4. [From virtual addresses to physical frames](../../operating-systems/module_04_EN.html) · 55 min
5. [Page replacement and working sets](../../operating-systems/module_05_EN.html) · 55 min
6. [Files, names and crash recovery](../../operating-systems/module_06_EN.html) · 55 min
7. [Project — a scheduler meets a page fault](../../operating-systems/module_07_EN.html) · 75 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Concurrency and Parallel Computing</summary>

1. [Where did the second increment go?](../../concurrency/module_01_EN.html) · 45 min
2. [Locks, invariants and deadlock](../../concurrency/module_02_EN.html) · 55 min
3. [Wake up and check again](../../concurrency/module_03_EN.html) · 55 min
4. [Did the calls behave like a queue?](../../concurrency/module_04_EN.html) · 55 min
5. [A counter that retries](../../concurrency/module_05_EN.html) · 55 min
6. [How much work can overlap?](../../concurrency/module_06_EN.html) · 60 min
7. [Project — pack frames without losing their order](../../concurrency/module_07_EN.html) · 75 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Embedded and Real-Time Systems</summary>

1. [When is a sample late?](../../embedded-systems/module_01_EN.html) · 55 min
2. [What does code 1,400 mean?](../../embedded-systems/module_02_EN.html) · 60 min
3. [One arrival, five closures](../../embedded-systems/module_03_EN.html) · 70 min
4. [Start the write, then look again](../../embedded-systems/module_04_EN.html) · 65 min
5. [One tenth busy, and still late](../../embedded-systems/module_05_EN.html) · 75 min
6. [How many records can wait?](../../embedded-systems/module_06_EN.html) · 70 min
7. [Project — replay four nights in the greenhouse](../../embedded-systems/module_07_EN.html) · 90 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Databases</summary>

1. [Which camera did you borrow?](../../databases/module_01_EN.html) · 45 min
2. [What belongs in the same table?](../../databases/module_02_EN.html) · 55 min
3. [Counting loans for every camera](../../databases/module_03_EN.html) · 55 min
4. [When is a scan cheaper?](../../databases/module_04_EN.html) · 55 min
5. [One query, several ways to join](../../databases/module_05_EN.html) · 55 min
6. [Two clerks, one remaining camera](../../databases/module_06_EN.html) · 60 min
7. [Project — reopen the lending desk](../../databases/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Computer Networks</summary>

1. [Packets, queues and the last bit](../../computer-networks/module_01_EN.html) · 45 min
2. [Prefixes and the forwarding decision](../../computer-networks/module_02_EN.html) · 45 min
3. [Across a switch and a router](../../computer-networks/module_03_EN.html) · 55 min
4. [Shortest routes and inconsistent network views](../../computer-networks/module_04_EN.html) · 55 min
5. [Reliable delivery over a lossy link](../../computer-networks/module_05_EN.html) · 55 min
6. [Windows, feedback and useful throughput](../../computer-networks/module_06_EN.html) · 55 min
7. [Project — explain a page load](../../computer-networks/module_07_EN.html) · 75 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Distributed Systems</summary>

1. [Did the service act twice?](../../distributed-systems/module_01_EN.html) · 45 min
2. [Which event could have influenced this one?](../../distributed-systems/module_02_EN.html) · 55 min
3. [How many replicas must answer?](../../distributed-systems/module_03_EN.html) · 55 min
4. [Can a new leader choose a different seat?](../../distributed-systems/module_04_EN.html) · 65 min
5. [Two bookings must move together](../../distributed-systems/module_05_EN.html) · 55 min
6. [Can replicas merge without a leader?](../../distributed-systems/module_06_EN.html) · 55 min
7. [Project — sell the last ticket while disconnected](../../distributed-systems/module_07_EN.html) · 80 min

</details>

<details class="rw-path-check" markdown="1">
<summary>Cybersecurity Fundamentals</summary>

1. [Which door is really open?](../../cybersecurity/module_01_EN.html) · 80 min
2. [How long does a password last?](../../cybersecurity/module_02_EN.html) · 85 min
3. [Who sent this message?](../../cybersecurity/module_03_EN.html) · 95 min
4. [A name that turns into a command](../../cybersecurity/module_04_EN.html) · 90 min
5. [Who may do what?](../../cybersecurity/module_05_EN.html) · 85 min
6. [Which alarm is real?](../../cybersecurity/module_06_EN.html) · 85 min
7. [Project — the café’s bad Monday](../../cybersecurity/module_07_EN.html) · 150 min

</details>
