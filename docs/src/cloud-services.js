// Each entry has a short service contract, a happy path and explicit side branches.
// Branches attach one row above or below the indicated stage of the operation.
export function addCloudServices(register){
  const families=[]
  const aws='https://docs.aws.amazon.com/',az='https://learn.microsoft.com/en-us/azure/',gcp='https://docs.cloud.google.com/'
  function service(provider,id,name,workload,title,url,summary,steps,labels,branches,notes,extra=[]){
    const overview=id==='aks-pods'?'aks':id+'-overview'
    const refs=[[name+' · Technical reference',url]]
    const last=steps.length-1, metadata={provider,workload}
    if(overview!=='aks')register(overview,'Cloud',name,name+' overview',summary,refs,({add,lines})=>{
      add('input',...steps[0].slice(0,2),0,0,'',steps[0][2])
      add('system','system',name,1,0,'',workload,'',summary)
      add('output',...steps[last].slice(0,2),2,0,'',steps[last][2])
      lines(['input','system',labels[0]],['system','output',labels.at(-1)])
    },'architecture',{...metadata,paths:[[title,'input system output']]})
    register(id,'Cloud',name,title,summary,refs,({add,wire,lines})=>{
      steps.forEach(([type,label,tech],i)=>{
        add('s'+i,type,label,i,0,'',tech,'',notes[i]||'')
        if(i)wire('s'+(i-1),'s'+i,labels[i-1])
      })
      for(const [key,i,row,type,label,tech,caption,inbound=false,note=''] of branches){
        add(key,type,label,i,row,'',tech,'',note)
        if(!caption)continue
        if(inbound)wire(key,'s'+i,caption)
        else wire('s'+i,key,caption)
      }
      lines(...extra)
    },'architecture',{...metadata,paths:[[title,steps.map((_,i)=>'s'+i).join(' ')]]})
    families.push([[overview,'Overview'],[id,title]])
  }

  service('AWS','s3','Amazon S3','Storage','Multipart upload',aws+'AmazonS3/latest/userguide/mpuoverview.html',
    'Split a large file into numbered parts. Retry only failed parts and complete the upload with the ordered part list.',
    [['client','Uploader','Video file'],['gateway','Create upload','Bucket and key'],['component','Upload parts','Parallel requests'],['component','Complete upload','Numbered part list'],['bucket','Stored object','Bucket and key']],
    ['Initiate','Upload ID','Part receipts','Assemble'],
    [['chunks',2,-1,'store','Part buffers','Source ranges','Bytes',true],['abort',2,1,'end','Abort upload','Incomplete parts','Canceled'],['checks',3,-1,'component','Integrity check','Checksum','Verify',true]],
    {2:'Send each part with its upload ID and part number. Record its ETag. Parts can arrive out of order. A retry of the same part number replaces that part.',3:'Submit the ordered part numbers and ETags. The completed object becomes addressable by its key. Abandoning a client does not complete the upload. Arrange cleanup for unfinished uploads.'})
  service('AWS','lambda','AWS Lambda','Compute','Execution environment lifecycle',aws+'lambda/latest/dg/lambda-runtime-environment.html',
    'Trace an invocation through initialization, the runtime and a handler. Reusing an environment can avoid repeating startup work.',
    [['queue','Invocation','Event payload'],['decision','Cold start?','Environment pool'],['component','Initialize','Runtime and imports'],['service','Invoke handler','Function code'],['client','Result','Return value']],
    ['Dispatch','Yes','Ready','Return'],
    [['reuse',2,1,'component','Warm environment','Reuse',''],['load',2,-1,'bucket','Code package','Deployment','Load',true],['idle',3,1,'step','Freeze','After invocation','Idle']],
    {2:'Initialize the runtime and code outside the handler. Put reusable clients here where appropriate. A later invocation may reuse the environment, but the platform can replace it.',3:'Keep request-specific data local to the invocation. Store durable state externally. A warm environment can reuse connections while a fresh environment must create them.'},
    [['s1','reuse','No'],['reuse','s3','Invoke warm']])
  service('AWS','dynamodb','DynamoDB','Databases','Partitioned item lookup',aws+'amazondynamodb/latest/developerguide/HowItWorks.Partitions.html',
    'Look up an order by customer and order number. A partition key locates a partition and a sort key distinguishes orders for the same customer.',
    [['client','Orders API','GetItem'],['component','Key selection','customer = C7'],['gateway','Partition routing','Hash of key'],['store','Item collection','Customer C7'],['class','Order item','order = 42']],
    ['Primary key','Partition key','Locate','Sort key'],
    [['other',2,-1,'store','Other partition','Customer C8','Different key'],['range',3,1,'component','Range query','Order interval','Query'],['client',4,1,'client','Order history','Ordered items','One item']],
    {1:'A composite primary key consists of a partition key and a sort key. A point read supplies both. Query can select a range of sort keys for one partition key.',2:'A high-volume key can concentrate work. Choose keys around the access patterns and expected traffic. A logical key range and a physical storage partition are different concepts.'},[['range','client','Results']])
  service('AWS','sqs','Amazon SQS','Messaging','Visibility and redelivery',aws+'AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html',
    'A worker temporarily hides a received message and deletes it after processing. An expired visibility timeout can allow another delivery.',
    [['service','Producer','Order job'],['queue','Standard queue','Visible messages'],['gateway','Receive','Receipt handle'],['service','Worker','Idempotent action'],['end','Delete message','Successful processing']],
    ['Send','Poll','Lease','Done'],
    [['expiry',2,1,'step','Timeout expires','Without deletion','Expired'],['retry',1,1,'queue','Visible again','Retry','Available',true],['db',3,-1,'store','Job records','Unique ID','Deduplicate']],
    {2:'The receipt handle belongs to this delivery. Visibility reduces concurrent processing but duplicate deliveries remain possible. A long-running worker can extend the timeout.',3:'Record a stable business ID so a redelivered job does not repeat a completed operation. Delete the message only after the outcome is durable.'},[['expiry','retry','Redeliver','event']])
  service('AWS','sns','Amazon SNS','Messaging','Topic fan-out',aws+'sns/latest/dg/sns-common-scenarios.html',
    'Publish an order event once and deliver copies to independent subscribers. Each queue can drain at its own rate.',
    [['service','Orders','Order paid'],['broker','SNS topic','Publish'],['component','Subscription A','Filter policy'],['queue','Shipping queue','SQS'],['service','Fulfillment','Worker']],
    ['Publish','Match','Deliver','Consume'],
    [['filter',1,1,'component','Subscription B','Receipts','Copy'],['email',2,1,'queue','Email queue','SQS',''],['notify',3,1,'service','Email sender','Worker','']],
    {1:'One publication can match many subscriptions. Each destination receives its own delivery. A filter policy narrows which notifications reach that destination.'},[['filter','email','Deliver','event'],['email','notify','Send']])
  service('AWS','cloudfront','CloudFront','Edge delivery','Edge cache lookup',aws+'AmazonCloudFront/latest/DeveloperGuide/HowCloudFrontWorks.html',
    'Trace an asset request through an edge location and a regional cache to the origin. A hit can bypass the upstream fetch.',
    [['client','Browser','Asset request'],['gateway','Edge location','Nearest route'],['decision','Cached?','Cache key'],['store','Regional cache','Upstream lookup'],['bucket','Origin object','S3']],
    ['Request','Lookup','Miss','Fetch on miss'],
    [['hit',2,1,'client','Cached response','Low latency','Hit'],['fill',3,1,'component','Fill edge','Cache policy','Object'],['key',2,-1,'component','Cache policy','Headers and query','Key',true]],
    {2:'The cache key can include selected headers, cookies and query parameters. Two requests that map to one key can share an eligible cached response. Origin headers and policy influence freshness.'},[['fill','hit','Serve']])
  service('AWS','aurora','Amazon Aurora','Databases','Shared cluster volume',aws+'AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.StorageReliability.html',
    'Separate database instances from the distributed storage volume. The writer handles updates while readers support read traffic.',
    [['client','Application','SQL transaction'],['gateway','Cluster endpoint','Writer routing'],['service','Writer instance','Database engine'],['store','Cluster volume','Distributed storage'],['service','Reader instance','Read workload']],
    ['Connect','Route','Changes','Read pages'],
    [['replica',3,-1,'service','Second reader','Independent compute','Read pages'],['reads',4,1,'gateway','Reader endpoint','Connections','Reads',true],['recover',2,1,'component','Failover','Promote a reader','On failure']],
    {3:'A cluster volume spans multiple Availability Zones. Database instances share the logical volume. Read scaling adds compute instances. Readers can lag the latest writer state.'})
  service('AWS','step-functions','AWS Step Functions','Orchestration','Retry and compensation',aws+'step-functions/latest/dg/concepts-error-handling.html',
    'An example order workflow retries temporary payment errors, then releases a reservation if retries are exhausted.',
    [['client','Order request','Execution input'],['step','Reserve stock','Task'],['service','Authorize','Task'],['step','Ship order','Task'],['end','Complete','Success']],
    ['Start','Reserved','Approved','Finish'],
    [['retry',2,-1,'queue','Retry policy','Backoff','Transient'],['catch',2,1,'component','Catch error','After retries','Failed'],['release',1,1,'step','Release stock','Compensation','']],
    {2:'Match transient errors to Retry rules. On exhaustion, route matching failures through Catch. Keep external operations idempotent and make compensation an explicit task.'},[['catch','release','Compensate']])
  service('Google Cloud','pubsub','Google Cloud Pub/Sub','Messaging','Message acknowledgments',gcp+'pubsub/docs/pubsub-basics?hl=en',
    'Send a message to two subscriptions. Each subscription maintains its own acknowledgment state. A missed deadline can trigger redelivery.',
    [['service','Publisher','Order events'],['broker','Topic','Publish'],['queue','Subscription A','Pending messages'],['service','Subscriber A','Process'],['end','Acknowledged','A only']],
    ['Publish','Copy','Deliver','Ack'],
    [['sub',1,1,'queue','Subscription B','Independent','Copy'],['worker',2,1,'service','Subscriber B','Process',''],['lease',3,-1,'step','Ack deadline','Extend or retry','Timer']],
    {2:'Two subscribers on one subscription share work. Two independent subscriptions each get a copy. Acknowledging a message affects only its subscription.',3:'The client has a deadline to acknowledge the delivery. Extend it for long work. Make handlers safe to run again when a message is redelivered.'},[['sub','worker','Deliver','event']])
  service('Google Cloud','bigquery','BigQuery','Analytics','Distributed query stages',gcp+'bigquery/docs/query-plan-explanation?hl=en',
    'Compute sales by region. A query plan distributes scan and aggregation work across stages, then shuffles intermediate rows by key.',
    [['client','SQL query','GROUP BY region'],['component','Query planner','Stage graph'],['service','Scan stage','Parallel tasks'],['broker','Shuffle','Group by key'],['service','Reduce stage','Sum per region'],['store','Result table','Query output']],
    ['Parse','Work units','Partial sums','Group rows','Write'],
    [['files',2,-1,'store','Table partitions','Selected columns','Read',true],['slots',2,1,'component','Slot capacity','Compute budget','Schedule',true],['spill',3,1,'store','Shuffle storage','Intermediate data','Materialize'],['plan',4,-1,'client','Execution graph','Stage timing','Metrics']],
    {2:'Read the columns needed by the query. A suitable partition predicate can reduce the scan. Slots are units of computation used to execute work across stages.',3:'Repartition rows so values for the same key can be combined. Compare stage input and output to find expansion. A single hot key may produce an uneven distribution of work.'})
  service('Google Cloud','spanner','Spanner','Databases','Replicated write',gcp+'spanner/docs/whitepapers/life-of-reads-and-writes?hl=en',
    'Follow a single-split write to its leader and a quorum of replicas. Transactions spanning several splits need additional coordination.',
    [['client','SQL client','Update row'],['gateway','Request routing','Key range'],['service','Split leader','Paxos group'],['decision','Quorum?','Replica votes'],['step','Commit wait','Timestamp bound'],['end','Committed','Client reply']],
    ['Write','Locate','Replicate','Yes','Acknowledge'],
    [['map',1,1,'store','Split map','Ordered ranges','Location',true],['vote',3,1,'store','Voting replicas','Durable log','Votes',true],['time',4,-1,'component','TrueTime','Time bounds','Uncertainty',true]],
    {2:'A split contains a range of keys. The leader of its replication group coordinates the write. Replication and multi-split transaction coordination solve different problems.',4:'Commit wait ensures the chosen commit timestamp is in the past before external visibility. This example omits lock acquisition and the extra work of multi-split commits.'})
  service('Google Cloud','cloud-run','Cloud Run','Compute','Serving a traffic burst',gcp+'run/docs/about-instance-autoscaling?hl=en',
    'Route a request to a service revision. Existing capacity can absorb concurrent requests. A sustained burst can start more container instances.',
    [['client','Web client','HTTPS'],['gateway','Service URL','Revision traffic'],['decision','Capacity free?','Concurrency'],['service','New instance','Start container'],['component','App handler','Request'],['client','Response','HTTP']],
    ['Connect','Route','No','Ready','Return'],
    [['warm',2,1,'service','Active instance','Reuse','Yes'],['run',3,1,'component','Warm handler','Existing process',''],['limits',3,-1,'store','Scaling settings','Min and max','Bound',true],['image',4,-1,'bucket','Container image','Revision','Code',true]],
    {2:'A revision can accept multiple requests per instance. The autoscaler uses load and configured limits. Higher concurrency may help an I/O-bound service but can increase latency under contention.',3:'Initialization adds startup latency. A minimum instance setting can keep capacity available. Maximum instance limits help protect a downstream database.'},[['warm','run','Dispatch'],['run','s4','Invoke']])
  service('Google Cloud','bigtable','Bigtable','Databases','Row range lookup',gcp+'bigtable/docs/overview?hl=en',
    'Read a sensor time range from a wide-column table. A row key controls sort order and which tablet handles the request.',
    [['client','Telemetry app','Device and date'],['component','Row range','sensor-17 prefix'],['gateway','Tablet lookup','Sorted split'],['service','Serving node','Read tablet'],['store','Stored cells','Column and timestamp']],
    ['Scan','Locate','Route','Read'],
    [['a',2,-1,'store','Other tablet','Earlier range','Adjacent'],['cache',3,1,'store','Read cache','Recent data','Lookup'],['result',4,1,'client','Time series','Selected versions','Return']],
    {1:'A row key such as device#date#reading can group data for one device. Put access patterns first. Starting every key with a monotonically increasing timestamp can concentrate writes in the newest range.',3:'A tablet covers a contiguous row range. Storage and compute are separate. The system can rebalance tablets as traffic and data volume change.'})
  service('Google Cloud','gcs','Cloud Storage','Storage','Resume an object upload',gcp+'storage/docs/resumable-uploads?hl=en',
    'Continue a large video upload after a connection loss. Query the confirmed offset and send the remaining byte range.',
    [['client','Uploader','Video file'],['gateway','Start session','Object name'],['component','Chunk writer','Byte ranges'],['service','Finalize','Full object'],['bucket','GCS object','Key and generation']],
    ['Start','Session URI','Last range','Publish'],
    [['status',2,1,'gateway','Status query','After interruption','Check'],['offset',1,1,'store','Saved offset','Confirmed bytes',''],['checksum',3,-1,'component','Checksum check','Integrity','Validate',true]],
    {1:'The session URI identifies the upload in progress. Keep it private. When reconnecting, check the service’s confirmed offset before assuming the last request succeeded.',4:'Object name, bucket and generation identify a version. Store these references with your relational metadata to let downstream workers read the intended bytes.'},[['status','offset','Last byte'],['offset','s2','Resume']])
  service('Azure','service-bus','Azure Service Bus','Messaging','Peek-lock settlement',az+'service-bus-messaging/message-transfers-locks-settlement',
    'Receive a job under a lock. Settle it after the handler has saved the result, release it for retry or move it to the dead-letter queue.',
    [['service','Producer','Invoice job'],['queue','Service Bus queue','Pending messages'],['gateway','Peek-lock','Lock token'],['service','Worker','Idempotent write'],['end','Complete','Settle delivery']],
    ['Enqueue','Receive','Process','Success'],
    [['abandon',2,1,'step','Abandon','Release lock','Retry'],['dead',3,-1,'queue','Dead letters','Reason code','Reject'],['data',3,1,'store','Invoice records','Message ID','Save']],
    {2:'A locked message is temporarily unavailable to other consumers. Renew the lock if the job is slow. An abandoned or expired lock can cause redelivery.',3:'Complete after saving the result. If the settlement fails after a successful write, detect the repeated message by its business key.'},[['abandon','s1','Return']])
  service('Azure','event-hubs','Azure Event Hubs','Messaging','Partitioned event ingestion',az+'event-hubs/event-hubs-features',
    'Ingest device readings into a partitioned log. Analytics and archival consumers maintain independent positions in separate consumer groups.',
    [['device','Sensors','Telemetry'],['gateway','Publisher','Partition key'],['queue','Partition 0','Ordered events'],['service','Consumer A','Analytics group'],['store','Checkpoint A','Last processed offset']],
    ['Readings','Append','Read batch','Advance'],
    [['p1',1,-1,'queue','Partition 1','Other keys','Route'],['other',2,1,'service','Consumer B','Archive group','Read'],['archive',3,1,'bucket','Daily files','Blob Storage',''],['offset',4,1,'store','Checkpoint B','Archive position','']],
    {2:'A partition is an ordered event sequence. Consumers read by position within that partition. One group reading data does not delete it for another group.',4:'Save a checkpoint after the batch succeeds. Restarting from the previous checkpoint can replay a batch. Make the sink tolerant of repeated events.'},[['other','archive','Write'],['archive','offset','Advance']])
  service('Azure','cosmos-db','Azure Cosmos DB','Databases','Logical and physical partitions',az+'cosmos-db/partitioning-overview',
    'Resolve an order with a tenant partition key and item ID. Logical partitions share physical capacity and define the scope of a transactional batch.',
    [['client','Orders client','Point read'],['gateway','Container','Partition key path'],['component','Key routing','tenantId = T7'],['store','Physical partition','Replica set'],['class','Order item','T7 · order 42']],
    ['ID + key','Route','Map','Read'],
    [['else',2,1,'store','Other range','Tenant T8','Other key'],['ops',3,-1,'service','Request budget','RU consumption','Charge'],['batch',4,1,'component','Batch','Within one key','Same tenant']],
    {2:'The partition key value determines the logical partition. Use a high-cardinality key that fits the query pattern. A point read supplies both id and partition key.',3:'A physical partition can hold several logical partitions. Growth can trigger partition splits. An uneven workload can still overload one hot logical key.'})
  service('Azure','azure-functions','Azure Functions','Compute','Queue-triggered function',az+'azure-functions/functions-scale',
    'Process a thumbnail job with a queue trigger. The hosting plan and trigger determine scaling behavior. The worker reads an original and writes a resized image.',
    [['queue','Thumbnail jobs','Input queue'],['component','Queue trigger','Function host'],['service','Function worker','Invocation'],['component','Image transform','Resize'],['bucket','Thumbnail','Output blob']],
    ['Dequeue','Invoke','Image','Write'],
    [['scale',1,-1,'component','Scale controller','Queue pressure','Capacity',true],['pool',2,-1,'service','Host instances','Hosting plan','Workers',true],['media',2,1,'bucket','Original image','Blob Storage','Load',true],['fail',3,1,'queue','Failed jobs','Retry limit','Failure']],
    {1:'A trigger initiates an invocation. A binding can supply data or write output. Scaling behavior and maximum capacity depend on the plan and trigger.',2:'A worker can run several invocations. Use a stable output key derived from the source version so retries produce the same thumbnail.'},[['scale','pool','Adjust']])
  service('Azure','azure-search','Azure AI Search','Search','Hybrid retrieval',az+'search/hybrid-search-overview',
    'Run a text query and a vector query, then combine the ranked lists using reciprocal rank fusion.',
    [['client','Question','Natural language'],['gateway','Search request','Hybrid'],['service','Text search','BM25'],['component','Rank fusion','RRF'],['client','Top documents','Unified ranking']],
    ['Submit','Terms','Text ranks','Return'],
    [['vector',2,1,'service','Vector search','Nearest neighbors',''],['encode',1,1,'component','Embedding','Query vector','Encode'],['idx',2,-1,'store','Inverted index','Tokens','Postings',true],['semantic',3,-1,'service','Semantic ranking','Optional reranking','Rerank']],
    {2:'Text retrieval favors exact terms. A vector query can recover similar concepts without a word match. Apply the right filters to both retrieval paths.',3:'Each list contributes according to an item’s rank. Reciprocal rank fusion combines those contributions without treating raw lexical and vector scores as comparable.'},[['encode','vector','Vector'],['vector','s3','Vector ranks']])
  service('Azure','azure-blob','Azure Blob Storage','Storage','Block blob publication',az+'storage/blobs/storage-blobs-introduction',
    'Upload a video as blocks and commit a block list. The storage account and container provide the namespace for the named blob.',
    [['client','Media uploader','Video file'],['gateway','Blob endpoint','Account URL'],['component','Stage blocks','Block IDs'],['component','Commit block list','Ordered IDs'],['bucket','Video blob','Container and name']],
    ['Upload','Parts','Select blocks','Commit'],
    [['retry',2,1,'step','Retry a block','Same block ID','Interrupted'],['key',1,-1,'store','Container','media','Namespace',true],['catalog',4,-1,'store','Video catalog','SQL example','Save URI']],
    {2:'Stage blocks independently. Keep their IDs so the final block list can specify content order. A block blob is suitable for large binary assets.',4:'A blob address includes the account, container and name. Store business metadata separately when you need relational joins or transactions.'})
  service('Azure','front-door','Azure Front Door','Edge delivery','Origin selection',az+'frontdoor/front-door-routing-architecture',
    'Route a request through a point of presence to an eligible origin. Health checks and routing settings influence which regional backend receives it.',
    [['client','Browser','HTTPS'],['gateway','Edge location','Point of presence'],['component','Route match','Host and path'],['decision','Healthy origin?','Priority and load'],['service','Region A','Primary app']],
    ['Connect','Request','Origin group','Primary'],
    [['policy',1,-1,'component','WAF policy','Optional','Inspect'],['health',3,-1,'queue','Probe results','Backend status','Health',true],['alt',3,1,'service','Region B','Fallback app','Alternate']],
    {3:'Filter origins by availability and routing priority. Latency and weight settings can affect the final choice. The application must keep its own state usable across regions.'})
  service('Azure','aks-pods','Azure Kubernetes Service','Compute','From deployment to pod',az+'aks/core-aks-concepts',
    'Apply a deployment and follow the managed control plane as it reconciles replicas and schedules pods on an AKS node pool.',
    [['client','Deployment spec','Desired replicas'],['gateway','API server','Cluster API'],['component','Controllers','ReplicaSet and pods'],['component','Scheduler','Node selection'],['service','Kubelet','Worker node'],['system','Running pod','Containers']],
    ['Apply','Watch','Pending pod','Binding','Start'],
    [['db',1,-1,'store','Cluster state','etcd','Persist'],['nodes',3,1,'store','Node inventory','Resources','Capacity',true],['runtime',4,-1,'component','Container runtime','containerd','Launch'],['image',5,-1,'bucket','Image registry','ACR','Image',true]],
    {2:'A controller compares the desired replica count with observed state and creates missing pod objects. The scheduler chooses a node for each pending pod.',4:'The kubelet observes pods bound to its node. It uses the container runtime to start the workload, performs health checks and reports status through the API.'},[['runtime','image','Pull']])
  service('Snowflake','snowflake','Snowflake','Analytics','Virtual warehouse execution','https://docs.snowflake.com/en/user-guide/intro-key-concepts',
    'Submit a SQL query and see how cloud services coordinate a virtual warehouse that reads shared storage.',
    [['client','SQL worksheet','Query'],['gateway','Cloud services','Session and access'],['component','Optimizer','Execution plan'],['service','Virtual warehouse','Compute cluster'],['client','Result set','Rows']],
    ['Submit','Plan','Execute','Return'],
    [['meta',2,-1,'store','Table metadata','Partition statistics','Pruning',true],['store',3,1,'bucket','Shared storage','Micro-partitions','Column data',true],['cache',3,-1,'store','Local cache','Warehouse data','Reuse']],
    {2:'Partition metadata helps the optimizer skip micro-partitions that cannot match a predicate.',3:'A virtual warehouse provides query compute. Independent warehouses can read shared persistent data. Local cache behavior depends on which compute resources remain active.'})
  service('Redis','redis','Redis','Databases','Replica resynchronization','https://redis.io/docs/latest/operate/oss_and_stack/management/replication/',
    'A replica reconnects to a primary. Replication history may allow a partial resynchronization, otherwise the replica needs a full synchronization.',
    [['service','Replica','Reconnect'],['gateway','PSYNC','Replication ID'],['decision','Offset retained?','Backlog'],['queue','Missing commands','Partial sync'],['store','Replica dataset','Apply updates']],
    ['Request','Offset','Yes','Replay'],
    [['primary',2,-1,'store','Primary backlog','Recent stream','History',true],['full',2,1,'component','Full sync','Snapshot transfer','No'],['snap',3,1,'store','Dataset snapshot','Plus new writes','']],
    {2:'A partial resynchronization needs compatible replication history and a retained offset. A long disconnect can exceed the backlog.',4:'Replica updates are asynchronous by default. A read from a replica can return an earlier value immediately after a primary write.'},[['full','snap','Snapshot'],['snap','s4','Restore']])
  service('Apache Kafka','kafka','Apache Kafka','Messaging','Partition replication and replay','https://kafka.apache.org/41/design/design/',
    'Follow a keyed event to a partition leader, a consumer and its offset commit. A separate consumer group can replay the log.',
    [['service','Producer','Order events'],['component','Partitioner','Order ID'],['queue','Leader log','Partition 3'],['service','Consumer','Group A'],['store','Committed offset','Next record']],
    ['Key','Append','Fetch','Commit'],
    [['copy',2,-1,'queue','Follower log','Replica','Replicate'],['group',2,1,'service','Consumer B','Group B','Independent read'],['sink',3,1,'store','Analytics','Event sink',''],['dedup',3,-1,'store','Orders database','Idempotent sink','Save']],
    {2:'Records have offsets within one partition. A leader accepts writes and followers replicate the log. Retention and consumer progress are separate.',4:'A restart resumes from the committed position. Saving an external result before committing an offset can lead to reprocessing. Key the sink by a stable event ID.'},[['group','sink','Aggregate']])
  service('Kubernetes','kubernetes','Kubernetes','Compute','Cluster reconciliation','https://kubernetes.io/docs/concepts/architecture/',
    'Follow desired pod state through the control plane and into worker nodes. Controllers and node agents communicate through the API.',
    [['client','Manifest','Desired state'],['gateway','API server','Cluster API'],['component','Controller manager','Reconciliation'],['component','Scheduler','Placement'],['service','Kubelet','Node agent'],['system','Pod','Containers']],
    ['Apply','Observe','Pod created','Bind via API','Ensure'],
    [['state',1,-1,'store','etcd','Cluster state','Store'],['node',3,1,'store','Node status','Resources','Capacity',true],['cr',4,-1,'component','Runtime','CRI','Start'],['net',5,1,'gateway','Pod network','CNI','Connectivity',true]],
    {2:'Controllers watch resources through the API server. They update desired state until observed state converges. The arrows summarize these control relationships.',4:'The kubelet on each node watches assigned pods and works with the container runtime to realize their specifications.'})
  service('MongoDB','mongodb','MongoDB','Databases','Replica set election','https://www.mongodb.com/docs/manual/core/replica-set-members/',
    'Follow a primary write and its replication. A majority of voting members can elect a new primary after a failure.',
    [['client','Application','Document write'],['gateway','Driver','Topology view'],['service','Primary','Accept writes'],['queue','Oplog','Ordered changes'],['store','Secondary','Apply operations']],
    ['Update','Route','Append','Replicate'],
    [['new',2,-1,'decision','Election','Majority vote','Primary lost'],['other',3,1,'store','Other secondary','Voting member','Replicate'],['read',4,1,'client','Read client','Secondary eligible','Read']],
    {2:'A replica set has at most one primary able to confirm majority writes at a time. Write concern controls how much acknowledgment the client requests.',4:'Secondaries copy and apply the primary oplog. Read preference and read concern determine which members can answer and what consistency is requested.'})
  service('ClickHouse','clickhouse','ClickHouse','Analytics','MergeTree data parts','https://clickhouse.com/docs/parts',
    'Insert a batch into a MergeTree table, follow new immutable parts and see how background merges change the files a query can read.',
    [['service','Batch insert','Events'],['component','Sort rows','ORDER BY key'],['store','New data part','Column files'],['component','Background merge','Same partition'],['store','Merged part','New active files']],
    ['Rows','Write','Select','Replace'],
    [['index',2,-1,'store','Sparse index','Granules','Build'],['older',3,1,'store','Existing parts','Merge candidates','Read',true],['read',4,-1,'service','Query reader','Selected columns','Scan']],
    {2:'An insert produces sorted columnar parts. A sparse primary index helps narrow the ranges that must be read. Many tiny inserts can create excessive parts.',3:'The background merger replaces selected parts with a new part. A running query can continue reading its prior snapshot until old parts are no longer in use.'})
  return families
}
