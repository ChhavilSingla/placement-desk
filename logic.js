const stages=['Saved','Applied','Interview','Offer','Closed']
const active=r=>stages.indexOf(r.stage)<3
function shortlist(rows,today,query='',stage='All stages',urgent=false){
  return rows.filter(r=>(stage==='All stages'||stage===r.stage)
    && (!urgent||active(r)&&r.date<=today)
    && [r.role,r.company,r.action,r.notes].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>Number(active(b))-Number(active(a))||a.date.localeCompare(b.date))
}
function breakdown(rows){
  return stages.map(stage=>rows.filter(r=>r.stage===stage).length)
}
if(typeof module!=='undefined') module.exports={shortlist,breakdown}
