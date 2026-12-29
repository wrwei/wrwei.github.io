# Geometry and Topology

Eight lessons in English and Simplified Chinese. Each has a Python experiment, three worked exercises and a three-question quiz. The downloadable scripts use only the Python standard library. The course ends by a study of surfaces and the Euler characteristic.

The paired sources are in `src/en` and `src/zh`. The checker and renderer use the shared Calculus dependencies. Run these commands from this folder with those dependencies installed.

```sh
python3 -I ../linear-algebra/tools/check.py --course .
python3 -I ../linear-algebra/tools/check.py --course . --lang zh
node ../linear-algebra/tools/build.mjs ../../docs/tutorials/geometry-topology .
```

The first check creates the shared Python archive. Both checks run the displayed experiments and compare their outputs. Update the matching sections in both languages and build from the sources.
