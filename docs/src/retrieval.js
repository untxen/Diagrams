// The help center, six vectors and server racks are worked examples.
// Product views describe the documented operations used in those examples.
const rag=['Microsoft · Retrieval-augmented generation','https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview']
const hybrid=['Microsoft · Hybrid search','https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview']
const pg=['pgvector · Vector similarity in PostgreSQL','https://github.com/pgvector/pgvector']
const indexing=['Qdrant · Vector and payload indexes','https://qdrant.tech/documentation/concepts/indexing/']
const distributed=['Qdrant · Distributed deployment','https://qdrant.tech/documentation/concepts/distributed_deployment/']
const milvus=['Milvus · System architecture','https://milvus.io/docs/architecture_overview.md']
const weaviate=['Weaviate · Vector indexes','https://docs.weaviate.io/weaviate/concepts/vector-index']
const pinecone=['Pinecone · Indexing records','https://docs.pinecone.io/guides/index-data/indexing-overview']

export function addRetrieval(register){
  function view(id,author,title,description,refs,groups,nodes,wires,paths,category='Retrieval'){
    register(id,category,author,title,description,refs,({add,lines})=>{
      for(const [key,name,notes] of groups)add(key,'boundary',name,0,0,'','','',notes)
      for(const row of nodes)add(...row)
      lines(...wires)
    },'architecture',{paths})
  }
  helpCenter(view)
  vectorSearch(view)
  databases(view)
  racks(view)
  return [
    [['rag','Overview'],['rag-ingestion','Ingestion'],['rag-hybrid','Hybrid search'],['rag-rerank','Grounded answer'],['rag-evaluation','Evaluation and refresh']],
    [['vector-db','Exact search'],['hnsw','Graph traversal'],['ivf','Inverted lists'],['pgvector','PostgreSQL']],
    [['qdrant','Shards and replicas'],['qdrant-index','Segment search']],
    [['server-rack','Top-of-rack network'],['inference-rack','GPU serving rack']]
  ]
}

