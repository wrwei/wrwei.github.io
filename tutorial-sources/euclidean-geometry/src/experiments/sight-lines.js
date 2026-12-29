experiment('sight-lines',{
  title:t('Move the two sight lines','改变两条视线'),
  controls:[
    {key:'A',text:t('Angle at A','A 处的角'),min:25,max:75,initial:48,format:v=>v+'°'},
    {key:'B',text:t('Angle at B','B 处的角'),min:25,max:75,initial:67,format:v=>v+'°'}
  ],
  draw({A,B},w) {
    const {ink,blue,teal,orange}=palette
    const rad=Math.PI/180
    const l=1/Math.tan(A*rad), r=1/Math.tan(B*rad)
    const h=Math.min(204,(w-52)/(l+r)), start=(w-h*(l+r))/2
    const a=[start,42+h], b=[w-start,42+h], c=[start+h*l,42]
    const arc=(p,lo,hi,colour)=>pathLine(samples(30,t=>{
      const angle=rad*(lo+t*(hi-lo))
      return [p[0]+18*Math.cos(angle),p[1]-18*Math.sin(angle)]
    }),colour,3.5)
    const C=180-A-B
    let art=line(6,42,w-6,42,ink,1.2,'4 3')+pathLine([a,b,c,a],ink,1.8)
      +arc(a,0,A,blue)+arc(b,180-B,180,teal)
      +arc(c,180,180+A,blue)+arc(c,180+A,360-B,orange)+arc(c,360-B,360,teal)
    for (const [p,key] of [[a,'A'],[b,'B'],[c,'C']]) {
      art+=dot(...p,3,ink)+label(p[0],p[1]+(key==='C'?-10:20),key,'middle',ink,15)
    }
    art+=label(6,32,'D','start')+label(w-6,32,'E','end')
    const summary=A+'° + '+C+'° + '+B+'° = 180°. '+t('The turn at B is ','在 B 处的转角为 ')+(180-B)+'°'+t('.','。')
    return {art,height:h+75,summary,alt:t('Angles below the parallel through C. ','经过 C 的平行线下方的角。')+summary,
      results:[['∠DCA',A+'°',blue],['∠ACB',C+'°',orange],['∠BCE',B+'°',teal]]}
  }
})
