import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,node,edge,example,layout,validate} from '../docs/src/model.js'
import {templates,createTemplate} from '../docs/src/templates.js'
import {geometry,vector} from '../docs/src/draw.js'
import {parseSource,emitSource,layoutSource,sourceFormats} from '../docs/src/interop.js'

const byId=({id})=>id
const get=(d,id)=>d.model.nodes.find(n=>n.id===id)
const parse=(id,text,options)=>parseSource(id,text,options).document
const source=(format,d,opts)=>emitSource(format,d,opts).text
const fence='\x60\x60\x60'

function assertLayout(d){
  validate(d)
  const boxes=geometry(d)
  for(const [i,n] of d.model.nodes.entries()){
    const b=boxes.get(n.id)
    if(n.parent){
      const p=boxes.get(n.parent)
      assert.ok(p.x<b.x&&p.y+32<b.y&&p.x+p.w>b.x+b.w&&p.y+p.h>b.y+b.h,'Inside '+n.parent)
    }
    for(const m of d.model.nodes.slice(i+1)){
      if(m.id===n.parent||n.id===m.parent)continue
      const c=boxes.get(m.id)
      assert.ok(b.x+b.w<=c.x||b.x>=c.x+c.w||b.y+b.h<=c.y||b.y>=c.y+c.h,
        d.model.title+' overlap between '+m.id+' and '+n.id)
    }
  }
}

test('all source examples work offline, produce editable graphs and honor the public contract',()=>{
  assert.deepEqual(sourceFormats.filter(f=>f.canImport).map(byId),['mermaid','markdown','csv','tsv','structurizr'])
  assert.deepEqual(sourceFormats.filter(f=>f.supportsNotes).map(byId),['markdown'])
  for(const f of sourceFormats){
    assert.ok(f.help&&f.label&&f.canExport)
    const d=f.canImport?parse(f.id,f.example):example()
    assert.ok(d.model.edges.length>1)
    for(const direction of ['LR','TB']){
      d.view.direction=direction
      assert.equal(layoutSource(d),d)
      assertLayout(d)
      const original=structuredClone(d)
      assert.deepEqual(layoutSource(d),original)
      assert.doesNotMatch(vector(d),/NaN|undefined/)
    }
    const result=emitSource(f.id,d)
    assert.equal(result.mime,f.mime)
    assert.equal(result.extension,f.extension)
    assert.ok(result.text.length)
    assert.ok(result.warnings.every(x=>typeof x==='string'))
  }
})

test('all templates preserve the editable model through Markdown and topology through each text format',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),initial=structuredClone(d)
    const markdown=source('markdown',d,{includeNotes:true})
    const spec=parse('markdown',markdown)
    assert.deepEqual(spec.model,d.model,t.id)
    assert.equal(spec.view.direction,d.view.direction)
    assertLayout(spec)
    assert.notEqual(spec.id,d.id)
    assert.equal(spec.templateId,undefined)
    const mermaid=source('mermaid',d)
    assert.ok(markdown.includes(fence+'mermaid\n'+mermaid+fence))
    for(const format of ['mermaid','csv','tsv']){
      const x=parse(format,source(format,d))
      assertLayout(x)
      assert.equal(x.model.nodes.length,d.model.nodes.length)
      for(const {id,label,type,parent,technology,detail} of d.model.nodes){
        const n=get(x,id)
        assert.ok(n,t.id+' '+id)
        assert.deepEqual([n.label,n.type,n.parent],[label,type,parent])
        assert.equal(n.notes,undefined)
        if(format!=='mermaid')assert.deepEqual([n.technology,n.detail],[technology,detail])
      }
      const endpoints=({source,target,label,protocol})=>({source,target,label,protocol})
      assert.deepEqual(x.model.edges.map(endpoints),d.model.edges.map(endpoints))
      if(format!=='mermaid')assert.deepEqual(x.model.edges,d.model.edges)
    }
    assert.match(source('dot',d),/^digraph architecture \{/)
    assert.match(source('plantuml',d),/^@startuml\n[\s\S]*\n@enduml\n$/)
    assert.deepEqual(d,initial)
  }
})

