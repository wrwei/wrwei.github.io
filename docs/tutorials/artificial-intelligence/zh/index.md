---
icon: material/brain
template: formal-methods-zh.html
---

# 人工智能

[English](../index.md){ hreflang=en } · [教程目录](../../zh/index.md) · [人工智能学习路线](../study-path/zh/index.md)

第一次训练模型，可以从机器学习基础开始。想判断预测是否可信、从证据推理、检索资料、做决策、训练语言模型或加速计算，可以先试做学习路线中的问题。需要补充数学基础时，可参考[AI 与大语言模型的数学基础](../../ai-maths/index_ZH.html)。

## 机器学习基础

### 从机器学习到大语言模型

**10 个模块** · [English](../../ai/index.html) · [中文](../../ai/index_ZH.html)

从线性预测器到神经网络和 Transformer，学习训练和评估模型。通过推导、CPU 实验、交互演示、论文导读与习题详解，探索预训练、后训练和推理服务。每个模块建议预留 10 至 15 小时。[配置 Python 环境](../../ai/index_ZH.html#setup)后，下载[全部 55 个实验脚本](../../ai/ai-labs.zip)，从[线性回归实验](../../ai/module_01_ZH.html#lab1)开始。

### 表格数据的监督学习

**7 个模块** · [English](../../tabular-learning/index.html) · [中文](../../tabular-learning/index_ZH.html)

预测印制原型卡片所需的时间。从基线出发，比较近邻方法与决策树，检验组合多个预测器能否带来改进。

### 无监督学习

**7 个模块** · [English](../../unsupervised-learning/index.html) · [中文](../../unsupervised-learning/index_ZH.html)

没有现成标签，怎样比较货运自行车的行程？探索单位、距离和数据表示方式怎样改变聚类结果以及可以得出的结论。

### 机器学习模型评估

**7 个模块** · [English](../../model-evaluation/index.html) · [中文](../../model-evaluation/index_ZH.html)

决定哪些图书请求需要转给工作人员。检查信息泄漏，给请求排序，评估预测概率，抽查漏报，并为两家分馆的决策提供依据。

## 知识、推理与检索

### 知识表示与推理

**7 个模块** · [English](../../knowledge-representation/index.html) · [中文](../../knowledge-representation/index_ZH.html)

两幅版画同名，博物馆能将哪一幅收入插图导览册？解释每一步推理，追踪撤回一条署名记录后结论如何改变。

### 约束满足

**7 个模块** · [English](../../constraint-solving/index.html) · [中文](../../constraint-solving/index_ZH.html)

为手工书工作室的课程排课。追踪约束传播，撤销失败的选择，找出所有惩罚最低的课表。

### 概率推理

**7 个模块** · [English](../../probabilistic-reasoning/index.html) · [中文](../../probabilistic-reasoning/index_ZH.html)

庭院地面湿了，是下雨了还是开过喷淋？建立贝叶斯网络，依据新证据更新概率，判断值得花多少钱查看园丁的记录。

### 信息检索

**7 个模块** · [English](../../information-retrieval/index.html) · [中文](../../information-retrieval/index_ZH.html)

寻找雨中猫头鹰叫声的录音。建立位置索引，比较 BM25 和向量检索，检验融合排名能否帮助听众。

## 决策与智能体

### 搜索与规划

**7 个模块** · [English](../../ai-search/index.html) · [中文](../../ai-search/index_ZH.html)

帮巡演的皮影戏班把放映机送上舞台。比较路线，推导代价下界，在不知道幻灯片位置的情况下制定仍可执行的计划。

### 强化学习

**12 个模块** · [English](../../rl/index.html) · [中文](../../rl/index_ZH.html)

智能体还在探索时，最短路线仍然最优吗？在[悬崖漫步中比较 SARSA 和 Q 学习](../../rl/module_06_ZH.html#cliff)，试试 [PPO 裁剪](../../rl/module_10_ZH.html#trust)，再检验从示范中学到的策略。[十二个 Python 实验](../../rl/rl-code.zip)都能用 NumPy 在本地运行。

### 构建 AI 智能体

**15 个模块** · [English](../../agent/index.html) · [中文](../../agent/index_ZH.html)

构建能调用工具、检索信息、跟踪先前工作的智能体。学习如何通过 MCP 连接服务、协调多个智能体、评估行为并部署应用。

### 机器人学

**7 个模块** · [English](../../robotics/index.html) · [中文](../../robotics/index_ZH.html)

让一辆小车夜里在温室中给花盆浇水。根据车轮推算位置，控制手臂，在小车被人搬走之后重新找到它。要有多少个顺利的夜晚，才能证明可以放心让它独自工作？

## 人工智能应用

### 计算机视觉

**7 个模块** · [English](../../computer-vision/index.html) · [中文](../../computer-vision/index_ZH.html)

三张托盘照片中共有六块拼片。检测出六个框，为什么还会漏掉两块？从坐标和掩膜入手，追踪连通分量与匹配规则。

### 语音识别

**7 个模块** · [English](../../speech-recognition/index.html) · [中文](../../speech-recognition/index_ZH.html)

记录拼贴画作者口述的颜色。追踪重复词在声学特征、时间对齐与解码中的表现，再决定哪一行需要复核。

### 自然语言处理

**7 个模块** · [English](../../natural-language-processing/index.html) · [中文](../../natural-language-processing/index_ZH.html)

帮助植物园回答中英文问题。跟踪文本规范化前后的地名位置，训练意图分类器，解码出合法的标签序列。

### 推荐系统

**7 个模块** · [English](../../recommender-systems/index.html) · [中文](../../recommender-systems/index_ZH.html)

为速写社挑选两张创作提示卡。比较近邻方法与学习得到的向量，给新卡展示机会，再检查过去的曝光如何影响日志中的记录。

## 语言模型与训练

### 基础模型与预训练

**20 个模块** · [English](../../llm/index.html) · [中文](../../llm/index_ZH.html)

训练两个小型解码器，检验它们是否学会了主谓一致。再[扩展上下文](../../llm/module_19_ZH.html#rope-window)，[选择检查点保存间隔](../../llm/module_20_ZH.html#checkpoint-lab)。下载 [20 个 NumPy 实验](../../llm/llm-code.zip)，用相同的语法复现实验。

### 预训练实战

**12 个模块** · [English](../../pretrain/index.html) · [中文](../../pretrain/index_ZH.html)

[下载 CPU 实验](../../pretrain/pretrain-code.zip)，按 [Linux 或 macOS 运行说明](../../pretrain/module_07_ZH.html#mac-launch)启动。用 PyTorch 训练解码器，中断后从检查点恢复，再规划用八块 GPU 训练 1.24 亿参数模型的作业。

## 系统与性能

### AI 系统

**8 个模块** · [English](../../ai-systems/index.html) · [中文](../../ai-systems/index_ZH.html)

查明一次更新为何丢失，逐步模拟集合通信，再[为 32 块 GPU 选择训练布局](../../ai-systems/module_08_ZH.html#layouts)。改变显存预算，观察布局选择如何变化。[八个 Python 实验](../../ai-systems/ai-systems-code.zip)都可用 NumPy 在 CPU 上运行。

### 用 Triton 编写 GPU kernel

**12 个模块** · [English](../../triton/index.html) · [中文](../../triton/index_ZH.html)

先把[一行 softmax 输入分成两块](../../triton/module_02_ZH.html#online-lab)，再逐步跟踪 FlashAttention。通过 [CPU 实验](../../triton/index_ZH.html#setup)将核函数的计算结果与 PyTorch 对照，查看 GPU 指令。综合项目将评估把核函数集成到训练步中的开销。
