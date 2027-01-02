---
title: Web 编程基础
lead: 给天文社做一个离线报告查看器。从一个 HTML 文件开始，逐步加入响应式布局、搜索和排序。打开新报告时，即使文件有误，也要保留上一份有效报告。
---

## 只剩西湖一站，为什么条形没有填满？ {#start}

**[先试用完整查看器](project/index.html?lang=zh)**。内置示例中，两个观测站总共观测了 75 分钟。搜索西湖，合计变成 45 分钟。明明只剩一个站点，旁边的条形却仍然只占底槽的 60%。页面计算比例时，究竟该用哪个数作分母？

我们将分步搭建 **Skylog**，在动手的过程中回答这个问题。用 HTML 给每个数字配上表头，用 CSS 让报告在窄屏上也能看清，用 JavaScript 决定显示哪些行。在最后的项目中，你会主动尝试让查看器出错，修复一个故障，再拿出证据说明修复是否奏效。

准备好较新版本的浏览器和纯文本编辑器即可。即使从未编过程序，也可以在这里开始学 JavaScript。如果还不熟悉如何创建网页文件，可以参考 [Git 第 3 课的网页练习](../git/lesson_03_ZH.html#page)。浏览器启用 JavaScript 后，可以直接打开本地示例。无需架设服务器、注册账号、安装 Python 或包管理器。

<!-- modules -->

## 打开第一个网页 {#practice}

[下载示例和完整查看器](web-programming-code.zip)，把整个压缩包解压到一个新文件夹。进入 `web-programming-code/`，用编辑器打开 `README.md`，即可离线查阅中英文使用说明。请保留原有的目录结构。用浏览器打开 HTML 文件，用编辑器修改练习副本，保存后刷新页面。

1. **从头搭建。** 从[一个空文件](module_01_ZH.html#file)开始，拿自己的结果与 `lessons/01/index.html` 对照。模块 1 至 5 各有独立的文件夹。打开对应目录下的 `index.html`，就能试用该阶段的版本。中英文课程共用这些英文示例页。
2. **试用完整查看器。** 打开 `project/index.html`，用语言按钮切换中英文。搜索 `西湖`，点击**打开 JSON**，选择 `examples/wrong-total.json`。出现错误提示后，筛选结果应该保留下来。清除筛选，能找回全部 75 分钟吗？这就是[模块 6 的实验](module_06_ZH.html#trial)。
3. **测试一次改动。** 打开 `lessons/07/index.html`，运行四项计算检查。这个文件夹有独立的 `model.js` 副本。先改动 `checks.js` 中的一项预期结果，看检查能否发现错误，再[测试实际的查看器](module_07_ZH.html#acceptance)。

## 该打开哪个文件？ {#files}

| 想做什么 | 查看哪个文件 |
| --- | --- |
| 查看页面结构和表头 | `project/index.html` |
| 调整间距和窄屏布局 | `project/styles.css` |
| 检查加法、筛选、排序或输入规则 | `project/model.js` |
| 修改双语标签，跟踪点击或选择文件后的处理过程 | `project/app.js` |
| 查阅示例中各站的原始合计 | `examples/expected.json` |

**遇到问题？** 先查[排错指南](mistakes_ZH.html#start)。需要计算示例，可以看[速查表](formulas_ZH.html)。遇到陌生词汇，可以查[双语术语表](glossary_ZH.html)。

七个模块预计共需 8 小时，包含 7 个交互实验、21 道附解答的练习和 21 道自测题。提交最终项目时，请随可用的查看器附上简短的[测试日志](module_07_ZH.html#brief)。

## 接下来学什么？ {#next}

**选做实验 · 40 分钟。** [汇总报告能证明什么？](handoff_ZH.html) 用 Python 命令生成三份报告，再用查看器检查。找出一次没有反映在报告中的修正，再判断为什么命令执行失败后仍能打开报告。本实验需要 Python 3.10 或更高版本。

想了解报告中的数据从哪里来，可以用 [Python 实践编程](../practical-python/module_07_ZH.html#acceptance)中的工具把 CSV 观测日志转换为 JSON 文件。与同伴一起审查改动时，试试[用 Git 比较文件版本](../git/lesson_04_ZH.html#diff)。还想学习如何独立验证结果，可以阅读[软件工程中的测试设计](../software-engineering/module_03_ZH.html#oracle)。想知道访客输入的文字会对页面做些什么，可以[比较出现同一种缺陷的四个地方](../cybersecurity/module_04_ZH.html#same)。[计算机科学学习路线](../computer-science/study-path/zh/)介绍了这些课程之间的联系。
