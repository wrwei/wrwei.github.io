experiment('kill-powers',{
  title:t('Who becomes zero?','哪些元素变成零？'),
  controls:[
    {key:'s',text:t('Invert s','使 s 可逆'),min:0,max:11,initial:2},
    {key:'r',text:t('Residue r','剩余类 r'),min:0,max:11,initial:3}
  ],
  draw({s,r},w){
    const {grid,ink,blue,teal,orange}=palette
    const order=x=>{
      const seen=new Set()
      while(x&&!seen.has(x)){seen.add(x);x=x*s%12}
      return x?-1:seen.size
    }
    const dx=Math.min(53,w/6),k=order(r)
    let count=0,art=''
    for(let j=0;j<12;j++){
      const x=w/2+(j%6-2.5)*dx,y=33+55*Math.floor(j/6),dead=order(j)>=0
      if(dead) count++
      art+=dot(x,y,dx*.35,dead?teal:grid)+label(x,y+4,j,'middle',dead?'white':ink,13)
      if(j===r) art+=dot(x,y,.43*dx,'none',orange)
    }
    art+=label(w/2,136,t('Green = kernel','绿色代表核'),'middle',teal)
    const summary=k<0?t('The orbit repeats without hitting zero. The chosen residue survives.',
      '轨道进入循环，永远不会到达零，所选剩余类仍非零。'):
      count===12?t('All residues become zero. Inverting a nilpotent forces the zero ring.',
        '所有元素都变为零。使幂零元可逆就得到零环。'):
        t('A power kills the residue. After localisation that power is a unit, so the residue vanishes.',
          '某次幂将此元素消去。局部化后该幂成为单位，所以此元素为零。')
    return {art,height:151,alt:'s = '+s+', r = '+r+'. '+summary,
      results:[['sr',s*r%12,blue],['s²r',s*s*r%12,blue],
        [t('First zero power','首次归零的指数'),k<0?'—':k],[t('Kernel size','核的大小'),count,teal]],summary}
  }
})
