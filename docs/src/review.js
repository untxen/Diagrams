import {analyze,impact,isModule,shortestPath} from './analysis.js?v=0.4.0'
import {icon,esc,ink} from './draw.js?v=0.4.0'
import {links,types} from './model.js?v=0.4.0'

const count=(n,unit)=>n+' '+unit+(n===1?'':'s')
const caption=e=>[e.label.trim()||links[e.type],e.label.trim().toLowerCase()===e.protocol.trim().toLowerCase()?'':e.protocol.trim()].filter(Boolean).join(' · ')
const focus=(ids,label='Focus')=>`<button class="border" data-focus="${ids.join(',')}" title="Fit highlighted items to the canvas">${icon('fit',15)}${label}</button>`
const control=(key,id,label,name)=>`<button data-${key}="${id}" class="rv-icon" title="${esc(label)}" aria-label="${esc(label)}">${icon(name,16)}</button>`

// Keep native selects and mode controls mounted across canvas renders. No
// analysis action changes the selection unless the user opens Explore.
export function createReview(root,{highlight,edit,inspect,present}){
  const $=selector=>root.querySelector(selector)
  const all=selector=>root.querySelectorAll(selector)
  root.innerHTML=`
    <p data-locked hidden>Apply or discard the proposed changes to continue reviewing.</p>
    <div class="rv-head">
      <div class="bar"><h2>Diagram review</h2><span class="fill"></span>
        <button data-clear title="Clear canvas highlight" disabled>${icon('close',14)}Clear</button>
      </div>
      <small data-counts></small>
      <div role="group" aria-label="Review tools" class="rv-modes">
        <button data-mode="path">${icon('horizontal',16)}Path</button>
        <button data-mode="impact">${icon('broker',16)}Impact</button>
        <button data-mode="checks">${icon('check',16)}Checks</button>
      </div>
    </div>
    <div class="rv-body">
      <div data-query>
        <div class="bar"><h3 data-method></h3><span class="fill"></span><button data-use hidden></button></div>
        <div class="rv-ends">
          <label>From<select name="from"></select></label>
          <label>To<select name="to"></select></label>
          <button class="border" data-swap title="Swap endpoints" aria-label="Swap endpoints">${icon('gateway',18)}</button>
        </div>
        <div data-impact>
          <select name="origin" aria-label="Impact origin"></select>
          <div class="rv-dir" role="group" aria-label="Follow arrows">
            <button data-direction="downstream"></button><button data-direction="upstream"></button>
          </div>
          <label class="inline"><input name="direct" type="checkbox">Direct connections only</label>
        </div>
      </div>
      <div data-results></div>
    </div>`
  const body=$('.rv-body'),results=$('[data-results]'),fields=new Map()
  for(const select of all('select'))fields.set(select.name,select)
  let doc,revision,report,modules,byId,edges,duplicates,selected=[],query={},path,marked=[]
  let mode='path',direction='downstream',expanded,panels,painting=false,previousOptions

  function reset(){
    doc=null
    mode='path'
    direction='downstream'
    query={}
    marked=[]
    expanded=null
    $('[name=direct]').checked=false
    body.scrollTop=0
  }
  function send(fit=false){
    if(painting)return
    painting=true
    try{highlight(marked,fit)}finally{painting=false}
  }
  function mark(ids,button){
    marked=ids
    $('[data-clear]').disabled=!ids.length
    $('.rv-current')?.classList.remove('rv-current')
    button?.classList.add('rv-current')
  }
  function name(id){
    const n=byId.get(id)
    return n.label.trim()+(duplicates.has(id)?' · '+id:'')
  }
  function description(n){
    return [byId.get(n.parent)?.label,n.technology.trim()||types[n.type]].filter(Boolean).join(' · ')
  }
  function connected(ids){
    const set=new Set(ids)
    return [...ids,...doc.model.edges.filter(e=>set.has(e.source)&&set.has(e.target)).map(e=>e.id)]
  }
  function endpoints(selection){
    const edge=selection.length===1&&edges.get(selection[0])
    if(edge)return [edge.source,edge.target]
    const ids=selection.filter(id=>byId.has(id)&&isModule(byId.get(id)))
    return ids.length<=2?ids:[]
  }
  function load(d,selection){
    if(doc?.id!==d.id)reset()
    doc=d
    revision=d.revision
    report=analyze(d)
    modules=d.model.nodes.filter(isModule)
    byId=new Map(d.model.nodes.map(n=>[n.id,n]))
    edges=new Map(d.model.edges.map(e=>[e.id,e]))
    duplicates=new Set(report.duplicates.flat())
    const c=report.counts
    $('[data-counts]').textContent=[count(c.modules,'module'),count(c.connections,'connection'),count(c.components,'group')].join(' · ')
    $('[data-counts]').title=`Groups ignore arrow direction. Each isolated module counts as one group. Excludes ${c.boundaries===1?'1 boundary':c.boundaries+' boundaries'} and ${count(c.notes,'note')}.`
    if(!modules.length){
      query={}
      return
    }
    // Start from the selection or an entry point, with a reachable destination
    // when possible. Keep both choices through unrelated edits and layout changes.
    const selected=endpoints(selection)
    const valid=id=>byId.has(id)&&isModule(byId.get(id))
    const sources=new Set(d.model.edges.map(e=>e.source)),targets=new Set(d.model.edges.map(e=>e.target))
    if(!valid(query.from))query.from=selected[0]||modules.find(n=>sources.has(n.id)&&!targets.has(n.id))?.id||d.model.edges[0]?.source||modules[0].id
    if(!valid(query.to))query.to=selected[1]||impact(d,query.from).downstream.at(-1)?.id||modules.find(n=>n.id!==query.from)?.id||query.from
    if(!valid(query.origin))query.origin=query.from
    const options=modules.map(n=>`<option value="${n.id}">${esc(name(n.id))}</option>`).join('')
    if(options!==previousOptions){
      for(const select of fields.values())select.innerHTML=options
      previousOptions=options
    }
  }

  function item(id,{step,hops}={}){
    const e=edges.get(id),n=byId.get(id)
    const label=e?name(e.source)+' → '+name(e.target):name(id)
    const sub=e?caption(e):description(n)
    const trace=hops!==undefined
    const ids=e?[e.source,e.id,e.target]:[id]
    const action=trace?`data-trace="${id}" title="Trace shortest path"`:`data-focus="${ids.join(',')}" title="Focus on canvas"`
    return `<div class="rv-entry"><button class="rv-item" ${action}>
      ${step?`<span class="rv-step">${step}</span>`:`<span class="rv-glyph" style="color:${e?'var(--purple)':ink(n.type)}">${icon(e?'horizontal':n.type,16)}</span>`}
      <span><strong>${esc(label)}</strong><small>${trace?count(hops,'hop')+' · ':''}${esc(sub)}</small></span>
      ${trace?icon('arrow',14):''}</button>
      ${mode==='checks'?control('edit',id,'Edit '+label,'text'):''}
      ${control('inspect',id,'Explore '+label,'info')}</div>`
  }
  function route(){
    path=shortestPath(doc,query.from,query.to)
    if(!path){
      const reverse=shortestPath(doc,query.to,query.from)
      return `<div class="rv-empty" role="status"><strong>No directed path</strong>
        <p>${reverse?'A path exists in reverse. Swap the endpoints to follow it.':'These modules cannot reach each other by following the arrows.'}</p>
        ${reverse?`<button data-swap class="border">${icon('gateway',15)}Follow reverse path</button>`:''}</div>`
    }
    const {nodes,edges:steps}=path,ids=[...nodes,...steps]
    mark(ids)
    return `<div class="rv-tools"><strong role="status">${count(steps.length,'hop')}</strong>${focus(ids)}
      ${present&&steps.length?`<button data-present class="primary">${icon('start',14)}Present</button>`:''}</div>
      ${steps.length?'':'<p>Start and end are the same module.</p>'}
      <ol class="rv-route">${nodes.map((id,i)=>{
        const e=edges.get(steps[i])
        return `<li>${item(id,{step:i+1})}${e?`<button class="rv-hop" data-focus="${e.source},${e.id},${e.target}" title="Focus connection">
          ${icon('back',15)}<span>${esc(caption(e))}</span></button>`:''}</li>`
      }).join('')}</ol>`
  }
  function reach(){
    const {origin}=query,direct=$('[name=direct]').checked
    const found=impact(doc,origin)
    for(const key of ['downstream','upstream']){
      const button=$(`[data-direction="${key}"]`)
      if(direct)found[key]=found[key].filter(m=>m.hops===1)
      button.textContent=(key==='downstream'?'Downstream':'Upstream')+' · '+found[key].length
      button.setAttribute('aria-pressed',String(direction===key))
    }
    const list=found[direction],out=direction==='downstream'
    const ids=[origin,...list.map(n=>n.id)]
    const targets=direct?[...ids,...doc.model.edges.filter(e=>(out?e.source:e.target)===origin).map(e=>e.id)]:connected(ids)
    mark(targets)
    const label=out?'outgoing':'incoming'
    return `<div class="rv-tools"><strong role="status">${count(list.length,'module')}</strong>${focus(targets)}</div>
      <p>${list.length?`Following ${label} arrows. Choose a module to trace the shortest path.`:`This module has no ${label} arrows.`}</p>
      ${list.map(({id,hops})=>item(id,{hops})).join('')}`
  }

  // Populate findings on expansion so large diagrams don't build hundreds of
  // hidden buttons. Reuse the expanded categories when an edit fixes a finding.
  function checks(){
    const rows=ids=>ids.map(id=>item(id)).join('')
    const groups=(sets,withEdges)=>sets.map(ids=>`<div class="rv-group">
      ${focus(withEdges?connected(ids):ids,'Focus group · '+ids.length)}${rows(ids)}</div>`).join('')
    const {cycles,isolated,duplicates,unlabeled,overlaps,suggestions,components}=report
    panels=new Map()
    function panel(key,label,items,hint,contents){
      panels.set(key,{label,size:items.length,render:()=>`<p>${hint}</p>`+contents()})
    }
    if(doc.model.kind.startsWith('c4-'))panel('c4','C4 suggestions',suggestions,'Review the level of detail for this view.',
      ()=>suggestions.map(t=>`<div class="rv-group"><strong>${esc(t.message)}</strong>${rows(t.ids)}</div>`).join(''))
    panel('overlaps','Overlapping boxes',overlaps,'Module or note boxes intersect. Drag them apart or arrange unpinned modules.',()=>groups(overlaps,false))
    panel('unlabeled','Unlabeled connections',unlabeled,'These arrows have no label. Describe what travels between the modules if it helps explain the flow.',()=>rows(unlabeled))
    panel('duplicates','Repeated names',duplicates,'Names match after ignoring case and extra spaces. Use the IDs to tell modules apart.',()=>groups(duplicates,false))
    panel('cycles','Cycle groups',cycles,'Each module can reach every other in its group. Feedback loops can be intentional.',()=>groups(cycles,true))
    panel('isolated','Isolated modules',isolated,'These modules have no connections. Some may be reserved for later.',()=>rows(isolated))
    if(components.length>1){
      const linked=components.filter(g=>g.length>1)
      if(linked.length)panel('groups','Groups with connections',linked,'These groups have no links to each other. Isolated modules are listed separately.',()=>groups(linked,true))
    }
    if(!expanded){
      expanded=new Set()
      const first=[...panels].find(([,p])=>p.size)
      if(first&&first[1].size<=5)expanded.add(first[0])
    }
    return [...panels].map(([key,p])=>{
      if(!p.size)return `<div class="rv-zero">${p.label}<span>0</span></div>`
      const open=expanded.has(key)
      return `<details data-check="${key}" ${open?'open':''}><summary>${p.label}<span>${p.size}</span></summary>
        <div>${open?p.render():''}</div></details>`
    }).join('')
  }
  root.addEventListener('toggle',({target})=>{
    const key=target.dataset.check
    if(!key||!expanded||!root.contains(target))return
    if(target.open){
      expanded.add(key)
      if(!target.lastElementChild.childElementCount)target.lastElementChild.innerHTML=panels.get(key).render()
    }else expanded.delete(key)
  },true)

  function selectionButton(){
    const button=$('[data-use]')
    button.hidden=!selected.length||selected.length>(mode==='path'?2:1)
    const text=selected.length===2?'Use selection':mode==='impact'?'Use selected module':'Start at selection'
    if(button.textContent!==text)button.textContent=text
  }
  function render(){
    mark([])
    path=null
    for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
    $('[data-query]').hidden=mode==='checks'||!modules.length
    $('.rv-ends').hidden=mode!=='path'
    $('[data-impact]').hidden=mode!=='impact'
    $('[data-method]').textContent=mode==='path'?'Shortest path':'Impact by direction'
    for(const [key,select] of fields){
      if(select.value!==query[key])select.value=query[key]||''
      select.title=query[key]?name(query[key]):''
    }
    selectionButton()
    if(!doc.model.nodes.length)results.innerHTML='<p>Add a module to review the diagram.</p>'
    else if(mode==='checks')results.innerHTML=checks()
    else if(!modules.length)results.innerHTML='<p>Add a module to follow connections. Notes and boundaries have no arrows.</p>'
    else results.innerHTML=mode==='path'?route():reach()
  }
  function update(d,selection,locked){
    if(root.hidden||root.parentElement?.hidden)return
    $('[data-locked]').hidden=!locked
    $('.rv-head').hidden=body.hidden=locked
    if(locked)return
    const changed=d!==doc||revision!==d.revision
    if(changed)load(d,selection)
    selected=endpoints(selection)
    if(changed)render()
    else selectionButton()
    send()
  }
  function changeMode(next){
    mode=next
    body.scrollTop=0
  }
  root.addEventListener('change',({target})=>{
    if(body.hidden)return
    if(fields.has(target.name))query[target.name]=target.value
    else if(target.name!=='direct')return
    render()
    send()
  })
  root.addEventListener('keydown',e=>{
    // Keep arrow keys and type-ahead inside the panel, away from canvas tools.
    if(!e.ctrlKey&&!e.metaKey&&e.key!=='Escape')e.stopPropagation()
  })
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b||body.hidden)return
    const a=b.dataset
    if(a.edit)return edit(a.edit)
    if(a.inspect)return inspect(a.inspect)
    if(a.focus){mark(a.focus.split(','),b);return send(true)}
    if('clear' in a){mark([]);return send()}
    if('present' in a)return present(path.nodes,name(query.from)+' → '+name(query.to))
    if(a.mode)changeMode(a.mode)
    else if(a.direction)direction=a.direction
    else if('swap' in a)[query.from,query.to]=[query.to,query.from]
    else if('use' in a){
      if(mode==='impact')query.origin=selected[0]
      else{
        query.from=selected[0]
        if(selected.length===2)query.to=selected[1]
      }
    }else if(a.trace){
      [query.from,query.to]=direction==='downstream'?[query.origin,a.trace]:[a.trace,query.origin]
      changeMode('path')
    }else return
    render()
    send()
    if(a.trace||!b.isConnected)fields.get('from').focus()
  })
  return {update,reset}
}
