---
title: 集群与作业
part: 2
minutes: 95
needs: 本系列模块 2 和 5；[基础模型与预训练，模块 20](../llm/module_20_ZH.html)；[AI 系统，模块 7](../ai-systems/module_07_ZH.html) 和 [8](../ai-systems/module_08_ZH.html) 会有帮助
lead: 用 Slurm 或 Kubernetes 在集群上启动一次运行，为它提供所需的容器、网络和存储，并让它在 GPU 崩溃、集合通信挂起和节点变慢时继续运行下去。
goals:
  - 用 `sbatch` 和 `srun torchrun`，或者用 Kubernetes 的 JobSet，在一个把 PyTorch、CUDA 和 NCCL 一并固定下来的容器中启动多节点作业，并设置决定作业如何通信、如何失败的 NCCL 和 PyTorch 变量
  - 估算作业对存储的需求：1B 计划的检查点有效数据量估计为 12.86 GB，按 2 GB/s 需要写 6.43 s，而 16 块 GPU 上的训练数据只有 1.68 MB/s
  - 在崩溃和挂起之后从最近的检查点恢复，找出挂起时大家在等的那个 rank 和掉队的 rank，并用 Young 规则设定检查点间隔：对每 7.9 小时出一次故障的作业（Meta 集群中 1,024 块 GPU 的作业就是如此），1B 检查点约每 10 分钟保存一次
---

