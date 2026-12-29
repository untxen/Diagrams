import test from 'node:test'
import assert from 'node:assert/strict'
import {templates,createTemplate} from '../docs/src/templates.js'
import {addDesignNotes} from '../docs/src/design-notes.js'

const categories=new Set(['Applications','Architecture styles','Web','C4','Engineering','Industrial','Design patterns','Basics'])

test('new design examples include a distinct explanation for every non-boundary node',()=>{
  const seen=new Set()
  for(const t of templates.filter(t=>categories.has(t.category)||t.id==='winui')){
    const d=createTemplate(t.id)
    for(const n of d.model.nodes){
      if(n.type==='boundary')continue
      const location=t.id+'/'+n.id
      assert.equal(typeof n.notes,'string',location)
      const note=n.notes.trim()
      assert.ok(note.length>=90&&note.length<=260,location)
      assert.ok(!seen.has(note),'Repeated note at '+location)
      seen.add(note)
    }
  }
})

test('design notes preserve existing text and intentional blanks across repeated applications',()=>{
  const d=createTemplate('game')
  const find=id=>d.model.nodes.find(n=>n.id===id)
  const saved=find('logic').notes
  const originalClock=find('clock').notes
  find('input').notes='Use the second controller'
  find('action').notes=''
  delete find('logic').notes
  find('logic').label='Custom label'
  addDesignNotes(d)
  addDesignNotes(d)
  assert.equal(find('input').notes,'Use the second controller')
  assert.equal(find('action').notes,'')
  assert.equal(find('clock').notes,originalClock)
  assert.equal(find('logic').notes,saved)
  assert.equal(find('logic').label,'Custom label')
  const fresh=createTemplate('game')
  assert.notEqual(fresh.model.nodes.find(n=>n.id==='input').notes,'Use the second controller')
})

test('design notes match stable IDs within the right template and skip custom nodes and groups',()=>{
  const nodes=[{id:'api'},{id:'db',type:'boundary'},{id:'custom'},{id:'constructor'}]
  const d={templateId:'web',model:{nodes}}
  addDesignNotes(d)
  assert.match(nodes[0].notes,/customer/)
  assert.deepEqual(nodes.slice(1),[{id:'db',type:'boundary'},{id:'custom'},{id:'constructor'}])
  const other={templateId:'whiteboard',model:{nodes:[{id:'api'}]}}
  addDesignNotes(other)
  assert.match(other.model.nodes[0].notes,/board/)
  for(const templateId of [undefined,'unknown','constructor','__proto__']){
    const unrecognized={templateId,model:{nodes:[{id:'api'},{id:'name'}]}}
    addDesignNotes(unrecognized)
    assert.deepEqual(unrecognized.model.nodes,[{id:'api'},{id:'name'}])
  }
})
