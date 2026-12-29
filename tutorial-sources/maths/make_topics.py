"""Generate docs/tutorials/maths-topics/index.md (English) and zh/index.md (Chinese) from one table, and
check that every linked module and section exists. Run from the repository root after adding a series or module:
    python3 tutorial-sources/maths/make_topics.py docs/tutorials"""
from html import escape
import os, sys
import re
from pathlib import Path

MATHS = {  # key: (folder, English short name, Chinese short name, English full name, Chinese full name)
    "PC": ("precalculus", "Precalculus", "微积分预备", "Precalculus", "微积分预备知识"),
    "F": ("math", "Mathematical Foundations", "数学基础",
          "Mathematical Foundations for Computer Science and AI", "计算机科学与人工智能的数学基础"),
    "P": ("mathematical-proof", "Proof", "数学证明", "Mathematical Reasoning and Proof", "数学推理与证明"),
    "SOL": ("problem-solving", "Problem Solving", "解题方法", "Mathematical Problem Solving", "数学解题方法"),
    "ST": ("set-theory-logic", "Set Theory and Logic", "集合与逻辑", "Set Theory and Mathematical Logic", "集合论与数理逻辑"),
    "PT": ("proof-theory", "Proof Theory", "证明论", "Proof Theory", "证明论"),
    "COMP": ("computability", "Computability", "可计算性", "Computability", "可计算性理论"),
    "RW": ("mathematical-research", "Research and Writing", "研究与写作", "Mathematical Research and Writing", "数学研究与写作"),
    "DM": ("discrete-mathematics", "Discrete Maths", "离散数学", "Discrete Mathematics and Combinatorics", "离散数学与组合数学"),
    "GR": ("graph-theory", "Graph Theory", "图论", "Graph Theory", "图论"),
    "NT": ("number-theory", "Number Theory", "初等数论", "Number Theory", "初等数论"),
    "ANT": ("algebraic-number-theory", "Algebraic Number Theory", "代数数论", "Algebraic Number Theory", "代数数论"),
    "C": ("calculus", "Calculus", "微积分", "Calculus", "微积分"),
    "RA": ("real-analysis", "Real Analysis", "实分析", "Real Analysis", "实分析"),
    "MVA": ("multivariable-analysis", "Multivariable Analysis", "多元分析", "Multivariable Analysis", "多元分析"),
    "CA": ("complex-analysis", "Complex Analysis", "复分析", "Complex Analysis", "复分析"),
    "MT": ("measure-theory", "Measure Theory", "测度论", "Measure Theory", "测度论"),
    "FA": ("functional-analysis", "Functional Analysis", "泛函分析", "Functional Analysis", "泛函分析"),
    "FO": ("fourier-analysis", "Fourier Analysis", "傅里叶分析", "Fourier Analysis", "傅里叶分析"),
    "CV": ("calculus-of-variations", "Variations", "变分法", "Calculus of Variations", "变分法"),
    "SOB": ("distributions-sobolev", "Distributions and Sobolev Spaces", "广义函数与索伯列夫空间", "Distributions and Sobolev Spaces", "广义函数与索伯列夫空间"),
    "LA": ("linear-algebra", "Linear Algebra", "线性代数", "Linear Algebra", "线性代数"),
    "AA": ("abstract-algebra", "Abstract Algebra", "抽象代数", "Abstract Algebra", "抽象代数"),
    "GAL": ("galois-theory", "Galois Theory", "伽罗瓦理论", "Field Extensions and Galois Theory", "域扩张与伽罗瓦理论"),
    "REP": ("group-representations", "Group Representations", "群表示", "Representations of Finite Groups", "有限群表示论"),
    "COM": ("commutative-algebra", "Commutative Algebra", "交换代数", "Commutative Algebra", "交换代数"),
    "AG": ("algebraic-geometry", "Algebraic Geometry", "代数几何", "Algebraic Geometry", "代数几何"),
    "CAT": ("category-theory", "Category Theory", "范畴论", "Category Theory", "范畴论"),
    "EG": ("euclidean-geometry", "Euclidean Geometry", "欧氏几何", "Euclidean Geometry", "欧氏几何"),
    "GT": ("geometry-topology", "Geometry and Topology", "几何与拓扑", "Geometry and Topology", "几何与拓扑"),
    "DG": ("differential-geometry", "Differential Geometry", "微分几何", "Differential Geometry", "微分几何"),
    "AT": ("algebraic-topology", "Algebraic Topology", "代数拓扑", "Algebraic Topology", "代数拓扑"),
    "SM": ("smooth-manifolds", "Manifolds", "光滑流形", "Smooth Manifolds", "光滑流形"),
    "DF": ("differential-forms", "Differential Forms", "微分形式", "Differential Forms and Integration", "微分形式与积分"),
    "LIE": ("lie-groups", "Lie Groups", "李群", "Matrix Lie Groups", "矩阵李群"),
    "PS": ("probability-statistics", "Probability and Statistics", "概率与统计", "Probability and Mathematical Statistics", "概率论与数理统计"),
    "MP": ("measure-probability", "Probability Theory", "测度概率", "Measure-Theoretic Probability", "测度概率论"),
    "SP": ("stochastic-processes", "Stochastic Processes", "随机过程", "Stochastic Processes", "随机过程"),
    "SI": ("statistical-inference", "Inference", "统计推断", "Statistical Inference", "统计推断"),
    "LM": ("linear-models", "Linear Models", "线性模型", "Linear Models and Experimental Design", "线性模型与试验设计"),
    "BS": ("bayesian-statistics", "Bayesian Statistics", "贝叶斯统计", "Bayesian Statistics", "贝叶斯统计"),
    "TS": ("time-series", "Time Series", "时间序列", "Time Series", "时间序列"),
    "AIM": ("ai-maths", "Maths for AI", "AI 数学", "Maths for AI and LLMs", "AI 与大语言模型的数学基础"),
    "MOD": ("mathematical-modelling", "Modelling", "数学建模", "Mathematical Modelling", "数学建模"),
    "DE": ("differential-equations", "Differential Equations", "微分方程", "Differential Equations", "微分方程"),
    "PDE": ("partial-differential-equations", "PDEs", "偏微分方程", "Partial Differential Equations", "偏微分方程"),
    "NA": ("numerical-analysis", "Numerical Analysis", "数值分析", "Numerical Analysis", "数值分析"),
    "SC": ("scientific-computing", "Scientific Computing", "科学计算", "Scientific Computing", "科学计算"),
    "OPT": ("optimisation", "Optimisation", "最优化", "Optimisation", "最优化"),
    "DS": ("dynamical-systems", "Dynamical Systems", "动力系统", "Dynamical Systems", "动力系统"),
    "CM": ("classical-mechanics", "Mechanics", "经典力学", "Classical Mechanics", "经典力学"),
    "CT": ("control", "Control Theory", "控制理论", "Control Theory", "控制理论"),
}
RELATED = {
    "I": ("formal-methods", "Formal Methods", "形式化方法", "Formal Methods with Isabelle", "用 Isabelle 学形式化方法"),
    "CS": ("cs", "CS Fundamentals", "计算机科学基础", "Computer Science Fundamentals", "计算机科学基础"),
    "RL": ("rl", "Reinforcement Learning", "强化学习", "Reinforcement Learning", "强化学习"),
    "AI": ("ai", "AI", "AI", "From Machine Learning to Large Language Models", "从机器学习到大语言模型"),
    "SYS": ("ai-systems", "Systems for AI", "AI 系统", "Systems for AI", "AI 系统"),
}
SERIES = {**MATHS, **RELATED}

