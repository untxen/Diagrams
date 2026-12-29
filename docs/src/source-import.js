// Read structure from the selected text only. Never load a URL, import a
// module, evaluate a query or store a copy of the input in the document.
import {composeExample,kubeExample,readCompose,readKubernetes} from './compose.js?v=0.4.0'
import {check} from './model.js?v=0.4.0'
import {Graph,expect} from './interop-core.js?v=0.4.0'

const openExample={
  openapi:'3.1.0',info:{title:'Bookshop API',version:'1.0'},
  paths:{
    '/books':{get:{tags:['Catalog'],summary:'List books',responses:{
      200:{description:'Books',content:{'application/json':{schema:{type:'array',items:{$ref:'#/components/schemas/Book'}}}}}
    }}},
    '/orders':{post:{tags:['Sales'],summary:'Place an order',requestBody:{
      content:{'application/json':{schema:{$ref:'#/components/schemas/Order'}}}
    },responses:{201:{description:'Created'}}}}
  },
  components:{schemas:{
    Book:{type:'object',properties:{title:{type:'string'},price:{type:'number'}}},
    Order:{type:'object',properties:{book:{$ref:'#/components/schemas/Book'},quantity:{type:'integer'}}}
  }}
}
const projectExample=[
  '// File: app.ts','import { checkout } from "./orders/checkout"','import "./analytics"','',
  '// File: orders/checkout.ts','import { save } from "./storage"','import { publish } from "../events"',
  'export function checkout(order) { save(order); publish(order) }','',
  '// File: orders/storage.ts','import { Pool } from "pg"','export function save(order) {}','',
  '// File: analytics.ts','import { listen } from "./events"','',
  '// File: events.ts','export function publish(order) {}','export function listen() {}'
].join('\n')
const sqlExample=[
  'CREATE TABLE customers (','  id bigint PRIMARY KEY,','  name text NOT NULL',');','',
  'CREATE TABLE orders (','  id bigint PRIMARY KEY,','  customer_id bigint REFERENCES customers(id)',');','',
  'CREATE TABLE order_items (','  order_id bigint,','  item_id bigint,','  quantity integer,',
  '  PRIMARY KEY (order_id, item_id),','  FOREIGN KEY (order_id) REFERENCES orders(id)',');'
].join('\n')
function entry(id,label,extension,mime,help,example){
  return {id,label,extension,mime,help,example,canImport:true,canExport:false,supportsNotes:false}
}
export const importFormats=[
  entry('openapi','OpenAPI 3 JSON','json','application/json',
    'Import HTTP operations, tags, schemas and local references from a JSON specification. Remote references are skipped.',
    JSON.stringify(openExample,null,2)),
  entry('modules','JavaScript and TypeScript','ts','text/plain',
    'Choose JS or TS files, or separate modules with // File: path.ts. Literal imports, re-exports and require calls are read locally.',projectExample),
  entry('manifest','VS Code and npm · package.json','json','application/json',
    'Map extension commands, activation events, entry points and dependencies. For other npm packages, map declared dependencies. Scripts are ignored.',
    JSON.stringify({name:'project-lens',displayName:'Project Lens',engines:{vscode:'^1.86.0'},main:'./out/extension.js',
      activationEvents:['onStartupFinished'],contributes:{commands:[{command:'lens.inspect',title:'Inspect workspace'}],languages:[{id:'lens',extensions:['.lens']}]},
      extensionDependencies:['example.workspace-tools'],dependencies:{'vscode-languageclient':'^9.0.0'}},null,2)),
  entry('sql','SQL schema','sql','text/plain',
    'Import PostgreSQL CREATE TABLE and ALTER TABLE statements. Arrows point from foreign keys to the tables they reference.',sqlExample),
  entry('compose','Docker Compose','yaml','text/yaml',
    'Map services, startup dependencies, networks and volumes from static YAML or JSON. No environment expansion, anchors or external includes.',composeExample),
  entry('kubernetes','Kubernetes resources','yaml','text/yaml',
    'Map workloads, ingress, services and volumes from YAML documents or a JSON List. Expand Helm templates first.',kubeExample)
]

const limit=2*1024*1024
function sizeOf(text,remaining=limit){
  check(typeof text==='string','Use plain text for the source.')
  const length=text.length>remaining?remaining+1:new TextEncoder().encode(text).length
  check(length<=remaining,'Use up to 2 MiB of source in total.')
  return length
}
export function parseImport(format,text,options={}){
  sizeOf(text)
  text=text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n')
  check(text.trim(),'Enter source text or select a file.')
  if(format==='openapi')return openAPI(text,options)
  if(format==='modules')return parseProject(splitProject(text),options)
  if(format==='manifest')return manifest(text,options)
  if(format==='sql')return database(text,options)
  if(format==='compose')return readCompose(text,options)
  if(format==='kubernetes')return readKubernetes(text,options)
  throw Error('Choose OpenAPI, a package manifest, Compose, Kubernetes, JavaScript and TypeScript, or SQL.')
}

