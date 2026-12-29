// Original editable reference models. Sources explain patterns, not entire production estates.
import {empty,example,node,edge,validate,check,layout,rotateLayout,separate} from './model.js?v=0.6.0'
import {layoutSource} from './interop-layout.js?v=0.6.0'
import {addPatterns} from './patterns.js?v=0.6.0'
import {addStyles} from './styles.js?v=0.6.0'
import {addApplications} from './applications.js?v=0.6.0'
import {addPlatforms,series,addReferenceNotes} from './platforms.js?v=0.6.0'
import {addAdvertising} from './advertising.js?v=0.6.0'
import {addPopular} from './popular.js?v=0.6.0'
import {addInference} from './inference.js?v=0.6.0'
import {addCloudData} from './cloud-data.js?v=0.6.0'
import {addCloudServices} from './cloud-services.js?v=0.6.0'
import {addWorkflows} from './workflows.js?v=0.6.0'
import {addRetrievalDesigns} from './retrieval-designs.js?v=0.6.0'
import {addRetrieval} from './retrieval.js?v=0.6.0'
import {addHosts} from './hosts.js?v=0.6.0'
import {addDesktop} from './desktop.js?v=0.6.0'
import {addCloudNotes} from './cloud-notes.js?v=0.6.0'
import {addSystemNotes} from './system-notes.js?v=0.6.0'
import {addDesignNotes} from './design-notes.js?v=0.6.0'
import {addFormatNotes} from './format-notes.js?v=0.6.0'
import {addFormats} from './formats.js?v=0.6.0'

const sources={
  elastic:['Elastic · Clusters, nodes and shards','https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards'],
  replication:['Elastic · Reads and writes','https://www.elastic.co/docs/deploy-manage/distributed-architecture/reading-and-writing-documents'],
  refresh:['Elastic · Near real-time search','https://www.elastic.co/docs/manage-data/data-store/near-real-time-search'],
  databricks:['Microsoft · Azure Databricks architecture','https://learn.microsoft.com/en-us/azure/databricks/getting-started/high-level-architecture'],
  spark:['Apache Spark · Cluster mode','https://spark.apache.org/docs/latest/cluster-overview.html'],
  delta:['Delta Lake · Transaction protocol','https://github.com/delta-io/delta/blob/master/PROTOCOL.md'],
  activities:['Microsoft · Pipelines and activities','https://learn.microsoft.com/en-us/azure/data-factory/concepts-pipelines-activities'],
  runtimes:['Microsoft · Integration runtime','https://learn.microsoft.com/en-us/azure/data-factory/concepts-integration-runtime'],
  postgres:['OpenAI · Scaling PostgreSQL for ChatGPT','https://openai.com/index/scaling-postgresql/'],
  responses:['OpenAI · Streaming responses','https://developers.openai.com/api/docs/guides/streaming-responses'],
  claude:['Anthropic · Streaming Messages','https://platform.claude.com/docs/en/build-with-claude/streaming'],
  vllm:['vLLM · Model serving','https://docs.vllm.ai/en/stable/'],
  local:['llama.cpp · Local inference','https://github.com/ggml-org/llama.cpp'],
  ollama:['Ollama · Context length','https://docs.ollama.com/context-length'],
  kv:['Hugging Face · Cache strategies','https://huggingface.co/docs/transformers/en/kv_cache'],
  gmail:['Google · Gmail messages, threads and labels','https://developers.google.com/workspace/gmail/api/guides?hl=en'],
  sync:['Google · Gmail synchronization','https://developers.google.com/workspace/gmail/api/guides/sync?hl=en'],
  push:['Google · Gmail push notifications','https://developers.google.com/workspace/gmail/api/guides/push?hl=en'],
  tiles:['Google Maps · Map Tiles API','https://developers.google.com/maps/documentation/tile/overview?hl=en'],
  routes:['Google Maps · Compute Routes','https://developers.google.com/maps/documentation/routes/compute-route-over?hl=en'],
  eta:['Google DeepMind · Traffic prediction','https://deepmind.google/blog/traffic-prediction-with-advanced-graph-neural-networks/'],
  whatsapp:['Meta · Multi-device messaging','https://engineering.fb.com/2021/07/14/security/whatsapp-multi-device/'],
  slack:['Slack · Real-time messaging','https://slack.engineering/real-time-messaging/'],
  dropbox:['Dropbox · Rewriting the sync engine','https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine'],
  uber:['Uber · H3 spatial index','https://www.uber.com/blog/h3/'],
  objects:['Google Cloud · Objects and metadata','https://docs.cloud.google.com/storage/docs/objects?hl=en'],
  uploads:['Google Cloud · Resumable uploads','https://docs.cloud.google.com/storage/docs/resumable-uploads?hl=en'],
  ports:['Alistair Cockburn · Hexagonal architecture','https://alistair.cockburn.us/hexagonal-architecture'],
  plugins:['VS Code · Extension manifests','https://code.visualstudio.com/api/references/extension-manifest'],
  vfs:['Linux · Virtual file system','https://docs.kernel.org/filesystems/vfs.html'],
  ipc:['seL4 · Interprocess communication','https://docs.sel4.systems/Tutorials/ipc.html'],
  styles:['Microsoft · Architecture styles','https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/'],
  cqrs:['Microsoft · CQRS','https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs'],
  pipes:['Microsoft · Pipes and filters','https://learn.microsoft.com/en-us/azure/architecture/patterns/pipes-and-filters'],
  scene:['Blender · Dependency graph','https://developer.blender.org/docs/features/core/depsgraph/'],
  engine:['Godot · Engine architecture','https://docs.godotengine.org/en/stable/engine_details/architecture/godot_architecture_diagram.html'],
  video:['YouTube · Video infrastructure','https://blog.youtube/inside-youtube/new-era-video-infrastructure/'],
  ggc:['Google · Edge network','https://peering.google.com/#/infrastructure'],
  vitess:['Vitess · History at YouTube','https://vitess.io/docs/24.0/overview/history/'],
  netflix:['Netflix · Open Connect','https://openconnect.netflix.com/en/'],
  twitter:['Twitter · Recommendation algorithm','https://github.com/twitter/the-algorithm'],
  facebook:['Meta · TAO graph storage','https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/'],
  mvvm:['Microsoft · MVVM Toolkit','https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/'],
  clean:['Microsoft · Common web architectures','https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures'],
  worker:['Microsoft · Web-Queue-Worker','https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/web-queue-worker'],
  aks:['Microsoft · AKS baseline','https://learn.microsoft.com/en-us/azure/architecture/reference-architectures/containers/aks/baseline-aks'],
  c4:['Simon Brown · C4 model','https://c4model.com/'],
  transformer:['Vaswani et al. · Attention Is All You Need','https://arxiv.org/html/1706.03762v7'],
  llama:['Meta · Llama model implementation','https://github.com/meta-llama/llama/blob/main/llama/model.py'],
  mixtral:['Mistral AI · Mixtral of Experts','https://arxiv.org/abs/2401.04088'],
  rag:['Lewis et al. · Retrieval-augmented generation','https://arxiv.org/abs/2005.11401'],
  harness:['OpenAI · Harness engineering','https://openai.com/index/harness-engineering/'],
  agent:['Anthropic · Long-running agent harnesses','https://www.anthropic.com/research/effective-harnesses-for-long-running-agents'],
  spec:['GitHub · Spec Kit','https://github.com/github/spec-kit#spec-driven-development']
}

