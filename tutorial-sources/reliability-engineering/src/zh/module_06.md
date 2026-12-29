---
title: 仍在运行的单元提供了哪些信息？
part: 3
minutes: 60
needs: 似然乘积、自然对数与生存概率
lead: 两台渲染器冻结，另三台在观察结束时仍正常。丢弃这三台的记录会让估计的失效率增加一倍以上。
goals:
  - 在失效率估计中使用右删失观察
  - 推导零失效时的单侧界
  - 解释独立运行暴露量的作用
---

## 保留不完整历程 {#censor}

让五台独立的新渲染器在相同负载下运行，每台在失效时或预定观察期限到达时停止。到期仍正常的单元提供了**右删失**寿命，只知道至少存活了这么久。期限不能暗含即将失效的信息。若技术员因画面开始卡顿而停测，就会破坏这一假设。

指数寿命模型下，时刻 $t$ 失效贡献密度 $\lambda e^{-\lambda t}$，存活到删失时刻 $t$ 则贡献 $e^{-\lambda t}$。独立贡献相乘，似然正比于 $\lambda^r e^{-\lambda H}$，其中总运行时数为 $H$，失效次数为 $r$。当 $r>0$ 时，令对数似然导数 $r/\lambda-H$ 为零得 $\hat\lambda=r/H$。导数在此处由正变负。可参阅 [NIST 的估计示例](https://www.itl.nist.gov/div898/handbook/apr/section4/apr451.htm)。

## 累计运行暴露量 {#fit}

::: compute 比较仅用完整记录与使用全部观察
```python
from math import exp, log, ceil, isclose

data = [(6, True), (9, True), (10, False), (10, False), (15, False)]
r = sum(failed for _, failed in data)
hours = sum(t for t, _ in data)
short = sum(t for t, failed in data if failed)
print(r, hours, round(r / short, 5), r / hours)
print('one hour', round(exp(-r / hours), 5))

upper = -log(0.05) / 100
print('zero in 100', round(upper, 5), round(exp(-upper), 5))
print('hours needed', ceil(-log(0.05) / 0.01))
assert isclose(exp(-100 * upper), 0.05)
```
```output
2 50 0.13333 0.04
one hour 0.96079
zero in 100 0.02996 0.97049
hours needed 300
```
两台失效单元贡献 15 小时，五台共贡献 50 小时。拟合失效率为每小时 0.04。相应的单小时生存概率是点估计，存在抽样不确定性。最后两行对应另一次零失效实验。
:::

## 零失效有多罕见？ {#zero}

预先计划若无失效则共积累 $H$ 个独立运行小时。失效率为 $\lambda$ 时，零失效概率为 $e^{-\lambda H}$。观察到零失效后，解 $e^{-\lambda_U H}=0.05$ 得 95% 单侧置信上界。更大的失效率会使零失效更罕见。上界为 $-\ln(0.05)/H$，对应任务生存概率下界 $e^{-\lambda_U t}$。

这个置信表述针对模型下的重复抽样，并未给固定的失效率分配后验概率。共享脚本缺陷会破坏独立汇总的前提。文件层试验与渲染器局部运行时数应分开记录。

## 练习 {#exercises}

:::: exercise 增加一台存活单元 {#ex-6-1} ★
又一台渲染器运行十小时未失效。更新估计。
::: solution
失效次数仍为二，暴露量增至 60 小时，估计为每小时 $2/60=1/30$。
```check
same(Rational(2,50+10),Rational(1,30))
```
:::
::::

:::: exercise 更长的零失效运行 {#ex-6-2} ★★
零失效暴露量从 100 增至 200 小时，95% 上界怎样变化？
::: solution
分子不变，分母加倍，上界从每小时约 0.02996 降至 0.01498，仍为正。
```check
rounds(-log(Rational(5,100))/100,'0.02996')
rounds(-log(Rational(5,100))/200,'0.01498')
```
:::
::::

:::: exercise 多屏一文件 {#ex-6-3} ★★★
十台渲染器共用一份文件运行十小时。展厅测试了几次独立的文件选择？对文件缺陷能算 100 个独立小时吗？
::: solution nocheck
只有一次文件选择。局部部件可为条件模型贡献 100 运行小时，但重复使用同一文件没有抽取新的文件。应更换文件并记录共同结果。
:::
::::

## 自测 {#quiz}

```quiz
? 删失运行贡献什么？
- [ ] 一次额外失效
- [x] 已观察的存活时长
- [ ] 零寿命
> 终点是观察期限。

? 本例拟合失效率应用哪个总量？
- [x] 50 小时
- [ ] 15 小时
- [ ] 五小时
> 五次运行都贡献暴露量。

? 按此模型，100 小时零失效能说明什么？
- [ ] 系统完美
- [ ] 未来结果确定
- [x] 可给出有限的单侧置信上界
> 零失效观察与正失效率相容。
```
