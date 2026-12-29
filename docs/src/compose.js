// Static inventory only. Accept JSON or a bounded YAML subset with indented
// mappings, lists, single-line flow collections and quoted strings. Never run
// templates, expand variables, follow includes, read files or evaluate tags.
import {check,validate} from './model.js?v=0.4.0'
import {Graph,expect} from './interop-core.js?v=0.4.0'

export const composeExample=`name: video-library
services:
  edge:
    image: nginx:alpine
    ports: ["8080:80"]
    depends_on: [catalog]
    networks: [public]
  catalog:
    image: example/catalog:2
    depends_on:
      database:
        condition: service_healthy
      cache:
        condition: service_started
    networks:
      public:
        aliases: [api]
      private: {}
  database:
    image: postgres:17
    healthcheck:
      test: ["CMD", "pg_isready"]
      interval: 5s
      timeout: 3s
      retries: 5
    networks: [private]
    volumes: [records:/var/lib/postgresql/data]
  cache:
    image: redis:7-alpine
    networks: [private]
networks:
  public: {}
  private:
    internal: true
volumes:
  records: {}`

export const kubeExample=`apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: {name: storefront}
spec:
  rules:
    - http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: catalog
                port: {number: 80}
---
apiVersion: v1
kind: Service
metadata: {name: catalog}
spec:
  selector: {app: catalog-api}
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: catalog-api}
spec:
  replicas: 3
  selector:
    matchLabels: {app: catalog-api}
  template:
    metadata:
      labels: {app: catalog-api}
    spec:
      containers:
        - name: api
          image: example/catalog:2
          ports: [{containerPort: 8080}]
          volumeMounts:
            - name: covers
              mountPath: /data
      volumes:
        - name: covers
          persistentVolumeClaim: {claimName: book-covers}
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: book-covers}
spec:
  accessModes: [ReadWriteMany]
  resources:
    requests: {storage: 20Gi}`

const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const entries=x=>object(x)?Object.entries(x):[]
const array=x=>Array.isArray(x)?x:[]
const own=(o,k)=>object(o)&&Object.hasOwn(o,k)?o[k]:undefined
const literal=x=>typeof x==='string'||typeof x==='number'?String(x):''
const name=x=>/^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,252}$/.test(literal(x))?String(x):''
const yes=x=>x===true||x==='true'
const unique=items=>[...new Set(items.filter(Boolean))]
const deferred='Dynamic values were omitted. Variables are never expanded.'
const noBlocks='Multiline block scalar values were omitted.'
const ignored='Environment values, commands, credentials and build arguments are omitted.'

