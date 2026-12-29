import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {posix as path} from 'node:path'
import {crc32} from 'node:zlib'
import {publish,zip} from '../docs/src/delivery.js'
import {createTemplate,lookup,templates} from '../docs/src/templates.js'
import {edge,empty,node,routes,shapes,themes,validate} from '../docs/src/model.js'
import {esc} from '../docs/src/draw.js'

const view=(id,source='current')=>{
  const document=createTemplate(id)
  return {document,level:lookup(id).level||null,source,title:document.model.title}
}
const atlas=()=>lookup('c4-context').levels.map(({id},i)=>view(id,['current','saved','reference','reference'][i]))
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
// The writers are browser modules. Exercise the same decode, sizing, URL
// lifetime and canvas paths under Node without depending on an installed UI.
function canvas(t){
  const decoded=[]
  const image=globalThis.Image,doc=globalThis.document
  t.after(()=>{
    if(image)globalThis.Image=image
    else delete globalThis.Image
    if(doc)globalThis.document=doc
    else delete globalThis.document
  })
  globalThis.Image=class{
    async decode(){
      const svg=await resolveObjectURL(this.src).text()
      this.naturalWidth=Number(svg.match(/width="(\d+)"/)[1])
      this.naturalHeight=Number(svg.match(/height="(\d+)"/)[1])
      decoded.push(this)
    }
  }
  globalThis.document={createElement(tag){
    assert.equal(tag,'canvas')
    return {
      getContext:()=>({
        drawImage(){},fillText(){},
        measureText:text=>({width:56*text.length}),
        getImageData:(x,y,w,h)=>({data:new Uint8Array(w*h*4).fill(255)})
      }),
      toBlob(done,type){done(new Blob([png],{type}))}
    }
  }}
  return decoded
}

async function archive(blob){
  const data=Buffer.from(await blob.arrayBuffer())
  const u16=i=>data.readUInt16LE(i),u32=i=>data.readUInt32LE(i)
  const end=data.length-22
  assert.equal(u32(end),0x06054b50)
  const files=new Map()
  let dir=u32(end+16),offset=0
  assert.equal(dir+u32(end+12),end)
  for(let i=0;i<u16(end+10);i++){
    assert.equal(u32(dir),0x02014b50)
    assert.equal(u32(dir+42),offset)
    assert.equal(u32(offset),0x04034b50)
    assert.equal(u16(offset+6),0x800)
    assert.equal(u16(offset+8),0)
    const n=u16(offset+26),size=u32(offset+18)
    const name=data.toString('utf8',offset+30,offset+30+n)
    assert.equal(name,data.toString('utf8',dir+46,dir+46+u16(dir+28)))
    assert.equal(size,u32(dir+24))
    const start=offset+30+n
    const bytes=data.subarray(start,start+size)
    assert.equal(crc32(bytes),u32(offset+14),name)
    assert.equal(crc32(bytes),u32(dir+16),name)
    files.set(name,bytes)
    offset=start+size
    dir+=46+n
  }
  assert.equal(dir,end)
  assert.equal(offset,u32(end+16))
  assert.equal(files.size,u16(end+10))
  return files
}
function checkRelationships(files){
  for(const [name,bytes] of files){
    if(!name.endsWith('.rels'))continue
    const xml=bytes.toString()
    const parent=path.dirname(path.dirname(name))
    const ids=new Set()
    for(const [,id,target] of xml.matchAll(/<Relationship Id="([^"]+)"[^>]* Target="([^"]+)"/g)){
      assert.ok(!ids.has(id))
      ids.add(id)
      assert.ok(files.has(path.join(parent,target)),name+' → '+target)
    }
    if(name==='_rels/.rels')continue
    const part=path.join(parent,path.basename(name,'.rels'))
    for(const [,id] of files.get(part).toString().matchAll(/r:(?:id|embed)="([^"]+)"/g))assert.ok(ids.has(id),name+' '+id)
  }
}
async function checkPdf(blob){
  assert.equal(blob.type,'application/pdf')
  const data=Buffer.from(await blob.arrayBuffer()).toString('latin1')
  assert.match(data,/^%PDF-1\.7/)
  const xref=Number(data.match(/startxref\n(\d+)\n%%EOF\n$/)[1])
  const [signature,count,,...lines]=data.slice(xref).split('\n')
  assert.equal(signature,'xref')
  const n=Number(count.substring(2))
  for(let i=1;i<n;i++){
    const offset=Number(lines[i-1].slice(0,10))
    assert.ok(data.startsWith(i+' 0 obj\n',offset))
  }
  for(const match of data.matchAll(/<< \/Length (\d+) [^\n]*>>\nstream\n/g)){
    const end=match.index+match[0].length+Number(match[1])
    assert.ok(data.startsWith('\nendstream',end))
  }
  assert.doesNotMatch(data,/\b(?:NaN|undefined|Infinity)\b/)
  return data
}

