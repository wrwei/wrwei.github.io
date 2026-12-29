import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {text,box,arrow,svg} from './svg.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const lang of ['en','zh']){
  const zh=lang==='zh',directory=path.join(ROOT,'src/figures',lang);
  fs.mkdirSync(directory,{recursive:true});
  function write(n,title,description,body,height){fs.writeFileSync(path.join(directory,`fig-04-${n}.svg`),svg(title,description,body,height));}
  let body='';
  const steps=zh?['任意允许输入','展开假设','应用定义与规则','确立结论']:['Arbitrary allowed inputs','Unpack hypotheses','Definitions and rules','Establish conclusion'];
  steps.forEach((label,i)=>{const x=25+i*187;body+=box(x,85,158,90)+text(x+79,138,label,zh?18:12,'middle');if(i<3)body+=arrow(x+160,130,x+184,130);});
  body+=text(380,235,zh?'每个步骤都需要理由；输入的任意性决定覆盖范围':'Start with arbitrary admissible inputs and justify every step',18,'middle');
  write(1,zh?'证明的结构':'Structure of a direct proof',zh?'任选一个满足假设的输入，依据定义和有效的推理规则逐步推出结论。':'Arbitrary allowed inputs, hypotheses, definitions and rules, then conclusion.',body);
  body=text(380,42,zh?'归纳基础和归纳步骤缺一不可':'Both base and successor step are needed',20,'middle');
  ['P(0)','P(1)','P(2)','P(3)','…'].forEach((label,i)=>{const x=30+i*145;body+=box(x,95,115,70,i===0?'#f0fdf4':'#f0f9ff',i===0?'#15803d':'#0ea5e9')+text(x+57,138,label,24,'middle');if(i<4)body+=arrow(x+117,130,x+139,130);});
  body+=text(90,203,zh?'基础已证明':'Base proved',15,'middle')+text(395,203,zh?'每步：假设 P(k)，推出 P(k+1)':'Each step: assume P(k), derive P(k+1)',16,'middle')+text(380,285,zh?'错误公式 n²+1 能通过归纳步骤，但在 n=0 时，0 ≠ 1。':'The claim n²+1 fails at n=0, where 0 ≠ 1',19,'middle');
  write(2,zh?'缺少归纳基础的后果':'Induction chain and missing base',zh?'证明 P(0) 并完成归纳步骤，就能覆盖所有自然数。错误的奇数和公式虽然能通过归纳步骤，却不满足归纳基础。':'P(0) and the implication from P(k) to P(k+1) for each natural k establish P for all natural numbers. The proposed odd-sum formula has a valid induction step but fails at zero.',body);
  body=box(35,45,205,190)+text(137,84,zh?'基础：空列表':'Base: empty list',20,'middle')+text(137,144,'[]',30,'middle')+text(137,196,'length = 0',18,'middle')+box(335,45,390,190)+text(530,84,zh?'构造新列表时在表尾前加一个元素':'Constructor: head and smaller tail',19,'middle')+text(530,135,'h :: t',29,'middle')+text(530,179,zh?'对较短的表尾 t 使用归纳假设':'Induction hypothesis on t',18,'middle')+text(530,213,'length = 1 + length(t)',18,'middle')+arrow(245,140,325,140)+text(380,294,zh?'证明构造保持性质，不假设整个新列表的结论':'Prove the constructor preserves the property',18,'middle');
  write(3,zh?'列表结构归纳':'Structural induction on lists',zh?'空列表长度为零。对表尾应用归纳假设，再计入表头元素，长度增加一。':'Empty-list base has length zero. The head-tail constructor uses the smaller-tail hypothesis and adds one.',body);
  body=text(380,28,zh?'a = [2, 5, 2, 7]，目标值 3 不在列表中':'a = [2, 5, 2, 7], target 3 is absent',20,'middle')+text(70,67,'i',17)+text(380,67,zh?'已处理前缀':'Processed prefix',17,'middle')+text(650,67,'n − i',17,'middle');
  for(let i=0;i<=4;i++){const y=82+i*49;body+=text(75,y+26,i,20,'middle')+text(655,y+26,4-i,20,'middle');[2,5,2,7].forEach((v,j)=>{const x=180+j*95;body+=box(x,y,75,38,j<i?'#f0fdf4':'#f8fafc',j<i?'#15803d':'#cbd5e1')+text(x+37,y+26,v,19,'middle');});}
  body+=text(380,368,zh?'已处理的前缀始终不含目标值，循环变式严格递减至零':'The prefix contains no match and n − i decreases to zero',17,'middle');
  write(4,zh?'搜索不变式与变式':'Search invariant and variant',zh?'i 从 0 增至 4，已检查的前缀逐渐扩大，始终不含 3。循环变式 n−i 从 4 减至 0。':'i goes from zero to four; the processed prefix grows without a three, while n-i falls from four to zero.',body,395);
}
