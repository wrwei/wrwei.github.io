---
title: Computer vision glossary
lead: Use the terms to specify which data an image algorithm reads, what it returns and how the workshop judges its output.
---

## Image measurements {#image}

| English | 中文 | Meaning in this course |
| --- | --- | --- |
| Pixel | 像素 | A cell on a sampled image grid. |
| Intensity | 灰度值 | A number measuring brightness in our grayscale images. |
| Crop | 裁剪 | Selecting a rectangular subimage with its own coordinate origin. |
| Half-open interval | 半开区间 | Includes the lower bound and excludes the upper bound here. |
| Downsampling | 下采样 | Representing a given extent by fewer samples. |
| Aliasing | 混叠 | Different patterns becoming indistinguishable after sampling. |
| Forward difference | 前向差分 | The next sample minus the current sample along a chosen axis. |
| Median filter | 中值滤波 | Replacing a sample with the median in a local window. |
| Padding | 填充 | A rule for supplying values outside the recorded image. |

## Regions and objects {#tasks}

| English | 中文 | Meaning in this course |
| --- | --- | --- |
| Image classification | 图像分类 | Predicting a category for the image as a whole. |
| Semantic segmentation | 语义分割 | Assigning a category to every pixel. |
| Instance segmentation | 实例分割 | Returning separate masks for individual objects, including objects of the same class. |
| Object detection | 物体检测 | Locating individual objects and identifying their class. |
| Binary mask | 二值掩膜 | An image marking each position as selected or unselected. |
| Connectivity | 连通性 | Whether a path of permitted steps links selected pixels. |
| Connected component | 连通分量 | A maximal set of connected foreground cells. |
| Bounding box | 外接框 | Here, an axis-aligned rectangle enclosing a region. |
| Template | 模板 | A reference patch to compare against windows in an image. |
| Response map | 响应图 | The array of matching costs or scores over window locations. |
| Non-maximum suppression | 非极大值抑制 | Removing lower-ranked proposals that overlap a retained one too much. |

## Judging the output {#evaluation}

| English | 中文 | Meaning in this course |
| --- | --- | --- |
| Reference annotation | 参考标注 | An independently supplied target mask or box. |
| Intersection over union | 交并比 | Common area divided by union area when the latter is positive. |
| One-to-one matching | 一对一匹配 | Each prediction and each reference can participate in at most one accepted pair. |
| Precision | 精确率 | Fraction of predicted positives that are correct when predictions include positives. |
| Recall | 召回率 | Fraction of reference positives found when reference positives exist. |
| Development set | 开发集 | Examples used to compare designs and choose settings. |
| Test set | 测试集 | Examples reserved to evaluate the frozen procedure. |
