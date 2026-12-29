experiment('stokes-rims',{
  title:t('What happens as a hole closes?','填上孔洞之后'),
  controls:[
    {key:'a',text:t('Inner radius a','内半径 a'),min:0,max:1.75,step:.25,initial:1},
    {key:'form',text:t('One-form','一形式'),initial:'both',options:[
      ['area',t('Area primitive ω','面积的原形式 ω')],['angle',t('Angular form α','角度形式 α')],['both','ω + α']]},
    {key:'orientation',text:t('Surface orientation','曲面定向'),initial:'up',options:[
      ['up','dx ∧ dy'],['down','dy ∧ dx']]}
  ],
  draw({a,form,orientation},w){
    const {ink,teal,blue,pale,orange}=palette
    const sign=orientation==='up'?1:-1
    const area=form==='angle'?0:1, angular=form==='area'?0:1
    const valid=!!a||!angular
    const total=r=>sign*(area*r*r+2*angular)
    const outer=total(2), inner=a?-total(a):0
    const cx=w/2,cy=120,r=94
    const rim=(radius,dir,colour)=>{
      const size=Math.min(7,.4*radius)
      let out=dot(cx,cy,radius,'none',colour)
      for(const side of [-1,1]){
        const x=cx+side*radius,y=cy
        out+=pathLine([[-1,1],[0,0],[1,1]].map(([u,v])=>[x+.6*size*u,y+side*dir*size*v]),colour,2.5)
      }
      return out
    }
    const turn=s=>s>0?t('CCW','逆时针'):t('CW','顺时针')
    const outerTitle=t('Outer ','外圈 ')+turn(sign)
    const innerTitle=a?t('Inner ','内圈 ')+turn(-sign):t('No inner rim','无内圈')
    let art=dot(cx,cy,r,pale)+rim(r,sign,blue)
      +label(cx,16,outerTitle+'   R = 2','middle',blue,13)
      +label(cx,238,innerTitle+'   a = '+a,'middle',teal,13)
    if(a) art+=dot(cx,cy,r*a/2,'white')+rim(r*a/2,-sign,teal)
    if(angular) art+=line(cx-4,cy+4,cx+4,cy-4,orange,2.7)+line(cx-4,cy-4,cx+4,cy+4,orange,2.7)
    else art+=dot(cx,cy,2.5,ink)
    const summary=!valid?t('The boundary integral exists. The form has a singularity at the origin (×), so Stokes’ theorem does not apply on this disk.',
      '边界积分存在。所选形式在原点（×）有奇点，因此不能在整个圆盘上应用斯托克斯定理。'):
      !a?t('The area primitive extends across the origin. Only the outer rim remains.',
        '面积的原形式在原点也光滑，边界只剩下外圈。'):
      angular?t('The hole excludes the singularity (×). The two angular contributions cancel for every positive a.',
        '孔洞排除了奇点（×）。只要 a 为正，两个角度积分就互相抵消。'):
      t('The inner circle cuts out area. Reversing the surface reverses both traversals.',
        '内圈挖去了面积。反转曲面定向，两圈的方向都会反转。')
    return {art,height:251,
      alt:outerTitle+', '+innerTitle+', a = '+a+'. '+summary,
      results:[[t('Outer / π','外圈 / π'),outer,blue],[t('Inner / π','内圈 / π'),a?inner:'—',teal],
        [t('Boundary / π','边界 / π'),outer+inner],[t('Surface / π','曲面积分 / π'),valid?area*sign*(4-a*a):'—',valid?ink:orange]],
      summary}
  }
})
