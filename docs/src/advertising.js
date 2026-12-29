// One fictional advertiser, campaign and serving example across all four levels.
export function addAdvertising(register){
  const ad=(id,title,description,build)=>register(id,'Advertising','Ad platform',title,description,[],build)
  ad('advertising','Digital advertising platform',
    'Follow a fictional bookstore campaign from setup to a sponsored placement. Open L2 for the campaign structure, L3 for audience matching and selection, or L4 for reporting.',
    ({add,group,lines})=>{
      group('setup','Campaign setup')
      group('runtime','Ad delivery')
      group('results','Measurement')
      add('buyer','person','Advertiser',0,0,'','Bookstore')
      add('editor','client','Campaign manager',1,0,'setup','Self-service UI','Objective and budget',
        'The bookstore wants visits to its spring reading page. One campaign has two ad groups, each with a separate targeting rule. Each group can run several ads. Open L2 for the entities and settings.')
      add('rules','service','Audience builder',2,0,'setup','Eligibility rules','Placements and exclusions',
        'The advertiser chooses eligible inventory. For example, include book-review pages, exclude unavailable regions and show only a supported creative size. This example uses page context and coarse region. The advertiser never receives a list of people.')
      add('review','decision','Approved?',3,0,'setup','Review','Copy and destination')
      add('fix','client','Revision queue',3,-1,'setup','Rejected ads')
      add('index','store','Serving index',4,0,'setup','Published versions','Only active campaigns',
        'Publishing copies approved, scheduled ad versions into a read-optimized index. Pauses update eligibility. A final live check protects against stale index entries.')
      add('reader','person','Reader',0,1.4)
      add('site','client','Publisher page',1,1.4,'runtime','Book review','Requests an ad slot')
      add('request','gateway','Ad request',2,1.4,'runtime','Placement context')
      add('eligible','component','Audience match',3,1.4,'runtime','Rule evaluation')
      add('choose','service','Ad selection',4,1.4,'runtime','Auction and pacing','May return no ad',
        'Only eligible ads enter this example auction. Delivery limits and remaining budget are checked before serving. Selection and charging are separate. See L3 for the decision path.')
      add('slot','client','Sponsored slot',5.2,1.4,'','Rendered creative')
      add('assets','bucket','Creative assets',5.2,0,'','CDN origin')
      add('events','queue','Delivery events',5.2,2.8,'results','Impressions and clicks')
      add('measure','service','Measurement',4,2.8,'results','Validation and credit')
      add('report','store','Performance',3,2.8,'results','Ad-level totals')
      add('dash','client','Campaign report',2,2.8,'results','Spend and outcomes')
      lines(['buyer','editor','Creates'],['editor','rules','Ad groups'],['rules','review','Submit'],['review','fix','Rejected'],
        ['review','index','Approved'],['reader','site','Visits'],['site','request','Slot'],
        ['request','eligible','Context'],['index','eligible','Candidates'],['eligible','choose','Eligible ads'],
        ['choose','slot','Winning ad'],['assets','slot','Media bytes'],['slot','events','Observed','event'],
        ['events','measure','Consume','event'],['measure','report','Aggregate'],['report','dash','Read totals'])
    })
  ad('ad-campaign','Campaigns, ad groups and ads',
    'Configure Spring Reading with a daily spend cap. The two ad groups illustrate distinct audiences. Follow one ad through creative review and publication. Budget placement and terminology vary by platform.',
    ({add,group,lines})=>{
      group('config','Campaign hierarchy')
      group('creative','Assets and review')
      add('account','system','Bookshop account',0,1,'','Advertiser','Currency and time zone')
      add('campaign','class','Spring Reading',1,1,'config','Campaign C42','Traffic · $120 per day',
        'A campaign owns one objective and a budget shared across groups in this example. The daily cap resets in the account time zone. The objective selects the optimization signal, here a valid click to the shop.')
      add('reviews','class','Review pages',2,0,'config','Ad group G7','Contextual audience',
        'G7 targets book-review inventory, requires a banner slot and supplies a maximum bid. The targeting rule is saved as a versioned expression. It will be evaluated against each incoming slot in L3.')
      add('news','class','Arts newsletter',2,2,'config','Ad group G8','Newsletter placements',
        'G8 shares the campaign objective and budget, but uses its own publisher allowlist and schedule. Pausing this group leaves G7 active.')
      add('rule','component','Audience rule',2,-1.2,'','G7 · version 3','Books AND banner','An included topic and a matching format are both required. Exclusions take precedence. Context-only requests need no cross-site user identifier.')
      add('ad1','class','New releases',3,0,'config','Ad A17','Landing page /spring',
        'The ad joins an ad group, a creative version and a destination. Its ID is carried in the serving decision and reporting events. Changing the image creates a new reviewable creative version.')
      add('ad2','class','Staff picks',3,1,'config','Ad A18','Landing page /picks')
      add('ad3','class','Weekend reads',3,2,'config','Ad A19','Landing page /weekend')
      add('banner','component','Banner',4.2,0,'creative','Creative V5','Image + text + link')
      add('card','component','Book card',4.2,1,'creative','Creative V6','Title + cover + link')
      add('panel','component','Newsletter tile',4.2,2,'creative','Creative V7','Image + link')
      add('check','decision','Review',5.2,1,'creative','Policy','Format and destination')
      add('publish','service','Publisher',6.3,1,'','Versioned release')
      add('idx','store','Serving index',6.3,0,'','Campaign C42',
        '','A published row binds campaign C42, group G7, ad A17, creative V5 and rule version 3. The serving service can filter by placement before loading the full rule.')
      add('reject','client','Review feedback',6.3,2,'','Needs edits')
      lines(['account','campaign','Owns'],['campaign','reviews','Group 1'],['campaign','news','Group 2'],
        ['reviews','rule','Targets'],['reviews','ad1','Variant A'],['reviews','ad2','Variant B'],['news','ad3','Contains'],
        ['ad1','banner','Uses'],['ad2','card','Uses'],['ad3','panel','Uses'],['banner','check','Submit'],
        ['card','check','Submit'],['panel','check','Submit'],['check','publish','Approved'],['publish','idx','Index'],
        ['check','reject','Rejected'])
    })
  ad('ad-serving','Audience matching and ad selection',
    'A book-review page has one empty banner. G7 matches the topic and format, while G8 requires a newsletter. Follow eligible ads through limits, pacing and a simplified auction. A request can end with no ad.',
    ({add,group,lines})=>{
      group('request','Request context')
      group('filters','Candidate selection')
      group('auction','Allocation')
      add('page','client','Book review',0,1,'request','Publisher','Banner slot')
      add('context','gateway','Context filter',1,1,'request','Consent and policy','Minimizes request data',
        'The request carries the placement, page topic, supported dimensions and applicable permissions. Remove disallowed fields before matching. If contextual ads are allowed, they can be evaluated without a personal profile.')
      add('rules','store','Published rules',2,0,'filters','Campaign C42','G7 books · G8 newsletter')
      add('lookup','component','Candidate lookup',2,1,'filters','Placement index','Find matching formats')
      add('match','decision','Audience match?',3,1,'filters','Rules','Apply exclusions',
        'G7 requires a book page AND a banner. Both tests pass. G8 requires newsletter inventory, so it drops out. Choosing an audience makes an ad eligible for some requests. It does not reserve impressions or guarantee delivery.')
      add('caps','component','Frequency limits',4,1,'filters','Delivery policy','Check permitted counters',
        'If frequency limits require an identifier that is unavailable, skip ads requiring that guarantee. Contextual campaigns can use placement-level limits where appropriate.')
      add('budget','store','Spend ledger',5.3,0,'auction','Daily budget','Committed and held')
      add('pace','component','Budget pacing',5.3,1,'auction','Spend schedule','Limits early spending',
        'For a $120 day with a uniform schedule, the planning target after six hours is $30. A group ahead of schedule can participate in fewer auctions. Pacing is advisory. An atomic budget check enforces the cap.')
      add('score','component','Auction ranker',5.3,2,'auction','Example score','Bid × predicted CTR',
        'For a click objective, A17 bids $1.20 per click with a 2% click estimate. Its expected value is $0.024 per impression. A18 at $0.80 and 2.5% gives $0.020. A17 ranks first. This example score is separate from the billing rule.')
      add('reserve','decision','Budget left?',5.3,3,'auction','Atomic hold','Try the next ad if full')
      add('fallback','end','No ad',3,2,'filters','No candidate')
      add('next','component','Next candidate',4,3,'filters','Bounded retry')
      add('result','gateway','Ad response',6.5,3,'','Decision D91','A17 + creative V5',
        'The response carries the winning asset reference and decision ID. Rendering is measured separately. Unused reservations must expire or be released.')
      add('media','bucket','Creative CDN',6.5,1.8,'','Banner bytes')
      add('slot','client','Sponsored banner',7.5,2.4,'','Publisher')
      lines(['page','context','Request'],['context','lookup','Allowed fields'],['rules','lookup','Active ads'],
        ['lookup','match','Candidates'],['match','caps','G7 passes'],['match','fallback','None eligible'],
        ['caps','pace','Within limits'],['budget','pace','Remaining'],['pace','score','Admitted'],
        ['score','reserve','Top ad'],['reserve','result','Held'],['reserve','next','Rejected'],
        ['next','score','Retry'],['next','fallback','Exhausted'],['result','slot','Creative URL'],['media','slot','Image'])
    })
  ad('ad-reporting','Delivery events and reporting',
    'Decision D91 selected ad A17. Follow an impression and a click into separate measurement and billing paths. Reporting rolls up ads to their groups and campaigns.',
    ({add,group,lines})=>{
      group('events','Observed events')
      group('process','Validation and attribution')
      group('report','Reporting')
      add('slot','client','Sponsored banner',0,1,'','Decision D91')
      add('view','step','Impression',1,0,'events','Event I22','Rendered placement',
        'A decision alone does not count as an impression. The example records one when the creative renders. A separate viewability metric could require time and visibility thresholds.')
      add('click','step','Click',1,1,'events','Event K14','Visit /spring')
      add('sale','step','Purchase',1,2,'events','Optional conversion','Permitted event')
      add('collect','gateway','Event collector',2,1,'process','Typed records','IDs and timestamps')
      add('stream','queue','Event stream',3,1,'process','At least once')
      add('check','component','Event validator',4,1,'process','Deduplication','Discard repeated IDs',
        'A network retry may deliver click K14 twice. A stable event ID prevents a second count or charge. Reject unmatched decisions and apply traffic-quality checks before billing.')
      add('credit','component','Attribution',4,2,'process','Example policy','Eligible prior click',
        'Where permitted, match the conversion to the last eligible click within a chosen reporting window. Unmatched conversions remain unattributed. Assigned credit alone does not prove that the ad caused the sale.')
      add('bill','service','CPC billing',4,0,'process','Verified clicks','Release unused holds')
      add('ledger','store','Spend ledger',5.3,0,'report','Idempotent entries')
      add('ad','store','Ad totals',5.3,1,'report','A17 by day')
      add('groupstats','component','Ad group totals',6.3,1,'report','G7')
      add('campaign','client','Campaign report',6.3,0,'report','C42','Cost, CTR, conversions',
        'Sum raw counts across groups before calculating rates. For 100 clicks and 5,000 impressions, CTR is 2%. For $80 of spend, average CPC is $0.80. Late validated events can revise the report.')
      lines(['slot','view','Rendered','event'],['slot','click','Tapped','event'],['click','sale','May lead to'],
        ['view','collect','I22','event'],['click','collect','K14','event'],['sale','collect','Conversion','event'],
        ['collect','stream','Append'],['stream','check','Validate'],['check','credit','Eligible events'],['check','bill','Valid clicks'],
        ['bill','ledger','Record charge'],['check','ad','Counts'],['credit','ad','Conversions'],['ad','groupstats','Sum by group'],
        ['groupstats','campaign','Sum by campaign'],['ledger','campaign','Spend'])
    })
}
