"""Generate docs/tutorials/maths-topics/index.md (English) and zh/index.md (Chinese) from one table, and
check that every linked module page exists. Run from the repository root after adding a series or module:
    python3 tutorial-sources/maths/make_topics.py docs/tutorials"""
import os, sys

ROOT = sys.argv[1]
SERIES = {  # key: (folder, English short name, Chinese short name, English full name, Chinese full name)
    "F": ("math", "Mathematical Foundations", "数学基础",
          "Mathematical Foundations for Computer Science and AI", "计算机科学与人工智能的数学基础"),
    "C": ("calculus", "Calculus", "微积分", "Calculus", "微积分"),
    "LA": ("linear-algebra", "Linear Algebra", "线性代数", "Linear Algebra", "线性代数"),
    "AIM": ("ai-maths", "Maths for AI", "AI 数学", "Maths for AI and LLMs", "AI 与大语言模型的数学基础"),
    "I": ("formal-methods", "Formal Methods", "形式化方法", "Formal Methods with Isabelle", "用 Isabelle 学形式化方法"),
    "CS": ("cs", "CS Fundamentals", "计算机科学基础", "Computer Science Fundamentals", "计算机科学基础"),
    "RL": ("rl", "Reinforcement Learning", "强化学习", "Reinforcement Learning", "强化学习"),
    "CT": ("control", "Control Theory", "控制理论", "Control Theory", "控制理论"),
}

