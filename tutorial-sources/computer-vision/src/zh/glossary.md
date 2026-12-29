---
title: 计算机视觉术语表
lead: 用这些术语说明图像算法读入什么数据、返回什么结果，以及工坊如何评价输出。
---

## 图像测量 {#image}

| English | 中文 | 本课中的含义 |
| --- | --- | --- |
| Pixel | 像素 | 采样图像网格中的一个单元。 |
| Intensity | 灰度值 | 在本课灰度图中表示亮度的数。 |
| Crop | 裁剪 | 选出具有独立坐标原点的矩形子图。 |
| Half-open interval | 半开区间 | 本课采用包含下界、不包含上界的区间。 |
| Downsampling | 下采样 | 用更少的采样点表示同一范围。 |
| Aliasing | 混叠 | 不同图案经采样后无法区分的现象。 |
| Forward difference | 前向差分 | 沿选定方向用下一采样值减去当前采样值。 |
| Median filter | 中值滤波 | 用局部窗口中的中值替换当前采样值。 |
| Padding | 填充 | 为原图边界之外的位置提供数值的规则。 |

## 区域与物体 {#tasks}

| English | 中文 | 本课中的含义 |
| --- | --- | --- |
| Image classification | 图像分类 | 预测整张图像所属的类别。 |
| Semantic segmentation | 语义分割 | 给每个像素分配类别。 |
| Instance segmentation | 实例分割 | 为各个物体分别给出掩膜，包括属于同一类别的不同物体。 |
| Object detection | 物体检测 | 确定各个物体的位置和类别。 |
| Binary mask | 二值掩膜 | 把各位置标为选中或未选中的图像。 |
| Connectivity | 连通性 | 能否沿允许的方向，通过选中像素组成的路径相连。 |
| Connected component | 连通分量 | 彼此连通的前景像素组成的极大集合。 |
| Bounding box | 外接框 | 本课指包围某个区域、各边与坐标轴平行的矩形。 |
| Template | 模板 | 用于和图像窗口进行比较的参考图像块。 |
| Response map | 响应图 | 各窗口位置的匹配代价或分数所组成的数组。 |
| Non-maximum suppression | 非极大值抑制 | 去掉与已保留框重叠过多的低排名候选框。 |

## 评价输出 {#evaluation}

| English | 中文 | 本课中的含义 |
| --- | --- | --- |
| Reference annotation | 参考标注 | 独立提供的目标掩膜或目标框。 |
| Intersection over union | 交并比 | 交集面积除以并集面积，要求并集面积大于零。 |
| One-to-one matching | 一对一匹配 | 每个预测和每个参考目标至多参加一次成功配对。 |
| Precision | 精确率 | 存在预测正例时，其中正确预测所占的比例。 |
| Recall | 召回率 | 存在参考正例时，其中被找出的比例。 |
| Development set | 开发集 | 用于比较设计方案、选择参数设置的样例。 |
| Test set | 测试集 | 留给已固定流程进行评估的样例。 |