// A grid keeps related views legible and gives each editable node a stable semantic ID.
function graph(title,kind){
  const doc=empty(title,kind)
  function add(id,type,label,x,y,parent='',technology='',detail='',notes=''){
    doc.model.nodes.push({...node(type,label,id),technology,detail,parent,...(notes?{notes}:{})})
    doc.view.placements.push({id,x:Math.round(x*352),y:Math.round(y*248),pinned:false})
  }
  function group(id,label){add(id,'boundary',label,0,0)}
  function wire(source,target,label='',type='data',protocol=''){
    doc.model.edges.push({...edge(source,target,label,type,'e'+doc.model.edges.length),protocol})
  }
  function lines(...rows){for(const row of rows)wire(...row)}
  return {doc,add,group,wire,lines}
}
export const templates=[]
function register(id,category,author,title,description,refs,build,kind='architecture',metadata={}){
  templates.push({id,category,author,title,description,sources:refs.map(k=>Array.isArray(k)?k:sources[k]),kind,build,...metadata})
}

register('youtube','Streaming','YouTube','Video streaming',
  'Upload, transcode and deliver video. This design adds a sample catalog, queue and playback API to published processing and caching patterns.',
  ['video','ggc','vitess','objects','uploads'],({add,group,lines})=>{
    group('ingest','Media processing')
    group('delivery','Video delivery')
    group('control','Discovery & playback')
    add('creator','person','Creator',0,0)
    add('upload','gateway','Upload API',1,0,'ingest','Resumable','Receives video chunks')
    add('original','bucket','Source videos',2,0,'ingest','Object storage','Original media bytes')
    add('encoder','service','Transcoders',3,0,'ingest','Video compute','Encode multiple bitrates')
    add('pack','service','Packager',4,0,'delivery','Adaptive video','Builds media segments')
    add('origin','bucket','Media origin',5,0,'delivery','Object storage','Encoded segments')
    add('catalog','service','Catalog API',1,1,'ingest','Metadata')
    add('queue','queue','Encoding jobs',2,1,'ingest','Work queue')
    add('schedule','component','Job scheduler',3,1,'ingest','Worker pool')
    add('manifests','bucket','Manifests',4,1,'delivery','DASH / HLS')
    add('cache','gateway','Edge caches',5,1,'delivery','Google GGC','Stores popular video')
    add('viewer','person','Viewer',0,2)
    add('browse','client','Browse videos',1,2,'control','Web / mobile')
    add('api','service','Playback API',2,2,'control','Sessions')
    add('resolve','component','Stream resolver',3,2,'control','Playback policy')
    add('player','client','Video player',4,2,'','Adaptive bitrate')
    add('telemetry','queue','Playback events',5,2,'','Event stream')
    add('search','service','Search API',1,3,'control','Discovery')
    add('db','store','Video catalog',2,3,'control','Vitess / MySQL','Metadata and object keys')
    add('metrics','service','Quality metrics',5,3,'','Analytics')
    lines(['creator','upload','Uploads'],['upload','original','Saves'],['original','encoder','Source bytes'],
      ['encoder','pack','Renditions'],['pack','origin','Segments'],['upload','catalog','Registers'],
      ['catalog','queue','Video ready','event'],['queue','schedule','Dispatch','event'],['schedule','encoder','Assigns','command'],
      ['pack','manifests','Publishes'],['origin','cache','Cache fill'],['viewer','browse','Opens'],
      ['browse','api','Play'],['browse','search','Finds'],['search','db','Looks up'],['api','db','Checks rights'],
      ['api','resolve','Session'],['resolve','player','Playback URL'],['manifests','player','Playlist'],
      ['cache','player','Segments'],['player','telemetry','QoE','event'],['telemetry','metrics','Aggregates','event'])
  })
register('twitter','Social','Twitter / X','For You timeline',
  'Trace a feed request through candidate sourcing, ranking and visibility checks. A teaching view of the public algorithm release.',
  ['twitter'],({add,group,lines})=>{
    group('sources','Candidate sources')
    group('rank','Ranking & mixing')
    add('reader','person','Reader',0,1.5)
    add('home','gateway','Home Mixer',1,1.5,'','Product Mixer')
    add('index','service','Earlybird',2,0,'sources','Search index','In-network posts')
    add('light','component','Light ranker',3,0,'sources','First pass')
    add('tweets','service','Tweet Mixer',2,1,'sources','Discovery','Out-of-network posts')
    add('graph','service','Interaction graph',2,2,'sources','GraphJet / UTEG')
    add('follow','service','Follow service',2,3,'sources','FRS','Suggested accounts')
    add('merge','component','Candidate pool',3,1.5,'sources','Deduplication')
    add('features','store','User features',4,0,'rank','Aggregates')
    add('heavy','component','Heavy ranker',4,1.5,'rank','Neural scoring')
    add('filters','component','Visibility filters',4,2.5,'rank','Content rules')
    add('mix','component','Feed assembly',5,2.5,'rank','Home Mixer')
    add('feed','client','For You',5,1.5,'','Home timeline')
    lines(['reader','home','Refreshes'],['home','index','Following'],['home','tweets','Discovery'],
      ['home','graph','Interactions'],['home','follow','Suggestions'],['index','light','Search hits'],
      ['light','merge','Top posts'],['tweets','merge','Posts'],['graph','merge','Related'],['follow','merge','Accounts'],
      ['merge','heavy','Candidates'],['features','heavy','Signals'],['heavy','filters','Scores'],
      ['filters','mix','Eligible posts'],['mix','feed','Page'])
  })
register('facebook','Social','Facebook','Social graph storage',
  'Follow object reads, cache misses and cross-region writes for a single TAO shard. Based on Meta’s historical design.',
  ['facebook'],({add,group,lines})=>{
    group('primary','Primary region for this shard')
    group('secondary','Secondary region')
    for(const [suffix,y,parent] of [['a',0,'primary'],['b',1.65,'secondary']]){
      add('ui'+suffix,'client',suffix==='a'?'Profile page':'News feed',0,y,'','Web client')
      add('app'+suffix,'service','Graph client',1,y,parent,'Application','Objects and edges')
      add('follower'+suffix,'service','TAO follower',2,y,parent,'Cache tier 1')
      add('leader'+suffix,'service','TAO leader',3,y,parent,'Cache tier 2')
      add('db'+suffix,'store',suffix==='a'?'Primary shard':'Read replica',4,y,parent,'MySQL')
      lines(['ui'+suffix,'app'+suffix,'Loads'],['app'+suffix,'follower'+suffix,'Graph query'],
        ['follower'+suffix,'leader'+suffix,'Miss / write'],['leader'+suffix,'db'+suffix,suffix==='a'?'Read / write':'Read miss'])
    }
    lines(['leaderb','leadera','Forwards writes','command'],['dba','dbb','Replicates','event'])
  })
