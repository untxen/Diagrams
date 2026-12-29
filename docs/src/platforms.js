// Ordered views. IDs are stable across browser, exports, local commands and MCP.
export const series=[
  [['youtube-overview','Overview'],['youtube','Services'],['youtube-storage','Upload and storage'],['youtube-records','Data contracts']],
  [['twitter-overview','Overview'],['twitter','Feed services'],['twitter-ranking','Ranker'],['twitter-records','Candidate data']],
  [['facebook-overview','Overview'],['facebook','Graph services'],['facebook-shard','Cache miss'],['facebook-records','Graph records']],
  [['netflix-overview','Overview'],['netflix','Delivery'],['netflix-edge','Edge selection'],['netflix-segments','Media segments']],
  [['gmail-overview','Overview'],['gmail','Mailbox services'],['gmail-sync','Sync protocol']],
  [['maps-overview','Overview'],['google-maps','Navigation'],['maps-eta','ETA prediction']],
  [['advertising','Overview'],['ad-campaign','Campaign structure'],['ad-serving','Selection'],['ad-reporting','Reporting']],
  [['chatgpt','Request lifecycle'],['llm-serving','Serving fleet'],['llm-step','Decoding']],
  [['local-ai','Software and hardware'],['local-memory','Memory estimate']],
  [['elasticsearch','Cluster'],['elastic-search','Query and fetch'],['elastic-write','Write and refresh']],
  [['databricks','Lakehouse'],['databricks-spark','Spark execution'],['databricks-delta','Delta transaction']],
  [['data-factory','Pipeline'],['adf-copy','Copy activity'],['adf-watermark','Recovery']],
  [['c4-context','Context'],['c4-container','Containers'],['c4-component','Components'],['c4-code','Code']]
]
const annotations={
  'editor-3d':{
    scene:'The scene owns editable objects. A child transform is relative to its parent. Moving the parent invalidates its descendants. Geometry can be shared by many instances with different transforms.',
    deps:'Changing one mesh can affect modifiers, constraints and dependent objects. Mark affected nodes as dirty and evaluate prerequisites before their dependents. Keep the editable source separate from the evaluated scene used by renderers.',
    draw:'Cull objects outside the visible frustum. Group visible draws by material and geometry, then supply transforms and GPU buffer references for each draw. Open the GLB example to see where vertex bytes originate.'
  },
  game:{
    clock:'Accumulate elapsed time. With a fixed simulation step of 1/60 second, a 33 ms frame can require two updates depending on the remaining accumulator. Interpolate between snapshots for rendering.',
    world:'An entity is an ID. Position, velocity and collider data are components. Systems query the sets of components they need. The jump system writes velocity, then the physics system resolves motion.',
    physics:'Predict motion over the fixed time step, find contacts and resolve collisions. A change from airborne to grounded produces one landing event. The audio mixer can consume that event without reading physics objects.'
  },
  multiplayer:{replay:'A snapshot includes the last input sequence processed by the server. Discard acknowledged inputs, reset to authoritative state and replay remaining local inputs. Smooth visual corrections independently.'},
  hexagonal:{repo:'The application defines the inventory operation it needs. A SQL adapter implements it in production. A test can substitute an in-memory implementation without reworking the reservation rules.'},
  microkernel:{reg:'Each plug-in declares versioned extension points. The registry maps commands to compatible implementations. A disabled or missing extension should not prevent the core from opening a document.'},
  kernel:{vfs:'A read on an open file descriptor resolves an existing file object. Its operation table dispatches to the appropriate file system. For a buffered read the page cache can avoid disk I/O.'},
  'microkernel-os':{fileipc:'The client sends a request to an endpoint. The kernel mediates message delivery and schedules the receiving file server. Filesystem policy runs outside the privileged kernel in this example.'},
  transformer:{self:'Each attention head builds queries, keys and values. Normalize the scaled query-key scores with softmax, then use the weights to mix values. Different heads can learn different relationships.',cross:'Decoder states supply queries. The encoder supplies keys and values. This lets each generated position use different parts of the source sequence.'},
  llama:{cache:'Each active sequence retains attention keys and values for prior tokens. The next step can use these instead of rebuilding the entire prefix. The per-token footprint depends on layer count, KV head count, head width and precision.'},
  mixtral:{gate:'The router selects a small set of experts per token. In this example experts 2 and 6 process the token. Their outputs are weighted, combined and added to the residual stream.'},
  harness:{policy:'Evaluate the requested action, scoped permission and available evidence before executing. A read may proceed while publishing a release requires human review. Keep a log of decisions and tool results for the next turn.'},
  'spec-kit':{analysis:'Give each acceptance criterion an ID and link it to an implementation task and a test. Flag missing coverage before implementation. Rerun the comparison after scope changes.'},
  rag:{db:'Each vector points to a source document, chunk and version. Retrieval can filter by permissions before ranking. Keep the source text and offsets available to verify each citation.'},
  youtube:{
    upload:'A resumable upload starts with a session tied to a video ID. The client sends byte ranges and resumes at the last confirmed offset after a network failure. L3 shows one implementation with an upload coordinator and a storage service.',
    original:'Object storage holds large binary files by a bucket name and an object key. For video v42 the source might be gs://media-example/source/v42/original.mp4. The object contains the video bytes and metadata such as its size, type and generation.\n\nGoogle Cloud Storage, Amazon S3 and Azure Blob Storage are example products. A relational database such as PostgreSQL or MySQL can separately store the title, owner and object reference. The particular products and keys here illustrate a design choice.',
    catalog:'Registers a video ID, owner, visibility and upload state. The API can return the title and thumbnail without reading the full media. Publish a job only when the original object is complete.',
    queue:'A job carries the video ID, source object reference and target profiles. Workers can retry a failed job without resending the video bytes. A job key prevents duplicate work from publishing a second rendition.',
    schedule:'Choose workers by codec support, available capacity and job priority. A lease lets another worker retry abandoned work. The queue contains references, while the actual input is read from the bucket.',
    encoder:'Decode the source and encode several sizes or bitrates. A 1080p input might produce 360p, 720p and 1080p renditions. Alignment at segment boundaries lets a player switch quality during playback.',
    pack:'Split aligned renditions into independently addressable media segments. Write the referenced segments before publishing a playlist so a new viewer cannot request a missing file.',
    origin:'The origin holds packaged video and audio chunks at stable, versioned keys. An edge cache can fetch only the requested segment. Example key for the fifth 720p segment is v42/720p/00005.m4s.',
    manifests:'A DASH manifest or HLS playlist describes available qualities, timing and segment URLs. A player downloads this small document to plan requests for the much larger media files.',
    cache:'An edge location serves popular segments close to viewers. A miss fetches the requested key from an upstream cache or origin. Segment caching and playback authorization are separate concerns.',
    api:'Validate availability, visibility and regional playback rules for the video ID. Return a playback session and manifest reference. The player retrieves the actual bytes from the delivery path.',
    resolve:'Select an initial playback endpoint using delivery health and network locality. Give the player a reference to the manifest. The player can change representation as bandwidth changes.',
    player:'Measure segment download time and buffered playback. Select a representation that fits the current connection, fetch the next segment, decode and present it. A falling buffer can trigger a switch to a lower bitrate.',
    telemetry:'Collect a session ID, representation, startup delay and rebuffer duration. Aggregate by playback conditions to identify delivery failures. Avoid recording media contents or unnecessary personal data.',
    metrics:'Track time to first frame, stalled seconds per minute and failed starts. Compare changes across devices, quality levels and delivery regions.',
    db:'This example uses relational metadata in MySQL with Vitess. A video row contains a video ID, channel ID, title, visibility and the source object key. Indexes support lookups and filtering.\n\nThe referenced object contains the original video bytes. The two stores have different access patterns. L4 shows the record relationships.',
    search:'Search an index of terms and titles for matching video IDs, then load catalog data for results. Elasticsearch is one possible search backend for a new implementation.',
    browse:'The web or mobile client requests catalog results, then asks the playback service for a session for the selected video.'
  },
  twitter:{
    home:'Collect ranked candidates, apply policy rules and build a page for the requesting viewer. The design is based on the published Home Mixer code. The exact current production implementation can change.',
    index:'Earlybird retrieves recent posts from relevant accounts. An early ranking stage can discard weak candidates before more expensive feature loading.',
    graph:'Represent interactions as edges from people to posts. Traversing recent edges can find posts outside the accounts directly followed by a viewer.',
    merge:'Unify results from several sources by post ID. Preserve source evidence as features so a post found twice does not occupy two feed slots.',
    features:'A feature lookup supplies model inputs such as author affinity and recent interactions. Distinguish missing data from a measured zero. The example uses a versioned feature schema.',
    heavy:'The second-stage model estimates potential outcomes for each candidate. A scoring function combines predictions before feed policy and diversity checks. L3 follows a candidate through this step.',
    filters:'Discard posts that the viewer cannot see and remove blocked or muted sources. The ranking score cannot override these constraints.',
    mix:'Combine eligible posts into a page while limiting excessive repetition. Return a cursor so the next request can continue the feed.'
  },
  netflix:{
    fill:'An example fill planner predicts the titles needed at a location and schedules copies ahead of peak viewing. Pre-positioned bytes reduce the need to cross an upstream connection during playback.',
    local:'An Open Connect appliance stores encoded assets within or near an ISP network. A request can be sent elsewhere if the local appliance lacks the requested segment or has insufficient capacity.',
    router:'Choose among endpoints that can serve the requested content. Availability, location and capacity can change, so the player needs alternative endpoints. The policy in L3 is an example.',
    device:'The client reads a manifest, estimates throughput and requests one segment at a time. It can switch bitrate without changing the title. L4 illustrates concrete media keys.'
  },
  facebook:{
    followera:'Check the local follower cache for an object or ordered association list. On a miss, ask the leader for the relevant shard and populate the local cache.',
    leadera:'The shard leader fronts persistent storage. It coordinates misses and writes for its shard. L3 shows how a missing object can be loaded once and returned to a follower.',
    dba:'A shard stores objects and directed associations. Application code asks for objects by ID and association lists by source and type. L4 shows example keys and attributes.',
    leaderb:'Forward updates to the primary region for this shard. Local reads may temporarily reflect an earlier version while replication catches up.'
  }
}
function addDetails(register){
  register('youtube-storage','Streaming','YouTube','Resumable upload and storage',
    'An example implementation using a Google Cloud Storage bucket and a relational catalog. Resume interrupted transfers at the confirmed offset. Send a job reference only after verifying the completed object.',
    ['objects','uploads','vitess'],({add,group,lines})=>{
      group('control','Upload coordination')
      group('storage','Object storage')
      group('jobs','Publication')
      add('client','client','Upload client',0,1,'','Video v42')
      add('api','gateway','Upload API',1,0,'control','Create session','Validate owner and size')
      add('session','store','Upload sessions',2,0,'control','SQL example','Video ID and status')
      add('parts','component','Chunk writer',1,1,'control','HTTPS ranges','Retry from confirmed offset',
        'Each request includes a byte range. On a network interruption, query the service for the persisted offset and resume from there. Keep the session URI private. A partial upload must not appear as a playable asset.')
      add('handle','gateway','Session endpoint',2,1,'control','Resumable upload')
      add('object','bucket','Source bucket',3.3,1,'storage','Google Cloud Storage','source/v42/original.mp4',
        'One immutable object generation holds the complete uploaded file. Store the generation, byte count and checksum alongside its bucket and key. Reading that exact version prevents an overwrite from changing a queued job’s input.')
      add('verify','component','Finalize upload',3.3,0,'storage','Size and checksum')
      add('video','store','Video catalog',4.6,0,'jobs','Vitess / MySQL','Video row + outbox',
        'One possible transaction marks v42 ready for encoding and adds an outbox row with the object reference. A retry uses the same logical job ID. A periodic reconciliation can detect orphan objects left by a failed transaction.')
      add('queue','queue','Encode jobs',5.6,0,'jobs','Job references')
      add('encoder','service','Transcoder',5.6,1,'jobs','Worker pool')
      add('read','gateway','Object reader',4.6,1,'jobs','Pinned generation')
      lines(['client','api','Start'],['api','session','Register'],['api','parts','Session URI'],['client','parts','Bytes'],
        ['parts','handle','Ranges'],['handle','object','Complete'],['object','verify','Metadata'],['session','verify','Expected size'],
        ['verify','video','Mark ready'],['video','queue','Outbox','event'],['queue','encoder','Dispatch'],['object','read','Media'],['read','encoder','Source bytes'])
    })
  register('youtube-records','Streaming','YouTube','Video records and object keys',
    'Worked schema for video v42. The catalog points at object keys. A job references one source generation and produces renditions. These records are examples you can adapt to your own service.',
    ['objects','vitess'],({add,group,lines})=>{
      group('sql','Relational catalog')
      group('blob','Stored objects')
      add('owner','class','Channel',0,0,'sql','channels','id = ch7')
      add('video','class','Video',1,0,'sql','videos','id = v42 · owner = ch7','Example columns include video_id, channel_id, title, visibility, source_asset_id and processing_state. Index channel_id and creation time for channel listings.')
      add('asset','class','Source asset',2,0,'sql','assets','id = a8 · version = 3','Store bucket, object_key, generation, size_bytes, media_type and checksum. The bucket and key identify the object. Its generation selects the specific version.')
      add('job','class','Encode job',2,1,'sql','jobs','asset = a8 · profile = p1')
      add('rend','class','Rendition',1,1,'sql','renditions','v42 · 720p · AVC')
      add('origin','bucket','Original media',3.3,0,'blob','source/v42','original.mp4')
      add('segments','bucket','Segment files',1,2.4,'','v42/720p','00005.m4s')
      add('playlist','bucket','Playlist',0,2.4,'','v42/720p','index.m3u8')
      lines(['owner','video','Owns many'],['video','asset','Source key'],['asset','origin','Bucket + key'],['asset','job','Input'],
        ['job','rend','Produces'],['video','rend','Has many'],['rend','segments','Key prefix'],['playlist','segments','Lists URLs'])
    })
  register('twitter-ranking','Social','Twitter / X','Feed scoring pipeline',
    'Follow a post through an illustrative second-stage ranker. Candidate features produce outcome estimates, followed by scoring, eligibility checks and page assembly. There are no production weights in this example.',
    ['twitter'],({add,group,lines})=>{
      group('features','Feature assembly')
      group('model','Ranking')
      add('ids','queue','Candidate IDs',0,1,'','Source tags')
      add('viewer','store','Viewer features',1,0,'features','Recent interactions')
      add('post','store','Post features',1,2,'features','Age and engagement')
      add('join','component','Feature join',1,1,'features','Viewer × post')
      add('vector','component','Model inputs',2,1,'features','Feature schema','Fill missing values')
      add('score','service','Heavy ranker',3.3,1,'model','Multi-task model')
      add('like','component','Like estimate',4.3,0,'model','Probability')
      add('reply','component','Reply estimate',4.3,1,'model','Probability')
      add('hide','component','Hide estimate',4.3,2,'model','Probability')
      add('mix','component','Score combiner',5.3,1,'model','Example weights','Penalize negative outcomes')
      add('policy','decision','Visible?',6.5,1,'','Policy')
      add('page','client','Ranked page',6.5,0,'','Diversity rules')
      lines(['ids','join','IDs'],['viewer','join','Affinity'],['post','join','Signals'],['join','vector','Features'],['vector','score','Batch'],
        ['score','like','Output A'],['score','reply','Output B'],['score','hide','Output C'],['like','mix','Positive'],
        ['reply','mix','Positive'],['hide','mix','Penalty'],['mix','policy','Ranked posts'],['policy','page','Eligible'])
    })
  register('twitter-records','Social','Twitter / X','Candidate feature contract',
    'Example record for a candidate. Track a post from source to a scored result and a visibility decision. Field names and values are illustrative.',
    ['twitter'],({add,lines})=>{
      add('id','class','Candidate',0,0,'','Input','post = p8 · source = graph')
      add('viewer','class','Viewer context',0,1,'','Request','request = r3')
      add('features','class','Feature row',1,.5,'','Schema v2','age = 45s · follows = 1')
      add('pred','class','Predictions',2,.5,'','Model m7','like .20 · hide .01')
      add('score','class','Scored candidate',3,.5,'','Illustrative formula','0.20 − 2 × 0.01 = 0.18')
      add('decision','decision','Allowed?',4,.5,'','Policy')
      add('entry','class','Feed entry',5,0,'','Response','post = p8 · rank = 4')
      add('reason','step','Exclude',5,1,'','Reason code')
      lines(['id','features','Post ID'],['viewer','features','Viewer signal'],['features','pred','Inference'],
        ['pred','score','Estimates'],['score','decision','Check'],['decision','entry','Yes'],['decision','reason','No'])
    })
  register('facebook-shard','Social','Facebook','TAO cache miss',
    'Look up an object in a regional cache. A miss can travel through a follower, a leader and a backing shard. The return path repopulates each cache.',
    ['facebook'],({add,lines})=>{
      add('client','client','Graph request',0,0,'','Object 811')
      add('f','decision','Follower hit?',1,0,'','Local cache')
      add('l','decision','Leader hit?',2,0,'','Shard cache')
      add('db','store','MySQL shard',3,0,'','Object row')
      add('lf','component','Fill leader',3,1.3,'','Cache entry')
      add('ff','component','Fill follower',2,1.3,'','Cache entry')
      add('result','client','Object response',1,1.3,'','Return object')
      lines(['client','f','Get'],['f','l','Miss'],['l','db','Miss'],['db','lf','Row'],['lf','ff','Object'],['ff','result','Return'],['f','result','Hit'],['l','ff','Hit'])
    })
  register('facebook-records','Social','Facebook','Objects and associations',
    'An example TAO-style graph representation. Object IDs identify nodes. A source ID and association type locate an ordered list of directed links.',
    ['facebook'],({add,lines})=>{
      add('user','class','Person',0,1,'','Object 811','name = Alex')
      add('key','class','List key',1,1,'','Source and type','811 · authored')
      add('a','class','Association A',2,0,'','time = 10:15','811 → 905')
      add('b','class','Association B',2,2,'','time = 09:00','811 → 904')
      add('p1','class','Post 905',3,0,'','Object','Latest post')
      add('p2','class','Post 904',3,2,'','Object','Earlier post')
      add('count','store','Count',2,1,'','811 · authored','2 associations')
      lines(['user','key','Source ID'],['key','a','Newest'],['key','b','Older'],['key','count','Count key'],['a','p1','Target ID'],['b','p2','Target ID'])
    })
  register('netflix-edge','Streaming','Netflix','Edge selection and fallback',
    'Choose where to retrieve an encoded segment. This example uses a local appliance when possible and a peering path as a fallback. Health and capacity rules are illustrative.',
    ['netflix'],({add,lines})=>{
      add('client','client','Player',0,1,'','Title and network')
      add('plan','service','Delivery planner',1,1,'','Candidate endpoints')
      add('index','store','Content map',1,0,'','Asset locations')
      add('health','queue','Health reports',1,2,'','Capacity and failures')
      add('test','decision','Local copy?',2,1,'','Available')
      add('local','gateway','ISP appliance',3,0,'','Open Connect')
      add('peer','gateway','Peering site',3,2,'','Upstream path')
      add('cache','component','Player buffer',4,1,'','Encoded segments')
      lines(['client','plan','Play'],['index','plan','Locations'],['health','plan','Recent load'],['plan','test','Candidates'],
        ['test','local','Yes'],['test','peer','No'],['local','cache','Local bytes'],['peer','cache','Fallback'])
    })
  register('netflix-segments','Streaming','Netflix','Adaptive bitrate and segments',
    'Zoom in on an illustrative adaptive player. Segment 27 represents the same time range at two qualities. A buffer estimate informs the next choice.',
    ['netflix'],({add,lines})=>{
      add('manifest','class','Playback manifest',0,0,'','Representations','720p and 1080p')
      add('buffer','component','Buffer estimate',0,1,'','Seconds remaining')
      add('pick','decision','Enough time?',1,.5,'','ABR policy')
      add('hi','bucket','High bitrate',2,0,'','1080p/27.m4s','Same time range')
      add('lo','bucket','Low bitrate',2,1,'','720p/27.m4s','Smaller payload')
      add('decode','component','Decoder',3,.5,'','Audio and video')
      add('screen','client','TV frame',4,.5,'','Presentation')
      lines(['manifest','pick','Choices'],['buffer','pick','Headroom'],['pick','hi','Yes'],['pick','lo','No'],['hi','decode','High'],['lo','decode','Low'],['decode','screen','Display'])
    })
  register('gmail-sync','Popular apps','Gmail','Recovering an inbox update',
    'A notification tells the app to check history. Fetch changes since the saved history ID, or perform a full synchronization when that history has expired. Save the checkpoint after applying the changes.',
    ['sync','push'],({add,lines})=>{
      add('notice','broker','Pub/Sub notice',0,0,'','History ID')
      add('prior','store','Checkpoint',0,1,'','Last applied ID')
      add('ask','gateway','history.list',1,.5,'','startHistoryId')
      add('ok','decision','History available?',2,.5,'','HTTP status')
      add('delta','component','History records',3,0,'','Message and label IDs')
      add('list','component','messages.list',3,1,'','Full resync')
      add('get','service','messages.get',4,.5,'','Affected messages')
      add('save','store','Local mailbox',5,.5,'','Idempotent updates')
      add('done','step','Commit next ID',5,1.5,'','After all pages')
      lines(['notice','ask','Wake'],['prior','ask','Read cursor'],['ask','ok','Response'],['ok','delta','Success'],['ok','list','404'],
        ['delta','get','Changed IDs'],['list','get','All IDs'],['get','save','Refresh'],['save','done','Success'])
    })
  register('maps-eta','Popular apps','Google Maps','Traffic and arrival time',
    'Follow a route through road grouping and a learned travel-time model. This teaching view is inspired by the public DeepMind and Maps research on supersegments.',
    ['eta','routes'],({add,lines})=>{
      add('route','component','Candidate route',0,1,'','Ordered road links')
      add('group','component','Supersegments',1,1,'','Connected road groups')
      add('history','store','Typical speeds',1,0,'','Day and time')
      add('live','queue','Traffic samples',1,2,'','Recent observations')
      add('graph','component','Road features',2,1,'','Segment graph','Neighbors and speeds')
      add('net','service','Graph network',3,1,'','Travel-time model')
      add('a','class','Group A',4,0,'','Prediction','315 seconds')
      add('b','class','Group B',4,2,'','Prediction','405 seconds')
      add('eta','client','Arrival estimate',5,1,'','Example route','720 seconds · 12 min')
      lines(['route','group','Links'],['group','graph','Connectivity'],['history','graph','Baseline'],['live','graph','Now'],
        ['graph','net','Graph input'],['net','a','Estimate A'],['net','b','Estimate B'],['a','eta','315 s'],['b','eta','405 s'])
    })
}
export function addReferenceNotes(d){
  const notes=annotations[d.templateId]
  if(notes)for(const n of d.model.nodes)if(n.notes===undefined&&Object.hasOwn(notes,n.id))n.notes=notes[n.id]
}
export function addPlatforms(register){
  addDetails(register)
  function overview(id,category,author,title,refs,actor,action,service,input,data,output){
    register(id+'-overview',category,author,title,action+' Open L2 for the services and the next levels for implementation details.',refs,({add,lines})=>{
      add('user','person',actor,0,1)
      add('client','client',input,1,1,'','Client')
      add('system','system',service,2,1,'','Platform')
      add('data','store',data,3,0,'','Logical storage')
      add('result','client',output,3,2,'','Result')
      lines(['user','client','Uses'],['client','system','Request'],['data','system','Reads'],['system','result','Delivers'])
    })
  }
  overview('youtube','Streaming','YouTube','Video platform overview',['video','ggc'],'Viewer','Start with the viewing experience.','Video platform','Watch page','Video library','Video stream')
  overview('twitter','Social','Twitter / X','Feed overview',['twitter'],'Reader','See how a personalized feed fits into the application.','Feed platform','Home screen','Posts and signals','For You feed')
  overview('facebook','Social','Facebook','Social graph overview',['facebook'],'Member','Open a profile and find its relationships.','Social graph','Profile page','People and links','Connections')
  overview('netflix','Streaming','Netflix','Streaming overview',['netflix'],'Subscriber','Request a title on a TV.','Video delivery','TV app','Encoded titles','Playback')
  overview('gmail','Popular apps','Gmail','Mailbox overview',['gmail'],'Recipient','Open a conversation on a device.','Mail platform','Inbox','Mailbox data','Conversation')
  overview('maps','Popular apps','Google Maps','Directions overview',['routes'],'Driver','Request directions between two places.','Navigation','Map app','Roads and traffic','Route and ETA')
}
