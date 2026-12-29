// Worked examples. Identifiers, timings, thresholds and incidents belong to
// these scenarios. Each named walk follows the arrows in the editable model.
export function addWorkflows(register){
  function view(id,author,title,description,groups,nodes,wires,paths,refs=[]){
    register(id,'Workflows',author,title,description,refs,({add,lines})=>{
      for(const [key,name,notes] of groups)add(key,'boundary',name,0,0,'','','',notes)
      for(const row of nodes)add(...row)
      lines(...wires)
    },'architecture',{paths})
  }
  checkout(view)
  releases(view)
  streaming(view)
  history(view)
  resilience(view)
  agents(view)
  return [
    [['checkout-saga','Checkout saga'],['transactional-outbox','Order commit'],['idempotent-consumer','Duplicate events'],['queue-recovery','Worker recovery']],
    [['requirements-traceability','Acceptance tests'],['gitops-delivery','GitOps delivery'],['canary-rollout','Canary release'],['distributed-tracing','Failure trace']],
    [['live-streaming','Live and replay'],['encoder-failover','Encoder failover']]
  ]
}

function agents(view){
  view('model-gateway','AI serving','Route a request through a model gateway',
    'Fit 8,400 tokens into a model context, then check a 1.5-second first-token deadline and a three-cent budget before falling back to another model.',
    [
      ['admit','Model selection','The gateway checks allowed models, required output features and token counts for the complete request. Prices and latency estimates are illustrative.'],
      ['serve','Request execution','The gateway may reroute once before delivering any output. A partial response has a different recovery path because another model could produce a conflicting continuation.']
    ],[
      ['prompt','client','Summarize report',0,0,'admit','Request G8','Text only · no tools','The client allows a maximum of 1,200 output tokens. The gateway includes instructions and message formatting when calculating input size.'],
      ['count','component','Context check',1,0,'admit','7,200 + 1,200','8,400 tokens needed','Measure the serialized request for each candidate tokenizer. For this example the three candidate counts are equal. Reserve the full output allowance before routing.'],
      ['small','end','Exclude small',1,1,'admit','8,192 limit','Short by 208 tokens','This model cannot fit the requested input and output together. The gateway preserves the full report and removes this model from the candidate list.'],
      ['pick','gateway','Model router',2,0,'admit','3¢ ceiling','First token ≤ 1.5 s','Filter for access and context length, then compare price ceilings and recent first-token latency. A and B qualify. A has a lower expected cost.'],
      ['primary','service','Model A',3,0,'serve','16k context','Estimated cost 2.0¢','Send the request with its deadline and a single attempt ID. Track whether any response has been forwarded and reserve enough budget for the configured output limit.'],
      ['normal','client','Stream from A',4,0,'serve','First token','Commit to model A','Once output reaches the user, continue with A. Record the chosen route and the time to first token for later policy evaluation.'],
      ['partial','end','Partial answer',5,0,'serve','Stream lost','Offer explicit retry','If the stream fails after output starts, preserve the partial result and surface the interruption. Starting a new generation requires a new visible request.'],
      ['error','class','A unavailable',3,1,'serve','No output yet','400 ms · at most 0.4¢','The provider reports a terminal pre-stream failure. Use a conservative charge bound for the failed attempt. An uncertain charge can rule out a second attempt.'],
      ['retry','decision','B fits?',2,1,'admit','Retry once','','After 400 ms and a possible 0.4¢ charge, 1,100 ms and 2.6¢ remain. Recheck context, health, feature support, latency and maximum cost for B.'],
      ['stop','end','Decline retry',1,2,'','Limit reached','Return unavailable','If B cannot meet the remaining budget or required features, return a retryable failure and the request ID. Avoid an unbounded chain of provider attempts.'],
      ['backup','service','Model B',2,2,'','32k context','900 ms · up to 2.4¢','The expected first token fits the remaining 1,100 ms. Set a hard deadline for the call and enforce the output allowance. A second failure ends the attempt.'],
      ['stream','gateway','Stream from B',3,2,'serve','First token','At 1,300 ms','In this run B produces its first token 900 ms after rerouting. Start streaming that response and expose the actual model identity to the caller.'],
      ['cost','store','Usage receipt',4,2,'serve','Request G8','Reconcile all attempts','Record each attempt ID, model version, latency and usage. In the fallback example the combined charge is at most 0.4¢ plus 2.4¢, or 2.8¢.']
    ],[
      ['prompt','count','Count tokens'],['count','small','Too long'],['count','pick','A and B fit'],
      ['pick','primary','Choose A','command'],['primary','normal','First token'],['normal','partial','Interrupted'],
      ['primary','error','No output'],['error','retry','Check limits'],['retry','stop','No'],['retry','backup','Yes','command'],
      ['backup','stream','First token'],['stream','cost','Usage','event'],['normal','cost','Usage','event']
    ],[
      ['Select the primary model','prompt count pick primary normal cost'],
      ['Exclude an undersized model','prompt count small'],
      ['Reroute within both budgets','pick primary error retry backup stream cost'],
      ['Stop when the budget is spent','primary error retry stop'],
      ['Handle a midstream disconnect','primary normal partial']
    ])

  view('agent-evaluation','Harness engineering','Evaluate a coding agent before release',
    'Compare two agent builds on 40 held-out tasks. Trace a failed score back to task K19, the candidate patch and a failing CSV test in an isolated evaluation workspace.',
    [
      ['eval','Evaluation workspace','Both versions receive identical repository snapshots, task prompts and tool limits. Runs use fresh worktrees and cannot publish to the production workspace.'],
      ['gate','Release review','The gate compares paired outcomes for each task. A reviewer can inspect raw evidence, reproduce a regression and decide which candidate to evaluate next.']
    ],[
      ['suite','store','Held-out tasks',0,1,'eval','Suite S6','40 coding tasks','Freeze the suite before comparing candidates. Keep the solution patches and hidden tests outside the agent workspace. K19 asks the agent to repair a CSV importer.'],
      ['fixture','component','Task fixture',1,1,'eval','K19 · revision 4','Clean repository','Restore the same source revision, dependencies and prompt for each variant. Record the harness revision, tool policy and resource limits in the run manifest.'],
      ['baseline','service','Baseline H6',1,0,'eval','Control worktree','Task K19','Give H6 the task and approved tools. Preserve its final patch and tool transcript under a run ID unique to the baseline.'],
      ['candidate','service','Candidate H7',1,2,'eval','Trial worktree','Task K19','Run H7 in a separate clean checkout with the same limits. The candidate cannot reuse files from H6 or read its output.'],
      ['testa','component','Test H6 patch',2,0,'eval','Fresh test runner','K19 passes','Apply the saved H6 patch to the clean base and run the external tests. The parser preserves an empty final field for the hidden input.'],
      ['testb','component','Test H7 patch',2,2,'eval','Fresh test runner','K19 fails','The hidden row contains a trailing comma. The assertion expected three fields and received two. Save the exact input and assertion in the evaluation report.'],
      ['evidence','bucket','Evidence archive',2,1,'eval','S6 · K19','Patch, test and log','Index artifacts by suite revision, task, variant and attempt. Retain the patch, environment manifest, runner exit code and failing test report for reproduction.'],
      ['paired','component','Paired scoring',3,1,'gate','40 tasks','H6 38/40 · H7 37/40','Repeat the paired run for the whole suite. Both builds miss the same two tasks, while H7 also fails K19. Record per-task changes alongside the totals.'],
      ['decide','decision','Regressions?',4,1,'gate','Gate','','Block any newly failing required case and investigate incomplete runs separately. The observed one-task drop sends H7 to review.'],
      ['review','person','Test reviewer',4,2,'gate','','Inspect K19','Open the H7 patch, failing assertion and baseline output. Reproduce the failure in the recorded environment before assigning the regression.'],
      ['repro','client','Replay report',3,2,'gate','S6 / K19 / H7','Expected 3 · got 2','The reviewer finds the change that discarded an empty final field. Keep H6 deployed and rerun a corrected candidate against the frozen suite.'],
      ['eligible','store','Approved build',4,0,'gate','If checks pass','Record tested version','For a candidate that passes the gate, record the exact agent, model configuration and harness versions. Promote only that immutable configuration.'],
      ['prod','system','Production agent',5,0,'','Separate runtime','Approved builds only','Production consumes an approved version reference. Test worktrees, private fixtures and model-generated candidate edits stay inside evaluation.']
    ],[
      ['suite','fixture','Select K19'],['fixture','baseline','Copy A'],['fixture','candidate','Copy B'],
      ['baseline','testa','H6 patch'],['candidate','testb','H7 patch'],['testa','evidence','Pass report'],['testb','evidence','Fail report'],
      ['evidence','paired','All tasks'],['paired','decide','Compare'],['decide','review','Yes · K19'],['review','repro','Reproduce'],
      ['decide','eligible','None'],['eligible','prod','Promote','command']
    ],[
      ['Trace the K19 regression','suite fixture candidate testb evidence paired decide review repro'],
      ['Compare the baseline patch','suite fixture baseline testa evidence paired decide review repro'],
      ['Promote a passing candidate','evidence paired decide eligible prod']
    ],['harness','agent'])

  view('tool-approval','Agent operations','Resume a tool call after human approval',
    'Let an agent read a draft directly. Require a reviewer for publishing, persist the exact proposed change and cancel a stale approval if the draft changes.',
    [
      ['request','Tool policy','Resolve the requesting identity and target document before choosing a route. The read and publish tools have separate permissions.'],
      ['review','Human approval','The agent can stop while waiting. Reviewers see the exact action and draft revision. A resumed worker must recheck the grant and current state.'],
      ['apply','Publication','One conditional transaction claims the authorized action, updates the published revision and records a durable result. Retries reuse that result.']
    ],[
      ['agent','service','Writing agent',0,0,'request','Session A5','Draft D9','The agent can request a draft read or propose publication. Resolve the user and document from the current workspace before evaluating either request.'],
      ['policy','decision','Read only?',1,0,'request','D9 scope','','An authorized read may proceed directly. For a publish request, check that the user may request publication and send the proposed revision to the approval workflow.'],
      ['read','gateway','Read tool',1,1,'request','Scoped read','D9 · revision 6','Fetch only the permitted draft and its revision. The tool has no permission to update publication state.'],
      ['preview','client','Draft preview',0,1,'request','Session A5','Return revision 6','Show the requested revision to the agent. A later publish request still needs an independent review of the proposed action.'],
      ['pending','store','Pending action',2,0,'review','Request P9','Publish D9 at v6','Persist the action ID, exact content revision, destination, requester and expiry. A restart can restore this pending handoff without asking the agent to propose it again.'],
      ['human','person','Document owner',3,0,'review','','Review publish diff','Compare revision 6 with the currently published draft and inspect the destination. Approval covers this action only. Rejection closes the request.'],
      ['grant','queue','Approved action',4,0,'review','P9 · D9 at v6','Expires in 15 minutes','Store the approval decision durably and deliver its action ID to a worker. Duplicated notifications must all refer to the same action.'],
      ['valid','decision','Still valid?',4,1,'review','Resume','','Recheck permission, cancellation, expiry, destination and draft revision. If P9 already completed, return its stored receipt before considering another execution.'],
      ['cancel','end','Stop publication',3,1,'review','No write','Record reason','Close rejected, cancelled, expired or superseded requests. A change to version 7 requires a fresh review of its actual content.'],
      ['lock','component','Claim P9',4,2,'apply','Conditional write','Approved → executing','Inside the transaction, lock the action and enforce the approval conditions again. A competing cancellation or execution cannot silently change the same grant.'],
      ['publish','store','Published draft',3,2,'apply','Document D9','Revision 6','Update the published reference only if the expected revision is still current. A failed precondition aborts the transaction and requires a new review.'],
      ['receipt','store','Action receipt',2,2,'apply','Commit P9','D9 · v6 published','Commit the action ID and published revision with the document update. A retried worker returns this result without repeating the mutation.'],
      ['handoff','client','Resume session',1,2,'','Session A5','Show action result','Read the receipt after a restart and attach it to the waiting session. The agent can report the exact published revision even when the initial response was lost.']
    ],[
      ['agent','policy','Request tool'],['policy','read','Read D9'],['read','preview','Return draft'],
      ['policy','pending','Publish'],['pending','human','Request review','event'],['human','grant','Approve','command'],
      ['human','cancel','Reject'],['grant','valid','Resume P9','event'],['valid','cancel','Stale or void'],
      ['valid','lock','Valid'],['lock','publish','Apply v6','command'],['publish','receipt','Commit'],['receipt','handoff','Return result']
    ],[
      ['Read a draft','agent policy read preview'],
      ['Resume an approved publication','agent policy pending human grant valid lock publish receipt handoff'],
      ['Reject a proposed change','policy pending human cancel'],
      ['Cancel an outdated approval','pending human grant valid cancel']
    ],['harness'])
}

