import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBackup,previewBackup} from '../docs/src/backup.js'
import {readZip} from '../docs/src/delivery-zip.js'
import {storeDraft,readDrafts} from '../docs/src/mermaid-studio.js'
import {createTemplate} from '../docs/src/templates.js'
import {templateStore} from '../docs/src/library.js'
import {rackPlan} from '../docs/src/rack-lab.js'
import {validate} from '../docs/src/model.js'

function storage(block){
  const values=new Map()
  return {values,read:k=>values.get(k)??null,set(k,s){if(k===block)return false;values.set(k,s);return true},remove:k=>values.delete(k)}
}
const chart={name:'Schedule',chart:'gantt',theme:'default',source:'gantt\n  title Delivery\n'}
test('concurrent chart saves keep both edits and preserve the original draft identity',()=>{
  const s=storage(),prior=storeDraft(s,null,chart).draft
  const a=storeDraft(s,prior,{...chart,name:'First'})
  const b=storeDraft(s,prior,{...chart,name:'Second'})
  assert.equal(a.conflict,false)
  assert.equal(a.draft.id,prior.id)
  assert.equal(b.conflict,true)
  assert.notEqual(a.draft.id,b.draft.id)
  assert.deepEqual(readDrafts(s),[b.draft,a.draft])
})

async function archive(){
  const s=storage(),a=createTemplate('vscode'),b=createTemplate('vscode-extensions')
  const rows=[a,b].map(d=>({id:d.id,title:d.model.title,templateId:d.templateId,seriesId:a.id}))
  for(const d of [a,b])s.set('doc.'+d.id,JSON.stringify(d))
  s.set('index',JSON.stringify(rows))
  s.set('history.'+b.id,JSON.stringify([{name:'Before',date:Date.now(),document:b}]))
  s.set('rack.R12',JSON.stringify(rackPlan('R12')))
  s.set('test-connection','testing-key-never-include')
  s.set('provider','never-include')
  const templates=templateStore(s)
  templates.save(a,'Personal starter')
  templates.toggle('personal:'+templates.read().personal[0].id)
  templates.toggle('diagrams:vscode')
  storeDraft(s,null,chart)
  const {blob}=makeBackup({current:a,storage:s,seriesId:a.id,readLibrary:()=>rows})
  return {buffer:await blob.arrayBuffer(),a,b}
}
test('restoring produces independent documents while keeping linked levels, versions, favorites, drafts and rack plans',async()=>{
  const {buffer,a,b}=await archive()
  assert.doesNotMatch(new TextDecoder().decode(buffer),/never-include/)
  const files=readZip(buffer)
  assert.ok(files.has('workspace.json'))
  const s=storage()
  s.set('index','[{"id":"other","title":"Existing"}]')
  const importPlan=previewBackup(buffer)
  assert.match(importPlan.summary,/2 diagrams, 1 version, 1 Mermaid draft, 1 personal template, 1 rack plan/)
  assert.equal(s.values.size,1)
  assert.equal(importPlan.apply(s),0)
  const [x,y,z]=JSON.parse(s.read('index'))
  assert.equal(z.id,'other')
  assert.notEqual(x.id,a.id)
  assert.notEqual(y.id,b.id)
  assert.equal(x.seriesId,y.seriesId)
  assert.deepEqual(validate(JSON.parse(s.read('doc.'+x.id))).model,a.model)
  const v=JSON.parse(s.read('history.'+y.id))[0]
  assert.equal(v.document.id,y.id)
  assert.equal(v.name,'Before')
  const t=templateStore(s).read()
  assert.ok(t.favorites.includes('personal:'+t.personal[0].id))
  assert.ok(t.favorites.includes('diagrams:vscode'))
  assert.equal(readDrafts(s)[0].source,chart.source)
  assert.deepEqual(JSON.parse(s.read('rack.R12')),rackPlan('R12'))
  assert.throws(()=>importPlan.apply(s),/already restored/)
  assert.equal(previewBackup(buffer).apply(s),1)
})
test('restoring rolls back on quota failure and rejects corrupted files before changing storage',async()=>{
  const {buffer}=await archive(),s=storage('index')
  storeDraft(s,null,chart)
  const before=new Map(s.values)
  assert.throws(()=>previewBackup(buffer).apply(s),/storage/)
  assert.deepEqual(s.values,before)
  new Uint8Array(buffer)[200]^=1
  assert.throws(()=>previewBackup(buffer),/unmodified ZIP/)
  assert.throws(()=>previewBackup(buffer.slice(0,200)))
  assert.deepEqual(s.values,before)
})
