import test from 'node:test'
import assert from 'node:assert/strict'
import {createTemplate,orient,searchTemplates,templateInfo} from '../docs/src/templates.js'
import {pathsFor} from '../docs/src/explore.js'
import {geometry} from '../docs/src/draw.js'
import {validate} from '../docs/src/model.js'

const series=[
  ['vscode','vscode-extensions','vscode-lsp','vscode-remote','plugin-system'],
  ['electron','electron-ipc','electron-local'],
  ['tauri','tauri-commands','tauri-capabilities']
]
const desktop=[...series.flat(),'webview2','blazor-hybrid','maui','wails','qt-webengine','flutter-desktop','avalonia','javafx-webview']

test('desktop architecture levels and technology searches open the expected designs',()=>{
  for(const family of series)for(const [i,id] of family.entries()){
    const t=templateInfo(id)
    assert.equal(t.level,i+1)
    assert.deepEqual(t.levels.map(l=>l.id),family)
  }
  for(const [query,id] of [
    ['Visual Studio Code','vscode'],['VS Code plugins','vscode-extensions'],['LSP','vscode-lsp'],
    ['Remote SSH','vscode-remote'],['plugin system','plugin-system'],['contextBridge','electron-ipc'],
    ['Tauri Rust','tauri-commands'],['WebView2','webview2'],['Blazor','blazor-hybrid'],['Qt WebEngine','qt-webengine'],
    ['Avalonia MVVM','avalonia'],['Wails Go','wails'],['Flutter desktop','flutter-desktop'],['JavaFX WebView','javafx-webview']
  ])assert.ok(searchTemplates(query,'Desktop').some(t=>t.id===id),query)
})

test('each desktop view has readable notes, official references and multiple live walkthroughs',()=>{
  for(const id of desktop){
    const t=templateInfo(id),d=validate(createTemplate(id))
    assert.equal(t.category,'Desktop')
    assert.ok(t.sources.length)
    for(const [label,url] of t.sources){
      assert.ok(label)
      assert.equal(new URL(url).protocol,'https:')
    }
    for(const n of d.model.nodes)assert.ok(n.notes?.length>=50,id+' / '+n.id)
    assert.ok(t.paths.length>=2,id)
    const paths=pathsFor(d)
    assert.deepEqual(paths.map(p=>[p.label,p.steps.map(n=>n.id).join(' ')]),t.paths,id)
    for(const p of paths){
      assert.ok(p.edges.length>=2,p.label)
      const copy=createTemplate(id)
      copy.model.edges=copy.model.edges.filter(e=>e.id!==p.edges[0].id)
      assert.ok(!pathsFor(copy).some(q=>q.label===p.label))
    }
  }
})

test('desktop diagrams keep unrelated modules outside process boundaries in both orientations',()=>{
  for(const id of desktop)for(const direction of ['LR','TB']){
    const d=orient(createTemplate(id),direction),boxes=geometry(d)
    for(const group of d.model.nodes.filter(n=>n.type==='boundary')){
      const a=boxes.get(group.id)
      assert.ok(d.model.nodes.some(n=>n.parent===group.id))
      for(const n of d.model.nodes.filter(n=>n.id!==group.id&&n.parent!==group.id)){
        const b=boxes.get(n.id)
        assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,[id,direction,group.id,n.id].join(' / '))
      }
    }
  }
})
