// Illustrative implementation choices keyed by Cloud template and node ID.
export function addCloudNotes(d){
  if(typeof d?.templateId!=='string'||!Object.hasOwn(notes,d.templateId)||!Array.isArray(d.model?.nodes))return
  const entries=notes[d.templateId]
  for(const n of d.model.nodes){
    if(typeof n?.id!=='string'||n.type==='boundary'||n.notes!==undefined)continue
    if(Object.hasOwn(entries,n.id))n.notes=entries[n.id]
  }
}

const notes={
  elasticsearch:{
    app:'A shopper filters blue jackets by size. Send the text and filters to the products index together so the first page contains only items that fit.',
    sync:'Use the catalog SKU as the document ID. Inspect each item in a bulk response so one malformed price can be corrected without resending the full catalog.',
    state:'Track which node holds the primary and which copies can serve searches for each shard. A relocation can change those assignments while the index name stays the same.',
    p0:'A price update routed to shard 0 lands on node A. The primary orders it with other changes to this shard before sending the operation to node B.',
    r1:'Node A can answer the shard 1 portion of a search from its local copy. Its reader may refresh at a different moment from the primary on node B.',
    r0:'Keep a second copy of shard 0 on node B. If node A fails, the cluster can promote this replica to primary provided it belongs to the in-sync set.',
    p1:'Node B accepts catalog writes for shard 1 and replicates them to node A. Losing node B can interrupt these writes even while searches on other shards succeed.',
    target:'For a search, pick one eligible copy of shard 1 to avoid counting the same product twice. Send an index request for that shard to its current primary.'
  },
  'elastic-search':{
    ui:'Send the words “blue jacket” with the selected department and requested page size. Keep the query with the response so a slow reply cannot replace newer suggestions.',
    c:'Resolve the products index to two shard groups and request ten candidates from each. Check for shard failures before presenting the list as a complete search.',
    q0:'Apply the department filter while scoring matching terms on shard 0. Keep the search context alive so a later fetch can interpret IDs against the same reader.',
    top0:'Retain at most ten entries with scores and local document IDs. An eleventh result here already has ten candidates ranked ahead of it in this shard alone.',
    q1:'Score the query against the documents on shard 1. If “jacket” is especially rare here, local term statistics can give it more weight than on shard 0.',
    top1:'Return the shard reference with each candidate. Document 17 in this list can be a different jacket from document 17 in the list from shard 0.',
    merge:'Compare both ranked lists and keep ten hits overall. If eight winners came from shard 1, send that shard eight fetch IDs and shard 0 the other two.',
    docs:'Read the product names, prices and image keys for the winning IDs from the corresponding shard contexts. Filtering the returned fields keeps large descriptions off the wire.',
    json:'Restore the merged score order even if one shard returns fields first. Include the relation on the total hit count so the storefront can distinguish a lower bound from an exact count.'
  },
  'elastic-write':{
    request:'Use one stable SKU for each product document and send a numeric price with a currency code. On an update, include the version preconditions read by the editor.',
    route:'Select the shard group using the document ID or a supplied routing value. If products are routed by merchant, use that same merchant value for later gets and deletes.',
    p:'Validate the price against the index mapping and check any sequence number and primary term supplied by the editor. Reject an outdated edit before indexing its values.',
    engine:'Analyze the product title into terms and prepare the fields needed for sorting and filtering. An update can replace the indexed document even when only its price changed.',
    buffer:'Accumulate the new terms and field values in memory before writing a segment. Batching these changes lets several product updates share a single segment.',
    refresh:'Open a reader that includes recently indexed changes. A catalog import can wait for the next refresh when the following step needs to find the products by name.',
    seg:'A search using the new reader can match the updated title. A query already using the previous reader can still finish with the earlier product description.',
    rep:'Apply the operation with the sequence number assigned by the primary. Report completion back to the primary so it can account for the required in-sync copies.',
    ack:'Save the returned ID, sequence number and primary term for the next conditional edit. A successful response alone does not say when a text search will show the change.'
  },
  databricks:{
    user:'Decide which order dates to rebuild and which identity should run the scheduled job. A successful interactive test can rely on table grants the job identity lacks.',
    book:'Keep the transformation and its input parameters together in a versioned notebook. Pin the scheduled task to a reviewed revision so a rerun uses known logic.',
    tasks:'Start the shop totals task only after order ingestion passes its checks. Record the input date and task attempts so a failed aggregation can be rerun in isolation.',
    driver:'Resolve the orders table and build a plan for the selected date. Distribute partition work to executors and keep large result sets out of driver memory.',
    workers:'Each executor can parse several input files, normalize currencies and write rows for a date partition. Size the work so one unusually large shop cannot exhaust a worker.',
    src:'Land each delivery under a batch ID and publish its file list after the upload finishes. The job can then distinguish an empty delivery from an incomplete one.',
    table:'Store order rows in Parquet and publish the active files through a Delta commit. A retry can check the recorded batch ID before adding the same orders again.',
    sql:'Read a consistent table snapshot for the dashboard query. Select just the shop, business date and total columns so the warehouse can skip unrelated order details.',
    report:'Show totals alongside the most recent complete business date. A dashboard refresh at noon can still be displaying yesterday’s orders if the overnight job failed.'
  },
  'databricks-spark':{
    sql:'Group by shop ID and sum the order amounts in a common currency. Choose a decimal type with room for the daily total before running the aggregation.',
    plan:'Inspect the physical plan for a partial sum before the exchange. Combining repeated shop IDs locally can greatly reduce the number of records sent across the network.',
    sched:'Schedule a scan task for each input partition. The final stage needs the corresponding shuffle outputs, so a lost output may require rerunning a scan task.',
    s0:'The first Parquet input split may contain orders from many shops. Read only the shop ID and amount columns for this sum to avoid loading customer addresses.',
    t0:'Two rows for shop 7 with amounts 12 and 8 can leave this task as one subtotal of 20. Tag it with shop 7 so it reaches the matching reducer.',
    s1:'The second split can contain more orders for shop 7 even when the first split ends with that shop. File boundaries alone cannot determine a final total.',
    t1:'Accumulate a separate subtotal for every shop seen in this split. If shop 7 contributes 5 here, send that 5 to the same shuffle partition as the first task’s 20.',
    dispatch:'Assign runnable tasks to available executor slots. Compare input bytes and spill metrics when a single task runs much longer than its peers.',
    reduce:'Fetch all partial sums for each assigned shop and combine them. Shop 7 ends with 25 from its two subtotals, and each other shop gets its own output row.'
  },
  'databricks-delta':{
    read:'Resolve the live files at version 41 and record which partitions the update reads. Conflict checks need that read set if another writer commits during the task.',
    work:'For a correction to one order, rewrite its affected file with the revised row and all unaffected rows. Give the replacement a fresh path so older snapshots remain readable.',
    files:'Write each replacement Parquet file completely before proposing it for the log. A failed commit can leave an unreferenced file that table readers should ignore.',
    actions:'Prepare an add action with the new file path and partition values and a remove action for the replaced file. Physical deletion must respect snapshot retention.',
    check:'Inspect intervening commits for conflicts with the files and predicates used by this writer. Also claim the next log version atomically in case two writers finish together.',
    retry:'If another job replaced the same file, reread the latest snapshot and reapply the business correction. Reusing the stale file could erase the other job’s changes.',
    snap:'Apply the committed file actions to the previous snapshot. A new scan of version 42 sees the replacement file while a reader pinned to version 41 keeps its original file list.',
    query:'Read only files selected by the requested snapshot and filter their rows by order ID. Compare versions 41 and 42 to verify that the corrected amount appears exactly once.'
  },
  'data-factory':{
    owner:'Choose the source change column, business time zone and destination partition before publishing. Agree on how corrections to older orders will enter a later load.',
    studio:'Define the SQL and lake linked services and parameterize the dataset paths. Validate the published configuration against the intended environment before enabling the trigger.',
    trigger:'Pass the scheduled business date into the nightly run. A delayed start after midnight should still process the date assigned to that occurrence.',
    pipeline:'Bind the source window and landing folder once for this run. Start the transformation only after the copy completes and the expected files are present.',
    copy:'Specify the order columns, source bounds and output format for the runtime. Compare rows read with rows copied and inspect any skipped records before accepting the batch.',
    source:'Expose order IDs and change versions through an indexed query. A stable version window lets the runtime finish a long read without chasing newly arriving orders.',
    lake:'Write into a folder reserved for this run. Make the file manifest available to downstream processing only once every expected part has landed.',
    compute:'Read the completed delivery, validate amounts and merge orders by business key. Keep the source version so replaying a batch cannot overwrite a more recent correction.',
    monitor:'Correlate the pipeline run ID with its copy attempt, throughput and row counts. A zero-row success deserves a check when the source normally receives orders every night.'
  },
  'adf-copy':{
    run:'Supply a business date and a destination root for the copy. Derive the exact folder from these inputs so a backfill for Monday cannot land under today’s date.',
    activity:'Map the SQL order number to the lake order ID explicitly. Set decimal precision and date conversions here so a schema change cannot silently round the amount.',
    d0:'Name the orders schema and table and describe the expected columns. Keeping the server in a linked service lets test and production reuse the same dataset definition.',
    l0:'Identify the private SQL server, database and credential reference. Test name resolution and database access from the machine that will execute the copy.',
    d1:'Combine the destination root with the run date and specify Parquet as the output format. Include an attempt folder when retries might leave partial files behind.',
    l1:'Point to the storage account and the identity used to write the landing area. Verify that the identity can create files in the chosen container and directory.',
    resolve:'Select a runtime with access to both endpoints. A successful connection from an engineer’s laptop says little about the routes available to the copy worker.',
    ir:'Stream SQL rows through the field conversions and Parquet writer. Capture conversion failures with the affected order ID so the source record can be corrected.',
    sql:'Read rows from the start of the selected date up to, but excluding, the next day. Convert the bounds to the source time zone before running the query.',
    file:'Inspect the written schema, file sizes and total row count for this folder. Many tiny Parquet parts can slow the next scan even when the copy finishes quickly.'
  },
  'adf-watermark':{
    last:'Read the last committed version for this source table. With 120 recorded, every earlier change should already be reflected in the target or accounted for.',
    new:'Capture 157 as a stable upper bound before starting the copy. Use a source change sequence that cannot later expose an older, previously uncommitted row below that bound.',
    range:'Select changes strictly after 120 and through 157 inclusive. Excluding 120 prevents a boundary duplicate and including 157 lets the next window start just above it.',
    stage:'Save the selected changes with both bounds and the run ID. Keep this batch intact until verification succeeds so retries can replay exactly the same input.',
    merge:'For each order, apply changes in version order or collapse them to the latest full state. Ignore a replayed version already reflected in that target row.',
    ok:'Compare the staged keys and versions with the merged target. Several changes can affect one order, so a count of inserted rows alone cannot establish completeness.',
    next:'Advance the stored version from 120 to 157 only after verification. Make the update conditional on the old value so a late run cannot move the checkpoint backward.',
    retry:'Keep 120 as the durable checkpoint after a failed check. Repair the cause and replay the staged window without extending it to include newer source changes.',
    records:'Use the order ID as the business key and retain the latest applied source version. A deletion marker can keep an older replay from recreating a removed order.'
  },
  'azure-worker':{
    browser:'Submit the export once and keep the returned job ID. Poll the status endpoint with increasing delays so a page refresh can resume watching the same job.',
    entra:'Issue an access token for the web API after sign-in. The application can use the user and tenant identifiers to restrict who can inspect a particular export.',
    front:'Route versioned scripts and style sheets to the static origin and job requests to the web app. Exclude user-specific status and download responses from shared caching.',
    static:'Store each deployed bundle under a content-specific name. Publish the page that refers to it last and keep earlier bundles available for open browser tabs.',
    app:'Validate the export filters and associate the request with its owner. Return an accepted response with a status URL after the job has been durably queued.',
    cache:'Cache status by tenant and job ID for a short interval. Expire running entries quickly so a completed export does not appear stuck while the database has the final result.',
    queue:'Carry the job ID, owner reference and export parameters in a small message. Let the worker retrieve the data separately so large reports never enter the queue.',
    worker:'Check whether this job already has a finished result before starting work. Write the output and persist its location before completing the Service Bus message.',
    sql:'Track each job’s owner, state, attempt and output path under a unique ID. Use a conditional transition to keep a delayed worker from replacing a completed result.',
    files:'Store the generated report under a job-specific path. Publish that path only when the upload finishes and set a retention period for old exports.',
    dead:'Keep failed messages with their job IDs and failure reasons once delivery attempts are exhausted. Separate invalid export options from temporary database outages during review.',
    ops:'Inspect the failure reason and the last stored job state. After correcting the cause, replay with the same business ID and verify that only one report becomes available.'
  },
  aks:{
    visitor:'Open the orders site over HTTPS and submit a checkout request with a stable order reference. Reusing the reference after a timeout lets the API detect a repeat submission.',
    waf:'Terminate the public HTTPS connection and inspect requests against the web application firewall policy. Record the matched rule ID when a valid checkout request is blocked.',
    ingress:'Expose the ingress controller on an internal load balancer. Match the incoming host and path to the web service and keep the gateway health probe on a route it can reach.',
    web:'Serve the customer page and call the orders API through its cluster service name. Expose a readiness check so a new pod gets traffic only after loading its configuration.',
    data:'Persist the order and its line items in one SQL transaction. A unique constraint on the client order reference can prevent duplicate purchases during request retries.',
    system:'Reserve capacity in the system pool for cluster services such as DNS. Check their scheduling and resource requests when workload nodes fill during a rollout.',
    dns:'Resolve service names inside the cluster and forward private dependency names to the configured resolver. Test both lookups from a pod when only database calls fail.',
    api:'Validate order ownership, obtain the database configuration and call SQL with a bounded timeout. Carry the order reference through logs and outbound requests for diagnosis.',
    secrets:'Retrieve the required secret using the workload identity over the private endpoint. Refresh cached values during rotation so running pods can adopt the new version.',
    network:'Connect the office network to the hub and propagate the routes needed for private name resolution. Check the return route when DNS requests arrive but replies time out.',
    private:'Answer forwarded queries for linked private zones. Verify that both an office client and a pod resolve the vault name to the intended private endpoint address.',
    firewall:'Allow the outbound destinations needed for partner calls and image downloads. Review denied requests by destination when a new release cannot pull its layers.',
    remote:'A shipping provider can return a quote ID, price and expiry for an order. Apply a short deadline and mark expired quotes for recalculation before checkout.',
    office:'Configure office DNS to forward the relevant private zones through the VPN. A laptop using a public resolver may reach a different address for the same service name.',
    registry:'Keep the application image and its immutable digest together. Grant pull access to the cluster identity and retain previous digests for a rollback.',
    monitor:'Group request errors and pod restarts by deployment revision. A rise in failures immediately after rollout is easier to interpret beside the matching container logs.',
    agent:'Collect container output, resource usage and available DNS diagnostics with timestamps. Preserve namespace and pod identifiers so a short-lived replica can still be traced.',
    delivery:'Build and test the image for a specific source revision, then push it to the registry. Record the resulting digest in the deployment so all replicas pull identical bytes.'
  },
  // AWS
  's3-overview':{
    input:'Estimate the part count from the video size and choose a chunk size that fits the uploader’s memory budget. Keep the source file unchanged until publication finishes.',
    output:'The video player can request the completed object by bucket and key. Record its version ID when available so later edits to the same key do not change a published cut.'
  },
  s3:{
    s0:'Record the source length and a local file fingerprint before starting. Check them again on resume to avoid combining parts from two different video edits.',
    s1:'Choose the destination key, content type and checksum settings when creating the upload. Save the returned upload ID with the bucket and key for later part requests.',
    s4:'Inspect the completed object’s length and checksum before adding its key to the media catalog. Use a distinct key for each cut if readers need stable playback URLs.',
    chunks:'Map each part number to a byte offset and length in the video. Limit the number of buffers in flight and release each one after its part receipt is recorded.',
    abort:'On cancellation, stop scheduling parts and settle in-flight requests before aborting the upload ID. Check for remaining parts so abandoned uploads do not accumulate storage charges.',
    checks:'Compare the uploaded part checksums with values computed from the corresponding source ranges. A multipart ETag cannot generally be used as a whole-file MD5 checksum.'
  },
  'lambda-overview':{
    input:'A synchronous caller can submit a thumbnail request containing a source object key, dimensions and request ID. Passing the key keeps the image bytes out of the event.',
    output:'Return the generated thumbnail key and dimensions to the caller. Report a missing source as a distinct outcome so the client knows which input to correct.'
  },
  lambda:{
    s0:'Validate the event version and requested dimensions before reading the image. Carry the request ID through the handler logs so a repeated invocation can be traced.',
    s1:'A burst may require fresh environments even while other requests are using warm ones. Compare initialization time with handler duration when investigating slow first responses.',
    s4:'For a synchronous invocation, serialize the output location and image metadata into a small response. Have the caller inspect the function error as well as the transport status.',
    reuse:'Reuse a client initialized earlier if its connection is still valid. Reconnect after an idle disconnect and clear any data specific to the previous image request.',
    load:'Package the image library for the target runtime and processor architecture. Test a clean import because an incompatible native dependency can fail before the handler runs.',
    idle:'Finish output writes and await required background work before returning. Execution may pause between requests and the environment can disappear before an unfinished task resumes.'
  },
  'dynamodb-overview':{
    input:'Resolve the signed-in customer and pair that ID with the requested order number. Supply both key attributes in a single GetItem request to the orders table.',
    output:'An item for customer C7 and order 42 might contain status, shipping date and total. Treat an absent item separately from an order that exists but has no shipping date.'
  },
  dynamodb:{
    s0:'For a confirmation page, request a strongly consistent table read if the order must appear immediately after creation. Supply the numeric order key using its declared type.',
    s3:'All orders sharing customer key C7 form one item collection. Their sort keys distinguish orders within this customer even when a different customer also has order 42.',
    s4:'Request only the attributes the order page displays, such as status and total. A projection reduces response bytes while read capacity still depends on the item size.',
    other:'A lookup for C8 uses a different partition key. The diagram places C8 separately for illustration, though unrelated customers can share a physical partition.',
    range:'Use a Query with customer equal to C7 and a numeric sort key between 40 and 49 inclusive. Carry the last evaluated key forward if the results span pages.',
    client:'Display the returned orders in sort key order and preserve the continuation key between requests. A missing order number in the sequence need not indicate a failed page.'
  },
  'sqs-overview':{
    input:'Publish one job for each order ready to pack. Include an order ID and packing revision so two deliveries of the same request can be recognized by the warehouse.',
    output:'After the packing record is saved, remove the delivered message with its current receipt handle. A crash before deletion can cause the warehouse to see the job again.'
  },
  sqs:{
    s0:'Keep the original job ID if the send request times out and must be repeated. The queue may already have accepted the first send even though the reply was lost.',
    s1:'Use long polling to wait for visible jobs. Standard queue deliveries can arrive out of order, so check the order revision before acting on a packing request.',
    s4:'Send DeleteMessage with the handle returned by the latest receive. A worker holding an older handle cannot rely on its delete to remove the current delivery.',
    expiry:'If a worker stalls after receiving the job, its visibility period can run out while work is still in progress. Compare processing duration with the configured timeout.',
    retry:'A newly visible job can be received with another handle. Track repeated receives and route persistent failures to a dead-letter queue for inspection.',
    db:'Enforce a unique packing job ID and save the packing record with the completed status in one transaction. A second worker can read that outcome and skip the duplicate.'
  },
  'sns-overview':{
    input:'Publish an order-paid event after the payment state is durable. Include the order reference and delivery method so each subscription can decide whether to accept it.',
    output:'Fulfillment can start packing independently of receipt delivery. Keep a shipment reference for the paid order so a second notification cannot create a second parcel.'
  },
  sns:{
    s0:'Assign an event ID to each payment transition and include attributes for event type and fulfillment mode. A resend should carry the same business event ID.',
    s2:'Match paid orders with a physical shipping method. Check the filter against a digital-only purchase and a mixed cart before routing traffic to the shipping queue.',
    s3:'Allow the topic to send to this queue and choose whether workers receive the SNS envelope or raw payload. A shipping backlog can grow here while email delivery continues.',
    s4:'Look up the shippable lines for the order and record a pick request keyed by order and shipment. Delete the queue message after that record is durable.',
    filter:'Subscribe to paid events for both physical and digital orders. Keep this policy independent of the shipping filter so digital purchases still receive a receipt.',
    email:'Buffer receipt requests while the mail provider is throttling sends. Watch the age of the oldest queued request to detect customers waiting too long for confirmation.',
    notify:'Render the receipt from the paid order revision and submit it with a stable delivery reference. Save the provider response to help reconcile a retry after a timeout.'
  },
  'cloudfront-overview':{
    input:'A page can reference an image using a versioned path such as /images/coat-v3.webp. Repeated visits can reuse the asset until its freshness period expires.',
    output:'Store the original image with its content type and caching metadata. Keep the previous version available while older pages still link to that object key.'
  },
  cloudfront:{
    s0:'Request the exact asset URL from the page. A fresh copy in the browser’s own cache can satisfy the request before any traffic reaches an edge location.',
    s1:'Use the asset path to select a cache behavior and its origin. Keep product photos on a behavior with different caching rules from personalized account pages.',
    s3:'A miss at the serving edge can still find the image in a regional cache populated by another location. Check origin request counts before attributing every miss to S3.',
    s4:'Serve the requested object bytes and metadata to the distribution on an upstream miss. Test key spelling and origin permissions when only newly deployed images fail.',
    hit:'Return the cached representation with its content type and encoding. Compare the Age and cache status headers across repeated requests to understand which copy was served.',
    fill:'Apply the cache policy and origin freshness headers when storing an eligible response. Use a short error lifetime if a missing image may appear shortly after deployment.',
    key:'Include a width parameter if it changes the image representation. Omit tracking parameters that produce identical bytes to avoid storing many copies of one photo.'
  },
  'aurora-overview':{
    input:'Group the order insert and inventory update into one transaction on a writer connection. Use a request reference so the application can check an uncertain commit later.',
    output:'Run browsing and reporting queries on reader connections when a short delay is acceptable. Route an immediate order confirmation to the writer if it must reflect the latest commit.'
  },
  aurora:{
    s0:'Open a transaction for the order and keep all statements on the same connection. On a connection loss during commit, look up the request reference before submitting it again.',
    s1:'Use the cluster endpoint for connections that need to write. After failover, discard broken pooled connections and resolve the endpoint again to reach the new writer.',
    s2:'Check available inventory and reserve it with a conditional update in the order transaction. Return a sold-out result when no row matches the quantity needed.',
    s4:'Serve a catalog query from the shared data using reader compute. Measure replica lag before sending a page here that promises to show a just-completed stock change.',
    replica:'A second reader adds another place to run SQL. Compare connection counts and CPU on both readers when one long report consumes most of an instance’s capacity.',
    reads:'Open read-only application connections through the reader endpoint. Distribution happens as connections are established, so a small persistent pool can leave traffic uneven.',
    recover:'Promote an eligible reader when the writer fails. Test reconnect behavior during a controlled failover and reconcile transactions whose commit responses were interrupted.'
  },
  'step-functions-overview':{
    input:'Start an execution with the order ID, requested quantities and a payment method reference. Keep the same order ID across attempts to reconcile external effects.',
    output:'Return the order and shipment references after the shipping task succeeds. Use the execution history to distinguish that outcome from an order whose reservation was released.'
  },
  'step-functions':{
    s0:'Validate line quantities and the requested currency before starting the workflow. Carry a correlation ID so inventory, payment and shipping records can be joined later.',
    s1:'Reserve each requested quantity under the order ID and return a reservation token. Retain the token and its expiry for both shipment and any later release.',
    s3:'Use the reservation token and payment authorization to create a shipment. Ask for the existing shipment by order ID if the carrier accepted a request but its reply was lost.',
    s4:'Record the shipment ID and final order state before returning success. Completion here means the shipping task finished, while physical delivery may still be pending.',
    retry:'Back off on a temporary payment service timeout and cap the attempt count. Reuse the same authorization key and keep the total delay within the reservation lifetime.',
    catch:'Preserve the reservation token when attaching error details to the state. Reconcile an unknown payment result before treating it as a definitive decline.',
    release:'Release only the stock held by this reservation token. Make a repeated release harmless and surface any failure that leaves inventory reserved for a canceled order.'
  },
  // Google Cloud
  'pubsub-overview':{
    input:'Publish one order event with a stable event ID and a schema version. Billing and analytics can then process the same change on independent schedules.',
    output:'An acknowledgment from billing closes that delivery on subscription A. Analytics can still have the same event pending on subscription B while its warehouse is unavailable.'
  },
  pubsub:{
    s0:'Record the order event ID with the publish result. If the reply is lost, a second publish can receive a new message ID while referring to the same order change.',
    s1:'Use an order events topic shared by billing and analytics. Agree on the amount units and currency fields so both subscriptions interpret each published change consistently.',
    s4:'Send the acknowledgment ID from the delivery that produced the durable billing record. Monitor the oldest unacknowledged message on A to detect a stalled billing consumer.',
    sub:'Choose a retention window that covers expected analytics outages. A prolonged delay on this subscription can leave a backlog even when billing is fully caught up.',
    worker:'Insert the event into an analytics staging table keyed by event ID. Confirm the write before acknowledging the delivery and handle a replay without counting revenue twice.',
    lease:'Extend the delivery deadline while a billing transaction is still making progress. Bound the total extension so another subscriber can take over if this one stalls.'
  },
  'bigquery-overview':{
    input:'Specify the reporting period, sales region and amount column in the query. Decide how to treat refunds before comparing regional revenue with the finance report.',
    output:'Publish one total per region for the requested period. Include the reporting date and currency so a dashboard cannot accidentally add totals from incompatible runs.'
  },
  bigquery:{
    s0:'Filter on the partition date and group by region code. Convert sales to one reporting currency before summing so a region operating in several currencies has a meaningful total.',
    s1:'Look for a scan, partial aggregation and final aggregation in the execution graph. Compare the planned data flow with actual stage counts when investigating a slow query.',
    s4:'Combine the partial sums arriving for each region. If an unknown region absorbs a large share of sales, inspect the source mappings before publishing that bucket.',
    s5:'Write the grouped rows to a dated destination. Replace the selected reporting period during a rerun so the dashboard does not add yesterday’s totals twice.',
    files:'Organize the sales table by business date. Compare estimated bytes for one day and a full month to confirm the predicate lets the query skip unrelated partitions.',
    slots:'Compare elapsed time, slot consumption and pending work across concurrent reports. A scan waiting for capacity may improve when large scheduled jobs start at different times.',
    spill:'Inspect the shuffle output and bytes spilled for each stage. A large intermediate result may shrink if the query filters canceled orders before grouping by region.',
    plan:'Compare average and maximum worker times for the reduction. One slow worker with many more input rows can point to skew even when total slot use looks reasonable.'
  },
  'spanner-overview':{
    input:'Choose a single account row by its primary key and issue a balance update in a transaction. Keep this example to one key range to isolate the replication step.',
    output:'After commit succeeds, a later strong read can observe the balance change or a newer value. Save the commit timestamp when comparing the result with an audit record.'
  },
  spanner:{
    s0:'Apply the balance adjustment using a parameterized update on one account ID. Keep external notifications outside the transaction callback because a client may retry it.',
    s1:'Use the account key to locate the split handling the row. A request can encounter a changed split boundary or leader after the client last used this key.',
    s3:'In a group with three voting replicas, two votes can form a majority. If only one voter is reachable, the write must wait or fail even if that replica holds the row.',
    s5:'Return success once replication and the time condition for commit are satisfied. If the response is lost, reconcile the operation ID before repeating a balance adjustment.',
    map:'Represent each split as an ordered interval of primary keys. After a range divides, the same account key belongs to one of the new intervals without changing its value.',
    vote:'Voting replicas record the proposed log entry and participate in agreement. Compare voter locations when estimating the network delay needed to reach a majority.',
    time:'Treat the current time as an interval with an earliest and latest bound. The earliest bound must pass the chosen commit timestamp before the client receives success.'
  },
  'cloud-run-overview':{
    input:'Send an HTTPS request to the stable service address and set a client deadline. During a burst, allow for startup time before deciding a request has failed.',
    output:'Return the requested data with a request ID that can be matched to the serving revision. Compare first-response latency with steady traffic when evaluating a rollout.'
  },
  'cloud-run':{
    s0:'Attach a request ID and measure the time until the first response byte. Spread retries over time so a brief capacity shortage does not trigger a second synchronized burst.',
    s1:'Direct a small percentage of traffic to a new revision and keep the rest on the previous one. Compare latency by revision before increasing the new share.',
    s4:'Validate inputs and borrow a connection for the duration of the database query. Release it promptly because several handlers may share a small pool in one container.',
    s5:'Return an explicit status for overload and include a trace reference. Distinguish application time from end-to-end time when a client reports a slow first request.',
    warm:'An active instance may already have the route configuration and a connection pool in memory. Keep user-specific values isolated when another request arrives concurrently.',
    run:'Run the request using the initialized process and check that any reused connections are live. Bound queueing inside the process if all database connections are busy.',
    limits:'Estimate downstream connections from the per-instance pool size and planned instance count. Leave room for overlapping revisions while shifting traffic during deployment.',
    image:'Build the startup command and dependencies into a versioned container image. Verify that a clean container listens on the supplied port before directing traffic to the revision.'
  },
  'bigtable-overview':{
    input:'Choose a sensor ID and a day in UTC for the chart. Format both ends of the requested interval consistently so lexical key order matches the order of the readings.',
    output:'Select temperature cells and retain their measurement times. If corrections create several versions of a cell, decide which version the chart should display.'
  },
  bigtable:{
    s0:'Build a start key for sensor 17 at the requested midnight and an exclusive end key at the next midnight. Pad date fields so October sorts after September.',
    s2:'Locate the tablet covering the start key and continue into the next tablet if the requested interval crosses a split. Keep the original end key throughout the scan.',
    s4:'A row can have temperature and humidity qualifiers with several timestamped cell versions. Request the required family and qualifiers to limit data returned for each reading.',
    a:'An earlier tablet may contain the end of yesterday’s readings. Include it for a chart spanning midnight only if its key range overlaps the requested interval.',
    cache:'Repeated dashboard reads can benefit from recently accessed data. Compare a first scan with subsequent scans of the same range before sizing a workload from cached timings.',
    result:'Choose the latest valid version for each reading and convert the timestamps to display time. Preserve a gap for a missing reading so it cannot appear as zero degrees.'
  },
  'gcs-overview':{
    input:'Select a destination name and preserve the original video locally during transfer. Save enough session state to continue after the uploader restarts on a different network.',
    output:'Store the object generation with the video catalog entry. A transcoder can read that exact generation even if the same name is later used for a replacement upload, provided the old generation is retained.'
  },
  gcs:{
    s0:'Measure the file and compute a local integrity value before opening the session. Refuse to resume from a source that changed while the uploader was offline.',
    s2:'Send contiguous ranges with the total file size and inclusive end offsets. Retain the current chunk until the server confirms how many of its bytes were saved.',
    s3:'Finish with the range ending at file length minus one. Check the final response for object metadata before marking the video ready for processing.',
    status:'After a disconnect, send a status request to the session URI using the full file length. A completion response can mean the final chunk arrived despite the lost reply.',
    offset:'If the server confirms bytes 0 through 524287, seek to 524288 for the next send. An incomplete upload with no confirmed range starts again at byte zero.',
    checksum:'Compare a CRC32C computed over the complete local video with the object checksum returned at completion. Hold the catalog update if the values differ.'
  },
  // Azure
  'service-bus-overview':{
    input:'Queue an invoice request with the order ID and billing revision. A stable reference lets the accounts system recognize the same invoice after a worker restarts.',
    output:'Complete the delivery after saving the invoice number and amount. If completion cannot be confirmed, check that invoice record when the message returns.'
  },
  'service-bus':{
    s0:'Use a message ID derived from the invoice request and carry the billing revision in the body. A corrected invoice needs a new revision to distinguish it from a retry.',
    s1:'Set a lock duration suited to ordinary invoice processing and choose a delivery limit for repeated failures. Watch both active messages and the dead-letter count.',
    s4:'Settle the locked delivery using the receiving client after the database commit. A lost lock can prevent completion even when the invoice was written successfully.',
    abandon:'Release the current lock if a temporary dependency failure prevents processing. Repeated immediate abandons can exhaust delivery attempts during a prolonged outage.',
    dead:'Record a reason such as an unknown currency and include the billing revision in the diagnostic details. Correct the input before sending the job back for processing.',
    data:'Store the processed message ID and invoice number in the same transaction. Enforce uniqueness on the business invoice key to guard against a duplicate sent with a fresh ID.'
  },
  'event-hubs-overview':{
    input:'Send the device ID, measurement time, sequence number and reading together. Sequence numbers make gaps visible even when the sensor clock drifts.',
    output:'Persist the analytics position separately for each partition. A restart can continue from these positions without moving the archive group past any unwritten readings.'
  },
  'event-hubs':{
    s0:'Assign each reading a device-local sequence number and record its sampling time. A reconnect may upload a backlog whose arrival time differs sharply from the measurement time.',
    s1:'Use the device ID as the partition key to keep a sensor’s submissions together. Check the distribution of high-frequency sensors when one partition receives most of the traffic.',
    s3:'Compute a rolling average per sensor from the received batch. Use measurement times for the window and deduplicate by device and sequence before updating the aggregate.',
    p1:'Track throughput and lag for this partition independently of partition 0. Its offsets identify positions in a separate sequence and cannot establish order across partitions.',
    other:'Read the raw events in the archive consumer group and preserve the source partition and offset. A change to the analytics window should have no effect on archive progress.',
    archive:'Name output blobs by date, partition and covered offset range. On replay, check for the same completed range before adding a second copy of the readings.',
    offset:'Advance the archive position only after the output blob is complete. If an upload failed halfway through the batch, resume from the last fully archived position.'
  },
  'cosmos-db-overview':{
    input:'Read order 42 using the tenant from the authenticated session and the order ID from the request. Both values are needed because another tenant can reuse the same order ID.',
    output:'Return the matching order for tenant T7 with its current ETag. The next edit can use that value to avoid overwriting a change made by another operator.'
  },
  'cosmos-db':{
    s0:'Pass the string item ID and the tenant partition key to the point read. A missing result can come from an incorrect key even if an item with that ID exists elsewhere.',
    s1:'Define /tenantId as the partition key path and require a consistent tenant identifier on each order. Check tenant size and traffic projections before adopting this layout.',
    s4:'Read the order status, line items and ETag for T7. Keep the tenant key alongside the item ID in any application cache so the entry stays scoped to that tenant.',
    else:'Tenant T8 can have its own order 42 under a different logical partition. The separate range here illustrates routing and does not guarantee dedicated physical capacity.',
    ops:'Log the request charge and throttling delay by operation and tenant. A single busy tenant can experience throttling while the container still has capacity on other ranges.',
    batch:'Update order 42 and insert its audit item in one transactional batch using T7 as the shared partition key. A change for T8 requires a separate operation.'
  },
  'azure-functions-overview':{
    input:'Put the source blob name, image version and target dimensions on the queue after the original upload succeeds. Workers can retrieve the large image separately.',
    output:'Publish a small preview with the correct image content type. Include the source revision in its name so the gallery can distinguish an old preview from a new edit.'
  },
  'azure-functions':{
    s0:'Queue one request per source revision and size preset. Store a reference to the original blob so the same queued job can be processed again after a temporary read failure.',
    s3:'Apply the image orientation before fitting it into the target box. Limit the decoded pixel count because a small compressed file can require a large amount of worker memory.',
    s4:'Write the resized bytes and content type together under the versioned preview key. Confirm the write before allowing the queue invocation to finish successfully.',
    scale:'Compare the age of waiting jobs with completion throughput when evaluating scale decisions. A sudden batch of very large originals can slow processing even at a modest queue depth.',
    pool:'Estimate peak memory from decoded image size and concurrent invocations per host. Adjust concurrency or hosting capacity if several simultaneous resizes exhaust an instance.',
    media:'Read the exact source version referenced by the job. If it has expired, report the missing version so a newer photo cannot appear under the old output key.',
    fail:'After the retry limit, inspect the failed job’s blob reference and conversion error. Separate corrupt image files from transient storage failures before replaying the queue.'
  },
  'azure-search-overview':{
    input:'A technician asks how to clear fault E17. Keep the literal code in the question while also searching for passages that describe the underlying symptom in different words.',
    output:'Show the highest-ranked manual sections with their document IDs and revision dates. A technician can then check that the repair instructions apply to the correct model.'
  },
  'azure-search':{
    s0:'Keep model numbers, error codes and the user’s description together. Removing a short term such as E17 during cleanup can lose the most discriminating part of the question.',
    s1:'Submit the text and vector queries together with a product family filter. Select the title, passage and source fields needed to explain each match in the result list.',
    s4:'Return the best matching sections with links to the source manual. Group repeated passages from the same section if they crowd out other useful troubleshooting steps.',
    vector:'Retrieve nearby passage vectors for the symptom description. Test several candidate counts against known questions to see whether relevant sections reach the fusion step.',
    encode:'Encode the question with a model compatible with the indexed passage vectors. Check both the model version and vector dimensions when changing the embedding deployment.',
    idx:'Index the manual body and preserve exact fault codes in a searchable field. Inspect the analyzer output for codes containing hyphens before relying on exact term matches.',
    semantic:'Optionally rerank the fused candidates using the manual title and passage text. Compare results on questions with similar wording but different model numbers.'
  },
  'azure-blob-overview':{
    input:'Break the source movie into repeatable byte ranges and remember their order. The uploader can send several blocks at a time without loading the entire movie into memory.',
    output:'Reference the committed video by its container and blob name. Store the returned ETag with the media entry if later edits should detect an intervening replacement.'
  },
  'azure-blob':{
    s0:'Assign each source range a fixed-width identifier encoded for block upload. Keep the mapping from offset to block ID until the entire movie has been committed.',
    s1:'Resolve the destination storage account, container and blob path before staging the first part. Every block and the final list must address the same blob.',
    s3:'Order the block IDs by source offset, regardless of which request finished first. Use a conditional commit if another editor could have replaced the destination during transfer.',
    retry:'Resend the same source range with its original block ID after an interrupted request. Replacing the staged block keeps the original ordering plan intact.',
    key:'Use the media container as the namespace for names such as films/42/master.mp4. Give each simultaneous upload a distinct destination to prevent mixing two sets of blocks.',
    catalog:'Insert the video ID, blob URI, length and ETag after the block list succeeds. If the SQL write fails, reconcile that committed blob before uploading the movie again.'
  },
  'front-door-overview':{
    input:'Send the public site hostname and requested path over HTTPS. The browser can keep using that address as the application shifts between regional deployments.',
    output:'Serve the request from the preferred region while it is eligible. Include a region tag in application logs so operators can confirm where a request actually ran.'
  },
  'front-door':{
    s0:'Use the public checkout URL and retain a transaction reference across retries. A connection failure can occur after a regional application has already accepted the order.',
    s1:'Accept the browser connection for the configured custom domain. Capture the request tracking reference so edge logs can be matched with application logs from either region.',
    s2:'Match the host and path to an origin group. Test both /orders and /orders/42 so the collection and individual order routes reach the intended application.',
    s4:'Run the preferred checkout deployment with access to the order store. Keep regional health checks sensitive to failures that would prevent the application from serving orders.',
    policy:'Inspect incoming requests for rule matches before forwarding them. Review a blocked request by tracking reference and rule ID before adjusting an exception for checkout.',
    health:'Probe a lightweight readiness route and examine successive samples from each region. An endpoint that always returns success can conceal a broken application dependency.',
    alt:'Keep the fallback deployment compatible with the active order schema. Exercise a regional switch with an existing session to verify that carts and submitted orders remain available.'
  },
  'aks-pods':{
    s0:'Declare the replica count, pod labels, image digest and resource requests in the Deployment. Match its selector to the pod template labels so the controller can track replicas.',
    s1:'Submit the Deployment to the cluster API and inspect the accepted specification. Admission checks can reject the request before any ReplicaSet or pod is created.',
    s3:'Compare a pending pod’s requests and placement constraints with available nodes. Inspect scheduling events if a replica remains pending despite apparently low CPU usage.',
    s5:'A running container may still be loading application data. Use a readiness probe to delay service traffic until the pod can answer real requests.',
    db:'Persist desired objects and their reported status through the managed API. Watch object revisions for changes and avoid treating the cluster state store as application storage.',
    nodes:'Account for existing resource requests, allocatable capacity and node taints in the target pool. A large pod must fit on one eligible node even if total free memory looks ample.',
    runtime:'Ask containerd to prepare the image and start the container with its specified command. Inspect pull and startup events separately when a new replica never becomes ready.',
    image:'Publish the expected image digest to ACR and grant pull access to the kubelet identity. Check private connectivity and permissions if only nodes without a cached image fail.'
  },
  // Data platforms and orchestration
  'snowflake-overview':{
    input:'Choose a role, warehouse and database in the worksheet before running a sales report. Qualify the table name when several schemas contain a table named orders.',
    output:'Retrieve the regional totals and retain the query ID with the exported report. The query profile can help explain why two runs over different periods took different times.'
  },
  snowflake:{
    s0:'Select the sale date, region and amount for the reporting window. Use a predicate on the stored date column so the plan can exclude irrelevant data early.',
    s1:'Resolve the session’s object names and check the active role against the table and warehouse permissions. Compare session context when a shared worksheet fails for one analyst.',
    s4:'Fetch the result in pages if it exceeds the worksheet display limit. Add an explicit ordering to the SQL when subsequent exports must list regions in the same sequence.',
    meta:'Compare the requested date interval with minimum and maximum dates recorded for each micro-partition. A partition containing only June sales can be skipped for an April query.',
    store:'Read the required columns from qualifying micro-partitions in shared storage. Two warehouses can scan the same sales data without maintaining separate persistent table copies.',
    cache:'A repeated scan on an active warehouse may reuse locally cached column data. Distinguish that effect from reuse of a persisted query result when comparing runtimes.'
  },
  'redis-overview':{
    input:'After connectivity returns, report the replication history and last progress known to the replica. The length of the outage alone cannot determine what data must be transferred.',
    output:'Check the replica’s applied offset as it catches up with the primary. Keep freshness-sensitive reads on the primary until the gap is acceptable for the application.'
  },
  redis:{
    s0:'Retain the replication ID and last processed stream offset across a temporary disconnect. A reconnect with no usable history needs a fresh copy of the dataset.',
    s1:'Request the next missing byte using PSYNC and the known replication ID. The offset measures bytes in the replication stream, so counting changed keys cannot reconstruct it.',
    s3:'Replay only the retained suffix in stream order. An increment followed by a delete must reach the replica in that sequence to leave the key absent.',
    primary:'Size the backlog using peak replication bytes per second and the expected interruption length. A short burst of large values can consume the retained history quickly.',
    full:'Transfer a complete snapshot when the required history is unavailable. Leave capacity for network traffic and writes that continue while the replica receives its new base.',
    snap:'Load the snapshot and apply the stream of updates that accumulated after its starting point. Record the new replication history so a later short outage can resume from it.'
  },
  'kafka-overview':{
    input:'Send order events with the order ID as the key and an event ID in the payload. This lets a consumer identify repeated events while tracking each order’s lifecycle.',
    output:'If group A has processed offset 83 in partition 3, commit 84 as its next position. Group B can still replay earlier retained events independently.'
  },
  kafka:{
    s0:'Serialize the order ID consistently across producers and include a schema version with each event. A change in key encoding can move later updates to another partition.',
    s1:'Use a stable key mapping for order events that must stay together. Review ordering requirements before increasing the partition count because the same key may map differently.',
    s3:'Process each assigned partition in order and commit only through the last contiguous success. A later completed task must not advance the position past an earlier failed write.',
    copy:'Fetch records from the leader and monitor the gap between the two log ends. A follower that falls behind can leave the in-sync set and reduce write availability.',
    group:'Start the analytics group at an earlier retained position to rebuild a report. Its partition assignments and committed offsets are independent of order processing in group A.',
    sink:'Aggregate revenue by event date and region. Rebuild into a separate result table or deduplicate by event ID before mixing replayed events with live totals.',
    dedup:'Record the event ID and update the order state in one database transaction. A repeated event can then return the stored outcome without applying the state change again.'
  },
  'kubernetes-overview':{
    input:'Apply a Deployment that requests three copies of a web server image. Keep the manifest in version control so a change in replica count can be traced to a specific edit.',
    output:'Compare the number of ready pods with the requested three replicas. A replacement pod can have a new name and IP even though it serves the same workload.'
  },
  kubernetes:{
    s0:'Describe the image, resource requests, labels and readiness check in the pod template. A change to that template can trigger replacement of existing replicas.',
    s1:'Validate and persist the submitted object, then expose changes to controllers through watches. A successful apply means the desired state was accepted before the workload is ready.',
    s3:'Filter out nodes that violate resource or placement requirements and score the remaining choices. Record the binding through the API so the selected kubelet can observe it.',
    s5:'Containers in a pod share a network namespace and can reach each other on localhost. Coordinate port choices and wait for required containers to become ready before serving traffic.',
    state:'Store the API objects describing workloads, assignments and status. A cluster state backup should be paired with separate backups of application data on persistent volumes.',
    node:'Report allocatable resources and conditions such as memory pressure. Check current pod requests and scheduling restrictions when a node looks idle but receives no new work.',
    cr:'Use the container runtime interface to prepare a pod sandbox, pull images and launch containers. Distinguish sandbox setup failures from a container command that exits on startup.',
    net:'Configure the pod interface, address and routes when its sandbox is created. If local requests work but cross-node calls fail, test routing between the two pod address ranges.'
  },
  'mongodb-overview':{
    input:'Update a specific order document with a condition on its current status. Choose a write concern that reflects how much replication the application requires before confirming the change.',
    output:'A secondary can apply the order update later than the primary. Decide whether the next screen may show an earlier status before routing its read to a secondary.'
  },
  mongodb:{
    s0:'Match both the document ID and the expected revision when saving an edit. If the update matches no document, reload the current order before applying another change.',
    s1:'Configure the driver with the replica set name and several seed addresses. During an election, allow time for server selection to discover the new writable primary.',
    s3:'Retain enough operation history to cover a secondary’s planned maintenance window. If required entries roll out of the oplog, the member may need an initial sync.',
    new:'A candidate in a three-voter set needs two votes to become primary. Expect a period without writes while the surviving members establish leadership and clients rediscover it.',
    other:'Place this voting secondary in a separate failure domain and monitor its replication lag. Its vote can help the surviving members elect a primary during an outage.',
    read:'Use a secondary for a report that tolerates stale order status. For a user verifying a recent edit, choose a read strategy that satisfies the required session consistency.'
  },
  'clickhouse-overview':{
    input:'Buffer incoming observations into batches grouped by event date. Fewer, larger inserts can reduce the number of small parts that background work must later combine.',
    output:'After a merge, new scans can use a larger active part containing the combined rows. A plain MergeTree table still retains duplicate events supplied by the producer.'
  },
  clickhouse:{
    s0:'Submit a batch with consistent event times, device IDs and measurement types. A batch that crosses a partition boundary can create separate parts for the two periods.',
    s1:'Order rows by device ID and then event time for frequent per-device range scans. A sort key in a MergeTree table does not enforce uniqueness of those values.',
    s4:'Publish the combined part as active in place of its inputs. Keep disk headroom for the interval when the replacement and old files both occupy storage.',
    index:'Use sparse key entries to narrow the scan to granules that may contain the requested device. Apply the full predicate to their rows because a granule can contain several devices.',
    older:'Inspect the count and size of active parts within one partition. A growing collection of tiny parts can indicate that inserts are arriving faster than merges can combine them.',
    read:'Select the time and measurement columns for one device over a bounded interval. Compare rows read with rows returned to see whether the sort order helps this query.'
  },
}
