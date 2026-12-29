---
template: formal-methods-zh.html
---

# 系统工程学习路线

[系统工程](../../zh/index.md) · [English](../index.md){ hreflang=en } · [查找课程模块](#lessons)

**先试一题。** 学生在 08:57 刷卡，两秒后柜门打开。里面缺少麦克风，替换件在 09:08 送到，课程九点开始。这项服务合格吗？

<details class="rw-path-check" markdown="1">
<summary>看看两只钟各自测量什么</summary>

柜门符合从刷卡到打开不超过两秒的规则。学生却没能在九点前拿到完整套件。把两个事件画在时间轴上，记下备件来自何处、谁发现了缺件、何时检查本可避免这个问题。若系统边界还不明确，先走第一条路线。已有模型的读者可以试试第二条。

</details>

## 1. 服务该承诺什么？ {#needs}

100 次试验中有 97 次在两秒内响应。三次响应错误地引导学生去空柜位。拟定的时限达标率为 95%。这些证据足以支持开放服务吗？

<details class="rw-path-check" markdown="1">
<summary>区分回答快与回答正确</summary>

观测到的时限达标率合格。若其余 97 次引导正确，同时及时且正确的次数可能在 94 到 97 之间，要看逐次联合记录。若有禁止错误引导的单独规则，则已违反。还要确定人工协助是否算数、样本代表哪些时段。

</details>

用[系统思维与生命周期](../../../systems-thinking/index_ZH.html)勾勒服务，借助[需求工程](../../../requirements-engineering/index_ZH.html)规定观察内容，再用[系统架构与接口](../../../systems-architecture/index_ZH.html)分配响应预算。准备一张时间图和一个必须判为失败的例子。

## 2. 模型能告诉你什么？ {#models}

图中每条需求都连到一项测试。有项测试检查柜门指示灯，关联的需求却涉及麦克风。模型查询会漏掉什么？

<details class="rw-path-check" markdown="1">
<summary>试着连一条错误的线</summary>

查询缺失链接会得到零条。试验时用空盒替代麦克风，只测指示灯仍会通过。应在测试中记录观察属性、期望结果与配置。依赖链接数量前要审查其含义。

</details>

从[基于模型的系统工程](../../../mbse/index_ZH.html)中的[生命周期](../../../mbse/MBSE_Module2_SELifecycle_ZH.html)入手。在[套件柜案例](../../../mbse/case_ZH.html#rules)中，追查错误链接和过期结果对 [B 版评审](../../../mbse/MBSE_Module12_Future_ZH.html#lab)的影响。在 [SysML v2](../../../sysml/index_ZH.html) 中，从套件柜的[时延需求](../../../sysml/SysMLv2_Module5_Requirements_ZH.html#practice)追溯到[验证案例](../../../sysml/SysMLv2_Module9_Verification_ZH.html#practice)。其他示例可通过[模型索引](../../../sysml/examples_ZH.html)查找。

验证案例中的两个计数从哪里来？先学习[基于 Eclipse Epsilon 的模型驱动工程](../../../mde/index_ZH.html)。学完[模型验证](../../../mde/module_05_ZH.html)后，在[套件柜时延实验](../../../mde/locker_ZH.html#experiment)中比较指引重复显示、未响应和日志不完整这三种情形。还可以按语言、名称或文件名[查找相关示例](../../../mde/index_ZH.html#examples)。

## 3. 应该资助哪项改进？ {#choice}

增设服务台花 80 分，可以少耽误四节课。改进检查花 50 分，可以少耽误三节课。只能选一项。假设每节耽误的课代价相同，何时服务台更划算？

<details class="rw-path-check" markdown="1">
<summary>计算多挽回一节课的价值</summary>

增设服务台多花 30 分，多保住一节课。每节课价值超过 30 分时它更优，等于 30 分时两者持平。若几个班同时到达且两处共用一人，需检验原来的估计是否成立。

</details>

先学[工程决策与方案权衡](../../../decision-analysis/index_ZH.html)，在[建模与仿真](../../../systems-simulation/index_ZH.html)中建立排队模型，再到[技术规划、风险与变更](../../../engineering-management/index_ZH.html)中协调人员时间。数学基础可参考[最优化](../../../optimisation/index_ZH.html)和[数学建模](../../../mathematical-modelling/index_ZH.html)。

## 4. 什么证据足以支持验收？ {#evidence}

字幕板的延迟上限是 300 毫秒，测量得到 296 毫秒。两个时间戳与真实时刻的偏差分别可能达到正负 3 毫秒。这次测试能给出定论吗？

<details class="rw-path-check" markdown="1">
<summary>考虑两只钟的偏差</summary>

两个误差方向可能相反，真实延迟最低可为 290 毫秒，最高可达 302 毫秒。区间跨越了上限。应提高计时精度，还要请观众辨认发言人。两项检查对应不同主张。

</details>

在[集成、验证与确认](../../../systems-integration/index_ZH.html)中建立证据记录。到[可靠性与维修性](../../../reliability-engineering/index_ZH.html)中检验共同依赖，再到[系统安全与安全保障](../../../system-safety/index_ZH.html)中尝试反驳一项拟议的防护措施。安全练习采用虚构的拼图社团案例。

只看传感器读数，哪些决策会被遗漏？在 [Isabelle 轨迹实验](../../../formal-methods/model-verification/zh/exercises.md#trace-lab)中，对比两次角度读数完全相同的运行。想想还应记录什么，再核对模型的证明究竟保证了什么。

## 5. 谁没有得到服务？ {#people}

五个团各安排四台导览器，有一台在其中一个团停用。各团依次需要 4、3、1、1、1 台。设备可用度为 95%，能据此知道有几名访客借不到吗？

<details class="rw-path-check" markdown="1">
<summary>移动一次停用</summary>

20 个设备使用机会中有 19 个可用。若第一团停用，就有一人借不到。假定设备都适用且工作人员能完成发放，其他任一团停用则人人都能借到。若替代设备要换一套控件，还应问原来那些人能否操作。

</details>

用[人因工程](../../../human-factors/index_ZH.html)检验替代方案，在[运行与全生命周期保障](../../../lifecycle-support/index_ZH.html)中安排维修，再到[体系工程与韧性](../../../systems-of-systems/index_ZH.html)中协商多方恢复方案。最后写一份协议，注明触发条件、决策者和可观察的结果。

## 查找课程模块 {#lessons}

下方列出了全部 115 个模块。[建模路线](#models)中的三门课各有专用示例和工具，其余十二门课各含七个 Python 实验，并以项目收尾。如果已经会写循环，想练习读取文件或测试命令行工具，可以先学 [Python 实践编程](../../../practical-python/index_ZH.html)。

<!-- course links -->

<details class="rw-path-check" markdown="1">
<summary>系统思维与生命周期</summary>

1. [按谁的时钟衡量成效？](../../../systems-thinking/module_01_ZH.html) · 40 分钟
2. [责任边界在哪里？](../../../systems-thinking/module_02_ZH.html) · 45 分钟
3. [为什么两个架子都满了，周转反而停了？](../../../systems-thinking/module_03_ZH.html) · 50 分钟
4. [用昨天的队列安排今天的班次](../../../systems-thinking/module_04_ZH.html) · 55 分钟
5. [试点要回答什么问题？](../../../systems-thinking/module_05_ZH.html) · 50 分钟
6. [最后一套由谁接收？](../../../systems-thinking/module_06_ZH.html) · 50 分钟
7. [项目实战——服务台要调班吗？](../../../systems-thinking/module_07_ZH.html) · 85 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>需求工程</summary>

1. [谁参与决定领取方式？](../../../requirements-engineering/module_01_ZH.html) · 45 分钟
2. [柜位没有反应时怎么办？](../../../requirements-engineering/module_02_ZH.html) · 50 分钟
3. [一次写清一项可检验的义务](../../../requirements-engineering/module_03_ZH.html) · 50 分钟
4. [允许多少次响应超时？](../../../requirements-engineering/module_04_ZH.html) · 55 分钟
5. [测试能发现错误放行吗？](../../../requirements-engineering/module_05_ZH.html) · 55 分钟
6. [变更后哪些证据会失效？](../../../requirements-engineering/module_06_ZH.html) · 55 分钟
7. [项目实战——主持验收评审](../../../requirements-engineering/module_07_ZH.html) · 85 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>系统架构与接口</summary>

1. [允许开柜前必须发生什么？](../../../systems-architecture/module_01_ZH.html) · 45 分钟
2. [谁负责作出决定？](../../../systems-architecture/module_02_ZH.html) · 50 分钟
3. [两个团队能实现同一份接口约定吗？](../../../systems-architecture/module_03_ZH.html) · 55 分钟
4. [两秒钟花在了哪里？](../../../systems-architecture/module_04_ZH.html) · 55 分钟
5. [链路负载很低也会超预算吗？](../../../systems-architecture/module_05_ZH.html) · 55 分钟
6. [共用要素故障后还能提供什么？](../../../systems-architecture/module_06_ZH.html) · 55 分钟
7. [项目实战——评审六台终端的设计](../../../systems-architecture/module_07_ZH.html) · 85 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>基于模型的系统工程</summary>

1. [什么是 MBSE？](../../../mbse/MBSE_Module1_WhatIsMBSE_ZH.html)
2. [系统工程生命周期](../../../mbse/MBSE_Module2_SELifecycle_ZH.html)
3. [建模语言](../../../mbse/MBSE_Module3_PillarLanguage_ZH.html)
4. [建模方法](../../../mbse/MBSE_Module4_PillarMethod_ZH.html)
5. [建模工具](../../../mbse/MBSE_Module5_PillarTool_ZH.html)
6. [OOSEM](../../../mbse/MBSE_Module6_OOSEM_ZH.html)
7. [MagicGrid](../../../mbse/MBSE_Module7_MagicGrid_ZH.html)
8. [IBM Harmony](../../../mbse/MBSE_Module8_Harmony_ZH.html)
9. [航空航天与国防](../../../mbse/MBSE_Module9_AerospaceDef_ZH.html)
10. [汽车系统与工业 4.0](../../../mbse/MBSE_Module10_Automotive_ZH.html)
11. [建立 MBSE 实践](../../../mbse/MBSE_Module11_Practice_ZH.html)
12. [MBSE 的未来](../../../mbse/MBSE_Module12_Future_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>SysML v2</summary>

1. [基础](../../../sysml/SysMLv2_Module1_Foundations_ZH.html)
2. [核心语言概念](../../../sysml/SysMLv2_Module2_CoreLanguage_ZH.html)
3. [结构建模](../../../sysml/SysMLv2_Module3_StructureModelling_ZH.html)
4. [行为建模](../../../sysml/SysMLv2_Module4_BehaviourModelling_ZH.html)
5. [需求与约束](../../../sysml/SysMLv2_Module5_Requirements_ZH.html)
6. [用例、分析案例与验证案例](../../../sysml/SysMLv2_Module6_Cases_ZH.html)
7. [分析与权衡](../../../sysml/SysMLv2_Module7_Analysis_ZH.html)
8. [变体与配置](../../../sysml/SysMLv2_Module8_Variability_ZH.html)
9. [验证与确认](../../../sysml/SysMLv2_Module9_Verification_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>基于 Eclipse Epsilon 的模型驱动工程</summary>

1. [什么是模型驱动工程？](../../../mde/module_01_ZH.html)
2. [元建模](../../../mde/module_02_ZH.html)
3. [构建与查看模型](../../../mde/module_03_ZH.html)
4. [查询模型](../../../mde/module_04_ZH.html)
5. [验证模型](../../../mde/module_05_ZH.html)
6. [生成代码与文本](../../../mde/module_06_ZH.html)
7. [模型到模型转换](../../../mde/module_07_ZH.html)
8. [模型驱动工程与大语言模型](../../../mde/module_08_ZH.html)
9. [从 Playground 到真实项目](../../../mde/module_09_ZH.html)
10. [综合项目：MiniJDL](../../../mde/module_10_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>工程决策与方案权衡</summary>

1. [哪些方案值得比较？](../../../decision-analysis/module_01_ZH.html) · 45 分钟
2. [把成本折算到同一天](../../../decision-analysis/module_02_ZH.html) · 50 分钟
3. [多开一小时值多少？](../../../decision-analysis/module_03_ZH.html) · 50 分钟
4. [排序何时会改变？](../../../decision-analysis/module_04_ZH.html) · 55 分钟
5. [在需求揭晓前作选择](../../../decision-analysis/module_05_ZH.html) · 55 分钟
6. [值得试排课表吗？](../../../decision-analysis/module_06_ZH.html) · 55 分钟
7. [项目实践：签署附条件的方案建议](../../../decision-analysis/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>建模与仿真</summary>

1. [一次仿真代表什么？](../../../systems-simulation/module_01_ZH.html) · 45 分钟
2. [存量、流量与时间步长](../../../systems-simulation/module_02_ZH.html) · 50 分钟
3. [小房间的事件日历](../../../systems-simulation/module_03_ZH.html) · 60 分钟
4. [用两种方法验证排队程序](../../../systems-simulation/module_04_ZH.html) · 55 分钟
5. [用一个班校准，用另一个班确认](../../../systems-simulation/module_05_ZH.html) · 55 分钟
6. [用配对班次比较人员配置](../../../systems-simulation/module_06_ZH.html) · 60 分钟
7. [项目实践：安排归还时段](../../../systems-simulation/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>技术规划、风险与变更</summary>

1. [先规划交付，再安排工作](../../../engineering-management/module_01_ZH.html) · 45 分钟
2. [找出决定工期的路径](../../../engineering-management/module_02_ZH.html) · 55 分钟
3. [一名工程师，两项并行工作](../../../engineering-management/module_03_ZH.html) · 55 分钟
4. [让风险登记册指导计划](../../../engineering-management/module_04_ZH.html) · 55 分钟
5. [在统一时点报告进展](../../../engineering-management/module_05_ZH.html) · 55 分钟
6. [变更受控配置](../../../engineering-management/module_06_ZH.html) · 60 分钟
7. [项目实践：主持就绪评审](../../../engineering-management/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>集成、验证与确认</summary>

1. [字幕板兑现了哪项承诺？](../../../systems-integration/module_01_ZH.html) · 45 分钟
2. [按什么顺序集成？](../../../systems-integration/module_02_ZH.html) · 50 分钟
3. [让测试准确暴露缺陷](../../../systems-integration/module_03_ZH.html) · 50 分钟
4. [296 毫秒够快吗？](../../../systems-integration/module_04_ZH.html) · 55 分钟
5. [谁看懂了字幕标签？](../../../systems-integration/module_05_ZH.html) · 50 分钟
6. [变更后哪些结果仍然有效？](../../../systems-integration/module_06_ZH.html) · 55 分钟
7. [项目——推荐彩排版本](../../../systems-integration/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>可靠性与维修性</summary>

1. [整场演出都要连续运行吗？](../../../reliability-engineering/module_01_ZH.html) · 45 分钟
2. [从小时失效率到任务成功概率](../../../reliability-engineering/module_02_ZH.html) · 55 分钟
3. [第二台渲染器能挽救多少场演出？](../../../reliability-engineering/module_03_ZH.html) · 55 分钟
4. [星空多久才能重新动起来？](../../../reliability-engineering/module_04_ZH.html) · 50 分钟
5. [展厅维修后的可用度如何变化](../../../reliability-engineering/module_05_ZH.html) · 60 分钟
6. [仍在运行的单元提供了哪些信息？](../../../reliability-engineering/module_06_ZH.html) · 60 分钟
7. [项目——为展厅升级提出方案](../../../reliability-engineering/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>系统安全与安全保障</summary>

1. [拼图丢失与危险状态](../../../system-safety/module_01_ZH.html) · 45 分钟
2. [追踪一次失效如何传遍社团](../../../system-safety/module_02_ZH.html) · 50 分钟
3. [哪些组合会放行？](../../../system-safety/module_03_ZH.html) · 55 分钟
4. [图案丢失可能有多频繁？](../../../system-safety/module_04_ZH.html) · 60 分钟
5. [正确的动作以错误的顺序发生](../../../system-safety/module_05_ZH.html) · 55 分钟
6. [什么会使论证失效？](../../../system-safety/module_06_ZH.html) · 55 分钟
7. [项目——质疑拼图交接方案](../../../system-safety/module_07_ZH.html) · 85 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>人因工程</summary>

1. [怎样才算还书成功？](../../../human-factors/module_01_ZH.html) · 45 分钟
2. [异常应该交给谁处理？](../../../human-factors/module_02_ZH.html) · 55 分钟
3. [何时应该弹出警告？](../../../human-factors/module_03_ZH.html) · 55 分钟
4. [读者能判断刚才发生了什么吗？](../../../human-factors/module_04_ZH.html) · 55 分钟
5. [同一个人能完成全部步骤吗？](../../../human-factors/module_05_ZH.html) · 55 分钟
6. [改版真的有帮助吗？](../../../human-factors/module_06_ZH.html) · 60 分钟
7. [项目：决定还书机能否开放](../../../human-factors/module_07_ZH.html) · 75 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>运行与全生命周期保障</summary>

1. [博物馆能接管这批设备吗？](../../../lifecycle-support/module_01_ZH.html) · 45 分钟
2. [高可用度会掩盖未满足的需求吗？](../../../lifecycle-support/module_02_ZH.html) · 55 分钟
3. [仓库该备多少件备件？](../../../lifecycle-support/module_03_ZH.html) · 55 分钟
4. [修理只需两小时，为什么等了一整天？](../../../lifecycle-support/module_04_ZH.html) · 55 分钟
5. [按龄更换还是等到故障？](../../../lifecycle-support/module_05_ZH.html) · 55 分钟
6. [何时可以让旧播放器退役？](../../../lifecycle-support/module_06_ZH.html) · 55 分钟
7. [项目：保障展览持续开放](../../../lifecycle-support/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>体系工程与韧性</summary>

1. [谁能保障一趟艺术节行程？](../../../systems-of-systems/module_01_ZH.html) · 55 分钟
2. [两张有效票，一次入场争议](../../../systems-of-systems/module_02_ZH.html) · 55 分钟
3. [何时会错过接驳？](../../../systems-of-systems/module_03_ZH.html) · 55 分钟
4. [队伍移到哪里去了？](../../../systems-of-systems/module_04_ZH.html) · 55 分钟
5. [服务何时算恢复？](../../../systems-of-systems/module_05_ZH.html) · 55 分钟
6. [哪一方先升级？](../../../systems-of-systems/module_06_ZH.html) · 55 分钟
7. [项目：协商艺术节服务协议](../../../systems-of-systems/module_07_ZH.html) · 80 分钟

</details>
