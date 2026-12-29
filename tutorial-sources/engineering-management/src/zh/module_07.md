---
title: 项目实践：主持就绪评审
part: 3
minutes: 80
needs: 资源计划、进展台账与 CR7 影响图
lead: 若今天增派一名工程师，变更就来得及。判断现在应授权哪些工作，以及某台扫描器能否开始外业试验。
goals:
  - 在进展统计时点比较变更选项
  - 对照评审准则评价证据
  - 记录行动、责任人与放行条件
---

## 区分两次决定 {#project}

第 9 天，原配置下的 A、B、D 已获认可。C 占用共用工程师至第 11 天，E 还需两天。交接承诺是第 16 天。运营方允许本次试用沿用原格式。CR7 可以省去人工标注路线的工作，因此评审人要求比较三种选择。

- 暂缓 CR7，沿用原台架证据。
- C 完成后，由共用工程师实施 CR7。
- 第 9 天增派一名合格工程师，另加 8 个费用单位。

更新接口与构建合计需两个工程师人日。随后独立团队用两天重做台架测试，包括容量与恢复检查。假定输入、导入程序和修订指南能按需就绪，且无额外返工。两份报告齐备后路线试验需两天，交接再用一天。

## 检查准入条件 {#gate}

假定已授权增派工程师。第 13 天评审要求台架与装配报告对应实物、已演示恢复、至少能存 500 条记录，低于 550 的容量预警须有处置记录。该候选配置应提供 S2、B2、T2、L2 和 I2 的组合台架证据，以及样件 C1 的装配报告。提交的台架附件仍标注旧组合 S1 和 B1。测试负责人说有替代报告。请按手头实际证据作出判断。

::: compute 分别计算日期与评审阻塞项
```python
fit_end = 11 + 2
for option, bench_end in [('defer',9), ('shared',11+2+2), ('extra',9+2+2)]:
    entry = max(fit_end, bench_end)
    print(option, entry, entry+3, 16-entry-3)

def blockers(unit, report):
    issues = []
    for key in ['schema','build','procedure','inputs','importer','shell']:
        if report.get(key) != unit[key]:
            issues.append(key)
    for flag in ['bench_pass', 'fit_pass', 'recovered']:
        if report.get(flag) is not True:
            issues.append(flag)
    count = report.get('records')
    if type(count) is not int or count < 500:
        issues.append('capacity')
    elif count < 550 and report.get('disposition') is not True:
        issues.append('warning')
    return issues

unit = dict(schema='S2', build='B2', shell='C1',
            procedure='T2', inputs='L2', importer='I2')
submitted = dict(schema='S1', build='B1', shell='C1',
                 procedure='T1', inputs='L1', importer='I1',
                 bench_pass=True, fit_pass=True, recovered=True,
                 records=520, disposition=False)
print(blockers(unit, submitted))
verified = dict(schema='S2', build='B2', shell='C1',
                procedure='T2', inputs='L2', importer='I2',
                bench_pass=True, fit_pass=True, recovered=True,
                records=535, disposition=True)
print(blockers(unit, verified))
assert blockers(unit, dict(verified, records=499)) == ['capacity']
assert blockers(unit, dict(verified, disposition='False')) == ['warning']
assert blockers(unit, dict(verified, importer='I1')) == ['importer']
assert blockers(unit, dict(verified, fit_pass=False)) == ['fit_pass']
assert blockers(unit, dict(verified, records=550, disposition=False)) == []
```
```output
defer 13 16 0
shared 15 18 -2
extra 13 16 0
['schema', 'build', 'procedure', 'inputs', 'importer', 'warning']
[]
```
字典汇总了多项记录，外壳对应关系来自装配报告。通过标记只适用于实测组合。若缺少结果，或用文本字符串代替确认通过的标记，都不能满足准入条件。旧配置虽已通过测试，第一组结果仍不能准入。第二组假定测试负责人找到了另行保存的 S2/B2 完整试验记录，且评审人认可了书面预警处置。给旧文件改名不能补充证据。评审人还须查阅原始结果。
:::

## 提交评审纪要 {#deliver}

提交三种完工日期、资源假设、已知额外费用，以及每次评审的签署决议。第 9 天可以建议暂缓，除非收益足以抵消额外费用且新工程师确能到岗。若平行实施 CR7，仅凭第 13 天提交的证据应暂缓试验。指定测试负责人找回记录或重做试验，外业负责人在出发前核实实物。说明若这些工作再花一天该如何处理。

准入评审通过只允许开始 F。交接时仍须核对扫描清单、最终设备、指南、恢复证据、未结行动项和站点签收单。任何获批的进度变更都要与原承诺和当前预测一并保留。

## 练习 {#exercises}

:::: exercise 计算缺口 {#ex-7-1} ★
共用工程师方案会迟多久？
::: solution
修订后的台架测试在 15 完成。试验和交接再用三天，至 18 完成，迟两天。
```check
same(11+2+2+3-16,2)
```
:::
::::

:::: exercise 证据包迟到 {#ex-7-2} ★★
有效证据到 14 才获认可。不改变其他条件，外业负责人还能保证 16 交接吗？
::: solution
不能。最早准入已推至 14，因此完工为 17。应上报一天的延期或寻求获批的补救计划。更新预测本身无权取消检查。
```check
same(max(13,14)+3,17)
```
:::
::::

:::: exercise 检验准入规则 {#ex-7-3} ★★★
与 B2 对应的报告显示容量为 499 条，预警已签字处置。评审人该怎么做？若为 535 条又有何不同？
::: solution nocheck
499 未达到准入下限。预警处置只涉及裕量。应暂缓准入，安排整改并重测容量。535 已达到下限，若其余证据一致，获认可的处置记录即可解决预警问题。
:::
::::

## 自测 {#quiz}

```quiz
? 按所给计划，哪种方案能实施 CR7 且赶上 16？
- [ ] 暂缓
- [x] 增派工程师
- [ ] 仅用共用工程师
> 并行工作使两份报告在同一天就绪。

? 仅凭构建编号一致可证明什么？
- [x] 引用的构建标识相符。
- [ ] 装配报告正确。
- [ ] 路线试验完成。
> 其他结论各需相应证据。

? 谁可以仅凭试验准入就关闭交接？
- [ ] 第二名工程师
- [ ] 供应商
- [x] 约定范围下无人可以
> 路线证据与签收单尚未齐备。
```
