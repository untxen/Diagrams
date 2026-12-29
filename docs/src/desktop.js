// Each view has its own editable graph. The named walks refer to the same IDs
// as the canvas so removing an arrow also removes walks which depend on it.
const vscode='https://code.visualstudio.com/'
const host=['VS Code · Extension host',vscode+'api/advanced-topics/extension-host']
const manifest=['VS Code · Extension manifest',vscode+'api/references/extension-manifest']
const activation=['VS Code · Activation events',vscode+'api/references/activation-events']
const processes=['Electron · Process model','https://www.electronjs.org/docs/latest/tutorial/process-model']
const core=['Tauri · Process model','https://v2.tauri.app/concept/process-model/']
const commands=['Tauri · Calling Rust','https://v2.tauri.app/develop/calling-rust/']
const capabilities=['Tauri · Capabilities','https://v2.tauri.app/security/capabilities/']

export function addDesktop(register){
  const series=[]
  function view(id,author,title,description,refs,boundaries,nodes,wires,paths){
    register(id,'Desktop',author,title,description,refs,({add,lines})=>{
      for(const [key,name,notes] of boundaries)add(key,'boundary',name,0,0,'','','',notes)
      for(const row of nodes)add(...row)
      lines(...wires)
    },'architecture',{paths})
  }

  view('vscode','VS Code','Visual Studio Code architecture',
    'Follow a formatting command through the desktop workbench, extension host and text buffer. Open the next views to see how plugins activate, how language servers run and how to design a plugin system.',
    [host,manifest,processes],[
      ['ui','Workbench window','This desktop view groups the visible workbench and the services it calls. The extension API separates the editor model from extension code.'],
      ['runtime','Local host','A local Node.js extension host can run several extensions together. A different installation may also have web or remote hosts.']
    ],[
      ['main','system','Main process',0,0,'','Electron','Opens desktop windows','The main process manages application lifetime and native windows. Each editor window renders its own workbench.'],
      ['window','client','Workbench',1,0,'ui','Renderer','Views and editors','The workbench combines the activity bar, side bars, editor groups and panels. A contribution can add a command without supplying a new window.'],
      ['catalog','component','Command list',2,0,'ui','Contributions','IDs and display names','The list includes built-in commands and entries contributed by enabled extensions. Labels can be available before a command handler loads.'],
      ['scan','component','Extension scan',3,0,'ui','Manifest metadata','Read declarations','Use installed package metadata to discover commands, views and activation conditions. Loading the extension entry point is a separate step.'],
      ['manifest','external','package.json',4,0,'','Extension package','Contributes Format','In this example an extension contributes the command demo.format and gives it a human-readable title. A built-in formatting provider can follow another route.'],
      ['user','person','Developer',0,1,'','','Choose Format','The developer chooses a contributed formatting command while a document is open. The active buffer may include unsaved edits.'],
      ['palette','client','Command Palette',1,1,'ui','Quick input','Search by title','The user sees a readable title. The workbench routes the selection using the command ID so translated titles can still invoke the same handler.'],
      ['dispatch','component','Command service',2,1,'ui','Command ID','Route demo.format','Look up the command and activate its owner if needed. Subsequent invocations can use the registered handler.'],
      ['bridge','gateway','Extension API',3,1,'ui','VS Code API','Forward invocation','The extension sees API objects for documents, commands and edits. The workbench coordinates those objects with code executing in the extension host.'],
      ['host','service','Extension host',4,1,'runtime','Node.js','Runs extension code','Separating extensions from the renderer lets the editor handle interaction while an extension works. Slow synchronous code can still delay other extensions in this host.'],
      ['format','component','Format handler',4,2,'runtime','Example extension','Compute text edits','Read the current text document and prepare replacements. Heavy analysis can run in a separate language server, as illustrated in the language server view.'],
      ['apply','component','Apply changes',3,2,'ui','WorkspaceEdit','Check document state','The example extension requests workspace.applyEdit and checks the result. Recompute the changes if the document has advanced since formatting began.'],
      ['buffer','store','Text buffer',2,2,'ui','Document model','Hold unsaved text','The editor keeps open document text in memory. An edit changes the model and can be undone before the next save.'],
      ['editor','client','Text editor',1,2,'ui','Visible document','Show formatted code','The editor displays the changed ranges and the dirty indicator. Save is a separate action unless an auto-save setting triggers it.'],
      ['file','external','Workspace file',0,2,'','File system','Persist on save','This example uses a local file. A remote workspace can put the file system and the formatter on a different computer.']
    ],[
      ['main','window','Creates'],['window','palette','Hosts'],['manifest','scan','Declares'],['scan','catalog','Indexes'],
      ['catalog','palette','Titles'],['user','palette','Selects'],['palette','dispatch','Command ID','command'],
      ['dispatch','bridge','Invokes','command'],['bridge','host','Dispatches'],['host','format','Runs'],['format','apply','Text edits'],
      ['apply','buffer','Updates'],['buffer','editor','Refreshes','event'],['editor','file','Saves']
    ],[
      ['Format and save a file','user palette dispatch bridge host format apply buffer editor file'],
      ['Discover a contributed command','manifest scan catalog palette dispatch'],
      ['Open the command palette','main window palette']
    ])

  view('vscode-extensions','VS Code','Extension activation and cleanup',
    'See how VS Code plugins advertise commands before their code runs. Trace the first invocation from package.json to activate(), then release the registered resources.',
    [manifest,activation,host,['VS Code · Extension anatomy',vscode+'api/get-started/extension-anatomy']],[
      ['catalog','Declarative contributions','Starting from an installed example extension, follow the metadata that makes a command discoverable before its module is loaded.'],
      ['runtime','Extension host','The desktop example selects a local Node.js host. The extension entry point owns its registrations and other resources.']
    ],[
      ['package','external','Extension manifest',0,0,'catalog','package.json','publisher, name, main','The publisher and name identify the extension. The main field names a Node.js entry point. A web extension can provide a browser entry point instead.'],
      ['engine','gateway','Version check',1,0,'catalog','engines.vscode','Match supported API','Declare the earliest compatible VS Code release. If an extension depends on automatic command activation, its supported versions must account for that behavior.'],
      ['contribute','component','Declare command',2,0,'catalog','contributes.commands','demo.insertDate','Give the command a stable ID and a title such as Insert Date. This metadata makes the action discoverable. Its implementation is registered in code.'],
      ['palette','client','Command Palette',3,0,'catalog','Insert Date','List available action','A user can find the title before the extension activates. Menu contribution conditions can control when particular menu items appear.'],
      ['invoke','person','Writer',4,0,'catalog','','Choose Insert Date','The writer invokes the command from the palette with a Markdown editor open. Another extension could also invoke it by ID.'],
      ['trigger','broker','Activation event',4,1,'runtime','onCommand','First invocation','VS Code 1.74 and later infer activation for commands declared by the extension. Older targets need an explicit onCommand:demo.insertDate entry in activationEvents.'],
      ['entry','service','Load entry point',3,1,'runtime','Node.js module','Resolve main','The host loads the module when activation is needed. Keep top-level work small so the user does not wait on unrelated initialization.'],
      ['activate','component','activate(context)',2,1,'runtime','ExtensionContext','Set up once per host','The exported activate function can return a promise. Register handlers during activation so the pending command can run when initialization finishes.'],
      ['register','interface','Register handler',1,1,'runtime','VS Code commands','ID and callback','Call vscode.commands.registerCommand with demo.insertDate and the callback. Its return value is a Disposable that removes the registration.'],
      ['handler','component','Insert date',0,1,'runtime','Command callback','Read active editor','Check for an active editor and select the insertion point. Later invocations in the same active host reuse this callback.'],
      ['edit','client','Document edit',0,2,'runtime','TextEditor.edit','Insert at selection','Request the edit through the editor API. This example writes a date at the current cursor and checks whether the edit succeeded.'],
      ['resources','store','Subscriptions',1,2,'runtime','context.subscriptions','Track disposables','Add the command registration and any listeners to context.subscriptions. Dispose individual subscriptions earlier when a feature is switched off.'],
      ['shutdown','component','Release resources',2,2,'runtime','Extension lifecycle','Remove registrations','VS Code disposes registered subscriptions on deactivation. An optional deactivate function can also stop a language client or perform asynchronous cleanup.']
    ],[
      ['package','engine','Declares'],['engine','contribute','Compatible'],['contribute','palette','Title'],['palette','invoke','Offers'],
      ['invoke','trigger','Invokes','command'],['trigger','entry','Activates','event'],['entry','activate','Calls'],['activate','register','Registers'],
      ['register','handler','Dispatches'],['handler','edit','Inserts'],['register','resources','Disposable'],['resources','shutdown','On exit','event']
    ],[
      ['Invoke Insert Date for the first time','invoke trigger entry activate register handler edit'],
      ['Publish the command title','package engine contribute palette'],
      ['Dispose a registered handler','activate register resources shutdown']
    ])

  view('vscode-lsp','VS Code','Language Server Protocol',
    'Follow a document version from an edit to a diagnostic in the Problems panel. This LSP example uses an extension client, a separate language server and push diagnostics.',
    [host,['VS Code · Language server extension guide',vscode+'api/language-extensions/language-server-extension-guide']],[
      ['ui','Editor window','The editor owns the live document. Diagnostics refer to ranges in a particular document, which may contain unsaved changes.'],
      ['client','Extension client','The client translates editor events into Language Server Protocol messages and presents the server results through VS Code APIs.'],
      ['server','Language server','This example runs a separate analysis process. Other editors can reuse its language intelligence by implementing the same protocol.']
    ],[
      ['open','client','Source file',0,0,'ui','Example language','Open build.demo','The document language and URI let the extension match a selector. A file on disk may already differ from the open buffer.'],
      ['activate','component','Language support',1,0,'ui','Language ID','Activate extension','Opening a matching document can activate its language extension. The extension chooses how to start or connect to its server.'],
      ['start','service','LanguageClient',2,0,'client','VS Code extension','Launch server','The client defines a server transport and document selector. This example uses a child process. LSP also works over other transports.'],
      ['init','gateway','Initialize',3,0,'server','JSON-RPC','Read client features','The initialize request carries client capabilities and workspace information. The server replies with its supported capabilities before normal document traffic begins.'],
      ['features','component','Server features',4,0,'server','Capabilities','Incremental sync','This server advertises incremental document synchronization. A completion provider or hover provider could also be advertised here.'],
      ['edit','person','Developer',0,1,'ui','','Edit line 12','A keystroke changes an in-memory document before any save. Diagnostics should reflect the current text the developer sees.'],
      ['version','store','Editor buffer',1,1,'ui','Version 42','Store current text','The editor records the edit against a versioned document. The open event first supplies the full text, then later changes can carry individual ranges.'],
      ['change','component','Send changes',2,1,'client','didChange','URI, version, ranges','After textDocument/didOpen, send textDocument/didChange notifications in order. Each changed range applies to the document produced by preceding changes.'],
      ['mirror','store','Document mirror',3,1,'server','URI + version','Apply text changes','The server updates its in-memory copy from the client notifications. Reading the disk file alone would lose the unsaved line.'],
      ['analyze','service','Language analysis',4,1,'server','Parser and rules','Detect unknown symbol','Parse the updated text and resolve its references. The example detects an undeclared name on line 12 and records the relevant range.'],
      ['finding','component','Diagnostic',4,2,'server','Range and severity','Unknown name','A diagnostic identifies a range, a message and optional fields such as severity, source and rule code. Keep the range tied to the analyzed version.'],
      ['publish','broker','Publish results',3,2,'server','publishDiagnostics','Replace URI findings','This server pushes textDocument/publishDiagnostics. Send an empty diagnostic list for the URI once the problem is fixed. Other designs can use pull diagnostics.'],
      ['receive','component','Receive findings',2,2,'client','LanguageClient','Map protocol ranges','Translate the diagnostic into editor coordinates. When a document version accompanies the result, the client can identify obsolete work.'],
      ['problems','client','Problems panel',1,2,'ui','Diagnostic list','Show file and line','The Problems panel lists the affected URI, location and message. Selecting the entry brings the relevant document to the front.'],
      ['jump','client','Editor selection',0,2,'ui','Source range','Jump to line 12','Navigate directly to the reported range. The developer can fix the spelling and start a new round of document synchronization.']
    ],[
      ['open','activate','Language ID'],['activate','start','Starts'],['start','init','Initialize'],['init','features','Advertises'],
      ['start','change','Sync ready'],['edit','version','Types'],['version','change','Edit v42','event'],['change','mirror','didChange','event'],
      ['mirror','analyze','New text'],['analyze','finding','Range'],['finding','publish','Report'],['publish','receive','Diagnostics','event'],
      ['receive','problems','Updates'],['problems','jump','Selects']
    ],[
      ['Negotiate language features','open activate start init features'],
      ['Find an error in unsaved text','edit version change mirror analyze finding publish receive problems jump']
    ])

  view('vscode-remote','VS Code','Remote development over SSH',
    'Keep the workbench on the laptop while a remote workspace extension runs a project tool beside the repository. Trace what moves across the connection.',
    [host,['VS Code · Remote development',vscode+'docs/remote/remote-overview']],[
      ['desktop','Local desktop','The local window handles input and draws the interface. A UI extension can stay on the desktop even when the workspace is remote.'],
      ['remote','Remote computer','The VS Code Server supports a remote extension host and workspace services. The repository and build dependencies stay on this computer.']
    ],[
      ['user','person','Developer',0,0,'desktop','','Choose remote folder','The user selects an SSH target and the folder to open. The project already exists on the remote computer in this example.'],
      ['client','client','Remote connection',1,0,'desktop','Remote - SSH','Resolve host','Use the configured SSH target to establish the connection. The extension manages the VS Code Server installation needed for the session.'],
      ['ssh','gateway','SSH session',2,0,'','Remote - SSH','Connect computers','The connection carries communication between the local window and the remote service. This view shows logical request and result flows over that session.'],
      ['server','system','VS Code Server',3,0,'remote','Remote services','Start workspace host','The server supports access to the remote folder and hosts workspace extensions. It runs on the target used for the development session.'],
      ['repo','store','Repository',4,0,'remote','Remote file system','Project source files','Source files live under the remote project path. Dependencies and tools resolve paths in the same remote environment.'],
      ['theme','component','UI extension',0,1,'desktop','Local host','Contribute a theme','A theme primarily changes presentation and can remain local. Extension placement depends on the available hosts, installation and the extension kind.'],
      ['window','client','Workbench',1,1,'desktop','Local renderer','Request project check','The user invokes a project check from the local command palette. The command handler belongs to the remote workspace extension.'],
      ['request','broker','Remote request',2,1,'','Extension API','Command and URI','The request identifies a command and the workspace resource. A small message can trigger work against an entire remote source tree.'],
      ['host','service','Workspace host',3,1,'remote','Node.js','Run extension','This workspace extension is installed remotely and starts the project tool there. It can access dependencies in the remote environment.'],
      ['tool','service','Project checker',4,1,'remote','Example CLI','Read local sources','The checker runs beside the remote files. Its output includes resource paths and source positions which the extension can map to workspace URIs.'],
      ['report','component','Tool result',4,2,'remote','Findings','File, line, message','The example tool produces findings for the checked project revision. Record the revision so a later run can supersede an older result.'],
      ['provider','component','Result adapter',3,2,'remote','Extension API','Publish diagnostics','Convert tool output into diagnostic entries. Use remote resource URIs so clicking a finding opens the right file in the local window.'],
      ['messages','queue','Result messages',2,2,'','Remote session','Return diagnostics','The extension transmits results over the established connection. A large project can produce many results, so the example groups them by file.'],
      ['panel','client','Local results',1,2,'desktop','Problems panel','Open remote location','The desktop lists the findings. Clicking a result requests the corresponding remote document and displays the relevant line.']
    ],[
      ['user','client','Opens'],['client','ssh','Connects'],['ssh','server','Starts'],['server','host','Hosts'],
      ['client','window','Opens folder'],['theme','window','Styles'],['window','request','Runs check','command'],
      ['request','host','Dispatches'],['host','tool','Launches'],['repo','tool','Source text'],['tool','report','Findings'],
      ['report','provider','Parses'],['provider','messages','Updates'],['messages','panel','Displays','event']
    ],[
      ['Start a remote workspace','user client ssh server host tool'],
      ['Run a remote check from the laptop','window request host tool report provider messages panel'],
      ['Trace a source file to a finding','repo tool report provider messages panel']
    ])

  view('plugin-system','Plugin design','Design a plugin system',
    'An original editor extension architecture inspired by VS Code. Build a versioned plugin registry, authorize a formatting request, isolate the worker and keep edits reversible.',
    [manifest,host,activation],[
      ['install','Install and discover','This sample design treats a plugin package as untrusted input. The host can list compatible contributions before starting the plugin.'],
      ['host','Editor process','The editor owns permissions, the current document and undo history. Plugin output is a proposed change that the editor validates.'],
      ['apply','Host transaction','The host checks the proposed edit, applies it to the current document and records how to undo it.'],
      ['sandbox','Worker lifecycle','This design assumes an operating-system sandbox with a restricted communication channel. A separate process alone does not impose resource limits.']
    ],[
      ['package','external','Plugin package',0,0,'install','Example formatter','Manifest and code','The package declares a plugin ID, API version range, command IDs and required access. Keep the command names stable when the display text changes.'],
      ['check','gateway','Compatibility',1,0,'install','Manifest schema','Check API version','Reject malformed metadata and incompatible API versions before loading any code. Verify package provenance separately from API compatibility.'],
      ['registry','store','Plugin registry',2,0,'install','Versioned catalog','Map IDs to owners','Map format.document to a plugin ID, selected version and activation entry point. Reject conflicting command ownership and keep the last working package for rollback.'],
      ['menu','client','Command menu',3,0,'host','Enabled plugins','Offer Format','Read compatible contributions from the registry. A disabled plugin can disappear from the menu without restarting the editor.'],
      ['user','person','Author',4,0,'host','','Select Format','The author requests formatting for the active document. The example grants each request access to a single document snapshot.'],
      ['rejected','component','Disabled plugin',1,1,'','Install report','Explain mismatch','Keep the incompatible version inactive. Show its required API range next to the installed host version so the author can choose a compatible release.'],
      ['denied','component','Denied request',2,1,'','Permission result','Keep text intact','If the formatter lacks access, explain which permission was requested. Do not send the document to the worker.'],
      ['grant','gateway','Access policy',3,1,'host','Per invocation','Allow selected text','Check the command owner and the grant for this document. The example grants read access to selected text and accepts a patch as the only result.'],
      ['snapshot','store','Editor snapshot',4,1,'host','Revision 18','Text and selection','Capture a revision number and selected range. A user can continue typing while the plugin works, so the result must carry this same revision.'],
      ['undo','store','Undo history',0,2,'apply','One operation','Restore revision 18','Record a single reversible edit after applying a valid patch. Undo returns the document to the state immediately before this action.'],
      ['commit','component','Apply patch',1,2,'apply','Editor API','Commit once','Apply a validated patch through the normal editor transaction API. Tag it with the request ID to avoid applying a retried reply twice.'],
      ['validate','gateway','Patch validation',2,2,'apply','Revision and range','Reject stale edits','Check the reply schema, document version and edit bounds. If the selection changed, offer to rerun formatting on a fresh snapshot.'],
      ['worker','service','Plugin worker',3,2,'sandbox','Restricted process','Return a text patch','Run the selected plugin with limited resources and no direct editor handle. The worker receives a bounded request and returns replacement ranges through the host protocol.'],
      ['watch','component','Worker monitor',4,2,'sandbox','Timeout and crash','Recover the editor','Cancel a slow command and terminate an unresponsive worker. Repeated failures can disable the package until the user chooses to retry.']
    ],[
      ['package','check','Declares'],['check','registry','Compatible'],['check','rejected','Mismatch'],['registry','menu','Commands'],
      ['menu','user','Offers'],['user','snapshot','Invokes'],['snapshot','grant','Request'],['grant','denied','Deny'],
      ['grant','worker','Grant','command'],['worker','watch','Heartbeat','event'],['worker','validate','Patch'],['validate','commit','Valid'],['commit','undo','Records']
    ],[
      ['Apply a permitted edit','registry menu user snapshot grant worker validate commit undo'],
      ['Keep an incompatible plugin inactive','package check rejected'],
      ['Refuse document access','user snapshot grant denied'],
      ['Observe a running worker','grant worker watch']
    ])

  series.push([['vscode','Workbench'],['vscode-extensions','Activation'],['vscode-lsp','Language server'],['vscode-remote','Remote host'],['plugin-system','Build a plugin system']])

  view('electron','Electron','Electron process architecture',
    'Trace a desktop window from app readiness to its Chromium renderer. Follow a media import through the preload API, main process and a separate utility process.',
    [processes,['Electron · Inter-process communication','https://www.electronjs.org/docs/latest/tutorial/ipc']],[
      ['main','Main process','The main process owns the application lifecycle, native windows and the routing of work between processes.'],
      ['page','Renderer process','The window hosts a web page. Its preload script can expose specific desktop features to the page through an isolated bridge.'],
      ['utility','Utility process','An optional utility process handles a CPU-intensive media operation in this example. The main process must handle completion and unexpected exits.']
    ],[
      ['launch','person','Creator',0,0,'','','Launch media library','The creator starts an installed desktop app and requests a contact sheet of previously imported images.'],
      ['app','system','Application',1,0,'main','Electron + Node.js','Wait for app readiness','Initialize application services in the main process. Create the first window after app.whenReady() resolves and keep track of open windows.'],
      ['window','component','BrowserWindow',2,0,'main','Native window','Set web preferences','Configure a preload script, context isolation and renderer sandboxing. The BrowserWindow object belongs to the main process.'],
      ['contents','component','webContents',3,0,'main','Page controller','Load local HTML','A window exposes its web contents to the main process. Use this object to load the page and observe navigation, completion and renderer failures.'],
      ['render','client','Renderer',4,0,'page','Chromium','Draw HTML and CSS','The page uses web APIs for rendering and input. This example keeps Node.js integration disabled in the page and exposes a narrow desktop API.'],
      ['panel','client','Media library',4,1,'page','JavaScript','Request thumbnails','The user selects an album. The page asks the preload API to prepare thumbnails for that album ID.'],
      ['ipc','gateway','Import handler',3,1,'main','IPC endpoint','Verify import request','The renderer calls a function exposed by its preload script. The main-process endpoint verifies the requesting frame and album ID.'],
      ['router','broker','Job coordinator',2,1,'main','utilityProcess','Dispatch work','Start or reuse a utility process, attach a correlation ID and post a message. Bound the number of simultaneous jobs to keep the application responsive.'],
      ['worker','service','Image worker',2,2,'utility','Node.js process','Resize images','Process images outside the window and application event loops. Treat job failure as recoverable and report which items need another attempt.'],
      ['assets','store','Album files',3,2,'','Local library','Original images','The example resolves the approved album ID to a known library location. The worker reads original images and retains them unchanged.'],
      ['result','component','Job report',1,2,'utility','Process message','Counts and failures','Return a small report containing job ID, generated thumbnail count and any failed item IDs. Store image bytes separately to keep the message small.'],
      ['finish','component','Completion',1,1,'main','Job registry','Match report to job','Match the reply to its originating job. Clear the active entry and handle an unexpected worker exit as a failed operation.'],
      ['notify','external','Notification',0,1,'','Desktop OS','Show completion','The example displays a native notification after a long import finishes. The user can reopen the album and see the newly prepared images.']
    ],[
      ['launch','app','Starts'],['app','window','Creates'],['window','contents','Controls'],['contents','render','Loads page'],
      ['render','panel','Renders'],['panel','ipc','Preload API','command'],['ipc','router','Checked job'],
      ['router','worker','Posts work'],['assets','worker','Image data'],['worker','result','Job ID'],
      ['result','finish','Reply','event'],['finish','notify','Notifies']
    ],[
      ['Open a Chromium window','launch app window contents render panel'],
      ['Prepare thumbnails in a utility process','panel ipc router worker result finish notify']
    ])

  view('electron-ipc','Electron','Preload bridge and IPC',
    'Build an Open Folder action with contextBridge, ipcRenderer.invoke and ipcMain.handle. Compare a successful folder choice with cancellation and an unexpected sender.',
    [processes,['Electron · IPC patterns','https://www.electronjs.org/docs/latest/tutorial/ipc'],
      ['Electron · Security recommendations','https://www.electronjs.org/docs/latest/tutorial/security']],[
      ['ui','Renderer page','The renderer page sees an application-specific method that returns a promise. It has no need to choose arbitrary IPC channels.'],
      ['preload','Isolated preload','The preload script runs in the renderer with a separate JavaScript context. It bridges a small API into the page.'],
      ['native','Main process','The main process checks the requesting frame, owns the system dialog and maps the outcome to a serializable reply.']
    ],[
      ['button','client','Open Folder',0,0,'ui','Toolbar action','Call chooseFolder()','The click handler awaits window.library.chooseFolder(). The page supplies no file system path or raw channel name.'],
      ['bridge','gateway','contextBridge',1,0,'preload','Isolated context','Expose one method','Use exposeInMainWorld to publish a library object with a single method. Keep the underlying IPC object private to the preload script.'],
      ['invoke','component','ipcRenderer.invoke',2,0,'preload','Async IPC','library:choose','The preload implementation calls the fixed library:choose channel. Invoke returns a promise that settles when the main handler finishes.'],
      ['handle','service','ipcMain.handle',3,0,'native','Request handler','Check sender frame','Register the handler once. Verify the requesting webContents, expected frame and allowed origin before opening a native dialog. Validate any arguments independently.'],
      ['reject','component','Reject request',4,0,'native','Unexpected source','Stop before dialog','A request from an unexpected frame fails validation. Return a controlled error and avoid including privileged file names in the failure message.'],
      ['dialog','component','Native chooser',3,1,'native','dialog API','Pick a directory','Use dialog.showOpenDialog with the owning BrowserWindow and the openDirectory option. The user chooses a directory or cancels.'],
      ['cancel','component','Canceled choice',4,1,'native','canceled flag','Keep prior selection','Treat a normal cancel as an empty result. The application keeps its existing album and can immediately accept another request.'],
      ['grant','store','Folder registry',3,2,'native','App-owned map','Keep selected path','The sample keeps the selected path in the main process. A short-lived folder ID maps to the normalized choice for the requesting window.'],
      ['reply','component','Folder summary',2,2,'preload','IPC response','Folder ID and title','The main handler returns a plain object with an ID and display title. Its shape stays independent of the platform-specific dialog result.'],
      ['promise','interface','Promise result',1,2,'preload','Preload method','Resolve response','The bridge passes the result back to the original caller. The page can distinguish a successful choice, cancellation and an error.'],
      ['state','store','Selected folder',0,2,'ui','View state','Keep folder ID','Store the ID and readable title for the chosen directory. Subsequent requests still require checks against the calling window and active grant.'],
      ['label','client','Library heading',0,1,'ui','DOM','Show new title','Update the heading using plain text and enable the import action after receiving a valid choice.']
    ],[
      ['button','bridge','Calls'],['bridge','invoke','Fixed method'],['invoke','handle','IPC request','command'],
      ['handle','reject','Untrusted'],['handle','dialog','Allowed'],['dialog','cancel','Cancel'],['dialog','grant','Picked'],
      ['grant','reply','Summary'],['reply','promise','IPC reply'],['promise','state','Resolved'],['state','label','Updates','event']
    ],[
      ['Choose a library folder','button bridge invoke handle dialog grant reply promise state label'],
      ['Cancel the native dialog','button bridge invoke handle dialog cancel'],
      ['Reject a different frame','invoke handle reject']
    ])

  view('electron-local','Electron','Offline desktop notebook',
    'A local-first Electron app with SQLite persistence. Save a versioned note before updating the search index and rebuild unfinished index jobs after a restart.',
    [processes,['Electron · Inter-process communication','https://www.electronjs.org/docs/latest/tutorial/ipc']],[
      ['renderer','Notebook window','The renderer holds the draft and the last confirmed revision. It can keep editing while a save request is outstanding.'],
      ['service','Native application services','The main process brokers database operations and reports commit results. A separate service can own blocking database work.'],
      ['search','Background indexing','Index updates run after the note transaction commits. The index is derived data that can be rebuilt from stored notes.']
    ],[
      ['draft','client','Note editor',0,0,'renderer','Rich text','Edit note N7','The writer edits the current note. Keep the draft and a dirty flag until the corresponding revision is acknowledged.'],
      ['save','gateway','Save note',1,0,'renderer','Preload API','N7, text, base version','An explicit save or a debounce submits a bounded note payload. A request ID distinguishes retries from a new edit.'],
      ['handler','service','Note service',2,0,'service','Main IPC handler','Validate request','Verify the sender and data shape, then forward the note to the single writer. A failed save leaves the draft visible for retry.'],
      ['compare','component','Revision check',3,0,'service','SQLite writer','Expect revision 12','Use a conditional update inside a database transaction. A second window may already have modified N7 since this editor read it.'],
      ['conflict','client','Conflict review',4,0,'','Another window','Compare both copies','If no row matches the expected revision, preserve the draft and display the stored version. The writer can merge changes explicitly.'],
      ['db','store','Notes database',3,1,'service','SQLite','Commit note and job','Persist revision 13 and an indexing job in one transaction under the app data directory. A crash after commit leaves both records recoverable.'],
      ['ack','component','Commit receipt',2,1,'service','IPC response','N7 at revision 13','Send the committed version to the requesting window only after persistence succeeds. The index may still reflect an older revision.'],
      ['state','component','Save status',1,1,'renderer','Draft tracking','Compare request ID','Clear the dirty flag only if the acknowledged text still matches the editor. A subsequent keystroke remains an unsaved change.'],
      ['indicator','client','Notebook header',0,1,'renderer','Window title','Show Saved','The status reports that the note is durable locally. The user can reopen it even when the network is unavailable.'],
      ['jobs','queue','Index jobs',3,2,'search','Durable queue','N7 at revision 13','Recover pending rows on startup. A job identifies the note and revision so the indexer can ignore stale work.'],
      ['restart','component','Startup recovery',4,2,'','App ready','Scan pending rows','After reopening the app, request unfinished jobs. A job that ran before a crash can safely repeat if it writes the same version.'],
      ['indexer','service','Index worker',2,2,'search','Utility process','Tokenize note text','Load committed text and build search terms outside the renderer. Mark the job complete after the derived entry is stored.'],
      ['index','store','Search index',1,2,'search','Derived records','Term to note IDs','Store terms and note IDs with the indexed revision. A damaged index can be recreated by replaying the current note records.']
    ],[
      ['draft','save','Snapshot'],['save','handler','Request','command'],['handler','compare','Write N7'],['compare','conflict','Stale'],
      ['compare','db','Matches'],['db','ack','Committed'],['ack','state','Revision 13'],['state','indicator','Saved','event'],
      ['db','jobs','Pending'],['restart','jobs','Resumes'],['jobs','indexer','Work item'],['indexer','index','Upserts']
    ],[
      ['Confirm a local save','draft save handler compare db ack state indicator'],
      ['Recover after a restart','restart jobs indexer index'],
      ['Keep both versions after a conflict','draft save handler compare conflict']
    ])

  series.push([['electron','Processes'],['electron-ipc','Preload and IPC'],['electron-local','Offline notebook']])

  view('tauri','Tauri','Rust core and system WebView',
    'Follow a Tauri 2 desktop app from its Rust entry point to a platform WebView. Compare Windows, macOS and Linux rendering choices, then trace a native command.',
    [core,commands,['Tauri · WebView versions','https://v2.tauri.app/reference/webview-versions/']],[
      ['native','Core process','The Rust core manages the application, creates windows and implements commands. The native window contains a platform-specific WebView.'],
      ['engines','Platform alternatives','The target operating system determines which web engine renders the UI. A desktop installation uses the relevant engine for that platform.'],
      ['frontend','Web frontend','The web page handles interaction, uses the Tauri JavaScript API and receives serialized responses from Rust.']
    ],[
      ['windows','external','Windows',2,0,'engines','WebView2','Edge runtime','Windows builds rely on the WebView2 runtime. Check the deployment environment when selecting a minimum supported web feature set.'],
      ['apple','external','macOS',3,0,'engines','WKWebView','System WebKit','macOS supplies WebKit through WKWebView. A supported OS release can determine which rendering features are available.'],
      ['linux','external','Linux',4,0,'engines','WebKitGTK','Distribution runtime','Linux builds use WebKitGTK. Include the required runtime dependencies in packaging and test against target distributions.'],
      ['launch','system','Rust entry point',0,1,'native','Tauri Builder','Configure the app','The executable configures plugins, registers a command handler and starts the event loop. This example opens a single window for a note editor.'],
      ['core','service','Application core',1,1,'native','Rust','Own app resources','The core manages native integrations and shared state. Keep operations scoped to the task and validate inputs received from the frontend.'],
      ['window','component','Desktop window',2,1,'native','Tauri window','Create native surface','The native window owns the platform surface. A WebView displays frontend content inside that window.'],
      ['webview','gateway','System WebView',3,1,'frontend','Web engine','Load frontend assets','The WebView loads the built frontend. The three inputs above illustrate platform choices for different builds of the same application.'],
      ['page','client','Note editor',4,1,'frontend','HTML + JavaScript','Draw the document','The app uses browser APIs to present editable text. Access to the local note library goes through explicit application commands.'],
      ['action','component','Open recent note',4,2,'frontend','UI action','Choose note N7','The user chooses a recent note. The page supplies the note ID and waits for the response before replacing its editor state.'],
      ['invoke','interface','JavaScript API',3,2,'frontend','invoke','Request read_note','The frontend calls invoke with the command name and a serializable argument object. The promise can resolve with a note or reject with an error.'],
      ['route','gateway','Command router',2,2,'native','IPC handler','Route the request','A registered Rust command receives the decoded arguments. Review the capability view for plugin permissions and command-specific scope checks.'],
      ['read','component','Read note',1,2,'native','Rust command','Resolve note ID','The example command resolves the ID against an app-owned index. It returns a small record for the web frontend to display.'],
      ['notes','store','Note library',0,2,'native','App data','Load stored record','The example stores notes under the app data directory. Rust handles local I/O and converts internal storage errors into a response suitable for the page.']
    ],[
      ['launch','core','Starts'],['core','window','Creates'],['window','webview','Embeds'],['windows','webview','WebView2'],
      ['apple','webview','WKWebView'],['linux','webview','WebKitGTK'],['webview','page','Renders'],
      ['page','action','Selects'],['action','invoke','Note ID'],['invoke','route','IPC','command'],['route','read','Calls'],['read','notes','Reads']
    ],[
      ['Open the desktop editor','launch core window webview page'],
      ['Read a note through Rust','page action invoke route read notes'],
      ['Choose the Linux web engine','linux webview page']
    ])

  view('tauri-commands','Tauri','Rust command round trip',
    'Rename a note with invoke, a registered Rust command and managed application state. Follow a successful change and a rejected title back into the UI.',
    [core,commands],[
      ['js','WebView','The example changes the displayed title only after a successful reply. Validation errors leave the input available for correction.'],
      ['rust','Rust application','The command handler deserializes request arguments and supplies managed state to the application command.']
    ],[
      ['input','client','Rename form',0,0,'js','JavaScript','Edit note N7','Capture the new title in a draft field. Prevent accidental duplicate submissions while the request is in flight.'],
      ['invoke','interface','invoke',1,0,'js','@tauri-apps/api/core','rename_note','Pass an argument object containing noteId and title. The default JavaScript naming convention uses camelCase for multiword Rust arguments.'],
      ['handler','gateway','Invoke handler',2,0,'rust','generate_handler!','Dispatch rename_note','Register rename_note in the invoke handler on the Rust builder. A command that is absent from the registration cannot be dispatched by name.'],
      ['decode','component','Decode arguments',3,0,'rust','Serde','note_id and title','Deserialize the caller-supplied values to the declared Rust types. A missing or malformed argument can fail before the application command runs.'],
      ['command','service','Rename command',3,1,'rust','#[tauri::command]','Trim and check title','The command verifies that the title is nonempty and the note belongs to the active library. It returns a Result with either a saved record or a serializable error.'],
      ['state','store','Managed state',4,1,'rust','State','Library connection','The application registers a library handle at startup. Tauri supplies managed state to the command alongside the decoded frontend arguments.'],
      ['write','store','Update note',3,2,'rust','Local repository','Save new title','Write the change and return the new revision. If persistence fails, use the same error path as other command failures.'],
      ['reply','component','Success value',2,2,'rust','Ok(NoteSummary)','Serialize record','The response carries the ID, confirmed title and revision. Keep storage handles inside the Rust application.'],
      ['error','component','Invalid title',2,1,'rust','Err(RenameError)','Return field error','The example returns a stable error code and a display message for an empty title. The frontend can put that message next to the input.'],
      ['catch','component','Rejected promise',1,1,'js','catch','Preserve draft','Handle the rejected promise and retain the original value and draft. A transport failure may need a different message from a validation failure.'],
      ['resolve','component','Resolved promise',1,2,'js','await','Read saved summary','Use the confirmed summary from Rust so another editor view can reconcile the same note revision.'],
      ['saved','client','Updated sidebar',0,2,'js','View state','Display new title','Replace the matching list item by ID, clear the pending flag and restore keyboard focus to the renamed note.']
    ],[
      ['input','invoke','Submit'],['invoke','handler','Request','command'],['handler','decode','Arguments'],
      ['decode','command','Typed data'],['state','command','Injects'],['command','write','Valid'],['command','error','Invalid'],
      ['error','catch','Rejects'],['write','reply','Saved'],['reply','resolve','Resolves'],['resolve','saved','Updates']
    ],[
      ['Commit a valid title','input invoke handler decode command write reply resolve saved'],
      ['Keep an invalid draft for correction','input invoke handler decode command error catch'],
      ['Use the managed library handle','state command write reply']
    ])

  view('tauri-capabilities','Tauri','Capabilities and file access',
    'Compare the main window with a preview window in Tauri 2. A filesystem plugin request needs a matching permission and an allowed file path.',
    [capabilities,['Tauri · File system plugin','https://v2.tauri.app/plugin/file-system/']],[
      ['views','Local WebViews','The example uses two local windows with separate labels. The preview has no matching grant for file reads.'],
      ['acl','Capability evaluation','A capability associates windows or WebViews with permissions. Effective access can combine grants from multiple matching capabilities.'],
      ['plugin','File system plugin','The plugin checks its configured path scope when handling the requested operation. The operating system still applies its own file access rules.']
    ],[
      ['main','client','Main window',0,0,'views','Label main','Read local settings','The main window requests a text file in the application data directory. Its matched capability includes a scoped read operation.'],
      ['preview','client','Preview window',0,2,'views','Label preview','Show rendered text','The preview renders supplied content. This design gives it no matching filesystem read grant, even though it runs in the same application.'],
      ['call','gateway','Read request',0,1,'views','readTextFile','Path and caller','Both windows can attempt a plugin request. The core identifies the invoking window and WebView for access checks.'],
      ['match','component','Match capability',1,1,'acl','Window or WebView','Find applicable rules','The example selects a capability for the main window. Review every matching rule because a second capability can add permissions.'],
      ['config','store','Capability file',1,0,'acl','src-tauri','Window labels','A capability definition links an identifier and target window labels to a list of permissions. Restrict its targets to the windows that need the operation.'],
      ['permission','gateway','Read permission',2,1,'acl','Filesystem plugin','Check command grant','The example grants fs:allow-read-text-file with a narrow path scope. This diagram concerns a plugin command. Custom application commands have separate registration and permission rules.'],
      ['blocked','component','No permission',2,2,'acl','Access denied','Stop the preview','The preview has no grant for this plugin command. Its UI can explain the limitation without retrying the same call.'],
      ['scope','gateway','Path scope',3,1,'plugin','Allowed files','Check requested path','The sample scope allows one settings file under app data. A broader path requested by the same window is outside the grant.'],
      ['outside','component','Outside scope',3,2,'plugin','Path denied','Refuse other files','The main window can request the granted operation but the plugin still checks which paths are permitted. A different file is refused in this example.'],
      ['read','service','Read text file',4,1,'plugin','Native file I/O','Read settings file','After the permission and scope checks, the plugin attempts a file read. A missing file or an OS-level permission error can still prevent success.'],
      ['payload','component','Settings text',4,0,'plugin','IPC result','Return file contents','A successful call resolves with the file text. The application parses the settings and checks their expected shape before using them.']
    ],[
      ['main','call','Reads'],['preview','call','Attempts'],['call','match','Caller'],['config','match','Labels'],
      ['match','permission','Rules'],['permission','blocked','No grant'],['permission','scope','Granted'],
      ['scope','outside','Other path'],['scope','read','In scope'],['read','payload','Text']
    ],[
      ['Read the main window settings','main call match permission scope read payload'],
      ['Deny a preview window read','preview call match permission blocked'],
      ['Reject a different file','main call match permission scope outside']
    ])

  series.push([['tauri','System WebView'],['tauri-commands','Rust commands'],['tauri-capabilities','Capabilities']])

  view('webview2','Microsoft Edge','WebView2 in a Windows app',
    'Host a web map in a native Windows dispatch tool. Send a selected stop to the map and receive a pin click through WebView2 web messaging.',
    [['Microsoft · WebView2 features and APIs','https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/overview-features-apis']],[
      ['host','Windows application','The desktop app owns the route model and the native list. It treats messages received from a web document as input to validate.'],
      ['map','Web content','The embedded map receives a small data object and draws a pin. Its JavaScript sends a stop ID back to the host when a pin is selected.']
    ],[
      ['window','system','Dispatch window',0,0,'host','Win32 or .NET','Create the map pane','The native window presents route details and a map. It owns the lifetime of the embedded browser control.'],
      ['control','component','WebView2 control',1,0,'host','Edge runtime','Initialize the engine','Initialize the browser control and wait for CoreWebView2 to become available. Register message and navigation handlers before interacting with the page.'],
      ['core','gateway','CoreWebView2',2,0,'host','Browser API','Navigate to the map','The host loads its trusted map page. Once the page signals readiness the native app can send it the current stop.'],
      ['page','client','Map document',3,0,'map','HTML and JavaScript','Attach listeners','The page installs a message listener on window.chrome.webview. It can notify the host when it is ready to receive route data.'],
      ['list','client','Native stop list',0,1,'host','Windows controls','Select stop S8','The dispatcher chooses a stop from a native list. Its ID identifies the route record independently of the visible row position.'],
      ['model','store','Route model',1,1,'host','App state','Coordinates for S8','Look up the selected stop and build a message containing an operation name, stop ID and coordinates. Leave the rest of the route in the native application.'],
      ['send','interface','Send map update',2,1,'host','Web message','Post JSON to page','Use CoreWebView2.PostWebMessageAsJson to pass the structured selection after checking the active document. The map can listen for this update independently of navigation.'],
      ['pin','component','Map pin',3,1,'map','Message listener','Center and highlight','The map receives the stop data, resolves the coordinates and highlights the corresponding pin. A click on a different pin can initiate the reverse flow.'],
      ['post','broker','Pin click',3,2,'map','postMessage','Send selected ID','Call window.chrome.webview.postMessage with a selection event and stop ID. The host can handle this without exposing its route objects directly.'],
      ['receive','gateway','Receive event',2,2,'host','WebMessageReceived','Verify source and ID','Check the event source, expected message shape and membership of the stop in the current route. Ignore stale messages after navigation.'],
      ['detail','client','Stop details',1,2,'host','Native sidebar','Show selected stop','Resolve the received ID in the host model and update the sidebar. Skip redundant selection events to keep the two views from triggering each other.']
    ],[
      ['window','control','Embeds'],['control','core','Initializes'],['core','page','Navigates'],
      ['list','model','Selects'],['model','send','Stop data'],['core','send','API'],['send','pin','JSON'],
      ['page','pin','Listens'],['pin','post','Clicked','event'],['post','receive','Stop ID'],['receive','detail','Valid ID']
    ],[
      ['Load the embedded map','window control core page pin'],
      ['Show a route stop on the map','list model send pin'],
      ['Update the native sidebar','pin post receive detail']
    ])

  view('blazor-hybrid','Microsoft','Blazor Hybrid on desktop',
    'Host Razor components in a BlazorWebView. A receipt attachment flow shows which work runs in .NET, how it reaches the native file picker and how the WebView updates.',
    [['Microsoft · ASP.NET Core Blazor Hybrid','https://learn.microsoft.com/en-us/aspnet/core/blazor/hybrid/']],[
      ['web','Embedded WebView','The WebView presents HTML and CSS and forwards browser events to the local .NET side. The Razor component logic runs in the native .NET process.'],
      ['dotnet','Native .NET process','This example hosts BlazorWebView inside a .NET MAUI desktop app. Local services provide file selection and receipt storage.']
    ],[
      ['shell','system','MAUI window',3,0,'dotnet','.NET host','Configure services','Register BlazorWebView support and a receipt attachment service. The host supplies the WebView control and the native window lifecycle.'],
      ['control','gateway','BlazorWebView',2,0,'dotnet','Hybrid control','Connect root component','Configure the local host page and root component selector. The control connects local .NET rendering to the embedded document.'],
      ['hostpage','client','Host page',1,0,'web','Local HTML','Mount receipt view','The host page supplies a root element, stylesheets and the Blazor Hybrid integration script. The application can load its packaged assets locally.'],
      ['button','client','Attach receipt',1,1,'web','HTML button','Capture a click','A click on the rendered button becomes a component event. The event handler runs in the local .NET runtime.'],
      ['component','component','Receipt form',2,1,'dotnet','Razor component','Handle the click','The component uses an injected attachment service. Its C# event handler can await a native operation and update the receipt model.'],
      ['service','service','Attachment service',3,1,'dotnet','Dependency injection','Request a document','The app service wraps file selection behind a small interface. This lets the same Razor component use a substitute service in a test.'],
      ['picker','external','File picker',4,1,'','Operating system','Choose an image','The platform dialog returns a user-selected file or cancellation. The app reads only the selected content and checks its size.'],
      ['record','store','Receipt state',3,2,'dotnet','Local model','Save file reference','The service attaches the selected image to the receipt and returns a display name. Cancellation leaves the existing receipt unchanged.'],
      ['renderer','component','Blazor renderer',2,2,'dotnet','.NET runtime','Compute UI changes','After the component state changes, the renderer determines the updates required for the displayed form and forwards the render batch.'],
      ['dom','client','Receipt preview',1,2,'web','DOM update','Show the attachment','The embedded document updates the attachment label and thumbnail. The example uses local rendering and needs no server connection for this action.']
    ],[
      ['shell','control','Hosts'],['control','hostpage','Loads'],['hostpage','button','Displays'],
      ['button','component','Click','event'],['component','service','Calls'],['service','picker','Opens'],
      ['picker','record','Chosen file'],['record','renderer','New state'],['renderer','dom','Render batch']
    ],[
      ['Mount a Razor component','shell control hostpage button'],
      ['Attach an image using the native picker','button component service picker record renderer dom']
    ])

  view('maui','Microsoft','.NET MAUI control handlers',
    'Trace a shared XAML text field to a platform control on Windows or Mac Catalyst. Follow a native text change back to a two-way binding.',
    [['Microsoft · .NET MAUI handlers','https://learn.microsoft.com/en-us/dotnet/maui/user-interface/handlers/']],[
      ['shared','Shared application','The form and view model describe a display name. They use the same .NET MAUI Entry API on each desktop target.'],
      ['handlers','Handler layer','The handler connects the cross-platform virtual view to its native platform view. Mappers and event handlers carry changes in each direction.'],
      ['platform','Desktop targets','These controls are alternatives. A Windows build and a Mac Catalyst build instantiate different native controls.']
    ],[
      ['model','store','Profile model',0,0,'shared','C# view model','Expose DisplayName','The view model provides a display name and raises property change notifications. The form binds an Entry to that property.'],
      ['entry','client','XAML Entry',1,0,'shared','Virtual view','Bind the Text value','The shared Entry declares content, text color and keyboard behavior. Its handler provides a native text input on the current platform.'],
      ['handler','component','EntryHandler',2,0,'handlers','IEntry','Create platform view','The handler connects the cross-platform IEntry implementation and its PlatformView. A customization can adjust mappings or connect additional native events.'],
      ['mapper','interface','Property mapper',3,0,'handlers','Text mapping','Apply current value','A mapping translates the virtual Text value to the corresponding property on the native control. Other mappings handle appearance and behavior.'],
      ['windows','client','Windows TextBox',4,0,'platform','WinUI','Windows input','The Windows handler uses a WinUI text input. Platform-specific behavior such as focus and selection can be handled in this layer.'],
      ['mac','client','Mac text field',4,1,'platform','Mac Catalyst','UIKit input','The Mac Catalyst handler uses a UIKit text field. The shared form binds to the same Text property regardless of the native target.'],
      ['event','broker','Native text event',3,1,'handlers','Platform callback','Read edited text','The return path illustrates a Mac Catalyst edit. The handler listens for native text changes while connected. Detach custom listeners when the handler disconnects.'],
      ['update','component','Virtual text',2,1,'handlers','Entry.Text','Reflect native edit','Propagate the edited string to the virtual view. Compare existing values to avoid sending an unchanged value back through the mapper.'],
      ['binding','component','Two-way binding',1,1,'shared','Binding engine','Update DisplayName','The two-way binding transfers the edited value back to the profile view model. The application can apply validation rules to the new value.'],
      ['preview','client','Profile preview',0,1,'shared','Data binding','Show edited name','A second view bound to DisplayName refreshes when the view model reports the change. The form can preview the result before saving.']
    ],[
      ['model','entry','Binds'],['entry','handler','Connects'],['handler','mapper','Maps Text'],
      ['mapper','windows','Windows'],['mapper','mac','Mac Catalyst'],
      ['mac','event','Edit','event'],['event','update','New text'],['update','binding','Notifies'],['binding','preview','Refreshes']
    ],[
      ['Create a Windows text box','model entry handler mapper windows'],
      ['Apply a value on Mac Catalyst','entry handler mapper mac'],
      ['Reflect a native edit in shared state','mac event update binding preview']
    ])

  view('wails','Wails v2','Go bindings in a desktop WebView',
    'Load bundled frontend assets in a Wails window. Call a bound Go method to calculate a project summary and return a typed result to the UI.',
    [['Wails v2 · How it works','https://v2.wails.io/docs/howdoesitwork/']],[
      ['go','Go application','The Go application configures its window, serves bundled assets and supplies methods for the frontend to call.'],
      ['frontend','WebView frontend','The system WebView runs the built web application. Generated bindings expose the Go methods selected by the application.']
    ],[
      ['assets','store','Frontend bundle',0,0,'go','go:embed','HTML, CSS and scripts','A production build embeds the frontend output into the Go executable. The sample configures the app asset server to serve these files.'],
      ['run','system','Wails application',1,0,'go','wails.Run','Window and services','The startup options specify the application window, frontend assets and bound Go objects. Register a project service for the report view.'],
      ['view','client','System WebView',2,0,'frontend','Web engine','Load bundled page','The native window embeds a platform WebView. The frontend runs its JavaScript there and communicates with the Go application through Wails.'],
      ['button','client','Project report',3,0,'frontend','UI action','Request a summary','The user chooses a known project and requests a summary of its files. The view tracks a pending state while it awaits the result.'],
      ['binding','interface','Generated binding',3,1,'frontend','JavaScript module','Call Summary(id)','Import the generated wrapper for the bound Go method. The wrapper returns a promise and can be consumed with async and await.'],
      ['transport','gateway','Wails bridge',2,1,'frontend','Runtime messages','Pass method and ID','The integration layer routes a frontend call to the registered Go method and associates its result with the original request.'],
      ['summary','service','Project service',1,1,'go','Bound Go struct','Validate project ID','Expose an exported Summary method on the bound service. Validate the ID against an app-owned project list before querying its records.'],
      ['data','store','Project records',0,1,'go','Local catalog','Read file metadata','The app stores file names, byte counts and modification dates. Summarizing catalog records keeps the page independent of disk paths.'],
      ['result','component','Summary value',1,2,'go','Go struct','File count and size','The example returns a struct with exported count and size fields. Return a useful error when the requested project no longer exists.'],
      ['ui','client','Report totals',2,2,'frontend','Promise result','Display file count','The promise resolves with the summary. If the selection changed during processing, update only the report that requested this project.']
    ],[
      ['assets','run','Embeds'],['run','view','Loads'],['view','button','Shows'],['button','binding','Invokes','command'],
      ['binding','transport','Call'],['transport','summary','Dispatches'],['run','summary','Binds'],['data','summary','Metadata'],
      ['summary','result','Returns'],['result','ui','Resolves']
    ],[
      ['Start a bundled desktop app','assets run view button'],
      ['Call a bound Go method','button binding transport summary result ui'],
      ['Turn catalog records into totals','data summary result ui']
    ])

  view('qt-webengine','Qt','Qt WebEngine report viewer',
    'Embed a Chromium report in a Qt Widgets application. Follow a page load through the browser profile and renderer, then handle a navigation from the native toolbar.',
    [['Qt · WebEngine overview','https://doc.qt.io/qt-6/qtwebengine-overview.html']],[
      ['app','Qt Widgets application','Qt WebEngine Widgets supplies a browser view for a native application. The app builds its own controls around the page.'],
      ['web','Chromium rendering','Qt WebEngine delegates web content rendering and script execution to a separate process. The application still controls the surrounding desktop interface.']
    ],[
      ['window','system','Report window',0,0,'app','QMainWindow','Create browser area','A native main window contains a toolbar, a status indicator and a web view. The example uses Qt Widgets for the surrounding application.'],
      ['view','client','QWebEngineView',1,0,'app','Qt Widgets','Embed the report','The view is the visible widget. It displays the associated page and integrates web content with the native layout and focus handling.'],
      ['page','component','QWebEnginePage',2,0,'app','Page controller','Load approved URL','The page controls navigation and represents a web document. The application can handle page events and restrict where the viewer navigates.'],
      ['profile','store','Browser profile',2,1,'app','QWebEngineProfile','Choose storage policy','A profile groups settings and browser data shared by its pages. Choose an appropriate profile before constructing the page if reports need isolated browser state.'],
      ['toolbar','client','Native toolbar',0,1,'app','Qt action','Select another report','The toolbar identifies a permitted report. The host resolves the selection to a local resource or an approved web URL.'],
      ['load','gateway','Navigation policy',1,1,'app','Application rule','Check destination','The example limits the viewer to application reports. Handle unexpected destinations separately so they cannot silently replace the current report.'],
      ['process','service','Renderer process',3,0,'web','QtWebEngineProcess','Run page scripts','Qt WebEngine uses a helper process for web content. The native application remains responsible for its own UI and can respond to a renderer failure.'],
      ['chart','client','Report chart',3,1,'web','HTML and CSS','Display totals','The page uses its own layout and scripts to show the report. Native status controls around the view can report loading progress independently.'],
      ['done','broker','Load event',3,2,'','loadFinished','Report success flag','The host can react to loadFinished and inspect its success flag. A dynamic chart may still need an application-specific ready signal after the document loads.'],
      ['status','client','Status indicator',2,2,'','Qt signal and slot','Ready or retry','The native status indicator shows whether the page loaded. A failure can offer a retry action without discarding the other application panels.']
    ],[
      ['window','view','Embeds'],['view','page','Uses'],['profile','page','Configures'],['toolbar','load','Report ID'],
      ['load','page','Approved URL'],['page','process','Loads'],['process','chart','Renders'],
      ['chart','done','Page load','event'],['done','status','Signal','event']
    ],[
      ['Load a report in a native window','window view page process chart done status'],
      ['Navigate from a Qt action','toolbar load page process chart'],
      ['Choose a report storage policy','profile page process']
    ])

  view('flutter-desktop','Flutter','Flutter desktop rendering',
    'Follow a native file selection into Dart state and the next rendered frame. Locate the desktop runner, platform channel, widget tree and rendering engine.',
    [['Flutter · Architectural overview','https://docs.flutter.dev/resources/architectural-overview']],[
      ['native','Desktop host','The desktop runner embeds Flutter in a native window. A plugin implements platform-specific operations such as selecting a local document.'],
      ['dart','Dart application and framework','The Dart application describes the interface with widgets. Flutter maintains element and render object trees across successive builds.'],
      ['engine','Flutter engine','The engine receives scene descriptions from the framework and uses a graphics backend to draw them into the platform surface.']
    ],[
      ['runner','system','Desktop runner',0,0,'native','Native embedder','Create host window','The platform-specific desktop application creates the native window and initializes the Flutter engine. The embedder supplies a rendering surface and routes operating system events.'],
      ['plugin','component','File picker plugin',1,0,'native','Native handler','Open system dialog','A registered platform handler receives a request from Dart. Its native implementation presents the OS file chooser and returns a selection or cancellation.'],
      ['channel','gateway','Platform channel',2,0,'dart','MethodChannel','Request a file','The example uses a named method channel and a shared message codec. The asynchronous call lets the application keep responding while the user chooses a file.'],
      ['open','client','Import button',3,0,'dart','Dart callback','Start a selection','The button callback requests a file through a desktop plugin. Keep the pending state visible and handle cancellation as a normal result.'],
      ['future','component','Selection result',1,1,'','Dart Future','Read selected name','The channel completes the waiting Future with the native response. Check whether the owning state is still mounted before changing its visible data.'],
      ['state','store','Widget state',2,1,'dart','setState','Remember file name','Update the selected file name inside setState. Flutter schedules work for the affected subtree and can reuse elements that still match.'],
      ['tree','component','Widget build',3,1,'dart','Widget and element','Describe the label','The build method returns the new configuration for the file label. Existing elements reconcile changes and update the underlying render objects.'],
      ['layout','component','Layout and paint',3,2,'dart','Render objects','Measure and draw','Constraints flow down the render tree and sizes flow back. Painting records drawing operations that contribute to the composited scene.'],
      ['scene','component','Composited scene',2,2,'dart','Layer tree','Submit the frame','Flutter combines the visual layers into a scene for the engine. Unchanged portions can often reuse prior layout or painting work.'],
      ['raster','service','Rasterization',1,2,'engine','Graphics backend','Produce pixels','The engine rasterizes the submitted scene using the selected graphics backend. Rendering choices can vary by operating system and configuration.'],
      ['surface','client','Desktop surface',0,2,'engine','Window output','Display the file name','Present the completed frame on the surface provided by the desktop embedder. The file selection is now visible in the application window.']
    ],[
      ['runner','plugin','Registers'],['open','channel','Invoke','command'],['channel','plugin','Request'],
      ['plugin','future','Selection'],['future','state','Updates'],['state','tree','Rebuilds'],['tree','layout','Configures'],
      ['layout','scene','Layers'],['scene','raster','Scene'],['raster','surface','Frame']
    ],[
      ['Choose a file using a platform plugin','open channel plugin future state'],
      ['Render the new file label','state tree layout scene raster surface'],
      ['Connect a native callback to Dart','runner plugin future']
    ])

  view('avalonia','Avalonia','Avalonia desktop search with MVVM',
    'Build a cross-platform desktop search view in XAML. Bind a search command and observable results, then prevent a slow response from replacing a newer query.',
    [['Avalonia · The MVVM pattern','https://docs.avaloniaui.net/docs/concepts/the-mvvm-pattern/']],[
      ['ui','Avalonia view','A XAML view binds to a view model exposed through its data context. It displays pending, successful and empty states.'],
      ['vm','View model','The example keeps search state and command behavior in the view model so a test can supply a predictable search service.'],
      ['data','Search service','The repository and index are application design choices. The view and view model consume a simple asynchronous search contract.']
    ],[
      ['input','client','Search box',0,0,'ui','XAML TextBox','Type “diagram”','The TextBox binds its Text to the query property. This example updates the source as the user types so the command can react to an empty query.'],
      ['query','component','Query property',1,0,'vm','Two-way binding','Hold the search text','The view model raises property change notifications when Query changes. Clearing the text also clears any obsolete empty-state message.'],
      ['command','interface','Search command',2,0,'vm','ICommand','Capture a request ID','The command snapshots the query and increments a request number. The example cancels the previous search when another one starts.'],
      ['button','client','Search action',0,1,'ui','Button','Run the command','The button binds to the same search command that a keyboard action can invoke. The command can disable itself when the query is empty.'],
      ['trigger','component','Command binding',1,1,'vm','DataContext','Resolve Search','The binding looks up the command on the current view model. The action can be exercised in a test without constructing the window.'],
      ['service','service','Search service',3,0,'data','C# async method','Find matching titles','The service accepts the captured query and a cancellation token. It returns matching document summaries for the view model to present.'],
      ['index','store','Document index',4,0,'data','Local catalog','Match normalized text','This example stores a title and stable document ID for each indexed file. Matching the normalized text preserves the original title for display.'],
      ['response','component','Search response',3,1,'data','Document summaries','Return matching IDs','The search task may finish out of order. Associate each completion with its original request number even when cancellation is supported.'],
      ['latest','gateway','Latest request',2,1,'vm','Request number','Ignore stale results','Compare the completing request with the current request ID before changing the view model. A slow previous request then cannot overwrite newer results.'],
      ['collection','store','Result rows',2,2,'vm','ObservableCollection','Update visible rows','Apply the current results on the UI thread. Observable collection changes update the list, and a separate property can describe an empty result.'],
      ['binding','component','Items binding',1,2,'vm','ItemsSource','Notify the view','The ListBox binds its ItemsSource to the result rows. Each item template shows the title and retains a stable ID for the open action.'],
      ['list','client','Results list',0,2,'ui','XAML ListBox','Show current matches','The list displays only the accepted search response. A user can select a result without the view knowing how the index was queried.']
    ],[
      ['input','query','Text'],['query','command','Query'],['button','trigger','Click','event'],['trigger','command','Executes'],
      ['command','service','Search'],['index','service','Matches'],['service','response','Completes'],
      ['response','latest','Request ID'],['latest','collection','Current'],['collection','binding','Changes','event'],['binding','list','Rows']
    ],[
      ['Search from a text field','input query command service response latest collection binding list'],
      ['Invoke the command from a button','button trigger command service'],
      ['Accept only the latest response','response latest collection binding list']
    ])

  view('javafx-webview','OpenJFX','JavaFX WebView document preview',
    'Embed local HTML help in a JavaFX desktop app. Observe the WebEngine loading worker, use the finished document and recover when a page cannot load.',
    [['OpenJFX · WebEngine','https://openjfx.io/javadoc/21/javafx.web/javafx/scene/web/WebEngine.html']],[
      ['fx','JavaFX application thread','Create and use the WebView, WebEngine and related DOM objects on the JavaFX application thread. Keep unrelated long-running work off that thread.'],
      ['loading','Load lifecycle','Loading proceeds asynchronously. Observe the worker state to decide when the application can safely use the new document.']
    ],[
      ['app','system','Help window',0,0,'fx','JavaFX Stage','Show local help','The desktop window has a native navigation list and an embedded HTML preview. The app ships with an approved set of help pages.'],
      ['view','client','WebView',1,0,'fx','Scene graph node','Display HTML','Add the WebView to the scene graph and size it with the surrounding layout. Each view provides the engine responsible for its content.'],
      ['engine','component','WebEngine',2,0,'fx','getEngine()','Load chosen page','Attach a state listener to the load worker before calling load. The load call begins asynchronous work and returns before the document is ready.'],
      ['worker','service','Loading worker',3,0,'loading','getLoadWorker()','Observe state','The worker exposes progress, state and any loading exception. A new navigation can cancel an earlier load, so update the UI for the active page.'],
      ['failed','component','Load failed',4,0,'loading','FAILED','Offer local fallback','Show a friendly failure message and a way to return to the help index. Keep technical exception details separate from the displayed help content.'],
      ['complete','broker','Load succeeded',3,1,'loading','SUCCEEDED','Document available','Only after successful loading does the example read the DOM for the current page. A failed or canceled load takes a different path.'],
      ['document','store','Page document',2,1,'fx','W3C DOM','Read heading nodes','Read the loaded document and find the headings of the current help page. Discard old DOM references after navigating to another document.'],
      ['headings','component','Heading list',1,1,'fx','Section titles','Build a local outline','Extract the visible heading text and its anchor for each section. Store plain title strings in the native outline model.'],
      ['outline','client','Contents sidebar',0,1,'fx','JavaFX ListView','Display the outline','The native list now reflects the sections in the embedded document. Clear the previous outline when a different help page starts loading.']
    ],[
      ['app','view','Embeds'],['view','engine','Gets engine'],['engine','worker','Loads'],
      ['worker','failed','Failure','event'],['worker','complete','Success','event'],['complete','document','Read DOM'],
      ['document','headings','Extracts'],['headings','outline','Lists']
    ],[
      ['Build a contents list from local HTML','app view engine worker complete document headings outline'],
      ['Offer a fallback on load failure','engine worker failed']
    ])

  return series
}
