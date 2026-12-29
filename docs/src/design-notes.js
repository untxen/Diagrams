// Illustrative implementation choices keyed by template ID and stable node ID.
const notes={
  // Applications
  'editor-3d':{
    artist:'Choose whether a drag should move the whole object or reshape its vertices. Two chairs can share a mesh, so a change to the seat geometry may affect both.',
    tools:'A drag along the X handle projects pointer motion onto the chosen axis. Compute the offset from the initial press so a change in snapping does not accumulate rounding errors.',
    commands:'Group the entire drag into one undo entry. Keep the affected IDs and both endpoint values so redo can restore the result even if the selection has changed.',
    files:'Save stable object IDs, parent links, modifier settings and asset references. On reload, resolve the links after reading all objects so file order has no effect.',
    source:'A glTF scene may refer to a neighboring binary file and several images. Resolve relative paths from the scene file and flag a missing texture separately from a missing mesh.',
    import:'Read each position accessor using its byte offset, component type and stride. Convert axes and units once at the import boundary to keep lights and geometry aligned.',
    assets:'Give the shared mesh a durable asset ID and a revision. Reimporting a changed file can refresh its GPU buffers while every scene instance keeps the same reference.',
    mesh:'Moving a vertex invalidates adjacent face normals. A topology edit can also change vertex indices, so record the affected faces before removing a vertex.',
    time:'At frame 18, find the two surrounding keyframes for each animated channel and sample its curve. Pass the sampled pose into evaluation without editing the keys.',
    mods:'Apply modifiers in the order chosen by the artist. Subdividing a mesh before bending it gives the bend more vertices to work with and can change the silhouette.',
    result:'Freeze the geometry revisions, world matrices and lights for one frame. A render worker can finish that frame while a later edit triggers another evaluation.',
    camera:'Derive the view matrix from the camera pose and record lens settings alongside the lights. A viewport orbit can use a separate camera to preserve the final shot.',
    buffers:'Upload vertex and index data once per mesh revision. Keep old allocations alive until the GPU has finished all draws that still reference them.',
    shaders:'Select a shader variant from material features such as normal mapping. Bind textures and pass color values separately so changing a tint can reuse the compiled program.',
    gpu:'Use the draw list and material bindings to shade visible triangles. A depth buffer resolves overlapping opaque surfaces before the transparent pass blends in glass.',
    viewport:'Present the latest completed frame with selection outlines and tool handles. Convert pointer positions to framebuffer pixels before picking on a high-density display.',
    trace:'A mirror can reflect objects behind the camera. Build the ray intersection structure from the full evaluated scene and combine independent samples for each pixel.',
    image:'Name each frame by shot and frame number and publish it only after every tile is complete. A resumed render can then skip finished frames without accepting a partial image.'
  },
  game:{
    player:'A quick tap can begin and end between two physics updates. The expected behavior is a single jump even when the display briefly stalls.',
    input:'Collect button transitions with timestamps and device IDs. A disconnect should release held controls so movement does not continue after the controller disappears.',
    action:'Map the space bar and the gamepad button to the same Jump action. Deliver the press once, even when the game loop runs several fixed ticks in a row.',
    agent:'An NPC following a path can request a jump at a ledge. Send the goal through the same movement rules used for the player so both obey the same limits.',
    logic:'Check the grounded flag and any remaining air jumps on the simulation tick. Consume the jump request when setting upward velocity to prevent repeated impulses.',
    commit:'Write resolved body poses and velocities together after collision handling. Stamp them with the tick number before exposing the new state to rendering or saving.',
    snap:'Keep the last two completed ticks indexed by entity ID. For an entity that just spawned, use its first known pose at both ends of the interval.',
    events:'Include the landing position, surface type and impact speed with each contact that starts a landing. A sustained contact with the floor should stay silent.',
    mixer:'Pick a landing sample for the surface and scale its gain by impact speed. Pan it relative to the listener before mixing it with other sounds.',
    speaker:'The audio device drains a buffer at the sample rate even when rendering stalls. Queue enough mixed samples to cover brief scheduling delays without making jumps sound late.',
    pose:'Use the fraction of unconsumed tick time to blend the previous and current positions. Reset both endpoints after a teleport to avoid drawing a path through walls.',
    anim:'Select a jump or landing clip from movement state and sample the bone hierarchy. Keep the root aligned with the interpolated body to avoid applying motion twice.',
    renderer:'Combine skinned poses with mesh references and the current camera. Cull distant objects or choose simpler models before issuing shadow and color draws.',
    gpu:'Render the depth and color passes into the next available frame buffer. Signal completion before the CPU reuses the bone matrices submitted for that frame.',
    screen:'Present a finished image at a display refresh boundary. A slower display can show fewer frames while the simulation continues advancing at its fixed rate.',
    assets:'Bundle level geometry, character meshes and their rig definitions by version. Verify bone names at load time so an updated model still matches its clips.',
    save:'A checkpoint records the level revision, player state and relevant entity IDs at a completed tick. Rebuild transient animation and sound queues when loading it.'
  },
  multiplayer:{
    input:'Sample a direction and button mask for each movement tick. Sequence identical samples separately so the server can distinguish holding forward from a retransmission.',
    history:'Keep each move until a server snapshot acknowledges its sequence. If move 42 is the last one applied, only moves 43 and later belong in the replay.',
    predict:'Apply the current input locally with the same tick duration and acceleration limits as the match. A character can start walking before the first reply arrives.',
    out:'Bundle the newest input with a short tail of unacknowledged moves. A later packet can then fill a gap caused by packet loss without waiting for a retry timer.',
    inbox:'Associate packets with the player in the match session. Unpack each bundle into a per-player sequence window and drop duplicate entries before simulation.',
    check:'A move describes an intended direction. Clamp its magnitude and limit how many ticks a player can advance so a burst of packets cannot grant extra movement.',
    sim:'Resolve both players against the same walls and moving obstacles at a fixed tick. The resulting world state decides whether a predicted step actually succeeded.',
    pack:'Capture the server tick and each recipient’s last processed input alongside the poses. An input waiting in the receiver queue must remain unacknowledged.',
    send:'Send differences against a snapshot the client has confirmed it holds. Fall back to a complete snapshot when the recipient no longer has the baseline.',
    decode:'Restore a delta using the named baseline and insert the result in server tick order. A late packet can fill a gap without moving the latest acknowledgment backward.',
    remote:'Draw other players a few ticks behind the newest state so two snapshots usually bracket the display time. Bound extrapolation when updates stop arriving.',
    render:'Place the local avatar at its corrected pose and teammates at their buffered poses. Ease a small camera correction over several frames to reduce visible jumps.',
    results:'Store the final score and roster under the match ID. Repeating the final write after a timeout must leave each player with one recorded result.'
  },
  'video-editor':{
    source:'Keep camera originals available through export. A clip can contain several audio streams with different start times, so identify each stream as well as its file.',
    proxy:'Transcode a smaller copy in the background while preserving the source timing. Map proxy frames back to original timestamps if the source has a variable frame rate.',
    cache:'Key a proxy by the source revision and transcode settings. When a clip is relinked to different footage, invalidate the old preview even if the filename matches.',
    index:'Map a clip ID to its original location, start timecode, duration and stream information. Two cameras can produce identical filenames on different cards.',
    user:'Trim the incoming shot while watching the cut in context. The same source can appear several times with a different in point on each occurrence.',
    timeline:'Convert a pointer position into project time using the current zoom and scroll offset. Snap the trim to a frame boundary before updating the selected clip range.',
    list:'For a clip starting at project second 12 with a source in point of 5 seconds, project second 14 reads source second 7 at normal speed. Keep effects on that clip instance.',
    decode:'Seek to a preceding keyframe in the proxy and decode forward to the requested time. Discard a completed seek if the editor has already scrubbed elsewhere.',
    composite:'Combine visible layers in track order using the edit list’s masks and opacity curves. Scale crop coordinates into proxy pixels so the preview matches the export framing.',
    screen:'Show the composite for the current playhead time. During playback, skip a late preview frame if displaying it would put the picture behind the audio.',
    read:'Resolve the export ranges against full-resolution clips and decode any earlier frames needed for prediction. Deliver only the requested interval to the render and audio paths.',
    frames:'Evaluate the effect stack at each output timestamp in the chosen working color space. Apply the delivery color transform once, after compositing the layers.',
    audio:'Convert track timestamps to sample positions at the output rate. Apply fades and mix overlapping clips before handing the synchronized samples to the encoder.',
    mux:'Encode the picture and sound with their respective time bases. Interleave packets by decode time and retain presentation timestamps for frames that decode out of order.',
    file:'Write to a temporary MP4 until the track tables are finalized. Verify the last picture and audio timestamps before replacing a previous export.',
    job:'Capture the edit list revision, output size, frame rate and export interval when the job starts. Further timeline edits should leave a running export unchanged.'
  },
  'code-editor':{
    user:'Type a dot after the variable name cart to request suggestions. If another open file adds a method to Cart, completion should find it even before the file is saved.',
    view:'Translate a keystroke or committed text composition into an action at the current selections. Let the input method finish composing a character before recording the edit.',
    manifest:'Declare a command ID, its display name and its activation condition. The command palette can list a contributed action before its extension code has loaded.',
    cmd:'Resolve a key binding in the context of the focused control. With suggestions open, Enter can accept a completion instead of inserting a line break.',
    undo:'Capture the replaced text and the selections before applying a change. Treat the edits from a multi-cursor command as one operation so a single undo restores them all.',
    buffer:'Each accepted edit advances the document version, including undo. Send the changed range and replacement text to consumers that track the previous version.',
    save:'Write a snapshot of a specific buffer version. If typing continues during the write, record which snapshot reached disk and leave the newer buffer marked as modified.',
    file:'Track the on-disk revision and original line endings for each workspace path. An external edit to a dirty document needs a comparison before the next save.',
    syntax:'Reparse the smallest region whose grammar may have changed. Inserting a quote can change how several following lines are tokenized, even outside the edited line.',
    paint:'Map token ranges to styled glyph runs for the visible lines. Convert text offsets to screen coordinates after expanding tabs and shaping combined characters.',
    client:'Send textDocument/didChange before requesting textDocument/completion. Associate the request ID with the document version and caret position to detect a stale reply.',
    host:'Start a language server when the first matching document opens. If it restarts, resynchronize the current open buffers before accepting more requests.',
    server:'Resolve the expression before the dot using the current buffer and project types. Filter indexed members by accessibility and return the replacement range for each match.',
    index:'Store definitions by qualified name, file and declaration range. Replacing all entries for a changed file removes stale symbols when a developer renames a method.',
    suggest:'Keep the selected candidate stable as results arrive. Before applying its text edit, check that the caret still belongs to the prefix that triggered the request.'
  },
  whiteboard:{
    user:'Drag a rectangle while the connection is down. Its new position should remain visible locally, with an indication that collaborators have yet to receive the change.',
    canvas:'Translate the pointer from screen to document coordinates using the current zoom and pan. Commit one move when the drag finishes and cancel it on lost capture.',
    op:'Assign the move a unique operation ID, a shape ID and a logical timestamp. A retry carries exactly the same ID and target coordinates as the original move.',
    doc:'Track position and fill color independently so a concurrent recolor survives a move. Resolve two position edits by logical timestamp with an actor ID tie breaker.',
    view:'Invalidate the old and new bounds of the moved shape. Include the stroke and selection handles in both rectangles to prevent traces of the old position.',
    journal:'Persist pending edits by document and operation ID. After a reload, recover them in local order and remove each entry only after the server confirms durable acceptance.',
    push:'After reconnecting, resend pending changes with their original IDs. A lost acknowledgment can trigger another attempt, so retain the entry until a matching reply arrives.',
    api:'Check that the sender can edit this board and append each operation once. Return the original log position for a duplicate so the client can clear its journal.',
    log:'Give accepted edits increasing positions within the document. A client that last received position 68 can request the remaining changes starting at 69.',
    pub:'Publish committed edits to subscribers of the affected board. Include their log positions so clients can detect a missed update when a later message arrives.',
    state:'Apply the same per-property ordering rule as the originating client. Receiving a move twice or in reverse order with another move should yield the same final coordinates.',
    remote:'Render the replicated shapes in document coordinates and draw live cursors on a separate overlay. An expired pointer can disappear without changing the saved board.',
    cursor:'Sample the latest pointer position at a limited rate and include the viewport transform when converting to board coordinates. Skip stationary samples between heartbeats.',
    ws:'Send only the most recent pointer sample when the socket can accept it. Drop queued positions on disconnect so a reconnect starts at the current pointer.',
    live:'Track each cursor by room and session with a short expiry. Stop forwarding its position when the session leaves and expire it automatically after a silent disconnect.'
  },

  // Architecture styles
  hexagonal:{
    http:'Extract the show and seat identifiers from a booking request. Translate a seat conflict into an HTTP 409 response so the core can report conflicts in domain terms.',
    tests:'Call reserve twice for the same seat with a fixed clock and an in-memory inventory. Advance time past the hold expiry and verify that the next request can succeed.',
    reserve:'Both callers need the same outcomes from reserve(show, seat). A confirmed hold includes an expiry instant, while an unavailable seat gives the caller a reason to choose again.',
    booking:'Read the clock once for this attempt and ask the seat to apply the hold rules. Report success only when the inventory port confirms that the claim took effect.',
    seat:'An active hold blocks another reservation until its expiry. Define the equality case explicitly so a claim at the exact expiry instant behaves consistently.',
    clock:'The core needs a current instant to calculate when the hold ends. A small now() contract lets tests exercise expiry without waiting in real time.',
    sql:'Issue a conditional update for the requested show and seat while the previous hold is absent or expired. Use the affected row count to decide who won a race.',
    time:'Implement now() by reading platform time and returning a UTC instant. A local time zone change should leave the calculated duration of a seat hold unchanged.',
    db:'Use the show ID and seat number together as the row key. Store the hold owner and expiry on that row so two shows can reserve the same physical seat independently.',
    os:'Wall time can move when the host synchronizes its clock. For bookings across hosts, agree on the time source used to decide whether a hold has expired.'
  },
  microkernel:{
    user:'Choose a layer and preview the blur before committing it. Canceling the preview should restore the original pixels even if the effect is disabled during the edit.',
    ui:'Build the effects menu from registered command IDs and captions. Pass the current layer selection with an invocation so a plug-in can operate without inspecting windows.',
    bus:'Resolve an action such as effects.blur through the registry. Send a layer snapshot to its handler and apply the result only if the target revision is still current.',
    doc:'Own the layer order, dimensions and undo history. Commit returned pixels as one reversible edit after checking that the effect produced a valid layer.',
    files:'A manifest can declare a stable package ID, the host API range and a list of supported image formats. These fields let the editor offer import choices before loading code.',
    loader:'Check each manifest against the supported extension API and reject conflicting command IDs. Report a failed package separately so discovery can continue.',
    formats:'The decode contract accepts image bytes and returns dimensions, pixel layout and color information. Distinguish an unsupported format from a damaged image.',
    filters:'Pass a layer and effect parameters to apply and accept a replacement layer. Specify whether the input includes premultiplied alpha to avoid dark edges around transparency.',
    png:'Recognize PNG data by its signature and check the declared dimensions before allocating pixels. Normalize decoded channels into the layout expected by the document.',
    blur:'A separable blur can read a horizontal pass into scratch space and then run a vertical pass. Define how samples outside the layer affect pixels near an edge.',
    tint:'Blend the selected color into each pixel using the requested strength. Preserve alpha so recoloring a partially transparent layer does not change its outline.'
  },
  kernel:{
    app:'A file viewer can request a window of bytes around the current scroll position. A short read near the end of the file should only display the bytes actually returned.',
    lib:'Pass the open descriptor, destination buffer and requested length across the system call boundary. Return the byte count to the application, including zero at end of file.',
    sys:'Resolve the descriptor in the calling process and check that it permits reading. The call may sleep while a missing page loads, leaving other threads free to run.',
    fs:'Convert the byte interval to file pages and look up their backing blocks on a cache miss. A sparse hole can yield zeros without sending a read to the device.',
    cache:'Index cached pages by file identity and page offset. If two readers miss the same page, one can wait for the other’s pending read and reuse the result.',
    vm:'Supply physical frames to hold file data. Under memory pressure a clean, unused page can be reclaimed because the file system can read it again.',
    io:'Queue a block range and destination pages for the storage driver. Adjacent reads may be combined when they fit the device limits and share compatible options.',
    driver:'Translate a block request into a device command and arrange access to the destination memory. On completion, report success or an I/O error to the waiting read.',
    sched:'When the viewer blocks on a missing page, choose another runnable thread. The completion path makes the sleeping reader eligible to run again.',
    disk:'Receive logical block addresses and transfer the requested data into the prepared buffers. The device sees block ranges without needing to interpret filenames.'
  },
  'microkernel-os':{
    app:'The viewer asks for a byte range using a file handle supplied by the file service. A failed service call can be surfaced to the reader as a retryable open or read error.',
    lib:'Encode the file handle, offset and byte count in a message for the file endpoint. For a large read, arrange a shared buffer and describe its permitted range.',
    fs:'Resolve the client’s handle, enforce the open mode and translate the requested file offset. Only a cache miss requires a second call to the storage driver.',
    cache:'Keep recently read file pages in the file server process. If the driver fails during a fill, mark that page incomplete so another client cannot read partial data.',
    driver:'Accept block ranges and authorized buffer references over the device endpoint. Program the storage device and return the completion status to the file server.',
    devipc:'Carry a block request from the file server to the driver through a second kernel endpoint. Tie the reply to its waiting caller when several reads are outstanding.',
    sched:'A synchronous call may block the viewer and wake the file server. On a cache miss the file server can also block while the driver thread runs.',
    caps:'Grant the viewer permission to call the file endpoint and reserve access to the device endpoint for the file server. Enforce those rights during message delivery.',
    disk:'Complete a block transfer for the driver process. The file server can reuse its cached copy on a later read without repeating the exchange with the device.'
  },
  layered:{
    reader:'Select a specific copy to borrow. Two copies of the same title can have different availability, so a title alone cannot identify the item leaving the library.',
    screen:'Capture the barcode of the physical copy and show the due date after checkout succeeds. Keep the entered barcode visible if the reader needs to resolve a membership issue.',
    http:'Validate the barcode format and obtain the member ID from the signed-in session. Map a rejected loan into a response the screen can explain to the reader.',
    loans:'Ask the policy for eligibility and a due date before recording a loan. Ensure a competing checkout cannot claim the same copy between validation and commit.',
    policy:'Compare current loans with the limit for the membership tier and check for suspended borrowing privileges. Return the specific rule that prevented checkout.',
    members:'Fetch the membership tier, status and active loan count for the requested member. Map a missing member distinctly from a member who currently has zero loans.',
    save:'Insert the loan and change the copy’s availability in one transaction. If the copy is already on loan, roll back and return a conflict to the loan service.',
    sql:'Link each loan to a member and a physical copy. A unique index on the copy ID for unreturned loans can enforce one active borrower per copy.'
  },
  'modular-monolith':{
    client:'Submit the cart revision with a checkout attempt ID. Reuse that ID if a slow response makes the shopper retry, preserving a single purchase for that attempt.',
    http:'Turn the incoming cart and account details into a place-order request for the Orders module. The HTTP handler can return an order reference without querying module tables.',
    stock:'Reserve a quantity for each order line through an in-process call. Report missing units by SKU and release an earlier hold when checkout is abandoned.',
    sale:'Coordinate stock and billing through module interfaces. Record an order awaiting authorization before calling the external gateway so an interrupted checkout can be resumed.',
    pay:'Associate an authorization attempt with the order and record the provider reference. A timeout leaves the payment pending until the gateway outcome is known.',
    stockdb:'Keep on-hand quantities and active reservations in the inventory schema. A conditional update can prevent two checkouts from reserving the last unit.',
    orders:'Store the agreed line prices, quantities and checkout status in the orders schema. Receipts can then reflect the original purchase after catalog prices change.',
    ledger:'Record each authorization and release under a billing attempt ID. Keep the provider reference available for reconciliation without exposing billing tables to Orders.',
    payments:'This call crosses the application’s process boundary. A gateway may have authorized a payment even if the network reply was lost, so retries need the original attempt reference.'
  },
  microservices:{
    client:'Send checkout once per cart revision and keep the returned order ID. A pending order gives the shopper a way to check progress after a network interruption.',
    gateway:'Route the checkout request to Orders with its authenticated customer, request ID and remaining time budget. Preserve the checkout key when forwarding a retry.',
    stock:'Return a reservation ID and expiry for an accepted hold. Repeated calls for the same order line should find the existing reservation instead of deducting more stock.',
    stockdb:'Store inventory counts and holds in one local transaction per reservation. Index active holds by expiry so abandoned checkouts can return units to availability.',
    orders:'Track reservation and payment outcomes across service calls. Release stock on a definitive decline and reconcile an uncertain charge before deciding whether to cancel.',
    history:'Commit the paid state and its OrderPaid event together once payment is confirmed. An unsent event remains discoverable if the service exits immediately after commit.',
    pay:'Map an order and payment attempt to a single provider operation. Keep authorization distinct from capture so Orders can tell a temporary hold from a completed payment.',
    ledger:'Use a unique payment attempt key and track the provider transaction ID with each status change. Concurrent retries can return the recorded result for that attempt.',
    provider:'Accept the amount, currency and payment reference from Billing. A delayed confirmation can arrive after checkout times out, so retain the reference for a status lookup.',
    outbox:'Read unpublished events in small batches and mark them sent after broker confirmation. A crash between those steps can publish the same event twice.',
    queue:'Hold each OrderPaid message until a fulfillment worker acknowledges it. Retain the event ID across deliveries so a retry can be recognized by the warehouse.',
    ship:'Create one packing request per order and record its warehouse reference before acknowledging the message. A redelivery should find that reference and skip duplicate packing.'
  },
  'event-driven':{
    orders:'When payment clears, emit OrderPaid with an event ID, the order ID, the paid amount and the currency. The producer can complete checkout without waiting for a receipt.',
    db:'Save the order transition and its outgoing message in one commit. A rolled-back payment leaves no publishable event for the relay to find.',
    relay:'Publish the stored payload and record the broker acknowledgment. A crash before that record is saved can cause a repeat delivery, so keep the event ID stable.',
    topic:'Route a copy of each payment event to each matching subscription. Email, shipping and analytics can acknowledge their copies at different times.',
    mailq:'Buffer receipt requests while the mail provider is unavailable. Delaying the next email attempt should leave warehouse dispatch and sales reporting free to continue.',
    mail:'Resolve a receipt address for the order and render the amount in the event’s currency. Pass a stable receipt ID to a sender that can suppress duplicate requests.',
    shipq:'Make a delivered job temporarily unavailable to other workers while a shipment is being prepared. Return it to the queue if the worker exits without acknowledging it.',
    ship:'Use the payment event ID when requesting a shipment. Record the shipment reference on success and isolate a repeatedly failing address for review after bounded retries.',
    statsq:'Maintain sales delivery progress separately from the other subscriptions. A slower analytics batch can drain its backlog after a sale without delaying customer receipts.',
    stats:'Group paid amounts by currency and the time payment occurred. Deduplicate event IDs before adding to a daily total, including when a late delivery revises yesterday’s report.',
    ids:'Store the consumer name and event ID with the shipment outcome. Claim the key atomically and distinguish work still in progress from a completed shipment.',
    dead:'Retain the original event, attempt count and last failure reason. After an operator corrects an address, replay with the same event ID to preserve duplicate detection.'
  },
  cqrs:{
    ui:'The seat map may still show a just-booked seat as available. Mark the successful selection locally until the read model reaches the version returned by the command.',
    command:'Accept a show ID, seat number and unique booking request ID. Return the committed event version on success so the caller can track the progress of the seat map.',
    handler:'Load the show at its latest version and execute the reservation against that state. If another writer appends first, reload and check availability again before retrying.',
    show:'The show keeps the set of occupied seats. Calling reserve on an open seat produces SeatReserved, while an occupied seat yields a conflict and leaves the stream unchanged.',
    events:'Append SeatReserved to the stream for one show only if its version matches the expected version. A unique stream position orders competing changes for replay.',
    load:'Fold the show’s events in stream order to rebuild occupancy. Applying a historical reservation should update local state without sending a new confirmation or appending events.',
    query:'Expose the available seats for a show along with the projection version. A caller can refresh the listing without triggering a hold or changing reservation history.',
    lookup:'Fetch the precomputed availability for the requested show and section. Distinguish a missing projection from an existing show whose seats are all taken.',
    seats:'Keep a row per show and seat with its availability and last applied change. An index by show and availability makes the open-seat listing a direct query.',
    project:'Consume SeatReserved in stream order and mark the corresponding seat occupied. Commit the projection checkpoint with the update so a restart can resume from a known position.'
  },
  'pipes-filters':{
    src:'Keep an immutable copy of each supplier delivery and record its declared encoding and delimiter. A batch ID links a repaired product to the file that introduced it.',
    parse:'Read quoted fields and embedded line breaks before splitting a CSV record into columns. Attach the batch ID and record number so a rejected value can be located later.',
    rows:'Carry both original and corrected records through the same input queue. A revision number separates a genuine correction from a duplicate delivery of an earlier row.',
    check:'Check for a usable SKU, a numeric price and supported unit and currency codes. Send a failing row to repair with the field name and the reason it failed.',
    valid:'Pass validated values together with their original units and supplier identity. Keep the units explicit so the next stage can distinguish ounces from grams.',
    clean:'Convert weights to a common unit and use the exchange rate selected for the batch. Round once at the target currency precision to make reprocessing reproducible.',
    catalog:'Upsert the normalized product under its SKU and save the source revision. A late repair from an older batch should not overwrite a newer accepted price.',
    errors:'Retain the rejected row alongside field errors and its source coordinates. Keep the raw value available even if parsing it as a number failed.',
    fix:'Show the supplied value next to the validation message and capture the proposed replacement. Send the amended row back to the input queue for a full check.',
    owner:'Check disputed values against the supplier file before correcting them. An ambiguous price such as 1,250 needs the supplier’s decimal convention to resolve it.'
  },

  // Desktop and web
  winui:{
    user:'Change a line quantity and save while offline. The operator needs to know when it is safe to close the editor and whether a remote update is still pending.',
    view:'Bind the quantity field to the editable property and the Save button to its command. Commit any pending text input before Save reads the order.',
    vm:'Expose the draft order, validation messages and a dirty flag through observable properties. Reevaluate the save command when the last invalid quantity is corrected.',
    cmd:'Capture the draft revision at the start of ExecuteAsync and await the order service. Disable overlapping saves and retain edits made while that revision was being written.',
    status:'Display local save status separately from remote sync progress. Bind to changes on the UI thread so a background completion can update the message safely.',
    service:'Validate the draft against the order model and commit the order with a pending sync entry. Return the local revision to the view model when that transaction succeeds.',
    model:'Reject nonpositive quantities and calculate each line total from the agreed unit price. Keep these rules available to both the editor and the offline save path.',
    local:'Store each order revision and its pending change in the same SQLite transaction. A restart can recover unsent edits without relying on the last open window.',
    sync:'Send each order’s pending edits in revision order and retry transient failures with the same change ID. Pause for review if the server reports a conflicting edit.',
    remote:'Check the base revision supplied with an update. Return the accepted server revision on success or the current order on conflict so the client can reconcile changes.'
  },
  aspnet:{
    page:'Render the order rows and paging links exposed by the page model. Preserve the active filter in each link so the next page continues the same search.',
    http:'Bind a checkout request to the API contract and translate application outcomes into HTTP responses. Keep transport-specific details such as headers at this boundary.',
    view:'Translate the requested sort order and page size into a ListOrders query. Format returned amounts for the current locale before rendering the Razor page.',
    dto:'Define the fields a client may supply, such as a product ID and quantity. Map them to use case input and derive the amount due from trusted pricing data.',
    query:'Request orders for the signed-in customer through the repository contract. Use a stable secondary sort key such as order ID to break ties between identical dates.',
    order:'Construct the order from validated lines and ask the repository to persist it. Arrange a confirmation only after persistence succeeds so a failed insert cannot trigger a receipt.',
    entity:'Own the order lines and the rules for adding them. Reject a line in a different currency before computing the total, regardless of which endpoint created it.',
    repo:'Express the operations the core needs to save and retrieve orders. Return domain objects or list projections so callers can use the contract without an EF query provider.',
    notify:'Expose a request to send an order confirmation using an order reference and recipient. A test implementation can capture that request and assert it happened once.',
    ef:'Implement the repository using a scoped DbContext. Project only the fields needed for a listing and save all changes for a new order in one unit of work.',
    email:'Turn confirmation data into a message with a subject, body and recipient. Distinguish a temporary relay failure from an invalid address when reporting the send outcome.',
    db:'Relate order lines to the order header with a foreign key. A composite index on customer, order date and ID supports the listing query’s stable ordering.',
    mail:'An SMTP acceptance indicates the relay took responsibility for the message. Track a later delivery failure separately from the success of the original order.'
  },

  // Four views of Atlas
  'c4-context':{
    customer:'A shopper expects one order reference to follow a purchase from checkout to shipment. Payment questions and delivery updates both start with that reference.',
    support:'A support agent can find an existing purchase and request an address correction. A parcel already handed to the warehouse may require a separate follow-up.',
    atlas:'Atlas owns the customer’s order and the decisions about when it can be amended or dispatched. The next view opens this boundary to show where those decisions run.',
    billing:'The payment provider decides whether a charge can proceed. Atlas needs its decision and transaction reference to distinguish a decline from an uncertain outcome.',
    warehouse:'The warehouse accepts a shipment request for a paid order and takes responsibility for physical picking and dispatch. Its shipment reference links the parcel back to Atlas.',
    notify:'Atlas supplies the receipt details and destination. The external mail provider handles delivery, which can fail even after the customer has a valid order.'
  },
  'c4-container':{
    customer:'Enter delivery details in the storefront and keep the resulting order number. Returning to the site should show the same order even if its receipt email is delayed.',
    support:'Use the staff console to locate the order and inspect its current status before amending it. The customer may have submitted another change in the meantime.',
    web:'Keep the cart draft in the browser and submit checkout to the Order API over HTTPS. Reload the server’s order status when the shopper returns to tracking.',
    console:'Send staff changes to the same API that serves the storefront. Include the order revision displayed to the agent so an older screen cannot silently replace a new address.',
    orders:'Enforce checkout and amendment rules for both clients. Persist the payment outcome and arrange for a paid order to reach the worker even if the broker is temporarily down.',
    db:'Keep order headers, purchased lines and payment references together in PostgreSQL. The Order API owns these tables, so the support console can use the same amendment rules.',
    events:'Buffer OrderPaid messages between the API and worker. If a worker stops before acknowledgment, another instance can pick up the outstanding fulfillment request.',
    worker:'Consume paid orders independently of web requests. Track shipment and receipt progress separately so retrying the email does not request another parcel.',
    billing:'Return an authorization reference to the API for each accepted attempt. A later payment status check can resolve a timeout before the API releases the order for shipping.',
    warehouse:'Accept the order number as a dispatch reference and return the shipment identifier. A repeated request for the same dispatch should retrieve the existing shipment.',
    notify:'Accept a receipt from the worker using a stable message reference. An unavailable mail service can delay receipts while the warehouse still processes orders.'
  },
  'c4-component':{
    web:'Submit a checkout payload with the selected cart and request key. If the connection drops before a response arrives, a retry should carry that same key.',
    console:'Send the edited fields, order ID and expected revision to the amendment route. Show the latest values for comparison if the API reports a concurrent change.',
    http:'Check required fields and caller permissions before dispatching to checkout or order management. Translate a stale amendment into a conflict the console can display.',
    checkout:'Build the order from the cart, resolve payment through the adapter and save the outcome. Request publication of OrderPaid only once the order is durably marked paid.',
    manage:'Load the existing order and check which fields may change in its current state. Reject an address edit after dispatch and include the reason in the result.',
    payment:'Translate the order amount and currency into the provider’s request format. Preserve the attempt reference when mapping an uncertain network result back to checkout.',
    publisher:'Serialize a versioned OrderPaid message and wait for broker confirmation. Keep its event ID constant across retries so a lost confirmation does not create a new purchase.',
    repo:'Map the order and its lines to a single database transaction. Include the expected revision in the update and signal a conflict if another request changed the order first.',
    billing:'A payment response includes the provider’s decision and reference. The adapter can distinguish an explicit decline from an interrupted request with an unknown result.',
    events:'Accept the publisher’s AMQP message and hold it for fulfillment. Confirmation to the publisher indicates broker acceptance, while warehouse completion happens later.',
    db:'Enforce a unique checkout key and a foreign key from each line to its order. A competing insert for a completed request can resolve to the original order ID.'
  },
  'c4-code':{
    request:'This record carries CartId and CustomerId into Handle. Resolve the cart for that customer before using its contents so a stale cart reference cannot select a different purchase.',
    handler:'Inject IPayments, IOrders and IOrderEvents into CheckoutHandler. A test can substitute a declining payment result and check that Handle never publishes OrderPaid.',
    order:'Require at least one line and compute Total() from the line values. Pay() changes the aggregate’s state once, preventing a repeated call from creating another paid event.',
    line:'Keep Sku, Quantity and Price together as an immutable value. Replacing a line can change quantity without losing the unit price agreed at checkout.',
    payment:'Authorize accepts Money with both amount and currency. Model a decline as an explicit outcome so the handler can distinguish it from an unavailable provider.',
    events:'Publish accepts an OrderPaid fact with the order ID and a stable event ID. The checkout code can express that fact without constructing an AMQP delivery.',
    repo:'Save takes a whole Order, including its lines. Define how it reports a conflicting write so the handler can avoid announcing a payment against an unsaved revision.',
    http:'Implement Authorize by converting Money to the provider’s currency units and issuing the payment request. Map the provider reference into the result returned to the handler.',
    amqp:'Implement Publish by serializing OrderPaid and using its event ID as the message ID. Treat a missing broker confirmation as an uncertain delivery.',
    sql:'Implement Save by writing the order header and lines in one transaction. If a line insert fails, roll back the header to preserve the aggregate’s minimum line count.'
  },

  // Engineering
  harness:{
    human:'Describe the behavior that should change, an example that currently fails and any files that must stay untouched. Include how a reviewer can reproduce the problem.',
    task:'Turn the request into checkable outcomes. For an editor fix, require a single undo to restore both the original text and the selections after a multi-cursor edit.',
    docs:'Read the project guide and any instructions scoped to the affected directories. Extract the relevant test commands and module boundaries for the proposed change.',
    plan:'Combine the acceptance criteria with the applicable repository instructions and recent evidence. Check saved assumptions against the current worktree before passing them on.',
    state:'Record the working revision, changes attempted and last failing check. A later session can distinguish a failure already reproduced from a hypothesis still to investigate.',
    agent:'Choose a small change that addresses the observed failure, request the tools needed to make it and compare the new result with the original reproduction.',
    approval:'Review the exact operation, target and likely side effects. A decision about publishing one build should stay tied to that build and destination.',
    work:'Apply the proposed patch in an isolated checkout and inspect its diff. Keep unrelated local edits outside the patch so a reviewer can attribute each change to the task.',
    tests:'Run a focused regression case for the reported behavior and exercise the full interaction in a browser. Capture the precise input sequence if only the browser case fails.',
    lint:'Check imports against permitted dependency directions. A rule can catch a new reference from the domain model to browser code even when all behavior tests pass.',
    obs:'Attach command output, failing assertions and browser traces to the revision tested. Keep the environment and reproduction steps together so intermittent failures can be compared.',
    review:'Match each requested behavior to a check on the current patch. Route a failed assertion back with its expected and actual values and flag any checks that never ran.',
    pr:'Inspect the diff for unexpected scope and exercise the original reproduction. Record any remaining risk and the exact revision reviewed before approving the handoff.',
    handoff:'Keep the reviewed commit, commands run, results and unresolved questions together. Identify the first unfinished check if another session needs to continue.'
  },
  'spec-kit':{
    owner:'Describe who encounters the problem and how success changes their work. For example, a dispatcher needs to correct a delivery address before a parcel leaves the warehouse.',
    principles:'Record project rules that apply across features. An existing requirement to audit staff edits affects both the data model and the plan for verifying address changes.',
    spec:'Describe the staff action and visible outcome in product terms. Include a successful correction and a refusal after dispatch so both sides of the rule are explicit.',
    clarify:'Resolve what counts as dispatched and what happens if shipping starts while a form is open. Capture the agreed cutoff in an example that both developers and reviewers can use.',
    criteria:'Write a scenario with an open order, a saved correction and the expected new address. Pair it with a case where dispatch has started and the old address must remain.',
    plan:'Choose the amendment contract, revision check and audit record that satisfy the agreed cases. Explain how the write handles a concurrent dispatch before splitting up the work.',
    tasks:'Separate the schema change, amendment handler, staff form and regression cases. Mark the contract as a prerequisite so the form and handler agree on conflict responses.',
    code:'Implement a traceable task and its tests together. For an address update, check dispatch state at write time to cover orders that changed while the form was open.',
    verify:'Run the agreed scenarios against the resulting change. Capture the response, persisted address and audit entry so a successful screen message alone cannot mask a failed write.',
    gaps:'Compare the observed outcomes with each acceptance criterion. A refused edit that still changes the stored address is a failed scenario even if the message looks correct.',
    fix:'Reduce each mismatch to a reproducible case and link it to the affected requirement. Add the failing case to the next implementation pass before changing the handler.',
    review:'Trace the original user story through the plan, diff and verification results. Check that the behavior at the dispatch cutoff matches the decision made during clarification.',
    release:'Identify the approved build and the schema version it expects. Include a post-release check that a valid correction succeeds and a dispatched order remains unchanged.'
  },

  // Industrial telemetry
  factory:{
    sensor0:'Sample mixing vessel temperature and agitator speed with their units and channel identifiers. A quality flag distinguishes a missing measurement from a valid zero speed.',
    plc0:'Associate the sampled temperature and speed with the active batch and mixing phase. Expose both values and their source timestamps as tags for the first gateway.',
    gw0:'Subscribe to the mixer tags over OPC UA and package readings with a batch ID for MQTT. Preserve the sample time when forwarding buffered data after a link outage.',
    sensor1:'A fill meter reports volume while a detector marks the arrival of each container. Pairing these signals makes it possible to compare individual fills within a batch.',
    plc1:'Assign a cycle number to each container and latch the final measured volume at the end of the fill. Publish a distinct status for a cycle interrupted before completion.',
    gw1:'Map filler channels to stable nozzle IDs and include the cycle number in each reading. Buffer completed fills locally so a reconnect can replay them without losing nozzle identity.',
    sensor2:'Count cartons crossing the packing station and capture the outcome of each label scan. Record an unreadable label separately from a carton that never reached the scanner.',
    plc2:'Correlate the carton sensor pulse with the scanner result for the same cycle. Include a counter reset marker so a shift change cannot look like negative production.',
    gw2:'Forward packing totals and scan failures on separate topics under the packing line ID. A local sequence number helps downstream consumers spot a gap in either feed.',
    bus:'Route line-specific MQTT topics to plant subscribers and the data bridge. A retained value can seed a new display, so include its timestamp to reveal an old sample.',
    scada:'Show the latest readings with their quality and age for each line. Mark the mixer display stale if updates stop, even when the last visible temperature looked ordinary.',
    history:'Index measurements by asset, tag and source time. Keeping arrival time alongside the sample makes a late gateway replay distinguishable from a current production change.',
    ingest:'Partition telemetry by asset so related updates stay together. Preserve source sequence numbers and schema versions when forwarding an event to rules, storage and the twin.',
    rules:'Group consecutive short fills by nozzle and raise an alert after a configured run of exceptions. Ignore duplicate cycle IDs so a replay cannot inflate the count.',
    archive:'Keep raw event payloads partitioned by plant and production date. A batch analysis can then recover the original readings even after the twin’s interpretation changes.',
    registry:'Map each sensor tag to a physical asset, engineering unit and location in the plant model. Version the mapping when a nozzle is replaced or moved.',
    twin:'Resolve each reading against the asset registry and update the latest valid property for that asset. Older samples from a replay belong in history without rewinding the live scene.',
    train:'Compare readings from normal operation with readings just before known faults. Reserve later batches for evaluation to test how well the model predicts future events.',
    alerts:'Combine repeated alerts for the same nozzle into one incident. Include the affected line, first and last cycle numbers and a link to the relevant trend for the engineer.',
    scene:'Join projected equipment state and prediction results by asset ID. Show the observation time and forecast horizon separately so an old prediction is easy to recognize.',
    score:'Apply the trained model to a recent window of measurements using the same units as training. Attach the asset ID, forecast horizon and model version to the estimate.',
    person:'Open the affected line in the plant viewer and compare the reported cycles with adjacent nozzles. Check the sample ages before interpreting a change in the prediction.'
  },

  // Design patterns
  'factory-method':{
    creator:'The shared logistics workflow calls createTransport() and then deliver() on the returned product. Subclasses can change the vehicle while reusing the dispatch sequence.',
    road:'Override createTransport() to construct a truck with the road depot’s route details. The inherited workflow can dispatch it through the Transport contract.',
    sea:'Create a ship configured for the selected sailing and port pair. Adding this creator leaves the road creator and the shared delivery algorithm unchanged.',
    truck:'Implement deliver() by assigning the consignment to a road route. Vehicle-specific details such as delivery stops stay inside the truck implementation.',
    ship:'Deliver the consignment through a scheduled port departure. Return a dispatch reference in the same form that the logistics workflow accepts for a truck.',
    transport:'Define what deliver() promises to its caller. For both trucks and ships, successful dispatch can mean a confirmed booking while arrival remains a later event.'
  },
  'abstract-factory':{
    editor:'Receive a WidgetFactory when the editor starts. During render(), request the confirmation dialog and its action button from that same factory to keep them compatible.',
    factory:'Expose one creation method per widget family member. Adding another platform requires a new factory, while adding a new widget kind affects every existing factory.',
    mac:'Construct MacButton and MacDialog with a shared set of appearance and spacing preferences. The editor can build a complete dialog without testing the platform itself.',
    win:'Supply WindowsButton and WindowsDialog together when the Windows family is selected. Keep platform-specific initialization in this factory so both products share the same owner.',
    mb:'Adapt the button’s activation event to the click() contract. Whether triggered by pointer or keyboard, each activation should invoke the editor’s confirmation callback once.',
    md:'Open a dialog attached to the active editor window and place the matching button in its action area. Return focus to the editor when the dialog is dismissed.',
    wb:'Bind the Windows button to the command supplied by the editor. Expose a common click() operation so the client can test confirmation without manipulating native events.',
    wd:'Create the Windows confirmation window with its owner and default action. Map a window close to a canceled result so the editor can leave the document intact.'
  },
  builder:{
    director:'The monthly recipe supplies a report title, orders the rows by date and signals end(). Reuse that sequence for HTML and PDF by passing a different builder.',
    builder:'Give each implementation the same sequence of title(), rows() and end() calls. Define whether rows may arrive in batches and whether an empty report is valid.',
    html:'Escape text when inserting the title and table cells. Close the table at end() and expose the finished page through getPage() after all row batches arrive.',
    pdf:'Measure rows against the remaining page height and repeat the header on each new page. Finalize the last page before getDocument() returns the result.',
    page:'The finished HTML page owns the document structure and table markup. Calling render() again should produce the same report without adding a second copy of the rows.',
    doc:'Keep the laid-out pages and their font resources together. The caller can use save() to choose a destination after the builder finishes pagination.'
  },
  adapter:{
    cart:'Compute the payable total from the order and call charge with an amount and currency. Handle the result in checkout terms even if the configured billing library changes.',
    port:'Specify the accepted money values and how declines are reported. Clients can test checkout with an in-memory implementation that follows these same rules.',
    adapter:'Convert USD 12.34 to exactly 1234 cents using decimal arithmetic before calling payCents. Reject currencies the legacy client cannot represent and check the integer range.',
    sdk:'The existing payCents method accepts a whole number in one configured currency. Its result codes need translation before the rest of checkout can interpret them.'
  },
  decorator:{
    client:'Build a notification once and send it through the configured Sender. The caller can keep the same message ID whether the sender includes tracing, retries or both.',
    sender:'Specify success, permanent failure and temporary failure for send(message). Each wrapper needs those distinctions to preserve the meaning of the underlying operation.',
    base:'Submit one email to the delivery service per invocation. Surface a temporary outage to the caller so the outer retry policy controls how many attempts are made.',
    wrap:'Hold one inner Sender and forward send(message) by default. A subclass can add work before or after delegation while the wrapped object remains interchangeable.',
    retry:'Repeat only a transient failure within a bounded attempt budget. Reuse the message ID for duplicate suppression if a previous attempt may already have reached the provider.',
    trace:'Measure elapsed time around the inner call, including failed sends. Wrapping RetrySender measures total latency, while putting tracing inside it records a duration per attempt.'
  },
  facade:{
    client:'Send the cart to a single placeOrder operation and show its outcome. A delayed shipment can be presented as pending without asking the web page to coordinate retries.',
    facade:'Reserve the items, obtain payment authorization and then schedule shipment. Release the reservation after a decline and retain the order ID if only shipping needs another attempt.',
    stock:'Reserve the requested units under a hold reference and return its expiry. The facade needs that reference to release stock when a later checkout step fails.',
    payment:'Authorize the agreed total and return a reference for capture or cancellation. Keep an uncertain gateway result distinct from a definite decline.',
    delivery:'Accept a confirmed order and create one dispatch request. Key scheduling by order ID so retrying the final step cannot create a second shipment.'
  },
  proxy:{
    client:'Ask Catalog for the product identified by the page SKU. A cache hit and a remote response should produce the same fields for the product view.',
    port:'Define the result of get(sku) for both an existing item and a missing SKU. Keep an unavailable catalog distinct from an authoritative missing-item response.',
    proxy:'Look up the product by SKU and delegate a miss to RemoteCatalog. Coalesce simultaneous misses for the same key so a popular page causes one remote lookup.',
    real:'Fetch current product data from the catalog service and map its response to the shared product type. Report timeouts without converting them into missing products.',
    cache:'Keep a separate expiry for each product record. Invalidate the affected key after a price change if the page must reflect new prices before the normal expiry.'
  },
  observer:{
    subject:'Notify subscribers after recording the stock change. Iterate over a snapshot of the subscriber list so a listener can unsubscribe during its callback.',
    observer:'Pass an immutable item snapshot with its SKU, previous count and new count to onChange. Each subscriber can then decide which changes matter to it.',
    alert:'Send a restock notice when the quantity moves from zero to a positive value. A second delivery while stock remains available should leave the mailing list quiet.',
    cart:'Update the availability badge only for an item in the current cart. Release the subscription when the cart view closes to avoid retaining an obsolete view.',
    audit:'Append the item ID, previous and current quantities and change time to an audit record. Use a change ID to recognize a repeated notification.'
  },
  strategy:{
    client:'Select the fare rule applicable to the trip when requesting a quote. Keep the chosen rule and quote expiry with the booking so the rider can confirm the offered price.',
    context:'Pass the same trip snapshot to the selected FareRule and return its price. Shared checks such as a missing destination can run once before delegation.',
    rule:'Define distance units, time units and the currency returned by price(trip). Capturing the departure time on the trip makes quotes repeatable at a peak-period boundary.',
    flat:'Return the agreed price for a route such as an airport transfer. Verify that a longer travel time leaves this quote unchanged while the route stays eligible.',
    meter:'Add the base fare, distance charge and elapsed-time charge using consistent units. Round at the end so a trip split into segments keeps the same total.',
    peak:'Apply the peak multiplier to a defined base fare using the departure time in the service area. Test the start and end of the surcharge window explicitly.'
  },
  command:{
    toolbar:'Resolve the selected node when the user clicks a tool and submit a command containing its ID. A later selection change should have no effect on undo.',
    history:'Execute the submitted command and push it only after success. Undo the latest completed edit and clear the redo branch when the next edit creates a different history.',
    command:'An EditCommand owns the information needed for execute() and undo(). Define whether executing after undo must restore the exact previous outcome.',
    move:'Capture the starting coordinates and final snapped position for the target ID. Restoring those coordinates avoids drift when the grid spacing changes between moves.',
    rename:'Keep the old label and the accepted replacement. Undo looks up the node by ID because another node may have acquired the same display name.',
    canvas:'Own the nodes and enforce valid labels and positions in rename() and move(). Commands use these operations for both forward edits and reversals so the same rules apply.'
  },
  state:{
    context:'Keep a reference to the current PlaybackState and delegate each play-button press to it. The player owns the media position and the operations that start and pause output.',
    state:'Each implementation receives the player in toggle(player) so it can request playback changes and select a successor. Define the transition for a failed start as well.',
    stopped:'A press starts the selected track from its beginning. Switch to Playing after the start succeeds and remain Stopped if no playable track is loaded.',
    playing:'On a toggle, pause output and retain the current media position before entering Paused. Reaching the natural end of the track can lead to Stopped instead.',
    paused:'Resume from the saved media position and return to Playing. If the user moved the playhead while paused, use that new position for the restart.'
  },
  'chain-of-responsibility':{
    entry:'Assemble validation, quota and action in that order and dispatch through the first handler. Return its outcome to the caller whether the chain stopped early or ran to completion.',
    contract:'A handler either returns a final result or delegates once to its successor. Preserve the downstream result so a refusal reaches the caller unchanged.',
    check:'Reject missing or malformed fields before asking for quota. Pass a normalized request forward so the next handler can rely on a valid operation and account ID.',
    quota:'Check and consume the allowance together to avoid admitting two requests for the last slot. Return a retry time when the allowance is exhausted.',
    run:'Execute the requested operation only after the earlier handlers have accepted it. As the terminal handler, return the actual operation result directly.'
  },

  // Basics
  plant:{
    plc:'Read a motor speed tag during the controller scan. Expose the value, engineering unit and sample quality together so monitoring can distinguish stopped equipment from lost data.',
    gw:'Subscribe to the motor tag through OPC UA and publish each update under a stable MQTT topic. Retain the source timestamp when buffering readings during a disconnection.',
    bus:'Fan out a motor reading to both subscribers. A topic such as plant/line1/motor/speed lets each client select the equipment it needs independently.',
    scada:'Display the current speed beside the time of its last valid sample. Flag a stale value when readings stop so an operator can see why the trend has gone flat.',
    twin:'Apply each newer speed reading to the matching virtual motor. Keep simulated future values separate from the observed state so a fresh reading can reset a prediction.'
  },
  flow:{
    in:'Start one validation run with an order ID and the quantities requested for each item. Combine repeated lines for the same SKU before checking availability.',
    check:'Compare each requested quantity with units available after existing holds. Take the Yes branch only if every line can be reserved together.',
    yes:'Hand the confirmed reservation and delivery details to fulfillment. Record a shipment reference against the order so a repeated request does not dispatch it twice.',
    no:'Record which items are short and the quantities still needed. Keep the order available for another stock check when a replenishment arrives.'
  },
  web:{
    user:'Open the order page to check a purchase. The customer needs to tell a newly submitted order from a previous purchase with the same items.',
    web:'Request the customer’s order list and render each row with its order number and status. Show a failed request separately from a successful response with no orders.',
    api:'Resolve the customer from the authenticated request and query only their orders. Return a bounded page of summaries containing the fields the React view needs.',
    db:'Store the order ID, customer ID, creation time and status. An index on customer and creation time supports loading the latest purchases first.'
  }
}

export function addDesignNotes(d){
  if(typeof d?.templateId!=='string'||!Object.hasOwn(notes,d.templateId)||!Array.isArray(d.model?.nodes))return
  const entries=notes[d.templateId]
  for(const n of d.model.nodes){
    if(typeof n?.id!=='string'||n.type==='boundary'||n.notes!==undefined)continue
    if(Object.hasOwn(entries,n.id))n.notes=entries[n.id]
  }
}