test('Mermaid chains, fan-out, comments, groups, quoted punctuation, directions and shape hints',()=>{
  const {document:d,warnings}=parseSource('mermaid',[
    '%% documentation',
    'graph TD; A([Start])-->B{Book now?}; B-- Yes -->checkout-api',
    '  subgraph payment ["Online &amp; in store"]',
    '    direction LR',
    '    checkout-api["Pay #quot;now#quot; #124; later"] ==>|Debit| db[(Ledger)]',
    '    db -. receipt .-> mail[[Send mail]] & log[Audit]',
    '  end',
    '  B-->|"No; return --> later"| stop((Done)) %% end here',
    '  mail & log --> stop'
  ].join('\r\n'))
  assertLayout(d)
  assert.equal(d.view.direction,'TB')
  assert.equal(get(d,'payment').label,'Online & in store')
  assert.equal(get(d,'checkout-api').label,'Pay "now" | later')
  assert.equal(get(d,'checkout-api').parent,'payment')
  assert.equal(get(d,'a').type,'start')
  assert.equal(get(d,'b').type,'decision')
  assert.equal(get(d,'db').type,'store')
  assert.equal(get(d,'mail').type,'component')
  assert.equal(get(d,'stop').type,'end')
  assert.deepEqual(d.model.edges.map(e=>e.label),['','Yes','Debit','receipt','receipt','No; return --> later','',''])
  assert.equal(d.model.edges[2].type,'command')
  assert.equal(d.model.edges[4].type,'event')
  assert.match(warnings.join(' '),/direction/)
  const styled=parseSource('mermaid','flowchart LR; a:::red --- b & c; classDef red fill:red; b <--> c')
  assert.equal(styled.document.model.edges.length,4)
  assert.match(styled.warnings.join(' '),/styling/)
  assert.match(styled.warnings.join(' '),/Undirected/)
})

test('source IDs stay distinct across case, non-ASCII names, long prefixes, repeated labels and reserved words',()=>{
  const prefix='prefix'.repeat(10)
  const d=parse('mermaid','flowchart LR\nAPI[App] --> api[App] --> 名称[App] --> 1[App]\n'+prefix+'a[A]-->'+prefix+'b[B]')
  assert.equal(d.model.nodes.length,6)
  assert.equal(d.model.edges[0].target,'api')
  assert.notEqual(d.model.edges[0].source,'api')
  assert.equal(new Set(d.model.nodes.map(byId)).size,6)
  const doc=empty()
  const ids=['end','graph','style','class','click','direction','start','a--b','x','o','a_u_d','constructor','e0']
  for(const id of ids)doc.model.nodes.push(node('service','Replica',id))
  ids.slice(1).forEach((id,i)=>doc.model.edges.push(edge(ids[i],id,'','data','link'+i)))
  const code=source('mermaid',layout(doc))
  assert.doesNotMatch(code,/^\s*(end|graph|click|style|class)\b/m)
  const back=parse('mermaid',code)
  assert.deepEqual(back.model.nodes.map(byId),ids)
  assert.ok(back.model.edges.every((e,i)=>e.source===ids[i]&&e.target===ids[i+1]))
})

test('a spec uses editable tables over a stale preview and accepts a separate Groups table',()=>{
  const text=[
    '# Online orders','Kind: c4-container','Direction: TD',fence+'mermaid','flowchart LR','stale --> graph',fence,
    '## Connections','From | To | Type | Protocol | Label','--- | --- | --- | --- | ---',
    'ui | api | Usage | HTTPS | GET /orders',
    '## Nodes','| Name | ID | Type | Group | Tech | Description |','|:--|--:|--|--|--|--|',
    '| Orders | ui | Client | shop | React | View |','| Orders | api | service | shop | Go | Read orders |',
    '## Groups','| ID | Name |','| --- | --- |','| shop | Order management |'
  ].join('\n')
  const d=parse('markdown',text,{title:'Fallback',direction:'LR'})
  assertLayout(d)
  assert.equal(d.model.title,'Online orders')
  assert.equal(d.model.kind,'c4-container')
  assert.equal(d.view.direction,'TB')
  assert.equal(get(d,'api').parent,'shop')
  assert.equal(get(d,'api').technology,'Go')
  assert.equal(get(d,'shop').type,'boundary')
  assert.equal(d.model.nodes.length,3)
  assert.equal(d.model.edges[0].type,'uses')
  const edited=source('markdown',d).replace('| ui | client | Orders |','| ui | client | Order list |')
  assert.equal(get(parse('markdown',edited),'ui').label,'Order list')
  const onlyFence='# Embedded\n'+fence+'js\nignore()\n'+fence+'\n~~~mermaid\nflowchart LR\nA-->B\n~~~'
  for(const f of ['markdown','mermaid']){
    const x=parse(f,onlyFence)
    assert.equal(x.model.nodes.length,2)
    assert.equal(x.model.title,'Embedded')
  }
})

