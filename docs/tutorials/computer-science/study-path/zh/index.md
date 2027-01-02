---
template: formal-methods-zh.html
---

# 计算机科学学习路线

[计算机科学](../../zh/index.md) · [English](../index.md){ hreflang=en } · [查找课程模块](#lessons)

**先试一题。** 按到达顺序记录的入场证编号是 `[7, 2, 7, 5, 2]`。每个编号只保留第一次出现的记录，并保持到达顺序。结果是什么？从头读到尾的过程中要记住哪些信息？

<details class="rw-path-check" markdown="1">
<summary>核对思路，选择起点</summary>

结果是 `[7, 2, 5]`。每遇到一个新编号，就把它追加到结果列表，并标记为已见。再次遇到时跳过。每一步开始前，结果列表都按顺序记下了已读部分中各编号的首次出现，已见集合恰好由列表中的编号组成。这一性质起初成立，遇到新旧编号时都能保持。

- 刚接触编程，可以从[计算机科学基础](../../../cs/index_ZH.html)入门。如果还不熟悉如何运行脚本，先试试 [Python 入门指南](../../../math/python_primer_ZH.html#setup)。在[模块 3](../../../cs/module_03_ZH.html)中写出循环，用 [Git](../../../git/index_ZH.html) 保存每个能运行的版本。
- 能从文件中读出这些编号吗？学完模块 3，可以试试 [Python 实践编程](../../../practical-python/index_ZH.html)。把规则改成只要有一个编号重复就拒绝整个文件。[先预览一条记录](../../../practical-python/module_03_ZH.html#pull)，再想想怎样让它在报告里恰好计入一次。
- 想在浏览器中展示结果吗？[Web 编程基础](../../../web-programming/index_ZH.html)从一个本地 HTML 文件讲起。用课程附带的数据或 Python 实践编程的输出制作网页，再试试[先后读取两个文件](../../../web-programming/module_06_ZH.html#revision)。如果后选的文件先读完，页面该显示哪份报告？
- 刚打开的文件一定是最新的吗？[一起运行命令行工具和查看器](../../../web-programming/handoff_ZH.html)。先保存一份有效报告，再让下一条命令失败。找出证据，判断查看器载入的是哪一份报告。
- 如果每一步都搜索结果列表，试算所有编号互不相同时要比较多少次。复习[算法效率](../../../cs/module_05_ZH.html)和[哈希表](../../../cs/module_06_ZH.html)，想想集合为什么能帮上忙。
- 如果想证明上述性质在每一步都成立，可以先学[证明与归纳法](../../../cs/module_04_ZH.html)。

</details>

从下面选一个感兴趣的问题，先写下预测，再展开答案。每条路线都有可以动手测试或证明的目标。已经熟悉前面内容的读者，可以从[模块列表](#lessons)直接进入相应课程。

## 怎样确定要开发什么？

两个社团预约同一间排练室，前一个从时刻 8 用到 10，后一个从 10 用到 12。能同时接受这两份预约吗？

<details class="rw-path-check" markdown="1">
<summary>检验边界情形</summary>

如果预约包含开始时刻且不含结束时刻，前一个占用第 8、9 两个时段，后一个占用第 10、11 两个时段。两份预约都能接受。如果要求中间空出一个时段打扫，答案就变了。把两种解释分别写成测试用例，再向管理者确认要采用哪条规则。

</details>

用[面向对象设计](../../../ood/index_ZH.html)确定哪个对象负责预约规则。跟随[软件工程](../../../software-engineering/index_ZH.html)课程，从需求出发设计测试，判断能否发布。测试服务重启前后的行为之前，先复习 [SQL 事务](../../../cs/module_12_ZH.html)。课程后半部分有一个难题：一个版本正常，另一个版本出错，中间隔着 200 次改动。猜一猜，要测试几次才能[找出弄坏服务的那一次](../../../software-engineering/module_08_ZH.html#bisect)。

## 怎样衡量问题的难度？

同一会场的两场报告分别从时刻 0 到 2、从 2 到 4，价值各为 4。第三场从 0 到 4，价值为 7。假设场次之间无需预留时间，先选价值最高的一场能得到最优解吗？

<details class="rw-path-check" markdown="1">
<summary>找出反例</summary>

只听长报告得到 7，连听两场短报告却能得到 8。检查一份日程是否可行、总价值是否为 8 很容易。证明没有更好的日程还需要论证。本题中，选了长报告就无法听任何一场短报告。按是否选长报告分情况，就能比较两种情况下的最优值。

</details>

1. 复习[树与图](../../../cs/module_07_ZH.html)和[算法设计](../../../cs/module_08_ZH.html)。在[数据结构与算法](../../../data-structures-algorithms/index_ZH.html)中，把场馆之间的路程耗时也考虑进去。
2. 先学[有限自动机](../../../computability/module_01_ZH.html)和[记忆能力的限制](../../../computability/module_02_ZH.html)，再通过[形式语言与自动机](../../../formal-languages/index_ZH.html)比较有栈和无栈的机器。
3. 回到[可计算性理论模块 3 至 8](../../../computability/module_03_ZH.html)，学习图灵机、不可判定性和归约。接着在[计算复杂性](../../../computational-complexity/index_ZH.html)中研究求解与验证解答的效率。

## 程序的含义是什么？

某个函数忽略实参，总是返回 5。调用时传入一个永远算不完的表达式，能得到 5 吗？

<details class="rw-path-check" markdown="1">
<summary>比较两种求值规则</summary>

按值调用时，实参求值永远无法结束，函数体也就没有机会运行。按名调用时，函数体可以不使用实参，直接返回 5。如果编译器为第一种语言省去实参求值，就改变了调用者能观察到的行为。

</details>

从[表达式解释器](../../../cs/module_13_ZH.html)开始，在[程序设计语言理论](../../../programming-languages/index_ZH.html)中学习求值和类型，再到[编译原理](../../../compilers/index_ZH.html)中构建并测试翻译器。想要证明翻译保持语义，可以先学[形式化方法与 Isabelle](../../../formal-methods/index_ZH.html)，再把同样的思路用于[铰接盖子模型](../../../formal-methods/model-verification/zh/index.md)。

## 哪些操作可以同时进行？

共享计数器初值为零，两个工作线程各加一。每次读、写操作本身都是原子的，最终结果怎么可能是 1？

<details class="rw-path-check" markdown="1">
<summary>写出一种可能的调度顺序</summary>

在任何写入发生前，两个线程都读到了 0。它们分别算出 1，再各自写入 1。只在写入时加锁仍然允许这一顺序。如果两个线程都在读取之前取得同一把锁，写完后再释放，就能避免这种情况。

</details>

[重放三种调度顺序](../../../cs/module_10_ZH.html#experiment)，跟踪两个线程各自保存的读数。复习[二进制表示](../../../cs/module_02_ZH.html)、[指令](../../../cs/module_09_ZH.html)和[进程](../../../cs/module_10_ZH.html)。在[计算机体系结构](../../../computer-architecture/index_ZH.html)中跟踪一条指令的执行，在[操作系统](../../../operating-systems/index_ZH.html)中模拟调度器，再通过[并发与并行计算](../../../concurrency/index_ZH.html)学习如何并行筛选视频帧并保持原有顺序。

如果结果正确却来得太晚，该怎么办？在[嵌入式与实时系统](../../../embedded-systems/index_ZH.html)中，处理器九成时间都闲着，电机却比截止期限晚停了 21 毫秒。[跟踪三个任务的执行过程](../../../embedded-systems/module_05_ZH.html#policies)，找出问题出在哪条调度规则上。

## 应答丢失后怎么办？

顾客提交购票请求，屏幕显示超时。换个请求编号，重新提交相同的购票信息，安全吗？

<details class="rw-path-check" markdown="1">
<summary>区分两种可能的经过</summary>

第一次请求可能根本没有送达，也可能已经售票成功，只是应答丢了。换个编号就可能多买一张票。重试时沿用原编号，前提是服务会检查编号是否用过，并在同一原子操作中完成售票、保存编号、请求内容与处理结果。这种保护仅在服务还保留请求记录时有效。

</details>

在[图书目录](../../../cs/module_14_ZH.html#experiment)中比较重试与再次借阅。跟随一次请求复习[网络](../../../cs/module_11_ZH.html)和[数据库基础](../../../cs/module_12_ZH.html)。在[计算机网络](../../../computer-networks/index_ZH.html)中还原网页加载过程，在[数据库](../../../databases/index_ZH.html)中打断一次借出操作。最后在[分布式系统](../../../distributed-systems/index_ZH.html)中结合两方面的知识，设计两个断网后仍能售票的站点。

## 还有谁进得来？

维修咖啡馆的每名志愿者都用了很长的密码，其中两人在一家游泳俱乐部也沿用了自己的密码。俱乐部把会员输入的密码原样存了下来，结果整张表被人复制走了。密码长，能帮上多少忙？

<details class="rw-path-check" markdown="1">
<summary>数一数要猜几次</summary>

对这两个人来说，一点也帮不上。陌生人什么都不用猜，在咖啡馆的登录页面上试一次就够了。如果每个网站用不同的密码，就能挡住他。第二因素也可以。统计输错密码的次数却没有用，因为根本没有输错过。

</details>

[计算机科学基础模块 14](../../../cs/module_14_ZH.html#s3) 区分了登录与获准做某件事。在[网络安全防御基础](../../../cybersecurity/index_ZH.html)中，你来照看咖啡馆的网站。先[决定五个小时用来做什么](../../../cybersecurity/module_01_ZH.html#measures)，再弄清[一条消息究竟是谁发的](../../../cybersecurity/module_03_ZH.html#claim)，以及[哪个警报值得一看](../../../cybersecurity/module_06_ZH.html#base)。

## 查找课程模块 {#lessons}

以下 21 个条目涵盖 165 节课和 Isabelle 应用项目的三个页面。想先动手试试，可以在[计算机科学基础的实验列表](../../../cs/index_ZH.html#labs)中选择主题，先预测结果，再改动输入并核对。

<!-- course links -->

<details class="rw-path-check" markdown="1">
<summary>计算机科学基础</summary>

1. [什么是计算？](../../../cs/module_01_ZH.html)
2. [信息表示](../../../cs/module_02_ZH.html)
3. [程序设计基础](../../../cs/module_03_ZH.html)
4. [数学基础](../../../cs/module_04_ZH.html)
5. [算法与效率](../../../cs/module_05_ZH.html)
6. [核心数据结构](../../../cs/module_06_ZH.html)
7. [递归、树与图](../../../cs/module_07_ZH.html)
8. [算法设计](../../../cs/module_08_ZH.html)
9. [计算机体系结构](../../../cs/module_09_ZH.html)
10. [操作系统](../../../cs/module_10_ZH.html)
11. [网络与 Web](../../../cs/module_11_ZH.html)
12. [数据库](../../../cs/module_12_ZH.html)
13. [语言与计算的边界](../../../cs/module_13_ZH.html)
14. [软件、安全与综合实践](../../../cs/module_14_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>一步一步学 Git 与 GitHub</summary>

1. [Git 和 GitHub 是什么？](../../../git/lesson_01_ZH.html)
2. [安装与设置](../../../git/lesson_02_ZH.html)
3. [你的第一个仓库](../../../git/lesson_03_ZH.html)
4. [保存改动，回顾历史](../../../git/lesson_04_ZH.html)
5. [分支：放心尝试新想法](../../../git/lesson_05_ZH.html)
6. [从容应对合并冲突](../../../git/lesson_06_ZH.html)
7. [把项目放到 GitHub 上](../../../git/lesson_07_ZH.html)
8. [用 GitHub Pages 发布网页](../../../git/lesson_08_ZH.html)
9. [在两个地方工作：拉取、推送、克隆](../../../git/lesson_09_ZH.html)
10. [拉取请求](../../../git/lesson_10_ZH.html)
11. [撤销与修正错误](../../../git/lesson_11_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>Python 实践编程</summary>

1. [把一行文本转换为观测记录](../../../practical-python/module_01_ZH.html) · 60 分钟
2. [读取 CSV 文件，定位出错的记录](../../../practical-python/module_02_ZH.html) · 65 分钟
3. [迭代器、生成器与最后一条记录](../../../practical-python/module_03_ZH.html) · 60 分钟
4. [单遍汇总，按站名排序](../../../practical-python/module_04_ZH.html) · 60 分钟
5. [把生成报告的程序做成 Python 命令](../../../practical-python/module_05_ZH.html) · 55 分钟
6. [从另一个进程测试命令](../../../practical-python/module_06_ZH.html) · 60 分钟
7. [综合项目 · 保留上一次的有效报告](../../../practical-python/module_07_ZH.html) · 75 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>Web 编程基础</summary>

1. [用 HTML 编写观测报告](../../../web-programming/module_01_ZH.html) · 60 分钟
2. [让报告适应不同宽度的屏幕](../../../web-programming/module_02_ZH.html) · 65 分钟
3. [用 JavaScript 汇总观测记录](../../../web-programming/module_03_ZH.html) · 60 分钟
4. [根据观测站记录生成表格](../../../web-programming/module_04_ZH.html) · 60 分钟
5. [筛选和排序后，站点还能找回来吗？](../../../web-programming/module_05_ZH.html) · 65 分钟
6. [打开新报告，保留上一份可用的报告](../../../web-programming/module_06_ZH.html) · 80 分钟
7. [从头到尾测试观测报告查看器](../../../web-programming/module_07_ZH.html) · 90 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>面向对象设计</summary>

1. [对象与类](../../../ood/OOD_Module1_Objects_Classes_ZH.html)
2. [封装](../../../ood/OOD_Module2_Encapsulation_ZH.html)
3. [继承与层次结构](../../../ood/OOD_Module3_Inheritance_ZH.html)
4. [多态](../../../ood/OOD_Module4_Polymorphism_ZH.html)
5. [组合与聚合](../../../ood/OOD_Module5_Composition_ZH.html)
6. [接口与契约](../../../ood/OOD_Module6_Interfaces_ZH.html)
7. [设计模式](../../../ood/OOD_Module7_Patterns_ZH.html)
8. [OOD实践](../../../ood/OOD_Module8_Practice_ZH.html)
9. [SOLID 原则](../../../ood/OOD_Module9_SOLID_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>软件工程</summary>

1. [把需求变成验收条件](../../../software-engineering/module_01_ZH.html) · 50 分钟
2. [由谁负责维护不变式](../../../software-engineering/module_02_ZH.html) · 55 分钟
3. [用独立的判定依据测试](../../../software-engineering/module_03_ZH.html) · 60 分钟
4. [旧客户端仍在运行时更改数据格式](../../../software-engineering/module_04_ZH.html) · 55 分钟
5. [把重试纳入接口约定](../../../software-engineering/module_05_ZH.html) · 55 分钟
6. [发布证据与可靠性预算](../../../software-engineering/module_06_ZH.html) · 55 分钟
7. [项目：发布排练室预约服务](../../../software-engineering/module_07_ZH.html) · 85 分钟
8. [是哪次改动弄坏的？](../../../software-engineering/module_08_ZH.html) · 75 分钟
9. [改变写法，不改变答案](../../../software-engineering/module_09_ZH.html) · 80 分钟
10. [九百行，看起来不错](../../../software-engineering/module_10_ZH.html) · 75 分钟
11. [四十个不是你写的软件包](../../../software-engineering/module_11_ZH.html) · 80 分钟
12. [糟糕的夜晚过后](../../../software-engineering/module_12_ZH.html) · 100 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>数据结构与算法</summary>

1. [有重复值的二分查找](../../../data-structures-algorithms/module_01_ZH.html) · 50 分钟
2. [数组扩容与重建散列表](../../../data-structures-algorithms/module_02_ZH.html) · 50 分钟
3. [AVL 树与按秩查询](../../../data-structures-algorithms/module_03_ZH.html) · 65 分钟
4. [优先队列与最短路径](../../../data-structures-algorithms/module_04_ZH.html) · 60 分钟
5. [最小生成树与并查集](../../../data-structures-algorithms/module_05_ZH.html) · 55 分钟
6. [带权区间与动态规划](../../../data-structures-algorithms/module_06_ZH.html) · 55 分钟
7. [项目：跨会场安排日程](../../../data-structures-algorithms/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>形式语言与自动机</summary>

1. [多条运行路径，一个确定的答案](../../../formal-languages/module_01_ZH.html) · 55 分钟
2. [正则表达式与自动机的双向转换](../../../formal-languages/module_02_ZH.html) · 55 分钟
3. [封闭性、最小化与泵引理](../../../formal-languages/module_03_ZH.html) · 60 分钟
4. [上下文无关文法与二义性](../../../formal-languages/module_04_ZH.html) · 55 分钟
5. [下推自动机与尚未完成的匹配](../../../formal-languages/module_05_ZH.html) · 55 分钟
6. [上下文无关文法的能力边界](../../../formal-languages/module_06_ZH.html) · 65 分钟
7. [项目：能解释判定结果的语法分析器](../../../formal-languages/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>计算复杂性</summary>

1. [输入长度与效率的含义](../../../computational-complexity/module_01_ZH.html) · 50 分钟
2. [证书、NP 与 coNP](../../../computational-complexity/module_02_ZH.html) · 50 分钟
3. [多项式时间归约与蕴含方向](../../../computational-complexity/module_03_ZH.html) · 60 分钟
4. [从验证器到子句](../../../computational-complexity/module_04_ZH.html) · 70 分钟
5. [空间、可达性与重复格局](../../../computational-complexity/module_05_ZH.html) · 55 分钟
6. [小预算何时有用](../../../computational-complexity/module_06_ZH.html) · 60 分钟
7. [项目：有预算限制的测试套件](../../../computational-complexity/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>程序设计语言理论</summary>

1. [从记号到语法树](../../../programming-languages/module_01_ZH.html) · 45 分钟
2. [名字、作用域与避免捕获的代换](../../../programming-languages/module_02_ZH.html) · 50 分钟
3. [小步语义与求值顺序](../../../programming-languages/module_03_ZH.html) · 55 分钟
4. [闭包与词法作用域](../../../programming-languages/module_04_ZH.html) · 55 分钟
5. [类型判断与类型检查器](../../../programming-languages/module_05_ZH.html) · 60 分钟
6. [为什么类型正确的闭程序不会卡住](../../../programming-languages/module_06_ZH.html) · 75 分钟
7. [项目：添加有序对并保持类型安全](../../../programming-languages/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>编译原理</summary>

1. [从字符到词法单元](../../../compilers/module_01_ZH.html) · 45 分钟
2. [知道何时停下的语法分析器](../../../compilers/module_02_ZH.html) · 65 分钟
3. [为每处变量引用找到对应的声明](../../../compilers/module_03_ZH.html) · 50 分钟
4. [中间代码与控制流](../../../compilers/module_04_ZH.html) · 60 分钟
5. [在明确的约定下优化](../../../compilers/module_05_ZH.html) · 60 分钟
6. [选择适合寄存器数量的计算顺序](../../../compilers/module_06_ZH.html) · 65 分钟
7. [项目：用两条路径核对编译结果](../../../compilers/module_07_ZH.html) · 90 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>用 Isabelle 学形式化方法</summary>

1. [什么是形式化方法](../../../formal-methods/module_01_ZH.html)
2. [命题逻辑](../../../formal-methods/module_02_ZH.html)
3. [谓词逻辑](../../../formal-methods/module_03_ZH.html)
4. [集合、关系与函数](../../../formal-methods/module_04_ZH.html)
5. [归纳与递归](../../../formal-methods/module_05_ZH.html)
6. [什么是证明？自然演绎](../../../formal-methods/module_06_ZH.html)
7. [在 Isabelle 中使用自然演绎](../../../formal-methods/module_07_ZH.html)
8. [HOL 中的函数式编程](../../../formal-methods/module_08_ZH.html)
9. [证明自动化](../../../formal-methods/module_09_ZH.html)
10. [用 Isar 编写结构化证明](../../../formal-methods/module_10_ZH.html)
11. [深入学习归纳法](../../../formal-methods/module_11_ZH.html)
12. [验证函数式程序](../../../formal-methods/module_12_ZH.html)
13. [系统建模：状态机与不变式](../../../formal-methods/module_13_ZH.html)
14. [综合项目：验证编译器](../../../formal-methods/module_14_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>用 Isabelle 验证模型</summary>

1. [Isabelle 模型验证](../../../formal-methods/model-verification/zh/index.md)
2. [Isabelle 模型验证练习](../../../formal-methods/model-verification/zh/exercises.md)
3. [Isabelle 模型验证速查表](../../../formal-methods/model-verification/zh/reference.md)

</details>

<details class="rw-path-check" markdown="1">
<summary>计算机体系结构</summary>

1. [一个加法器，两种解释](../../../computer-architecture/module_01_ZH.html) · 45 分钟
2. [从指令字节到循环执行](../../../computer-architecture/module_02_ZH.html) · 45 分钟
3. [指令更少，为什么反而更慢](../../../computer-architecture/module_03_ZH.html) · 55 分钟
4. [流水线、旁路与空拍](../../../computer-architecture/module_04_ZH.html) · 55 分钟
5. [缓存与地址冲突](../../../computer-architecture/module_05_ZH.html) · 55 分钟
6. [向量通道与内存带宽限制](../../../computer-architecture/module_06_ZH.html) · 55 分钟
7. [项目：解释矩阵扫描的性能](../../../computer-architecture/module_07_ZH.html) · 75 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>操作系统</summary>

1. [进程拥有哪些资源](../../../operating-systems/module_01_ZH.html) · 45 分钟
2. [单核调度](../../../operating-systems/module_02_ZH.html) · 45 分钟
3. [阻塞而不丢失唤醒](../../../operating-systems/module_03_ZH.html) · 55 分钟
4. [从虚拟地址到物理页框](../../../operating-systems/module_04_ZH.html) · 55 分钟
5. [页面置换与工作集](../../../operating-systems/module_05_ZH.html) · 55 分钟
6. [文件、名称与崩溃恢复](../../../operating-systems/module_06_ZH.html) · 55 分钟
7. [项目：当调度器遇到缺页](../../../operating-systems/module_07_ZH.html) · 75 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>并发与并行计算</summary>

1. [第二次加一去哪了？](../../../concurrency/module_01_ZH.html) · 45 分钟
2. [锁、不变式与死锁](../../../concurrency/module_02_ZH.html) · 55 分钟
3. [醒来后再检查](../../../concurrency/module_03_ZH.html) · 55 分钟
4. [这段调用历史符合队列语义吗？](../../../concurrency/module_04_ZH.html) · 55 分钟
5. [受干扰就重试的计数器](../../../concurrency/module_05_ZH.html) · 55 分钟
6. [多少工作可以重叠执行？](../../../concurrency/module_06_ZH.html) · 60 分钟
7. [项目：并行压紧帧并保持次序](../../../concurrency/module_07_ZH.html) · 75 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>嵌入式与实时系统</summary>

1. [采样怎样才算迟到？](../../../embedded-systems/module_01_ZH.html) · 55 分钟
2. [码值 1,400 说明什么？](../../../embedded-systems/module_02_ZH.html) · 60 分钟
3. [到达一次，闭合五次](../../../embedded-systems/module_03_ZH.html) · 70 分钟
4. [先启动写入，稍后再看](../../../embedded-systems/module_04_ZH.html) · 65 分钟
5. [只忙一成，仍然迟到](../../../embedded-systems/module_05_ZH.html) · 75 分钟
6. [多少条记录可以排队？](../../../embedded-systems/module_06_ZH.html) · 70 分钟
7. [项目：重放温室里的四个夜晚](../../../embedded-systems/module_07_ZH.html) · 90 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>数据库</summary>

1. [借的是哪台相机？](../../../databases/module_01_ZH.html) · 45 分钟
2. [哪些事实应该放在同一张表里？](../../../databases/module_02_ZH.html) · 55 分钟
3. [逐台统计相机的借用次数](../../../databases/module_03_ZH.html) · 55 分钟
4. [何时扫描更便宜？](../../../databases/module_04_ZH.html) · 55 分钟
5. [同一条查询的多种连接方法](../../../databases/module_05_ZH.html) · 55 分钟
6. [两名工作人员与最后一台相机](../../../databases/module_06_ZH.html) · 60 分钟
7. [项目：重开借用服务台](../../../databases/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>计算机网络</summary>

1. [分组、队列与最后一位](../../../computer-networks/module_01_ZH.html) · 45 分钟
2. [前缀与转发决策](../../../computer-networks/module_02_ZH.html) · 45 分钟
3. [穿过交换机与路由器](../../../computer-networks/module_03_ZH.html) · 55 分钟
4. [最短路由与不一致的拓扑信息](../../../computer-networks/module_04_ZH.html) · 55 分钟
5. [在会丢包的链路上实现可靠交付](../../../computer-networks/module_05_ZH.html) · 55 分钟
6. [窗口、反馈与有效吞吐量](../../../computer-networks/module_06_ZH.html) · 55 分钟
7. [项目：解释网页加载时间](../../../computer-networks/module_07_ZH.html) · 75 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>分布式系统</summary>

1. [服务执行了两次吗？](../../../distributed-systems/module_01_ZH.html) · 45 分钟
2. [哪个事件可能影响了这件事？](../../../distributed-systems/module_02_ZH.html) · 55 分钟
3. [要等几个副本响应？](../../../distributed-systems/module_03_ZH.html) · 55 分钟
4. [新领导者能另选座位吗？](../../../distributed-systems/module_04_ZH.html) · 65 分钟
5. [两项预订必须一起生效](../../../distributed-systems/module_05_ZH.html) · 55 分钟
6. [副本能否不靠领导者合并？](../../../distributed-systems/module_06_ZH.html) · 55 分钟
7. [项目：断网时卖出最后一张票](../../../distributed-systems/module_07_ZH.html) · 80 分钟

</details>

<details class="rw-path-check" markdown="1">
<summary>网络安全防御基础</summary>

1. [究竟哪扇门是开着的？](../../../cybersecurity/module_01_ZH.html) · 80 分钟
2. [一个密码能撑多久？](../../../cybersecurity/module_02_ZH.html) · 85 分钟
3. [这条消息是谁发的？](../../../cybersecurity/module_03_ZH.html) · 95 分钟
4. [一个名字，变成了命令](../../../cybersecurity/module_04_ZH.html) · 90 分钟
5. [谁可以做什么？](../../../cybersecurity/module_05_ZH.html) · 85 分钟
6. [哪个警报是真的？](../../../cybersecurity/module_06_ZH.html) · 85 分钟
7. [项目：咖啡馆倒霉的星期一](../../../cybersecurity/module_07_ZH.html) · 150 分钟

</details>
