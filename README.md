# Diagrams

[**Open the editor**](https://untxen.github.io/Diagrams/) · [Video streaming](https://untxen.github.io/Diagrams/?template=youtube) · [C4 walkthrough](https://untxen.github.io/Diagrams/?template=c4-context) · [Transformer](https://untxen.github.io/Diagrams/?template=transformer)

Diagrams is an editable canvas for software, AI and industrial architectures. It runs on GitHub Pages with no installation or build step. The optional local MCP server connects the browser to Codex or Claude Code on the same computer.

## Try it

1. Open **Templates** or press `/`. Search by name, technology or category. The info button shows design notes and source links. Each template opens as a new document.
2. Open **YouTube** and enter `+ Playback API → Redis` in **Local · arrows**. Review the branch and choose **Apply changes**. Existing positions stay fixed.
3. Try `Web → API → PostgreSQL; Mobile → API` to make a new diagram. Type `Open YouTube` or `Open C4 context` to load a template directly from Copilot.
4. Drag nodes to move them, Shift-click to select several, double-click or press F2 to edit, and press C to connect two nodes. Choose a boundary in the node editor to change its group. Press F to fit the canvas. Use Ctrl/Cmd+Z and Ctrl/Cmd+Y to undo and redo.
5. The diagram title opens your local documents. Export JSON to preserve an editable copy, SVG for documents or PNG at twice the canvas resolution. Opening an exported JSON file makes a separate copy.

Use the two buttons next to **Arrange** to switch between **Left to right** and **Top to bottom** in one click. The editor fits the result to the canvas. Pinned nodes keep their positions. Undo restores the previous layout. The same shapes appear in the editor, SVG and PNG exports.

## Explore a design

The library has 163 editable diagrams, 44 sets of linked levels and 190 guided paths. Open **Templates** to search. Select **Cloud** to filter by provider and workload. The info button on a card opens its references. The individual examples combine documented concepts with original implementation choices.

- **Levels** move between related views. For example, start at [the YouTube overview](https://untxen.github.io/Diagrams/?template=youtube-overview), then open [L2 services](https://untxen.github.io/Diagrams/?template=youtube), [L3 upload and storage](https://untxen.github.io/Diagrams/?template=youtube-storage) or [L4 data contracts](https://untxen.github.io/Diagrams/?template=youtube-records). Each set of copies keeps its own edits on this browser. Each level is an independent document. Edits to one level do not propagate to another. A direct template link creates a fresh starting point.
- **Explore** shows a list of modules and guided paths. Select a path to highlight the participating nodes and connections. Select a step to inspect its inputs and outputs. A path disappears if you remove a required connection.
- **Implementation notes** explain the selected module without enlarging the node. Click the small info icon or choose **Explore** on a selected node. **Edit notes** opens the same form as double-clicking a node. Add up to 4,000 characters, including line breaks. Notes are saved in editable JSON and included in data you explicitly share with Copilot or MCP. SVG and PNG exports omit notes.
- **Object storage** uses a storage volume marked with three cubes. Database records use a cylinder. In the upload example, the source bucket holds video bytes while the SQL catalog stores ownership, visibility and a reference to the object. Related examples open separately.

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

These diagrams are original teaching examples. They combine public patterns with illustrative application choices. Company names identify the published material that inspired each design. They are not official diagrams or claims about a company's complete current infrastructure.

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

Select **Design patterns** to browse the 12 editable examples. Search for a pattern name or family.

| Family | Examples |
| --- | --- |
| Creational | [Factory Method](https://untxen.github.io/Diagrams/?template=factory-method), [Abstract Factory](https://untxen.github.io/Diagrams/?template=abstract-factory), [Builder](https://untxen.github.io/Diagrams/?template=builder) |
| Structural | [Adapter](https://untxen.github.io/Diagrams/?template=adapter), [Decorator](https://untxen.github.io/Diagrams/?template=decorator), [Facade](https://untxen.github.io/Diagrams/?template=facade), [Proxy](https://untxen.github.io/Diagrams/?template=proxy) |
| Behavioral | [Observer](https://untxen.github.io/Diagrams/?template=observer), [Strategy](https://untxen.github.io/Diagrams/?template=strategy), [Command](https://untxen.github.io/Diagrams/?template=command), [State](https://untxen.github.io/Diagrams/?template=state), [Chain of Responsibility](https://untxen.github.io/Diagrams/?template=chain-of-responsibility) |

Template links open the starting design. Your edits stay in local browser storage until you export them. Keep JSON backups, especially before clearing site data or changing browsers.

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
| `diagram_pair` | Start the loopback bridge and issue a one-time PIN. |
| `diagram_read` | Read a shared document, its current selection and original template metadata. |
| `diagram_propose` | Queue a change for a specific document ID and revision. |
| `diagram_status` | Check whether a change is pending, accepted, rejected or stale. |

The first three tools work without an open browser. The [document schema](docs/src/document.schema.json) separates graph data from positions. The [proposal schema](docs/src/ai-output.schema.json) and [example patch](test/sample.mjs) show how to propose edits. Valid changes preserve existing IDs and use explicit removals. A selection narrows what can change. Stale, malformed and out-of-scope proposals are rejected.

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

Open [the local editor](http://127.0.0.1:8080/). To test pairing against that origin, run `node mcp.mjs --dev --web --copilot` in a separate terminal. GitHub Pages serves `main` from `/docs` directly. When releasing a new version, update the version query in the HTML and browser module imports together so cached assets stay compatible.
