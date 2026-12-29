import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-20-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'最近点由可行集决定':'The feasible set determines the nearest point',23,'middle');
 const px=x=>130+230*x,py=y=>285-150*y;
 body+=`<rect x="${px(0)}" y="${py(1)}" width="230" height="150" fill="#f0f9ff" stroke="#0ea5e9"/><path d="M${px(0)},${py(1)}L${px(1)},${py(0)}" stroke="#15803d" stroke-width="5"/>`;
 for(const [x,y,col] of [[1.2,.4,'#1a2e4a'],[1,.4,'#2563eb'],[.9,.1,'#15803d']])body+=`<circle cx="${px(x)}" cy="${py(y)}" r="6" fill="${col}"/>`;
 body+=text(445,92,zh?'二维输入 (1.2,.4)':'2D input (1.2,.4)',20)+text(445,139,zh?'盒投影 (1,.4)':'Box: (1,.4)',20)+text(445,186,zh?'线段投影 (.9,.1)':'Segment: (.9,.1)',20)+text(445,233,'x+y=1; x,y≥0',20)+text(380,327,zh?'正方形和绿色线段给出不同的投影。可行点未必是最近点。':'The square and green segment differ; feasible need not mean nearest.',18,'middle');
 write(1,zh?'盒与单纯形投影':'Box and simplex projection',zh?'盒是单位正方形，单纯形是连接 (0, 1) 与 (1, 0) 的线段。点 (1.2, 0.4) 在两者上的投影分别为 (1, 0.4) 和 (0.9, 0.1)。':'The two-coordinate box is the unit square, the simplex is the sum-one segment; input (1.2,0.4) projects to (1,0.4) and (0.9,0.1) respectively.',body);
 body=text(380,30,zh?'逐项检验四个 KKT 条件':'A complete KKT certificate has four lines',24,'middle');
 const rows=zh?[['原始可行','g≤0; h=0'],['对偶可行','λ≥0; ν任意'],['互补松弛','λᵢgᵢ=0'],['驻点','∇f+Σλᵢ∇gᵢ+Σνⱼ∇hⱼ=0']]:[['Primal feasibility','g≤0; h=0'],['Dual feasibility','λ≥0; ν unrestricted'],['Complementarity','λᵢgᵢ=0'],['Stationarity','∇f+Σλᵢ∇gᵢ+Σνⱼ∇hⱼ=0']];
 rows.forEach((r,i)=>{body+=box(40,64+52*i,680,45)+text(60,94+52*i,r[0],20)+text(410,94+52*i,r[1],18);});
 body+=text(380,324,zh?'活跃约束的乘子也可能为零。注意区分 KKT 条件的充分性与必要性。':'Active can mean zero price; convex sufficiency differs from qualified necessity.',17,'middle');
 write(2,zh?'四项 KKT 条件':'Four KKT conditions',zh?'依次检查原始可行性、不等式乘子的非负性、逐项互补松弛性和拉格朗日函数的驻点条件。即使约束活跃，乘子也可能为零。':'Separate rows check primal feasibility, nonnegative inequality multipliers, individual complementarity and the full Lagrangian gradient; active need not mean positive price.',body);
 body=text(380,30,zh?'给出下界不等于能取到最优值':'The lower-bound chain and attainment differ',23,'middle');
 body+=box(45,65,190,90)+box(285,65,190,90)+box(525,65,190,90)+text(140,118,'q(λ,ν)',25,'middle')+text(380,118,'L(x,λ,ν)',25,'middle')+text(620,118,'f(x)',25,'middle')+text(260,120,'≤',28,'middle')+text(500,120,'≤',28,'middle');
 body+=text(380,193,zh?'x可行且λ≥0 ⇒ 弱对偶':'Feasible x and λ≥0 ⇒ weak duality',21,'middle')+text(380,240,zh?'min x; x²≤0: p*=d*=0':'min x; x²≤0: p*=d*=0',22,'middle')+text(380,284,'q(λ)=−1/(4λ), λ>0',22,'middle')+text(380,327,zh?'对偶间隙为零，但没有有限的 λ 能取到对偶最优值。':'Zero gap, but no finite λ attains the dual optimum.',19,'middle');
 write(3,zh?'弱对偶性、零对偶间隙与最优值的取得':'Weak duality and zero-gap attainment',zh?'对满足符号约定的乘子和可行点，有 q≤L≤f。在 x²≤0 下最小化 x 时，对偶间隙为零，但只有当乘子趋于正无穷时，对偶函数值才趋于最优值。':'Valid multipliers and feasible points give q≤L≤f; minimising x with x squared nonpositive has zero gap but approaches dual optimality only as its multiplier diverges.',body);
 body=text(380,30,zh?'投影保证可行，罚项改变目标函数':'Projection enforces feasibility; penalties change the objective',22,'middle');
 body+=box(35,65,330,220)+box(395,65,330,220)+text(200,109,zh?'投影':'Projection',23,'middle')+text(560,109,zh?'平方罚项':'Squared penalty',23,'middle')+text(200,155,'x⁺=P_C(x−αg)',23,'middle')+text(560,155,'fρ=f+ρx²/2',23,'middle')+text(200,202,zh?'精确投影 ⇒ x⁺∈C':'Exact projection ⇒ x⁺∈C',19,'middle')+text(560,202,'xρ=2/(1+ρ)>0',23,'middle')+text(200,248,zh?'边界处的梯度 g 可非零':'Boundary raw g can be nonzero',17,'middle')+text(560,248,zh?'仍不满足原约束 x=0':'Original equality x=0 is violated',17,'middle')+text(380,327,zh?'对 f=(x−2)²/2 和约束 x=0，有限的正罚权重无法保证可行。':'Example f=(x−2)²/2 with x=0; every finite squared weight remains infeasible.',17,'middle');
 write(4,zh?'投影与有限权重平方罚项的比较':'Projection versus finite squared penalty',zh?'精确投影使每步迭代都留在可行集内。标量例子中，加入平方罚项后的极小点为 2/(1+ρ)。对于任意有限的正权重 ρ，该点仍不满足 x=0。':'Exact projection stays feasible at each step; the scalar squared-penalty minimiser 2/(1+weight) remains nonzero at finite weight and violates the original equality.',body);
}
