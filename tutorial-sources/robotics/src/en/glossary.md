---
title: Glossary
lead: Follow the cart from its place on the map to the claim that it can be left alone. The links lead to the place where each group of words is first used.
---

## Places {#places}

See the cart and the pot in [two frames](module_01_EN.html#frames).

| English | 中文 | Meaning |
| --- | --- | --- |
| Frame | 坐标系 | An origin with two axes at right angles, in which positions are given |
| Heading | 朝向 | The angle from east to “ahead”, counted anticlockwise |
| Pose | 位姿 | A position together with a heading |
| Chain of frames | 坐标系链 | Poses applied one after another, each given in the frame before it |
| Inverse pose | 逆位姿 | The same relation from the other side, the outer frame as seen from the inner one |
| Tag | 标签 | A printed pattern in a known place, from which the camera can work out where it is |

## Wheels {#wheels}

Turn [two distances into an arc](module_02_EN.html#arc).

| English | 中文 | Meaning |
| --- | --- | --- |
| Wheel encoder | 车轮编码器 | A sensor that counts how far a wheel has turned |
| Tick | 脉冲 | One count of a wheel encoder, the smallest turn it notices |
| Differential drive | 差速驱动 | Two wheels on a common axis, each with its own motor, that steer by their difference in speed |
| Axle | 轮距 | In this course, the distance between the two wheels |
| Odometry | 里程计 | Keeping track of a pose by adding up wheel movements |
| Drift | 漂移 | An error that keeps growing because nothing outside corrects it |
| Slip | 打滑 | A wheel covers less ground than its turning suggests |
| Calibration | 标定 | Measuring regular errors so that the program can correct them |

## Arm {#arm}

Reach a pot in [two ways](module_03_EN.html#inverse).

| English | 中文 | Meaning |
| --- | --- | --- |
| Joint | 关节 | A place where two parts of the arm turn against each other |
| Link | 连杆 | The rigid part between two joints |
| Hand | 手 | The end of the arm, where the nozzle sits |
| Forward kinematics | 正运动学 | From the joint angles to the position of the hand |
| Inverse kinematics | 逆运动学 | From the position of the hand to the joint angles |
| Singular position | 奇异位形 | A position in which the hand cannot move in some direction at any joint speed |

## Steering {#steering}

Look at a point [ahead on the path](module_04_EN.html#pursuit).

| English | 中文 | Meaning |
| --- | --- | --- |
| Nonholonomic constraint | 非完整约束 | A limit on the possible movements that still leaves every pose within reach |
| Pure pursuit | 纯追踪 | Steering along the arc that leads to a point ahead on the path |
| Look-ahead distance | 前视距离 | How far ahead on the path that point lies |
| Curvature | 曲率 | The turn in radians per metre driven, one over the radius |
| Delay | 延迟 | The time from a picture to its effect on the wheels |

## Belief {#belief}

Keep [several places in mind](module_05_EN.html#belief).

| English | 中文 | Meaning |
| --- | --- | --- |
| Belief | 信念 | A probability for every place where the cart could be |
| Prediction | 预测 | Moving the belief along with the cart, which spreads it out |
| Correction | 校正 | Weighing the belief with a measurement, which sharpens it |
| Bayes filter | 贝叶斯滤波器 | Prediction and correction, repeated at every step |
| Particle | 粒子 | One guess at the complete pose |
| Particle filter | 粒子滤波器 | A Bayes filter that stores its belief as many guesses |
| Weight | 权重 | How well a guess explains a measurement, and so how often it is drawn again |
| Kidnapped robot problem | 机器人绑架问题 | The robot is moved without noticing and trusts its old place |

## Maps {#maps}

Shrink the cart to a [point](module_06_EN.html#grow).

| English | 中文 | Meaning |
| --- | --- | --- |
| Configuration | 位形 | All the numbers that say how a robot stands |
| Configuration space | 位形空间 | The set of all configurations |
| Cell | 格子 | One square of a grid that divides the floor |
| A* | A* | A search for the shortest path that adds an estimate of the way still to go |
| Resolution | 分辨率 | The size of the cells, which decides what the grid can see |
| Replanning | 重新规划 | Planning again from the present place after the map has changed |

## Evidence {#evidence}

Count the nights behind [a promise](module_07_EN.html#runs).

| English | 中文 | Meaning |
| --- | --- | --- |
| Reaction time | 反应时间 | The time from the moment something comes into view until the brakes act |
| Stopping distance | 停车距离 | The way covered during the reaction time and while braking |
| Watchdog | 看门狗 | A part of the program that stops the cart when something expected stays away |
| Random error | 随机误差 | An error that changes from one measurement to the next |
| Systematic error | 系统误差 | An error that is the same in every measurement |
| Rule of three | 三法则 | After $n$ clean runs, failure rates up to about $3/n$ still fit |
