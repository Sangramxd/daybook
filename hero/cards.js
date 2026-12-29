// Bundle with Three.js 0.188.0 using esbuild --bundle --minify --format=esm
import * as T from 'three'

export async function mount(canvas,context,stage){
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const scene=new T.Scene(), fan=new T.Group()
 const camera=new T.OrthographicCamera(-3.54,3.54,3,-3,.1,30)
 camera.position.z=10
 scene.add(fan)
 const loader=new T.TextureLoader()
 const textures=await Promise.all(['wave','river','fuji'].map(name=>loader.loadAsync(new URL(name+'.webp',import.meta.url).href)))
 const shape=new T.Shape()
 const w=1.24,h=1.69,r=.165
 shape.moveTo(-w+r,-h)
 shape.lineTo(w-r,-h);shape.absarc(w-r,-h+r,r,-Math.PI/2,0)
 shape.lineTo(w,h-r);shape.absarc(w-r,h-r,r,0,Math.PI/2)
 shape.lineTo(-w+r,h);shape.absarc(-w+r,h-r,r,Math.PI/2,Math.PI)
 shape.lineTo(-w,-h+r);shape.absarc(-w+r,-h+r,r,Math.PI,Math.PI*1.5)
 const glass=new T.ExtrudeGeometry(shape,{depth:.062,bevelThickness:.026,bevelSize:.026,bevelSegments:4,curveSegments:10})
 const quad=new T.PlaneGeometry(4.2,5.2)
 const vertexShader=`
 varying vec3 point;
 varying vec3 norm;
 void main(){
  point=position;
  norm=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
 // The bevel normals catch a broad studio light. The transparent rim
 // surrounds a recessed print, with a narrow specular edge on the face.
 const fragmentShader=`
 varying vec3 point;
 varying vec3 norm;
 uniform sampler2D art;
 float box(vec2 p,vec2 b,float r){
  vec2 q=abs(p)-b+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
 }
 void main(){
  vec2 p=point.xy;
  vec3 n=normalize(norm);
  float d=box(p,vec2(1.24,1.69),.165);
  float aa=max(fwidth(d),.002);
  vec2 uv=p/vec2(2.25,3.15)+.5;
  vec3 printColor=texture2D(art,uv).rgb;
  float face=1.-smoothstep(-.12-aa,-.12+aa,d);
  float light=dot(n,normalize(vec3(-.6,.8,.3)));
  vec3 edge=mix(vec3(.46,.41,.38),vec3(1.),smoothstep(-.4,.48,light));
  float glint=exp(-pow(abs(d+.022)/.009,2.));
  float strip=exp(-pow(abs(p.x+.58*p.y+n.x*3.+.55)/.34,2.));
  vec3 rim=mix(vec3(.83,.80,.77),edge,smoothstep(-.045,.02,d));
  rim=mix(rim,vec3(1.),glint+.35*strip);
  vec3 color=mix(rim,printColor,face);
  color=mix(color,vec3(1.),strip*.14+.025);
  gl_FragColor=vec4(color,mix(.73,1.,max(face,smoothstep(-.03,.01,d))));
 }`
 const shade=new T.ShaderMaterial({vertexShader,transparent:true,depthWrite:false,fragmentShader:`
 varying vec3 point;
 void main(){
  vec2 q=abs(point.xy)-vec2(1.05,1.5);
  float d=max(0.,length(max(q,0.))-.17);
  gl_FragColor=vec4(.19,.13,.11,.20*exp(-d*6.)+.10*exp(-d*21.));
 }`})
 textures.forEach((art,i)=>{
  const card=new T.Group(),side=[-1,1,0][i]
  card.position.set(side*1.34,side ? .21 : -.32,i*.48)
  card.rotation.set(-.10,side*.14-.12,side*-.41-.055)
  const shadow=new T.Mesh(quad,shade)
  shadow.position.set(.045,-.13,-.04)
  shadow.renderOrder=2*i
  const panel=new T.Mesh(glass,new T.ShaderMaterial({uniforms:{art:{value:art}},vertexShader,fragmentShader,transparent:true}))
  panel.renderOrder=2*i+1
  card.add(shadow,panel)
  fan.add(card)
 })
 let frame=0,playing=false
 function draw(ms){
  if(!playing)return
  const t=ms*.00063
  fan.rotation.y=.095*Math.sin(t)
  fan.rotation.x=.04*Math.cos(t)
  fan.position.y=.09*Math.sin(t*1.3)
  renderer.render(scene,camera)
  frame=requestAnimationFrame(draw)
 }
 const resize=new ResizeObserver(()=>renderer.setSize(stage.clientWidth,stage.clientHeight,false))
 resize.observe(stage)
 renderer.setSize(stage.clientWidth,stage.clientHeight,false)
 function play(on){
  if(on===playing)return
  playing=on
  if(on)frame=requestAnimationFrame(draw)
  else cancelAnimationFrame(frame)
 }
 return {play,dispose(){
  play(false);resize.disconnect()
  fan.traverse(o=>o.material?.dispose())
  textures.forEach(t=>t.dispose())
  glass.dispose();quad.dispose();renderer.dispose()
 }}
}
