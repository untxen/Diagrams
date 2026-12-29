import {templates,lookup,createTemplate,searchTemplates} from './templates.js?v=0.3.0'
import {icon,esc,geometry,bounds,ink,silhouette} from './draw.js?v=0.3.0'

const colors={Streaming:'#ad4336',Social:'#2363a7',Desktop:'#12667b',Web:'#5742b7',Cloud:'#006aa1',C4:'#5e48cd',AI:'#94529c',Engineering:'#126e63',Industrial:'#a35918',Basics:'#46567a'}
colors['Design patterns']='#7643ae'
colors['Architecture styles']='#095f80'
colors.Applications='#a64c16'
colors['Popular apps']='#1359a4'
colors.Advertising='#ad3b69'
colors['File formats']='#a0570b'
const sizes=m=>m.nodes.filter(n=>n.type!=='boundary').length+' nodes · '+m.edges.length+' connections'

// A miniature shows the actual topology of each template without illegible tiny text.
function miniature(d){
  const boxes=geometry(d), {x,y,w,h}=bounds(boxes.values(),32)
  const {nodes,edges}=d.model
  const items=nodes.map(n=>{
    const b=boxes.get(n.id), c=ink(n.type)
    if(n.type==='boundary')return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="16" stroke="#abbbd6" fill="#e9eef8" stroke-dasharray="14 8" stroke-width="4"/>`
    const y=n.type==='person'?82:n.type==='queue'?67:51
    return `<g transform="translate(${b.x} ${b.y})">${silhouette(n.type,b.h,c,c,5)}<path stroke="${n.type==='system'?'#fff':c}" opacity=".78" stroke-width="10" d="M46 ${y}H138"/></g>`
  })
  const paths=edges.map(e=>{
    const a=boxes.get(e.source),b=boxes.get(e.target)
    const x1=a.x+a.w/2,y1=a.y+a.h/2,x2=b.x+b.w/2,y2=b.y+b.h/2,m=(x1+x2)/2
    return `<path d="M${x1} ${y1} C${m} ${y1},${m} ${y2},${x2} ${y2}" stroke="#8195b6" stroke-width="8" fill="none"/>`
  })
  return `<svg aria-hidden="true" viewBox="${x} ${y} ${w} ${h}">${items.filter((_,i)=>nodes[i].type==='boundary').join('')}${paths.join('')}${items.filter((_,i)=>nodes[i].type!=='boundary').join('')}</svg>`
}

const cards=new Map()
function card(t){
  if(cards.has(t.id))return cards.get(t.id)
  const d=createTemplate(t.id)
  const html=`<article class="card">
    <button class="pick" data-use="${t.id}" aria-label="Use ${esc(t.author)} · ${esc(t.title)}">
      <span class="mini">${miniature(d)}</span>
      <span class="cardBody"><span class="byline" style="color:${colors[t.category]}">${esc(t.author)}${t.level?' · L'+t.level:''}</span>
      <strong>${esc(t.title)}</strong><small>${sizes(d.model)}</small></span>
    </button>
    <button class="about" data-about="${t.id}" title="Details and sources" aria-label="About ${esc(t.title)}">${icon('info',17)}</button>
  </article>`
  cards.set(t.id,html)
  return html
}

export function libraryUI({dialog,content,show,openDocument,restore,readLibrary}){
  let category='All',query='',provider='',workload=''
  function open(id,seriesId){
    dialog.close()
    if(seriesId){
      for(const saved of readLibrary()){
        if(saved.templateId!==id||saved.seriesId!==seriesId)continue
        try{openDocument(restore(saved.id),seriesId);return}catch{}
      }
    }
    openDocument(createTemplate(id),seriesId)
  }
  function info(id,back=false){
    const t=lookup(id)
    show(t.title,`
      <div class="detail-mini mini">${miniature(createTemplate(id))}</div>
      <div><b style="color:${colors[t.category]}">${esc(t.author)} · ${t.category}</b>
      <p>${esc(t.description)}</p>
      ${t.levels?'<h3>Open a level as a new copy</h3>'+t.levels.map((l,i)=>`<button data-use="${l.id}" class="option">L${i+1} · ${esc(l.name)}</button>`).join(''):''}
      ${t.sources.length?`<small>Independent illustration based on public material. Implementations may differ.</small>
        <h3>References</h3>${t.sources.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('external',14)}</a>`).join('')}`:'<small>Original Diagrams example</small>'}</div>
      <div class="bar"><button class="border" data-back>Templates</button><div class="fill"></div>
      <button class="primary" data-use="${id}">${back?'Use template':'Open fresh copy'}</button></div>`)
    content.querySelector('[data-back]').onclick=browse
    for(const b of content.querySelectorAll('[data-use]'))b.onclick=()=>open(b.dataset.use)
  }
  function browse(){
    const categories=['All',...new Set(['Cloud','Popular apps','File formats','Architecture styles','Applications','Advertising','AI','C4','Design patterns',...templates.map(t=>t.category)])]
    const choices=field=>[...new Set(templates.filter(t=>t.category==='Cloud').map(t=>t[field]).filter(Boolean))].sort().map(v=>`<option>${esc(v)}</option>`).join('')
    show('Template library',`
      <label class="find">${icon('search')}<input type="search" aria-label="Search templates" placeholder="Search Gmail, C4, game engines, S3, XLSX…" maxlength="120"></label>
      <div class="filters">${categories.map(c=>`<button data-category="${c}">${c}</button>`).join('')}</div>
      <div id="cloudFilters" class="bar" hidden>
        <select aria-label="Cloud provider"><option value="">All providers</option>${choices('provider')}</select>
        <select aria-label="Cloud workload"><option value="">All workloads</option>${choices('workload')}</select>
      </div>
      <div class="results"><span id="matches" role="status"></span><span>Open an editable copy</span></div>
      <div id="cards"></div>
      <small>These are independent examples. Select the info icon for design notes and sources.</small>`)
    const input=content.querySelector('input'),grid=content.querySelector('#cards')
    const filters=content.querySelector('#cloudFilters'),[providers,workloads]=filters.querySelectorAll('select')
    providers.onchange=()=>{provider=providers.value;refresh()}
    workloads.onchange=()=>{workload=workloads.value;refresh()}
    function refresh(){
      for(const b of content.querySelectorAll('[data-category]')){
        b.classList.toggle('active',b.dataset.category===category)
        b.setAttribute('aria-pressed',String(b.dataset.category===category))
      }
      filters.hidden=category!=='Cloud'
      providers.value=provider;workloads.value=workload
      const result=searchTemplates(query,category).filter(t=>category!=='Cloud'||((!provider||provider===t.provider)&&(!workload||workload===t.workload)))
      content.querySelector('#matches').textContent=result.length+' template'+(result.length===1?'':'s')
      grid.innerHTML=result.map(card).join('')||'<p class="empty">No matches. <button data-reset>Clear search and filters</button></p>'
      grid.scrollTop=0
    }
    input.value=query
    input.oninput=()=>{query=input.value;refresh()}
    input.onkeydown=e=>{
      if(e.key==='Enter'&&grid.querySelectorAll('[data-use]').length===1)grid.querySelector('[data-use]').click()
    }
    content.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.hasAttribute('data-reset')){query=input.value=provider=workload='';category='All';refresh();input.focus()}
      if(b.dataset.category){category=b.dataset.category;refresh()}
      if(b.dataset.about)info(b.dataset.about,true)
      if(b.dataset.use)open(b.dataset.use)
    }
    refresh()
    if(innerWidth>650)input.focus()
  }
  function origin(d,locked,seriesId){
    const bar=document.getElementById('origin'), t=lookup(d.templateId)
    bar.hidden=!t||locked
    if(bar.hidden)return
    bar.innerHTML=`<button data-about="${t.id}" title="Template details and sources">${icon('info',16)}${esc(t.author)}</button>`+
      (t.levels||[]).map((l,i)=>`<button data-level="${l.id}" title="${esc(l.name)}" aria-label="Level ${i+1} · ${esc(lookup(l.id).title)}" aria-pressed="${l.id===t.id}" class="${l.id===t.id?'active':''}">L${i+1}</button>`).join('')
    bar.onclick=e=>{
      const b=e.target.closest('button')
      if(b?.dataset.about)info(t.id)
      if(b?.dataset.level&&b.dataset.level!==t.id)open(b.dataset.level,seriesId)
    }
  }
  return {browse,origin,open}
}