# (English section, Chinese section, [(English topic, Chinese topic, [(series, [modules]), ...]), ...])
# Use a module number for a whole lesson or (number, section ID) for a specific topic.
TABLE = [
    ("Precalculus", "微积分预备知识", [
        ("Equations, inequalities and missing solutions", "方程、不等式与遗漏的解", [("PC", [1])]),
        ("Quadratics, polynomials and their roots", "二次函数、多项式与根", [("PC", [2])]),
        ("Functions, inverses and graph transformations", "函数、反函数与图像变换", [("PC", [3])]),
        ("Coordinate geometry, lines and circles", "解析几何、直线与圆", [("EG", [3, 5, 6]), ("PC", [4])]),
        ("Angles and the unit circle", "角与单位圆", [("PC", [5])]),
        ("Angle addition and sinusoidal motion", "和角公式与正弦型运动", [("PC", [6])]),
        ("Exponential growth and logarithms", "指数增长与对数", [("PC", [7])]),
        ("Geometric sequences and finite geometric sums", "等比数列与前 n 项和", [("PC", [8])]),
    ]),
    ("Language, logic and proof", "数学语言、逻辑与证明", [
        ("Algebra refresher", "代数复习", [("F", [0])]),
        ("Mathematical language, numbers and functions", "数学语言、数与函数", [("F", [1]), ("C", [1])]),
        ("Logic and quantifiers", "逻辑与量词", [("P", [1]), ("I", [2, 3]), ("F", [2]), ("CS", [4])]),
        ("Sets, relations and functions", "集合、关系与函数", [("CAT", [1, 2]), ("P", [3]), ("F", [3]), ("I", [4]), ("CS", [4])]),
        ("Direct proof and divisibility", "直接证明与整除", [("P", [2])]),
        ("Contraposition and the converse", "逆否命题与逆命题", [("P", [4])]),
        ("Contradiction and least counterexamples", "反证法与最小反例", [("P", [5])]),
        ("Existence and uniqueness", "存在性与唯一性", [("P", [6])]),
        ("Proof and induction", "证明与数学归纳法", [("SOL", [3, 7]), ("P", [7]), ("I", [5, 6, 11]), ("F", [4]), ("CS", [4])]),
    ]),
    ("Mathematical problem solving", "数学解题方法", [
        ("Working backwards from the last move", "从最后一步倒推", [("SOL", [1])]),
        ("Invariants and a panel of lamps", "不变量与灯阵", [("SOL", [2])]),
        ("Descent in a circle of differences", "循环差分中的递降法", [("SOL", [3])]),
        ("Extremal choices and uncrossing", "极值法与消除交叉", [("SOL", [4])]),
        ("A weighted bound on a grid", "方格上的加权界", [("SOL", [5])]),
        ("Averaging over all orders", "对所有次序取平均", [("SOL", [6])]),
        ("Finding a winning strategy", "寻找必胜策略", [("SOL", [7])]),
        ("Twelve coins and three weighings", "十二枚硬币与三次称量", [("SOL", [8])]),
    ]),
    ("Set theory and mathematical logic", "集合论与数理逻辑", [
        ("Families of sets, products and power sets", "集合族、笛卡尔积与幂集", [("ST", [1])]),
        ("Equivalence relations and cardinality", "等价关系与基数", [("ST", [2])]),
        ("Countability and diagonal arguments", "可数性与对角论证", [("COMP", [6]), ("ST", [3])]),
        ("Cantor–Bernstein and the continuum", "康托尔–伯恩斯坦定理与连续统", [("ST", [4])]),
        ("Partial orders, maximality and the axiom of choice", "偏序、极大性与选择公理", [("ST", [5])]),
        ("First-order structures, terms and truth", "一阶结构、项与真值", [("ST", [6])]),
        ("Deduction rules and soundness", "演绎规则与可靠性", [("PT", [1, 3, 7]), ("ST", [7])]),
        ("Compactness and infinite graph colouring", "紧致性与无限图着色", [("ST", [8])]),
    ]),
    ("Proof theory", "证明论", [
        ("Proof trees and open assumptions", "证明树与未解除的假设", [("PT", [1])]),
        ("Substitution and local proof reductions", "代换与证明的局部化简", [("PT", [2])]),
        ("Sequents and invertible rules", "相继式与可逆规则", [("PT", [3])]),
        ("Cut-free search and completeness", "无切证明搜索与完备性", [("PT", [4])]),
        ("Cut, admissibility and proof reconstruction", "切规则、可容许性与证明重构", [("PT", [5])]),
        ("Intuitionistic deduction and growing information", "直觉主义演绎与信息增长", [("PT", [6])]),
        ("Quantifiers and fresh parameters", "量词与新参数", [("PT", [7])]),
        ("Replaying proofs and checking counterexamples", "重放证明与核对反例", [("PT", [8])]),
    ]),
    ("Computability", "可计算性理论", [
        ("Finite automata and what a state remembers", "有限自动机与状态记录的信息", [("COMP", [1])]),
        ("Memory bounds and equivalence of automata", "状态数下界与自动机的等价性", [("COMP", [2])]),
        ("Turing machines and termination", "图灵机与终止性", [("COMP", [3])]),
        ("Recognisers, deciders and fair search", "识别器、判定器与公平搜索", [("COMP", [4])]),
        ("Machine descriptions and universal simulation", "机器描述与通用模拟", [("COMP", [5])]),
        ("Diagonal arguments and the halting problem", "对角论证与停机问题", [("COMP", [6])]),
        ("Mapping reductions and Rice’s theorem", "映射归约与赖斯定理", [("COMP", [7])]),
        ("Repeated configurations and finite observation windows", "重复格局与有限观察窗口", [("COMP", [8])]),
    ]),
    ("Mathematical research and writing", "数学研究与写作", [
        ("From an observation to a research question", "从观察到研究问题", [("RW", [1])]),
        ("Prüfer codes and exhaustive enumeration", "普吕弗编码与穷举", [("RW", [2])]),
        ("Checking an experiment and revising a conjecture", "核查实验与修正猜想", [("RW", [3])]),
        ("Reading a paper and recording attribution", "阅读论文与记录出处", [("RW", [4])]),
        ("Leaf counts and the diameter of a tree", "树的叶子数与直径", [("RW", [5])]),
        ("Constructing trees with prescribed measurements", "按给定的顶点数、叶子数和直径构造树", [("RW", [6])]),
        ("Writing a proof and responding to review", "撰写证明与回应评审", [("RW", [7])]),
        ("Writing a short paper and giving a seminar", "撰写短论文与作研讨班报告", [("RW", [8])]),
    ]),
    ("Discrete mathematics and combinatorics", "离散数学与组合数学", [
        ("Counting and finite probability", "计数与有限概率", [("SOL", [6, 8]), ("F", [5]), ("CS", [4])]),
        ("Sequences, sums, recurrences and growth rates", "数列、求和、递推与增长率", [("F", [6]), ("CS", [5])]),
        ("Graphs, trees and shortest paths", "图、树与最短路径", [("GR", [1, 2]), ("F", [7]), ("CS", [7])]),
        ("Trees, spanning trees and edge counts", "树、生成树与边数", [("GR", [2, 7]), ("P", [8])]),
        ("State machines, reachability and invariants", "状态机、可达性与不变式", [("I", [13]), ("F", [(7, "s6")])]),
        ("Dynamic programming and value iteration", "动态规划与价值迭代", [("CS", [(8, "s4")]), ("RL", [(3, "iteration")])]),
        ("Modular arithmetic and algebraic structures", "模运算与代数结构", [("NT", [5]), ("F", [8])]),
        ("Computability and formal languages", "可计算性与形式语言", [("COMP", [1, 2, 3]), ("CS", [13])]),
        ("Machine-checked proof", "经计算机核验的证明", [("I", [7, 8, 9, 10, 11, 12, 13, 14])]),
        ("Bijections and double counting", "双射与双计数", [("DM", [1])]),
        ("Inclusion–exclusion and the pigeonhole principle", "容斥原理与抽屉原理", [("DM", [2, 3])]),
        ("Recurrences and generating functions", "递推关系与生成函数", [("DM", [4, 5])]),
        ("Degrees and Euler tours", "度数与欧拉回路", [("DM", [6])]),
        ("Matchings and Hall's theorem", "匹配与霍尔定理", [("DM", [7])]),
        ("Maximum flows and minimum cuts", "最大流与最小割", [("DM", [8])]),
    ]),
    ("Graph theory", "图论", [
        ("Distance layers and odd cycles", "距离分层与奇圈", [("GR", [1])]),
        ("Diameter and the centre of a tree", "树的直径与中心", [("RW", [5, 6, 8]), ("GR", [2])]),
        ("Cycle and cut spaces", "圈空间与割空间", [("GR", [3])]),
        ("Disjoint paths and bottlenecks", "不交路与瓶颈", [("GR", [4])]),
        ("Plane drawings and Euler’s formula", "平面嵌入与欧拉公式", [("GR", [5])]),
        ("Greedy colouring and the five-colour theorem", "贪心着色与五色定理", [("GR", [6])]),
        ("Counting spanning trees with a determinant", "用行列式计算生成树数目", [("GR", [7])]),
        ("A shortest closed inspection walk", "最短闭合巡检路线", [("GR", [8])]),
    ]),
    ("Number theory", "初等数论", [
        ("Euclidean division and Bézout's identity", "带余除法与裴蜀等式", [("NT", [1])]),
        ("Prime decomposition, gcd and lcm", "素因数分解、最大公因数与最小公倍数", [("NT", [2, 3])]),
        ("Linear Diophantine equations and the coin problem", "线性丢番图方程与硬币问题", [("NT", [4])]),
        ("Congruences and the Chinese remainder theorem", "同余与中国剩余定理", [("NT", [5])]),
        ("Divisor sums and perfect numbers", "约数和与完全数", [("NT", [6])]),
        ("Rational approximation and continued fractions", "有理逼近与连分数", [("NT", [7])]),
        ("Pythagorean triples", "勾股三元组", [("NT", [8])]),
    ]),
    ("Algebraic number theory", "代数数论", [
        ("Quadratic fields and conjugation", "二次域与共轭", [("ANT", [1])]),
        ("Algebraic integers and discriminants", "代数整数与判别式", [("ANT", [2])]),
        ("Units in quadratic rings", "二次整数环中的单位", [("ANT", [3])]),
        ("When elements factor in two ways", "元素分解不唯一的情形", [("ANT", [4])]),
        ("Ideals as lattices", "作为格的理想", [("ANT", [5])]),
        ("Inverse ideals and unique factorisation", "逆理想与唯一分解", [("ANT", [6])]),
        ("How rational primes split", "有理素数的分解", [("ANT", [7])]),
        ("Ideal classes and the geometry of numbers", "理想类与几何数论", [("ANT", [8])]),
    ]),
    ("Calculus and analysis", "微积分与分析", [
        ("Bounds, completeness and Cauchy sequences", "上下界、完备性与柯西序列", [("RA", [1, 2])]),
        ("Convergence of series and tail estimates", "级数收敛与余项估计", [("RA", [3])]),
        ("Continuity, compactness and uniform continuity", "连续性、紧致性与一致连续性", [("RA", [4, 5])]),
        ("The mean value theorem", "微分中值定理", [("RA", [6])]),
        ("Riemann integration and the fundamental theorem", "黎曼积分与微积分基本定理", [("RA", [7])]),
        ("Pointwise and uniform convergence", "逐点收敛与一致收敛", [("RA", [8])]),
        ("Limits and continuity", "极限与连续", [("C", [2, 3]), ("F", [15])]),
        ("Derivatives", "导数", [("C", [4, 5, 6, 7]), ("F", [16])]),
        ("The shape of a graph and optimisation in one variable", "函数图像与一元优化", [("C", [8])]),
        ("Integrals", "积分", [("C", [9, 10, 11, 12]), ("F", [17])]),
        ("Ordinary differential equations", "常微分方程", [("DE", [1, 2, 3]), ("C", [13]), ("CT", [2]), ("F", [(17, "s6")])]),
        ("Sequences, series and Taylor series", "数列、级数与泰勒级数", [("C", [14, 15]), ("F", [15, 16])]),
        ("Complex numbers and Euler's formula", "复数与欧拉公式", [("CA", [1, 2]), ("C", [(15, "euler")]), ("CT", [(3, "complex")])]),
        ("Fixed points and contraction mappings", "不动点与压缩映射", [("FA", [2]), ("F", [(15, "s6")]), ("RL", [(3, "contraction")])]),
        ("Curves, partial derivatives and multiple integrals", "曲线、偏导数与重积分", [("MVA", [1, 7]), ("C", [16, 17, 18, 19]), ("F", [18])]),
        ("Vector calculus", "向量微积分", [("C", [20])]),
        ("Matrix calculus and automatic differentiation", "矩阵微积分与自动微分", [("SC", [7]), ("F", [18])]),
    ]),
    ("Multivariable analysis", "多元分析", [
        ("Total and directional derivatives", "全微分与方向导数", [("MVA", [1])]),
        ("The chain rule and segment estimates", "链式法则与线段估计", [("MVA", [2])]),
        ("Mixed derivatives and Taylor’s theorem", "混合偏导数与泰勒定理", [("MVA", [3])]),
        ("The inverse function theorem", "反函数定理", [("MVA", [4])]),
        ("Implicit functions and constant rank", "隐函数与常秩", [("MVA", [5])]),
        ("Curvature under constraints", "约束下的曲率", [("MVA", [6])]),
        ("Change of variables in several dimensions", "重积分换元法", [("MVA", [7])]),
        ("Locating a source with two sensors", "用两个传感器定位信号源", [("MVA", [8])]),
    ]),
    ("Complex analysis", "复分析", [
        ("Complex geometry, exponentials and logarithm branches", "复数的几何意义、复指数与对数分支", [("CA", [1, 2])]),
        ("Complex differentiation and the Cauchy–Riemann equations", "复微分与柯西–黎曼方程", [("CA", [3])]),
        ("Contour integrals and Cauchy’s integral formula", "围道积分与柯西积分公式", [("CA", [4, 5])]),
        ("Taylor and Laurent series", "泰勒级数与洛朗级数", [("CA", [6])]),
        ("Isolated singularities and the residue theorem", "孤立奇点与留数定理", [("CA", [7, 8])]),
    ]),
    ("Measure theory", "测度论", [
        ("Sigma-algebras and measures", "σ 代数与测度", [("MT", [1, 2])]),
        ("Outer measure and Lebesgue measure", "外测度与勒贝格测度", [("MT", [3])]),
        ("Measurable functions and almost-everywhere statements", "可测函数与几乎处处成立的命题", [("MT", [4])]),
        ("Lebesgue integrals, monotone and dominated convergence", "勒贝格积分、单调收敛与控制收敛", [("MT", [5, 6])]),
        ("Product measures and iterated integrals", "乘积测度与累次积分", [("MT", [7])]),
        ("Densities and changes of measure", "密度与测度变换", [("MT", [8])]),
    ]),
    ("Functional analysis", "泛函分析", [
        ("Normed spaces, completeness and fixed points", "赋范空间、完备性与不动点", [("FA", [1, 2])]),
        ("Bounded operators, linear functionals and Hahn–Banach", "有界算子、线性泛函与哈恩–巴拿赫定理", [("FA", [3, 4])]),
        ("Hilbert spaces, projection and representation", "希尔伯特空间、投影与表示", [("FA", [5, 6])]),
        ("Uniform boundedness and open mapping", "一致有界原理与开映射定理", [("FA", [7])]),
        ("Compact operators and finite-rank approximation", "紧算子与有限秩逼近", [("FA", [8])]),
    ]),
    ("Fourier analysis", "傅里叶分析", [
        ("Trigonometric polynomials and Fourier coefficients", "三角多项式与傅里叶系数", [("FO", [1])]),
        ("Partial sums and the Dirichlet kernel", "部分和与狄利克雷核", [("FO", [2])]),
        ("Pointwise convergence and Fejér means", "逐点收敛与费耶尔平均", [("FO", [3])]),
        ("Mean-square convergence and Parseval’s identity", "均方收敛与帕塞瓦尔恒等式", [("FO", [4])]),
        ("The Fourier transform on the line", "实轴上的傅里叶变换", [("FO", [5])]),
        ("Convolution and Fourier inversion", "卷积与傅里叶反演", [("FO", [6])]),
        ("Sampling and the discrete Fourier transform", "采样与离散傅里叶变换", [("FO", [7])]),
        ("Heat flow on a ring", "圆环上的热传导", [("FO", [8])]),
    ]),
    ("Calculus of variations", "变分法", [
        ("Functionals and first variations", "泛函与一阶变分", [("CV", [1])]),
        ("Euler–Lagrange equations", "欧拉–拉格朗日方程", [("CV", [2])]),
        ("Free endpoints and natural conditions", "自由端点与自然边界条件", [("CV", [3])]),
        ("Constraints and multipliers", "约束与乘子", [("CV", [4])]),
        ("Second variations and convexity", "二阶变分与凸性", [("CV", [5])]),
        ("Existence by the direct method", "直接法与解的存在性", [("CV", [6])]),
        ("Rayleigh quotients and vibration", "瑞利商与振动", [("CV", [7])]),
        ("The vibration of a string with variable density", "变密度弦的振动", [("CV", [8])]),
    ]),
    ("Distributions and Sobolev spaces", "广义函数与索伯列夫空间", [
        ("Test functions and distributions", "检验函数与广义函数", [("SOB", [1])]),
        ("Differentiating jumps", "跳跃处的求导", [("SOB", [2])]),
        ("Mollifiers and approximation", "磨光核与逼近", [("SOB", [3])]),
        ("Weak derivatives and Sobolev spaces", "弱导数与索伯列夫空间", [("SOB", [4])]),
        ("Boundary traces and compactness", "边界迹与紧性", [("SOB", [5])]),
        ("Dual loads and weak solutions", "对偶空间中的载荷与弱解", [("SOB", [6])]),
        ("Diffusion across an interface", "界面两侧的扩散", [("SOB", [7])]),
        ("Resolving a point source with finite elements", "用有限元法求解点源问题", [("SOB", [8])]),
    ]),
    ("Linear algebra", "线性代数", [
        ("Vectors and dot products", "向量与点积", [("LA", [1]), ("F", [9])]),
        ("Linear systems and matrices", "线性方程组与矩阵", [("LA", [2, 3]), ("F", [10])]),
        ("Subspaces, bases and rank", "子空间、基与秩", [("LA", [4, 5]), ("F", [11])]),
        ("Determinants, inverses and LU", "行列式、逆矩阵与 LU 分解", [("LA", [6])]),
        ("Orthogonality, QR and least squares", "正交性、QR 分解与最小二乘", [("LA", [7, 8]), ("F", [12])]),
        ("Eigenvalues and quadratic forms", "特征值与二次型", [("LA", [9, 10]), ("F", [13])]),
        ("Singular values, pseudoinverses and low-rank approximation", "奇异值、伪逆与低秩近似", [("LA", [11, 12]), ("F", [14])]),
        ("Principal component analysis (PCA)", "主成分分析（PCA）", [("LA", [(12, "pca")]), ("F", [(14, "s5"), (23, "s6")])]),
        ("Matrix powers, spectral radius and stability", "矩阵幂、谱半径与稳定性", [("F", [(13, "s5")]), ("AIM", [(17, "products")])]),
        ("Gradients through time and graph message passing", "随时间传播的梯度与图上的消息传递", [("AIM", [17])]),
        ("Attention and rotary position embeddings", "注意力的几何与旋转位置编码", [("AIM", [15])]),
    ]),
    ("Abstract algebra", "抽象代数", [
        ("Groups, symmetries and subgroups", "群、对称与子群", [("AA", [1, 2])]),
        ("Cosets and Lagrange’s theorem", "陪集与拉格朗日定理", [("AA", [3])]),
        ("Homomorphisms and quotient groups", "同态与商群", [("AA", [4])]),
        ("Group actions and counting", "群作用与计数", [("REP", [1, 6]), ("AA", [5])]),
        ("Rings, units, ideals and quotient rings", "环、单位、理想与商环", [("COM", [1, 3]), ("AA", [6, 7])]),
        ("Polynomials and field extensions", "多项式与扩域", [("GAL", [1]), ("AA", [8])]),
    ]),
    ("Field extensions and Galois theory", "域扩张与伽罗瓦理论", [
        ("Adjoining a root to a field", "向域中添加一个根", [("GAL", [1])]),
        ("Extension degrees and towers of fields", "扩张次数与域塔", [("GAL", [2])]),
        ("Splitting fields and separability", "分裂域与可分性", [("GAL", [3])]),
        ("Embeddings and conjugates", "嵌入与共轭根", [("GAL", [4])]),
        ("Galois groups as permutation groups", "作为置换群的伽罗瓦群", [("GAL", [5])]),
        ("The Galois correspondence", "伽罗瓦对应", [("GAL", [6])]),
        ("Every subfield of a cubic splitting field", "三次多项式分裂域的所有中间域", [("GAL", [7])]),
        ("Straightedge and compass constructions", "尺规作图", [("GAL", [8])]),
    ]),
    ("Representations of finite groups", "有限群表示论", [
        ("Group actions by matrices", "用矩阵表示群作用", [("REP", [1])]),
        ("Invariant subspaces and Maschke’s theorem", "不变子空间与马施克定理", [("REP", [2])]),
        ("Intertwiners and Schur’s lemma", "交织映射与舒尔引理", [("REP", [3])]),
        ("Characters and orthogonality", "特征标与正交性", [("REP", [4])]),
        ("The regular representation and completeness", "正则表示与特征标的完备性", [("REP", [5])]),
        ("The character table of the symmetric group on three letters", "三元对称群的特征标表", [("REP", [6])]),
        ("Tensor products, symmetric squares and exterior squares", "张量积、对称平方与外平方", [("REP", [7])]),
        ("Eight vertices of a rotating cube", "旋转立方体的八个顶点", [("REP", [8])]),
    ]),
    ("Commutative algebra", "交换代数", [
        ("Prime ideals and radicals", "素理想与理想的根", [("COM", [1])]),
        ("Modules and exact sequences", "模与正合列", [("COM", [2])]),
        ("Localisation and surviving primes", "局部化与保留下来的素理想", [("COM", [3])]),
        ("Local rings and local tests", "局部环与局部判据", [("COM", [4])]),
        ("Noetherian rings and modules", "诺特环与诺特模", [("COM", [5])]),
        ("Nakayama’s lemma and minimal generators", "中山引理与生成元的最少个数", [("COM", [6])]),
        ("Integral dependence and finite extensions", "整依赖与有限扩张", [("COM", [7])]),
        ("Normalising the cusp", "尖点曲线的正规化", [("COM", [8])]),
    ]),
    ("Algebraic geometry", "代数几何", [
        ("Affine algebraic sets", "仿射代数集", [("AG", [1])]),
        ("Vanishing ideals and the Nullstellensatz", "消失理想与零点定理", [("AG", [2])]),
        ("Irreducibility and coordinate rings", "不可约性与坐标环", [("AG", [3])]),
        ("Polynomial maps and rational inverses", "多项式映射与有理逆映射", [("AG", [4])]),
        ("Tangents and singular points", "切空间与奇点", [("AG", [5])]),
        ("Projective space and its charts", "射影空间及其坐标图", [("AG", [6])]),
        ("Projective closure", "射影闭包", [("AG", [7])]),
        ("Counting intersections on a conic", "计算二次曲线上的交点数", [("AG", [8])]),
    ]),
    ("Category theory", "范畴论", [
        ("Objects, arrows and commuting diagrams", "对象、态射与交换图", [("CAT", [1])]),
        ("Isomorphisms, cancellation and special objects", "同构、消去律与特殊对象", [("CAT", [2])]),
        ("Functors and natural transformations", "函子与自然变换", [("CAT", [3])]),
        ("Products, coproducts and universal properties", "积、余积与泛性质", [("CAT", [4])]),
        ("Pullbacks, pushouts and limits", "拉回、推出与极限", [("CAT", [5])]),
        ("Representable functors and the Yoneda lemma", "可表函子与米田引理", [("CAT", [6])]),
        ("Adjunctions and free constructions", "伴随与自由构造", [("CAT", [7])]),
        ("A catalogue migration that preserves joins", "保持连接结果的目录迁移", [("CAT", [8])]),
    ]),
    ("Euclidean geometry", "欧氏几何", [
        ("Angles, parallels and the triangle sum", "角、平行线与三角形内角和", [("EG", [1])]),
        ("Congruence and perpendicular bisectors", "全等与垂直平分线", [("EG", [2])]),
        ("Area and the Pythagorean theorem", "面积与勾股定理", [("EG", [3])]),
        ("Similarity, scale and indirect measurement", "相似、比例与间接测量", [("EG", [4])]),
        ("Chords, arcs and inscribed angles", "弦、弧与圆周角", [("EG", [5])]),
        ("Power of a point and tangent lengths", "点的幂与切线长", [("EG", [6])]),
        ("Reflections and shortest routes", "反射与最短路径", [("EG", [7])]),
        ("The smallest disk covering three towns", "覆盖三座城镇的最小圆盘", [("EG", [8])]),
    ]),
    ("Geometry and topology", "几何与拓扑", [
        ("Euclidean motions, curves and curvature", "欧氏运动、曲线与曲率", [("DG", [1, 2]), ("GT", [1, 2])]),
        ("Metric spaces and topologies", "度量空间与拓扑", [("GT", [3, 4])]),
        ("Continuity and homeomorphisms", "连续性与同胚", [("GT", [5])]),
        ("Compactness and connectedness", "紧致性与连通性", [("GT", [6, 7])]),
        ("Surfaces and the Euler characteristic", "曲面与欧拉示性数", [("AT", [6, 8]), ("GT", [8])]),
    ]),
    ("Differential geometry", "微分几何", [
        ("Arc length and plane curvature", "平面曲线的弧长与曲率", [("DG", [1])]),
        ("Frames along space curves", "空间曲线的标架", [("DG", [2])]),
        ("Surface patches and tangent planes", "曲面参数片与切平面", [("DG", [3])]),
        ("The first fundamental form", "第一基本形式", [("DG", [4])]),
        ("Normal and principal curvatures", "法曲率与主曲率", [("DG", [5])]),
        ("Geodesics on surfaces", "曲面上的测地线", [("DG", [6])]),
        ("Parallel transport", "平行移动", [("DG", [7])]),
        ("Curvature and area on the sphere", "球面上的曲率与面积", [("DG", [8])]),
    ]),
    ("Algebraic topology", "代数拓扑", [
        ("Homotopies and deformation retracts", "同伦与形变收缩", [("AT", [1])]),
        ("The fundamental group", "基本群", [("AT", [2])]),
        ("Winding around a circle", "圆周上环路的绕数", [("AT", [3])]),
        ("Covering spaces and lifting", "覆叠空间与提升", [("AT", [4])]),
        ("The torus and its loops", "环面与环路", [("AT", [5])]),
        ("Simplicial complexes and chains", "单纯复形与链", [("AT", [6])]),
        ("Homology over the two-element field", "二元域上的同调", [("AT", [7])]),
        ("Triangulated surfaces and Euler characteristic", "曲面的三角剖分与欧拉示性数", [("AT", [8])]),
    ]),
    ("Smooth manifolds", "光滑流形", [
        ("Charts and smooth atlases", "坐标卡与光滑图册", [("SM", [1])]),
        ("Smooth maps and tangent vectors", "光滑映射与切向量", [("SM", [2])]),
        ("Submanifolds and regular values", "子流形与正则值", [("SM", [3])]),
        ("Vector fields, flows and brackets", "向量场、流与李括号", [("SM", [4])]),
        ("Covectors and differential forms", "余切向量与微分形式", [("SM", [5])]),
        ("Exterior differentiation", "外微分", [("SM", [6])]),
        ("Orientation and integration", "定向与积分", [("SM", [7])]),
        ("Stokes’ theorem on manifolds", "流形上的斯托克斯定理", [("DF", [3, 5]), ("SM", [8])]),
    ]),
    ("Differential forms and integration", "微分形式与积分", [
        ("Work, flux and the Hodge star", "功、通量与霍奇星算子", [("DF", [1])]),
        ("Integrals over parametrised cells", "参数化胞腔上的积分", [("DF", [2])]),
        ("Boundaries and Stokes’ formula on cubes", "边界与立方体上的斯托克斯公式", [("DF", [3])]),
        ("Homotopies and the Poincaré lemma", "同伦与庞加莱引理", [("DF", [4])]),
        ("Periods and de Rham cohomology", "周期与德拉姆上同调", [("DF", [5])]),
        ("Edge data and discrete cochains", "边数据与离散上链", [("DF", [6])]),
        ("Whitney forms on triangles", "三角形上的惠特尼形式", [("DF", [7])]),
        ("Circulation around a missing cell", "缺失网格单元周围的环流", [("DF", [8])]),
    ]),
    ("Matrix Lie groups", "矩阵李群", [
        ("Matrix groups as manifolds", "作为流形的矩阵群", [("LIE", [1])]),
        ("The matrix exponential", "矩阵指数", [("LIE", [2])]),
        ("The Lie algebra at the identity", "单位元处的李代数", [("LIE", [3])]),
        ("Homomorphisms and the adjoint action", "同态与伴随作用", [("LIE", [4])]),
        ("Rotations in three dimensions", "三维旋转", [("LIE", [5])]),
        ("Unit quaternions and the double cover", "单位四元数与二重覆叠", [("LIE", [6])]),
        ("Orbits and stabilisers", "轨道与稳定子", [("LIE", [7])]),
        ("Rigid motions and screw axes", "刚体运动与螺旋轴", [("LIE", [8])]),
    ]),
    ("Probability, statistics and information", "概率、统计与信息论", [
        ("Conditional probability and independence", "条件概率与独立性", [("PS", [1])]),
        ("Counts, waiting times and distributions", "计数、等待时间与概率分布", [("PS", [2])]),
        ("Markov chains, stationary distributions and hitting times", "马尔可夫链、平稳分布与首达时间", [("SP", [1, 2, 3]), ("PS", [4])]),
        ("Probability and Bayes' rule", "概率与贝叶斯法则", [("BS", [1]), ("F", [21]), ("AIM", [1]), ("CS", [4])]),
        ("Random variables, distributions and expectation", "随机变量、分布与期望", [("F", [22, 23])]),
        ("Joint distributions, covariance and conditional expectation", "联合分布、协方差与条件期望", [("MP", [4]), ("PS", [3]), ("F", [(23, "s3")])]),
        ("Limit theorems, concentration and Monte Carlo", "极限定理、集中不等式与蒙特卡洛方法", [("MP", [6, 7]), ("PS", [5]), ("F", [24])]),
        ("Importance sampling and policy updates", "重要性采样与策略更新", [("AIM", [(13, "ratio")])]),
        ("Estimation and likelihood", "估计与似然", [("SI", [2, 4, 6]), ("PS", [6]), ("F", [25]), ("AIM", [2])]),
        ("Bayesian updating and prediction", "贝叶斯更新与预测", [("BS", [2, 5, 8]), ("F", [(25, "s5")]), ("RL", [(1, "thompson")])]),
        ("Confidence intervals, hypothesis tests and experiments", "置信区间、假设检验与实验设计", [("SI", [7, 8]), ("PS", [7]), ("F", [26])]),
        ("Bootstrap and permutation tests", "自助法与置换检验", [("F", [(26, "s4")])]),
        ("Regression, residuals and prediction", "回归、残差与预测", [("LM", [1, 2, 3, 5]), ("PS", [8]), ("F", [(26, "s5")])]),
        ("Time series forecasting and evaluation", "时间序列预测与评估", [("TS", [4, 8]), ("AI", [(4, "s8")])]),
        ("Queueing delays and Little's law", "排队延迟与利特尔定律", [("AI", [(10, "s12")]), ("SYS", [(3, "feeding")])]),
        ("Comparing two models on one test set", "在同一测试集上比较两个模型", [("AIM", [18])]),
        ("Entropy, cross-entropy and KL divergence", "熵、交叉熵与 KL 散度", [("F", [27]), ("AIM", [3])]),
        ("Mutual information and the data processing inequality", "互信息与数据处理不等式", [("F", [(27, "s5")])]),
        ("Perplexity and sampling", "困惑度与采样", [("AIM", [4])]),
        ("Contrastive learning and InfoNCE", "对比学习与 InfoNCE", [("AIM", [11])]),
    ]),
    ("Measure-theoretic probability", "测度概率论", [
        ("Probability spaces and distributions", "概率空间与分布", [("MP", [1])]),
        ("Independence and tail events", "独立性与尾事件", [("MP", [2])]),
        ("Modes of convergence and uniform integrability", "收敛方式与一致可积性", [("MP", [3])]),
        ("Conditional expectation", "条件期望", [("MP", [4])]),
        ("Martingale convergence", "鞅收敛", [("MP", [5])]),
        ("Independent sums and strong laws", "独立随机变量之和与强大数定律", [("MP", [6])]),
        ("Characteristic functions and the central limit theorem", "特征函数与中心极限定理", [("MP", [7])]),
        ("Changing probability measures", "概率测度变换", [("MP", [8])]),
    ]),
    ("Stochastic processes", "随机过程", [
        ("Markov chains and path probabilities", "马尔可夫链与路径概率", [("SP", [1])]),
        ("Hitting times and returns", "首达时间与首返时间", [("SP", [2])]),
        ("Invariant laws and convergence", "不变分布与收敛", [("SP", [3])]),
        ("Poisson processes and waiting times", "泊松过程与等待时间", [("SP", [4])]),
        ("Continuous-time chains and generators", "连续时间马尔可夫链与生成元", [("SP", [5])]),
        ("Martingales and stopping times", "鞅与停时", [("MP", [5]), ("SP", [6])]),
        ("Brownian motion and first passage", "布朗运动与首次穿越", [("SP", [7])]),
        ("Capacity planning for a queue", "排队系统的容量规划", [("SP", [8])]),
    ]),
    ("Statistical inference", "统计推断", [
        ("Statistical models and identifiability", "统计模型与可识别性", [("SI", [1])]),
        ("Likelihood and sufficiency", "似然与充分性", [("SI", [2])]),
        ("Exponential families and completeness", "指数族与完备性", [("SI", [3])]),
        ("Estimation and risk", "估计与风险", [("SI", [4])]),
        ("Scores and information bounds", "得分与信息下界", [("SI", [5])]),
        ("Likelihood asymptotics", "似然的渐近理论", [("SI", [6])]),
        ("Tests and confidence sets", "检验与置信集", [("SI", [7])]),
        ("Inference with censored lifetimes", "删失寿命数据的统计推断", [("SI", [8])]),
    ]),
    ("Linear models and experimental design", "线性模型与试验设计", [
        ("Design matrices and estimable effects", "设计矩阵与可估效应", [("LM", [1])]),
        ("Least squares and the Gauss–Markov theorem", "最小二乘与高斯–马尔可夫定理", [("LM", [2])]),
        ("Gaussian inference and prediction", "正态模型下的推断与预测", [("LM", [3])]),
        ("Nested models, ANOVA and contrasts", "嵌套模型、方差分析与对比", [("LM", [4])]),
        ("Leverage, influence and model checks", "杠杆值、影响度与模型检验", [("LM", [5])]),
        ("Randomisation, blocking and replication", "随机化、区组与重复", [("LM", [6])]),
        ("Factorial designs and interactions", "析因设计与交互作用", [("LM", [7])]),
        ("A blocked factorial study", "一项区组析因试验", [("LM", [8])]),
    ]),
    ("Bayesian statistics", "贝叶斯统计", [
        ("Bayesian models and conditioning", "贝叶斯模型与条件化", [("BS", [1])]),
        ("Conjugacy and posterior prediction", "共轭先验与后验预测", [("BS", [2])]),
        ("Prior design and sensitivity", "先验设计与敏感性", [("BS", [3])]),
        ("Credible sets and decisions under loss", "可信集与基于损失函数的决策", [("BS", [4])]),
        ("Posterior predictive checks", "后验预测检验", [("BS", [5])]),
        ("Hierarchical models and partial pooling", "分层模型与部分汇聚", [("BS", [6])]),
        ("Posterior simulation and diagnostics", "后验模拟与诊断", [("BS", [7])]),
        ("Predicting defects in a new batch", "预测新批次中的缺陷数", [("BS", [8])]),
    ]),
    ("Time series", "时间序列", [
        ("Stationarity and autocovariance", "平稳性与自协方差", [("TS", [1])]),
        ("White noise and moving averages", "白噪声与移动平均", [("TS", [2])]),
        ("Autoregression and ARMA models", "自回归与 ARMA 模型", [("TS", [3])]),
        ("Forecasts and innovations", "预测与新息", [("TS", [4])]),
        ("Estimation and residual checks", "估计与残差检验", [("TS", [5])]),
        ("Spectra and periodicity", "频谱与周期性", [("TS", [6])]),
        ("Trend, seasonality and differencing", "趋势、季节性与差分", [("TS", [7])]),
        ("Evaluating forecasts in time order", "按时间顺序评估预测", [("TS", [8])]),
    ]),
    ("Optimisation and numerical computing", "优化与数值计算", [
        ("Projections and separating hyperplanes", "投影与分离超平面", [("OPT", [1])]),
        ("Subgradients and weighted medians", "次梯度与加权中位数", [("OPT", [2])]),
        ("Linear programming and the simplex method", "线性规划与单纯形法", [("OPT", [3])]),
        ("Equality constraints and reduced curvature", "等式约束与约化曲率", [("OPT", [4])]),
        ("Inequality constraints and marginal values", "不等式约束与边际价值", [("OPT", [5])]),
        ("Convex conjugates and the smooth maximum", "凸共轭与光滑最大值", [("OPT", [6])]),
        ("Proximal gradient and sparse fitting", "近端梯度法与稀疏拟合", [("OPT", [7])]),
        ("Transport costs and dual potentials", "运输成本与对偶势", [("OPT", [8])]),
        ("Convexity and gradient methods", "凸性与梯度方法", [("F", [19]), ("AIM", [5])]),
        ("Optimisation in several variables", "多元优化", [("MVA", [3, 6]), ("C", [18])]),
        ("Constraints, Lagrange multipliers and duality", "约束、拉格朗日乘子与对偶", [("MVA", [6]), ("CV", [4]), ("F", [20]), ("C", [(18, "lagrange")])]),
        ("KKT conditions and quadratic programming", "KKT 条件与二次规划", [("OPT", [5]), ("F", [(20, "s3")]), ("CT", [(11, "qp")])]),
        ("Stochastic optimisation, Adam and regularisation", "随机优化、Adam 与正则化", [("F", [28]), ("AIM", [6])]),
        ("Newton's method for finding roots", "用牛顿法求根", [("NA", [3]), ("C", [(7, "newton")])]),
        ("Numerical differentiation and integration", "数值微分与数值积分", [("NA", [6]), ("C", [(4, "numerical"), (11, "numerical")]), ("F", [(16, "s6"), (17, "s5")])]),
        ("Euler and Runge–Kutta methods", "欧拉法与龙格–库塔法", [("NA", [7]), ("C", [(13, "euler")]), ("F", [(17, "s6")])]),
        ("Floating point, conditioning and stability", "浮点数、条件数与数值稳定性", [("NA", [1, 2]), ("F", [29]), ("AIM", [7]), ("LA", [8])]),
        ("Bisection and root-finding safeguards", "二分法与求根迭代的收敛保障", [("NA", [3])]),
        ("Pivoting, residuals and linear system error", "选主元、残差与线性方程组的求解误差", [("NA", [4])]),
        ("Polynomial interpolation and Chebyshev nodes", "多项式插值与切比雪夫节点", [("NA", [5])]),
        ("Time stepping and stiffness", "时间推进与刚性", [("NA", [7])]),
        ("Finite differences for the heat equation", "热方程的有限差分法", [("NA", [8])]),
        ("Number formats, quantisation and mixed precision", "数值格式、量化与混合精度", [("AIM", [8, 19])]),
        ("Counting FLOPs, bytes and time", "浮点运算次数、字节数与运行时间", [("AIM", [20])]),
    ]),
    ("Scientific computing", "科学计算", [
        ("Computational experiments and verification", "计算实验与验证", [("SC", [1])]),
        ("Arrays and memory layout", "数组与内存布局", [("SC", [2])]),
        ("Sparse matrices and matrix-free operators", "稀疏矩阵与无矩阵算子", [("SC", [3])]),
        ("Conjugate gradients and preconditioning", "共轭梯度法与预条件技术", [("SC", [4])]),
        ("Parallel reductions and reproducibility", "并行归约与可复现性", [("SC", [5])]),
        ("Monte Carlo and variance reduction", "蒙特卡洛方法与方差缩减", [("SC", [6])]),
        ("Automatic differentiation and adjoints", "自动微分与伴随法", [("SC", [7])]),
        ("An inverse problem for the heat equation", "热方程反问题", [("SC", [8])]),
    ]),
    ("Mathematics of machine learning", "机器学习中的数学", [
        ("Generalisation, kernels and learning theory", "泛化、核方法与学习理论", [("F", [30])]),
        ("The ELBO and the reparameterisation trick", "ELBO 与重参数化技巧", [("AIM", [9])]),
        ("Noise, score functions and diffusion", "噪声、得分函数与扩散", [("AIM", [10])]),
        ("Convolution and Fourier transforms", "卷积与傅里叶变换", [("AIM", [16]), ("CT", [(5, "bandwidth")])]),
        ("Markov decision processes and Bellman equations", "马尔可夫决策过程与贝尔曼方程", [("RL", [2, 3])]),
        ("Policy gradients", "策略梯度", [("AIM", [12]), ("RL", [9])]),
        ("PPO, KL divergence estimation and preference optimisation", "PPO、KL 散度估计与偏好优化", [("AIM", [13, 14]), ("RL", [10])]),
    ]),
    ("Mathematical modelling", "数学建模", [
        ("Quantities, units and dimensional analysis", "变量、单位与量纲分析", [("MOD", [1])]),
        ("Mass balance and the mixing assumption", "质量守恒与混合假设", [("MOD", [2])]),
        ("Batch processes and the continuous limit", "分批过程与连续极限", [("MOD", [3])]),
        ("Least squares on the log scale", "对数尺度上的最小二乘法", [("MOD", [4])]),
        ("Identifiability and better experiments", "可辨识性与实验设计", [("MOD", [5])]),
        ("Testing predictions on later observations", "用后续观测检验预测", [("MOD", [6])]),
        ("Sensitivity and worst-case bounds", "灵敏度与最坏情形界", [("MOD", [7])]),
        ("Optimising a rinse plan under two constraints", "两个约束下冲洗方案的优化", [("MOD", [8])]),
    ]),
    ("Differential equations", "微分方程", [
        ("Initial values, uniqueness and forcing", "初值、解的唯一性与外部激励", [("DE", [1, 2])]),
        ("Oscillations and resonance", "振动与共振", [("DE", [3])]),
        ("Linear systems, phase lines and bifurcations", "线性系统、相线与分岔", [("DS", [3, 4, 6]), ("DE", [4, 5])]),
        ("Boundary values and eigenfunctions", "边值问题与特征函数", [("DE", [6])]),
        ("Fourier series and the heat equation", "傅里叶级数与热方程", [("PDE", [5]), ("DE", [7])]),
        ("Transport and the wave equation", "输运与波动方程", [("PDE", [1, 3]), ("DE", [8])]),
    ]),
    ("Partial differential equations", "偏微分方程", [
        ("Equations, data and characteristics", "方程、数据与特征线", [("PDE", [1])]),
        ("Conservation laws and shocks", "守恒律与激波", [("PDE", [2])]),
        ("Waves on the line", "实轴上的波", [("PDE", [3])]),
        ("Boundary conditions and normal modes", "边界条件与简正模态", [("PDE", [4])]),
        ("Diffusion on an interval", "区间上的扩散", [("PDE", [5])]),
        ("Harmonic functions and the Dirichlet problem", "调和函数与狄利克雷问题", [("PDE", [6])]),
        ("Weak solutions of Poisson’s equation", "泊松方程的弱解", [("SOB", [4, 6, 8]), ("PDE", [7])]),
        ("Finite differences and stability", "有限差分与稳定性", [("PDE", [8])]),
    ]),
    ("Dynamical systems", "动力系统", [
        ("Iteration and orbits", "迭代与轨道", [("DS", [1])]),
        ("Fixed points and cycles", "不动点与周期轨道", [("DS", [2])]),
        ("Flows and phase lines", "流与相线", [("DS", [3])]),
        ("Linear systems and phase portraits", "线性系统与相图", [("DS", [4])]),
        ("Nonlinear stability and Lyapunov functions", "非线性稳定性与李雅普诺夫函数", [("DS", [5])]),
        ("Bifurcations", "分岔", [("DS", [6])]),
        ("Periodic motion and return maps", "周期运动与回归映射", [("DS", [7])]),
        ("Symbolic dynamics and chaos", "符号动力系统与混沌", [("DS", [8])]),
    ]),
    ("Classical mechanics", "经典力学", [
        ("Motion and Newton’s laws", "运动与牛顿定律", [("CM", [1])]),
        ("Work and potential energy", "功与势能", [("CM", [2])]),
        ("Momentum and collisions", "动量与碰撞", [("CM", [3])]),
        ("Central forces and Kepler orbits", "中心力与开普勒轨道", [("CM", [4])]),
        ("Constraints and Lagrange’s equations", "约束与拉格朗日方程", [("CV", [2, 4]), ("CM", [5])]),
        ("Rigid rotation and inertia", "刚体转动与转动惯量", [("CM", [6])]),
        ("Hamiltonian dynamics", "哈密顿动力学", [("CM", [7])]),
        ("Conservation and errors in a computed orbit", "轨道计算中的守恒量与误差", [("CM", [8])]),
    ]),
    ("Dynamics and control", "动态系统与控制", [
        ("Feedback, open and closed loops", "反馈、开环与闭环", [("CT", [1])]),
        ("State-space models and linearisation", "状态空间模型与线性化", [("DE", [4, 5]), ("CT", [2])]),
        ("Transfer functions, poles and the Laplace transform", "传递函数、极点与拉普拉斯变换", [("CT", [3])]),
        ("PID control", "PID 控制", [("CT", [4])]),
        ("Frequency response and Bode plots", "频率响应与伯德图", [("CT", [5])]),
        ("Stability margins, the Nyquist criterion and time delay", "稳定裕度、奈奎斯特判据与时滞", [("CT", [6])]),
        ("Sampling and digital control", "采样与数字控制", [("CT", [7])]),
        ("Controllability, observability and pole placement", "可控性、可观测性与极点配置", [("CT", [8])]),
        ("Optimal control with the linear quadratic regulator", "线性二次型调节器与最优控制", [("CT", [9])]),
        ("State estimation with the Kalman filter", "用卡尔曼滤波器估计状态", [("CT", [10])]),
        ("Model predictive control", "模型预测控制", [("CT", [11])]),
        ("System identification and an autoscaler", "系统辨识与自动扩缩器", [("CT", [12])]),
    ]),
    ("Capstones", "综合项目", [
        ("A verified dependency planner (CS route) and a checked learning pipeline (AI route)",
         "验证依赖规划器的正确性（计算机科学路线）与检验机器学习流程（人工智能路线）", [("F", [31, 32])]),
    ]),
]

