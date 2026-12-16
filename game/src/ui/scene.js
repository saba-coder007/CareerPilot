import { cfg, el } from './elements.js'
import { climber } from './pixels.js'
import { ease, totals } from '../engine/scoring.js'
const art=cfg.scene, max=totals([]).max*cfg.meters
const {stone,grass,trees}=art
const mix=(a,b,p)=>a+(b-a)*p
function blend(a,b,p) {
  const rgb=[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),p)))
  return 'rgb('+rgb.join(',')+')'
}
function noise(seed) {
  let n=seed
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
function rect(c,color,x,y,w,h) {
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))
}
function poly(c,color,...points) {
  c.fillStyle=color
  c.beginPath()
  for(let i=0;i<points.length;i+=2) c.lineTo(Math.round(points[i]),Math.round(points[i+1]))
  c.closePath()
  c.fill()
}
function pine(c,x,y,h,color) {
  rect(c,color,x-1,y-h,2,h)
  for(let i=0;i<6;i++){
    const yy=y-h+h*i*.12,w=h*(.055+i*.025)
    poly(c,color,x,yy,x-w,yy+h*.3,x,yy+h*.26,x+w,yy+h*.3)
  }
}
function tower(c,x,y,s) {
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.scale(s,s)
  const random=noise(8)
  poly(c,stone[2],-9,0,-6,-45,5,-45,8,0)
  poly(c,stone[3],-9,0,-6,-45,1,-45,1,0)
  for(let i=0;i<52;i++) rect(c,i%2?stone[1]:stone[4],random()*10-6,-random()*39-1,2,1)
  for(const level of [-36,-25,-14]) rect(c,stone[0],-3,level,2,4)
  for(const i of [-8,-4,0,4]) rect(c,stone[1],i,-47,3,6)
  rect(c,stone[3],-8,-48,16,4)
  rect(c,stone[0],-9,-49,18,2)
  poly(c,stone[1],-10,-49,-4,-53,3,-53,10,-49)
  rect(c,stone[0],-3,-6,4,6)
  c.restore()
}

// Render the distance, glacial ridge and foothills once per viewport size.
function layer(w,h,i,summit) {
  const buffer=document.createElement('canvas')
  buffer.width=w
  buffer.height=h
  const c=buffer.getContext('2d'), rnd=noise(17+i)
  const colors=[art.far,art.mid,art.near][i]
  function peak(x,y,r) {
    const foot=y+r*.9
    const left=[],right=[]
    for(let j=0;j<=32;j++) {
      const u=j/32
      for(const [line,sign] of [[left,-1],[right,1]]) {
        const xx=x+sign*r*u,yy=mix(y,foot,u)+(rnd()-.5)*r*Math.min(.07,u)
        if(sign<0) line.unshift(xx,yy)
        else line.push(xx,yy)
      }
    }
    poly(c,colors[1],x-r-h,h*2,...left,...right,x+r+h,h*2)
    poly(c,colors[0],x,y,...right,x+r+h,h*2,x-r*.28,h*2,x+.08*r,y+.50*r,x-.05*r,y+.29*r,x+.04*r,y+.17*r)
    for(let j=1;j<14;j++){
      const side=j%2?1:-1,u=.13+rnd()*.65
      const xx=x+side*r*u,yy=y+r*(u*.9+.05)
      poly(c,side>0?colors[1]:colors[0],xx,yy,xx-side*.12*r,yy+.25*r,xx-side*.09*r,yy+.10*r)
    }
    if(i===2) return
    const snow=[x-r*.54,y+r*.53,x-r*.34,y+r*.25,x-r*.29,y+r*.25,x-r*.14,y+r*.10,x-r*.08,y+r*.10,x,y,
      x+r*.07,y+r*.08,x+r*.11,y+r*.08,x+r*.36,y+r*.31,x+r*.52,y+r*.53,
      x+r*.22,y+r*.33,x+r*.29,y+r*.46,x+r*.06,y+r*.23,x+r*.08,y+r*.35,x-r*.06,y+r*.2,
      x-r*.28,y+r*.48,x-r*.22,y+r*.28]
    poly(c,colors[2],...snow)
    poly(c,art.far[1],x,y,x+r*.06,y+r*.1,x+r*.27,y+r*.32,x+r*.09,y+r*.21,x+r*.1,y+r*.29,x-r*.02,y+r*.15)
    poly(c,colors[2],x-r*.28,y+r*.34,x-r*.4,y+r*.53,x-r*.62,y+r*.69)
  }
  for(let j=-1;j<11;j++) {
    const x=w*j/9
    peak(x,h*([.34,.48,.57][i]+rnd()*.13),Math.max(w,h)*(.16+rnd()*.09))
  }
  if(i===1) peak(summit?.x??w*.64,summit?.y??h*(w<h?.32:.22),Math.min(Math.max(w*.39,h*.36),h*.84))
  if(i===2) {
    for(let x=0;x<w;x+=5) {
      const y=h*(.76+.065*Math.sin(x/w*9-3)) +rnd()*6
      const color=trees[1]
      rect(c,color,x,y,6,h)
      pine(c,x,y+3,6+rnd()*h*.13,color)
    }
  }
  return buffer
}
function cloud(c,x,y,size) {
  for(const [dx,dy,w,h] of [[0,0,46,2],[6,-2,27,3],[12,-5,14,4],[17,-7,6,3],[39,-1,11,2],[54,2,9,1]]) {
    rect(c,art.cloud,x+dx*size,y+dy*size,w*size,h*size)
  }
}

