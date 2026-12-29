// Development only. Production serves the same static files from GitHub Pages.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'}
createServer(async(req,res)=>{
  try{
    const path=req.url.split('?')[0].replace(/^\/$/,'/index.html')
    if(req.headers.host!=='127.0.0.1:8080'||!['GET','HEAD'].includes(req.method)||
      !/^\/(?:src\/)?[a-z][a-z0-9.-]+$/.test(path)||!Object.hasOwn(mime,extname(path)))throw Error()
    const source=path==='/verify.html'?'./test/browser.html':
      path==='/verify-brain.html'?'./test/brain-browser.html':
      path==='/verify-algorithms.html'?'./test/algorithm-browser.html':'./docs'+path
    const file=await readFile(new URL(source,import.meta.url))
    res.writeHead(200,{'Content-Type':mime[extname(path)]+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(file)
  }catch{res.writeHead(404);res.end('Not found')}
}).listen(8080,'127.0.0.1',()=>console.log('Diagrams at http://127.0.0.1:8080/'))
