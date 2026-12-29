// Edition navigation
const menu=document.getElementById('index')
const toggleIndex=document.getElementById('toggle')
function closeIndex(){
 if(menu.hidden)return
 menu.hidden=true
 for(const el of document.body.children)if(el.dataset.folded){el.inert=false;delete el.dataset.folded}
 toggleIndex.setAttribute('aria-expanded','false')
 toggleIndex.firstChild.textContent='Index '
}
toggleIndex.onclick=()=>{
 if(!menu.hidden){closeIndex();return}
 for(const el of document.body.children)if(el.matches('section,#pages,#paper')){
  el.inert=true
  el.dataset.folded='1'
 }
 menu.hidden=false
 menu.scrollTop=0
 toggleIndex.setAttribute('aria-expanded','true')
 toggleIndex.firstChild.textContent='Close '
}
menu.addEventListener('click',closeIndex)
document.addEventListener('click',event=>{
 if(!event.target.closest('header'))closeIndex()
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!menu.hidden){closeIndex();toggleIndex.focus()}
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
 else document.startViewTransition(update)
}
