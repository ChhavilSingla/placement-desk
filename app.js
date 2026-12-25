const el=id=>document.getElementById(id)
const safe=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const day=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);return d.toLocaleDateString('sv-SE')}
const form=el('form'), key=document.title+'-1'
let rows=JSON.parse(localStorage.getItem(key)||'[]'), editing=null, queue=Promise.resolve()
const backend=location.origin==='http://127.0.0.1:8080'
async function start(){
  if(backend){
    const r=await fetch('/api/state')
    if(!r.ok) throw Error()
    rows=(await r.json())??rows
  }
  render()
  el('add').onclick=()=>openEditor()
  el('demo').onclick=()=>{rows=samples();save()}
  el('cancel').onclick=()=>el('modal').close()
  el('export').onclick=()=>{
    const link=document.createElement('a')
    link.download=key+'.json'
    link.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
}
function save(){
  const body=JSON.stringify(rows)
  localStorage.setItem(key,body)
  render()
  if(backend) queue=queue.then(async()=>{
    const r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body})
    if(!r.ok) throw Error()
    el('message').textContent=''
  }).catch(()=>el('message').textContent='Database save failed. Browser copy retained. Export before reloading.')
}
function openEditor(row){
  editing=row
  form.reset()
  form.elements.date.value=day()
  if(row) for(const field of form.elements) if(field.name) field.value=row[field.name]
  el('modal').showModal()
}
form.onsubmit=e=>{
  e.preventDefault()
  const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
  const error=validate(data)
  if(error) return alert(error)
  if(editing) Object.assign(editing,data)
  else rows.push({...data,id:crypto.randomUUID()})
  el('modal').close()
  save()
}
document.addEventListener('click',e=>{
  const {edit,remove}=e.target.dataset
  if(edit) openEditor(rows.find(r=>r.id===edit))
  if(remove && confirm('Remove this entry?')){rows=rows.filter(r=>r.id!==remove);save()}
})
const actions=r=>`<div class="row"><button data-edit="${r.id}">Edit</button><button data-remove="${r.id}">Remove</button></div>`
const stats=items=>{
  el('stats').innerHTML=items.map(([label,value])=>`<div>${label}<b>${value}</b></div>`).join('')
  el('demo').hidden=rows.length>0
}
let urgent=false
function samples(){
  return [['Northstar','Data analyst','Interview','Practice SQL joins',1],['Orchid','Frontend intern','Applied','Follow up with recruiter',-1],['Cobalt','Cloud engineer','Saved','Tailor résumé',3],['Willow','QA intern','Offer','Review terms',4]]
    .map(([company,role,stage,action,n])=>({company,role,stage,action,date:day(n),notes:'',id:crypto.randomUUID(),done:[]}))
}
function validate(r){
  if(!r.company||!r.role||!r.action) return 'Enter company, role and next action.'
}
const prep=['Research company','Practice technical round','Prepare STAR examples']
function render(){
  const today=day()
  const totals=breakdown(rows)
  stats([['Active applications',rows.filter(active).length],['Due now',shortlist(rows,today,'','All stages',true).length],['Offers',totals[3]]])
  const stageButton=(s,n,i)=>`<button style="--dot:${colors[i]}" aria-pressed="${el('filter').value===s}" data-stage="${s}">${s}<b>${n}</b></button>`
  el('insights').innerHTML='<h3>Stages</h3>'+stageButton('All stages',rows.length,5)+stages.map((s,i)=>stageButton(s,totals[i],i)).join('')+
    '<p>Shortcuts</p><p><kbd>/</kbd> Search</p><p><kbd>N</kbd> New application</p>'
  el('urgent').setAttribute('aria-pressed',urgent)
  const matches=shortlist(rows,today,el('search').value,el('filter').value,urgent)
  el('list').innerHTML=matches.map(r=>`<article>
    <div class="row"><select class="move" style="color:${colors[stages.indexOf(r.stage)]}" aria-label="Stage for ${safe(r.company)}" data-move="${r.id}">${stages.map(s=>`<option ${s===r.stage?'selected':''}>${s}</option>`).join('')}</select><small class="${active(r)&&r.date<=today?'late':''}">${safe(r.date)}</small></div>
    <div class="company"><i>${safe(r.company.slice(0,1).toUpperCase())}</i><div><h3>${safe(r.company)}</h3><p>${safe(r.role)}</p></div></div><div class="next"><b>${safe(r.action)}</b><p>${safe(r.notes)}</p></div>
    <details><summary>Interview prep · ${(r.done||[]).length}/3</summary>
    ${prep.map((task,i)=>`<label><input style="width:auto;display:inline" type="checkbox" data-id="${r.id}" value="${i}" ${r.done?.includes(i)?'checked':''}> ${task}</label>`).join('')}</details>
    ${actions(r)}</article>`).join('')||'<p>No matching applications. Add one or change your filters.</p>'
}
el('list').onchange=e=>{
  if(e.target.dataset.move){
    rows.find(r=>r.id===e.target.dataset.move).stage=e.target.value
    return save()
  }
  const box=e.target, r=rows.find(x=>x.id===box.dataset.id)
  r.done=(r.done||[]).filter(i=>i!==Number(box.value))
  if(box.checked) r.done.push(Number(box.value))
  box.closest('details').querySelector('summary').textContent='Interview prep · '+r.done.length+'/3'
  save()
  el('list').querySelector('[data-id="'+r.id+'"]').closest('details').open=true
}
el('filter').onchange=render
el('search').oninput=render
el('urgent').onclick=()=>{urgent=!urgent;el('urgent').textContent=urgent?'Show all dates':'Due now';render()}
const colors=['#bdbdcf','#82bbff','#c2a6ff','#79e9b4','#ff967f','#f4f5fe']
el('insights').onclick=e=>{
  const stage=e.target.closest('button')?.dataset.stage
  if(stage){el('filter').value=stage;render()}
}
el('layout').onclick=()=>{
  el('layout').textContent=el('list').classList.toggle('compact')?'Card view':'List view'
}
document.addEventListener('keydown',e=>{
  if(el('palette').open||el('modal').open||e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  if(e.key==='/'){e.preventDefault();el('search').focus()}
  if(e.key.toLowerCase()==='n'){e.preventDefault();openEditor()}
})
start().catch(()=>el('message').textContent='Could not load records. Check the local server.')

// Optional animation layer. The controls also work offline.
const still=matchMedia('(prefers-reduced-motion: reduce)')
function revealPanel(panel){
  panel.showModal()
  if(!still.matches && window.gsap){
    gsap.fromTo(panel,{y:20,scale:.97,opacity:0},{y:0,scale:1,opacity:1,duration:.34,ease:'power3.out',overwrite:true,clearProps:'transform,opacity'})
    gsap.fromTo(Array.from(panel.querySelectorAll('.step')).slice(0,7),{y:12,opacity:0},{y:0,opacity:1,stagger:.055,delay:.08,duration:.3,overwrite:true,clearProps:'transform,opacity'})
  }
}

const menu=el('palette')
let choices=[],cursor=0
function displayChoices(){
  const query=el('query').value.trim().toLowerCase()
  const available=[
    ['New application','Create',()=>openEditor()],
    [el('layout').textContent,'Switch layout',()=>el('layout').click()],
    [el('urgent').textContent,'Filter',()=>el('urgent').click()],
    ...['All stages',...stages].map(stage=>[stage,'Show stage',()=>{
      el('filter').value=stage
      el('search').value=''
      urgent=false
      el('urgent').textContent='Due now'
      render()
    }]),
    ...rows.map(row=>[row.company+' · '+row.role,'Edit application',()=>openEditor(row)])
  ]
  choices=available.filter(([title,group])=>(title+' '+group).toLowerCase().includes(query))
  cursor=0
  el('choices').innerHTML=choices.map(([title,group],i)=>
    `<button class="step" data-choice="${i}"><span>${safe(title)}</span><small>${group}</small></button>`
  ).join('')||'<p>No matches. Try a company or stage.</p>'
  highlight()
}
function highlight(){
  Array.from(el('choices').children).forEach((item,i)=>item.classList.toggle('current',i===cursor))
  el('choices').children[cursor]?.scrollIntoView({block:'nearest'})
}
function executeChoice(i){
  if(!choices[i])return
  menu.close()
  choices[i][2]()
}
el('commands').onclick=()=>{
  el('query').value=''
  displayChoices()
  revealPanel(menu)
  el('query').focus()
  el('choices').scrollTop=0
}
el('dismiss').onclick=()=>menu.close()
el('query').oninput=displayChoices
el('choices').onclick=e=>{
  const button=e.target.closest('button')
  if(button)executeChoice(Number(button.dataset.choice))
}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!el('modal').open){
    e.preventDefault()
    menu.open?menu.close():el('commands').click()
  }
})
menu.onkeydown=e=>{
  if(!choices.length)return
  if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    cursor=(cursor+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length
    el('query').focus()
    highlight()
  }else if(e.key==='Enter'&&e.target===el('query')){
    e.preventDefault()
    executeChoice(cursor)
  }
}