test('special characters, markup, notes and line breaks stay data across source formats',()=>{
  const d=example('c4-container')
  d.id='dsecret123';d.templateId='privatetemplate';d.revision=1234
  const label=' “A” | B\\C "D" \x60E\x60 [link](URL) %%{} #34; &amp; <br>\n雪 ⭐ '
  const note='Hidden audit 852\n'+fence+'js\r\n| </script> ![x](https://test.invalid) | <br> &lt;'
  d.model.title='Repo @team \n#1 | a \\ b <script>\n'
  Object.assign(get(d,'web'),{label,notes:note,detail:'1 < 2 | 3 > 2',technology:'C#\t.NET'})
  d.model.edges[0].label='a · b | "a" #quot; ; --> | <script> \r\n &'
  d.model.edges[0].protocol='API · HTTP'
  for(const {id} of sourceFormats){
    const safe=source(id,d,{includeNotes:'false'})
    assert.doesNotMatch(safe,/Hidden audit 852|dsecret123|privatetemplate|templateId|placements/)
    if(id!=='markdown')assert.doesNotMatch(source(id,d,{includeNotes:true}),/Hidden audit 852/)
  }
  const md=source('markdown',d,{includeNotes:true})
  assert.doesNotMatch(md,/<script>|<\/script>|!\[x\]|@team/)
  assert.equal(md.split(fence).length,3)
  assert.deepEqual(parse('markdown',md).model,d.model)
  for(const f of ['mermaid','csv','tsv']){
    const back=parse(f,source(f,d))
    assert.equal(get(back,'web').label,label)
    assert.equal(back.model.edges[0].label,d.model.edges[0].label)
    assert.equal(back.model.edges[0].protocol,d.model.edges[0].protocol)
  }
})

test('edge lists honor delimiters, quoted newlines, isolated rows and spreadsheet-safe formulas',()=>{
  const csv='\ufeffsource,target,label,source_label,target_label,source_group,target_group\r\n'+
    'one,two,"Read ""records"", then\r\nretry",Replica,Replica,platform,platform\r\n'+
    'three,,,Standalone,,,'
  const d=parse('csv',csv,{title:'Workers',direction:'TB'})
  assert.equal(d.model.title,'Workers')
  assert.equal(d.view.direction,'TB')
  assert.equal(d.model.nodes.length,4)
  assert.equal(get(d,'platform').type,'boundary')
  assert.equal(get(d,'three').label,'Standalone')
  assert.equal(d.model.edges[0].label,'Read "records", then\r\nretry')
  const simple=parseSource('tsv','Frontend\tAPI\tReads\nAPI\tDatabase\tStores')
  assert.equal(simple.document.model.nodes.length,3)
  assert.match(simple.warnings.join(' '),/No header/)
  for(const value of ['=1+2','+SUM(B1)',' -1+1','@test',"'=A1",'\t12','＝5']){
    d.model.edges[0].label=value
    for(const f of ['csv','tsv']){
      const text=source(f,d)
      assert.ok(text.includes("'"+value),value)
      assert.equal(parse(f,text).model.edges[0].label,value)
    }
  }
})

