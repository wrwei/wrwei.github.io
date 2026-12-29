{
  const pairs=[]
  for (let m=2;m<=8;m++) for (let n=1;n<m;n++) {
    pairs.push([m+','+n,'('+m+', '+n+')'])
  }
  experiment('triangles',{
    title:t('Which parameters repeat a shape?','哪些参数画出同一种形状？'),
    controls:[
      {key:'pair',text:t('Parameters (m, n)','参数 (m, n)'),initial:'5,1',options:pairs},
      {key:'k',text:t('Scale k','放大倍数 k'),min:1,max:5,initial:1}
    ],
    draw({pair,k},w) {
      const {ink,teal,blue,orange,muted}=palette
      const [m,n]=pair.split(',').map(Number)
      const a=m*m-n*n, b=2*m*n, c=m*m+n*n
      function gcd(x,y) { while(y) [x,y]=[y,x%y]; return x }
      const d=gcd(a,b), h=gcd(m,n)
      const P=k*(a+b+c)
      const factor=Math.min((w-77)/a,168/b)
      const x=(w-a*factor)/2+9, right=x+a*factor, y=32+b*factor
      let art=pathLine([[x,32],[x,y],[right,y],[x,32]],blue,2.6)
      const corner=Math.min(12,(right-x)/3,(y-32)/3)
      art+=pathLine([[x+corner,y],[x+corner,y-corner],[x,y-corner]],muted,1.2)
        +label(x-10,(32+y)/2+4,k*b,'end',ink,15)
        +label((x+right)/2,y+22,k*a,'middle',ink,15)
        +label((x+right)/2+13,(y+32)/2-10,k*c,'middle',blue,15)
      const reduced=[a/d,b/d,c/d], odd=reduced[0]%2 ? reduced[0] : reduced[1]
      const u=Math.sqrt((reduced[2]+odd)/2), v=Math.sqrt((reduced[2]-odd)/2)
      const note=d===1?t('This pair already gives a primitive triple before scaling.','这一对参数在放大之前就给出了本原三元组。'):
        (h>1?t('A common factor of m and n contributes a square factor ','两参数的公因数带来平方因子 ')+h*h+t('. ','。'):'')+
        ((m/h-n/h)%2===0?t('Two odd reduced parameters contribute another factor of 2. ','约去参数的公因数后，两者都是奇数，因此三边又有公因子 2。'):'')
      const summary=note+t('The unique primitive parameters, taking the odd leg first, are ','将奇数直角边写在前面，对应的唯一本原参数为 ')+'('+u+', '+v+')'+t('.','。')
      return {height:y+34,art,summary,alt:t('Right triangle with side lengths ','直角三角形的边长为 ')+[k*a,k*b,k*c].join(', '),
        results:[[t('Perimeter','周长'),P,P<=60?teal:orange],[t('Common divisor (gcd)','最大公因数'),d*k,blue],
          [t('Primitive sides','本原边长'),[odd,2*u*v,reduced[2]].join(', '),ink]]}
    }
  })
}
