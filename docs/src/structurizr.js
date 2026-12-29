// Static Structurizr DSL interchange. Each document is one editable projection.
// Layout, view filters, theme, implementation notes and playback stay local.
import {validate,check,types,links,kinds} from './model.js?v=0.6.0'
import {Graph,expect} from './interop-core.js?v=0.6.0'

export const dslExample=`workspace "Order processing" {
    model {
        buyer = person "Customer"
        orders = softwareSystem "Checkout" {
            web = container "Storefront" "Collects the order" "React"
            api = container "Order API" "Places orders" "ASP.NET Core"
            db = container "Order history" "Holds committed orders" "PostgreSQL" "Database"
        }
        payments = softwareSystem "Payments" "Authorizes a charge" "External"

        buyer -> web "Shops" "HTTPS"
        web -> api "Checks out" "JSON/HTTPS"
        api -> payments "Authorizes" "HTTPS"
        api -> db "Commits" "SQL"
    }

    views {
        container orders "OrderPlacement" {
            include *
            autoLayout lr
        }
    }
}`

const formatWarning='Structurizr lays out its own views. Save Diagrams JSON to keep canvas positions, notes, styling and playback.'
const tagTypes={store:'Database',queue:'Queue',external:'External',bucket:'Object Storage',broker:'Message Broker'}
// The two prefixes separate element and relationship namespaces. Encode
// hyphens without colliding with an existing underscore in a document ID.
const identifier=(id,prefix='n_')=>prefix+id.replaceAll('_','__').replaceAll('-','_h')
const originalID=(id,prefix='n_')=>id?.startsWith(prefix)
  ?id.slice(2).replace(/_(?:_|h)/g,token=>token==='__'?'_':'-'):id
const tag=type=>'Diagrams-'+type
const scopeTag='DiagramsScope'

