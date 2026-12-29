// The landing hall: a split-flap board in a dark room.
//
// Every cell is three quads: a fixed top half (the next character), a fixed
// bottom half (the current one) and a flap that falls between them. The GPU
// draws them all in one instanced call, so 132 cells cost about as much as one.
// Scrolling flies the camera in while the flaps turn to blank paper, which is
// the same colour as the page below. That match hides the join.
{
const hall=document.getElementById('hall')
const canvas=hall.querySelector('canvas')
const still=matchMedia('(prefers-reduced-motion: reduce)')
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
if(!gl)hall.remove()
else start()

function start(){
 const GLYPHS=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?&%+-/:;,.'\"()#=°"
 const CHIP=64            // codes from here up are solid colour flaps
 const [INK,RED,NAVY,SKY,FOAM,OCHRE,PAPER]=[0,1,2,3,4,5,6].map(i=>CHIP+i)
 const DRUM=[...Array(GLYPHS.length).keys(),INK,RED,NAVY,SKY,FOAM,OCHRE,PAPER]
 const place=new Map(DRUM.map((code,i)=>[code,i]))
 const PITCH=1.4          // a cell is 1 wide and this tall
 let cols,rowsN,cells=[],data,page=0

 // ---------- What the board says ----------
 const latest=rows[0]
 const fuji=()=>{
  // Mount Fuji in colour flaps, drawn to fit whatever grid we have.
  const out=[],peak=Math.round(cols*.62)
  for(let r=0;r<rowsN;r++)for(let c=0;c<cols;c++){
   const down=(r-.6)/(rowsN-1.6)                      // 0 at the summit, 1 at the foot
   const reach=down<0?-1:Math.pow(down,1.55)*cols*.44+.6 // concave, like the real slope
   const off=Math.abs(c-peak)
   const streak=r<rowsN-2&&(c+r*5)%9<(r%2?4:2)&&off>reach+1
   if(off<=reach)out.push(down<.2||(down<.45&&(c-peak)%2===0)?FOAM:RED)
   else out.push(streak?FOAM:r>=rowsN-2?SKY:NAVY)
  }
  return out
 }
 const wrap=text=>{
  const lines=['']
  for(let word of text.toUpperCase().replace(/[’‘]/g,"'").split(/\s+/)){
   while(word.length>cols){lines.push(word.slice(0,cols));word=word.slice(cols)}
   const line=lines.at(-1)
   if(!line)lines[lines.length-1]=word
   else if(line.length+1+word.length<=cols)lines[lines.length-1]+=' '+word
   else lines.push(word)
  }
  return lines.filter(Boolean)
 }
 function lay(lines){
  lines=lines.slice(0,rowsN)
  const out=Array(cols*rowsN).fill(0),top=Math.floor((rowsN-lines.length)/2)
  lines.forEach((line,i)=>{
   const codes=Array.isArray(line)?line:[...line].map(ch=>Math.max(0,GLYPHS.indexOf(ch)))
   const left=Math.floor((cols-codes.length)/2)
   codes.forEach((code,j)=>out[(top+i)*cols+left+j]=code)
  })
  return out
 }
 function messages(){
  const list=[()=>lay([[RED,OCHRE,FOAM,SKY,NAVY],'','DUMMKOPF',...wrap('A daily journal')])]
  if(latest){
   const day=new Date(latest[0]+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
   list.push(()=>lay([...wrap('Latest · '.replace('·','-')+day),'',...wrap(latest[5])]))
   if(latest[1]){
    list.push(()=>{
     const width=cols-2,full=Math.round(width*Math.min(1,latest[2]/latest[3]))
     return lay([...wrap(latest[1]),'',Array.from({length:width},(_,i)=>i<full?RED:INK),'',latest[2]+' OF '+latest[3]])
    })
   }
  }
  list.push(fuji)
  return list
 }
 const said=messages()

 // ---------- Flaps ----------
 function show(target,delay){
  const now=performance.now()
  cells.forEach((cell,i)=>{
   if(cell.goal===target[i]&&!cell.steps.length)return
   cell.goal=target[i]
   const end=place.get(target[i])
   // A real drum turns through every character in order. Join it near the end
   // so that far-apart letters do not take several seconds.
   const count=target[i]===PAPER?2:4+Math.floor(Math.random()*7)
   cell.steps=Array.from({length:count},(_,k)=>DRUM[(end-count+1+k+DRUM.length*2)%DRUM.length])
   cell.wait=now+delay(i%cols,Math.floor(i/cols))
  })
 }
 const sweep=(c,r)=>c*24+r*42+Math.random()*90
 const burst=(c,r)=>Math.hypot(c-cols/2+.5,(r-rowsN/2+.5)*PITCH)*38
 function next(){
  page=(page+1)%said.length
  show(said[page](),sweep)
  turned=performance.now()
 }
 function tick(now){
  let clacks=0
  cells.forEach((cell,i)=>{
   if(!cell.moving&&cell.steps.length&&now>=cell.wait){
    cell.to=cell.steps.shift()
    cell.moving=true
    cell.began=now
    cell.time=cell.steps.length?62:130
   }
   let angle=0
   if(cell.moving){
    const t=Math.min(1,(now-cell.began)/cell.time)
    angle=Math.PI*t*t          // gravity: slow to let go, fast to land
    if(t===1){cell.code=cell.to;cell.moving=false;angle=0;clacks++}
   }
   const to=cell.moving?cell.to:cell.code
   for(let k=0;k<3;k++)data.set([i%cols,Math.floor(i/cols),k,cell.code,to,angle],(k*cells.length+i)*6)
  })
  if(clacks)clack(clacks)
 }

 // ---------- Optional sound: a short burst of filtered noise per landing ----------
 const soundButton=hall.querySelector('.sound')
 let audio,noiseBuffer,sound=false
 soundButton.onclick=()=>{
  sound=!sound
  soundButton.textContent='Sound '+(sound?'on':'off')
  soundButton.setAttribute('aria-pressed',sound)
  if(!sound)return
  if(!audio){
   audio=new AudioContext()
   noiseBuffer=audio.createBuffer(1,audio.sampleRate*.03,audio.sampleRate)
   const wave=noiseBuffer.getChannelData(0)
   for(let i=0;i<wave.length;i++)wave[i]=(Math.random()*2-1)*Math.exp(-i/wave.length*7)
  }
  audio.resume()
  next()
 }
 function clack(count){
  if(!sound)return
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
  source.buffer=noiseBuffer
  source.playbackRate.value=.8+Math.random()*.5
  filter.type='bandpass';filter.frequency.value=1700+Math.random()*900;filter.Q.value=.8
  gain.gain.value=Math.min(.22,.05+count*.012)
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
 }

 // ---------- Shaders ----------
 const common=`#version 300 es
 precision highp float;
 const vec3 paper=vec3(.878,.847,.773);
 `
 const flapVertex=common+`
 layout(location=0) in vec3 cell;    // column, row, part (0 top, 1 bottom, 2 flap)
 layout(location=1) in vec3 state;   // current code, next code, angle
 uniform mat4 view;
 uniform vec2 grid;
 uniform float mirror;               // floor height when drawing the reflection
 uniform bool reflecting;
 uniform vec3 focus;                 // pointer on the board, strength
 out vec2 at;                        // position on the cell, -.5 to .5
 out vec2 where;                     // position on the board
 flat out float code;
 flat out float blur;
 flat out vec2 part;                 // part, angle
 void main(){
  vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
  float a=state.z;
  bool past=a>1.5708;
  float y=q.y*.5;                    // distance from the hinge
  at=vec2(q.x-.5,cell.z==1.||(cell.z==2.&&past)?-y:y);
  code=cell.z==0.?state.y:cell.z==1.?state.x:(past?state.y:state.x);
  part=vec2(cell.z,a);
  vec2 centre=vec2(cell.x-grid.x*.5+.5,(grid.y*.5-cell.y-.5)*${PITCH});
  vec3 p=vec3(centre+at*vec2(1.,${PITCH}),0.);
  if(cell.z==2.){
   p.y=centre.y+y*${PITCH}*cos(a);
   p.z=y*${PITCH}*sin(a);
   if(a==0.)p=vec3(0);               // nothing falling: collapse the quad
  }
  where=p.xy;
  blur=smoothstep(2.2,9.,distance(centre,focus.xy))*3.1*focus.z;
  if(reflecting){p.y=2.*mirror-p.y;blur=3.6;}
  gl_Position=view*vec4(p,1.);
 }`
 const flapFragment=common+`
 in vec2 at;
 in vec2 where;
 flat in float code;
 flat in float blur;
 flat in vec2 part;
 uniform sampler2D atlas;
 uniform vec3 focus;
 uniform vec2 grid;
 uniform float mirror;
 uniform bool reflecting;
 uniform float open;                 // how far the room has become paper
 out vec4 colour;
 vec3 chip(float c){
  if(c<64.5)return vec3(.17,.16,.14);
  if(c<65.5)return vec3(.72,.22,.106);
  if(c<66.5)return vec3(.15,.27,.40);
  if(c<67.5)return vec3(.42,.60,.66);
  if(c<68.5)return vec3(.93,.91,.85);
  if(c<69.5)return vec3(.79,.57,.22);
  return paper;
 }
 float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
 void main(){
  vec2 p=at*vec2(1.,${PITCH});
  float soft=fwidth(p.x)*.8+blur*.012;
  float body=1.-smoothstep(-soft,soft,box(p,vec2(.455,.645),.06));
  vec3 base=vec3(.092,.087,.076);
  base*=1.+.55*smoothstep(-.7,.7,p.y);
  vec3 c;
  float glow=0.;
  if(code>=64.){
   float d=box(p,vec2(.385,.565),.035);
   c=mix(base,chip(code),1.-smoothstep(-soft,soft,d));
  }else{
   vec2 slot=vec2(mod(code,8.),floor(code/8.));
   vec2 uv=(slot+vec2(at.x+.5,.5-at.y))/8.;
   // Mip levels stand in for lens blur; five taps hide their blockiness.
   float s=blur*.0032,ink=0.;
   ink+=texture(atlas,uv,blur).r*2.;
   ink+=texture(atlas,uv+vec2(s,s),blur).r+texture(atlas,uv-vec2(s,s),blur).r;
   ink+=texture(atlas,uv+vec2(s,-s),blur).r+texture(atlas,uv+vec2(-s,s),blur).r;
   c=mix(base,vec3(.95,.915,.82),ink/6.);
  }
  // Hinge line, and the two small axle notches beside it.
  float hinge=1.-smoothstep(.007,.014+soft,abs(p.y));
  hinge=max(hinge,1.-smoothstep(-soft,soft,box(vec2(abs(p.x)-.455,p.y),vec2(.03,.075),.01)));
  c*=1.-.85*hinge*(1.-open);
  // The falling flap catches the lamp, then shades the half it lands on.
  if(part.x==2.)c*=part.y<1.5708?1.+.5*sin(part.y*2.)-.75*(part.y/1.5708)*(part.y/1.5708):.35+.65*(part.y-1.5708)/1.5708;
  if(part.x==1.&&part.y>0.)c*=1.-.5*sin(part.y)*smoothstep(-.7,0.,p.y);
  // Two lamps above, and a soft pool of light that follows the pointer.
  vec2 half_=grid*vec2(.5,${PITCH/2});
  float lamp=.62+.72*exp(-pow((where.x-half_.x*.42)/(half_.x*.55),2.))+.72*exp(-pow((where.x+half_.x*.42)/(half_.x*.55),2.));
  lamp*=mix(.62,1.08,smoothstep(-half_.y,half_.y,where.y));
  lamp+=.5*focus.z*exp(-dot(where-focus.xy,where-focus.xy)/9.);
  c*=code>=64.?min(lamp,1.12):lamp;       // keep colour flaps from burning out
  if(reflecting){
   float depth=(where.y+half_.y)/(half_.y*2.);
   colour=vec4(c,1.)*body*.42*pow(1.-clamp(depth,0.,1.),2.2)*(1.-open);
   return;
  }
  c=mix(c,paper,open);
  colour=vec4(c,1.)*body;
 }`
 const screenVertex=common+`
 out vec2 uv;
 void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`
 // The empty room: lamp beams, haze and a floor line, all from one quad.
 const roomFragment=common+`
 in vec2 uv;
 uniform vec2 size;
 uniform float open,time;
 uniform vec2 sway;
 uniform float ground;               // floor line in screen space
 out vec4 colour;
 float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){
  vec2 p=(uv-.5)*vec2(size.x/size.y,1.);
  float wide=min(size.x/size.y,1.8);
  float haze=noise(p*2.4+vec2(time*.04,-time*.02))*.6+noise(p*5.+vec2(-time*.05,time*.03))*.4;
  vec3 c=vec3(.052,.048,.041);
  for(float s=-1.;s<2.;s+=2.){
   vec2 q=p-vec2(s*wide*.21-sway.x*.02,.62);
   float spread=.05-q.y*.42;
   float beam=exp(-pow(q.x/spread,2.)*1.6)*smoothstep(-1.2,.1,q.y);
   c+=vec3(1.,.86,.62)*beam*(.09+.17*haze);
  }
  c+=vec3(.25,.20,.135)*exp(-dot(p*vec2(.9/wide,1.5),p*vec2(.9/wide,1.5))*3.)*(.35+.5*haze);
  float floor_=smoothstep(ground+.004,ground-.05,uv.y);
  c*=1.-.45*floor_;
  c+=vec3(.10,.083,.058)*floor_*exp(-pow((uv.x-.5)*2.6,2.))*exp((uv.y-ground)*5.);
  c*=1.-.5*dot(uv-.5,uv-.5)*2.;
  c+=(hash(gl_FragCoord.xy)-.5)*.008;     // dither, or the dark tones band
  colour=vec4(mix(c,paper,open),1.);
 }`
 // The case behind the flaps.
 const caseVertex=common+`
 uniform mat4 view;uniform vec2 grid;out vec2 p;
 void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)-.5;
  p=q*(grid*vec2(1.,${PITCH})+1.1);gl_Position=view*vec4(p,-.06,1.);}`
 const caseFragment=common+`
 in vec2 p;uniform vec2 grid;uniform float open;out vec4 colour;
 float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
 void main(){
  vec2 b=grid*vec2(.5,${PITCH/2})+.42;
  float d=box(p,b,.16),aa=fwidth(d);
  float rim=exp(-pow((d+.05)/.035,2.))*smoothstep(-b.y,b.y,p.y);
  vec3 c=vec3(.034,.032,.028)+vec3(.42,.36,.26)*rim;
  colour=vec4(mix(c,paper,open),1.)*(1.-smoothstep(-aa,aa,d));
 }`
 const dustVertex=common+`
 uniform float time,scale;uniform vec2 sway;out float glow;
 float h(float n){return fract(sin(n*127.1)*43758.5453);}
 void main(){
  float i=float(gl_VertexID),z=.4+h(i+3.)*.9;
  vec2 p=vec2(h(i),fract(h(i+9.)-time*.008*z));
  p.x+=sin(time*.2+i)*.012-sway.x*.02*z;
  gl_Position=vec4(p*2.-1.,0.,1.);
  gl_PointSize=(1.2+z*z*4.)*scale;
  glow=(.05+.16*h(i+5.))*(.6+.4*sin(time*.7+i*2.))*smoothstep(.1,.7,p.y);
 }`
 const dustFragment=common+`
 in float glow;uniform float open;out vec4 colour;
 void main(){float d=length(gl_PointCoord-.5)*2.;colour=vec4(vec3(1.,.9,.7)*glow*smoothstep(1.,.0,d)*(1.-open),0.);}`

 function build(vertex,fragment){
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  const seen={}
  return {program,at:name=>seen[name]??=gl.getUniformLocation(program,name)}
 }
 const flap=build(flapVertex,flapFragment),room=build(screenVertex,roomFragment)
 const casing=build(caseVertex,caseFragment),dust=build(dustVertex,dustFragment)
 const empty=gl.createVertexArray(),flaps=gl.createVertexArray(),buffer=gl.createBuffer()
 gl.bindVertexArray(flaps)
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(const i of [0,1]){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
  gl.vertexAttribDivisor(i,1)
 }
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)

 // Every character once, on one texture.
 function drawAtlas(){
  const w=128,h=Math.round(w*PITCH),sheet=document.createElement('canvas')
  sheet.width=w*8;sheet.height=h*8
  const pen=sheet.getContext('2d')
  pen.fillStyle='#000';pen.fillRect(0,0,sheet.width,sheet.height)
  pen.fillStyle='#fff';pen.textAlign='center';pen.textBaseline='alphabetic'
  pen.font='400 146px Press,Impact,sans-serif'
  const cap=pen.measureText('H').actualBoundingBoxAscent
  ;[...GLYPHS].forEach((ch,i)=>{
   const squeeze=Math.min(1,w*.8/pen.measureText(ch).width)
   pen.setTransform(squeeze,0,0,1,(i%8+.5)*w,Math.floor(i/8)*h+(h+cap)/2)
   pen.fillText(ch,0,0)
  })
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,sheet)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }

 // ---------- Camera ----------
 const FOV=Math.tan(17*Math.PI/180)
 let width=1,height=1,scale=1,far=30
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight
  if(!width||!height)return
  scale=Math.min(devicePixelRatio||1,1.75)
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
  const c=width/height<.8?11:22,r=c===11?8:6
  if(c!==cols){
   cols=c;rowsN=r
   cells=Array.from({length:c*r},()=>({code:0,goal:0,to:0,steps:[],moving:false}))
   data=new Float32Array(cells.length*18)
   if(still.matches||opened)settle(opened?paperBoard():said[page]())
   else show(said[page](),sweep)
  }
  far=Math.max((cols+1.1)*1.25/(2*FOV*width/height),rowsN*PITCH*1.8/(2*FOV))
  if(still.matches)request()
 }
 const settle=codes=>cells.forEach((cell,i)=>Object.assign(cell,{code:codes[i],goal:codes[i],steps:[],moving:false}))
 const paperBoard=()=>Array(cells.length).fill(PAPER)
 const eye={x:0,y:0,z:30}
 function camera(aimY){
  // Look from the eye to a point on the board, then apply perspective.
  const z=[eye.x,eye.y-aimY,eye.z],len=Math.hypot(...z),f=z.map(v=>v/len)
  const rl=Math.hypot(f[2],f[0]),r=[f[2]/rl,0,-f[0]/rl]
  const u=[f[1]*r[2],f[2]*r[0]-f[0]*r[2],-f[1]*r[0]]
  const sx=height/width/FOV,sy=1/FOV,n=.1,zf=200,a=(zf+n)/(n-zf),b=2*zf*n/(n-zf)
  const dot=v=>-(v[0]*eye.x+v[1]*eye.y+v[2]*eye.z),t=dot(f)
  return new Float32Array([
   sx*r[0],sy*u[0],a*f[0],-f[0], sx*r[1],sy*u[1],a*f[1],-f[1],
   sx*r[2],sy*u[2],a*f[2],-f[2], sx*dot(r),sy*dot(u),a*t+b,-t])
 }

 // ---------- Pointer ----------
 const pointer={x:0,y:0,seen:-1e9},lens={x:0,y:0,on:0}
 let lastCell=-1
 const toBoard=()=>({
  x:pointer.x*eye.z*FOV*width/height,
  y:pointer.y*eye.z*FOV+aim
 })
 hall.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch'||still.matches)return
  pointer.x=event.clientX/width*2-1
  pointer.y=1-event.clientY/height*2
  pointer.seen=performance.now()
  // Brush a cell and it riffles once round to the same character.
  const b=toBoard(),c=Math.floor(b.x+cols/2),r=Math.floor(rowsN/2-b.y/PITCH)
  const id=c>=0&&c<cols&&r>=0&&r<rowsN?r*cols+c:-1
  if(id!==lastCell&&id>=0&&!opened){
   const cell=cells[id]
   if(!cell.moving&&!cell.steps.length){
    const end=place.get(cell.goal)
    cell.steps=[OCHRE,RED,DRUM[(end-1+DRUM.length)%DRUM.length],cell.goal]
    cell.wait=0
   }
  }
  lastCell=id
 })
 canvas.addEventListener('click',()=>{if(!opened&&!still.matches)next();else if(still.matches){page=(page+1)%said.length;settle(said[page]());request()}})
 hall.querySelector('.enter-paper').onclick=()=>scrollTo({
  top:document.querySelector('section').offsetTop-document.querySelector('header').offsetHeight,
  behavior:still.matches?'instant':'smooth'
 })

 // ---------- Frame ----------
 let id=0,visible=false,opened=false,turned=performance.now(),aim=0,lastNow=0
 const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
 const request=()=>{if(!id&&ready)id=requestAnimationFrame(frame)}
 function progress(){
  const run=hall.offsetHeight-innerHeight
  return run>0?Math.max(0,Math.min(1,(scrollY-hall.offsetTop)/run)):0
 }
 function dress(){
  // The masthead is cream on dark in the hall, then ink on paper.
  const dark=!document.body.classList.contains('inside')&&hall.isConnected&&
   (still.matches?scrollY<innerHeight*.8:progress()<.34)
  document.body.classList.toggle('in-hall',dark)
 }
 function frame(){
  id=0
  if(!cells.length||!width)return
  const now=performance.now(),dt=Math.min(.05,(now-lastNow)/1000),time=still.matches?0:now/1000
  lastNow=now
  const p=still.matches?0:progress()
  if(!opened&&p>.3){opened=true;show(paperBoard(),burst)}
  if(opened&&p<.24){opened=false;show(said[page](),burst);turned=now}
  if(!opened&&!still.matches&&now-turned>7500)next()
  tick(now)
  // Ease towards the pointer so the camera feels heavy.
  const live=now-pointer.seen<2600&&!opened?1:0,k=1-Math.exp(-dt*3.2)
  aim=(-rowsN*PITCH*.10)*(1-smooth(.1,.7,p))
  const target=toBoard()
  lens.x+=(target.x-lens.x)*k*1.8;lens.y+=(target.y-lens.y)*k*1.8
  lens.on+=(live-lens.on)*k
  const drift=still.matches?0:1-p
  eye.x+=((pointer.x*far*.11+Math.sin(time*.23)*.5)*drift-eye.x)*k
  eye.y+=((pointer.y*far*.05+Math.sin(time*.31)*.25+aim)*drift-eye.y)*k
  eye.z=far*Math.pow(3.2/far,smooth(.08,1,p))
  const open=smooth(.48,.76,p),view=camera(aim)
  const floorY=-rowsN*PITCH/2-.8
  const w=view[5]*floorY+view[13],q=view[7]*floorY+view[15]

  gl.viewport(0,0,canvas.width,canvas.height)
  gl.bindVertexArray(empty)
  gl.useProgram(room.program)
  gl.uniform2f(room.at('size'),width,height)
  gl.uniform1f(room.at('open'),open)
  gl.uniform1f(room.at('time'),time)
  gl.uniform2f(room.at('sway'),eye.x,eye.y)
  gl.uniform1f(room.at('ground'),q>0?w/q*.5+.5:-1)
  gl.drawArrays(gl.TRIANGLES,0,3)

  gl.useProgram(flap.program)
  gl.uniformMatrix4fv(flap.at('view'),false,view)
  gl.uniform2f(flap.at('grid'),cols,rowsN)
  gl.uniform3f(flap.at('focus'),lens.x,lens.y,lens.on)
  gl.uniform1f(flap.at('open'),open)
  gl.uniform1f(flap.at('mirror'),floorY)
  gl.uniform1i(flap.at('reflecting'),1)
  gl.bindVertexArray(flaps)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cells.length*3)

  gl.useProgram(casing.program)
  gl.bindVertexArray(empty)
  gl.uniformMatrix4fv(casing.at('view'),false,view)
  gl.uniform2f(casing.at('grid'),cols,rowsN)
  gl.uniform1f(casing.at('open'),open)
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4)

  gl.useProgram(flap.program)
  gl.uniform1i(flap.at('reflecting'),0)
  gl.bindVertexArray(flaps)
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cells.length*3)

  gl.useProgram(dust.program)
  gl.bindVertexArray(empty)
  gl.uniform1f(dust.at('time'),time)
  gl.uniform1f(dust.at('scale'),scale)
  gl.uniform1f(dust.at('open'),open)
  gl.uniform2f(dust.at('sway'),eye.x,eye.y)
  gl.drawArrays(gl.POINTS,0,width<700?50:110)

  hall.style.setProperty('--cue',1-smooth(.02,.16,p))
  if(visible&&!document.hidden&&!still.matches)request()
 }
 let ready=false
 canvas.addEventListener('webglcontextlost',()=>{hall.remove();dress()})
 document.fonts.load('400 100px Press').catch(()=>{}).then(()=>{
  drawAtlas()
  resize()
  ready=true
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()}).observe(hall)
  request()
 })
 document.addEventListener('visibilitychange',()=>{if(visible)request()})
 still.addEventListener('change',()=>{if(still.matches)settle(said[page]());request()})
 addEventListener('scroll',dress,{passive:true})
 addEventListener('resize',dress)
 // Moving between the front page and inner pages also changes the masthead.
 new MutationObserver(dress).observe(document.getElementById('pages'),{attributes:true,attributeFilter:['hidden']})
 dress()
}
}