# Markdown used positional anchors for Chinese headings. Keep those published
# fragment identifiers stable when another section is inserted ahead of them.
OLD_ZH_IDS = {title: f"_{i}" for i, title in enumerate((
    "微积分预备知识", "数学语言、逻辑与证明", "集合论与数理逻辑", "离散数学与组合数学",
    "图论", "初等数论", "微积分与分析", "复分析", "测度论", "泛函分析", "傅里叶分析",
    "线性代数", "抽象代数", "域扩张与伽罗瓦理论", "几何与拓扑", "微分几何", "代数拓扑",
    "光滑流形", "概率、统计与信息论", "测度概率论", "随机过程", "优化与数值计算",
    "机器学习中的数学", "数学建模", "微分方程", "偏微分方程", "动力系统", "经典力学",
    "动态系统与控制", "综合项目",
), start=2)}

missing = []
def cell(entries, lang, root):
    parts = []
    for key, mods in entries:
        folder, en_short, zh_short = SERIES[key][:3]
        links = []
        for ref in mods:
            m, section = ref if isinstance(ref, tuple) else (ref, None)
            target = f"{folder}/module_{m:02d}_{'EN' if lang == 'en' else 'ZH'}.html"
            path = Path(root, target)
            if section:
                target += f"#{section}"
            if not path.is_file() or (section and f'id="{section}"' not in path.read_text(encoding="utf-8")):
                missing.append(target)
            links.append(f"[{m}]({'../' if lang == 'en' else '../../'}{target})")
        parts.append(f"{en_short if lang == 'en' else zh_short} {', '.join(links)}")
    return " · ".join(parts)

