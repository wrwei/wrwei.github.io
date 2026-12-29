# Numerical Analysis

The series covers floating-point error, conditioning, nonlinear and linear solves, approximation, quadrature, time stepping and a finite-difference heat solver. Python 3.8 or newer is required. The three interactive demonstrations reuse the Mathematical Foundations widgets.

The eight bilingual lessons live in `src/en` and `src/zh`. The downloadable scripts use the Python standard library. The checks and renderer use the shared Calculus and Linear Algebra toolchain. Install the dependencies in `../calculus/tools`, then run the following commands from this directory.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs ../../docs/tutorials/numerical-analysis .
```

The English check writes the shared Python download to `out/`. Keep code and displayed output identical across both languages.
