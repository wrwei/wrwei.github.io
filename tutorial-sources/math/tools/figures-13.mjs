import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height)=>fs.writeFileSync(path.join(directory,`fig-13-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'对称映射沿互相垂直的和、差两个方向分别伸缩':'Sum and difference modes of a symmetric map: perpendicular scalings',20,'middle');
 body+='<path d="M30,220H380M180,310V65" stroke="#94a3b8"/>'+arrow(180,220,270,130)+arrow(180,220,240,280)+text(278,123,'(1,1): λ=3',21)+text(248,301,'(1,−1): λ=1',21);
 body+=box(445,75,290,220)+text(590,119,'A=[[2,1],[1,2]]',23,'middle')+text(590,174,'A = Q diag(1,3) Qᵀ',22,'middle')+text(590,229,'QᵀQ = I',26,'middle')+text(590,272,zh?'各向量除以 √2 得到单位向量':'Normalise by dividing by √2',17,'middle');
 write(1,zh?'正交特征方向':'Orthogonal eigendirections',zh?'矩阵 [[2,1],[1,2]] 在和方向与差方向上的特征值分别为 3 和 1。将两个方向的单位向量按特征值从小到大排列，组成正交矩阵 Q，原矩阵等于 Q diag(1,3) Qᵀ。':'Matrix [[2,1],[1,2]] has sum eigenvalue three and difference eigenvalue one; unit directions are orthogonal and Q diag(1,3) Q transpose reconstructs it.',body);
 body=text(380,30,zh?'正定、半正定和不定二次型的等值集':'Level sets differ from map scaling: definite, semidefinite, indefinite',19,'middle');
 body+='<ellipse cx="130" cy="170" rx="85" ry="49" transform="rotate(45 130 170)" fill="none" stroke="#2563eb" stroke-width="3"/><path d="M350,85V255M410,85V255" stroke="#15803d" stroke-width="3"/>';
 for(const sign of [-1,1]){let points=[];for(let j=0;j<=60;j++){const t=-1.4+j*2.8/60;points.push([635+sign*40*Math.cosh(t),170-40*Math.sinh(t)]);}body+='<path d="M'+points.map(p=>p.join(',')).join('L')+'" fill="none" stroke="#c2410c" stroke-width="3"/>';}
 body+=text(130,300,'c₁²+3c₂²=1',22,'middle')+text(380,300,'x₁²=1',22,'middle')+text(635,300,'x₁²−x₂²=1',22,'middle')+text(130,342,zh?'椭圆；半轴 1、1/√3':'Semiaxes 1 and 1/√3',17,'middle')+text(380,342,zh?'沿第二个方向不变':'Flat second direction',17,'middle')+text(635,342,zh?'双曲线；符号混合':'Hyperbola; mixed signs',17,'middle');
 write(2,zh?'三种二次等值集':'Three quadratic level sets',zh?'正定二次型的单位等值集是椭圆。对角元为 1、0 的半正定二次型给出两条平行线，对角元为 1、−1 的不定二次型给出双曲线。':'A positive-definite form has an ellipse, diag(1,0) unit level has two parallel lines, and diag(1,−1) unit level has a hyperbola.',body,375);
 body=text(380,30,zh?'谱半径边界与暂态：不能只看单步范数':'Spectral boundary and transients: one-step norms do not tell all',20,'middle')+box(25,70,345,235)+box(395,70,340,235,'#fff7ed','#c2410c');
 body+=text(197,112,'B=[[0.5,3],[0,0.5]]',22,'middle')+text(197,158,'ρ=0.5',25,'middle')+text(197,208,'e₀=(0,1) → e₁=(3,0.5)',20,'middle')+text(197,256,zh?'首步放大，最终趋零':'First amplification, eventual decay',18,'middle');
 body+=text(565,112,'J=[[1,1],[0,1]]',22,'middle')+text(565,158,'ρ=1',25,'middle')+text(565,208,'Jᵏ(0,1)=(k,1)',23,'middle')+text(565,256,zh?'此若尔当块的幂无界':'Unit defective block: unbounded',18,'middle')+text(380,342,zh?'N²=0 时，(λI+N)ᵏ=λᵏI+kλᵏ⁻¹N（k≥1）。':'When N²=0: (λI+N)ᵏ=λᵏI+kλᵏ⁻¹N for k≥1.',20,'middle');
 write(3,zh?'不可对角化矩阵的幂中的指数与多项式因子':'Geometric and polynomial factors in defective powers',zh?'两个矩阵都不可对角化。特征值为 1/2 的例子中，误差先放大再趋于零。特征值为 1 的例子中，向量 (k,1) 无界增长。':'A Jordan block with eigenvalue 0.5 first amplifies the chosen vector before it decays to zero. A block with eigenvalue 1 produces the unbounded sequence (k,1).',body,375);
 body=text(380,30,zh?'使条件数上界取到等号的扰动':'A perturbation that attains the condition number bound',20,'middle')+box(30,70,700,235);
 body+=text(380,113,'A=diag(1,100);    κ₂=100',27,'middle')+text(225,169,'b=(0,100)',25,'middle')+text(535,169,'x=(0,1)',25,'middle')+arrow(330,160,420,160)+text(225,226,'δb=(0.01,0)',25,'middle')+text(535,226,'δx=(0.01,0)',25,'middle')+arrow(330,217,420,217)+text(380,282,zh?'相对变化 10⁻⁴ → 10⁻²：本方向达到最坏界。':'Relative change 10⁻⁴ → 10⁻²: these directions attain the bound.',20,'middle')+text(380,347,zh?'其他扰动方向未必同样放大；一般非对称矩阵需奇异值。':'Other directions need not amplify equally; nonsymmetric maps need singular values.',18,'middle');
 write(4,zh?'正定线性方程组对扰动方向的敏感性':'Directional sensitivity in an SPD inverse',zh?'矩阵 diag(1,100) 的条件数为 100。当右端为 (0,100)、扰动为 (0.01,0) 时，解的相对变化是右端相对变化的 100 倍。':'For diag(1,100), the condition number is 100. Target (0,100) and perturbation (0.01,0) attain relative amplification 100.',body,380);
}