register('netflix','Streaming','Netflix','Edge video delivery',
  'Plan video delivery through ISP appliances and peering. The playback and monitoring services are illustrative additions.',
  ['netflix'],({add,group,lines})=>{
    group('distribution','Content distribution')
    group('control','Playback control')
    add('source','store','Encoded titles',0,0,'distribution','Origin')
    add('fill','service','Cache fill',1,0,'distribution','Distribution')
    add('pop','gateway','Peering site',2,0,'distribution','Interconnect')
    add('local','store','ISP appliance',3,0,'distribution','Open Connect')
    add('device','client','Player',3,1.5,'','Connected TV')
    add('router','gateway','Edge selection',2,1.5,'control','Traffic policy')
    add('session','service','Playback session',1,1.5,'control','Session API')
    add('account','store','Entitlements',0,1.5,'control','Account data')
    add('health','service','Cache health',2,2.5,'control','Monitoring')
    add('quality','service','Playback quality',3,2.5,'','Client metrics')
    lines(['source','fill','Titles'],['fill','pop','Transfers'],['pop','local','Prepositions'],['local','device','Media bytes'],
      ['pop','device','Peering path'],['account','session','Access'],['session','router','Title ID'],
      ['router','device','Edge URL'],['device','quality','Samples','event'],['quality','health','Reports'],['health','router','Availability'])
  })

addPopular(register)
addInference(register)
addCloudData(register)
addAdvertising(register)
addApplications(register)
addStyles(register)

register('winui','Desktop','Microsoft','Windows desktop · MVVM',
  'Build a WinUI or WPF order editor with observable state, asynchronous commands and offline storage. The sync flow is an example.',
  ['mvvm'],({add,group,lines})=>{
    group('ui','Presentation')
    group('services','Application & data')
    add('user','person','Operator',0,0)
    add('view','client','Orders view',1,0,'ui','WinUI 3 / XAML')
    add('vm','component','View model',2,0,'ui','ObservableObject','Exposes editable state')
    add('cmd','component','Save command',2,1,'ui','AsyncRelayCommand')
    add('status','component','Status view',1,1,'ui','Data binding')
    add('service','service','Order service',3,1,'services','.NET')
    add('model','component','Order model',3,0,'services','Domain rules')
    add('local','store','Offline data',4,1,'services','SQLite')
    add('sync','service','Sync worker',4,0,'services','Background')
    add('remote','external','Orders API',5,0,'','Remote service')
    lines(['user','view','Edits'],['view','vm','Binds'],['vm','cmd','Invokes'],['vm','status','Notifies','event'],
      ['cmd','service','Saves'],['service','model','Validates'],['service','local','Persists'],
      ['local','sync','Pending edits'],['sync','remote','Syncs','data','HTTPS'])
  })
register('aspnet','Web','Microsoft','ASP.NET Core · Clean architecture',
  'Inspect dependency inversion in a .NET web app. Arrows show code dependencies and interface implementations, not request timing.',
  ['clean'],({add,group,lines})=>{
    group('web','Presentation')
    group('core','Application core')
    group('infra','Infrastructure')
    add('page','client','Razor pages',0,0,'web','ASP.NET Core')
    add('http','component','REST endpoints',0,1,'web','ASP.NET Core')
    add('view','component','Page models',1,0,'web','C#')
    add('dto','component','API contracts',1,1,'web','DTOs')
    add('query','component','List orders',2,0,'core','Query')
    add('order','component','Place order',2,1,'core','Use case')
    add('entity','class','Order',2,2,'core','Entity')
    add('repo','interface','Order repository',3,0,'core','Port')
    add('notify','interface','Notification port',3,1,'core','Port')
    add('ef','component','SQL repository',4,0,'infra','EF Core')
    add('email','component','Email sender',4,1,'infra','SMTP')
    add('db','store','Orders',5,0,'','SQL Server')
    add('mail','external','Mail relay',5,1)
    lines(['page','view','Uses'],['http','dto','Maps'],['view','query','Calls'],['dto','order','Input'],
      ['order','entity','Creates'],['query','repo','Reads'],['order','repo','Writes'],['order','notify','Uses'],
      ['ef','repo','Implements','uses'],['email','notify','Implements','uses'],['ef','db','SQL'],['email','mail','SMTP'])
  })
register('azure-worker','Cloud','Microsoft Azure','Web-Queue-Worker',
  'Separate web requests from background work with an Azure queue, a worker, a database and a cache. Includes a failure path.',
  ['worker'],({add,group,lines})=>{
    group('web','Request path')
    group('background','Asynchronous processing')
    add('browser','client','Browser',0,1)
    add('entra','external','Microsoft Entra',0,0,'','Identity')
    add('front','gateway','Front Door',1,1,'web','Azure CDN')
    add('static','bucket','Static files',1,0,'web','Blob Storage')
    add('app','service','Web app',2,1,'web','App Service')
    add('cache','store','Read cache',2,0,'web','Redis')
    add('queue','queue','Work items',3,1,'background','Service Bus')
    add('worker','service','Job processor',4,1,'background','Functions')
    add('sql','store','Job state',3,0,'background','Azure SQL')
    add('files','bucket','Results',4,0,'background','Blob Storage')
    add('dead','queue','Dead letters',4,2,'background','Service Bus')
    add('ops','person','Operator',5,2)
    lines(['browser','entra','Signs in'],['browser','front','HTTPS'],['front','static','Assets'],['front','app','Requests'],
      ['app','cache','Looks up'],['app','queue','Enqueues','event'],['queue','worker','Triggers','event'],
      ['worker','sql','Sets status'],['app','sql','Reads status'],['worker','files','Writes'],
      ['worker','dead','Failed jobs','event'],['ops','dead','Reviews'])
  })