# (English section, Chinese section, [(English topic, Chinese topic, [(series, [modules]), ...]), ...])
# In each row the first series listed teaches the topic in most depth.
TABLE = [
    ("Language, logic and discrete mathematics", "数学语言、逻辑与离散数学", [
        ("Algebra refresher", "代数复习", [("F", [0])]),
        ("Mathematical language, numbers and functions", "数学语言、数与函数", [("F", [1]), ("C", [1])]),
        ("Logic and quantifiers", "逻辑与量词", [("I", [2, 3]), ("F", [2]), ("CS", [4])]),
        ("Sets, relations and functions", "集合、关系与函数", [("F", [3]), ("I", [4]), ("CS", [4])]),
        ("Proof and induction", "证明与归纳", [("I", [5, 6, 11]), ("F", [4]), ("CS", [4])]),
        ("Counting and finite probability", "计数与有限概率", [("F", [5]), ("CS", [4])]),
        ("Sequences, sums, recurrences and growth rates", "数列、求和、递推与增长率", [("F", [6]), ("CS", [5])]),
        ("Graphs, trees and state machines", "图、树与状态机", [("F", [7]), ("CS", [7]), ("I", [13])]),
        ("Modular arithmetic and algebraic structures", "模运算与代数结构", [("F", [8])]),
        ("Computability and formal languages", "可计算性与形式语言", [("CS", [13])]),
        ("Machine-checked proof", "机器检验的证明", [("I", [7, 8, 9, 10, 11, 12, 13, 14])]),
    ]),
    ("Calculus and analysis", "微积分与分析", [
        ("Limits and continuity", "极限与连续", [("C", [2, 3]), ("F", [15])]),
        ("Derivatives", "导数", [("C", [4, 5, 6, 7]), ("F", [16])]),
        ("The shape of a graph and optimisation in one variable", "函数图像与一元优化", [("C", [8])]),
        ("Integrals", "积分", [("C", [9, 10, 11, 12]), ("F", [17])]),
        ("Differential equations", "微分方程", [("C", [13]), ("CT", [2]), ("F", [17])]),
        ("Sequences, series and Taylor series", "数列、级数与泰勒级数", [("C", [14, 15]), ("F", [16])]),
        ("Curves, partial derivatives and multiple integrals", "曲线、偏导数与重积分", [("C", [16, 17, 18, 19]), ("F", [18])]),
        ("Vector calculus", "向量微积分", [("C", [20])]),
        ("Matrix calculus and automatic differentiation", "矩阵微积分与自动微分", [("F", [18])]),
    ]),
    ("Linear algebra", "线性代数", [
        ("Vectors and dot products", "向量与点积", [("LA", [1]), ("F", [9])]),
        ("Linear systems and matrices", "线性方程组与矩阵", [("LA", [2, 3]), ("F", [10])]),
        ("Subspaces, bases and rank", "子空间、基与秩", [("LA", [4, 5]), ("F", [11])]),
        ("Determinants, inverses and LU", "行列式、逆矩阵与 LU 分解", [("LA", [6])]),
        ("Orthogonality, QR and least squares", "正交性、QR 分解与最小二乘", [("LA", [7, 8]), ("F", [12])]),
        ("Eigenvalues and quadratic forms", "特征值与二次型", [("LA", [9, 10]), ("F", [13])]),
        ("Singular values, low-rank approximation and PCA", "奇异值、低秩近似与主成分分析", [("LA", [11, 12]), ("F", [14])]),
        ("Powers of a matrix: gradients through time and message passing", "矩阵的幂：随时间传播的梯度与消息传递", [("AIM", [17])]),
        ("The geometry of attention and rotary positions", "注意力的几何与旋转位置编码", [("AIM", [15])]),
    ]),
    ("Probability, statistics and information", "概率、统计与信息论", [
        ("Probability and Bayes' rule", "概率与贝叶斯法则", [("F", [21]), ("AIM", [1]), ("CS", [4])]),
        ("Random variables, distributions and expectation", "随机变量、分布与期望", [("F", [22, 23])]),
        ("Limit theorems, concentration and Monte Carlo", "极限定理、集中不等式与蒙特卡洛方法", [("F", [24])]),
        ("Estimation and likelihood", "估计与似然", [("F", [25]), ("AIM", [2])]),
        ("Inference, experiments and regression", "统计推断、实验与回归", [("F", [26])]),
        ("Comparing two models on one test set", "在同一测试集上比较两个模型", [("AIM", [18])]),
        ("Entropy, cross-entropy and KL divergence", "熵、交叉熵与 KL 散度", [("F", [27]), ("AIM", [3])]),
        ("Perplexity and sampling", "困惑度与采样", [("AIM", [4])]),
        ("Contrastive learning and InfoNCE", "对比学习与 InfoNCE", [("AIM", [11])]),
    ]),
    ("Optimisation and numerical computing", "优化与数值计算", [
        ("Convexity and gradient methods", "凸性与梯度方法", [("F", [19]), ("AIM", [5])]),
        ("Optimisation in several variables", "多元优化", [("C", [18])]),
        ("Constraints, Lagrange multipliers and duality", "约束、拉格朗日乘子与对偶", [("F", [20]), ("CT", [11])]),
        ("Stochastic optimisation, Adam and regularisation", "随机优化、Adam 与正则化", [("F", [28]), ("AIM", [6])]),
        ("Floating point, conditioning and stability", "浮点数、条件数与数值稳定性", [("F", [29]), ("AIM", [7]), ("LA", [8])]),
        ("Number formats, quantisation and mixed precision", "数值格式、量化与混合精度", [("AIM", [8, 19])]),
        ("Counting FLOPs, bytes and time", "统计浮点运算、字节与时间", [("AIM", [20])]),
    ]),
    ("Mathematics of machine learning", "机器学习中的数学", [
        ("Generalisation, kernels and learning theory", "泛化、核方法与学习理论", [("F", [30])]),
        ("The ELBO and the reparameterisation trick", "ELBO 与重参数化技巧", [("AIM", [9])]),
        ("Noise, scores and diffusion", "噪声、得分与扩散", [("AIM", [10])]),
        ("Convolution and the Fourier view", "卷积与傅里叶视角", [("AIM", [16])]),
        ("Markov decision processes and Bellman equations", "马尔可夫决策过程与贝尔曼方程", [("RL", [2, 3])]),
        ("Policy gradients", "策略梯度", [("AIM", [12]), ("RL", [9])]),
        ("PPO, estimating KL and preference optimisation", "PPO、KL 估计与偏好优化", [("AIM", [13, 14]), ("RL", [10])]),
    ]),
    ("Dynamics and control", "动态系统与控制", [
        ("Feedback, open and closed loops", "反馈、开环与闭环", [("CT", [1])]),
        ("State-space models and linearisation", "状态空间模型与线性化", [("CT", [2])]),
        ("Transfer functions, poles and the Laplace transform", "传递函数、极点与拉普拉斯变换", [("CT", [3])]),
        ("PID control", "PID 控制", [("CT", [4])]),
        ("Frequency response and Bode plots", "频率响应与伯德图", [("CT", [5]), ("AIM", [16])]),
        ("Stability margins, the Nyquist criterion and time delay", "稳定裕度、奈奎斯特判据与时滞", [("CT", [6])]),
        ("Sampling and digital control", "采样与数字控制", [("CT", [7]), ("AIM", [17])]),
        ("Controllability, observability and pole placement", "可控性、可观测性与极点配置", [("CT", [8])]),
        ("Optimal control: the linear quadratic regulator", "最优控制：线性二次型调节器", [("CT", [9]), ("RL", [3])]),
        ("State estimation: the Kalman filter", "状态估计：卡尔曼滤波器", [("CT", [10])]),
        ("Model predictive control", "模型预测控制", [("CT", [11]), ("RL", [11])]),
        ("System identification and an autoscaler", "系统辨识与自动扩缩容器", [("CT", [12])]),
    ]),
    ("Capstones", "综合项目", [
        ("A verified dependency planner (CS route) and a checked learning pipeline (AI route)",
         "可验证的依赖规划器（CS 路线）与带数学检查的学习流程（AI 路线）", [("F", [31, 32])]),
    ]),
]