// A colon separates a mapping key from its value only before whitespace or
// at the end of a block line. This preserves ports, image tags and mounts.
function scan(s,line,mode){
  let quote='',depth=0,start=0
  const values=[]
  for(let i=0;i<s.length;i++){
    const c=s[i]
    if(quote){
      if(quote==='"'&&c==='\\')i++
      else if(c===quote){
        if(c==="'"&&s[i+1]==="'")i++
        else quote=''
      }
      continue
    }
    if((c==='"'||c==="'")&&(!i||/[\s:,[{]/.test(s[i-1]))){quote=c;continue}
    if(mode==='comment'&&c==='#'&&(!i||/\s/.test(s[i-1])))return s.slice(0,i).trimEnd()
    if(c==='['||c==='{')depth++
    if(c===']'||c==='}')depth--
    if(depth)continue
    if(mode==='items'&&c===','){values.push(s.slice(start,i).trim());start=i+1}
    if(mode==='key'&&c===':'&&(!s[i+1]||/\s/.test(s[i+1])||s[i-1]==='"'||s[i-1]==="'"))return i
  }
  if(mode==='comment')return s.trimEnd()
  if(mode==='key')return -1
  expect(!quote&&depth===0,line,'Check the quotes and brackets in this inline collection.')
  if(s.slice(start).trim())values.push(s.slice(start).trim())
  expect(values.every(Boolean),line,'Remove the empty entry in this inline collection.')
  return values
}

function quoted(s,line){
  if(s[0]==='"'){
    try{const value=JSON.parse(s);if(typeof value==='string')return value}catch{}
    expect(false,line,'Use a complete double-quoted string with JSON escapes.')
  }
  if(s[0]==="'"){
    expect(/^'(?:[^']|'')*'$/.test(s),line,'Check this single-quoted string.')
    return s.slice(1,-1).replaceAll("''","'")
  }
  expect(!/^[!*&]|^<<$/.test(s),line,'Tags, YAML anchors, aliases and merges are unsupported. Use explicit values or JSON.')
  return s
}

function pair(s,line,record){
  const at=scan(s,line,'key')
  expect(at>0,line,'Expected a key followed by a colon and space.')
  const key=quoted(s.slice(0,at).trim(),line)
  expect(key&&key!=='<<'&&!Object.hasOwn(record,key),line,'Remove an empty, merged or duplicate mapping key.')
  return [key,s.slice(at+1).trim()]
}

function scalar(s,line,depth){
  expect(depth<48,line,'Use fewer than 48 levels of YAML nesting.')
  if(!s||/^(?:null|~)$/i.test(s))return null
  if(s[0]!=='['&&s[0]!=='{')return quoted(s,line)
  const list=s[0]==='['
  expect(s.endsWith(list?']':'}'),line,'Keep inline collections on one line and close all brackets.')
  const parts=scan(s.slice(1,-1),line,'items')
  if(list)return parts.map(item=>scalar(item,line,depth+1))
  const record=Object.create(null)
  for(const item of parts){
    const [key,value]=pair(item,line,record)
    record[key]=scalar(value,line,depth+1)
  }
  return record
}

function yaml(lines,warnings){
  let i=0
  function block(indent,depth){
    const {list,line}=lines[i]
    expect(depth<48,line,'Use fewer than 48 levels of YAML nesting.')
    const result=list?[]:Object.create(null)
    while(i<lines.length&&lines[i].indent===indent&&lines[i].list===list){
      const row=lines[i++]
      const [key,raw]=list?[result.length,row.text]:pair(row.text,row.line,result)
      const next=lines[i]
      if(/^[|>][+-]?\d?[+-]?$/.test(raw)){
        warnings.add(noBlocks)
        result[key]=null
      }else if(!raw&&next&&(next.indent>indent||!list&&next.list&&next.indent===indent)){
        result[key]=block(next.indent,depth+1)
      }else result[key]=scalar(raw,row.line,depth+1)
      expect(!lines[i]||lines[i].indent<=indent,lines[i]?.line,'Unexpected indentation. Use spaces and align sibling keys.')
    }
    return result
  }
  if(lines.length===1&&/^[{[]/.test(lines[0].text))return scalar(lines[0].text,lines[0].line,0)
  const out=block(lines[0].indent,0)
  expect(i===lines.length,lines[i]?.line,'Check indentation and the list markers.')
  return out
}

function documents(input,warnings){
  check(typeof input==='string'&&input.length<=2097152&&new TextEncoder().encode(input).length<=2097152,'Use up to 2 MiB of manifest text.')
  const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  check(text.trim(),'Paste a deployment manifest first.')
  if(/^\s*[{[]/.test(text)){
    try{return [JSON.parse(text)]}catch{throw Error('Use valid JSON, or start a YAML manifest with a mapping key.')}
  }
  const raw=text.split('\n'),out=[]
  check(raw.length<=60000,'Use up to 60,000 lines of YAML.')
  let rows=[],skip=null
  function flush(){
    if(rows.length)out.push(yaml(rows,warnings))
    rows=[]
  }
  for(const [index,source] of raw.entries()){
    const line=index+1
    let indent=source.length-source.trimStart().length
    if(skip!==null&&indent>skip)continue
    if(!source.trim())continue
    skip=null
    expect(!source.slice(0,indent).includes('\t'),line,'Indent YAML using spaces.')
    expect(source.length<=65536,line,'Split long YAML entries across mapping keys.')
    let text=scan(source.slice(indent),line,'comment')
    if(!text)continue
    if(!indent&&(text==='---'||text==='...')){flush();continue}
    if(/^-(?:\s|$)/.test(text)){
      const value=text.slice(1).trimStart()
      // Split "- name: web" into a sequence item and the first map key,
      // positioned exactly where sibling keys should start.
      if(value&&scan(value,line,'key')>0){
        rows.push({line,indent,list:true,text:''})
        indent+=text.length-value.length
        text=value
      }else{
        rows.push({line,indent,list:true,text:value})
        if(/^[|>][+-]?\d?[+-]?$/.test(value))skip=indent
        continue
      }
    }
    rows.push({line,indent,list:false,text})
    if(/:\s+[|>][+-]?\d?[+-]?$/.test(text))skip=indent
  }
  flush()
  check(out.length,'No deployment resources found.')
  return out
}

class Deployment extends Graph {
  constructor(options,title){
    super({direction:options.direction,title:options.title},title)
    this.seen=new Set()
  }
  short(value,max){
    if(value.length<=max)return value
    this.warnings.add('Long labels or lists were shortened to fit the canvas.')
    return value.slice(0,max-1)+'…'
  }
  item(type,label,technology,detail,notes,parent=''){
    const id=type+'_'+(this.nodes.size+1)
    return this.add({id,type,label:this.short(label,80),technology:this.short(technology,140),
      detail:this.short(detail,140),notes:this.short(notes.filter(Boolean).join('\n'),4000),parent})
  }
  link(source,target,label,protocol='',type='uses'){
    if(source===target){this.warnings.add('Self-references are omitted.');return}
    const record={source:source.id,target:target.id,label,protocol,type}
    const key=JSON.stringify(record)
    if(!this.seen.has(key)){this.connect(record);this.seen.add(key)}
  }
  finish(){
    const result=super.finish(),d=result.document
    const walks=traces(d.model)
    if(walks.length){d.view.walks=walks;validate(d)}
    return result
  }
}

// Offer a few editable dependency traces. A breadth-first search picks a
// short route to each reachable leaf and avoids cycles, isolated items and
// coincidental network membership. Prefer longer examples for the player.
function traces({nodes,edges}){
  const outgoing=new Map(nodes.map(n=>[n.id,[]])),incoming=new Set()
  const byId=new Map(nodes.map(n=>[n.id,n]))
  for(const edge of edges)if(edge.label!=='Joins'){
    outgoing.get(edge.source).push(edge)
    incoming.add(edge.target)
  }
  const paths=[]
  for(const first of nodes){
    if(incoming.has(first.id)||!outgoing.get(first.id).length)continue
    const queue=[{id:first.id,steps:[]}],seen=new Set([first.id])
    for(const {id,steps} of queue){
      const next=outgoing.get(id)
      if(!next.length)paths.push({start:first,end:byId.get(id),steps})
      if(steps.length>=12)continue
      for(const edge of next)if(!seen.has(edge.target)){
        queue.push({id:edge.target,steps:[...steps,edge.id]})
        seen.add(edge.target)
      }
    }
  }
  const labels=new Set()
  const brief=s=>s.length>30?s.slice(0,29)+'…':s
  return paths.sort((a,b)=>b.steps.length-a.steps.length).slice(0,8).map(({start,end,steps})=>{
    const side=n=>brief(start.label===end.label?n.technology+' '+n.label:n.label)
    const base=side(start)+' → '+side(end)
    let label=base,i=1
    while(labels.has(label.toLowerCase()))label=base+' · '+(++i)
    labels.add(label.toLowerCase())
    return {label,edges:steps}
  })
}

// Keep the public-facing image basename and tag. Drop registry prefixes,
// paths and digests. Reject URI credentials and templated references.
function imageOf(value,g){
  if(!value)return ''
  if(typeof value==='string'&&value.length<=512&&/^(?:[\w.-]+(?::\d+)?\/)*[\w.-]+(?::[\w.-]+)?(?:@sha256:[a-f0-9]{64})?$/.test(value))
    return value.split('/').pop().split('@')[0]
  g.warnings.add('Some image references were omitted. Use literal image names and tags.')
  return ''
}
function imageType(image){
  const base=image.split(':')[0].toLowerCase()
  if(['postgres','mysql','mariadb','redis','mongo','mongodb','elasticsearch','opensearch','qdrant','pgvector','milvus','weaviate','clickhouse-server','cassandra','valkey'].includes(base))return 'store'
  if(['nginx','traefik','haproxy','envoy','caddy','kong'].includes(base))return 'gateway'
  if(['rabbitmq','kafka','nats','mosquitto','eclipse-mosquitto'].includes(base))return 'broker'
  return 'service'
}
function port(value){
  const text=literal(value)
  if(!/^\d{1,5}(?:-\d{1,5})?$/.test(text))return ''
  const [a,b=a]=text.split('-').map(Number)
  return a>0&&a<=b&&b<=65535?text:''
}
function transport(value){
  const protocol=literal(value).toUpperCase()
  return ['TCP','UDP','SCTP'].includes(protocol)?protocol:'TCP'
}
function composePort(entry){
  let target,published,protocol
  if(object(entry))({target,published,protocol}=entry)
  else{
    const value=literal(entry)
    if(!/^(?:(?:\[[\da-fA-F:]+\]|[\d.]+):)?(?:[\d-]*:)?[\d-]+(?:\/(?:tcp|udp|sctp))?$/i.test(value))return ''
    const [binding,proto]=value.split('/')
    const fields=binding.split(':')
    protocol=proto;target=fields.pop();published=fields.pop()
  }
  if(!port(target)||published&&!port(published))return ''
  return (published?port(published)+' → ':'')+port(target)+'/'+transport(protocol)
}
function pairs(value){
  if(Array.isArray(value))return value.map(key=>[key,null])
  return entries(value)
}
function namedVolume(mount){
  if(object(mount)){
    if(mount.type&&mount.type!=='volume')return
    const source=name(mount.source)
    return source&&{source,readOnly:yes(mount.read_only)}
  }
  if(typeof mount!=='string'||/^[a-zA-Z]:[\\/]/.test(mount))return
  const parts=mount.split(':')
  if(parts.length<2||parts.length>3||!name(parts[0])||!parts[1].startsWith('/'))return
  return {source:parts[0],readOnly:parts[2]?.split(',').includes('ro')}
}

// Dependencies describe startup gates. Sharing a network by itself does not
// prove any request is sent between two services.
export function readCompose(text,options={}){
  const g=new Deployment(options,'Docker Compose')
  const sources=documents(text,g.warnings)
  check(sources.length===1,'Use one Compose file at a time. Combine overrides before importing.')
  const app=sources[0]
  check(object(app)&&entries(app.services).length,'Add a services mapping with at least one Compose service.')
  if(!options.title&&name(app.name))g.title=g.short('Compose · '+app.name,100)
  if(app.include!=null)g.warnings.add('Includes were skipped. Only services in this file are shown.')
  if(app.secrets||app.configs)g.warnings.add(ignored)
  const services=new Map(),networks=new Map(),volumes=new Map(),members=new Map()
  const explicit=entries(app.networks).length||entries(app.services).some(([,service])=>service?.networks)
  for(const [key,service] of entries(app.services)){
    check(name(key)&&object(service),'Each Compose service needs a literal name and a mapping of settings.')
    if(service.extends)g.warnings.add('Extended services are not loaded. Import the merged configuration for inherited settings.')
    if(service.profiles)g.warnings.add('All profile services are shown together.')
    if(!service.image&&!service.build)g.warnings.add('Some services have no local image or build declaration.')
    if(['environment','env_file','command','entrypoint','secrets','configs'].some(k=>Object.hasOwn(service,k))||service.build?.args)
      g.warnings.add(ignored)
    const image=imageOf(service.image,g)
    const rawPorts=array(service.ports).map(composePort)
    const ports=unique(rawPorts)
    if(service.ports!=null&&(!Array.isArray(service.ports)||rawPorts.some(p=>!p)))
      g.warnings.add('Some dynamic or unrecognized port bindings were omitted.')
    const expose=unique(array(service.expose).map(composePort))
    const notes=[image?'Container image '+image+'.':service.build?'Built from a local build definition.':'Compose service.',
      ports.length&&'Port bindings (host → container) '+ports.join(', ')+'. A single target requests a host port at runtime.',
      expose.length&&'Container-only ports '+expose.join(', ')+'.',
      service.healthcheck&&!yes(service.healthcheck.disable)&&'A health check is configured. Its command and runtime status are omitted.']
    const networksForService=[]
    if(service.network_mode){
      if(['host','none'].includes(service.network_mode))notes.push('Network mode '+service.network_mode+'.')
      else if(!literal(service.network_mode).startsWith('service:'))g.warnings.add('Some network modes could not be mapped.')
    }else{
      const used=pairs(service.networks)
      if(!used.length)used.push(['default',null])
      for(const [network,config] of used){
        if(!name(network)){g.warnings.add(deferred);continue}
        const aliases=unique(array(config?.aliases).map(name))
        networksForService.push(name(network))
        notes.push('Network '+network+(aliases.length?' with aliases '+aliases.join(', '):'')+'.')
      }
    }
    const deps=pairs(service.depends_on)
    if(deps.length)notes.push('Outgoing dependency arrows describe startup constraints. Only a health condition waits for a successful health check.')
    if(service.depends_on!=null&&!object(service.depends_on)&&!Array.isArray(service.depends_on))
      g.warnings.add('Use a list or map for depends_on.')
    if(!service.network_mode&&service.networks!=null&&!object(service.networks)&&!Array.isArray(service.networks))
      g.warnings.add('Use a list or map for networks.')
    members.set(key,networksForService)
    const detail=ports.length?ports.join(', '):expose.length?'Exposes '+expose.join(', '):service.build?'Local build':''
    services.set(key,g.item(imageType(image),key,image||'Compose service',detail,notes))
  }
  function dependency(key){
    if(!name(key)){g.warnings.add(deferred);return}
    const id=name(key)
    if(!services.has(id)){
      g.warnings.add('Undeclared service references appear as external dependencies.')
      services.set(id,g.item('external',id,'Missing service','',[
        'A service refers to this name, but there is no corresponding declaration in this source.']))
    }
    return services.get(id)
  }
  const startup=new Map([
    ['service_started','Starts after'],
    ['service_healthy','Waits for health'],
    ['service_completed_successfully','Waits for success']
  ])
  for(const [key,service] of entries(app.services)){
    const item=services.get(key)
    for(const [target,options] of pairs(service.depends_on)){
      const other=dependency(target)
      if(!other)continue
      const condition=options?.condition??'service_started'
      if(!startup.has(condition))g.warnings.add('Unknown startup conditions use a generic dependency arrow.')
      const optional=options?.required===false||options?.required==='false'
      g.link(item,other,(optional?'Optional · ':'')+(startup.get(condition)||'Depends on'),startup.has(condition)?condition:'')
    }
    for(const link of array(service.links)){
      const [serviceName,alias]=literal(link).split(':')
      const target=dependency(serviceName)
      if(target)g.link(item,target,name(alias)?'Link as '+g.short(alias,120):'Links to')
    }
    if(literal(service.network_mode).startsWith('service:')){
      const target=dependency(service.network_mode.slice(8))
      if(target)g.link(item,target,'Shares network stack')
    }
    if(explicit)for(const id of members.get(key)){
      if(!networks.has(id)){
        const def=own(app.networks,id)
        if(id!=='default'&&def===undefined)g.warnings.add('Some networks are referenced but missing from the top-level network declarations.')
        const driver=['bridge','host','overlay','macvlan','ipvlan','none'].includes(def?.driver)?def.driver:''
        const detail=[driver,yes(def?.internal)&&'Internal',yes(def?.external)&&'External'].filter(Boolean).join(' · ')
        networks.set(id,g.item('system',id,'Compose network',detail,[
          'Membership is shown for each connected service. A shared network does not establish that the services exchange requests.']))
      }
      g.link(item,networks.get(id),'Joins')
    }
    if(service.volumes!=null&&!Array.isArray(service.volumes))g.warnings.add('Use a list of mounts for service volumes.')
    for(const mount of array(service.volumes)){
      const volume=namedVolume(mount)
      if(!volume){g.warnings.add('Host paths, temporary mounts and anonymous or dynamic volumes are omitted.');continue}
      const {source,readOnly}=volume
      if(!volumes.has(source)){
        const def=own(app.volumes,source)
        if(def===undefined)g.warnings.add('Some named volumes have no top-level declaration.')
        const external=yes(def?.external)||object(def?.external)
        volumes.set(source,g.item('device',source,'Named volume',external?'External volume':'Persistent storage',[
          external?'Compose expects this volume to exist outside the project.':'The Docker volume can persist when a container is replaced.',
          'Only named volumes are shown. Mount paths and driver options are omitted.']))
      }
      g.link(item,volumes.get(source),readOnly?'Mounts read-only':'Mounts','Volume','data')
    }
  }
  return g.finish()
}

const workloads=new Set(['Deployment','StatefulSet','DaemonSet','ReplicaSet','Pod','Job','CronJob'])
const resourceKinds=new Set([...workloads,'Ingress','Service','PersistentVolumeClaim'])
function flatten(documents,g){
  const resources=[]
  for(const source of documents){
    const items=Array.isArray(source)?source:source?.kind==='List'?array(source.items):[source]
    for(const item of items){
      if(!resourceKinds.has(item?.kind)){
        g.warnings.add('Unsupported resources such as Secrets and ConfigMaps were skipped.')
        continue
      }
      const ns=name(item.metadata?.namespace??'default'),id=name(item.metadata?.name)
      check(ns&&id&&object(item.spec),'Each supported resource needs a literal metadata.name, a valid namespace and a spec mapping.')
      resources.push({kind:item.kind,ns,id,spec:item.spec,metadata:item.metadata})
      check(resources.length<=200,'A diagram can contain up to 200 nodes, including namespace groups.')
    }
  }
  check(resources.length,'Include an Ingress, Service, workload or PersistentVolumeClaim in the manifest.')
  return resources
}

function endpoint(value){
  const p=port(value)
  if(p)return p
  return /^[a-z][a-z0-9-]{0,14}$/.test(literal(value))?String(value):''
}
function portMap(entry){
  const source=port(entry?.port)
  const target=endpoint(entry?.targetPort??source)
  return source&&target?(source===target?source:source+' → '+target)+'/'+transport(entry.protocol):''
}
function templateOf({kind,spec,metadata}){
  if(kind==='Pod')return {spec,metadata}
  if(kind==='CronJob')return spec.jobTemplate?.spec?.template
  return spec.template
}

function serviceSelects(selector,labels){
  const pairs=entries(selector)
  return pairs.length>0&&pairs.every(([key,value])=>typeof value==='string'&&own(labels,key)===value)
}
function ingressTargets(spec){
  const backends=[spec.defaultBackend,spec.backend]
  for(const rule of array(spec.rules))for(const path of array(rule?.http?.paths))backends.push(path?.backend)
  return backends.filter(Boolean)
}

export function readKubernetes(text,options={}){
  const g=new Deployment(options,'Kubernetes resources')
  const items=flatten(documents(text,g.warnings),g)
  const namespaces=new Map(),byKey=new Map(),work=[]
  const key=(ns,kind,id)=>ns+'/'+kind+'/'+id
  for(const {ns} of items)namespaces.set(ns,'')
  if(namespaces.size>1)for(const ns of namespaces.keys())
    namespaces.set(ns,g.item('boundary',ns,'Namespace','',['Resources in namespace '+ns+'.']).id)
  for(const item of items){
    const {ns,kind,id,spec}=item
    const index=key(ns,kind,id)
    check(!byKey.has(index),'A Kubernetes resource is repeated in the same namespace.')
    const parent=namespaces.get(ns)
    const notes=['Namespace '+ns+'.']
    let type='service',technology=kind,detail=''
    if(workloads.has(kind)){
      const template=templateOf(item)
      const pod=template?.spec
      if(!object(pod))g.warnings.add('Some workload templates were incomplete. Pod selectors and mounts may be missing.')
      const containers=array(pod?.containers)
      const images=unique(containers.map(c=>imageOf(c?.image,g)))
      if(containers.some(c=>c?.env||c?.envFrom||c?.command||c?.args))g.warnings.add(ignored)
      const ports=unique(containers.flatMap(c=>array(c?.ports).map(p=>port(p?.containerPort)?port(p.containerPort)+'/'+transport(p.protocol):'')))
      const replicaCount=/^\d{1,9}$/.test(literal(spec.replicas))?Number(spec.replicas):null
      const replicas=replicaCount!==null?replicaCount+(replicaCount===1?' replica':' replicas'):''
      if(images.length)notes.push('Container images '+images.join(', ')+'.')
      if(ports.length)notes.push('Declared ports '+ports.join(', ')+'.')
      if(replicas)notes.push('Desired scale '+replicas+'. Live readiness is unknown.')
      type=imageType(images[0]||'')
      detail=[replicas,images[0]].filter(Boolean).join(' · ')
      work.push({item,labels:template?.metadata?.labels,pod})
    }else if(kind==='Service'){
      type='gateway'
      const ports=unique(array(spec.ports).map(portMap))
      if(ports.length!==array(spec.ports).length)g.warnings.add('Unrecognized or repeated Service ports were skipped.')
      const mode=['ClusterIP','NodePort','LoadBalancer','ExternalName'].includes(spec.type)?spec.type:'ClusterIP'
      detail=ports.join(', ')||mode
      notes.push('Service type '+mode+'.')
      if(ports.length)notes.push('Service port → target port '+ports.join(', ')+'.')
      if(mode==='ExternalName')notes.push('This Service uses a DNS alias. The target hostname is omitted.')
      else if(entries(spec.selector).length)
        notes.push('Selects matching pod labels in this namespace. Each matching workload stands for its pods.')
      else notes.push('There is no pod selector. Endpoint configuration is outside this view.')
    }else if(kind==='Ingress'){
      type='gateway'
      detail='HTTP routing'
      notes.push('Backend arrows combine paths sharing a Service and port. Hostnames, paths, annotations and TLS material are omitted.')
    }else{
      type='device'
      const size=literal(spec.resources?.requests?.storage)
      detail=/^\d{1,12}(?:\.\d{1,6})?(?:[KMGTPE]i?|k|m)?$/.test(size)?size+' requested':'Storage claim'
      const modes=array(spec.accessModes).filter(mode=>['ReadWriteOnce','ReadWriteMany','ReadOnlyMany','ReadWriteOncePod'].includes(mode))
      if(modes.length)notes.push('Requested access '+unique(modes).join(', ')+'.')
      notes.push('A claim requests persistent storage. The bound volume and its provider require cluster state.')
    }
    item.node=g.item(type,id,technology,detail,notes,parent)
    byKey.set(index,item.node)
  }
  function lookup(ns,kind,id){
    if(!name(id)){g.warnings.add('Some resource references are incomplete or dynamic.');return}
    const index=key(ns,kind,id)
    if(!byKey.has(index)){
      g.warnings.add('Missing Services or claims appear as external resources.')
      byKey.set(index,g.item('external',name(id),kind,'Missing declaration',[
        'Referenced in namespace '+ns+'. The resource is outside the supplied set.'],namespaces.get(ns)))
    }
    return byKey.get(index)
  }
  for(const {node,kind,ns,spec} of items){
    if(kind==='Ingress'){
      for(const backend of ingressTargets(spec)){
        const svc=backend.service
        const target=lookup(ns,'Service',svc?.name??backend.serviceName)
        if(target)g.link(node,target,'Routes to',endpoint(svc?.port?.number??svc?.port?.name??backend.servicePort),'data')
      }
    }else if(kind==='Service'&&spec.type!=='ExternalName'){
      if(!entries(spec.selector).length){g.warnings.add('Selectorless Services have no inferred workloads.');continue}
      const matches=work.filter(w=>w.item.ns===ns&&serviceSelects(spec.selector,w.labels))
      if(!matches.length)g.warnings.add('Some Service selectors match no workloads in this manifest.')
      for(const w of matches)g.link(node,w.item.node,'Selects pods','Selector')
    }
  }
  for(const {item:{node,kind,ns,spec},pod} of work){
    for(const v of array(pod?.volumes)){
      if(!object(v?.persistentVolumeClaim))continue
      const target=lookup(ns,'PersistentVolumeClaim',v.persistentVolumeClaim.claimName)
      if(target)g.link(node,target,yes(v.persistentVolumeClaim.readOnly)?'Claims read-only':'Claims','PVC','data')
    }
    if(kind==='StatefulSet')for(const template of array(spec.volumeClaimTemplates)){
      const id=name(template?.metadata?.name)
      if(!id){g.warnings.add('Some volume claim templates lacked literal names.');continue}
      const target=g.item('device',id,'Claim template','One per pod',[
        'A StatefulSet requests an individual claim for each replica from this template.'],namespaces.get(ns))
      g.link(node,target,'Creates claims','PVC','data')
    }
  }
  return g.finish()
}