register('aks','Cloud','Microsoft Azure','Kubernetes landing zone',
  'Explore an AKS cluster in a spoke network, with shared hub connectivity, private dependencies, ingress and monitoring. A simplified baseline.',
  ['aks'],({add,group,lines})=>{
    group('spoke','Spoke network · AKS')
    group('hub','Shared hub network')
    group('platform','Platform services')
    add('visitor','person','Customer',0,0)
    add('waf','gateway','App Gateway',1,0,'spoke','Layer 7 / WAF')
    add('ingress','gateway','Ingress',2,0,'spoke','Internal LB')
    add('web','service','Web pods',3,0,'spoke','User node pool')
    add('data','store','Orders',4,0,'platform','Azure SQL')
    add('system','service','System pods',1,1,'spoke','System pool')
    add('dns','service','CoreDNS',2,1,'spoke','Name resolution')
    add('api','service','API pods',3,1,'spoke','User node pool')
    add('secrets','store','Key Vault',4,1,'platform','Private endpoint')
    add('network','gateway','VPN gateway',1,2.4,'hub','Hybrid access')
    add('private','service','Private DNS',2,2.4,'hub','Resolver')
    add('firewall','gateway','Azure Firewall',3,2.4,'hub','Egress')
    add('remote','external','External API',4,2.4)
    add('office','client','On-premises',0,2.4)
    add('registry','store','Image registry',3,3.55,'','ACR')
    add('monitor','service','Azure Monitor',1,3.55,'','Metrics & logs')
    add('agent','component','Collector',2,3.55,'','Azure Monitor')
    add('delivery','service','Build pipeline',4,3.55,'','CI')
    lines(['visitor','waf','HTTPS'],['waf','ingress','Routes'],['ingress','web','HTTP'],['web','api','Calls'],
      ['api','data','SQL'],['api','secrets','Secrets'],['api','dns','Resolves'],['system','dns','Uses'],
      ['dns','private','Forwards'],['office','network','VPN'],['network','private','DNS'],['api','firewall','Outbound'],
      ['firewall','remote','HTTPS'],['delivery','registry','Pushes'],['firewall','registry','Image pulls'],
      ['agent','monitor','Telemetry','event'],['private','agent','DNS logs','event'])
  })

const c4=(level,id,title,description,build)=>register('c4-'+id,'C4','Atlas · Level '+level,title,description,['c4'],build,'c4-'+id)
c4(1,'context','Atlas · System context','Start with the people and external systems around an online ordering platform.',({add,lines})=>{
  add('customer','person','Customer',0,0.5,'','Person','Buys products and tracks orders')
  add('support','person','Support agent',0,1.5,'','Person','Finds and amends orders')
  add('atlas','system','Atlas',1.25,1,'','Software system','Manages purchases from checkout to fulfillment')
  add('billing','external','Payments',2.5,0,'','External system','Authorizes card payments')
  add('warehouse','external','Warehouse',2.5,1,'','External system','Picks and ships products')
  add('notify','external','Mail provider',2.5,2,'','External system','Delivers receipts')
  lines(['customer','atlas','Places orders','uses'],['support','atlas','Manages orders','uses'],
    ['atlas','billing','Charges'],['atlas','warehouse','Requests shipment'],['atlas','notify','Sends receipts'])
})
c4(2,'container','Atlas · Containers','Open the Atlas system boundary to see the storefront, support console, order API, data store and fulfillment worker.',({add,group,lines})=>{
  group('atlas','Atlas · Software system')
  add('customer','person','Customer',0,0)
  add('support','person','Support agent',0,2)
  add('web','client','Storefront',1,0,'atlas','React SPA','Checkout and tracking')
  add('console','client','Support console',1,2,'atlas','ASP.NET Core','Manages existing orders')
  add('orders','service','Order API',2,1,'atlas','.NET','Validates and places orders')
  add('db','store','Orders',2,0,'atlas','PostgreSQL','Stores order state')
  add('events','queue','Order events',2,2,'atlas','RabbitMQ','Buffers fulfillment jobs')
  add('worker','service','Fulfillment',3,2,'atlas','.NET worker','Dispatches paid orders')
  add('billing','external','Payments',4,1,'','External system')
  add('warehouse','external','Warehouse',4,2,'','External system')
  add('notify','external','Mail provider',4,3,'','External system')
  lines(['customer','web','Uses','uses'],['support','console','Uses','uses'],['web','orders','Checkout','uses','HTTPS'],
    ['console','orders','Updates','uses','HTTPS'],['orders','db','SQL'],['orders','billing','Authorizes','uses','HTTPS'],
    ['orders','events','Order paid','event','AMQP'],['events','worker','Consumes','event'],['worker','warehouse','Ships','uses','HTTPS'],
    ['worker','notify','Receipt','uses','HTTPS'])
})
c4(3,'component','Atlas · Order API','Inspect the components inside the Order API, including its checkout handler and adapters to the payment and storage systems.',({add,group,lines})=>{
  group('orders','Order API · .NET container')
  add('web','client','Storefront',0,0,'','React SPA')
  add('console','client','Support console',0,2,'','ASP.NET Core')
  add('http','component','Order routes',1,1,'orders','Controller','Validates HTTP requests')
  add('checkout','component','Checkout handler',2,0.5,'orders','Use case','Coordinates a purchase')
  add('manage','component','Order manager',2,2,'orders','Use case','Finds and amends orders')
  add('payment','component','Payment adapter',3,0,'orders','Adapter','Authorizes the charge')
  add('publisher','component','Event publisher',3,1,'orders','Adapter','Emits paid order events')
  add('repo','component','Order repository',3,2,'orders','Persistence','Maps orders to rows')
  add('billing','external','Payments',4,0)
  add('events','queue','Order events',4,1,'','RabbitMQ')
  add('db','store','Orders',4,2,'','PostgreSQL')
  lines(['web','http','HTTPS'],['console','http','HTTPS'],['http','checkout','Places'],['http','manage','Amends'],
    ['checkout','payment','Charges'],['checkout','publisher','Notifies'],['checkout','repo','Saves'],['manage','repo','Updates'],
    ['payment','billing','HTTPS'],['publisher','events','AMQP','event'],['repo','db','SQL'])
})
c4(4,'code','Atlas · Checkout code','Follow the checkout handler’s class and interface dependencies. Signatures show how adapters implement domain ports.',({add,group,lines})=>{
  group('checkout','Checkout handler · C#')
  add('request','class','PlaceOrder',0,1,'checkout','Record','CartId, CustomerId')
  add('handler','class','CheckoutHandler',1,1,'checkout','Class','Handle(PlaceOrder)')
  add('order','class','Order',1,2,'checkout','Aggregate','Pay() · Total()')
  add('line','class','OrderLine',0,2,'checkout','Value object','Sku, Quantity, Price')
  add('payment','interface','IPayments',2,0,'checkout','Interface','Authorize(Money)')
  add('events','interface','IOrderEvents',2,1,'checkout','Interface','Publish(OrderPaid)')
  add('repo','interface','IOrders',2,2,'checkout','Interface','Save(Order)')
  add('http','class','PaymentAdapter',3,0,'','Class','Authorize(Money)')
  add('amqp','class','EventPublisher',3,1,'','Class','Publish(OrderPaid)')
  add('sql','class','OrderRepository',3,2,'','Class','Save(Order)')
  lines(['request','handler','Input'],['handler','order','Creates'],['order','line','Owns 1..*'],
    ['handler','payment','Depends on','uses'],['handler','events','Depends on','uses'],['handler','repo','Depends on','uses'],
    ['http','payment','Implements','uses'],['amqp','events','Implements','uses'],['sql','repo','Implements','uses'])
})

