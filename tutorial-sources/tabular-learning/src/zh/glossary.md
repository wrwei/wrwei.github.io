---
title: 表格学习术语表
lead: 结合印刷日志上的操作理解每个术语。
---

## 数据行与规则 {#rows}

| English | 中文 | 含义 |
| --- | --- | --- |
| Feature | 特征 | 作出预测时可以获得的输入 |
| Target | 目标变量 | 要为任务预测的结果 |
| Regression | 回归 | 预测耗时等数值量 |
| Classification | 分类 | 预测长短等类别 |
| Baseline | 基准 | 用于比较候选方案的参考规则 |
| Loss | 损失 | 对预测与结果差异施加的惩罚 |
| Neighbour | 近邻 | 在选定距离下靠近查询的已存样本 |
| Imputation | 缺失值填补 | 为缺失字段提供替代值 |

## 拟合与检查 {#fit}

| English | 中文 | 含义 |
| --- | --- | --- |
| Decision stump | 决策树桩 | 只有一次划分的树 |
| Leaf | 叶节点 | 给出预测的终端节点 |
| Split gain | 划分收益 | 分出子节点后所选代价的减少量 |
| Overfitting | 过拟合 | 学到样本细节而损害对新样本的预测 |
| Bootstrap sample | 自助样本 | 从原表有放回抽取的记录 |
| Bagging | 装袋法 | 合并在不同自助样本上拟合的预测器 |
| Out-of-bag prediction | 袋外预测 | 由未抽中指定训练行的模型给出的估计 |
| Pipeline | 流水线 | 一起拟合的有序变换和预测规则 |
| Leakage | 信息泄漏 | 使用预定预测流程不允许获取的信息 |
| Validation set | 验证集 | 用来选择流程的独立样本集 |
| Test set | 测试集 | 为检验已锁定选择而保留的样本集 |
