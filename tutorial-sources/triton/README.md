# GPU Kernels with Triton

The [course](../../docs/tutorials/triton/index.html) has 12 modules and four supporting pages in English and simplified Chinese. Edit `src/en` and `src/zh` together. The interactive grid, occupancy, online softmax and attention experiments are in `src/experiments`. [Project notes](project/NOTES.md) describe the reference library and its original measurements. [PLAN.md](PLAN.md) records the initial design.

## Rebuild the course

Run these commands in this directory in a trusted checkout with the [Calculus tools](../calculus/tools/) and their Python and Node dependencies installed. Set `CHROME_PATH` if Chrome is outside the default locations.

```sh
python3 -IB check_course.py --pack
node ../linear-algebra/tools/build.mjs ../../docs/tutorials/triton .
python3 -IB check_course.py
node check_widgets.mjs ../../docs/tutorials
node ../maths/check_courses.mjs ../../docs/tutorials triton
```

The packer checks both editions, runs the mathematical assertions and packages 12 standalone modules and five solution scripts with the repository licence. It writes `out/triton-code.zip`. The second check verifies the public download and compares the rendered copy buttons and output blocks with the lesson source. The browser tests include the grid tail, partial tile groups, resource limits, a changing softmax maximum, causal masks and direct attention calculations.

## Run the CPU examples

The scripts use Triton’s interpreter and compile offline for named targets. Run each script as a separate process so the interpreter mode takes effect before import. The archive has Linux setup instructions in both languages. For an isolated replay, build the supplied Linux image and mount only the labs and the project.

```sh
docker build -t triton-course:cpu - < Dockerfile
unzip -o out/triton-code.zip -d out
docker run --rm --network none --read-only --tmpfs /tmp:rw,exec,size=2g \
  --cap-drop ALL --security-opt=no-new-privileges \
  --mount type=bind,source="$PWD/out/triton-code",target=/labs,readonly \
  --mount type=bind,source="$PWD/project",target=/project,readonly \
  triton-course:cpu sh -ec '
    for lab in /labs/module_*.py
    do
      python -IB "$lab"
    done
    python -sB /project/test_kernels.py --all-targets
  '
```

Check exit codes and inspect printed comparisons. The Linux arm64 replay used Python 3.12, NumPy 2.4.6, CPU PyTorch 2.16.0 and Triton 3.9.0. All 17 scripts ran and all 239 project checks passed. Across 772 lines, 57 differed from the recorded outputs. These include rounding differences, counts of changed entries after reordering a sum, the order of two operators and the identity of the parameter with the largest error. All printed Boolean results agreed. Module 12 gives an example of the two runs.

The CPU interpreter orders the programs sequentially. Offline compilation checks code generation for a target. GPU race behaviour, memory traffic and execution times still require hardware tests. Module 9 covers measurement and Module 12 separates training estimates from the device benchmark.
