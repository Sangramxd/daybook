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
 if(scene){scene.play(active && !document.hidden);return}
 if(!active||document.hidden||loading)return
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl){still();return}
 loading=true
 try{
  const {mount}=await import('./hero/cards.min.js')
  const next=await mount(canvas,gl,stage)
  if(reduced.matches){next.dispose();return}
  scene=next
  canvas.addEventListener('webglcontextlost',()=>{next.play(false);still()},{once:true})
  stage.replaceChildren(canvas)
  scene.play(active && !document.hidden)
 }catch(e){console.warn(e);still()}
 finally{loading=false}
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting
  updateHero()
 }).observe(stage)
 reduced.addEventListener('change',updateHero)
 document.addEventListener('visibilitychange',updateHero)
}))
