"""Calculus, Module 2: Markov decision processes and value functions

The Python of the module page, one cell (# %%) per box, in page order. Run it with
    python module_02.py
or open it in an editor that runs # %% cells (VS Code, Spyder, JupyterLab with jupytext).
"""

# %% Section 2.3: A random walk to a goal
import numpy as np

SIZE, GOAL = 3, (0, 2)
cells = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) != GOAL]
index = {cell: i for i, cell in enumerate(cells)}

P = np.zeros((len(cells), len(cells)))      # moves between non-terminal cells
reward = np.full(len(cells), -1.0)          # every move costs 1
for (r, c) in cells:
    for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
        nr, nc = r + dr, c + dc
        if not (0 <= nr < SIZE and 0 <= nc < SIZE):
            nr, nc = r, c                   # bumped into an edge
        if (nr, nc) != GOAL:
            P[index[(r, c)], index[(nr, nc)]] += 0.25

v = np.linalg.solve(np.eye(len(cells)) - P, reward)
for r in range(SIZE):
    print("  ".join(f"{0.0 if (r, c) == GOAL else v[index[(r, c)]]:6.1f}" for c in range(SIZE)))
