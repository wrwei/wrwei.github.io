import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',dir=path.join(ROOT,'src/figures',lang);fs.mkdirSync(dir,{recursive:true});
 const write=(n,title,desc,body)=>fs.writeFileSync(path.join(dir,`fig-32-${n}.svg`),svg(title,desc,body,350));
 let body=text(380,30,zh?'数据固定后，哪些信息可用于哪个阶段？':'Fixed data, explicit information flow',23,'middle');
 const labels=zh?['用种子 7 生成 1,000 行数据，用种子 11 按 600/200/200 划分','用训练集拟合标准化参数、PCA、各模型和常数基线','用验证集从 13 个候选方案中选优，另记最佳 PCA 方案','固定规则后，计算测试指标和条件置信区间']:['Seed 7 generates 1,000 rows. Seed 11 splits them 600/200/200.','Fit scaler, PCA, models and baseline on training rows','Validate 13 candidates and record the best PCA fit too','Freeze rules → test metrics and conditional intervals'];
 labels.forEach((label,i)=>{body+=box(35,55+i*66,690,48)+text(380,86+i*66,label,21,'middle');if(i<3)body+=arrow(380,105+i*66,380,116+i*66);});
 write(1,zh?'学习流程与各数据子集的用途':'Learning pipeline and split dependencies',zh?'按给定规则生成数据，再分层划分。用训练集拟合所有变换，用验证集从 13 个候选方案中作出选择。固定规则后才使用测试集，测试结果不参与拟合。':'Exact generation precedes stratified splitting; training fits all transforms, validation chooses among thirteen candidates, and frozen testing does not feed back into fitting.',body);
 body=text(380,30,zh?'求导前须明确各数组的形状':'Shapes are part of the derivative contract',23,'middle');
 [[65,'Z: n×d → A=[1,Z]: n×(d+1)'],[145,'θ: (d+1,) → t,p,y: (n,)'],[225,'g = Aᵀ(p−y)/n + λ(0,w): (d+1,)']].forEach(([y,label])=>{body+=box(35,y,690,64)+text(380,y+39,label,23,'middle');});
 body+=text(380,332,zh?'PCA 保留 k 个主成分后，以 k 替换 d，避免误广播成 n×n 数组。':'After PCA replace d by k; avoid unintended n×n broadcasting.',19,'middle');
 write(2,zh?'逻辑回归的数组形状与梯度':'Logistic shapes and gradient',zh?'设计矩阵有 n 行、d+1 列，参数向量长 d+1，得分、概率和标签向量均长 n。将设计矩阵的转置乘以残差向量，除以 n，再加上斜率惩罚项的梯度，即得参数梯度。使用 PCA 时用 k 替换 d。':'Design n by d-plus-one, parameter d-plus-one, logits probabilities and labels n; transposed residual mean plus slope penalty gives the parameter gradient; PCA uses k.',body);
 body=text(380,30,zh?'推导、求值和检查须使用同一目标函数':'Three implementations must express one objective',23,'middle');
 [[65,zh?'推导：平均负对数似然 + λ‖w‖²/2，截距 b 不受惩罚':'Derivation: mean NLL + λ‖w‖²/2; no b penalty'],[145,zh?'求值：直接用 logit 稳定地计算损失，不截断概率':'Evaluation: stable logit loss without changing the model'],[225,zh?'检查：对同一光滑目标做差分，保持求平均和惩罚方式不变':'Check: smooth differences with the same reduction and penalty']].forEach(([y,label])=>{body+=box(35,y,690,65)+text(380,y+40,label,21,'middle');});
 body+=text(380,332,zh?'若公式中漏掉了除以 n 这一步，减小步长 h 也无法修正。':'Reducing h cannot correct a missing division by n.',19,'middle');
 write(3,zh?'目标函数、稳定求值与梯度检查的一致性':'Matching the objective, numerical evaluation and gradient check',zh?'推导时对负对数似然取平均，且不惩罚截距。用原始 logit 稳定求值及计算数值导数时，都应使用相同的平均方式和惩罚项。':'The derivation, stable evaluation and numerical gradient check all use the mean negative log-likelihood with the same penalty on slopes and no penalty on the intercept.',body);
 body=text(380,30,zh?'各项结果分别能说明什么？':'State what each result establishes',23,'middle');
 const claims=zh?['梯度检查：在检查点附近核对实现','曲率与尺度：解释优化稳定性','固定模型后的测试：估计指定类别比例下的风险','分层区间：固定各类样本数和模型，近似量化不确定性']:['Gradient check: local implementation evidence','Curvature and scale: optimisation stability explanation','Frozen test: risk estimate for the declared mixture','Stratified intervals: approximate uncertainty, fixed counts/model'];
 claims.forEach((label,i)=>{body+=box(35,58+i*66,690,50)+text(380,90+i*66,label,20,'middle');});
 write(4,zh?'数值实验结论的适用范围':'What the numerical evidence establishes',zh?'梯度检查、曲率分析、固定模型后的测试和条件自助法各自回答不同的问题。单凭其中任何一项，都无法保证未来总体分布改变时的模型表现。':'Gradient, curvature, frozen testing and conditional bootstrap answer different questions and do not alone guarantee future shifted-population performance.',body);
}