const clean=s=>typeof s==='string'?s.replace(/[\s\x00-\x1f]+/g,' ').trim():''
function short(graph,value,max){
  if(value.length<=max)return value
  graph.warnings.add('Some long names or field lists were shortened to fit the diagram.')
  return value.slice(0,max-1).replace(/[\ud800-\udbff]$/,'')+'…'
}
class ImportGraph extends Graph {
  constructor(options,title,kind='architecture'){
    super({direction:options.direction},title,kind)
    this.title=short(this,clean(options.title)||title,100)
    this.connections=new Set()
  }
  item(type,name,{parent='',technology='',detail='',notes='',key=name}={}){
    const stub=type+'_'+clean(key).toLowerCase().replace(/[^a-z0-9]+/g,'_').slice(0,36)
    let id=stub,i=1
    while(this.nodes.has(id))id=stub+'_'+(++i)
    return this.add({id,type,parent,label:short(this,clean(name),80),technology:short(this,clean(technology),140),
      detail:short(this,clean(detail),140),notes:short(this,notes,4000)})
  }
  link(from,to,label='',type='uses',protocol=''){
    if(from===to){
      this.warnings.add('Self-references are omitted from the arrows.')
      return
    }
    const text=short(this,clean(label),140)
    const key=JSON.stringify([from.id,to.id,text,type,protocol])
    if(this.connections.has(key))return
    this.connections.add(key)
    this.connect({source:from.id,target:to.id,label:text,type,protocol})
  }
}

// OpenAPI. Follow JSON Pointers within this document only. Stop at a named
// schema so cyclic schema graphs cannot expand into infinite trees.
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const entries=x=>object(x)?Object.entries(x):[]
const array=x=>Array.isArray(x)?x:[]

