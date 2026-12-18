let paused=matchMedia('(prefers-reduced-motion:reduce)').matches
const $=s=>document.querySelector(s),c=$('#fx'),g=c.getContext('2d'),panel=$('aside'),pause=$('#pause'),stats=$('#stats'),eye=$('#eye')
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
$('#settings').innerHTML=icon('M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0')
$('#full').innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5')
if(!document.fullscreenEnabled)$('#full').hidden=true,$('#full').style.display='none'
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
eye.insertAdjacentHTML('afterbegin',icon('M2 12Q12 -4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'))
eye.onclick=()=>{panel.hidden=true;eye.ariaLabel=document.body.classList.toggle('clean')?'显示界面':'隐藏界面'}
$('#settings').onclick=()=>panel.hidden=!panel.hidden
$('#view').onpointerdown=()=>panel.hidden=true
document.querySelectorAll('main button').forEach((b,i)=>{b.insertAdjacentHTML('afterbegin',icon(['M4 19V9h3v10zM11 19V4h3v15zM18 19v-7h3v7z','M12 4v16M4 12h16','M15 5l4 4M4 20l5-1L21 7l-4-4L5 15zM14 20h7'][i]));b.onclick=()=>{history.pushState({page:i},'',location.pathname);route()}})
const main=$('main'),home=Array.from(main.childNodes)
function route(){
 const i=history.state?.page??-1
 fly([2,1,3][i]||0)
 panel.hidden=true
 document.body.classList.remove('clean')
 eye.ariaLabel='隐藏界面'
 if(i<0){delete document.body.dataset.page;main.replaceChildren(...home);return}
 document.body.dataset.page=i+1
 main.innerHTML='<label>'+['冰拱 · 星环湖面','冰拱 · 东侧冰川','冰拱 · 西侧极光'][i]+'</label><h1>'+['数据汇总盘','填入不良','修改不良'][i]+'</h1><p>场景预览 · 未连接业务数据</p><nav><button>←　返回首页</button></nav>'
 $('main button').onclick=()=>{history.back()}
}
const land=$('#land'),ctx=land.getContext('2d',{alpha:false}),sky=new Image(),map=document.createElement('canvas'),light=$('#light'),snow=$('#snow'),modes=[...document.querySelectorAll('#modes button')]
const {sin,cos,PI,abs,min,max,round}=Math,T=2*PI,clamp=(x,l,h)=>min(h,max(l,x)),wrap=a=>Math.atan2(sin(a),cos(a))
let seed=186,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
let yaw=0,px=0,pz=0,py=2.4,pitch=0,flight=null,mode=0,cap=30,w,h,f,H,dirty=true,ready=false,t=0,last=0,next=0,start=0,count=0,slow=0,request=0
const north=new Image(),sectors=new Image(),rock=new Image(),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
let dock=0,power=0,progress=0,side=0
const cracks=[],objects=[]
const camera=$('#camera'),unit=26
let animations=[],span=0,skyWidth=0
const soft=(()=>{try{const gl=document.createElement('canvas').getContext('webgl',{failIfMajorPerformanceCaveat:true});if(!gl)return true;gl.getExtension('WEBGL_lose_context')?.loseContext();return false}catch{return true}})()
function paint(){
 const p=pose(progress,side)
 const w=land.width,h=land.height,F=f*w/innerWidth,Y=H*h/innerHeight
 const scale=max(w/1630,h/810),sx=3072+6144/T*p.heading-w/(2*scale)
 const sh=w<h?720:Y/scale
 ctx.drawImage(map,sx,720-sh,w/scale,sh,0,0,w,Y+1)
 ctx.drawImage(map,sx,720,w/scale,303,0,Y,w,h-Y)
 const pan=w/2-F*Math.tan(p.heading)
 for(const m of objects){
 const d=m.z-p.z
 if(d<.4)continue
 const k=F/d,X=pan+(m.x-m.width/2-p.x)*k,V=Y+(p.y-m.height-m.base)*k
 if(X>w||X+m.width*k<0)continue
 ctx.drawImage(m.b,X,V,m.width*k,2*m.height*k)
 }
 const dark=ctx.createLinearGradient(0,Y,0,h)
 dark.addColorStop(0,'#00204200');dark.addColorStop(1,'#02132e71')
 ctx.fillStyle=dark;ctx.fillRect(0,Y,w,h-Y)
 ctx.beginPath()
 for(let line of cracks){
 let d=line[4][1]-p.z
 if(d<1||d>36||abs(line[4][0]-p.x)>d+5)continue
 let active=false
 for(let [x,z] of line){
 if(z-p.z<1){active=false;continue}
 let k=F/(z-p.z)
 ctx[active?'lineTo':'moveTo'](pan+(x-p.x)*k,Y+p.y*k);active=true
 }}
 ctx.lineWidth=max(.5,w/1600);ctx.strokeStyle='#c5f1ff36';ctx.stroke()
 dirty=false
}
function pose(s,a){
 // Dolly towards the near bank, thread the opening, then ease onto the lake.
 const reach=smooth(s/.54),exit=smooth((s-.61)/.39)
 const x=-min(4.8,innerWidth/innerHeight*3)*(1-reach)+1.18*sin(T*s)*sin(PI*s)+a*exit*6
 const z=-8+64*s+11*sin(PI*s)+3*sin(T*s)
 const y=2.18-.38*sin(PI*s)+.12*sin(T*s)
 const heading=-.058*sin(T*s)*sin(PI*s)+a*(a<0?1.34:.68)*exit
 const roll=.011*sin(T*s)*sin(PI*s)-.019*a*sin(PI*exit)
 const lens='perspective('+f+'px) translateZ('+f+'px) rotateZ('+roll+'rad) rotateY('+heading+'rad) translate3d('+(-unit*x)+'px,'+(unit*y)+'px,'+(unit*z)+'px)'
 const sky='translate3d('+(-span*heading)+'px,0,0)'
 return {lens,sky,heading,x,y,z}
}
function setPose(){
 if(soft){dirty=true;return}
 const p=pose(progress,side)
 camera.style.transform=p.lens;land.style.transform=p.sky;yaw=p.heading
}
function sample(q,u){
 let m=u*u*u*(10+u*(-15+6*u))
 // Ramp velocity at both ends, keep a longer steady middle.
 let v=smooth(u)*.72+.28*(1-cos(PI*u))/2
 return [q.p+(q.goal-q.p)*v,q.a+(q.b-q.a)*m]
}
function runPath(q){
 if(soft){q.start=performance.now();return}
 const frames=[],sky=[]
 for(let k=0;k<=96;k++){
 const p=pose(...sample(q,k/96))
 frames.push({transform:p.lens});sky.push({transform:p.sky})
 }
 const timing={duration:q.duration,fill:'both',easing:'linear'}
 animations=[camera.animate(frames,timing),land.animate(sky,timing)]
}
function updateFlight(){
 let q=flight,u=q.duration?clamp((soft?performance.now()-q.start:animations[0]?.currentTime||0)/q.duration,0,1):1
 ;[progress,side]=sample(q,u)
 if(soft)dirty=true
 power=sin(PI*progress)
 yaw=pose(progress,side).heading
 if(u===1){
 dock=q.i;flight=null;if(!dock)side=0
 setPose();animations.forEach(a=>a.cancel());animations=[]
 }
}
function fly(i){
 if(!ready)return
 $('#bearing').textContent=['冰原入口','东侧冰川','星环湖面','西侧极光'][i]
 if(!flight&&dock===i)return
 if(flight)updateFlight()
 animations.forEach(a=>a.cancel());animations=[]
 const goal=i?1:0,b=i?[0,1,0,-1][i]:side
 flight={p:progress,a:side,b,goal,i,duration:paused?0:max(180,(i?2340:1520)*abs(goal-progress),i?abs(side-b)*740:0)}
 if(flight.duration)runPath(flight)
 else updateFlight()
 next=0;wake()
}
function surface(W,V){
 const b=document.createElement('canvas');b.width=W;b.height=V;return b
}
function piece(outline,x,y,W,V){
 const b=surface(W,V),p=b.getContext('2d')
 p.translate(-x,-y);p.clip(new Path2D(outline));p.drawImage(rock,0,0)
 p.globalCompositeOperation='source-atop';p.fillStyle='#00529929';p.fillRect(x,y,W,V)
 return b
}
function buildWorld(){
 // Texture coordinates in the supplied still. Leave the opening transparent.
 const gate=piece('M462 460L500 390 572 383 632 349 666 313 704 311 713 293 745 280 764 289 800 313 828 296 863 280 901 294 912 244 946 227 968 237 990 219 1018 226 1043 184 1079 211 1126 300 1138 475 1027 479 958 460 942 441 904 438 886 473 894 415 879 409 858 406 844 403 831 408 819 400 808 405 780 403 746 416 750 483 676 493 570 479Z',462,181,680,313)
 const cliff=piece('M974 480L988 274 1008 249 1030 227 1044 185 1068 204 1093 234 1108 155 1125 133 1147 119 1173 132 1201 175 1210 128 1241 113 1250 181 1269 212 1280 260 1326 192 1397 170 1397 502 1345 525 1250 500 1217 503 1142 492 1092 486Z',974,110,424,416)
 const ridge=piece('M141 301L204 362 253 390 337 383 375 363 403 415 430 408 488 445 565 412 610 444 669 485 604 518 542 525 422 561 319 536 250 555 182 546 141 510Z',141,300,529,262)
 function add(tex,x,z,width,height,flip=false,base=0){objects.push({tex,x,z,width,height,flip,base})}
 for(let k of [-1,1]){
 add(cliff,k*26,34,30,22,k<0)
 add(k<0?ridge:cliff,k*22,24,23,k<0?9:17,k<0)
 add(ridge,k*15,15,17,4,k>0)
 add(cliff,k*16,45,19,14,k<0)
 add(ridge,k*17,45,20,4,k>0)
 add(cliff,k*38,46,28,k>0?16:10,k<0)
 add(ridge,k*24,46,26,6,k>0)
 }
 add(gate,0,32,47.6,21.91,false,-.98)
 add(gate,1.8,41,51,22,true,-.94)
 objects.sort((a,b)=>b.z-a.z)
 for(let i=0;i<260;i++){
 let x=rnd()*110-55,z=rnd()*115,a=rnd()*T,points=[]
 for(let j=0;j<9;j++){points.push([x,z]);a+=rnd()-.5;x+=cos(a)*.85;z+=sin(a)*.85}
 cracks.push(points)
 }
 // Continuous distant horizon. The lake, arch and banks use world coordinates.
 map.width=6144;map.height=1024
 const p=map.getContext('2d')
 for(let i=-1;i<=3;i++){
 let src=i===0?north:sectors,dh=i===0?north.height:sectors.height/3
 let sy=i===0?0:((i+3)%4)*dh
 let x=3072+1536*i-1060
 for(let j=0;j<2120;j+=2){
 p.globalAlpha=i===-1?1:smooth(j/584)
 p.drawImage(src,j*src.width/2120,sy+3,2*src.width/2120,dh-6,x+j,0,2,1024)
 }}
}
function geometry(){
 function face(b,x,y,z,W,V,rotation=''){
 b.style.width=W*unit+'px';b.style.height=V*unit+'px'
 b.style.transform='translate3d('+unit*x+'px,'+(-y*unit)+'px,'+(-z*unit)+'px) '+rotation
 camera.append(b)
 }
 for(const m of objects){
 const b=surface(m.tex.width,m.tex.height*2),p=b.getContext('2d')
 if(m.flip){p.translate(b.width,0);p.scale(-1,1)}
 p.drawImage(m.tex,0,0)
 p.translate(0,b.height);p.scale(1,-1);p.globalAlpha=.39;p.drawImage(m.tex,0,0)
 p.resetTransform();p.globalCompositeOperation='destination-in'
 const fade=p.createLinearGradient(0,b.height/2,0,b.height*.87)
 fade.addColorStop(0,'white');fade.addColorStop(1,'transparent')
 p.globalAlpha=1;p.fillStyle=fade;p.fillRect(0,0,b.width,b.height)
 m.b=b;if(soft)continue;b.style.backfaceVisibility='hidden';face(b,m.x-m.width/2,m.height+m.base,m.z,m.width,m.height*2)
 }
 // Recessed ice facets around the tunnel. Each edge joins its neighbour in world space.
 if(soft){
 const gate=objects.find(o=>o.z===32)
 for(let i=1;i<=4;i++)objects.push({...gate,z:32+1.78*i,width:gate.width+.4*i,height:gate.height+.16*i})
 objects.sort((a,b)=>b.z-a.z)
 return
 }
 const section=[[-5.1,0],[-5.1,3.6],[-4.56,4.55],[-3.2,5.12],[-1,5.4],[1.6,5.32],[3.9,4.98],[4.85,4.03],[5.18,2.4],[5.18,0]]
 for(let j=1;j<section.length;j++){
 const [x,y]=section[j-1],[X,Y]=section[j],L=Math.hypot(X-x,Y-y)
 const b=surface(540,round(56*L)),p=b.getContext('2d')
 p.drawImage(rock,984,208,231,213,0,0,b.width,b.height)
 let tint=p.createLinearGradient(0,0,b.width,0)
 tint.addColorStop(0,'#00142e80');tint.addColorStop(.5,'#01233d4d');tint.addColorStop(1,'#00c9df35')
 p.fillStyle=tint;p.fillRect(0,0,b.width,b.height)
 face(b,x,y,31.98,9.1,L+.15,'rotateZ('+Math.atan2(x-X,y-Y)+'rad) rotateY(90deg)')
 }
 const lake=surface(1536,2048),p=lake.getContext('2d')
 p.translate(768,0);p.scale(16,16)
 p.strokeStyle='#b1e5ff';p.lineWidth=.065
 for(let line of cracks){p.beginPath();for(let [x,z] of line)p.lineTo(x,z);p.globalAlpha=.09+rnd()*.2;p.stroke()}
 const shadow=p.createLinearGradient(0,20,0,53)
 shadow.addColorStop(0,'#02142400');shadow.addColorStop(.46,'#01183494');shadow.addColorStop(1,'#00193200')
 p.fillStyle=shadow;p.fillRect(-48,20,96,33)
 face(lake,-48,0,0,96,128,'rotateX(-90deg)')
}
function render(){
 if(soft){
 let scale=flight?min(1,Math.sqrt(760000/(w*h))):1
 if(land.width!==round(w*scale)||land.height!==round(h*scale)){land.width=round(w*scale);land.height=round(h*scale)}
 paint();return
 }
 const scale=max(innerWidth/1630,innerHeight/810)
 span=6144/T*scale
 const length=innerWidth+2.24*span
 const ratio=min(w/innerWidth,7600/length)
 land.width=round(length*ratio);land.height=h
 land.style.left=-1.46*span+'px';land.style.width=length+'px'
 const sx=3072-(innerWidth/2+1.46*span)/scale
 const horizon=H*h/innerHeight
 const sh=innerWidth<innerHeight?720:H/scale
 ctx.drawImage(map,sx,720-sh,length/scale,sh,0,0,land.width,horizon+1)
 ctx.drawImage(map,sx,720,length/scale,303,0,horizon,land.width,h-horizon)
 camera.style.left=innerWidth*.5+'px';camera.style.top=H+'px'
 setPose()
 dirty=false
}
const ribbon=document.createElement('canvas')
ribbon.width=3;ribbon.height=100
const rg=ribbon.getContext('2d'),glow=rg.createLinearGradient(0,0,0,100)
glow.addColorStop(0,'#00ffff00');glow.addColorStop(.8,'#16eca910');glow.addColorStop(1,'#0bf3fa00')
rg.fillStyle=glow;rg.fillRect(0,0,3,100)
const flakes=Array.from({length:145},()=>[rnd(),rnd(),rnd(),rnd()*T])
function effects(){
 let W=c.width,V=c.height
 g.clearRect(0,0,W,V)
 if(light.checked){
 const screen=a=>cos(a-yaw)>.25?W*(.5+f/innerWidth*Math.tan(a-yaw)*1.03):-2*W;let x=screen(dock===3?-1.57:-.18)
 g.globalCompositeOperation='lighter'
 for(let i=0;i<45;i++){
 let p=i/45,a=t*.4+p*6,X=x+(p-.5)*W*.72,Y=V*(.3+.08*sin(a)+.03*cos(p*11+t*.25)+pitch)
 if(X>-W/50&&X<W)g.drawImage(ribbon,X,Y-V*.28,W/58+1,V*.34)
 }
 let gx=screen(3.51),gy=H*V/innerHeight-.13*V
 let sun=g.createRadialGradient(gx,gy,0,gx,gy,V*.19)
 sun.addColorStop(0,'#ffc56e77');sun.addColorStop(1,'#ff891400');g.fillStyle=sun;g.globalAlpha=.57+.3*sin(t*.9);g.fillRect(0,0,W,V)
 g.globalCompositeOperation='source-over';g.globalAlpha=1
 }
 if(snow.checked){
 g.fillStyle='#fff'
 for(let k=0;k<min(flakes.length,W*V/2600+28);k++){
 let [l,m,z,r]=flakes[k],d=.25+z*z,X=((l+t*.018*d+.025*sin(t*.6+r)-yaw/2)%1+1)%1*W,Y=((m+t*.063*d+pitch+1)%1)*V
 g.globalAlpha=(.35+.21*sin(r+t*1.3))*(.6+z*.7)
 const drift=power*d*.033;g.beginPath();g.ellipse(X,Y,.48+d*.54,.75+d*1.35+drift*Math.hypot(X-W*.5,Y-V*.55)*.17,Math.atan2(Y-V*.55,X-W*.5)-PI*.5,0,T);g.fill()
 }}
 g.globalAlpha=1
}
function wake(){if(ready&&!request&&!document.hidden)request=requestAnimationFrame(tick)}
function tick(now){
 request=0
 if(now<next-2){wake();return}
 const rate=flight&&mode!==1?60:cap;next=max(next+1000/rate,now+500/rate)
 if(!paused)t+=min(.08,(now-last)/1000)
 last=now
 if(flight)updateFlight()
 if(dirty)render()
 effects()
 count++
 if(now-start>1400){
 let fps=round(count*1000/(now-start))
 if(!paused)stats.textContent=['自动','省电','流畅','4K'][mode]+' · '+fps+' FPS'
 $('#info').textContent='目标 '+cap+' FPS · '+(paused?'环境已暂停':fps+' FPS')
 slow=fps<cap*.72?slow+1:0
 if(mode===0&&slow>=2&&cap>20){cap=cap>30?30:20;resize();slow=0}
 count=0;start=now
 }
 if(flight||(!paused&&(light.checked||snow.checked)))wake()
}
function resize(){
 let hi=min(3840/max(innerWidth,innerHeight),2160/min(innerWidth,innerHeight))
 let motion=min(devicePixelRatio||1,Math.sqrt((cap===20?540000:1300000)/(innerWidth*innerHeight)))
 let ratio=mode===3?hi:mode===0?min(hi,devicePixelRatio||1):motion
 w=round(innerWidth*ratio);h=round(innerHeight*ratio);f=max(innerWidth*.73,innerHeight*.82);H=innerHeight*(innerWidth<innerHeight?.431:.634)
 $('#resolution').textContent=(flight?'转场 ':'场景 ')+w+' × '+h
 let s=min(1,Math.sqrt((cap===20?120000:mode===3?960000:410000)/(w*h)))
 c.width=round(w*s);c.height=round(h*s);dirty=true;wake()
}
function reset(){
 cap=[matchMedia('(pointer:coarse)').matches?30:60,20,60,30][mode]
 start=last=next=performance.now();count=slow=0
 pause.innerHTML=icon(paused?'M7 4l12 8-12 8z':'M8 5v14M16 5v14');pause.ariaLabel=paused?'播放':'暂停'
 stats.textContent=paused?'环境已暂停':!light.checked&&!snow.checked?'静态环境':['自动','省电','流畅','4K'][mode]+' · 冰原'
 $('#info').textContent='目标 '+cap+' FPS'
 resize()
}
pause.onclick=()=>{paused=!paused;if(paused&&flight){flight.duration=0;updateFlight()}reset()}
modes.forEach((b,i)=>b.onclick=()=>{mode=i;modes.forEach(o=>o.setAttribute('aria-pressed',o===b));reset()})
light.onchange=snow.onchange=reset
document.onvisibilitychange=()=>{cancelAnimationFrame(request);request=0;last=start=next=performance.now();count=0;wake()}
window.onresize=resize;window.onpopstate=route
Promise.all([[rock,'ice.jpg'],[north,'north.webp'],[sectors,'sectors.webp']].map(([image,url])=>new Promise((ok,no)=>{image.onload=ok;image.onerror=no;image.src=url}))).then(()=>{
 buildWorld();geometry();ready=true;modes[0].click();route()
}).catch(()=>{stats.textContent='场景加载失败，请刷新'})