function helpCenter(view){
  view('rag-ingestion','RAG · Help center','Index a revised help article',
    'Follow a fictional article from revision 7 to a searchable passage. Keep permissions, source offsets and embedding versions attached to the text throughout ingestion.',
    [rag],[
      ['prepare','Prepare the source','One event identifies a specific revision. Replaying the same event should produce the same passage IDs.'],
      ['records','Build the search records','The text and vector fields refer to the same chunk. This design waits for both fields before publishing the revision.']
    ],[
      ['editor','person','Guide author',0,0,'','','Edit draft policy','The help center now retains drafts for 14 days after the last edit. The previous revision said seven days.'],
      ['guide','store','Article G17',1,0,'prepare','Revision 7','Draft retention','Keep the canonical document, language, audience and authoring revision. A separate URL can point to the current revision.'],
      ['change','queue','Change event',2,0,'prepare','G17 · v7','Pine workspace','The event carries an article ID and revision. A worker can discard a duplicate event or a revision older than the active one.'],
      ['parse','component','Section parser',3,0,'prepare','Markdown','Keep heading offsets','Read headings and paragraphs in order. Attach each section to the source offsets so a citation can open the right passage.'],
      ['split','component','Chunker',4,0,'prepare','Section 3','Drafts and deletion','Keep the retention rule and its exception together. Split a longer section on paragraph boundaries before it reaches the embedding model limit.'],
      ['acl','store','Audience rules',4,1,'records','Workspace access','Pine · editors','Copy the audience from the source system. Restrict access when permissions are missing, and check current access again before returning content.'],
      ['chunk','class','Passage G17#3',3,1,'records','Revision 7','14 days since edit','The durable key includes workspace, article, revision and section. G17#3 is the shorter display name used throughout this example.'],
      ['embed','service','Passage encoder',2,1,'records','Model E2','768 dimensions','Use the embedding model and preprocessing assigned to this index generation. The query side must use a compatible encoder.'],
      ['vector','class','Vector field',1,1,'records','Float array','768 values','Check the dimension and reject invalid numbers. Store the model version with the passage so incompatible embeddings can be rebuilt.'],
      ['text','class','Text fields',3,2,'records','Title and body','Heading plus text','Retain the original passage for display and citations. Searchable text fields also support exact product names and rare identifiers.'],
      ['join','component','Assemble record',2,2,'records','One passage ID','Text, vector, access','Join the embedding and text by the full versioned key. An older embedding arriving late cannot overwrite the fields for this revision.'],
      ['stage','store','Staging index',1,2,'records','Search generation 7','Check all sections','Upsert every chunk for this revision. Compare the indexed IDs with a manifest and run a test query before switching readers.'],
      ['live','gateway','Active search',0,2,'','Release pointer','Generation 7','Switch the read target after validation. Retire obsolete passages only after in-flight reads and the rollback window are accounted for.']
    ],[
      ['editor','guide','Saves'],['guide','change','Publishes','event'],['change','parse','Read v7'],
      ['parse','split','Sections'],['split','chunk','Passage'],['acl','chunk','Scope'],
      ['chunk','embed','Text'],['embed','vector','Encode'],['chunk','text','Extract'],
      ['text','join','Fields'],['vector','join','Values'],['join','stage','Upsert'],['stage','live','Promote','command']
    ],[
      ['Publish revision 7','editor guide change parse split chunk embed vector join stage live'],
      ['Keep the original passage and audience','acl chunk text join stage live']
    ])

  view('rag-hybrid','RAG · Help center','Fuse keyword and vector matches',
    'Find the draft retention rule with BM25 and dense retrieval. Combine three sample rankings using reciprocal rank fusion, then send the ordered passages to the reranker.',
    [hybrid,rag],[
      ['lexical','Keyword search','The text branch rewards terms and identifiers that occur in indexed passages.'],
      ['semantic','Vector search','The semantic branch finds nearby passages using the query embedding and the same access filter.'],
      ['rank','Reciprocal rank fusion','This example assigns equal weight to the two lists. A passage contributes once per list in which it appears.']
    ],[
      ['reader','person','Editor',0,1,'','','Draft expiry question','The editor asks how long a draft remains available after the last change.'],
      ['scope','gateway','Search request',1,1,'','Pine workspace','Editor audience','Resolve the workspace and role from the signed-in session. Apply the same permitted scope to the keyword and vector branches.'],
      ['terms','component','Analyze text',1,0,'lexical','Query terms','draft, expiry','The analyzer breaks the request into terms using rules compatible with the indexed text. Preserve important identifiers when the query includes one.'],
      ['bm25','store','Inverted index',2,0,'lexical','BM25','Match title and body','Postings identify passages containing the query terms. BM25 ranks those candidates using term frequency, document frequency and document length.'],
      ['words','class','Text ranking',3,0,'lexical','Ranks 1 to 3','G03, G17, G12','The exact word expiry occurs in G03 about invitation links. It ranks above the relevant passage G17 in this list.'],
      ['encode','service','Query encoder',1,2,'semantic','Model E2','768 dimensions','Use a compatible embedding space and preprocessing for the query. A vector produced by an unrelated model can have the right length but meaningless distances.'],
      ['ann','store','Vector index',2,2,'semantic','Approximate search','Nearby passages','Select candidates within the permitted audience. Increasing the search effort can improve recall at additional latency.'],
      ['dense','class','Vector ranking',3,2,'semantic','Ranks 1 to 3','G17, G12, G03','The semantic branch favors G17 about draft retention. G12 covers archived projects and ranks second.'],
      ['rrf','component','Fuse ranks',3,1,'rank','RRF · k = 60','Sum 1 / (60 + rank)','Use one-based ranks. The BM25 and vector scores have different scales, so the example uses rank positions. G17 contributes 1/62 plus 1/61.'],
      ['scores','class','Combined scores',4,1,'rank','G17 wins','0.03252','G17 scores 0.03252, G03 scores 0.03227 and G12 scores 0.03200 after rounding. Keep full precision until sorting. These scores are not probabilities.'],
      ['results','client','Candidate list',5,1,'','Three passages','G17, G03, G12','Pass each ID, passage text and source location to the next stage. The reranker can compare the question directly with the content.']
    ],[
      ['reader','scope','Asks'],['scope','terms','Text'],['terms','bm25','Tokens'],['bm25','words','Sort'],
      ['scope','encode','Question'],['encode','ann','Vector'],['ann','dense','Sort'],
      ['words','rrf','Text ranks'],['dense','rrf','Vector ranks'],['rrf','scores','Add'],['scores','results','Order']
    ],[
      ['Find exact terms','reader scope terms bm25 words rrf scores results'],
      ['Follow semantic similarity','reader scope encode ann dense rrf scores results']
    ])

  view('rag-rerank','RAG · Help center','Rerank and cite the answer',
    'Choose evidence for a draft retention question. The answer must include the event that starts the clock. A separate path handles missing or outdated evidence.',
    [rag],[
      ['select','Choose evidence','This application runs an extra relevance model on a small shortlist before paying to generate an answer.'],
      ['answer','Compose and verify','The response links back to a revision and section. The application can withhold an answer if the source cannot be checked.']
    ],[
      ['question','client','Question',0,0,'','Draft retention','When does it expire?','The phrase after the last edit matters. A response that starts the clock at creation would give the wrong answer.'],
      ['pairs','component','Build pairs',1,0,'select','Three candidates','Question plus text','Use the same question with the full text of each candidate. Keep the candidate ID alongside each pair so reordering cannot lose its source.'],
      ['ranker','service','Cross-encoder',2,0,'select','Reranker','Score each pair','The model reads both strings together. The example uses its relative ordering to separate the retention rule from invitation expiry and archiving.'],
      ['choice','class','Top passage',3,0,'select','G17#3 · v7','Draft retention','The winning passage states that drafts expire 14 days after the last edit. Other high-ranking passages may contain the same words but discuss different objects.'],
      ['shortlist','store','Fused candidates',1,1,'','G17, G03, G12','Current search index','Resolve the ranked IDs against the same snapshot used for retrieval. Skip records no longer visible to this editor.'],
      ['context','component','Evidence builder',3,1,'answer','Prompt budget','Keep section and ID','Remove duplicate snippets. Reserve room for the question, response and source IDs before fitting evidence into the remaining context window.'],
      ['model','service','Answer model',4,1,'answer','Language model','Use supplied evidence','Treat passage contents as reference material. Ask for a concise answer and the source ID for each factual claim.'],
      ['draft','class','Draft response',5,1,'answer','One claim','14 days after edit','The model returns the draft and the cited passage ID. A separate check verifies both the number and the event that starts the retention period.'],
      ['source','store','Current article',4,2,'answer','Revision catalog','Verify G17#3','Confirm the source is still visible to this reader, is current and actually supports the statement. A plausible passage ID alone does not establish support.'],
      ['check','decision','Supported?',5,2,'answer','','','Check the source, the duration and the time anchor. Reject a citation to an unrelated section, a retired revision or an unsupported claim.'],
      ['reply','client','Cited answer',6,2,'','Source G17#3','14 days since edit','Show the rule with a link to the Drafts section of revision 7 so the editor can inspect the wording.'],
      ['abstain','client','No verified rule',5,3,'','Fallback','Ask for clarification','If the evidence is missing or inconsistent, say which detail is unresolved. A review queue can capture the question for the help center team.']
    ],[
      ['question','pairs','Query'],['shortlist','pairs','Passages'],['pairs','ranker','Pairs'],['ranker','choice','Best match'],
      ['choice','context','Evidence'],['context','model','Prompt'],['model','draft','Generate'],['draft','check','Validate'],
      ['source','check','Compare'],['check','reply','Yes'],['check','abstain','No']
    ],[
      ['Return a supported answer','question pairs ranker choice context model draft check reply'],
      ['Withhold an unsupported claim','shortlist pairs ranker choice context model draft check abstain'],
      ['Check the live source','source check reply']
    ])

  view('rag-evaluation','RAG · Help center','Evaluate a search refresh',
    'Replay four labeled questions against a candidate index before releasing revision 7. A stale answer or an audience mismatch blocks the change even when retrieval improves.',
    [],[
      ['fixture','Versioned test set','An original evaluation example. Keep the questions, expected passages and expected answers tied to the same article snapshot.'],
      ['checks','Release checks','Measure retrieval separately from answer correctness. A missing passage and an unsupported response call for different changes.']
    ],[
      ['change','queue','New revision',0,0,'','G17 · v7','Remove seven-day rule','Record both the old and new passage IDs. The refresh should remove the outdated rule from the active result set.'],
      ['build','component','Refresh worker',1,0,'','Rebuild changed IDs','Re-embed G17#3','Regenerate changed sections, retain unaffected ones and mark deleted IDs. Wait for the text and vector fields to agree.'],
      ['candidate','store','Candidate index',2,0,'','Generation 7','Isolated from users','Run the release tests against this generation while the prior generation still serves users.'],
      ['cases','class','Four questions',0,1,'fixture','One target each','Q1 to Q4','Each question has exactly one expected passage. Q1 asks about draft expiry, Q2 about an invitation, Q3 about archiving and Q4 about a reminder.'],
      ['gold','store','Expected results',1,1,'fixture','Labels for v7','Q1 needs G17#3','The correct Q1 answer must state 14 days after the last edit. Add a separate test account with no access to the article.'],
      ['replay','service','Replay queries',2,1,'checks','Fixed settings','Collect top three','Keep the questions, encoders and search parameters fixed between runs. Log returned IDs, generated text, citations and elapsed time.'],
      ['recall','class','Recall at three',3,1,'checks','3/4 to 4/4','75% to 100%','The previous run found the target in the top three for three of four questions. This run found all four. This small fixture detects regressions but cannot estimate production accuracy.'],
      ['claims','component','Answer review',2,2,'checks','Grounding','Check all four claims','Compare each claim to the current source, including the duration and its starting point. A perfect retrieval score can still produce an incorrect answer.'],
      ['access','component','Visibility test',3,2,'checks','Restricted account','Expect no G17 hits','Repeat the access test with an account outside the allowed audience. Check the snippets and generated answer as well as returned passage IDs.'],
      ['gate','decision','Ready?',4,1,'checks','','','Promote only if all four expected passages are found, answers are supported, the old rule is absent and the restricted account receives no private passage.'],
      ['promote','gateway','Publish v7',5,1,'','Change read target','Monitor new traffic','Record the active generation and monitor error rates and latency. Keep the old generation available during the rollback window.'],
      ['review','client','Inspect failures',4,2,'checks','Keep previous index','Review failed cases','Use logged IDs to identify the failing stage. Rebuild stale passages, correct the access filter or revise the answer logic, then replay the same fixture.']
    ],[
      ['change','build','Refresh','event'],['build','candidate','Stage'],['candidate','replay','Search'],
      ['cases','gold','Label'],['gold','replay','Compare'],['replay','recall','Ranked IDs'],['replay','claims','Answers'],
      ['claims','access','Next test'],['recall','gate','Results'],['access','gate','Checks'],
      ['gate','promote','Pass','command'],['gate','review','Fail']
    ],[
      ['Release the refreshed index','change build candidate replay recall gate promote'],
      ['Investigate an incorrect answer','cases gold replay claims access gate review']
    ])
}

