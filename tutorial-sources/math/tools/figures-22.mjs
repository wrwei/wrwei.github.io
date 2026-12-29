import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-22-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'多个试验结果可以对应同一个值':'Different outcomes can give the same count',24,'middle');
 ['TT','HT','TH','HH'].forEach((label,i)=>{body+=box(55,60+49*i,145,39)+text(125,87+49*i,label+' : 1/4',20,'middle');});
 [[0,'1/4',80],[1,'1/2',175],[2,'1/4',270]].forEach(([x,p,y])=>{body+=box(475,y-25,215,48)+text(582,y+6,'X='+x+'; p='+p,22,'middle');});
 body+=arrow(210,80,465,80)+arrow(210,129,465,173)+arrow(210,178,465,173)+arrow(210,227,465,269)+text(380,329,zh?'HT 和 TH 都有一个正面。F(1)=3/4，F(1−)=1/4。':'HT and TH each give one head. F(1)=3/4, F(1−)=1/4.',20,'middle');
 write(1,zh?'抛两枚硬币时的正面数':'Number of heads in two coin tosses',zh?'四个等可能的结果对应 0、1、2 三种正面数。恰有一个正面对应两种结果，概率为 1/2。':'Two of the four equally likely outcomes give one head, so the probability of one head is 1/2.',body);
 body=text(380,30,zh?'分布函数同时记录点质量和连续部分':'A CDF retains atoms and continuous parts',23,'middle');
 const px=x=>145+450*x,py=y=>275-175*y;
 body+='<path d="M110,275H650M145,60V285" stroke="#94a3b8"/>';
 body+=`<path d="M${px(-.05)},${py(0)}H${px(0)}V${py(.3)}L${px(1)},${py(1)}H${px(1.1)}" stroke="#2563eb" stroke-width="4" fill="none"/><circle cx="${px(0)}" cy="${py(0)}" r="5" fill="white" stroke="#2563eb"/><circle cx="${px(0)}" cy="${py(.3)}" r="5" fill="#2563eb"/>`;
 body+=text(105,py(.3)+6,'.3',18,'end')+text(105,py(1)+6,'1',18,'end')+text(px(0),305,'0',19,'middle')+text(px(1),305,'1',19,'middle')+text(400,175,'F(t)=.3+.7t',22,'middle')+text(380,335,zh?'零点处的概率为 0.3，(0,1) 上的密度为 0.7，积分为 0.7。':'The atom at 0 has mass 0.3. The density on (0,1) is 0.7.',18,'middle');
 write(2,zh?'混合分布的累积分布函数':'Mixed-distribution CDF',zh?'分布函数在零点跳到 0.3，随后线性增长，在 1 处达到 1。密度 0.7 只描述了连续部分。':'The CDF jumps to 0.3 at zero and rises linearly to 1. The density of 0.7 on (0,1) accounts only for the continuous component.',body,360);
 body=text(380,30,zh?'坐标伸缩与多个逆分支':'Coordinate stretch and multiple inverse branches',24,'middle')+box(35,65,330,220)+box(395,65,330,220);
 body+=text(200,106,'X∼Uniform(0,1)',21,'middle')+text(200,155,'Y=2X',24,'middle')+text(200,203,zh?'fY=1/2，0<y<2':'fY=1/2 on (0,2)',22,'middle')+text(200,248,zh?'宽度×2，高度÷2':'Width×2, height÷2',20,'middle')+text(560,106,'X∼Uniform(−1,1)',20,'middle')+text(560,155,'Y=X²',24,'middle')+text(560,203,zh?'x=+√y 或 −√y':'x=+√y and −√y',22,'middle')+text(560,248,'fY=1/(2√y), 0<y<1',20,'middle')+text(380,329,zh?'两个逆分支各贡献 1/(4√y)。总概率为 1，零点处的概率为 0。':'Each branch contributes 1/(4√y). There is no atom at 0.',18,'middle');
 write(3,zh?'密度变换中的尺度因子和逆分支':'Changes of scale and multiple inverse branches',zh?'将 (0,1) 上的均匀变量加倍，区间宽度变为 2，密度变为 1/2。将 (−1,1) 上的均匀变量平方，正负平方根两个逆分支的贡献之和为 1/(2√y)。':'Stretching a unit uniform doubles width and halves density; squaring a symmetric uniform requires both square-root branches.',body);
 body=text(380,30,zh?'根据生成机制与支撑集选择分布':'Choose a distribution from mechanism and support',24,'middle');
 const rows=zh?[['二项','固定 n 次独立试验，成功率相同','0,…,n'],['几何分布','独立同分布试验中首次成功的序号，p > 0','1,2,…'],['泊松分布','齐次泊松过程在固定时段内的计数','0,1,…'],['指数（AI）','恒定发生率下的连续等待时间','[0,∞)'],['正态（AI）','给定位置和正尺度的正态误差','R']]:[['Binomial','n independent trials, common p','0,…,n'],['Geometric trials','First success in IID trials, p > 0','1,2,…'],['Poisson','Poisson process count in a fixed interval','0,1,…'],['Exponential (AI)','Continuous constant-rate wait','[0,∞)'],['Gaussian (AI)','Location and positive error scale','R']];
 rows.forEach((r,i)=>{body+=box(25,60+47*i,710,42)+text(42,88+47*i,r[0],18)+text(245,88+47*i,r[1],16)+text(670,88+47*i,r[2],18,'middle');});
 body+=text(380,333,zh?'首次成功前的失败次数从 0 开始。区分发生率与尺度、方差与标准差。':'Counting failures before the first success starts at 0.',18,'middle');
 write(4,zh?'各分布的生成机制与支撑集':'Distribution mechanisms and supports',zh?'表中分别列出固定次数试验的二项分布、首次成功所需试验次数的几何分布、固定时段内计数的泊松分布、等待时间的指数分布和支撑集为实数轴的正态分布。':'The binomial counts successes, the geometric counts trials until success and the Poisson counts arrivals. Exponential waiting times are nonnegative. A Gaussian variable with positive variance has support on the real line.',body,360);
}
