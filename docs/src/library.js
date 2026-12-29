import {templates,lookup,createTemplate,searchTemplates} from './templates.js?v=0.5.0'
import {icon,esc,geometry,bounds,ink,silhouette,shapeOutline,vector} from './draw.js?v=0.5.0'
import {charts as starters} from './charts.js?v=0.5.0'
import {check,kinds,types,validate} from './model.js?v=0.5.0'
import {copyDocument,saveBlob} from './transfer.js?v=0.5.0'

const colors={Streaming:'#ad4336',Social:'#2363a7',Desktop:'#12667b',Web:'#5742b7',Cloud:'#006aa1',C4:'#5e48cd',AI:'#94529c',Engineering:'#126e63',Industrial:'#a35918',Basics:'#46567a'}
colors['Design patterns']='#7643ae'
colors['Architecture styles']='#095f80'
colors.Applications='#a64c16'
colors['Popular apps']='#1359a4'
colors.Advertising='#ad3b69'
colors['File formats']='#a0570b'
colors.Retrieval='#126b61'
colors.Infrastructure='#4554a9'
const count=(n,label)=>n+' '+label+(n===1?'':'s')
colors.Workflows='#1f7568'
const sizes=m=>count(m.nodes.filter(n=>n.type!=='boundary').length,'node')+' · '+count(m.edges.length,'connection')

// A miniature shows the actual topology of each template without illegible tiny text.
function miniature(d){
  const boxes=geometry(d), {x,y,w,h}=bounds(boxes.values(),32)
  const {nodes,edges}=d.model
  const items=nodes.map(n=>{
    const b=boxes.get(n.id), c=ink(n.type)
    if(n.type==='boundary')return `<g transform="translate(${b.x} ${b.y})">${shapeOutline(b.shape,b.w,b.h,'stroke="#988dd7" fill="#e9e9fc" stroke-width="5"',b.vertical)}</g>`
    const custom=b.shape&&b.shape!=='auto'
    const shape=custom?shapeOutline(b.shape,b.w,b.h,`fill="white" stroke="${c}" stroke-width="5"`,true):silhouette(n.type,b.h,c,c,5)
    const y=custom?b.h/2:n.type==='person'?82:n.type==='queue'?67:51
    return `<g transform="translate(${b.x} ${b.y})">${shape}<path stroke="${n.type==='system'&&!custom?'#fff':c}" opacity=".78" stroke-width="10" d="M46 ${y}H138"/></g>`
  })
  const paths=edges.map(e=>{
    const a=boxes.get(e.source),b=boxes.get(e.target)
    const x1=a.x+a.w/2,y1=a.y+a.h/2,x2=b.x+b.w/2,y2=b.y+b.h/2,m=(x1+x2)/2
    return `<path d="M${x1} ${y1} C${m} ${y1},${m} ${y2},${x2} ${y2}" stroke="#8195b6" stroke-width="8" fill="none"/>`
  })
  return `<svg aria-hidden="true" viewBox="${x} ${y} ${w} ${h}">${items.filter((_,i)=>nodes[i].type==='boundary').join('')}${paths.join('')}${items.filter((_,i)=>nodes[i].type!=='boundary').join('')}</svg>`
}

const sources={diagrams:'Diagrams',mermaid:'Mermaid',personal:'My templates',favorites:'Favorites'}
const categoryOrder=['Desktop','Cloud','Popular apps','File formats','Architecture styles','Retrieval','Infrastructure','Applications','Advertising','AI','C4','Design patterns']
const categories=[...new Set(templates.map(t=>t.category))]
const nativeCategories=[...new Set([...categoryOrder.filter(c=>categories.includes(c)),...categories])]
const storeKey='template.library.v1'
const emptyLibrary=()=>({personal:[],favorites:[]})

