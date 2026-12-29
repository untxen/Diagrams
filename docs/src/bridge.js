// Outbound requests only to the loopback process started by the user's MCP client.
export function bridge({snapshot,onChange,onOffer,onError}){
  let key='',port='',cap=null,shared=false,hash='',poll,session=0,lastTicket='',receipt=null,syncing=false,queued=false
  const slot='diagrams.web.v1.pair'
  function remember(enabled){
    try{
      if(enabled)sessionStorage.setItem(slot,JSON.stringify({port,key}))
      else sessionStorage.removeItem(slot)
    }catch{if(enabled)onError('Tab storage is unavailable. Pair again after reloading.')}
  }
  async function post(route,body={},signal,keepalive=false){
    if(!['4178','4179'].includes(port))throw Error('Unsupported port')
    const data=JSON.stringify(body)
    if(new Blob([data]).size>524288)throw Error('The request exceeds 512 KiB.')
    const response=await fetch('http://127.0.0.1:'+port+'/api/'+route,{
      method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
      headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
      body:data,keepalive,signal:signal||AbortSignal.timeout(10000)
    })
    const json=await response.json()
    if(!response.ok)throw Error(json.error||'Unable to connect')
    return json
  }
  async function sync(){
    if(!cap)return
    if(syncing){queued=true;return}
    const generation=session, ack=receipt, sending=shared
    try{
      syncing=true
      const {document,selection}=snapshot()
      const current=JSON.stringify([document.id,document.revision,selection])
      const r=await post('sync',{...(shared?(hash===current?{}:{document,selection}):{share:false}),...ack})
      if(session!==generation)return
      if(ack===receipt)receipt=null
      hash=sending&&shared&&r.sharing!==false?current:''
      if(sending&&shared&&r.pending&&r.pending.ticket!==lastTicket){
        lastTicket=r.pending.ticket
        try{onOffer(r.pending)}
        catch(e){receipt={ticket:lastTicket,status:'stale'};onError(e.message)}
      }
    }catch(e){if(session===generation){disconnect();onError(friendly(e))}}
    finally{
      syncing=false
      if(queued){queued=false;sync()}
    }
  }
  function friendly(e){
    return e instanceof TypeError?'The local MCP server is unavailable. Check the port and local network access in your browser.':e.message
  }
  function disconnect(){
    if(key)post('disconnect',{},undefined,true).catch(()=>{})
    remember(false)
    session++;clearInterval(poll)
    cap=null;key='';hash='';shared=false;lastTicket='';receipt=null
    onChange(null)
  }
  async function refresh(){
    const generation=session
    const options=await post('capabilities')
    if(generation!==session)return
    if(options.profile!=='diagrams-v1'||!Array.isArray(options.providers))throw Error('Incompatible diagram profile.')
    cap=options;onChange(cap)
  }
  function start(){
    clearInterval(poll)
    poll=setInterval(sync,1800)
  }
  return {
    get capabilities(){return cap},
    refresh,
    async pair(number,pin,keep=false){
      disconnect()
      port=number
      const generation=session
      try{
        const r=await post('connect',{code:pin})
        if(session!==generation)return
        if(typeof r.key!=='string'||!r.key)throw Error('Invalid session')
        key=r.key
        await refresh()
        if(session===generation){remember(keep);start()}
      }catch(e){if(session===generation)disconnect();throw Error(friendly(e))}
    },
    async resume(){
      if(cap||key)return
      let saved
      try{saved=JSON.parse(sessionStorage.getItem(slot))}catch{return}
      if(!saved||!['4178','4179'].includes(saved.port)||!/^[-_a-zA-Z0-9]{43}$/.test(saved.key))return
      port=saved.port;key=saved.key
      const generation=++session
      try{
        await post('sync',{share:false})
        if(session!==generation)return
        await refresh()
        if(session===generation)start()
      }catch{if(session===generation){disconnect();onError('Session ended. Request a new PIN to reconnect.')}}
    },
    leave(){
      if(!key)return
      let keep=false
      try{keep=JSON.parse(sessionStorage.getItem(slot))?.key===key}catch{}
      if(!keep)return disconnect()
      post('sync',{share:false},undefined,true).catch(()=>{})
      session++;clearInterval(poll)
      cap=null;key='';hash='';shared=false;lastTicket='';receipt=null
      onChange(null)
    },
    share(value){shared=value;hash='';sync()},
    finish(ticket,status){if(ticket){receipt={ticket,status};sync()}},
    async ask(provider,prompt,signal){
      if(!cap?.providers.includes(provider))throw Error('Choose an available provider on this computer.')
      try{return (await post('ask',{...snapshot(),provider,prompt},signal)).proposal}
      catch(e){throw Error(friendly(e))}
    },
    stop(){if(key)post('stop').catch(()=>{})},
    disconnect
  }
}