missing = []
def cell(entries, lang):
    parts = []
    for key, mods in entries:
        folder, en_short, zh_short = SERIES[key][:3]
        links = []
        for m in mods:
            target = f"{folder}/module_{m:02d}_{'EN' if lang == 'en' else 'ZH'}.html"
            if not os.path.exists(os.path.join(ROOT, target)):
                missing.append(target)
            links.append(f"[{m}]({'../' if lang == 'en' else '../../'}{target})")
        parts.append(f"{en_short if lang == 'en' else zh_short} {', '.join(links)}")
    return "; ".join(parts) if lang == "en" else "；".join(parts)

def page(lang):
    en = lang == "en"
    up = "../" if en else "../../"
    out = []
    if en:
        out += ["# Mathematics by topic", "",
                "Where each topic of mathematics is taught on this site. Eight series teach mathematics at different "
                "depths: Mathematical Foundations covers the whole range at an introductory level, with study routes for "
                "computer science and for AI; Calculus and Linear Algebra go deeper; Maths for AI and LLMs applies the "
                "mathematics to modern models, and Control Theory to feedback loops; and Formal Methods, Computer Science Fundamentals and Reinforcement "
                "Learning teach the logic, discrete mathematics and decision-making they need.", "",
                "In each row the first series listed teaches the topic in most depth. Numbers are module numbers, and "
                "each links to the English module. [中文版](zh/index.md)", "",
                "**Where to start.** New to university mathematics: Mathematical Foundations from its "
                f"[entry diagnostic]({up}math/diagnostic_EN.html) or [algebra refresher]({up}math/module_00_EN.html). "
                "For depth: Calculus, then Linear Algebra. For AI: Calculus and Linear Algebra (or the AI route of "
                "Mathematical Foundations), then Maths for AI and LLMs alongside the AI series. For proof: Formal "
                "Methods with Isabelle.", ""]
    else:
        out += ["# 数学主题索引", "",
                "本站各数学主题分别在哪里讲授。八个系列以不同深度讲授数学：计算机科学与人工智能的数学基础以入门水平覆盖全部范围，"
                "并为计算机科学和 AI 各设一条学习路线；微积分和线性代数讲得更深；AI 与大语言模型的数学基础把这些数学用于现代模型，控制理论把它们用于反馈回路；"
                "形式化方法、计算机科学基础和强化学习则讲授各自需要的逻辑、离散数学和决策。", "",
                "每一行中列在最前面的系列讲得最深。数字是模块编号，每个都链接到对应的中文模块。[English](../index.md)", "",
                "**从哪里开始。** 初学大学数学：从数学基础的"
                f"[入门诊断]({up}math/diagnostic_ZH.html)或[代数复习]({up}math/module_00_ZH.html)开始。"
                "想学得更深：先学微积分，再学线性代数。为 AI 做准备：微积分和线性代数（或数学基础的 AI 路线），"
                "然后配合 AI 系列学习 AI 与大语言模型的数学基础。学习证明：用 Isabelle 学形式化方法。", ""]
    out += ["| " + ("Series" if en else "系列") + " | " + ("Short name" if en else "简称") + " |", "|---|---|"]
    for key, (folder, en_short, zh_short, en_full, zh_full) in SERIES.items():
        idx = f"{up}{folder}/index.html" if en else f"{up}{folder}/index_ZH.html"
        if not os.path.exists(os.path.join(ROOT, idx.replace(up, ""))):
            missing.append(idx)
        out.append(f"| [{en_full if en else zh_full}]({idx}) | {en_short if en else zh_short} |")
    out.append("")
    for en_sec, zh_sec, rows in TABLE:
        out += [f"## {en_sec if en else zh_sec}", "",
                "| " + ("Topic" if en else "主题") + " | " + ("Where it is taught" if en else "讲授位置") + " |",
                "|---|---|"]
        for en_t, zh_t, entries in rows:
            out.append(f"| {en_t if en else zh_t} | {cell(entries, lang)} |")
        out.append("")
    return "\n".join(out)

base = os.path.join(ROOT, "maths-topics")
os.makedirs(os.path.join(base, "zh"), exist_ok=True)
open(os.path.join(base, "index.md"), "w", encoding="utf-8").write(page("en"))
open(os.path.join(base, "zh", "index.md"), "w", encoding="utf-8").write(page("zh"))
for extra in ("math/diagnostic_EN.html", "math/diagnostic_ZH.html"):
    if not os.path.exists(os.path.join(ROOT, extra)):
        missing.append(extra)
rows = sum(len(r) for _, _, r in TABLE)
links = sum(len(m) for _, _, r in TABLE for _, _, e in r for _, m in e)
print(f"{len(TABLE)} sections, {rows} topics, {links} module links per language; missing targets: {missing or 'none'}")
