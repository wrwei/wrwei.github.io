---
title: 醒来后再检查
part: 2
minutes: 55
needs: 模块 2 的临界区与互斥锁
lead: 队列装入两份任务就满了。怎样让生产者等待而不妨碍消费者腾出空间？最后一份任务送出后又该如何处理？
goals:
  - 写出允许放入或取出任务的条件
  - 解释等待时为什么必须释放互斥锁
  - 设计一个关闭后仍允许消费者取完剩余任务的有界队列
---

## 线程在等待什么？ {#capacity}

生产者放入带编号的视频帧，消费者取出最早的帧。容量为 $C>0$，占用量为 $n$，应保持 $0\le n\le C$。消费者跟不上时，让生产者等待可以限制内存增长，这叫**背压**。互斥锁保护缓冲区，但若生产者持锁忙等，就会阻止自己所需的取出操作。

**条件变量**让线程在锁内检查条件，随后以原子方式进入等待并释放这把锁。返回时它已重新取得锁。在同一把锁内改变状态并通知，就不会在检查后、加入等待集合前漏掉一次通知。队列记录实际状态。没有线程等待时发出的通知会丢失，所以进入等待前必须检查状态。

## 两个等待者和一份任务 {#wake}

消费者 A、B 正在等待。生产者放入一份任务并唤醒二者。B 抢先拿到锁并取走任务。A 重新拿到锁时队列又空了。若用 `if` 只检查一次，A 就会尝试取出不存在的任务。每次醒来都要循环检查，即使状态没有变化。

## 完整的关闭协议 {#shutdown}

队列开放时，若 $n<C$，生产者就可以放入任务。若 $n>0$，消费者就可以取出任务。关闭队列会禁止后续放入操作并唤醒所有等待者。消费者仍可取出缓冲的任务。只有已关闭且为空才表示流结束。保留 `None` 表示这个结果。

::: compute 运行一个生产者和一个消费者
```python
from collections import deque
from threading import Condition, Thread

cv, jobs, received = Condition(), deque(), []
closed = False

def put(frame):
    if frame is None:
        raise ValueError('reserved')
    with cv:
        while len(jobs) == 2 and not closed:
            cv.wait()
        if closed:
            raise RuntimeError('closed')
        jobs.append(frame)
        cv.notify_all()

def take():
    with cv:
        while not jobs and not closed:
            cv.wait()
        if not jobs:
            return None
        frame = jobs.popleft()
        cv.notify_all()
        return frame

def drain():
    for frame in iter(take, None):
        received.append(frame)

worker = Thread(target=drain)
worker.start()
for number in range(6):
    put(number)
with cv:
    closed = True
    cv.notify_all()
worker.join()
print(received)
assert received == list(range(6))
```
```output
[0, 1, 2, 3, 4, 5]
```
主线程充当生产者。生产者与消费者共用一个等待集合。`notify_all()` 唤醒所有等待者，让它们在重新取得锁时分别检查自己的条件。注意它先退出保护区，再等待工作线程结束。只有一个消费者时，处理次序与取出次序一致。多个消费者即使严格按序取出，也可能乱序完成。这里的进展假定可运行的线程都有机会执行。
:::

## 练习 {#exercises}

:::: exercise 只剩一个位置 {#ex-3-1} ★
容量为二，队列为 [4]。关闭前允许哪些操作？
::: solution nocheck
放入和取出都可执行，锁使它们依次发生。连续两次放入时，第一次填满队列，第二次必须等。
:::
::::

:::: exercise 关闭时仍有任务 {#ex-3-2} ★★
关闭 [4,5] 后连续取三次，预测结果。
::: solution nocheck
先 4，再 5，最后 `None`。若发现已关闭就直接返回，会丢弃已接收的任务。
:::
::::

:::: exercise 持锁等待线程结束 {#ex-3-3} ★★★
把 `worker.join()` 移到关闭代码块内，找一种失败的调度。
::: solution nocheck
工作线程正在 `take` 内等待。主线程设置关闭标志并通知，随后持锁等待。工作线程必须重新加锁才能返回，双方互相等待。
:::
::::

## 自测 {#quiz}

```quiz
? 被唤醒的线程运行前可能发生什么？
- [x] 另一消费者可能取走任务。
- [ ] 线程自动拥有这份任务。
- [ ] 互斥锁不再保护状态。
> 唤醒让线程有机会重新检查。

? 等待操作释放什么？
- [ ] 进程的所有锁
- [ ] 队列内容
- [x] 关联的互斥锁
> 其他线程现在可以改变条件。

? 哪种状态表示流结束？
- [ ] 已满
- [x] 关闭且为空
- [ ] 开启且为空
> 关闭后仍可取出缓冲任务。
```
