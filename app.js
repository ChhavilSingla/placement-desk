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
  el('insights').innerHTML='<aside class="row">'+stages.map((s,i)=>`<div>${s} · ${totals[i]}<br><progress max="${rows.length||1}" value="${totals[i]}"></progress></div>`).join('')+'</aside><br>'
  const matches=shortlist(rows,today,el('search').value,el('filter').value,urgent)
  el('list').innerHTML=matches.map(r=>`<article>
    <div class="row"><small>${safe(r.stage)}</small><small class="${active(r)&&r.date<=today?'late':''}">${safe(r.date)}</small></div>
    <h3>${safe(r.company)}</h3><p>${safe(r.role)}</p><b>${safe(r.action)}</b><p>${safe(r.notes)}</p>
    <details><summary>Interview prep · ${(r.done||[]).length}/3</summary>
    ${prep.map((task,i)=>`<label><input style="width:auto;display:inline" type="checkbox" data-id="${r.id}" value="${i}" ${r.done?.includes(i)?'checked':''}> ${task}</label>`).join('')}</details>
    ${actions(r)}</article>`).join('')||'<p>No matching applications. Add one or change your filters.</p>'
}
el('list').onchange=e=>{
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
start().catch(()=>el('message').textContent='Could not load records. Check the local server.')