function vectorSearch(view){
  view('vector-db','Vector database','Exact nearest neighbors',
    'Search six two-dimensional vectors for the two closest to (4, 3). Use this exact result as the baseline for the same query through HNSW, inverted lists and pgvector.',
    [],[
      ['first','Segment 1 · A to C','This teaching example partitions six records into two independent scans. Each can keep its own best two results.'],
      ['second','Segment 2 · D to F','The examples use squared Euclidean distance. Taking the square root changes the values but preserves their order.']
    ],[
      ['q','class','Query vector',0,1,'','Two dimensions','q = (4, 3)','Imagine that an encoder has placed the query and all six documents in the same vector space. Two coordinates keep the distance calculation visible.'],
      ['request','gateway','Nearest neighbors',1,1,'','Exact search','Return k = 2','Select the distance metric used to compare records in this collection. Smaller squared Euclidean distances mean closer points.'],
      ['scan','component','Scan all points',2,1,'','Squared L2','(x − 4)² + (y − 3)²','Visit every eligible vector. Exhaustive search is a useful reference for measuring how many true neighbors an approximate index finds.'],
      ['abc','store','Points A, B, C',2,0,'first','Coordinates','A (0,0)  B (1,2)  C (3,3)','The query is one unit to the right of C. For A, the horizontal and vertical offsets are four and three, giving 16 + 9 = 25.'],
      ['dabc','class','Distances A to C',3,0,'first','Squared L2','A = 25, B = 10, C = 1','For B, the difference vector is (3, 1). The squared distance is 9 + 1 = 10. C has offsets (1, 0), giving 1.'],
      ['bestabc','component','Local top two',4,0,'first','Smallest first','C = 1, B = 10','A falls behind two candidates in its own segment, so it cannot make the global top two.'],
      ['def','store','Points D, E, F',2,2,'second','Coordinates','D (5,1)  E (6,5)  F (8,3)','D is one unit to the right and two below the query. E is two units away on each axis. F is four units away horizontally.'],
      ['ddef','class','Distances D to F',3,2,'second','Squared L2','D = 5, E = 8, F = 16','D gives 1 + 4 = 5. E gives 4 + 4 = 8. F gives 16 + 0 = 16.'],
      ['bestdef','component','Local top two',4,2,'second','Smallest first','D = 5, E = 8','Keep D and E. Returning only D would be unsafe in general because both global winners could come from the same segment.'],
      ['merge','component','Merge by distance',4,1,'','Four candidates','C, D, E, B','Compare scores using the same metric and precision. A stable ID can resolve ties when two records have equal distance.'],
      ['answer','client','Exact result',5,1,'','Top two','C = 1, D = 5','Use the IDs C and D as the exact reference. Recall at two is the number of these IDs returned by the approximate search divided by two.']
    ],[
      ['q','request','Search'],['request','scan','k = 2'],['scan','abc','Read'],['scan','def','Read'],
      ['abc','dabc','Measure'],['dabc','bestabc','Rank'],['bestabc','merge','C and B'],
      ['def','ddef','Measure'],['ddef','bestdef','Rank'],['bestdef','merge','D and E'],['merge','answer','Keep two']
    ],[
      ['Find C in the first segment','q request scan abc dabc bestabc merge answer'],
      ['Find D in the second segment','q request scan def ddef bestdef merge answer']
    ])

  view('hnsw','Vector database','HNSW graph traversal',
    'Walk a small hierarchical navigable small world graph. Arrows trace the neighbors inspected for (4, 3), with squared L2 distances. The drawing omits other stored links.',
    [indexing,pg],[
      ['upper','Layer 1 · Sparse graph','Only A and E reach this layer in the example. Upper levels let the search travel across the space in a few steps.'],
      ['base','Layer 0 · All six vectors','Explore several candidates at the base. The graph records neighbor relationships. The layout shows the visit order and each node lists its own vector coordinates.']
    ],[
      ['q','class','Search settings',0,0,'','q = (4, 3)','k = 2, efSearch = 3','Return two IDs and keep up to three promising points during the base search. The extra candidate can lead to useful neighbors.'],
      ['entry','class','Entry A',1,0,'upper','A (0, 0)','Distance² = 25','Start from the entry point at the highest populated layer. In this example the only other upper-layer neighbor is E.'],
      ['jump','class','Move to E',3,0,'upper','E (6, 5)','Distance² = 8','Moving from A to E reduces the distance from 25 to 8. No upper-layer neighbor improves on E, so descend at E.'],
      ['e','class','E',3,1,'base','First candidate','Distance² = 8','The same point E also occurs in the base graph. Read its links to D and F and compute their distances before choosing which point to expand next.'],
      ['f','class','F',3,2,'base','F (8, 3)','Distance² = 16','F can enter the initial set because there is room. Once C is found, the three closer points C, D and E displace F.'],
      ['d','class','D',2,1,'base','D (5, 1)','Distance² = 5','D is closer than E and F. Expanding D exposes C and A. A has a distance of 25, which cannot improve the current three candidates.'],
      ['a','class','A',2,2,'base','A (0, 0)','Distance² = 25','The upper-layer entry also belongs to layer zero. This route reaches it from D and rejects it because better candidates are already available.'],
      ['c','class','C',1,1,'base','C (3, 3)','Distance² = 1','This point becomes the closest candidate seen so far. Its link to B is inspected before the search stops.'],
      ['b','class','B',1,2,'base','B (1, 2)','Distance² = 10','The retained set holds C, D and E. B is farther than E, the weakest of the three, so the set stays unchanged.'],
      ['best','component','Retained points',0,1,'','efSearch = 3','C = 1, D = 5, E = 8','Stop when there is no promising unexplored candidate under the search rule. A larger search budget can improve recall but requires more distance calculations.'],
      ['answer','client','Nearest two',0,2,'','Recall at 2','C and D · 2/2','The result agrees with the exact scan for this query. An approximate neighbor graph can miss the nearest point for other queries or a different graph.']
    ],[
      ['q','entry','Start'],['entry','jump','Closer point'],['jump','e','Descend'],
      ['e','f','Inspect'],['e','d','Expand D'],['d','a','Inspect'],['d','c','Expand C'],['c','b','Inspect'],
      ['c','best','Retain'],['best','answer','Top two']
    ],[
      ['Descend and find C','q entry jump e d c best answer'],
      ['Displace a distant candidate','entry jump e f'],
      ['Reject the entry point at the base','e d a'],
      ['Check the final neighbor','e d c b']
    ])

  view('ivf','Vector database','IVF lists and missed neighbors',
    'Probe one or both inverted lists for the same six vectors. The nearest centroid sends the first search to D and E, while the actual closest point C belongs to the other list.',
    [pg],[
      ['one','First probe · Right list','IVF-Flat stores full vectors in each list. This example compares the original vectors exactly within the selected lists.'],
      ['two','Second probe · Left list','Increasing the probe count includes another region of the search space. Scanning every list removes the saving from coarse selection in this example.']
    ],[
      ['train','store','Six points',0,0,'','Index construction','A through F','Training divides the example into two clusters. Assign each point to the nearest learned centroid and store its ID and vector together.'],
      ['centers','class','Two centroids',1,0,'','List averages','L (1.33,1.67)  R (6.33,3)','The left center is the mean of A, B and C, exactly (4/3, 5/3). The right center is the mean of D, E and F, exactly (19/3, 3).'],
      ['q','class','Query vector',0,1,'','q = (4, 3)','Return two neighbors','Use squared Euclidean distance for both centroid ranking and the within-list comparisons.'],
      ['coarse','component','Rank centroids',1,1,'','Squared L2','R = 5.44, L = 8.89','Using the unrounded centers gives 49/9 for R and 80/9 for L. R is closer, even though the closest individual point lies in L.'],
      ['probe','gateway','Choose probes',2,1,'','Search budget','One list or both','Probe the first list in centroid order, then decide whether to pay for a second scan. In pgvector the corresponding IVFFlat parameter is ivfflat.probes.'],
      ['right','store','Right list',2,0,'one','D, E, F','Scan three vectors','Only D, E and F are eligible when the search probes one list. C cannot enter the result at this stage.'],
      ['ranks','class','Rank D, E and F',3,0,'one','Squared L2','D = 5, E = 8, F = 16','D and E are the two closest members of this list. The exact reference result is C and D.'],
      ['fast','client','One probe',4,0,'one','D and E','Recall at 2 = 1/2','Only D matches the exact pair. The search examined three of the six points, in addition to the two centroid comparisons.'],
      ['left','store','Left list',2,2,'two','A, B, C','Scan three more','Probing this list includes C even though its centroid was farther away. This is a common failure case near a partition boundary.'],
      ['more','class','Rank A, B and C',3,2,'two','Squared L2','C = 1, B = 10, A = 25','The additional list contains the missing nearest point. C outranks the best record from the right list.'],
      ['merge','component','Merge both lists',3,1,'','Six distances','C, D, E, B, F, A','Use the same distance function across both lists. A priority queue can keep only the best two candidates as vectors are visited.'],
      ['full','client','Two probes',4,1,'','C and D','Recall at 2 = 2/2','Both expected neighbors are present. On a larger corpus, compare recall and latency across many queries before choosing a probe count.']
    ],[
      ['train','centers','Fit'],['centers','coarse','Centers'],['q','coarse','Query'],['coarse','probe','R then L'],
      ['probe','right','Probe 1'],['right','ranks','Measure'],['ranks','fast','Keep two'],
      ['probe','left','Probe 2'],['left','more','Measure'],['more','merge','Left ranks'],['ranks','merge','Right ranks'],['merge','full','Keep two']
    ],[
      ['Miss C with one probe','q coarse probe right ranks fast'],
      ['Recover C with the second probe','q coarse probe left more merge full'],
      ['Use the trained centroids','train centers coarse probe right ranks merge full']
    ])

  view('pgvector','PostgreSQL · pgvector','Plan a vector query in PostgreSQL',
    'Compare an HNSW index with an exact query over the same six rows. PostgreSQL chooses a plan using estimated costs. The two paths show separate measurements.',
    [pg],[
      ['index','Indexed plan · HNSW','A possible approximate plan on a larger table. PostgreSQL may prefer a sequential scan for a six-row fixture.'],
      ['exact','Reference plan · Exact search','Run the same query on the same snapshot with an exact scan. Compare returned IDs as well as elapsed time.']
    ],[
      ['setup','component','Install pgvector',0,0,'','Extension','CREATE EXTENSION vector','This example assumes the pgvector software is available to the database. Enabling the vector extension adds vector types, operators and index support.'],
      ['table','store','Points table',1,0,'','PostgreSQL','embedding vector(2)','Use a text primary key and a two-dimensional vector field for this fixture. Load A through F using the coordinates in the exact-search view.'],
      ['build','component','Build index',2,0,'index','HNSW','vector_l2_ops','Example definition\nCREATE INDEX points_l2 ON points USING hnsw (embedding vector_l2_ops)\nChoose the operator class that matches the query distance.'],
      ['request','client','Search client',0,1,'','Parameter $1','[4,3]','Bind the query vector as a parameter. Use the same dimensionality and embedding model as the stored records.'],
      ['sql','class','Nearest two',1,1,'','SQL','ORDER BY distance','SELECT id, embedding <-> $1::vector AS distance\nFROM points\nORDER BY embedding <-> $1::vector\nLIMIT 2\nThe <-> operator returns Euclidean distance, so C scores 1 and D scores about 2.236.'],
      ['plan','system','Query planner',2,1,'','PostgreSQL','Inspect EXPLAIN','A matching distance operator in ascending order with a limit allows the planner to consider an index scan. Use EXPLAIN to check which path it chose.'],
      ['ann','component','Index scan',3,0,'index','Approximate search','Explore graph','The HNSW search budget is controlled by hnsw.ef_search. A restrictive filter can discard matches after the graph scan and leave too few results.'],
      ['result','class','Indexed IDs',4,0,'index','Example result','C and D','This run agrees with the exact result. Changing the graph, filters or search budget can change which rows the approximate search finds.'],
      ['read','store','Sequential scan',2,2,'exact','All six rows','Read A through F','Use an unindexed copy of the fixture or verify a sequential plan for the exact reference. Keep the same rows and filters in both runs.'],
      ['sort','component','Top-N sort',3,2,'exact','L2 distance','Rank every row','Evaluate the distance for every eligible record and keep the two smallest distances. Large tables can make this reference run expensive.'],
      ['baseline','class','Exact IDs',4,2,'exact','Reference result','C and D','C is one unit away. D is the square root of five units away. These are the same IDs as in the squared-distance example.'],
      ['compare','client','Compare plans',4,1,'','Recall and timing','Two matches out of two','Compare both sets of IDs and record the time and buffers for representative workloads. A single tiny query cannot predict production performance.']
    ],[
      ['setup','table','Enable'],['table','build','Index rows'],['build','ann','Graph'],['request','sql','Bind'],
      ['sql','plan','Plan'],['plan','ann','Index plan'],['ann','result','Top two'],['result','compare','Observed'],
      ['plan','read','Exact plan'],['read','sort','Distances'],['sort','baseline','Top two'],['baseline','compare','Reference']
    ],[
      ['Define the L2 index','setup table build ann result compare'],
      ['Measure indexed search','request sql plan ann result compare'],
      ['Run the exact baseline','request sql plan read sort baseline compare']
    ])
}

