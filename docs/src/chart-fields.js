// Each helper is an insertion into the original source. Leave existing
// comments, indentation, front matter and hand-authored statements alone.
import {check} from './model.js?v=0.4.0'

const text=(name,label,value='',extras={})=>({name,label,type:'text',value,...extras})
const number=(name,label,value,min=0,max=1e9,step='any')=>text(name,label,String(value),{type:'number',min,max,step})
function select(name,label,options,value){
  const choices=options.map(o=>Array.isArray(o)?o:[o,o])
  return text(name,label,value??choices[0]?.[0]??'',{type:'select',options:choices})
}
const optional={optional:true}
const full={full:true}
const form=(label,fields,emit)=>({label:'Add '+label,fields,emit})
const list=(source,re)=>[...new Set(Array.from(source.matchAll(re),m=>m[1]).filter(Boolean))]
const words=s=>new Set(s.match(/[a-z_]\w*/gi)||[])
const pad=n=>String(n).padStart(2,'0')
const active=line=>line.trim()&&!line.trimStart().startsWith('%%')
function id(value){
  check(/^[A-Za-z_]\w*$/.test(value)&&!/^(?:end|class|click|style|subgraph|direction)$/.test(value),
    'Use a name starting with a letter, followed by letters, numbers or underscores.')
  return value
}
function plain(value,invalid=/[";:{}[\]|]/){
  check(!invalid.test(value),'Remove syntax characters from the label.')
  return value
}
const quoted=value=>'"'+plain(value,/["\\]/)+'"'
const label=value=>'"'+value.replace(/["#&|%\\\x60;{}[\]]/g,c=>'#'+c.charCodeAt(0)+';')+'"'
function numericSeries(raw,count){
  const values=raw.split(',').map(x=>x.trim())
  check(values.length===count&&values.every(x=>/^-?(?:\d+|\d*\.\d+)$/.test(x)&&Number.isFinite(+x)),
    'Enter '+count+' numbers separated by commas, one per category.')
  return values.map(Number).join(', ')
}
function clock(raw,delta=0){
  const m=raw.match(/^(\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?$/)
  check(m&&+m[1]<24&&+m[2]<60&&+(m[3]||0)<60,'Use a clock time such as 09:00:00.125.')
  const ms=((+m[1]*60 + +m[2])*60+Number(m[3]||0))*1000+Number((m[4]||'').padEnd(3,'0'))+delta
  check(ms<86400000&&Number.isInteger(ms),'Keep this interval within a single day, using whole milliseconds.')
  return new Date(ms).toISOString().slice(11,23)
}

function builder(starter,source){
  const kind=starter.id,lines=source.split(/\r?\n/),eol=source.includes('\r\n')?'\r\n':'\n'
  const body=lines.filter(active).join('\n'),ids=words(body)
  const free=prefix=>{
    let i=1
    while(ids.has(prefix+i))i++
    return prefix+i
  }
  const unique=value=>{check(!ids.has(id(value)),'Choose an unused name.');return value}
  const next=(start,test)=>{
    for(let i=start+1;i<lines.length;i++)if(active(lines[i])&&test(lines[i]))return i
    return lines.length
  }
  function extend(original,...rows){
    return original+(original.endsWith('\n')?'':eol)+rows.join(eol)+(original.endsWith('\n')?eol:'')
  }
  const append=(...rows)=>extend(source,...rows)
  function insert(index,...rows){
    if(index>=lines.length||index<0)return append(...rows)
    const at=lines.slice(0,index).reduce((n,line)=>n+line.length+eol.length,0)
    return source.slice(0,at)+rows.join(eol)+eol+source.slice(at)
  }
  const sections=Array.from(body.matchAll(/^\s*section[ \t]+(.+)$/gmi),m=>m[1].trim())
  const section=text('section','Section',sections.at(-1)||'',{list:[...new Set(sections)],...optional})
  const inSection=(name,row)=>{
    if(!name)return append(row)
    plain(name)
    const at=lines.findLastIndex(l=>l.trim()==='section '+name)
    return at<0?append('  section '+name,row):insert(next(at,l=>/^\s*section\s/i.test(l)),row)
  }
  const name=(value='New item',title='Name')=>text('name',title,value,full)
  const from=(names,required=false)=>text('from','From',names.at(-1)||'',{list:names,optional:!required})
  const link=(v,to)=>v.from?['  '+id(v.from)+' --> '+to]:[]
  const flowIds=list(body,/(?:^|[ \t>])([A-Za-z_]\w*)[ \t]*(?=[\[({])/gm)

  if(kind==='gantt'||kind==='timing'){
    const format=body.match(/^\s*dateFormat\s+(\S+)/mi)?.[1]
    const timing=format==='HH:mm:ss.SSS'||!format&&kind==='timing'
    if(timing){
      const last=list(body,/\b(\d\d:\d\d:\d\d\.\d{3})\b/g).at(-1)||'09:00:00.000'
      return form('interval',[name('Send response','Action'),section,
        text('start','Start time',last,{type:'time',step:'0.001'}),number('duration','Duration (ms)',25,1,86399999,1)],v=>{
        check(format==='HH:mm:ss.SSS','Use dateFormat HH:mm:ss.SSS for millisecond intervals.')
        return inSection(v.section,'  '+plain(v.name)+' :'+free('interval')+', '+clock(v.start)+', '+clock(v.start,+v.duration))
      })
    }
    const tasks=new Map([['','On date']])
    for(const line of lines.filter(active)){
      const m=line.match(/^\s*([^:]+?)\s*:\s*(?:(?:crit|active|done|milestone|vert)\s*,\s*)*([A-Za-z_]\w*)\s*,\s*[^,]+,/i)
      if(m)tasks.set(m[2],'After '+m[1].trim())
    }
    const date=list(body,/\b(\d{4}-\d\d-\d\d)\b/g).sort().at(-1)||'2027-01-01'
    return form('task',[name('Release review','Task'),section,
      select('status','Status',[['','Planned'],['active','Active'],['done','Done'],['crit','Critical'],['milestone','Milestone']]),
      select('after','Start',[...tasks]),text('start','Start date',date,{type:'date'}),
      number('duration','Duration',2,1,10000,1),
      select('unit','Unit',[['d','Days'],['w','Weeks'],['h','Hours'],['m','Minutes']])],v=>{
      check(!format||format==='YYYY-MM-DD','Set dateFormat YYYY-MM-DD or HH:mm:ss.SSS before adding a task.')
      if(!v.after){
        const time=Date.parse(v.start+'T00:00:00Z')
        check(Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===v.start,'Pick a valid start date.')
      }
      const duration=v.status==='milestone'?'0d':v.duration+v.unit
      return inSection(v.section,'  '+plain(v.name)+' :'+[v.status,free('task'),v.after?'after '+v.after:v.start,duration].filter(Boolean).join(', '))
    })
  }
  if(kind==='timeline'){
    const periods=list(body,/^[ \t]*([^:\n]+?)[ \t]*:/gm).map(x=>x.trim()).filter(Boolean)
    return form('event',[name('Review results','Event'),section,text('period','Period','Next phase',{list:periods})],v=>{
      const start=v.section?lines.findLastIndex(l=>l.trim()==='section '+v.section):-1
      const end=next(start,l=>/^\s*section\s/i.test(l))
      const period=plain(v.period),event=plain(v.name)
      if(!v.section||start>=0)for(let i=start+1;i<end;i++){
        if(!active(lines[i])||!lines[i].includes(':')||lines[i].split(':')[0].trim()!==period)continue
        const pad=' '.repeat(lines[i].indexOf(':'))
        return insert(next(i,l=>!l.trim().startsWith(':')),pad+': '+event)
      }
      return inSection(v.section,'    '+period+' : '+event)
    })
  }
  if(kind==='journey'){
    const people=list(body,/:\s*\d\s*:\s*([^\n]+)/g)
    return form('action',[name('Review results','Action'),section,number('score','Score (1–5)',4,1,5,1),
      text('actor','Participant',people.at(-1)||'Customer',{list:people})],
    v=>inSection(v.section,'    '+plain(v.name)+': '+v.score+': '+plain(v.actor)))
  }
  if(kind==='sequence'||kind==='zen'){
    const people=[...new Set([...list(body,/^\s*(?:participant|actor)\s+([A-Za-z_]\w*)/gm),
      ...list(body,/^\s*([A-Za-z_]\w*)\s*--?>/gm),...list(body,/--?>>?[-+]?([A-Za-z_]\w*)\s*:/g)])]
    const fields=[text('from','From',people[0]||'Client',{list:people}),text('to','To',people[1]||'Server',{list:people}),
      name('Confirm change','Message')]
    if(kind==='sequence')fields.push(select('arrow','Message type',[['->>','Call'],['-->>','Reply'],['-)','Async'],['--x','Lost']]))
    return form('message',fields,v=>append('  '+id(v.from)+(v.arrow||'->')+id(v.to)+': '+plain(v.name,/[;{}]/)))
  }
  if(['flow','activity','swimlane'].includes(kind)){
    const lanes=list(body,/^\s*subgraph[ \t]+(.+)$/gm).map(s=>s.trim())
    const fields=[name('Review results','Action'),from(flowIds),text('condition','Arrow label','',optional),
      select('shape','Shape',[['process','Process'],['decision','Decision'],['store','Database'],['terminal','Start or end']])]
    if(kind==='swimlane')fields.push(text('lane','Owner',lanes.at(-1)||'Team',{list:lanes}))
    return form('action',fields,v=>{
      const item=free('step'),caption=label(v.name)
      const shape={process:'['+caption+']',decision:'{'+caption+'}',store:'[('+caption+')]',
        terminal:'(['+caption+'])'}[v.shape]
      const edge=v.from?id(v.from)+' -->'+(v.condition?'|'+label(v.condition)+'|':'')+' ':''
      check(v.from||!v.condition,'Select a source action for the arrow label.')
      if(kind!=='swimlane')return append('  '+edge+item+shape)
      const at=lines.findIndex(l=>l.trim()==='subgraph '+v.lane)
      const rows=['    '+item+shape]
      let updated
      if(at<0)updated=append('  subgraph '+plain(v.lane),...rows,'  end')
      else{
        const end=next(at,l=>l.trim()==='end')
        check(end<lines.length,'Close the lane with end before adding an action.')
        updated=insert(end,...rows)
      }
      return edge?extend(updated,'  '+edge+item):updated
    })
  }
  if(kind==='state'){
    const states=list(body,/^\s*([A-Za-z_]\w*)\s*-->/gm)
    states.push('[*]')
    const state=s=>s==='[*]'?s:id(s)
    return form('transition',[text('from','From',states[0]||'[*]',{list:states}),
      text('to','To',free('Paused'),{list:states}),text('trigger','Trigger','Pause requested',{...optional,...full})],
    v=>append('  '+state(v.from)+' --> '+state(v.to)+(v.trigger?' : '+plain(v.trigger):'')))
  }
  if(kind==='class'){
    const classes=list(body,/^\s*class\s+([A-Za-z_]\w*)/gm)
    return form('class',[name(free('Handler'),'Class'),text('method','Public method','run',optional),from(classes),
      select('relation','Relationship',[['-->','Uses'],['o--','Aggregates'],['*--','Composes'],['<|--','Extends'],['<|..','Implements']])],
    v=>append('  class '+unique(v.name)+(v.method?' {'+eol+'    +'+id(v.method.replace(/\(\)$/,''))+'()'+eol+'  }':''),
      ...(v.from?['  '+id(v.from)+' '+v.relation+' '+v.name]:[])))
  }
  if(kind==='er'){
    const entities=[...new Set([...list(body,/^\s*([A-Za-z_]\w*)[ \t]+(?=\{|[|}o][|}o]--)/gm),
      ...list(body,/--[|{o][|{o]\s+([A-Za-z_]\w*)\s*:/gm)])]
    return form('entity',[name(free('RECORD'),'Entity'),from(entities),text('relation','Relationship','contains'),
      select('cardinality','Cardinality',[['||--o{','One to zero or many'],['||--|{','One to many'],['||--||','One to one'],['}o--o{','Many to many']])],
    v=>append('  '+unique(v.name)+' {','    int id PK',...(v.from?['    int '+id(v.from).toLowerCase()+'_id FK']:[]),'  }',
      ...(v.from?['  '+v.from+' '+v.cardinality+' '+v.name+' : '+quoted(v.relation)]:[])))
  }
  if(kind==='kanban'){
    const cols=[]
    for(const [at,line] of lines.entries()){
      const m=line.match(/^([ \t]+)[\w-]+\[([^\]]+)\]/)
      if(m)cols.push({at,name:m[2],pad:m[1]})
    }
    const min=Math.min(...cols.map(x=>x.pad.length))
    const columns=cols.filter(c=>c.pad.length===min)
    return form('card',[name('Review results','Card'),text('column','Column',columns[0]?.name||'Backlog',
      {list:columns.map(c=>c.name),...full})],v=>{
      const col=columns.find(c=>c.name===v.column),indent=col?.pad||columns[0]?.pad||'  '
      const card=indent+indent+free('card')+'['+plain(v.name)+']'
      return col?insert(columns.find(c=>c.at>col.at)?.at??lines.length,card):append(indent+free('column')+'['+plain(v.column)+']',card)
    })
  }
  if(kind==='pie'){
    const categories=list(body,/^\s*"([^"]+)"\s*:/gm)
    return form('slice',[name(free('Category'),'Category'),number('value','Value',10,0.000001)],v=>{
      check(!categories.includes(v.name),'Use a new category for this slice.')
      return append('  '+quoted(v.name)+' : '+v.value)
    })
  }
  if(kind==='xy'||kind==='radar'){
    const radar=kind==='radar'
    const first=body.match(radar?/^\s*curve[^{]+\{([^}]+)\}/m:/^\s*(?:line|bar)\s*\[([^\]]+)\]/m)?.[1]
    const axis=body.match(radar?/^\s*axis\s+(.+)$/m:/^\s*x-axis\s*\[([^\]]+)\]/m)?.[1]
    const values=first?.split(',')||Array(axis?.split(',').length||3).fill('1')
    const initial=values.map(s=>Math.round((Number(s)||1)*.8)).join(', ')
    return form('series',[radar?name(free('Series'),'Series'):select('kind','Display',['line','bar']),
      text('values',values.length+' comma-separated values',initial,{...full,maxLength:10000})],v=>{
      const points=numericSeries(v.values,values.length)
      return radar?insert(lines.findIndex(l=>/^\s*(?:max|min|ticks)\s/.test(l)),
        '  curve '+free('series')+'['+quoted(v.name)+']{'+points+'}'):append('  '+v.kind+' ['+points+']')
    })
  }
  if(kind==='quadrant'||kind==='wardley'){
    const wardley=kind==='wardley'
    const labels=list(body,/^\s*(?:anchor|component)\s+([^\n[]+?)\s*\[/gm)
    const fields=[name(free(wardley?'Item':'Option')),number('x',wardley?'Visibility':'X',.62,0,1,.01),
      number('y',wardley?'Evolution':'Y',.46,0,1,.01)]
    if(wardley)fields.push(from(labels))
    return form(wardley?'component':'point',fields,v=>{
      const point='['+v.x+', '+v.y+']'
      if(!wardley)return append('  '+plain(v.name)+': '+point)
      const result=insert(lines.findIndex(l=>l.includes(' -> ')),'component '+plain(v.name)+' '+point)
      return v.from?extend(result,plain(v.from)+' -> '+v.name):result
    })
  }
  if(kind==='sankey'){
    const labels=[...new Set(body.split('\n').filter(l=>l.includes(',')).flatMap(l=>l.split(',').slice(0,2)))]
    return form('flow',[text('from','From',labels.at(-1)||'Source',{list:labels}),
      text('to','To',free('Destination'),{list:labels}),number('amount','Amount',5,.000001)],v=>{
      const reached=new Set([v.to])
      const paths=new Map()
      for(const row of lines.filter(active)){
        const [a,b]=row.split(',')
        if(!b)continue
        if(!paths.has(a))paths.set(a,[])
        paths.get(a).push(b)
      }
      for(const k of reached)for(const to of paths.get(k)||[])reached.add(to)
      check(!reached.has(v.from),'Choose a destination that does not create a cycle.')
      return append(plain(v.from,/[,"]/)+','+plain(v.to,/[,"]/)+','+v.amount)
    })
  }
  if(kind==='packet'){
    const last=body.match(/^\s*\d+(?:-\d+)?\s*:/gm)?.at(-1)
    const first=last?Number(last.match(/(\d+)\s*:/)[1])+1:0
    return form('field',[name('Payload','Field'),number('bits','Length in bits',8,1,4096,1)],v=>{
      check(Number.isSafeInteger(first+Number(v.bits)),'Check the bit range before this field.')
      return append('  '+first+(+v.bits===1?'':'-'+(first+Number(v.bits)-1))+': '+quoted(v.name))
    })
  }
  if(kind==='requirements'){
    const nextId=Math.max(0,...list(body,/^\s*id:\s*(\d+)/gm).map(Number))+1
    return form('requirement',[text('name','Identifier',free('target')),text('description','Requirement','Return a valid response',full),
      select('risk','Risk',['low','medium','high']),select('method','Verify by',['test','inspection','analysis','demonstration'])],
    v=>append('  requirement '+unique(v.name)+' {','    id: '+nextId,'    text: '+plain(v.description),
      '    risk: '+v.risk,'    verifymethod: '+v.method,'  }'))
  }
  if(kind==='events'){
    const frame=Math.max(0,...list(body,/^\s*tf\s+(\d+)/gm).map(Number))+1
    return form('event',[name(free('SendReceipt'),'Name'),number('frame','Time frame',frame,1,9999,1),
      select('role','Type',[['cmd','Command'],['evt','Event'],['ui','User interface']])],
    v=>append('tf '+pad(v.frame)+' '+v.role+' '+id(v.name)))
  }
  if(kind==='git'){
    return form('commit',[name(free('Update'),'Commit ID'),text('tag','Tag','',optional)],v=>{
      check(!body.includes('id: "'+v.name+'"'),'Choose an unused commit ID.')
      return append('  commit id: '+quoted(v.name)+(v.tag?' tag: '+quoted(v.tag):''))
    })
  }
  if(kind==='agent'||kind==='block'||kind==='usecase'){
    const agent=kind==='agent',usecase=kind==='usecase',item=free('item')
    const fields=[name(usecase?'Review upload':'Review result'),from(usecase?list(body,/^\s*actor\s+(\w+)/gm):flowIds)]
    if(agent)fields.push(select('type','Type',['task','tool','decision','input']))
    return form(usecase?'use case':agent?'step':'block',fields,v=>{
      if(!agent&&!usecase){
        const updated=insert(lines.findIndex(l=>l.includes('-->')),'  '+item+'['+label(v.name)+']')
        return v.from?extend(updated,link(v,item)[0]):updated
      }
      const end=lines.findLastIndex(l=>l.trim()==='end')
      check(end>=0,'Close the block with end first.')
      if(agent)return insert(end,'    '+item+'['+label(v.name)+']@{ shape: '+v.type+' }',...link(v,item).map(s=>'  '+s))
      const updated=insert(end,'  '+item+'('+quoted(v.name)+')')
      return v.from?extend(updated,id(v.from)+' --> '+item):updated
    })
  }
  if(kind==='architecture'){
    const groups=list(body,/^\s*group\s+(\w+)/gm),services=list(body,/^\s*service\s+(\w+)/gm)
    return form('service',[name('Processing'),select('icon','Icon',['server','database','disk','internet','cloud']),
      select('group','Group',[['','Outside groups'],...groups]),select('from','Connect from',[['','No connection'],...services],services.at(-1))],
    v=>{
      const item=free('service')
      const rel=[]
      if(v.from){
        const pair=['R','B','L','T'].find(side=>!body.includes(v.from+':'+side)&&!body.includes(side+':'+v.from))
        check(pair,'That service already has connections on all four sides.')
        rel.push('  '+id(v.from)+':'+pair+' --> '+({L:'R',R:'L',B:'T',T:'B'})[pair]+':'+item)
      }
      return append('  service '+item+'('+v.icon+')['+plain(v.name)+']'+(v.group?' in '+id(v.group):''),...rel)
    })
  }
  if(kind.startsWith('c4')){
    const names=list(body,/^\s*(?:Person|System|Container|Component)\w*\(\s*(\w+)\s*,/gm)
    const types=kind==='c4'?['System','Person','System_Ext']:kind==='c4-component'?['Component','ComponentDb']:['Container','ContainerDb']
    const fields=[name('Notifications'),select('type','Type',types),from(names)]
    if(kind!=='c4')fields.push(text('technology','Technology','Go'))
    fields.push(text('description','Responsibility','Sends updates',full),text('action','Relationship','Uses'))
    return form('element',fields,v=>{
      const item=free('element'),args=[item,quoted(v.name)]
      if(v.technology)args.push(quoted(v.technology))
      args.push(quoted(v.description))
      const close=lines.findLastIndex(l=>l.trim()==='}')
      const updated=insert(close<0?lines.findIndex(l=>l.trim().startsWith('Rel(')):close,
        (close<0?'  ':'    ')+v.type+'('+args.join(', ')+')')
      return v.from?extend(updated,'  Rel('+id(v.from)+', '+item+', '+quoted(v.action)+')'):updated
    })
  }
  if(kind==='cynefin'){
    const domains=['complex','complicated','clear','chaotic','confusion']
    return form('situation',[name('Unusual request'),select('domain','Domain',domains)],v=>{
      const at=lines.findIndex(l=>l.trim()===v.domain)
      return at<0?append(v.domain,quoted(v.name)):insert(next(at,l=>domains.includes(l.trim())),quoted(v.name))
    })
  }
  if(['mindmap','fishbone','tree','treemap'].includes(kind)){
    const file=kind==='tree',weighted=kind==='treemap'
    const parents=[]
    for(const [i,l] of lines.entries()){
      if(!/^\s+\S/.test(l)||!active(l)||(file&&!l.trim().endsWith('/'))||(weighted&&l.includes(':')))continue
      parents.push([String(i),l.trim()])
    }
    const fields=[name(file?'README.md':weighted?'Documents':'Workload')]
    if(parents.length)fields.push(select('parent',file?'Folder':'Under',parents))
    if(weighted)fields.push(number('value','Value',24,.000001))
    return form(file?'file':weighted?'item':kind==='fishbone'?'cause':'branch',fields,v=>{
      check(v.parent!==undefined,'Add an indented parent first.')
      const at=Number(v.parent),indent=lines[at].match(/^\s*/)[0]
      const stop=next(at,l=>l.match(/^\s*/)[0].length<=indent.length)
      const entry=weighted?quoted(v.name)+': '+v.value:plain(v.name,/[";:{}[\]()|]/)
      return insert(stop,indent+(file?'    ':'  ')+entry)
    })
  }
  if(kind==='railroad'){
    return form('rule',[text('name','Rule name',free('field')),text('value','Literal','status')],
      v=>append(unique(v.name)+' = '+quoted(v.value)+' ;'))
  }
  if(kind==='venn'){
    return form('set',[name(free('Set'),'Set name')],v=>insert(lines.findIndex(l=>/^\s*union\b/.test(l)),'  set '+unique(v.name)))
  }
  if(kind==='json'){
    return form('field',[text('key','Key',free('field')),text('value','Text value','Sample')],v=>{
      const start=source.search(/^[ \t]*[\[{]/m)
      const end=Math.max(source.lastIndexOf('}'),source.lastIndexOf(']'))
      let data
      if(start>=0&&end>start){
        try{data=JSON.parse(source.slice(start,end+1))}catch{}
      }
      check(data&&typeof data==='object','Use a JSON object or array first.')
      const array=Array.isArray(data)
      check(array||!Object.hasOwn(data,v.key),'Choose a new key.')
      const at=source.slice(0,end).trimEnd().length
      const field=(array?'':JSON.stringify(v.key)+': ')+JSON.stringify(v.value)
      return source.slice(0,at)+(Object.keys(data).length?',':'')+eol+'  '+field+source.slice(at)
    })
  }
  throw Error('There is no form for this starter.')
}

/** The same defaults are used by the compact editor and renderer tests. */
export function chartForm(starter,source=starter.source){
  const {label,fields}=builder(starter,source)
  return {label,fields}
}

function language(source){
  const word=source.trimStart().replace(/^---[^\n]*\n[\s\S]*?\n---\s*/,'').split(/\r?\n/).find(active)?.trim().split(/\s+/)[0]
  return word?.toLowerCase().replace(/-beta$|-v2$/,'').replace(/^graph$/,'flowchart')
}
function enabled(key,v){
  if(key==='start'&&v.after)return false
  if((key==='duration'||key==='unit')&&v.status==='milestone')return false
  return true
}

/** Return a new source string. Validation errors leave the supplied text intact. */
export function addChartItem(starter,source=starter.source,values={}){
  check(language(starter.source)===language(source),'Use the matching diagram type before adding an item.')
  const {fields,emit}=builder(starter,source)
  const v=Object.fromEntries(fields.map(f=>[f.name,String(values[f.name]??f.value).trim()]))
  for(const field of fields){
    const {name,label,type,optional,maxLength=180}=field,value=v[name]
    if(!enabled(name,v))continue
    if(type==='select'){
      check(field.options.some(([option])=>value===option),'Choose a valid option for '+label+'.')
      continue
    }
    check(value||optional,'Enter a value for '+label+'.')
    check(value.length<=maxLength,'Use up to '+maxLength+' characters for '+label+'.')
    check(!/[\x00-\x1f\u2028\u2029<>]|%%|javascript\s*:/i.test(value),'Use a single line of plain text without markup or directives.')
    if(type==='number'){
      const {min,max,step}=field
      check(/^\d+(?:\.\d+)?$/.test(value)&&Number.isFinite(+value)&&+value>=min&&+value<=max&&
        (step!==1||Number.isInteger(+value)),'Use '+(step===1?'a whole number':'a number')+' between '+min+' and '+max+' for '+label+'.')
    }
  }
  const result=emit(v)
  check(result.length<=50000,'Adding this item would exceed 50,000 characters.')
  return result
}

export function createChartFields(root,code){
  const el=(tag,title='')=>{
    const node=document.createElement(tag)
    if(title)node.textContent=title
    return node
  }
  const details=el('details'),summary=el('summary'),form=el('form')
  const status=el('span'),submit=el('button'),undo=el('button','Undo'),footer=el('div')
  submit.className='primary';submit.type='submit';undo.type='button';undo.hidden=true
  footer.className='cf-actions'
  status.setAttribute('role','status')
  footer.append(status,undo,submit)
  details.append(summary,form)
  root.replaceChildren(details)
  let current,before,after,built
  function write(updated){
    code.value=updated
    code.dispatchEvent(new Event('input',{bubbles:true}))
    code.scrollTop=code.scrollHeight
  }
  function reset(){
    undo.hidden=true;status.textContent='';status.classList.remove('cf-error')
  }
  function render(){
    const {label,fields}=chartForm(current,code.value)
    built=code.value
    summary.textContent=submit.textContent=label
    form.replaceChildren()
    const controls=[]
    for(const f of fields){
      const wrap=el('label',f.label),control=el(f.type==='select'?'select':'input')
      if(f.full)wrap.className='cf-wide'
      control.name=f.name
      if(f.type==='select'){
        for(const [value,title] of f.options){
          const option=el('option',title)
          option.value=value;control.append(option)
        }
      }else{
        control.type=f.type
        control.autocomplete='off'
        if(f.type==='text')control.maxLength=f.maxLength||180
        for(const key of ['min','max','step'])if(f[key]!==undefined)control[key]=f[key]
        if(f.list?.length){
          const datalist=el('datalist')
          datalist.id='chart-field-'+f.name
          for(const value of f.list){const option=el('option');option.value=value;datalist.append(option)}
          control.setAttribute('list',datalist.id)
          wrap.append(datalist)
        }
        control.required=!f.optional
      }
      control.value=f.value
      if(f.optional&&!f.value)control.placeholder='Optional'
      controls.push(control)
      wrap.append(control);form.append(wrap)
    }
    form.append(footer)
    const state=()=>{
      const values=Object.fromEntries(controls.map(c=>[c.name,c.value]))
      for(const c of controls)c.disabled=!enabled(c.name,values)
    }
    form.onchange=state
    state()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    try{
      const prev=code.value
      const updated=addChartItem(current,prev,Object.fromEntries(new FormData(form)))
      write(updated)
      before=prev;after=updated
      render()
      undo.hidden=false;status.classList.remove('cf-error');status.textContent='Added'
    }catch(error){status.textContent=error.message;status.classList.add('cf-error')}
  }
  undo.onclick=()=>{
    if(code.value===after)write(before)
    reset();render()
  }
  code.addEventListener('input',reset)
  code.addEventListener('change',()=>{if(details.open&&built!==code.value)render()})
  details.ontoggle=()=>{if(details.open&&current&&built!==code.value)render()}
  return {update(starter){
    current=starter;before=after=undefined
    reset();render()
  }}
}
