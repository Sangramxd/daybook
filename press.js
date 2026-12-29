// Edition navigation
const menu=document.getElementById('index')
const toggleIndex=document.getElementById('toggle')
const calm=matchMedia('(prefers-reduced-motion: reduce)')
let indexOpen=false
const clipIndex=clip=>menu.style.clipPath=clip
const mastHeight=()=>document.querySelector('header').offsetHeight
// The dark sheet tears back up to the masthead, unless instant.
function closeIndex(instant){
 if(!indexOpen){
  if(instant)tear.stop()
  return
 }
 indexOpen=false
 for(const el of document.body.children)if(el.dataset.folded){el.inert=false;delete el.dataset.folded}
 toggleIndex.setAttribute('aria-expanded','false')
 toggleIndex.firstChild.textContent='Index '
 if(instant||calm.matches){
  tear.stop()
  menu.hidden=true
  return
 }
 tear.run({top:mastHeight(),from:1,to:0,side:1,duration:560,apply:clipIndex,done(){menu.hidden=!indexOpen}})
}
toggleIndex.onclick=()=>{
 if(indexOpen){closeIndex();return}
 tear.stop()
 indexOpen=true
 for(const el of document.body.children)if(el.matches('#hall,section,#pages,#paper')){
  el.inert=true
  el.dataset.folded='1'
 }
 menu.hidden=false
 menu.scrollTop=0
 toggleIndex.setAttribute('aria-expanded','true')
 toggleIndex.firstChild.textContent='Close '
 if(!calm.matches)tear.run({top:mastHeight(),from:0,to:1,side:1,duration:820,apply:clipIndex})
}
// A link to another page leaves the dark sheet up, so the new page can tear
// through it. render() then closes it. A link to this page just closes it.
menu.addEventListener('click',event=>{
 const a=event.target.closest('a')
 if(!a||a.hash===location.hash)closeIndex()
})
document.addEventListener('click',event=>{
 if(!event.target.closest('header'))closeIndex()
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&indexOpen){closeIndex();toggleIndex.focus()}
})
function issueDate(){
 const issue=document.getElementById('issue')
 issue.dataset.number='No. '+String(rows.length).padStart(3,'0')
 issue.href='#calendar/'+(rows[0]?.[0]||'')
 issue.textContent='No. '+String(rows.length).padStart(3,'0')+'   /   '+(rows[0]?.[0]||'')
}
let editionIndex=0
function printEdition(){
 const newest=rows[0]
 const task=rows.flatMap(tasks)[0]
 const cards=[
  ['wave',newest?'post/'+entries.indexOf(newest):'blog','Latest entry',newest?.[5]||'Read the blog'],
  ['fuji','goals','Goals',goals[0]||'Future ambitions'],
  ['river','work','Work done',task||'Daily work log'],
  ['wave','calendar','Calendar',newest?dateLabel(newest[0]):'Browse by date'],
  ['fuji','photos','Visual diary',photos[0]?.caption||'Photography on VSCO']
 ]
 const strip=document.getElementById('strip')
 const cuts=strip.querySelectorAll('.cut')
 function paintStrip(delta){
  editionIndex=(editionIndex+delta+cards.length)%cards.length
  if(!reduced.matches)strip.querySelector('small').style.rotate=editionIndex*45+'deg'
  cuts.forEach((cut,i)=>{
   const [art,dest,title,caption]=cards[(editionIndex+i)%cards.length]
   cut.href='#'+dest
   cut.innerHTML='<div class="plate"><img draggable="false" src="hero/'+art+'-print.webp" alt=""></div><div class="caption">'+title+' <span class="arrow">↗</span></div><div class="deck">'+esc(caption)+'</div>'
   if(delta&&!reduced.matches)cut.animate([{opacity:.2,transform:'translateX('+delta*24+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
  })
  document.getElementById('number').textContent='0'+(editionIndex+1)+' / 0'+cards.length
 }
 paintStrip(0)
 strip.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>paintStrip(i?1:-1))
 let start=null,suppress=false
 strip.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   paintStrip(e.key==='ArrowRight'?1:-1)
  }
 }
 strip.ondragstart=e=>e.preventDefault()
 strip.onpointerdown=e=>{
  suppress=false
  if(e.isPrimary&&!e.target.closest('button'))start=e.clientX
 }
 strip.onpointercancel=()=>start=null
 strip.onpointerup=e=>{
  if(start!==null&&Math.abs(e.clientX-start)>40){
   suppress=true
   paintStrip(e.clientX>start?-1:1)
  }
  start=null
 }
 strip.onclick=e=>{if(suppress&&e.detail){e.preventDefault();suppress=false}}
}

// Keep the live, accessible masthead type inside its ink block.
const titleBox=document.querySelector('section h1')
function fitTitle(){
 const line=titleBox.firstElementChild
 if(!line||!titleBox.clientWidth)return
 titleBox.style.setProperty('--fit',titleBox.clientWidth*.96/line.offsetWidth)
}
new ResizeObserver(fitTitle).observe(titleBox)
document.fonts.ready.then(fitTitle)

const sections=[...menu.querySelectorAll('a')]
const sectionFor=route=>route==='post'?'blog':sections.some(a=>a.hash==='#'+route)?route:'journal'
function markSection(route){
 const current=sectionFor(route)
 document.body.dataset.section=current
 for(const a of sections){
  if(a.hash==='#'+current)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
}
function appendNext(route){
 document.querySelectorAll("#pages .dates a,#pages li,#pages figure").forEach((el,i)=>{
  el.style.setProperty("--arrival",Math.min(350,i*(route==="calendar"?10:65))+"ms")
 })
 const current=sections.findIndex(a=>a.hash==='#'+sectionFor(route))
 const next=sections[(current+1)%sections.length]
 document.getElementById('pages').insertAdjacentHTML('beforeend',
  '<a class="nextSheet" href="'+next.hash+'"><small>Next section</small>'+next.textContent+' <span aria-hidden="true">→</span></a>')
}
let latestTurn
function turnPage(){
 const next=location.hash.slice(1).split('/')[0]
 const same=sectionFor(next)===document.body.dataset.section
 const update=()=>{
  navigate()
  const title=document.querySelector('.inside #pages h1')||titleBox
  title.tabIndex=-1
  title.focus({preventScroll:true})
 }
 if(same||!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)update()
 else{
  // The browser holds a picture of the old page while the new one is cut in.
  const page=document.documentElement.style,mast=mastHeight()
  const turn=document.startViewTransition(()=>{
   update()
   page.setProperty('--tear','inset(100% 0 0)')
  })
  turn.ready.then(()=>tear.run({from:1,to:0,side:-1,duration:900,
   apply(clip,rest){
    page.setProperty('--tear',clip||'none')
    page.setProperty('--tear-rest',rest?rest(mast):'inset(100% 0 0)')
   }
  })).catch(()=>{})
  turn.finished.finally(()=>{
   if(turn!==latestTurn)return
   tear.stop()
   page.removeProperty('--tear')
   page.removeProperty('--tear-rest')
  })
  latestTurn=turn
 }
}
