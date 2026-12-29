import {types,links} from './model.js?v=0.5.0'
import {lookup,createTemplate} from './templates.js?v=0.5.0'
import {esc,icon,ink} from './draw.js?v=0.5.0'

// A trail is a walk through the live document. We never infer missing links from a template.
const trails={
  advertising:[['Publish a campaign','buyer editor rules review index'],['From page visit to report','reader site request eligible choose slot events measure report dash']],
  'ad-campaign':[['Publish ad A17','account campaign reviews ad1 banner check publish idx']],
  'ad-serving':[['Choose the winning ad','page context lookup match caps pace score reserve result slot'],['No eligible ads','page context lookup match fallback']],
  'ad-reporting':[['Charge a valid click','slot click collect stream check bill ledger campaign'],['Report a conversion','sale collect stream check credit ad groupstats campaign']],
  gmail:[['Deliver an email','sender smtp filter parse route thread store hist notify sync cache mobile'],['Save an attachment','sender smtp filter parse assets']],
  'google-maps':[['Plan directions','driver query places plan paths rank result turn screen'],['Draw the base map','gps camera tiles cdn image screen'],['Update an ETA','signals model cost rank result turn screen']],
  whatsapp:[['Deliver to a laptop','sender chat fan q1 d1 ack']],
  slack:[['Reach a subscriber','user ui web as channel gw0 view0']],
  dropbox:[['Sync a file','file watch plan meta notice fetch apply folder']],
  uber:[['Assign a trip','rider phone request near eta offer accept commit db status']],
  chatgpt:[['Stream an answer','user ui api chat context route queue engine choice stream out reply'],['Use a tool','engine choice tools docs context route queue engine']],
  'llm-serving':[['Route to a replica','clients gate router q0 s0 gpu0 stream0 ui']],
  'llm-step':[['Generate tokens','text tokens prefill sample test next sample test chunk wire']],
  'local-ai':[['Run a local prompt','user ui api runtime stream answer'],['Load weights','ssd ram cpu gpu vram']],
  'local-memory':[['Estimate weights','count bits weights sum test measure'],['Estimate KV cache','shape per kv sum test tune']],
  elasticsearch:[['Write and replicate','sync coord p0 r0']],
  'elastic-search':[['Search and fetch','ui c q0 p0 top0 merge docs json']],
  'elastic-write':[['Make a document searchable','request route p engine buffer refresh seg']],
  databricks:[['Run a job','user book tasks driver workers table sql report']],
  'databricks-spark':[['Run a grouped query','sql plan sched dispatch t0 shuffle reduce']],
  'databricks-delta':[['Commit a version','read work files actions check log snap query']],
  'data-factory':[['Start a scheduled copy','trigger pipeline copy ir lake compute']],
  'adf-copy':[['Resolve a source','run activity d0 l0 resolve ir file']],
  'adf-watermark':[['Advance the checkpoint','last range stage merge ok next']],
  'youtube-storage':[['Save and queue a video','client api parts handle object verify video queue encoder']],
  'youtube-records':[['Resolve the object key','owner video asset origin']],
  'twitter-ranking':[['Score a candidate','ids join vector score like mix policy page']],
  'twitter-records':[['Build a feed entry','id features pred score decision entry']],
  'facebook-shard':[['Resolve a cache miss','client f l db lf ff result']],
  'facebook-records':[['Find the newest post','user key a p1']],
  'netflix-edge':[['Use a fallback','client plan test peer cache']],
  'netflix-segments':[['Adapt to a slow link','buffer pick lo decode screen']],
  'gmail-sync':[['Recover expired history','notice ask ok list get save done']],
  'maps-eta':[['Predict travel time','route group graph net a eta']],
  'editor-3d':[['Move an object','artist tools commands scene deps result draw gpu viewport'],['Render a mesh','source import assets mesh scene deps mods result trace image']],
  game:[['From jump to frame','player input action logic world physics commit snap pose anim renderer gpu screen'],['Hear a landing','physics events mixer speaker'],['Advance a tick','clock logic world physics commit snap world']],
  multiplayer:[['Correct a prediction','input history out inbox check sim pack send decode replay render'],['Draw other players','sim pack send decode remote render']],
  'video-editor':[['Preview a cut','user timeline list composite screen'],['Export a movie','user timeline list job read frames mux file']],
  'code-editor':[['Request a completion','user view cmd buffer client server suggest'],['Highlight syntax','buffer syntax paint view']],
  whiteboard:[['Sync a shape','user canvas op journal push api pub state remote'],['Show a live cursor','user cursor ws live remote']],
  hexagonal:[['Reserve a seat','http reserve booking repo'],['Test the same rules','tests reserve booking seat']],
  microkernel:[['Register a plug-in','files loader reg'],['Invoke a filter','user ui bus filters']],
  kernel:[['Read a file','app lib sys vfs fs io driver disk']],
  'microkernel-os':[['Read a file','app lib fileipc fs devipc driver disk']],
  layered:[['Check a borrower','reader screen http loans policy members sql']],
  'modular-monolith':[['Reserve stock','client http sale stock stockdb'],['Authorize payment','client http sale pay payments']],
  microservices:[['Reserve stock','client gateway orders stock stockdb'],['Dispatch a paid order','orders history outbox queue ship']],
  'event-driven':[['Send a receipt','orders db relay topic mailq mail'],['Isolate a failed delivery','topic shipq ship dead']],
  cqrs:[['Update seat availability','ui command handler show events project seats'],['Query the seat map','ui query lookup seats']],
  'pipes-filters':[['Repair a bad record','src parse rows check errors fix rows check valid clean catalog']],
  youtube:[['Watch a video','viewer browse api resolve player telemetry metrics'],['Deliver new content','creator upload original encoder pack origin cache player']],
  netflix:[['Fill an edge cache','source fill pop local device']],
  twitter:[['Rank posts from followed accounts','reader home index light merge heavy filters mix feed']],
  facebook:[['Read from a replica','uib appb followerb leaderb dbb'],['Forward a write','appb followerb leaderb leadera dba dbb']],
  winui:[['Sync an edit','user view vm cmd service local sync remote']],
  aspnet:[['Place an order','http dto order repo']],
  'azure-worker':[['Process a job','browser front app queue worker files']],
  aks:[['Handle a request','visitor waf ingress web api data']],
  'c4-context':[['Request a shipment','customer atlas warehouse']],
  'c4-container':[['Fulfill a paid order','customer web orders events worker warehouse']],
  'c4-component':[['Authorize payment','web http checkout payment billing']],
  'c4-code':[['Inspect order items','request handler order line']],
  transformer:[['Encode source tokens','source input self ffn memory cross dffn logits softmax'],['Predict a token','target output mask cross dffn logits softmax']],
  llama:[['Decode a token','input embed norm qkv cache attn res fnorm ffn out final head sample']],
  mixtral:[['Follow expert 2','token gate expert2 mix next']],
  rag:[['Index a document','docs split embed db'],['Answer a question','user input encode retrieve rerank context model check answer']],
  harness:[['Verify an agent edit','human task plan agent policy work tests obs review pr handoff'],['Correct a failure','agent policy work lint review agent']],
  'spec-kit':[['Deliver a feature','owner spec clarify plan tasks analysis code verify gaps review release']],
  factory:[['Update the mixing line twin','sensor0 plc0 gw0 bus ingest twin scene']],
  'factory-method':[['Create a truck','road truck transport']],
  'abstract-factory':[['Create a Windows button','win wb']],
  builder:[['Direct a build','director builder']],
  adapter:[['Adapt a charge','adapter sdk']],
  decorator:[['Wrap the sender','retry wrap sender']],
  facade:[['Request shipment','client facade delivery']],
  proxy:[['Handle a cache miss','proxy real']],
  observer:[['Notify subscribers','subject observer']],
  strategy:[['Request a fare','client context rule']],
  command:[['Run an edit','toolbar history command']],
  state:[['Delegate playback','context state']],
  'chain-of-responsibility':[['Process a request','entry check quota run']],
  plant:[['Update the twin','plc gw bus twin']],
  flow:[['Accept an order','in check yes']],
  web:[['Load data','web api db']]
}