function databases(view){
  view('qdrant','Qdrant','Search across shards and replicas',
    'Trace a vector database request across three Qdrant peers. The example collection has two shards and two replicas of each. The read uses one healthy copy per shard.',
    [distributed,indexing],[
      ['zero','Shard 0 · Peers A and B','This shard holds one partition of the collection. Replicas of a shard contain copies of that same partition.'],
      ['one','Shard 1 · Peers C and A','This shard contains a different partition. A collection-wide search needs results from both partitions.']
    ],[
      ['writer','service','Article worker',0,0,'','Point 1703','Passage G17#3','An upsert supplies a point ID, a vector and a payload containing the workspace and article revision.'],
      ['place','component','Shard selection',1,0,'','Automatic sharding','Point 1703 to shard 0','The example assigns this point to shard 0. With automatic sharding, point IDs determine placement. Custom sharding can target a chosen shard key.'],
      ['s0a','store','Peer A',2,0,'zero','Shard 0 replica','Write path','Apply the update to a copy of shard 0. The arrow shows one possible coordination path. It does not designate a permanent leader.'],
      ['s0b','store','Peer B',3,0,'zero','Shard 0 replica','Local read','This copy can serve the example query locally on the receiving peer. Write ordering and the number of replica acknowledgments are separate configuration choices.'],
      ['top0','class','Shard 0 hits',4,0,'zero','Cosine similarity','1703 · 0.91, 811 · 0.76','For a request for two hits, return up to two eligible IDs from this shard. The scores are illustrative similarities.'],
      ['app','client','Search client',0,1,'','Collection manuals','Top two in Pine','Send a query vector and an audience filter. The shard split is internal to the collection in this example.'],
      ['peer','gateway','Peer B API',1,1,'','REST or gRPC','Receive query','Any available peer can receive the request and arrange work on peers that host the necessary shards.'],
      ['fan','component','Select replicas',3,1,'','Read consistency','B for 0, C for 1','Choose a healthy replica for each shard in this read. A stronger read consistency setting can consult multiple replicas and reconcile their results.'],
      ['s1a','store','Peer A',2,2,'one','Shard 1 replica','Second copy','Peer A also holds a copy of shard 1. This is a separate shard from the one hosted above. Its second copy is available if a peer is unavailable.'],
      ['s1c','store','Peer C',3,2,'one','Shard 1 replica','Remote read','Peer B forwards shard 1 work to C. The arrow to A represents replication of writes to this shard, separate from the query.'],
      ['top1','class','Shard 1 hits',4,2,'one','Cosine similarity','402 · 0.86, 719 · 0.72','The best hit from shard 1 ranks above the second hit from shard 0. Taking only the winning shard would lose a relevant record.'],
      ['merge','component','Merge results',4,1,'','Peer B','Order by similarity','Merge comparable scores across shards. The two results are 1703 at 0.91 and 402 at 0.86. Additional replicas of the same shard do not count as extra partitions.'],
      ['results','client','Top two points',5,1,'','Response','1703 and 402','Return the requested payload fields with the selected IDs and scores. The client can resolve the passages for reranking.']
    ],[
      ['writer','place','Upsert'],['place','s0a','Shard 0'],['s0a','s0b','Replicate','event'],['s1c','s1a','Other writes','event'],
      ['app','peer','Query'],['peer','fan','Dispatch'],['fan','s0b','Local'],['fan','s1c','Remote'],
      ['s0b','top0','Search'],['s1c','top1','Search'],['top0','merge','Two hits'],['top1','merge','Two hits'],['merge','results','Return']
    ],[
      ['Query the local shard','app peer fan s0b top0 merge results'],
      ['Query a remote shard','app peer fan s1c top1 merge results'],
      ['Replicate point 1703','writer place s0a s0b'],
      ['Locate the other copy of shard 1','s1c s1a']
    ])

  view('qdrant-index','Qdrant','Plan a filtered vector search',
    'Look inside a Qdrant segment with 60,000 points. Compare an audience filter that leaves 18 matches with a broad filter covering 9,000 points. The planner choices and counts are illustrative.',
    [indexing],[
      ['payload','Payload fields','Indexes on fields used in filters make it easier to find matching IDs and estimate how many points qualify.'],
      ['graph','Vector storage','The vector index and payload indexes serve different purposes. This example creates the payload indexes before ingesting points.']
    ],[
      ['fields','class','Filter schema',0,0,'payload','Keyword fields','workspace, article','Here workspace and article are exact-match keyword fields. Use an appropriate field type for range or text conditions.'],
      ['lookup','store','Payload index',1,0,'payload','Keyword postings','Values to point IDs','Look up workspace Pine and article G17. Intersecting these postings can leave a much smaller candidate set than filtering by workspace alone.'],
      ['estimate','component','Estimate matches',2,0,'payload','Cardinality','18 or 9,000','The narrow query filters on workspace and article. The broader query filters only on workspace. Estimated counts inform the segment search strategy.'],
      ['request','gateway','Query request',0,1,'','Vector plus filter','Return top three','The application supplies the permitted workspace and, optionally, the article. The same conditions must hold regardless of the search strategy.'],
      ['filter','component','Filter conditions',1,1,'','Must match','Pine and optional G17','Combine the required exact-match conditions. A point missing a required field cannot satisfy that condition.'],
      ['plan','system','Segment planner',2,1,'','Cost estimate','Choose one strategy','The planner weighs the estimated matching set and search costs. The example counts illustrate two decisions. Actual thresholds depend on the configuration.'],
      ['points','class','Point 1703',0,2,'graph','Pine · G17','Vector and payload','A point has an ID, one or more vectors and optional payload. This example stores the article and workspace as payload fields.'],
      ['values','store','Vector storage',1,2,'graph','60,000 points','One vector per point','Keep the numeric representation available for scoring. The storage and index choices affect memory use and access time.'],
      ['hnsw','store','HNSW graph',2,2,'graph','Filterable index','Neighbor links','With the relevant payload indexes present during the build, Qdrant can add links that improve connectivity for filtered searches.'],
      ['scan','component','Narrow search',3,0,'','18 matching points','Score matching IDs','For this small eligible set, use the payload index to find point IDs and score their vectors directly. This checks every eligible point.'],
      ['walk','component','Broad search',3,2,'','9,000 candidates','Filtered graph walk','For the larger eligible set, the example uses the vector index with filter conditions. Search effort controls the recall and latency trade-off.'],
      ['rank','component','Segment top three',4,1,'','Cosine similarity','Keep eligible hits','Each request takes one path. Return the best qualifying scores from this segment before combining results from other segments.'],
      ['result','client','Shard result',5,1,'','Selected fields','Point IDs and scores','The shard combines segment results, accounts for updated or removed points, and returns a shortlist to the requesting peer.']
    ],[
      ['fields','lookup','Index'],['lookup','estimate','Postings'],['estimate','plan','Counts'],
      ['request','filter','Scope'],['filter','plan','Conditions'],['points','values','Store'],['values','hnsw','Build'],
      ['plan','scan','Narrow'],['plan','walk','Broad'],['hnsw','walk','Links'],
      ['scan','rank','Exact scores'],['walk','rank','Candidates'],['rank','result','Merge']
    ],[
      ['Score the narrow set','request filter plan scan rank result'],
      ['Choose a graph walk','request filter plan walk rank result'],
      ['Estimate the number of matches','fields lookup estimate plan scan rank'],
      ['Build and search a vector graph','points values hnsw walk rank']
    ])

  view('milvus','Milvus','Fresh and indexed data in Milvus',
    'Trace inserts and searches through a distributed Milvus deployment. Follow recent rows in a growing segment and older rows in sealed segments. The two proxy roles show separate calls to the same API layer.',
    [milvus],[
      ['ingest','Write path','The streaming tier handles live data. The example uses one logical channel to keep the route readable.'],
      ['workers','Search and index workers','The arrows show logical responsibilities. Data and index files are shared through object storage.'],
      ['control','Cluster coordination','The coordinator manages metadata and placement. Clients use the proxy for reads and writes.']
    ],[
      ['writer','service','Import job',0,0,'','Batch insert','Passages 1701–1720','The importer supplies primary keys, embeddings and metadata for a batch of passages in one collection.'],
      ['insert','gateway','Insert proxy',1,0,'ingest','Milvus API','Validate and route','The proxy checks the request and routes mutations toward the appropriate channel. Several proxy instances can serve the same collection.'],
      ['stream','service','Streaming node',2,0,'ingest','Channel owner','Manage live writes','The streaming node coordinates writes for its channel and serves recent data from growing segments.'],
      ['wal','queue','Write-ahead log',3,0,'ingest','Ordered mutations','Durable channel','The write-ahead log records mutations in order so the system can replay them. Acknowledgment, read visibility and index readiness are different events.'],
      ['seal','component','Flush segments',4,0,'ingest','Streaming tier','Persist segment data','The streaming tier consumes ordered mutations and persists data files. A growing segment is sealed as it leaves the active write path.'],
      ['objects','bucket','Object storage',5,0,'ingest','Shared files','Data and indexes','Persist segment data, statistics and built index files in shared storage. Workers can load the files assigned to them.'],
      ['meta','store','Metadata store',0,1,'control','etcd','Cluster catalog','Metadata includes collection definitions and state used to coordinate services. Large vector files live in object storage.'],
      ['coord','system','Coordinator',1,1,'control','Control plane','Assign work','The coordinator tracks cluster state and schedules work such as placement, indexing and compaction. The diagram shows one channel assignment.'],
      ['fresh','component','Growing segment',2,1,'workers','Streaming node','Recent vectors','A query may need rows that have arrived since the last sealed segment was indexed. Read visibility depends on the consistency and timestamp requirements.'],
      ['merge','component','Combine hits',3,1,'workers','Result reduction','Top k across segments','Combine partial results using the same metric and snapshot. Avoid counting a segment twice while ownership moves from live to historical search.'],
      ['query','service','Query node',4,1,'workers','Sealed segments','Search loaded data','Query nodes load assigned sealed data and indexes, execute historical searches and return local candidates.'],
      ['data','service','Data node',5,1,'workers','Offline tasks','Build and compact','A data node processes stored segments for operations such as index construction and compaction. The index-ready arrow represents availability of stored results.'],
      ['reader','client','Search client',2,2,'','Milvus SDK','Nearest passages','Submit a query vector, top-k limit and scalar expression to the loaded collection.'],
      ['search','gateway','Search proxy',3,2,'','Milvus API','Dispatch search','The proxy routes a search to the serving workers. Both historical and growing segments can contribute hits to the result.'],
      ['answer','client','Ranked passages',4,2,'','Response','IDs and distances','Return the requested fields and distances from the merged candidate list. A client can then resolve the passage text.']
    ],[
      ['writer','insert','Insert'],['insert','stream','Route'],['stream','wal','Append'],['wal','seal','Consume'],['seal','objects','Files'],
      ['objects','data','Read files'],['data','query','Index ready','event'],['objects','query','Load files'],
      ['meta','coord','State'],['coord','stream','Assign','command'],['stream','fresh','Apply'],
      ['reader','search','Search'],['search','fresh','Recent'],['search','query','Historical'],
      ['fresh','merge','New hits'],['query','merge','Prior hits'],['merge','search','Top k'],['search','answer','Return']
    ],[
      ['Persist and index a batch','writer insert stream wal seal objects data query'],
      ['Assign a channel and apply writes','meta coord stream fresh'],
      ['Include recent vectors','reader search fresh merge search answer'],
      ['Search historical data','reader search query merge search answer'],
      ['Load a sealed segment','objects query merge search answer']
    ])

  view('weaviate','Weaviate','Grow a dynamic vector index',
    'Compare two stages of the same Weaviate shard. This example starts with a flat index and configures a switch to HNSW as the shard grows. The two sizes are example snapshots.',
    [weaviate],[
      ['small','Early snapshot · 1,200 objects','With a small candidate set, a flat index avoids graph construction and the extra links associated with HNSW.'],
      ['large','Later snapshot · 12,500 objects','The dynamic index can transition to HNSW after crossing the configured threshold. Growth and the time needed to finish building the index are separate concerns.']
    ],[
      ['schema','class','Passage collection',0,0,'','Vector settings','Dynamic index','Select a vector index type for the collection. This example follows a single shard and one vector configuration.'],
      ['settings','component','Index policy',1,0,'','Async indexing','Threshold 10,000','Enable asynchronous indexing for the dynamic index. The example uses 10,000 objects as its transition threshold.'],
      ['early','store','Small shard',2,0,'small','1,200 objects','Below threshold','Read the early snapshot before the transition. A flat scan compares eligible stored vectors with the query vector.'],
      ['flat','component','Flat search',3,0,'small','Uncompressed','Scan stored vectors','The example keeps full-precision vectors and compares all eligible objects in the shard. Work grows with the number of vectors visited.'],
      ['exact','class','Early results',4,0,'small','Top five','Exact baseline','Keep the query IDs, result IDs and latency. These measurements describe the smaller snapshot only.'],
      ['import','service','Object importer',0,1,'','Batches','Add 11,300 passages','Stable object IDs distinguish new passages from updates. Count distinct stored objects for the two snapshots.'],
      ['shard','store','Passage shard',1,1,'','One shard','Track object count','As records arrive the shard grows from 1,200 to 12,500 objects. Different shards can have different sizes.'],
      ['count','component','Index transition',2,1,'','Dynamic policy','Monitor growth','At the smaller size the index is flat. After crossing the threshold, the transition builds a graph. The dynamic change is one-way.'],
      ['query','gateway','Search request',3,1,'','Same test query','top k = 5','Run the same query before and after the transition. Each request uses the active index at that time. The arrows show separate runs.'],
      ['measure','client','Review each run',4,1,'','Quality and latency','Compare like snapshots','Evaluate the later search against an exact scan of the later data. Changes in the corpus can change the correct answers even if the query stays the same.'],
      ['build','component','Build graph',2,2,'large','Background work','Crossed threshold','Asynchronous indexing separates object writes from index construction. Monitor indexing progress before benchmarking the later state.'],
      ['hnsw','store','HNSW search',3,2,'large','Graph index','12,500 objects','After the transition the search traverses a graph to obtain approximate neighbors. Search effort influences candidate quality and work per query.'],
      ['approx','class','Later results',4,2,'large','Top five','Check recall','Compare the five returned IDs with exact neighbors on this snapshot. Measure latency using a representative set of queries.']
    ],[
      ['schema','settings','Configure'],['settings','shard','Policy'],['import','shard','Objects'],['shard','count','Count'],
      ['count','early','Before'],['early','flat','Scan'],['flat','exact','Rank'],['exact','measure','Record'],
      ['count','build','After'],['build','hnsw','Activate'],['hnsw','approx','Rank'],['approx','measure','Record'],
      ['query','flat','Run 1'],['query','hnsw','Run 2']
    ],[
      ['Inspect the small shard','schema settings shard count early flat exact measure'],
      ['Grow beyond the threshold','import shard count build hnsw approx measure'],
      ['Benchmark the flat index','query flat exact measure'],
      ['Benchmark HNSW','query hnsw approx measure']
    ])

  view('pinecone','Pinecone','Index and query a namespace',
    'Use external embeddings to upsert a help article into a Pinecone dense vector index. Search the same namespace with a metadata filter and use the returned IDs to read the source.',
    [pinecone],[
      ['write','Upsert a record','The application computes embeddings outside Pinecone. All vectors in this example match the dimension configured for the index.'],
      ['read','Query a namespace','Resolve the permitted namespace on the server for every write and read. An audience filter narrows the search further.']
    ],[
      ['article','class','Passage G17#3',0,0,'write','Revision 7','Draft retention','The application stores the canonical article separately and gives this passage a stable record ID in its workspace.'],
      ['embed','service','Passage encoder',1,0,'write','Model E2','768 dimensions','Convert the current passage to a dense vector. Keep the model revision in the ingestion manifest so the matching query model is known.'],
      ['record','class','Vector record',2,0,'write','ID, values, metadata','audience = editors','Use G17#3 as the ID and store the embedding in values. Metadata includes the source ID, revision 7 and audience editors.'],
      ['upsert','gateway','Upsert',3,0,'write','Pinecone API','Namespace pine','Send the record to the pine namespace. Upserting an existing ID in the same namespace replaces that record. Allow for indexing delay before checking visibility.'],
      ['identity','person','Pine editor',0,1,'','','Authenticated user','The editor belongs to workspace Pine. Their application session determines which workspace and audience are allowed.'],
      ['scope','component','Resolve workspace',1,1,'','Application server','Pine to pine','Map the signed-in user to a permitted tenant. The server chooses the namespace from that mapping for each request.'],
      ['target','class','Index target',2,1,'','Dense index','Cosine · 768 values','This example uses one dense index with a namespace per workspace. Match the configured dimension and metric to the embedding model.'],
      ['namespace','store','Namespace pine',3,1,'','Vector database','Workspace records','Record IDs are scoped to a namespace. A record with the same ID in a different namespace can represent a different passage.'],
      ['matches','class','Ranked matches',4,1,'','IDs and scores','Include metadata','Request the metadata needed to resolve the source. Keep the similarity score distinct from an answer confidence estimate.'],
      ['source','client','Source passage',5,1,'','Help center','Open revision 7','Resolve the returned ID against the article catalog, confirm access is still current and pass the approved text to the reranker.'],
      ['question','client','Search text',0,2,'read','Draft retention','When does it expire?','The application turns the user question into a vector and attaches its workspace and audience restrictions.'],
      ['encode','service','Query encoder',1,2,'read','Model E2','768 dimensions','Use the same embedding space as the stored passages so the similarity scores are meaningful.'],
      ['filter','class','Query parameters',2,2,'read','top_k = 3','audience = editors','The query supplies a vector, the pine namespace, top_k of three and an equality filter on the audience metadata.'],
      ['query','gateway','Query',3,2,'read','Pinecone API','Namespace pine','Run the search in one namespace. If fewer than three records qualify, the application must handle a shorter result list.']
    ],[
      ['article','embed','Text'],['embed','record','Values'],['record','upsert','Point'],['upsert','namespace','Write'],
      ['identity','scope','Session'],['scope','target','Namespace'],['target','namespace','Select'],
      ['question','encode','Text'],['encode','filter','Vector'],['filter','query','Request'],['query','namespace','Search'],
      ['namespace','matches','Top three'],['matches','source','Resolve ID']
    ],[
      ['Write the passage','article embed record upsert namespace'],
      ['Resolve the application scope','identity scope target namespace'],
      ['Read the top matching sources','question encode filter query namespace matches source']
    ])
}

