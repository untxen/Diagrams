import {Graph,decodeEntities,expect,nodeType} from './interop-core.js?v=0.5.0'
import {readMermaid,writeMermaid} from './interop-mermaid.js?v=0.5.0'

const aliases=new Map(Object.entries({
  from:'source',to:'target',sourceid:'source',targetid:'target',fromid:'source',toid:'target',
  name:'label',description:'detail',tech:'technology',group:'parent',groupid:'parent',parentid:'parent',
  nodeid:'id',edgeid:'id',connectionid:'id',nodetype:'type',edgetype:'type',connectiontype:'type',
  sourcename:'sourcelabel',targetname:'targetlabel'
}))
function column(value){
  const name=value.toLowerCase().replace(/[\s_-]/g,'')
  return aliases.get(name)||name
}
function headers(keys,allowed,line,graph){
  expect(new Set(keys).size===keys.length,line,'Duplicate columns. Use each column name once.')
  if(keys.some(k=>!allowed.includes(k)))graph.warnings.add('Columns outside the supported table format were ignored.')
}
function record(keys,cells,line,allowed){
  expect(cells.length<=keys.length,line,'Extra cells in a row. Check the delimiters and escape any literal separators.')
  return Object.fromEntries(keys.flatMap((k,i)=>allowed.includes(k)?[[k,cells[i]??'']]:[]))
}