function resilience(view){
  view('offline-sync','Desktop sync','Resolve an offline edit conflict',
    'Two devices rename the same task from version 12. Replay the laptop journal, compare both edits with the base and save a reviewed merge without losing a newer change.',
    [
      ['local','Offline laptop','The local database commits the visible edit and its pending journal entry together. Reopening the app preserves the user’s work and the original base version.'],
      ['remote','Online changes','The server enforces a version precondition and remembers the result of each applied operation. A rejected precondition returns the current version for reconciliation.'],
      ['merge','Three-way merge','Compare the original, local and remote values field by field. A new edit to the same field on both sides needs a choice when the resulting values differ.']
    ],[
      ['laptop','client','Laptop editor',0,0,'local','Task K7 · offline','Draft → Review','At version 12 the title is Draft. The laptop changes it to Review while offline and retains the base record for a later three-way comparison.'],
      ['journal','store','Change journal',1,0,'local','SQLite','M1 · base v12','Persist the patch and base snapshot in the same transaction as the local edit. A user-approved merge creates a replacement operation with a fresh ID.'],
      ['sender','service','Sync worker',2,0,'local','On reconnect','Replay in order','Send pending edits in order for K7. After an interrupted response, retry the same operation ID and payload until the service confirms an outcome.'],
      ['test','decision','Base current?',3,0,'remote','If-Match','','First look for a committed receipt for this operation. For a new operation, compare its base version to the current version atomically with the update.'],
      ['phone','device','Phone editor',4,0,'remote','K7 · online','Draft → Final','The phone has already committed the title Final as version 13. The laptop still has the previous base when it first reconnects.'],
      ['save','store','Task and receipt',4,1,'remote','Atomic write','M2 · version 14','Apply the merged title and store the result for M2 together. If the reply is lost, the same request returns this receipt without advancing the version again.'],
      ['read','gateway','Conflict reply',3,1,'remote','HTTP 412','K7 at version 13','The first operation M1 has a stale precondition. Return or fetch the current record with its version while keeping the laptop’s uncommitted changes.'],
      ['overlap','decision','Same field?',2,1,'merge','Two edits','','Check whether both sides changed a field differently relative to v12. Identical values can converge automatically. Treat update-versus-delete as a conflict.'],
      ['rebase','component','Rebase edit',1,1,'merge','New operation M2','Use base v13','Apply the accepted changes to the remote snapshot and replace M1 with M2 in one local transaction. Another intervening remote update will cause another comparison.'],
      ['manual','client','Conflict review',2,2,'merge','Title changed twice','Review or Final','Show the base title Draft alongside Review and Final. Keep the pending edit available if the user closes the screen without choosing a resolution.'],
      ['choose','person','Task owner',1,2,'merge','','Choose Final review','The owner combines the two titles as Final review. Preserve unrelated changes from the phone and record the choice before retrying.'],
      ['ack','component','Apply receipt',4,2,'','Laptop','Confirm M2 only','In a single local write, update the known server version and retire the acknowledged operation. Keep any later local edits queued.'],
      ['done','end','In sync',3,2,'','K7 · v14','Title · Final review','The resolved title is now part of the server history. The phone can pull version 14 using its normal change feed.']
    ],[
      ['laptop','journal','Save M1'],['journal','sender','Pending edit'],['sender','test','PATCH K7','command'],['phone','test','Server v13'],
      ['test','save','Matches'],['save','ack','Receipt'],['ack','done','Applied'],['test','read','Stale base'],['read','overlap','Compare'],
      ['overlap','manual','Conflict'],['manual','choose','Review'],['choose','rebase','Merged title'],['overlap','rebase','Disjoint'],
      ['rebase','journal','Replace M1']
    ],[
      ['Resolve two different titles','laptop journal sender test read overlap manual choose rebase journal sender test save ack done'],
      ['Merge disjoint fields automatically','phone test read overlap rebase journal sender test save ack done'],
      ['Apply a current edit','journal sender test save ack done']
    ])

  view('plugin-upgrade','Extension host','Upgrade a plug-in with a rollback path',
    'Load two versions of an export contract side by side. Test the new exporter on a copy, switch the command binding and recover if the first real export fails.',
    [
      ['stage','Compatibility checks','Staging uses an isolated host process with a private document copy. The trial cannot replace the active command binding or migrate shared settings.'],
      ['host','Running application','The application keeps both contract versions available. A registry update affects new calls while in-flight exports finish on the implementation they started with.']
    ],[
      ['package','bucket','Exporter v2',0,0,'stage','Plugin package','Needs Export API 2','The package manifest names a required contract version and the export command it implements. Keep the installed version intact during staging.'],
      ['compat','decision','API available?',1,0,'stage','Manifest','','Resolve the exact host contract and required capabilities before loading the candidate. A host that offers only API 1 leaves the original command unchanged.'],
      ['worker','service','Trial host',2,0,'stage','Isolated process','Load API 2 adapter','The host translates its internal document model into the API 2 request shape. Start the new exporter in a separate process with disposable settings.'],
      ['fixture','component','Contract tests',3,0,'stage','Copy of drawing D7','Check page count','Export a known three-page fixture. Verify that every page opens, the source is unchanged and cancellation releases the staging process.'],
      ['pass','decision','Checks pass?',4,0,'stage','Fixture D7','','A missing page, a crash or a timeout blocks activation. Save the fixture ID and diagnostic output for the extension author.'],
      ['legacy','service','Exporter v1',0,1,'host','Export API 1','Current binding','The incumbent receives API 1 requests. Keep its process and compatible settings available through the trial and the rollback window.'],
      ['keep','end','Keep v1',1,1,'host','Unchanged','Reject unsupported API','The candidate cannot activate on this host. Existing export commands continue using v1 and the user can inspect the compatibility reason.'],
      ['switch','store','Command registry',2,1,'host','export.document','v1 → v2','Atomically replace the active handler for new exports. Store the old binding and its settings generation so a failed activation can be reversed.'],
      ['activate','interface','Export API 2',3,1,'host','Host adapter','Bind tested version','Promote the exact package that passed the fixture test. The new adapter and the API 1 adapter coexist until the health check and old calls finish.'],
      ['blocked','end','Reject package',4,1,'host','Tests failed','Leave v1 active','Stop the isolated trial host and discard its private output. Preserve the active exporter and attach the failing fixture to the compatibility report.'],
      ['rollback','component','Restore binding',1,2,'host','Rollback','Route calls to v1','Restore the saved handler and settings generation only if the failed version is still current. Quarantine the faulty package and discard partial output.'],
      ['health','decision','Export valid?',2,2,'host','First use','','Write the first live export to a temporary file. Validate the output before publishing it. A failure returns a clear error without silently repeating an external operation.'],
      ['release','end','Keep v2',3,2,'host','Healthy','Drain old calls','Publish the verified result and retain v2 as the default. Retire the old implementation only after prior exports finish and the rollback window closes.'],
      ['restored','end','v1 restored',0,2,'host','Recovered','Offer a fresh export','Allow the user to retry against the old contract after confirming the destination. The source document remains intact.']
    ],[
      ['package','compat','Read manifest'],['compat','worker','API 2'],['compat','keep','Unsupported'],['keep','legacy','Use API 1'],
      ['worker','fixture','Run D7','command'],['fixture','pass','Verify'],['pass','blocked','Failed'],
      ['pass','activate','Passed'],['activate','switch','Bind v2','command'],['switch','health','Trial export'],
      ['health','release','Valid'],['health','rollback','Failed'],['rollback','restored','Restore v1'],['restored','legacy','Next call']
    ],[
      ['Promote the tested exporter','package compat worker fixture pass activate switch health release'],
      ['Keep v1 on an older host','package compat keep legacy'],
      ['Catch a broken fixture','worker fixture pass blocked'],
      ['Roll back a runtime failure','activate switch health rollback restored legacy']
    ])

  view('circuit-breaker','Service reliability','Probe a recovering dependency',
    'Open a circuit breaker after three timeouts in 30 seconds. Wait 20 seconds, admit a single probe and compare a successful recovery with another timeout.',
    [
      ['normal','Closed state','The breaker tracks a single dependency in one caller instance. A rolling time window counts qualifying failures and discards older samples.'],
      ['recover','Recovery states','Open requests skip the dependency. After the cooldown one caller obtains the half-open probe permit, while concurrent callers keep using the fallback.']
    ],[
      ['request','gateway','Catalog request',0,0,'normal','Book details','Fetch a cover image','The page can render with a placeholder cover. The caller applies this breaker only to the optional cover service and keeps the main catalog path independent.'],
      ['closed','service','Closed',1,0,'normal','Allow calls','Timeout after 300 ms','Forward requests while the circuit is closed. Enforce an individual deadline so slow calls eventually contribute a measurable outcome.'],
      ['count','component','Failure window',2,0,'recover','Rolling 30 s','Hits at 0, 8 and 17 s','Serve a placeholder on each timeout. After the first two, keep the circuit closed. The third within 30 seconds trips it. A legitimate missing image does not count toward this threshold.'],
      ['normalreply','end','Display image',0,1,'normal','Healthy','Use live cover','Return the cover immediately on success. A successful recovery probe can also satisfy the caller that obtained the permit.'],
      ['reset','component','Reset window',1,1,'normal','Probe passed','Clear old failures','A successful probe closes the circuit and clears the previous failure samples. A late outcome from an older probe generation cannot change the new state.'],
      ['open','step','Open',3,0,'recover','Trip at 17 s','Next probe at 37 s','The third timeout opens the breaker. Until the deadline, serve a placeholder immediately and avoid queuing requests behind the failing service.'],
      ['fallback','end','Placeholder',4,0,'recover','Fast fallback','Skip remote call','Return the local cover placeholder and count a fallback. These skipped calls do not extend the cooldown or add remote failures.'],
      ['timer','component','Cooldown',3,1,'recover','Wait 20 s','Use monotonic time','Use elapsed time for the deadline. The first request at or after 37 seconds can try to claim the probe permit.'],
      ['probe','decision','Probe OK?',2,1,'recover','Half-open','','Admit one request with an atomic permit and the same 300 ms deadline. A successful response resets the breaker. A timeout restarts the full cooldown.'],
      ['others','gateway','Concurrent calls',2,2,'','No permit','Use local fallback','Other callers arriving during the half-open test receive a fallback immediately. They neither start extra probes nor wait for a remote result.'],
      ['local','end','Local cover',3,2,'','No wait','Serve placeholder','This response has the same placeholder as the open state. Record probe contention separately so operators can distinguish it from dependency failures.']
    ],[
      ['request','closed','Fetch'],['closed','normalreply','Success'],['closed','count','Timeout'],['count','open','Third hit'],
      ['open','fallback','New calls'],['open','timer','Start wait'],['timer','probe','One permit'],['probe','open','Failed'],
      ['probe','reset','Healthy'],['reset','closed','Close'],['reset','normalreply','Use cover'],
      ['probe','others','Busy'],['others','local','Skip call']
    ],[
      ['Serve a healthy request','request closed normalreply'],
      ['Trip and fail fast','request closed count open fallback'],
      ['Close after a healthy probe','open timer probe reset closed normalreply'],
      ['Return the probe result','timer probe reset normalreply'],
      ['Reopen on another timeout','open timer probe open fallback'],
      ['Protect against concurrent probes','timer probe others local']
    ])
}