// Store templates outside the autosaved document index. Read the latest state at
// each edit and write it atomically, including removal of any associated star.
export function templateStore(storage){
  function read(){
    const raw=storage.read(storeKey)
    if(raw==null)return emptyLibrary()
    try{
      const data=JSON.parse(raw)
      if(!Array.isArray(data.personal)||!Array.isArray(data.favorites)||!data.favorites.every(s=>typeof s==='string'))throw Error()
      for(const d of data.personal)validate(d)
      return data
    }catch{throw Error('Could not read the saved templates in this browser. The stored data is unchanged.')}
  }
  function change(edit){
    const data=read()
    edit(data)
    check(storage.set(storeKey,JSON.stringify(data)),'Could not save this change. Check available browser storage and try again.')
    return data
  }
  function save(d,title){
    const copy=copyDocument(d)
    copy.model.title=title.trim()
    check(copy.model.title,'Enter a name for your template.')
    validate(copy)
    return change(data=>data.personal.unshift(copy))
  }
  function toggle(key){
    return change(data=>{
      if(key.startsWith('personal:'))check(data.personal.some(d=>'personal:'+d.id===key),'This template has already been removed.')
      const i=data.favorites.indexOf(key)
      if(i===-1)data.favorites.unshift(key)
      else data.favorites.splice(i,1)
    })
  }
  function remove(id){
    return change(data=>{
      data.personal=data.personal.filter(d=>d.id!==id)
      data.favorites=data.favorites.filter(k=>k!=='personal:'+id)
    })
  }
  return {read,save,toggle,remove}
}

function keywords(d){
  const {title,kind,nodes,edges}=d.model
  return [title,kinds[kind],d.templateId,...nodes.flatMap(n=>[n.label,types[n.type],n.technology,n.detail,n.notes]),
    ...edges.flatMap(e=>[e.label,e.protocol,e.type])].join(' ')
}
export function galleryResults(data,{source='diagrams',category='All',query='',provider='',workload=''}={}){
  const terms=query.toLowerCase().split(/[^\p{L}\p{N}.]+/u).filter(Boolean)
  const matches=raw=>{
    const text=raw.toLowerCase()
    return terms.every(q=>text.includes(q))
  }
  const eligible=key=>source===key||source==='favorites'&&(category==='All'||category===sources[key])
  const result=[]
  if(eligible('diagrams')){
    const filter=source==='favorites'?'All':category
    for(const t of searchTemplates(query,filter)){
      if(filter==='Cloud'&&((provider&&t.provider!==provider)||(workload&&t.workload!==workload)))continue
      result.push({key:'diagrams:'+t.id,title:t.title,template:t})
    }
  }
  if(eligible('mermaid'))for(const c of starters){
    if(source==='mermaid'&&category!=='All'&&category!==c.category)continue
    if(matches(['Mermaid',c.id,c.name,c.category,c.tip,c.source].join(' ')))result.push({key:'mermaid:'+c.id,title:c.name,chart:c})
  }
  if(eligible('personal'))for(const d of data.personal){
    if(source==='personal'&&category!=='All'&&category!==kinds[d.model.kind])continue
    if(!terms.length||matches(keywords(d)))result.push({key:'personal:'+d.id,title:d.model.title,document:d})
  }
  if(source!=='favorites')return result
  const byKey=new Map(result.map(item=>[item.key,item]))
  return data.favorites.map(key=>byKey.get(key)).filter(Boolean)
}

const cards=new Map()
function cardBody({template:t,document:d,chart:c,title}){
  if(t&&cards.has(t.id))return cards.get(t.id)
  let mini,color,byline,stats
  if(c){
    const [first,...rest]=c.source.split('\n')
    mini=`<span class="mini chart-source" aria-hidden="true"><b>${esc(first)}</b>${esc(rest.slice(0,4).join('\n'))}</span>`
    byline='Mermaid · '+c.category
    color='#9e386e'
    stats=count(rest.length+1,'line')+' · Edit source'
  }else{
    d=d||createTemplate(t.id)
    mini=`<span class="mini">${miniature(d)}</span>`
    byline=t?t.author+(t.level?' · L'+t.level:''):kinds[d.model.kind]
    color=t?colors[t.category]||'#46567a':'#126e63'
    stats=sizes(d.model)
  }
  const html=mini+`<span class="cardBody"><span class="byline" style="color:${color}">${esc(byline)}</span>
    <strong>${esc(title)}</strong><small>${stats}</small></span>`
  if(t)cards.set(t.id,html)
  return html
}
function card(item,starred){
  const {template:t,document:d,chart:c,key,title}=item
  const action=t?`data-use="${t.id}"`:d?`data-personal="${d.id}"`:`data-chart="${c.id}"`
  const use=t?'Use '+t.author+' · '+title:d?'Use personal template '+title:'Open '+title+' in Mermaid studio'
  const details=t?'Details and sources':d?'Preview and manage template':'View source and syntax guide'
  return `<article class="card" data-key="${key}">
    <button class="pick" ${action} aria-label="${esc(use)}">${cardBody(item)}</button>
    <button class="favorite" data-favorite="${key}" aria-label="Favorite ${esc(title)}" aria-pressed="${starred}" title="${starred?'Remove from favorites':'Add to favorites'}">${icon('star',16)}</button>
    <button class="about" data-about="${t?.id||key}" title="${details}" aria-label="About ${esc(title)}">${icon('info',17)}</button>
  </article>`
}

