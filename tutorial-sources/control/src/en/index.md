---
title: Control Theory
lead: Design feedback loops that correct what no model predicted, without sustained oscillations or divergence, for software services and physical machines alike.
---

## Start here {#start}

Feedback runs much of the software you already operate: an autoscaler adds replicas when a queue grows, TCP slows down when packets are lost, a rate limiter pushes back on callers, a CPU throttles when it gets hot. The same principle governs physical systems from cruise controllers to thermostats. This series teaches how to design such loops instead of tuning them by trial and error. Part 1 builds models of dynamic systems and the PID controller software engineers actually write. Part 2 analyses loops in the frequency domain, measures how far a loop is from instability, and turns continuous designs into code that runs at a fixed sample rate. Part 3 designs controllers by optimisation (the linear quadratic regulator), estimates what cannot be measured (the Kalman filter), and handles limits with model predictive control. The capstone designs an autoscaler for a service with a queue, slow-starting replicas and late metrics, and compares it with a simplified model of Kubernetes' autoscaling rule.

Computing systems and physical systems run side by side: a service queue, a CPU's temperature and an autoscaler beside cruise control, a DC motor and the inverted pendulum on a cart that reinforcement learning calls CartPole. Every checked example runs on an ordinary computer in Python with NumPy, SciPy and python-control, and every library result is also worked out from first principles. Each module has worked examples whose numbers are checked, three exercises with solutions and a short self-check.

You need [derivatives](../calculus/module_04_EN.html#derivative) and [simple differential equations](../calculus/module_13_EN.html#linear) ([Calculus](../calculus/index.html), Modules 1 to 13) and matrices with their [eigenvalues](../linear-algebra/module_09_EN.html#eigenpairs) ([Linear Algebra](../linear-algebra/index.html), Modules 1 to 9), or the same ground in [Mathematical Foundations](../math/index.html), Modules 9 to 17. Module 3 teaches the complex numbers control needs.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises.
