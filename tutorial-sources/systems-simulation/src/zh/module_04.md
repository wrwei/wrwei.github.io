---
title: 用两种方法验证排队程序
part: 2
minutes: 55
needs: 模块 3 与区间求和
lead: 事件日历即使偷偷放进第四名学生，输出看起来也可能合理。设计几种能区分实现错误的检查。
goals:
  - 区分验证与确认
  - 为受限情形构造第二种算法
  - 设计能暴露同时事件错误的测试
---

## 先验证规则，再使用结果 {#verify}

**验证**检查实现是否遵循规定的模型。**确认**检查模型是否适合真实柜台的预期用途。用手算核对程序回答前一个问题，观察工作人员实际如何处理同时到达与离开则回答后一个问题。

单人按到达顺序检查时，任务一获接纳就能算出将来结束的时刻，因为后到者不能插队。到达时刻须为非负数，按升序列出，同时到达者按学号排序。统计此前任务中结束时间严格晚于本次到达的个数，就能恢复在场人数。这种做法无须事件堆或显式队列。若紧急任务可插队，就要修改算法。

## 对照过程与总量 {#oracle}

::: compute 分别检查容量与时序
```python
def reference(arrivals, places):
    assert places >= 1 and all(t >= 0 for t in arrivals)
    assert arrivals == sorted(arrivals)
    admitted, refused = [], []
    for j,a in enumerate(arrivals, 1):
        occupied = sum(f > a for _,_,f in admitted)
        if occupied >= places:
            refused.append(j)
            continue
        start = max(a, admitted[-1][2] if admitted else 0)
        admitted.append((j,a,start+3))
    return admitted, refused

assert reference([], 1) == ([], [])
assert reference([0, 3], 1) == ([(1,0,3),(2,3,6)], [])
assert reference([0, 0], 1)[1] == [2]
jobs, refused = reference([0,1,2,5,5,9], 3)
assert refused == [5]
assert [f for _,_,f in jobs] == [3,6,9,12,15]
stop = max((f for _,_,f in jobs), default=0)
levels = [sum(a <= t < f for _,a,f in jobs) for t in range(stop)]
assert max(levels) <= 3
assert sum(levels) == sum(f-a for _,a,f in jobs)
print(jobs, refused)
print(levels, sum(levels))
```
```output
[(1, 0, 3), (2, 1, 6), (3, 2, 9), (4, 5, 12), (6, 9, 15)] [5]
[1, 2, 3, 2, 2, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1] 28
```
每一项是整整一分钟内的在场人数。这里所有边界都是整数，因此可这样计算。对照[事件日历记录](module_03_ZH.html#calendar)中的结束时刻与拒收编号。人数逐分钟求和与个人逗留时间求和均为 28 人分钟。
:::

## 主动制造一次测试失败 {#fault}

在副本中把 `f > a` 改成 `f >= a`。容量为一、两人于 0 和 3 到达的测试一定失败。六人案例仍可能通过，因为第 9 分钟前房间还有余位。恢复原规则，再让两人同时在另一人离开时到达。运行前先记录预期编号。

## 练习 {#exercises}

:::: exercise 计算空位 {#ex-4-1} ★
第 6 分钟的事件处理后有几人在场？
::: solution nocheck
3、4 号还在场。5 号没有进入，所以空一位。
:::
::::

:::: exercise 比较两种平均值 {#ex-4-2} ★★
求完整 15 分钟内的平均在场人数与每名获接待者的平均逗留时间。
::: solution
28 人分钟除以 15 分钟约得 1.87 人。除以五名获接待者则得每人 5.6 分钟。
```check
rounds(Rational(28,15),'1.87')
same(Rational(28,5),Rational(56,10))
```
:::
::::

:::: exercise 看不见的编号互换 {#ex-4-3} ★★★
容量为一，到达时刻为 0、3、3。若程序颠倒了同时到达者的次序，哪些检查仍通过？如何抓住错误？
::: solution nocheck
人数、峰值、结束时刻与累计人分钟都相同。正确过程接待 1、2 号，拒收 3 号。应比较有序编号或拒收名单，错误版本会拒收 2 号。
:::
::::

## 自测 {#quiz}

```quiz
? 哪一项属于验证测试？
- [x] 用手工记录核对离开事件。
- [ ] 访谈工作人员了解实际优先规则。
- [ ] 测量下学期需求。
> 手工记录按规定规则计算。

? 为何比较之前的结束时刻时要用严格不等式？
- [ ] 避免浮点运算
- [x] 同时刻离开者已释放位置。
- [ ] 保持满员
> 它体现了事件优先规则。

? 哪项改变会使入场时预定全部结束时刻的做法失效？
- [ ] 房间扩大
- [ ] 延长开放时段
- [x] 后来的任务可越过正在等候的任务。
> 等候者将来的开始时间可能改变。
```