export function pathsFor(d){
  const paths=Object.hasOwn(trails,d.templateId)?trails[d.templateId]:lookup(d.templateId)?.paths||
    (d.templateId?.endsWith('-overview')?[['Follow a request','user client system result']]:[])
  const nodes=new Map(d.model.nodes.map(n=>[n.id,n]))
  const byId=new Map(d.model.edges.map(e=>[e.id,e]))
  const saved=(d.view.walks||[]).flatMap(({label,edges:keys},index)=>{
    const edges=keys.map(id=>byId.get(id))
    if(!edges.length||edges.some(e=>!e))return []
    const steps=[nodes.get(edges[0].source),...edges.map(e=>nodes.get(e.target))]
    return [{label,steps,edges,custom:index}]
  })
  return saved.concat(paths.flatMap(([label,ids])=>{
    if(saved.some(p=>p.label===label))return []
    const steps=ids.split(' ').map(id=>nodes.get(id))
    if(steps.some(n=>!n))return []
    const edges=steps.slice(1).map((n,i)=>d.model.edges.find(e=>e.source===steps[i].id&&e.target===n.id))
    return edges.every(Boolean)?[{label,steps,edges}]:[]
  }))
}

const caption=e=>[e.label||links[e.type],e.protocol===e.label?'':e.protocol].filter(Boolean).join(' · ')
const relatedTypes={
  bucket:['gcs','s3','azure-blob'],queue:['sqs','service-bus','pubsub'],broker:['kafka','sns','event-hubs'],
  twin:['editor-3d','factory'],interface:['hexagonal','adapter']
}
const matchingTopics=[
  [/search|inverted index/i,['elasticsearch','azure-search']],
  [/redis|cache miss/i,['redis','cloudfront']],
  [/image|picture|png/i,['png','svg']],
  [/mesh|modeling|3d scene/i,['editor-3d','glb']],
  [/segment files|source videos|media origin|encoded titles/i,['mp4','netflix-segments']],
  [/parquet|data lake/i,['parquet','databricks-delta']],
  [/sqlite/i,['sqlite']],
  [/transformer|attention|kv cache|llm/i,['transformer','llm-step','local-memory']],
  [/kubernetes|kubelet|pods/i,['kubernetes','aks-pods']],
  [/sql|relational/i,['aurora','spanner']],
  [/audio|sound/i,['wav']],
  [/upload|bucket/i,['s3','gcs','azure-blob']]
]
export function relatedExamples(node,templateId){
  const keywords=node.label+' '+node.technology
  const ids=matchingTopics.flatMap(([re,topics])=>re.test(keywords)?topics:[])
  return [...new Set([...(relatedTypes[node.type]||[]),...ids])]
    .filter(id=>id!==templateId).slice(0,4).map(lookup)
}
const row=(n,sub,number)=>`<button class="module" data-focus="${n.id}">
  <span style="color:${ink(n.type)}">${number||icon(n.type)}</span>
  <span><strong>${esc(n.label)}</strong><small>${esc(sub||n.technology||types[n.type])}</small></span>${icon('arrow',14)}</button>`

