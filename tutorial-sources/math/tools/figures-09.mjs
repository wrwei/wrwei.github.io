import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
  const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
  const write=(n,title,description,body,height)=>fs.writeFileSync(path.join(directory,`fig-09-${n}.svg`),svg(title,description,body,height));
  let body=text(380,32,zh?'两点同时平移，坐标改变，位移不变':'A common offset changes point coordinates, not displacement',19,'middle');
  [[110,250,230,90,'p = (1,2)','q = (4,6)'],[470,250,590,90,'p′ = (11,−3)','q′ = (14,1)']].forEach(([x,y,ex,ey,start,end])=>{body+=arrow(x,y,ex,ey)+'<circle cx="'+x+'" cy="'+y+'" r="6" fill="#1a2e4a"/>'+text(x,y+34,start,19,'middle')+text(ex,ey-18,end,19,'middle')+text((x+ex)/2-24,(y+ey)/2,'(3,4)',22,'middle');});
  body+=text(380,333,zh?'新坐标同加 (10,−5)；差仍 (3,4)。':'Adding (10,−5) to each point leaves the difference (3,4).',18,'middle');
  write(1,zh?'点与位移的平移':'Translation of points and displacements',zh?'原来 p=(1,2)、q=(4,6)，位移为 (3,4)。平移后 p=(11,−3)、q=(14,1)，位移仍为 (3,4)。':'Points p=(1,2), q=(4,6) have difference (3,4). New points (11,−3), (14,1) have the same difference.',body,360);
  body=text(380,30,zh?'沿第一坐标轴的分量为 2':'The component along the first unit axis is two',21,'middle')+arrow(180,260,300,80)+text(310,75,'w = (2,3)',21)+arrow(180,260,300,260)+'<path d="M300,80V260" stroke="#15803d" stroke-width="3" stroke-dasharray="7 5"/>'+text(240,298,'2e₁ = (2,0)',21,'middle')+text(320,178,'(0,3)',21)+text(160,275,'0',20)+'<path d="M284,260V244H300" fill="none" stroke="#475569" stroke-width="2"/>';
  body+=box(460,100,250,150)+text(585,147,'w·e₁ = 2',25,'middle')+text(585,202,'(0,3)·e₁ = 0',23,'middle');
  write(2,zh?'分量与正交余量':'A component and orthogonal remainder',zh?'向量 (2,3) 在第一坐标轴上的投影为 (2,0)，正交余量为 (0,3)。与第一单位向量作内积得到分量 2。':'Vector (2,3) has first-axis component (2,0) and perpendicular remainder (0,3). The dot product with the first unit axis is two.',body);
  body=text(380,28,zh?'二维单位球的边界上，各点在相应范数下的长度都为 1':'On each boundary the corresponding norm equals one',19,'middle');
  body+='<path d="M220,180H540M380,45V335" stroke="#94a3b8"/><rect x="265" y="65" width="230" height="230" fill="none" stroke="#15803d" stroke-width="3"/><circle cx="380" cy="180" r="115" fill="none" stroke="#2563eb" stroke-width="3"/><path d="M380,65L495,180L380,295L265,180z" fill="none" stroke="#c2410c" stroke-width="3"/>'+text(380,185,'0',16)+text(501,174,'1',16)+text(255,174,'−1',16,'end');
  body+=text(100,358,zh?'曼哈顿：菱形':'Manhattan: diamond',18,'start','#c2410c')+text(380,358,zh?'欧几里得：圆':'Euclidean: circle',18,'middle','#2563eb')+text(670,358,zh?'最大：方形':'Maximum: square',18,'end','#15803d');
  write(3,zh?'三种范数的单位球':'Unit balls for three norms',zh?'最大范数、欧几里得范数、曼哈顿范数的单位球边界分别为正方形、圆和菱形，都经过坐标轴上的四个单位点。':'The unit balls have square, circular and diamond-shaped boundaries in the maximum, Euclidean and Manhattan norms. All three meet each axis one unit from the origin.',body,385);
  body=text(380,30,zh?'预测 (3,) − 观测 (3,1)：全部两两差':'Predictions (3,) − observations (3,1): all pairwise differences',18,'middle')+text(225,70,zh?'错误广播 (3,3)':'Wrong broadcast (3,3)',22,'middle')+text(605,70,zh?'修复配对 (3,1)':'Repaired pairs (3,1)',22,'middle');
  [[0,1,2],[-1,0,1],[-3,-2,-1]].forEach((row,i)=>{row.forEach((value,j)=>{const x=110+j*80,y=100+i*65;body+=box(x,y,65,48)+text(x+32,y+32,value,24,'middle');});const x=573,y=100+i*65;body+=box(x,y,65,48,'#f0fdf4','#15803d')+text(x+32,y+32,i===2?-1:0,24,'middle');});
  body+=text(225,325,zh?'9 个差的平方均值 7/3':'Nine squared entries: mean 7/3',18,'middle')+text(605,325,zh?'3 个差的平方均值 1/3':'Three squared entries: mean 1/3',17,'middle');
  write(4,zh?'广播改变配对问题':'Broadcasting changes the pairing problem',zh?'一维数组 [1,2,3] 与列向量 (1,2,4) 相减会得到 9 个差，均方误差为 7/3。将两个列向量逐项相减得到 0、0、−1，均方误差为 1/3。':'Subtracting flat [1,2,3] and column [1,2,4] generates nine differences; paired columns yield only [0,0,−1]. Mean squares are 7/3 and 1/3 respectively.',body,355);
}