register('transformer','AI','Transformer','Encoder–decoder Transformer',
  'Trace a sequence from embeddings to next-token probabilities. Each attention or feed-forward box includes its residual connection and post-layer normalization.',
  ['transformer'],({add,group,lines})=>{
    group('encoder','Encoder layer × 6')
    group('decoder','Decoder layer × 6')
    add('source','client','Source tokens',0,0,'','Input sequence')
    add('input','component','Embeddings',1,0,'','Source','Add positional encoding')
    add('self','component','Self-attention',2,0,'encoder','Multi-head','Add & normalize')
    add('ffn','component','Feed-forward',3,0,'encoder','Position-wise','Add & normalize')
    add('memory','store','Encoder output',4,0,'','Context','Keys and values for all decoder layers')
    add('target','client','Target tokens',0,1.55,'','Shifted right')
    add('output','component','Embeddings',1,1.55,'','Target','Add positional encoding')
    add('mask','component','Self-attention',2,1.55,'decoder','Causal mask','Add & normalize')
    add('cross','component','Cross-attention',3,1.55,'decoder','Multi-head','Add & normalize')
    add('dffn','component','Feed-forward',4,1.55,'decoder','Position-wise','Add & normalize')
    add('logits','component','Linear projection',5,1.55,'','Vocabulary','Computes token logits')
    add('softmax','component','Softmax',5,0,'','Distribution','Next-token probabilities')
    lines(['source','input','IDs'],['input','self','Vectors'],['self','ffn','Context'],['ffn','memory','Final layer'],
      ['target','output','IDs'],['output','mask','Vectors'],['mask','cross','Queries'],['memory','cross','Keys & values'],
      ['cross','dffn','Context'],['dffn','logits','Final layer'],['logits','softmax','Logits'])
  })
register('llama','AI','Llama','Decoder-only inference',
  'Walk through one autoregressive decoding step, including rotary position encoding, the attention cache and the two residual updates.',
  ['llama'],({add,group,lines})=>{
    group('block','Pre-norm decoder block × N')
    add('input','client','Token IDs',0,0)
    add('embed','component','Token lookup',1,0,'','Embedding')
    add('norm','component','RMSNorm',2,0,'block','Pre-attention')
    add('qkv','component','Q, K, V',3,0,'block','Projection','Rotate query and key with RoPE')
    add('cache','store','KV cache',4,0,'block','Per layer','Append keys and values')
    add('attn','component','Causal attention',4,1,'block','Masked','Mix values and project')
    add('res','component','Residual add',3,1,'block','Skip connection','Add block input')
    add('fnorm','component','RMSNorm',2,1,'block','Pre-FFN')
    add('ffn','component','Gated MLP',2,2,'block','SwiGLU')
    add('out','component','Residual add',3,2,'block','Skip connection','Add attention state')
    add('final','component','Final RMSNorm',3,3.2)
    add('head','component','Language head',2,3.2,'','Linear projection')
    add('sample','step','Next token',1,3.2,'','Sampling')
    lines(['input','embed','IDs'],['embed','norm','Hidden state'],['norm','qkv','Projects'],
      ['qkv','cache','K, V'],['qkv','attn','Q'],['cache','attn','K, V'],['attn','res','Output'],
      ['res','fnorm','State'],['fnorm','ffn','Normalized'],['ffn','out','Update'],['res','out','Skip'],
      ['out','final','After N layers'],['final','head','States'],['head','sample','Logits'],['sample','embed','Next step','event'])
  })
register('mixtral','AI','Mixtral','Sparse mixture of experts',
  'Route a single token through two of eight feed-forward experts. The highlighted example selects experts 2 and 6. Other tokens can take different routes.',
  ['mixtral'],({add,group,lines})=>{
    group('bank','Eight experts per layer · example token')
    add('token','component','Token state',0,1.5,'','After attention')
    add('gate','component','Router',1,1.5,'','Top 2 of 8','Select experts and compute weights')
    const positions=[[1.95,0],[2.65,1],[2.65,0],[3.35,0],[1.95,3],[2.65,2],[2.65,3],[3.35,3]]
    for(let i=0;i<8;i++){
      const n=i+1,active=[2,6].includes(n)
      add('expert'+n,active?'service':'step','Expert '+n,...positions[i],'bank',active?'Selected FFN':'Idle for token')
    }
    add('mix','component','Weighted sum',4,1.5,'','Combine','Mix selected outputs')
    add('next','component','Residual update',5,1.5,'','Block output')
    lines(['token','gate','Activations'],['gate','expert2','Route A'],['gate','expert6','Route B'],
      ['expert2','mix','Weight A'],['expert6','mix','Weight B'],['mix','next','Output'])
  })
register('rag','AI','Retrieval','Retrieval-augmented generation',
  'Build a question-answering service with a separate indexing pipeline. Reranking, source citations and evaluation are application-level additions.',
  ['rag'],({add,group,lines})=>{
    group('index','Document ingestion')
    group('query','Online retrieval & generation')
    add('docs','store','Documents',0,0,'index','Source corpus')
    add('split','component','Chunker',1,0,'index','Parsing')
    add('embed','service','Passage encoder',2,0,'index','Embeddings')
    add('db','store','Vector index',3,0,'index','Passages & IDs')
    add('user','person','Reader',0,1.4)
    add('input','gateway','Question API',1,1.4,'query','Web service')
    add('encode','service','Query encoder',2,1.4,'query','Embeddings')
    add('retrieve','component','Retriever',3,1.4,'query','Top K')
    add('rerank','component','Reranker',4,1.4,'query','Relevance')
    add('context','component','Context builder',4,2.4,'query','Prompt')
    add('model','service','Generator',3,2.4,'query','LLM')
    add('check','decision','Citation check',2,2.4,'query','Grounding')
    add('answer','client','Answer',1,2.4,'query','With sources')
    add('evals','store','Evaluation set',2,3.6,'','Review queue')
    lines(['docs','split','Text'],['split','embed','Passages'],['embed','db','Vectors'],['user','input','Asks'],
      ['input','encode','Query'],['encode','retrieve','Vector'],['db','retrieve','Matches'],['retrieve','rerank','Candidates'],
      ['rerank','context','Evidence'],['context','model','Prompt'],['model','check','Draft'],['check','answer','Supported'],
      ['check','evals','Review','event'],['answer','user','Response'])
  })