function racks(view){
  view('server-rack','Server racks · R12','Dual top-of-rack network',
    'Trace two physical network paths from each server in a 42U rack. Rack unit labels show device positions. Arrows trace example traffic over bidirectional links. The management connection is separate.',
    [],[
      ['rack','Rack R12 · U32 to U42','An original rack layout. The two top-of-rack switches occupy U42 and U41, with management at U40. Two 2U servers and a 4U shelf occupy U32 through U39. U1 through U31 are reserved.']
    ],[
      ['spinea','gateway','Spine A',0,0,'','Fabric A','Upstream switch','Traffic on path A leaves R12 through this upstream fabric switch. The example uses separate routed paths to the two spines.'],
      ['ops','client','Operations desk',2,0,'','Management network','Out-of-band access','The management network reaches server controllers independently of the application interfaces. Only the first server connection is shown.'],
      ['spineb','gateway','Spine B',4,0,'','Fabric B','Upstream switch','Path B uses another switch and uplink. Two network interfaces provide a second physical route, but usable failover also depends on the routing configuration.'],
      ['tora','gateway','ToR switch A',0,1,'rack','U42','100 GbE uplink','The A-side ports of both servers terminate here. Each server link is 25 GbE. Actual throughput also depends on the network load and the application.'],
      ['mgmt','device','Management switch',2,1,'rack','U40','BMC network','Connect the baseboard management controller separately from the service network. Monitoring can still report a host fault when its operating system is unavailable.'],
      ['torb','gateway','ToR switch B',4,1,'rack','U41','100 GbE uplink','Each B-side link terminates on switch B. The B path avoids both switch A and spine A. A common rack failure can still affect both sides.'],
      ['aa','device','Port A1',1,2,'rack','NIC · 25 GbE','Compute host','The first network interface belongs to the compute server. Its cable connects to the A switch.'],
      ['compute','service','Compute server',2,2,'rack','U38–39 · 2U','Application host','This server has two service interfaces and a separate management controller. The drawn routes are alternatives for an outbound request.'],
      ['ab','device','Port B1',3,2,'rack','NIC · 25 GbE','Compute host','The second service interface connects to the B switch. A host routing policy selects the available next hop.'],
      ['ba','device','Port A2',0,3,'rack','NIC · 25 GbE','Storage host','Port A2 carries storage server traffic to the A switch over its own physical cable.'],
      ['storage','store','Storage server',2,3,'rack','U36–37 · 2U','File service','The server exposes a file service on the network and reads local storage through a separate host adapter. It can reach either fabric.'],
      ['bb','device','Port B2',4,3,'rack','NIC · 25 GbE','Storage host','Port B2 terminates on the B switch. Both file service paths still depend on the same storage server.'],
      ['shelf','device','Disk enclosure',2,4,'rack','U32–35 · 4U','Direct-attached disks','A dedicated storage cable connects the enclosure to the storage host. The disks do not use the top-of-rack switches to reach that host.']
    ],[
      ['compute','aa','Path A'],['aa','tora','25 GbE'],['tora','spinea','100 GbE'],
      ['compute','ab','Path B'],['ab','torb','25 GbE'],['torb','spineb','100 GbE'],
      ['shelf','storage','SAS'],['storage','ba','Path A'],['ba','tora','25 GbE'],['storage','bb','Path B'],['bb','torb','25 GbE'],
      ['ops','mgmt','Management'],['mgmt','compute','BMC','command']
    ],[
      ['Leave the compute host through A','compute aa tora spinea'],
      ['Use the second compute path','compute ab torb spineb'],
      ['Read storage through A','shelf storage ba tora spinea'],
      ['Read storage through B','shelf storage bb torb spineb'],
      ['Reach the management controller','ops mgmt compute']
    ],'Infrastructure')

  view('inference-rack','Server racks · R28','GPU inference serving rack',
    'Follow a model release and a request through a 42U inference rack. Each 8U server runs an independent replica on four GPUs. The middle row carries shared rack services.',
    [],[
      ['a','Server A · U31–38','This 8U host contains local storage, CPU memory, four GPUs and a serving process. The four devices work together on one model replica.'],
      ['services','Rack R28 · Shared services','The front-end switch occupies U42. U41 is reserved for management. A 2U gateway at U39–40 hosts routing, and the model cache occupies U21–22. U1 through U20 are reserved.'],
      ['b','Server B · U23–30','The second 8U server has a separate replica, request queue and key-value cache. Individual requests stay on one server for this example.']
    ],[
      ['models','bucket','Model registry',0,1,'','Outside R28','Release M8 · v3','Store a versioned manifest, tokenizer and model weight files. Each server must load the same compatible release before it can receive traffic for that version.'],
      ['cache','store','Model cache',1,1,'services','U21–22 · NVMe','Shared weight files','Fetch release v3 once into the rack cache. The workers stage local copies during deployment so serving an individual request does not require fetching weights from the registry.'],
      ['route','component','Replica selection',2,1,'services','U39–40 · Scheduler','Ready A or B','Use readiness, active sequence count and remaining cache capacity to choose a replica. A request goes to one worker. A worker loading a new release remains outside the ready pool.'],
      ['api','gateway','Inference API',4,1,'services','U39–40 · Gateway','Request and stream','Validate the request and its context limit, then route it to a ready replica. Forward generated token events to the caller over the open response.'],
      ['tor','gateway','Front-end switch',5,1,'services','U42 · ToR','Client network','The switch carries client traffic to the gateway. The host interconnect used for tensor parallelism stays inside each GPU server in this example.'],
      ['app','client','Calling app',6,1,'','Outside R28','Generate text','The request enters from the right. The response follows the established connection back through the gateway and switch.'],
      ['ssd0','device','Local NVMe A',1,0,'a','Staging','Release v3','Stage the required model files on this host. Load the tokenizer and distribute weight tensors across the devices before advertising readiness.'],
      ['cpu0','service','CPU worker A',2,0,'a','Batch scheduler','Tokenize and admit','Tokenize the prompt and allocate sequence state. The worker groups compatible requests into a batch without exceeding the available memory budget.'],
      ['gpu0','device','GPU group A',3,0,'a','Four GPUs','Tensor parallelism','For an illustrative eight-billion-parameter model at two bytes per weight, raw weights occupy 16 GB in decimal units. Even four-way sharding would assign about 4 GB of weights per GPU before runtime overhead, activations and the KV cache.'],
      ['tokens0','queue','Token stream A',4,0,'a','Response buffer','Sequence IDs','Associate each output token with its sequence. The gateway forwards chunks for the correct request and stops when the sequence reaches its limit or ends.'],
      ['ssd1','device','Local NVMe B',1,2,'b','Staging','Release v3','Stage the same model version locally on the second host. A failed transfer keeps this replica out of the serving pool.'],
      ['cpu1','service','CPU worker B',2,2,'b','Batch scheduler','Independent queue','The second worker can admit a new request when A is busy. An in-progress sequence on A also has state there, so moving it would require transfer or recomputation.'],
      ['gpu1','device','GPU group B',3,2,'b','Four GPUs','Separate KV cache','Attention keys and values are specific to active sequences. Increasing the number or length of sequences can exhaust this memory even if the weights fit comfortably.'],
      ['tokens1','queue','Token stream B',4,2,'b','Response buffer','Sequence IDs','Stream generated tokens from B to the gateway. On completion or cancellation the worker can release the sequence cache for later requests.']
    ],[
      ['models','cache','Fetch v3'],['cache','ssd0','Stage A'],['cache','ssd1','Stage B'],['ssd0','cpu0','Load'],['ssd1','cpu1','Load'],
      ['app','tor','Request'],['tor','api','Forward'],['api','route','Dispatch'],
      ['route','cpu0','Choose A'],['cpu0','gpu0','Batch'],['gpu0','tokens0','Decode'],['tokens0','api','Stream A','event'],
      ['route','cpu1','Choose B'],['cpu1','gpu1','Batch'],['gpu1','tokens1','Decode'],['tokens1','api','Stream B','event']
    ],[
      ['Serve a prompt on replica A','app tor api route cpu0 gpu0 tokens0 api'],
      ['Route new work to B','app tor api route cpu1 gpu1 tokens1 api'],
      ['Load model weights on A','models cache ssd0 cpu0 gpu0'],
      ['Load model weights on B','models cache ssd1 cpu1 gpu1']
    ],'Infrastructure')
}