// Keep generated text readable in a diff. Disarm Markdown delimiters, links,
// mentions, HTML and code fences while preserving pipes and line breaks.
const mdEscape={'&':'&amp;','<':'&lt;','>':'&gt;','|':'\\|','\n':'<br>'}
function markdown(s){
  return s.replace(/[&<>|\x60\\*\[\]~#$@\t\r\n]|:(?=\/\/)|(?<=\bwww)\.|^\s|\s$/gi,
    c=>mdEscape[c]??'&#'+c.charCodeAt(0)+';')
}
function unmark(s){
  return decodeEntities(s.trim().replace(/\\([\\|])/g,'$1').replace(/^\x60([^\x60]*)\x60$/,'$1').replace(/<br\s*\/?>/gi,'\n'))
}
const row=cells=>'| '+cells.map(markdown).join(' | ')+' |'
function table(head,rows){
  return [row(head),row(head.map(()=>'---')),...rows.map(row)].join('\n')
}

export function writeMarkdown(doc,includeNotes,preview=true){
  const {title,kind,nodes,edges}=doc.model
  const head=['ID','Type','Label','Group','Technology','Detail']
  if(includeNotes)head.push('Notes')
  const nodeRows=nodes.map(n=>[n.id,n.type,n.label,n.parent,n.technology,n.detail,...(includeNotes?[n.notes??'']:[])])
  const wires=edges.map(e=>[e.source,e.target,e.label,e.protocol,e.type,e.id])
  return [
    '# '+markdown(title),
    '**Kind** '+kind+'  \n**Direction** '+doc.view.direction,
    ...(preview?['\x60\x60\x60mermaid\n'+writeMermaid(doc)+'\x60\x60\x60',
    'Edit the tables below to change the diagram. Re-export to refresh the Mermaid preview.']:[]),
    '## Nodes',table(head,nodeRows),
    '## Connections',table(['From','To','Label','Protocol','Type','ID'],wires)
  ].join('\n\n')+'\n'
}

function splitRow(text,line){
  const cells=[]
  let start=text.startsWith('|')?1:0
  for(let i=start;i<text.length;i++){
    if(text[i]==='\\'&&(text[i+1]==='|'||text[i+1]==='\\')){i++;continue}
    if(text[i]!=='|')continue
    cells.push(text.slice(start,i))
    expect(cells.length<=64,line,'Use up to 64 table columns.')
    start=i+1
  }
  if(start<text.length)cells.push(text.slice(start))
  return cells.map(unmark)
}

const nodeKeys=['id','type','label','parent','technology','detail','notes']
const edgeKeys=['source','target','type','label','protocol','id']
function readTableHead(cells,section,line,graph){
  const keys=cells.map(column)
  const edge=section==='edges'||keys.includes('source')&&keys.includes('target')
  if(!section&&!edge&&!(keys.includes('id')&&(keys.includes('type')||keys.includes('label'))))return
  expect(edge?keys.includes('source')&&keys.includes('target'):keys.includes('id'),line,
    edge?'Add From and To columns for the connections.':'Add an ID column for the nodes.')
  headers(keys,edge?edgeKeys:nodeKeys,line,graph)
  return {keys,edge,groups:section==='groups'}
}

export function readMarkdown(text,options,mermaidOnly=false){
  const graph=new Graph(options,'Architecture specification')
  let section='',active,fence,block,title,hasTables=false,blockCount=0
  for(let line=1,start=0;start<text.length;line++){
    const end=text.indexOf('\n',start),at=start
    const raw=text.slice(start,end<0?text.length:end).trim()
    start=end<0?text.length:end+1
    if(fence){
      if(raw.startsWith(fence.marker)&&/^(\x60+|~+)$/.test(raw)){
        if(fence.mermaid){
          blockCount++
          block={text:text.slice(fence.start,at),line:fence.line+1}
        }
        fence=null
      }
      continue
    }
    const code=raw.match(/^(\x60{3,}|~{3,})\s*(\S*)/)
    if(code){
      active=null
      fence={marker:code[1],mermaid:code[2].toLowerCase()==='mermaid',start,line}
      continue
    }
    if(/^#\s+/.test(raw)&&!title){
      title=unmark(raw.slice(1));graph.titleLine=line
      active=null;section='';continue
    }
    if(mermaidOnly)continue
    if(raw.startsWith('#')){
      active=null
      const heading=raw.replace(/^#+\s*/,'').toLowerCase()
      section=/^(groups|boundaries)$/.test(heading)?'groups':/^(connections|edges|relationships)$/.test(heading)?'edges':
        /^(nodes|components|systems)$/.test(heading)?'nodes':''
      continue
    }
    const meta=raw.match(/^(\*\*)?(kind|direction)(?:\*\*\s+|:\s*)(.+)$/i)
    if(meta){
      const k=meta[2].toLowerCase()
      graph[k]=unmark(meta[3]);graph[k+'Line']=line
      continue
    }
    if(!raw.includes('|')){active=null;continue}
    const cells=splitRow(raw,line)
    if(!active){
      active=readTableHead(cells,section,line,graph)
      if(active)hasTables=true
      continue
    }
    if(cells.every(c=>/^:?-+:?$/.test(c)))continue
    const r=record(active.keys,cells,line,active.edge?edgeKeys:nodeKeys)
    if(active.edge)graph.connect({...r,line})
    else graph.add({...r,type:active.groups?'boundary':r.type,line})
  }
  expect(!fence?.mermaid,fence?.line,'Close the Mermaid code fence.')
  if(title)graph.title=title
  if(hasTables)return graph.finish()
  expect(block,0,'Add a Nodes table with ID and Label columns, or a fenced Mermaid flowchart.')
  expect(blockCount===1,0,'Import one Mermaid fence at a time, or include editable node and connection tables.')
  return readMermaid(block.text,{...options,title:title||options.title},block.line)
}

const csvKeys=['source','target','label','type','protocol','source_label','target_label','source_type','target_type',
  'source_group','target_group','id','source_technology','target_technology','source_detail','target_detail']
const names=csvKeys.map(column)
const unsafe=s=>/^[\t\r\n']|^\s*[=+\-@＝＋－＠]/u.test(s)
function quote(s,sep){
  if(unsafe(s))s="'"+s
  return s.includes(sep)||/["\r\n]|^\s|\s$/.test(s)?'"'+s.replaceAll('"','""')+'"':s
}

export function writeDelimited(doc,sep){
  const {nodes,edges}=doc.model
  const index=new Map(nodes.map(n=>[n.id,n])),seen=new Set()
  const rows=[csvKeys]
  function add(a,b={},e={}){
    seen.add(a.id);seen.add(b.id)
    rows.push([a.id,b.id,e.label,e.type,e.protocol,a.label,b.label,a.type,b.type,
      a.parent,b.parent,e.id,a.technology,b.technology,a.detail,b.detail])
  }
  for(const e of edges)add(index.get(e.source),index.get(e.target),e)
  for(const n of nodes)if(!seen.has(n.id))add(n)
  return rows.map(values=>values.map(s=>quote(s??'',sep)).join(sep)).join('\r\n')+'\r\n'
}

// RFC 4180 quoting also works with a tab delimiter. Track physical lines so
// a broken row after a multiline field can still be located in the file.
function* records(text,sep){
  let pos=0,line=1
  while(pos<text.length){
    const startLine=line,cells=[]
    while(true){
      expect(cells.length<64,line,'Use up to 64 edge-list columns.')
      if(text[pos]==='"'){
        const start=++pos
        while(pos<text.length){
          if(text[pos]==='"'){
            if(text[pos+1]!=='"')break
            pos++
          }else if(text[pos]==='\n'||text[pos]==='\r'&&text[pos+1]!=='\n')line++
          pos++
        }
        expect(pos<text.length,startLine,'Close the quoted field.')
        cells.push(text.slice(start,pos++).replaceAll('""','"'))
        while(text[pos]===' ')pos++
        expect(pos===text.length||[sep,'\n','\r'].includes(text[pos]),line,'Unexpected text after a quoted field.')
      }else{
        const start=pos
        while(pos<text.length&&text[pos]!==sep&&text[pos]!=='\n'&&text[pos]!=='\r'){
          expect(text[pos]!=='"',line,'Quote the entire field and double any quotes inside it.')
          pos++
        }
        cells.push(text.slice(start,pos))
      }
      if(text[pos]!==sep)break
      pos++
    }
    if(text[pos]==='\r')pos++
    if(text[pos]==='\n')pos++
    line++
    if(cells.some(s=>s.trim()))yield {cells,line:startLine}
  }
}

export function readDelimited(text,options,sep){
  const graph=new Graph(options,'Imported connections')
  let keys,generated=false
  for(let {cells,line} of records(text,sep)){
    if(!keys){
      keys=cells.map(s=>column(s.trim()))
      if(keys.includes('source')||keys.includes('target')){
        expect(keys.includes('source')&&keys.includes('target'),line,'Use source and target columns.')
        headers(keys,names,line,graph)
        generated=keys.join(',')===names.join(',')
        continue
      }
      expect(keys.length>=2&&keys.length<=5,line,'Start with source and target columns. Check the selected separator.')
      keys=names.slice(0,keys.length)
      graph.warnings.add('No header found. Read the columns as '+keys.join(', ')+'.')
    }
    // The exported dialect protects formula-like fields with an apostrophe.
    // Restrict reversal to the complete generated header.
    if(generated)cells=cells.map(s=>s[0]==="'"&&unsafe(s.slice(1))?s.slice(1):s)
    const r=record(keys,cells,line,names)
    function endpoint(side){
      const id=r[side].trim()
      expect(id,line,'Add a '+side+' ID.')
      const n=graph.nodes.get(id)||graph.add({id,line})
      for(const field of ['label','type','group','technology','detail']){
        let value=r[side+field]
        if(!value)continue
        if(field==='type')value=nodeType(value,line)
        if(field==='group')value=value.trim()
        const property=field==='group'?'parent':field
        expect(!n[property]||n[property]===value,line,'Conflicting '+field+' for an existing '+side+' ID.')
        n[property]=value
      }
      return id
    }
    const source=endpoint('source')
    if(!r.target.trim()){
      expect((r.sourcetype||r.sourcelabel)&&!keys.some(k=>(k.startsWith('target')||['type','label','protocol','id'].includes(k))&&r[k]),
        line,'Add a target ID. A standalone node needs a source label or source type and no connection fields.')
      continue
    }
    graph.connect({...r,source,target:endpoint('target'),id:r.id?.trim(),line})
  }
  for(const n of graph.nodes.values())if(n.parent&&!graph.nodes.has(n.parent)){
    graph.add({id:n.parent,type:'boundary',line:n.line})
  }
  return graph.finish()
}