test('ZIP stores UTF-8 paths, binary bytes and directory CRCs',async()=>{
  const blob=zip(new Map([['data/café.txt','→ café'],['image.png',png]]))
  assert.equal(blob.type,'application/zip')
  const files=await archive(blob)
  assert.equal(files.get('data/café.txt').toString(),'→ café')
  assert.deepEqual(files.get('image.png'),png)
  for(const name of ['../oops','/absolute','a/../b','a\\b','C:/drive'])assert.throws(()=>zip([[name,'x']]))
  assert.throws(()=>zip([['one',''],['one','']]))
})
test('HTML is standalone, navigable across levels and escapes hostile labels and notes',async()=>{
  const views=atlas(),first=views[0]
  first.title=first.document.model.title='$& $\' / <script>hi()</script> & "quotes"'
  first.document.model.nodes[0].label='</text><img onerror="hi()">'
  first.document.model.nodes[0].notes='Internal draft\n</style><script>1</script>'
  const snapshot=structuredClone(views)
  const progress=[]
  const result=await publish('html',views,{onProgress:(n,total)=>progress.push([n,total])})
  const html=await result.text()
  assert.match(result.type,/^text\/html/)
  assert.deepEqual(progress,[[0,4],[1,4],[2,4],[3,4],[4,4]])
  assert.deepEqual(views,snapshot)
  assert.ok(html.includes(esc(first.title)))
  assert.doesNotMatch(html,/<script\b|<img\b|Internal draft|<link\b/i)
  assert.match(html,/Current view/)
  assert.match(html,/Saved view/)
  assert.match(html,/Reference example/)
  assert.match(html,/L4\s+\/\s+C4 · Code/)
  assert.match(html,/Request a shipment/)
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const [,id] of html.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert.ok(ids.includes(id),id)
  const notes=await (await publish('html',views,{includeNotes:true,includeDetails:false})).text()
  assert.match(notes,/Internal draft\n&lt;\/style&gt;&lt;script&gt;1&lt;\/script&gt;/)
  assert.doesNotMatch(notes,/Request a shipment|<script\b/)
})
test('Office files include vector diagrams, bounded PNG fallbacks and editable tables',async t=>{
  const images=canvas(t),views=atlas()
  views[0].document.model.nodes[0].notes='private note'
  views[0].document.model.nodes[0].label='X < Y & Z'
  for(const format of ['docx','pptx']){
    const blob=await publish(format,views)
    assert.match(blob.type,/^application\/vnd\.openxmlformats-officedocument\./)
    const files=await archive(blob)
    checkRelationships(files)
    const slides=format==='pptx',root=slides?'ppt':'word'
    assert.ok(files.has('[Content_Types].xml'))
    for(let i=1;i<=views.length;i++){
      assert.deepEqual(files.get(root+'/media/view-'+i+'.png'),png)
      assert.match(files.get(root+'/media/view-'+i+'.svg').toString(),/<svg /)
    }
    const xml=[...files.values()].join('')
    assert.doesNotMatch(xml,/private note|TargetMode="External"/)
    assert.match(xml,/X &lt; Y &amp; Z/)
    assert.match(xml,/asvg:svgBlip/)
    assert.match(xml,/Request a shipment/)
    assert.match(xml,slides?/<a:tbl>/:/<w:tbl>/)
    assert.match(xml,slides?/ppaction:\/\/hlinksldjump/:/w:val="Heading1"/)
    const annotated=await archive(await publish(format,views,{includeNotes:true,includeDetails:false}))
    const notes=[...annotated.values()].join('')
    assert.match(notes,/private note/)
    assert.doesNotMatch(notes,/Request a shipment/)
  }
  assert.equal(images.length,views.length*4)
  for(const image of images)assert.equal(resolveObjectURL(image.src),undefined)
})
test('PDF is vector, searchable, paginated and links its diagrams to technical pages',async()=>{
  const views=atlas()
  views[0].document.model.nodes[0].notes='Internal example'
  const data=await checkPdf(await publish('pdf',views))
  assert.match(data,/\/Type \/Outlines/)
  assert.match(data,/\/Subtype \/Link/)
  assert.match(data,/\/Type \/Pages \/Count \d+/)
  assert.match(data,/\(Customer\) Tj/)
  assert.match(data,/\(Request a shipment\) Tj/)
  assert.doesNotMatch(data,/Internal example|\/Subtype \/Image/)
  const charts=await checkPdf(await publish('pdf',views,{includeDetails:false}))
  assert.match(charts,/\/Type \/Pages \/Count 4\b/)
  assert.doesNotMatch(charts,/Request a shipment|Internal example/)
})
test('non-Latin labels, literal PDF characters and long notes round-trip through the writers',async t=>{
  canvas(t)
  const v=view('plant')
  v.title=v.document.model.title='Orders (A) / \\ [B]'
  v.document.model.nodes[0].label='東京'
  v.document.model.nodes[0].notes='StartOfNotes\n'+('f'.repeat(3980))+'\nEnd'
  const options={includeNotes:true,includeDetails:false}
  const data=await checkPdf(await publish('pdf',[v],options))
  assert.ok(data.includes('Orders \\(A\\) / \\\\ [B]'))
  assert.match(data,/\/ImageMask true/)
  assert.match(data,/\/ActualText <FEFF67714eac>/)
  assert.match(data,/\/ToUnicode/)
  assert.match(data,/StartOfNotes/)
  assert.match(data,/\(End\) Tj/)
  const deck=await archive(await publish('pptx',[v],options))
  const xml=[...deck].filter(([name])=>name.startsWith('ppt/slides/slide')).map(([,data])=>data.toString()).join('')
  assert.equal((xml.match(/<a:t>f+<\/a:t>/g)||[]).join('').match(/f/g)?.length,3980)
  assert.match(xml,/<a:t>東京<\/a:t>/)
})
test('a large graph keeps the original viewBox but bounds the raster allocation',async t=>{
  const images=canvas(t)
  const d=empty('Long graph')
  for(let i=0;i<200;i++){
    d.model.nodes.push(node('service','Item '+i,'n'+i))
    d.view.placements.push({id:'n'+i,x:-100000+i*1000,y:i%2?100000:-100000,pinned:false})
    for(const offset of [1,2])d.model.edges.push(edge('n'+i,'n'+((i+offset)%200),'x','data','e'+i+'_'+offset))
  }
  const views=[{document:validate(d)}]
  const files=await archive(await publish('pptx',views,{includeDetails:false}))
  assert.ok(images[0].naturalWidth*images[0].naturalHeight<=6000000)
  assert.ok(Math.max(images[0].naturalWidth,images[0].naturalHeight)<=4096)
  assert.match(files.get('ppt/media/view-1.svg').toString(),/viewBox="-100\d+ -100\d+ 199\d+ 200\d+"/)
  assert.ok(!files.has('ppt/slides/slide2.xml'))
  const data=await checkPdf(await publish('pdf',views,{includeDetails:false}))
  assert.match(data,/\(Item 199\) Tj/)
})
test('every template renders with varied palettes, shapes and connector styles',async t=>{
  canvas(t)
  const pick=(map,n)=>Object.keys(map)[n%Object.keys(map).length]
  for(const [i,template] of templates.entries()){
    const item=view(template.id),v=item.document.view
    v.theme=pick(themes,i)
    v.routing=pick(routes,i)
    if(i%3===0)for(const [j,p] of v.placements.entries())p.shape=pick(shapes,j)
    await checkPdf(await publish('pdf',[item],{includeNotes:true}))
  }
})
test('invalid inputs are rejected before creating a partial download',async()=>{
  await assert.rejects(publish('html',[]),/Choose a view/)
  await assert.rejects(publish('unknown',[view('plant')]),/Unknown/)
  const v=view('plant')
  v.document.model.nodes[0].id='"><script>'
  await assert.rejects(publish('docx',[v]),/invalid ID/)
})
