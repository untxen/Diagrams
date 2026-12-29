import {check,validate,uid} from './model.js?v=0.4.0'
import {templateStore} from './library.js?v=0.4.0'
import {fileName} from './transfer.js?v=0.4.0'
import {readPlan} from './rack-lab.js?v=0.4.0'
import {zip,readZip} from './delivery-zip.js?v=0.4.0'

const format='diagrams.workspace/v1'
const draftKey='mermaid.drafts',templatesKey='template.library.v1'
const stringify=value=>JSON.stringify(value,null,2)
const safeId=s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(s)
const parse=(s,otherwise)=>s===null?otherwise:JSON.parse(s)
const plural=(n,name)=>n+' '+name+(n===1?'':'s')
function summary({documents,drafts,personal,racks},versions){
  return [plural(documents.length,'diagram'),plural(versions,'version'),plural(drafts.length,'Mermaid draft'),
    plural(personal.length,'personal template'),plural(racks.length,'rack plan')].join(', ')
}
function draftData({chart,name,theme,source},id){
  check(safeId(chart)&&typeof name==='string'&&name.length<=100&&typeof source==='string'&&source.length<=50000&&
    ['default','forest','dark','neutral'].includes(theme),'Invalid chart data in the workspace.')
  return {id,name,chart,theme,source}
}
function versionData({name,date,document},id,nextId){
  check(typeof name==='string'&&name.length<=80&&Number.isSafeInteger(date)&&validate(document).id===id,'Invalid named version.')
  return {name,date,document:{...document,id:nextId}}
}

// Explicitly enumerate document data. Connection state, browser preferences,
// access credentials and the rest of the origin's storage never enter the ZIP.
export function makeBackup({current,storage,readLibrary,seriesId}){
  const files=new Map(),templates=templateStore(storage).read()
  const meta={format,documents:[],drafts:[],personal:[],favorites:templates.favorites,racks:[]}
  const index=readLibrary(),active=index.find(d=>d.id===current.id)
  if(!active)index.unshift({id:current.id,seriesId})
  let versions=0
  for(const [i,row] of index.entries()){
    const doc=validate(row.id===current.id?current:parse(storage.read('doc.'+row.id)))
    check(doc.id===row.id,'Document index mismatch.')
    const file='Diagrams/'+fileName((i+1)+' '+doc.model.title,'diagram.json')
    const entry={file,series:row.seriesId||row.id}
    files.set(file,stringify(doc))
    const history=parse(storage.read('history.'+row.id),[])
    if(history.length){
      entry.history='Versions/'+(i+1)+'.json'
      files.set(entry.history,stringify(history.map(h=>versionData(h,doc.id,doc.id))))
      versions+=history.length
    }
    meta.documents.push(entry)
  }
  for(const [i,d] of templates.personal.entries()){
    const file='Templates/'+fileName((i+1)+' '+d.model.title,'diagram.json')
    files.set(file,stringify(d));meta.personal.push(file)
  }
  for(const [i,raw] of parse(storage.read(draftKey),[]).entries()){
    const {name,chart,source,theme}=draftData(raw,raw.id)
    const file='Mermaid/'+fileName((i+1)+' '+name,'mmd')
    files.set(file,source)
    meta.drafts.push({name,chart,theme,file})
  }
  for(const name of ['R12','R28','custom']){
    const raw=storage.read('rack.'+name)
    if(!raw)continue
    const file='Racks/'+name+'.rack.json'
    files.set(file,stringify(readPlan(JSON.parse(raw))))
    meta.racks.push(file)
  }
  files.set('workspace.json',stringify(meta))
  const blob=zip(files)
  check(blob.size<=32*1024*1024&&files.size<=10000,'This workspace is too large for one backup. Export documents separately.')
  return {blob,summary:summary(meta,versions)}
}

export function previewBackup(buffer){
  const files=readZip(buffer)
  const read=file=>{
    check(files.has(file),'Missing file in the Diagrams backup.')
    const data=files.get(file);files.delete(file)
    return data
  }
  const meta=JSON.parse(read('workspace.json'))
  check(meta?.format===format&&['documents','personal','drafts','favorites','racks'].every(key=>Array.isArray(meta[key])),'Invalid workspace backup.')
  const added=[],writes=new Map(),series=new Map(),templates=new Map(),personal=[]
  let versions=0
  for(const row of meta.documents){
    const doc=validate(JSON.parse(read(row.file))),id=uid('d')
    check(safeId(row.series),'Invalid level grouping.')
    if(!series.has(row.series))series.set(row.series,id)
    added.push({id,title:doc.model.title,templateId:doc.templateId,seriesId:series.get(row.series)})
    writes.set('doc.'+id,JSON.stringify({...doc,id}))
    if(row.history){
      const history=JSON.parse(read(row.history)).map(item=>versionData(item,doc.id,id))
      versions+=history.length
      writes.set('history.'+id,JSON.stringify(history))
    }
  }
  for(const path of meta.personal){
    const d=validate(JSON.parse(read(path))),id=uid('d')
    templates.set('personal:'+d.id,'personal:'+id)
    personal.push({...d,id})
  }
  const favorites=meta.favorites.map(key=>{
    check(typeof key==='string'&&/^(diagrams|mermaid|personal):[a-z][a-z0-9_-]{0,47}$/.test(key),'Invalid favorite.')
    return key.startsWith('personal:')?templates.get(key):key
  }).filter(Boolean)
  const drafts=meta.drafts.map(d=>draftData({...d,source:read(d.file)},uid('m')))
  const racks=meta.racks.map(file=>readPlan(JSON.parse(read(file))))
  check(files.size===0&&added.length,'Unexpected or missing backup files.')
  return {summary:summary(meta,versions),apply(storage){
    const planned=new Map(writes)
    for(const key of planned.keys())check(storage.read(key)===null,'This copy is already restored.')
    let skipped=0
    for(const plan of racks){
      const key='rack.'+plan.rack
      if(storage.read(key)===null)planned.set(key,JSON.stringify(plan))
      else skipped++
    }
    if(drafts.length)planned.set(draftKey,JSON.stringify([...drafts,...parse(storage.read(draftKey),[])]))
    if(personal.length||favorites.length){
      const saved=templateStore(storage).read()
      planned.set(templatesKey,JSON.stringify({personal:[...personal,...saved.personal],favorites:[...new Set([...favorites,...saved.favorites])]}))
    }
    planned.set('index',JSON.stringify([...added,...parse(storage.read('index'),[])]))
    const done=[]
    for(const [key,value] of planned){
      const before=storage.read(key)
      if(!storage.set(key,value)){
        for(const [k,old] of done.reverse())old===null?storage.remove(k):storage.set(k,old)
        throw Error('Not enough browser storage. Nothing was imported.')
      }
      done.push([key,before])
    }
    return skipped
  }}
}
