import assert from 'node:assert/strict'

function close(shown, expected, places = 3) {
  assert.ok(Math.abs(Number(shown)-expected) <= 0.500001*10**(-places), shown+' vs '+expected)
}

export function checkGeometry(load, lang) {
  const draw=name=>load('euclidean-geometry',name,lang)
  const yn=flag=>flag?(lang==='en'?'Yes':'是'):(lang==='en'?'No':'否')
  const sight=draw('sight-lines')
  const rad=Math.PI/180
  for (let A=25;A<=75;A++) for (let B=25;B<=75;B++) {
    // Directions from the apex back to the two observers.
    const cos=Math.sin(rad*A)*Math.sin(rad*B)-Math.cos(rad*A)*Math.cos(rad*B)
    const C=Math.round(Math.acos(cos)/rad)
    assert.deepEqual(Array.from(sight({A,B})),[A,C,B].map(x=>x+'°'))
  }
  const compass=draw('compass')
  for (let r=3;r<=6;r+=0.25) for (let y=-5;y<=5;y+=0.5) {
    const [count,u,v]=compass({r,y})
    const h2=r*r-16
    assert.equal(+count,Math.sign(h2)+1)
    close(u,Math.sqrt(y*y+16))
    assert.equal(u,v)
  }
  const square=draw('square-dissection')
  for (let a=2;a<=9;a++) for (let b=2;b<=9;b++) {
    const [big,cut,small]=Array.from(square({a,b}),Number)
    assert.equal(big,cut+small)
    assert.equal(big,(a+b)**2)
    assert.equal(cut,4*(a*b/2))
  }
  const section=draw('parallel-section')
  for (let p=20;p<=90;p+=5) for (let x=2;x<=12;x++) {
    const [factor,area,ratio]=section({p,x})
    const dx=p*x/100, ex=(14-x)*p/100
    close(parseFloat(factor),(dx+ex)*100/14)
    close(area,(dx+ex)*p/20)
    close(parseFloat(ratio),Number(area)*100/70)
  }
  const harbour=draw('harbour')
  for (let gap=60;gap<=180;gap+=10) for (const side of ['upper','lower']) {
    for (let p=20;p<=80;p+=5) {
      const [arc,theta]=harbour({gap,side,p})
      // Use chord lengths and the cosine law to recover the viewing angle.
      const chord=d=>2*Math.sin(rad*d/2)
      const path=side==='upper'?360-gap:gap
      const a=chord(path*p/100), b=chord(path*(1-p/100)), c=chord(gap)
      const observed=Math.acos((a*a+b*b-c*c)/(2*a*b))/rad
      close(parseFloat(theta),observed)
      close(parseFloat(arc),2*observed)
    }
  }
  const garden=draw('garden')
  for (let angle=0;angle<=90;angle++) for (let d=0;d<=9;d+=0.5) {
    const [count,K,distances,product]=garden({angle,d})
    const D=(2*d*Math.cos(rad*angle))**2-4*(d*d-4.5**2)
    assert.equal(+count,Math.abs(D)<1e-9?1:D<0?0:2)
    if (+count) {
      close(product,Math.abs(+K))
      const [a,b]=distances.split(', ').map(Number)
      assert.ok(Math.abs((+K<0?b-a:a+b)-2*d*Math.cos(rad*angle))<=0.001001)
    } else assert.deepEqual([distances,product],['–','–'])
  }
  const river=draw('river')
  for (const gate of ['full','segment','open']) {
    const length=x=>Math.sqrt(x*x+9)+Math.sqrt((12-x)**2+36)
    const min=gate==='full'?15:Math.sqrt(58)+Math.sqrt(61)
    for (let x=0;x<=12;x+=0.25) {
      const [l,ok,bound,best]=river({x,gate})
      const feasible=gate==='full'||(x<=11 && x>=7 && (x!==7||gate==='segment'))
      assert.equal(ok,yn(feasible))
      close(l,length(x),4)
      close(bound,min,4)
      if (feasible) assert.ok(length(x)>=min-1e-10)
      if (gate==='open') assert.equal(best,lang==='en'?'None':'无')
      else close(length(+best),min,8)
    }
  }
  const towns=draw('three-towns')
  for (let h=0.5;h<=8;h+=0.5) for (let x=-1;x<=9;x+=0.5) {
    // Sort the three squared lengths. For acute triangles use R=abc/(4 area).
    const [a,b,c]=[64,x*x+h*h,(8-x)**2+h*h].sort((a,b)=>a-b)
    const best=a+b<=c?Math.sqrt(c)/2:Math.sqrt(a*b*c)/(16*h)
    for (const mode of ['mid','best']) {
      const [centre,radius,optimal,covered]=towns({mode,x,h})
      const [u,v]=centre.slice(1,-1).split(', ').map(Number)
      close(optimal,best)
      close(radius,mode==='mid'?4:best)
      const onDisk=Math.hypot(x-4,h)<=4
      assert.equal(covered,yn(mode==='best'||onDisk))
      if (mode==='best') {
        const actual=Math.max(Math.hypot(u,v),Math.hypot(8-u,v),Math.hypot(x-u,h-v))
        assert.ok(Math.abs(actual-best)<0.001)
      } else assert.deepEqual([u,v],[4,0])
    }
  }
}
