// Small, original applications make the boundaries between each web UI and
// native host explicit. Arrows trace one operation or lifecycle event.
export function addHosts(register){
  function view(id,author,title,description,refs,boundaries,nodes,wires,paths){
    register(id,'Desktop',author,title,description,refs,({add,lines})=>{
      for(const [key,name,notes] of boundaries)add(key,'boundary',name,0,0,'','','',notes)
      for(const row of nodes)add(...row)
      lines(...wires)
    },'architecture',{paths})
  }

  view('nwjs','NW.js','NW.js · Local palette editor',
    'Trace a JSON palette through Chromium and Node.js in an NW.js desktop app. The example uses separate JavaScript contexts and a CommonJS module to load colors from disk.',
    [['NW.js · JavaScript contexts','https://docs.nwjs.io/For%20Users/Advanced/JavaScript%20Contexts%20in%20NW.js/'],
      ['NW.js · Manifest format','https://docs.nwjs.io/References/Manifest%20Format/']],[
      ['web','Page context','The document owns DOM nodes, event listeners and the current selection. The example uses a packaged page with Node support enabled.'],
      ['node','Node context','The CommonJS module has its own global object and constructors. This is a JavaScript context boundary inside the application. In this example, a direct call crosses the boundary within one renderer process.']
    ],[
      ['manifest','external','App manifest',0,0,'','package.json','main = index.html','NW.js reads the main field to choose the initial page. The window settings specify the initial title and dimensions of this palette editor.'],
      ['window','system','NW.js window',1,0,'web','Chromium','Open index.html','Load the packaged HTML and its scripts. The page registers an Open palette action and obtains the readPalette function from a local module.'],
      ['load','component','Module loader',2,0,'web','require()','Load palette.cjs','This page imports a CommonJS module. With separate contexts, a function exported by the module continues to execute in its defining Node context.'],
      ['module','component','Palette module',3,0,'node','CommonJS','Export readPalette','Keep file access and color validation in one module. Its public operation accepts a palette key and returns a promise for JSON text.'],
      ['designer','person','Designer',0,1,'','','Choose Harbor','The designer opens the saved Harbor palette. This request is for one named palette from the application library.'],
      ['picker','client','Palette picker',1,1,'web','HTML select','Selected key = harbor','The displayed name can change with the language of the UI. The library lookup uses the stable key harbor.'],
      ['request','gateway','Load palette',2,1,'web','Module function','Pass the selected key','Call readPalette with a string. The application exchanges primitive values to avoid relying on cross-context instanceof checks for arrays or objects.'],
      ['read','service','File reader',3,1,'node','node:fs/promises','Read harbor.json','Resolve the known key to a file in the palette directory. Await readFile with UTF-8 decoding so the parser receives text directly.'],
      ['file','external','Palette file',4,1,'','Local disk','harbor.json','A small JSON document stores the display name and ordered color values. Duplicated colors are allowed because the positions correspond to design roles.'],
      ['validate','component','Color validator',3,2,'node','JSON.parse','Check color values','Check that every swatch has a name and a six-digit RGB color. Return JSON text for the accepted values or reject the operation with a readable error.'],
      ['parse','component','Page model',2,2,'web','JSON.parse','Build page objects','Parse the validated text in the page context. The resulting array uses the same constructors as the UI code that edits the swatches.'],
      ['swatches','client','Swatch grid',1,2,'web','DOM','Paint the palette','The grid displays each color with its name and hex value. It keeps the previous palette visible if a later read fails.']
    ],[
      ['manifest','window','Launches'],['window','load','Imports'],['load','module','Resolves'],['module','read','Provides'],
      ['designer','picker','Selects'],['picker','request','Key'],['request','read','Calls','command'],['read','file','Opens'],
      ['file','validate','UTF-8 text'],['validate','parse','JSON text'],['parse','swatches','Renders']
    ],[
      ['Open the Harbor palette','designer picker request read file validate parse swatches'],
      ['Load the Node module at startup','manifest window load module read']
    ])

  view('neutralino','Neutralinojs','Neutralinojs · Directory browser',
    'Build a small file browser with a system webview and Neutralinojs. Follow the client library across a local WebSocket to a native directory listing, then compare startup and file access.',
    [['Neutralinojs · Architecture','https://neutralino.js.org/docs/contributing/architecture/'],
      ['Neutralinojs · File system','https://neutralino.js.org/docs/api/filesystem/']],[
      ['page','System webview','The page uses the Neutralino client library. Its ready event enables directory navigation after initialization.'],
      ['runtime','Neutralino runtime','In window mode the application runs in a native webview. A local server supplies application resources and handles native API messages.']
    ],[
      ['config','external','App settings',4,0,'runtime','neutralino.config.json','Window mode','The settings identify the local application entry point and the native APIs used by the browser. The example needs filesystem.readDirectory.'],
      ['server','service','Resource server',3,0,'runtime','Local HTTP','Serve packaged assets','Supply the HTML, CSS and client library from the application resources. The initial page load and subsequent file operations use different channels.'],
      ['init','component','Client startup',2,0,'page','Neutralino.init()','Initialize the library','Register a handler for the ready event and initialize the client. The library manages the connection used for native API calls.'],
      ['ready','component','Ready event',1,0,'page','Client events','Enable folder actions','The folder tree waits for the runtime connection before loading its first directory. During startup it shows a loading indicator.'],
      ['user','person','Archivist',0,1,'','','Choose a folder','An archivist selects the April folder in a local collection. The list needs entry names and types, without opening each file.'],
      ['tree','client','Folder tree',1,1,'page','HTML and JS','Open April','Store the selected folder and a view revision. Clicking a second folder while the first is loading makes the first revision obsolete.'],
      ['api','gateway','Directory call',2,1,'page','Neutralino API','readDirectory(path)','Neutralino.filesystem.readDirectory takes the directory path. The client exposes the eventual list through a promise.'],
      ['bridge','gateway','Native API bridge',3,1,'runtime','WebSocket','Dispatch a request','The client sends a local message for filesystem.readDirectory. The bridge associates the native result with the original pending request.'],
      ['scan','service','Directory reader',4,1,'runtime','Native filesystem','Enumerate April','Read the immediate contents of the directory. Distinguish a missing folder or failed read from a successful empty listing.'],
      ['result','component','Entry list',4,2,'runtime','Directory entries','Names and types','Each successful entry describes a name and type such as FILE or DIRECTORY. Resolve additional metadata separately when the user requests it.'],
      ['response','gateway','API response',3,2,'runtime','WebSocket','Reply to the client','Return the listing to the client library in a native API response. The application receives the result for this specific folder request.'],
      ['order','component','View revision',2,2,'page','Promise result','Ignore old listings','Compare the original view revision with the active folder. Sort the matching entries with directories first, leaving obsolete results out of the list.'],
      ['list','client','Folder contents',1,2,'page','DOM','Render visible rows','Show each entry with a folder or document icon. Opening a subdirectory starts a fresh read for its path.'],
      ['error','external','Read failure',5,1,'','File system error','Folder unavailable','Show the failed folder name and a retry action. Keep the last successful listing marked as out of date until a new request succeeds.']
    ],[
      ['config','server','Configures'],['server','init','Page assets'],['init','ready','Connected','event'],['ready','tree','Enables'],
      ['user','tree','Selects'],['tree','api','Folder path'],['api','bridge','Request','command'],['bridge','scan','Invokes','command'],
      ['scan','result','Entries'],['result','response','Listing'],['response','order','Resolves'],['order','list','Refreshes'],
      ['scan','error','Read failed','event']
    ],[
      ['Browse a folder','user tree api bridge scan result response order list'],
      ['Start the webview client','config server init ready tree'],
      ['Handle an unavailable directory','tree api bridge scan error']
    ])

  view('cef','Chromium Embedded Framework','CEF · Frame messaging in C++',
    'Trace a document lookup between a V8 binding and a C++ host using Chromium Embedded Framework process messages. Explore what changes when navigation releases the original JavaScript context.',
    [['CEF · General usage','https://chromiumembedded.github.io/cef/general_usage']],[
      ['renderer','Renderer process','The frame has a V8 context in the renderer. The host extension uses CEF callbacks to install a binding and associate its pending work with that context.'],
      ['browser','Browser process','In this design the native C++ application owns the open document index. It returns compact lookup results to the renderer that requested them.']
    ],[
      ['writer','person','Writer',0,0,'','','Choose a reference','A writer selects a citation in a local document. The application needs a title stored in the native reference catalog.'],
      ['page','client','Citation panel',1,0,'renderer','JavaScript','Request reference 42','The panel calls a function supplied by the embedding application. It remembers which citation the writer wants to preview.'],
      ['v8','gateway','V8 binding',2,0,'renderer','CefV8Handler','Create request 17','Install the JavaScript binding when the context is created. For this call, store the callback under request 17 together with its originating context.'],
      ['send','component','Request message',3,0,'renderer','CefProcessMessage','Reference 42, call 17','Encode the lookup as a named message with primitive arguments. CefFrame::SendProcessMessage targets PID_BROWSER for this request.'],
      ['receive','gateway','Message handler',4,0,'browser','CefClient','Read the request','OnProcessMessageReceived receives the source frame and message. The application reads the reference ID, request ID and requested operation.'],
      ['release','component','Context released',1,1,'renderer','OnContextReleased','Discard callbacks','Navigation can destroy the page while the host is looking up the title. Remove pending entries for the old V8 context when CEF reports its release.'],
      ['pending','store','Pending calls',2,1,'renderer','Context and ID','Find request 17','Use the context identity as well as the request number. If the callback is missing or the context has been released, discard the reply.'],
      ['reply','gateway','Reply handler',3,1,'renderer','Render handler','Decode the title','CefRenderProcessHandler receives the process message. Decode the reply and look up its callback on the renderer thread.'],
      ['catalog','store','Reference index',4,1,'browser','C++ map','ID → title','This example keeps a small in-memory title map in the host. A disk-backed implementation could complete the lookup asynchronously.'],
      ['discard','component','Obsolete reply',1,2,'renderer','Context check','Skip the update','The previous document can no longer display the title. Ignoring its reply prevents a newly loaded document from showing the previous selection.'],
      ['preview','client','Citation title',2,2,'renderer','JavaScript callback','Show the result','Invoke the saved callback in its live V8 context, display the matching title and release the pending entry.'],
      ['return','component','Response message',4,2,'browser','CefProcessMessage','Title, call 17','Send a named reply through the originating frame to PID_RENDERER. The request ID identifies the application operation when several lookups are pending.']
    ],[
      ['writer','page','Selects'],['page','v8','Lookup','command'],['v8','send','Arguments'],['send','receive','To browser','data','CEF IPC'],
      ['receive','catalog','Finds title'],['catalog','return','Title'],['return','reply','To renderer','data','CEF IPC'],
      ['reply','pending','Request ID'],['pending','preview','Live'],['page','release','Navigates','event'],
      ['release','pending','Clears'],['pending','discard','Expired']
    ],[
      ['Resolve a reference through CEF','writer page v8 send receive catalog return reply pending preview'],
      ['Cancel pending callbacks on navigation','page release pending discard'],
      ['Ignore a late process message','return reply pending discard']
    ])

  view('cefsharp','CefSharp','CefSharp · Chart and WPF inspector',
    'Host a Chromium chart inside a C# desktop application. Follow a selected chart point into a WPF inspector, then follow a selection from the native table back to the chart.',
    [['CefSharp · General usage','https://github.com/cefsharp/CefSharp/wiki/General-Usage']],[
      ['web','Chromium page','The renderer owns the chart and its JavaScript event listeners. The chart and WPF grid share a sample ID to keep the selection consistent across sorting.'],
      ['native','WPF application','The .NET host embeds a ChromiumWebBrowser control and updates its WPF view model on the dispatcher thread.']
    ],[
      ['analyst','person','Analyst',0,0,'','','Pick a sample','The analyst selects one temperature reading on a time series. Sample 82 remains the same reading even when the native table is sorted differently.'],
      ['plot','client','Time series',1,0,'web','Chromium','Point 82 selected','A chart click produces a small selection message. The original measurements live in the host model, so the page sends only a sample identifier.'],
      ['post','gateway','JavaScript bridge',2,0,'web','CefSharp','PostMessage','CefSharp.PostMessage forwards a message from JavaScript to the host. The chart includes an event kind and sample ID in its payload.'],
      ['event','gateway','Browser control',3,0,'native','CefSharp.Wpf','Selection event','The ChromiumWebBrowser control raises JavascriptMessageReceived. The handler accepts the expected selection shape and extracts the sample identifier.'],
      ['dispatch','component','UI dispatcher',4,0,'native','Dispatcher','Schedule UI change','Queue the WPF update with Dispatcher.BeginInvoke so the bound controls are changed on their owning thread.'],
      ['sample','client','Inspector panel',4,1,'native','WPF binding','Show reading details','Resolve the sample against the loaded data set and expose its timestamp, value and unit through the current selection binding.'],
      ['table','client','Native table',4,2,'native','WPF DataGrid','Move to sample 83','A user selection changes the active sample ID. Track the source of each change so a programmatic selection cannot bounce indefinitely between controls.'],
      ['command','component','Chart command',3,2,'native','C#','Select sample 83','Use a fixed JavaScript function name and pass the numeric sample ID as its argument. Only issue the command once the chart is initialized.'],
      ['script','gateway','Script invocation',2,2,'web','JavaScript','highlightSample(83)','The host uses ExecuteScriptAsync to invoke the page function. The UI can send a separate acknowledgement if confirmation is important.'],
      ['cursor','client','Chart marker',1,2,'web','Chart state','Move the highlight','Locate the plotted sample by ID and redraw its marker. Programmatic highlights stay separate from the click handler that posts user selections.']
    ],[
      ['analyst','plot','Clicks'],['plot','post','Point ID'],['post','event','Posts','event'],
      ['event','dispatch','Queues'],['dispatch','sample','Updates'],['sample','table','Selection'],
      ['table','command','Next row','event'],['command','script','Invokes','command'],['script','cursor','Highlights']
    ],[
      ['Inspect a plotted reading in WPF','analyst plot post event dispatch sample table'],
      ['Move the marker from the native table','table command script cursor']
    ])

  view('photino','Photino.NET','Photino.NET · Recipe calculator',
    'Run a web recipe form in a native .NET window. Follow a change to the serving count through Photino string messages, C# quantity rules and the corresponding UI response.',
    [['Photino · Documentation','https://docs.tryphotino.io/'],
      ['Photino.NET · Host API','https://github.com/tryphotino/photino.NET']],[
      ['view','System webview','The web layer displays the recipe and communicates through the window.external API injected into the embedded page.'],
      ['native','Photino.NET host','The desktop application creates the native window and owns the C# recipe model. The string message format is an application decision.']
    ],[
      ['start','system','Window setup',4,0,'native','PhotinoWindow','Create the host','Register the web message handler before loading the local UI. The host can then wait for the user to close the window.'],
      ['load','component','Page loader',3,0,'native','Load()','Load index.html','Load the packaged recipe form in the platform webview. Keep the form and its static resources available together.'],
      ['listen','gateway','Result listener',2,0,'view','window.external','receiveMessage','Register a callback with window.external.receiveMessage before enabling the form. It decodes the host response and matches its request ID.'],
      ['ready','client','Recipe form',1,0,'view','HTML inputs','Four servings','The starting recipe makes four portions. Keep editable serving count and computed ingredient amounts in distinct fields.'],
      ['cook','person','Cook',0,1,'','','Choose six servings','The cook wants six portions from a four-serving recipe. A 200 g flour quantity should become 300 g.'],
      ['change','component','Portion change',1,1,'view','JavaScript','Request six portions','Create a scale request containing recipe ID, desired count and an incrementing edit number. Multiple edits can occur before a result returns.'],
      ['send','gateway','Web message',2,1,'view','window.external','sendMessage','Serialize the request as JSON text and pass it to window.external.sendMessage. Values cross the Photino boundary as a string.'],
      ['handler','gateway','Message handler',3,1,'native','C# callback','Decode scale request','A callback registered with RegisterWebMessageReceivedHandler reads the string, decodes the request and checks that the portion count is a positive integer.'],
      ['scale','service','Quantity rules',4,1,'native','C# decimal','Multiply by 6 ÷ 4','Recalculate every quantity from the original recipe to avoid accumulated rounding. The example uses decimal arithmetic and rounds for display at the end.'],
      ['answer','component','Scaled recipe',4,2,'native','JSON response','300 g flour','Return the ingredient amounts, units and original edit number together. The page can discard a response for an older edit.'],
      ['reply','gateway','Host message',3,2,'native','SendWebMessage','Send JSON text','Serialize the response once and send it to the webview with SendWebMessage. The page listener handles the resulting string.'],
      ['accept','component','Match edit',2,2,'view','Result callback','Check edit number','The previously installed listener parses the result and compares the edit number with the latest requested count before updating the recipe.'],
      ['amounts','client','Ingredient list',1,2,'view','DOM','Show new amounts','Display the new amount next to each ingredient, preserving its original unit and the order used in the instructions.']
    ],[
      ['start','load','Creates'],['load','listen','Page scripts'],['listen','ready','Enables'],
      ['cook','change','Edits'],['ready','change','Input'],['change','send','Scale request'],['send','handler','Text','command'],
      ['handler','scale','Six portions'],['scale','answer','Amounts'],['answer','reply','Encodes'],
      ['reply','accept','Response','event'],['accept','amounts','Renders']
    ],[
      ['Scale a four-serving recipe to six','cook change send handler scale answer reply accept amounts'],
      ['Install the response listener','start load listen ready change']
    ])

  view('pywebview','pywebview','pywebview · Python run analyzer',
    'Connect a JavaScript dashboard to a Python object with pywebview. Follow a CSV summary from a promise through a Python method, then handle a stale selection or an exception.',
    [['pywebview · Python and JavaScript bridge','https://pywebview.flowrl.com/guide/interdomain.html']],[
      ['web','Embedded web UI','The dashboard waits for the pywebview bridge to be ready and tracks the latest selected run while earlier calculations finish.'],
      ['python','Python application','The application exposes a narrow Python object to the page. Exposed functions can run in separate threads, so this example keeps each calculation local to one invocation.']
    ],[
      ['api','class','Run API',4,0,'python','Python object','summarize(run_id)','The public method accepts a run ID from the dashboard. The implementation uses independent local variables for the sum and count in each request.'],
      ['window','system','Window setup',3,0,'python','webview.create_window','Attach js_api','Pass the API object as js_api while creating the window. Start the GUI loop with webview.start() on the main thread.'],
      ['ready','gateway','Bridge ready',2,0,'web','pywebviewready','Enable API calls','Listen for the pywebviewready event because the DOM may finish loading before the Python bridge is available to the page.'],
      ['user','person','Researcher',0,1,'','','Choose run 16','The researcher compares a series of measurement runs. A second selection can arrive before Python finishes reading the first file.'],
      ['selector','client','Run selector',1,1,'web','JavaScript','Select run 16','Capture the selected ID with each request. When a result arrives the application can check that it still describes the visible run.'],
      ['call','gateway','Promise call',2,1,'web','pywebview.api','summarize(16)','Call window.pywebview.api.summarize(16). The JavaScript code receives a promise and leaves the rest of the dashboard interactive.'],
      ['method','component','Run lookup',3,1,'python','Python method','Resolve run ID','Use the run catalog to locate the selected measurement file. Raise a descriptive exception if a run is missing.'],
      ['csv','store','Run readings',4,1,'python','CSV file','run-16.csv','Read numeric values from the expected column with csv.DictReader. Stream over the rows to calculate the mean without passing the full data set to JavaScript.'],
      ['errors','component','Load error',3,2,'python','Python exception','Missing run','An exception in the exposed method rejects the corresponding JavaScript promise. The UI can show a retry option for the affected run.'],
      ['mean','service','Run summary',4,2,'python','Python dictionary','Mean, count, run ID','Divide the total by the number of valid samples, handling zero samples separately. Return a JSON-compatible dictionary with the count and run ID.'],
      ['result','gateway','Promise result',4,3,'python','pywebview bridge','Serialize summary','Only the summary crosses the bridge. Return Python strings, numbers, dictionaries and lists for straightforward conversion into JavaScript values.'],
      ['check','component','Selection check',2,3,'web','Promise handlers','Compare run IDs','Apply the latest successful summary or show a rejected request for the active run. Ignore outdated outcomes so a late reply cannot replace the current display.'],
      ['chart','client','Run summary card',1,3,'web','DOM','Show mean and count','Render the mean with its measurement unit and the number of samples used. A zero count displays an empty state without a numeric mean.']
    ],[
      ['api','window','Exposes'],['window','ready','Initializes','event'],['ready','call','Enables'],
      ['user','selector','Selects'],['selector','call','Run ID'],['call','method','Invokes','command'],
      ['method','csv','Opens'],['csv','mean','Samples'],['mean','result','Dictionary'],['result','check','Resolves'],
      ['method','errors','Missing'],['errors','check','Rejects','event'],['check','chart','Updates']
    ],[
      ['Compute a run summary','user selector call method csv mean result check chart'],
      ['Handle a missing run','selector call method errors check'],
      ['Expose the Python API','api window ready call']
    ])

  view('webkitgtk','WebKitGTK','WebKitGTK · Help viewer lifecycle',
    'Embed a WebKitWebView in a Linux GTK help application. Trace document navigation through load signals, distinguish failure from completion and handle a terminated web process.',
    [['WebKitGTK · WebKitWebView','https://webkitgtk.org/reference/webkitgtk/stable/class.WebView.html']],[
      ['shell','GTK application','The GTK window owns the help topic list, embedded webview widget, loading indicator and retry controls. The view signals keep these controls in sync.'],
      ['web','Web content','The web process renders the loaded document and runs its page scripts. The host can replace a failed navigation with a GTK error panel.']
    ],[
      ['user','person','Reader',0,0,'','','Choose a topic','The reader opens keyboard shortcuts in an embedded help window. The topic list belongs to the native GTK application.'],
      ['topics','client','Help topics',1,0,'shell','GTK list','Select Shortcuts','Map the topic ID to the URI for its documentation page. Keep the chosen topic in native state so Retry can request it again.'],
      ['view','gateway','WebKitWebView',2,0,'shell','WebKitGTK','Request the page','The GTK application uses webkit_web_view_load_uri to initiate navigation. The embedded widget provides signals for load changes, failure and web process termination.'],
      ['start','component','Load started',3,0,'shell','load-changed','Start the spinner','WEBKIT_LOAD_STARTED marks a new load. Clear the previous failure flag and show a busy indicator while the new navigation is pending.'],
      ['page','system','Help document',4,1,'web','WebKit','Render the topic','WebKit loads resources for the selected URI. The native application observes progress through the webview instead of polling the document.'],
      ['commit','component','Load committed',3,1,'shell','load-changed','Update the address','WEBKIT_LOAD_COMMITTED indicates that content for the main resource has started to arrive. Update the displayed URI after any redirects.'],
      ['finish','component','Load finished',2,1,'shell','load-changed','Stop the spinner','WEBKIT_LOAD_FINISHED can follow a failed load as well as a successful one. Clear the busy state and check the recorded outcome before presenting the page.'],
      ['content','client','Topic visible',1,1,'shell','GTK content area','Show Shortcuts','Show the help page after a successful load. The reader can keep navigating from the native list or use links within the topic.'],
      ['failure','component','Navigation error',3,2,'shell','load-failed','Record failure','The load-failed signal includes the URI and the error. This example handles the failure in the host, records the error and suppresses the default error page.'],
      ['retry','client','Recovery panel',2,3,'shell','GTK controls','Offer a retry','Keep the failed URI and an explanation in native controls. A user-initiated retry begins a new navigation with fresh state.'],
      ['exit','component','Process exit',4,3,'web','Web process','Unexpected termination','The web process can exit independently of an ordinary page load. The native webview emits web-process-terminated with a reason. The host can offer a reload.']
    ],[
      ['user','topics','Selects'],['topics','view','URI','command'],['view','start','Started','event'],['start','page','Loading'],
      ['page','commit','Commits','event'],['commit','finish','Completes','event'],['finish','content','Success'],
      ['page','failure','Failed','event'],['failure','finish','Ends load','event'],['finish','retry','Failed'],
      ['page','exit','Terminates','event'],['exit','retry','Signals host','event']
    ],[
      ['Load a help topic','user topics view start page commit finish content'],
      ['Distinguish failure from success','page failure finish retry'],
      ['Recover after web process termination','page exit retry']
    ])
}
