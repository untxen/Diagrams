export function addCloudData(register){
  function service(author,refs){
    return (id,title,description,build)=>register(id,'Cloud',author,title,description,refs,build)
  }
  const es=service('Elasticsearch',['elastic','replication','refresh'])
  es('elasticsearch','Search cluster','A storefront sends searches and product updates to one logical index. Documents are partitioned into primary shards and copied onto different nodes. Follow L2 for search and L3 for a write.',({add,group,lines})=>{
    group('a','Data node A')
    group('b','Data node B')
    add('app','client','Product search',0,0,'','Search client')
    add('sync','service','Catalog sync',0,2,'','Bulk indexing')
    add('coord','gateway','Coordinating node',1,1,'','Index routing','Search or write',
      'The client addresses the products index. Each document belongs to a shard group. Writes target the current primary. A search can use an available copy of each relevant group.')
    add('state','store','Cluster state',1,0,'','Routing table','Shard assignments')
    add('p0','store','Primary 0',2,0,'a','Lucene index')
    add('r1','store','Replica 1',2,2,'a','Lucene index')
    add('r0','store','Replica 0',3,0,'b','Lucene index')
    add('p1','store','Primary 1',3,2,'b','Lucene index')
    add('target','component','Shard 1 route',2,1,'','Routing choice')
    lines(['app','coord','Search'],['sync','coord','Updates'],['state','coord','Locations'],
      ['coord','p0','Shard 0'],['coord','target','Shard 1'],['target','p1','Primary'],['target','r1','Read option'],
      ['p0','r0','Replicate'],['p1','r1','Replicate'])
  })
  es('elastic-search','Query and fetch','Search for “blue jacket”. The coordinator gathers local top hits, merges scores and fetches the winning documents. The query and fetch phases carry different data.',({add,group,lines})=>{
    group('shards','Query phase · one copy per shard')
    group('fetch','Fetch phase')
    add('ui','client','Storefront',0,1)
    add('c','gateway','Coordinator',1,1,'','Search API','size = 10')
    for(let i=0;i<2;i++){
      add('q'+i,'service','Shard '+i,2,2*i,'shards','Lucene reader')
      add('p'+i,'store','Inverted index '+i,3,2*i,'shards','Terms to documents','Local postings',
        'An analyzer turns the text into terms. Postings map terms to local document IDs. The query evaluates matches and scores them on this shard. Search visibility depends on the active segment reader.')
      add('top'+i,'component','Local top hits '+i,4,2*i,'shards','IDs and scores')
      lines(['c','q'+i,'Fan out'],['q'+i,'p'+i,'Terms'],['p'+i,'top'+i,'Scored IDs'],['top'+i,'merge','Top 10'])
    }
    add('merge','component','Global top hits',5.3,1,'fetch','Merge by score')
    add('docs','store','Stored fields',5.3,2,'fetch','Winning shards','Load selected documents')
    add('json','client','Search response',6.3,2,'fetch','Ordered hits')
    lines(['ui','c','Query'],['merge','docs','Fetch IDs'],['docs','json','Fields'])
  })
  es('elastic-write','From write to searchable segment','Index a product. Trace the primary and replica operations separately from a Lucene refresh. A successful write response and visibility in search are different events.',({add,group,lines})=>{
    group('primary','Primary shard')
    group('copy','Replication')
    add('request','gateway','Index document',0,0,'','ID and JSON')
    add('route','component','Routing key',1,0,'','Shard group')
    add('p','service','Primary',2,0,'primary','Mapping checks')
    add('engine','component','Index operation',3,0,'primary','Lucene')
    add('log','store','Translog',3,1,'primary','Recovery records',
      '','Replay recent operations during recovery. Persistence depends on translog durability settings. A refresh opens new segments to search and is distinct from a full Lucene commit.')
    add('buffer','store','Index buffer',4,0,'primary','In memory')
    add('refresh','component','Refresh',5.2,0,'','New search reader')
    add('seg','store','Searchable segment',5.2,1,'','Lucene files')
    add('rep','service','In-sync replica',2,2.4,'copy','Apply operation')
    add('ack','end','Write response',1,2.4,'copy','Acknowledged')
    lines(['request','route','Index'],['route','p','Primary ID'],['p','engine','Validate'],['engine','log','Record'],
      ['engine','buffer','Index terms'],['buffer','refresh','Publish'],['refresh','seg','Open reader'],
      ['p','rep','Replicate'],['rep','ack','All required copies'])
  })
  const db=service('Databricks',['databricks','spark','delta'])
  db('databricks','Lakehouse architecture','Submit a job to a classic Azure Databricks workspace. Separate the managed control plane, customer compute and governed data storage. Deployment boundaries differ for serverless compute.',({add,group,lines})=>{
    group('cp','Control plane')
    group('compute','Classic compute plane')
    group('lake','Data lake')
    add('user','person','Data engineer',0,0)
    add('book','client','Workspace',1,0,'cp','Notebook or job')
    add('tasks','service','Job orchestration',2,0,'cp','Dependencies')
    add('uc','service','Unity Catalog',2,1,'cp','Governance','Tables and access rules',
      'A table name resolves to governed metadata and a storage location. Access is checked for the requesting identity. Compute reads the underlying data files using authorized access.')
    add('driver','component','Spark driver',3.3,0,'compute','Execution plan')
    add('workers','service','Executors',3.3,1,'compute','Parallel tasks')
    add('src','bucket','Incoming files',4.6,0,'lake','ADLS Gen2')
    add('table','bucket','Delta tables',4.6,1,'lake','Parquet and log')
    add('sql','service','SQL warehouse',5.9,1,'','Analytics compute')
    add('report','client','Dashboard',5.9,0,'','BI client')
    lines(['user','book','Author'],['book','tasks','Run'],['tasks','driver','Launch'],['uc','driver','Metadata'],
      ['driver','workers','Tasks'],['src','workers','Read'],['workers','table','Write'],['table','sql','Snapshot'],['sql','report','Rows'])
  })
  db('databricks-spark','Inside a Spark job','Aggregate orders by shop. The driver plans scans, a shuffle and a final reduction. Executors run tasks against partitions. Colors and boundaries distinguish planning from data movement.',({add,group,lines})=>{
    group('driver','Driver')
    group('exec','Executor tasks')
    add('sql','client','SQL query',0,1,'','GROUP BY shop')
    add('plan','component','Query planner',1,1,'driver','Logical to physical')
    add('sched','component','Stage scheduler',2,1,'driver','Partition tasks')
    for(let i=0;i<2;i++){
      add('s'+i,'bucket','Partition '+i,3.3,2*i,'exec','Parquet')
      add('t'+i,'component','Map task '+i,4.3,2*i,'exec','Partial totals')
      lines(['s'+i,'t'+i,'Read columns'],['t'+i,'shuffle','By shop'])
    }
    add('dispatch','service','Executor pool',3.3,1,'exec','Task slots')
    add('shuffle','component','Shuffle',5.3,1,'exec','Partition by key','Move partial totals',
      'Records for the same shop must meet at the same reducer. Map tasks write partitions of their output. Downstream tasks fetch the needed blocks. Skewed keys can leave one task doing most of the work.')
    add('reduce','component','Final aggregation',6.5,1,'','Sum by shop')
    lines(['sql','plan','Parse'],['plan','sched','Plan'],['sched','dispatch','Tasks'],['dispatch','t0','Run'],['dispatch','t1','Run'],['shuffle','reduce','Grouped rows'])
  })
  db('databricks-delta','Inside a Delta Lake commit','Follow a writer from snapshot 41 to version 42. Data files are separate from the log actions that make them part of a table snapshot.',({add,group,lines})=>{
    group('w','Writer')
    group('r','Reader')
    add('read','store','Snapshot 41',0,0,'w','Table version')
    add('work','service','Write task',1,0,'w','Materialize rows')
    add('files','bucket','New data files',2,0,'w','Parquet')
    add('actions','component','File actions',2,1,'w','Add and remove')
    add('check','decision','Conflict?',3,1,'w','Validation')
    add('retry','step','Replan or fail',3,0,'w','Concurrent update')
    add('log','store','Commit 42',4.3,1,'r','Transaction log','Atomic version',
      'An example file-based commit records a new version under _delta_log. Add and remove actions define the new logical file set. A reader uses a checkpoint plus later log entries to reconstruct a consistent snapshot.')
    add('snap','component','Snapshot 42',5.3,1,'r','Active files')
    add('query','client','Query results',5.3,0,'r','Selected rows')
    lines(['read','work','Base version'],['work','files','Write'],['files','actions','Paths'],
      ['actions','check','Validate'],['check','retry','Yes'],['check','log','No'],['log','snap','Replay'],['snap','query','Read files'])
  })
  const adf=service('Azure Data Factory',['activities','runtimes'])
  adf('data-factory','Data integration pipeline','Schedule an incremental import from a private SQL database to a cloud lake. Data Factory orchestrates activities. A self-hosted integration runtime moves the rows.',({add,group,lines})=>{
    group('factory','Azure Data Factory')
    group('network','Private network')
    group('cloud','Cloud data')
    add('owner','person','Engineer',0,0)
    add('studio','client','Authoring studio',1,0,'factory','Factory resources')
    add('trigger','step','Schedule trigger',1,1,'factory','Nightly')
    add('pipeline','service','Pipeline run',2,0,'factory','Activity graph')
    add('copy','component','Copy activity',2,1,'factory','Source and sink')
    add('source','store','Orders',1,2.4,'network','SQL Server')
    add('ir','service','Self-hosted IR',2,2.4,'network','Integration runtime','Reads and copies rows',
      'This runtime has connectivity to the private source and the destination. The control service supplies the activity configuration. The bulk data travels from the source through the runtime to cloud storage.')
    add('lake','bucket','Landing zone',3.3,2.4,'cloud','ADLS Gen2')
    add('compute','service','Databricks job',4.3,2.4,'cloud','Transform')
    add('monitor','client','Run monitor',3.3,0,'','Activity status')
    lines(['owner','studio','Publish'],['studio','pipeline','Definition'],['trigger','pipeline','Start'],['pipeline','copy','Execute'],
      ['copy','ir','Dispatch'],['source','ir','Rows'],['ir','lake','Files'],['lake','compute','Input'],['pipeline','monitor','Status','event'])
  })
  adf('adf-copy','Inside a Copy activity','Resolve parameters, datasets and linked services, then execute a data movement activity. This example uses one self-hosted runtime because the source is private.',({add,group,lines})=>{
    group('config','Resource resolution')
    group('move','Copy execution')
    add('run','gateway','Pipeline parameters',0,1,'','Date and folder')
    add('activity','component','Copy definition',1,1,'config','Column mapping')
    for(const [i,name] of ['Source','Sink'].entries()){
      add('d'+i,'component',name+' dataset',2,2*i,'config',i?'Path and format':'SQL table')
      add('l'+i,'interface',name+' connection',3,2*i,'config','Linked service',i?'Cloud storage':'Private SQL')
      lines(['activity','d'+i,name],['d'+i,'l'+i,'Reference'],['l'+i,'resolve','Runtime choice'])
    }
    add('resolve','component','Resolve runtime',4.3,1,'move','Network reachability')
    add('ir','service','Copy worker',5.3,1,'move','Self-hosted IR','Map fields and write')
    add('sql','store','SQL rows',5.3,0,'move','Read window')
    add('file','bucket','Lake files',5.3,2,'move','Parquet')
    lines(['run','activity','Bind'],['resolve','ir','Dispatch'],['sql','ir','Read'],['ir','file','Write'])
  })
  adf('adf-watermark','Incremental load and recovery','A worked pipeline pattern. Freeze a high watermark, stage a bounded change set and move the checkpoint only after a successful merge. Source versions must provide a stable order.',({add,group,lines})=>{
    group('window','Read window')
    group('publish','Commit and recovery')
    add('last','store','Last success',0,0,'window','Version 120')
    add('new','store','Source version',0,1,'window','Version 157')
    add('range','component','Change range',1,.5,'window','120 < v ≤ 157')
    add('stage','bucket','Staged rows',2,.5,'window','Run-specific path')
    add('merge','service','Merge by key',3.3,.5,'publish','Idempotent upsert')
    add('ok','decision','Verified?',4.3,.5,'publish','Row checks')
    add('next','store','New checkpoint',5.5,0,'','Version 157')
    add('retry','queue','Retry window',4.3,1.5,'publish','Same range')
    add('records','store','Target table',3.3,1.5,'publish','Business keys')
    lines(['last','range','Low'],['new','range','High'],['range','stage','Copy'],['stage','merge','Batch'],
      ['merge','records','Upsert'],['merge','ok','Result'],['ok','next','Yes'],['ok','retry','No'],['retry','merge','Replay'])
  })
}
