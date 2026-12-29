// Original starter diagrams. These are source documents, so more than one example can use a grammar.
export const charts=[]
function add(id,name,category,path,source,tip){
  charts.push({id,name,category,source,tip,url:'https://mermaid.js.org/syntax/'+path+'.html'})
}
const model='Software',plan='Planning',data='Data',ideas='Discovery'
add('flow','Flowchart',model,'flowchart',`flowchart LR
  A([Change requested]) --> B[Run tests]
  B --> C{Passed?}
  C -->|Yes| D[Publish]
  C -->|No| E[Fix regression]
  E --> B`,'Connect actions with arrows. Braces make decisions.')
add('sequence','Sequence',model,'sequenceDiagram',`sequenceDiagram
  autonumber
  actor Author
  participant UI as Editor
  participant Host as Extension host
  participant Server as Language server
  Author->>UI: Rename symbol
  UI->>Host: Resolve provider
  Host->>Server: textDocument/rename
  Server-->>Host: Workspace edit
  Host-->>UI: Preview changed files
  UI-->>Author: Confirm edits`,'List participants first. Use a solid arrow for a call and a dashed arrow for its reply.')
add('class','Class diagram',model,'classDiagram',`classDiagram
  class Plugin {
    <<interface>>
    +activate()
    +dispose()
  }
  class PluginHost {
    +load(manifest)
    +shutdown()
  }
  class Linter {
    +check(document)
  }
  PluginHost o-- Plugin : manages
  Plugin <|.. Linter`,'Write members inside braces and relationships on their own lines.')
add('state','State machine',model,'stateDiagram',`stateDiagram-v2
  [*] --> Queued
  Queued --> Running : lease granted
  Running --> Completed : output stored
  Running --> Retry : transient failure
  Retry --> Queued : delay elapsed
  Retry --> Failed : budget exhausted
  Completed --> [*]
  Failed --> [*]`,'Use [*] as a start or end state. Put a trigger after each transition.')
add('er','Entity relationship',model,'entityRelationshipDiagram',`erDiagram
  CAMPAIGN ||--o{ AD_GROUP : contains
  AD_GROUP ||--o{ AD : targets
  AD ||--o{ IMPRESSION : receives
  CAMPAIGN {
    int id PK
    string objective
  }
  AD_GROUP {
    int id PK
    int campaign_id FK
    string audience
  }
  AD {
    int id PK
    int ad_group_id FK
  }`,'Describe cardinality at both ends of a relationship and add key fields in braces.')
add('agent','Agent flow',model,'agentflow',`agentflow TB
  flow assistant["Support copilot"]
    ticket["Incoming ticket"]@{ shape: input }
    search["Retrieve playbook"]@{ shape: tool }
    draft["Draft answer"]@{ shape: task }
    verify["Evidence present?"]@{ shape: decision }
    ticket --> search --> draft --> verify
  end`,'Keep tools and decisions inside the flow block.')
add('architecture','Architecture',model,'architecture',`architecture-beta
  group cluster(cloud)[Search platform]
  service api(server)[Query API] in cluster
  service index(database)[Index] in cluster
  service files(disk)[Documents] in cluster
  service client(internet)[Web]
  client:R --> L:api
  api:R --> L:index
  files:T --> B:index`,'Choose attachment sides with L, R, T and B. Use a group for the system boundary.')
add('block','Block diagram',model,'block',`block-beta
  columns 3
  ui["Editor"]:3
  parse["Parser"] model["Model"] render["Renderer"]
  store[("Local workspace")]:3
  ui --> model
  model --> store`,'Set the column count and append a span to wide blocks.')
add('c4','C4 context',model,'c4',`C4Context
  title Ticketing system
  Person(customer, "Customer", "Books a seat")
  System(tickets, "Ticketing", "Manages reservations")
  System_Ext(payment, "Payment provider", "Collects funds")
  Rel(customer, tickets, "Reserves")
  Rel(tickets, payment, "Charges", "HTTPS")`,'Name each person, system and relationship. The editable C4 canvas library also has four linked levels.')
add('c4-container','C4 containers',model,'c4',`C4Container
  Person(customer, "Customer")
  System_Boundary(scope, "Tickets") {
    Container(web, "Storefront", "React", "Choose seats")
    Container(api, "API", "Go", "Reserve seats")
    ContainerDb(db, "Bookings", "PostgreSQL", "Holds and sales")
  }
  Rel(customer, web, "Browses")
  Rel(web, api, "Reserves", "HTTPS")
  Rel(api, db, "Stores", "SQL")`,'Describe independently deployable units inside a system boundary.')
