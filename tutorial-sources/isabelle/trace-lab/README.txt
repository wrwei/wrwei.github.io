Lid traces in Isabelle/HOL · 盖子模型的状态轨迹

Open Lid_Traces.thy in Isabelle2026. Keep Isabelle_Tutorial.thy beside it.
This copy of the original teaching theory is included so the lab works on
its own. Use a separate directory from the eight exercises. To check both
files, run the following command in this folder with isabelle on your PATH.

  isabelle build -D .

在 Isabelle2026 中打开 Lid_Traces.thy。请将随附的 Isabelle_Tutorial.thy 保存在同一目录。
实验已包含原教程的理论文件，可独立运行。请将本目录与八道练习的目录分开。
如果 isabelle 已在 PATH 中，可在本目录下运行上述命令检查两个理论文件。

English
https://wrwei.github.io/tutorials/formal-methods/model-verification/exercises/#trace-lab
简体中文
https://wrwei.github.io/tutorials/formal-methods/model-verification/zh/exercises/#trace-lab

The proof concerns finite lists of instantaneous requests in an integer model.
It makes no claim about a physical controller or the path between observations.
证明的对象是整数模型中有限次瞬时请求所形成的轨迹。它没有验证实际控制器或两次观测之间的运动。

Code licence / 代码许可协议    LICENSE
Proof record / 证明检查记录    proof-status.json