export function libraryUI({dialog,content,show,openDocument,restore,readLibrary,storage,getCurrent,charts,toast}){
  const store=templateStore(storage)
  let category='All',query='',provider='',workload='',source='diagrams'
  const find=s=>content.querySelector(s)
  function selectSource(key){
    source=key
    category='All'
    query=provider=workload=''
  }
  function message(text){
    const el=find('[data-library-message]')
    el.textContent=text
    el.hidden=!text
  }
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
  function saveTemplate(){
    const snapshot=structuredClone(getCurrent())
    const fromLibrary=dialog.open&&dialog.classList.contains('library')
    show('Save as template',`<form>
      <div class="detail-mini mini">${miniature(snapshot)}</div>
      <label>Template name<input name="title" value="${esc(snapshot.model.title)}" maxlength="100" required></label>
      <small>${sizes(snapshot.model)} · Saved in this browser with layout, styling and notes. Each use opens a new document.</small>
      <p data-library-message role="alert" hidden></p>
      <div class="bar"><button class="border" type="button" data-cancel>Cancel</button><div class="fill"></div>
        <button class="primary" type="submit">${icon('check',16)}Save template</button></div>
    </form>`)
    find('[data-cancel]').onclick=()=>fromLibrary?browse():dialog.close()
    const input=find('input')
    input.focus()
    input.select()
    find('form').onsubmit=e=>{
      e.preventDefault()
      try{store.save(snapshot,input.value)}catch(error){message(error.message);return}
      selectSource('personal')
      if(fromLibrary)browse()
      else{dialog.close();toast('Saved in My templates')}
    }
  }
  function openPersonal(d){
    const copy=copyDocument(d)
    dialog.close()
    openDocument(copy)
  }
  function removeTemplate(d){
    show('Remove template?',`<p class="library-copy">Remove <b>${esc(d.model.title)}</b> from My templates in this browser? Existing documents will stay unchanged.</p>
      <p data-library-message role="alert" hidden></p>
      <div class="bar library-actions"><button class="border" data-cancel>Keep template</button><div class="fill"></div>
      <button class="library-danger border" data-confirm>${icon('bin',16)}Remove template</button></div>`)
    find('[data-cancel]').onclick=()=>personalInfo(d)
    find('[data-cancel]').focus()
    find('[data-confirm]').onclick=()=>{
      try{store.remove(d.id)}catch(error){message(error.message);return}
      browse()
    }
  }
  function personalInfo(d){
    const title=esc(d.model.title)
    show('My template',`<div class="library-copy"><strong>${title}</strong><br>
      <small>${esc(kinds[d.model.kind])} · ${sizes(d.model)}</small></div>
      <div class="library-preview" tabindex="0" role="region" aria-label="Template preview">
        ${d.model.nodes.length?vector(d,{marker:'library-arrow'}):'<p>Empty diagram</p>'}
      </div>
      <div class="bar library-actions">
        <button class="border" data-zoom aria-pressed="false" ${d.model.nodes.length?'':'hidden'}>${icon('search',15)}Actual size</button>
        <button class="border" data-download>${icon('export',15)}Export JSON</button>
        <button class="library-danger" data-remove>${icon('bin',15)}Remove</button>
      </div>
      <small>This template stays in this browser. Exported JSON includes implementation notes.</small>
      <p data-library-message role="alert" hidden></p>
      <div class="bar"><button class="border" data-back>Templates</button><div class="fill"></div>
      <button class="primary" data-open>Use template</button></div>`)
    find('[data-back]').onclick=browse
    find('[data-open]').onclick=()=>openPersonal(d)
    find('[data-remove]').onclick=()=>removeTemplate(d)
    find('[data-zoom]').onclick=e=>{
      const actual=find('.library-preview').classList.toggle('actual')
      e.currentTarget.setAttribute('aria-pressed',String(actual))
    }
    find('[data-download]').onclick=()=>{
      try{saveBlob(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),d.model.title,'diagram.json')}
      catch{message('Could not export this template. Check browser download settings.')}
    }
    find('[data-back]').focus()
  }
  function chartInfo(c){
    show(c.name,`<div class="library-chart-info"><b>Mermaid · ${esc(c.category)}</b>
      <p>${esc(c.tip)}</p><pre class="library-source" tabindex="0">${esc(c.source)}</pre>
      <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Mermaid syntax guide ${icon('external',14)}</a></div>
      <div class="bar library-actions"><button class="border" data-back>Templates</button><div class="fill"></div>
      <button class="primary" data-studio>Open in Mermaid</button></div>`)
    find('[data-back]').onclick=browse
    find('[data-studio]').onclick=()=>charts({chart:c.id})
    find('[data-back]').focus()
  }

  let previousCard,previousScroll
  function browse(){
    let data=emptyLibrary(),error=''
    try{data=store.read()}catch(e){error=e.message}
    const choices=field=>[...new Set(templates.filter(t=>t.category==='Cloud').map(t=>t[field]).filter(Boolean))].sort().map(v=>`<option>${esc(v)}</option>`).join('')
    const groups={
      diagrams:nativeCategories,
      mermaid:[...new Set(starters.map(c=>c.category))],
      personal:[...new Set(data.personal.map(d=>kinds[d.model.kind]))],
      favorites:[sources.diagrams,sources.mermaid,sources.personal]
    }
    const prompts={
      diagrams:'Search VS Code, C4, game engines, S3, XLSX…',
      mermaid:'Search Mermaid charts and examples…',
      personal:'Search names, modules, technology and notes…',
      favorites:'Search starred templates…'
    }
    const hints={
      diagrams:'Select the info icon for design notes and sources.',
      mermaid:'Open an example in Mermaid studio to edit its source and preview the result.',
      personal:'Select the info icon to preview, export or remove a saved template.',
      favorites:'Star a diagram, a Mermaid example or one of your templates to keep it here.'
    }
    const icons={diagrams:'layout',mermaid:'code',personal:'open',favorites:'star'}
    show('Template library',`
      <div class="library-tabs" role="group" aria-label="Template collections">
        ${Object.entries(sources).map(([key,title])=>`<button data-source="${key}">${icon(icons[key],16)}${title}${key==='mermaid'?`<small aria-hidden="true">${starters.length}</small>`:''}</button>`).join('')}
      </div>
      <div class="library-search">
        <label class="find">${icon('search')}<input type="search" aria-label="Search templates" maxlength="120"></label>
        <button data-save-template class="border" title="Save current diagram as a template" aria-label="Save current diagram as a template">${icon('plus',16)}<span>Save<span> current as template</span></span></button>
      </div>
      <div class="filters" role="group" aria-label="Template categories"></div>
      <div id="cloudFilters" class="bar" hidden>
        <select aria-label="Cloud provider"><option value="">All providers</option>${choices('provider')}</select>
        <select aria-label="Cloud workload"><option value="">All workloads</option>${choices('workload')}</select>
      </div>
      <div class="results"><span id="matches" role="status"></span><div class="fill"></div>
        <span data-hint></span><button data-collection title="Download matching examples with an offline index and guides">${icon('export',15)}Export results</button></div>
      <p data-library-message role="alert" hidden></p>
      <div id="cards"></div>
      <small data-help></small>`)
    const input=find('input'),grid=find('#cards')
    const filters=find('#cloudFilters'),[providers,workloads]=filters.querySelectorAll('select')
    providers.onchange=()=>{provider=providers.value;refresh()}
    workloads.onchange=()=>{workload=workloads.value;refresh()}
    let visible,packing=false
    async function download(button){
      if(!visible.size||packing)return
      const items=[...visible.values()]
      if(items.some(item=>item.document)&&!confirm('This collection includes personal templates, their implementation notes and diagrams. Download a ZIP of these results?'))return
      packing=true
      button.disabled=true
      const label=button.innerHTML
      button.textContent='Preparing…'
      message('')
      try{
        const {collectionZip}=await import('./collection.js?v=0.5.0')
        const archive=await collectionZip(items,async (i,total)=>{
          if(!button.isConnected||!dialog.open)throw Error('Export canceled.')
          button.textContent=i+' / '+total
          if(i<total)await new Promise(resolve=>setTimeout(resolve,0))
        })
        if(!button.isConnected||!dialog.open)return
        saveBlob(archive,'Diagrams '+items.length+' templates','zip')
        toast('Extract the ZIP and open index.html to browse offline.')
      }catch(error){if(button.isConnected)message(error.message)}
      finally{packing=false;button.disabled=!visible.size;button.innerHTML=label}
    }
    function showCollection(){
      for(const b of content.querySelectorAll('[data-source]'))b.setAttribute('aria-pressed',String(b.dataset.source===source))
      if(!groups[source].includes(category))category='All'
      const row=find('.filters')
      row.hidden=!groups[source].length
      row.innerHTML=['All',...groups[source]].map(c=>`<button data-category="${esc(c)}">${esc(c)}</button>`).join('')
      row.scrollLeft=0
      input.placeholder=prompts[source]
      input.value=query
      find('[data-hint]').textContent=source==='mermaid'?'Edit in Mermaid studio':source==='favorites'?'Saved in this browser':'Open an editable copy'
      find('[data-help]').textContent=hints[source]
      refresh()
    }
    function emptyResults(){
      if(source==='personal'&&!data.personal.length)return '<p class="empty">Save a diagram here to use it again.<br><button data-save-template class="border">Save current as template</button></p>'
      if(source==='favorites'&&!data.favorites.length)return '<p class="empty">Your starred templates will appear here.<br><button data-browse class="border">Browse diagrams</button></p>'
      return '<p class="empty">No matches. <button data-reset>Clear search and filters</button></p>'
    }
    function refresh(){
      for(const b of content.querySelectorAll('[data-category]')){
        b.classList.toggle('active',b.dataset.category===category)
        b.setAttribute('aria-pressed',String(b.dataset.category===category))
      }
      filters.hidden=source!=='diagrams'||category!=='Cloud'
      providers.value=provider
      workloads.value=workload
      const result=galleryResults(data,{source,query,category,provider,workload})
      visible=new Map(result.map(item=>[item.key,item]))
      find('[data-collection]').disabled=!result.length||packing
      find('#matches').textContent=count(result.length,source==='mermaid'?'chart':'template')
      const starred=new Set(data.favorites)
      grid.innerHTML=result.map(item=>card(item,starred.has(item.key))).join('')||emptyResults()
      grid.scrollTop=0
    }
    function toggleFavorite(button,key){
      try{data=store.toggle(key)}catch(e){message(e.message);return}
      message('')
      if(source==='favorites'){
        const index=[...visible.keys()].indexOf(key),top=grid.scrollTop
        refresh()
        grid.scrollTop=top
        const buttons=grid.querySelectorAll('[data-favorite]')
        const next=buttons[index]||buttons[index-1]||input
        next.focus()
        return
      }
      const active=data.favorites.includes(key)
      button.setAttribute('aria-pressed',String(active))
      button.title=active?'Remove from favorites':'Add to favorites'
    }
    input.oninput=()=>{query=input.value;refresh()}
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&visible.size===1){e.preventDefault();grid.querySelector('.pick').click()}
    }
    content.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      const a=b.dataset
      if('collection' in a)return download(b)
      if('saveTemplate' in a)return saveTemplate()
      if('reset' in a){selectSource(source);showCollection();input.focus();return}
      if(a.source||'browse' in a){
        selectSource(a.source||'diagrams')
        showCollection()
        if('browse' in a)input.focus()
        return
      }
      if(a.category){category=a.category;refresh();return}
      const item=visible.get(b.closest('[data-key]')?.dataset.key)
      if(!item)return
      if(a.favorite)return toggleFavorite(b,item.key)
      if(a.about){
        previousScroll=grid.scrollTop
        previousCard=item.key
        if(item.document)return personalInfo(item.document)
        if(item.chart)return chartInfo(item.chart)
        return info(item.template.id,true)
      }
      if(a.chart)return charts({chart:item.chart.id})
      if(a.personal)return openPersonal(item.document)
      if(a.use)open(a.use)
    }
    showCollection()
    if(error)message(error)
    const back=previousCard&&find(`[data-key="${previousCard}"] [data-about]`)
    if(back){grid.scrollTop=previousScroll;back.focus({preventScroll:true})}
    else if(innerWidth>650)input.focus()
    previousCard=null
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
  function collection(name,term=''){
    const key=String(name).toLowerCase()
    selectSource(Object.hasOwn(sources,key)?key:'diagrams')
    if(source==='diagrams')category=nativeCategories.find(c=>c.toLowerCase()===key)||'All'
    query=term.slice(0,120)
    browse()
  }
  return {browse,origin,open,saveTemplate,collection}
}
