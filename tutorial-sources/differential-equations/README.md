# Differential Equations

The eight lessons connect initial value problems and linear systems with nonlinear stability, boundary value problems and the heat and wave equations. The two interactive controls reuse the Mathematical Foundations examples for Euler decay and quadratic forms.

The eight bilingual lessons live in `src/en` and `src/zh`. The downloadable scripts use the Python standard library. The checks and renderer use the shared Calculus and Linear Algebra toolchain. Install the dependencies in `../calculus/tools`, then run the following commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs ../../docs/tutorials/differential-equations .
```

The English check writes the shared Python download to `out/`. Keep code and displayed output identical across both languages.
