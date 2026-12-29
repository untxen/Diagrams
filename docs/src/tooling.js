// The CLI and MCP share the same in-memory operations. Inputs are supplied by
// the caller. Nothing here opens user files, loads URLs or reads a session.
import {check,validate} from './model.js?v=0.6.0'
import {analyze,impact,shortestPath} from './analysis.js?v=0.6.0'
import {sourceFormats,parseSource,emitSource} from './interop.js?v=0.6.0'
import {importFormats,parseImport} from './source-import.js?v=0.6.0'
import {parseDrawio,emitDrawio} from './drawio.js?v=0.6.0'
import {routesFor,sequenceSource} from './playback.js?v=0.6.0'

const formats=[...sourceFormats,...importFormats]
export const inputFormats=formats.filter(f=>f.canImport).map(f=>f.id).concat('drawio')
export const codeFormats=formats.filter(f=>f.canExport).map(f=>f.id).concat('drawio','sequence')

export async function importDiagram({format,source,title}){
  check(inputFormats.includes(format),'Choose an input format from '+inputFormats.join(', ')+'.')
  const parse=importFormats.some(f=>f.id===format)?parseImport:parseSource
  const result=format==='drawio'?await parseDrawio(source):parse(format,source)
  if(title!==undefined){
    result.document.model.title=title
    validate(result.document)
  }
  return result
}

function route(d,from,to){
  if(from===undefined&&to===undefined)return
  check(from!==undefined&&to!==undefined,'Supply both from and to module IDs for a route.')
  return shortestPath(d,from,to)
}

export function analyzeDiagram({document:d,from,to,impact:id}){
  validate(d)
  const report=analyze(d),path=route(d,from,to)
  if(path!==undefined)report.route=path
  if(id!==undefined)report.impact={id,...impact(d,id)}
  return report
}

// An explicit path must never silently fall back to all connections.
export function playbackRoute(d,from,to){
  validate(d)
  const path=route(d,from,to)
  if(path!==undefined){
    check(path?.edges.length,'No directed path between these modules. Choose two different, connected modules.')
    return {edges:path.edges.map(id=>d.model.edges.find(e=>e.id===id))}
  }
  const [all]=routesFor(d)
  check(all,'Connect two nodes first.')
  return all
}

export function emitDiagram({document:d,format,includeNotes=false,from,to}){
  check(typeof includeNotes==='boolean','Use a boolean for includeNotes.')
  check(!includeNotes||['markdown','drawio'].includes(format),'Only Markdown and draw.io source can include node notes.')
  if(format==='sequence'){
    const selected=playbackRoute(d,from,to)
    const warnings=selected.parallel?['Messages follow document order. Supply a route to show a directed path.']:[]
    return {text:sequenceSource(d,selected)+'\n',mime:'text/plain',extension:'mmd',warnings}
  }
  check(from===undefined&&to===undefined,'Only sequence output accepts a route.')
  if(format==='drawio')return {text:emitDrawio(d,{includeNotes}),mime:'application/xml',extension:'drawio',warnings:[]}
  return emitSource(format,d,{includeNotes})
}