function manifest(text,options){
  let p
  try{p=JSON.parse(text)}catch{throw Error('Use a valid package.json manifest.')}
  const isVS=typeof p?.engines?.vscode==='string'
  const name=clean(p?.displayName)||clean(p?.name)
  check(object(p)&&name,'The package needs a name or displayName.')
  const g=new ImportGraph(options,name,'c4-component')
  const root=g.item('component',name,{technology:isVS?'VS Code extension':'npm package',
    detail:isVS?'VS Code '+clean(p.engines.vscode):clean(p.version),notes:'Package '+(clean(p.name)||name)+'. This graph shows manifest declarations. Runtime calls and transitive dependencies require the source.'})
  const group=(name,key)=>g.item('boundary',name,{key}).id
  if(isVS){
    const c=p.contributes
    const contributions=[...array(c?.commands).map(v=>({id:clean(v?.command),title:clean(v?.title),kind:'Command',event:'onCommand'})),
      ...array(c?.languages).map(v=>({id:clean(v?.id),kind:'Language',event:'onLanguage'})),
      ...entries(c?.views).flatMap(([,items])=>array(items).map(v=>({id:clean(v?.id),title:clean(v?.name),kind:'View',event:'onView'})))]
    const activation=array(p.activationEvents).map(clean).filter(Boolean)
    const hasCode=clean(p.main)||clean(p.browser)
    const host=hasCode?g.item('service','Extension host',{technology:'VS Code',detail:'Loads code on demand',
      notes:'The host loads the selected entry point. Desktop or remote Node.js hosts run the main entry. A web extension host runs the browser entry. These are alternatives.'}):null
    if(host){
      g.link(host,root,'Activates','command')
      for(const [key,label] of [['main','Node.js'],['browser','Web worker']])if(clean(p[key])){
        const file=g.item('component',clean(p[key]),{technology:label,notes:'The '+key+' entry in package.json. The file contents have not been opened.'})
        g.link(root,file,'Entry point','uses',key)
      }
    }
    const parent=contributions.length||activation.length?group('Workbench contributions','events'):''
    for(const entry of contributions){
      if(!entry.id){g.warnings.add('Skipped contributions with missing identifiers.');continue}
      const event=entry.event+':'+entry.id
      const item=g.item('interface',entry.title||entry.id,{technology:entry.kind,detail:entry.title?entry.id:'',parent,
        notes:'Contribution ID '+entry.id+'. '+(activation.includes(event)?'Explicit activation event '+event+'.':'VS Code 1.74 and later can infer activation from this contribution.')})
      g.link(item,host||root,host?entry.event:'Declared by','event')
    }
    for(const event of new Set(activation)){
      if(contributions.some(c=>c.event+':'+c.id===event))continue
      const item=g.item('step',event,{technology:'Activation event',parent})
      g.link(item,host||root,'Triggers','event')
    }
    for(const key of ['extensionDependencies','extensionPack'])for(const id of array(p[key]).map(clean).filter(Boolean)){
      g.link(root,g.item('external',id,{technology:'Extension'}),key==='extensionPack'?'Bundles':'Requires')
    }
  }else if(clean(p.main))g.link(root,g.item('component',clean(p.main),{technology:'Entry point'}),'Main')
  for(const [key,title] of [['dependencies','Runtime'],['devDependencies','Development'],['optionalDependencies','Optional'],['peerDependencies','Peer']]){
    const deps=entries(p[key])
    if(!deps.length)continue
    const parent=group(title+' dependencies',key)
    for(const [id,range] of deps){
      if(!clean(id))continue
      // Only display ordinary version ranges. URLs, paths and registry credentials stay out of the model.
      const version=typeof range==='string'&&/^[\d.xX*~^<>= +|-]+$/.test(range)?range:''
      g.link(root,g.item('external',id,{technology:'npm',detail:version,parent}),title)
    }
  }
  return g.finish()
}
const methods=new Set(['get','put','post','patch','delete','options','head','trace'])
function openAPI(text,options){
  let spec
  try{spec=JSON.parse(text)}catch(e){
    const where=e.message.match(/line \d+ column \d+/i)?.[0]
    throw Error('Invalid OpenAPI JSON'+(where?' near '+where:'')+'. Use a JSON document with quoted keys.')
  }
  check(object(spec)&&typeof spec.openapi==='string'&&/^3\.\d+(?:\.\d+)?(?:[-+][\w.-]+)?$/.test(spec.openapi),
    'Use an OpenAPI 3 JSON specification with an openapi version field.')
  const title=clean(spec.info?.title)||'OpenAPI service'
  const graph=new ImportGraph(options,title),schemas=new Map(),groups=new Map(),cache=new Map()
  const schemasList=entries(spec.components?.schemas)
  let service,work=0
  function resolve(ref){
    if(cache.has(ref))return cache.get(ref)
    if(typeof ref!=='string'||!ref.startsWith('#/')){
      graph.warnings.add('External and non-pointer references were skipped. Only local JSON Pointers are followed.')
      return
    }
    let current=spec
    try{
      for(const token of decodeURIComponent(ref.slice(2)).split('/')){
        const key=token.replaceAll('~1','/').replaceAll('~0','~')
        if(current==null||!Object.hasOwn(current,key)){current=null;break}
        current=current[key]
      }
    }catch{current=null}
    if(!object(current))graph.warnings.add('Some local references could not be resolved.')
    cache.set(ref,object(current)?current:null)
    return cache.get(ref)
  }
  function follow(item){
    const seen=new Set()
    while(object(item)&&Object.hasOwn(item,'$ref')){
      check(++work<=100000,'Too many nested path references. Use a smaller OpenAPI specification.')
      if(seen.has(item)){graph.warnings.add('A circular path reference was skipped.');return}
      seen.add(item)
      item=resolve(item.$ref)
    }
    return item
  }
  const itemCount=schemasList.length
  check(itemCount<=200,'A diagram can contain up to 200 nodes, including schemas.')
  const schemaGroup=itemCount>1?graph.item('boundary','Data contracts'):null
  for(const [name,value] of schemasList){
    if(!object(value)){graph.warnings.add('Non-object schema definitions were skipped.');continue}
    const required=new Set(array(value.required)),fields=entries(value.properties)
    const notes=fields.map(([name,property])=>{
      const type=clean(property?.type)||(property?.$ref?'reference':'value')
      return [clean(name),type,required.has(name)?'required':''].filter(Boolean).join(' · ')
    }).join('\n')
    schemas.set(value,graph.item('class',name,{parent:schemaGroup?.id,technology:'Schema',
      detail:fields.map(([k])=>k).join(' · ')||clean(value.type),notes}))
  }
  // Traverse only structural fields. Example payloads, defaults, server
  // addresses, security schemes and extension data never become graph data.
  function dependencies(from,record,kind){
    const queue=[],targets=new Map(),seen=new Set()
    const add=(value,role)=>{if(object(value))queue.push([value,role])}
    if(kind==='schema')add(record,'Fields')
    else{
      add(record.requestBody,'Request')
      for(const p of array(record.parameters))add(p,'Parameter')
      for(const [code,value] of entries(record.responses))if(!code.startsWith('x-'))add(value,'Response '+code)
    }
    for(let i=0;i<queue.length;i++){
      const [value,role]=queue[i]
      check(++work<=100000,'Too many nested schema references. Use a smaller OpenAPI specification.')
      if(seen.has(value))continue
      seen.add(value)
      if(Object.hasOwn(value,'$ref')){
        const target=resolve(value.$ref),n=schemas.get(target)
        if(n){
          if(!targets.has(n))targets.set(n,new Set())
          targets.get(n).add(role)
        }else add(target,role)
      }
      for(const key of ['schema','items','additionalProperties','not','contains','if','then','else'])add(value[key],role)
      for(const key of ['allOf','anyOf','oneOf','prefixItems'])for(const x of array(value[key]))add(x,role)
      for(const key of ['content','headers','properties','patternProperties'])for(const [,x] of entries(value[key]))add(x,role)
    }
    for(const [target,roles] of targets)graph.link(from,target,[...roles].join(' · '),'data')
  }
  for(const [value,n] of schemas)dependencies(n,value,'schema')
  for(const [path,pathValue] of entries(spec.paths)){
    if(!path.startsWith('/'))continue
    const item=follow(pathValue)
    for(const [method,operation] of entries(item)){
      if(!methods.has(method))continue
      if(!object(operation)){graph.warnings.add('An invalid operation was skipped.');continue}
      service??=graph.item('service',title,{technology:'OpenAPI '+spec.openapi,detail:clean(spec.info?.version)})
      const tag=clean(array(operation.tags)[0])
      if(tag&&!groups.has(tag))groups.set(tag,graph.item('boundary',tag))
      if(array(operation.tags).length>1)graph.warnings.add('Each operation is grouped under its first tag.')
      const id=clean(operation.operationId)
      const op=graph.item('component',method.toUpperCase()+' '+path,{parent:groups.get(tag)?.id,
        technology:id||'HTTP',detail:clean(operation.summary)})
      graph.link(service,op,'','uses','HTTP')
      dependencies(op,{...operation,parameters:[...array(item.parameters),...array(operation.parameters)]},'operation')
      if(operation.callbacks)graph.warnings.add('Callbacks are omitted from the HTTP paths view.')
    }
  }
  if(spec.webhooks)graph.warnings.add('Webhooks are omitted from the HTTP paths view.')
  check(service||schemas.size,'No HTTP operations or component schemas found in the OpenAPI specification.')
  return graph.finish()
}

