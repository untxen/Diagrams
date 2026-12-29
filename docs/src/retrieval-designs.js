// Two original worked systems. Each group of four follows the same records,
// services and identifiers through progressively more detailed scenarios.
export function addRetrievalDesigns(register){
  function view(category,author,id,title,description,groups,nodes,wires,paths){
    register(id,category,author,title,description,[],({add,lines})=>{
      for(const [key,name,notes] of groups)add(key,'boundary',name,0,0,'','','',notes)
      for(const row of nodes)add(...row)
      lines(...wires)
    },'architecture',{paths})
  }
  support((...args)=>view('Retrieval','Graph RAG · Iris',...args))
  cluster((...args)=>view('Infrastructure','Multi-rack cluster · Iris',...args))
  return [
    [['graph-rag','Overview'],['graph-rag-build','Graph construction'],['graph-rag-query','Vector and graph search'],['graph-rag-grounding','Answer verification']],
    [['rack-cluster','Overview'],['rack-fabric','Leaf and spine'],['rack-provisioning','Provisioning'],['rack-recovery','Rack recovery']]
  ]
}

function support(view){
  view('graph-rag','Graph RAG for a support desk',
    'Who owns the queue behind PDF exports? In this example a vector search finds the export runbook. A knowledge graph connects the queue in that runbook to its owner in a separate directory.',[
      ['build','Publish one snapshot','Two indexes share the same source versions. Readers stay on the last complete pair while the next snapshot is built.'],
      ['read','Answer a question','This GraphRAG example combines semantic similarity with explicit, sourced relationships between entities.'],
      ['evidence','Verify both links','The final answer needs one source for the queue and another for the team. Either source may change independently.']
    ],[
      ['docs','bucket','Source documents',0,0,'build','Runbook + directory','D17 and D21','Iris stores the PDF runbook as D17 and the queue directory as D21. Each document has a revision, an audience and a location where staff can inspect the original.'],
      ['passages','component','Passage builder',1,0,'build','Stable IDs','Keep section offsets','Split the guide by section and the directory by queue entry. Use a versioned key in every downstream record so a citation can recover exactly the text that was indexed.'],
      ['vectors','store','Vector database',2,0,'build','Snapshot S12','Embeddings + IDs','This vector database stores passage IDs, text and embeddings. The graph builder reads the same versioned text to recover relationships. Semantic retrieval can find the PDF guide even if the request uses different words from the source.'],
      ['graph','store','Knowledge graph',3,0,'build','Snapshot S12','Entities + evidence','The knowledge graph links PDF exports to queue Q7, then Q7 to Team Violet. Each relationship carries the passage ID supporting it.'],
      ['agent','person','Support agent',0,1,'','','Who owns the queue?','The actual support question asks which team owns the queue behind PDF exports. The direct owner of the PDF feature could be a different team.'],
      ['scope','gateway','Question API',1,1,'read','Staff workspace','Pin snapshot S12','Resolve the staff audience and capture the active snapshot once per request. Both branches use the same release even if publication occurs during this query.'],
      ['search','service','Semantic search',2,1,'read','Top 3 passages','D17 appears first','Encode the question and search within the allowed workspace. The directory uses only queue IDs and team names, so D21 misses the initial shortlist.'],
      ['expand','component','Follow ownership',3,1,'read','Two hops','PDF → Q7 → Violet','Resolve the feature named in the runbook. Follow only the uses-queue and owned-by relationships to avoid unrelated paths through the rest of the company graph.'],
      ['proof','class','Evidence pair',3,2,'evidence','Two passages','D17 §4 and D21 §2','Read both passages again by versioned key. Keep their source links and offsets attached while composing the response.'],
      ['draft','service','Answer composer',2,2,'evidence','Language model','One claim per source','The proposed answer contains two claims. PDF exports use Q7. Team Violet owns Q7. Each claim names a passage that the user can open.'],
      ['check','decision','Both supported?',1,2,'evidence','','','Check queue identifiers, relationship direction, current permissions and document revisions. A plausible team name alone is insufficient.'],
      ['reply','client','Cited answer',0,2,'','Support console','Team Violet owns Q7','Show both supporting passages. A staff member can see why a question about PDF exports led to a directory entry about Q7.'],
      ['unknown','client','Unresolved owner',1,3,'','Fallback','Show verified facts','If only D17 remains available, report Q7 as the queue and say its owner could not be verified. Omit inaccessible team names and citations.']
    ],[
      ['docs','passages','Split'],['passages','vectors','Embed'],['vectors','graph','Read facts'],['vectors','search','Candidates'],['graph','expand','Relations'],
      ['agent','scope','Ask'],['scope','search','Query'],['search','expand','D17 §4'],['expand','proof','Citations'],
      ['proof','draft','Context'],['draft','check','Claims'],['check','reply','Yes'],['check','unknown','No']
    ],[
      ['Find the team behind PDF exports','agent scope search expand proof draft check reply'],
      ['Connect graph evidence to passage IDs','docs passages vectors graph expand proof'],
      ['Handle incomplete evidence','docs passages vectors search expand proof draft check unknown']
    ])

  view('graph-rag-build','Construct a graph from source passages',
    'Build snapshot S12 from two versioned passages. Resolve aliases to canonical IDs, retain source evidence on every edge and hold back an incomplete release.',[
      ['source','Read exact revisions','Each row records the source version and section. These keys are stable within the life of a snapshot.'],
      ['resolve','Resolve entities','Document language and directory identifiers enter the same workspace-specific namespace. Ambiguous names go to review.'],
      ['stage','Stage both indexes','Each side is rebuilt from the same manifest. A release pointer makes them visible together after validation.']
    ],[
      ['guide','class','D17 §4',0,0,'source','Runbook · v3','PDF exports use Q7','Capture the sentence and character range from section 4 of D17 revision 3. This passage is evidence for a feature-to-queue link.'],
      ['owner','class','D21 §2',0,2,'source','Directory · v8','Violet owns Q7','Directory row 2 identifies Q7 by a stable queue ID and Team Violet by a team ID. The stored edge points from the queue to its owner.'],
      ['manifest','store','Source manifest',0,1,'source','Snapshot S12','Pin D17 v3 and D21 v8','The manifest lists both revisions, permitted audiences and the encoder version. An unchanged manifest can be replayed after an indexing failure.'],
      ['parse','component','Read relations',1,1,'resolve','Typed extraction','Feature, queue, team','Extract candidate facts from the runbook and read explicit fields from the directory. Keep source spans with both kinds of fact and pass the text through for embedding.'],
      ['match','component','Resolve aliases',2,1,'resolve','Workspace + type','Queue 7 becomes Q7','Within this workspace the directory maps the display name Queue 7 to Q7. Distinguish the queue from a feature with a similar name.'],
      ['review','queue','Ambiguous IDs',2,2,'resolve','Manual review','Hold conflicting facts','If two queues share the same alias, route the unresolved fact to a reviewer. Keep its missing status on the manifest so the completeness check can fail.'],
      ['encode','service','Passage encoder',1,0,'','Encoder E2','One vector per text','Use the same embedding configuration for both passages. Record the encoder identifier so the query service chooses a compatible representation.'],
      ['vectors','store','Vector records',3,0,'stage','S12 · E2','D17 §4 and D21 §2','Store the vector, passage key and applicable audience for each record. Keep the original text reachable by its key for validation.'],
      ['facts','store','Graph records',3,1,'stage','S12 · two edges','Uses queue, owned by','Insert PDF → Q7 with D17 §4 as evidence, and Q7 → Violet with D21 §2. Use a key that includes the passage revision to avoid duplicate edges on retries.'],
      ['ready','decision','Complete pair?',4,1,'stage','','','Require both manifest entries, valid edge endpoints and a resolvable passage for every graph fact. Check that the encoder and audience fields match the snapshot.'],
      ['live','gateway','Active snapshot',5,1,'','Release pointer','S12 available','Publish the pair by switching a single pointer. Older readers finish against their pinned generation before its data is retired.'],
      ['hold','component','Keep S11',4,2,'','Repair workflow','Replay missing records','The previous pair stays active if an index is missing data. Compare the failed snapshot with the manifest, repair the gaps and validate again.']
    ],[
      ['guide','manifest','Pin guide'],['owner','manifest','Pin row'],['manifest','parse','Read'],['parse','match','Facts'],
      ['parse','encode','Passages'],['encode','vectors','Embed'],['match','facts','Upsert'],['match','review','Unclear','event'],
      ['vectors','ready','IDs'],['facts','ready','Evidence'],['ready','live','Yes','command'],['ready','hold','No']
    ],[
      ['Publish resolved relationships','guide manifest parse match facts ready live'],
      ['Check both passage embeddings','owner manifest parse encode vectors ready live'],
      ['Hold an incomplete release','guide manifest parse match facts ready hold'],
      ['Route an ambiguous queue name','owner manifest parse match review']
    ])

  view('graph-rag-query','From vector matches to a two-hop answer',
    'A three-passage vector shortlist misses the queue directory. Trace how the runbook supplies a starting entity, then follow two typed relationships to recover the missing evidence.',[
      ['dense','Find a starting passage','The vector index ranks text by semantic similarity. A relevant passage provides the entity that starts the graph lookup.'],
      ['walk','Traverse the knowledge graph','Walk only the requested relationship types within the current workspace and snapshot. Two hops suffice for this question.'],
      ['fetch','Resolve evidence','Every candidate fact needs an accessible passage. Keep source rank and graph provenance as separate signals.']
    ],[
      ['question','client','Owner question',0,0,'','Staff · S12','PDF export queue','The request asks who owns the queue used by PDF exports. Capture the audience and snapshot before looking for text or traversing relationships.'],
      ['encode','service','Query embedding',1,0,'dense','Encoder E2','Compatible vectors','Apply the query encoder paired with E2 passage embeddings. Matching the vector length alone cannot establish that the two spaces are compatible.'],
      ['ann','store','Vector shortlist',2,0,'dense','Filtered search','D17, D30, D08','Retrieve three allowed passage IDs. D17 describes the export process. D30 discusses export layout and D08 covers file naming. D21 is absent.'],
      ['link','component','Entity linker',3,0,'dense','D17 §4','PDF export feature','Read the feature ID attached to the highest-ranked runbook passage. Leave D30 and D08 out of this traversal because they concern different operations.'],
      ['seed','class','Feature PDF',3,1,'walk','Graph start','Workspace Iris','Use the canonical feature key in snapshot S12. The same display name in another workspace resolves to a different graph vertex.'],
      ['queue','class','Queue Q7',2,1,'walk','First hop','Evidence D17 §4','Expand only uses-queue edges. D17 §4 proves that Q7 processes PDF exports. Retain the queue identifier for the second lookup.'],
      ['team','class','Team Violet',1,1,'walk','Second hop','Evidence D21 §2','Follow the owned-by edge out of Q7. Record the directory reference and stop when the expected team entity is reached.'],
      ['limit','component','Traversal limits',4,1,'','Policy','Two hops, 12 edges','Filter edges by current access and relationship type before expansion. Track visited IDs and cap each request at 12 edge reads. Treat truncation as incomplete evidence.'],
      ['owner','store','Directory lookup',1,2,'fetch','Direct ID lookup','Read D21 v8 §2','Fetch the ownership record by its graph reference even though it fell outside the top three vector results. Recheck access before exposing the passage.'],
      ['guide','store','Runbook lookup',2,2,'fetch','Direct ID lookup','Read D17 v3 §4','The matching PDF passage serves as the source for the first hop. Deduplicate it by full revision and section key if it occurs in both search branches.'],
      ['join','component','Match queue IDs',2,3,'fetch','Evidence join','Q7 on both sides','Only pair the runbook and directory when the workspace and canonical queue ID agree. Combining two different queue IDs would yield a plausible but unsupported answer.'],
      ['context','class','Evidence packet',3,3,'','Two passages','D17 §4 + D21 §2','Send the question, typed path and source spans for both claims to the answer verifier. Keep the graph lookup trace available for inspection.']
    ],[
      ['question','encode','Question'],['encode','ann','Search'],['ann','link','Top 3'],['link','seed','Feature ID'],['limit','seed','Scope'],
      ['seed','queue','Uses queue'],['queue','team','Owned by'],['team','owner','Read row'],['queue','guide','Read text'],
      ['owner','join','Owner'],['guide','join','Queue'],['join','context','Pair']
    ],[
      ['Recover the missing directory entry','question encode ann link seed queue team owner join context'],
      ['Keep the runbook citation','question encode ann link seed queue guide join context'],
      ['Constrain graph expansion','limit seed queue team owner']
    ])

  view('graph-rag-grounding','Verify each claim before replying',
    'Check two claims independently against the active runbook and directory. Follow the verified answer, a changed owner or the loss of access to a supporting passage.',[
      ['compose','Propose claims','Separate the model output into small statements that can each be compared with the relevant source.'],
      ['verify','Verify current evidence','For this narrow question a structured check can compare queue and team IDs directly with the source records.'],
      ['deliver','Deliver the result','Publish supported facts and citations only. Changed or unavailable evidence follows a separate response path.']
    ],[
      ['packet','class','S12 evidence',0,1,'compose','D17 §4 + D21 §2','Question + citations','The packet records the original question, two source spans and the typed PDF → Q7 → Violet path. All three entities belong to the same workspace.'],
      ['composer','service','Language model',1,1,'compose','Structured output','Propose two claims','Request two short claims with references to packet IDs. The model may suggest wording, but cannot introduce extra source IDs into the validation step.'],
      ['feature','class','Claim A',2,0,'verify','D17 v3 §4','PDF exports use Q7','Represent the assertion as a feature, a relation and a queue. Compare the exact queue ID to the active guide record.'],
      ['owner','class','Claim B',2,2,'verify','D21 v8 §2','Violet owns Q7','The directory must assign the same queue to the proposed team. An entry for a similarly named queue does not support this claim.'],
      ['live','gateway','Source reader',2,1,'verify','Current visibility','Recheck access','Read the current source revision and user permissions for each cited passage. Return an unavailable result if the passage can no longer be shown.'],
      ['a','component','Runbook check',3,0,'verify','Feature and queue','PDF → Q7','Verify the active guide explicitly pairs PDF exports with Q7. A revision change requires fresh evidence before an old span can be cited.'],
      ['b','component','Directory check',3,2,'verify','Queue and team','Q7 → Violet','Check that the directory still names Violet for Q7. If the owner changed after indexing, invalidate the old citation and request a refresh.'],
      ['gate','decision','Both valid?',3,1,'verify','','','Require two visible, current passages supporting the same queue ID. A high retrieval score cannot override a failed source check.'],
      ['answer','client','Verified answer',4,1,'deliver','Citations attached','Violet owns Q7','Render the supported facts with direct links to D17 §4 and D21 §2. Preserve their version identifiers for later review.'],
      ['fallback','client','Partial answer',4,2,'deliver','Evidence missing','Omit unverified facts','Return only statements with independent support. If the PDF-to-queue link fails, do not imply that the directory entry answers the original question.'],
      ['refresh','queue','Refresh request',5,2,'','Revision mismatch','Queue a new snapshot','When the issue is stale data, enqueue the changed source ID for rebuilding. Access denial alone does not trigger a retry with a broader audience.']
    ],[
      ['packet','composer','Prompt'],['composer','feature','Claim A'],['composer','owner','Claim B'],
      ['feature','a','Guide ID'],['owner','b','Team ID'],['live','a','Guide'],['live','b','Directory'],
      ['a','gate','Check A'],['b','gate','Check B'],['gate','answer','Yes'],['gate','fallback','No'],['fallback','refresh','If stale','event']
    ],[
      ['Support the feature claim','packet composer feature a gate answer'],
      ['Support the owner claim','packet composer owner b gate answer'],
      ['Omit a hidden passage','live a gate fallback'],
      ['Refresh a changed owner','live b gate fallback refresh']
    ])
}

