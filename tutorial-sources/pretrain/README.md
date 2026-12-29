# Pretraining in Practice

Twelve modules in English and simplified Chinese take a decoder from a NumPy reference through PyTorch training, parallelism, failure recovery, evaluation and release. The capstone plans a 124M-parameter run, checks the large model at initialisation and rehearses training with a small model. GPU and cluster templates are separate from the CPU experiments. The original design notes are in [PLAN.md](PLAN.md).

## Rebuild and verify

Work from this directory with the [Calculus tools](../calculus/tools/) and their Python and Node dependencies installed. The CPU labs also need NumPy, PyTorch 2.16 with Gloo, and tokenizers 0.23.3. The macOS replay used Python 3.12, NumPy 2.4.6 and PyTorch 2.16.0. Run the following commands in a trusted checkout.

```sh
python3 -IB check_course.py --pack
node ../linear-algebra/tools/build.mjs ../../docs/tutorials/pretrain .
python3 -IB check_course.py
python3 -IB check_mac.py --all
python3 -sB project/test_equivalence.py
node check_widgets.mjs ../../docs/tutorials
```

The first command compares both editions, runs their numerical assertions, and packages the 12 scripts, two solution scripts, data, attribution and repository licence in `out/pretrain-code.zip`. The build copies that archive into the site. The next check compares the published scripts with both source editions and checks the copy buttons and output blocks in the rendered pages. When editing an experiment, review its output and update the reference in both languages.

Run the scripts from files with the data beside them. Modules 5–8 and 12 require local loopback communication. Their CPU launchers use `spawn` on macOS with Gloo on `lo0` and explicitly select `fork` on Linux. Run them in a terminal so a spawned Python interpreter can import the worker functions. The original project tests in `project/test_core.py` retain their Linux launcher.

`check_mac.py` runs Module 7 by default. With `--all` it runs all 14 packaged programs in a temporary directory and compares them with both editions. It reports the lines where CPU rounding, sampled text, error reporting or a one-item evaluation difference fall within the documented comparison rules. Investigate further differences before changing the reference. Module 1 uses the revised sampling bounds from Foundation Models, Module 5. The equivalence test checks that dependency directly.

The widget test uses Chrome and Puppeteer to exercise the layout, pipeline and checkpoint tools on narrow and wide screens. To test a separate MkDocs build, pass its `tutorials` directory to the same command.
