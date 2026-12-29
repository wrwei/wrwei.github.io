import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',dir=path.join(ROOT,'src/figures',lang);fs.mkdirSync(dir,{recursive:true});
 const write=(n,title,desc,body)=>fs.writeFileSync(path.join(dir,`fig-29-${n}.svg`),svg(title,desc,body,350));
 let body=text(380,30,zh?'以 p = 4 为例，浮点数间距随二进制指数增大而增大':'Illustrative p=4: spacing grows with the binade',22,'middle');
 [[110,1,.125],[240,2,.25]].forEach(([y,start,step])=>{body+='<path d="M65,'+y+'H700" stroke="#64748b"/>';for(let i=0;i<=8;i++){let x=65+78*i;body+='<path d="M'+x+','+(y-12)+'V'+(y+12)+'" stroke="#0284c7" stroke-width="2"/>';if(i%2===0)body+=text(x,y+40,(start+i*step).toFixed(2),18,'middle');}body+=text(380,y-35,zh?'此区间内的间距为 '+step:'Spacing on this binade: '+step,21,'middle');});
 body+=text(380,327,zh?'图中使用了简化的浮点格式，与 binary16 有别。':'This simplified format is not binary16.',19,'middle');
 write(1,zh?'不同二进制区间内的浮点数间距':'Floating-point spacing across binades',zh?'有效数字为 4 个二进制位时，从 1 到 2 的间距为 1/8，从 2 到 4 的间距为 1/4。数值的量级越大，局部间距越大。':'Illustrative four-bit precision: spacing from one to two is one-eighth, and from two to four is one-quarter; local spacing grows with scale.',body);
 body=text(380,30,zh?'残差小，前向误差未必小':'A small residual need not mean small forward error',22,'middle')+text(380,83,'A = ((1,1),(1,1+ε)); ε=10⁻⁸',22,'middle');
 body+=box(35,115,690,67)+text(55,145,zh?'精确解 (1, 1)，候选解 (0, 2)':'True (1,1), candidate (0,2)',22)+text(55,171,zh?'解的相对误差 = 1':'Relative solution error = 1',20);
 body+=box(35,200,690,67,'#faf5ff','#7e22ce')+text(55,231,zh?'相对残差 ≈ 3.54×10⁻⁹':'relative residual ≈ 3.54×10⁻⁹',22)+text(55,257,'κ₂(A) ≈ 4×10⁸',20)+text(380,327,zh?'残差反映右端项所需的改变量，条件数刻画解对扰动的敏感程度。':'Residual measures a nearby input; conditioning controls sensitivity.',19,'middle');
 write(2,zh?'残差小而解的误差很大的例子':'Residual and sensitivity counterexample',zh?'这个二阶矩阵的两列几乎线性相关。候选解的相对误差为 1，相对残差却仅约为 3.54×10⁻⁹。很大的条件数解释了这种误差放大现象。':'The nearly dependent two-dimensional matrix has candidate relative error one but relative residual about three point five four times ten to minus nine; its large condition number explains amplification.',body);
 body=text(380,30,zh?'先稳定地计算函数值，再核查同一函数的导数':'Stabilise evaluation, then check the same derivative',22,'middle');
 [[65,zh?'原始 logits':'Raw logits','(1000,1001,1002)'],[145,zh?'各分量都减去最大值':'Subtract common maximum','(−2,−1,0)'],[225,zh?'各类概率与类别 0 的负对数似然':'Probabilities and class-0 NLL','(.09003,.24473,.66524); 2.407606']].forEach(([y,label,eq])=>{body+=box(35,y,690,65)+text(55,y+27,label,20)+text(55,y+53,eq,22);});
 body+=text(380,330,zh?'差分步长 h 过大会增大截断误差，过小则易受舍入误差影响。':'Difference h too large: truncation; too small: rounding.',19,'middle');
 write(3,zh?'稳定求值与差分步长的选择':'Stable logits and finite-difference balance',zh?'从每个 logit 中减去最大值，可避免指数溢出，得到原模型的概率和损失。用差分估计导数时，要权衡截断误差与舍入误差。':'Large logits shifted by their maximum give finite probabilities and the original model loss; derivative differences balance truncation and rounding.',body);
 body=text(380,30,zh?'数值实验报告的五个要点':'Five links in a numerical report',22,'middle');
 const labels=zh?['方程、输入约定与目标尺度','输入 / 累加 / 输出精度','奇异值、条件数及秩阈值','算法、预算与停止准则','残差、参考值、容差与软件版本']:['Equation, input contract and target scale','Input / accumulation / output precision','Singular values, condition and rank cutoff','Algorithm, budget and stopping rule','Residual, reference, tolerance and versions'];
 labels.forEach((label,i)=>{body+=box(45,48+i*56,670,42)+text(380,76+i*56,label,20,'middle');if(i<4)body+=arrow(380,91+i*56,380,102+i*56);});
 write(4,zh?'可核查的数值实验':'Auditable numerical experiment',zh?'从方程和数值尺度出发，说明计算精度、问题的条件性和所用算法，最后列出误差依据、容差及软件版本。':'Connect equation and scale to precision, conditioning and algorithm, then declare error evidence, tolerances and versions.',body);
}
