#!/usr/bin/env node
// Offline conversion and review. No MCP listener, provider or browser required.
import {createReadStream} from 'node:fs'
import {stat,writeFile} from 'node:fs/promises'
import {dirname,extname,relative,resolve,sep} from 'node:path'
import {check,validate} from './docs/src/model.js'
import {createTemplate,searchTemplates} from './docs/src/templates.js'
import {parseProject} from './docs/src/source-import.js'
import {maxBytes,parseArrows,asSVG} from './docs/src/transfer.js'
import {animatedSVG} from './docs/src/playback.js'
import {inputFormats,codeFormats,importDiagram,emitDiagram,analyzeDiagram,playbackRoute} from './docs/src/tooling.js'

const inputs=['json','arrows',...inputFormats]
const outputs=['json',...codeFormats,'svg','animated-svg','html','pdf']
const help=`Diagrams 0.4.0

  diagrams convert [input] [--from format] [--to format] [-o output] [--notes]
  diagrams analyze [input] [--from format] [--route start end] [--impact id] [--strict]
  diagrams templates [query]

Use --template id instead of input for a fresh library document.
Use - or omit the input or output for stdin or stdout. Text files use UTF-8.
Formats default to the file extension or JSON. Use --from openapi for API JSON.
Input formats    ${inputs.join(', ')}
Output formats   ${outputs.join(', ')}

  --from modules    Pass one or more JS/TS files or inline // File: path.ts sections
  --from manifest   Read an npm or VS Code extension package.json
  --route A B       Follow a directed path for analysis, sequence or animated-svg
  --impact ID       Include upstream and downstream distances in the review
  --notes           Include notes in Markdown, draw.io, HTML or PDF. JSON keeps them
  --strict          Exit 2 on review findings or import warnings. Errors exit 1
  -o, --output      Write directly to a file, especially for binary PDF output

Examples
  diagrams convert --template youtube -o architecture.md
  diagrams convert --from openapi api.json -o service.json
  diagrams convert --from manifest package.json -o dependencies.svg
  diagrams convert design.drawio -o design.md
  diagrams convert --template c4-container -o workspace.dsl
  diagrams convert --from compose compose.yaml -o services.svg
  diagrams convert --from kubernetes cluster.yaml -o workloads.md
  diagrams convert service.json -o service.svg
  diagrams analyze --template web --route user db --impact api --strict
`

function options([command,...args]){
  const converting=command==='convert',reviewing=command==='analyze'
  check(converting||reviewing||command==='templates','Use convert, analyze or templates. See --help.')
  const flags={output:1}
  if(converting||reviewing)Object.assign(flags,{from:1,template:1,route:2})
  if(converting)Object.assign(flags,{to:1,notes:0})
  if(reviewing)Object.assign(flags,{impact:1,strict:0})
  const opts={command,files:[]}
  for(let i=0;i<args.length;i++){
    const arg=args[i]
    if(arg==='--'){opts.files.push(...args.slice(i+1));break}
    if(arg==='-'||!arg.startsWith('-')){opts.files.push(arg);continue}
    const key=arg==='-o'?'output':arg.startsWith('--')?arg.slice(2):''
    check(Object.hasOwn(flags,key),'Unknown option '+arg+' for '+command+'. See --help.')
    check(!Object.hasOwn(opts,key),'Repeated option '+arg+'.')
    const count=flags[key],values=args.slice(i+1,i+1+count)
    check(values.length===count&&values.every(v=>v&&(v==='-'||!v.startsWith('-'))),'Missing value for '+arg+'.')
    opts[key]=count===2?values:count===1?values[0]:true
    i+=count
  }
  opts.output??='-'
  return opts
}

const extensions={mmd:'mermaid',dsl:'structurizr',md:'markdown',puml:'plantuml',gv:'dot',htm:'html',
  ts:'modules',tsx:'modules',mts:'modules',cts:'modules',js:'modules',jsx:'modules',mjs:'modules',cjs:'modules'}
function format(name,file,allowed,flag){
  const ext=extname(file).slice(1).toLowerCase()
  const inferred=Object.hasOwn(extensions,ext)?extensions[ext]:ext
  const id=name||inferred||'json'
  check(allowed.includes(id),'Choose '+flag+' from '+allowed.join(', ')+'.')
  return id
}

async function readInputs(files){
  let total=0
  const sources=[]
  for(const file of files){
    const chunks=[]
    for await(const chunk of file==='-'?process.stdin:createReadStream(file)){
      total+=chunk.length
      check(total<=maxBytes,'Use up to 2 MiB of input in total.')
      chunks.push(chunk)
    }
    try{sources.push(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))}
    catch{throw Error('Use UTF-8 input.')}
  }
  return sources
}