function streaming(view){
  view('live-streaming','Live video','Stream a live event and its replay',
    'Send a concert through two encoders. Publish a sliding playlist with live captions, keep a recording and deliver both live and on-demand video through one CDN.',
    [
      ['input','Redundant ingest','Both encoders receive the same program clock and run continuously. Monitoring covers the media timeline as well as process health.'],
      ['origin','Media delivery','The origin stores complete, immutable segments. A short moving playlist and a finalized recording can reference the same underlying bytes.']
    ],[
      ['source','device','Program feed',0,1,'','Stage mixer','Concert C9','The stage mixer supplies a single video program and its audio mix with common timecode. Redundant encoders still depend on this shared source.'],
      ['split','gateway','Feed splitter',1,1,'input','Clocked A/V','Two links','Send synchronized program feeds to both encoders. Monitor each link independently to isolate an encoder failure from a missing source.'],
      ['primary','device','Encoder A',1,0,'input','Primary','2 s keyframe interval','Produce aligned quality levels at each two-second boundary. Each rendition includes a media timestamp so the selector can detect repeated or missing frames.'],
      ['backup','device','Encoder B',1,2,'input','Hot standby','Same profile as A','Encode continuously on a separate host. Match the primary audio format, timescale and rendition boundaries for a clean handoff.'],
      ['monitor','component','Primary health',2,0,'input','Media clock','Check frame progress','Pass the primary stream while timestamps advance and audio stays in sync. A stalled stream can still have a connected transport.'],
      ['standby','component','Backup health',2,2,'input','Frame alignment','Check next boundary','Buffer enough standby media to verify the next complete interval. The selector can use B if A stalls and B covers the expected timestamps.'],
      ['select','gateway','Input selector',2,1,'input','Active A or B','One program timeline','Forward one source per interval. The next view follows a failed primary at segment 107 and the handoff to B.'],
      ['segments','bucket','Media segments',3,1,'origin','HLS packager','2 s · multiple rates','Package aligned renditions, write complete segments to the origin and confirm each write before exposing its URI. Serve live media from the same keys retained for replay.'],
      ['captions','service','Live captions',3,0,'origin','Timed text','Align cues to audio','Read the selected audio and its timestamps, then publish timed caption cues on the same timeline. Track the last complete cue interval for each language.'],
      ['window','class','Live playlist',4,0,'origin','HLS · 12 seconds','Segments 101–106','The live window references six complete two-second segments and a synchronized caption track. Advance the media sequence when the oldest interval leaves the window.'],
      ['archive','store','Recording index',3,2,'origin','Archive C9','All segment keys','Retain the complete ordered list of media keys and timestamps beyond the live window. Protect referenced media from short-term cleanup.'],
      ['replay','class','Replay playlist',4,2,'origin','Video on demand','Complete concert','After the final segment, verify the recording index and finish the on-demand playlist. The player can seek to intervals that left the live window long ago.'],
      ['cdn','gateway','Shared CDN',4,1,'origin','Edge cache','Live and replay URLs','Use short cache lifetimes for the moving manifest and longer lifetimes for immutable segments. Distinct playlist keys prevent replay clients from reading a live window.'],
      ['player','client','Video player',5,1,'','Adaptive bitrate','Join live or seek','Choose the live or replay playlist, select a bitrate and fetch timed media. A live player refreshes its playlist to discover the next segment.']
    ],[
      ['source','split','Program C9'],['split','primary','Link A'],['split','backup','Link B'],
      ['primary','monitor','A frames'],['backup','standby','B frames'],['monitor','select','Healthy A'],['standby','select','A stalled'],
      ['select','segments','Package'],['segments','captions','Audio clock'],['captions','window','Timed cues'],['segments','window','Ready keys'],
      ['segments','archive','Retain all'],['archive','replay','Finalize'],['segments','cdn','Media bytes'],
      ['window','cdn','Live index'],['replay','cdn','Replay index'],['cdn','player','Deliver']
    ],[
      ['Join the live concert','source split primary monitor select segments window cdn player'],
      ['Continue on encoder B','split backup standby select segments cdn player'],
      ['Display live captions','select segments captions window cdn player'],
      ['Seek through the recording','segments archive replay cdn player']
    ])

  view('encoder-failover','Live video','Switch encoders at segment 107',
    'Encoder A stops after segment 106. Check the standby timestamp, give B exclusive publishing rights and advance the playlist only after the next segment is readable.',
    [
      ['switch','Source handoff','A single coordinator controls publication for C9. Changing the owner increments an epoch so a late primary cannot publish stale output after recovery.'],
      ['publish','Origin publication','Media writes use immutable keys. The playlist update checks both the current epoch and the previous sequence number before making a new interval visible.']
    ],[
      ['window','class','Last good window',0,0,'','C9 · epoch 7','101–106 · source A','The last published segment ends at program time 212 seconds. The next expected two-second interval starts at 212 and ends at 214.'],
      ['stall','component','A stalls',1,0,'switch','Watchdog','No interval 107','The primary misses its delivery deadline. Keep the existing playlist available and ask the selector for a replacement at the exact next interval.'],
      ['align','decision','B aligned?',2,0,'switch','212 s','','Check that B starts with a decodable frame at 212 seconds and matches the expected audio timeline and encoding configuration.'],
      ['owner','store','Publisher lease',3,0,'publish','Epoch 8','B now owns C9','Change the lease atomically from A at epoch 7 to B at epoch 8. Publication checks the new token even if the primary process comes back.'],
      ['late','end','Reject stale A',4,0,'publish','Epoch 7','Ignore late update','A delayed process tries to publish with its old token. The origin rejects the conditional update and leaves the current playlist untouched.'],
      ['standby','device','Standby B',2,1,'switch','Buffer','212–214 seconds','The standby keeps the next interval in a small buffer. A matching timestamp alone is insufficient if the decoder would need frames from the failed encoder.'],
      ['wait','step','Hold window',1,1,'switch','Misaligned feed','Keep 101–106','If a seamless switch is impossible, hold the last valid window while acquiring a clean boundary. Alert on increasing live delay and potential playback stalls.'],
      ['restart','component','Resync stream',0,1,'','Gap recovery','Mark discontinuity','Acquire a new decodable interval, record the gap and signal a discontinuity in the affected playlists before resuming under a fresh lease.'],
      ['write','bucket','Write segment 107',3,1,'publish','B · epoch 8','C9/B/107.m4s','Store a complete replacement segment for each rendition under source-specific keys. A late write for A cannot overwrite B’s media.'],
      ['check','decision','All readable?',4,1,'publish','Origin','','Verify the advertised segment keys and aligned timing on the origin. A failed check blocks advancement until the missing media is available.'],
      ['retry','queue','Retry upload',4,2,'publish','Backoff','Keep prior playlist','Schedule a bounded retry for the missing rendition with the same epoch. If the lease expires, stop this publisher and return control to the coordinator.'],
      ['advance','class','New live window',5,1,'','HLS · epoch 8','102–107 · source B','Replace the playlist conditionally on epoch 8 and prior end sequence 106. Drop 101 from the live index while retaining the recording.'],
      ['watch','client','Live player',5,2,'','Next request','Fetch segment 107','A player finishing 106 loads the refreshed playlist and fetches 107. Track actual rebuffering to verify that the handoff fit within its playback buffer.']
    ],[
      ['window','stall','Deadline'],['stall','align','Check B'],['standby','align','Timing'],['align','owner','Yes'],
      ['align','wait','No'],['wait','restart','Find keyframe'],['owner','late','Old token'],['owner','write','Lease B','command'],
      ['write','check','Verify keys'],['check','retry','Missing'],['retry','write','Retry','command'],['check','advance','Ready'],['advance','watch','Refresh']
    ],[
      ['Advance to segment 107','window stall align owner write check advance watch'],
      ['Fence off the late primary','standby align owner late'],
      ['Handle a timestamp gap','standby align wait restart'],
      ['Recover a missing rendition','write check retry write check advance watch']
    ])
}

