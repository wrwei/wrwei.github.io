import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',dir=path.join(ROOT,'src/figures',lang);fs.mkdirSync(dir,{recursive:true});
 const write=(n,title,desc,body)=>fs.writeFileSync(path.join(dir,`fig-30-${n}.svg`),svg(title,desc,body,350));
 let body=text(380,30,zh?'先选定模型并固定规则，再估计风险':'Select first, freeze before estimating',23,'middle');
 const stages=zh?['训练时拟合参数和数据变换','用验证集选择候选模型','固定模型和决策规则','用测试集估计目标风险']:['Train: parameters and transforms','Validate: candidate selection','Freeze: model and rules','Test: estimate target risk'];
 stages.forEach((label,i)=>{body+=box(35,52+i*66,690,47)+text(380,82+i*66,label,21,'middle');if(i<3)body+=arrow(380,101+i*66,380,114+i*66);});
 body+=text(380,336,zh?'说明各步骤之间的信息依赖关系时，应记录每一次标签的使用。':'Every use of labels belongs in the information-dependency account.',18,'middle');
 write(1,zh?'选择模型与固定规则后的测试':'Selection and frozen testing',zh?'用训练集拟合参数和数据变换，用验证集选择候选模型。固定所有规则后，再用独立测试集估计预先指定的目标风险。':'Training fits parameters and transforms, validation selects, all rules are frozen, then independent testing estimates the declared target risk.',body);
 body=text(380,30,zh?'证明半正定性，仅验证对称性还不够':'A PSD proof is stronger than symmetry',23,'middle');
 body+=box(35,65,690,91)+text(55,97,'k(s,t)=φ(s)ᵀφ(t); φ(t)=(1,t)',22)+text(55,135,'cᵀKc = ‖Σᵢ cᵢφ(xᵢ)‖² ≥ 0',24);
 body+=box(35,185,690,91,'#fff7ed','#c2410c')+text(55,219,'K=((1,2),(2,1)); c=(1,−1)',22)+text(55,257,'cᵀKc = −2',24)+text(380,327,zh?'即使矩阵对称且对角元均为正，二次型仍可能取负值。':'Positive diagonal and symmetry do not exclude a negative quadratic form.',18,'middle');
 write(2,zh?'特征向量组合的范数平方与二次型取负值的反例':'Feature sum of squares and negative witness',zh?'由特征内积定义的核，其二次型等于特征向量线性组合的范数平方，因而非负。对角元为 1、非对角元为 2 的二阶对称矩阵在向量 (1, −1) 处的二次型值为 −2。':'Feature-kernel quadratic forms are squared norms; the symmetric positive-diagonal matrix one-two-two-one has vector one-minus-one giving minus two.',body);
 body=text(380,30,zh?'软间隔中的得分、松弛变量与范数':'Soft margin: score, slack and norm',23,'middle')+text(380,88,'yᵢ(wᵀφᵢ+b) ≥ 1−ξᵢ; ξᵢ≥0',25,'middle');
 body+=box(35,125,690,75)+text(380,170,'min ½‖w‖² + CΣᵢξᵢ',25,'middle')+text(380,246,'ξᵢ* = max(0,1−yᵢfᵢ)',24,'middle')+text(380,296,zh?'截距不受约束时的对偶条件：Σᵢαᵢyᵢ=0':'Free-intercept dual condition: Σᵢαᵢyᵢ=0',21,'middle')+text(380,331,zh?'定义几何间隔 yᵢfᵢ/‖w‖ 时须有 w ≠ 0。':'Geometric distance yᵢfᵢ/‖w‖ requires w≠0.',19,'middle');
 write(3,zh?'软间隔支持向量机的模型约定':'Soft SVM model conventions',zh?'间隔约束允许非负松弛量。目标函数为权重范数平方的一半加上松弛量总和的 C 倍。得分固定时，最小松弛量等于合页损失。截距不受约束，由此得到对偶等式约束。':'Margin constraints include nonnegative slack; objective is half norm squared plus C total slack; fixed-score optimal slack is hinge loss and a free intercept creates the dual equality.',body);
 body=text(380,30,zh?'同一报告，四种论证':'Four arguments in one report',23,'middle');
 const claims=zh?['样本：独立同分布的抽样单位、损失范围和目标分布 P','候选集：预先限定，或用独立数据构造','数值计算：半正定性、尺度、求解方法与目标函数约定','评估：固定选择结果、配对比较以及分布偏移的影响']:['Sample: IID units, loss range and target P','Class: precontrolled or independently built candidates','Numerics: PSD, scale, solve and objective convention','Evaluation: frozen choice, paired metrics and shift limits'];
 claims.forEach((label,i)=>{body+=box(35,58+i*66,690,50)+text(380,90+i*66,label,20,'middle');});
 write(4,zh?'报告泛化结果时所需的条件':'Assumption chain for a generalisation report',zh?'报告风险时应说明抽样假设、候选集的限制、数值模型的有效性，以及固定模型后的目标风险评估方式。一个训练得分无法说明这些条件是否成立。':'A risk claim needs sample assumptions, candidate control, numerical model validity and frozen target evaluation; a single training score cannot replace any of them.',body);
}