def page(lang, root):
    en = lang == "en"
    up = "../" if en else "../../"
    out = ["---", "template: maths-topics.html", f"lang: {'en' if en else 'zh-CN'}", "---", ""]
    if en:
        out += ["# Mathematics by topic", "",
                "[Mathematics](../mathematics/index.md) · [Study path](../mathematics/study-path/index.md) · [中文版](zh/index.md)", "",
                "Select a module number to open the lesson. If you’re unsure where to start, "
                "try the [entry diagnostic](../math/diagnostic_EN.html) or [algebra refresher](../math/module_00_EN.html).", ""]
        groups = [("Mathematics series", MATHS), ("Related series", RELATED)]
    else:
        out += ["# 数学主题索引", "",
                "[数学](../../mathematics/zh/index.md) · [数学学习路线](../../mathematics/study-path/zh/index.md) · [English](../index.md)", "",
                "点击模块编号即可打开相应课程。不知道从哪里开始时，可以先做[入门诊断](../../math/diagnostic_ZH.html)，"
                "或从[代数复习](../../math/module_00_ZH.html)开始。", ""]
        groups = [("数学系列", MATHS), ("相关系列", RELATED)]
    key = "Course list and short names" if en else "课程列表与简称"
    out += ['<details class="rw-topic-key" markdown="1">', f'<summary>{key}</summary>', '']
    for title, courses in groups:
        out += [f"| {title} | {'Short name' if en else '简称'} |", "|---|---|"]
        for folder, en_short, zh_short, en_full, zh_full in courses.values():
            idx = f"{folder}/index.html" if en else f"{folder}/index_ZH.html"
            if not os.path.exists(os.path.join(root, idx)):
                missing.append(idx)
            alias = zh_full if en else en_full
            out.append(f'| [{en_full if en else zh_full}]({up}{idx}) | '
                       f'<span data-alias="{escape(alias)}">{en_short if en else zh_short}</span> |')
        out.append("")
    out += ["</details>", "", '<div class="rw-topic-filter" hidden></div>', ""]
    for en_sec, zh_sec, rows in TABLE:
        alias = zh_sec if en else en_sec
        slug = re.sub(r"[^a-z0-9]+", "-", en_sec.lower()).strip("-")
        heading = en_sec if en else f"{zh_sec} {{ #{OLD_ZH_IDS.get(zh_sec, slug)} }}"
        out += [f'<section class="rw-topic-group" data-alias="{escape(alias)}" markdown="1">', "",
                f"## {heading}", "",
                "| " + ("Topic" if en else "主题") + " | " + ("Where it is taught" if en else "讲授位置") + " |",
                "|---|---|"]
        for en_t, zh_t, entries in rows:
            other, title = (zh_t, en_t) if en else (en_t, zh_t)
            out.append(f'| <span data-alias="{escape(other)}">{escape(title)}</span> | '
                       f'{cell(entries, lang, root)} |')
        out.extend(["", "</section>", ""])
    return "\n".join(out)

if __name__ == "__main__":
    root = Path(sys.argv[1])
    en, zh = page("en", root), page("zh", root)
    for extra in ("mathematics/index.md", "mathematics/zh/index.md", "mathematics/study-path/index.md", "mathematics/study-path/zh/index.md",
                  "math/diagnostic_EN.html", "math/diagnostic_ZH.html"):
        if not (root / extra).is_file():
            missing.append(extra)
    rows = sum(len(r) for _, _, r in TABLE)
    links = sum(len(m) for _, _, r in TABLE for _, _, e in r for _, m in e)
    print(f"{len(TABLE)} sections, {rows} topics, {links} module links per language; missing targets: {missing or 'none'}")
    if missing:
        sys.exit(1)
    base = root / "maths-topics"
    (base / "zh").mkdir(parents=True, exist_ok=True)
    (base / "index.md").write_text(en, encoding="utf-8")
    (base / "zh" / "index.md").write_text(zh, encoding="utf-8")
