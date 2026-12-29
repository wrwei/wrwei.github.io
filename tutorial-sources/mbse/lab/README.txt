MBSE · Recording kit locker / 录音套件柜

Run from the extracted folder with Python 3.10 or newer. No packages are required.
解压后在本目录内用 Python 3.10 或更高版本运行。无需安装第三方包。

    python audit.py
    python audit.py --zh
    python test_audit.py

The model is a teaching dataset. Every requirement names one expected observation
and has one checkedBy field containing a test ID or null. A test has one observation
label. At most one selected verdict is allowed for each test and build. Multiple
raw runs would need a separate selection rule and an audit trail. The review scope
in audit.py is independent of the export, so dropping an obligation cannot improve
the coverage fraction.

这是教学数据。每条需求指定一种应观测的属性，checkedBy 字段填写测试编号或 null。
每项测试标明一种观测属性。每项测试在每个版本上至多选取一个判定结果。如果有多次
原始运行，还需要另行规定结果选取规则并保留审计记录。audit.py 中的评审范围独立于
导出的模型，因此删掉一条需求无法提高覆盖率。

1. Keep model.json as the baseline. Work in a copy named trial.json.
2. In the copy, link R-KIT to T-KIT. Run python audit.py trial.json.
3. Keep the A result and append a hypothetical B result to runs.
   {"test": "T-HOLD", "build": "B", "verdict": "FAIL"}
4. Compare with a second copy in which this new run passed. In real reviews,
   record what happened and retain the original observations.
5. Try dropping a requirement or duplicating an ID. What can still go wrong
   if a test has the right label but observes the wrong physical property?

1. 保留基线 model.json，在副本 trial.json 上操作。
2. 在副本中将 R-KIT 连到 T-KIT，运行 python audit.py trial.json --zh。
3. 保留 A 版结果，在 runs 中追加上面那条假设的 B 版失败记录。
4. 再建一个副本，假设这次运行通过，比较两份报告。实际评审须如实记录并保留原始观测。
5. 尝试删除一条需求或使用重复编号。即使测试标签正确，若实际观测的物理属性有误，
   还会漏掉什么？

Use --require-pass to return status 1 when a check remains open. Invalid input
returns status 2. A clean report still requires human review of the tests,
their expected outcomes and the evidence for the intended service.
加上 --require-pass 时，若仍有检查未通过，退出码为 1。输入有误的退出码为 2。
即使所有检查通过，仍需人工评审测试、预期结果及其能否支撑预期使用场景。