add('c4-component','C4 components',model,'c4',`C4Component
  Container(web, "Storefront", "React", "Choose seats")
  Container_Boundary(api, "Booking API") {
    Component(controller, "Controller", "HTTP", "Validates input")
    Component(service, "Booking", "Go", "Claims a seat")
  }
  Rel(web, controller, "Reserves")
  Rel(controller, service, "Calls")`,'Break one container down into responsibilities.')
add('c4-dynamic','C4 dynamic',model,'c4',`C4Dynamic
  Person(customer, "Customer")
  Container(web, "Storefront", "Browser", "Seat map")
  Container(api, "API", "Go", "Reservation")
  Rel(customer, web, "Chooses seat")
  Rel(web, api, "Holds seat")`,'List interactions in the order they happen.')
add('c4-deployment','C4 deployment',model,'c4',`C4Deployment
  Deployment_Node(edge, "Edge", "Linux") {
    Container(web, "Proxy", "Nginx", "Terminates TLS")
  }
  Deployment_Node(cluster, "Cluster", "Kubernetes") {
    Container(api, "Booking API", "Go", "Manages seats")
  }
  Rel(web, api, "Forwards requests", "HTTP")`,'Place each runtime inside its deployment node.')
add('cynefin','Cynefin',ideas,'cynefin',`cynefin
title Service desk
complex
"New user behavior"
complicated
"Slow database query"
clear
"Password reset"
chaotic
"Region offline"
confusion
"Untriaged alert"`,'Classify situations by the kind of response they need.')
add('events','Event modeling',model,'eventmodeling',`eventmodeling
tf 01 ui BookingForm
tf 02 cmd HoldSeat
tf 03 evt SeatHeld
tf 04 cmd ConfirmBooking
tf 05 evt BookingConfirmed`,'Order UI, commands and events by time frame.')
add('gantt','Gantt plan',plan,'gantt',`gantt
  title Search release
  dateFormat YYYY-MM-DD
  excludes weekends
  section Index
  Import records :done, ingest, 2027-01-04, 4d
  Validate recall :active, check, after ingest, 3d
  section Application
  Query UI :ui, 2027-01-06, 5d
  Load test :crit, test, after ui check, 2d
  Launch :milestone, ship, after test, 0d`,'Use after plus a task ID for dependencies. Durations use days, weeks or hours.')
add('git','Git history',model,'gitgraph',`gitGraph
  commit id: "Base"
  branch feature
  checkout feature
  commit id: "Search"
  commit id: "Tests"
  checkout main
  merge feature tag: "v1.0"
  commit id: "Docs"`,'Create branches with branch, switch with checkout and bring work back with merge.')
add('fishbone','Fishbone',ideas,'ishikawa',`ishikawa
  High search latency
    Infrastructure
      Cold nodes
      Network distance
    Query
      Large filters
      Slow reranking
    Data
      Fragmented index
      Uneven partitions`,'Indent potential causes under each contributing factor.')
add('json','JSON structure',data,'json',`json
direction LR
{
  "index": "manuals",
  "replicas": 3,
  "search": {
    "vector": true,
    "fields": ["title", "body"]
  }
}`,'Use a JSON object or array and set the direction above it.')
add('kanban','Kanban board',plan,'kanban',`kanban
  todo[Backlog]
    logs[Collect feedback]
    cache[Cache hot queries]
  doing[In progress]
    parser[Query parser]
    test[Latency tests]
  done[Shipped]
    spec[Search contract]`,'Use two spaces for columns and four for cards.')
add('mindmap','Mind map',ideas,'mindmap',`mindmap
  root((Local AI))
    Hardware
      GPU memory
      Storage
    Inference
      Model weights
      Context window
    Retrieval
      Embeddings
      Vector index`,'Indent branches beneath the idea they expand.')
add('packet','Packet layout',data,'packet',`packet-beta
  0-3: "Version"
  4-7: "Flags"
  8-15: "Type"
  16-31: "Length"
  32-63: "Request ID"
  64-95: "Timestamp"`,'Define contiguous bit ranges followed by quoted field labels.')
add('pie','Pie chart',data,'pie',`pie showData
  title Daily request mix
  "Search" : 48
  "Browse" : 31
  "Upload" : 13
  "Admin" : 8`,'Put a quoted category and its positive value on each line.')
add('quadrant','Quadrant chart',ideas,'quadrantChart',`quadrantChart
  title Product investment
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan
  quadrant-2 Prioritize
  quadrant-3 Opportunistic
  quadrant-4 Reconsider
  Search: [0.24, 0.8]
  Analytics: [0.82, 0.73]
  Tags: [0.3, 0.25]
  Rebrand: [0.78, 0.22]`,'Place points using x and y values between 0 and 1.')
add('radar','Radar chart',data,'radar',`radar-beta
  title Capability review
  axis speed["Speed"], quality["Quality"], cost["Cost"], reach["Reach"]
  curve a["Current"]{4, 3, 4, 2}
  curve b["Target"]{5, 5, 4, 4}
  max 5`,'Use one value per axis in each curve.')