// Keep only project-relative names in the diagram. Read the explicitly named
// files once. An import or require in the source never causes another read.
function modules(files,sources){
  const paths=files.map(f=>resolve(f))
  let root=dirname(paths[0])
  while(dirname(root)!==root&&paths.some(p=>relative(root,p).split(sep)[0]==='..'))root=dirname(root)
  return parseProject(paths.map((path,i)=>({name:relative(root,path),text:sources[i]})))
}

async function load({files,from,template}){
  if(template){
    check(!files.length&&!from,'Use --template by itself as the input.')
    return {document:createTemplate(template),warnings:[]}
  }
  if(!files.length)files=['-']
  const kind=format(from,files[0],inputs,'--from')
  check(files.length===1||kind==='modules'&&!files.includes('-'),'Choose one input or multiple JS/TS files.')
  check(files.length<=200,'Choose up to 200 JS/TS files.')
  check(files[0]!=='-'||!process.stdin.isTTY,'Pipe input, supply a file or choose --template.')
  const sources=await readInputs(files),source=sources[0]
  if(kind==='json'){
    let data
    try{data=JSON.parse(source)}
    catch{throw Error('Invalid diagram JSON. Use --from to select a different input format.')}
    if(data?.openapi)throw Error('Use --from openapi for an OpenAPI 3 specification.')
    if(data?.name||data?.displayName)throw Error('Use --from manifest for a package.json file.')
    return {document:validate(data),warnings:[]}
  }
  if(kind==='arrows')return parseArrows(source)
  if(kind==='modules'&&(files.length>1||/\.[cm]?[jt]sx?$/i.test(files[0])&&!/^[ \t]*\/\/[ \t]*file:/im.test(source))){
    return modules(files,sources)
  }
  return importDiagram({format:kind,source})
}

const json=value=>JSON.stringify(value,null,2)+'\n'
const warn=messages=>messages.forEach(message=>console.error('Warning – '+message))

async function convert(d,{to,output,notes,route}){
  const kind=format(to,output,outputs,'--to')
  check(!notes||['markdown','drawio','pdf','html'].includes(kind),'Use --notes with Markdown, draw.io, PDF or HTML. JSON always includes notes.')
  check(!route||['sequence','animated-svg'].includes(kind),'Use --route with sequence or animated-svg output.')
  const [from,end]=route||[]
  if(kind==='json')return json(d)
  if(kind==='svg')return asSVG(d)
  if(kind==='animated-svg')return animatedSVG(d,playbackRoute(d,from,end))
  if(kind==='pdf'||kind==='html'){
    check(kind!=='pdf'||output!=='-'||!process.stdout.isTTY,'Use -o diagram.pdf or pipe the PDF to a file.')
    const {publish}=await import('./docs/src/delivery.js')
    try{
      const blob=await publish(kind,[{document:d}],{includeNotes:notes})
      return Buffer.from(await blob.arrayBuffer())
    }catch(error){
      if(kind==='pdf'&&error instanceof ReferenceError&&error.message.includes('document')){
        throw Error('Some characters need browser fonts. Export PDF in the editor or use HTML or SVG.')
      }
      throw error
    }
  }
  const result=emitDiagram({document:d,format:kind,includeNotes:notes,from,to:end})
  warn(result.warnings)
  return result.text
}

function review(d,warnings,{route,impact,strict}){
  const [from,to]=route||[]
  const report=analyzeDiagram({document:d,from,to,impact})
  const findings=['cycles','isolated','duplicates','unlabeled','overlaps','suggestions']
  if(strict&&(warnings.length||report.counts.components!==1||report.route===null||findings.some(k=>report[k].length))){
    process.exitCode=2
  }
  return json({...report,warnings})
}

async function write(output,data,files){
  if(output==='-'){process.stdout.write(data);return}
  const dest=await stat(output).catch(error=>{if(error.code!=='ENOENT')throw error})
  if(dest)for(const file of files){
    if(file==='-')continue
    const src=await stat(file)
    check(src.dev!==dest.dev||src.ino!==dest.ino,'Choose an output file different from the input.')
  }
  await writeFile(output,data)
}

async function main(args){
  if(!args.length||args.includes('--help')||args.includes('-h')){process.stdout.write(help);return}
  const opts=options(args)
  if(opts.command==='templates'){
    const found=searchTemplates(opts.files.join(' ')).map(({id,category,title,kind})=>({id,category,title,kind}))
    return write(opts.output,json(found),[])
  }
  const {document,warnings}=await load(opts)
  warn(warnings)
  const result=opts.command==='analyze'?review(document,warnings,opts):await convert(document,opts)
  await write(opts.output,result,opts.files)
}

try{await main(process.argv.slice(2))}
catch(error){
  console.error('Diagrams – '+error.message)
  process.exitCode=1
}
