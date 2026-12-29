// Deterministic queries over the current graph. No provider, network or edits.
import {isModule,shortestPath,impact,analyze} from './analysis.js?v=0.6.0'
import {types,links} from './model.js?v=0.6.0'
import {pathsFor} from './explore.js?v=0.6.0'

const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase()
const list=names=>names.slice(0,8).join(', ')+(names.length>8?' and '+(names.length-8)+' more':'')
export function localQuestion(d,text,selection=[]){
  const modules=d.model.nodes.filter(isModule)
  const {edges}=d.model
  const byId=new Map(modules.map(n=>[n.id,n]))
  const name=id=>byId.get(id).label
  const active=selection.map(id=>byId.get(id)).filter(Boolean)
  const input=text.trim().replace(/^\/|[?.!]$/g,'').trim()
  const resolve=raw=>{
    const term=key(raw)
    if(['this','selection','selected'].includes(term)&&active.length===1)return active[0]
    const direct=byId.get(term)
    if(direct)return direct
    const exact=modules.filter(n=>key(n.label)===term)
    const matches=exact.length?exact:modules.filter(n=>key(n.label).includes(term)||key(n.technology)===term)
    if(matches.length===1)return matches[0]
    if(matches.length)throw Error('More than one match. Try a module ID such as '+list(matches.map(n=>n.id))+'.')
    throw Error('Could not find “'+raw+'”. Try the module name or select it and type “Explain this”.')
  }
  if(/^(?:help|commands)$/i.test(input)){
    const first=modules[0]?.label||'API'
    const sample=edges[0]
    return {answer:[
      'Local commands use the open diagram.',
      'Explain '+first,
      'Impact of '+first,
      sample?'Play from '+name(sample.source)+' to '+name(sample.target):'Play',
      'Check diagram',
      'Open YouTube',
      'Find desktop',
      'Web → API → Database creates a diagram.',
      '+ API → Cache adds a branch for review.'
    ].join('\n')}
  }
  if(/^(?:check|review)(?: diagram| this)?$/i.test(input)){
    const r=analyze(d),c=r.counts
    return {review:true,answer:[
      c.modules+' modules · '+c.connections+' connections · '+c.boundaries+' boundaries',
      r.isolated.length?'Isolated modules · '+list(r.isolated.map(name)):null,
      r.unlabeled.length?r.unlabeled.length+' unlabeled connections':null,
      r.cycles.length?r.cycles.length+' groups with cycles':null,
      r.overlaps.length?r.overlaps.length+' overlaps':null,
      ...r.suggestions.map(s=>s.message)
    ].filter(Boolean).join('\n')}
  }
  if(/^play$/i.test(input))return {play:true,ids:[],answer:'Opening the flow player.'}
  const route=input.match(/^(path|route|trace|play)(?: from)?\s+(.+?)\s*(?:\s+to\s+|→|->)\s*(.+)$/i)
  if(route){
    const from=resolve(route[2]),to=resolve(route[3])
    const path=shortestPath(d,from.id,to.id)
    if(!path)return {answer:'No directed path leads from '+from.label+' to '+to.label+'.'+(shortestPath(d,to.id,from.id)?' Try the reverse direction.':'')}
    if(!path.edges.length)return {answer:'The source and destination are the same module.'}
    const messages=new Map(edges.map(e=>[e.id,e]))
    const steps=path.edges.map((id,i)=>{
      const e=messages.get(id)
      return (i+1)+'. '+name(e.source)+' → '+name(e.target)+' · '+(e.label||e.protocol||links[e.type])
    })
    return {answer:steps.join('\n'),ids:path.nodes,play:key(route[1])==='play',route:true,title:from.label+' → '+to.label}
  }
  if(/(?:→|->)/.test(input))return null
  const query=input.match(/^(explain|what is|describe|impact(?: of)?|what depends on|who calls)\s+(.+)$/i)
  if(query){
    const item=resolve(query[2]),mode=key(query[1])
    const base={ids:[item.id],module:true}
    if(mode.startsWith('impact')||mode==='what depends on'){
      const {upstream,downstream}=impact(d,item.id)
      const reach=group=>list(group.map(n=>name(n.id)))||'None'
      return {...base,answer:item.label+'\nUpstream · '+reach(upstream)+'\nDownstream · '+reach(downstream)+'\nReachability follows arrow directions.'}
    }
    const before=edges.filter(e=>e.target===item.id),after=edges.filter(e=>e.source===item.id)
    const incoming=list(before.map(e=>name(e.source)+' ('+(e.label||links[e.type])+')'))||'None'
    if(mode==='who calls')return {...base,answer:'Incoming to '+item.label+' · '+incoming}
    return {...base,answer:[
      item.label+' · '+(item.technology||types[item.type]),item.detail,item.notes,
      'Incoming · '+incoming,'Outgoing · '+(list(after.map(e=>name(e.target)))||'None')
    ].filter(Boolean).join('\n')}
  }
  if(/^play /i.test(input)){
    const path=pathsFor(d).find(p=>key(p.label)===key(input.slice(5)))
    if(path)return {answer:path.label,play:true,path,ids:[],title:path.label}
  }
  return null
}
