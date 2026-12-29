export function addInference(register){
  const ai=(id,...args)=>register(id,'AI',...args)
  ai('chatgpt','ChatGPT / Claude','From message to answer',
    'Send a message, build the conversation context and stream a reply. The streaming interfaces are public. This is a hypothetical chat service. Its components and fleet design are illustrative.',
    ['responses','claude','postgres'],({add,group,lines})=>{
      group('request','Chat application')
      group('model','Inference service')
      group('response','Streaming response')
      add('user','person','User',0,0)
      add('ui','client','Chat window',1,0,'request','Web or mobile')
      add('api','gateway','Request gateway',2,0,'request','Identity and quotas','Admit or retry',
        'Each request gets an ID so the system can cancel it, trace delays and recover from retries. Limits can apply to requests and token volume. Backpressure prevents a growing queue from exhausting memory.')
      add('chat','service','Turn coordinator',3,0,'request','Conversation state','Resolves the active thread')
      add('db','store','Conversation DB',3,1,'request','Example SQL store','Messages and references',
        'In this example, a durable store records messages, attachments by reference and the active branch. A read replica can serve older history. A new turn needs a consistent view of the latest write. OpenAI has published details of PostgreSQL scaling, while this schema is illustrative.')
      add('context','component','Context builder',4,0,'request','Token budget','History and instructions',
        'Combine the user message, relevant history, applicable instructions and permitted retrieved material. Reserve room for the answer. Longer inputs generally increase prefill work and cache memory.')
      add('docs','service','Optional retrieval',4,1,'request','Authorized sources')
      add('route','gateway','Model router',5.3,0,'model','Capacity and features')
      add('queue','queue','Waiting requests',6.3,0,'model','Admission control')
      add('engine','system','Model serving',6.3,1,'model','GPU worker pool','Prefill and decode',
        'Many requests can share a loaded copy of the same model. Each request retains its own sequence state. L2 shows how work is batched and routed. L3 follows a single decoding step.')
      add('choice','decision','Tool request?',5.3,1,'model','Typed result')
      add('tools','service','Tool executor',5.3,2,'model','Optional','Check permissions',
        'Only approved tools run, with validated inputs. Their results go back into the next model input. A text-only answer needs no tool call.')
      add('stream','component','Event encoder',4,3.2,'response','Streaming events','Text deltas and status')
      add('out','gateway','Response stream',3,2.4,'response','Example SSE','Deliver incremental text',
        'A streaming API can send text deltas before the final message is ready. A delta need not equal a single token. The frontend assembles chunks and records a completed, failed or canceled status.')
      add('reply','client','Live reply',2,2.4,'response','Render Markdown')
      add('metrics','store','Service metrics',6.3,2,'model','Latency and load')
      lines(['user','ui','Send'],['ui','api','Message'],['api','chat','Request ID'],['chat','db','Save turn'],
        ['chat','context','Active thread'],['db','context','History'],['docs','context','Evidence'],['context','route','Model input'],
        ['route','queue','Route'],['queue','engine','Admit'],['engine','choice','Output'],['choice','tools','Yes','command'],
        ['tools','docs','Tool result'],['choice','stream','Text'],['stream','out','Deltas','event'],['out','reply','Stream','event'],
        ['out','db','Final reply'],['engine','metrics','Timing','event'])
    })
  ai('llm-serving','Cloud inference','Serving many conversations',
    'Distribute requests across replicas, then batch active sequences within each worker. This example uses public serving techniques. Each worker can represent one GPU or a group of GPUs.',
    ['vllm','kv'],({add,group,wire,lines})=>{
      group('global','Routing and load control')
      group('pool','Replicas of the same model')
      group('output','Response routing')
      add('clients','client','Chat sessions',0,1,'','Concurrent users')
      add('gate','gateway','Admission control',1,1,'global','Token budget','Bound waiting time')
      add('retry','end','Retry later',1,0,'global','Over capacity')
      add('router','component','Replica selection',2,1,'global','Load and locality',
        '','Estimate queued input tokens, active sequences and available cache pages for each replica. Prefer a warm replica when reuse is permitted. Limit queue depth so an overloaded worker cannot absorb every request.')
      add('scale','service','Capacity manager',2,2,'global','Queue latency')
      for(const [i,name] of ['A','B'].entries()){
        const y=i*2
        add('q'+i,'queue','Queue '+name,3.3,y,'pool','Pending sequences')
        add('s'+i,'component','Batcher '+name,4.3,y,'pool','Continuous batching','Mixes active sequences',
          'The scheduler admits requests within token and cache limits. Each iteration advances a batch. When a sequence finishes, another can take its slot. Chunking large prefills helps avoid long pauses in active replies.')
        add('gpu'+i,'device','Worker '+name,5.3,y,'pool','GPU replica','Model and KV cache',
          'Model weights are shared by the batch. Keys and values belong to individual sequences. A separate mapping associates outputs with the correct request. Sharding a model across devices is distinct from adding a second replica.')
        add('stream'+i,'gateway','Streams '+name,6.6,y,'output','By request ID')
        wire('router','q'+i,'Route '+name);wire('q'+i,'s'+i,'Admit');wire('s'+i,'gpu'+i,'Batch')
        wire('gpu'+i,'stream'+i,'Tokens','event');wire('stream'+i,'ui','Deltas','event')
      }
      add('weights','bucket','Model artifacts',5.3,1,'pool','Versioned weights')
      add('ui','client','Session streams',7.6,1,'output','Independent replies')
      lines(['clients','gate','Messages'],['gate','retry','Busy'],['gate','router','Accepted'],
        ['scale','router','Ready replicas'],['q1','scale','Backlog','event'],['weights','gpu0','Load'],['weights','gpu1','Load'])
    })
  ai('llm-step','Cloud inference','Inside a model worker',
    'Trace a transformer request through prefill, token sampling and repeated decoding. The scheduler releases the per-request cache on completion or cancellation.',
    ['vllm','kv','llama'],({add,group,lines})=>{
      group('init','Prompt processing')
      group('loop','Generation loop')
      add('text','client','Model input',0,0)
      add('tokens','component','Tokenizer',1,0,'init','Vocabulary','Text to token IDs')
      add('prefill','device','Prefill',2,0,'init','Parallel prompt pass','Builds initial cache',
        'Process the input sequence and compute key and value tensors for attention layers. The logits at the last input position feed the first sampling step. This work contributes to time to first token.')
      add('kv','store','KV cache',2,1,'init','Per sequence','Attention keys and values',
        'Prior attention keys and values can be reused for later tokens, reducing repeated work. Cache size grows with active tokens and simultaneous requests. It is temporary runtime memory, separate from model weights and chat history.')
      add('sample','component','Token sampler',3.3,0,'loop','Next-token scores')
      add('test','decision','Stop?',4.3,0,'loop','Limits','EOS or cancellation')
      add('next','device','Decode step',3.3,1,'loop','One more token','Read and extend KV')
      add('chunk','component','Text decoder',4.3,1,'loop','Incremental output')
      add('free','end','Release cache',5.6,0)
      add('wire','queue','Response events',5.6,1)
      lines(['text','tokens','Prompt'],['tokens','prefill','IDs'],['prefill','kv','Store KV'],['prefill','sample','First logits'],
        ['sample','test','Token'],['test','free','Yes'],['test','chunk','Continue'],['chunk','wire','Text','event'],
        ['test','next','Token ID'],['kv','next','Prior state'],['next','sample','Next logits'])
    })
  ai('local-ai','Local AI','Run a model on one computer',
    'Build a local chatbot with a compatible model file, inference runtime and user interface. CPU-only inference works for small models. A supported GPU can accelerate it. Open L2 for a worked memory estimate.',
    ['local','ollama','kv'],({add,group,lines})=>{
      group('software','Local software')
      group('machine','Hardware')
      add('user','person','User',0,0)
      add('ui','client','Chat UI',1,0,'software','Browser or desktop','Choose a model')
      add('api','gateway','Local API',2,0,'software','Loopback only','Optional HTTP server',
        'Use a local application or connect a UI to a loopback service such as llama-server or Ollama. A desktop app may embed the engine directly. Keep remote tools and cloud features disabled for offline use.')
      add('runtime','system','Inference runtime',3,0,'software','llama.cpp or Ollama','Tokenize and generate',
        'Pick a runtime that supports the model architecture, file format and accelerator. Start with one compatible instruct model and a modest context. Measure first-token delay and decode speed before adding document search or tools.')
      add('config','component','Model settings',3,-1,'software','Context and sampling','Set the context limit')
      add('chat','store','Chat history',1,1,'software','Optional SQLite')
      add('prompt','component','Prompt builder',2,1,'software','Chat template')
      add('ssd','device','SSD',4.3,1,'machine','Model files','GGUF and tokenizer',
        'Download a model whose license permits your use. Check format and architecture support. Reserve disk space for the actual packaged weights, other model versions and local data. Quantized files include metadata beyond the raw bit estimate.')
      add('ram','store','System RAM',4.3,0,'machine','Working memory','Weights and buffers')
      add('cpu','device','CPU',5.3,0,'machine','CPU backend','Required host processor',
        'A CPU backend can perform the entire calculation using system memory. Check supported instruction sets. Model size and sustained memory bandwidth strongly affect tokens per second.')
      add('gpu','device','Optional GPU',5.3,1,'machine','Compute backend','CUDA, Metal or Vulkan',
        'Choose an accelerator supported by your runtime and driver. Layers can be offloaded when memory permits. Split CPU and GPU execution trades speed for a smaller GPU footprint. Unified memory is shared with the operating system.')
      add('vram','store','GPU memory',5.3,2,'machine','VRAM or unified','Weights, KV and scratch')
      add('stream','component','Output stream',3,2.4,'','Token decoding')
      add('answer','client','Local answer',2,2.4,'','Chat UI')
      lines(['user','ui','Ask'],['ui','api','Message'],['api','runtime','Generate'],['chat','prompt','Prior turns'],
        ['prompt','api','Context'],['config','runtime','Parameters'],['ssd','ram','Map weights'],['runtime','ram','Allocate'],
        ['ram','cpu','Read weights'],['cpu','gpu','Offload'],['gpu','vram','Device buffers'],
        ['runtime','stream','Tokens','event'],['stream','answer','Text','event'])
    })
  ai('local-memory','Local AI','Size RAM and GPU memory',
    'Work through a hypothetical 8B model, 4-bit weights and an 8,192-token context. This is a lower-bound estimate for inference. Measure actual memory on your runtime before choosing hardware.',
    ['local','ollama','kv'],({add,group,lines})=>{
      group('model','Example weights')
      group('cache','KV cache · one sequence')
      group('fit','Runtime budget')
      add('count','step','8B parameters',0,0,'model','8 billion weights')
      add('bits','component','4-bit weights',1,0,'model','0.5 bytes each')
      add('weights','store','3.73 GiB raw',2,0,'model','4 billion bytes',
        '','Multiply 8,000,000,000 by 4 and divide by 8 to get 4,000,000,000 bytes. Divide by 2³⁰ for about 3.73 GiB. Real quantization uses scales, metadata and some higher-precision tensors. Check the actual model file.')
      add('shape','component','Attention shape',0,1.3,'cache','32 layers','8 KV heads × 128 values')
      add('per','component','128 KiB per token',1,1.3,'cache','FP16 cache','Keys and values',
        'For this illustrative full-attention architecture, multiply 2 tensors × 32 layers × 8 KV heads × 128 dimensions × 2 bytes. This yields 131,072 bytes per token. Sliding windows and other cache formats change the result.')
      add('kv','store','1 GiB cache',2,1.3,'cache','8,192 tokens','One active conversation',
        '8,192 × 128 KiB equals 1 GiB. Two independent full-length sequences need roughly 2 GiB of cache under these assumptions. Reducing the context cap or active sequences reduces that pressure.')
      add('sum','component','4.73 GiB subtotal',3.3,.65,'fit','Raw weights + KV')
      add('extra','step','Extra memory',3.3,1.8,'fit','Measure locally','Buffers, OS and runtime')
      add('test','decision','Fits in memory?',4.3,.65,'fit','Peak use','Test a full prompt')
      add('tune','component','Reduce footprint',5.6,1.3,'','If too large','Shorter context or model')
      add('measure','client','Benchmark',5.6,0,'','If it fits','Latency and tokens/s',
        'A computer with 16 GiB of system RAM is a reasonable trial configuration for this example with a CPU backend. An optional supported 8 GiB GPU may fit the quantized model and a modest context. Allow room for the display, OS and other apps. Confirm peak memory under load. Actual requirements vary.')
      lines(['count','bits','Quantize'],['bits','weights','Bytes'],['shape','per','K + V'],['per','kv','× 8,192'],
        ['weights','sum','Weights'],['kv','sum','Cache'],['sum','test','Subtotal'],['extra','test','Headroom'],
        ['test','tune','No'],['test','measure','Yes'])
    })
}
