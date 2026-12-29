import test from 'node:test'
import assert from 'node:assert/strict'
import {templates,createTemplate} from '../docs/src/templates.js'
import {addCloudNotes} from '../docs/src/cloud-notes.js'

test('every Cloud component has notes and each new explanation is distinct',()=>{
  const seen=new Set()
  for(const {id} of templates.filter(t=>t.category==='Cloud')){
    const {model}=createTemplate(id)
    const nodes=model.nodes.map(({id,type})=>({id,type}))
    addCloudNotes({templateId:id,model:{nodes}})
    for(const [index,n] of model.nodes.entries()){
      if(n.type==='boundary')continue
      const location=id+'/'+n.id
      assert.ok(n.notes?.trim(),location)
      const note=nodes[index].notes
      if(note===undefined)continue // Previously authored in the template.
      assert.equal(n.notes,note,location)
      assert.ok(note.length>=90&&note.length<=260,location)
      assert.doesNotMatch(note,/[;:]/,location)
      assert.ok(!seen.has(note),'Repeated Cloud note at '+location)
      seen.add(note)
    }
  }
  assert.ok(seen.size>0)
})

test('Cloud notes keep authored text, intentional blanks and edits on later passes',()=>{
  const d=createTemplate('adf-watermark')
  const [last,range,stage]=['last','range','stage'].map(id=>d.model.nodes.find(n=>n.id===id))
  const original=range.notes
  assert.match(original,/120.*157/)
  last.notes='Read the timestamp from our audit table'
  stage.notes=''
  delete range.notes
  range.label='Custom window'
  d.model.nodes.reverse()
  addCloudNotes(d)
  assert.equal(range.notes,original)
  assert.equal(range.label,'Custom window')
  range.notes='Use the last ten minutes'
  addCloudNotes(d)
  assert.equal(range.notes,'Use the last ten minutes')
  assert.equal(last.notes,'Read the timestamp from our audit table')
  assert.equal(stage.notes,'')
  assert.equal(createTemplate('adf-watermark').model.nodes.find(n=>n.id==='range').notes,original)
  assert.match(createTemplate('s3').model.nodes.find(n=>n.id==='s2').notes,/ETag/)
})

test('Cloud notes use the template and node IDs together and skip unrecognized content',()=>{
  const noteFor=templateId=>{
    const node={id:'s0'}
    addCloudNotes({templateId,model:{nodes:[node]}})
    return node.notes
  }
  assert.match(noteFor('s3'),/video/)
  assert.match(noteFor('kafka'),/order ID/)
  for(const id of ['unknown','youtube','__proto__','constructor',undefined])assert.equal(noteFor(id),undefined)
  const nodes=[{id:'s0',type:'boundary'},{id:'s1',notes:null},{id:'custom'},{id:'__proto__'},{id:'constructor'},null]
  const before=structuredClone(nodes)
  addCloudNotes({templateId:'s3',model:{nodes}})
  assert.deepEqual(nodes,before)
  addCloudNotes({templateId:'s3'})
  addCloudNotes(null)
})
