---
title: Clusters and jobs
part: 2
minutes: 95
needs: this series' Modules 2 and 5; [Foundation Models, Module 20](../llm/module_20_EN.html); [Systems for AI, Modules 7](../ai-systems/module_07_EN.html) and [8](../ai-systems/module_08_EN.html), help
lead: Launch a run on a cluster with Slurm or Kubernetes, give it the container, network and storage it needs, and keep it running through crashed GPUs, hung collectives and slow nodes.
goals:
  - Launch a multi-node job with `sbatch` and `srun torchrun`, or with a Kubernetes JobSet, in a container that fixes PyTorch, CUDA and NCCL together, and set the NCCL and PyTorch variables that decide how it communicates and how it fails
  - Size what the job asks of storage: the 1B plan's estimated checkpoint payload is 12.86 GB, 6.43 s of writing at 2 GB/s, against 1.68 MB/s of training data on 16 GPUs
  - Recover from a crash and a hang at the last checkpoint, find the rank a hang waits for and the rank that straggles, and set the interval with Young's rule: about 10 minutes for the 1B checkpoint on a job that fails every 7.9 hours, as 1,024-GPU jobs did in Meta's clusters
---

Module 9 plans a run on one 8-GPU node. This lesson tackles what it takes to launch and recover a job on a cluster. A job is a set of processes, one per GPU, on machines a scheduler hands out. They must find each other and agree on their ranks, run the same software, reach each other over the fastest network the machines have, and read and write shared storage. Then they must keep going. A single GPU, link or process failure can halt a synchronous run, and [Foundation Models, Module 20](../llm/module_20_EN.html#operations) counted how often that happens at scale: [419 unexpected interruptions](https://arxiv.org/abs/2407.21783) in 54 days of Llama 3 405B's pretraining. So the engineering has two halves, a launch that is correct and a recovery that is automatic, quick and exact. The configurations below are templates. Adapt the image, mounts, network settings and failure policy to the cluster. The compute block rehearses the recovery on four CPU processes: it crashes one rank and hangs another, recovers from the last checkpoint each time and compares the final weights bit for bit with an uninterrupted run, names the rank a hang waits for and the rank that straggles from PyTorch's flight recorder, and checks Module 20's interval arithmetic against an exact solution and a simulation.

## Launching a job {#launch}

Every process of a distributed PyTorch job needs four facts: its global rank, the world size $W$, its local rank on its machine (which GPU to use), and the address of a **rendezvous**, the meeting point where the processes exchange addresses before their first collective. `torchrun` supplies them. Started once on each node, it joins a rendezvous with the `torchrun`s of the other nodes, then starts `--nproc-per-node` worker processes and sets `RANK`, `LOCAL_RANK`, `WORLD_SIZE`, `MASTER_ADDR` and `MASTER_PORT` in each one's environment, where `init_process_group` can read the global rank, world size and worker bootstrap address. Application code typically reads the local rank to select a GPU (PyTorch 2.16's [`torch/distributed/run.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/run.py)). In the default single-role setup with identical nodes, global ranks are numbered node by node, so a worker's rank is its node's rank in the rendezvous times the workers per node, plus its local rank. With `--rdzv-backend=c10d`, which `torchrun`'s documentation recommends, the rendezvous is a key–value store that one `torchrun` starts at `--rdzv-endpoint`, on port 29400 unless another is given. The default `static` backend uses `--master-addr`, `--master-port` and `--node-rank` instead and cannot change who is in the job. `torchrun` is also the job's first line of recovery, the subject of the third section. The scheduler's part is to allocate whole nodes and start one `torchrun` on each. The agents' rendezvous endpoint and the address passed to workers for process-group initialisation can differ.

On Slurm, a batch script requests nodes with [`sbatch`](https://slurm.schedmd.com/sbatch.html) and starts `torchrun` on each with [`srun`](https://slurm.schedmd.com/srun.html). The `--container-*` options come from NVIDIA's [pyxis](https://github.com/NVIDIA/pyxis) plugin. Set `TRAIN_IMAGE` to a shared image containing the pinned software. Run from a shared directory holding the training program and configuration. The script retries the whole step, with fresh agents and a distinct rendezvous ID each time.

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

`--ntasks-per-node=1` starts one `torchrun` per node, and `torchrun` starts the eight workers. A script can instead let `srun` start one task per GPU, with `--ntasks-per-node=8`, and take the ranks from `SLURM_PROCID` and `SLURM_LOCALID`; enroot's optional PyTorch hook, which a cluster's administrators can install for pyxis, sets `RANK`, `LOCAL_RANK`, `WORLD_SIZE`, `MASTER_ADDR` and `MASTER_PORT` from them in PyTorch containers. `--exclusive` gives the job every CPU and GPU of its nodes but only the memory it asks for, and `--mem=0` asks for all of it. The script picks the first host in `SLURM_JOB_NODELIST` as the rendezvous endpoint. This does not pin global rank 0 to it. `--kill-on-bad-exit=1` ends the step as soon as any task exits with an error, rather than leaving the other nodes waiting. `--requeue` lets Slurm start the script again from its beginning, under the same job ID, after a node failure, and `SLURM_RESTART_COUNT` counts those restarts; so `train.py` resumes from the newest complete checkpoint whenever one exists. Pyxis imports the image on every node when the step starts; its documentation suggests a first step that only creates a named container on every node, `srun --container-image=... --container-name=pretrain true`, which later steps reuse with `--container-name=pretrain`.

On Kubernetes the same job is a set of pods that need coordinated failure handling and restarts. JobSet, from the Kubernetes project's `kubernetes-sigs` organisation, provides that: it manages a group of Jobs as a unit, with stable host names and one failure policy, and in this example recovers from a failed Job by recreating all of them; without a failure policy, any failed Job fails the whole JobSet (its README). Kubeflow Trainer's `TrainJob` is built on it (its controller creates a JobSet from a runtime template), and the older `PyTorchJob` of Kubeflow's Training Operator v1 reaches end of life on [4 June 2027](https://trainer.kubeflow.org/en/latest/legacy-v1/installation.html) (Kubeflow Trainer's documentation, December 2026). The fields below are from JobSet's [`v1alpha2`](https://jobset.sigs.k8s.io/docs/reference/jobset.v1alpha2/) API source and its examples. Use a real image containing the program and configuration in `/workspace` in place of the example registry entry, and provision the data and checkpoint claims with multi-node access. The checkpoint volume must support concurrent writes.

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

JobSet provides DNS hostnames of the form `<jobset>-<replicated job>-<job index>-<pod index>.<subdomain>`, with the JobSet name as the default subdomain. This lets the workers find the first pod before it is ready. With `Never` and `backoffLimit: 0`, an ordinary training-process failure fails the Job and triggers the JobSet policy. Neither the manifest nor DNS guarantees simultaneous scheduling. Ensure capacity for both pods and allow traffic for the rendezvous and worker connections. A small `/dev/shm` can limit NCCL's shared-memory transport. A memory-backed `emptyDir` increases the available space within the pod's memory budget. [Recent NCCL versions](https://docs.nvidia.com/deeplearning/nccl/archives/nccl_2297/user-guide/docs/troubleshooting.html) can also use cuMem host allocations on compatible systems.

A **container image** fixes the software. PyTorch is compiled against one CUDA version and ships with the NCCL it was built for: the default Linux wheel for `pip install torch==2.16.0` on PyPI depends on CUDA 13.2.2's libraries, cuDNN 9.28.1.4 and NCCL 2.32.3 (the package's requirements on PyPI). NVIDIA's NGC images, such as `nvcr.io/nvidia/pytorch:26.04-py3`, named by year and month, carry NVIDIA's own build of PyTorch with its CUDA libraries and its own `libnccl`. [NVIDIA's release notes](https://docs.nvidia.com/deeplearning/frameworks/pytorch-release-notes/rel-26-04.html) list a PyTorch 2.12 development build for that image. Use a separate 2.16 image for this course's APIs. What an image cannot bring is the GPU driver. The NVIDIA Container Toolkit, which runs GPU containers, needs the driver installed on the host but no CUDA toolkit there, and makes the host's driver libraries, such as `libcuda.so`, visible inside the container (its README and source). The host's driver must therefore support the image's CUDA version; an image built for a newer CUDA can carry forward-compatibility libraries in `/usr/local/cuda/compat`, for supported driver and hardware combinations. So every node of a job runs one image, preferably pinned by digest because tags can move, and `train.py` logs `torch.__version__`, `torch.version.cuda` and `torch.cuda.nccl.version()` when it starts, so that a log always says what ran. Containers limit shared memory under Docker too, and NCCL's troubleshooting guide asks for `--shm-size=1g --ulimit memlock=-1` there.

::: example The 1B plan on two nodes
Module 9's 1B plan used one node: $W=8$ GPUs, micro-batches of $b=16$ sequences and $m=4$ of them per step, for $B=bmW=512$ sequences of 2,048 tokens. On two nodes `torchrun` starts eight workers on each, $W=16$, and local rank 3 on the node assigned group rank 1 has global rank $8\times1+3=11$. To keep the global batch, and with it the learning rate and schedule, each step now takes $m=512/(16\times16)=2$ micro-batches. At 40% MFU, with $P$ the peak FLOP/s per GPU and $f$ the FLOPs per token, a step takes $BTf/(W P\,\text{MFU})=1.249$ s instead of 2.498, and the 191,000 steps take 66.26 hours instead of 132.52: the same 1,060.2 GPU-hours, assuming unchanged MFU and ignoring evaluations, saves and restarts. Under FSDP each GPU now holds $16N/16=N$ bytes of training state, 1.07 GB.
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

## The network and the storage {#network}

Inside the H100 SXM node modelled here, eight GPUs connect through NVLink and NVSwitch at about 450 GB/s each way per GPU. Between nodes, a 400 Gb/s network card per GPU gives a nominal 50 GB/s ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#links)). `nvidia-smi topo -m` prints the connectivity of GPUs, network cards and processors. NCCL distinguishes NVL (NVLink), PIX (a single PCIe switch), PXB (multiple switches without a host bridge), PHB (a host bridge) and SYS (a link between NUMA nodes). [NCCL's distance settings](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html) limit how far to allow peer-to-peer GPU communication (`NCCL_P2P_LEVEL`) and direct network-card access to GPU memory (`NCCL_NET_GDR_LEVEL`, GPUDirect RDMA). NVL applies to GPU peers. Choosing PHB or SYS permits paths up to that distance without forcing traffic onto them.

High-performance training clusters often send traffic over InfiniBand, or over Ethernet with RDMA (RoCE, RDMA over Converged Ethernet). Llama 3 405B trained on RoCE and the smaller Llama 3 models on InfiniBand, both with 400 Gb/s between GPUs. Its RoCE cluster is a three-layer Clos network: 16 GPUs per rack under one top-of-rack switch, 192 racks per pod of 3,072 GPUs with full bisection bandwidth, and eight pods joined with a 1:7 oversubscription at the top, so the parallel layout and the scheduler were made aware of the topology, to keep as much traffic as possible inside pods (Grattafiori and others, 2024). A network can also be built as **rails**: each network card of a node connects to a different switch, so that card $i$ of every node shares switch $i$, the $i$-th rail. NCCL's documentation describes this design, and NCCL tries to keep a ring's traffic between nodes on cards of the same index for it; `NCCL_CROSS_NIC` (default 2) says how strictly. The variables that matter most are few (NCCL's documentation, version 2.32):

| Variable | Use |
|---|---|
| `NCCL_DEBUG` | `WARN` for errors; `INFO` to see what NCCL chose |
| `NCCL_DEBUG_SUBSYS` | Which parts `INFO` covers |
| `NCCL_DEBUG_FILE` | One log file per process |
| `NCCL_SOCKET_IFNAME` | Which IP interfaces to use |
| `NCCL_IB_HCA` | Which RDMA cards and ports to use |
| `NCCL_TOPO_DUMP_FILE` | Writes the detected topology as XML |

With `NCCL_DEBUG=INFO` logs can show NCCL's version, the network it chose ("Using network IB") and each channel's transport, such as `via NET/Socket` when it has fallen back to TCP. `NCCL_DEBUG_SUBSYS` defaults to `INIT,BOOTSTRAP,ENV`; adding `NET` or `GRAPH` shows the network and the topology search. `NCCL_DEBUG_FILE` takes `%h` for the host and `%p` for the process in the file name. Include both so ranks do not overwrite each other's logs. `NCCL_SOCKET_IFNAME` and `NCCL_IB_HCA` take lists of name prefixes, `^` to exclude and `=` for exact names; without `=`, `mlx5_1` also matches `mlx5_10` to `mlx5_19`. By default NCCL prefers interfaces named `ib*` and avoids `docker*` and `lo`, and its networking guide warns that an interface which is up but cannot reach the other nodes may make NCCL fail during initialisation, or hang; use `NCCL_SOCKET_IFNAME` to select a reachable interface. A cluster's network is tested before a long run with NVIDIA's nccl-tests, for example `all_reduce_perf -b 8 -e 8G -f 2 -g 1`, which all-reduces messages from 8 bytes to 8 GiB, doubling each time, started with `mpirun` on all the job's nodes. It reports an algorithm bandwidth, size over time, and a **bus bandwidth** that corrects for the number of ranks $n$, so that it can be compared with the hardware's: for an all-reduce
$$
\text{busbw}=\text{algbw}\cdot\frac{2(n-1)}{n},
$$
the factor being the ratio of bytes sent to buffer size for a ring (nccl-tests' [`PERFORMANCE.md`](https://github.com/NVIDIA/nccl-tests/blob/master/doc/PERFORMANCE.md)). This normalisation is most useful with large messages on a homogeneous fabric. On a hierarchical topology, compare against a measured baseline for that layout.

PyTorch's side of the communication is set in `init_process_group` and a few variables. Its `timeout` is how long a collective may take before PyTorch gives up on it: 10 minutes for NCCL and 30 for other backends by default. In PyTorch 2.16 the `nccl` backend of the open-source build is a new implementation, [`ProcessGroupNCCL2`](https://github.com/pytorch/pytorch/blob/main/torch/csrc/distributed/c10d/nccl2/ProcessGroupNCCL.cpp); check `distributed_c10d.py` in the installed version before relying on older monitoring settings such as `TORCH_NCCL_HEARTBEAT_TIMEOUT_SEC` and `TORCH_NCCL_ENABLE_MONITORING`. Its watchdog periodically checks outstanding collectives. On the standard watchdog failure path, `TORCH_NCCL_ASYNC_ERROR_HANDLING=3` runs the abort hooks, which write the flight recorder's dump, waits `TORCH_NCCL_WAIT_TIMEOUT_DUMP_MILSEC` (15 s by default) for the dump, and aborts the process, so that `torchrun` sees the failure; `torchrun` itself passes its workers 1 unless the variable is set (2.16's [`local_elastic_agent.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/elastic/agent/server/local_elastic_agent.py)), so the job script sets it. With `TORCH_NCCL_BLOCKING_WAIT=1` there is no watchdog, and the `wait()` on a collective raises an exception after the timeout instead. The **flight recorder** keeps the last entries of every process's collectives in a ring buffer, 2,000 by default (`TORCH_FR_BUFFER_SIZE`, or the older `TORCH_NCCL_TRACE_BUFFER_SIZE`; 0 turns it off), each with its sequence number, operation, sizes, state and times; in 2.16 it records gloo's collectives too, which the compute block uses. On a watchdog abort, a process can dump it to a file named `TORCH_FR_DUMP_TEMP_FILE` followed by its rank, by default under `~/.cache/torch/`, and `torchfrtrace` merges the dumps to help identify the earliest disagreement. A process that exits abruptly may leave no dump.