function cluster(view){
  view('rack-cluster','A write across three server racks',
    'Iris records an approved runbook revision in a three-voter log. Follow write W42 from the API to a majority in separate racks. Compare how either follower can supply the second durable copy.',[
      ['racka','Rack A · Current leader','The request handler and elected log leader run on separate hosts in rack A. An external router can redirect writes if this rack disappears.'],
      ['rackb','Rack B · Follower','Rack B has its own server, disks and leaf switch. The follower stores the same ordered log as the leader.'],
      ['rackc','Rack C · Follower','The third voter can complete a majority with either surviving rack. Shared upstream dependencies still matter.']
    ],[
      ['writer','person','Guide author',0,1,'','','Publish D17 v3','A support author publishes revision 3 of the PDF runbook. The write request carries operation ID W42 so a client can safely ask for the same result again.'],
      ['router','gateway','Write router',1,1,'','Service endpoint','Locate leader A','Route requests using a recent cluster membership view. The receiving service verifies leadership independently because the routing cache can become stale.'],
      ['api','service','Document API',2,1,'racka','Operation W42','Validate revision','Validate the expected document revision and package W42 with its change. The state machine will retain the operation ID with its outcome.'],
      ['leader','store','Leader A',3,1,'racka','Term 9 · entry 118','Persist W42 locally','The leader appends entry 118 in its current term. It stores a durable local copy and sends replication requests to both followers across the fabric.'],
      ['b','store','Replica B',3,0,'rackb','Term 9 · entry 118','Append on server B','Verify the preceding log position and term before appending W42. A mismatched prefix must be repaired before this follower can acknowledge the new position.'],
      ['ackb','class','Durable ACK B',4,0,'rackb','Match index 118','Return term 9','The follower reports success after persistence. An acknowledgment for entry 117 cannot count toward committing entry 118.'],
      ['c','store','Replica C',3,2,'rackc','Term 9 · entry 118','Append on server C','This replica receives W42 independently from A. Replication continues even if B responds first, keeping C ready to participate in a later election.'],
      ['ackc','class','Durable ACK C',4,2,'rackc','Match index 118','Return term 9','If rack B is slow, C can supply the second durable copy. Count each voter once even when the network delivers a duplicate response.'],
      ['majority','decision','Two of three?',4,1,'','','','Leader A counts its own durable entry and a matching response from either B or C. If neither follower responds, A cannot declare this write committed.'],
      ['apply','component','Apply entry 118',5,1,'','Ordered state','Record W42 result','After the current-term majority commits entry 118, apply entries in order. Store the new revision and the result for W42 together so retries can reuse the outcome.'],
      ['receipt','client','Publish receipt',5,0,'','Revision D17 v3','Operation W42','The author receives the committed document revision. Making it searchable still requires the separate indexing pipeline to publish a complete snapshot.'],
      ['wait','client','Outcome unknown',5,2,'','Request timeout','Retry W42','A timeout does not establish whether the write committed. Retry with W42 and the same payload so the next leader can return the stored result if present.']
    ],[
      ['writer','router','Save'],['router','api','Route'],['api','leader','Propose'],['leader','majority','Local'],
      ['leader','b','Replicate'],['b','ackb','Persist'],['ackb','majority','ACK B'],
      ['leader','c','Replicate'],['c','ackc','Persist'],['ackc','majority','ACK C'],
      ['majority','apply','Yes'],['apply','receipt','Return'],['majority','wait','Timeout']
    ],[
      ['Commit W42 through rack B','writer router api leader b ackb majority apply receipt'],
      ['Use C when B is slow','leader c ackc majority apply receipt'],
      ['Time out with only one durable copy','leader majority wait']
    ])

  view('rack-fabric','Leaf and spine paths for replication',
    'Trace two inter-rack flows over a routed fabric. Each leaf reaches both spines. The example uses one top-of-rack leaf per rack and two equal-cost paths to each remote server.',[
      ['a','Rack A · Sender','Hosts reach the rest of the cluster through leaf A. A single leaf per rack makes that leaf a local failure point.'],
      ['fabric','Shared spine layer','Both spines connect to every leaf in this example. The chosen outbound next hop stays stable for a flow while membership is unchanged.'],
      ['b','Rack B · Destination','Leaf B routes to the local replica. Both spine paths converge at this switch.'],
      ['c','Rack C · Destination','The second replication stream ends on a separate server behind leaf C.']
    ],[
      ['leader','service','Log leader A',0,1,'a','Entry 118','Replicate W42','The application opens separate streams for B and C. The network chooses a path for each transport flow without interpreting document IDs.'],
      ['nic','device','Server A NIC',1,1,'a','Host interface','Next hop is leaf A','The host routes traffic for both remote server subnets via its default gateway. Each packet retains the destination IP of the remote server.'],
      ['leaf','gateway','Leaf A',2,1,'a','Top-of-rack switch','ECMP via S1 or S2','Equal-cost multipath routing selects among available next hops for the destination prefix. In this example the switch uses flow attributes to keep packets of one connection together.'],
      ['s1','device','Spine S1',3,0.5,'fabric','Routed uplink','Chosen for flow B','Traffic from A to B happens to select S1. The spine forwards toward leaf B using the route to the destination subnet. S1 can also reach C.'],
      ['s2','device','Spine S2',3,1.5,'fabric','Routed uplink','Chosen for flow C','The A-to-C connection selects S2 here. If the S1 uplink fails, a new next-hop set can also send B-bound traffic through S2.'],
      ['leafb','gateway','Leaf B',4,0,'b','Rack B subnet','Deliver to server B','Look up the destination on the local server network and forward to B. The return acknowledgment may use a different spine.'],
      ['bc','device','Server B',5,0,'b','Replica B','Receive W42','The host delivers the stream to the log follower. Packet arrival precedes the durable write, which is why the leader waits for the application response.'],
      ['leafc','gateway','Leaf C',4,2,'c','Rack C subnet','Deliver to server C','Forward the stream to C using its local route. Losing leaf C isolates that rack even when both shared spines are healthy.'],
      ['cc','device','Server C',5,2,'c','Replica C','Receive W42','The follower checks the log prefix and persists the new entry. Application retries handle a broken connection if routing changes during the transfer.'],
      ['loss','component','Route update',2,0,'','Link event','Withdraw S1 path','After a failed uplink is detected and its route withdrawn, A no longer selects S1 through that link. In-flight packets may be lost during convergence.']
    ],[
      ['leader','nic','Two flows'],['nic','leaf','Frames'],['loss','leaf','Recompute','event'],
      ['leaf','s1','Flow B'],['leaf','s2','Flow C'],['s1','leafb','To B'],['s2','leafc','To C'],
      ['s1','leafc','Alt C'],['s2','leafb','Alt B'],['leafb','bc','Forward'],['leafc','cc','Forward']
    ],[
      ['Send a replication stream to B','leader nic leaf s1 leafb bc'],
      ['Send a replication stream to C','leader nic leaf s2 leafc cc'],
      ['Reach B after the S1 uplink fails','loss leaf s2 leafb bc'],
      ['Reach C over the other equal-cost path','leaf s1 leafc cc']
    ])

  view('rack-provisioning','Bring a replacement server online',
    'Prepare a replacement host for rack A using a separate management network. Follow its inventory record, first boot and workload checks. A successful management probe alone cannot admit a replica.',[
      ['control','Provisioning service','The control service compares desired placement with observed hardware. Each task records the expected asset identity and operation ID.'],
      ['oob','Independent management network','A management switch and a dedicated controller interface remain reachable during an operating system restart if the management hardware is healthy.'],
      ['host','Replacement server · Rack A','The host runs an image installer and a node agent before receiving workloads. The controller and production NIC are separate interfaces on the same asset.'],
      ['serve','Admission checks','A host may join as an empty learner only after management identity, local configuration and production connectivity pass.']
    ],[
      ['operator','person','Cluster operator',0,0,'','','Replace server A','An operator records the replacement host for the lost rack-A capacity. The original host stays excluded while its replacement is prepared.'],
      ['inventory','store','Asset inventory',1,0,'control','Rack A · U18–19','Server A2','Reserve two adjacent units for A2 and associate the expected asset ID with its management and production interfaces. Keep the old host record for reconciliation.'],
      ['plan','service','Provisioner',2,0,'control','Desired state','Image H6 · learner','Issue one operation for A2 with the expected host image and initial learner role. A repeated request resumes its recorded stage instead of starting another installation.'],
      ['switch','device','Management switch',3,0,'oob','Out-of-band link','Dedicated uplink','Use a separate management network for controller health and boot coordination. A healthy management path says nothing about reachability over the leaf-spine fabric.'],
      ['bmc','device','Host controller',4,0,'oob','BMC · A2','Confirm asset ID','The baseboard management controller reports the hardware identity and coordinates the next boot. It can respond independently of the workload operating system.'],
      ['catalog','bucket','Image catalog',5,1,'','Approved image H6','Versioned host image','Provide the same approved image version named in the host plan through the provisioning network. Retain the version so later checks can detect a mismatch.'],
      ['install','component','Image installer',4,1,'host','Provisioning link','Write local image','The installer reads H6 from the image catalog and prepares the local system volume. It reports failure rather than advertising the host as ready after an incomplete install.'],
      ['agent','component','Node agent',3,1,'host','Image H6','Report host facts','On first boot the agent reports the observed identity, image version and available storage. The provisioner compares those values with the reservation.'],
      ['nic','device','Workload NIC',3,2,'host','Production subnet','Check both peers','Exercise the production path through leaf A to both surviving voters. This is separate from the earlier management check.'],
      ['peers','gateway','Peer endpoints',2,2,'serve','Rack B and C','Check reachability','Record connectivity from the replacement to the current cluster endpoints. A successful probe still leaves the new log replica empty.'],
      ['gate','decision','Ready to join?',2,1,'serve','','','Require the correct asset and image, local storage health and live peer connectivity. Hold the host out of the cluster if any check fails.'],
      ['admit','service','Register learner',1,1,'','Non-voting replica','Request catch-up','Register A2 as a non-voting learner so it can receive a snapshot and recent log entries. A later membership operation determines when it can vote.'],
      ['blocked','client','Hold placement',1,2,'','Operator review','Keep A2 out of use','Expose the failed check and asset ID to the operator. Existing traffic stays on the surviving servers until the problem is corrected.']
    ],[
      ['operator','inventory','Reserve'],['inventory','plan','Host spec'],['plan','switch','Request','command'],['switch','bmc','Boot','command'],
      ['bmc','install','Start'],['catalog','install','Image H6'],['install','agent','Reboot'],['agent','nic','Probe'],
      ['nic','peers','Connect'],['peers','gate','Results'],['agent','gate','Host facts'],['gate','admit','Yes'],['gate','blocked','No']
    ],[
      ['Prepare A2 through its management port','operator inventory plan switch bmc install agent gate admit'],
      ['Verify the production path','catalog install agent nic peers gate admit'],
      ['Hold a host after a failed probe','agent nic peers gate blocked']
    ])

  view('rack-recovery','Recover after losing the leader rack',
    'Rack A becomes unreachable after W42 was committed but its receipt was lost. Follow a new election, an idempotent retry and the eventual return to three healthy voters.',[
      ['election','Surviving voters B and C','Two of the original three voters can elect a leader. Losing either surviving voter before recovery would stop further majority writes.'],
      ['clients','Recover the client request','A retried request carries its original operation ID. The application stores each result as part of the replicated state.'],
      ['rebuild','Replace lost capacity','Provisioning supplies a new host named A2. The cluster copies state to it before the replacement can participate in elections.']
    ],[
      ['lost','device','Rack A offline',0,1,'','Lost leader','Receipt for W42 lost','Leader A had persisted entry 118 and received a durable acknowledgment from B. The client timed out before it received the publish receipt.'],
      ['timer','component','Election timeout',1,1,'election','B misses heartbeats','Start term 10','After its election timer expires, B advances the term and requests votes. A timeout may reflect a partition, so the protocol still requires a majority.'],
      ['vote','decision','Majority?',2,1,'election','','','B votes for itself. C grants a vote if B has an up-to-date log and C has not already voted for another candidate in this term. Two votes are sufficient.'],
      ['c','store','Voter C',2,0,'election','Through entry 117','Check B’s log','C compares the last log term and index with B’s advertised position. In this example B already has entry 118, so C can grant its term-10 vote.'],
      ['leader','service','Leader B',3,1,'election','Term 10','Confirm committed log','B replicates the missing entry and a current-term no-op to a majority. It waits for the state machine to apply W42 before resolving a retry.'],
      ['pause','client','Writes paused',2,2,'','No majority','Retry later','Without a majority, a single reachable voter cannot safely accept new writes. The old leader also cannot commit new operations by itself in an isolated rack.'],
      ['retry','client','Client retries',5,0,'clients','Same payload','Operation W42','The author retries the identical revision with its original operation ID. A new identifier would make a duplicate submission harder to distinguish.'],
      ['router','gateway','Write router',4,0,'clients','Leader hint','Forward to B','Refresh the cached leader after the topology change. Requests to stale endpoints may need a bounded retry before reaching B.'],
      ['result','store','Applied results',4,1,'clients','Replicated table','W42 → D17 v3','Look up W42 in the applied state and verify that the submitted payload matches. Return its earlier result without creating another document revision.'],
      ['receipt','client','Recovered receipt',5,1,'clients','Saved outcome','D17 v3 confirmed','The client now knows its original publish succeeded. Keep operation results for the documented retry interval so delayed duplicates remain recognizable.'],
      ['learner','device','Replacement A2',3,2,'rebuild','Non-voting member','Empty local state','The replacement server passed its admission checks. Retire the unavailable voter through a committed membership change and add the new identity as a learner.'],
      ['copy','component','Replica transfer',4,2,'rebuild','Snapshot + log tail','Catch up to B','Install a consistent snapshot and replay the remaining entries. Compare the learner’s applied position to the leader’s current committed index.'],
      ['promote','service','Restore three',5,2,'rebuild','Membership change','B, C and A2','After catch-up and health checks, commit promotion of the learner using the cluster membership protocol. Retain the old host’s retired identity if rack A reappears.']
    ],[
      ['lost','timer','Silence','event'],['timer','vote','B votes'],['c','vote','C votes'],['vote','leader','Yes'],['vote','pause','No'],
      ['leader','result','Apply'],['retry','router','Retry'],['router','result','Look up'],['result','receipt','Reuse'],
      ['leader','learner','Admit','command'],['learner','copy','Request'],['copy','promote','Ready','event']
    ],[
      ['Recover the committed write','lost timer vote leader result receipt'],
      ['Reuse the result on a client retry','retry router result receipt'],
      ['Catch up the replacement before voting','c vote leader learner copy promote'],
      ['Pause writes without a majority','lost timer vote pause']
    ])
}