add('railroad','Railroad grammar',model,'railroad',`railroad-ebnf
title "Filter expression"
filter = field, "=", value ;
field = "region" | "tier" ;
value = "east" | "west" | "free" | "pro" ;`,'Each EBNF production ends in a semicolon.')
add('requirements','Requirements',plan,'requirementDiagram',`requirementDiagram
  requirement availability {
    id: 1
    text: Keep read requests available
    risk: high
    verifymethod: test
  }
  element failover {
    type: integration_test
  }
  failover - verifies -> availability`,'Connect a requirement to the test or element that verifies it.')
add('sankey','Sankey flow',data,'sankey',`sankey-beta

Visitors,Search,65
Visitors,Direct,35
Search,Play,53
Search,Exit,12
Direct,Play,21
Direct,Exit,14`,'Each row contains source, target and amount.')
add('swimlane','Swimlanes',plan,'swimlanes',`swimlane LR
  subgraph Product
    request[Request feature]
    verify[Review outcome]
  end
  subgraph Engineering
    design[Design]
    build[Build]
  end
  subgraph Operations
    release[Deploy]
  end
  request --> design --> build --> release --> verify`,'Group the actions by owner, then draw edges between actions.')
add('timeline','Timeline',plan,'timeline',`timeline
  title Platform rollout
  section Pilot
    January : Team trial
            : Collect issues
    February : Improve search
  section Release
    March : Public preview
    June : General availability`,'Start a period with its name, then add events separated by colons.')
add('treemap','Treemap',data,'treemap',`treemap-beta
  "Storage"
    "Video"
      "Originals": 420
      "Renditions": 750
    "Images": 95
    "Metadata": 12`,'Give leaf items a value and indent them under parent categories.')
add('tree','File tree',model,'treeView',`treeView
    extension/
        src/
            activate.ts
            commands.ts
        test/
            commands.test.ts
        package.json`,'Indent files under their folders. A trailing slash identifies a folder.')
add('usecase','Use cases',model,'usecase',`usecase
direction LR
actor Creator("Creator")
actor Viewer("Viewer")
systemBoundary "Video platform"
  Upload("Publish a video")
  Watch("Play a video")
end
Creator --> Upload
Viewer --> Watch`,'Declare actors and use cases before drawing their relationships.')
add('journey','User journey',ideas,'userJourney',`journey
  title Publish an extension
  section Build
    Create project: 4: Developer
    Run tests: 5: Developer
  section Review
    Check manifest: 3: Reviewer
    Approve release: 5: Reviewer
  section Ship
    Install extension: 4: User`,'Add one task per line with a score from 1 to 5 and a participant.')
add('venn','Venn diagram',ideas,'venn',`venn
  title "Retrieval options"
  set Semantic
  set Keyword
  union Semantic,Keyword["Hybrid"]`,'Name sets and label their intersections.')
add('wardley','Wardley map',ideas,'wardley',`wardley
title Video platform
anchor Viewer [0.96, 0.44]
component Playback [0.80, 0.52]
component Transcode [0.50, 0.62]
component Object storage [0.22, 0.91]
Viewer -> Playback
Playback -> Transcode
Transcode -> Object storage`,'Set visibility and evolution coordinates for each component.')
add('xy','XY chart',data,'xyChart',`xychart-beta
  title "Query latency"
  x-axis [Mon, Tue, Wed, Thu, Fri]
  y-axis "p95 in ms" 0 --> 200
  bar [142, 131, 117, 98, 91]
  line [120, 120, 120, 120, 120]`,'Use the same number of values in every data series.')
add('zen','ZenUML',model,'zenuml',`zenuml
  title Load a project
  Editor->Workspace: Open
  Workspace->Index: Locate files
  Index->Workspace: File list
  Workspace->Editor: Project ready`,'Describe messages between objects in execution order.')
add('activity','Activity workflow',plan,'flowchart',`flowchart TD
  start([Start]) --> upload[Upload document]
  upload --> valid{Valid format?}
  valid -->|No| explain[Show error]
  explain --> upload
  valid -->|Yes| extract[Parse body]
  extract --> store[(Search index)]
  store --> stop([Ready])`,'Use a process for each activity and a labeled branch for every outcome.')
add('timing','Timing diagram',plan,'gantt',`gantt
  title API request timing
  dateFormat HH:mm:ss.SSS
  axisFormat %S.%L
  section Gateway
  Route request :a, 09:00:00.000, 09:00:00.040
  section API
  Validate :b, 09:00:00.040, 09:00:00.095
  section Store
  Read data :c, 09:00:00.095, 09:00:00.220
  section API
  Serialize :d, 09:00:00.220, 09:00:00.245`,'This timing view uses Gantt intervals with millisecond timestamps.')
