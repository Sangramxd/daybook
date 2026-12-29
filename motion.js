const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const observer=new IntersectionObserver(list=>{
 let order=0
 for(const item of list) if(item.isIntersecting){
  const el=item.target
  el.style.setProperty('--delay',Math.min(order++,4)*85+'ms')
  el.classList.add('enter')
  observer.unobserve(el)
 }
})
function reveal(){
 observer.disconnect()
 document.querySelectorAll('article').forEach(el=>{
  const bar=el.querySelector('progress')
  if(bar && bar.value>=bar.max) el.classList.add('done')
  el.classList.add("pending")
  observer.observe(el)
 })
 const days=[...new Set(rows.map(row=>Date.parse(row[0])/86400000))]
 const now=new Date()
 const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000
 let streak=0, last=days.find(day=>day<=today)
 if(today-last<=1)while(days.includes(last-streak))streak++
 document.querySelector('summary').textContent=streak+' day streak'
 document.querySelector('details span').textContent=days.length+' writing '+(days.length===1?'day':'days')+' in total. Post daily to keep your streak going.'
 scrollProgress()
}
function scrollProgress(){
 const depth=Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))
 document.querySelector('#reading').style.transform='scaleX('+depth+')'
}
addEventListener('scroll',scrollProgress,{passive:true})
addEventListener('resize',scrollProgress)
function landscape(){
 const canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl',{alpha:false})
 if(!gl){
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const style=getComputedStyle(canvas)
  ctx.fillStyle=ctx.strokeStyle=style.getPropertyValue('--line')
  ctx.beginPath();ctx.arc(641,272,140,0,Math.PI*2);ctx.fill()
  ctx.lineWidth=4
  for(let j=0;j<4;j++){
   ctx.beginPath();ctx.moveTo(0,430+j*44);ctx.bezierCurveTo(470,160+j*50,650,550,1050,300+j*60)
   ctx.stroke()
  }
  return
 }
 const program=gl.createProgram()
 function attach(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')
 attach(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform vec2 size;
 uniform float t,lift;
 uniform vec3 paper,stroke;
 void main(){
  vec2 uv=gl_FragCoord.xy/size;
  float x=uv.x,y=uv.y;

  float d=length((uv-vec2(.61,.53+lift+.016*sin(t)))*size);
  float radius=min(size.y*.31,size.x*.21);
  vec3 ink=mix(stroke,paper,smoothstep(radius-1.,radius+1.,d));
  for(int i=0;i<4;i++){
   float j=float(i);
   float ridge=.48-j*.109+.092*sin(x*6.+j*2.2+.18*sin(t+j))+.033*cos(x*12.+j+t*.25)-.46*exp(-6.*x)-lift*j*.14;
   float v=(ridge-y)*size.y;
   ink=mix(ink,paper,smoothstep(-1.,1.,v));
   ink=mix(ink,stroke,1.-smoothstep(.6,1.6,abs(v)));
  }
  gl_FragColor=vec4(ink,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const pos=gl.getAttribLocation(program,'p')
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
 const uniform=name=>gl.getUniformLocation(program,name)
 const style=getComputedStyle(canvas)
 for(const [key,token] of [['paper','--paper'],['stroke','--line']]){
  const rgb=style.getPropertyValue(token).trim().slice(1).match(/../g)
  gl.uniform3fv(uniform(key),rgb.map(v=>parseInt(v,16)/255))
 }
 const size=uniform('size'),time=uniform('t'),lift=uniform('lift')
 let frame,last=-100
 function draw(ms){
  cancelAnimationFrame(frame)
  if(document.hidden||canvas.getBoundingClientRect().bottom<0)return
  if(!reduced.matches)frame=requestAnimationFrame(draw)
  if(ms-last<33 && !reduced.matches)return
  last=ms
  gl.uniform1f(time,reduced.matches?0:ms*.00034)
  gl.uniform1f(lift,reduced.matches?0:Math.min(.23,scrollY*.0007))
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 function refresh(){last=-100;draw(performance.now())}
 new ResizeObserver(()=>{
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=canvas.clientWidth*scale;canvas.height=canvas.clientHeight*scale
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.uniform2f(size,canvas.width,canvas.height)
  canvas.classList.add('ready');refresh()
 }).observe(canvas)
 reduced.onchange=refresh
 document.addEventListener('visibilitychange',refresh)
 addEventListener('scroll',()=>{if(!reduced.matches)refresh()},{passive:true})
}
try{landscape()}catch(error){console.warn(error)}
