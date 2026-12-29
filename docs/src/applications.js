// Original application designs. Each edge describes a module interaction.
export function addApplications(register){
  const app=(id,...args)=>register(id,'Applications',...args)
  app('editor-3d','3D graphics','3D scene editor',
    'Move a mesh and follow the edit from the tool through undo history, the scene graph and dependency evaluation. The viewport and offline renderer share evaluated geometry. The project keeps the editable source.',
    ['scene'],({add,group,lines})=>{
      group('author','Authoring')
      group('eval','Scene evaluation')
      group('view','Interactive rendering')
      group('final','Offline rendering')
      add('artist','person','Artist',0,1)
      add('tools','client','Modeling tools',1,1,'author','Selection and gizmos','Builds edit commands')
      add('commands','component','Command stack',2,1,'author','Undo and redo','Stores inverse edits')
      add('scene','system','Scene graph',3,1,'author','Source objects','Parents and transforms')
      add('files','store','Project file',3,0,'author','Serialization','Saves source objects')
      add('source','store','Asset files',0,2,'','glTF and images')
      add('import','component','Asset importer',1,2,'author','Format adapters')
      add('assets','store','Asset library',2,2,'author','Meshes and textures')
      add('mesh','component','Mesh editor',3,2,'author','Topology','Edits the source mesh')
      add('time','component','Timeline',4,0,'eval','Animation','Samples keyframes')
      add('deps','component','Dependency graph',4,1,'eval','Dirty objects','Orders required updates')
      add('mods','component','Modifier stack',4,2,'eval','Geometry','Evaluates mesh modifiers')
      add('result','twin','Evaluated scene',5,1,'eval','Frame snapshot','Leaves source data intact')
      add('camera','component','Camera and lights',5,0,'eval','View and lighting')
      add('draw','component','Render list',5,2,'eval','Culling','Collects visible draws')
      add('buffers','component','GPU resources',2,3.3,'view','Buffers and textures')
      add('shaders','component','Material system',3,3.3,'view','Shader variants')
      add('gpu','device','GPU renderer',4,3.3,'view','Rasterization')
      add('viewport','client','3D viewport',5,3.3,'view','Interactive frame')
      add('trace','service','Path tracer',6,1,'final','Render workers')
      add('image','store','Output frames',6,2,'final','Image sequence')
      lines(['artist','tools','Drag object'],['tools','commands','Move','command'],['commands','scene','Apply edit','command'],
        ['scene','files','Save'],['source','import','Load'],['import','assets','Index'],['assets','mesh','Geometry'],
        ['commands','mesh','Edit vertices','command'],['mesh','scene','Mesh changed','event'],['scene','deps','Changed IDs','event'],
        ['time','deps','Pose'],['deps','mods','Recompute'],['mods','result','Geometry'],['deps','result','Transforms'],
        ['camera','result','View state'],['result','draw','Visible scene'],['assets','buffers','Upload'],['buffers','shaders','Bindings'],
        ['shaders','gpu','Materials'],['draw','gpu','Draw calls','command'],['gpu','viewport','Present'],
        ['result','trace','Full scene'],['trace','image','Render passes'])
    })

  app('game','Game engine','3D game loop',
    'Follow a jump from controller input to a visible frame and a landing sound. The game loop advances the simulation in fixed steps. Rendering interpolates snapshots while audio consumes collision events.',
    ['engine'],({add,group,lines})=>{
      group('control','Input and control')
      group('sim','Simulation · fixed time step')
      group('render','Presentation · per frame')
      group('sound','Audio')
      add('player','person','Player',0,1)
      add('input','device','Controller',1,1,'control','Input events')
      add('action','component','Action mapper',2,1,'control','Bindings','Maps a press to Jump')
      add('agent','component','NPC behavior',2,0,'control','Game AI','Chooses movement goals')
      add('clock','component','Game loop',3,0,'sim','Clock','Accumulates frame time')
      add('logic','component','Gameplay rules',3,1,'sim','Scripts','Checks if a jump is legal')
      add('world','system','ECS world',4,1,'sim','Entity components','Position and velocity')
      add('physics','component','Physics',5,1,'sim','Fixed step','Integrates and collides')
      add('commit','component','State update',5,0,'sim','Simulation','Commits resolved motion')
      add('snap','store','World snapshots',4,0,'sim','Previous and current')
      add('events','queue','Collision events',5,2,'sound','Landing and impact')
      add('mixer','component','Audio mixer',4,2,'sound','Spatial audio')
      add('speaker','device','Audio output',3,2,'sound','Device buffer')
      add('pose','component','Interpolation',4,-1.25,'render','Frame time','Blends world transforms')
      add('anim','component','Animation',3,-1.25,'render','Skeletal poses')
      add('renderer','service','Scene renderer',2,-1.25,'render','Camera and lighting')
      add('gpu','device','GPU',1,-1.25,'render','Render passes')
      add('screen','client','Game window',0,-1.25,'','Frame presentation')
      add('assets','store','Asset bundles',1,0,'control','Maps and models')
      add('save','store','Saved game',6.2,0,'','Checkpoints')
      lines(['player','input','Presses jump'],['input','action','Button down','event'],['action','logic','Jump','command'],
        ['agent','logic','Intent'],['clock','logic','Fixed tick'],['logic','world','Set velocity'],['world','physics','Bodies'],
        ['physics','commit','Resolved pose'],['commit','snap','Commit tick'],['snap','world','Next tick'],
        ['snap','pose','Two states'],['clock','pose','Blend factor'],['pose','anim','Transforms'],['anim','renderer','Poses'],
        ['assets','renderer','Meshes'],['renderer','gpu','Draw calls','command'],['gpu','screen','Present'],
        ['physics','events','Landing','event'],['events','mixer','Sound cue','event'],['mixer','speaker','Samples'],
        ['commit','save','Checkpoint'])
    })
  app('multiplayer','Networking','Multiplayer game',
    'Trace movement from an input packet to the authoritative simulation. The client predicts its own movement, corrects against acknowledged server snapshots and interpolates other players between received states.',
    [],({add,group,lines})=>{
      group('client','Player client')
      group('server','Authoritative match server')
      add('input','device','Controller',0,0,'client','Local input')
      add('history','queue','Input history',1,0,'client','Sequence numbers','Keeps unacknowledged moves')
      add('predict','component','Prediction',1,1,'client','Local simulation','Applies input immediately')
      add('out','gateway','Packet sender',2,0,'client','Input bundles')
      add('inbox','gateway','Input receiver',3.3,0,'server','Per-player stream')
      add('check','component','Movement rules',4.3,0,'server','Validation','Checks order and limits')
      add('sim','system','Match simulation',5.3,0,'server','Fixed tick','Owns the world state')
      add('pack','component','Snapshot builder',5.3,1.3,'server','Replication','Adds last input sequence')
      add('send','gateway','Snapshot sender',4.3,1.3,'server','Delta updates')
      add('decode','component','Snapshot buffer',2,1.3,'client','Server clock')
      add('replay','component','Reconciliation',1,2.4,'client','Local player','Replays pending input')
      add('remote','component','Interpolation',2,2.4,'client','Other players','Samples buffered poses')
      add('render','client','Game view',1.5,3.4,'client','Presentation')
      add('results','store','Match results',5.3,2.4,'server','End of match')
      lines(['input','history','Move'],['history','predict','Apply now'],['history','out','Pending inputs'],['out','inbox','Input packet'],
        ['inbox','check','Moves'],['check','sim','Valid moves'],['sim','pack','World state'],['pack','send','Snapshot'],
        ['send','decode','State + ack'],['decode','replay','Server pose'],['predict','replay','Predicted pose'],
        ['decode','remote','Other poses'],['replay','render','Local pose'],['remote','render','Remote poses'],['pack','results','Final scores'])
    })
  app('video-editor','Creative tools','Video editor',
    'Scrub a timeline with lightweight proxy media, then export with full-resolution originals. A single edit list drives both render paths. The original source files stay untouched.',
    [],({add,group,lines})=>{
      group('media','Media library')
      group('edit','Nonlinear editing')
      group('out','Full-resolution export')
      add('source','store','Source clips',0,1.2,'media','Video and audio')
      add('proxy','service','Proxy generator',0,0,'media','Background job')
      add('cache','store','Proxy media',1,0,'media','Low resolution')
      add('index','store','Asset index',1,1.2,'media','IDs and timecodes')
      add('user','person','Editor',1,2.4)
      add('timeline','client','Timeline',2,1.2,'edit','Tracks and cuts')
      add('list','component','Edit list',3,1.2,'edit','Project model','Maps time to clip ranges')
      add('decode','component','Preview decoder',2,0,'edit','Scrubbing')
      add('composite','component','Preview effects',3,0,'edit','GPU compositor')
      add('screen','client','Preview monitor',4,0,'','Playback')
      add('read','component','Source decoder',1,3.7,'out','Original media')
      add('frames','service','Frame renderer',2,3.7,'out','Color and effects')
      add('audio','component','Audio mixer',2,4.7,'out','Tracks and fades')
      add('mux','component','Encoder and muxer',3,3.7,'out','Video and audio')
      add('file','store','Output movie',4,3.7,'out','MP4')
      add('job','queue','Export plan',2,2.4,'','Render settings')
      lines(['source','proxy','Transcode'],['proxy','cache','Proxies'],['source','index','Metadata'],['index','timeline','Clips'],
        ['user','timeline','Edit'],['timeline','list','Cuts'],['timeline','decode','Seek'],['cache','decode','Frames'],
        ['decode','composite','Decoded frame'],['list','composite','Effects'],['composite','screen','Preview'],
        ['list','job','Render ranges'],['job','read','Clip ranges'],['job','frames','Instructions'],['source','read','Originals'],['read','frames','Video'],
        ['read','audio','Audio'],['frames','mux','Images'],['audio','mux','Samples'],['mux','file','Write movie'])
    })
  app('code-editor','Developer tools','Code editor',
    'Type a symbol to trigger local highlighting and language-server completion. The editor owns the text buffer and undo history. Extension contributions add commands without changing the editing core.',
    ['plugins'],({add,group,lines})=>{
      group('core','Editor process')
      group('tools','Tooling processes')
      add('user','person','Developer',0,1)
      add('view','client','Editor view',1,1,'core','Keyboard input')
      add('manifest','store','Extension manifests',1,0,'core','Contributions')
      add('cmd','component','Command registry',2,1,'core','Key bindings')
      add('undo','component','Edit history',2,0,'core','Undo and redo')
      add('buffer','system','Text buffer',3,1,'core','Document version')
      add('save','component','File service',3,0,'core','Save and reload')
      add('file','store','Workspace files',4.2,0,'','On disk')
      add('syntax','component','Syntax parser',2,2,'core','Incremental parse')
      add('paint','component','Text renderer',1,2,'core','Tokens and ranges')
      add('client','gateway','Language client',3,2,'core','LSP')
      add('host','service','Extension host',2,3.3,'tools','Plug-in runtime')
      add('server','service','Language server',3,3.3,'tools','Type analysis')
      add('index','store','Symbol index',4.2,3.3,'tools','Project symbols')
      add('suggest','client','Suggestions',4.2,2,'','Completion menu')
      lines(['user','view','Types'],['view','cmd','Action'],['cmd','undo','Records'],['cmd','buffer','Edit','command'],
        ['undo','buffer','Restore','command'],['buffer','save','Snapshot'],['save','file','Write'],
        ['buffer','syntax','Changed text'],['syntax','paint','Highlighting'],['paint','view','Glyphs'],
        ['buffer','client','New version','event'],['client','server','Completion','uses','LSP'],
        ['server','index','Lookup'],['server','suggest','Candidates'],['host','server','Starts','command'],
        ['manifest','cmd','Contributes'])
    })
  app('whiteboard','Collaboration','Shared whiteboard',
    'Move a shape while offline and follow the edit when the connection returns. Durable operations have unique IDs. Live cursors use a separate path so a reconnect never replays old pointer positions.',
    [],({add,group,lines})=>{
      group('local','Editing client')
      group('sync','Collaboration server')
      group('peer','Second client')
      add('user','person','Designer',0,0)
      add('canvas','client','Drawing tools',1,0,'local','Pointer input')
      add('op','component','Operation builder',2,0,'local','Shape ID + version')
      add('doc','system','Local document',2,1,'local','Merge rules','Resolves concurrent edits')
      add('view','client','Canvas renderer',1,1,'local','Visible shapes')
      add('journal','store','Offline journal',3,0,'local','Pending operations')
      add('push','gateway','Sync client',3,1,'local','Reconnect and retry')
      add('api','service','Document service',4.2,1,'sync','Deduplicate IDs')
      add('log','store','Operation log',4.2,0,'sync','Durable changes')
      add('pub','broker','Room updates',5.2,1,'sync','Subscribers')
      add('state','component','Replica',6.4,1,'peer','Same merge rules')
      add('remote','client','Shared canvas',6.4,2.4,'peer','Remote view')
      add('cursor','component','Pointer sampler',.1,2.4,'','Temporary state')
      add('ws','gateway','Presence client',3,2.4,'','WebSocket')
      add('live','broker','Presence relay',5.2,2.4,'','Short expiry')
      lines(['user','canvas','Moves shape'],['canvas','op','Transform'],['op','doc','Apply now'],['doc','view','Redraw'],
        ['op','journal','Persist'],['journal','push','Resend'],['push','api','Changes'],['api','log','Append once'],
        ['api','pub','Accepted','event'],['pub','state','Broadcast','event'],['state','remote','Draw changes'],
        ['user','cursor','Mouse motion'],['cursor','ws','Position'],['ws','live','Cursor','event'],['live','remote','Live pointer','event'])
    })
}
