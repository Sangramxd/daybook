// Hash routes keep every page directly linkable on GitHub Pages.
const pages={blog:'Blog',post:'Journal entry',goals:'Goals',work:'Work done',calendar:'Calendar',photos:'Photos',write:'Write an entry'}
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const day=d=>new Date(d+'T12:00:00')
const dateLabel=d=>day(d).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})
const link=(hash,text)=>'<a href="#'+hash+'">'+esc(text)+'</a>'
const journalLink=row=>link('post/'+entries.indexOf(row),row[5])
const byDay=d=>rows.filter(row=>row[0]===d)
const tasks=row=>row[8]??[row[6]]
const tag=d=>'<time datetime="'+d+'">'+link('calendar/'+d,dateLabel(d))+'</time>'
const note=text=>'<p>'+esc(text)+'</p>'
const block=(title,content)=>'<article><h3>'+esc(title)+'</h3>'+content+'</article>'
const heading=(title,description)=>'<div class="intro"><div class="row"><h1>'+esc(title)+'</h1>'+link('write','Write an entry ↗')+'</div>'+note(description)+'</div>'
const columns=(a,b)=>'<div class="wide">'+a+'</div><div class="rail">'+b+'</div>'
function goalCard(g){
 const related=rows.filter(r=>r[1]===g)
 const [,,n,t,u,,,next]=related[0]
 const ambition=related.find(r=>r[9])?.[9]
 return block(g,'<div class="row">'+esc(n+' of '+t+' '+u)+'<b>'+(n>=t?'Complete':Math.floor(n/t*100)+'%')+'</b></div><progress max="'+Number(t)+'" value="'+Number(n)+'" aria-label="Goal progress"></progress>'+
 (ambition?note(ambition):'')+(next?note('Next · '+next):'')+link('blog/'+encodeURIComponent(g),'View entries →'))
}
function listing(list){
 return list.map(r=>'<article>'+tag(r[0])+'<h3>'+journalLink(r)+'</h3>'+note(r[6].length>220?r[6].slice(0,217)+'…':r[6])+
 (r[1]?link('goals',r[1]):'')+'</article>').join('')
}
function gallery(items){
 return '<div class="photos">'+items.map(p=>{
  const img='<img loading="lazy" src="'+encodeURI(p.file).replaceAll('"','%22')+'" alt="'+esc(p.caption).replaceAll('"','&quot;')+'">'
  const source=/^https:\/\/(www\.)?vsco\.co\//i.test(p.url)?'<a href="'+encodeURI(p.url)+'" target="_blank" rel="noopener">'+img+'</a>':img
  return '<figure>'+source+'<figcaption>'+esc(p.caption)+'<br>'+tag(p.date)+'</figcaption></figure>'
 }).join('')+'</div>'
}
function calendar(value){
 const today=iso(new Date())
 const selected=/^\d{4}-\d{2}-\d{2}$/.test(value)&&iso(day(value))===value?value:today
 const date=day(selected),year=date.getFullYear(),month=date.getMonth()
 const start=new Date(year,month,1)
 const count=new Date(year,month+1,0).getDate()
 const move=n=>'calendar/'+iso(new Date(year,month+n,1))
 let grid=['Mo','Tu','We','Th','Fr','Sa','Su'].map(s=>'<small>'+s+'</small>').join('')
 grid+='<i></i>'.repeat((start.getDay()+6)%7)
 for(let i=1;i<=count;i++){
  const d=iso(new Date(year,month,i)),num=byDay(d).length+photos.filter(p=>p.date===d).length
  grid+='<a href="#calendar/'+d+'" aria-label="'+dateLabel(d)+', '+num+' items" '+(d===selected?'aria-current="date"':'')+' class="'+(num?'marked ':'')+(d===today?'today':'')+'">'+i+'</a>'
 }
 const items=byDay(selected),shots=photos.filter(p=>p.date===selected)
 const monthTitle=start.toLocaleDateString('en-US',{month:'long',year:'numeric'})
 return heading('Calendar','Select a day to revisit its writing and photographs.')+columns(
 '<div class="row month"><a aria-label="Previous month" href="#'+move(-1)+'">←</a><h2>'+monthTitle+'</h2><a aria-label="Next month" href="#'+move(1)+'">→</a></div><div class="dates">'+grid+'</div><div class="row">'+link('calendar/'+today,'Today')+(rows.length?link('calendar/'+rows[0][0],'Latest entry →'):'')+'</div>',
 '<h2>'+dateLabel(selected)+'</h2>'+(items.length||shots.length?listing(items)+gallery(shots):note('No entries on this day.'))+link('write/'+selected,'Write for this day →'))
}
function renderPage(route){
 const value=location.hash.split('/')[1]||''
 const target=$('#pages')
 let html=''
 if(route==='blog'){
  const g=goals.find(name=>encodeURIComponent(name)===value)
  const list=g?rows.filter(r=>r[1]===g):rows
  html=heading('Blog',g||'Daily notes on what I finished, what I learned and what comes next.')+columns(
   '<h2>'+(g?link('blog','All entries →'):'Latest entries')+'</h2>'+listing(list),
   '<h2>By goal</h2>'+goals.map(name=>'<div class="indexline">'+link('blog/'+encodeURIComponent(name),name)+'<b>'+rows.filter(r=>r[1]===name).length+'</b></div>').join('')+link('calendar','Browse by date →'))
 }else if(route==='post'){
  const row=entries[Number(value)]
  if(!row)html=heading('Entry unavailable','This entry could not be found.')+link('blog','All entries')
  else{
   const [d,g,,,,title,body,next]=row
   html=heading(title,dateLabel(d))+columns('<div class="prose">'+note(body)+(next?block('Up next',note(next)):'')+gallery(photos.filter(p=>p.date===d))+link('blog','← All entries')+'</div>',
    (g?goalCard(g):'')+link('calendar/'+d,'Open this day →'))
  }
 }else if(route==='goals'){
  const active=goals.filter(g=>{const r=rows.find(e=>e[1]===g);return r[2]<r[3]})
  const done=goals.filter(g=>!active.includes(g))
  const future=goals.map(g=>rows.find(r=>r[1]===g&&r[9])).filter(Boolean)
  html=heading('My goals','Milestones, progress and the next step for each goal.')+columns(
   '<h2>In progress</h2>'+(active.map(goalCard).join('')||note('No active goals yet.'))+'<h2>Completed</h2>'+(done.map(goalCard).join('')||note('No completed goals yet.')),
   '<h2>Future ambitions</h2>'+(future.map(r=>block(r[1],note(r[9]))).join('')||note('Add a longer-term ambition when you write an entry.'))+link('write','Set a goal →'))
 }else if(route==='work'){
  const list=rows.filter(r=>tasks(r).length)
  const dates=[...new Set(list.map(r=>r[0]))]
  const count=list.reduce((sum,r)=>sum+tasks(r).length,0)
  html=heading('Work done','A daily record of finished tasks and the goals they moved forward.')+columns(
   dates.map(d=>'<article>'+tag(d)+byDay(d).filter(r=>tasks(r).length).map(r=>'<h3>'+journalLink(r)+'</h3><ul>'+tasks(r).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>').join('')+'</article>').join('')||note('No tasks logged yet.'),
   '<h2>Totals</h2>'+block(count+(count===1?' task':' tasks'),note(dates.length+' '+(dates.length===1?'day':'days')+' logged'))+link('goals','See goal progress →'))
 }else if(route==='calendar')html=calendar(value)
 else if(route==='photos'){
  html=heading('Photos','A visual diary of moments shared on VSCO.')+'<div class="all">'+
   (/^https:\/\/(www\.)?vsco\.co\//.test(vscoProfile)?'<a href="'+encodeURI(vscoProfile)+'">View VSCO profile ↗</a>':'')+
   (photos.length?gallery([...photos].sort((a,b)=>b.date.localeCompare(a.date))):block('No photographs yet',note('The first photograph will appear here and on its date in the calendar.')))+'</div>'
 }
 target.innerHTML=html
 if(route==='write')writeEntry(target,value)
}

function writeEntry(target,value){
 target.innerHTML='<div class="intro"><h1>Write an entry</h1>'+note('Drafts stay in this browser. Only entries committed to GitHub become public.')+'</div>'+columns(`
 <form id="entry">
 <label>Date<input name="date" type="date" required></label>
 <label>Title<input name="headline" required></label>
 <label>Diary<textarea name="body" rows="7" required placeholder="What stayed with me today?"></textarea></label>
 <label>Work done<textarea name="work" rows="3" placeholder="One finished task per line"></textarea></label>
 <label>Up next<input name="next"></label>
 <fieldset><legend>Goal and ambition · optional</legend>
 <label>Goal<input name="goal" list="known"></label><datalist id="known"></datalist>
 <div class="row"><label>Done<input name="done" type="number" min="0" value="0"></label>
 <label>Target<input name="target" type="number" min="1" value="1"></label>
 <label>Unit<input name="unit" value="steps"></label></div>
 <label>Future ambition<textarea name="future" rows="3" placeholder="Where do I want this to lead?"></textarea></label>
 </fieldset>
 <div class="row"><button type="button" id="save">Save draft</button><button class="primary">Prepare entry</button></div>
 <p role="status" id="notice"></p>
 </form>`,`<h2>Publishing</h2><p>Save a draft to return to it on this device. Saving replaces your previous draft.</p>
 <p>Prepare the entry, copy the generated line and paste it at the end of the entries list in GitHub. Review it before committing. The repo and its history are public.</p>
 <div id="prepared" hidden><label>Entry line<textarea readonly rows="7"></textarea></label><button id="copy">Copy line</button>
 <a target="_blank" rel="noopener" href="https://github.com/Sangramxd/daybook/edit/main/entries.js">Edit entries.js ↗</a></div>`)
 const form=$('#entry'),fields=form.elements,status=$('#notice'),key='daybook.draft.v1'
 for(const g of goals)$('#known').append(new Option(g,g))
 let saved
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 if(saved&&(!value||value===saved.date)){
  for(const field of form.elements)if(field.name)field.value=saved[field.name]??field.value
  status.textContent='Draft restored from this browser.'
 }else fields.date.value=value||iso(new Date())
 fields.goal.onchange=()=>{
  const row=rows.find(r=>r[1]===fields.goal.value)
  if(row){
   fields.done.value=row[2];fields.target.value=row[3];fields.unit.value=row[4]
   fields.future.value=rows.find(r=>r[1]===row[1]&&r[9])?.[9]||''
  }
 }
 form.oninput=()=>{$('#prepared').hidden=true;status.textContent=''}
 $('#save').onclick=()=>{
  try{
   localStorage.setItem(key,JSON.stringify(Object.fromEntries(new FormData(form))))
   status.textContent='Draft saved in this browser.'
  }catch{status.textContent='Browser storage unavailable. Copy your text before leaving.'}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const f=Object.fromEntries(new FormData(form))
  if(f.future.trim()&&!f.goal.trim()){status.textContent='Give this ambition a goal name.';fields.goal.focus();return}
  const data=[f.date,f.goal.trim(),Number(f.done),Number(f.target),f.unit.trim(),f.headline.trim(),f.body.trim(),f.next.trim(),f.work.split('\n').map(s=>s.trim()).filter(Boolean),f.future.trim()]
  $('#copy').textContent='Copy line'
  $('#prepared textarea').value=JSON.stringify(data)+','
  $('#prepared').hidden=false
  status.textContent='Entry prepared. Nothing has been published.'
  $('#prepared textarea').focus()
 }
 $('#copy').onclick=async()=>{
  const out=$('#prepared textarea')
  try{await navigator.clipboard.writeText(out.value);$('#copy').textContent='Copied'}
  catch{out.select();$('#copy').textContent='Select and copy'}
 }
}

function homeLink(route,label){
 return '<a class="explore" href="#'+route+'">'+label+' <span class="arrow">→</span></a>'
}
function homeChapters(){
 const track=$('#track')
 track.querySelector('main').id='preview-blog'
 $('aside').id='preview-goals'
 const recent=rows.flatMap(r=>tasks(r).map(task=>({task,row:r}))).slice(0,4)
 const last=rows[0]?.[0]||iso(new Date())
 const date=day(last)
 const month=date.toLocaleDateString('en-US',{month:'long',year:'numeric'})
 const days=new Date(date.getFullYear(),date.getMonth()+1,0).getDate()
 const counts=new Set([...rows.map(r=>r[0]),...photos.map(p=>p.date)])
 const marked=[...counts].filter(d=>d.slice(0,7)===last.slice(0,7)).length
 let grid=['M','T','W','T','F','S','S'].map(d=>'<small>'+d+'</small>').join('')
 grid+='<i></i>'.repeat((new Date(date.getFullYear(),date.getMonth(),1).getDay()+6)%7)
 for(let i=1;i<=days;i++){
  const d=iso(new Date(date.getFullYear(),date.getMonth(),i))
  grid+='<a class="'+(counts.has(d)?'logged':'')+'" aria-label="'+dateLabel(d)+(counts.has(d)?', recorded':'')+'" href="#calendar/'+d+'">'+i+'</a>'
 }
 const shots=[...photos].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3)
 const photoArt=shots.length?gallery(shots):`<a class="film" href="#photos" aria-label="Open photo gallery">
 <svg viewBox="0 0 480 300" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
 <rect x="69" y="52" width="342" height="196" rx="8"/>
 <path d="M93 98V76h24m246 0h24v22M93 202v22h24m246 0h24v-22M222 150h36m-18-18v36"/>
 <circle cx="240" cy="150" r="64"/><circle cx="240" cy="150" r="81"/>
 <circle cx="359" cy="102" r="6" fill="var(--accent)" stroke="none"/>
 </svg></a>`
 $('#chapters').innerHTML=`
 <div class="chapter work" id="preview-work" role="region" aria-labelledby="work-title">
   <div class="copy"><small>Work done</small><h2 id="work-title">What I finished.</h2>
   ${recent.length?tag(recent[0].row[0]):''}
   ${homeLink('work','See all work')}</div>
   <div class="feature tasks">${recent.map(({task,row})=>'<a href="#post/'+entries.indexOf(row)+'"><span aria-hidden="true">✓</span>'+esc(task)+'</a>').join('')||note('No tasks logged yet.')}</div>
 </div>
 <div class="prints" role="region" aria-label="Art collection">
 <div class="copy"><small>From the print drawer</small><h2>Three views<br>of Fuji.</h2><p>Woodblock prints by Katsushika Hokusai, from the collection of The Metropolitan Museum of Art.</p>
 <a class="explore" href="https://www.metmuseum.org/art/collection/search/36490">See the original ↗</a></div>
 <div id="showcase" aria-hidden="true"></div></div>
 <div class="chapter monthView" id="preview-calendar" role="region" aria-labelledby="month-title">
  <div class="copy"><small>Calendar</small><h2 id="month-title">${month}</h2>
   ${note(marked+(marked===1?' day recorded':' days recorded'))}
   ${homeLink('calendar/'+last,'Open calendar')}</div>
  <div class="feature miniMonth">${grid}</div>
 </div>
 <div class="chapter album" id="preview-photos" role="region" aria-labelledby="album-title">
  <div class="copy"><small>Photos</small><h2 id="album-title">Visual diary.</h2>
  ${note(shots.length?'Moments shared on VSCO.':'No photographs yet.')}
  ${homeLink('photos','View gallery')}</div>
  <div class="feature">${photoArt}</div>
 </div>`
}