function history(view){
  view('event-sourcing','Workshop booking','Rebuild seat availability with event sourcing',
    'Replay a 12-seat workshop stream, then reserve two more seats. Compare an append at the expected version with a second writer using a stale version.',
    [
      ['stream','Workshop W9','The ordered event stream is the source of truth for this workshop. Only accepted changes receive a sequence number.'],
      ['write','Reservation command','The handler reconstructs state and checks remaining capacity. An atomic append against the expected version protects the decision from concurrent writers.']
    ],[
      ['start','class','Workshop opened',0,0,'stream','Version 1','12 seats','The first event establishes the capacity of W9. Replay starts with twelve available seats and an empty set of reservations.'],
      ['book','class','Seats booked',1,0,'stream','Version 2','B1 · reserve 3','Reservation B1 consumes three seats. The state now holds nine available seats and a three-seat reservation.'],
      ['cancel','class','Seat cancelled',2,0,'stream','Version 3','B1 · return 1','A partial cancellation returns one of B1’s seats. The history remains intact and the reservation now owns two seats.'],
      ['state','component','Fold events',3,0,'stream','State at v3','12 − 3 + 1 = 10','Apply the stream in version order without triggering notifications or other side effects. At version 3 the command handler sees ten available seats.'],
      ['request','gateway','Reserve seats',4,0,'','Command B2','Request 2 seats','The client supplies a stable booking ID B2 and a quantity of two. A retry of an accepted command must return its original result.'],
      ['policy','decision','Seats free?',3,1,'write','Capacity','','Check the booking ID and require the requested positive quantity to fit the reconstructed availability. A conflicting append forces this check to run again.'],
      ['reject','end','Decline request',4,1,'','No seats','No event appended','Return the current availability if the request exceeds capacity. This is possible after a competing booking takes the remaining seats.'],
      ['append','decision','Still at v3?',2,1,'write','Append','','Check the stream version and append the event in a single storage operation. If another writer already advanced the stream, this attempt writes nothing.'],
      ['accepted','store','Seats booked',1,1,'write','Version 4','B2 · reserve 2','Record B2 and its quantity once at sequence 4. A uniqueness rule on the booking command protects retries after a lost response.'],
      ['available','end','8 seats left',0,1,'write','W9 · v4','10 − 2 = 8','The confirmed path reduces availability to eight. A read model can apply this event asynchronously while commands continue to use authoritative history.'],
      ['conflict','store','Competing event',2,2,'write','Other writer','B3 took 9 seats','On this alternate branch B3 already owns version 4. Read the missing event from W9 and check whether B2 itself has already been accepted.'],
      ['reload','component','Refresh state',3,2,'write','State at v4','10 − 9 = 1','Apply B3 to the previous state. One remaining seat cannot satisfy B2, so the handler now rejects the request.']
    ],[
      ['start','book','Reserve 3'],['book','cancel','Return 1'],['cancel','state','Replay v1–3'],['state','policy','10 seats'],
      ['request','policy','Need 2','command'],['policy','append','Enough'],['append','accepted','Append v4'],['accepted','available','Apply B2'],
      ['append','conflict','Version changed'],['conflict','reload','Read B3'],['reload','policy','Recheck'],['policy','reject','Too few']
    ],[
      ['Replay and accept B2','start book cancel state policy append accepted available'],
      ['Recheck after a concurrent booking','request policy append conflict reload policy reject']
    ])

  view('projection-rebuild','Workshop booking','Rebuild a live booking projection',
    'Keep queries on projection A while B replays workshop W9. Catch up with a booking at version 4, compare both read models and switch the reader without dropping an event.',
    [
      ['source','Ordered history','The workshop stream has a monotonic version. Take a consistent replay boundary and retain later events until the new projection has consumed them.'],
      ['target','Shadow projection B','Write the new read model to separate storage. Commit the projection update and its version checkpoint together so a restart can resume safely.']
    ],[
      ['stream','store','Event stream W9',0,1,'source','Ordered log','Versions 1–3','Capture the inclusive high-water mark at version 3. Events committed after that marker remain readable from the same log in order.'],
      ['live','service','Live projector',0,0,'source','Consumer A','Follow new writes','Projection A continues tailing the log during the rebuild. It remains available for reads and stays current during the rollback period.'],
      ['new','queue','New booking',0,2,'source','Version 4','B2 reserves 2','A new event arrives during the rebuild. Both projectors can consume it independently because each maintains its own durable checkpoint.'],
      ['old','store','Projection A',2,0,'','Serving traffic','At v4 · 8 seats','The current projection starts with ten available seats at version 3 and reaches eight after B2. Compare its value to B only at matching versions.'],
      ['replay','service','Replay history',1,1,'target','From version 1','Stop at v3','Read through the captured boundary and apply the new projection logic. Disable customer notifications and other effects during replay.'],
      ['staged','store','Projection B',2,1,'target','Checkpoint v3','12 − 3 + 1 = 10','Write ten available seats and checkpoint 3 atomically. A restart can skip earlier events already reflected in this state.'],
      ['tail','service','Tail from v4',1,2,'target','Consumer B','Next expected v4','Start after the committed checkpoint. Ignore an already applied version and stop on a gap until the missing event can be fetched.'],
      ['apply','store','Catch up B',2,2,'target','Checkpoint v4','10 − 2 = 8','Apply B2 and advance the cursor in one transaction. Keep consuming while checks run. A fresh event requires comparison at a new common version.'],
      ['compare','decision','Match at v4?',3,1,'','Verify','','Read A and B at a shared version. Verify seat counts and reservation IDs, check that B is still current, then condition the pointer switch on that boundary.'],
      ['hold','end','Keep A active',3,2,'','Mismatch','Inspect replay','Preserve the current read target and log the first differing version. Rebuild the isolated projection after fixing the transform.'],
      ['pointer','gateway','Read alias',3,0,'','Active target','A → B after checks','Change the reader target atomically while B continues following writes. Keep A caught up until old requests drain and the rollback window closes.'],
      ['reader','client','Seat map',4,0,'','Query W9','8 seats at v4','During the rebuild the client reads A through a stable alias. After cutover the same query resolves to B without changing the client.']
    ],[
      ['stream','live','Follow log'],['live','old','Update A'],['old','pointer','Read A'],['pointer','reader','Serve reads'],
      ['stream','replay','Snapshot v3'],['replay','staged','Build B'],['staged','apply','Prior state'],['stream','new','Append v4','event'],
      ['new','tail','B2 event','event'],['tail','apply','Apply B2'],['apply','compare','B at v4'],['old','compare','A at v4'],
      ['compare','pointer','Switch','command'],['compare','hold','Different']
    ],[
      ['Serve queries during replay','stream live old pointer reader'],
      ['Rebuild and promote B','stream replay staged apply compare pointer reader'],
      ['Catch the concurrent booking','stream new tail apply compare pointer reader'],
      ['Stop a mismatched rebuild','live old compare hold']
    ],['cqrs'])
}