register('harness','Engineering','AI agents','Harness engineering',
  'Give a coding agent a scoped workspace, repository context, tool permissions and a feedback loop. Includes human review and a durable handoff.',
  ['harness','agent'],({add,group,lines})=>{
    group('session','Agent session')
    group('proof','Verification')
    add('human','person','Engineer',0,1)
    add('task','step','Task brief',1,1,'session','Acceptance criteria')
    add('docs','store','Repo guide',1,0,'session','AGENTS.md')
    add('plan','component','Context builder',2,1,'session','Scope & evidence')
    add('state','store','Progress log',2,0,'session','Prior session')
    add('agent','service','Coding agent',3,1,'session','Model loop')
    add('policy','decision','Tool policy',3,2,'session','Permissions')
    add('approval','person','Human approval',2,2,'session','Escalation')
    add('work','component','Worktree',4,2,'proof','Isolated changes')
    add('tests','component','Test suite',5,2,'proof','Unit & browser')
    add('lint','component','Architecture lint',4,1,'proof','Boundaries')
    add('obs','component','Traces & logs',5,1,'proof','Observability')
    add('review','decision','Checks pass?',4.5,0,'proof','Evidence')
    add('pr','person','PR reviewer',5.75,0)
    add('handoff','store','Handoff',5.75,1,'','Commit & notes')
    lines(['human','task','Defines'],['docs','plan','Constraints'],['state','plan','History'],['task','plan','Goal'],
      ['plan','agent','Context'],['agent','policy','Tool call','command'],['policy','approval','If restricted'],
      ['policy','work','Allowed'],['work','tests','Runs'],['work','lint','Checks'],['tests','obs','Evidence'],
      ['obs','review','Results'],['lint','review','Findings'],['review','agent','Fix failures','event'],
      ['review','pr','Pass'],['pr','handoff','Records'])
  })
register('spec-kit','Engineering','GitHub Spec Kit','Spec-driven development',
  'Turn a product requirement into an implementation plan, traceable tasks and verified changes. The example adds explicit review and release steps.',
  ['spec'],({add,group,lines})=>{
    group('define','Define the feature')
    group('build','Implement & converge')
    add('owner','person','Product owner',0,0)
    add('principles','store','Constitution',0,1,'','Project rules')
    add('spec','step','Specify',1,0,'define','User stories','Define what and why')
    add('clarify','decision','Clarify',2,0,'define','Open questions','Resolve ambiguities')
    add('criteria','store','Acceptance tests',3,0,'build','Scenarios')
    add('plan','step','Plan',1,1,'define','Design','Choose contracts and data model')
    add('tasks','step','Break into tasks',2,1,'define','Dependencies')
    add('analysis','decision','Check coverage',2,2,'define','Consistency')
    add('code','step','Implement',3,2,'build','Task by task')
    add('verify','step','Converge',3,1,'build','Verification','Compare changes with the specification')
    add('gaps','decision','Meets the spec?',4,1,'build','Evidence')
    add('fix','step','Resolve gaps',4,2,'build','Follow-up')
    add('review','person','Reviewer',5,1)
    add('release','end','Release',5,0)
    lines(['owner','spec','Needs'],['spec','clarify','Review'],['clarify','criteria','Examples'],
      ['clarify','plan','Agreed scope'],['principles','plan','Constraints'],['plan','tasks','Design'],
      ['tasks','analysis','Map to spec'],['analysis','code','Ready'],['criteria','verify','Expected'],
      ['code','verify','Changes'],['verify','gaps','Report'],['gaps','fix','No'],['fix','code','Repeat','event'],
      ['gaps','review','Yes'],['review','release','Approved'])
  },'flow')

register('factory','Industrial','Digital twin','Connected factory',
  'Follow three production lines through edge gateways, a messaging layer, time-series storage, digital twins and plant-wide analytics.',
  [],({add,group,wire,lines})=>{
    group('floor','Plant floor')
    group('edge','Edge network')
    group('cloud','Data platform')
    group('apps','Applications')
    for(const [i,name] of ['Mixing','Filling','Packing'].entries()){
      add('sensor'+i,'device',name+' sensors',0,i,'floor','Field I/O')
      add('plc'+i,'controller','PLC '+(i+1),1,i,'floor',name)
      add('gw'+i,'gateway','Gateway '+(i+1),2,i,'edge','Edge buffer')
      wire('sensor'+i,'plc'+i,'Samples')
      wire('plc'+i,'gw'+i,'OPC UA')
      wire('gw'+i,'bus','MQTT','event')
    }
    add('bus','broker','Plant broker',3,1,'edge','MQTT')
    add('scada','scada','Plant SCADA',3,0,'edge','Supervision')
    add('history','store','Historian',3,2,'edge','Time series')
    add('ingest','queue','Ingestion',4,1,'cloud','Event stream')
    add('rules','service','Rule engine',4,-.78,'cloud','Alerts')
    add('archive','store','Data lake',4,2,'cloud','Object storage')
    add('registry','store','Asset registry',5,0,'cloud','Asset metadata')
    add('twin','twin','Twin runtime',5,1,'cloud','State projection')
    add('train','service','Model training',5,2,'cloud','Batch analytics')
    add('alerts','service','Notifications',6,-.78,'apps','Alerting')
    add('scene','client','3D scene',6,1,'apps','Plant viewer')
    add('score','service','Fault prediction',6,2,'apps','Inference')
    add('person','person','Plant engineer',7,1)
    lines(['bus','scada','MQTT','event'],['bus','history','Samples','event'],['bus','ingest','Bridge','event'],
      ['ingest','rules','Evaluates'],['ingest','archive','Raw events'],['ingest','twin','Telemetry','event'],
      ['registry','twin','Asset model'],['archive','train','History'],['train','score','Model'],
      ['twin','scene','Current state'],['score','scene','Predictions'],['rules','alerts','Alarms','event'],
      ['alerts','person','Notifies'],['person','scene','Inspects','uses'])
  },'ot')

