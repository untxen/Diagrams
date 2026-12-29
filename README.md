# Diagrams

[**Open the editor**](https://untxen.github.io/Diagrams/) · [**Second Brain**](https://untxen.github.io/Diagrams/?view=brain) · [**Browse algorithms**](https://untxen.github.io/Diagrams/algorithms.html) · [Discover the demos](https://untxen.github.io/Diagrams/?view=discover) · [Watch a video upload](https://untxen.github.io/Diagrams/?template=youtube-storage&view=play&flow=1) · [Vector search lab](https://untxen.github.io/Diagrams/?template=vector-db&view=vectors) · [42U rack planner](https://untxen.github.io/Diagrams/?template=inference-rack&view=rack)

Explore a software system, change how it works, and turn the result into a diagram, a specification or a report. Diagrams runs on GitHub Pages with no installation or build step. An optional local MCP server connects the browser to Codex or Claude Code on the same computer.

## Second Brain

Open [Second Brain](https://untxen.github.io/Diagrams/?view=brain) from the toolbar. To try it without saving notes, open [a temporary notebook](https://untxen.github.io/Diagrams/?practice&view=brain), choose **Add 5 example notes** and follow **Edge caching** to **Eviction policies**. The attached LRU cache opens in the algorithm player. Close Second Brain to return to the canvas.

- **Capture** an idea on Home with Ctrl/Cmd+Enter. Its first line supplies the title. **Today** reopens the same page throughout the day. **New note** offers outlines for a project, architecture decision, meeting, reading notes or a daily page.
- **Connect** ideas with `[[Edge caching]]` or `[[Edge caching|cache strategy]]`. Type `[[` to see suggestions. Select **Read** to follow a link, create a missing page or check a task. Renaming a note updates incoming links. **Unwritten links** collects titles you can fill in later.
- **Organize** notes into notebooks and add `#tags`. Start a line with `- [ ]` to add a task. The Tasks view updates the original note. Search with Ctrl/Cmd+K and combine terms such as `in:projects #video is:task`. Other filters include `is:starred`, `is:missing` and `is:unlinked`.
- **Explore** the knowledge graph. Select a note or reference, drag a node, zoom with the wheel, or filter by text or tag. **Link notes** writes a link in the source note. **Create diagram** copies visible titles and connections to an independent, editable canvas. Note text and custom inputs remain in the notebook. The graph shows up to 110 items and 390 links at a time.

### From diagrams and algorithms to notes

1. Open a diagram and choose **Second Brain → Notes from nodes**. Review the titles and destination notebook. Each node becomes a note with its technical details, outgoing connections and a reference to the original node. Select a subset on the canvas first to limit the conversion. The notes are snapshots you can edit independently.
2. To capture a single idea, use the brain icon on a selected node. **Attach** adds a saved diagram, individual node, gallery template or algorithm to an existing note. **For this diagram** and **For selection** find notes already linked to the canvas.
3. In the algorithm player, choose **Save to Second Brain**. The new note includes the explanation and pseudocode for the current step. Its reference restores the playback position, comparison and custom inputs.

### Saving and moving notebooks

Second Brain autosaves created notes in IndexedDB for the current browser profile and site. There is no account or cross-device sync. Notes are separate from Copilot, MCP and diagram workspace backups. Practice mode uses temporary memory. Save quick captures explicitly. **Trash** lets you restore deleted notes. If another tab saves first, select **Merge changes from another tab** in the footer and review the copies.

Choose **Back up** before clearing site data or changing devices. The ZIP includes one Markdown file per active note plus the full JSON backup, including Trash and any saved algorithm inputs. Back up linked diagrams separately. References identify them by document and node ID. Import a Second Brain ZIP or JSON file, or several Markdown or text files. Check the preview before merging. Existing notes are kept, and conflicting titles get a numeric suffix. The collection allows up to 5,000 notes, 120,000 characters per note and 100 references per note, subject to browser storage limits.

## Visual algorithms

Open **Algorithms** in the editor to explore 182 playable algorithms across 19 algorithm topics. Return with the **Diagrams** logo or the close button to keep your current canvas and undo history. The [standalone player](https://untxen.github.io/Diagrams/algorithms.html) works on its own.

Use **View gallery** or press `/` to filter by topic, difficulty, recent visits or favorites. The library includes 621 built-in inputs and 13 learning paths. Each path gives you a question to investigate with the player.

| Try a lesson | What to watch |
| --- | --- |
| [Binary search](https://untxen.github.io/Diagrams/algorithms.html?algorithm=binary-search) · [BST lookup](https://untxen.github.io/Diagrams/algorithms.html?algorithm=bst-search) | Follow the window or branch that survives each comparison. |
| [Red-black insertion](https://untxen.github.io/Diagrams/algorithms.html?algorithm=red-black-insert) | Try **Right-left bend** to see two rotations place 20 between 10 and 30. |
| [Quicksort and merge sort](https://untxen.github.io/Diagrams/algorithms.html?algorithm=quick-sort&compare=merge-sort) | Use **Change input** to run both sorts on the same numbers. Compare key tests and writes to the main array. |
| [Drawing a line](https://untxen.github.io/Diagrams/algorithms.html?algorithm=bresenham-line&compare=wu-line) | Compare a discrete pixel decision with an antialiased edge. |
| [From angles to a moving hand](https://untxen.github.io/Diagrams/algorithms.html?path=arm) · [Choosing an inverse solver](https://untxen.github.io/Diagrams/algorithms.html?path=ik) | Set joint angles, drag a target and inspect the gap left by each solution. Try [CCD and FABRIK](https://untxen.github.io/Diagrams/algorithms.html?algorithm=ccd&compare=fabrik) or the [3D arm](https://untxen.github.io/Diagrams/algorithms.html?algorithm=inverse-kinematics-3d). |
| [Motion](https://untxen.github.io/Diagrams/algorithms.html?path=motion) | Explore acceleration, free flight, circular motion and wheel speeds on a mobile robot. |
| [Grid navigation](https://untxen.github.io/Diagrams/algorithms.html?algorithm=a-star&compare=grid-bfs) | Compare the cells visited by A* and breadth-first search on the same map. |
| [N-queens](https://untxen.github.io/Diagrams/algorithms.html?algorithm=n-queens) · [Knapsack](https://untxen.github.io/Diagrams/algorithms.html?algorithm=knapsack) · [K-means](https://untxen.github.io/Diagrams/algorithms.html?algorithm=k-means) | Inspect a backtrack, a table dependency or a cluster assignment. |

**Space** toggles playback. Use the arrow keys to step, **Home** and **End** to jump, or drag the timeline. Select a pseudocode line to pause each time that step runs. **I** opens the input editor. **F** toggles focus mode. On narrow screens, scroll horizontally in focus mode to inspect an enlarged illustration.

**Compare** offers compatible pairs using the same inputs. Each tick advances one explanation per run until the shorter trace finishes. Compare operation counters and outcomes. Step counts depend on the granularity of each explanation and do not measure CPU time. Examples use bounded inputs and simplified teaching models. For instance, the 3D arm solves position with a yaw joint and two pitch joints. Long word searches summarize intermediate branches and retain the result.

**Share** prepares a link with the run and step, including custom values in the URL fragment. Anyone receiving the link can read them. **Export** downloads a self-contained HTML replay, SVG, PNG or a JSON trace with inputs, pseudocode and frames. Custom inputs run in the browser. The player remembers recent, starred and viewed lessons and playback speed locally. Use `?practice` for temporary state.

## Try the diagram editor

1. Open [video storage](https://untxen.github.io/Diagrams/?template=youtube-storage&view=explore). Choose **Save and queue a video** and **Play this path**. **Follow** zooms to each message. **Notes** pauses on the receiving module. The player can make an animated SVG or a Mermaid sequence from this flow.
2. In **Copilot**, choose **Local · arrows**. Type `Explain Source bucket`, `Impact of Upload API`, or `Play from Upload client to Transcoder`. The last command finds a shortest directed path. A guided path may include other steps to illustrate a particular scenario. Type `help` for more local commands.
3. Try `+ Upload API → Metrics`. Inspect the proposal and apply or discard it. Use `Web → API → PostgreSQL` without a plus sign to draw a new diagram. `Open YouTube` and `Find desktop` search the gallery.
4. Open **Review** to find dependencies, follow a shortest path or inspect design checks. Open **Explore → Design a path** to pick a specific sequence of arrows, including return messages. Save it with the document, then press **P** to play. Deleting a required connection removes the affected paths. Undo brings them back.
5. The diagram title opens **Documents**. Name a version before trying a different layout, compare it with your changes and restore it or open a copy. Star templates or save your own designs under **My templates**. Each new copy has independent edits.

### Canvas controls

| Action | How |
| --- | --- |
| Find commands, nodes, technologies or notes | Ctrl/Cmd+K. Press `?` for the full shortcut list. |
| Select and edit | Shift-click or Shift-drag to select. Double-click or press F2 to edit. Hover for a quick explanation at small scales. Press C to connect or drag a node’s connection handle to a target. Select an arrow and choose **Insert** to add an intermediate module without moving existing modules. |
| Navigate | F fits the diagram. Shift+F fits the selection. M toggles the minimap. Use the wheel or pinch to zoom. |
| Organize | Use **Tools** to align, distribute, group or pin a selection. Ctrl/Cmd+G creates a boundary. Copy and paste selected groups between documents in the same tab. |
| Draw a hexagon | Start with [ports and adapters](https://untxen.github.io/Diagrams/?template=hexagonal), add a hexagon, or choose **Shape → Hexagon** on an existing node or group. Boundaries resize around their children. |
| Set direction | Use **Left to right** or **Top to bottom** next to **Arrange**. Pinned nodes keep their positions. Undo restores the previous layout. |
| Change appearance | **Style** offers Technical, Sketch, Monochrome, Blueprint and Pastel themes, three connector styles and a 20 px snap grid. |

## Explore a design

The library has **241 editable canvas diagrams**, **56 sets of linked levels**, **439 guided paths** and **40 Mermaid starters**. All 2,328 non-boundary modules in the native starters have implementation notes. Open **Templates** or press `/` to search. Filter Cloud by provider and workload. The info button on a card opens its references. The individual examples combine documented concepts with original implementation choices.

Choose **Export results** to download the current category, search results or favorites. Extract the ZIP and open `index.html` to browse offline. Canvas examples include an HTML guide, SVG, editable JSON and Mermaid source. Mermaid starters include the original source. Personal templates may contain your own notes.

- **Levels** move between related views. For example, start at [the YouTube overview](https://untxen.github.io/Diagrams/?template=youtube-overview), then open [L2 services](https://untxen.github.io/Diagrams/?template=youtube), [L3 upload and storage](https://untxen.github.io/Diagrams/?template=youtube-storage) or [L4 data contracts](https://untxen.github.io/Diagrams/?template=youtube-records). Each set of copies keeps its own edits on this browser. Each level is an independent document. Edits to one level do not propagate to another. A direct template link creates a fresh starting point.
- **Explore** shows a list of modules and guided paths. Select a path to highlight the participating nodes and connections. Select a step to inspect its inputs and outputs. A path disappears if you remove a required connection.
- **Implementation notes** explain the selected module without enlarging the node. Click the small info icon or choose **Explore** on a selected node. **Edit notes** opens the same form as double-clicking a node. Add up to 4,000 characters, including line breaks. Older copies can fill missing notes for unmodified modules from **Explore**. Notes are saved in editable JSON and included in data you explicitly share with Copilot or MCP. PNG and ordinary SVG omit notes.
- **Object storage** uses a storage volume marked with three cubes. Database records use a cylinder. In the upload example, the source bucket holds video bytes while the SQL catalog stores ownership, visibility and a reference to the object. Related examples open separately.

### Desktop, retrieval and operations

| Start with | What to explore |
| --- | --- |
| [Visual Studio Code](https://untxen.github.io/Diagrams/?template=vscode&view=explore) | Five views cover the workbench, [extension activation](https://untxen.github.io/Diagrams/?template=vscode-extensions&view=play&flow=1), a language server, remote development and a [custom plug-in system](https://untxen.github.io/Diagrams/?template=plugin-system). |
| [Desktop collection](https://untxen.github.io/Diagrams/?library=Desktop) | Browse 27 desktop examples. Compare [Electron](https://untxen.github.io/Diagrams/?template=electron) and [Tauri](https://untxen.github.io/Diagrams/?template=tauri). Open their IPC and capability levels, or try WebView2, Blazor Hybrid, .NET MAUI, Wails, Qt WebEngine, JavaFX, Flutter, Avalonia WinUI, NW.js, Neutralinojs, CEF, CefSharp, Photino.NET, pywebview or WebKitGTK. |
| [Retrieval-augmented generation](https://untxen.github.io/Diagrams/?template=rag&view=explore) | Follow ingestion, hybrid retrieval, reranking with citations and offline evaluation. [Compare search engines](https://untxen.github.io/Diagrams/?library=Retrieval) including pgvector, Qdrant, Milvus, Weaviate and Pinecone. |
| [Vector search lab](https://untxen.github.io/Diagrams/?template=vector-db&view=vectors) | Move the query, change the metric, filter a segment or search one IVF list. Inspect recall and missed neighbors. Save an SVG or open an editable snapshot. [Exact search](https://untxen.github.io/Diagrams/?template=vector-db), [HNSW](https://untxen.github.io/Diagrams/?template=hnsw) and [IVF](https://untxen.github.io/Diagrams/?template=ivf) use the same six teaching vectors. |
| [Rack R12](https://untxen.github.io/Diagrams/?template=server-rack&view=rack) and [GPU rack R28](https://untxen.github.io/Diagrams/?template=inference-rack&view=rack) | Drag equipment, reserve units, find a contiguous gap, set outgoing traffic and create an editable device map. Save the elevation as SVG or keep editable rack JSON. The planner checks space, with no calculations for power, weight or cooling. |
| [Graph RAG](https://untxen.github.io/Diagrams/?template=graph-rag&view=explore) | Trace graph construction, query traversal, vector matches and the evidence checks that ground an answer. |
| [Multi-rack cluster](https://untxen.github.io/Diagrams/?template=rack-cluster&view=explore) | Inspect a leaf and spine fabric, out-of-band provisioning and an example of a [rack failure and recovery](https://untxen.github.io/Diagrams/?template=rack-recovery&view=play&flow=1). |
| [Engineering workflows](https://untxen.github.io/Diagrams/?library=Workflows) | Try a [transactional outbox](https://untxen.github.io/Diagrams/?template=transactional-outbox), [canary rollout](https://untxen.github.io/Diagrams/?template=canary-rollout), [streaming failover](https://untxen.github.io/Diagrams/?template=encoder-failover), [tool approval](https://untxen.github.io/Diagrams/?template=tool-approval) or [model gateway](https://untxen.github.io/Diagrams/?template=model-gateway). |

### Examples to try

| Question | Editable views |
| --- | --- |
| What happens after a user picks an audience? | [Overview](https://untxen.github.io/Diagrams/?template=advertising) · [Campaign and creative](https://untxen.github.io/Diagrams/?template=ad-campaign) · [Matching and auction](https://untxen.github.io/Diagrams/?template=ad-serving) · [Reporting](https://untxen.github.io/Diagrams/?template=ad-reporting) |
| How does a chat assistant serve many people? | [ChatGPT and Claude example](https://untxen.github.io/Diagrams/?template=chatgpt) · [Serving fleet](https://untxen.github.io/Diagrams/?template=llm-serving) · [Prefill and decoding](https://untxen.github.io/Diagrams/?template=llm-step) |
| What do I need to run an LLM locally? | [Hardware and software](https://untxen.github.io/Diagrams/?template=local-ai) · [Worked memory estimate](https://untxen.github.io/Diagrams/?template=local-memory) |
| What happens when new mail arrives? | [Gmail mailbox](https://untxen.github.io/Diagrams/?template=gmail) · [Client recovery](https://untxen.github.io/Diagrams/?template=gmail-sync) |
| How does a map show a changing ETA? | [Google Maps](https://untxen.github.io/Diagrams/?template=google-maps) · [Prediction model](https://untxen.github.io/Diagrams/?template=maps-eta) |
| How does a message reach several devices? | [WhatsApp](https://untxen.github.io/Diagrams/?template=whatsapp) · [Slack](https://untxen.github.io/Diagrams/?template=slack) |
| How do sync and dispatch work? | [Dropbox](https://untxen.github.io/Diagrams/?template=dropbox) · [Uber](https://untxen.github.io/Diagrams/?template=uber) |
| Which modules produce a frame? | [3D scene editor](https://untxen.github.io/Diagrams/?template=editor-3d) · [Game loop](https://untxen.github.io/Diagrams/?template=game) · [Multiplayer network](https://untxen.github.io/Diagrams/?template=multiplayer) |
| What is inside a creative app? | [Video editor](https://untxen.github.io/Diagrams/?template=video-editor) · [Shared whiteboard](https://untxen.github.io/Diagrams/?template=whiteboard) · [Code editor](https://untxen.github.io/Diagrams/?template=code-editor) |
| Which components work together in a kernel? | [Plug-in host](https://untxen.github.io/Diagrams/?template=microkernel) · [Monolithic OS](https://untxen.github.io/Diagrams/?template=kernel) · [Microkernel OS](https://untxen.github.io/Diagrams/?template=microkernel-os) |
| How do application styles differ? | [Hexagonal](https://untxen.github.io/Diagrams/?template=hexagonal) · [Layered](https://untxen.github.io/Diagrams/?template=layered) · [Modular monolith](https://untxen.github.io/Diagrams/?template=modular-monolith) · [Microservices](https://untxen.github.io/Diagrams/?template=microservices) · [Events](https://untxen.github.io/Diagrams/?template=event-driven) · [CQRS](https://untxen.github.io/Diagrams/?template=cqrs) · [Pipes and filters](https://untxen.github.io/Diagrams/?template=pipes-filters) |

### Cloud services

The Cloud collection includes 66 views. Select a provider and a workload to compare similar services. Each card includes links to the relevant technical documentation. Service internals are simplified to explain one operation at a time.

| Collection | Open a worked example |
| --- | --- |
| Storage | [Amazon S3](https://untxen.github.io/Diagrams/?template=s3) · [Azure Blob Storage](https://untxen.github.io/Diagrams/?template=azure-blob) · [Google Cloud Storage](https://untxen.github.io/Diagrams/?template=gcs) |
| Search | [Elasticsearch](https://untxen.github.io/Diagrams/?template=elasticsearch) · [Query and fetch](https://untxen.github.io/Diagrams/?template=elastic-search) · [Index refresh](https://untxen.github.io/Diagrams/?template=elastic-write) · [Azure AI Search](https://untxen.github.io/Diagrams/?template=azure-search) |
| Messaging | [SQS](https://untxen.github.io/Diagrams/?template=sqs) · [SNS](https://untxen.github.io/Diagrams/?template=sns) · [Service Bus](https://untxen.github.io/Diagrams/?template=service-bus) · [Event Hubs](https://untxen.github.io/Diagrams/?template=event-hubs) · [Pub/Sub](https://untxen.github.io/Diagrams/?template=pubsub) · [Kafka](https://untxen.github.io/Diagrams/?template=kafka) |
| Databases | [DynamoDB](https://untxen.github.io/Diagrams/?template=dynamodb) · [Aurora](https://untxen.github.io/Diagrams/?template=aurora) · [Cosmos DB](https://untxen.github.io/Diagrams/?template=cosmos-db) · [Spanner](https://untxen.github.io/Diagrams/?template=spanner) · [Bigtable](https://untxen.github.io/Diagrams/?template=bigtable) · [MongoDB](https://untxen.github.io/Diagrams/?template=mongodb) · [Redis](https://untxen.github.io/Diagrams/?template=redis) |
| Compute | [Lambda](https://untxen.github.io/Diagrams/?template=lambda) · [Cloud Run](https://untxen.github.io/Diagrams/?template=cloud-run) · [Functions](https://untxen.github.io/Diagrams/?template=azure-functions) · [AKS](https://untxen.github.io/Diagrams/?template=aks-pods) · [Kubernetes](https://untxen.github.io/Diagrams/?template=kubernetes) |
| Analytics | [Databricks](https://untxen.github.io/Diagrams/?template=databricks) · [Spark stages](https://untxen.github.io/Diagrams/?template=databricks-spark) · [Delta commits](https://untxen.github.io/Diagrams/?template=databricks-delta) · [BigQuery](https://untxen.github.io/Diagrams/?template=bigquery) · [Snowflake](https://untxen.github.io/Diagrams/?template=snowflake) · [ClickHouse](https://untxen.github.io/Diagrams/?template=clickhouse) |
| Orchestration | [Azure Data Factory](https://untxen.github.io/Diagrams/?template=data-factory) · [Copy activity](https://untxen.github.io/Diagrams/?template=adf-copy) · [Incremental load](https://untxen.github.io/Diagrams/?template=adf-watermark) · [Step Functions](https://untxen.github.io/Diagrams/?template=step-functions) |
| Delivery | [Front Door](https://untxen.github.io/Diagrams/?template=front-door) · [CloudFront](https://untxen.github.io/Diagrams/?template=cloudfront) |

### File formats

These diagrams explain file structures using small examples. They do not upload or convert your files.

| Family | Editable diagrams |
| --- | --- |
| Office | [Word package](https://untxen.github.io/Diagrams/?template=docx) · [Paragraph and image](https://untxen.github.io/Diagrams/?template=docx-detail) · [Excel package](https://untxen.github.io/Diagrams/?template=xlsx) · [Cells and formulas](https://untxen.github.io/Diagrams/?template=xlsx-detail) · [PowerPoint package](https://untxen.github.io/Diagrams/?template=pptx) · [Slide inheritance](https://untxen.github.io/Diagrams/?template=pptx-detail) |
| Documents and containers | [PDF](https://untxen.github.io/Diagrams/?template=pdf) · [ZIP](https://untxen.github.io/Diagrams/?template=zip) · [EPUB](https://untxen.github.io/Diagrams/?template=epub) |
| Graphics and media | [PNG](https://untxen.github.io/Diagrams/?template=png) · [SVG](https://untxen.github.io/Diagrams/?template=svg) · [glTF and GLB](https://untxen.github.io/Diagrams/?template=glb) · [Fragmented MP4](https://untxen.github.io/Diagrams/?template=mp4) · [PCM WAV](https://untxen.github.io/Diagrams/?template=wav) |
| Data | [CSV](https://untxen.github.io/Diagrams/?template=csv) · [JSON](https://untxen.github.io/Diagrams/?template=json) · [Parquet](https://untxen.github.io/Diagrams/?template=parquet) · [SQLite](https://untxen.github.io/Diagrams/?template=sqlite) |

## Architecture library

These diagrams are original teaching examples. They combine public patterns with illustrative application choices. Company names identify the published material that inspired each design. Treat them as editable teaching models. A company’s private production topology may differ.

| Collection | Editable templates | Reference material |
| --- | --- | --- |
| Video | [YouTube](https://untxen.github.io/Diagrams/?template=youtube), [Netflix](https://untxen.github.io/Diagrams/?template=netflix) | [YouTube video processing](https://blog.youtube/inside-youtube/new-era-video-infrastructure/), [Google edge network](https://peering.google.com/#/infrastructure), [Vitess history](https://vitess.io/docs/24.0/overview/history/), [Netflix Open Connect](https://openconnect.netflix.com/en/) |
| Social | [Twitter / X feed](https://untxen.github.io/Diagrams/?template=twitter), [Facebook graph](https://untxen.github.io/Diagrams/?template=facebook) | [Twitter recommendation code](https://github.com/twitter/the-algorithm), [Meta TAO](https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/) |
| Microsoft | [Windows MVVM](https://untxen.github.io/Diagrams/?template=winui), [ASP.NET Core](https://untxen.github.io/Diagrams/?template=aspnet), [Web-Queue-Worker](https://untxen.github.io/Diagrams/?template=azure-worker), [AKS](https://untxen.github.io/Diagrams/?template=aks) | [MVVM Toolkit](https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/), [.NET architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures), [Azure queue workers](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/web-queue-worker), [AKS baseline](https://learn.microsoft.com/en-us/azure/architecture/reference-architectures/containers/aks/baseline-aks) |
| C4 | [Context](https://untxen.github.io/Diagrams/?template=c4-context), [Containers](https://untxen.github.io/Diagrams/?template=c4-container), [Components](https://untxen.github.io/Diagrams/?template=c4-component), [Code](https://untxen.github.io/Diagrams/?template=c4-code) | [C4 model](https://c4model.com/) |
| AI | [Transformer](https://untxen.github.io/Diagrams/?template=transformer), [Llama](https://untxen.github.io/Diagrams/?template=llama), [Mixtral](https://untxen.github.io/Diagrams/?template=mixtral), [RAG](https://untxen.github.io/Diagrams/?template=rag) | [Attention Is All You Need](https://arxiv.org/html/1706.03762v7), [Llama model](https://github.com/meta-llama/llama/blob/main/llama/model.py), [Mixtral of Experts](https://arxiv.org/abs/2401.04088), [Retrieval-augmented generation](https://arxiv.org/abs/2005.11401) |
| Engineering | [Agent harness](https://untxen.github.io/Diagrams/?template=harness), [Spec-driven development](https://untxen.github.io/Diagrams/?template=spec-kit) | [OpenAI](https://openai.com/index/harness-engineering/), [Anthropic](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents), [Spec Kit](https://github.com/github/spec-kit#spec-driven-development) |
| Industrial and quick starts | [Connected factory](https://untxen.github.io/Diagrams/?template=factory), [Plant telemetry](https://untxen.github.io/Diagrams/?template=plant), [Flowchart](https://untxen.github.io/Diagrams/?template=flow), [Web app](https://untxen.github.io/Diagrams/?template=web) | Original Diagrams examples |

The four Atlas views describe one fictional ordering system. Switch between L1–L4 to reopen your copy at each level.

### Programming design patterns

Select [Design patterns](https://untxen.github.io/Diagrams/?library=Design%20patterns) to browse all 23 classic examples. Search for a pattern name or family.

| Family | Examples |
| --- | --- |
| Creational | [Factory Method](https://untxen.github.io/Diagrams/?template=factory-method), [Abstract Factory](https://untxen.github.io/Diagrams/?template=abstract-factory), [Builder](https://untxen.github.io/Diagrams/?template=builder), [Prototype](https://untxen.github.io/Diagrams/?template=prototype), [Singleton](https://untxen.github.io/Diagrams/?template=singleton) |
| Structural | [Adapter](https://untxen.github.io/Diagrams/?template=adapter), [Decorator](https://untxen.github.io/Diagrams/?template=decorator), [Facade](https://untxen.github.io/Diagrams/?template=facade), [Proxy](https://untxen.github.io/Diagrams/?template=proxy), [Bridge](https://untxen.github.io/Diagrams/?template=bridge), [Composite](https://untxen.github.io/Diagrams/?template=composite), [Flyweight](https://untxen.github.io/Diagrams/?template=flyweight) |
| Behavioral | [Observer](https://untxen.github.io/Diagrams/?template=observer), [Strategy](https://untxen.github.io/Diagrams/?template=strategy), [Command](https://untxen.github.io/Diagrams/?template=command), [State](https://untxen.github.io/Diagrams/?template=state), [Chain of Responsibility](https://untxen.github.io/Diagrams/?template=chain-of-responsibility), [Interpreter](https://untxen.github.io/Diagrams/?template=interpreter), [Iterator](https://untxen.github.io/Diagrams/?template=iterator), [Mediator](https://untxen.github.io/Diagrams/?template=mediator), [Memento](https://untxen.github.io/Diagrams/?template=memento), [Template Method](https://untxen.github.io/Diagrams/?template=template-method), [Visitor](https://untxen.github.io/Diagrams/?template=visitor) |

Template links open the starting design. Your edits stay in local browser storage until you export them. Keep JSON backups, especially before clearing site data or changing browsers.

## From code to a diagram and back

Use **Import** (Ctrl/Cmd+I), drop files on the canvas or try a built-in example. The preview shows what was recognized and any simplifications. Imports create new editable copies. The parsers work on selected text and files, without running code, fetching references or evaluating shell variables.

| Input | What becomes editable |
| --- | --- |
| [OpenAPI 3 JSON](https://spec.openapis.org/oas/v3.1.1.html) | HTTP operations, tags, schemas and local references |
| JS, TS, JSX and TSX | Static module relationships from files or a source folder. The folder picker excludes dependency, build and hidden directories. |
| npm or VS Code `package.json` | Dependencies, entry points, activation events, extension dependencies and contributed commands |
| [Docker Compose](https://docs.docker.com/reference/compose-file/workload-spec/) | Services, networks, volumes and dependencies, including startup, health and completion conditions |
| [Kubernetes](https://kubernetes.io/docs/concepts/services-networking/service/) | Ingress, service selectors, workloads and claims. Use YAML documents or a JSON List. |
| SQL schema | PostgreSQL-style CREATE TABLE, ALTER TABLE and foreign key relationships |
| [Structurizr DSL](https://docs.structurizr.com/dsl/language) | Static models with flat identifiers, one declaration per line. Nested scopes are simplified for the canvas. No includes or scripts. |
| [draw.io](https://www.drawio.com/docs/manual/export/) | First page of compressed or plain XML. Complex styling and nested groups may be simplified. |
| Mermaid, Markdown, CSV or TSV | A common flowchart subset, a diagram specification or an edge list. Tables take priority over a Mermaid preview. |
| Diagrams JSON, editable SVG | A single document or set of levels. For SVG, enable **Embed editable diagram** at export. |

Deployment imports support static YAML with block mappings, sequences and single-line inline collections, or JSON. Anchors, tags and merges are unsupported. Multiline scalar values and external includes are skipped. Render templates before importing. A manifest is a design input. Actual runtime traffic may differ.

**Documents → Edit as a Markdown specification** opens the node and connection tables. Keep IDs stable, edit labels or add rows and choose **Review changes**. Matching IDs retain positions, pins and shape overrides. Omitting the Notes column preserves existing notes. A blank cell in an explicit Notes column clears that note. Inspect the proposal before applying it.

## Mermaid studio

Choose [a starter](https://untxen.github.io/Diagrams/?library=Mermaid), paste source or open a Mermaid file. Try a [Gantt plan](https://untxen.github.io/Diagrams/?chart=gantt), [timing example](https://untxen.github.io/Diagrams/?chart=timing), [sequence](https://untxen.github.io/Diagrams/?chart=sequence), [activity workflow](https://untxen.github.io/Diagrams/?chart=activity), [event model](https://untxen.github.io/Diagrams/?chart=events), [ER model](https://untxen.github.io/Diagrams/?chart=er) or [C4 deployment](https://untxen.github.io/Diagrams/?chart=c4-deployment).

There are 40 starters across 34 Mermaid diagram families. Activities use flowchart syntax and the timing example uses Gantt syntax. Each starter has a source editor and a form for adding items. Change the theme, focus the graphic, use text view where supported, and save a draft with Ctrl/Cmd+S. Supported flowcharts can also become draggable canvas nodes. Other families stay in the source and form editor.

The [Mermaid renderer](https://mermaid.js.org/config/usage.html) loads on demand from jsDelivr, pinned to 13.0.0, inside a sandboxed frame. Live rendering requires access to the CDN. The chart source is processed in the browser. Configuration directives, active elements and remote resources are restricted. The canvas, source parsers and CLI operate independently of that renderer.

## Export and backup

**Export** (Ctrl/Cmd+E) previews the diagram, selected items or, for PNG, just the visible canvas. Image options include transparency, clipboard copy and PNG scales from 1× to 4× within a 32-megapixel limit. Use an animated SVG from **Play** for moving messages.

| Output | Use it for |
| --- | --- |
| PDF, PowerPoint, Word, standalone HTML | Share one view or a whole set of levels. The preview identifies current, saved and untouched reference levels. Choose whether to include guided paths, module and connection tables, and implementation notes. |
| Markdown, Mermaid, Graphviz DOT, PlantUML, Structurizr DSL | Review source in version control. The DSL export uses components for code-level elements and reports simplifications. Use the flow player to generate a Mermaid sequence. |
| draw.io XML, CSV, TSV | Continue editing in other tools or analyze relationships in a spreadsheet. |
| JSON, all-level JSON, embedded SVG | Keep editable graph data and notes. Ctrl/Cmd+S downloads a copy of the active canvas as JSON. |

Office exports have editable titles and tables. Native diagrams are embedded as SVG with PNG fallback. Mermaid studio exports high-resolution images inside PDF, Word and PowerPoint, plus SVG, PNG, Mermaid, Markdown and supported text previews. To keep editable chart source, save a draft or download the Mermaid file.

**Documents → Back up** downloads a ZIP with documents, named versions, saved templates, favorites, Mermaid drafts and rack plans, including implementation notes. **Restore ZIP** reads the original archive, creates fresh document copies and preserves linked levels. Existing rack plans take priority. Restore individual plans from the Racks folder in the planner. Pairing keys and provider settings are excluded.

## Command line

Use Node.js 22.15 or later. No dependency installation is needed. The CLI works locally without an open browser or AI provider.

```sh
node cli.mjs templates desktop
node cli.mjs convert --template youtube-storage -o upload.md
node cli.mjs convert --template c4-container -o workspace.dsl
node cli.mjs convert --from openapi api.json -o service.json
node cli.mjs convert --from compose compose.yaml -o services.svg
node cli.mjs convert --from kubernetes cluster.yaml -o cluster.md
node cli.mjs convert --from manifest package.json -o extension.drawio
node cli.mjs convert src/app.ts src/store.ts -o modules.md
node cli.mjs convert design.drawio -o design.md
node cli.mjs convert --template web --to animated-svg --route api db -o data.svg
node cli.mjs analyze --template web --route user db --impact api --strict
```

Run `node cli.mjs --help` to list supported formats. Supply node IDs for routes and impact. Use `--notes` to include implementation notes in compatible text and report exports. Strict analysis returns exit code 2 for findings. Invalid input returns 1. Use the browser for Office exports, PNG or PDF labels that require browser font shaping.

## Connect Codex or Claude Code

Editing, template search, local arrow commands and exports work independently of AI. Plain-language generation needs a signed-in CLI and a running MCP session. The web page cannot start a local executable on its own.

Use Node.js 22.15 or later. In a reviewed local copy, replace the example path with the absolute path to this project's `mcp.mjs`. Register the clients you use. No npm dependencies are required.

```sh
codex mcp add diagrams -- node "/path/to/Diagrams/mcp.mjs" --port=4178 --copilot
claude mcp add --transport stdio --scope user diagrams -- node "/path/to/Diagrams/mcp.mjs" --port=4179 --copilot
```

The **MCP** panel also generates an npx command for GitHub users with npm and Git. That command runs repository code from the main branch. For a fixed version, use a reviewed checkout or replace the branch with a specific commit. Omit `--copilot` to allow agent-driven tools only.

1. In a new agent session, ask “Run diagram_pair and give me the port and PIN.” In the editor, click **MCP**, choose that port and enter the one-time PIN within ten minutes. The browser may request local network access.
2. **Browser to agent** — Select Codex or Claude Code and enter “Add a queue between the upload API and the transcoder.” Review the data-sharing prompt, then apply or discard the returned preview. A request sends the current model, template metadata, selection and prompt to your provider and may consume quota. Continuous sharing can remain off.
3. **Agent to browser** — Turn on **Share this diagram with MCP**. Ask “Read my diagram, propose a cache for the playback API and keep the existing nodes in place.” Inspect the preview in the browser. The agent can check the result with `diagram_status`.
4. **Disconnect** revokes the browser session. Changing documents or reloading disables sharing. A successful new pairing replaces the previous session on that port. If both clients are running, give each its own port and browser tab.

For browser-only access to the CLIs, `node mcp.mjs --web --copilot` prints a PIN in the terminal. Stop that process when finished. If a port is busy, close the previous session or use the other supported port. Sign-in detection does not guarantee quota or CLI feature compatibility.

## MCP tools

| Tool | Purpose |
| --- | --- |
| `diagram_templates` | Search templates with an optional query. Returns IDs and links. |
| `diagram_template` | Get a fresh editable document and references by template ID. |
| `diagram_create` | Convert arrow-separated paths into a portable document. |
| `diagram_import` | Parse inline source, manifests, specifications or draw.io XML into a new diagram. |
| `diagram_analyze` | Review graph quality, directed paths and dependency impact. |
| `diagram_emit` | Generate text formats, draw.io XML or a sequence for a chosen route. |
| `diagram_chart` | List Mermaid starters, inspect a form or edit supplied chart source offline. |
| `diagram_pair` | Start the loopback bridge and issue a one-time PIN. |
| `diagram_read` | Read a shared document, its current selection and original template metadata. |
| `diagram_propose` | Queue a change for a specific document ID and revision. |
| `diagram_status` | Check whether a change is pending, accepted, rejected or stale. |

The first seven tools work without an open browser. The chart tool operates on the supplied source and has no access to local drafts. The [document schema](docs/src/document.schema.json) separates graph data from positions. The [proposal schema](docs/src/ai-output.schema.json) and [example patch](test/sample.mjs) show how to propose edits. Valid changes preserve existing IDs and use explicit removals. A selection narrows what can change. Stale, malformed and out-of-scope proposals are rejected.

## Data handling and limits

- Documents are stored in localStorage. The optional **Reconnect** setting keeps a session key in sessionStorage for that tab. A session expires after 30 minutes without contact. An open tab sends periodic sync requests. Disconnect when finished.
- The bridge listens on 127.0.0.1 and permits the configured origin. GitHub Pages projects under the same account share an origin. Only pair if you trust that origin and avoid putting secrets in diagrams. Forks must adjust the site URL and allowed origin in the server and documentation.
- CLI requests run in a temporary directory with fixed arguments, restricted tools and structured output. Each provider can process requests remotely. The agent may retain material it has already read. The editor never asks for account passwords or API keys.
- Documents support up to 200 nodes and 400 connections. Dense graphs may need manual routing adjustments after major edits. Reopening a template makes another copy. Browser storage limits apply.

## Local development

```sh
node --test test/*.test.mjs
node dev.mjs
```

Open [the local editor](http://127.0.0.1:8080/), [diagram checks](http://127.0.0.1:8080/verify.html), [algorithm checks](http://127.0.0.1:8080/verify-algorithms.html) or [Second Brain checks](http://127.0.0.1:8080/verify-brain.html). Use `?practice` to try the editor with temporary in-memory storage. To test pairing against that origin, run `node mcp.mjs --dev --web --copilot` in a separate terminal. GitHub Pages serves `main` from `/docs` directly. When releasing a new version, update the version query in the HTML and browser module imports together so cached assets stay compatible.