function releases(view){
  view('requirements-traceability','Quote service','Trace a requirement to a release',
    'Connect requirement R17 to two boundary tests and one release artifact. A quote may come from cache after a timeout only if it is at most ten minutes old.',
    [
      ['cases','Acceptance tests','In this spec-driven development example, the team assigns stable IDs to the requirement and both test cases. The build under test has one immutable identity.'],
      ['proof','Release evidence','The release gate joins results by requirement version, test ID and artifact digest. A missing test or mismatched build blocks promotion.']
    ],[
      ['owner','person','Product owner',0,1,'','','Set quote policy','Shipping quotes become unreliable as rates change. The owner chooses a ten-minute fallback limit for this service and defines the unavailable state.'],
      ['rule','class','Requirement R17',1,1,'cases','SDD · revision 3','Cache age ≤ 600 s','Use a quote for the same route, cart and currency only after a carrier timeout. Age is measured at the fallback decision. Exactly 600 seconds still qualifies.'],
      ['fresh','class','Case T58',1,0,'cases','At the limit','Age 600 s · $8','A controlled clock puts the matching quote at exactly ten minutes when the carrier call times out. The response must include the cached amount and a fallback indicator.'],
      ['stale','class','Case T59',1,2,'cases','Past the limit','Age 601 s · $8','Advance the fixture clock one more second. The caller must receive an unavailable response without an expired price.'],
      ['build','bucket','Candidate q8',2,1,'cases','Build artifact','Commit 8f12','Resolve the image digest once and pass it to both runners. The short label q8 identifies the same immutable build throughout these views.'],
      ['price','service','Run T58',2,0,'cases','Test runner','Expect $8 · cached','Start q8 against a carrier stub that times out. Check the amount, currency and cache indicator using the controlled clock.'],
      ['empty','service','Run T59',2,2,'cases','Test runner','Expect 503 · no price','Run the same build with a separate cache fixture. Assert that an expired quote cannot leak into the body or a displayed total.'],
      ['a','class','T58 report',3,0,'proof','R17 · revision 3','Actual price and flag','Capture the observed response, assertion result, test revision and digest. A report from another candidate cannot satisfy this release.'],
      ['b','class','T59 report',3,2,'proof','R17 · revision 3','Actual status and body','A returned price here is a regression. The report links directly to the failed assertion and the expired fixture used to reproduce it.'],
      ['join','store','Traceability map',3,1,'proof','R17 → T58, T59','Match digest q8','Record the required test IDs before the run. Join both reports to R17 revision 3 and q8, including explicit entries for missing or skipped tests.'],
      ['gate','decision','Both passed?',4,1,'proof','Gate','','Require both cases to pass against the same candidate and the current requirement. This gate covers the stated behavior. Load and operational checks follow separately.'],
      ['release','end','Eligible build',4,0,'proof','q8','Attach evidence','Publish an evidence record for this digest. A deployment review can trace the image back to the exact acceptance cases and source revision.'],
      ['block','end','Block q8',4,2,'proof','R17','Open failed report','Flag the missing or failing case and its owner. A fix produces a new artifact that needs both tests rerun.']
    ],[
      ['owner','rule','Defines R17'],['rule','fresh','At limit'],['rule','stale','Over limit'],['rule','build','Implement'],
      ['fresh','price','Fixture T58'],['stale','empty','Fixture T59'],['build','price','Run q8','command'],['build','empty','Run q8','command'],
      ['price','a','Actual result'],['empty','b','Actual result'],['a','join','T58'],['b','join','T59'],['build','join','Artifact ID'],
      ['join','gate','Check coverage'],['gate','release','Both pass'],['gate','block','Fail or missing']
    ],[
      ['Accept a quote at 600 seconds','owner rule fresh price a join gate release'],
      ['Catch an expired price','owner rule stale empty b join gate block'],
      ['Match the artifact to both tests','rule build join gate release'],
      ['Run T58 on q8','build price a join gate release'],
      ['Run T59 on q8','build empty b join gate release']
    ],['spec'])

  view('gitops-delivery','Quote service','Deploy one immutable build with GitOps',
    'Build q8 once, verify the artifact against R17 and promote the same digest through a reviewed manifest. Follow drift repair and a failed readiness check.',
    [
      ['ci','Continuous integration','The CI/CD pipeline publishes one image and tests that exact artifact. Its output is a verified candidate for a change to the environment repository.'],
      ['ops','Deployment controller','The controller compares the desired revision in Git with the observed cluster state. Its runtime identity can apply approved changes to the quote service.']
    ],[
      ['source','store','Source commit',0,0,'ci','Git · 8f12','Quote service','Record the application revision, build recipe and dependency lock file. The build runs against this snapshot even if the source branch advances.'],
      ['build','service','Image build',1,0,'ci','CI runner','Produce q8 once','Create the release image from commit 8f12. Capture its digest and build provenance so staging and production can select identical bytes.'],
      ['registry','bucket','Image registry',2,0,'ci','OCI artifact','q8 · fixed digest','Publish the immutable image and retain the prior q7 image for rollback. The short q8 name shown here stands for the full pinned digest.'],
      ['verify','component','Test q8',3,0,'ci','Release checks','R17 · T58 and T59','Run the acceptance suite against the registry image. Permit the promotion request only when its digest matches all required passing reports.'],
      ['review','person','Release reviewer',4,0,'','','Check digest and diff','Review test evidence, the target environment and the intended routing changes. The new deployment should receive no user traffic until the canary starts.'],
      ['desired','store','Environment repo',4,1,'','Git · revision 83','q7 active · q8 staged','Merge the reviewed manifest with the pinned q8 image and zero traffic weight. Both revisions remain available for the rollout controller.'],
      ['sync','service','Reconciler',3,1,'ops','GitOps','Compare desired state','Read the approved manifest and inspect the deployed resources. Reapply the declared revision when a manual edit has introduced drift.'],
      ['pull','gateway','Image pull',2,1,'ops','By digest','Verify q8 identity','Fetch the requested image by digest. A missing artifact leaves the deployment unready and preserves the existing q7 serving pool.'],
      ['pods','system','Candidate pool',1,1,'ops','Quote service q8','No user traffic','Create the requested replicas without changing live routing. A readiness probe checks that each instance can load configuration and answer a sample request.'],
      ['health','decision','Ready?',0,1,'ops','Probe','','Require the configured replica count to remain healthy for the observation interval. A failed check keeps traffic on q7.'],
      ['ready','end','Ready for 5%',0,2,'','Staged','Wait for rollout','Expose a readiness signal to the flag controller. The next view shows the separate decision to admit a small cohort of users.'],
      ['hold','component','Hold traffic',1,2,'','Readiness failed','Keep q7 active','Record the failing probe and preserve the stable deployment. Prepare a reviewed revert if the candidate cannot be brought up safely.'],
      ['revert','store','Revert commit',2,2,'','Git · revision 84','Remove staged q8','Merge a compensating commit that restores the prior desired state. The reconciler can now remove q8 without fighting the repository configuration.'],
      ['drift','class','Observed drift',3,2,'','Cluster watch','Replica count changed','An operator changed the replica count directly. The controller refreshes observed state and restores the approved count unless the manifest has also changed.']
    ],[
      ['source','build','Build 8f12','command'],['build','registry','Push image'],['registry','verify','Pin digest'],['verify','review','Passed R17'],
      ['review','desired','Merge','command'],['desired','sync','Manifest'],['sync','pull','Apply q8','command'],['registry','pull','Image bytes'],
      ['pull','pods','Start replicas','command'],['pods','health','Probes'],['health','ready','Healthy'],['health','hold','Failed'],
      ['hold','revert','Review revert'],['revert','sync','New target','event'],['drift','sync','Recheck','event']
    ],[
      ['Promote the tested digest','source build registry verify review desired sync pull pods health ready'],
      ['Pull the image that passed CI','build registry pull pods health ready'],
      ['Revert an unready candidate','pods health hold revert sync'],
      ['Repair drift from Git','drift sync pull pods health ready']
    ])

  view('canary-rollout','Quote service','Roll back a 5% feature flag canary',
    'Compare 40 failed requests out of 2,000 on q8 with 190 out of 38,000 on q7. Decide whether to expand the cohort, pause for more data or roll back.',
    [
      ['cohort','Stable assignment','A feature flag assigns each account to one version for the duration of a request. Both cohorts use the same route and observation window.'],
      ['watch','Rollout guardrails','The sample gate compares error rates in percentage points. It requires sufficient traffic, complete metrics and a healthy control before allowing an expansion.']
    ],[
      ['request','client','Quote request',0,1,'cohort','40,000 calls','10-minute window','Count all eligible quote requests during a shared interval. The observed traffic split in this worked example happens to match the configured account percentages.'],
      ['flag','gateway','Feature flag',1,1,'cohort','quote-v8','Account bucket','Use a stable bucket from 0 to 99 for each eligible account. Buckets 0 through 4 receive q8, while the other buckets stay on q7. Record the chosen version on each request.'],
      ['new','service','Canary q8',1,0,'cohort','5% of buckets','2,000 requests','Only ready q8 replicas participate. Count failed responses and timeouts with the same definition used by the control pool.'],
      ['old','service','Control q7',1,2,'cohort','95% of buckets','38,000 requests','Keep q7 warm and able to absorb all requests. Compare matched regions and request classes to reduce differences caused by traffic mix.'],
      ['errors','class','Canary failures',2,0,'watch','40 / 2,000','2.0% errors','Forty requests failed in the q8 cohort. Save a sample trace ID for each failure category so an engineer can investigate after rollback.'],
      ['baseline','class','Control failures',2,2,'watch','190 / 38,000','0.5% errors','The control has more failed calls in absolute numbers because it receives much more traffic. Divide by the total requests in this cohort.'],
      ['sample','decision','Enough data?',2,1,'watch','Window','','This example requires both cohorts to reach 2,000 requests in ten minutes, telemetry to be complete and control health to be within its normal range.'],
      ['pause','step','Freeze at 5%',3,2,'watch','Insufficient data','Check missing signals','Stop increasing traffic while metrics are incomplete. Alert the owner, bound the wait and revert if visibility cannot be restored.'],
      ['delta','component','Excess errors',3,1,'watch','2.0% − 0.5%','+1.5 points','Subtract the control rate from the canary rate. This simple policy also checks latency and absolute service limits before raising the flag percentage.'],
      ['gate','decision','Over limit?',4,1,'watch','+1 point','','Roll back when excess errors exceed one percentage point or another service guardrail fails. The sample difference of 1.5 points crosses the limit.'],
      ['off','end','Rollback to q7',4,0,'watch','q8 → 0%','Verify error recovery','Set the q8 flag to zero, let in-flight requests finish and verify that new requests use q7. Retain the q8 trace sample for the incident review.'],
      ['expand','end','Expand to 25%',4,2,'watch','If healthy','Start a new window','This alternate branch applies when every guardrail passes. Expand the stable bucket range and start a fresh measurement interval before the next increase.']
    ],[
      ['request','flag','Assign account'],['flag','new','Buckets 0–4'],['flag','old','Buckets 5–99'],
      ['new','errors','Count failures','event'],['old','baseline','Count failures','event'],['errors','sample','q8 totals'],['baseline','sample','q7 totals'],
      ['sample','pause','No'],['sample','delta','Yes'],['delta','gate','Compare'],['gate','off','Yes · +1.5','command'],['gate','expand','No','command']
    ],[
      ['Roll back the observed regression','request flag new errors sample delta gate off'],
      ['Compare with the control rate','request flag old baseline sample delta gate off'],
      ['Hold for incomplete metrics','new errors sample pause'],
      ['Expand a healthy candidate','old baseline sample delta gate expand']
    ])

  view('distributed-tracing','Quote service','Trace a failed canary request',
    'Open one q8 failure from the rollout metrics. Follow trace T91 through a 200 ms carrier timeout, an expired quote and a 503 response in 216 ms.',
    [
      ['spans','Request timeline','All offsets are milliseconds from the start of T91. The root span encloses the downstream calls. Child durations are already included in the 216 ms total.'],
      ['observe','Observability','The operator starts with aggregate errors, then opens a retained example. The trace and a correlated log explain one request and suggest what to compare across cohorts.']
    ],[
      ['root','gateway','Quote request',0,0,'spans','T91 · root','0–216 ms · q8','Start a server span for the quote endpoint. Attach the deployment version, route template and trace ID. The first six milliseconds cover request setup.'],
      ['carrier','service','Carrier call',1,0,'spans','Child span C1','6–206 ms','Propagate the trace ID and current parent span to the outbound client. The client records its own deadline outcome even when the carrier returns no span.'],
      ['timeout','step','Deadline hit',2,0,'spans','At 206 ms','Elapsed 200 ms','The carrier request reached its 200 ms budget. Cancel pending work where possible, record the timeout and start the cache fallback.'],
      ['cache','store','Quote cache',3,0,'spans','Child span C2','206–213 ms','Read the matching route and cart key. The record is 601 seconds old when evaluated, one second beyond the R17 fallback window.'],
      ['rule','decision','Age ≤ 600 s?',4,0,'spans','R17','','Apply the same freshness rule tested in T58 and T59. The stale record explains why a successful cache read can still yield a failed quote request.'],
      ['cached','end','Return $8',4,1,'spans','If fresh','Cached response','For an otherwise identical request with a fresh entry, return the amount and mark its source as cache. This is the alternative outcome.'],
      ['fail','end','HTTP 503',3,1,'spans','At 216 ms','No usable quote','Reject the expired price. The final three milliseconds cover validation and response writing. End the root span with the failed status and a bounded error category.'],
      ['log','class','Fallback log',2,1,'spans','T91 · root','Age 601 s · stale','Emit a structured record with trace ID, span ID, age and reason. Keep account and full cart details out of diagnostics.'],
      ['counter','store','Canary metrics',3,2,'observe','40 q8 failures','Example trace T91','Count the failed request in the q8 series and attach a sampled trace reference as an exemplar. The trace ID stays out of metric labels to bound cardinality.'],
      ['alert','service','Rollout alert',2,2,'observe','+1.5 points','Open exemplar','The rollout has already disabled q8. Select a retained example for the failed quote route to investigate what happened during the window.'],
      ['trace','client','Trace viewer',1,2,'observe','Trace T91','Join spans and logs','Fetch the root and child spans from the trace store. Join the fallback log using its trace ID to distinguish an expired cache entry from a cache outage.'],
      ['collector','service','Trace collector',1,1,'spans','Span export','Retain failed T91','Export completed spans with the request trace ID. The collector stores a sample of failed traces and indexes correlated logs for later lookup.'],
      ['review','person','On-call engineer',0,2,'observe','','Compare q7 and q8','The fallback obeyed R17 for T91. Compare carrier timeouts, cache ages and request mix across both cohorts before attributing the wider regression to a specific cause.']
    ],[
      ['root','carrier','At 6 ms'],['carrier','timeout','No reply'],['timeout','cache','Read fallback'],['cache','rule','Quote age'],
      ['rule','cached','Fresh'],['rule','fail','Expired'],['fail','log','Stale quote','event'],['log','collector','Correlate','event'],
      ['root','collector','Export spans','event'],['collector','trace','Stored trace'],['fail','counter','Count error','event'],
      ['counter','alert','Rate breach','event'],['alert','trace','Open T91'],['trace','review','Inspect spans']
    ],[
      ['Follow the 216 ms failure','root carrier timeout cache rule fail log collector trace review'],
      ['Open T91 from the canary alert','fail counter alert trace review'],
      ['Inspect the root and child spans','root collector trace review'],
      ['Compare a fresh fallback','carrier timeout cache rule cached']
    ])
}

