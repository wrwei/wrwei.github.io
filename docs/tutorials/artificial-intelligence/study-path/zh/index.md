---
template: formal-methods-zh.html
---

# 人工智能学习路线

[人工智能](../../zh/index.md) · [English](../index.md){ hreflang=en } · [查找课程模块](#lessons)

**先试一题。** 图书馆收到 1,000 份图书请求，其中 20 份涉及馆藏目录里没有的书。程序对所有请求都答复“目录有记录”，面板上的准确率为 98%。你会让它负责分流缺书请求吗？

<details class="rw-path-check" markdown="1">
<summary>找出最要紧的错误</summary>

设立队列本是为了接住这 20 份请求，程序却全部漏掉。它标出的缺书请求占实际缺书请求的比例，也就是该类别的召回率，为零。它没有标出任何请求，因此要计算所标请求中有多少是真的，分母为零。选模型前先说明把请求误转人工和误告诉读者有书各会带来什么后果。

</details>

初学 Python 可从[计算机科学基础](../../../cs/index_ZH.html)开始。想练习读取数据文件和测试程序，可以试试 [Python 实践编程](../../../practical-python/index_ZH.html)。条件比例可复习[概率论与数理统计](../../../probability-statistics/index_ZH.html)，模型拟合中的计算可参考 [AI 与大语言模型的数学基础](../../../ai-maths/index_ZH.html)。下面每条路线都从一道能手算的问题开始。

## 1. 预测可信吗？ {#learn}

第二个程序标出 30 份请求，包含 20 份实际缺书请求中的 15 份。一次多余的转人工耗费一分钟，漏掉一次缺书耗费五分钟。这批请求用哪个系统成本更低？

<details class="rw-path-check" markdown="1">
<summary>还原各类计数</summary>

有 15 次误报、五次漏报，共耗费 40 分钟。原程序耗费 100 分钟。两者准确率都是 98%，各错二十次，错误分布却不同。要检验节约的时间能否保持，应固定规则，换用一批未参与调参的后续请求复测。

</details>

学习[从机器学习到大语言模型](../../../ai/index_ZH.html)时，从[模型拟合](../../../ai/module_01_ZH.html)与[反向传播](../../../ai/module_02_ZH.html)入手。先比较[卷积](../../../ai/module_03_ZH.html)和[序列模型](../../../ai/module_04_ZH.html)的假设，再学[注意力机制](../../../ai/module_06_ZH.html)。动手试一试[数据泄漏实验](../../../ai/module_01_ZH.html#lab4)。如果测试集已经影响了特征选择，分数还可信吗？

数据量小时，可在[表格数据的监督学习](../../../tabular-learning/index_ZH.html)中拟合打印时间预测器。没有标签时，可尝试[无监督学习](../../../unsupervised-learning/index_ZH.html)，看看改变一个测量单位会带来什么变化。通过[机器学习模型评估](../../../model-evaluation/index_ZH.html)，将图书馆的决策一直追踪到[分馆核查](../../../model-evaluation/module_07_ZH.html)。

## 2. 从检索结果能推出什么？ {#reason}

两幅版画都叫《晨曦》，只有一幅进入检索结果前三名。插图导览册规定，只要署名画室中有一家位于北区，且馆方有作品照片，就符合收录条件。已知返回的作品有北区画室署名。它符合条件吗？关于未进入前三名的那幅，又能得出什么结论？

<details class="rw-path-check" markdown="1">
<summary>试着构造两份可能的目录</summary>

在一份目录中，返回的作品有照片，符合条件。在另一份中，它没有照片，也不符合条件。两份目录都满足现有证据和规则。另一幅作品完全可能满足两个条件，却只排第四。应分别核对两幅作品的编号，再寻找有关照片的证据。这条规则给出的是充分条件，即使确认没有照片，也不能排除通过其他途径获得资格。

</details>

在[知识表示与推理](../../../knowledge-representation/index_ZH.html)中建立博物馆目录，[检验这条规则](../../../knowledge-representation/module_02_ZH.html#entailment)。若多项选择必须彼此相容，例如[手工书工作室排课](../../../constraint-solving/module_05_ZH.html#experiment)，可以学习[约束满足](../../../constraint-solving/index_ZH.html)。若观测有不确定性且概率模型明确，试试[概率推理](../../../probabilistic-reasoning/index_ZH.html)中的[庭院地面湿了的例子](../../../probabilistic-reasoning/module_03_ZH.html#lab)。

要追查未出现的记录，可以跟着[信息检索](../../../information-retrieval/index_ZH.html)中的声音档案库，先比较[两份候选列表](../../../information-retrieval/module_05_ZH.html#fusion)，再构建[利用检索证据的智能体](../../../agent/module_08_ZH.html)。

## 3. 智能体该采取哪个动作？ {#act}

读者可以立即获得三分奖励并结束，也可以花一步收集信息，这一步没有奖励，下一步一定得到四分。如果把下一步的奖励乘以 0.9 或 0.5，选择有何变化？

<details class="rw-path-check" markdown="1">
<summary>从同一时刻比较回报</summary>

延后回报分别为 3.6 分和 2 分。第一种情况等待占优，第二种立即结束占优。折扣因子为 0.75 时两者相同。现实中的查询可能失败，也可能改变已知信息。要求智能体作下一步选择前，应先明确它能观察到什么。

</details>

若动作和效果已经给定，可先学[搜索与规划](../../../ai-search/index_ZH.html)，先构造可行序列再优化。在[强化学习](../../../rl/index_ZH.html)中，先学习[价值函数](../../../rl/module_02_ZH.html)，再用它[比较两种训练好的策略在动作受噪声影响时的表现](../../../rl/module_06_ZH.html#frozen)，然后尝试[基于模型的规划](../../../rl/module_11_ZH.html)。在[构建 AI 智能体](../../../agent/index_ZH.html)中跟踪一次[工具调用](../../../agent/module_06_ZH.html)直到取得结果，再设计能识别貌似合理的错误回答的[评估](../../../agent/module_14_ZH.html)。

带轮子的智能体，要先估计自己在哪里，才能行动。在[机器人学](../../../robotics/index_ZH.html)中，一辆小车的右轮比左轮大 1%。先猜猜它行驶 20 米后会偏出多远，再[核对你的猜测](../../../robotics/module_02_ZH.html#drift)。之后，你还会用五百个猜测[重新找到它](../../../robotics/module_05_ZH.html#particles)。

## 4. 两块拼片什么时候会变成一块？ {#applications}

在一张暗色垫子的照片中，只有两个亮像素，且只在角上相接。作者念出“red red”，语音识别器给出的路径是 `R_R`，下划线代表空白符。图像程序会找到几个区域？解码器应写下几个词？

<details class="rw-path-check" markdown="1">
<summary>按顺序应用两套规则</summary>

连单像素区域也保留。若每步只能跨过共用的边，就有两个区域。若允许沿对角线移动，就只有一个。两个结果都不能证明垫子上实际有几块拼片。语音解码器先合并连续出现的相同符号，再删去空白符。空白符隔开了两个 R，最终得到两个词。如果先删空白符，就会漏掉一个词。

</details>

先学[计算机视觉](../../../computer-vision/index_ZH.html)，在[掩膜实验](../../../computer-vision/module_04_ZH.html#experiment)里切换邻域规则，再核对[物体计数](../../../computer-vision/module_07_ZH.html#handover)。在[语音识别](../../../speech-recognition/index_ZH.html)中，试着[改变空白符概率](../../../speech-recognition/module_05_ZH.html#mass)，然后测量[词错误率](../../../speech-recognition/module_07_ZH.html#edits)。

处理书面文本时，用[自然语言处理](../../../natural-language-processing/index_ZH.html)中的[分词](../../../natural-language-processing/module_02_ZH.html#boundaries)和[序列标注](../../../natural-language-processing/module_05_ZH.html#trace)追踪一个地名。若输入是一串历次选择，可试试[推荐系统](../../../recommender-systems/index_ZH.html)，想想在还没有人收藏时，怎样让读者看到[新速写卡](../../../recommender-systems/module_04_ZH.html#experiment)。

## 5. 语言模型学到了什么？ {#train}

测试集含 100 条图书简介，其中 12 条也出现在训练数据中。针对每条简介有一个问题，模型答对了这 12 题及其他 66 题。你会报告哪个分数？

<details class="rw-path-check" markdown="1">
<summary>区分数据重叠与泛化</summary>

报告整体答对 100 题中的 78 题，去除已知重叠后答对 88 题中的 66 题，即 75%。相差三个百分点只是对这些子集的描述，无法由此确定记住了多少答案。要检查改写文本，将同一本书的简介分到同一组，并在下次实验前重新划分数据集。

</details>

借助[基础模型与预训练](../../../llm/index_ZH.html)学习[数据污染](../../../llm/module_08_ZH.html)和[基础模型评估](../../../llm/module_13_ZH.html)。在[旋转位置编码实验](../../../llm/module_19_ZH.html#rope-window)中，比较第 34、35 对坐标的角度跨度。然后在[检查点实验](../../../llm/module_20_ZH.html#checkpoint-lab)中，试着只改变重启时间，解释为什么最优保存间隔保持不变。

学习[预训练实战](../../../pretrain/index_ZH.html)时，先[检验 PyTorch 移植](../../../pretrain/module_01_ZH.html#tensors)，再[恢复数据加载器](../../../pretrain/module_02_ZH.html#loader)。按[本地启动说明](../../../pretrain/module_07_ZH.html#mac-launch)运行实验，然后[中断一次训练](../../../pretrain/module_08_ZH.html#alive)。如果第 17 步出错，最近的检查点保存在第 10 步结束后，恢复时从第几步开始重算？核对恢复后的权重，再挑战 [1.24 亿参数模型项目](../../../pretrain/module_12_ZH.html)。

## 6. 加速核函数有什么用？ {#systems}

一个训练步耗时 100 毫秒。其中一个操作占 40 毫秒，其余工作与它串行执行。新核函数使该操作耗时减半。整个训练步预计能加速多少？

<details class="rw-path-check" markdown="1">
<summary>把没变快的部分加回来</summary>

新耗时为 60 加 20，共 80 毫秒。假定没有其他变化或新增开销，速度为原来的 1.25 倍。如果存在重叠，原操作可能有一部分时间被其他工作掩盖。应查看时间线，验证数值一致性，并重新测量完整训练步。

</details>

从 [AI 系统](../../../ai-systems/index_ZH.html)开始，重点看[性能测量](../../../ai-systems/module_06_ZH.html)。在[训练布局实验](../../../ai-systems/module_08_ZH.html#layouts)中，保持计算速率不变，看看哪些方案满足 40 GB 的显存预算。再到[用 Triton 编写 GPU kernel](../../../triton/index_ZH.html)学习[第一个核函数](../../../triton/module_01_ZH.html)、[在线 softmax 实验](../../../triton/module_02_ZH.html#online-lab)和[完整训练比较](../../../triton/module_12_ZH.html)。区分能在纸上推演的实验与必须在目标设备上验证的计时结论。

## 查找课程模块 {#lessons}

展开下列课程即可直接进入任一模块。各课首页介绍先修要求和配套实验。

<!-- course links -->

<details class="rw-path-check" markdown="1">
<summary>从机器学习到大语言模型</summary>

1. [机器学习基础](../../../ai/module_01_ZH.html)
2. [神经网络与反向传播](../../../ai/module_02_ZH.html)
3. [卷积神经网络](../../../ai/module_03_ZH.html)
4. [循环神经网络与序列](../../../ai/module_04_ZH.html)
5. [其他值得了解的网络](../../../ai/module_05_ZH.html)
6. [Transformer](../../../ai/module_06_ZH.html)
7. [大语言模型](../../../ai/module_07_ZH.html)
8. [大语言模型预训练](../../../ai/module_08_ZH.html)
9. [大语言模型后训练](../../../ai/module_09_ZH.html)
10. [推理与部署服务](../../../ai/module_10_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>表格数据的监督学习</summary>

1. [预测分钟数还是标记长任务？](../../../tabular-learning/module_01_ZH.html)
2. [哪项旧任务最像新任务？](../../../tabular-learning/module_02_ZH.html)
3. [寻找有效的第一次划分](../../../tabular-learning/module_03_ZH.html)
4. [树长到多大应该停止？](../../../tabular-learning/module_04_ZH.html)
5. [少一项任务会有多大影响？](../../../tabular-learning/module_05_ZH.html)
6. [明天的文件能改变今天的邻居吗？](../../../tabular-learning/module_06_ZH.html)
7. [项目实战——发布印刷耗时估计器](../../../tabular-learning/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>无监督学习</summary>

1. [怎样的骑行算相似？](../../../unsupervised-learning/module_01_ZH.html)
2. [七次行程的两个中心](../../../unsupervised-learning/module_02_ZH.html)
3. [分层组织复现清单](../../../unsupervised-learning/module_03_ZH.html)
4. [稠密的簇在哪里结束？](../../../unsupervised-learning/module_04_ZH.html)
5. [投影后保留了什么？](../../../unsupervised-learning/module_05_ZH.html)
6. [没有标签，怎样检验分组？](../../../unsupervised-learning/module_06_ZH.html)
7. [项目——挑选两次待复现的行程](../../../unsupervised-learning/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>机器学习模型评估</summary>

1. [图书馆为哪种错误付出了代价？](../../../model-evaluation/module_01_ZH.html)
2. [什么才算新请求？](../../../model-evaluation/module_02_ZH.html)
3. [谁排在队首？](../../../model-evaluation/module_03_ZH.html)
4. [柜台能接多少份转介？](../../../model-evaluation/module_04_ZH.html)
5. [0.75 的分数意味着四次中有三次吗？](../../../model-evaluation/module_05_ZH.html)
6. [多少错误从未到过柜台？](../../../model-evaluation/module_06_ZH.html)
7. [项目：图书馆该启用自动转介吗？](../../../model-evaluation/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>知识表示与推理</summary>

1. [两幅同名的《晨曦》](../../../knowledge-representation/module_01_ZH.html)
2. [哪些结论能从记录中推出？](../../../knowledge-representation/module_02_ZH.html)
3. [推导所有有依据的标签](../../../knowledge-representation/module_03_ZH.html)
4. [哪家画室把藏品与北区联系起来？](../../../knowledge-representation/module_04_ZH.html)
5. [何时可以把空白当作否定？](../../../knowledge-representation/module_05_ZH.html)
6. [核验证明，质疑解释](../../../knowledge-representation/module_06_ZH.html)
7. [项目——核查博物馆导览册](../../../knowledge-representation/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>约束满足</summary>

1. [哪些课可以同时上？](../../../constraint-solving/module_01_ZH.html)
2. [一个时段何时会失去最后一个支持？](../../../constraint-solving/module_02_ZH.html)
3. [试排失败后怎样撤销？](../../../constraint-solving/module_03_ZH.html)
4. [先让哪门课挑时间？](../../../constraint-solving/module_04_ZH.html)
5. [为什么两门课能占住两个时段？](../../../constraint-solving/module_05_ZH.html)
6. [迁就老师的时间偏好要付出多少代价？](../../../constraint-solving/module_06_ZH.html)
7. [综合项目：排出工作室开放日课表](../../../constraint-solving/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>概率推理</summary>

1. [一把撑开的伞能告诉我们什么？](../../../probabilistic-reasoning/module_01_ZH.html)
2. [两份报告何时可以相乘？](../../../probabilistic-reasoning/module_02_ZH.html)
3. [地面湿了，两个独立事件为何有了联系？](../../../probabilistic-reasoning/module_03_ZH.html)
4. [逐个消去隐藏变量](../../../probabilistic-reasoning/module_04_ZH.html)
5. [模拟清晨的情形，保留证据信息](../../../probabilistic-reasoning/module_05_ZH.html)
6. [根据连续的入口报告做滤波](../../../probabilistic-reasoning/module_06_ZH.html)
7. [项目：值得查喷淋记录吗？](../../../probabilistic-reasoning/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>信息检索</summary>

1. [检索应该返回什么？](../../../information-retrieval/module_01_ZH.html)
2. [建立保留位置的索引](../../../information-retrieval/module_02_ZH.html)
3. [为什么排第一的是屋顶？](../../../information-retrieval/module_03_ZH.html)
4. [用 BM25 控制重复词的影响](../../../information-retrieval/module_04_ZH.html)
5. [按语义检索并融合列表](../../../information-retrieval/module_05_ZH.html)
6. [衡量听众能找到什么](../../../information-retrieval/module_06_ZH.html)
7. [项目——档案库该换系统吗？](../../../information-retrieval/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>搜索与规划</summary>

1. [小车必须记住什么？](../../../ai-search/module_01_ZH.html)
2. [步数最少还是时间最短？](../../../ai-search/module_02_ZH.html)
3. [A* 搜索何时必须重访房间](../../../ai-search/module_03_ZH.html)
4. [通过放宽任务条件构造启发式函数](../../../ai-search/module_04_ZH.html)
5. [用前提条件与效果规划](../../../ai-search/module_05_ZH.html)
6. [为两种观测结果分别规划](../../../ai-search/module_06_ZH.html)
7. [项目实践：让皮影戏准时开演](../../../ai-search/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>强化学习</summary>

1. [多臂老虎机中的探索与利用](../../../rl/module_01_ZH.html)
2. [马尔可夫决策过程与价值函数](../../../rl/module_02_ZH.html)
3. [策略迭代与价值迭代](../../../rl/module_03_ZH.html)
4. [蒙特卡洛方法](../../../rl/module_04_ZH.html)
5. [时序差分学习](../../../rl/module_05_ZH.html)
6. [Q 学习与 SARSA](../../../rl/module_06_ZH.html)
7. [价值函数近似](../../../rl/module_07_ZH.html)
8. [深度 Q 网络](../../../rl/module_08_ZH.html)
9. [策略梯度与演员–评论家](../../../rl/module_09_ZH.html)
10. [信赖域与 PPO 实践](../../../rl/module_10_ZH.html)
11. [用模型做规划：从 Dyna 到树搜索](../../../rl/module_11_ZH.html)
12. [从控制到语言模型与智能体](../../../rl/module_12_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>构建 AI 智能体</summary>

1. [什么是 AI 智能体？](../../../agent/module_01_ZH.html)
2. [环境搭建与 API 配置](../../../agent/module_02_ZH.html)
3. [提示工程](../../../agent/module_03_ZH.html)
4. [第一次 API 调用](../../../agent/module_04_ZH.html)
5. [构建智能体循环](../../../agent/module_05_ZH.html)
6. [工具调用与函数调用](../../../agent/module_06_ZH.html)
7. [记忆与上下文管理](../../../agent/module_07_ZH.html)
8. [RAG — 检索增强生成](../../../agent/module_08_ZH.html)
9. [MCP — 构建你自己的服务器](../../../agent/module_09_ZH.html)
10. [LangChain 与 CrewAI](../../../agent/module_10_ZH.html)
11. [多智能体编排](../../../agent/module_11_ZH.html)
12. [A2A 协议](../../../agent/module_12_ZH.html)
13. [安全与护栏](../../../agent/module_13_ZH.html)
14. [测试与评估](../../../agent/module_14_ZH.html)
15. [部署与最佳实践](../../../agent/module_15_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>机器人学</summary>

1. [从这里看，花盆在哪里？](../../../robotics/module_01_ZH.html)
2. [百分之一变成五米](../../../robotics/module_02_ZH.html)
3. [两个答案，一张台子](../../../robotics/module_03_ZH.html)
4. [不能横着走，怎样回到线上](../../../robotics/module_04_ZH.html)
5. [这是两张台子中的哪一张？](../../../robotics/module_05_ZH.html)
6. [小车过得去吗？](../../../robotics/module_06_ZH.html)
7. [项目：浇三盆花，并说明凭什么相信它](../../../robotics/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>计算机视觉</summary>

1. [照片中的拼片在哪里？](../../../computer-vision/module_01_ZH.html)
2. [缩略图里消失了什么？](../../../computer-vision/module_02_ZH.html)
3. [哪些像素属于玻璃拼片？](../../../computer-vision/module_03_ZH.html)
4. [一张掩膜里有几块拼片？](../../../computer-vision/module_04_ZH.html)
5. [用滑动窗口寻找重复拼片](../../../computer-vision/module_05_ZH.html)
6. [两个框、两块拼片，为什么还有漏检？](../../../computer-vision/module_06_ZH.html)
7. [项目——工坊能相信清点结果吗？](../../../computer-vision/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>语音识别</summary>

1. [听一个词时能取到多少帧？](../../../speech-recognition/module_01_ZH.html)
2. [能量相同，声音有别](../../../speech-recognition/module_02_ZH.html)
3. [对齐语速不同的同一个词](../../../speech-recognition/module_03_ZH.html)
4. [哪条隐藏路径能解释这些帧？](../../../speech-recognition/module_04_ZH.html)
5. [什么时候红色要记两次？](../../../speech-recognition/module_05_ZH.html)
6. [在转写未知时解码](../../../speech-recognition/module_06_ZH.html)
7. [项目——保住重复的瓷片](../../../speech-recognition/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>自然语言处理</summary>

1. [植物园服务台该标出哪几个字？](../../../natural-language-processing/module_01_ZH.html)
2. [怎样分词才能标出地名？](../../../natural-language-processing/module_02_ZH.html)
3. [游客想看地图还是开放时间？](../../../natural-language-processing/module_03_ZH.html)
4. [把地名写成标签序列](../../../natural-language-processing/module_04_ZH.html)
5. [寻找最优的合法地名标签序列](../../../natural-language-processing/module_05_ZH.html)
6. [平均分掩盖了哪些错误？](../../../natural-language-processing/module_06_ZH.html)
7. [项目：服务台要不要遮住地名？](../../../natural-language-processing/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>推荐系统</summary>

1. [给每位成员推荐哪两张速写卡？](../../../recommender-systems/module_01_ZH.html)
2. [拱门和屋檐有什么共同点？](../../../recommender-systems/module_02_ZH.html)
3. [两个数能描述一本速写本吗？](../../../recommender-systems/module_03_ZH.html)
4. [新成员与零收藏的新卡片](../../../recommender-systems/module_04_ZH.html)
5. [周五当时能知道这件事吗？](../../../recommender-systems/module_05_ZH.html)
6. [谁有机会看见温室卡？](../../../recommender-systems/module_06_ZH.html)
7. [综合项目：为周五首页选择推荐方案](../../../recommender-systems/module_07_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>基础模型与预训练</summary>

1. [预测下一个词元](../../../llm/module_01_ZH.html)
2. [一次预训练，多次适配](../../../llm/module_02_ZH.html)
3. [词元](../../../llm/module_03_ZH.html)
4. [作为语言模型的 Transformer](../../../llm/module_04_ZH.html)
5. [训练一个微型语言模型](../../../llm/module_05_ZH.html)
6. [预训练目标](../../../llm/module_06_ZH.html)
7. [预训练数据从哪里来](../../../llm/module_07_ZH.html)
8. [重复与数据污染](../../../llm/module_08_ZH.html)
9. [数据混合、重复与文档记录](../../../llm/module_09_ZH.html)
10. [缩放定律](../../../llm/module_10_ZH.html)
11. [大规模训练中的优化](../../../llm/module_11_ZH.html)
12. [稳定性、精度与一次训练的成本](../../../llm/module_12_ZH.html)
13. [评估基座模型](../../../llm/module_13_ZH.html)
14. [适配基础模型](../../../llm/module_14_ZH.html)
15. [超越文本，也超越 Transformer](../../../llm/module_15_ZH.html)
16. [基础模型的内部与发布](../../../llm/module_16_ZH.html)
17. [现代解码器](../../../llm/module_17_ZH.html)
18. [预训练学到了什么](../../../llm/module_18_ZH.html)
19. [序列与长上下文](../../../llm/module_19_ZH.html)
20. [一次预训练的全过程](../../../llm/module_20_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>预训练实战</summary>

1. [从 NumPy 到 PyTorch](../../../pretrain/module_01_ZH.html)
2. [单台机器上的数据](../../../pretrain/module_02_ZH.html)
3. [让单个设备跑得快](../../../pretrain/module_03_ZH.html)
4. [训练现代解码器](../../../pretrain/module_04_ZH.html)
5. [数据并行](../../../pretrain/module_05_ZH.html)
6. [分片：ZeRO 与 FSDP](../../../pretrain/module_06_ZH.html)
7. [张量、流水线与上下文并行](../../../pretrain/module_07_ZH.html)
8. [集群与作业](../../../pretrain/module_08_ZH.html)
9. [规划一次运行](../../../pretrain/module_09_ZH.html)
10. [运行并调控训练](../../../pretrain/module_10_ZH.html)
11. [评估与发布](../../../pretrain/module_11_ZH.html)
12. [综合项目：一个 124M 模型，从预算到模型卡](../../../pretrain/module_12_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>AI 系统</summary>

1. [Python 中的线程、进程与 asyncio](../../../ai-systems/module_01_ZH.html)
2. [原子操作、内存顺序与无锁更新](../../../ai-systems/module_02_ZH.html)
3. [队列、流水线与背压](../../../ai-systems/module_03_ZH.html)
4. [GPU 如何运行一个内核](../../../ai-systems/module_04_ZH.html)
5. [通过分块和融合实现快速内核](../../../ai-systems/module_05_ZH.html)
6. [诚实地测量性能](../../../ai-systems/module_06_ZH.html)
7. [通信的代价](../../../ai-systems/module_07_ZH.html)
8. [剖析一个训练步](../../../ai-systems/module_08_ZH.html)

</details>

<details class="rw-path-check" markdown="1">
<summary>用 Triton 编写 GPU kernel</summary>

1. [第一个 kernel](../../../triton/module_01_ZH.html)
2. [归约：softmax 与归一化](../../../triton/module_02_ZH.html)
3. [编译器把它变成了什么](../../../triton/module_03_ZH.html)
4. [矩阵乘法](../../../triton/module_04_ZH.html)
5. [反向传播与自动求导](../../../triton/module_05_ZH.html)
6. [融合交叉熵](../../../triton/module_06_ZH.html)
7. [FlashAttention：前向传播](../../../triton/module_07_ZH.html)
8. [FlashAttention：反向传播与变体](../../../triton/module_08_ZH.html)
9. [在 GPU 上测量 kernel](../../../triton/module_09_ZH.html)
10. [PyTorch 中的 kernel](../../../triton/module_10_ZH.html)
11. [低精度与新硬件](../../../triton/module_11_ZH.html)
12. [综合项目：一个更快的 124M 模型](../../../triton/module_12_ZH.html)

</details>
