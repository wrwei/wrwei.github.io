import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-25-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'固定什么，重复什么？':'What is fixed, and what is repeated?',23,'middle');
 body+=box(30,67,190,73)+text(125,100,zh?'固定参数 θ':'Fixed parameter θ',21,'middle')+text(125,126,'P_θ',20,'middle')+arrow(225,103,283,103)+box(290,67,180,73)+text(380,111,zh?'随机数据 X':'Random data X',22,'middle')+arrow(475,103,533,103)+box(540,67,190,73)+text(635,111,'T(X) → t',22,'middle');
 body+=text(380,182,zh?'固定 θ 并重复抽取 X，考察估计量的抽样分布。':'Sampling law: fix θ, generate new X.',22,'middle')+box(30,221,700,74,'#faf5ff','#7e22ce')+text(380,253,zh?'给定观测数据 x，求参数的后验分布。':'Posterior: fix observed x, condition the parameter law.',20,'middle')+text(380,282,'π(θ|x) ∝ L(θ;x)π(θ)',21,'middle');
 write(1,zh?'参数估计与两种分布':'Estimation and two distributions',zh?'参数固定时，重复抽样并应用估计规则，得到估计量的抽样分布。给定观测数据后，结合先验与似然得到参数的后验分布。':'A fixed parameter generates random data, then a rule produces an estimate; sampling laws repeat data, while the posterior fixes data and conditions a prior parameter law.',body);
 body=text(380,30,zh?'伯努利似然在内部和端点处的最大值':'Bernoulli interior and endpoint maxima',23,'middle');
 [[10,8,60],[10,0,425]].forEach(([n,k,start])=>{let points=[];for(let j=0;j<=100;j++){let p=j/100,v=Math.pow(p,k)*Math.pow(1-p,n-k),maximum=k===0?1:Math.pow(k/n,k)*Math.pow(1-k/n,n-k);points.push(`${start+270*p},${268-170*v/maximum}`);}body+=text(start+135,70,`n=${n}, k=${k}`,21,'middle')+`<path d="M${start},85V268H${start+275}" fill="none" stroke="#64748b"/><polyline points="${points.join(' ')}" fill="none" stroke="#0284c7" stroke-width="3"/>`+text(start,293,'0',18,'middle')+text(start+270,293,'1',18,'middle')+text(start+135,324,'MLE = '+k/n,21,'middle');});
 write(2,zh?'伯努利相对似然曲线':'Bernoulli relative likelihood curves',zh?'两条曲线各自缩放到最大高度为 1。十次试验中八次成功时，似然在 0.8 处最大。若全部失败，则在允许的端点 0 处最大。':'Each curve is independently scaled to maximum height one; eight successes in ten peaks at point eight, while all failures peak at the permitted endpoint zero.',body);
 body=text(380,30,zh?'风险 = 方差 + 偏差平方':'Risk = variance + squared bias',23,'middle');
 const rows=[['p=.30, MLE',.021,0],[zh?'p=.30，后验均值':'p=.30, Beta mean',2.1/196,(.8/14)**2],['p=.95, MLE',.00475,0],[zh?'p=.95，后验均值':'p=.95, Beta mean',.475/196,(-1.8/14)**2]];
 rows.forEach(([label,v,b],i)=>{let y=69+54*i;body+=text(20,y+25,label,18)+box(220,y,v*20000,30,'#0284c7','#0284c7');if(b)body+=box(220+v*20000,y,b*20000,30,'#c2410c','#c2410c');body+=text(725,y+25,(v+b).toFixed(6),18,'end');});
 body+=text(380,317,zh?'蓝色表示方差，橙色表示偏差的平方。各行共用同一横轴尺度。':'Blue: variance; orange: squared bias. One horizontal scale.',18,'middle');
 write(3,zh?'两个真实成功率下的风险比较':'Risk comparison at two true rates',zh?'十次试验的样本比例无偏。采用 Beta(2,2) 先验时，后验均值估计量在成功率为 0.3 时风险较低。在成功率为 0.95 时，方差的减少不足以抵消偏差平方的增大，风险反而较高。':'At ten observations, the proportion is unbiased; the Beta two-two mean has lower risk at point three, but higher risk at point nine-five because squared bias outweighs its lower variance.',body);
 body=text(380,30,zh?'从模型推导惩罚尺度':'Derive penalty scale from the model',23,'middle')+box(30,63,700,64)+text(380,103,zh?'负对数后验密度 = SSE/(2σ²) + μ²/(2τ²) + 常数':'−log posterior = SSE/(2σ²) + μ²/(2τ²) + constant',22,'middle')+arrow(380,133,380,178)+text(413,160,'× 2σ²',19)+box(30,189,700,63,'#f0fdf4','#15803d')+text(380,229,zh?'求和形式  SSE + (σ²/τ²) μ²':'Sum: SSE + (σ²/τ²) μ²',22,'middle')+text(380,295,zh?'平均形式  SSE/n + (σ²/(nτ²)) μ²':'Average: SSE/n + (σ²/(nτ²)) μ²',22,'middle')+text(380,333,zh?'为保持最优点不变，数据项与惩罚项要按相同比例缩放。':'The same optimum requires matching data and penalty scales.',18,'middle');
 write(4,zh?'高斯模型中最大后验估计的惩罚系数':'Gaussian MAP coefficient conventions',zh?'合并负对数似然与负对数先验密度后，使用残差平方和时的惩罚系数等于噪声方差除以先验方差。改用平均残差平方时，系数还须除以样本量。':'Combining noise and prior negative logs gives a sum-SSE penalty coefficient equal to noise variance divided by prior variance; an average objective divides that coefficient by sample count.',body);
}