test('DOT and PlantUML quote labels and keep external directives on inert text lines',()=>{
  const d=example('c4-container')
  d.model.title='@enduml\n!include x\n@startuml'
  get(d,'web').label='a"];\n evil -> extra; //\n[[url]] <img:X> %getenv("HOME")'
  const dot=source('dot',d)
  assert.match(dot,/subgraph cluster_n0 \{/)
  assert.match(dot,/shape=cylinder/)
  assert.doesNotMatch(dot,/^\s*evil -> extra/m)
  assert.ok(dot.includes('a\\"];\\n evil -> extra'))
  const plant=source('plantuml',d)
  assert.match(plant,/package "Orders"/)
  assert.match(plant,/database "Orders/)
  assert.equal(plant.match(/@(?:start|end)uml/g).length,2)
  assert.doesNotMatch(plant,/!include|<img:|%getenv|\[\[url\]\]/)
})

test('reject unsupported actions, code, ambiguous graphs and broken syntax with useful messages',()=>{
  for(const [text,pattern] of [
    ['sequenceDiagram\nAlice->>Bob: Hello',/flowchart/],
    ['%%{init: {"securityLevel":"loose"}}%%\nflowchart LR\nA',/directives/],
    ['flowchart LR\nA --> B\nclick A "https://example.org"',/Line 3.*links/],
    ['flowchart LR\nA["<img src=x onerror=alert()>"]',/HTML/],
    ['flowchart LR\nA["[item](javascript:alert())"]',/links/],
    ['graph RL\nA-->B',/direction/],
    ['graph LR\nsubgraph Outer\nsubgraph Inner',/Nested/],
    ['graph LR\nsubgraph Outer\nA-->B',/Close the subgraph/],
    ['graph LR\nend',/open subgraph/],
    ['graph LR\nA[Unclosed',/Close the label/],
    ['graph LR\nA-->A',/Self-connections/],
    ['graph LR\nA-->B;A-->B',/Duplicate connection/],
    ['graph LR\nA=>B',/connection/],
    ['graph LR\nA-->',/node ID/],
    ['graph LR\nA["&#0;"]',/control/],
    ['flowchart LR\nA['+'a'.repeat(81)+']',/80/]
  ])assert.throws(()=>parse('mermaid',text),pattern,text)
  for(const [text,pattern] of [
    ['# Title\nNo architecture here',/Nodes table/],
    ['## Nodes\nID | Label\n---|---\nA | One\nA | Another',/Duplicate node ID/],
    ['ID | Label | Group\na | App | missing',/Unknown group/],
    ['ID | Label | Type\na | App | ????',/node type/],
    ['ID | Label\na | App\n\nFrom | To\na | missing',/endpoint/],
    ['ID | Label | Notes\na | App | '+'x'.repeat(4001),/4000/],
    [fence+'mermaid\nflowchart LR\nA',/Close the Mermaid/]
  ])assert.throws(()=>parse('markdown',text),pattern)
  for(const [text,pattern] of [
    ['source,weight\na,b',/source and target/],
    ['source,target\na,',/target ID/],
    ['source,target,label\na,b,"a',/quoted field/],
    ['source,target,label\na,b,"a"junk',/Unexpected/],
    ['from,to,source_label\na,b,A\na,c,B',/Conflicting label/],
    ['source,target,label\na,b,"one\ntwo"\nb,b,c',/Line 4.*Self/]
  ])assert.throws(()=>parse('csv',text),pattern)
  assert.throws(()=>parse('plantuml','@startuml'),/import/)
  assert.throws(()=>emitSource('unknown',example()),/Unknown/)
  assert.throws(()=>parse('markdown',''),/Enter/)
})

test('respect UTF-8 byte limit and model limits, including expanded chains and cyclic graph layouts',()=>{
  assert.throws(()=>parse('csv','é'.repeat(1024*1024+1)),/2 MiB/)
  const rows=Array.from({length:200},(_,i)=>'n'+i)
  const chart='graph LR\n'+rows.join('-->')
  assertLayout(parse('mermaid',chart))
  assert.throws(()=>parse('mermaid',chart+'-->extra'),/200/)
  const join=list=>list.join(' & ')
  const full='flowchart TB\n'+join(rows.slice(0,20))+' --> '+join(rows.slice(20,40))
  assert.equal(parse('mermaid',full).model.edges.length,400)
  assert.throws(()=>parse('mermaid',full+' & extra'),/400/)
  const rich=empty('Long labels')
  for(let i=0;i<60;i++){
    const parent='group'+i
    rich.model.nodes.push(node('boundary','Group '+i,parent))
    for(const id of ['a','b'])rich.model.nodes.push({...node('person','Very long label '.repeat(5),id+i),
      parent,technology:'Member',detail:'A long detail '.repeat(10)})
    rich.model.edges.push(edge('a'+i,'b'+i,'','uses','ea'+i),edge('b'+i,'a'+((i+1)%60),'','uses','eb'+i))
  }
  for(const direction of ['LR','TB']){
    rich.view.direction=direction
    assertLayout(layoutSource(rich))
  }
})