模块 9 规划了在一个 8 GPU 节点（node）上的训练。本课讨论如何在集群（cluster）上启动作业并在故障后恢复。一个作业（job）是一组进程，每块 GPU 一个，运行在调度器（scheduler）分配的机器上。这些进程必须找到彼此并就各自的 rank 达成一致，运行相同的软件，通过机器所拥有的最快的网络互相连通，并读写共享存储。然后，它们必须持续运行下去。一块 GPU、一条链路或一个进程出故障就可能让同步训练停下，[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations) 统计了大规模训练中这种情况有多频繁：Llama 3 405B 的预训练在 54 天里有 [419 次意外中断](https://arxiv.org/abs/2407.21783)。所以这项工程分成两半：正确的启动，以及自动、快速而精确的恢复。下面给出的是配置模板。使用时需要按集群环境调整镜像、挂载、网络设置和故障策略。动手计算在四个 CPU 进程上演练恢复：它让一个 rank 崩溃、另一个挂起（hang），每次都从最近的检查点恢复，把最终权重与未中断运行的权重逐位比较；它根据 PyTorch 的飞行记录器（flight recorder）指出挂起时大家在等的那个 rank 和掉队的 rank，并用精确解和模拟来检验模块 20 关于检查点间隔的算术。

## 启动作业 {#launch}

分布式 PyTorch 作业的每个进程都需要知道四件事：它的全局 rank（进程编号）、world size（进程总数）$W$、它在本机上的本地 rank（用哪块 GPU），以及**会合**（rendezvous）的地址，即各进程在第一次集合通信（collective）之前交换地址的会合点。`torchrun` 提供这些信息。它在每个节点上启动一次，与其他节点上的 `torchrun` 一起加入会合，然后启动 `--nproc-per-node` 个工作进程（worker），并在每个工作进程的环境中设置 `RANK`、`LOCAL_RANK`、`WORLD_SIZE`、`MASTER_ADDR` 和 `MASTER_PORT`，`init_process_group` 可从中读取全局 rank、进程总数和工作进程建立通信所需的地址。应用程序一般自行读取本地 rank，以选择 GPU（PyTorch 2.16 的 [`torch/distributed/run.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/run.py)）。在默认的单角色、同构节点配置中，全局 rank 按节点依次编号，所以一个工作进程的 rank 等于它所在节点在会合中的 rank 乘以每个节点的工作进程数，再加上它的本地 rank。用 `torchrun` 文档推荐的 `--rdzv-backend=c10d` 时，会合由一个键值存储实现，它由某一个 `torchrun` 在 `--rdzv-endpoint` 处启动，除非另行指定，端口为 29400。默认的 `static` 后端则改用 `--master-addr`、`--master-port` 和 `--node-rank`，并且无法改变作业的成员。`torchrun` 也是作业恢复的第一道防线，这是第三节的主题。调度器的职责是分配整个节点，并在每个节点上启动一个 `torchrun`。代理之间的会合端点与传给工作进程用于初始化进程组的地址可能不同。

在 Slurm 上，用 [`sbatch`](https://slurm.schedmd.com/sbatch.html) 提交脚本申请节点，再用 [`srun`](https://slurm.schedmd.com/srun.html) 在每个节点上启动 `torchrun`。`--container-*` 选项来自 NVIDIA 的 [pyxis](https://github.com/NVIDIA/pyxis) 插件。把 `TRAIN_IMAGE` 设为包含指定版本软件的共享镜像。从含训练程序和配置文件的共享目录提交脚本。脚本重试时重新启动整个作业步，每次使用新的代理和不同的会合 ID。

```bash norun
#!/bin/bash
#SBATCH --job-name=pretrain-1b
#SBATCH --nodes=2                 # two 8-GPU nodes: W = 16
#SBATCH --ntasks-per-node=1       # one torchrun per node; torchrun starts the 8 workers
#SBATCH --gpus-per-node=8
#SBATCH --exclusive               # no other job on these nodes: all their CPUs and GPUs are this job's
#SBATCH --time=72:00:00           # 66 hours of training (the example below), evaluations, restarts
#SBATCH --requeue                 # after a node failure Slurm may run this script again, same job ID
#SBATCH --output=%x-%j.out        # job name and job ID

# The rendezvous lives on the first node of the allocation.
set -eu
: "${TRAIN_IMAGE:?Set TRAIN_IMAGE to the shared Pyxis image}"
head=$(scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1)

export NCCL_DEBUG=WARN                      # INFO while bringing a cluster up: transports, rings, topology
export NCCL_SOCKET_IFNAME=^docker,lo        # never the container bridge or loopback (a prefix list; ^ excludes)
export NCCL_IB_HCA==mlx5_0,mlx5_1,mlx5_2,mlx5_3,mlx5_4,mlx5_5,mlx5_6,mlx5_7   # adapt to this cluster
export TORCH_NCCL_ASYNC_ERROR_HANDLING=3    # torchrun otherwise passes 1 in this version

for attempt in 0 1 2 3; do
    run_id="$SLURM_JOB_ID-${SLURM_RESTART_COUNT:-0}-$attempt"
    mkdir -p "fr/$run_id"
    export TORCH_FR_DUMP_TEMP_FILE="/workspace/fr/$run_id/rank_"
    if srun --kill-on-bad-exit=1 \
         --container-image="$TRAIN_IMAGE" \
         --container-mounts="$PWD:/workspace,/data:/data,/checkpoints:/checkpoints" \
         --container-workdir=/workspace \
         --container-env=NCCL_DEBUG,NCCL_SOCKET_IFNAME,NCCL_IB_HCA,TORCH_FR_DUMP_TEMP_FILE,TORCH_NCCL_ASYNC_ERROR_HANDLING \
         torchrun --nnodes="$SLURM_JOB_NUM_NODES" --nproc-per-node=8 \
                  --rdzv-backend=c10d --rdzv-endpoint="$head:29400" --rdzv-id="$run_id" \
                  --max-restarts=0 \
                  train.py --config 1b.yaml --checkpoints /checkpoints/1b; then
        exit 0
    fi
done
exit 1
```

`--ntasks-per-node=1` 在每个节点上启动一个 `torchrun`，再由 `torchrun` 启动八个工作进程。脚本也可以改为让 `srun` 每块 GPU 启动一个任务，即 `--ntasks-per-node=8`，并从 `SLURM_PROCID` 和 `SLURM_LOCALID` 取得 rank；enroot 有一个可选的 PyTorch 钩子，集群管理员可以为 pyxis 安装它，它在 PyTorch 容器中根据这两个变量设置 `RANK`、`LOCAL_RANK`、`WORLD_SIZE`、`MASTER_ADDR` 和 `MASTER_PORT`。`--exclusive` 把节点上所有的 CPU 和 GPU 都交给作业，但内存只给它申请的那么多，`--mem=0` 则申请全部内存。脚本选 `SLURM_JOB_NODELIST` 中的第一台主机作为会合端点，但全局 rank 0 不一定在这台主机上。`--kill-on-bad-exit=1` 在任何一个任务出错退出时立即结束这个作业步，而不是让其他节点一直等待。`--requeue` 允许 Slurm 在节点故障之后以同一个作业 ID 从头再次启动脚本，`SLURM_RESTART_COUNT` 记录这类重启的次数；所以只要有完整的检查点存在，`train.py` 就从最新的完整检查点恢复。Pyxis 在作业步开始时在每个节点上导入镜像；它的文档建议先运行一个只在每个节点上创建具名容器的作业步，即 `srun --container-image=... --container-name=pretrain true`，之后的作业步用 `--container-name=pretrain` 复用它。

在 Kubernetes 上，同一个作业是一组需要协调故障处理和重启的 pod。JobSet 来自 Kubernetes 项目的 `kubernetes-sigs` 组织，它提供的正是这一点：它把一组 Job 作为一个整体来管理，主机名固定，只有一个失败策略，在本例中，一个 Job 失败后，它会重新创建所有 Job 以恢复运行；没有失败策略时，任何一个 Job 失败都会使整个 JobSet 失败（它的 README）。Kubeflow Trainer 的 `TrainJob` 构建在它之上（其控制器根据一个运行时模板创建 JobSet），而 Kubeflow Training Operator v1 中较早的 `PyTorchJob` 将于 [2027 年 6 月 4 日](https://trainer.kubeflow.org/en/latest/legacy-v1/installation.html)终止支持（Kubeflow Trainer 的文档，2026 年 12 月）。下面的字段取自 JobSet [`v1alpha2`](https://jobset.sigs.k8s.io/docs/reference/jobset.v1alpha2/) API 的源代码及其示例。请用实际镜像替换示例仓库中的占位名称，确保 `/workspace` 中有训练程序和配置；预先准备好支持多节点访问的数据卷和检查点卷，后者必须支持并发写入。

```yaml norun
apiVersion: jobset.x-k8s.io/v1alpha2
kind: JobSet
metadata:
  name: pretrain-1b
spec:
  network:
    enableDNSHostnames: true
    publishNotReadyAddresses: true
  failurePolicy:
    maxRestarts: 3                # with no rules, any failed Job recreates every Job, at most 3 times
  replicatedJobs:
  - name: node
    replicas: 1
    template:                     # an ordinary Kubernetes Job, indexed by default under JobSet
      spec:
        completionMode: Indexed
        parallelism: 2            # two pods...
        completions: 2
        backoffLimit: 0           # ...and one failed pod fails the Job, so the JobSet restarts
        template:
          spec:
            restartPolicy: Never  # let JobSet handle failure of the indexed Job
            containers:
            - name: trainer
              image: registry.example.org/training/pretrain:torch-2.16.0
              workingDir: /workspace
              command: ["torchrun", "--nnodes=2", "--nproc-per-node=8", "--rdzv-backend=c10d",
                        "--rdzv-endpoint=pretrain-1b-node-0-0.pretrain-1b:29400", "--rdzv-id=pretrain-1b",
                        "train.py", "--config", "1b.yaml", "--checkpoints", "/checkpoints/1b"]
              env:
              - {name: NCCL_DEBUG, value: WARN}
              - {name: TORCH_NCCL_ASYNC_ERROR_HANDLING, value: "3"}
              resources:
                limits:
                  nvidia.com/gpu: 8   # the NVIDIA device plugin's resource: each pod fills an 8-GPU node
              volumeMounts:
              - {name: dshm, mountPath: /dev/shm}
              - {name: checkpoints, mountPath: /checkpoints}
              - {name: data, mountPath: /data, readOnly: true}
            volumes:
            - name: dshm
              emptyDir: {medium: Memory}   # shared memory, charged against the memory budget
            - name: data
              persistentVolumeClaim: {claimName: pretrain-data}
            - name: checkpoints
              persistentVolumeClaim: {claimName: pretrain-checkpoints}
```

JobSet 提供形如 `<jobset>-<replicated job>-<job index>-<pod index>.<subdomain>` 的 DNS 主机名，子域名默认为 JobSet 名称。本例中，工作进程在第一个 pod 就绪之前就能解析它的地址。`Never` 配合 `backoffLimit: 0`，训练进程异常退出通常会使 Job 失败，触发 JobSet 的恢复策略。清单和 DNS 都不保证同时调度，需为两个 pod 预留足够的资源，并允许会合和工作进程间的网络通信。较小的 `/dev/shm` 可能限制 NCCL 的共享内存传输。挂载以内存为介质的 `emptyDir` 可在 pod 内存预算内扩大可用空间。[较新版本的 NCCL](https://docs.nvidia.com/deeplearning/nccl/archives/nccl_2297/user-guide/docs/troubleshooting.html) 在兼容的系统上也能使用 cuMem 主机内存分配。

**容器镜像**（container image）把软件固定下来。PyTorch 针对某一个 CUDA 版本编译，并附带构建时所用的 NCCL：在 Linux 上从 PyPI 执行 `pip install torch==2.16.0` 时，默认软件包依赖 CUDA 13.2.2 的库、cuDNN 9.28.1.4 和 NCCL 2.32.3（该软件包在 PyPI 上的依赖项）。NVIDIA 的 NGC 镜像按年份和月份命名，例如 `nvcr.io/nvidia/pytorch:26.04-py3`，其中装有 NVIDIA 自己构建的 PyTorch、相应的 CUDA 库以及它自己的 `libnccl`。[NVIDIA 的发行说明](https://docs.nvidia.com/deeplearning/frameworks/pytorch-release-notes/rel-26-04.html)列出该镜像采用 PyTorch 2.12 开发版。本课的接口应另用含 2.16 的镜像。镜像带不来的是 GPU 驱动。运行 GPU 容器的 NVIDIA Container Toolkit 要求主机上装有驱动，但不需要装 CUDA 工具包，它让主机的驱动库（如 `libcuda.so`）在容器内可见（它的 README 和源代码）。因此，主机的驱动必须支持镜像的 CUDA 版本；为较新的 CUDA 构建的镜像可以在 `/usr/local/cuda/compat` 中携带前向兼容库，其使用受驱动和硬件兼容性限制。所以一个作业的每个节点都运行同一个镜像，最好用摘要固定版本，因为标签可能指向新的构建，并且 `train.py` 在启动时记录 `torch.__version__`、`torch.version.cuda` 和 `torch.cuda.nccl.version()`，让日志总能说明运行的是什么。在 Docker 下，容器同样限制共享内存，NCCL 的故障排查指南要求在那里使用 `--shm-size=1g --ulimit memlock=-1`。

::: example 两个节点上的 1B 计划
模块 9 的 1B 计划用一个节点：$W=8$ 块 GPU，微批量为 $b=16$ 个序列，每步 $m=4$ 个微批量，即 $B=bmW=512$ 个长 2,048 个词元（token）的序列。在两个节点上，`torchrun` 在每个节点上启动八个工作进程，$W=16$，分配到组 rank 1 的节点上，本地 rank 为 3 的工作进程的全局 rank 是 $8\times1+3=11$。为了保持全局 batch，从而保持学习率和学习率调度，现在每步取 $m=512/(16\times16)=2$ 个微批量。用 $P$ 表示单块 GPU 的峰值浮点吞吐率（FLOP/s），用 $f$ 表示每词元所需的 FLOPs。在 40% MFU 下，一步需要 $BTf/(W P\,\text{MFU})=1.249$ s，而不是 2.498 s，191,000 步需要 66.26 小时，而不是 132.52 小时：假设 MFU 不变且忽略评估、保存与重启开销，GPU 小时数仍是同样的 1,060.2。在全分片数据并行（FSDP）下，现在每块 GPU 持有 $16N/16=N$ 字节的训练状态，即 1.07 GB。
```check
N1_ = 123587328
N2_ = 1071998976
f1_ = 854654976
f2_ = 7538737152
P_ = 989*10**12
mfu_ = Rational(4, 10)
same(2*8, 16)
same(8*1 + 3, 11)
same(16*4*8, 512)
same(Rational(512, 16*16), 2)
step8_ = 512*2048*f2_/(8*P_*mfu_)
step16_ = 512*2048*f2_/(16*P_*mfu_)
rounds(step16_, "1.249")
rounds(step8_, "2.498")
rounds(191000*step16_/3600, "66.26")
rounds(191000*step8_/3600, "132.52")
rounds(191000*step16_/3600*16, "1060.2")
same(191000*step16_*16, 191000*step8_*8)
same(16*N2_/16, N2_)
rounds(Rational(N2_, 10**9), "1.07")
```
:::

## 网络与存储 {#network}

在本例的 H100 SXM 节点内，八块 GPU 通过 NVLink 和 NVSwitch 互连，每块 GPU 每个方向约 450 GB/s。节点之间每块 GPU 配一块 400 Gb/s 网卡，标称带宽为 50 GB/s（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#links)）。`nvidia-smi topo -m` 显示 GPU、网卡和处理器的连接关系。NCCL 区分 NVL（NVLink）、PIX（一个 PCIe 交换机）、PXB（多个交换机但不经过主机桥）、PHB（经过主机桥）和 SYS（跨 NUMA 节点）。[NCCL 的距离设置](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html)分别限制 GPU 间直接通信（`NCCL_P2P_LEVEL`）和网卡直接访问 GPU 内存（`NCCL_NET_GDR_LEVEL`，即 GPUDirect RDMA）所允许的最大距离。NVL 用于 GPU 之间的连接。选 PHB 或 SYS 是放宽允许的距离，并不强制流量走那条路径。

高性能训练集群的节点间流量常走 InfiniBand，或者走支持 RDMA 的以太网（RoCE，即 RDMA over Converged Ethernet）。Llama 3 405B 在 RoCE 上训练，较小的 Llama 3 模型在 InfiniBand 上训练，GPU 之间都是 400 Gb/s。它的 RoCE 集群是一个三层 Clos 网络：每个机架 16 块 GPU，接在一台机架顶部交换机下；每个 pod 有 192 个机架，共 3,072 块 GPU，具有全对分带宽；八个 pod 在顶层以 1:7 的超额订阅（oversubscription）相连，所以并行布局和调度器都被做成能感知拓扑，尽量让流量留在 pod 内部（Grattafiori 等，2024）。网络也可以按**轨道**（rail）来搭建：节点的每块网卡连接到不同的交换机，于是每个节点的第 $i$ 块网卡共用交换机 $i$，即第 $i$ 条轨道。NCCL 的文档描述了这种设计，NCCL 也会为此尽量让环在高性能训练集群的节点间流量常走编号相同的网卡；`NCCL_CROSS_NIC`（默认为 2）决定这一点执行得多严格。最要紧的变量不多（NCCL 的文档，2.32 版）：

| 变量 | 用途 |
|---|---|
| `NCCL_DEBUG` | `WARN` 只报错误；`INFO` 显示 NCCL 做了哪些选择 |
| `NCCL_DEBUG_SUBSYS` | `INFO` 覆盖哪些部分 |
| `NCCL_DEBUG_FILE` | 每个进程一个日志文件 |
| `NCCL_SOCKET_IFNAME` | 使用哪些 IP 接口 |
| `NCCL_IB_HCA` | 使用哪些 RDMA 网卡和端口 |
| `NCCL_TOPO_DUMP_FILE` | 把检测到的拓扑写成 XML |

设置 `NCCL_DEBUG=INFO` 时，日志中可看到 NCCL 的版本、它选择的网络（“Using network IB”）以及每个通道的传输方式，例如回退到 TCP 时的 `via NET/Socket`。`NCCL_DEBUG_SUBSYS` 默认为 `INIT,BOOTSTRAP,ENV`；加上 `NET` 或 `GRAPH` 可以显示网络和拓扑搜索。`NCCL_DEBUG_FILE` 在文件名中用 `%h` 表示主机，用 `%p` 表示进程。两者都加上，避免各 rank 的日志相互覆盖。`NCCL_SOCKET_IFNAME` 和 `NCCL_IB_HCA` 接受名字前缀的列表，`^` 表示排除，`=` 表示精确匹配名字；不加 `=` 时，`mlx5_1` 也会匹配 `mlx5_10` 到 `mlx5_19`。NCCL 默认优先选择名为 `ib*` 的接口，避开 `docker*` 和 `lo`；它的网络指南提醒，一个处于启用状态却连不到其他节点的接口，可能让 NCCL 在初始化时失败或挂起；可用 `NCCL_SOCKET_IFNAME` 选择能连通其他节点的接口。在长时间运行之前，要用 NVIDIA 的 nccl-tests 测试集群的网络，例如 `all_reduce_perf -b 8 -e 8G -f 2 -g 1`，它对从 8 字节到 8 GiB、每次翻倍的消息做全归约（all-reduce），用 `mpirun` 在作业的所有节点上启动。它报告算法带宽，即数据大小除以时间，还报告**总线带宽**（bus bandwidth），后者对 rank 的个数 $n$ 做了修正，以便与硬件的速率相比较。对 all-reduce，
$$
\text{busbw}=\text{algbw}\cdot\frac{2(n-1)}{n},
$$
其中的系数就是环中每个 rank 的发送字节数与缓冲区大小之比（nccl-tests 的 [`PERFORMANCE.md`](https://github.com/NVIDIA/nccl-tests/blob/master/doc/PERFORMANCE.md)）。这种归一化最适合在同构网络上比较大消息的传输性能。在分层拓扑上，应与相同布局的实测基线比较。

PyTorch 这一侧的通信由 `init_process_group` 和几个变量设定。它的 `timeout` 是一次集合通信在 PyTorch 放弃它之前可以花费的时间：默认情况下，NCCL 为 10 分钟，其他后端为 30 分钟。在 PyTorch 2.16 中，开源构建的 `nccl` 后端是一个新的实现 [`ProcessGroupNCCL2`](https://github.com/pytorch/pytorch/blob/main/torch/csrc/distributed/c10d/nccl2/ProcessGroupNCCL.cpp)；使用旧指南推荐的 `TORCH_NCCL_HEARTBEAT_TIMEOUT_SEC`、`TORCH_NCCL_ENABLE_MONITORING` 等监控设置前，要先查安装版本的 `distributed_c10d.py` 并确认后端的实现。看门狗（watchdog）线程会定期检查尚未完成的集合通信。看门狗检测到故障后，在常规配置下，`TORCH_NCCL_ASYNC_ERROR_HANDLING=3` 会运行中止钩子，由它们写出飞行记录器的转储，再等待 `TORCH_NCCL_WAIT_TIMEOUT_DUMP_MILSEC`（默认 15 s）让转储完成，然后中止进程，使 `torchrun` 察觉到失败；而 `torchrun` 自己在这个变量未设置时会给它的工作进程传入 1（2.16 的 [`local_elastic_agent.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/elastic/agent/server/local_elastic_agent.py)），所以作业脚本要设置它。设置 `TORCH_NCCL_BLOCKING_WAIT=1` 时没有看门狗，改为由集合通信上的 `wait()` 在超时后抛出异常。**飞行记录器**在一个环形缓冲区中保存每个进程最近的集合通信条目，默认 2,000 条（`TORCH_FR_BUFFER_SIZE`，或较早的 `TORCH_NCCL_TRACE_BUFFER_SIZE`；设为 0 则关闭），每条都带有序号、操作、大小、状态和时间；在 2.16 中，它也记录 gloo 的集合通信，动手计算用到了这一点。看门狗中止进程时，该进程可以把它转储到一个文件，文件名是 `TORCH_FR_DUMP_TEMP_FILE` 后接该进程的 rank，默认位于 `~/.cache/torch/` 下；`torchfrtrace` 合并这些转储，有助于找出各 rank 最早出现分歧的集合通信。突然退出的进程可能不留下转储。

存储要服务两股规模相差悬殊的数据流。训练数据以 GPU 消耗词元的速率到达，在模块 2 的 `uint16` 文件中每个词元 2 字节：每秒几兆字节。检查点则以几 GB 的突发写入，除非异步保存，否则每块 GPU 都要等这次突发写完。`torch.distributed.checkpoint.async_save` 先把状态拷贝到主机内存，然后在训练继续进行的同时由一个后台线程把它写出（或者由一个后台进程，需设 `async_checkpointer_type=AsyncCheckpointerType.PROCESS`）；它要求进程组中有一个 CPU 后端，`init_process_group("cpu:gloo,cuda:nccl")` 就提供了这样的后端，它还返回一个 future。下一次保存前等待其完成，以限制内存占用并发现错误。用默认的文件系统写入器在新目录保存时，每个 rank 写出自己的分片，然后由一个协调者写出 `.metadata` 文件，先用临时名字写，再重命名到位，所以没有 `.metadata` 的检查点文件夹是不完整的。模块 6 构建分布式检查点并对其重新分片。在大规模训练中，存储是针对突发来设计的：Llama 3 的存储能持续提供 2 TB/s、峰值 7 TB/s 的带宽，它的每块 GPU 保存 1 MB 到 4 GB 不等，这些突发会在短时间内让存储饱和；OPT-175B 的检查点为 1.6 TB，分成 992 个约 1.7 GB 的文件，重启时检查点的下载曾经挂起，进一步拖延了恢复（[metaseq 仓库中 OPT 的进度记录](https://github.com/facebookresearch/metaseq/blob/main/projects/OPT/chronicles/27_percent_update.md)）。

::: example 1B 计划对存储的需求
模块 9 按每个参数 12 字节估算权重和矩，绑定权重只计一次，忽略元数据：124M 模型为 $12\times123{,}587{,}328$ 字节，即 1.48 GB，1B 模型为 $12\times1{,}071{,}998{,}976$ 字节，即 12.86 GB，按假定的 2 GB/s 分别需要 0.74 s 和 6.43 s 写完。在 16 块 GPU 上用 FSDP 时，每个 rank 写出自己 0.804 GB 的分片。异步保存暂存阶段的停顿时间有个下界，即拷贝到主机内存所需的时间，经 PCIe 5.0 的 64 GB/s，每块 GPU 至少需要 12.6 ms。每 1,000 步保存一次，在两个节点上即每 20.8 分钟一次，作业平均每天写出 69.2 个检查点，共 0.89 TB，其中保留三个，共 38.6 GB。与之相比，数据流微不足道：16 块 GPU 每秒消耗 $16\times52{,}476$ 个词元，即 1.68 MB/s，每天 145 GB；124M 计划的 8 块 GPU 消耗 7.41 MB/s。这些是逻辑数据速率，随机读取、缓存和预取都会影响实际存储流量。按模块 6 的方式重复写入绑定嵌入时，每个检查点还要增加约 412 MB。
```check
rounds(Rational(12*N1_, 10**9), "1.48")
rounds(Rational(12*N2_, 10**9), "12.86")
rounds(Rational(12*N1_, 2*10**9), "0.74")
rounds(Rational(12*N2_, 2*10**9), "6.43")
rounds(Rational(12*N2_, 16*10**9), "0.804")
rounds(Rational(12*N2_, 16)/(64*10**9)*1000, "12.6")
rounds(1000*step16_/60, "20.8")
rounds(86400/(1000*step16_), "69.2")
rounds(86400/(1000*step16_)*12*N2_/10**12, "0.89")
rounds(Rational(3*12*N2_, 10**9), "38.6")
r2_ = mfu_*P_/f2_
r1_ = mfu_*P_/f1_
rounds(r2_, "52476")
rounds(16*r2_*2/10**6, "1.68")
rounds(16*r2_*2*86400/10**9, "145")
rounds(8*r1_*2/10**6, "7.41")
```
:::

## 让作业活下去 {#alive}

一个 rank 退出后，其他 rank 可能阻塞在集合通信中，直到连接关闭、操作超时或代理停止它们。[Kokolis 等（2025）](https://kokolis2.web.engr.illinois.edu/pubs/Reliability_HPCA2025.pdf)指出了诊断中的一个陷阱。报告超时的 rank 可能完全正常，只是在等另一个卡住的 rank，例如对方还在加载数据。`torchrun` 的弹性代理（elastic agent）每隔 `--monitor-interval` 秒（默认 0.1）检查一次工作进程。若有工作进程失败且还有重试次数，代理就停止本机的工作进程组，重新会合，再启动一组新进程。重试上限由 `--max-restarts` 指定，默认为 0。成员变化也能让其他代理重启各自的工作进程，而且不消耗那些代理的重试次数（见 [`_invoke_run`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/elastic/agent/server/api.py)）。重启后 rank 可能改变，训练脚本需要自行加载完整的检查点。给入口函数加上 `torch.distributed.elastic.multiprocessing.errors.record` 装饰器，有助于代理汇总各工作进程的 Python 回溯信息，找出最早记录的错误。

`TORCHELASTIC_RESTART_COUNT` 反映本机代理已消耗的重试次数。不同节点的值可能不同，不能把它当成共享键值存储的统一前缀。在本课双 CPU 进程的试验中，重试时复用代理的键值存储，曾观察到 gloo 重启失败，与读取了上次尝试中已失效的对端地址这一解释相符（见 [`rendezvous.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/rendezvous.py)）。单个代理可以用前缀区分不同尝试。本课的多节点模板则在每次整体重试时启动全新的代理。Slurm 循环每次资源分配最多尝试四次，JobSet 控制器则重新创建 Job。两个模板都没有开启代理内部重试。

会合有自己的心跳。每个代理每 5 秒续一次保活，连续错过 3 次即名义上 15 秒未保活的代理，可能在下一次状态检查时被判定失效；一次会合必须在 `join_timeout`（默认 600 秒）之内完成，并在达到最少节点数但尚未达到上限时，再为迟到者等待 `last_call_timeout`，即 30 秒（2.16 的 [`dynamic_rendezvous.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/elastic/rendezvous/dynamic_rendezvous.py)）。用 `--nnodes=2:4` 时，作业是**弹性的**（elastic）：它可以在 2 到 4 之间任意数量的节点上运行，若一个节点消失后会合服务仍然可用，剩余节点和重试次数也足够，其他代理就可以组成一个更小的组，带有新的 `WORLD_SIZE`。模块 2 的数据加载器先抽取完整的全局微批量，再按 rank 切分。为了保持相同的 batch，全局微批量大小要固定，并且能被每种允许的进程总数整除。例如，256 个序列可以均分给 16 或 32 个 rank，却无法均分给 24 个。即使按整步的 512 个序列算，也无法均分给 24 个 rank。

`torchrun` 在原地、在同样的节点上重启进程，这有时能消除瞬时故障，却治不好坏掉的 GPU。更换节点是调度器的工作：Slurm 的 `--requeue`、JobSet 的 `failurePolicy`，以及在下一次尝试落到坏节点上之前就把它排空（drain）的健康检查。Kokolis 等把定期健康检查称为第一道防线，因为一个仍可被调度的坏节点会让一个又一个作业失败。OPT-175B 的团队在 992 块 A100 上，两个月内遇到了至少 35 次手动重启，轮换掉了 100 多台主机，另外估计还有 70 次或更多的自动重启；每次手动重启时，他们都运行诊断，隔离（cordon）诊断标出的节点，然后从最近的检查点恢复（[Zhang 等，2022](https://arxiv.org/abs/2205.01068)）。他们公开的进度记录还补充了他们不得不搭建的东西：更换节点的脚本、查找内存错误的 GPU 老化（burn-in）测试、自动化的 InfiniBand 测试，以及对训练日志的监控。重启可以信赖的检查点是原子地写出的：先写到一个临时名字，再重命名，这样写到一半时崩溃，留下的是重启会忽略的文件，而不是会被加载的截断文件（[AI 系列模块 8](../ai/module_08_ZH.html#s11)）。动手计算的 `save_atomic` 就是这样做的，DCP 对 `.metadata` 的重命名对分布式检查点也起同样的作用。每个检查点都要写到新目录。原子地发布文件名并不能保证断电后数据仍然持久，也不能验证文件内容。

**挂起**（hang）可能直到某次尚未完成的集合通信超时才会报错。如果没有正在等待的集合通信，连这个超时都可能不会触发，因此还要单独监控训练进度。Llama 3 团队用飞行记录器诊断大规模训练中的挂起和缓慢的集合通信（Grattafiori 等，2024）。比较各 rank 时，要看同一进程组的记录。如果多方都停在同一次集合通信，先检查最后一条记录停在更早操作上或没有写出转储的 rank。缺少转储只是一条线索。若可疑进程仍在运行，可在 `py-spy dump --pid` 后加上进程 ID，查看各线程的 Python 调用栈。具体取决于 `SYS_PTRACE` 等[调试权限](https://github.com/benfred/py-spy#how-do-i-run-py-spy-in-kubernetes)。**掉队进程**（straggler）仍在运行，但进度缓慢，例如 GPU 降频或链路性能下降。仅看同步训练的每步耗时，很难找出它。可比较各 rank 发起集合通信的时间，跨机器时要考虑时钟偏差。这些时间戳记录的是主机端事件，未必对应 GPU 开始执行的时刻。

```bash norun
# A job that stopped making progress: what to look at, in order.
ls "fr/$run_id/"                             # select one attempt's dumps
torchfrtrace "fr/$run_id/" --allow-incomplete-ranks  # compare the surviving traces to find
                                             # the first collective the ranks disagree on
srun --jobid="$job" --overlap --nodelist="$node" --pty bash   # a shell on the suspect node, beside the job
py-spy dump --pid "$pid"                      # the Python stack of every thread of the suspect rank
# On the next start: is NCCL on the network it should be?
export NCCL_DEBUG=INFO NCCL_DEBUG_SUBSYS=INIT,NET   # then look for "Using network IB", or channels "via NET/Socket"
nvidia-smi topo -m                           # GPUs, network cards and NUMA domains of one node
mpirun -np 16 -N 8 ./build/all_reduce_perf -b 8 -e 8G -f 2 -g 1   # nccl-tests built with MPI=1: 16 ranks, 8 per node
```

[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations) 假设每完成 $\tau$ 的有效工作就花 $\delta$ 保存一次。平均每隔 $M$ 发生一次故障，每次损失约半个间隔的工作，另花 $R$ 重启。按一阶近似，损失的时间占比为 $\delta/\tau+\tau/(2M)+R/M$。前两项在 Young 间隔 $\tau^*=\sqrt{2\delta M}$ 处相等，其和达到最小值 $\sqrt{2\delta/M}$。在这个近似下，重启项 $R/M$ 与保存间隔无关。

::: example 作业变大时 1B 计划应当多久保存一次
Kokolis 等测得，8 GPU 作业的平均故障前运行时间（MTTF）为 47.7 天，1,024 GPU 作业为 7.9 小时，并发现它与 GPU 数成反比下降，从 32 块 GPU 往上最为一致。用这个近似关系做规划时，两个节点的估计值为 $47.7\times8/16=23.85$ 天。1B 检查点的写入时间为 $\delta=6.431993856$ s，Young 间隔为 5,149 s，即 1.43 小时，保存和丢失的工作占 0.25% 的时间。在每 7.9 小时出一次故障的 1,024 GPU 作业上，同一个检查点应当每 605 s 保存一次，约 10 分钟，不计重启的代价为 2.13%。
```check
M16_ = Rational(477, 10)*86400*8/16
delta1b_ = Rational(12*N2_, 2*10**9)
rounds(M16_/86400, "23.85")
rounds(sqrt(2*delta1b_*M16_), "5149")
rounds(sqrt(2*delta1b_*M16_)/3600, "1.43")
rounds(sqrt(2*delta1b_/M16_)*100, "0.25")
M1024_ = Rational(79, 10)*3600
rounds(sqrt(2*delta1b_*M1024_), "605")
rounds(sqrt(2*delta1b_*M1024_)/60, "10")
rounds(sqrt(2*delta1b_/M1024_)*100, "2.13")
```
:::

::: widget name=checkpoint
默认值沿用基础模型与预训练模块 20 中以 Llama 3 405B 为例设定的情景：保存一次 2.43 s，每 3.09 小时出一次故障，重启需要 10 分钟。在它起始的每小时一次的间隔下，丢失的工作占 16.2% 的时间，重启占 5.4%，加上保存开销共 21.6%；在 Young 间隔 233 s 下，总和降到 7.5%，其中大部分是重启，而重启是任何间隔都减少不了的。输入 1B 检查点的 6.43 s 和 7.9 小时的故障间隔，再缩短重启时间：现在哪一项占主导？
:::

```check
M_ = Rational(1296*3600, 419)
rounds(3600/(2*M_)*100, "16.2")
rounds(600/M_*100, "5.4")
rounds((Rational(243, 100)/3600 + 3600/(2*M_) + 600/M_)*100, "21.6")
rounds(sqrt(2*Rational(243, 100)*M_), "233")
rounds((sqrt(2*Rational(243, 100)/M_) + 600/M_)*100, "7.5")
same(5*3, 15)
```

::: compute 一次崩溃、一次挂起和一个掉队节点，以及恢复
用 DDP 在四个 CPU 进程上训练小模型 40 步，每 10 步保存一次检查点，先无故障地跑一遍。然后在一个监督程序下再跑一遍，它模拟单机 `torchrun --max-restarts=3` 的重启行为：在第一次尝试中，rank 2 在第 17 步抛出错误；在第二次尝试中，rank 3 在第 33 步挂起；每次尝试都从最新的检查点恢复。把恢复后的权重与不间断运行的权重比较；不做下文所述的那次舍弃传播恢复一次，在两个 rank 上恢复一次；让一个 rank 变慢，并从飞行记录器中找出它；最后用精确解和模拟检验模块 20 关于检查点间隔的算术。第一个代码块是本项目的数据代码，没有改动。第二个是它的模型和训练代码，去掉了这次运行用不到的 `generate`、`train` 和 `evaluate`。第三个包含本项目的 `to_numpy` 和 `free_port`，以及一个改过的 `launch`：它设置集合通信的超时，根据飞行记录器报告每个失败 rank 的步、错误和最后一次集合通信，在第一次失败后留出一段宽限期，然后停止尚未报告的 rank，就像 `torchrun` 停止一个失败的进程组那样，然后抛出 `JobFailed`，若有错误报告就指明最早报告错误的 rank；核心代码的版本会永远等待一个挂起的 rank。启动前导入 `torch._dynamo`，Linux 工作进程可以继承这次导入。在 macOS 上，每个工作进程都会重新导入。能及时报告的进程可能不同。例如，在 macOS 上第一次尝试时，我们只收到了进程 2 的报告。故障步和恢复所用的检查点仍然相同。第四个代码块是实验：`save_atomic`、`latest_checkpoint`、一个从最新检查点恢复并能注入故障的 `train_worker`、监督程序 `run_with_restarts`、掉队节点的运行，以及检查点间隔的算术。它通过一个私有函数 `torch._C._distributed_c10d._dump_fr_trace_json` 读取飞行记录器的条目，因为 gloo 与 NCCL 不同，没有中止钩子，所以集合通信失败时不会写出转储文件。这里注入的是 Python 异常和休眠。监督程序能够处理示例中的故障，但如果所有进程都在进入集合通信之前停了下来，还需要外部进度超时机制。集合通信序号、报告顺序和结果末位可能因运行环境而异。
```python
import atexit
import contextlib
import datetime
import gzip
import json
import math
import os
import shutil
import socket
import tempfile
import time
import traceback
import zlib
from dataclasses import dataclass

os.environ.setdefault("TORCH_CPP_LOG_LEVEL", "ERROR")   # before torch: silences gloo's IPv6 warnings
import numpy as np
import torch
import torch.distributed as dist
import torch.multiprocessing as mp
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Needs tokenizers 0.23: version 1.0 has no trainer."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]
```
```python
# --------------------------------------------------------------------------------------------- model

@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


# ------------------------------------------------------------------------------------------ training

@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8)


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def save_checkpoint(path, model, opt, loader, step):
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]
```
```python
# ------------------------------------------------------------------------------------ many processes
import glob
import queue

import torch._C._distributed_c10d as c10d
import torch._dynamo   # DDP imports it on first use: importing it once here spares every forked rank the import
from torch.nn.parallel import DistributedDataParallel as DDP


def to_numpy(x):
    """Tensors (in lists, tuples and dicts) as NumPy arrays, which survive the trip from a child process."""
    if isinstance(x, torch.Tensor):
        return x.detach().numpy().copy()
    if isinstance(x, dict):
        return {k: to_numpy(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return type(x)(to_numpy(v) for v in x)
    return x


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def last_collective():
    """The newest entry of this process's flight recorder: (sequence number, operation, state)."""
    entries = json.loads(c10d._dump_fr_trace_json())["entries"]
    return (entries[-1]["collective_seq_id"], entries[-1]["profiling_name"], entries[-1]["state"]) if entries else None


class JobFailed(RuntimeError):
    """A launch in which some rank failed. failures: rank -> (seconds after the start, the step it failed
    in, its error, its flight recorder's last collective); killed: ranks stopped without a report."""

    def __init__(self, failures, killed):
        self.failures, self.killed = failures, killed
        if not failures:
            self.first = None
            super().__init__(f"no error report from missing ranks: {killed}")
            return
        self.first = min(failures, key=lambda r: failures[r][0])   # the earliest failure: the likely root cause
        super().__init__(f"rank {self.first} failed first: {failures[self.first][2]}")


import sys


def run_rank(rank, world_size, fn, args, reports, start, timeout):
    """Report a failure with its step and last collective to the parent."""
    try:
        torch.set_num_threads(1)
        dist.init_process_group("gloo", rank=rank, world_size=world_size,
                                timeout=datetime.timedelta(seconds=timeout))
        result = to_numpy(fn(rank, world_size, *args))
        dist.destroy_process_group()
        reports.put((rank, result, None))
    except BaseException as e:
        reports.put((rank, None, (time.monotonic() - start, getattr(e, "step", None),
                                  f"{type(e).__name__}: {e}", last_collective())))


def launch(fn, world_size, *args, port=None, timeout=60, grace=5.0):
    """After the first failure, allow other ranks a grace period to report."""
    os.environ.update(MASTER_ADDR="127.0.0.1", MASTER_PORT=str(port or free_port()),
                      TOKENIZERS_PARALLELISM="false")
    if sys.platform == "darwin":
        os.environ["GLOO_SOCKET_IFNAME"] = "lo0"
    ctx = mp.get_context("fork" if sys.platform.startswith("linux") else "spawn")
    reports, start = ctx.Queue(), time.monotonic()
    procs, results, failures = [], {}, {}
    deadline = None
    try:
        for rank in range(world_size):
            p = ctx.Process(target=run_rank, args=(rank, world_size, fn, args, reports, start, timeout))
            p.start()
            procs.append(p)
        while len(results) + len(failures) < world_size:
            if deadline is not None and time.monotonic() >= deadline:
                break
            try:
                rank, result, failure = reports.get(timeout=0.1)
            except queue.Empty:
                # A process can die without posting a report.
                if deadline is None and any(p.exitcode is not None for r, p in enumerate(procs)
                                            if r not in results):
                    deadline = time.monotonic() + grace
                continue
            if failure is None:
                results[rank] = result
            else:
                failures[rank] = failure
                deadline = deadline or time.monotonic() + grace
        missing = [r for r in range(world_size) if r not in results and r not in failures]
        if failures or missing:
            raise JobFailed(failures, missing)
        return [results[r] for r in range(world_size)]
    finally:
        for r, p in enumerate(procs):
            if r in results or r in failures:
                p.join(timeout=10)
            if p.is_alive():
                p.kill()
            p.join()
        reports.close()
```
```python
# ------------------------------------------------------------------------------------ the experiment
if __name__ == "__main__":
    data = prepare_data()
cfg = GPTConfig(context=64, width=64, layers=2, heads=4)    # the tiny model
tc = TrainConfig(steps=40, batch_size=16, warmup=10)        # 16 sequences per step over all ranks
EVERY, KEEP, TIMEOUT = 10, 3, 5                             # save every 10 steps, keep 3; collectives give up after 5 s


def save_atomic(folder, model, opt, loader, step):
    """Write the checkpoint under a temporary name and rename it: a crash mid-write leaves only a .tmp file,
    which latest_checkpoint ignores. Then delete all but the newest KEEP."""
    path = os.path.join(folder, f"step{step:06d}.pt")
    save_checkpoint(path + ".tmp", model, opt, loader, step)
    os.replace(path + ".tmp", path)
    for old in sorted(glob.glob(os.path.join(folder, "step*.pt")))[:-KEEP]:
        os.remove(old)


def latest_checkpoint(folder):
    done = sorted(glob.glob(os.path.join(folder, "step*.pt")))
    return done[-1] if done else None


def train_worker(rank, world, train_file, folder, attempt=0, faults={}, warm=True):
    """One rank of a DDP run that resumes from the newest checkpoint in folder, if any. faults maps
    (attempt, step, rank) to "raise" or "hang"; attempt plays the part of TORCHELASTIC_RESTART_COUNT."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(0)
    model = DDP(GPT(cfg), forward_sync_buffers=False)   # the RoPE tables are the same on every rank
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    path = latest_checkpoint(folder)
    start = load_checkpoint(path, model.module, opt, loader) if path else 0
    if path and warm:   # one discarded pass, so DDP's first-iteration bucketing does not touch a real step
        state = loader.state_dict()
        x, y = loader.next_batch()
        lm_loss(model(x), y)[0].backward()
        opt.zero_grad(set_to_none=True)
        loader.load_state_dict(state)
    losses = []
    for step in range(start, tc.steps):
        try:
            fault = faults.get((attempt, step + 1, rank))
            if fault == "raise":
                raise RuntimeError("injected fault: uncorrectable ECC error")
            if fault == "hang":
                time.sleep(3600)   # stuck: never reaches the step's collectives
            losses.append(train_step(model, opt, loader, tc, step, measure=False)["loss"])
        except Exception as e:
            e.step = step + 1      # tell launch which step failed
            raise
        if rank == 0 and (step + 1) % EVERY == 0:
            save_atomic(folder, model.module, opt, loader, step + 1)
    return start, np.array(losses), [p.detach() for p in model.module.parameters()]


def run_with_restarts(world, folder, faults, max_restarts=3):
    """What torchrun --max-restarts does: on any failure stop every rank and start them all again; here each
    new attempt resumes from the newest checkpoint. Returns the results and a log of the failures."""
    log = []
    for attempt in range(max_restarts + 1):
        path = latest_checkpoint(folder)
        start = torch.load(path, weights_only=True)["step"] if path else 0
        try:
            return launch(train_worker, world, data.train.filename, folder, attempt, faults, timeout=TIMEOUT, grace=2.0), log
        except JobFailed as e:
            log.append((attempt, start, e))
    raise RuntimeError(f"failed {max_restarts + 1} times")


def same_bits(a, b):
    return len(a) == len(b) and all(
        x.shape == y.shape and x.dtype == y.dtype and x.tobytes() == y.tobytes()
        for x, y in zip(a, b))


def largest_gap(a, b):
    return max(float(np.abs(x - y).max()) for x, y in zip(a, b))


if __name__ == "__main__":
    root = tempfile.mkdtemp(prefix="module08-")
    atexit.register(shutil.rmtree, root, ignore_errors=True)
    folders = {name: os.path.join(root, name) for name in ("plain", "faults", "cold", "two")}
    for folder in folders.values():
        os.makedirs(folder)
    print(f"the tiny model, {GPT(cfg).num_params():,} parameters, DDP on 4 ranks: {tc.steps} steps of {tc.batch_size} x {cfg.context} "
          f"tokens, a checkpoint every {EVERY} steps, the newest {KEEP} kept")
    plain = launch(train_worker, 4, data.train.filename, folders["plain"])[0]       # rank 0's start, losses and final weights
    print("uninterrupted  loss at steps 10, 20, 30, 40: " + " ".join(f"{plain[1][s]:.2f}" for s in (9, 19, 29, 39)))

    faults = {(0, 17, 2): "raise", (1, 33, 3): "hang"}         # rank 2 crashes in step 17; rank 3 hangs in step 33
    results, log = run_with_restarts(4, folders["faults"], faults)
    starts = [start for _, start, _ in log] + [results[0][0]]
    for (attempt, start, e), resumed in zip(log, starts[1:]):
        if e.first is None or e.failures[e.first][1] is None:
            raise RuntimeError("unexpected failure outside the injected training steps") from e
        first, failed = e.failures[e.first], e.failures[e.first][1]
        if "injected" in first[2]:
            print(f"attempt {attempt}      from step {start}, step {failed} failed; the first report: rank {e.first}, {first[2]}")
        else:
            print(f"attempt {attempt}      from step {start}, step {failed} failed; reports from ranks {sorted(e.failures)}, "
                  f"a timeout after {TIMEOUT} s among them: {any('Timed out' in f[2] for f in e.failures.values())}")
        print("               flight recorder, last collective: " + " | ".join(
            f"rank {r} #{f[3][0]} {f[3][1]} {f[3][2]}" for r, f in sorted(e.failures.items())))
        print(f"               no report, killed: {e.killed or 'none'}; resumes at the step-{resumed} checkpoint: {failed - resumed} steps lost")
    print(f"attempt {len(log)}      from step {results[0][0]}, finished step {tc.steps}")
    computed = sum(e.failures[e.first][1] - start for _, start, e in log) + tc.steps - results[0][0]
    print(f"recovered      {computed} steps computed for {tc.steps}; weights equal the uninterrupted run's bit for bit: "
          f"{same_bits(plain[2], results[0][2])}; losses of steps 31-40 identical: {same_bits([plain[1][30:]], [results[0][1]])}")
    print("               checkpoints on disk: " + " ".join(sorted(os.listdir(folders["faults"]))))
    for name in ("cold", "two"):
        shutil.copy(os.path.join(folders["faults"], "step000030.pt"), folders[name])
    cold = launch(train_worker, 4, data.train.filename, folders["cold"], 0, {}, False)[0]
    print(f"no discarded pass, 4 ranks from step 30: bit for bit {same_bits(plain[2], cold[2])}, "
          f"largest difference below 1e-6: {largest_gap(plain[2], cold[2]) < 1e-6}")
    two = launch(train_worker, 2, data.train.filename, folders["two"])[0]
    print(f"a node lost, 2 ranks from step 30: bit for bit {same_bits(plain[2], two[2])}, weights within 1e-5: "
          f"{largest_gap(plain[2], two[2]) < 1e-5}, losses within 1e-5: {np.abs(plain[1][30:] - two[1]).max() < 1e-5}")


def straggler_worker(rank, world, train_file, slow_rank, delay, steps=6):
    """A short run in which one rank is slow at every step. Returns, for each collective the flight
    recorder saw, its sequence number and when this rank issued it."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(0)
    model = DDP(GPT(cfg), forward_sync_buffers=False)
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    for step in range(steps):
        if rank == slow_rank:
            time.sleep(delay)              # a slow GPU, a throttled clock, a slow read
        train_step(model, opt, loader, tc, step, measure=False)
    entries = json.loads(c10d._dump_fr_trace_json())["entries"]
    return np.array([[e["collective_seq_id"], e["time_created_ns"]] for e in entries], dtype=np.int64)


if __name__ == "__main__":
    issued = launch(straggler_worker, 4, data.train.filename, 1, 0.2)
    assert all(np.array_equal(issued[0][:, 0], r[:, 0]) for r in issued)   # the same collectives on every rank
    when = np.stack([r[:, 1] for r in issued]) / 1e9                      # seconds; ranks x collectives
    late = (when - when.min(axis=0)).sum(axis=1)                          # how far behind the first arrival, summed
    print(f"straggler      rank 1 sleeps 0.2 s before each of 6 steps; summed over the {when.shape[1]} collectives, the rank "
          f"that issued them latest: rank {int(late.argmax())}")


# --- the checkpoint interval: Young's rule against an exact solution and a simulation
def young(delta, M):
    return math.sqrt(2 * delta * M)


def first_order(tau, delta, M, R=0.0):
    """Share of time lost (Foundation Models, Module 20): saves, half an interval of work per failure, restarts."""
    return delta / tau + tau / (2 * M) + R / M


def exact(tau, delta, M, R=0.0):
    """The same costs with failures at random times (exponential gaps of mean M), which may also strike during
    saves and restarts: an interval of work and its save take M e^(R/M) (e^((tau+delta)/M) - 1) on average."""
    return 1 - tau / (M * math.exp(R / M) * math.expm1((tau + delta) / M))


def simulate(tau, delta, M, R, days, seed=0):
    """A job that needs `days` of training: save every tau, fail at random every M seconds on average, lose
    the work since the last save at each failure and spend R restarting. Returns the share of time lost."""
    rng = np.random.default_rng(seed)
    t, done, fail = 0.0, 0.0, rng.exponential(M)
    while done < days * 86400:
        if t + tau + delta <= fail:        # an interval of work and its save, uninterrupted
            t, done = t + tau + delta, done + tau
            continue
        t = fail                           # back to the last checkpoint
        while True:                        # restart, itself interruptible
            fail = t + rng.exponential(M)
            if t + R <= fail:
                t += R
                break
            t = fail
    return 1 - done / t


if __name__ == "__main__":
    M = 1296 * 3600 / 419                      # Llama 3 405B: 419 unexpected interruptions in 54 days
    print(f"interval       M = {M:,.0f} s; share of time lost: first order (Module 20), exact, simulated over 2,000 days")
    for delta, R, tau, label in ((2.43, 0, young(2.43, M), "save 2.43 s, at Young's interval"),
                                 (60, 0, young(60, M), "save 60 s, at Young's interval"),
                                 (60, 600, young(60, M), "save 60 s, restart 600 s, at Young's interval"),
                                 (60, 600, 1800, "save 60 s, restart 600 s, every 30 min")):
        print(f"               {label} ({tau / 60:.1f} min): {first_order(tau, delta, M, R):.2%}, {exact(tau, delta, M, R):.2%}, "
              f"{simulate(tau, delta, M, R, 2000):.2%}")
```
```output
the tiny model, 631,104 parameters, DDP on 4 ranks: 40 steps of 16 x 64 tokens, a checkpoint every 10 steps, the newest 3 kept
uninterrupted  loss at steps 10, 20, 30, 40: 8.53 7.80 7.55 7.57
attempt 0      from step 0, step 17 failed; the first report: rank 2, RuntimeError: injected fault: uncorrectable ECC error
               flight recorder, last collective: rank 0 #38 gloo:all_reduce scheduled | rank 1 #38 gloo:all_reduce scheduled | rank 2 #37 gloo:all_reduce completed | rank 3 #38 gloo:all_reduce scheduled
               no report, killed: none; resumes at the step-10 checkpoint: 7 steps lost
attempt 1      from step 10, step 33 failed; reports from ranks [0, 1, 2], a timeout after 5 s among them: True
               flight recorder, last collective: rank 0 #51 gloo:all_reduce scheduled | rank 1 #51 gloo:all_reduce scheduled | rank 2 #51 gloo:all_reduce scheduled
               no report, killed: [3]; resumes at the step-30 checkpoint: 3 steps lost
attempt 2      from step 30, finished step 40
recovered      50 steps computed for 40; weights equal the uninterrupted run's bit for bit: True; losses of steps 31-40 identical: True
               checkpoints on disk: step000020.pt step000030.pt step000040.pt
no discarded pass, 4 ranks from step 30: bit for bit False, largest difference below 1e-6: True
a node lost, 2 ranks from step 30: bit for bit False, weights within 1e-5: True, losses within 1e-5: True
straggler      rank 1 sleeps 0.2 s before each of 6 steps; summed over the 17 collectives, the rank that issued them latest: rank 1
interval       M = 11,135 s; share of time lost: first order (Module 20), exact, simulated over 2,000 days
               save 2.43 s, at Young's interval (3.9 min): 2.09%, 2.07%, 2.08%
               save 60 s, at Young's interval (19.3 min): 10.38%, 10.03%, 10.09%
               save 60 s, restart 600 s, at Young's interval (19.3 min): 15.77%, 14.75%, 14.83%
               save 60 s, restart 600 s, every 30 min (30.0 min): 16.80%, 15.75%, 15.88%
```
:::

第一次尝试的日志指向 rank 2。它完成了第 37 次集合通信，却没有发起第 38 次，rank 0、1、3 正在第 38 次集合通信中等待。重启后从第 10 步的检查点恢复，重做六个已经完成的步骤，再重试中断的第 17 步。第二次尝试中，rank 3 在第 33 步进入休眠。rank 0、1、2 在第 51 次集合通信中等待，直到 5 秒后超时。rank 3 一直没有报告，监督程序将它停止。第三次尝试从第 30 步恢复并完成。输出中所说的 50 步是尝试执行的步数，最终保留了 40 步。多出的 10 次尝试（7 次和 3 次）包括回滚的八个完整步骤和两个未完成的步骤，丢弃的预热传播另计。不能只凭这个次数推算损失的时间。

恢复后的权重与不间断运行的权重逐位相同，最后十步的损失也是如此。有两个细节有助于复现这次 CPU 运行。数据加载器的状态随检查点一起保存（模块 2）。另外，本配置下 DDP 在第一次迭代中把梯度放在一个桶里归约，然后按反向传播产生梯度的顺序重建它的桶（PyTorch 2.16 的 `nn/parallel/distributed.py`）。因此，重启后的第一步可能以不同的布局归约同样的梯度，舍入也可能与不间断运行的那一步不同。为了避免这一点，`train_worker` 在加载之后先做一次前向和反向传播，把梯度扔掉，并把数据加载器倒回去。不做这一步就恢复，权重会在最后几个比特上不同，差异小于 $10^{-6}$；能接受这一差异的作业可以跳过这次传播，但如果能要求完全相等，对恢复逻辑的测试就更严格。像丢失一个节点之后那样在两个 rank 上恢复，权重相差小于 $10^{-5}$：数据加载器抽取的仍是同样的全局 batch，但本地 batch 大小和求和顺序都变了。慢的 rank 也像上文所说的那样被找了出来：对每次集合通信，计算各 rank 相对最早发起者的延迟，再把 17 次的结果相加，rank 1 的总延迟最大。本例丢弃一次传播不会消耗模型随机数，也不更新运行统计量。若有 dropout 或带状态的层，还要恢复相关状态。

关于检查点间隔的几行输出给模块 20 的近似配上了数字。按 Llama 3 的故障率，对于一分钟的保存和十分钟的重启，保存、丢失的工作和重启三者的一阶和在 Young 间隔下为 15.77%，在模块 20 的 30 分钟间隔下为 16.80%（它的练习 20.2）。对随机到达、也可能发生在保存和重启期间的故障精确求解，同一个模型给出 14.75% 和 15.75%，而模拟完成 2,000 天有效训练所需的时间，结果与精确值相差不到 0.15 个百分点。在这里，一阶和把损失高估了约一个百分点，但练习 8.3 表明，Young 间隔的结果与精确最优只差千分之几个百分点：公式对代价的估计是粗略的，它对间隔的选择却不是。

```check
same(17 - 10, 7)
same(33 - 30, 3)
same(17 + (33 - 10) + (40 - 30), 50)
same(50 - 40, 7 + 3)
rounds(Rational(7 + 3, 2), "5")
for sim_, ex_ in (("2.08", "2.07"), ("10.09", "10.03"), ("14.83", "14.75"), ("15.88", "15.75")):
    holds(abs(Float(sim_) - Float(ex_)) < Float("0.15"))
holds(Float("0.9") < Float("15.77") - Float("14.75") < Float("1.1"))
holds(Float("0.9") < Float("16.80") - Float("15.75") < Float("1.1"))
```

除了模型曲线（模块 10），还应控制采样开销，按适当频率记录各 rank 的运行指标：步时间、等待数据的时间、每秒词元数和 MFU、PyTorch 张量的峰值内存（`torch.cuda.max_memory_allocated()`，自上次重置峰值起统计）、每次保存检查点的停顿时间和写入时间，以及重启次数。指标送进一个在作业结束后仍保留它们的指标存储：可以是 TensorBoard 事件文件，PyTorch 用 `torch.utils.tensorboard.SummaryWriter` 写出它们；也可以是 Prometheus 这样的时序数据库，Prometheus 可从 NVIDIA 的 [dcgm-exporter](https://github.com/NVIDIA/dcgm-exporter/blob/main/etc/default-counters.csv) 采集各 GPU 的健康指标：`DCGM_FI_DEV_XID_ERROR`，即 GPU 驱动报告的最近一次 XID 错误；温度；`DCGM_FI_DEV_ROW_REMAP_UNCORRECTABLE_TOTAL`，即发生不可纠正错误之后被重映射的内存行；PCIe 重放；以及 NVLink 吞吐量。告警只有附带相应的处置措施才值得设置。

| 告警 | 触发条件 | 处置 |
|---|---|---|
| 停滞 | 几个步时间内没有完成任何一步 | 读转储；用 `py-spy` 检查可疑的 rank |
| 变慢 | 每秒词元数远低于中位数 | 检查数据加载、频率和链路，再隔离故障硬件 |
| 发散 | 损失为非有限值或出现尖峰 | 保留现场，检查数据和优化器，再决定是否回滚（模块 10） |
| 重启 | 重启次数上升 | 对照主机和 rank 历史排查错误日志 |
| 检查点过旧 | 最新的检查点已超过两个间隔 | 检查写入程序和存储 |
| 磁盘 | 剩余空间不足三个检查点 | 释放或扩充存储 |
| GPU 健康 | 新的 XID 错误或行重映射 | 按集群的硬件故障分级流程处理 |

下面的 GPU 模板假定像上文那样启动新的代理。需要补入本次运行的参数解析器、模型与数据构建函数、检查点选择函数、模块 6 的两个检查点辅助函数以及核心训练步函数。`latest_complete` 除了检查完成标记，还应核对运行配置。脚本记录本地代理的重试次数。每次整体重启时该值都会归零，因此要另外保留调度器的尝试记录。

```python norun
# train.py: the CPU rehearsal's train_worker on GPUs, started by torchrun on every node; save_sharded and
# load_sharded are Module 6's. Supply parse_args, build, latest_complete and train_step.
import datetime
import os

import torch
import torch.distributed as dist
from torch.distributed.elastic.multiprocessing.errors import record
from torch.utils.tensorboard import SummaryWriter


@record                                               # the agent's error summary gets this rank's traceback
def main():
    args = parse_args()
    local_rank = int(os.environ["LOCAL_RANK"])        # set by torchrun, as are RANK and WORLD_SIZE
    torch.cuda.set_device(local_rank)
    attempt = int(os.environ["TORCHELASTIC_RESTART_COUNT"])
    # Fresh agents on each full retry. Do not prefix the store with an agent-local counter.
    dist.init_process_group("cpu:gloo,cuda:nccl",     # gloo for CPU tensors (async_save needs it), NCCL for GPU ones
                            timeout=datetime.timedelta(minutes=10),       # the NCCL default, written down
                            device_id=torch.device("cuda", local_rank))   # forms the NCCL communicator now:
                                                                          # can reveal network problems early
    print(torch.__version__, torch.version.cuda, torch.cuda.nccl.version(), "attempt", attempt)
    model, opt, loader, tc = build(args)                      # the 1B model under FSDP (Module 6); loader as in Module 2
    candidates = [latest_complete(args.checkpoints) if dist.get_rank() == 0 else None]
    dist.broadcast_object_list(candidates, src=0, device=torch.device("cpu"))
    newest = candidates[0]                            # all ranks load the same completed checkpoint
    start = load_sharded(newest, model, opt, loader) if newest else 0   # saved on any number of ranks
    group = dist.new_group(backend="gloo")            # the asynchronous saves' own group (Module 6)
    writer = SummaryWriter(args.logs) if dist.get_rank() == 0 else None
    pending = None
    for step in range(start, tc.steps):
        stats = train_step(model, opt, loader, tc, step)
        if writer:
            writer.add_scalar("loss", stats["loss"], step + 1)     # and grad norm, tokens/s, MFU, step time ...
        if (step + 1) % 1000 == 0:
            if pending is not None:
                pending.result()                      # the previous save must be complete before the next
            pending = save_sharded(f"{args.checkpoints}/step{step + 1:06d}", model, opt, loader, step + 1, group)
    if pending is not None:
        pending.result()
    if writer:
        writer.close()
    dist.destroy_process_group()


if __name__ == "__main__":
    main()
```

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations) 统计 Llama 3 的中断次数，列出检查点必须保存的内容，并推导 Young 间隔；[它的模块 12](../llm/module_12_ZH.html#memory) 统计每个参数的 16 字节，它们在检查点中变成 12 字节。[AI 系列模块 8](../ai/module_08_ZH.html#s11) 运营一次长时间的运行，从故障症状到恢复间隔再到需要盯着的指标，并[规划它的并行布局](../ai/module_08_ZH.html#s10)。[AI 系统，模块 7](../ai-systems/module_07_ZH.html#collectives) 定义集合通信，并[估算它们](../ai-systems/module_07_ZH.html#alpha-beta)在 [NVLink、PCIe 和 InfiniBand](../ai-systems/module_07_ZH.html#links) 上的代价，[它的模块 8](../ai-systems/module_08_ZH.html#communication) 把通信和重叠加进一个训练步。在本系列中，[模块 2](module_02_ZH.html#loader) 让数据加载器的位置成为检查点的一部分，模块 5 运行 DDP，模块 6 保存分布式检查点并对其重新分片，[模块 9](module_09_ZH.html#schedule) 规划本课所执行的检查点和风险登记表，模块 10 监视并引导运行本身。

## 练习 {#exercises}

:::: exercise 两个节点变成四个 {#ex-8-1} ★
1B 计划改到四个节点上，$W=32$，全局 batch 为 512 个序列，$b=16$。一步取多少个微批量？在 40% MFU 下一步需要多长时间？在 FSDP 下每块 GPU 持有多少训练状态、多少检查点数据？按反比关系从 Kokolis 等测得的 8 块 GPU 的 47.7 天出发，取未舍入的 $\delta=6.431993856$ s，Young 间隔是多少？在八个节点上会出什么问题？
::: solution
每个工作进程每步处理 $m=512/(16\times32)=1$ 个微批次。将全局批次所需的模型浮点运算量分摊给 32 块 GPU，一步耗时为
$$
\frac{1{,}048{,}576\times7{,}538{,}737{,}152}{32\times0.4\times989\times10^{12}}\approx0.624\ \mathrm{s}.
$$
每块 GPU 持有 $16N/32$ 字节（0.536 GB）的训练状态，写入 $12N/32$ 字节（0.402 GB）的检查点张量。估计的平均失效前时间为 $47.7\times8/32=11.925$ 天。将天换算成秒，代入保存时间，得到 Young 间隔
$$
\sqrt{2\times6.431993856\times11.925\times86{,}400}\approx3{,}641\ \mathrm{s}.
$$
即 1.01 小时，保存和丢失工作量的预计开销合计为 0.35%。在八个节点上，$W=64$，得到 $m=512/(16\times64)=\tfrac12$。此时每块 GPU 即使只处理一个含 16 个序列的微批次，也会超过全局批量。把微批量减半至 8 个序列，可使 $m=1$，但 GPU 执行的矩阵乘法规模会缩小。也可以增大全局批量，再重新检验学习率（模块 4）。
```check
same(Rational(512, 16*32), 1)
step32_ = 2**20*f2_/(32*P_*mfu_)
rounds(step32_, "0.624")
rounds(Rational(16*N2_, 32*10**9), "0.536")
rounds(Rational(12*N2_, 32*10**9), "0.402")
M32_ = Rational(477, 10)*86400*8/32
rounds(M32_/86400, "11.925")
rounds(sqrt(2*delta1b_*M32_), "3641")
rounds(sqrt(2*delta1b_*M32_)/3600, "1.01")
rounds(sqrt(2*delta1b_/M32_)*100, "0.35")
same(Rational(512, 16*64), Rational(1, 2))
same(Rational(512, 8*64), 1)
```
:::
::::

:::: exercise 为挂起等多久 {#ex-8-2} ★★
一个 1,024 块 GPU 的作业平均每 7.9 小时出一次故障，其中三分之一是挂起，只有集合通信的超时才能发现它们。假设超时后，PyTorch 2.16 的看门狗在中止进程前再等 15 s 让飞行记录器完成转储。用 NCCL 默认的 10 分钟超时时，作业有多大比例的时间花在等待检测挂起并处理转储上？用 2 分钟时呢？超时能设得多低，由什么决定？
::: solution
挂起平均每 $3\times7.9$ 小时出现一次，每次在重启开始之前要花掉超时时间再加 15 s。用 10 分钟时，这占 $\tfrac13\times615/28{,}440=0.72\%$ 的时间；用 2 分钟时，占 $\tfrac13\times135/28{,}440=0.16\%$。省下的 0.56 个百分点，约为在这个故障率下 1B 检查点在 Young 间隔时保存和丢失的工作所占 2.13% 的四分之一。但如果超时短于已发起的集合通信正常完成所需的时间，就可能误杀健康的作业。任何一个 rank 工作而其他 rank 等待的阶段都算在内：由一个 rank 写出的同步检查点（按 2 GB/s，完整的 1B 检查点需要 6.43 s）、只在 rank 0 上运行的评估、kernel 编译或创建通信器时缓慢的第一步。参照包括低频阶段在内的最长正常等待时间，给超时设置留出余量，并把长时间的单 rank 阶段移出训练循环。
```check
same(3*Rational(79, 10), Rational(237, 10))
rounds(Rational(1, 3)*(600 + 15)/M1024_*100, "0.72")
rounds(Rational(1, 3)*(120 + 15)/M1024_*100, "0.16")
rounds(Rational(1, 3)*(600 - 120)/M1024_*100, "0.56")
rounds(Rational(1, 3)*(600 - 120)/M1024_/sqrt(2*delta1b_/M1024_), "0.26")
same(600 + 15, 615)
same(120 + 15, 135)
same(M1024_, 28440)
```
:::
::::

:::: exercise 故障的精确代价 {#ex-8-3} ★★★
故障按泊松过程到达，相邻故障的间隔独立且服从均值为 $M$ 的指数分布，保存和重启期间同样如此。一个作业每完成 $\tau$ 的工作就保存一次，保存需要 $\delta$；故障之后，要花 $R$ 重启，然后从上一次保存处恢复工作。(a) 证明完成一个间隔的工作及其保存所需的期望时间为
$$
E=M e^{R/M}\bigl(e^{(\tau+\delta)/M}-1\bigr),
$$
因此长期损失的时间比例为 $1-\tau/E$。(b) 证明当 $\delta/\tau$、$\tau/M$ 和 $R/M$ 都很小时，$E/\tau\approx1+\delta/\tau+\tau/(2M)+R/M$，即模块 20 的一阶和。(c) 取模块 20 的 $\delta=60$ s、$R=600$ s 和 $M=1{,}296/419$ 小时，求出精确的最优 $\tau$，并把它损失的时间比例与 Young 间隔的比较。
::: solution
(a) 令 $s=\tau+\delta$。设 $X$ 是距下一次故障的时间，则一次最长为 $u$ 的尝试平均耗时 $\mathbb{E}[\min(X,u)]=\int_0^u e^{-t/M}\,dt=M(1-e^{-u/M})$。若重启失败，就要从头重启。由无记忆性，完成重启的期望时间 $D$ 满足 $D=M(1-e^{-R/M})+(1-e^{-R/M})D$，所以 $D=M(e^{R/M}-1)$。一次工作和保存均成功的概率是 $e^{-s/M}$。在失败条件下，尝试的平均耗时为 $\bar t=M-se^{-s/M}/(1-e^{-s/M})$，这是从尝试的平均耗时中减去成功情形的贡献 $s e^{-s/M}$，再除以失败概率得到的。失败后还要平均花 $D$ 重启，再花 $E$ 重试。因此
$$
\begin{aligned}
E={}&e^{-s/M}s+(1-e^{-s/M})\\
&\times\bigl(\bar t+M(e^{R/M}-1)+E\bigr),
\end{aligned}
$$
求解得 $Ee^{-s/M}=M(1-e^{-s/M})e^{R/M}$，这就是那个公式。每 $\tau$ 的工作平均要花 $E$ 的实际时间，所以损失的比例为 $1-\tau/E$；动手计算对 2,000 天的模拟与它相差约十分之一个百分点。
(b) 另假设 $\delta/\tau\ll1$。当 $x=s/M$ 和 $y=R/M$ 都很小时，$e^{y}(e^{x}-1)\approx(1+y)(x+x^2/2)\approx x+x^2/2+xy$，所以 $E/\tau\approx(s+s^2/(2M)+sR/M)/\tau\approx1+\delta/\tau+\tau/(2M)+R/M$，这里略去了 $\delta R/(\tau M)$ 之类的二阶项。因此，一阶和在一阶近似下是每单位有用工作的额外开销；模块 20 把它解读为占实际时间的比例，两者在一阶近似下相同。
(c) $R$ 只是把 $E$ 乘以 $e^{R/M}$，所以最优的 $\tau$ 使 $\tau/(e^{(\tau+\delta)/M}-1)$ 最大，此时 $e^{(\tau+\delta)/M}(1-\tau/M)=1$。等式左边在 $\tau>0$ 时严格递减，从大于 1 降到 $\tau=M$ 时的 0。因此目标函数的导数只变号一次，由正转负。取 $M\approx11{,}135$ s、$\delta=60$ s，方程的根为 $\tau\approx1{,}116$ s，即 18.6 分钟，而 Young 间隔为 1,156 s，即 19.3 分钟。损失的比例在精确最优处为 14.745%，在 Young 间隔处为 14.750%：精确最优间隔比 Young 间隔短 3.4%，损失只差 0.005 个百分点。一阶和在 Young 间隔处为 15.77%，把代价高估了约一个百分点，但对间隔的选择几乎完美。
```check
s_, M0_, R0_, E0_ = symbols("s_ M0_ R0_ E0_", positive=True)
tbar_ = M0_ - s_*exp(-s_/M0_)/(1 - exp(-s_/M0_))
sol_ = solve(Eq(E0_, exp(-s_/M0_)*s_ + (1 - exp(-s_/M0_))*(tbar_ + M0_*(exp(R0_/M0_) - 1) + E0_)), E0_)[0]
same(simplify(sol_ - M0_*exp(R0_/M0_)*(exp(s_/M0_) - 1)), 0)
x_, y_ = symbols("x_ y_")
same(expand(series(series(exp(y_)*(exp(x_) - 1), x_, 0, 3).removeO(), y_, 0, 2).removeO()), x_ + x_**2/2 + x_*y_ + x_**2*y_/2)
tt_ = symbols("tt_", positive=True)
Mx_ = Rational(1296*3600, 419)
topt_ = nsolve(exp((tt_ + 60)/Mx_)*(1 - tt_/Mx_) - 1, tt_, 1100)
rounds(topt_, "1116")
rounds(topt_/60, "18.6")
ty_ = sqrt(2*60*Mx_)
rounds(ty_, "1156")
rounds(ty_/60, "19.3")
lost_ = lambda t0_: 1 - t0_/(Mx_*exp(600/Mx_)*(exp((t0_ + 60)/Mx_) - 1))
rounds(lost_(topt_)*100, "14.745")
rounds(lost_(ty_)*100, "14.750")
holds(lost_(topt_) < lost_(ty_))
rounds((ty_ - topt_)/ty_*100, "3.4")
rounds((lost_(ty_) - lost_(topt_))*100, "0.005")
rounds((60/ty_ + ty_/(2*Mx_) + 600/Mx_)*100, "15.77")
rounds(Mx_, "11135")
```
:::
::::

## 自测 {#quiz}

```quiz
? DDP 作业的一个 rank 崩溃了。其他 rank 会怎样？`torchrun --max-restarts=3` 又会怎样？
- [ ] 其他 rank 以更少的 rank 继续运行，直到下一个检查点
- [x] 其他 rank 可能在集合通信中等待，直至连接断开、超时或代理介入。若仍能重试，代理就重启工作进程组，训练脚本需要自行重新加载检查点
- [ ] `torchrun` 只重启崩溃的那个 rank，它在当前步重新加入
> 在动手计算中，rank 0、1 和 3 在第 38 次集合通信中等待，而 rank 2 从未发起这次集合通信；重启从第 10 步的检查点恢复，重新计算了第 11 到 17 步。

? 一次挂起之后，三个 rank 的飞行记录器转储都结束于第 51 次集合通信，状态仍为 scheduled（已调度），第四个 rank 没有写出转储。你先检查哪个 rank？
- [ ] rank 0，它最先报告超时
- [ ] 三个中的任何一个，因为它们都超时了
- [x] 第四个，它可能没有到达第 51 次集合通信
> 超时的 rank 可能完全健康：它们是在等一个从未开始这次操作的同伴（Kokolis 等，2025）。若没有报告的 rank 仍在运行，可用 `py-spy dump` 查找阻塞位置。还应排查进程异常退出或转储文件丢失。

? 为什么 `save_atomic` 先写到一个临时名字，再重命名文件？
- [ ] 重命名让写入更快
- [x] 写到一半时崩溃只会留下临时文件，重启会忽略它，这次未写完的数据就不会替换完整的检查点
- [ ] `torch.load` 无法读取正在写入的文件
> 在同一个文件系统内，重命名一步就替换掉旧名字；DCP 对它最后写出的 `.metadata` 文件也是这样做的。
```
