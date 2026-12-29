import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
 const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);fs.mkdirSync(directory,{recursive:true});
 const write=(n,title,description,body,height=350)=>fs.writeFileSync(path.join(directory,`fig-27-${n}.svg`),svg(title,description,body,height));
 let body=text(380,30,zh?'从叶节点读出前缀码 0、10、11':'Prefix leaf code 0,10,11',23,'middle');
 body+='<path d="M380,70L155,151M380,70L510,151M510,151L420,241M510,151L630,241" fill="none" stroke="#0284c7" stroke-width="3"/>';
 body+=text(265,99,'0',20)+text(463,99,'1',20)+text(445,198,'0',20)+text(582,198,'1',20);
 [[380,70],[510,151]].forEach(([x,y])=>{body+=`<circle cx="${x}" cy="${y}" r="7" fill="#0284c7"/>`;});
 [[155,151,'a: 0; p=1/2'],[420,241,'b: 10; p=1/4'],[630,241,'c: 11; p=1/4']].forEach(([x,y,label])=>{body+=`<circle cx="${x}" cy="${y}" r="7" fill="#15803d"/>`+text(x,y+32,label,19,'middle');});
 body+=text(380,327,zh?'期望码长 = 0.5×1 + 0.25×2 + 0.25×2 = 1.5 比特':'E[length] = .5×1 + .25×2 + .25×2 = 1.5 bits',21,'middle');
 write(1,zh?'三符号前缀码树':'Three-symbol prefix-code tree',zh?'从根节点走分支 0 直接到 a。走分支 1 后，再走 0 到 b，走 1 到 c。三个码字 0、10、11 互不为前缀，平均码长为 1.5 比特。':'The root zero branch reaches a; the one branch splits into zero for b and one for c. Codewords zero, one-zero, one-one are prefix-free and average one point five bits.',body);
 body=text(380,30,zh?'用信源概率对预测自信息加权':'Source weights multiply predicted surprisal',23,'middle');
 [zh?'类别':'Category','p','q','−log₂q','p(−log₂q)'].forEach((s,i)=>{body+=text(85+145*i,78,s,19,'middle');});
 [['a','.5','.25','2','1'],['b','.3','.5','1','.3'],['c','.2','.25','2','.4']].forEach((row,j)=>{body+=box(25,98+j*51,710,43);row.forEach((s,i)=>{body+=text(85+145*i,127+j*51,s,21,'middle');});});
 body+=text(380,292,'H₂(p,q) = 1.7 = H₂(p) + D₂(p||q)',21,'middle')+text(380,331,zh?'1.7 = 1.485475 + 0.214525 比特':'1.7 = 1.485475 + .214525 bits',21,'middle');
 write(2,zh?'交叉熵与有方向的失配代价':'Cross-entropy and directional mismatch',zh?'三类信源概率为 0.5、0.3、0.2，预测概率为 0.25、0.5、0.25。用信源概率对预测自信息 2、1、2 加权，得到交叉熵 1.7 比特，等于信源熵加上正向 KL 散度。':'Source probabilities point five, point three, point two weight prediction surprisal two, one, two; cross-entropy one point seven bits splits into source entropy and forward divergence.',body);
 body=text(380,30,zh?'数据处理不等式的条件':'State the processing-chain condition',23,'middle');
 [[30,'X'],[275,'Y'],[520,'Z']].forEach(([x,label])=>{body+=box(x,85,210,90)+text(x+105,141,label,30,'middle');});
 body+=arrow(245,130,265,130)+arrow(490,130,510,130)+text(380,220,zh?'给定 Y 后，X 与 Z 条件独立。':'X and Z are conditionally independent given Y.',21,'middle')+text(380,266,'I(X;Z) ≤ I(X;Y)',25,'middle')+text(380,319,zh?'引入噪声可使 H(Z) 增大，但不会增加关于 X 的信息。':'Fresh noise can increase H(Z) without increasing information about X.',18,'middle');
 write(3,zh?'有限离散变量的数据处理不等式':'Data-processing inequality for a Markov chain',zh?'输入 X 经过 Y 再到 Z。给定 Y 后，X 与 Z 条件独立，所以 X 与 Z 的互信息不超过 X 与 Y 的互信息。这并不意味着输出熵一定减小。':'Given Y, X and Z are conditionally independent. The mutual information between X and Z cannot exceed that between X and Y, even if Z has higher entropy.',body);
 body=text(380,30,zh?'字符串概率相同，求平均的单位不同':'Same string probability, different averaging units',23,'middle')+text(380,74,zh?'原字符串概率为 1/16，总负对数似然为 log 16':'q(raw string)=1/16; total NLL=log16',22,'middle');
 [[2,'log4',4],[4,'log2',2]].forEach(([n,loss,ppl],i)=>{body+=box(30,104+86*i,700,68,i?'#faf5ff':'#f0f9ff')+text(55,144+86*i,zh?n+' 个计分词元':n+' scored tokens',21)+text(700,144+86*i,zh?'平均损失为 '+loss+'，困惑度为 '+ppl:'mean='+loss+'; perplexity='+ppl,21,'end');});
 body+=text(380,311,zh?'分词方式、对数底、计分位置和上下文相同时，才能直接比较。':'Match tokenisation, base, positions and context before comparing.',19,'middle');
 write(4,zh?'困惑度分母与单位':'Perplexity denominator and units',zh?'原字符串的概率为 1/16。按两个词元计分，平均损失为 log 4，困惑度为 4。按四个词元计分，平均损失为 log 2，困惑度为 2。字符串概率并未提高。':'The same raw-string probability one-sixteenth gives perplexity four when scored as two tokens and two when scored as four; string probability has not improved.',body);
}
