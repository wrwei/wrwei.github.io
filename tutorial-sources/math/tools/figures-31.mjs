import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',dir=path.join(ROOT,'src/figures',lang);fs.mkdirSync(dir,{recursive:true});
 const write=(n,title,desc,body)=>fs.writeFileSync(path.join(dir,`fig-31-${n}.svg`),svg(title,desc,body,350));
 let body=text(380,29,zh?'人员数量不限时，关键路径的总工期为 14':'Critical path duration 14; unlimited workers',22,'middle');
 const nodes={A:[65,145,2],B:[200,72,3],C:[200,205,4],D:[335,145,2],E:[450,145,1],F:[560,145,2],H:[680,145,3],G:[450,275,5]};
 const edges=[['A','B'],['A','C'],['B','D'],['C','D'],['D','E'],['E','F'],['F','H']];
 edges.forEach(([a,b])=>{let [x,y]=nodes[a],[u,v]=nodes[b];body+=arrow(x+35,y,u-35,v);});
 Object.entries(nodes).forEach(([id,[x,y,d]])=>{let critical=['A','C','D','E','F','H'].includes(id);body+=box(x-32,y-25,64,50,critical?'#faf5ff':'#f0f9ff',critical?'#7e22ce':'#0284c7')+text(x,y+7,id+':'+d,21,'middle');});
 body+=text(380,333,zh?'紫框标出关键路径 A→C→D→E→F→H，G 是孤立任务。':'Purple path A→C→D→E→F→H; G is isolated.',19,'middle');
 write(1,zh?'八个任务的依赖图与关键路径':'Eight-task dependency graph and critical path',zh?'从 A 分出的两条支路分别经过 B、C，在 D 汇合后依次经过 E、F、H。G 是孤立任务。紫框标出的路径 A→C→D→E→F→H 上各任务的工期之和为 14。':'A branches to B and C, joins at D then proceeds through E,F,H; G is isolated. Purple boxes mark A,C,D,E,F,H whose durations sum to fourteen.',body);
 body=text(380,30,zh?'两个证明与一份证书':'Two proofs and a certificate',23,'middle');
 [[70,zh?'剩余入度为零 ⇒ 所有前驱均已输出':'Remaining indegree=0 ⇒ all predecessors emitted'],[160,zh?'F(v) = d(v) + 各前驱完成时间的最大值（无前驱时取 0）':'F(v)=d(v)+max predecessor finish'],[250,zh?'逐步回溯最晚完成的前驱 ⇒ 路径上的工期之和为 T':'Follow latest-finishing predecessors to obtain a path of length T']].forEach(([y,label])=>{body+=box(35,y,690,63)+text(380,y+39,label,21,'middle');});
 write(2,zh?'任务顺序与最早完成时间的证明':'Proving precedence and earliest completion',zh?'由入度不变量证明任务顺序满足依赖关系。在人员数量不限的假设下，归纳证明最早完成时间。回溯最晚完成的前驱，可找出一条工期之和等于总工期的路径。':'Schedule a task once all its predecessors have been scheduled. With unlimited workers, compute earliest finish times in that order. Following the latest-finishing predecessors back gives a critical path.',body);
 body=text(380,30,zh?'求和取模无法保证记录的完整性':'A finite modular sum cannot guarantee integrity',23,'middle');
 [[65,'A:1,B:2','132'],[150,'A:2,B:2','133'],[235,'A:2,B:1','132']].forEach(([y,records,residue])=>{body+=box(35,y,690,63)+text(55,y+40,records,24)+text(700,y+40,'sum(bytes) mod257 = '+residue,22,'end');});
 body+=text(380,333,zh?'首行和末行的记录不同，校验和却相同。':'First and last records differ while checksums match.',19,'middle');
 write(3,zh?'字节改变量相互抵消导致的碰撞':'Collision by compensating byte changes',zh?'A 和 B 的工期分别为 1 和 2 时，余数为 132。将 A 的工期改为 2，余数变为 133。再将 B 的工期改为 1，余数恢复为 132，记录却已改变。':'Original A-one B-two has residue one-three-two; changing A to two gives one-three-three; changing B to one restores one-three-two despite different records.',body);
 body=text(380,30,zh?'分支工期的边际分布相同，总工期分布却不同':'Same marginals, different completion PMFs',23,'middle')+'<path d="M70,70V265H700" fill="none" stroke="#64748b"/>';
 [3,5].forEach((t,i)=>{let x=185+i*300;[[0,i?.75:.25,'#0284c7'],[70,.5,'#7e22ce']].forEach(([off,mass,col])=>{body+=`<rect x="${x+off}" y="${265-220*mass}" width="50" height="${220*mass}" fill="${col}"/>`+text(x+off+25,250-220*mass,mass,21,'middle');});body+=text(x+60,300,'T='+t,22,'middle');});
 body+=text(380,335,zh?'蓝色表示相互独立（E[T] = 4.5），紫色表示共享延迟（E[T] = 4）':'Blue: independent E[T]=4.5; purple: shared E[T]=4',19,'middle');
 write(4,zh?'菱形依赖图中总工期的精确分布':'Exact diamond completion distributions',zh?'总工期取 3 和 5 的概率在独立模型下分别为 1/4 和 3/4，在共享延迟模型下各为 1/2。两个模型的分支工期边际分布相同，总工期的均值却分别为 4.5 和 4。':'With independent durations, completion times 3 and 5 have probabilities 1/4 and 3/4. With shared randomness each has probability 1/2. The means are 4.5 and 4 despite identical marginal duration laws.',body);
}