// Structurizr has no code-level view. Model classes and interfaces as tagged
// components. For non-C4 diagrams use system boundaries with container views.
export function writeStructurizr(doc){
  const {model:{title,kind,nodes,edges},view}=validate(doc)
  const warnings=new Set([formatWarning])
  const components=kind==='c4-component'||kind==='c4-code'
  const context=kind==='c4-context'
  const parts=nodes.filter(n=>n.type!=='note')
  check(parts.length,'Add a module before exporting Structurizr DSL.')
  if(parts.length!==nodes.length)warnings.add('Free-standing notes were omitted.')
  if(kind==='c4-code')warnings.add('Code elements are exported as tagged components in a component view.')
  const people=new Set(parts.filter(n=>n.type==='person').map(n=>n.id))
  check(!edges.some(e=>people.has(e.source)&&people.has(e.target)),'This C4 export needs a system between two people.')
  if(parts.some(n=>n.parent&&people.has(n.id)))warnings.add('People appear outside system and container boundaries in C4.')
  if(context&&parts.some(n=>n.parent))warnings.add('A context view shows systems and people at one level.')
  // Never let a label introduce a second statement, interpolation or a line
  // continuation. Keep every generated declaration on a single physical line.
  function clean(value){
    const text=value.replace(/[\r\n\t\u0085\u2028\u2029]+/g,' ').replace(/"/g,'″').replace(/\\/g,'/').replace(/\$\{/g,'＄{').trim()
    if(text!==value)warnings.add('Quotes, path separators, interpolation and whitespace were normalized for DSL strings.')
    return text
  }
  const quote=value=>'"'+clean(value)+'"'
  const lines=['workspace '+quote(title)+' {','    // Diagrams kind '+kind,'    model {']
  const put=(depth,line)=>lines.push('    '.repeat(depth)+line)
  const roots=[],scopes=[],componentViews=[]
  function append(list,id,unit,n){
    const labels=new Set(list.map(item=>item.label.toLowerCase()))
    const original=clean(n.label)
    let label=original
    for(let i=2;labels.has(label.toLowerCase());i++){
      const suffix=' ('+i+')'
      label=original.slice(0,80-suffix.length)+suffix
      warnings.add('Duplicate names within one scope were numbered to keep them unique.')
    }
    const item={id,unit,label,n,children:[]}
    list.push(item)
    return item
  }
  const outer=parts.filter(n=>people.has(n.id)||!n.parent&&['system','external'].includes(n.type))
  const inside=parts.filter(n=>!outer.includes(n)&&n.type!=='boundary')
  const groups=parts.filter(n=>n.type==='boundary')
  for(const n of context?parts:outer)append(roots,identifier(n.id),people.has(n.id)?'person':'softwareSystem',n)
  if(!context){
    const standalone=inside.filter(n=>!n.parent)
    const holder=(components&&groups.length||standalone.length)
      ?append(roots,'diagramScope','softwareSystem',{label:title.slice(0,80)}):null
    if(components&&(!groups.length||kind==='c4-code')&&standalone.length){
      const host=append(holder.children,'diagramContainer','container',{label:groups.length?'Supporting code':'Application'})
      for(const n of standalone)append(host.children,identifier(n.id),'component',n)
    }else{
      for(const n of standalone)append(holder.children,identifier(n.id),'container',n)
    }
    for(const group of groups){
      const host=append(components?holder.children:roots,identifier(group.id),components?'container':'softwareSystem',group)
      for(const n of inside.filter(n=>n.parent===group.id))append(host.children,identifier(n.id),components?'component':'container',n)
    }
  }
  function declare({id,unit,label,n,children},depth){
    const technical=unit==='container'||unit==='component'
    const tags=n.type?[tagTypes[n.type],tag(n.type)].filter(Boolean).join(','):scopeTag
    const values=[label,n.detail||'',...(technical?[n.technology||'']:[]),tags]
    const technology=!technical&&n.technology
    const block=children.length||technology
    put(depth,id+' = '+unit+' '+values.map(quote).join(' ')+(block?' {':''))
    if(!block)return
    if(technology){
      put(depth+1,'properties {')
      put(depth+2,'"diagrams.technology" '+quote(technology))
      put(depth+1,'}')
    }
    if(children.length)(technical?componentViews:scopes).push(id)
    for(const child of children)declare(child,depth+1)
    put(depth,'}')
  }
  for(const item of roots)declare(item,2)
  if(edges.length)lines.push('')
  const descriptions=new Set()
  for(const edge of edges){
    const pair=edge.source+' '+edge.target+' '
    const original=clean(edge.label)
    let description=original
    for(let i=2;descriptions.has(pair+description.toLowerCase());i++){
      const suffix=' ('+i+')'
      description=(original.slice(0,140-suffix.length)+suffix).trim()
      warnings.add('Parallel relationships with identical descriptions were numbered.')
    }
    descriptions.add(pair+clean(description).toLowerCase())
    const names=identifier(edge.source)+' -> '+identifier(edge.target)
    put(2,identifier(edge.id,'r_')+' = '+names+' '+[description,edge.protocol,tag(edge.type)].map(quote).join(' '))
  }
  lines.push('    }','','    views {')
  function viewBlock(key,scope=''){
    const id=key+(scope?'_'+scope:'')
    put(2,key+(scope?' '+scope:'')+' "'+id+'" {')
    put(3,'include *')
    put(3,'autoLayout '+(view.direction==='TB'?'tb':'lr'))
    put(2,'}')
  }
  const primary=roots.find(r=>r.n.type==='system')||roots.find(r=>r.unit==='softwareSystem')
  if(context&&primary)viewBlock('systemContext',primary.id)
  if(scopes.length!==1||(!kind.startsWith('c4-')&&roots.length>1))viewBlock('systemLandscape')
  for(const id of scopes)viewBlock('container',id)
  for(const id of componentViews)viewBlock('component',id)
  lines.push('    }','}')
  return {text:lines.join('\n')+'\n',warnings:[...warnings]}
}

// One declaration per line. Quoted braces, arrows and comment delimiters are
// data. Bare braces must open a block at end of line or close it on their own.
function tokenize(raw,line){
  expect(raw.length<=8192,line,'Use shorter DSL statements.')
  const tokens=[]
  let pos=0
  while(pos<raw.length){
    if(/\s/.test(raw[pos])){pos++;continue}
    if(raw.startsWith('//',pos)||raw[pos]==='#')break
    expect(tokens.length<256,line,'Too many tokens on this line.')
    const quoted=raw[pos]==='"'
    let value=''
    if(quoted){
      pos++
      while(pos<raw.length&&raw[pos]!=='"'){
        if(raw[pos]==='\\'&&['"','\\'].includes(raw[pos+1]))pos++
        value+=raw[pos++]
      }
      expect(pos<raw.length,line,'Close the double-quoted string.')
      pos++
    }else if('{}='.includes(raw[pos]))value=raw[pos++]
    else if(raw.startsWith('->',pos)){value='->';pos+=2}
    else{
      const start=pos
      while(pos<raw.length&&!/[\s"{}=]/.test(raw[pos])&&!raw.startsWith('->',pos))pos++
      value=raw.slice(start,pos)
    }
    expect(!value.includes('\x24{'),line,'Replace variables with literal values before importing.')
    tokens.push({value,quoted})
  }
  return tokens
}

const units={person:'person',softwaresystem:'system',container:'service',component:'component'}
const levels={person:1,softwaresystem:1,container:2,component:3}
const knownTags=new Set([
  ...Object.keys(types).map(tag),...Object.keys(links).map(tag),...Object.values(tagTypes),scopeTag
].map(s=>s.toLowerCase()))
const matches=(token,value)=>token&&!token.quoted&&token.value===value
function validID(id,line){
  expect(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,256}$/.test(id),line,'Use flat identifiers with letters, numbers, underscores or hyphens.')
  return id
}
function typed(tags,choices){
  return Object.keys(choices).find(type=>tags.includes(tag(type).toLowerCase()))
}
function elements(record){
  const tags=record.tags
  if(tags.includes('database'))return 'store'
  if(tags.includes('queue'))return 'queue'
  if(tags.includes('external'))return 'external'
  if(tags.includes('object storage'))return 'bucket'
  if(tags.includes('message broker'))return 'broker'
  return units[record.kind]
}

// An editor boundary cannot be a relationship endpoint or contain a boundary.
// Protect explicit relationships first and project the closest useful scope.
function project(graph,items,relationships,generated){
  const key=id=>generated?originalID(id):id
  if([...items.values(),...relationships].some(item=>item.tags.some(t=>!knownTags.has(t))))
    graph.warnings.add('Custom tags outside the supported canvas roles and message types were omitted.')
  const endpoints=new Set()
  for(const {source,target,line} of relationships){
    for(const id of [source,target]){
      expect(items.has(id),line,'Unknown relationship endpoint. Define both elements with flat identifiers.')
      endpoints.add(id)
    }
  }
  const parents=new Set([...items.values()].map(item=>item.parent))
  const hidden=new Set(),boundaries=new Set()
  for(const item of items.values()){
    const {id,tags,kind}=item
    item.native=typed(tags,types)
    if(kind==='group'||item.native==='boundary')boundaries.add(id)
    else if(generated&&tags.includes(scopeTag.toLowerCase())&&!endpoints.has(id))hidden.add(id)
    else if(parents.has(id)&&!endpoints.has(id))boundaries.add(id)
  }
  const parentOf=item=>{
    let parent=item.parent
    while(parent&&!boundaries.has(parent))parent=items.get(parent).parent
    return parent||''
  }
  const used=new Set()
  for(const item of items.values()){
    if(boundaries.has(item.id)||hidden.has(item.id))continue
    used.add(parentOf(item))
  }
  for(const item of items.values()){
    const {id,label,technology,detail,line}=item
    if(hidden.has(id))continue
    const boundary=boundaries.has(id)
    if(boundary&&!used.has(id)&&item.native!=='boundary'){
      graph.warnings.add('Outer or empty groups were omitted to keep one level of canvas boundaries.')
      continue
    }
    const parent=boundary?'':parentOf(item)
    if(parent!==item.parent&&item.parent&&!hidden.has(item.parent))
      graph.warnings.add('Nested scopes were flattened to keep connected systems and containers addressable.')
    const type=boundary?'boundary':item.native||elements(item)
    graph.add({id:key(id),type,label,technology,detail,parent:key(parent),line})
  }
  for(const e of relationships)graph.connect({
    id:generated?originalID(e.id,'r_'):e.id,
    source:key(e.source),target:key(e.target),label:e.detail,protocol:e.technology,
    type:typed(e.tags,links)||'uses',line:e.line
  })
  return graph.finish()
}

/**
 * Import a workspace (or a standalone model block) with flat IDs. Resolve
 * references only against declarations in this input. Accept static element
 * groups, tags and named or implicit relationships. View layout is a hint.
 * Includes, scripts, plugins and model extensions are never evaluated.
 */
export function readStructurizr(text,options={}){
  const max=2*1024*1024
  check(typeof text==='string'&&text.length<=max&&new TextEncoder().encode(text).length<=max,'Use up to 2 MiB of Structurizr DSL.')
  const rows=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/,50001)
  check(rows.length<=50000,'Use up to 50,000 lines of Structurizr DSL.')
  const graph=new Graph(options,'Structurizr workspace')
  const stack=[{kind:'root'}],items=new Map(),relationships=[],ids=new Set()
  let workspace=false,model=false,kind='',direction='',level=0
  const viewsWarning='Only the static model and first layout direction are imported. View filters, styling and other presentation settings are omitted.'
  const ignoredWarning='Additional properties and metadata were omitted.'
  for(const [index,raw] of rows.entries()){
    const line=index+1,scope=stack.at(-1)
    const marker=scope.kind==='workspace'&&raw.trim().match(/^\/\/ Diagrams kind ([a-z0-9-]+)$/)
    if(marker&&Object.hasOwn(kinds,marker[1]))kind=marker[1]
    const tokens=tokenize(raw,line)
    if(!tokens.length)continue
    if(matches(tokens[0],'}')){
      expect(tokens.length===1&&stack.length>1,line,'Unexpected closing brace. Put each brace on its own line.')
      stack.pop()
      continue
    }
    const opens=matches(tokens.at(-1),'{')
    if(opens)tokens.pop()
    expect(tokens.length&&!tokens.some(t=>matches(t,'{')||matches(t,'}')),line,'Put one declaration on each line with the opening brace at the end.')
    const values=tokens.map(t=>t.value)
    const key=values[0].toLowerCase()
    const block=next=>{
      expect(opens,line,'End the declaration with an opening brace.')
      expect(stack.length<20,line,'Too many nested blocks.')
      stack.push({...next,line})
    }
    const one=()=>expect(!opens,line,'Unexpected opening brace.')
    if(key.startsWith('!')&&!tokens[0].quoted){
      if(!opens&&values.length===2&&['workspace','model'].includes(scope.kind)){
        if(key==='!identifiers'&&values[1].toLowerCase()==='flat')continue
        if(key==='!impliedrelationships'&&/^(true|false)$/i.test(values[1])){
          graph.warnings.add('Only explicit relationships are imported.')
          continue
        }
      }
      expect(false,line,'Use a static model with flat identifiers. Includes, scripts, plugins and other directives are disabled.')
    }
    if(scope.kind==='root'&&key==='workspace'){
      const extended=tokens[1]&&!tokens[1].quoted&&values[1].toLowerCase()==='extends'
      expect(!workspace&&values.length<=3&&!extended,line,'Import one standalone workspace without extensions.')
      if(values[1]){graph.title=values[1];graph.titleLine=line}
      block({kind:'workspace'})
      workspace=true
      continue
    }
    if(['root','workspace'].includes(scope.kind)&&key==='model'){
      expect(!model&&(!workspace||scope.kind==='workspace')&&values.length===1,line,'Import a single static model.')
      block({kind:'model'})
      workspace=model=true
      continue
    }
    if(scope.kind==='workspace'&&key==='views'){
      block({kind:'views'})
      continue
    }
    if(scope.kind==='views'){
      if(key==='autolayout'){
        const dir=values[1]?.toLowerCase()||'tb'
        if(!direction&&['lr','tb'].includes(dir))direction=dir.toUpperCase()
        else if(direction!==dir.toUpperCase())graph.warnings.add(viewsWarning)
      }else if(!['systemlandscape','systemcontext','container','component'].includes(key)&&!(key==='include'&&values[1]==='*'))
        graph.warnings.add(viewsWarning)
      if(opens)block({kind:'views'})
      continue
    }
    if(scope.kind==='workspace'&&['name','description'].includes(key)){
      one()
      if(key==='name'){graph.title=values[1]||graph.title;graph.titleLine=line}
      continue
    }
    if(scope.kind==='properties'){
      one()
      if(scope.item&&key==='diagrams.technology'&&values.length===2)scope.item.technology=values[1]
      else graph.warnings.add(ignoredWarning)
      continue
    }
    if(key==='properties'&&opens&&(scope.kind==='workspace'||scope.item)){
      block({kind:'properties',item:scope.item})
      continue
    }
    if(scope.item&&['tags','technology','description','url'].includes(key)&&!matches(tokens[1],'=')&&!matches(tokens[1],'->')){
      one()
      if(key==='tags')scope.item.tags.push(...tags(values.slice(1).join(',')))
      else if(key==='url')graph.warnings.add(ignoredWarning)
      else{
        expect(values.length===2,line,'Quote the field value.')
        scope.item[key==='description'?'detail':'technology']=values[1]
      }
      continue
    }
    expect(['model','group'].includes(scope.kind)||Object.hasOwn(units,scope.kind),line,'Expected a workspace, model or static element.')
    let id
    if(matches(tokens[1],'=')){
      id=validID(values[0],line)
      expect(!ids.has(id),line,'Duplicate identifier. Use a unique name for each element and relationship.')
      ids.add(id)
      tokens.splice(0,2);values.splice(0,2)
    }
    const group=scope.kind==='group',parent=scope.item?.id||scope.id||''
    const unit=values[0]?.toLowerCase()
    if(unit==='group'&&!id){
      expect(!group&&values.length===2,line,'Use one named group at a time.')
      const id='@group'+line
      items.set(id,{id,kind:'group',label:values[1],tags:[],parent,line})
      expect(items.size<=202,line,'Use up to 200 canvas modules, including groups.')
      block({id,kind:'group',inside:scope.kind})
      continue
    }
    const arrow=tokens.findIndex(t=>matches(t,'->'))
    if(arrow!==-1){
      expect((arrow===1||arrow===0&&scope.item)&&values.length>=arrow+2&&values.length<=arrow+5,line,'Use source -> target followed by optional description, technology and tags.')
      const from=!arrow||values[0]==='this'?scope.item?.id:values[0]
      const to=values[arrow+1]==='this'?scope.item?.id:values[arrow+1]
      const [,detail='',technology='',labels='']=values.slice(arrow+1)
      const item={id,source:validID(from,line),target:validID(to,line),detail,technology,tags:tags(labels),line}
      expect(relationships.length<400,line,'Use up to 400 relationships.')
      relationships.push(item)
      if(opens)block({kind:'relationship',item})
      continue
    }
    expect(Object.hasOwn(units,unit),line,'Use person, softwareSystem, container, component or a static relationship.')
    const required=unit==='component'?'container':unit==='container'?'softwaresystem':'model'
    expect((group?scope.inside:scope.kind)===required,line,'Place each element in its C4 scope. Systems contain containers and containers contain components.')
    const technical=levels[unit]>1
    expect(values.length>=2&&values.length<=(technical?5:4),line,'Quote names and descriptions with spaces. Use one declaration per line.')
    id??='@item'+line
    const item={id,kind:unit,parent,label:values[1],detail:values[2]||'',technology:technical?values[3]||'':'',tags:tags(values[technical?4:3]),line}
    items.set(id,item)
    expect(items.size<=202,line,'Use up to 200 canvas modules, including groups.')
    level=Math.max(level,levels[unit])
    if(opens)block({kind:unit,item})
  }
  expect(stack.length===1,stack.at(-1).line,'Close the DSL block with a brace on its own line.')
  check(model,'Add a static model block.')
  graph.kind=kind||options.kind||['architecture','c4-context','c4-container','c4-component'][level]
  if(direction)graph.direction=direction
  return project(graph,items,relationships,!!kind)
}
function tags(list=''){
  return list.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
}
