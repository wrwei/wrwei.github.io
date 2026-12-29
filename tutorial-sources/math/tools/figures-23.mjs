import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-23-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'平均搜索代价取决于目标位置的分布':'Average cost depends on the input-position model',23,'middle');
 [1/2,1/4,1/8,1/8].forEach((p,i)=>{body+=text(100,99+49*i,'K='+(i+1),22,'middle')+box(170,73+49*i,p*750,34)+text(580,99+49*i,'p='+p,21);});
 body+=text(380,307,'E[K]=Σkp(k)=15/8; ΣP(K≥k)=15/8',20,'middle')+text(380,338,zh?'位置均匀时平均比较 5/2 次，成功搜索最多仍需比较 4 次。':'Uniform positions give 5/2. The worst successful search still costs 4.',19,'middle');
 write(1,zh?'加权搜索代价':'Weighted search cost',zh?'目标位于第 1 至第 4 项的概率依次为 1/2、1/4、1/8、1/8。期望比较次数为 15/8，位置均匀时则为 2.5。':'With probabilities 1/2, 1/4, 1/8 and 1/8 for positions one to four, the expected number of comparisons is 15/8. Uniform positions would give 5/2.',body,360);
 body=text(380,30,zh?'对联合概率求和，再按给定条件归一化':'Sum joint masses, then normalise by the case',23,'middle');
 ['X / Y','0','2',zh?'行和':'Row sum'].forEach((s,i)=>{body+=text(105+180*i,85,s,20,'middle');});
 [['0','1/2','1/4','3/4'],['1','1/8','1/8','1/4'],[zh?'列和':'Column sum','5/8','3/8','1']].forEach((r,j)=>{body+=box(25,104+52*j,710,44,j===2?'#fff7ed':'#f0f9ff');r.forEach((s,i)=>{body+=text(105+180*i,135+52*j,s,21,'middle');});});
 body+=text(380,309,'P(X=1|Y=0)=1/5; P(X=1|Y=2)=1/3',20,'middle')+text(380,339,zh?'给定 Y 时，计算条件概率的分母是对应的列和，即 Y 的边缘概率。':'The conditional denominator is its column sum, not the original X marginal.',17,'middle');
 write(2,zh?'联合概率表、边缘概率与条件概率':'Joint, marginal and conditional probabilities',zh?'两行对应 X 为 0 和 1，行和为 3/4 和 1/4。两列对应 Y 为 0 和 2，列和为 5/8 和 3/8。各列中 X 等于 1 的条件概率分别为 1/5 和 1/3。':'For X equal to 0 or 1, row sums are 3/4 and 1/4. For Y equal to 0 or 2, column sums are 5/8 and 3/8. The conditional probabilities of X=1 are 1/5 and 1/3 respectively.',body,365);
 body=text(380,30,zh?'全方差 = 组内 + 组间':'Total variance = within + between',24,'middle')+box(35,65,325,210)+box(400,65,325,210);
 body+=text(197,107,zh?'条件方差的期望':'Expected conditional variance',18,'middle')+text(562,107,zh?'条件均值的方差':'Variance of conditional means',18,'middle')+text(197,157,'E[Var(X|Y)]',24,'middle')+text(562,157,'Var(E[X|Y])',24,'middle')+text(197,209,'11/60',29,'middle')+text(562,209,'1/240',29,'middle')+text(197,250,zh?'组别权重为 5/8 和 3/8':'Case weights 5/8 and 3/8',18,'middle')+text(562,250,zh?'均值为 1/5 和 1/3':'Means 1/5 and 1/3',18,'middle')+text(380,325,'Var(X)=3/16=11/60+1/240',23,'middle');
 write(3,zh?'全方差分解':'Total variance decomposition',zh?'按 5/8 和 3/8 加权得到的组内方差平均值为 11/60，与组间方差 1/240 相加得到总方差 3/16。':'Using weights 5/8 and 3/8 gives expected conditional variance 11/60 and variance of the conditional means 1/240. Their sum is 3/16.',body);
 body=text(380,30,zh?'半正定矩阵允许某些方向的投影方差为零':'PSD permits a zero projected variance',24,'middle');
 const px=x=>245+70*x,py=y=>205-70*y;
 body+='<path d="M70,205H420M245,60V300" stroke="#94a3b8"/>'+`<path d="M${px(-2.3)},${py(-1.15)}L${px(2.3)},${py(1.15)}" stroke="#15803d" stroke-width="3"/>`;
 [[-2,-1],[-1,-.5],[1,.5],[2,1]].forEach(([x,y])=>{body+=`<circle cx="${px(x)}" cy="${py(y)}" r="6" fill="#15803d"/>`;});
 body+=arrow(px(0),py(0),px(-1),py(2))+text(472,100,zh?'经验协方差，分母为 N':'Empirical Cov, denominator N',18)+text(472,145,'[[2.5,1.25],',21)+text(472,176,' [1.25,.625]]',21)+text(472,225,zh?'沿直线的方差为 3.125':'Line direction Var=3.125',19)+text(472,267,zh?'垂直方向的方差为 0':'Perpendicular Var=0',19)+text(380,327,zh?'各方向方差非负，矩阵仍可能奇异。方差大小不能保证预测效果。':'A covariance matrix can be singular even when both variables vary.',17,'middle');
 write(4,zh?'奇异协方差矩阵的几何意义':'Singular covariance geometry',zh?'四点落在直线 y=x/2 上，主方向上的方差为 3.125，垂直方向上的方差为零。协方差矩阵半正定但奇异。':'Four points lie on y=x/2, with principal variance3.125 and perpendicular variance zero; covariance is positive semidefinite and singular.',body);
}
