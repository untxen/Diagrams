// Each diagram names the example workload and distinguishes calls from dependencies.
export function addStyles(register){
  const style=(id,...args)=>register(id,'Architecture styles',...args)
  style('hexagonal','Ports and adapters','Hexagonal architecture',
    'Reserve a seat from the web or from a test. Both adapters call the same inbound port. The core owns its contracts. Outbound adapters point back to the ports they implement.',
    ['ports'],({doc,add,group,lines})=>{
      group('in','Driving adapters')
      group('core','Reservation core')
      doc.view.placements.find(p=>p.id==='core').shape='hexagon'
      group('out','Driven adapters')
      add('http','gateway','Booking API',0,0,'in','HTTP adapter','Maps requests to commands')
      add('tests','component','Acceptance test',0,1.5,'in','Test adapter','Runs the same use case')
      add('reserve','interface','Reserve seat',1,.75,'core','Inbound port','reserve(show, seat)')
      add('booking','component','Booking service',2,.75,'core','Use case','Coordinates a reservation')
      add('seat','class','Seat',2,1.85,'core','Domain model','holdUntil(expiry)')
      add('repo','interface','Inventory',3,0,'core','Outbound port','claim(show, seat)')
      add('clock','interface','Clock',3,1.5,'core','Outbound port','now()')
      add('sql','component','SQL inventory',4,0,'out','Repository','Claims a seat atomically')
      add('time','component','System clock',4,1.5,'out','Time adapter')
      add('db','store','Seat holds',5,0,'','PostgreSQL')
      add('os','external','Platform time',5,1.5,'','Operating system')
      lines(['http','reserve','Calls','uses'],['tests','reserve','Calls','uses'],['reserve','booking','Dispatch','command'],
        ['booking','seat','Checks rules','uses'],['booking','repo','Claims seat','uses'],['booking','clock','Reads time','uses'],
        ['sql','repo','Implements','uses'],['time','clock','Implements','uses'],['sql','db','Conditional write'],['time','os','Queries'])
    })
  style('microkernel','Plug-in host','Microkernel · Plug-ins',
    'Extend a small image editor with optional codecs and effects. The host discovers plug-ins from manifests and dispatches commands through versioned extension points. Disable an effect without changing the document core.',
    ['plugins'],({add,group,lines})=>{
      group('core','Application kernel')
      group('ext','Optional plug-ins')
      add('user','person','Designer',0,0)
      add('ui','client','Editor shell',1,0,'core','Desktop UI')
      add('bus','broker','Command router',2,0,'core','Dispatcher','Finds a command handler')
      add('doc','component','Document model',1,1,'core','Core state','Applies edit results')
      add('reg','component','Plug-in registry',2,1,'core','Extension catalog')
      add('files','store','Manifests',2,2,'','Packages','IDs, versions and actions')
      add('loader','service','Plug-in loader',1,2,'','Discovery','Checks API versions')
      add('formats','interface','Codec API',3,0,'core','Extension point','decode(bytes)')
      add('filters','interface','Effect API',3,1,'core','Extension point','apply(layer)')
      add('png','component','PNG import',4,0,'ext','Codec')
      add('blur','component','Blur filter',4,1,'ext','Effect')
      add('tint','component','Color tint',4,2,'ext','Effect')
      lines(['user','ui','Chooses tool'],['ui','bus','Invokes','command'],['bus','doc','Applies result'],['bus','reg','Looks up ID'],
        ['files','loader','Metadata'],['loader','reg','Registers'],['bus','formats','Decode','command'],['bus','filters','Transform','command'],
        ['png','formats','Implements','uses'],['blur','filters','Implements','uses'],['tint','filters','Implements','uses'])
    })
  style('kernel','Operating systems','Monolithic kernel',
    'Follow a buffered file read on a cache miss. The file system and storage driver run inside the same privileged kernel. Compare this with the user-space services in Microkernel OS.',
    ['vfs'],({add,group,lines})=>{
      group('user','User space')
      group('kernel','Kernel space')
      add('app','client','File viewer',0,0,'user','Application')
      add('lib','component','Read wrapper',0,1,'user','Runtime library','read(fd, buffer, size)')
      add('sys','gateway','System calls',1,1,'kernel','Kernel entry','Checks the file handle')
      add('vfs','component','Virtual file system',2,1,'kernel','VFS','Dispatches file operations')
      add('fs','component','File system',3,1,'kernel','File operations','Maps file offsets')
      add('cache','store','Page cache',3,0,'kernel','File pages')
      add('vm','component','Memory manager',2,0,'kernel','Virtual memory')
      add('io','queue','Block requests',4,1,'kernel','Block layer')
      add('driver','component','Storage driver',4,2,'kernel','Device I/O')
      add('sched','component','Scheduler',1,2,'kernel','Threads')
      add('disk','device','Storage device',5,2,'','SSD')
      lines(['app','lib','Read file'],['lib','sys','System call'],['sys','vfs','Dispatch'],['vfs','fs','Read range'],
        ['fs','cache','Lookup'],['vm','cache','Page frames'],['fs','io','Cache miss'],['io','driver','Submit I/O'],
        ['driver','disk','Read blocks','command'],['sys','sched','Wait on I/O'])
    })
  style('microkernel-os','Operating systems','Microkernel OS',
    'Follow the same file read using isolated processes. Two IPC calls cross the kernel, first to a file server and then to a driver. The two endpoints belong to one microkernel. Reply paths are omitted for clarity.',
    ['ipc'],({add,group,lines})=>{
      group('user','User space · separate processes')
      group('kernel','Microkernel')
      add('app','client','File viewer',0,0,'user','Application')
      add('lib','component','Read wrapper',1,0,'user','Client library','Builds a file request')
      add('fs','service','File server',2,0,'user','File system','Resolves file offsets')
      add('cache','store','Page cache',3,0,'user','File server memory')
      add('driver','service','Driver process',4,0,'user','Storage driver','Owns device access')
      add('fileipc','gateway','File endpoint',1.5,1.25,'kernel','IPC','Transfers the request')
      add('devipc','gateway','Device endpoint',3.5,1.25,'kernel','IPC','Delivers block requests')
      add('sched','component','Scheduler',2.5,2.25,'kernel','Thread scheduling')
      add('caps','component','Access control',2.5,1.25,'kernel','Capabilities')
      add('disk','device','Storage device',5,0,'','SSD')
      lines(['app','lib','Read file'],['lib','fileipc','1 · Call','command'],['fileipc','fs','2 · Deliver'],
        ['fs','cache','Lookup'],['fs','devipc','3 · Cache miss','command'],['devipc','driver','4 · Deliver'],
        ['driver','disk','Read blocks','command'],['caps','fileipc','Rights'],['caps','devipc','Rights'],
        ['fileipc','sched','Wake server','event'],['devipc','sched','Wake driver','event'])
    })
  style('layered','N-tier','Layered architecture',
    'Trace a library loan through three tiers. The presentation tier translates user actions, business rules check eligibility and data access owns database queries.',
    ['styles'],({add,group,lines})=>{
      group('ui','Presentation')
      group('domain','Business logic')
      group('data','Data access')
      add('reader','person','Reader',0,0)
      add('screen','client','Loan screen',1,0,'ui','Web UI')
      add('http','gateway','Loan controller',1,1,'ui','HTTP')
      add('loans','service','Loan service',2,1,'domain','Use case')
      add('policy','component','Loan policy',2,0,'domain','Domain rules','Checks loan limits')
      add('members','component','Member lookup',3,0,'data','Data mapper')
      add('save','component','Loan repository',3,1,'data','Data mapper')
      add('sql','store','Library records',4,.5,'','Relational database')
      lines(['reader','screen','Borrows'],['screen','http','Checkout'],['http','loans','Borrow copy'],
        ['loans','policy','Validate'],['policy','members','Check status'],['members','sql','Query'],
        ['loans','save','Record loan'],['save','sql','Transaction'])
    })
  style('modular-monolith','Commerce','Modular monolith',
    'Run a shop as a single deployment. Modules expose in-process APIs, own separate schemas and share one database server. Follow checkout into inventory and billing without crossing a network boundary.',
    [],({add,group,lines})=>{
      group('app','One application process')
      group('db','Shared database')
      add('client','client','Storefront',0,1)
      add('http','gateway','Shop API',1,1,'app','HTTP')
      add('stock','component','Stock module',2,0,'app','In-process API','Reserves available items')
      add('sale','component','Orders module',2,1,'app','Checkout','Coordinates a purchase')
      add('pay','component','Billing module',2,2,'app','In-process API','Records payment status')
      add('stockdb','store','Inventory',3,0,'db','Stock schema')
      add('orders','store','Order history',3,1,'db','Orders schema')
      add('ledger','store','Ledger',3,2,'db','Billing schema')
      add('payments','external','Payment gateway',1,2.4)
      lines(['client','http','Checkout'],['http','sale','Place order'],['sale','stock','Reserve','command'],
        ['sale','pay','Authorize','command'],['stock','stockdb','Owns'],['sale','orders','Owns'],
        ['pay','ledger','Owns'],['pay','payments','Authorize'])
    })
  style('microservices','Commerce','Microservices',
    'Split the same shop into independently deployed services. Orders calls Inventory and Billing over the network. Each service owns its data. A paid order starts fulfillment asynchronously.',
    ['styles'],({add,group,lines})=>{
      group('inventory','Inventory service')
      group('order','Orders service')
      group('billing','Billing service')
      add('client','client','Storefront',0,1.3)
      add('gateway','gateway','API gateway',1,1.3,'','Routing')
      add('stock','service','Inventory API',2,0,'inventory','Reservation')
      add('stockdb','store','Inventory',3,0,'inventory','Stock database')
      add('orders','service','Order API',2,1.3,'order','Checkout')
      add('history','store','Orders',3,1.3,'order','Orders database')
      add('pay','service','Billing API',2,2.6,'billing','Authorization')
      add('ledger','store','Ledger',3,2.6,'billing','Billing database')
      add('provider','external','Payment gateway',1,2.6)
      add('outbox','component','Outbox relay',4,1.3,'','Background worker')
      add('queue','queue','Paid orders',4,2.6,'','Message queue')
      add('ship','service','Fulfillment',5,2.6,'','Warehouse worker')
      lines(['client','gateway','Checkout'],['gateway','orders','Place order'],['orders','stock','Reserve','command','HTTP'],
        ['orders','pay','Authorize','command','HTTP'],['stock','stockdb','Reserve units'],['pay','provider','Authorize'],
        ['pay','ledger','Record charge'],['orders','history','Order + event'],['history','outbox','Pending events'],
        ['outbox','queue','Order paid','event'],['queue','ship','Dispatch','event'])
    })
  style('event-driven','Commerce','Event-driven architecture',
    'Publish an order event once and let each subscriber decide how to react. Each queue has its own delivery progress. The shipping worker records processed IDs and isolates failed deliveries.',
    ['styles'],({add,group,wire,lines})=>{
      group('publish','Producer')
      group('consume','Independent subscriptions')
      add('orders','service','Order API',0,1,'publish','Checkout')
      add('db','store','Order + outbox',1,1,'publish','One transaction')
      add('relay','component','Event relay',1,2,'publish','Publisher')
      add('topic','broker','Order paid',2,1,'','Topic','Fans out each event')
      for(const [i,id,queue,name] of [[0,'mail','Email jobs','Receipt sender'],[1,'ship','Shipping jobs','Shipping worker'],[2,'stats','Sales events','Sales analytics']]){
        add(id+'q','queue',queue,3,i,'consume','Subscription')
        add(id,'service',name,4,i,'consume','Consumer')
        wire('topic',id+'q','Copy','event')
        wire(id+'q',id,'Deliver','event')
      }
      add('ids','store','Processed IDs',5,1,'','Idempotency')
      add('dead','queue','Dead letters',5,2,'','After retries')
      lines(['orders','db','Commit'],['db','relay','Pending events'],['relay','topic','Publish','event'],
        ['ship','ids','Deduplicate'],['ship','dead','Failed jobs','event'])
    })
  style('cqrs','Event sourcing','CQRS and event sourcing',
    'Follow a seat reservation from a command to an append-only event stream, then to a read model. Replay earlier events to reconstruct a show. The seat map can lag behind a successful write.',
    ['cqrs'],({add,group,lines})=>{
      group('write','Write model')
      group('read','Read model')
      add('ui','client','Booking page',0,.75)
      add('command','gateway','Reserve seat',1,0,'write','Command API')
      add('handler','component','Command handler',2,0,'write','Expected version')
      add('show','class','Show',3,0,'write','Aggregate','reserve(seat)')
      add('events','store','Show events',4,0,'write','Event store','Append only')
      add('load','component','Rehydrator',3.5,-1,'write','Replay','Rebuilds current state')
      add('query','gateway','Available seats',1,1.5,'read','Query API')
      add('lookup','component','Query handler',2,1.5,'read','Read only')
      add('seats','store','Seat map',3,1.5,'read','Materialized view')
      add('project','service','Projector',4,1.5,'read','Event subscription')
      lines(['ui','command','Book seat','command'],['command','handler','Dispatch'],['handler','show','Execute'],
        ['events','load','History'],['load','show','Prior state'],['show','events','Seat reserved','event'],
        ['events','project','Changes','event'],['project','seats','Update view'],['ui','query','List seats'],['query','lookup','Show ID'],['lookup','seats','Read view'])
    })
  style('pipes-filters','Data processing','Pipes and filters',
    'Import product data in independent stages. Every filter has an input and output contract. Route bad rows to a separate repair path and send corrected rows back through validation.',
    ['pipes'],({add,group,lines})=>{
      group('flow','Import pipeline')
      group('repair','Rejected records')
      add('src','store','Supplier files',0,0,'','CSV')
      add('parse','component','Parser',1,0,'flow','CSV to records')
      add('rows','queue','Rows',2,0,'flow','Input pipe')
      add('check','decision','Valid row?',3,0,'flow','Schema')
      add('valid','queue','Valid products',4,0,'flow','Output pipe')
      add('clean','component','Normalizer',5,0,'flow','Units and currency')
      add('catalog','store','Catalog',5,1.4,'','Upsert by SKU')
      add('errors','queue','Invalid rows',3,1.4,'repair','Error and row')
      add('fix','client','Repair console',2,1.4,'repair','Data quality')
      add('owner','person','Operator',1,1.4)
      lines(['src','parse','CSV bytes'],['parse','rows','Records'],['rows','check','Validate'],['check','valid','Yes'],
        ['valid','clean','Products'],['clean','catalog','Store'],['check','errors','No'],['errors','fix','Review'],
        ['owner','fix','Corrects'],['fix','rows','Retry','event'])
    })
}
