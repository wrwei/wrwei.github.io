import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',dir=path.join(ROOT,'src/figures',lang);fs.mkdirSync(dir,{recursive:true});
 const write=(n,title,desc,body)=>fs.writeFileSync(path.join(dir,`fig-28-${n}.svg`),svg(title,desc,body,350));
 let body=text(380,30,zh?'三种平均值分别对什么求平均？':'Three averages: identify the randomness',23,'middle');
 [[55,'R(w) = E_Z ℓ(w;Z)',zh?'总体分布下的风险':'Risk under the population law'],[145,'F(w) = Σᵢ ℓᵢ(w)/N',zh?'固定训练数据上的目标':'Objective on fixed training data'],[235,zh?'E[ĝ | w, 数据] = ∇F(w)':'E[ĝ | w,data] = ∇F(w)',zh?'按新抽取的索引计算梯度的条件均值':'Conditional mean over fresh sampled indices']].forEach(([y,eq,label])=>{body+=box(35,y,690,77)+text(55,y+31,eq,22)+text(55,y+61,label,19);});
 write(1,zh?'总体平均、经验平均与梯度平均':'Population risk, empirical risk and gradient estimates',zh?'总体风险对新样本的分布求平均，经验目标对固定数据求平均。抽样梯度无偏是指，给定当前状态和数据后，对新抽取的索引求期望可得全梯度。':'Population risk averages over new examples, empirical risk averages over fixed data, and gradient unbiasedness averages fresh indices conditional on the current state and data.',body);
 body=text(380,30,zh?'批次大小相同，协方差为何不同？':'Same b, three covariance laws',23,'middle');
 [[55,zh?'独立有放回抽样':'Sampling with replacement','C/b'],[140,zh?'均匀抽取不含重复索引的子集':'Uniform distinct-index subset','(C/b) (N−b)/(N−1)'],[225,zh?'将同一抽样梯度重复 b 遍':'One sampled gradient copied b times','C']].forEach(([y,label,eq])=>{body+=box(35,y,690,70)+text(55,y+30,label,21)+text(700,y+56,eq,24,'end');});
 body+=text(380,332,zh?'子集公式要求 N > 1，计算 C 时分母为 N。':'Subset formula needs N>1; C uses denominator N.',18,'middle');
 write(2,zh?'批次独立性与有限总体校正':'Batch independence and finite-population correction',zh?'有放回独立抽样时，平均梯度的协方差为 C/b。无放回时还要乘以有限总体修正因子。若复制同一梯度，协方差仍为 C。':'Independent sampling with replacement gives covariance C/b for the mean gradient. Sampling without replacement introduces a finite-population correction. Copying a single gradient b times leaves covariance C.',body);
 body=text(380,30,zh?'同一个标量目标，不同惩罚':'Same scalar fit, different penalties',23,'middle')+text(380,77,'½(w−a)²; a=.8, λ=1',24,'middle');
 body+=box(35,115,330,125)+box(395,115,330,125,'#faf5ff','#7e22ce')+text(200,149,zh?'岭 λw²/2':'Ridge λw²/2',23,'middle')+text(200,190,'w*=a/(1+λ)=.4',23,'middle')+text(560,149,zh?'套索 λ|w|':'Lasso λ|w|',23,'middle')+text(560,190,'w*=sign(a)(|a|−λ)₊=0',20,'middle');
 body+=text(380,290,zh?'缩放特征会改变惩罚的几何意义。要另行说明是否惩罚截距。':'Scaling affects the penalty. State whether it applies to the intercept.',19,'middle')+text(380,328,zh?'用训练集拟合缩放变换 → 用验证集选 λ → 最终评估一次':'Fit scales on training data → select λ on validation data → test once',19,'middle');
 write(3,zh?'岭惩罚、套索惩罚与数据拆分规则':'Ridge, lasso and the roles of the data splits',zh?'标量目标值为 0.8、惩罚强度为 1 时，岭回归的解为 0.4，套索回归的解为 0。缩放特征会改变惩罚的几何意义。用训练集拟合缩放变换，用验证集选择强度，固定后再作最终评估。':'Scalar target point eight with strength one gives ridge point four and lasso zero; scaling changes penalty geometry, training fits scales, validation selects strength and final evaluation is frozen.',body);
 body=text(380,30,zh?'核查一次更新及其训练报告':'Audit an update and its report',23,'middle');
 const labels=zh?['目标及正则化尺度','抽样及条件协方差','步长与状态递推','预算、验证与最终测试']:['Objective and penalty scale','Sampling and conditional covariance','Rate and state recurrence','Budget, validation and final test'];
 labels.forEach((label,i)=>{body+=box(45,55+i*64,670,47)+text(380,85+i*64,label,21,'middle');if(i<3)body+=arrow(380,105+i*64,380,114+i*64);});
 body+=text(380,333,zh?'训练损失下降并不能保证泛化能力。':'Training descent alone does not prove population generalisation.',19,'middle');
 write(4,zh?'随机训练报告的数学核查步骤':'Mathematical chain for a stochastic training report',zh?'先说明目标与惩罚的尺度，再说明抽样协方差、步长与优化器状态，最后交代计算预算、验证方案及固定流程后的测试安排。训练损失下降本身不能保证泛化能力。':'Declare objective scales, sampling covariance, rate and optimiser state, then budget, validation and frozen testing. Descent on training data alone is not a generalisation guarantee.',body);
}
