---
title: Cybersecurity Fundamentals
lead: A repair café has a website, a shared laptop and ten volunteers. Find the cheapest way in, close it, and notice when somebody tries the next one.
---

## Nobody broke the door down {#start}

The last lesson begins on a Monday morning. A visitor asks why the repair café has a new bank account. It has none. Somebody logged in with a volunteer’s password, read thirty bookings and changed the donation page. It took ten minutes, and no clever trick was needed. The password had probably been lost by a bicycle club months before.

Over seven lessons you look after the café’s security with a few hours of work at a time. You learn to think about attacks in order to prevent them. Everything runs on your own computer with invented people and invented data, and no script connects to another machine. Try these methods only on systems that belong to you or whose owner has agreed.

You need Python functions, lists and dictionaries from [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html), and [its Module 14](../cs/module_14_EN.html#s3) for the difference between logging in and being allowed to do something. Module 1 uses [a function that calls itself](../cs/module_07_EN.html#s1), and Module 7 [a small class](../cs/module_06_EN.html#lab1). Module 4 uses [a database query](../cs/module_12_EN.html#s5) and [HTML tags](../web-programming/module_01_EN.html#page), and Module 6 uses [Bayes’ rule](../probabilistic-reasoning/module_01_EN.html#update).

<!-- modules -->

## Run the experiments {#resources}

Download the [seven Python scripts](cybersecurity-code.zip) and extract them. Run `python module_01.py` with Python 3.10 or later. All examples use the standard library. Before each run, write down what you expect, and when you are wrong, find out which step surprised you. Exercises with three stars are optional.

Keep the [café sheet](formulas_EN.html), the [glossary](glossary_EN.html) and the [common mistakes](mistakes_EN.html) nearby.

## Where to go next {#next}

- How does a website check its input and its users in the first place? [Computer Science Fundamentals, Module 14](../cs/module_14_EN.html) builds a small service step by step.
- What does a language model do with a text that contains orders? [AI, Module 7](../ai/module_07_EN.html#s11) explains prompt injection.
- Can one prove that a program keeps its promises? [Formal Methods with Isabelle](../formal-methods/index.html) shows how.
- What if a fault hurts somebody? [System Safety and Assurance](../system-safety/index.html) asks the same questions about machines.
