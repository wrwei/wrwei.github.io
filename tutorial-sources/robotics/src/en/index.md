---
title: Robotics
lead: A small cart waters pots in a greenhouse at night. Work out where it is, steer it, plan its way, and learn when not to believe what it says.
---

## Where is the cart, really? {#start}

A greenhouse club builds a small cart that waters pots at night. The pots stand on benches, which are long tables for plants. It counts the turns of its wheels and believes that it has driven 20 m straight ahead. In truth it stands almost five metres to one side. Its arm can reach a pot in two ways, and one of them goes through the bench. It waters three pots perfectly on its first test night. Of a thousand such nights it would spoil 23.

Over seven lessons you will find out why, and build a version that deserves more trust. Everything is simulated in plain Python, so you need no robot. Distances are in metres, and the sketches show the floor from above. Each run gives the same answer on every computer. The last lesson asks how much such a simulation can prove.

You need [coordinates and distances](../precalculus/module_04_EN.html#distance), [sine and cosine](../precalculus/module_05_EN.html#unit), and Python functions, lists and tuples from [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html). The later scripts also use dictionaries, sets and a few shortcuts of Python, and their comments say what each one does. Module 5 uses [Bayes’ rule](../probabilistic-reasoning/module_01_EN.html#update) and Module 6 [the A* search](../ai-search/module_03_EN.html#estimate). Two passages in Module 4 use [Control Theory](../control/module_06_EN.html#delay). They are marked, and you can skip them.

<!-- modules -->

## Run the experiments {#resources}

Download the [seven Python scripts](robotics-code.zip) and extract them. Run `python module_01.py` with Python 3.10 or later. All examples use the standard library. Before each run, write down what you expect. When a prediction fails, make a sketch of the floor and find the first step at which you and the program disagree.

Keep the [cart sheet and formulas](formulas_EN.html), the [glossary](glossary_EN.html) and the [common mistakes](mistakes_EN.html) nearby.

## Where to go next {#next}

- Who makes sure that the cart brakes in time? [Embedded and Real-Time Systems](../embedded-systems/index.html) builds such a controller for the same greenhouse.
- How do you choose a controller instead of trying one out? [Control Theory](../control/index.html) starts from feedback and ends with plans that are renewed at every step.
- What if the robot has to learn what to do? Continue with [Reinforcement Learning](../rl/index.html).
- How do poses work in three dimensions? [Matrix Lie Groups, Module 8](../lie-groups/module_08_EN.html#group) has the general rule.
- What could hurt somebody? Read [System Safety and Assurance](../system-safety/index.html) before you let a machine share a floor with people.
