import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,node,example,validate,changes} from '../docs/src/model.js'
import {parseSource,emitSource} from '../docs/src/interop.js'
import {editSpecification,parseData} from '../docs/src/transfer.js'
import {standaloneMermaid} from '../docs/src/studio.js'
import {charts} from '../docs/src/charts.js'

test('valid large Unicode documents fit back through the same file picker',()=>{
  const d=empty()
  for(let i=0;i<200;i++){
    const n={...node('service','Test '+i),notes:'信'.repeat(4000)}
    d.model.nodes.push(n)
    d.view.placements.push({id:n.id,x:0,y:150*i,pinned:false})
  }
  const value=JSON.stringify(validate(d),null,2)
  assert.ok(Buffer.byteLength(value)>2097152)
  assert.deepEqual(parseData(value).document.model,d.model)
})
test('key order has no effect, missing notes stay intact and intentional empty notes replace prior content',()=>{
  const d=example('architecture')
  d.model.nodes[0].notes='remove_me'
  const other=structuredClone(d)
  other.model.nodes=other.model.nodes.map(n=>Object.fromEntries(Object.entries(n).reverse()))
  assert.deepEqual(changes(d,other).modified,[])
  const markdown=includeNotes=>emitSource('markdown',d,{includeNotes}).text.replace('remove_me','')
  const review=includeNotes=>editSpecification(d,parseSource('markdown',markdown(includeNotes),{keepBlankNotes:true}).document)
  assert.equal(review(false).counts.modified,0)
  assert.equal(review(true).counts.modified,1)
  assert.equal(review(true).next.model.nodes[0].notes,'')
  assert.equal(standaloneMermaid(markdown(true)),null)
})
test('a chart in a standalone Markdown fence is distinguishable from a specification',()=>{
  const fence='\x60\x60\x60'
  for(const {source} of charts){
    const wrapped=fence+'mermaid\n'+source+'\n'+fence
    assert.equal(standaloneMermaid(wrapped),source)
    assert.equal(standaloneMermaid(wrapped+'\n'+wrapped),null)
    assert.equal(standaloneMermaid(wrapped+'\n## Nodes\n'),null)
  }
})