// JavaScript and TypeScript. Lex strings and comments before looking for
// module syntax. Computed expressions are never expanded or evaluated.
const extensions=['.ts','.tsx','.js','.jsx','.mts','.cts','.mjs','.cjs']
function splitProject(text){
  const files=[]
  let name='main.js',start=0,marked=false
  for(const match of text.matchAll(/^[ \t]*\/\/[ \t]*file:[ \t]*([^\n]*)/gim)){
    if(marked||text.slice(start,match.index).trim())files.push({name,text:text.slice(start,match.index)})
    check(files.length<200,'Choose up to 200 source files.')
    name=match[1].trim();start=match.index+match[0].length;marked=true
  }
  files.push({name,text:text.slice(start)})
  return files
}
function relative(path){
  const parts=[]
  for(const s of path.split('/')){
    if(!s||s==='.')continue
    if(s==='..'){if(!parts.length)return '';parts.pop()}
    else parts.push(s)
  }
  return parts.join('/')
}
const folder=path=>path.slice(0,Math.max(0,path.lastIndexOf('/')))
const base=path=>path.slice(path.lastIndexOf('/')+1)

function* jsTokens(text,graph){
  let i=0,previous=''
  const word=/[\p{ID_Start}_$][\p{ID_Continue}$]*/uy
  function string(quote,depth=0){
    check(depth<64,'The source has too many nested template expressions.')
    const start=++i
    let variable=false,braces=0
    while(i<text.length){
      const c=text[i++]
      if(c==='\\'){i++;continue}
      if(braces){
        if(c==='{')braces++
        else if(c==='}')braces--
        else if(c==='"'||c==="'"||c==='\x60'){i--;string(c,depth+1)}
        else if(c==='/'&&text[i]==='/')i=skipLine()
        else if(c==='/'&&text[i]==='*')i=skipBlock()
      }else if(c===quote){
        const raw=text.slice(start,i-1)
        return {literal:variable||/\\[^\\/"'\x60]/.test(raw)?null:raw.replace(/\\(.)/g,'$1')}
      }else if(quote==='\x60'&&c==='$'&&text[i]==='{'){
        variable=true;braces=1;i++
      }else if(c==='\n'&&quote!=='\x60')break
    }
    graph.warnings.add('An unterminated string may have hidden a module reference.')
    return {literal:null}
  }
  function skipLine(){
    const end=text.indexOf('\n',i)
    return end<0?text.length:end+1
  }
  function skipBlock(){
    const end=text.indexOf('*/',i+1)
    check(end>=0,'Close the block comment in the selected JavaScript or TypeScript.')
    return end+2
  }
  while(i<text.length){
    const c=text[i],next=text[i+1]
    if(/\s/.test(c)){i++;continue}
    if(c==='/'&&next==='/'||i===0&&text.startsWith('#!')){i=skipLine();continue}
    if(c==='/'&&next==='*'){i=skipBlock();continue}
    let token
    if(c==="'"||c==='"'||c==='\x60')token=string(c)
    else if(c==='/'&&(!previous||/^(?:return|throw|case|yield|await|[=,:;!&|?({\[>])$/.test(previous))){
      let bracket=false
      i++
      while(i<text.length){
        const ch=text[i++]
        if(ch==='\\')i++
        else if(ch==='[')bracket=true
        else if(ch===']')bracket=false
        else if(ch==='/'&&!bracket||ch==='\n')break
      }
      token='regex'
    }else{
      word.lastIndex=i
      token=word.exec(text)?.[0]||c
      i+=token.length
    }
    previous=typeof token==='string'?token:'string'
    yield token
  }
}

function scanModule(text,graph,onReference){
  const tokens=jsTokens(text,graph)
  let at=tokens.next().value,prev
  const take=()=>{prev=at;at=tokens.next().value;return prev}
  const literal=()=>typeof at==='object'
  while(at!==undefined){
    const property=prev==='.',keyword=take()
    if(property||!['import','export','require'].includes(keyword))continue
    if(at==='('&&keyword!=='export'){
      take()
      const ref=literal()?take().literal:null
      if(ref&&(at===')'||at===','&&keyword==='import'))onReference(ref,keyword==='import'?'Loads':'Requires')
      else graph.warnings.add('Computed import and require paths were skipped.')
      continue
    }
    if(keyword==='require'||at==='.'||at===':')continue
    if(keyword==='import'&&literal()){
      const ref=take().literal
      if(ref)onReference(ref,'Imports')
      continue
    }
    const typeOnly=at==='type'
    if(typeOnly)take()
    if(keyword==='export'&&at!=='*'&&at!=='{')continue
    let depth=0
    while(at!==undefined&&at!==';'&&at!=='='){
      if(!depth&&(at==='import'||at==='export'||at==='require'))break
      const t=take()
      if(t==='{')depth++
      if(t==='}')depth--
      if(!depth&&t==='from'&&literal()){
        const ref=take().literal
        if(ref)onReference(ref,typeOnly?'Types':keyword==='export'?'Re-exports':'Imports')
        break
      }
      if(!depth&&t==='}'&&at!=='from')break
    }
  }
}

function moduleTarget(ref,path,files,packages,graph){
  if(!ref||ref.length>1024||/[\x00-\x1f\\]/.test(ref)){
    graph.warnings.add('Invalid module paths were skipped.')
    return
  }
  if(ref.startsWith('./')||ref.startsWith('../')){
    const target=relative((folder(path)?folder(path)+'/':'')+ref.split(/[?#]/,1)[0])
    if(target&&files.has(target))return files.get(target).item
    if(target){
      const names=extensions.map(ext=>target+ext).concat(extensions.map(ext=>target+'/index'+ext))
      if(/\.[cm]?jsx?$/i.test(target)){
        const alias=target.replace(/\.([cm]?)jsx?$/i,'.$1ts')
        names.push(alias,alias+'x')
      }
      const matches=names.filter(name=>files.has(name))
      if(matches.length>1)graph.warnings.add('Ambiguous relative imports used the first matching module extension.')
      if(matches.length)return files.get(matches[0]).item
    }
    graph.warnings.add('Unresolved relative imports were skipped. Include the referenced files with their relative paths.')
    return
  }
  const builtin=/^node:[\w./-]+$/.test(ref)
  const match=ref.match(/^(?:@[\w.-]+\/)?[\w-][\w.-]*(?=\/|$)/)
  if(!builtin&&!match){
    graph.warnings.add('URLs, absolute paths and custom aliases were skipped. No external files were read.')
    return
  }
  const pkg=builtin?ref:match[0]
  if(!packages.has(pkg))packages.set(pkg,graph.item('external',pkg,{technology:builtin?'Node.js':'Package'}))
  return packages.get(pkg)
}

export function parseProject(files,options={}){
  check(Array.isArray(files)&&files.length&&files.length<=200,'Choose between 1 and 200 source files.')
  const graph=new ImportGraph(options,'Module dependencies','c4-code')
  const modules=new Map(),groups=new Map(),packages=new Map()
  let bytes=0
  for(const file of files){
    check(typeof file?.name==='string'&&file.name.length<=1024,'Use a relative file name up to 1,024 characters.')
    bytes+=sizeOf(file.text,limit-bytes)
    const raw=file.name.trim().replaceAll('\\','/')
    const path=relative(raw)
    check(path&&!/^(?:\/|[a-z]+:)|[\x00-\x1f]/i.test(raw),'Use relative module file names inside the selected project.')
    if(!extensions.some(ext=>path.toLowerCase().endsWith(ext))){
      graph.warnings.add('Only JavaScript and TypeScript files were analyzed.')
      continue
    }
    check(!modules.has(path),'Duplicate module path. Give each source file a distinct relative name.')
    modules.set(path,{text:file.text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n')})
  }
  check(modules.size,'Select JavaScript or TypeScript files.')
  for(const [path,file] of modules){
    const dir=folder(path)
    if(dir&&!groups.has(dir))groups.set(dir,graph.item('boundary',dir))
    file.item=graph.item('component',base(path),{parent:groups.get(dir)?.id,key:path,
      technology:/\.[cm]?tsx?$/i.test(path)?'TypeScript':'JavaScript'})
  }
  for(const [path,file] of modules){
    const links=new Map()
    scanModule(file.text,graph,(ref,role)=>{
      const target=moduleTarget(ref,path,modules,packages,graph)
      if(!target)return
      if(!links.has(target))links.set(target,new Set())
      links.get(target).add(role)
    })
    for(const [target,roles] of links)graph.link(file.item,target,[...roles].join(' · '))
  }
  if(!graph.edges.length)graph.warnings.add('No literal import paths connected the selected modules.')
  return graph.finish()
}

// SQL. Only identifiers and structure are retained. Quoted values and
// dollar-quoted function bodies are consumed as single opaque tokens.
const wordPattern=/^[\p{L}_][\p{L}\p{N}_$]*$/u
const identifier=t=>typeof t==='object'?t.name:typeof t==='string'&&wordPattern.test(t)?t:''
function* statements(text,graph){
  const word=/[\p{L}_][\p{L}\p{N}_$]*/uy,tag=/\$(?:[a-z_]\w*)?\$/iy
  let i=0,line=1,start=1,tokens=[],ignore=false
  function finish(){
    const result=tokens.length?{tokens,line:start}:null
    tokens=[];ignore=false
    return result
  }
  while(i<text.length){
    const c=text[i]
    if(/\s/.test(c)){if(c==='\n')line++;i++;continue}
    if(text.startsWith('--',i)){
      const end=text.indexOf('\n',i+2)
      i=end<0?text.length:end;continue
    }
    if(text.startsWith('/*',i)){
      let depth=1
      i+=2
      while(i<text.length&&depth){
        if(text.startsWith('/*',i)){depth++;i+=2}
        else if(text.startsWith('*/',i)){depth--;i+=2}
        else if(text[i++]==='\n')line++
      }
      expect(!depth,line,'Close the SQL block comment.')
      continue
    }
    if(c===';'){
      const result=finish()
      if(result)yield result
      i++;continue
    }
    if(!tokens.length)start=line
    let token
    word.lastIndex=tag.lastIndex=i
    const dollar=c==='$'&&tag.exec(text)?.[0]
    if(dollar){
      const end=text.indexOf(dollar,i+dollar.length)
      expect(end>=0,line,'Close the dollar-quoted SQL block.')
      while(i<end)if(text[i++]==='\n')line++
      i+=dollar.length;token='?'
    }else if(c==="'"||c==='"'||c==='\x60'){
      const escape=c==="'"&&/[eE]/.test(text[i-1]||'')
      const at=++i
      while(i<text.length){
        if(text[i]===c){
          if(text[i+1]!==c)break
          i++
        }else if(escape&&text[i]==='\\')i++
        if(text[i++]==='\n')line++
      }
      expect(i<text.length,line,'Close the quoted SQL value or identifier.')
      token=c==="'"?'?':{name:text.slice(at,i).replaceAll(c+c,c)}
      i++
    }else{
      const match=word.exec(text)?.[0]
      token=match?match.toLowerCase():c
      i+=match?.length||1
    }
    if(ignore)continue
    if(!tokens.length&&token!=='create'&&token!=='alter'){
      if(!['begin','commit','set','comment'].includes(token))graph.warnings.add('Statements outside table definitions were ignored.')
      ignore=true;continue
    }
    tokens.push(token)
  }
  const result=finish()
  if(result)yield result
}

function closing(tokens,index,line){
  expect(tokens[index]==='(',line,'Expected a parenthesized list of columns.')
  let depth=1
  for(let i=index+1;i<tokens.length;i++){
    if(tokens[i]==='(')depth++
    if(tokens[i]===')'&&!--depth)return i
  }
  expect(false,line,'Close the column list with a right parenthesis.')
}
function clauses(tokens,line){
  const result=[]
  let start=0,depth=0
  for(let i=0;i<tokens.length;i++){
    if(tokens[i]==='('||tokens[i]==='[')depth++
    if(tokens[i]===')'||tokens[i]===']')depth--
    expect(depth>=0,line,'Unexpected closing bracket in the table definition.')
    if(!depth&&tokens[i]===','){result.push(tokens.slice(start,i));start=i+1}
  }
  expect(!depth,line,'Unbalanced parentheses in the table definition.')
  if(tokens.length)result.push(tokens.slice(start))
  return result
}
function columnNames(tokens,index,line){
  const end=closing(tokens,index,line)
  const names=clauses(tokens.slice(index+1,end),line).map(parts=>identifier(parts[0]))
  expect(names.length&&names.every(Boolean),line,'Provide a list of key columns.')
  return {names,next:end+1}
}
function tableName(tokens,index,line){
  const head=identifier(tokens[index++])
  expect(head,line,'Provide a table name.')
  if(tokens[index]!=='.')return {name:head,schema:'',next:index}
  const name=identifier(tokens[index+1])
  expect(name&&tokens[index+2]!=='.',line,'Use a table name or a schema-qualified table name.')
  return {schema:head,name,next:index+2}
}
const tableKey=({schema,name})=>JSON.stringify([schema||'public',name])
function definition(table,tokens,line,graph){
  let i=0
  if(tokens[i]==='constraint'){
    expect(identifier(tokens[i+1]),line,'Name the table constraint.')
    i+=2
  }
  if(tokens[i]==='primary'&&tokens[i+1]==='key'){
    for(const k of columnNames(tokens,i+2,line).names)table.primary.add(k)
    return
  }
  if(['check','exclude','unique'].includes(tokens[i]))return
  if(tokens[i]==='like'){
    graph.warnings.add('Columns inherited through LIKE are not expanded.');return
  }
  let keys
  if(tokens[i]==='foreign'&&tokens[i+1]==='key'){
    const cols=columnNames(tokens,i+2,line)
    keys=cols.names;i=cols.next
    expect(tokens[i]==='references',line,'Add REFERENCES after the foreign key columns.')
  }else{
    const name=identifier(tokens[i++])
    expect(name&&identifier(tokens[i]),line,'Provide a column name and data type.')
    expect(!table.fields.has(name),line,'Duplicate column name in a table.')
    let type=identifier(tokens[i++])
    if(type==='double'&&tokens[i]==='precision'||type==='character'&&tokens[i]==='varying')type+=' '+tokens[i++]
    const field={type,required:false}
    table.fields.set(name,field)
    for(;i<tokens.length;i++){
      if(tokens[i]==='('){i=closing(tokens,i,line);continue}
      if(tokens[i]==='primary'&&tokens[i+1]==='key')table.primary.add(name)
      if(tokens[i]==='not'&&tokens[i+1]==='null')field.required=true
      if(tokens[i]==='references')break
    }
    if(i===tokens.length)return
    keys=[name]
  }
  const target=tableName(tokens,i+1,line)
  const columns=tokens[target.next]==='('?columnNames(tokens,target.next,line).names:[]
  expect(!columns.length||columns.length===keys.length,line,'Use the same number of columns on both sides of the foreign key.')
  table.refs.push({keys,target,columns,line})
}

function database(text,options){
  const graph=new ImportGraph(options,'Database schema'),tables=new Map(),groups=new Map()
  function ensure(ref,external=false){
    const key=tableKey(ref)
    if(!tables.has(key)){
      check(tables.size<200,'A diagram can contain up to 200 nodes, including referenced tables.')
      tables.set(key,{name:ref.name,schema:ref.schema,external,fields:new Map(),primary:new Set(),refs:[]})
    }
    return tables.get(key)
  }
  for(const {tokens:t,line} of statements(text,graph)){
    const create=t[0]==='create'
    let i=1
    while(['temporary','temp','global','local','unlogged'].includes(t[i]))i++
    if(t[i++]!=='table'){
      if(t[i-1]!=='schema')graph.warnings.add('Statements outside table definitions were ignored.')
      continue
    }
    const optional=t[i]==='if'
    if(optional){
      i++
      if(create&&t[i]==='not')i++
      expect(t[i++]==='exists',line,'Expected IF NOT EXISTS or IF EXISTS.')
    }
    if(t[i]==='only')i++
    const ref=tableName(t,i,line)
    i=ref.next
    if(create){
      if(t[i]==='as'||t[i]==='partition'||t[i]==='of'){
        graph.warnings.add('Only tables with explicit column definitions were imported.');continue
      }
      const end=closing(t,i,line),table=ensure(ref)
      if(table.created&&optional){graph.warnings.add('A repeated IF NOT EXISTS table was skipped.');continue}
      expect(!table.created,line,'Duplicate CREATE TABLE. Qualify table names with their schema.')
      table.created=true
      for(const field of clauses(t.slice(i+1,end),line))definition(table,field,line,graph)
      expect(!t.slice(end+1).some(x=>x==='create'||x==='alter'),line,'Separate SQL statements with semicolons.')
    }else{
      for(const clause of clauses(t.slice(i),line)){
        if(clause[0]!=='add'){
          graph.warnings.add('Only ADD clauses were imported from ALTER TABLE.');continue
        }
        let at=clause[1]==='column'?2:1
        const table=ensure(ref)
        if(clause[at]==='if'&&clause[at+1]==='not'&&clause[at+2]==='exists'){
          at+=3
          if(table.fields.has(identifier(clause[at])))continue
        }
        definition(table,clause.slice(at),line,graph)
      }
    }
  }
  check(tables.size,'No table definitions found. Use CREATE TABLE or ALTER TABLE with ADD.')
  // Resolve after all statements. Forward references and pg_dump-style
  // ALTER TABLE constraints can point to tables defined later in the file.
  for(const t of tables.values())for(const ref of t.refs){
    const {target}=ref
    let table=tables.get(tableKey(target))
    if(!target.schema&&t.schema){
      const local=tables.get(tableKey({...target,schema:t.schema}))
      if(local&&table&&local!==table)graph.warnings.add('Ambiguous unqualified foreign keys used their own schema.')
      table=local||table
    }
    ref.to=table||ensure(target,true)
    if(!ref.columns.length)ref.columns=[...ref.to.primary]
  }
  const grouped=[...tables.values()].some(t=>t.schema)
  for(const t of tables.values()){
    const schema=t.schema||'public'
    if(grouped&&!groups.has(schema))groups.set(schema,graph.item('boundary',schema))
    const primary=[...t.primary],fields=[...t.fields],foreign=new Set(t.refs.flatMap(r=>r.keys))
    if(t.external)graph.warnings.add('Referenced tables without definitions are shown as external nodes.')
    else if(!t.created)graph.warnings.add('Some tables have only ALTER TABLE definitions.')
    if(t.created&&[...primary,...foreign].some(k=>!t.fields.has(k)))graph.warnings.add('Some key columns are missing from the table definitions.')
    const detail=[primary.length?'PK '+primary.join(', '):'',foreign.size?'FK '+[...foreign].join(', '):'',
      fields.length?fields.length+(fields.length===1?' column':' columns'):''].filter(Boolean).join(' · ')
    const notes=fields.map(([name,f])=>[clean(name),clean(f.type),t.primary.has(name)?'PK':'',foreign.has(name)?'FK':'',
      f.required?'required':''].filter(Boolean).join(' · '))
    for(const ref of t.refs){
      const target=[ref.to.schema,ref.to.name].filter(Boolean).join('.')
      notes.push(clean(ref.keys.join(', ')+' → '+target+(ref.columns.length?' ('+ref.columns.join(', ')+')':'')))
    }
    t.item=graph.item(t.external?'external':'store',t.name,{key:schema+'_'+t.name,parent:groups.get(schema)?.id,
      technology:t.external?'Referenced table':'SQL table',detail,notes:notes.join('\n')})
  }
  for(const t of tables.values())for(const {to,keys,columns} of t.refs){
    const label=keys.join(', ')+(columns.length?' → '+columns.join(', '):'')
    graph.link(t.item,to.item,label,'data','FK')
  }
  return graph.finish()
}
