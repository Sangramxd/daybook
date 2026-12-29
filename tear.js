// Torn-paper reveal for the Index and for page turns.
//
// WebGL cannot read live HTML, so two layers share one ragged edge:
//   1. a CSS clip-path cuts the real page, which stays live text;
//   2. a WebGL canvas on top paints only the rip: pale fibres and a shadow.
// Both use the same list of heights, so they line up on every frame.
// Without WebGL the clip-path still works. Reduced motion never gets here.
const tear=(()=>{
 const POINTS=96, LIP=30
 const root=document.documentElement
 const canvas=document.createElement('canvas')
 canvas.id='tear'
 canvas.setAttribute('aria-hidden','true')
 canvas.hidden=true
 document.body.append(canvas)

 const vertex=`#version 300 es
 void main(){
  // One triangle large enough to cover the screen. No buffers needed.
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(p*2.-1.,0.,1.);
 }`
 const fragment=`#version 300 es
 precision highp float;
 uniform vec2 size;          // CSS pixels
 uniform float scale;        // device pixels per CSS pixel
 uniform float base;         // where the rip has reached
 uniform float side;         // 1: sheet lies above the edge, -1: below it
 uniform float seed;
 uniform float edge[${POINTS}];
 out vec4 color;
 float hash(vec2 p){
  p=fract(p*vec2(.1031,.1030));
  p+=dot(p,p.yx+33.33);
  return fract((p.x+p.y)*p.x);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
 }
 float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+19.)*.15;}
 void main(){
  vec2 p=vec2(gl_FragCoord.x/scale,size.y-gl_FragCoord.y/scale);
  // Straight lines between points, exactly as the CSS polygon draws them.
  float x=clamp(p.x/size.x,0.,1.)*float(${POINTS-1});
  int i=min(int(x),${POINTS-2});
  float d=(p.y-base-mix(edge[i],edge[i+1],x-float(i)))*side;
  // d<0 is the new sheet, d>0 is the page underneath.
  if(d<-${LIP}.||d>90.)discard;
  // The paper moves with the edge, so its texture must too.
  vec2 q=vec2(p.x,p.y-base)+seed;
  float outer=1.+fbm(q*vec2(.16,.3))*7.;          // loose fibres
  float inner=-2.-fbm(q*vec2(.035,.02))*24.;      // where the ink peeled off
  inner+=(noise(q*.7)-.5)*3.;
  float core=smoothstep(outer+.6,outer-.6,d)*smoothstep(inner-.7,inner+.7,d);
  float depth=clamp((d-inner)/(outer-inner),0.,1.);
  vec3 pulp=mix(vec3(.86,.82,.73),vec3(.985,.965,.915),smoothstep(0.,.4,depth));
  pulp-=.10*(fbm(q*vec2(.5,.9))-.4);
  float shadow=step(0.,d)*(.34*exp(-max(d-outer,0.)/7.)+.20*exp(-max(d-outer,0.)/26.))*smoothstep(90.,55.,d);
  // Premultiplied alpha: opaque pulp over a soft black shadow.
  color=vec4(pulp*core,core+shadow*(1.-core));
 }`

 let gl,at
 function setup(){
  if(gl!==undefined)return
  gl=canvas.getContext('webgl2',{alpha:true,antialias:false})
  if(!gl)return
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,source)
   gl.compileShader(shader)
   gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   console.warn(gl.getProgramInfoLog(program))
   gl=null
   return
  }
  gl.useProgram(program)
  at=name=>gl.getUniformLocation(program,name)
 }
 canvas.addEventListener('webglcontextlost',()=>{gl=null;canvas.hidden=true})

 // Broad sweeps first, then smaller nicks: each octave is half as tall.
 function rip(width){
  const heights=new Float32Array(POINTS)
  let reach=Math.min(34,14+width*.018)
  for(let cells=Math.max(3,width/260);cells<POINTS;cells*=2.3,reach*=.5){
   const knots=Array.from({length:Math.ceil(cells)+2},()=>Math.random()*2-1)
   for(let i=0;i<POINTS;i++){
    const x=i/(POINTS-1)*cells,k=Math.floor(x),f=x-k,s=f*f*(3-2*f)
    heights[i]+=(knots[k]*(1-s)+knots[k+1]*s)*reach
   }
  }
  return heights
 }
 const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2
 let stop

 // top: y of the area being torn. from/to: 0 is its top edge, 1 its bottom.
 // side: 1 when the new sheet hangs from the top, -1 when it rises from below.
 // apply(clip,rest): puts the polygon on whichever element is being revealed.
 // rest(shift) is the opposite piece, for a layer that starts shift px lower.
 function run({top=0,from,to,side,duration,apply,done}){
  stop?.()
  setup()
  const width=root.clientWidth,height=innerHeight-top
  const heights=rip(width),pad=100
  const travel=v=>v*(height+2*pad)-pad
  const far=side>0?-pad*2:height+pad*2
  const near=side>0?height+pad*2:-pad*2
  if(gl){
   const scale=Math.min(devicePixelRatio||1,2)
   canvas.style.top=top+'px'
   canvas.style.width=width+'px'
   canvas.style.height=height+'px'
   canvas.width=Math.round(width*scale)
   canvas.height=Math.round(height*scale)
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.uniform2f(at('size'),width,height)
   gl.uniform1f(at('scale'),scale)
   gl.uniform1f(at('side'),side)
   gl.uniform1f(at('seed'),Math.random()*400)
   gl.uniform1fv(at('edge'),heights)
   canvas.hidden=false
  }
  let id,start
  function draw(progress){
   const base=travel(from+(to-from)*progress)
   const cut=(end,shift)=>'polygon(0 '+end+'px,'+Array.from(heights,(h,i)=>
    (i/(POINTS-1)*width).toFixed(1)+'px '+(base+h-shift).toFixed(1)+'px').join(',')+','+width+'px '+end+'px)'
   apply(cut(far,0),shift=>cut(near,shift))
   if(gl){
    gl.uniform1f(at('base'),base)
    gl.drawArrays(gl.TRIANGLES,0,3)
   }
  }
  function end(){
   cancelAnimationFrame(id)
   stop=null
   canvas.hidden=true
   apply('')
   done?.()
  }
  function step(now){
   start??=now
   const t=Math.min(1,(now-start)/duration)
   if(t===1){end();return}
   draw(ease(t))
   id=requestAnimationFrame(step)
  }
  stop=end
  draw(0)
  id=requestAnimationFrame(step)
 }
 return {run,stop:()=>stop?.()}
})()
