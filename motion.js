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
 document.querySelectorAll('#track article').forEach(el=>{
  const bar=el.querySelector('progress')
  if(bar && bar.value>=bar.max) el.classList.add('done')
  if(el.parentElement.querySelector("article")===el)return
  el.classList.add("pending")
  observer.observe(el)
 })
 const days=[...new Set(rows.map(row=>Date.parse(row[0])/86400000))]
 const now=new Date()
 const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000
 let streak=0, last=days.find(day=>day<=today)
 if(today-last<=1)while(days.includes(last-streak))streak++
 document.querySelector('#paper summary').textContent=streak+' day streak'
 document.querySelector('#paper details span').textContent=days.length+' writing '+(days.length===1?'day':'days')+' in total. Post daily to keep your streak going.'
 invalidate()
}
// All scroll layers share a single on-demand frame.
const backdrop=document.querySelector('#backdrop')
const opening=document.querySelector('section')
const track=document.querySelector('#track')
const reading=document.querySelector('#reading')
const clamp=x=>Math.max(0,Math.min(1,x))
let frame=0
function invalidate(){
 if(!frame)frame=requestAnimationFrame(paint)
}
function paint(){
 frame=0
 const noMotion=reduced.matches
 const y=Math.max(0,scrollY)
 const height=innerHeight
 const distance=Math.max(1,(opening.getBoundingClientRect().bottom+y)*.85)
 const t=noMotion||document.body.classList.contains('inside')?1:clamp(y/distance)
 const top=track.getBoundingClientRect().top
 const start=parseFloat(getComputedStyle(track.firstElementChild).top)||0
 const progress=noMotion?1:clamp((start-top)/height)
 const fullHeight=document.documentElement.scrollHeight
 const travel=Math.min(y,distance)
 // Use the higher-contrast foreground on the blended ink/paper background.
 const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
 const luminance=[36,28,25].reduce((sum,c,i)=>
  sum+[.2126,.7152,.0722][i]*linear((c+([255,251,249][i]-c)*t)/255),0)
 document.body.classList.toggle('night',luminance<.179)
 backdrop.style.opacity=1-t
 backdrop.style.transform='translateY('+(-travel*.18)+'px)'
 stage.style.transform=noMotion?'none':'translateY('+(-travel*(innerWidth<=760 ? .035 : .22))+'px)'
 reading.style.transform='scaleX('+clamp(y/Math.max(1,fullHeight-height))+')'
 track.style.setProperty('--step',clamp((progress-.12)/.55))
 track.style.setProperty('--fill',clamp((progress-.23)/.74))
 if(active&&!document.hidden&&!noMotion)scene?.draw(t)
}
addEventListener('scroll',invalidate,{passive:true})
addEventListener('resize',invalidate)
new ResizeObserver(invalidate).observe(track)
document.querySelector('details').addEventListener('toggle',invalidate)

// Wait for the first text paint. No renderer or textures for reduced motion.
const stage=document.querySelector('#showcase')
let active=false, scene, loading=false
function still(){
 if(stage.querySelector('img'))return
 const img=new Image()
 img.alt=''
 img.src='hero/still.webp'
 stage.replaceChildren(img)
}
async function updateHero(){
 if(reduced.matches){
  scene?.dispose()
  scene=null
  still()
  return
 }
 if(scene){invalidate();return}
 if(!active||document.hidden||loading)return
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl){still();return}
 loading=true
 try{
  const {mount}=await import('./hero/cards.min.js?v=scroll1')
  const next=await mount(canvas,gl,stage,invalidate)
  if(reduced.matches){next.dispose();return}
  scene=next
  canvas.addEventListener('webglcontextlost',()=>{scene=null;still()},{once:true})
  stage.replaceChildren(canvas)
  invalidate()
 }catch(e){console.warn(e);still()}
 finally{loading=false}
}
function setMode(){
 document.body.classList.toggle('scrolling',!reduced.matches)
 invalidate()
 updateHero()
}
new IntersectionObserver(([entry])=>{
 active=entry.isIntersecting
 updateHero()
}).observe(stage)
reduced.addEventListener('change',setMode)
document.addEventListener('visibilitychange',updateHero)
setMode()
