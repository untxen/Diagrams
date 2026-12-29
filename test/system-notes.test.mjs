import test from 'node:test'
import assert from 'node:assert/strict'
import {templates,createTemplate} from '../docs/src/templates.js'
import {addSystemNotes} from '../docs/src/system-notes.js'

const categories=['Streaming','Social','Popular apps','AI','Advertising']

test('system templates explain every component and keep their original notes',()=>{
  const seen=new Set()
  for(const category of categories){
    const group=templates.filter(t=>t.category===category)
    assert.ok(group.length,category)
    for(const {id} of group){
      const {model}=createTemplate(id)
      const nodes=model.nodes.map(({id,type})=>({id,type}))
      addSystemNotes({templateId:id,model:{nodes}})
      for(const [index,n] of model.nodes.entries()){
        if(n.type==='boundary')continue
        const key=id+'/'+n.id
        assert.ok(n.notes?.trim(),key)
        const addition=nodes[index].notes
        if(addition===undefined)continue
        assert.equal(n.notes,addition,key)
        assert.ok(addition.length>=90&&addition.length<=260,key)
        assert.ok(!seen.has(addition),key)
        seen.add(addition)
      }
    }
  }
  assert.ok(seen.size>0)
  assert.match(createTemplate('youtube').model.nodes.find(n=>n.id==='original').notes,/PostgreSQL/)
})

test('custom notes, deliberate blanks and later edits survive repeated annotation',()=>{
  const d=createTemplate('gmail-sync')
  const [custom,blank,missing]=['notice','prior','ask'].map(id=>d.model.nodes.find(n=>n.id===id))
  const original=missing.notes
  custom.notes='Team mailbox'
  blank.notes=''
  delete missing.notes
  addSystemNotes(d)
  assert.equal(missing.notes,original)
  missing.notes='Edited after adding the note'
  addSystemNotes(d)
  assert.equal(custom.notes,'Team mailbox')
  assert.equal(blank.notes,'')
  assert.equal(missing.notes,'Edited after adding the note')
  assert.equal(createTemplate('gmail-sync').model.nodes.find(n=>n.id===missing.id).notes,original)
})

test('system notes skip unknown identifiers, boundaries and incomplete documents',()=>{
  const nodes=[{id:'viewer',type:'boundary'},{id:'added'},{id:'constructor'},{id:'__proto__'},null]
  const original=structuredClone(nodes)
  addSystemNotes({templateId:'youtube',model:{nodes}})
  assert.deepEqual(nodes,original)
  for(const templateId of ['unlisted','constructor','__proto__',undefined]){
    const node={id:'viewer'}
    addSystemNotes({templateId,model:{nodes:[node]}})
    assert.equal(node.notes,undefined)
  }
  addSystemNotes({templateId:'youtube'})
  addSystemNotes(null)
})