// Scorecards need a still landscape, independent of the animated game canvas.
export function scoreMountains() {
  const canvas=el('canvas','score-mountains')
  canvas.setAttribute('aria-hidden','true')
  return canvas
}

export function paintScoreMountains(canvas) {
  const w=Math.round(canvas.clientWidth/2), h=Math.round(canvas.clientHeight/2)
  if(!w || !h) return
  canvas.width=w
  canvas.height=h
  const c=canvas.getContext('2d')
  const sky=c.createLinearGradient(0,0,0,h*.8)
  sky.addColorStop(0,art.skies[0][0])
  sky.addColorStop(1,art.skies[0][1])
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  const compact=canvas.parentElement.classList.contains('recent')
  const summit={x:Math.round(w*.78),y:Math.round(h*(compact?.44:.31))}
  c.fillStyle=art.sun
  c.beginPath()
  c.arc(w*.59,h*(compact?.39:.26),Math.min(w*.045,h*.09),0,Math.PI*2)
  c.fill()
  cloud(c,w*.41,h*.36,.8)
  cloud(c,w*.85,h*.2,.6)
  for(let i=0;i<3;i++) c.drawImage(layer(w,h,i,summit),0,0)
  const {x,y}=summit
  const pole=Math.round(Math.min(h*(compact?.12:.18),w*.1))
  rect(c,stone[0],x,y-pole,1,pole)
  for(let j=1;j<pole*.78;j++) rect(c,art.player.r,x+j,y-pole+Math.sin(j*.42),1,pole*.4-j*.35)
}