// Concrete programming examples. The role and API of each participant remain editable.
function pattern(family,title,description,nodes,edges){
  const id=title.toLowerCase().replaceAll(' ','-')
  register(id,'Design patterns',family,title,description,[],({add,lines})=>{
    for(const [key,name,role,signature,x,y,type='class'] of nodes)
      add(key,type,name,x,y,'',role,signature)
    lines(...edges.map(([a,b,label])=>[a,b,label,'uses']))
  })
}
pattern('Creational','Factory Method','A logistics workflow requests a transport through a factory method. Each subclass chooses the vehicle.',[
  ['creator','Logistics','Creator','createTransport()',0,1],
  ['road','RoadLogistics','Concrete creator','new Truck()',1,0],
  ['sea','SeaLogistics','Concrete creator','new Ship()',1,2],
  ['truck','Truck','Product','deliver()',2,0],
  ['ship','Ship','Product','deliver()',2,2],
  ['transport','Transport','Product contract','deliver()',3,1,'interface']
],[['road','creator','Extends'],['sea','creator','Extends'],['road','truck','Creates'],['sea','ship','Creates'],['truck','transport','Implements'],['ship','transport','Implements']])
pattern('Creational','Abstract Factory','Choose one UI factory to create a matching family of buttons and dialogs for the target operating system.',[
  ['editor','Editor','Client','render()',0,1],
  ['factory','WidgetFactory','Factory','button() · dialog()',1,1,'interface'],
  ['mac','MacFactory','Concrete factory','button() · dialog()',2,0],
  ['win','WindowsFactory','Concrete factory','button() · dialog()',2,2],
  ['mb','MacButton','Button','click()',3,-.4],
  ['md','MacDialog','Dialog','open()',3,.4],
  ['wb','WindowsButton','Button','click()',3,1.6],
  ['wd','WindowsDialog','Dialog','open()',3,2.4]
],[['editor','factory','Uses'],['mac','factory','Implements'],['win','factory','Implements'],['mac','mb','Creates'],['mac','md','Creates'],['win','wb','Creates'],['win','wd','Creates']])
pattern('Creational','Builder','Reuse an export recipe while changing the representation of the generated report.',[
  ['director','ReportDirector','Director','buildMonthly()',0,1],
  ['builder','ReportBuilder','Builder','title() · rows() · end()',1,1,'interface'],
  ['html','HtmlBuilder','Concrete builder','getPage()',2,.4],
  ['pdf','PdfBuilder','Concrete builder','getDocument()',2,1.6],
  ['page','HtmlPage','Product','render()',3,.4],
  ['doc','PdfDocument','Product','save()',3,1.6]
],[['director','builder','Orders steps'],['html','builder','Implements'],['pdf','builder','Implements'],['html','page','Builds'],['pdf','doc','Builds']])
pattern('Structural','Adapter','Translate a standard payment request into the format required by an existing billing client.',[
  ['cart','Checkout','Client','pay(order)',0,0],
  ['port','Payments','Target','charge(money)',1,0,'interface'],
  ['adapter','LegacyAdapter','Adapter','charge(money)',2,0],
  ['sdk','LegacyBilling','Adaptee','payCents(int)',3,0]
],[['cart','port','Calls'],['adapter','port','Implements'],['adapter','sdk','Converts cents']])
pattern('Structural','Decorator','Add retry and tracing behavior by wrapping a sender behind the same contract.',[
  ['client','Notifier','Client','notify()',0,0],
  ['sender','Sender','Component','send(message)',1,0,'interface'],
  ['base','EmailSender','Base component','send(message)',2,0],
  ['wrap','SenderDecorator','Wrapper','inner.send(message)',1,1],
  ['retry','RetrySender','Decorator','retryOnFailure()',0,2],
  ['trace','TracedSender','Decorator','recordDuration()',2,2]
],[['client','sender','Uses'],['base','sender','Implements'],['wrap','sender','Implements & wraps'],['retry','wrap','Extends'],['trace','wrap','Extends']])
pattern('Structural','Facade','Expose one checkout operation over three specialized subsystems.',[
  ['client','WebStore','Client','buy(cart)',0,1],
  ['facade','OrderFacade','Facade','placeOrder(cart)',1,1],
  ['stock','Inventory','Subsystem','reserve(items)',2,0],
  ['payment','Payments','Subsystem','authorize(total)',2,1],
  ['delivery','Shipping','Subsystem','schedule(order)',2,2]
],[['client','facade','Calls'],['facade','stock','1 · Reserves'],['facade','payment','2 · Charges'],['facade','delivery','3 · Ships']])
pattern('Structural','Proxy','Keep catalog access behind one interface. The proxy checks a cache and delegates misses to the real catalog.',[
  ['client','ProductPage','Client','show(sku)',0,0],
  ['port','Catalog','Subject','get(sku)',1,0,'interface'],
  ['proxy','CachedCatalog','Proxy','get(sku)',2,0],
  ['real','RemoteCatalog','Real subject','get(sku)',1,1],
  ['cache','Product cache','Redis','TTL per item',3,0,'store']
],[['client','port','Uses'],['proxy','port','Implements'],['real','port','Implements'],['proxy','real','Cache miss'],['proxy','cache','Looks up']])
pattern('Behavioral','Observer','Publish stock changes to independent subscribers without coupling the catalog to delivery channels.',[
  ['subject','StockTracker','Publisher','subscribe() · notify()',0,1],
  ['observer','StockObserver','Subscriber','onChange(item)',1,1,'interface'],
  ['alert','EmailAlert','Observer','onChange(item)',2,0],
  ['cart','CartBadge','Observer','onChange(item)',2,1],
  ['audit','AuditLog','Observer','onChange(item)',2,2]
],[['subject','observer','Notifies 0..*'],['alert','observer','Implements'],['cart','observer','Implements'],['audit','observer','Implements']])
pattern('Behavioral','Strategy','Select a fare rule for a trip at runtime. The checkout service delegates price calculation to the chosen strategy.',[
  ['client','RideBooking','Client','quote(trip)',0,1],
  ['context','FareCalculator','Context','calculate(trip)',1,1],
  ['rule','FareRule','Strategy','price(trip)',2,1,'interface'],
  ['flat','FlatFare','Strategy','price(trip)',3,0],
  ['meter','MeteredFare','Strategy','price(trip)',3,1],
  ['peak','PeakFare','Strategy','price(trip)',3,2]
],[['client','context','Requests'],['context','rule','Delegates'],['flat','rule','Implements'],['meter','rule','Implements'],['peak','rule','Implements']])
pattern('Behavioral','Command','Represent editor actions as reversible objects. A command stack manages execution and undo.',[
  ['toolbar','Toolbar','Invoker','run(command)',0,0],
  ['history','CommandStack','History','push() · undo()',1,0],
  ['command','EditCommand','Contract','execute() · undo()',2,0,'interface'],
  ['move','MoveNode','Command','execute() · undo()',3,-.55],
  ['rename','RenameNode','Command','execute() · undo()',3,.55],
  ['canvas','Diagram','Receiver','move() · rename()',4,0]
],[['toolbar','history','Submits'],['history','command','Runs'],['move','command','Implements'],['rename','command','Implements'],['move','canvas','Moves'],['rename','canvas','Renames']])
pattern('Behavioral','State','Delegate player controls to a current state object. Each state handles the same action differently.',[
  ['context','Player','Context','pressPlay()',0,1],
  ['state','PlaybackState','State','toggle(player)',1,1,'interface'],
  ['stopped','Stopped','State','Start playback',2,0],
  ['playing','Playing','State','Pause playback',2,1],
  ['paused','Paused','State','Resume playback',2,2]
],[['context','state','Delegates'],['stopped','state','Implements'],['playing','state','Implements'],['paused','state','Implements']])
pattern('Behavioral','Chain of Responsibility','Pass a request between handlers. Each one can stop processing or forward the request to its successor.',[
  ['entry','Application','Client','dispatch(request)',0,1],
  ['contract','Handler','Contract','handle(request)',1,0,'interface'],
  ['check','Validation','Handler','Check inputs',1,1],
  ['quota','Quota','Handler','Check allowance',2,1],
  ['run','Action','Handler','Run operation',3,1]
],[['entry','check','Starts'],['check','contract','Implements'],['check','quota','Next'],['quota','run','Next']])


