experiment('plane-isometry', {
  title:t('Which matrices move the plane rigidly?','哪些矩阵给出平面刚性运动？'),
  controls:['a','b','c','d'].map((key,i)=>({key,
    text:t('Row '+(1+Math.floor(i/2))+', column '+(1+i%2),
           '第 '+(1+Math.floor(i/2))+' 行第 '+(1+i%2)+' 列')+' · '+key,
    min:-2,max:2,step:.5,initial:[1,1,0,1][i]})),
  draw({a,b,c,d},w) {
    const {ink,blue,teal,orange,grid,muted}=palette
    const u=a*a+c*c,v=b*b+d*d,prod=a*b+c*d,det=a*d-b*c
    const rigid=u===1&&v===1&&prod===0
    const R=Math.max(1,Math.hypot(a,b),Math.hypot(c,d))
    const span=Math.ceil(R), side=Math.min(w,329)
    const scale=(side-36)/(2*span), y0=side/2
    const P=(x,y)=>[w/2+x*scale,y0-y*scale]
    const basis=(x,y,colour)=>{
      const [cx,cy]=P(x,y)
      return line(w/2,y0,cx,cy,colour,2.7)
    }
    const labelText=t('Unit circle','单位圆')
    let art=''
    for (let k=-span;k<=span;k++) {
      art+=line(...P(-span,k),...P(span,k),k?grid:muted)
      art+=line(...P(k,-span),...P(k,span),k?grid:muted)
    }
    const circle=samples(112,t=>[Math.cos(2*Math.PI*t),Math.sin(2*Math.PI*t)])
    art+=pathLine(circle.map(([x,y])=>P(a*x+b*y,c*x+d*y)),blue,3)
    art+=pathLine(circle.map(([x,y])=>P(x,y)),muted,1.8,'4 4')
    art+=basis(a,c,teal)+basis(b,d,orange)
    art+=dot(...P(a,c),7,'white',teal)+dot(...P(b,d),4,orange)
    art+=label(w/2,11,'y','middle',muted)
    art+=label(w/2+side/2-6,y0+4,'x','middle',muted)
    const offset=Math.min(123,w*.46)
    const legend=(j,artIcon,str,colour)=>artIcon+label(w/2+(j%2-1)*offset+21,side+13+25*Math.floor(j/2),str,'start',colour)
    art+=legend(0,line(w/2-offset,side+9,w/2-offset+16,side+9,muted,2,'4 3'),labelText,muted)
    art+=legend(1,line(w/2,side+9,w/2+16,side+9,blue,3),t('Image','像'),blue)
    art+=legend(2,dot(w/2-offset+8,side+34,6,'white',teal),'AE ('+a+', '+c+')',teal)
    art+=legend(3,dot(w/2+8,side+34,4,orange),'AF ('+b+', '+d+')',orange)
    const msg=rigid
      ?(det>0?t('The columns are orthonormal. Lengths and orientation are preserved.',
                 '两列正交且长度均为一。长度和定向都保持。')
               :t('The columns are orthonormal. Lengths are preserved and orientation reverses.',
                 '两列正交且长度均为一。长度保持，定向反转。'))
      :det===0?t('The columns are dependent. Some distinct points have the same image.',
                 '两列线性相关。一些不同点有相同的像。')
      :Math.abs(det)===1?t('Area is preserved but the columns fail the orthonormality test.',
                            '面积保持，但两列没有通过标准正交检验。')
      :t('Area changes by a factor of '+Math.abs(det)+'. The map cannot preserve all distances.',
          '面积变为原来的 '+Math.abs(det)+' 倍。映射无法保持全部距离。')
    return {art,height:side+47,alt:'AE = ('+a+', '+c+'), AF = ('+b+', '+d+'). '+msg,summary:msg,
      results:[['det A',det,ink],['‖AE‖²',u,teal],['‖AF‖²',v,orange],['AE · AF',prod,ink],
        [t('Isometry','等距映射'),rigid?t('Yes','是'):t('No','否'),rigid?teal:orange]]}
  }
})
