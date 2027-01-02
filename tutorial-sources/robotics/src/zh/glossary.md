---
title: 术语表
lead: 跟着小车，从它在地图上的位置，一直走到“可以放心让它独自工作”这个结论。链接指向每组词首次出现的地方。
---

## 位置 {#places}

在[两个坐标系](module_01_ZH.html#frames)中看小车和花盆。

| English | 中文 | 含义 |
| --- | --- | --- |
| Frame | 坐标系 | 一个原点和两条互相垂直的轴，用来表示位置 |
| Heading | 朝向 | 从正东到“正前方”的角度，逆时针为正 |
| Pose | 位姿 | 位置加上朝向 |
| Chain of frames | 坐标系链 | 依次作用的位姿，每一个都在前一个坐标系中给出 |
| Inverse pose | 逆位姿 | 从另一侧看同一种关系，即从内层坐标系看到的外层坐标系 |
| Tag | 标签 | 贴在已知位置的印刷图案，相机看到它就能推算自己在哪里 |

## 车轮 {#wheels}

把[两段距离变成一段圆弧](module_02_ZH.html#arc)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Wheel encoder | 车轮编码器 | 计量车轮转了多少的传感器 |
| Tick | 脉冲 | 车轮编码器的一次计数，即它能察觉的最小转动 |
| Differential drive | 差速驱动 | 同一轴线上的两个车轮各有自己的电机，靠速度差来转向 |
| Axle | 轮距 | 在本课程中，指两个车轮之间的距离 |
| Odometry | 里程计 | 把车轮的运动累加起来，推算位姿 |
| Drift | 漂移 | 没有外界信息来纠正，因而不断增大的误差 |
| Slip | 打滑 | 车轮走过的距离比它的转动所对应的短 |
| Calibration | 标定 | 测出有规律的误差，让程序能够修正 |

## 手臂 {#arm}

用[两种姿势](module_03_ZH.html#inverse)够到一盆花。

| English | 中文 | 含义 |
| --- | --- | --- |
| Joint | 关节 | 手臂的两部分能够相对转动的地方 |
| Link | 连杆 | 两个关节之间的刚性部分 |
| Hand | 手 | 手臂的末端，喷嘴就装在那里 |
| Forward kinematics | 正运动学 | 由关节角求手的位置 |
| Inverse kinematics | 逆运动学 | 由手的位置求关节角 |
| Singular position | 奇异位形 | 手在某个方向上无法移动的姿势，关节转得再快也没用 |

## 转向 {#steering}

盯住[路线前方的一点](module_04_ZH.html#pursuit)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Nonholonomic constraint | 非完整约束 | 限制了能做的运动，却仍然能到达所有位姿的约束 |
| Pure pursuit | 纯追踪 | 沿通向路线前方一点的圆弧行驶 |
| Look-ahead distance | 前视距离 | 这一点在路线上比小车靠前多远 |
| Curvature | 曲率 | 每行驶一米转过的弧度，等于半径的倒数 |
| Delay | 延迟 | 从拍下画面到它影响车轮所用的时间 |

## 信念 {#belief}

[同时记住几个可能的位置](module_05_ZH.html#belief)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Belief | 信念 | 小车可能处于的每个位置各有一个概率 |
| Prediction | 预测 | 让信念随小车一起移动，信念会变得分散 |
| Correction | 校正 | 用测量结果给信念加权，信念会变得集中 |
| Bayes filter | 贝叶斯滤波器 | 每一步都重复预测与校正 |
| Particle | 粒子 | 对完整位姿的一个猜测 |
| Particle filter | 粒子滤波器 | 用许多猜测来存放信念的贝叶斯滤波器 |
| Weight | 权重 | 表示一个猜测与测量结果吻合得多好；权重越大，越常被再次抽中 |
| Kidnapped robot problem | 机器人绑架问题 | 机器人被人搬走却没有察觉，仍然相信原来的位置 |

## 地图 {#maps}

把小车缩成[一个点](module_06_ZH.html#grow)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Configuration | 位形 | 说明机器人处于什么状态的全部数值 |
| Configuration space | 位形空间 | 所有位形的集合 |
| Cell | 格子 | 划分地面的网格中的一个方格 |
| A* | A* | 寻找最短路径的搜索，会加上对剩余路程的估计 |
| Resolution | 分辨率 | 格子的大小，它决定网格能看见什么 |
| Replanning | 重新规划 | 地图改变后，从当前位置再规划一次 |

## 证据 {#evidence}

数一数[一个承诺背后有多少个夜晚](module_07_ZH.html#runs)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Reaction time | 反应时间 | 从东西进入视野到刹车起作用的时间 |
| Stopping distance | 停车距离 | 反应时间内和刹车过程中一共走过的路程 |
| Watchdog | 看门狗 | 该出现的东西迟迟不来时，让小车停下的那部分程序 |
| Random error | 随机误差 | 每次测量都不一样的误差 |
| Systematic error | 系统误差 | 每次测量都一样的误差 |
| Rule of three | 三法则 | 连续 $n$ 次没有失败之后，不超过约 $3/n$ 的失败率都还说得通 |
