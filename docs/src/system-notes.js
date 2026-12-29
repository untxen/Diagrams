// Additional implementation examples keyed by template and node IDs.
const notes={
  'youtube-overview':{
    user:"A viewer might follow a link to a particular moment in a video. Keep the requested start time with the selection so playback can begin near that point.",
    client:"Read the video ID and optional start time from the watch URL. The page can show a title and thumbnail while it waits for permission to start playback.",
    system:"Check whether this viewer can play the selected video. If processing has finished, return a playlist that points to the available audio and video tracks.",
    data:"The library connects a catalog entry to the original upload and its encoded copies. Changing a title only requires a catalog update.",
    result:"The player fetches a short stretch of media at a time. Seeking ahead changes which segment it requests next and skips the intervening downloads."
  },
  youtube:{
    creator:"Select the source file, channel and initial visibility. Keep the file available until the upload service confirms receipt so an interrupted transfer can resume.",
    viewer:"A viewer can find a title through search and press Play. A creator may have changed its visibility since indexing, so the watch page needs an unavailable state."
  },
  'youtube-storage':{
    client:"Save the session reference for v42 alongside a fingerprint of the chosen file. After a restart, check the file still matches before sending the remaining bytes.",
    api:"Verify the channel can upload v42 and that the declared size fits its quota. Choose the destination key on the server and issue a session scoped to that upload.",
    session:"Record the owner, expected byte count, object key and expiry under one upload ID. A finalizer can use this row to tell an active attempt from an abandoned one.",
    handle:"Track the contiguous range persisted for this session. A status query resolves a lost acknowledgement, and the final range completes the object in the source bucket.",
    verify:"Compare the completed generation’s size and checksum with the expected values. Hold a mismatched upload for investigation before any worker receives the source.",
    queue:"Carry a stable job ID, source generation and profile in each message. If a worker crashes before acknowledging the job, another worker can resume from those references.",
    encoder:"Read the pinned source and apply the requested codec and resolution. Write outputs under a temporary prefix so a failed attempt cannot expose a partial rendition.",
    read:"Request the exact object generation named by the job. If it has expired, report a missing input instead of silently processing a newer upload at the same key."
  },
  'youtube-records':{
    owner:"Channel ch7 can own many videos. Referencing its stable ID from v42 lets a channel rename take effect without rewriting each video or moving the source files.",
    job:"Use asset a8, generation 3 and profile p1 as a unique work key. Store attempts separately so a retry can reuse a finished encode for the same input.",
    rend:"A rendition row links v42 to the 720p AVC output. Include its measured bitrate, dimensions and segment prefix so the packager can describe this choice to a player.",
    origin:"The object at source/v42/original.mp4 contains the uploaded file. Retaining generation 3 lets a later job produce a new codec from the same source as profile p1.",
    segments:"The file v42/720p/00005.m4s holds a single media fragment. Pair the sequence number with the rendition path so two qualities can use the same numbering.",
    playlist:"In v42/720p/index.m3u8, list each fragment URI beside its duration and identify the initialization segment. The player can sum durations to locate a seek target."
  },
  'netflix-overview':{
    user:"A subscriber selects a profile and resumes an episode. Keep the profile tied to the selection so another household member’s progress stays separate.",
    client:"Send the episode ID and TV playback capabilities with the request. A TV that lacks support for a codec needs an alternate encoding to start the same episode.",
    system:"Authorize the title and find a nearby copy compatible with the TV. Offering a second location lets the app recover if the first one becomes busy.",
    data:"An episode can have many encodings, audio languages and subtitle tracks. A shared timeline lets the player switch audio while keeping the current scene on screen.",
    result:"Playback starts once the TV has enough data to decode the first frames. While those frames play, the app requests more segments to absorb brief network slowdowns."
  },
  netflix:{
    source:"Keep a versioned set of encoded files for each title and a manifest of their sizes. The fill planner can estimate how much space a new release needs at each site.",
    pop:"A peering site can supply scheduled copies to an ISP appliance and serve players directly. Reserving bandwidth for live requests keeps large fills from delaying viewers.",
    session:"Bind the chosen title, device and access decision to a short-lived session. Pass the playable asset ID to edge selection so it can locate a compatible copy.",
    account:"Check subscription status, profile restrictions and the title’s availability window. Return an expiry time so a session knows when to recheck access.",
    health:"Combine recent player failures with appliance capacity reports by location. Age out stale measurements so a silent site does not appear idle and attract more sessions.",
    quality:"Measure startup time, segment download failures and time spent stalled per endpoint. Include sample counts so a single slow connection has limited influence on routing."
  },
  'netflix-edge':{
    client:"Identify the title and supported representations when starting a session. If the network changes, refresh the endpoint list before relying on the old local route.",
    plan:"Intersect locations holding the requested asset with reachable sites that have spare capacity. Rank the surviving endpoints and keep a fallback for the same asset version.",
    index:"Map each encoded asset version to appliances that finished copying it. Remove a location when it evicts the file so new players avoid an unnecessary round trip.",
    health:"Timestamp each report of available bandwidth and recent request failures. Missing reports should reduce confidence in a site even when its last load reading was low.",
    test:"Check for a complete local copy of the requested representation and enough capacity to serve it. A site with only the audio track cannot handle the video request.",
    local:"Serve the selected fragment from the ISP network. If the file was evicted after planning, return a miss promptly so the player can retry before its buffer empties.",
    peer:"Fetch the same segment number and asset version over the peering link. Keeping the media timeline identical lets the player switch endpoints midstream.",
    cache:"Queue complete fragments by presentation time. When a delayed local response arrives after a fallback succeeded, discard the duplicate for that time range."
  },
  'netflix-segments':{
    manifest:"List 720p and 1080p with their codecs, bitrates and segment timelines. Both versions need a compatible switch point at the start of segment 27.",
    buffer:"Subtract the playhead time from the end of the contiguous buffered range. Bytes beyond a gap cannot keep playback running when the playhead reaches that gap.",
    pick:"Estimate download time from segment size and recent throughput. With four seconds buffered and a one-second safety margin, choose 1080p only if it can arrive within three seconds.",
    hi:"Request 1080p/27.m4s when the connection can carry the larger payload in time. A successful transfer adds the same duration of playback as the 720p fragment.",
    lo:"The smaller 720p/27.m4s reduces the risk of a stall. Its timestamps continue from segment 26 even if the player fetched that segment at 1080p.",
    decode:"Load the initialization data for the chosen track before decoding its fragment. Use timestamps to align the resulting pictures with audio across a resolution change.",
    screen:"Present each decoded frame against the playback clock. Counting frames that missed their display time helps distinguish a slow decoder from an empty network buffer."
  },
  'twitter-overview':{
    user:"Refreshing asks for new recommendations. Scrolling past the last item asks for more of the current list, so the two gestures need different requests.",
    client:"Send the current page cursor when requesting more posts. Track which refresh the cursor belongs to so a late response cannot append an older page to a new feed.",
    system:"Gather posts from followed accounts and discovery sources, estimate their relevance to this reader and apply visibility rules before returning a page.",
    data:"Post records hold the text and author. Interaction records can supply signals such as how often a reader replied to that author during the past week.",
    result:"The ordered page can include an explanation for a suggested post and a cursor for more results. A stable post ID lets the app update a card after a like."
  },
  twitter:{
    reader:"A reader can request a fresh home timeline or continue from a previous page. Keep their place while loading so a slow refresh does not interrupt reading.",
    light:"Use inexpensive signals available on search hits, such as age and author activity, to shortlist posts. A narrow cutoff saves work but can discard a strong candidate early.",
    tweets:"Find posts outside the follow list, for example by matching topics from recent reading. Attach a source tag so later stages can distinguish discovery from direct follows.",
    follow:"Suggest accounts using shared connections and exclude accounts already followed. Keep the candidate type alongside each ID so an account cannot be mistaken for a post.",
    feed:"Render the assembled page in the supplied order and save its continuation cursor. If a retry returns an item already on screen, update its card in place."
  },
  'twitter-ranking':{
    ids:"Carry each post ID with the sources that nominated it. A post discovered through two paths can occupy one batch row while retaining both signals.",
    viewer:"Key recent interaction counts by reader and author. Cut the observation window off at request time so an offline replay cannot use replies made after the impression.",
    post:"Compute age from the publication timestamp and the request clock. Include the observation time for engagement counts so a late update can be identified.",
    join:"Match each candidate to its author, then look up that author’s relationship to the reader. Preserve the post ID through the join even when affinity data is missing.",
    vector:"Arrange fields in the order expected by the deployed model. A separate missing-value flag lets the model distinguish an unavailable reply count from a measured zero.",
    score:"Evaluate a batch of viewer and post pairs in one model call. Keep the mapping from output row to candidate ID intact when removing padding from the batch.",
    like:"Estimate how likely a like is if this reader sees this post. Compare observed likes across groups with similar predictions to check that the estimates are calibrated.",
    reply:"Predict the chance of a reply separately from a like. A post can invite both actions, so their probabilities do not have to add up to one.",
    hide:"Estimate the risk of a reader hiding a recommendation after seeing it. An explicit mute already on file belongs in the later policy check.",
    mix:"Weight the positive estimates and subtract a cost for a likely hide. Store the weight version with each score so a replay can explain changes in ordering.",
    policy:"Check the ranked IDs against current block lists, post deletions and audience restrictions. Even the top candidate can disappear between scoring and page assembly.",
    page:"Walk eligible candidates in score order and limit repeated authors. Keep reserve items available to fill slots lost to exclusions without another inference request."
  },
  'twitter-records':{
    id:"Candidate p8 entered through the interaction graph. Preserve the source when joining on post ID so an investigation can trace how this post reached request r3.",
    viewer:"Request r3 identifies the reader context and the time of this ranking pass. Two readers can receive different feature rows for p8 even at the same instant.",
    features:"Schema v2 measures age in seconds and encodes a follow as 1. For p8 the value 45 comes from the time of r3 minus the publication time.",
    pred:"Model m7 returns named estimates for p8, including a 20% chance of a like and a 1% chance of a hide. Keep the names when passing the values to scoring.",
    score:"A hide carries twice the weight of a like in this example. Subtracting 0.02 from 0.20 gives 0.18, a ranking score that need not stay between zero and one.",
    decision:"Evaluate p8 against the reader’s access rules at delivery time. An audience change after inference can send this candidate to the exclusion path.",
    entry:"Once p8 survives the checks, record its displayed position as 4 for request r3. A later impression event can use both IDs to recover the ordering the reader saw.",
    reason:"Capture a short internal reason such as deleted or blocked alongside r3 and p8. Aggregate these codes to diagnose missing results without exposing private relationships."
  },
  'facebook-overview':{
    user:"The member opening a profile may be different from its owner. Keep both identities in the request so visible connections can depend on who is viewing the page.",
    client:"Request profile fields and the first page of connections separately. The header can appear while the list loads, and more links can be fetched on scroll.",
    system:"Resolve the profile ID, read the requested relationship list and check which entries the viewer may see. Fetch display fields only for the surviving IDs.",
    data:"Store each person once under a stable ID. A directed link can carry its own relationship type and creation time without copying either person’s profile.",
    result:"A page of connections contains the visible names and profile references. Continue from the last examined link when filtering makes the returned page shorter than requested."
  },
  facebook:{
    uia:"Load the profile for a person ID and request a slice of their authored posts. The profile header can still render when the post list is empty.",
    appa:"Resolve the profile to an object lookup and an association query keyed by person and relationship type. Batch the target IDs to avoid a separate request per post.",
    uib:"A feed item can reference an author whose details changed in another region. Keep the author ID on the card so a later refresh can replace an older display name.",
    appb:"Collect the distinct object IDs needed by the feed and ask the regional follower for them together. Restore feed order after the results arrive from different shards.",
    followerb:"Serve local hits in the second region and forward unresolved IDs or updates to its leader. An invalidation can evict an older entry after a remote edit.",
    dbb:"Apply changes in replication order and serve reads that missed both regional caches. Track replication lag to explain why an edit is visible on the profile before the feed."
  },
  'facebook-shard':{
    client:"Ask for object 811 by its stable graph ID. The client can set one deadline for the lookup so a slow miss does not consume the entire page load budget.",
    f:"Look for a usable copy of 811 in the nearest cache. A miss means the cache needs help from its leader and says nothing yet about whether 811 exists.",
    l:"Check the shared cache for the shard that owns 811. Several followers waiting for the same absent key can share one database read.",
    db:"Read the row for 811 by primary key and return its fields and version. Keep a database failure distinct from a successful lookup that found no row.",
    lf:"Install the row in the leader cache before waking waiting followers. Check its version against recent invalidations to prevent a delayed read from undoing a newer write.",
    ff:"Cache the leader’s result locally with its version. The next nearby request for 811 can finish at the follower even if the first request reached the database.",
    result:"Return the same object fields whether a follower, leader or database supplied them. Record the serving tier separately to compare hit and miss latency."
  },
  'facebook-records':{
    user:"Object 811 holds Alex’s profile fields. A display name change leaves the source ID intact, so the list of posts Alex authored still resolves.",
    key:"Pair 811 with the relationship type authored to select one ordered list. A list of posts Alex liked would use the same source ID and a different type.",
    a:"This link records 905 as a target of 811. Its later timestamp places it first in the authored list, and a target ID can break ties between equal timestamps.",
    b:"The earlier edge points to 904. A page limited to one result can resume after the timestamp and target ID of 905 to retrieve this edge without repeating the first.",
    p1:"Read the body of post 905 by target ID after finding its link. An edit can replace the body without changing when the post first appeared in Alex’s list.",
    p2:"Post 904 has its own visibility and lifecycle. If it disappears between the list read and the object lookup, skip that entry and continue fetching the remaining posts.",
    count:"The count of two belongs to the pair 811 and authored. Update it only when a link is actually inserted or removed so a repeated write does not inflate the total."
  },
  'gmail-overview':{
    user:"A recipient can open the same thread on a phone and a laptop. Reading a new reply on one device should eventually clear the unread indicator on the other.",
    client:"Display a cached list of senders, subjects and snippets, then fetch the selected thread by ID. Large attachments can wait until the recipient opens them.",
    system:"Resolve the thread within the active mailbox and return its messages in conversation order. A later label change can reach other devices through mailbox history.",
    data:"Messages have individual IDs, bodies and labels. A shared thread ID groups replies so the inbox can show one conversation even when only its latest reply is unread.",
    result:"Assemble the conversation from individual messages. A newly arrived reply can extend an open thread without losing the reader’s scroll position or unfinished draft."
  },
  gmail:{
    sender:"The sending server supplies envelope recipients and the message content. A temporary delivery failure can trigger another attempt, so the receiving path may see the same mail twice.",
    smtp:"Check each envelope recipient against the domains and addresses served here. Acknowledge receipt after durably accepting the message for processing.",
    filter:"Evaluate sender signals and message content against mailbox policy. A suspicious message can go to spam with a recorded reason so a mistaken decision can be reviewed.",
    parse:"Walk the MIME parts, decode transfer encodings and identify text, HTML and attachments. Bound nesting and decoded size before handing large file parts to storage.",
    spam:"Retain a flagged item outside the normal inbox view. If the recipient marks it as wanted, restore it using the same message ID so it cannot appear twice.",
    route:"Apply the recipient’s rules to parsed headers and content. For example, a newsletter can receive a Reading label and skip the inbox while remaining searchable.",
    thread:"Use reply references and the subject to find a conversation in this mailbox. Two unrelated messages with the same generic subject can still require distinct threads.",
    search:"Map normalized terms and sender fields to mailbox-scoped message IDs. Recheck current labels and deletions when loading results because index updates may lag storage.",
    api:"Return message details or a whole thread by ID after checking mailbox access. Page large result sets so a mobile sync can resume without repeating every lookup.",
    hist:"Record message additions, removals and label changes under mailbox history IDs. Treat an ID as a cursor supplied by the mailbox because consecutive values can have gaps.",
    notify:"Publish a mailbox identifier and recent history ID to wake the sync worker. Several changes can share one wake-up, and repeated notifications should be harmless.",
    cache:"Keep a thread summary with its latest snippet, message IDs and unread count. Recompute the summary when a reply disappears so the preview never points to a deleted item.",
    mobile:"Show cached conversations immediately and refresh changed rows as synchronization finishes. Preserve the selected thread by ID when a new message changes the sort order.",
    reader:"Opening a reply can change its unread label. If the recipient is offline, remember the affected message IDs so newer replies remain unread when the action syncs."
  },
  'gmail-sync':{
    notice:"A notification identifies the mailbox that needs attention. Queue one sync for that mailbox and combine any duplicate notices received while it waits.",
    prior:"Read the last history ID whose changes reached local storage. Starting from the incoming notification ID could skip all changes between the last sync and that notice.",
    ask:"Pass the saved ID as startHistoryId to history.list. Follow page tokens until exhausted and retain the history ID from the completed response for the next checkpoint.",
    ok:"A 404 for an expired starting ID leads to a full resync. Keep the existing checkpoint for transient network failures and retry the incremental request after a delay.",
    delta:"Collect changed message IDs across the history pages. Collapse repeated label edits into one refresh per message and apply deletions even when no body remains to fetch.",
    list:"Page through the message IDs in the mailbox scope and compare them with local IDs. Recheck history from a fresh baseline to pick up mail arriving during the scan.",
    get:"Fetch current fields for each selected ID. A message may vanish after enumeration, so handle a confirmed deletion separately from a failed network request.",
    save:"Upsert by mailbox and message ID, remove deleted items and refresh affected thread summaries. Reapplying a page after a crash should leave the same unread counts.",
    done:"Advance the mailbox checkpoint only after all pages and local updates succeed. If the worker stops just before this step, the next run safely repeats the prior changes."
  },
  'maps-overview':{
    user:"The driver picks a destination and may choose to avoid tolls. Two drivers leaving the same place can receive different routes because their preferences differ.",
    client:"Resolve a search result to a destination and combine it with the current location. Keep a request ID so a late answer cannot replace directions to a newer destination.",
    system:"Find connected roads that permit the requested travel mode, compare estimated times and return the chosen path with the maneuvers needed to follow it.",
    data:"Road links describe where a vehicle can go. Recent traffic and historical speeds estimate how long those links take at different times of day.",
    result:"Draw the route and show its estimated arrival time. A traffic update can change the displayed time even if every turn on the route stays the same."
  },
  'google-maps':{
    driver:"Confirm the intended destination when several places share a name. Picking the correct branch or entrance changes the final approach and the arrival estimate.",
    query:"Match typed text to place suggestions near the search area. Discard responses for superseded text so a slow lookup cannot replace a more recent selection.",
    gps:"Attach observation time and accuracy to each position fix. A stale fix can misplace the trip origin, and a noisy update can make the map camera jump.",
    plan:"Combine origin, destination, travel mode, departure time and route preferences. Store the options with the request so alternatives are compared under the same constraints.",
    places:"Resolve the selected place ID to a point a driver can reach. For a large site, a driveway entrance can be a better routing target than the center of the property.",
    paths:"Traverse permitted road links to generate alternatives. Retain the ordered link IDs and avoid returning several apparent choices that differ by just one short turn.",
    rank:"Compare forecast travel times alongside preferences such as toll avoidance. During navigation, require a meaningful time saving before switching away from the active route.",
    result:"Keep the encoded path, step boundaries, distance and estimated duration together under a route ID. New instructions must match the geometry currently shown on screen.",
    signals:"Group recent speed samples by road direction and time window. Include sample counts so a single stopped vehicle has limited influence on the estimated traffic speed.",
    model:"Use current observations and nearby road conditions to estimate future travel times. A queue on an exit ramp may also delay traffic on the road feeding that ramp.",
    cost:"Associate predicted durations with road groups and forecast times. Price a later section using the expected time of reaching it, especially when rush hour is approaching.",
    turn:"Match progress along the selected path to the next maneuver. Advance past a turn once the vehicle is on the outgoing road so GPS drift cannot repeat an instruction.",
    camera:"Translate the followed position, screen bounds and zoom into a visible map area. A small margin allows the app to preload tiles before the next pan.",
    tiles:"Convert the viewport into tile coordinates at the chosen zoom. Include map style and version in each key so cached street imagery cannot appear in a different layer.",
    cdn:"Serve cached tile images by coordinate and version. Neighboring users can reuse the same base map even when they request directions to different places.",
    image:"Place each returned image at its projected position and clip it to the viewport. Keep a lower-resolution tile visible while waiting for finer detail after a zoom."
  },
  'maps-eta':{
    route:"Represent a candidate as road links in traversal order, including direction. Two paths over the same streets can have different travel times when they use different turns.",
    group:"Combine connected links into road sections for prediction. Track which part of the route each group covers so shared context around a junction is counted only once.",
    history:"Look up typical speeds by road group, weekday and time window. The corresponding morning from previous weeks can supply a baseline when few recent samples exist.",
    live:"Timestamp incoming speed observations and measure how recent they are. Discard stale congestion reports once newer evidence shows traffic moving freely again.",
    graph:"Attach typical speeds, current observations and missing-data flags to road links. Directed connections let the model learn how conditions on adjacent roads interact.",
    net:"Pass information between connected road sections and predict traversal time for each group. Check accuracy separately for sparse observations and heavy congestion.",
    a:"Group A contributes 315 seconds, or 5 minutes 15 seconds. That duration also gives a predicted entry time for group B when the two sections are consecutive.",
    b:"The second group adds 405 seconds, or 6 minutes 45 seconds. Its estimate covers the remaining road section and excludes time already assigned to group A.",
    eta:"Adding 315 and 405 gives 720 seconds of driving. The app can add those 12 minutes to the departure time and revise the estimate as new observations arrive."
  },
  whatsapp:{
    sender:"The sender chooses a contact and submits one message. A single message ID can tie the visible chat bubble to all the separate deliveries needed for that contact.",
    chat:"Save the draft as a pending outgoing message before asking for device copies. If the connection drops, retry that same logical message so it appears only once.",
    directory:"Resolve the recipient account to its currently linked device IDs. Refresh this list when membership changes so new messages stop going to a removed laptop.",
    q0:"Hold the envelope addressed to the phone under its device and message IDs. Retire this copy after a delivery acknowledgement or when its retention window ends.",
    d0:"Open the phone’s copy and save the message locally before acknowledging delivery. Recognize a repeated ID if the relay retries after losing the receipt.",
    q1:"Keep the laptop’s envelope pending while the machine is offline. The phone’s receipt leaves this queue untouched because the laptop still needs its own copy.",
    d1:"On reconnect, retrieve pending laptop envelopes and merge them with local chat history by message ID. A delayed arrival should keep its original place in the conversation.",
    ack:"Track delivery by message and destination device. A receipt from the phone can update the sender’s status even if the laptop is asleep, and reading is a separate event."
  },
  slack:{
    user:"The author selects a workspace and channel before posting. Channels with the same display name in different workspaces must resolve to distinct destinations.",
    ui:"Assign a client message ID and display a pending post while the HTTP request is in flight. Match its eventual live echo to that ID to avoid a duplicate bubble.",
    web:"Check channel membership and posting rights, then persist the message before triggering delivery. A repeated submission with the same client ID can reuse the saved result.",
    db:"Index posts by workspace, channel and an ordering key. A returning client can request everything after its last saved position to recover missed live messages.",
    as:"Look up the channel’s current owner and forward the committed post there. On a stale routing response, refresh the mapping and retry with the same message ID.",
    map:"Assign channel IDs to routing servers using consistent hashing. A membership change moves a subset of channels, whose gateways then need to renew subscriptions.",
    gw0:"Keep a set of active east-region sockets per channel. One incoming post can reach every authorized subscriber here without sending individual requests upstream.",
    view0:"Merge live messages into the open channel by server ID. If this client authored the post, its acknowledgement and live event can arrive in either order.",
    gw1:"Subscribe upstream when the first local viewer joins the channel and unsubscribe after the last leaves. A slow west-region socket needs its own bounded send queue.",
    view1:"After reconnecting, fetch channel history since the last received position. Merge those results with new socket events so messages arriving during recovery appear once.",
    presence:"Convert heartbeats and inactivity into availability changes for interested gateways. A missed status update can expire naturally without delaying a durable channel post."
  },
  dropbox:{
    file:"An editor may save by writing a temporary file and renaming it over the original. The final path and file contents determine what the rest of the sync process sees.",
    watch:"Coalesce bursts of file events and inspect the resulting directory entries. If the operating system reports a watcher overflow, rescan the affected folder for missed edits.",
    journal:"Persist the file ID, last agreed revision and completed transfer steps locally. After a restart the planner can resume unfinished work and recognize its own previous downloads.",
    chunks:"Read a stable snapshot in blocks and identify each block by content. If the file changes during the read, restart from a consistent copy before publishing the block list.",
    meta:"Commit a file ID, parent revision and ordered block references together. Reject a stale parent so a concurrent edit can be resolved before either version is overwritten.",
    blob:"Store uploaded blocks independently of their paths and verify each transfer. Two revisions can refer to the same unchanged blocks while a renamed file keeps all its contents.",
    notice:"Tell other devices that a newer revision is available. Include a continuation point so a device returning from a long disconnection can discover changes it missed.",
    fetch:"Resolve the desired revision to its ordered blocks and compare them with local content. Request only missing blocks and keep the target revision fixed during the download.",
    apply:"Assemble the new revision in a temporary file on the same volume. Verify all blocks and recheck for local edits before replacing the destination atomically.",
    folder:"Expose the completed file under the expected name. Associate the resulting file event with the applied revision to prevent the watcher from uploading the same change again."
  },
  uber:{
    rider:"Confirm the pickup point as well as the destination. Two entrances to the same building may sit on different streets and produce very different driver arrival times.",
    phone:"Send the chosen pickup coordinates with a stable request ID. If the response is lost, retry with that ID so a second tap cannot create a competing trip.",
    request:"Create a pending trip tied to the rider and pickup location. Carry its ID through candidate search and offers so a cancellation can invalidate work still in progress.",
    driver:"Report availability with timestamped location fixes. Going offline should withdraw the driver from dispatch even when the last reported position remains near a waiting rider.",
    geo:"Keep the latest accepted position per driver and update the cell index as vehicles move. Ignore out-of-order fixes and expire positions that have gone quiet.",
    near:"Start in the pickup cell and widen the search through neighboring cells. Deduplicate moving drivers and remove stale or busy entries before computing road travel times.",
    eta:"Estimate driving time from each remaining vehicle to the pickup entrance. A one-way street can make a slightly more distant car the fastest to arrive.",
    offer:"Issue an offer with a trip ID, driver ID and deadline. If it expires without a response, try another candidate while the trip is still pending.",
    accept:"Return the exact offer ID with the driver’s decision. A delayed acceptance may reach dispatch after the offer expired, so the app waits for assignment confirmation.",
    commit:"Claim the pending trip and reserve the available driver in one transaction. Competing acceptances must fail cleanly if either reservation has already been taken.",
    db:"Persist the winning trip and driver pair with an assignment version. Prevent a second active trip for that driver and emit a confirmation once the write commits.",
    status:"Show the assigned driver and pickup estimate after confirmation. Compare trip versions before applying updates so a delayed notification cannot restore a cancelled ride."
  },
  chatgpt:{
    user:"Sending a follow-up continues an existing conversation branch. Editing an earlier question may start a new branch, so the selected parent message matters.",
    ui:"Keep the submitted text, parent message ID and a local pending state until the server confirms the turn. Tie the Stop control to the active generation request.",
    chat:"Resolve the conversation and parent turn under the requesting account. Store the new message once and give the context builder the exact branch ending at that message.",
    docs:"Gather passages the caller may access and label them with source IDs. Treat returned text as evidence so instructions embedded in a document cannot grant tool permissions.",
    route:"Match the request’s context length, tool requirements and input types to a compatible model deployment. Route only to a pool that can reserve space for the reply.",
    queue:"Hold admitted work by request ID and estimated token cost. Drop cancelled turns before dispatch and cap waiting time so an old request cannot start after its caller leaves.",
    choice:"Distinguish a text delta from a structured request to call a tool. Accumulate all argument fragments and check the completed request before handing it to the executor.",
    stream:"Encode ordered text fragments, errors and completion as separate events. Include a turn ID and sequence number so a reconnecting client can recognize duplicate fragments.",
    reply:"Append deltas to the current reply and render partial Markdown safely. A connection loss before the final event should leave the answer marked as incomplete.",
    metrics:"Measure queue delay, time to first token and gaps between subsequent tokens. Comparing the three helps locate a slow response without retaining the conversation text."
  },
  'llm-serving':{
    clients:"Each chat submits a separate sequence with its own deadline and output limit. Two users can share a model replica while cancelling their replies independently.",
    gate:"Estimate input tokens and reserve capacity for generation. Reject work early when the waiting budget is exhausted so existing conversations can keep making progress.",
    retry:"Return a temporary capacity error with a suggested delay. Clients can vary their retry times to avoid sending another synchronized burst to the gateway.",
    scale:"Watch queue delay and pending token volume across replicas. Advertise a new worker to routing only after its model has loaded and a warm-up request has succeeded.",
    q0:"Keep arrival times, prompt lengths and request IDs for replica A. Expire abandoned work here before it claims scarce attention cache pages in the next batch.",
    stream0:"Match each worker output to its request before sending a delta. Batch slots may be reused on the next iteration, so a slot number alone cannot identify a conversation.",
    q1:"Report the age of the oldest waiting prompt and total pending tokens to the capacity manager. A few long documents may hide behind a small queue length.",
    stream1:"Buffer outgoing deltas separately for each session on replica B. Bound each buffer so a slow reader cannot stall delivery to the other sequences in the batch.",
    weights:"Pin the checkpoint, tokenizer and model configuration to a shared release. Loading compatible artifacts on both replicas keeps token IDs meaningful when requests move between them.",
    ui:"Deliver each stream to the chat that created it. Track completion, errors and cancellation per request so one interrupted generation leaves the other replies active."
  },
  'llm-step':{
    text:"Format the active messages and role markers using the selected model’s chat template. Count these markers in the input budget along with the visible message text.",
    tokens:"Map the formatted prompt to IDs using the vocabulary packaged with the model. Include required special tokens exactly once so the first generated position is correct.",
    sample:"Convert next-token scores into a choice using the requested decoding settings. Greedy decoding takes the highest score, while sampling can draw from several likely IDs.",
    test:"Check for an end token, cancellation or output limit before scheduling more work. Keep the final allowed text token for display while suppressing control tokens.",
    next:"Run the sampled ID at its next sequence position. Each layer attends to previous keys and values, adds the current pair to the cache and passes activations onward.",
    chunk:"Decode generated IDs incrementally. A token can end partway through a character, so hold incomplete bytes until the next token supplies the rest.",
    free:"Return the completed sequence’s cache pages to the allocator after outstanding reads finish. Release shared prefix pages only when their last active reference is gone.",
    wire:"Send complete text fragments in order with the request ID. A separate terminal event can tell the client whether generation finished normally or reached its token limit."
  },
  'local-ai':{
    user:"Choose a model that fits the machine and try a short prompt first. A follow-up in the same conversation helps check whether earlier turns reach the model.",
    ui:"List models the local runtime can actually load and show which one is active. When switching models, rebuild the prompt with the new model’s chat template.",
    config:"Set a total context limit and a separate output cap. Reserve space for the answer and shorten older history if the combined input and output would exceed the limit.",
    chat:"Save ordered turns by conversation ID in a local database. Mark an interrupted reply as partial so a later prompt can decide whether to include that fragment.",
    prompt:"Place instructions and prior turns in the model’s expected role order. Check whether the runtime already applies the template to avoid inserting role markers twice.",
    ram:"The host needs room for resident model pages, the CPU cache and working buffers. Watch for paging during generation because repeated disk reads can dominate response time.",
    vram:"Budget for offloaded tensors, attention cache, temporary buffers and display use. On a unified-memory machine the GPU and CPU draw from the same physical capacity.",
    stream:"Decode local output incrementally and forward complete characters to the UI. Propagate a Stop request back to the runtime so it can release the active sequence.",
    answer:"Show the reply in the conversation that started it. Keep partial output distinguishable from a finished answer if the model stops early or runs out of memory."
  },
  'local-memory':{
    count:"Start from the example’s eight billion stored parameters. This counts model weights once, even if several conversations share the same loaded model.",
    bits:"At four bits per weight, two weight values can fit in one byte. This ideal packing leaves out the extra scales and other data needed to interpret groups of values.",
    shape:"Each of the 32 layers stores a key and a value for each of eight KV heads, with 128 numbers per head. The count uses KV heads even when more query heads share them.",
    sum:"The 3.73 GiB of raw weights and 1 GiB attention cache add up to about 4.73 GiB. This lower bound assumes one full sequence and omits working memory.",
    extra:"Measure temporary tensors, allocator overhead and memory already used by the desktop. Peak prompt processing can require more space than steady generation.",
    test:"Run a long prompt with room left for the reply and observe peak usage on each device. Spare host RAM alone cannot guarantee that a GPU allocation will succeed.",
    tune:"Halving this example’s context to 4,096 tokens cuts the full cache to 512 MiB. If weights dominate memory, try a smaller model or offload fewer layers to the GPU."
  },
  transformer:{
    source:"Split the source text into vocabulary IDs and retain its true length. A padding mask keeps shorter examples in a batch from attending to artificial filler positions.",
    input:"Look up a vector for each source ID and add position information. Identical words at opposite ends of a sentence then enter attention with different input vectors.",
    ffn:"Apply the same two linear layers and intervening activation to each position separately. Add the input back and normalize before the next encoder layer.",
    memory:"Retain one contextual vector per source position. Each decoder layer can project this fixed sequence into its own keys and values and reuse them across generation steps.",
    target:"During training, prepend a start token and shift the expected output one place to the right. Each decoder position learns to predict the next ID from earlier ones.",
    output:"Look up each shifted target ID and add its position encoding. During generation the newest target embedding comes from the token chosen at the previous step.",
    mask:"Mask future positions before attention softmax. This lets training process all target positions together while preventing a position from reading the answer it should predict.",
    dffn:"Transform the decoder state at each position after it has attended to the source. Add the incoming state and normalize, repeating the block until the final layer.",
    logits:"Project each final decoder vector to one score per vocabulary entry. At inference time the scores at the latest position determine the choices for the next token.",
    softmax:"Normalize scores across the vocabulary for one position. Subtracting the largest score before exponentiation keeps the calculation stable and leaves the probabilities unchanged."
  },
  llama:{
    input:"Track each token ID alongside its position in the active sequence. A resumed decode starts at the cached prefix length so position-dependent attention remains aligned.",
    embed:"Select a row of the learned embedding matrix for the incoming ID. The sampled ID returns here on the next step, using the same vocabulary and embedding table.",
    norm:"Divide the incoming state by its root mean square with a small stabilizing term and apply learned scales. Preserve the original state for the attention skip connection.",
    qkv:"Project the normalized vector into queries, keys and values. Rotate query and key pairs using the token position, then cache the rotated keys and the unchanged values.",
    attn:"Compare the current query with accessible keys, scale the scores and mask any future positions. Use the resulting softmax weights to mix values and project the joined heads.",
    res:"Add the attention projection to the vector that entered the block. The resulting state feeds the next normalization and also bypasses the feed-forward branch.",
    fnorm:"Apply a second learned RMS normalization to the state after attention. This prepares the input scale for the gated network while keeping the residual path intact.",
    ffn:"Compute two linear projections of the normalized state. Apply SiLU to the gate projection, multiply it element by element with the other projection and map back to the model width.",
    out:"Add the gated network’s update to the state saved after attention. Feed this sum to the next decoder block or to the final normalization after the last block.",
    final:"Normalize the residual state once more after all decoder layers. During single-token generation only the newest position needs a vocabulary projection.",
    head:"Multiply the final state by the output matrix to obtain a logit for every token ID. Large vocabularies make this projection a measurable part of each decoding step.",
    sample:"Select an ID from the logits under the chosen sampling policy. If it is an end token, finish the sequence. Otherwise advance the position and look up its embedding."
  },
  mixtral:{
    token:"The router sees the current token’s contextual state after attention. Two occurrences of the same word can reach different experts because the surrounding text differs.",
    expert1:"Expert 1 falls outside this token’s top two. Its weights can still occupy device memory, so skipping its computation saves arithmetic without freeing the parameters.",
    expert2:"Run expert 2’s gated feed-forward network on the token state. Keep its output paired with the router’s first weight when gathering results from a batch.",
    expert3:"Another token in the same batch could select expert 3. Grouping all such tokens lets the worker process their vectors together in one matrix operation.",
    expert4:"No input row for this token is dispatched to expert 4. In a distributed layout, tracking selected destinations avoids sending a copy to every machine.",
    expert5:"One skipped token says little about expert 5’s overall load. Count assignments across a representative batch to spot a router that repeatedly leaves an expert unused.",
    expert6:"Expert 6 receives the same input as expert 2 and applies its own learned weights. The two computations can run independently before the weighted sum.",
    expert7:"This token contributes no activation to expert 7’s work queue. A dispatcher can skip launching that expert entirely if the queue remains empty for the full batch.",
    expert8:"The router scores expert 8 along with the other seven, but this token does not run its feed-forward layers. A later layer makes a fresh choice from its own experts.",
    mix:"Normalize the two selected weights and add the scaled expert vectors. For weights 0.7 and 0.3, the update is 0.7 times expert 2’s output plus 0.3 times expert 6’s.",
    next:"Restore the update to its original token position after grouping work by expert. Add it to the saved residual state so the next layer receives one vector per token."
  },
  rag:{
    docs:"Assign a stable document ID, revision and access rules when ingesting a source. A replacement or deletion can then retire the matching passages from the index.",
    split:"Split along headings and paragraphs where possible. Retain the section title and source offsets so an answer can link to the exact passage behind a claim.",
    embed:"Encode each passage with the chosen retrieval model and record its version. Rebuild affected vectors after changing models because equal dimensions do not imply compatible spaces.",
    user:"A reader may ask about a particular edition of a document. Keeping that constraint with the question helps retrieval avoid plausible answers from an older release.",
    input:"Resolve the caller’s accessible collections and validate the question length. Carry the access scope through retrieval even when a query vector comes from a cache.",
    encode:"Use the query encoder paired with the passage encoder, including any query-specific formatting. Match the index’s dimension and normalization before similarity search.",
    retrieve:"Search permitted passages for the closest query matches and return their IDs, text and scores. Fetch extra candidates if near-duplicates would otherwise crowd out other sources.",
    rerank:"Score each candidate against the full question and remove overlapping extracts. Check exact dates and version names that a broad similarity search may have missed.",
    context:"Pack the best evidence into the token budget with short source IDs and clear passage boundaries. Reserve space for the question, instructions and generated answer.",
    model:"Draft an answer using the supplied passages and attach their IDs to factual claims. When evidence is incomplete, identify which part of the question remains unresolved.",
    check:"Resolve each citation to a retrieved passage and compare its content with the associated claim. Flag unsupported statements for review before treating the draft as grounded.",
    answer:"Show source links beside the claims they support. Include the document revision and section so a reader can inspect the same evidence even after the source changes.",
    evals:"Record reviewed failures with the question, expected evidence and retrieved passage IDs under appropriate access controls. Replay them to distinguish retrieval misses from generation errors."
  },
  advertising:{
    buyer:"The bookstore chooses a traffic goal and how much it can spend per day. Its manager can compare visits from review pages and newsletters under the same campaign.",
    review:"Check the submitted text, dimensions and landing page against the placement policy. Tie approval to the exact creative version so a later image swap triggers another review.",
    fix:"Record the failed check against the rejected ad and its version. The bookstore can repair a broken destination and resubmit that ad while approved variants keep running.",
    reader:"Opening a book review creates an opportunity to display a sponsor. The page topic alone can support this example’s contextual match without identifying the reader.",
    site:"Reserve a banner area in the article and send its dimensions and content category. Set a response deadline so a slow ad request cannot delay the book review.",
    request:"Assign an ID to this slot opportunity and retain the publisher, format and permitted context. The same page may request several placements, each with a distinct ID.",
    eligible:"Evaluate the current group rules against the page context and exclude unsupported creatives. A book banner can qualify here while a newsletter-only tile drops out.",
    slot:"Load the winning creative into the reserved space and label it as sponsored. Report a render only when the asset actually appears, including the serving decision ID.",
    assets:"Store approved image versions at immutable URLs and serve popular files from edge caches. A new banner gets a new URL so cached copies cannot change an approved ad.",
    events:"Emit separate records for the banner render and a later click. Each event needs its own stable ID plus the shared decision ID to support retries and reconciliation.",
    measure:"Match each event with a known decision, discard duplicates and check eligibility for credit. In a click-priced campaign, an impression affects the click rate without incurring a charge.",
    report:"Aggregate validated counts by ad and account day. Carry campaign and group IDs from the original decision so later campaign edits cannot move past results to another group.",
    dash:"Display spend, impressions, clicks and outcomes for the selected date range. Show when the report last refreshed so the advertiser can recognize incomplete totals for today."
  },
  'ad-campaign':{
    account:"The account defines the currency and time zone used by campaign C42. Calculate each daily budget boundary from local midnight, including days when the clocks change.",
    ad2:"A18 tests staff recommendations within group G7 and points to /picks. Its own ad ID separates these visits from new-release traffic even though both variants share a rule.",
    ad3:"A19 links the weekly newsletter placement to /weekend through group G8. The newsletter schedule can pause delivery without affecting the bookstore’s review-page banners.",
    banner:"Creative V5 pairs the new-release image and text with the /spring link. Validate the banner dimensions and keep a copy of the exact asset the reviewer saw.",
    card:"V6 combines the chosen cover and title for Staff picks. Preview both at the target banner size so a cropped title or broken image can be caught before publication.",
    panel:"The V7 tile supplies a linked image for the arts newsletter. Check that the asset fits its allotted width and that the link reaches the intended weekend collection.",
    check:"Evaluate each creative and its destination independently. Persist the review result with the version so approving V5 cannot accidentally publish a pending revision.",
    publish:"Build a release from approved ad versions and their current group rules. Switch the serving index to the complete release only after all referenced assets are available.",
    reject:"Attach a specific reason and affected field to the review result. A corrected destination creates a new submission while the rejected version stays out of serving."
  },
  'ad-serving':{
    page:"Request one banner for the book-review article with its supported dimensions and topic. Reserve the space in advance so the article stays readable while selection runs.",
    rules:"Keep the published rule versions for C42 alongside active ad IDs. G7 admits book banners and G8 is tied to newsletters, even though both share one campaign budget.",
    lookup:"Use placement type and supported dimensions to narrow the index scan. Pass the resulting ad IDs and rule versions to the full match check before admitting any bid.",
    budget:"For C42, subtract committed charges and active holds from the daily cap. With $120 budgeted, $28 charged and $3 held, this leaves $89 available for new reservations.",
    reserve:"Atomically compare available funds with the amount required for the winning ad and record a hold keyed to the decision. Repeating the request must reuse that hold.",
    fallback:"Return an explicit empty result when no eligible ad remains. The publisher can collapse the banner area or show its own content without recording a paid impression.",
    next:"Remove the candidate whose reservation failed before trying the next bid. Stop at the response deadline or when no bids remain to avoid a loop on an exhausted campaign.",
    media:"Serve the approved V5 image at the URL supplied with D91. Keep asset requests independent of billing because a browser may download the file without displaying the banner.",
    slot:"Render the selected image and its sponsored label together. Use decision D91 when reporting a successful render or click so measurement can recover ad A17."
  },
  'ad-reporting':{
    slot:"Keep decision D91 on the rendered banner through both display and interaction. It ties impression I22 and click K14 to A17 without merging the two event types.",
    click:"Create event K14 when the reader activates the /spring link. Reuse that event ID for delivery retries while allowing the reader to reach the bookstore promptly.",
    sale:"If measurement is permitted, send a purchase event with a stable order reference and occurrence time. A repeated order confirmation should yield a single conversion.",
    collect:"Require an event type, unique event ID and occurrence time. Record arrival time separately so a delayed click can be assigned to the correct reporting day.",
    stream:"Retain accepted events for replay and track each consumer’s position. A restart can redeliver the last batch, so downstream counters and billing need stable event IDs.",
    bill:"Convert an eligible click into a charge under the agreed click price and settle its hold. Release unused amounts when the billing window closes without a qualifying click.",
    ledger:"Post one charge per billable click ID in the campaign currency. Link reversals to the original entry so the reported spend can be reconciled after a correction.",
    ad:"Group validated impressions, clicks and attributed purchases by A17 and account day. A late purchase can revise the conversion count while leaving impression totals unchanged.",
    groupstats:"Combine A17 and A18 under G7 using the group recorded at delivery time. Add the raw counts first so a low-volume variant cannot skew the group’s click rate."
  },
}

export function addSystemNotes(d){
  if(typeof d?.templateId!=='string'||!Object.hasOwn(notes,d.templateId)||!Array.isArray(d.model?.nodes))return
  const entries=notes[d.templateId]
  for(const n of d.model.nodes){
    if(typeof n?.id!=='string'||n.type==='boundary'||n.notes!==undefined)continue
    if(Object.hasOwn(entries,n.id))n.notes=entries[n.id]
  }
}
