import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-24-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'行数未必等于独立抽样次数':'Rows and independent draws can differ',23,'middle');
 [[zh?'N 次独立同分布抽样':'N IID draws','σ²/N'],[zh?'m 次独立抽样，每次结果重复 b 遍':'m independent draws, b copies each','σ²/m = bσ²/N'],[zh?'一次抽样的结果重复 N 遍':'One draw copied N times','σ²']].forEach(([label,v],i)=>{body+=box(30,62+i*82,700,65,i===0?'#f0fdf4':'#fff7ed')+text(55,89+i*82,label,21)+text(700,113+i*82,'Var(M) = '+v,21,'end');});
 body+=text(380,334,zh?'协方差不能因增加副本而忽略。':'Adding copies does not remove covariance.',19,'middle');
 write(1,zh?'独立抽样与复制数据时样本均值的方差':'Variance of a mean with independent or duplicated observations',zh?'三个模型下样本均值的方差分别为 σ²/N、σ²/m 和 σ²。复制记录不会增加独立观测的数量。':'For N independent observations the variance of the mean is σ²/N. With equal numbers of copies of m independent observations it is σ²/m. Copying one observation leaves variance σ².',body,360);
 body=text(380,30,zh?'弱大数定律与中心极限定理使用不同的尺度':'Weak law and CLT use different scales',23,'middle');
 body+=box(30,60,700,107)+text(55,91,zh?'固定 ε > 0，N 增长':'Fix ε > 0, increase N',22)+text(380,130,'P(|M_N − μ| ≥ ε) ≤ σ²/(Nε²) → 0',22,'middle');
 body+=arrow(380,174,380,199)+box(30,213,700,98,'#faf5ff','#7e22ce')+text(55,246,zh?'按标准误缩放样本均值的波动':'Rescale fluctuations, not raw observations',22)+text(380,282,'Z_N = √N(M_N − μ)/σ   ⇒   N(0,1)',22,'middle');
 body+=text(380,339,zh?'此处假设观测独立同分布，0 < σ² < ∞。定理未给出有限样本误差界。':'CLT: IID, 0 < σ² < ∞; no finite error rate stated here.',18,'middle');
 write(2,zh?'固定容差与标准化极限':'Fixed tolerance and standardised limits',zh?'弱大数定律说明在固定的正容差下，尾概率趋于零。中心极限定理说明样本均值的偏差除以标准误后依分布收敛到标准正态变量。':'The weak law fixes tolerance and sends the tail probability to zero; the CLT divides mean fluctuations by standard error for a standard Gaussian limit.',body,360);
 body=text(380,30,zh?'比较同一组独立公平伯努利试验的尾概率与上界':'The same IID Bernoulli(.5) event',23,'middle')+text(380,66,'N=20; ε=.20; |M−.5| ≥ .20',22,'middle');
 [[zh?'精确尾概率':'Finite-model tail',.11531829833984375,'#0ea5e9'],[zh?'切比雪夫界':'Chebyshev',.3125,'#c2410c'],[zh?'霍夫丁界':'Hoeffding',2*Math.exp(-1.6),'#7e22ce']].forEach(([label,v,col],i)=>{body+=text(32,113+i*68,label,19)+box(245,85+i*68,Math.max(1,v*970),38,col,col)+text(700,113+i*68,v.toFixed(6),21,'end');});
 body+=text(380,321,zh?'上界可能大于实际概率。使用时要检查各个界的适用条件。':'An upper bound is not the actual probability; check its conditions.',18,'middle');
 write(3,zh?'尾概率与有效上界':'Tail probability and valid upper bounds',zh?'二十次独立公平伯努利试验中，样本均值绝对偏差至少为 0.2 的概率约为 0.1153。切比雪夫界为 0.3125，霍夫丁界约为 0.4038。':'For 20 independent fair coin tosses, the probability that the fraction of heads differs from 0.5 by at least 0.2 is about 0.1153. The Chebyshev and Hoeffding bounds are 0.3125 and about 0.4038.',body);
 body=text(380,30,zh?'固定边缘分布，比较差值方差':'Preserve marginals, then compare difference variance',23,'middle')+text(380,71,'Var(A−B) = Var(A)+Var(B)−2Cov(A,B)',22,'middle');
 body+=box(30,104,700,78)+text(55,135,zh?'输入独立，阈值为 0.60 和 0.55':'Independent thresholds .60 and .55',21)+text(700,166,'.24 + .2475 = .4875',21,'end');
 body+=box(30,202,700,87,'#f0fdf4','#15803d')+text(55,235,zh?'共用 U，两个结果的协方差为 0.22':'Shared U, within-pair Cov=.22',21)+text(700,272,'.4875 − .44 = .0475',21,'end');
 body+=text(380,332,zh?'不同观测对仍需独立。同一对内的负协方差会增大差值方差。':'Pairs still need independence; negative Cov increases difference variance.',18,'middle');
 write(4,zh?'共用随机数何时有利？':'When shared random numbers reduce variance',zh?'边缘分布相同时，独立输入对应的差值方差为 0.4875。共用均匀随机数得到 0.22 的正协方差，差值方差降至 0.0475。并非所有配对都能降低方差。':'Sharing a uniform draw preserves the marginals and induces covariance 0.22. Here this reduces the variance of the difference from 0.4875 to 0.0475.',body);
}
