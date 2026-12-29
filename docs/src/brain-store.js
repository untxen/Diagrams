import {blank,validateVault} from './brain-model.js?v=0.6.0'

export const conflict='Another tab has saved changes. Merge the two copies before continuing.'
const mismatch=()=>Object.assign(new Error(conflict),{conflict:true})

// IndexedDB serializes the version check and write in the same transaction.
// No calls to the assistant bridge, diagram index or network are needed.
export async function openStore(practice=false,name='diagrams.second-brain') {
  if(practice){
    let current=blank()
    return {
      async read(){return structuredClone(current)},
      async write(v){
        if(v.version!==current.version)throw mismatch()
        current=structuredClone({...validateVault(v),version:v.version+1})
        return current.version
      }
    }
  }
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(name,1)
    req.onupgradeneeded=()=>req.result.createObjectStore('books')
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>reject(Error('Close older Second Brain tabs to finish the storage upgrade.'))
    req.onsuccess=()=>resolve(req.result)
  })
  db.onversionchange=()=>db.close()
  return {
    close(){db.close()},
    read(){return new Promise((resolve,reject)=>{
      const request=db.transaction('books').objectStore('books').get('library')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        try{resolve(validateVault(request.result??blank()))}catch(error){reject(error)}
      }
    })},
    write(vault){
      validateVault(vault)
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('books','readwrite')
        const store=tx.objectStore('books'),get=store.get('library')
        let stale=false
        tx.oncomplete=()=>resolve(vault.version+1)
        tx.onabort=()=>reject(stale?mismatch():tx.error||Error('This browser could not save your notes.'))
        get.onsuccess=()=>{
          if((get.result?.version??0)!==vault.version){stale=true;tx.abort();return}
          store.put({...vault,version:vault.version+1},'library')
        }
      })
    }
  }
}

// Coalesce typing without losing edits made while an earlier transaction is in flight.
export function session(store,initial,onChange=()=>{}) {
  let data=initial,base=structuredClone(initial),change=0,written=0,pending=null,timer
  let lastError=null
  function dirty(){
    change++
    clearTimeout(timer)
    onChange('pending')
    timer=setTimeout(()=>flush().catch(()=>{}),300)
  }
  async function drain(){
    while(written<change){
      const epoch=change,copy=structuredClone(data)
      const savedVersion=await store.write(copy)
      data.version=savedVersion
      copy.version=savedVersion
      base=copy
      written=epoch
    }
    lastError=null
    onChange('saved')
  }
  function flush() {
    clearTimeout(timer)
    if(!pending&&change!==written){
      pending=drain().catch(error=>{
        lastError=error
        onChange('error',error)
        throw error
      }).finally(()=>{pending=null})
    }
    return pending||Promise.resolve()
  }
  return {get data(){return data},get base(){return base},get unsaved(){return written!==change},get error(){return lastError},
    replace(next){data=validateVault(next);dirty()},dirty,flush}
}
