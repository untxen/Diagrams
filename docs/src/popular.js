// The APIs and engineering articles are public. The surrounding services are illustrative.
export function addPopular(register){
  const app=(id,...args)=>register(id,'Popular apps',...args)
  app('gmail','Gmail','Email and inbox sync',
    'Follow a message into a threaded inbox and out to a second device. The client API follows Gmail documentation. The inbound mail service, stores and index are an illustrative design.',
    ['gmail','push','sync'],({add,group,lines})=>{
      group('mail','Incoming mail')
      group('box','Mailbox services')
      group('app','Device sync')
      add('sender','external','Sending server',0,0,'','SMTP')
      add('smtp','gateway','Mail gateway',1,0,'mail','SMTP','Accepts a message')
      add('filter','service','Message checks',2,0,'mail','Policy and spam')
      add('parse','component','MIME parser',3,0,'mail','Message parts','Headers, body and files')
      add('assets','bucket','Attachment bytes',3,1,'mail','Object storage','Large message parts',
        'This design separates large attachments from the mailbox index. A message part contains the attachment ID, filename, content type and size. Downloading the attachment resolves that ID after checking mailbox access.')
      add('spam','store','Spam folder',2,1,'mail','Filtered messages')
      add('route','component','Mailbox filters',4,0,'box','Rules','Apply labels')
      add('thread','component','Thread resolver',5,0,'box','Conversation','Follow reply references')
      add('store','store','Mailbox',5,1,'box','Message metadata','IDs, labels and thread',
        'A message is a single email. A thread groups related messages. Labels can overlap, so a starred message can also be in the inbox. Removing the INBOX label archives the message while retaining it for search.')
      add('search','service','Search index',4,1,'box','Token index','Find matching IDs')
      add('api','gateway','Gmail API',4,2,'box','Messages and threads')
      add('hist','queue','Mailbox history',5,2,'box','Change records','Messages and labels')
      add('notify','broker','Change notice',5,3.3,'app','Cloud Pub/Sub','Mailbox and history ID')
      add('sync','service','Sync worker',4,3.3,'app','Client backend','Fetches missing changes',
        'A notification is a cue to look for changes. The worker asks for history after the last successfully saved history ID, fetches affected messages and commits a new checkpoint. See L3 for recovery when the checkpoint expires.')
      add('cache','store','Device cache',3,3.3,'app','Thread summaries')
      add('mobile','client','Mobile inbox',2,3.3,'app','Thread list')
      add('reader','person','Recipient',1,3.3)
      lines(['sender','smtp','Message'],['smtp','filter','Envelope'],['filter','spam','Flagged'],['filter','parse','Accepted'],
        ['parse','assets','File bytes'],['parse','route','Message'],['route','thread','Labels'],['thread','store','Persist'],
        ['store','search','Index'],['search','api','Results'],['store','api','Messages'],['store','hist','Change','event'],
        ['hist','notify','Wake up','event'],['notify','sync','History ID','event'],['api','sync','Delta'],
        ['sync','cache','Update'],['cache','mobile','Threads'],['reader','mobile','Opens'])
    })
  app('google-maps','Google Maps','Maps and navigation',
    'A map view needs both imagery and directions. Follow a destination search to the route overlay, then see how traffic changes the ETA. The APIs and published prediction model inform this example.',
    ['tiles','routes','eta'],({add,group,lines})=>{
      group('client','Navigation client')
      group('routing','Route planning')
      group('map','Base map')
      group('predict','Travel time prediction')
      add('driver','person','Driver',0,0)
      add('query','client','Destination search',1,0,'client','Place selection')
      add('gps','device','GPS',1,1,'client','Current position')
      add('plan','gateway','Route request',2,1,'client','Mode and options')
      add('places','service','Place lookup',2,0,'client','Place ID to point')
      add('graph','store','Road graph',3.3,1,'routing','Roads and turns','Allowed movements',
        'In this example, junctions connect directed road links. One-way rules and turn restrictions define legal paths. Travel-time predictions supply costs. The visual tile layer is independent of this routing graph.')
      add('paths','component','Candidate routes',3.3,0,'routing','Graph search')
      add('rank','service','Route selection',4.3,0,'routing','Time and preferences','Compare alternatives')
      add('result','gateway','Route response',5.3,0,'routing','Polyline and steps','Distance and ETA')
      add('signals','queue','Traffic samples',3.3,2.4,'predict','Aggregated speeds')
      add('model','component','Traffic model',4.3,2.4,'predict','Graph neural network')
      add('cost','store','Travel times',4.3,1,'routing','Predicted costs')
      add('turn','component','Guidance',5.3,1,'routing','Next maneuver')
      add('camera','component','Viewport',1,2.4,'map','Center and zoom')
      add('tiles','gateway','Tile service',1,3.4,'map','Tile coordinates')
      add('cdn','bucket','Map tiles',2,3.4,'map','Base map imagery')
      add('image','component','Tile renderer',3.3,3.6,'','Visible area')
      add('screen','client','Navigation view',5.3,3.6,'','Map, route and ETA',
        '','A base map supplies geographic context. The app draws the selected route over it and updates the position marker independently. A new route can reuse the same visible tiles.')
      lines(['driver','query','Search'],['query','places','Destination'],['places','plan','Coordinates'],['gps','plan','Origin'],
        ['plan','paths','Trip'],['graph','paths','Connectivity'],['paths','rank','Options'],['cost','rank','ETAs'],
        ['rank','result','Best route'],['result','turn','Steps'],['turn','screen','Route overlay'],
        ['signals','model','Observations'],['model','cost','Forecast'],['gps','camera','Follow'],['camera','tiles','Visible tiles'],
        ['tiles','cdn','Tile keys'],['cdn','image','Images'],['image','screen','Base map'])
    })
  app('whatsapp','WhatsApp','Multi-device messaging',
    'Send a one-to-one message to a contact with a phone and laptop. The sending device prepares a separate encrypted copy for each destination. Queues and receipt storage illustrate one implementation.',
    ['whatsapp'],({add,group,wire,lines})=>{
      group('client','Sender device')
      group('cloud','Delivery service')
      group('target','Linked devices')
      add('sender','person','Sender',0,1)
      add('chat','client','Chat window',1,1,'client','Compose')
      add('fan','component','Client fan-out',2,1,'client','Per-device sessions','Prepares separate copies',
        'The sender looks up the recipient’s linked devices and its own companion devices. Each destination receives a separately prepared copy. The relay can route the encrypted envelopes without rendering message text.')
      add('directory','service','Device directory',3.3,1,'cloud','Account mapping')
      for(const [i,name] of ['Phone','Laptop'].entries()){
        const y=i*2
        add('q'+i,'queue',name+' inbox',3.3,y,'cloud','Pending envelopes')
        add('d'+i,'device',name,4.6,y,'target','Local message store')
        wire('fan','q'+i,'Copy '+(i+1))
        wire('q'+i,'d'+i,'Deliver','event')
        wire('d'+i,'ack','Receipt','event')
      }
      add('ack','service','Receipt collector',4.6,1,'target','Delivery status')
      lines(['sender','chat','Send'],['chat','fan','Message'],['directory','fan','Device list'])
    })
  app('slack','Slack','Real-time channels',
    'Watch a channel post reach subscribers in two regions. The channel server routes a message to gateways that have subscribers. Presence travels independently.',
    ['slack'],({add,group,lines})=>{
      group('api','Message submission')
      group('rt','Real-time routing')
      add('user','person','Author',0,1)
      add('ui','client','Slack client',1,1,'api','Workspace')
      add('web','service','Webapp',2,1,'api','HTTP API')
      add('db','store','Channel history',2,0,'api','Durable messages')
      add('as','service','Admin server',3.2,1,'rt','Stateless routing')
      add('map','component','Channel mapping',3.2,0,'rt','Consistent hashing')
      add('channel','broker','Channel server',4.2,1,'rt','In-memory routing','Fans out by channel',
        'A channel maps to a server. It fans the update out to subscribed gateways, which deliver it to connected clients. The persistent history path lets clients catch up after a disconnect.')
      for(const [i,name] of ['East','West'].entries()){
        add('gw'+i,'gateway',name+' gateway',5.2,i*2,'rt','Subscriptions')
        add('view'+i,'client',name+' client',6.3,i*2,'','Channel view')
        lines(['channel','gw'+i,'Post','event'],['gw'+i,'view'+i,'WebSocket','event'])
      }
      add('presence','service','Presence server',5.2,1,'rt','Availability')
      lines(['user','ui','Writes'],['ui','web','Post'],['web','db','Save'],['web','as','Notify'],
        ['map','as','Shard'],['as','channel','Publish'],['presence','gw0','Status','event'],['presence','gw1','Status','event'])
    })
  app('dropbox','Dropbox','File synchronization',
    'Edit a local file and see it appear on another machine. The example uses stable file identities, a local change journal and separate paths for file versions and content.',
    ['dropbox'],({add,group,lines})=>{
      group('a','Laptop')
      group('cloud','Sync service')
      group('b','Desktop')
      add('file','store','Local folder',0,0,'a','File system')
      add('watch','component','File watcher',1,0,'a','Change detection')
      add('plan','component','Sync planner',2,0,'a','Local and remote state',
        '','Compare a local edit with the last acknowledged revision and the latest remote version. If both sides changed, keep a conflict copy to preserve both versions.')
      add('journal','store','Sync journal',2,-1,'a','Durable progress')
      add('chunks','component','Content reader',1,1,'a','File blocks')
      add('meta','service','Revision API',3.3,0,'cloud','File ID and version')
      add('blob','bucket','File contents',3.3,1,'cloud','Content blocks')
      add('notice','queue','Change notices',4.3,0,'cloud','Remote revisions')
      add('fetch','service','Download worker',5.6,0,'b','Missing content')
      add('apply','component','File writer',5.6,1,'b','Atomic replace')
      add('folder','store','Synced folder',6.6,1,'b','File system')
      lines(['file','watch','Save'],['watch','plan','Change'],['journal','plan','Checkpoint'],['plan','chunks','Read file'],
        ['chunks','blob','Blocks'],['plan','meta','Commit version'],['blob','meta','Block references'],['meta','notice','New revision','event'],
        ['notice','fetch','Notify'],['blob','apply','Download'],['fetch','apply','Revision'],['apply','folder','Replace'])
    })
  app('uber','Uber','Ride dispatch',
    'Request a ride and find an available driver. H3 comes from Uber’s public work on marketplace analysis. The candidate search, offer and assignment logic here are a worked example.',
    ['uber'],({add,group,lines})=>{
      group('find','Nearby supply')
      group('match','Dispatch')
      add('rider','person','Rider',0,0)
      add('phone','client','Rider app',1,0,'','Pickup and destination')
      add('request','gateway','Ride request',2,0,'find','Trip ID')
      add('driver','client','Driver app',0,1.3,'','Availability')
      add('geo','service','Location updates',1,1.3,'','Recent positions')
      add('grid','store','Cell index',2,1.3,'find','H3 grid',
        '','A coordinate maps to a hexagonal cell. Searching neighboring cells gives a short list. A road network estimate can distinguish two cars that are equally close on a map but separated by a river.')
      add('near','component','Candidate search',3,.65,'find','Nearby cells')
      add('eta','service','Pickup ETAs',4.3,.65,'match','Road travel time')
      add('offer','queue','Trip offers',5.3,.65,'match','Expiring offers')
      add('accept','client','Driver response',6.5,.65,'','Accept offer')
      add('commit','service','Trip assignment',5.3,1.8,'match','Single reservation','Verify availability')
      add('db','store','Trip state',4.3,1.8,'match','Assigned driver')
      add('status','client','Pickup status',3,1.8,'','Rider notification')
      lines(['rider','phone','Requests'],['phone','request','Pickup'],['driver','geo','Position','event'],['geo','grid','Index'],
        ['request','near','Search area'],['grid','near','Available cars'],['near','eta','Candidates'],['eta','offer','Rank'],
        ['offer','accept','Offer','event'],['accept','commit','Accept'],['commit','db','Claim trip'],['db','status','Confirmed','event'])
    })
}