Storage serves two streams of very different size. Training data arrive at the rate the GPUs consume tokens, 2 bytes per token in Module 2's `uint16` files: megabytes a second. Checkpoints are written in bursts of gigabytes, and every GPU waits for the burst unless the save is asynchronous. `torch.distributed.checkpoint.async_save` first copies the state to host memory, then writes it from a background thread (or process, with `async_checkpointer_type=AsyncCheckpointerType.PROCESS`) while training continues; it needs a CPU backend in the process group, which `init_process_group("cpu:gloo,cuda:nccl")` provides, and returns a future. Wait for it before the next save to limit memory and surface any errors. With the default filesystem writer in a fresh directory, each rank writes its own shards and a coordinator then writes a `.metadata` file, under a temporary name renamed into place, so a checkpoint folder without `.metadata` is incomplete. Module 6 builds distributed checkpoints and reshards them. At scale, storage is engineered for the bursts: Llama 3's storage served 2 TB/s sustained and 7 TB/s at peak, its GPUs saved between 1 MB and 4 GB each, and the bursts saturated it for short periods; OPT-175B's checkpoint was 1.6 TB in 992 files of about 1.7 GB, and downloads of it that hung on restarts delayed recovery further ([OPT's progress notes in the metaseq repository](https://github.com/facebookresearch/metaseq/blob/main/projects/OPT/chronicles/27_percent_update.md)).

::: example What the 1B plan asks of storage
Module 9 estimates 12 bytes per parameter for weights and moments, counting tied weights once and ignoring metadata: $12\times123{,}587{,}328$ bytes, 1.48 GB, for the 124M model and $12\times1{,}071{,}998{,}976$, 12.86 GB, for the 1B model, written in 0.74 s and 6.43 s at an assumed 2 GB/s. On 16 GPUs under FSDP each rank writes its own shard of 0.804 GB. A lower bound on the staging pause for an asynchronous save comes from copying to host memory, which over PCIe 5.0's 64 GB/s takes at least 12.6 ms per GPU. Saving every 1,000 steps, every 20.8 minutes on two nodes, the job writes an average of 69.2 checkpoints a day, 0.89 TB, of which it keeps three, 38.6 GB. The data stream is tiny beside it: 16 GPUs consume $16\times52{,}476$ tokens a second, 1.68 MB/s, 145 GB a day, and the 124M plan's 8 GPUs consume 7.41 MB/s. These are logical data rates. Random reads, caching and prefetch affect actual storage traffic. Module 6's duplicate embedding adds about 412 MB per checkpoint.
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

## Keeping the job alive {#alive}

After one rank dies, peers can wait in a collective until the connection closes, the operation times out or an agent stops them. [Kokolis and others (2025)](https://kokolis2.web.engr.illinois.edu/pubs/Reliability_HPCA2025.pdf) point out the diagnostic trap. A rank that reports a timeout can be healthy and waiting for another rank that is stuck, say, loading data. The `torchrun` elastic agent checks its workers every `--monitor-interval` seconds (0.1 by default). If a worker fails and retries remain, the agent stops its local worker group, rejoins the rendezvous and starts new workers. The retry limit is `--max-restarts`, by default 0. A membership change can also restart another agent's workers without consuming that agent's retry budget (see [`_invoke_run`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/elastic/agent/server/api.py)). Ranks can change. The training script must load a complete checkpoint. Decorating the entry point with `torch.distributed.elastic.multiprocessing.errors.record` helps the agent report workers' Python tracebacks and identify the earliest recorded error.

`TORCHELASTIC_RESTART_COUNT` reflects the local agent's retry budget. It can differ across nodes and is unsafe as a shared store prefix. Earlier two-process CPU trials saw gloo restart failures consistent with stale peer addresses in a reused agent store (see [`rendezvous.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/rendezvous.py)). A single agent could separate those attempts with a prefix. The multi-node templates here instead launch fresh agents for each full retry. The Slurm loop makes up to four attempts per allocation, while the JobSet controller recreates the Job. Neither template enables in-agent retries.

The rendezvous has its own heartbeats. Each agent renews a keep-alive every 5 seconds, and one that misses 3 in a row, a nominal 15 seconds, can be declared dead on the next state check; a rendezvous must complete within `join_timeout`, 600 seconds by default, and waits `last_call_timeout`, 30 seconds, for latecomers if the minimum number of nodes has arrived but the maximum has not (2.16's [`dynamic_rendezvous.py`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/elastic/rendezvous/dynamic_rendezvous.py)). With `--nnodes=2:4` the job is **elastic**: it runs on any number of nodes from 2 to 4, and if the rendezvous survives and enough nodes and retries remain, the remaining agents can form a smaller group with a new `WORLD_SIZE`. Module 2's loader draws the whole global micro-batch before slicing. To preserve the same batches, fix that size and ensure it divides evenly across every allowed world size. For example, 256 sequences split across 16 or 32 ranks, but not 24. A fixed 512-sequence step cannot divide evenly across 24 ranks either.

`torchrun` restarts processes in place, on the same nodes, which can clear transient faults but not a broken GPU. Replacing a node is the scheduler's job: Slurm's `--requeue`, JobSet's `failurePolicy`, and health checks that drain a bad node before the next attempt lands on it. Kokolis and others call periodic health checks the first line of defence, because a bad node that stays schedulable fails one job after another. OPT-175B's team, on 992 A100s, met at least 35 manual restarts and cycled out over 100 hosts in two months, and estimated 70 or more automatic restarts besides; at each manual restart they ran diagnostics, cordoned off the flagged nodes and resumed from the last checkpoint ([Zhang and others, 2022](https://arxiv.org/abs/2205.01068)). Their published progress notes add what they had to build: scripts to replace nodes, GPU burn-in tests to find memory errors, automated InfiniBand tests, and monitoring of the training log. A checkpoint a restart can trust is written atomically: to a temporary name, then renamed, so that a crash in mid-write leaves a file the restart ignores rather than a truncated one it loads ([AI Module 8](../ai/module_08_EN.html#s11)). The compute block's `save_atomic` does that, and DCP's `.metadata` rename does the same for distributed checkpoints. Use a new directory per checkpoint. Publishing a name atomically does not by itself guarantee durability after power loss or validate the file's contents.

A **hang** may produce no error until an outstanding collective times out. If no collective is outstanding, even that timeout may never fire. Track progress separately. Llama 3's team used the flight recorder to diagnose hangs and slow collectives at scale (Grattafiori and others, 2024). Compare the same process group across ranks. If several stop at one collective, start with ranks whose last recorded collective is earlier, or whose dump is missing. A missing dump is a clue, not proof. On a live suspect rank, `py-spy dump --pid` with the process ID can show Python thread stacks, subject to [debugging permissions](https://github.com/benfred/py-spy#how-do-i-run-py-spy-in-kubernetes) such as `SYS_PTRACE`. A **straggler** is a rank that makes progress slowly, perhaps because of a throttled GPU or degraded link. Synchronous step times alone seldom identify it. Compare collective issue times across ranks, accounting for clock offsets across machines. These timestamps record host-side events, not necessarily GPU start times.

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

[Foundation Models, Module 20](../llm/module_20_EN.html#operations) models a save taking $\delta$ after every $\tau$ of useful work. Assume a failure every $M$ on average, losing roughly half an interval and costing $R$ to restart. To first order, the fraction of time lost is $\delta/\tau+\tau/(2M)+R/M$. The first two terms balance at Young's interval $\tau^*=\sqrt{2\delta M}$, where their sum is $\sqrt{2\delta/M}$. The restart term $R/M$ does not depend on the interval in this approximation.

::: example How often the 1B plan should save as the job grows
Kokolis and others measured a mean time to failure (MTTF) of 47.7 days for 8-GPU jobs and 7.9 hours for 1,024-GPU jobs, and found it falling in inverse proportion to the number of GPUs, most consistently from 32 GPUs up. Using that rough scaling for planning gives a two-node estimate of $47.7\times8/16=23.85$ days. With the 1B checkpoint written in $\delta=6.431993856$ s, Young's interval is 5,149 s, 1.43 hours, and saves and lost work cost 0.25% of the time. On a job of 1,024 GPUs, failing every 7.9 hours, the same checkpoint should be saved every 605 s, about 10 minutes, at a cost of 2.13% before restarts.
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
The defaults use the illustrative Llama 3 405B scenario from Foundation Models, Module 20: a save of 2.43 s, a failure every 3.09 hours and restarts of 10 minutes. At the hourly interval it starts from, lost work costs 16.2% of the time and restarts 5.4%. Including saves, the total is 21.6%; at Young's interval, 233 s, the total falls to 7.5%, most of it restarts, which no interval reduces. Enter the 1B checkpoint's 6.43 s with 7.9 hours between failures, then shorten the restart: which term dominates now?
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

::: compute A crash, a hang and a straggler, recovered
Train the tiny model with DDP on four CPU processes for 40 steps, with a checkpoint every 10 steps, once without faults. Then run it again under a supervisor that models `torchrun --max-restarts=3` on one host: rank 2 raises an error in step 17 of the first attempt, rank 3 hangs in step 33 of the second, and every attempt resumes from the newest checkpoint. Compare the recovered weights with the uninterrupted run's; resume once without the discarded pass described below and once on two ranks; slow one rank down and find it from the flight recorder; and check Module 20's interval arithmetic against an exact solution and a simulation. The first block is the project's data code, unchanged. The second is its model and training code without `generate`, `train` and `evaluate`, which this run does not use. The third holds the project's `to_numpy` and `free_port` and a changed `launch`: it sets the collective timeout, reports each failing rank's step, error and last collective from the flight recorder, stops any ranks still silent after a grace period following the first failure, as `torchrun` stops a failed group, and raises `JobFailed`, naming the earliest reporting rank when one is available; the core's version waited forever for a rank that hangs. Importing `torch._dynamo` before launch lets Linux workers inherit the import. On macOS each worker imports the module afresh. The set of peers that have time to report can differ. For example, on macOS we received only rank 2's report on the first attempt. The failing step and the recovery checkpoint stayed the same. The fourth is the experiment: `save_atomic`, `latest_checkpoint`, a `train_worker` that resumes from the newest checkpoint and can inject faults, the supervisor `run_with_restarts`, the straggler run and the interval arithmetic. It reads the flight recorder's entries through a private function, `torch._C._distributed_c10d._dump_fr_trace_json`, because gloo, unlike NCCL, has no abort hooks and so writes no dump file when a collective fails. These are injected Python errors and sleeps. The supervisor handles the illustrated failures, but a job in which every process stops before any collective also needs an external progress timeout. Sequence numbers, the order of reports and the last digits of results may vary.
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

The first attempt's log points to rank 2. It completed collective 37 but never issued 38, where ranks 0, 1 and 3 were waiting. The restart resumed at the step-10 checkpoint, repeating six completed steps and retrying the interrupted step 17. In the second attempt rank 3 slept in step 33. Ranks 0, 1 and 2 waited in collective 51 until the 5-second timeout. Rank 3 never reported and the supervisor stopped it. The third attempt resumed at step 30 and finished. The output counts 50 step attempts for 40 committed steps. The 10 extra attempts (7 and 3) comprise eight completed steps rolled back and two partial steps. The discarded warm-up passes are separate. This count alone does not tell us the time lost.

The recovered weights equal the uninterrupted run's bit for bit, and so do the losses of the last ten steps. Two details help reproduce this CPU run. The loader's state travels in the checkpoint (Module 2). In this configuration DDP reduces the gradients of its first iteration in a single bucket, then rebuilds its buckets in the order in which the backward pass produces gradients (PyTorch 2.16's `nn/parallel/distributed.py`). The first step after a restart can therefore lay out gradients differently and round differently from the uninterrupted run's step. To prevent that, `train_worker` spends one discarded forward and backward pass after loading, its gradients thrown away and the loader rewound. Resumed without it, the weights differ in the last bits, by less than $10^{-6}$; a job that tolerates this may skip the pass, but a test of the resume logic is sharper when it can demand equality. Resumed on two ranks, as after losing a node, they differ by less than $10^{-5}$: the loader still draws the same global batches, but local batch sizes and summation order change. The slow rank was found as described: over the 17 collectives, rank 1 had the largest sum of issue-time delays relative to the earliest rank for each operation. A discarded pass is safe here because it consumes no model randomness and does not update running statistics. For dropout or stateful layers, restore any such state as well.

The interval lines put numbers on Module 20's approximation. With Llama 3's failure rate, the first-order sum of saves, lost work and restarts gives 15.77% at Young's interval for a one-minute save and ten-minute restarts, and 16.80% at Module 20's 30-minute interval (its Exercise 20.2). Solved exactly for failures that arrive at random, which may also strike during saves and restarts, the same model gives 14.75% and 15.75%, and the simulation of 2,000 days of useful work lands within 0.15 percentage points of the exact values. The first-order sum overstates the loss by about a point here, and Exercise 8.3 shows that Young's interval is nonetheless within a few thousandths of a point of the exact optimum: the formula's estimate of the cost is rough, its choice of interval is not.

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

Alongside model curves (Module 10), collect operational metrics per rank at a cadence that limits overhead: the step time, the time spent waiting for data, tokens per second and MFU, peak PyTorch tensor allocations (`torch.cuda.max_memory_allocated()` since the most recent peak reset), the pause and the write time of each checkpoint, and the restart count. Metrics go to a store that keeps them beyond the job: TensorBoard event files, which PyTorch writes with `torch.utils.tensorboard.SummaryWriter`, or a time-series database such as Prometheus, which can scrape GPU metrics from NVIDIA's [dcgm-exporter](https://github.com/NVIDIA/dcgm-exporter/blob/main/etc/default-counters.csv): `DCGM_FI_DEV_XID_ERROR`, the last XID error the GPU's driver reported; temperatures; `DCGM_FI_DEV_ROW_REMAP_UNCORRECTABLE_TOTAL`, memory rows remapped after uncorrectable errors; PCIe replays; and NVLink throughput. An alert is worth having only with an action attached.

| Alert | Fires when | Action |
|---|---|---|
| Stalled | No step for several step times | Read the dumps; `py-spy` the suspect |
| Slow | Tokens/s well below the median | Check loading, clocks and links before isolating faulty hardware |
| Diverging | Loss non-finite or spiking | Preserve evidence and check the data and optimiser before rollback (Module 10) |
| Restarting | Restart count rising | Correlate error logs with host and rank history |
| Stale checkpoint | Newest one older than two intervals | Check the writer and storage |
| Disk | Room for under three checkpoints | Free or extend storage |
| GPU health | New XID error or row remap | Follow the site's hardware triage procedure |

This GPU template assumes fresh agents as above. Supply the run's argument parser, builder and checkpoint selector, Module 6's two checkpoint helpers and the core training step. `latest_complete` should check the run configuration as well as the completion marker. The script logs the local agent's retry count. Under full relaunches it starts at zero again, so keep the scheduler's attempt history separately.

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

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 20](../llm/module_20_EN.html#operations) counts Llama 3's interruptions, lists what a checkpoint must hold and derives Young's interval; [its Module 12](../llm/module_12_EN.html#memory) counts the 16 bytes per parameter that become 12 in a checkpoint. [AI Module 8](../ai/module_08_EN.html#s11) operates a long run, from symptoms to a recovery interval and the metrics to watch, and [plans its parallel layout](../ai/module_08_EN.html#s10). [Systems for AI, Module 7](../ai-systems/module_07_EN.html#collectives) defines the collectives and [costs them](../ai-systems/module_07_EN.html#alpha-beta) over [NVLink, PCIe and InfiniBand](../ai-systems/module_07_EN.html#links), and [its Module 8](../ai-systems/module_08_EN.html#communication) adds communication and overlap to a step. In this series, [Module 2](module_02_EN.html#loader) makes the loader's position part of the checkpoint, Module 5 runs DDP, Module 6 saves and reshards distributed checkpoints, [Module 9](module_09_EN.html#schedule) plans the checkpoints and the risk register this lesson acts on, and Module 10 watches and steers the run itself.

## Exercises {#exercises}

:::: exercise Two nodes become four {#ex-8-1} ★
The 1B plan moves to four nodes, $W=32$, with the global batch of 512 sequences and $b=16$. How many micro-batches does a step take, how long is a step at 40% MFU, and how much training state and checkpoint does each GPU hold under FSDP? Using inverse scaling from Kokolis and others' 47.7 days for 8 GPUs and the unrounded $\delta=6.431993856$ s, what is Young's interval? What goes wrong on eight nodes?
::: solution
Each worker processes $m=512/(16\times32)=1$ micro-batch per step. Dividing the model FLOPs for that batch across all 32 GPUs gives
$$
\frac{1{,}048{,}576\times7{,}538{,}737{,}152}{32\times0.4\times989\times10^{12}}\approx0.624\ \mathrm{s}.
$$
Each GPU holds $16N/32$ bytes (0.536 GB) of training state and writes $12N/32$ bytes (0.402 GB) of checkpoint tensors. The estimated mean time to failure is $47.7\times8/32=11.925$ days. Substituting the save time and converting days to seconds gives Young's interval
$$
\sqrt{2\times6.431993856\times11.925\times86{,}400}\approx3{,}641\ \mathrm{s}.
$$
That is 1.01 hours, with an estimated 0.35% cost for saving and lost work. On eight nodes, $W=64$ gives $m=512/(16\times64)=\tfrac12$. Even one micro-batch of 16 sequences per GPU would exceed the global batch. Halving the micro-batch to 8 restores $m=1$ but gives the GPUs smaller matrix products. Alternatively, increase the global batch and check the learning rate again (Module 4).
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

:::: exercise How long to wait for a hang {#ex-8-2} ★★
A job of 1,024 GPUs fails every 7.9 hours on average, and a third of its failures are hangs, which only the collective timeout detects. Assume the PyTorch 2.16 watchdog abort path waits a further 15 s for the flight recorder's dump before it aborts. What share of the job's time goes to waiting for hang detection and dump handling with NCCL's default timeout of 10 minutes, and with 2 minutes? What sets how low the timeout can go?
::: solution
On average, hangs occur every $3\times7.9$ hours, and each costs the timeout plus 15 s before the restart begins. With 10 minutes that is $\tfrac13\times615/28{,}440=0.72\%$ of the time; with 2 minutes, $\tfrac13\times135/28{,}440=0.16\%$. The saving, 0.56 points, is about a quarter of the 2.13% that saves and lost work cost at Young's interval for the 1B checkpoint at this failure rate. But a timeout shorter than a legitimate wait with a collective outstanding can kill a healthy job. Any phase in which one rank works while the others wait counts: a synchronous checkpoint written by one rank (6.43 s for the full 1B checkpoint at 2 GB/s), an evaluation run on rank 0 alone, a slow first step while kernels compile or communicators are created. Leave a margin over the longest measured legitimate waits, including infrequent phases, and keep long single-rank phases out of the training loop.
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

:::: exercise The exact cost of failures {#ex-8-3} ★★★
Failures follow a Poisson process with independent exponential interarrival times of mean $M$, including during saves and restarts. A job saves after every $\tau$ of work, the save takes $\delta$, and after a failure a restart takes $R$ before work resumes from the last save. (a) Show that the expected time to complete one interval of work and its save is
$$
E=M e^{R/M}\bigl(e^{(\tau+\delta)/M}-1\bigr),
$$
so that the long-run share of time lost is $1-\tau/E$. (b) Show that, for $\delta/\tau$, $\tau/M$ and $R/M$ all small, $E/\tau\approx1+\delta/\tau+\tau/(2M)+R/M$, Module 20's first-order sum. (c) With Module 20's $\delta=60$ s, $R=600$ s and $M=1{,}296/419$ hours, find the exact optimum $\tau$ and compare its share lost with Young's interval's.
::: solution
(a) Let $s=\tau+\delta$. If $X$ is the time to the next failure, an attempt lasting at most $u$ consumes $\mathbb{E}[\min(X,u)]=\int_0^u e^{-t/M}\,dt=M(1-e^{-u/M})$ on average. Each failed restart must begin again. By memorylessness the expected time $D$ to finish restarting therefore satisfies $D=M(1-e^{-R/M})+(1-e^{-R/M})D$, so $D=M(e^{R/M}-1)$. The work-and-save attempt succeeds with probability $e^{-s/M}$. Conditional on failure, its mean duration is $\bar t=M-se^{-s/M}/(1-e^{-s/M})$, obtained by subtracting the success contribution $s e^{-s/M}$ from the mean attempt duration and dividing by the failure probability. A failed attempt costs another $D$ to restart, then $E$ to try again. Thus
$$
\begin{aligned}
E={}&e^{-s/M}s+(1-e^{-s/M})\\
&\times\bigl(\bar t+M(e^{R/M}-1)+E\bigr),
\end{aligned}
$$
and solving, $Ee^{-s/M}=M(1-e^{-s/M})e^{R/M}$, which is the formula. Every interval of work $\tau$ takes $E$ of elapsed time on average, so the share lost is $1-\tau/E$; the compute block's simulation of 2,000 days agrees with it to about a tenth of a point.
(b) Assume also $\delta/\tau\ll1$. With $x=s/M$ and $y=R/M$ small, $e^{y}(e^{x}-1)\approx(1+y)(x+x^2/2)\approx x+x^2/2+xy$, so $E/\tau\approx(s+s^2/(2M)+sR/M)/\tau\approx1+\delta/\tau+\tau/(2M)+R/M$, dropping terms of second order such as $\delta R/(\tau M)$. The first-order sum is thus the overhead per unit of useful work, to first order; Module 20 reads it as the share of elapsed time, which is the same to first order.
(c) $R$ only multiplies $E$ by $e^{R/M}$, so the best $\tau$ maximises $\tau/(e^{(\tau+\delta)/M}-1)$, where $e^{(\tau+\delta)/M}(1-\tau/M)=1$. The left side decreases strictly for $\tau>0$, starting above 1 and reaching 0 at $\tau=M$. The derivative of the objective thus changes sign once, from positive to negative. With $M\approx11{,}135$ s and $\delta=60$ s, the root is $\tau\approx1{,}116$ s, 18.6 minutes, against Young's 1,156 s, 19.3 minutes. The share lost is 14.745% at the exact optimum and 14.750% at Young's interval: the optimum is 3.4% shorter than Young's interval, and the losses differ by 0.005 percentage points. The first-order sum, 15.77% at Young's interval, overstates the cost by about one point, but chooses the interval almost perfectly.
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

## Check yourself {#quiz}

```quiz
? One rank of a DDP job crashes. What do the other ranks do, and what does `torchrun --max-restarts=3` do?
- [ ] The others carry on with fewer ranks until the next checkpoint
- [x] Peers may block in a collective until disconnection, timeout or agent intervention. With retries left, the agents restart the worker group and the training script must reload a checkpoint
- [ ] `torchrun` restarts only the crashed rank, which rejoins at the current step
> In the compute block, ranks 0, 1 and 3 waited in collective 38, which rank 2 never issued; the restart resumed at the step-10 checkpoint and computed steps 11 to 17 again.

? After a hang, three ranks' flight-recorder dumps end in collective 51, still scheduled, and the fourth rank wrote none. Which rank do you inspect first?
- [ ] Rank 0, which reported the timeout first
- [ ] Any of the three, since they all timed out
- [x] The fourth, which may not have reached collective 51
> The ranks that time out can be perfectly healthy: they waited for a peer that never started the operation (Kokolis and others, 2025). `py-spy dump` can help if the silent rank is still running. Check for process failure or a missing dump file too.

? Why does `save_atomic` write to a temporary name and then rename the file?
- [ ] Renaming makes the write faster
- [x] A crash in mid-write leaves only the temporary file, which the restart ignores, so that partial write cannot replace a complete checkpoint
- [ ] `torch.load` cannot read a file while it is being written
> A rename within a file system replaces the old name in one step; DCP does the same with its `.metadata` file, which it writes last.
```
