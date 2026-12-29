import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-26-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'参数真值固定，区间随数据变化':'Truth is fixed; intervals change with data',23,'middle');
 body+='<path d="M380,63V285" stroke="#7e22ce" stroke-width="3"/>';
 [[230,460],[290,520],[140,310],[345,575],[405,655]].forEach(([lo,hi],i)=>{let y=88+42*i,col=lo<=380&&380<=hi?'#0284c7':'#c2410c';body+=`<path d="M${lo},${y}H${hi}M${lo},${y-8}V${y+8}M${hi},${y-8}V${y+8}" stroke="${col}" stroke-width="4"/>`+text(35,y+6,zh?'样本 '+(i+1):'Sample '+(i+1),18);});
 body+=text(380,319,zh?'图中的五个区间仅供示意，不能据此确定理论覆盖率。':'Schematic intervals; five lines do not define theoretical coverage.',18,'middle');
 write(1,zh?'重复构造的区间与固定真值':'Repeated intervals and fixed truth',zh?'紫色竖线表示固定的真值。五个示意区间中，三个蓝色区间包含真值，两个橙色区间不包含。理论覆盖率须按真实抽样分布计算。':'A purple vertical line marks fixed truth; three blue schematic intervals contain it and two orange intervals miss it. Theoretical coverage requires the actual sampling law.',body);
 body=text(380,30,zh?'比较和重抽样都以独立受试者为单位':'Compare and resample independent subjects',23,'middle');
 for(let i=0;i<3;i++){let x=30+i*245;body+=box(x,68,215,167)+text(x+107,102,zh?'受试者 '+(i+1):'Subject '+(i+1),21,'middle')+text(x+107,143,'A_i, B_i',22,'middle')+text(x+107,180,zh?'相关变体归入同一组':'Keep variants together',17,'middle')+text(x+107,214,'D_i = A_i − B_i',20,'middle');}
 body+=text(380,286,'Var(D̄) = [Var(A)+Var(B)−2Cov(A,B)]/n',21,'middle')+text(380,329,zh?'保留同一对内的依赖关系，明确不同观测对相互独立的假设。':'Preserve within-pair dependence; state cross-pair independence.',18,'middle');
 write(2,zh?'按受试者配对和分组':'Paired subjects and grouped units',zh?'每名受试者都用两种方法评估。将同一人的相关变体归入一组，再对三名独立受试者的配对差值求平均并重抽样。':'Three distinct subjects each contain two methods and related variants; variants stay within subject groups, and independent subject differences are averaged and resampled.',body);
 body=text(380,30,zh?'响应模型决定损失与预测对象':'The response model defines loss and prediction',23,'middle')+box(30,65,700,72)+text(55,95,zh?'高斯模型下的连续响应':'Gaussian: continuous response',21)+text(700,123,zh?'SSE/(2σ²) + 常数':'SSE/(2σ²) + constant',21,'end')+box(30,157,700,72,'#faf5ff','#7e22ce')+text(55,187,zh?'伯努利模型下的二值响应':'Bernoulli: binary response',21)+text(700,215,'Σ[softplus(z) − yz]',21,'end')+text(380,278,zh?'拟合均值的方差衡量拟合的不确定性':'Gaussian mean prediction variance = fit uncertainty',21,'middle')+text(380,321,zh?'新结果的预测误差方差 = 拟合均值的方差 + 新噪声方差':'Gaussian prediction error variance = fit variance + noise variance',21,'middle');
 write(3,zh?'回归模型与预测方差':'Regression models and predictive variation',zh?'高斯响应的负对数似然给出平方损失，二值响应的逻辑回归模型给出对数损失。预测新结果时还要计入独立的观测噪声。':'With fixed variance, Gaussian negative log-likelihood gives scaled squared loss. Bernoulli negative log-likelihood with a logit link gives logistic loss. Predicting a new Gaussian observation adds independent noise.',body);
 body=text(380,30,zh?'先拟合与选择，固定流程后再评估':'Fit, select, then evaluate after freezing',23,'middle');
 [[30,zh?'训练':'Training',zh?'拟合变换与参数':'Fit transforms and parameters'],[275,zh?'验证':'Validation',zh?'选择模型与停止时刻':'Select model and stopping'],[520,zh?'最终测试':'Final test',zh?'固定流程后独立评估':'Independent frozen evaluation']].forEach(([x,label,detail])=>{body+=box(x,85,210,145)+text(x+105,133,label,22,'middle')+text(x+105,175,detail,16,'middle');});
 body+=arrow(244,155,265,155)+arrow(489,155,510,155)+text(380,280,zh?'交叉验证时，在每一折的训练部分重新拟合预处理变换。':'Cross-validation: refit preprocessing in each training fold.',20,'middle')+text(380,327,zh?'用过测试结果来做选择，这批数据就不能再用于独立评估。':'A test used for selection is no longer untouched.',19,'middle');
 write(4,zh?'数据拆分与模型选择':'Evaluation splits and selection roles',zh?'用训练集拟合变换和参数，用验证集选择模型与停止时刻，固定流程后用测试集独立评估。交叉验证时，每一折都重新拟合预处理变换。':'Training fits transforms and parameters, validation selects models and stopping, and a final test evaluates the frozen pipeline independently; preprocessing is refitted inside folds.',body);
}