// Highlighting is confined to the editor SVG. Exports and document revisions stay unchanged.
export function missingNotes(d){
  if(!lookup(d.templateId)||!d.model.nodes.some(n=>n.type!=='boundary'&&n.notes===undefined))return new Map()
  const starter=createTemplate(d.templateId)
  const references=new Map(starter.model.nodes.map(n=>[n.id,n]))
  const missing=new Map()
  for(const n of d.model.nodes){
    const original=references.get(n.id)
    if(n.type!=='boundary'&&n.notes===undefined&&original?.notes&&['type','label','technology','detail'].every(k=>n[k]===original[k]))missing.set(n.id,original.notes)
  }
  return missing
}
export function createExplorer(root,world,select,openLevel,edit,present,labFor,lab,designPath,completeNotes){
  let documentId,trail
  function update(d,selection,locked){
    if(!root)return
    if(documentId!==d.id){documentId=d.id;trail=null}
    for(const g of world.querySelectorAll('.dim,.lit'))g.classList.remove('dim','lit')
    if(root.hidden||root.parentElement.hidden)return
    if(locked){
      root.innerHTML='<p>Apply or discard the proposed changes to continue exploring.</p>'
      return
    }
    const {nodes,edges}=d.model, byId=new Map(nodes.map(n=>[n.id,n]))
    const t=lookup(d.templateId),paths=pathsFor(d), path=paths.find(p=>p.label===trail)
    const id=selection.length===1?selection[0]:null
    const node=byId.get(id),edge=edges.find(e=>e.id===id)
    const focus=new Set()
    function highlight(e){
      focus.add(e.source);focus.add(e.target);focus.add(e.id)
    }
    function connections(title,related,end){
      if(!related.length)return ''
      return '<h3>'+title+' · '+related.length+'</h3>'+related.map(e=>{
        highlight(e)
        return row(byId.get(e[end]),caption(e))
      }).join('')
    }
    let html=''
    if(node||edge||path){
      html='<div class="bar"><button data-all>'+icon('back',15)+'All modules</button>'+
        (path&&id?'<button data-steps>'+icon('layout',15)+'Back to path</button>':'')+'</div>'
    }
    if(node){
      focus.add(id)
      const parent=byId.get(node.parent)?.label
      html+='<small>'+esc([parent,node.technology||types[node.type]].filter(Boolean).join(' · '))+'</small><h2>'+esc(node.label)+'</h2>'
      if(node.detail)html+='<p>'+esc(node.detail)+'</p>'
      if(node.notes)html+='<div class="notes">'+esc(node.notes)+'</div>'
      html+='<button class="border" data-edit>'+icon('text',15)+(node.notes?'Edit notes':'Add notes')+'</button>'
      if(t?.levels?.[t.level]){
        const next=t.levels[t.level]
        html+=`<button class="journey" data-level="${next.id}">L${t.level+1} · ${esc(next.name)}${icon('arrow',14)}</button>`
      }
      if(node.type==='boundary'){
        html+='<h3>Inside this boundary</h3>'
        for(const n of nodes.filter(n=>n.parent===id)){focus.add(n.id);html+=row(n)}
        for(const e of edges)if(focus.has(e.source)&&focus.has(e.target))highlight(e)
      }else{
        html+=connections('Incoming',edges.filter(e=>e.target===id),'source')
        html+=connections('Outgoing',edges.filter(e=>e.source===id),'target')
        if(focus.size===1)html+='<p>This module has no connections yet.</p>'
        const related=relatedExamples(node,d.templateId)
        if(related.length)html+='<h3>Related examples · new tab</h3>'+related.map(r=>
          `<a class="journey" href="?template=${r.id}" target="_blank" rel="noopener noreferrer">${esc(r.author)} · ${esc(r.title)}${icon('external',14)}</a>`).join('')
      }
    }else if(edge){
      html+='<small>Connection</small><h2>'+esc(caption(edge))+'</h2>'+
        connections('Source',[edge],'source')+connections('Target',[edge],'target')
    }else if(path&&!selection.length){
      path.edges.forEach(highlight)
      html+='<small>Guided path · '+path.steps.length+' steps</small><h2>'+esc(path.label)+'</h2>'+
        '<p>Select a step to see its other connections.</p><button class="primary" data-play>'+icon('play',15)+'Play this path</button>'+
        '<button data-design>'+icon('text',15)+(path.custom===undefined?'Copy and edit':'Edit path')+'</button>'+
        path.steps.map((n,i)=>row(n,path.edges[i]?'→ '+caption(path.edges[i]):'End of path',i+1)).join('')
    }else{
      html+='<h2>'+esc(d.model.title)+'</h2><p>'+esc(t?.description||'Select a module to follow its connections on the canvas.')+'</p>'
      const count=missingNotes(d).size
      if(count)html+='<button class="border wide" data-fill-notes>'+icon('info',15)+'Add starter notes to '+count+(count===1?' module':' modules')+'</button>'
      const tool=labFor?.(t)
      if(tool)html+=`<button data-lab="${tool.id}" class="primary wide">${icon(tool.icon)}${tool.label}</button>`
      if(t?.levels)html+='<h3>Architecture levels</h3>'+t.levels.map((l,i)=>
        `<button class="explore-level ${l.id===t.id?'active':''}" data-level="${l.id}" aria-pressed="${l.id===t.id}"><b>L${i+1}</b>${esc(l.name)}${icon(l.id===t.id?'check':'arrow',14)}</button>`).join('')
      if(edges.length)html+='<div class="bar"><h3>Follow a path</h3><span class="fill"></span><button data-design>'+icon('plus',14)+'Design a path</button></div>'
      if(paths.length)html+=paths.map((p,i)=>
        `<button class="journey" data-path="${i}">${icon('layout',16)}${esc(p.label)}${icon('arrow',14)}</button>`).join('')
      html+='<h3>All modules · '+nodes.filter(n=>n.type!=='boundary').length+'</h3>'
      for(const n of nodes.filter(n=>!n.parent)){
        if(n.type!=='boundary'){html+=row(n);continue}
        const children=nodes.filter(c=>c.parent===n.id)
        html+='<details><summary>'+esc(n.label)+' · '+children.length+'</summary>'+children.map(c=>row(c)).join('')+'</details>'
      }
    }
    if(focus.size){
      for(const g of world.querySelectorAll('[data-id]')){
        const key=g.dataset.id
        if(!focus.has(key))g.classList.add('dim')
        else if(!byId.has(key))g.classList.add('lit')
      }
    }
    if(root.innerHTML!==html){root.innerHTML=html;root.scrollTop=0}
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.hasAttribute('data-fill-notes'))return completeNotes(missingNotes(d))
      if(b.dataset.lab)return lab(b.dataset.lab)
      if(b.hasAttribute('data-play')&&path)return present?.([],path.label,path)
      if(b.hasAttribute('data-design'))return designPath(path)
      if(b.hasAttribute('data-edit'))return edit(id)
      if(b.dataset.level)return b.dataset.level!==d.templateId&&openLevel(b.dataset.level)
      if(b.hasAttribute('data-all'))trail=null
      if(b.hasAttribute('data-path'))trail=paths[Number(b.dataset.path)].label
      select(b.dataset.focus)
    }
  }
  return {update}
}
