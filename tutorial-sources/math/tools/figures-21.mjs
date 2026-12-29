import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-21-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'四个标签未必等可能':'Four labels need not have equal probabilities',24,'middle');
 [['HH',1],['HT',2],['TH',3],['TT',4]].forEach(([label,w],i)=>{body+=text(90,95+52*i,label,23,'middle')+box(140,68+52*i,w*110,36,'#dbeafe','#2563eb')+text(175+w*110,95+52*i,`${w}/10`,22);});
 body+=text(380,324,zh?'P(首字母为 H)=3/10，P(次字母为 H)=4/10，P(HH)=1/10。':'P(first H)=3/10; P(second H)=4/10; intersection=1/10.',20,'middle');
 write(1,zh?'有限加权概率模型':'Finite weighted probability model',zh?'HH、HT、TH、TT 四种结果的概率分别为 0.1、0.2、0.3 和 0.4，条形长度表示相应的概率。':'The four outcomes HH, HT, TH, TT have masses one, two, three and four tenths; unequal bar lengths display the weighting.',body);
 body=text(380,30,zh?'模型预测的每 10 万条记录中的期望计数':'Expected counts per 100,000 records',24,'middle');
 body+=text(320,88,zh?'阳性 +':'Positive +',22,'middle')+text(560,88,zh?'阴性 −':'Negative −',22,'middle');
 [['D','900','100'],[zh?'非D':'Not D','4,950','94,050']].forEach((r,i)=>{body+=text(85,156+80*i,r[0],22,'middle')+box(200,110+80*i,225,64,'#fff7ed','#c2410c')+box(445,110+80*i,225,64)+text(312,153+80*i,r[1],25,'middle')+text(557,153+80*i,r[2],25,'middle');});
 body+=text(380,289,'P(+|D)=900/1,000=.9',21,'middle')+text(380,329,'P(D|+)=900/5,850=2/13≈.153846',21,'middle');
 write(2,zh?'灵敏度与后验概率使用不同的分母':'Why sensitivity and posterior probability differ',zh?'D 类中有 900 条阳性、100 条阴性，非 D 类中有 4950 条阳性、94050 条阴性。灵敏度的分母是 1000，后验概率的分母是 5850，阳性的总概率为 0.0585。':'Among 1,000 records with D, 900 are positive. Among 99,000 without D, 4,950 are positive. Sensitivity is 900 divided by 1,000. The posterior probability of D after a positive result is 900 divided by 5,850.',body);
 body=text(380,30,zh?'三个事件两两独立，却不相互独立':'Every pair independent, the triple dependent',24,'middle');
 [zh?'结果 (X,Y)':'Outcome (X,Y)','A: X=1','B: Y=1','C: xor=1'].forEach((h,i)=>{body+=text(110+180*i,84,h,i===0?18:20,'middle');});
 [['(0,0)','0','0','0'],['(0,1)','0','1','1'],['(1,0)','1','0','1'],['(1,1)','1','1','0']].forEach((r,j)=>{body+=box(30,100+43*j,700,38);r.forEach((s,i)=>{body+=text(110+180*i,126+43*j,s,21,'middle');});});
 body+=text(380,305,zh?'各事件概率为 1/2，两两相交的概率为 1/4，三者同时发生的概率为 0 ≠ 1/8。':'Each event has probability 1/2, each pair 1/4, all three 0 ≠ 1/8.',19,'middle')+text(380,337,zh?'四种结果的概率各为 1/4。':'Each of the four outcomes has probability 1/4.',18,'middle');
 write(3,zh?'异或例子中的两两独立与相互独立':'Pairwise independence without mutual independence',zh?'两个独立的公平比特有四种等可能的结果。每个事件的概率为 1/2，每对事件同时发生的概率为 1/4，但三个事件不可能同时发生。':'Four fair-bit outcomes each have mass one-quarter; three events each have mass one-half and every pair one-quarter, but no row has all three indicators one.',body,365);
 body=text(380,30,zh?'不同的组别权重可能使汇总排名反转':'Different mixtures can reverse a pooled comparison',24,'middle');
 const rows=zh?['简单组','困难组','原始汇总','两组等权']:['Easy','Hard','Original pooled','Equal group weights'],vals=[[.9,.8],[.3,.2],[39/110,82/110],[.6,.5]];
 rows.forEach((label,i)=>{const y=79+56*i;body+=text(175,y+22,label,18,'end')+box(205,y,vals[i][0]*400,16,'#dbeafe','#2563eb')+box(205,y+21,vals[i][1]*400,16,'#fff7ed','#c2410c')+text(640,y+14,vals[i][0].toFixed(3),17)+text(640,y+35,vals[i][1].toFixed(3),17);});
 body+=text(380,334,zh?'蓝色代表 A，橙色代表 B。A 遇到的困难记录多，B 遇到的简单记录多。':'Blue A, orange B; A has more hard records, B more easy records.',18,'middle');
 write(4,zh?'组别权重与辛普森悖论':'Selection mixtures and Simpson reversal',zh?'A 在每个难度组内的成功率都更高，但因组别权重不同，汇总后反而更低。两组等权时，A 的成功率为 0.6，高于 B 的 0.5。':'A succeeds more often within both difficulty groups but less often in its original pooled sample because group weights differ; equal group weights give success rates of 0.6 for A and 0.5 for B.',body,360);
}
