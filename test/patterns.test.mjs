import test from 'node:test'
import assert from 'node:assert/strict'
import {createTemplate,lookup,searchTemplates,orient,arrange} from '../docs/src/templates.js'
import {pathsFor} from '../docs/src/explore.js'
import {sequenceSource} from '../docs/src/playback.js'
import {comparison} from '../docs/src/workspace.js'
import {analyze} from '../docs/src/analysis.js'

const families={
  Creational:['abstract-factory','builder','factory-method','prototype','singleton'],
  Structural:['adapter','bridge','composite','decorator','facade','flyweight','proxy'],
  Behavioral:['chain-of-responsibility','command','interpreter','iterator','mediator','memento','observer','state','strategy','template-method','visitor']
}
const examples=['singleton','prototype','bridge','composite','flyweight','interpreter','iterator','mediator','memento','template-method','visitor']

test('all 23 classic design patterns are discoverable by family and by title',()=>{
  for(const [family,ids] of Object.entries(families)){
    const matches=searchTemplates(family,'Design patterns')
    for(const id of ids){
      const t=lookup(id)
      assert.equal(t.author,family,id)
      assert.ok(matches.includes(t),id)
      assert.equal(searchTemplates(t.title,'Design patterns')[0].id,id)
    }
  }
})

test('named walks cover each call and every participant in the added pattern examples',()=>{
  for(const id of examples){
    const d=createTemplate(id),paths=pathsFor(d)
    assert.ok(paths.length>=2,id)
    assert.equal(paths.length,lookup(id).paths.length,id)
    assert.equal(new Set(paths.map(p=>p.label)).size,paths.length,id)
    assert.deepEqual(new Set(paths.flatMap(p=>p.edges)),new Set(d.model.edges),id)
    assert.deepEqual(new Set(paths.flatMap(p=>p.steps)),new Set(d.model.nodes),id)
    assert.ok(d.model.nodes.every(n=>['class','interface'].includes(n.type)&&n.detail&&n.technology&&n.notes),id)
    assert.ok(d.model.edges.every(e=>e.label&&e.type==='uses'),id)
    for(const path of paths){
      const sequence=sequenceSource(d,path)
      assert.equal(sequence.match(/->>/g)?.length,path.edges.length,path.label)
    }
  }
})

test('changing layout preserves pattern semantics and deleting a branch keeps independent walks',()=>{
  for(const id of examples){
    const d=createTemplate(id)
    for(const direction of ['TB','LR']){
      const result=analyze(arrange(orient(d,direction)))
      assert.deepEqual(result.overlaps,[],id)
      assert.deepEqual(result.duplicates,[],id)
      assert.deepEqual(result.isolated,[],id)
      assert.equal(comparison(createTemplate(id),d).modified.length,0,id)
    }
    const paths=pathsFor(d)
    const branch=d.model.edges.find(e=>paths.some(p=>!p.edges.includes(e)))
    assert.ok(branch,id)
    d.model.edges=d.model.edges.filter(e=>e!==branch)
    const expected=paths.filter(p=>!p.edges.includes(branch))
    assert.deepEqual(pathsFor(d),expected,id)
  }
})
