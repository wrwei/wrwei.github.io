experiment('lamp-corners',{
  title:t('Can one faulty lamp give itself away?','能否发现一盏出错的灯？'),
  controls:[
    {key:'mask',text:t('Switch pattern','开关组合'),options:Array.from({length:128},(_,i)=>{
      const digits=i.toString(2).padStart(7,'0')
      return [String(i),t('Rows ','行 ')+digits.slice(0,3)+t(' · Columns ',' · 列 ')+digits.slice(3)]
    }),initial:'62'},
    {key:'bad',text:t('Flip one lamp','翻转一盏灯'),min:0,max:12,initial:0,format:v=>v||t('None','无')}
  ],
  draw({mask,bad},w){
    const {teal,blue,ink,orange,pale}=palette
    const switches=Number(mask).toString(2).padStart(7,'0').split('').map(Number)
    const bit=(i,j)=>switches[i]^switches[3+j]^Number(bad===4*i+j+1)
    const failed=[]
    for(let i=1;i<3;i++)for(let j=1;j<4;j++){
      if(bit(0,0)^bit(i,0)^bit(0,j)^bit(i,j))failed.push([i,j])
    }
    const rows=switches.slice(0,3),cols=switches.slice(3)
    const k=switches.reduce((a,b)=>a+b)
    const chosen=k<=3?switches:switches.map(x=>1-x)
    const unit=Math.min(48,(w-38)/4),X=j=>w/2+unit*(j-1.5),Y=i=>50+i*unit
    let art=''
    for(let j=0;j<4;j++)art+=label(X(j),15,'C'+(j+1),'middle',cols[j]?blue:ink)
    for(let i=0;i<3;i++){
      art+=label(X(0)-unit*.6,Y(i)+4,'R'+(i+1),'end',rows[i]?blue:ink)
      for(let j=0;j<4;j++){
        const v=bit(i,j)
        art+=dot(X(j),Y(i),unit*.33,v?teal:pale,v?teal:ink)+label(X(j),Y(i)+4,4*i+j+1,'middle',v?'white':ink)
      }
    }
    if(failed.length){
      const [i,j]=failed[0]
      for(const u of [0,i])for(const v of [0,j])art+=dot(X(v),Y(u),unit*.43,'none',orange)
    }
    art+=label(w/2,Y(2)+unit*.5+15,t('Filled = on · Rings = failed test','实心为亮灯 · 橙环表示未通过检验'))
    const moves=chosen.flatMap((v,i)=>v?[i<3?'R'+(i+1):'C'+(i-2)]:[]).join(' ')
    const summary=failed.length?t('The four ringed lamps contain an odd number of lights. No order of ordinary presses can give this picture.',
      '橙环标出的四盏灯中，亮灯数为奇数。只按行列开关无法得到这幅图案。'):
      t('All six corner tests pass. Complement every switch to get the other solution.',
        '六个矩形都通过检验。把每个开关的选择取反，就能得到另一组解。')
    return {height:Y(2)+unit*.5+24,art,
      alt:t('Lit lamps ','亮灯编号 ')+Array.from({length:12},(_,i)=>bit(i>>2,i%4)?i+1:null).filter(Boolean).join(', ')+'. '+summary,
      results:[[t('Failed tests','不通过的检验'),failed.length,failed.length?orange:teal],
        [t('Minimum presses','最少按键数'),failed.length?'—':Math.min(k,7-k)],[t('Shortest set','最短方案'),failed.length?'—':moves||'∅',blue]],summary}
  }
})
