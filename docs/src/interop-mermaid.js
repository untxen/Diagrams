import {types} from './model.js?v=0.4.0'
import {Graph,decodeEntities,direction,expect} from './interop-core.js?v=0.4.0'

// Keep generated IDs clear of Mermaid keywords and link tokens, including
// user IDs such as "end", "click", "x" and "a--b". The type remains readable.
const name=n=>'n_'+n.type+'_'+n.id.replaceAll('_','_u').replaceAll('-','_d')
function alias(id){
  const m=id.match(/^n_([a-z]+)_([a-z](?:[a-z0-9]|_[ud])*)$/)
  return m&&Object.hasOwn(types,m[1])?{type:m[1],alias:m[2].replace(/_[ud]/g,t=>t==='_u'?'_':'-')}:{}
}
const encode=s=>s.replace(/["#&<>{}\[\]|%\\\x60$;:\t\r\n\u2028\u2029·]/g,c=>'#'+c.charCodeAt(0)+';')
const shapes={
  decision:['{','}'],store:['[(',')]'],bucket:['[(',')]'],component:['[[',']]'],
  gateway:['{{','}}'],person:['((', '))'],start:['([','])'],end:['([','])'],step:['(',')']
}

export function writeMermaid(doc){
  const {nodes,edges}=doc.model,lines=['flowchart '+doc.view.direction]
  const ids=new Map(nodes.map(n=>[n.id,name(n)]))
  const leaf=(n,pad)=>{
    const [left,right]=shapes[n.type]||['[',']']
    lines.push(pad+name(n)+left+'"'+encode(n.label)+'"'+right)
  }
  for(const n of nodes)if(!n.parent){
    const children=nodes.filter(c=>c.parent===n.id)
    if(!children.length){leaf(n,'  ');continue}
    lines.push('  subgraph '+name(n)+' ["'+encode(n.label)+'"]')
    for(const child of children)leaf(child,'    ')
    lines.push('  end')
  }
  for(const e of edges){
    const arrow=e.type==='event'?'-.->':e.type==='command'?'==>':'-->'
    const label=[encode(e.label),encode(e.protocol)].filter(Boolean).join(' · ')
    lines.push('  '+ids.get(e.source)+' '+arrow+(label?'|"'+label+'"|':'')+' '+ids.get(e.target))
  }
  return lines.join('\n')+'\n'
}

const forms=[
  ['(((',')))','terminal'],['((', '))','terminal'],['([','])','terminal'],['[(',')]','store'],
  ['[[',']]','component'],['{{','}}','gateway'],['[/','/]','step'],['[\\','\\]','step'],
  ['[',']',''],['(',')','step'],['{','}','decision'],['>',']','step']
]
// A dash in an identifier must precede another identifier character. This
// lets the scanner distinguish "order-api-->store" without splitting labels.
const identifier=/^[\p{L}\p{N}_][\p{L}\p{N}_.]*(?:-[\p{L}\p{N}_][\p{L}\p{N}_.]*)*/u
const styles='Mermaid styling and classes are omitted.'
const stop=rest=>!rest||rest.startsWith(';')||rest.startsWith('%%')

function literal(value,line){
  expect(value.length<=4096,line,'Shorten the label. Nodes support up to 80 characters and connections up to 140.')
  const plain=value.replace(/<br\s*\/?>/gi,'\n')
  expect(!/<\s*\/?\s*(?:script|img|svg|a|link|style|iframe|object|embed)\b|javascript\s*:|\]\s*\(/i.test(plain),line,
    'HTML, scripts and links are unsupported. Use plain text or Mermaid character entities.')
  return decodeEntities(plain,true)
}

export function readMermaid(text,options,startLine=1){
  const graph=new Graph(options,'Imported flowchart','flow')
  let header=false,group='',line=startLine
  for(let start=0;start<text.length;line++){
    const end=text.indexOf('\n',start)
    let rest=text.slice(start,end<0?text.length:end).trim()
    start=end<0?text.length:end+1
    if(!rest)continue
    const require=(ok,reason)=>expect(ok,line,reason)
    const eat=n=>{rest=rest.slice(n).trimStart()}
    const read=pattern=>{
      const m=rest.match(pattern)
      if(m)eat(m[0].length)
      return m?.[0]
    }
    const untilEnd=()=>{
      const i=rest.search(/;|%%/)
      const token=i<0?rest:rest.slice(0,i).trim()
      eat(i<0?rest.length:i)
      return token
    }
    // Quotes isolate label punctuation from the grammar. No part of a
    // source file is passed to a renderer, Markdown engine or JS evaluator.
    const label=close=>{
      let raw
      if(rest.startsWith('"')){
        const quote=read(/^"(?:[^"\\]|\\.)*"/)
        require(quote,'Close the quoted label with a double quote.')
        raw=quote.slice(1,-1).replace(/\\(["\\])/g,'$1')
        require(rest.startsWith(close),'Expected '+close+' after the quoted label.')
      }else{
        const i=rest.indexOf(close)
        require(i>=0,'Close the label with '+close+'.')
        raw=rest.slice(0,i).trim()
        eat(i)
      }
      eat(close.length)
      return raw
    }
    const vertex=()=>{
      const id=read(identifier)
      require(id,'Expected a node ID. Use a shape such as api["Order API"] for a label with spaces.')
      let n=graph.nodes.get(id)
      require(!n?.group,'A subgraph cannot be a connection endpoint. Use one of its members.')
      if(!n)n=graph.add({id,...alias(id),parent:group,line})
      const shape=forms.find(([open])=>rest.startsWith(open))
      if(shape){
        let [open,close,type]=shape
        eat(open.length)
        if((open==='[/'||open==='[\\')&&!rest.startsWith('"')){
          const end=rest.indexOf(']')
          if(end>0&&/[\\/]/.test(rest[end-1]))close=rest[end-1]+']'
        }
        const value=literal(label(close),line)
        require(value.trim(),'Add text inside the node shape.')
        if(n.label!==undefined&&value!==n.label)graph.warnings.add('Repeated node definitions use their last label.')
        n.label=value
        n.shape=type
        if(group){
          require(!n.parent||n.parent===group,'A node can only be in one subgraph.')
          n.parent=group
        }
      }else if(group&&!n.parent&&n.label===undefined)n.parent=group
      if(read(/^:::[\w-]+(?:,[\w-]+)*/))graph.warnings.add(styles)
      return id
    }
    const vertices=()=>{
      const ids=[vertex()]
      while(read(/^&/)){
        require(ids.length<200,'Use no more than 200 nodes in a chain.')
        ids.push(vertex())
      }
      return ids
    }
    const connector=()=>{
      let arrow=read(/^(?:<--+>|--+>|-\.+->|==+>|---+|-\.+-|===+)/),raw=''
      if(!arrow){
        const before=read(/^(?:--|-\.|==)/)
        require(before,'Expected a connection such as -->, -.-> or ==>. Start a new statement on a new line.')
        arrow=before==='-.'?'-.->':before==='=='?'==>':'-->'
        raw=label(before==='-.'?'.->':arrow)
      }else if(read(/^\|/))raw=label('|')
      if(!arrow.endsWith('>'))graph.warnings.add('Undirected links follow the order of the nodes in the text.')
      return {raw,both:arrow.startsWith('<'),type:arrow.startsWith('-.')?'event':arrow.startsWith('=')?'command':''}
    }
    while(rest){
      if(read(/^(?:;\s*)+/))continue
      require(!/^%%\s*\{/.test(rest),'Mermaid directives are unsupported. Remove configuration blocks.')
      if(rest.startsWith('%%'))break
      if(!header){
        require(read(/^(?:flowchart|graph)\b/i),'Start with flowchart LR, graph TD or flowchart TB.')
        const dir=read(/^[a-z]{2}\b/i)
        graph.direction=direction(dir||options.direction||'TB',line)
        header=true
        continue
      }
      require(!/^(?:click|href|link|call|callback|init)\b/i.test(rest),
        'Mermaid links, actions and scripts are unsupported. Remove the action.')
      if(read(/^subgraph\s+/i)){
        require(!group,'Nested subgraphs are unsupported. Use one level of groups.')
        const explicit=rest.match(identifier)?.[0]
        let id,value
        if(explicit&&rest.slice(explicit.length).trimStart().startsWith('[')){
          id=explicit;eat(id.length);eat(1);value=label(']')
        }else{
          value=rest.startsWith('"')?label(''):untilEnd()
          id=value
        }
        require(value.trim(),'Give the subgraph a title.')
        group=id
        graph.add({id,...alias(id),label:literal(value,line),type:'boundary',line,group:true})
      }else if(read(/^end(?=\s*(?:;|%%|$))/i)){
        require(group,'There is no open subgraph to end.')
        group=''
      }else if(read(/^direction\s+/i)){
        require(group&&read(/^(?:TB|TD|LR|BT|RL)\b/i),'Set direction on the opening flowchart line.')
        graph.warnings.add('Subgraphs use the direction of the whole diagram.')
      }else if(/^(?:style|linkStyle|classDef|class)\s+/i.test(rest)){
        untilEnd();graph.warnings.add(styles)
      }else{
        let from=vertices()
        while(!stop(rest)){
          const {raw,both,type}=connector(),to=vertices()
          for(const source of from)for(const target of to){
            const split=graph.nodes.get(source).alias&&graph.nodes.get(target).alias?raw.indexOf(' · '):-1
            const edge={type,label:literal(split<0?raw:raw.slice(0,split),line),
              protocol:split<0?'':literal(raw.slice(split+3),line),line}
            graph.connect({...edge,source,target})
            if(both)graph.connect({...edge,source:target,target:source})
          }
          from=to
        }
      }
      require(stop(rest),'Start the next statement on a new line or separate statements with a semicolon.')
    }
  }
  expect(header,0,'Start with flowchart LR, graph TD or flowchart TB.')
  expect(!group,graph.nodes.get(group)?.line,'Close the subgraph with end.')
  const sources=new Set(graph.edges.map(e=>e.source)),targets=new Set(graph.edges.map(e=>e.target))
  for(const n of graph.nodes.values()){
    if(n.type)continue
    n.type=n.shape==='terminal'?(targets.has(n.id)&&!sources.has(n.id)?'end':'start'):n.shape
  }
  return graph.finish()
}