export function scene(reduced,mode='home') {
  const canvas=el('canvas','land')
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  let w,h,layers=[],frame,altitude=0,action='',fraction=0,last=-1000
  const playing=mode==='playing'
  function paint(now) {
    const still=reduced(), seconds=still?0:now/1000
    const a=Math.min(1,altitude/max), u=a*4,k=Math.min(3,Math.floor(u))
    const camera=still?0:action==='preview'?ease(fraction):playing?1:0
    const sky=c.createLinearGradient(0,0,0,h*.77)
    for(const j of [0,1]) sky.addColorStop(j,blend(art.skies[k][j],art.skies[k+1][j],u-k))
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    const narrow=w<h*1.22
    const sx=w*(narrow?.24:mode==='home'?.535:.48),sy=h*(.34-a*.18),r=Math.min(h*.09,w*.058)
    for(let j=3;j>=1;j--) {
      c.globalAlpha=j===1?1:.13
      c.fillStyle=art.sun
      c.beginPath()
      c.arc(sx,sy,r*(1+(j-1)*.44),0,Math.PI*2)
      c.fill()
    }
    c.globalAlpha=.82
    for(let j=0;j<9;j++) cloud(c,(w*(j*.317)+seconds*(1+j%3))%(w+110)-85,h*(.10+(j*17%33)/100),.5+j%3*.37)
    c.globalAlpha=1
    c.save()
    const rumble=action==='ridge' && !still ? Math.sin(fraction*78)*Math.max(0,1-fraction*4)*3:0
    c.translate(0,rumble)
    layers.forEach((img,i)=>{
      const shift=(camera*.007+a*.022)*(i+1)
      c.drawImage(img,Math.round(-w*shift),Math.round(h*shift*(i+1)),Math.ceil(w*(1+shift)),h)
    })
    const x=w*(playing?(narrow?.35:.42)+a*.30:.72)
    const y=h*(playing?.71:.84)-a*h*.15
    const snow=a>.58, ridge=a>.37
    const ground=snow?art.mid[2]:ridge?stone[2]:grass[2]
    const rnd=noise(300)
    function groundY(xx) {
      return Math.round(y-(xx-x)*.112+Math.sin((xx-x)*.07)*1.6)
    }
    for(let j=0;j<w;j+=2) {
      const gy=groundY(j)
      rect(c,stone[0],j,gy,2,h)
      rect(c,ridge?stone[1]:trees[0],j,gy,2,8+rnd()*10)
      rect(c,ridge?stone[2]:grass[0],j,gy,2,4+rnd()*4)
      rect(c,ground,j,gy,2,2+rnd()*2)
      if(!ridge && rnd()>.65) rect(c,rnd()>.6?grass[3]:grass[1],j,gy-2,1,3)
      if(rnd()>.7) rect(c,stone[1],j,gy+14+rnd()*h*.22,3+rnd()*7,2)
    }
    const towerX=w*(playing?.2:.88)
    if(a<.32) tower(c,towerX,groundY(towerX)+1,Math.min(w/230,h/132)*(1-a*2))
    if(!snow) for(const f of [.01,.07,.11,.96,.99,.34,.38,.81]) {
      const xx=w*f
      if(Math.abs(xx-x)>w*.09) pine(c,xx,groundY(xx)+3,(.10+rnd()*.22)*h*(1-a),trees[Math.floor(rnd()*3)])
    }
    const scale=Math.max(1,Math.round(Math.min(w/140,h/(playing?141:112))))
    const px=x
    const active=cfg.tiers.some(t=>t.id===action)
    const bounce=still?0:action==='slip'?Math.sin(fraction*Math.PI)*5:
      active?-Math.abs(Math.sin(fraction*20))*3:Math.sin(seconds*2)*.65
    if(action==='peak') {
      const glow=c.createRadialGradient(px,y-10*scale,1,px,y-10*scale,scale*27)
      glow.addColorStop(0,art.glow)
      glow.addColorStop(1,art.glow+'00')
      c.fillStyle=glow
      c.fillRect(px-scale*30,y-40*scale,scale*60,scale*60)
    }
    if(active && !still) {
      for(let j=0;j<42;j++) {
        const p=(fraction*2+rnd())%1
        const wind=action==='summit'
        const dx=(rnd()-.5)*(wind?w*.6:scale*50)*p
        const dy=wind?p*scale*44-scale*40:-Math.sin(p*Math.PI)*scale*(2+rnd()*15)
        c.globalAlpha=1-p
        rect(c,({valley:stone[3],foothill:grass[2],ridge:art.glow,summit:art.cloud,peak:art.sun})[action],px+dx,y+dy,2,2)
      }
      c.globalAlpha=1
    }
    climber(c,px,y+bounce,scale,active && !still?Math.sin(fraction*25):0)
    const flagX=playing?w*.82:w*.56
    const flagY=groundY(flagX)
    rect(c,stone[0],flagX,flagY-23*scale,scale,23*scale)
    for(let j=1;j<13;j++) rect(c,art.player.r,flagX+j*scale,flagY-23*scale+Math.sin(j*.5-seconds*4),scale,(8-j*.42)*scale)
    c.restore()
  }
  function resize() {
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight)
    w=canvas.width=Math.min(820,Math.max(210,Math.round(canvas.clientWidth/2)))
    h=canvas.height=Math.min(620,Math.round(w/ratio))
    layers=[0,1,2].map(i=>layer(w,h,i))
    paint(performance.now())
  }
  function loop(now) {
    if(now-last>=1000/cfg.motion.fps) {paint(now);last=now}
    if(!reduced()) frame=requestAnimationFrame(loop)
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  return {canvas, update(m,actionName='',progress=0){
    altitude=m; action=actionName; fraction=progress
    if(layers.length && reduced()) paint(0)
  }, start(){resize();frame=requestAnimationFrame(loop)},
  stop(){observer.disconnect(); cancelAnimationFrame(frame)}}
}