for(const [id,title,kind] of [['plant','Plant telemetry','ot'],['flow','Order validation','flow'],['web','Web platform','architecture']]){
  register(id,'Basics','Quick start',title,'A small editable example to try the canvas tools.',[],null,kind)
}
addPlatforms(register)
for(const t of templates.filter(t=>t.category==='Cloud')){
  t.provider=t.author==='Elasticsearch'?'Elastic':'Azure'
  t.workload=t.author==='Elasticsearch'?'Search':t.author==='Microsoft Azure'?'Compute':'Analytics'
}
addPatterns(register)
const cloudSeries=addCloudServices(register)
const formatSeries=addFormats(register)
const desktopSeries=addDesktop(register)
addHosts(register)
const retrievalSeries=[...addRetrieval(register),...addRetrievalDesigns(register)]
const workflowSeries=addWorkflows(register)
for(const family of [...series,...cloudSeries,...formatSeries,...desktopSeries,...retrievalSeries,...workflowSeries]){
  const levels=family.map(([id,name])=>({id,name}))
  levels.forEach(({id},index)=>{
    const t=lookup(id)
    t.level=index+1
    t.levels=levels
  })
}
export function lookup(id){return templates.find(t=>t.id===id)}
export function createTemplate(id){
  const t=lookup(id)
  check(t,'Unknown template')
  const g=graph(t.title,t.kind)
  if(t.build)t.build(g)
  const d=t.build?g.doc:example(t.kind)
  d.templateId=t.id
  addReferenceNotes(d)
  addFormatNotes(d)
  addSystemNotes(d)
  addCloudNotes(d)
  addDesignNotes(d)
  return validate(d)
}
export function templateInfo(id){
  const t=lookup(id)
  if(!t)return null
  const {build,...info}=t
  return info
}

// Keep authored lanes and groups together. Free-form diagrams can include
// disconnected subgraphs and boundaries with their own internal ranks.
function arrangeFree(d){
  const before=new Map(d.view.placements.map(p=>[p.id,p]))
  layoutSource(d)
  d.view.placements=d.view.placements.map(p=>{
    const old=before.get(p.id)
    return old?.pinned?old:old?.shape?{...p,shape:old.shape}:p
  })
  return separate(d)
}
export function orient(d,direction){
  if(lookup(d.templateId)?.build)return rotateLayout(d,direction)
  check(['LR','TB'].includes(direction),'Unsupported layout direction')
  if(d.view.direction===direction)return d
  d.view.direction=direction
  return arrangeFree(d)
}
export function arrange(d){
  if(!lookup(d.templateId)?.build)return arrangeFree(d)
  const original=orient(createTemplate(d.templateId),d.view.direction)
  const preset=new Map(original.view.placements.map(p=>[p.id,p]))
  d.view.placements=d.view.placements.flatMap(p=>p.pinned?[p]:preset.has(p.id)?[{...p,x:preset.get(p.id).x,y:preset.get(p.id).y}]:[])
  return separate(layout(d,true))
}
const aliases={
  'data-factory':'adf azure data factory etl pipelines',
  chatgpt:'chatgpt chat gpt claude cloud ai hosted chatbot assistant llm',
  'llm-serving':'chatgpt claude cloud ai serving vllm inference at scale gpu batching',
  'local-ai':'local ai llm offline on device ollama llama.cpp gguf hardware software',
  gmail:'email inbox mail client',
  'google-maps':'google maps directions gps navigation',
  advertising:'ads adtech advertising platform ad manager campaign management media buying',
  'ad-campaign':'ad groups ad sets audience targeting and creatives',
  'ad-serving':'real time ad server auction bidding segment matching',
  'ad-reporting':'click conversions impressions tracking attribution reporting',
  hexagonal:'hexagon ports adapters clean domain driven design ddd',
  microkernel:'plugins plug-ins extension architecture micro kernel',
  kernel:'monolithic kernel operating systems os',
  'microkernel-os':'micro kernel operating systems os',
  layered:'n-tier n tier three tier 3 tier layers',
  'editor-3d':'3d app 3d editor 3d modeling modelling blender scene graph viewport',
  game:'video game engine game loop gamedev ecs entity component system 3d',
  multiplayer:'netcode game server network multiplayer game client server',
  'code-editor':'ide programming language server lsp',
  'video-editor':'nonlinear editing nle video production',
  whiteboard:'collaboration collaborative drawing diagrams editor canvas',
  transformer:'transformers neural networks machine learning attention nlp',
  llama:'transformers large language models llm inference generative ai',
  mixtral:'transformers moe mixture of experts llm',
  rag:'rag retrieval augmented generation vector databases search embeddings llm retrieval',
  'vector-db':'vector store vector database databases similarity approximate nearest neighbor knn ann embeddings',
  vscode:'microsoft vscode visual studio code editor plugins extensions ide',
  'vscode-lsp':'microsoft vscode visual studio code language server',
  'vscode-remote':'microsoft vscode visual studio code ssh remote server',
  'vscode-extensions':'microsoft visual studio code vscode plugins extensions lifecycle extensionhost',
  'plugin-system':'plugin system architecture extensibility extension host vscode visual studio code',
  electron:'web wrapper embedded chromium desktop applications electron javascript',
  tauri:'web wrapper webview rust desktop applications tauri',
  'server-rack':'racks rackmount datacenter data center servers top of rack',
  harness:'agentic agents harness engineering codex claude coding',
  'spec-kit':'spec driven development sdd specifications speckit',
  winui:'windows desktop wpf mvvm dotnet .net',
  aspnet:'dotnet .net clean architecture web',
  aks:'azure aks cloud kubernetes containers',
  youtube:'youtube streaming video on demand vod',
  netflix:'netflix streaming cdn video on demand vod',
  factory:'iot plc opc ua mqtt industrial digital twins',
}
const indices=new Map(),headings=new Map()
export function searchTemplates(query='',category='All'){
  const terms=query.toLowerCase().trim().split(/[^a-z0-9.]+/).filter(Boolean)
  const matches=templates.filter(t=>{
    if(category!=='All'&&category!==t.category)return false
    if(!indices.has(t.id)){
      const {nodes,edges}=createTemplate(t.id).model
      headings.set(t.id,[t.id,t.title,t.author,t.category,t.workload,aliases[t.id]].filter(Boolean).join(' ').toLowerCase().split(/[^a-z0-9.]+/))
      indices.set(t.id,[t.id,t.category,t.author,t.title,t.description,t.kind,t.provider,t.workload,aliases[t.id],...nodes.flatMap(n=>[n.label,n.technology,n.type,n.detail,n.notes]),...edges.flatMap(e=>[e.protocol,e.label])].join(' ').toLowerCase())
    }
    return terms.every(q=>q==='rag'?/\brag\b/.test(indices.get(t.id)):indices.get(t.id).includes(q))
  })
  if(!terms.length)return matches
  const phrase=terms.join(' ')
  const score=t=>(t.id===terms.join('-')?150:0)
    +([t.title,t.author].some(s=>s.toLowerCase()===phrase)?90:0)
    +terms.reduce((s,q)=>s+(headings.get(t.id).includes(q)?12:0),0)
    +terms.reduce((s,q)=>s+(t.title.toLowerCase().includes(q)?4:0),0)
  return matches.sort((a,b)=>score(b)-score(a))
}
