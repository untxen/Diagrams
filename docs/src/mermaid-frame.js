// Runs only in an opaque-origin sandbox without storage, network APIs or navigation rights.
// The renderer is loaded once. Only the result crosses the frame boundary.
const answer=payload=>parent.postMessage(payload,'*')
if(window!==parent){
  const script=document.createElement('script')
  script.src='https://cdn.jsdelivr.net/npm/mermaid@13.0.0/dist/mermaid.min.js'
  script.referrerPolicy='no-referrer'
  script.onload=()=>{
    try{
      const api=window.mermaid
      if(!api?.render)throw Error('Missing Mermaid renderer')
      const config={startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,htmlLabels:false,flowchart:{htmlLabels:false},maxTextSize:50000,maxEdges:500}
      api.initialize(config)
      let queued,busy=false
      async function generate(){
        if(busy)return
        busy=true
        while(queued){
          const {id,source,theme,format}=queued
          queued=null
          try{
            api.initialize({...config,theme})
            const result=await api.render('mmd'+id,source,{format})
            if(format==='ascii')answer({id,text:result.text})
            else answer({id,svg:result.svg})
          }catch(err){
            answer({id,error:String(err.message||err).slice(0,600)})
          }
        }
        busy=false
      }
      window.onmessage=({source,data})=>{
        if(source!==parent||!Number.isSafeInteger(data?.id)||typeof data.source!=='string'||data.source.length>50000)return
        queued=data
        generate()
      }
      answer({ready:true})
    }catch(error){answer({error:error.message})}
  }
  script.onerror=()=>answer({error:'Could not load Mermaid 13. Check your internet connection and try again.'})
  document.head.append(script)
}
