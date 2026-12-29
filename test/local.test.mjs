import test from 'node:test'
import assert from 'node:assert/strict'
import {createTemplate,templates} from '../docs/src/templates.js'
import {localQuestion} from '../docs/src/local.js'
import {pathsFor} from '../docs/src/explore.js'

test('local commands answer from the open module details and respond to diagram changes',()=>{
  const d=createTemplate('youtube-storage')
  const bucket=d.model.nodes.find(n=>n.label==='Source bucket')
  assert.match(localQuestion(d,'Explain source bucket').answer,/Google Cloud Storage/)
  bucket.notes='Versioned master media'
  assert.match(localQuestion(d,'What is this?',[bucket.id]).answer,/Versioned master media/)
  assert.match(localQuestion(d,'Who calls Upload API?').answer,/Upload client/)
  assert.match(localQuestion(d,'Impact of Upload API').answer,/Chunk writer/)
  const route=localQuestion(d,'Play from Upload client to Transcoder')
  assert.ok(route.play)
  assert.ok(route.ids.length>1)
  assert.match(route.answer,/Transcoder/)
  assert.match(localQuestion(d,'Path Transcoder -> Upload client').answer,/No directed path/)
  for(const s of ['New work → Test','+ Queue -> Receiver','Explain -> Save','any request'])assert.equal(localQuestion(d,s),null)
})
test('every template can be checked, explained and played offline from the prompt',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),path=pathsFor(d)[0]
    const before=JSON.stringify(d)
    assert.ok(localQuestion(d,'help').answer)
    assert.ok(localQuestion(d,'Check diagram').review)
    assert.ok(localQuestion(d,'Explain '+path.steps[0].id).module,t.id)
    assert.ok(localQuestion(d,'Play '+path.steps[0].id+' → '+path.steps[1].id).play,t.id)
    assert.equal(JSON.stringify(d),before)
  }
})
