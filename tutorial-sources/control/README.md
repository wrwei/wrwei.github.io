# Control Theory

Sources of the tutorial series published at `docs/tutorials/control` (English and Chinese). See `PLAN.md`.

- `src/en`, `src/zh`: lessons, introduction and reference pages.
- `project/`: `loops.py`, the control library the lessons build, with its tests (`test_loops.py`) and notes.

Check a lesson from this folder:

    python3 -I ../linear-algebra/tools/check.py --course . --module 01

Checked code uses NumPy, SciPy 1.17.1, python-control 0.10.2 and SymPy on a CPU; every library result is
also computed from first principles in `loops.py` and compared in the tests.