function checkout(view){
  view('checkout-saga','Order fulfillment','Recover a failed checkout with a saga',
    'Follow order O42 through a payment hold and a stock reservation. Compare a confirmed sale, a sold-out item and a lost reply from inventory.',
    [
      ['stock','Inventory service','Inventory owns the reservation keyed by O42. A missing reply leaves the result unknown until a lookup returns a definite state.'],
      ['sale','Complete the sale','The order coordinator records the reservation before requesting capture. Each transition can resume from durable state.'],
      ['cancel','Cancel the order','Only a definite rejection enters this branch. The coordinator waits for the payment service to confirm that the hold is gone.']
    ],[
      ['order','gateway','Checkout API',0,0,'','Order O42','Two lamps · $48','The client reuses one checkout key when it retries. The API binds the key to the cart contents and returns the same order ID for a matching request.'],
      ['saga','store','Saga journal',1,0,'','Order service','O42 · pending','Persist the current step, its operation key and any reply before advancing. A replacement coordinator picks up the pending step after a crash.'],
      ['hold','service','Authorize $48',2,0,'','Payments','Hold H42','Use O42/auth for this request. A retry looks up the same authorization. The money remains on hold until capture or release.'],
      ['reserve','service','Reserve stock',3,0,'stock','Reservation R42','Two lamps','Inventory atomically checks available units and creates a single reservation per order. A repeated request for R42 returns its stored result.'],
      ['timeout','queue','Missing reply',4,0,'stock','After 2 seconds','Check R42','The response could have been lost after inventory committed. Keep the order pending and schedule a status check against the same reservation ID.'],
      ['paid','end','Confirmed',0,1,'sale','O42','Publish event E42','After confirmed capture, the order service commits the order and event together. The next view opens that transaction.'],
      ['capture','service','Capture $48',1,1,'sale','Payments','Key O42/capture','Use the same capture key for retries against H42. If the reply is ambiguous, reconcile with payments before marking the order paid.'],
      ['booked','store','Stock held',2,1,'sale','Order service','Record R42','Save the positive result and the reservation expiry in the saga journal. The coordinator checks that the reservation is still valid before capture.'],
      ['result','decision','Stock held?',3,1,'stock','Result','','A positive response identifies the reservation. A sold-out response means inventory recorded a rejection and no units were reserved.'],
      ['lookup','gateway','Lookup R42',4,1,'stock','Status API','Read current state','Read the authoritative inventory record. A final reply can resume the same saga. A missing or still pending record needs another check.'],
      ['failed','end','Cancelled',0,2,'cancel','O42','No capture','Record the cancellation and show the shopper that the item sold out. A repeated checkout request with the old key returns this outcome.'],
      ['release','service','Release hold',1,2,'cancel','Payments','Void H42','Void H42 with key O42/void. If a timeout obscures the result, ask payments for the hold state before retrying or declaring the order cancelled.'],
      ['undo','store','Compensation',2,2,'cancel','Order service','Void pending','Persist the reason and the pending reversal first. A failed compensation remains visible to a recovery worker with the original operation key.'],
      ['reject','class','Out of stock',3,2,'stock','Rejection R42','Zero units held','This definitive business result allows the saga to release the authorization. There is no successful stock reservation to undo.'],
      ['pending','queue','Reconcile later',4,2,'stock','Unresolved','Retain O42 and R42','Back off while the outcome remains unknown. Escalate before the hold expires and check for a late reservation that needs explicit release.']
    ],[
      ['order','saga','Start O42'],['saga','hold','Authorize','command'],['hold','reserve','Hold granted','command'],
      ['reserve','result','Final reply'],['reserve','timeout','No reply','event'],['timeout','lookup','Query R42','command'],
      ['lookup','result','Resolved'],['lookup','pending','Still unknown','event'],
      ['result','booked','Yes'],['booked','capture','Capture H42','command'],['capture','paid','Settled'],
      ['result','reject','No'],['reject','undo','Sold out','event'],['undo','release','Void H42','command'],['release','failed','Released']
    ],[
      ['Complete the sale','order saga hold reserve result booked capture paid'],
      ['Release the hold after rejection','order saga hold reserve result reject undo release failed'],
      ['Recover a lost reservation reply','reserve timeout lookup result booked capture paid'],
      ['Keep an unresolved order pending','reserve timeout lookup pending']
    ])

  view('transactional-outbox','Order fulfillment','Publish an order with a transactional outbox',
    'Commit O42 and its event E42 together. Recover a relay that crashed after the broker accepted the event and before it recorded the receipt.',
    [
      ['txn','Orders DB','One local transaction writes both rows. A failed commit leaves neither change visible to the polling relay.'],
      ['publisher','Outbox relay','A worker leases an unsent row, publishes it and records the receipt. The lease lets another worker resume abandoned work.'],
      ['delivery','Message delivery','A broker receipt confirms acceptance by the broker. The packing service acknowledges its delivery separately.']
    ],[
      ['capture','service','Capture complete',0,0,'','Payments','O42 · $48','The coordinator has verified the capture. If the local transaction fails it retries the local write using O42 and the recorded payment result.'],
      ['order','store','Order row',1,0,'txn','BEGIN','O42 → confirmed','Condition the status change on the previous order state. Within this transaction, a second request for the same completed order reuses its recorded event ID.'],
      ['outbox','store','Outbox row',2,0,'txn','INSERT','E42 · OrderConfirmed','Store the immutable payload, order ID, order version and event ID in the order database. A uniqueness rule prevents two events for the same transition.'],
      ['commit','decision','Committed?',3,0,'txn','SQL','','Commit both writes together. If the connection drops during commit, read the order by its key before deciding whether the write needs another attempt.'],
      ['abort','end','Rolled back',4,0,'','Aborted','Keep O42 pending','A confirmed abort leaves the previous order state intact and E42 absent. Recovery retries the order transaction without requesting another charge.'],
      ['sent','store','Sent marker',0,1,'','Order database','E42 · sent','Update the outbox row only after a broker receipt and only for the current lease owner. Keep the event ID for reconciliation and later cleanup.'],
      ['receipt','component','Record receipt',1,1,'','Publisher','Check lease token','The relay matches the broker receipt to E42. A stale worker whose lease has been replaced cannot complete the new owner’s work.'],
      ['topic','broker','Orders topic',2,1,'delivery','Broker','Key O42 · event E42','Publish with the order key and stable event ID. The broker may accept E42 more than once if the relay cannot tell whether the first attempt succeeded.'],
      ['relay','service','Publish E42',3,1,'publisher','Polling worker','Lease for 30 seconds','Claim a committed unsent row in a short database transaction. Release the database lock before contacting the broker.'],
      ['reclaim','component','Take over',4,1,'publisher','New lease owner','Keep event ID E42','A conditional update claims the expired lease and assigns a new owner token. Reuse the saved payload and event ID on the next publish.'],
      ['packing','service','Packing service',1,2,'','Consumer','Deduplicate E42','The packing service uses its own inbox transaction to prevent duplicate work. The next diagram shows what happens after a lost consumer acknowledgment.'],
      ['copy','queue','Packing queue',2,2,'delivery','Subscription','One or more copies','A publication can arrive again after a relay retry. The delivery handle may change while the business event ID remains E42.'],
      ['crash','step','Relay crashes',3,2,'publisher','Receipt lost','E42 still unsent','The broker already accepted the event. The process dies before storing the receipt, so the unsent row remains eligible for recovery after its lease expires.'],
      ['expiry','component','Expired lease',4,2,'publisher','Recovery scan','No sent marker','Scan for unsent rows past their lease deadline. The recovery worker must claim the row before acting so concurrent scans do not all republish it.']
    ],[
      ['capture','order','Confirm O42','command'],['order','outbox','Same transaction'],['outbox','commit','Commit both'],
      ['commit','abort','Abort'],['commit','relay','Visible row'],['relay','topic','Publish','event'],
      ['topic','receipt','Accepted'],['receipt','sent','Mark sent'],['topic','copy','Fan out','event'],['copy','packing','Deliver','event'],
      ['topic','crash','After accept'],['crash','expiry','30 s elapse'],['expiry','reclaim','Claim row'],['reclaim','relay','Retry E42','command']
    ],[
      ['Commit and publish E42','capture order outbox commit relay topic receipt sent'],
      ['Abort both writes','capture order outbox commit abort'],
      ['Replay after a relay crash','relay topic crash expiry reclaim relay topic copy packing'],
      ['Deliver to packing','outbox commit relay topic copy packing']
    ])

  view('idempotent-consumer','Order fulfillment','Make a packing consumer idempotent',
    'A worker creates packing ticket P42, then loses its acknowledgment. Follow the redelivery through a unique inbox key to see why only one ticket exists.',
    [
      ['inbox','Packing database','A unique constraint on consumer ID and event ID protects the inbox. Write the ticket in the same transaction so the two records succeed or fail together.'],
      ['transport','Queue delivery','This queue uses a lease for each delivery. Its receipt handle expires, while the event ID stays the same across deliveries.']
    ],[
      ['queue','queue','Packing queue',0,0,'transport','OrderConfirmed','Event E42','A message carries order O42 and event E42. The first and second deliveries have different receipt handles but the same event body.'],
      ['worker','service','Packing worker',1,0,'transport','Lease D1 or D2','Validate event','Validate the order and schema before starting the transaction. A malformed message takes the separate recovery path shown in the worker recovery view.'],
      ['claim','decision','New event?',2,0,'inbox','Insert key','','Attempt an insert with conflict handling for the key (packing, E42). A concurrent delivery waits for the first transaction to finish before it can classify the event.'],
      ['ticket','store','Packing ticket',3,0,'inbox','Ticket P42','Order O42 · 2 lamps','Insert one durable packing job. The insert shares a transaction with the inbox key. A failure rolls both back so another delivery can claim the event.'],
      ['commit','store','Commit both',4,0,'inbox','Inbox + ticket','E42 maps to P42','Commit the ticket and its inbox record before sending a queue acknowledgment. If the commit result is unknown, let a redelivery test the same key.'],
      ['retry','component','Lease expires',0,1,'transport','Delivery D1','Issue handle D2','The first handle expired without a recorded acknowledgment. Make E42 visible again so another worker can complete delivery.'],
      ['ack','decision','Ack arrived?',1,1,'transport','Broker','','The worker acknowledges the current delivery only after a durable result. A dropped acknowledgment can produce another delivery even after a successful database commit.'],
      ['seen','store','Ticket receipt',2,1,'inbox','E42 → P42','Read committed ID','The new write and a duplicate key both identify the same committed ticket. On a duplicate, finish the read transaction without inserting another job and acknowledge the new delivery handle.'],
      ['saved','component','Durable result',3,1,'inbox','Commit verified','P42 ready to print','The worker now has a committed result and can release its delivery. A downstream printer uses the stable ticket ID when recovering its own work.'],
      ['ready','queue','Print jobs',4,1,'inbox','Database queue','One pending P42','The printer polls committed packing tickets. This queue is a view of the job table and requires no separate publication from the consumer.'],
      ['done','end','Delivery closed',1,2,'','Settled','One packing ticket','The queue closes this delivery. Keep inbox keys through the maximum replay window so a later copy of E42 still resolves to P42.']
    ],[
      ['queue','worker','Lease E42','event'],['worker','claim','Insert E42'],['claim','ticket','Inserted'],['ticket','commit','Commit'],
      ['commit','ready','Job visible'],['commit','saved','Success'],['saved','seen','Record P42'],
      ['claim','seen','Duplicate'],['seen','ack','Ack delivery','command'],['ack','done','Yes'],['ack','retry','Ack lost'],['retry','queue','Redeliver','event']
    ],[
      ['Create one ticket','queue worker claim ticket commit ready'],
      ['Acknowledge the first delivery','queue worker claim ticket commit saved seen ack done'],
      ['Recover a lost acknowledgment','saved seen ack retry queue worker claim seen ack done']
    ])

  view('queue-recovery','Order fulfillment','Recover a stalled print queue',
    'Retry a transient renderer failure, isolate a malformed ticket and redrive one repaired job. Track P42 through three permitted attempts and a dead-letter queue.',
    [
      ['run','Print workers','Workers lease jobs and store the outcome before releasing a lease. An abandoned job becomes visible to another worker after its lease expires.'],
      ['retry','Retry policy','This self-healing queue allows three total attempts, including the first one. Automatic retries use a delay and jitter to spread load.'],
      ['repair','Manual recovery','A quarantined ticket retains its original ID, the failed payload and the last error. Redrive only a validated repair and keep an audit record.']
    ],[
      ['jobs','queue','Ready jobs',0,0,'run','Packing tickets','P42 · attempt 1','A scanner picks a committed ticket eligible to run. The job ID stays P42 on retry, even if a different worker claims the lease.'],
      ['lease','component','Lease ticket',1,0,'run','30 seconds','Increment attempts','Claim the job and increment its attempt count atomically. A lease owner must still own the token when it records a terminal result.'],
      ['render','service','Label renderer',2,0,'run','PDF worker','Validate address','Render to a key derived from the ticket ID and input revision. A retry can reuse a finished artifact after an interrupted result write.'],
      ['result','decision','Rendered?',3,0,'run','Result','','Classify a completed artifact separately from a renderer timeout or a missing postal code. Record a structured reason for each failure.'],
      ['label','bucket','Saved label',4,0,'','PDF','P42 · revision 1','Verify the stored artifact and mark the ticket ready for printing. A conditional result update prevents a worker with a stale lease from replacing it.'],
      ['later','queue','Delayed jobs',0,1,'retry','Ready time','Wait until due','Put the next eligible time on the same job. A timer moves it back into the ready set once due, without holding a worker thread.'],
      ['delay','component','Backoff',1,1,'retry','Jitter','Up to 2 s, then 4 s','Draw a delay from zero to two seconds after the first failed attempt and zero to four after the second. Preserve the counter across worker restarts.'],
      ['budget','decision','Attempts < 3?',2,1,'retry','Budget','','The lease already counted this attempt. A third failure exhausts the automatic budget and sends the ticket to the dead-letter queue.'],
      ['cause','decision','Transient?',3,1,'retry','Classify','','A renderer timeout is eligible for another attempt. An invalid postal code needs corrected input before retrying.'],
      ['redrive','component','Redrive one',0,2,'repair','Approved repair','P42 · revision 2','Requeue the repaired revision with a fresh budget and the same job ID. Record the operator and revision to prevent duplicate redrive requests.'],
      ['check','service','Replay test',1,2,'repair','Dry run','Render in isolation','Run the fixed record through the renderer without sending a print command. A failed test leaves the job quarantined for further review.'],
      ['operator','person','Queue owner',2,2,'repair','','Correct input','Review the last error and retrieve a validated postal code from the order system. Preserve the original record and attach the correction as a new revision.'],
      ['dead','queue','Dead letters',3,2,'repair','Quarantine','Payload and reason','Store the failed ticket and reason durably in the dead-letter queue (DLQ) before settling the original delivery. Alert on queue age and volume so a recurring failure becomes visible.']
    ],[
      ['jobs','lease','Claim P42'],['lease','render','Render','command'],['render','result','Outcome'],['result','label','Yes'],
      ['result','cause','Failure'],['cause','budget','Timeout'],['budget','delay','Yes'],['delay','later','Set due time'],
      ['later','jobs','Due','event'],['budget','dead','Exhausted'],['cause','dead','Bad input'],
      ['dead','operator','Review'],['operator','check','Test repair','command'],['check','redrive','Validated'],['redrive','later','Due now','command']
    ],[
      ['Retry a timeout','jobs lease render result cause budget delay later jobs lease render result label'],
      ['Quarantine the third failure','lease render result cause budget dead operator'],
      ['Repair and redrive P42','result cause dead operator check redrive later jobs lease render result label']
    ])
}
