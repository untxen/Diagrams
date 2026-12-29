// The arrows trace an example call, return or handoff. Each module pairs
// its role in the pattern with the operation used in this particular example.
export function addPatterns(register){
  function pattern(family,title,description,classes,messages,paths){
    const id=title.toLowerCase().replaceAll(' ','-')
    register(id,'Design patterns',family,title,description,[],({add,lines})=>{
      for(const [key,name,role,signature,x,y,notes,type='class'] of classes)
        add(key,type,name,x,y,'',role,signature,notes)
      lines(...messages.map(([a,b,label])=>[a,b,label,'uses']))
    },'architecture',{paths})
  }
  pattern('Creational','Singleton',
    'Share one font catalog across views in a desktop editor. Compare first use with a later lookup in the same process.',[
      ['editor','TextEditor','First client','pickFont(name)',0,0,
        'Opening the font picker requests the catalog for this process. A separate editor process can create its own catalog with a different set of installed fonts.'],
      ['preview','PagePreview','Later client','render(page)',0,2,
        'The preview resolves the font used on a page through the same accessor. Passing the resolved catalog to the renderer also lets a test supply a smaller fixture.'],
      ['catalog','FontCatalog','Singleton','static instance()',1,1,
        'The class hides its constructor and exposes one access point. Keeping user preferences outside the catalog avoids leaking the selected font across documents.'],
      ['once','OnceCell','Initialization','getOrInit(build)',2,1,
        'If two callers arrive together, one builds the catalog and the other waits for publication. Later requests read the stored reference without repeating the scan.'],
      ['build','CatalogBuilder','Private factory','build()',3,0,
        'The initializer scans the operating system for available font families. It publishes only a complete index so readers never observe a partially filled catalog.'],
      ['reuse','StoredReference','Fast path','get()',3,2,
        'After initialization the accessor returns the same object identity. Adding another font requires a refresh policy if this catalog must change while the editor runs.'],
      ['index','FontCatalog #1','Shared instance','lookup(family)',4,1,
        'Both views look up a family in this immutable index. The single instance saves repeated scans, while its long lifetime keeps the index in memory until shutdown.']
    ],[
      ['editor','catalog','First request'],['preview','catalog','Later request'],['catalog','once','Acquire'],
      ['once','build','Empty'],['once','reuse','Ready'],['build','index','Publish'],['reuse','index','Return']
    ],[
      ['Build the catalog on first use','editor catalog once build index'],
      ['Reuse the same catalog in preview','preview catalog once reuse index']
    ])
  pattern('Creational','Prototype',
    'Duplicate a configured arrow symbol. Copy its mutable control points and share an immutable style with the original.',[
      ['tool','StampTool','Client','place(key, x, y)',0,1,
        'A designer chooses the saved arrow preset and clicks the page. The tool asks for a copy before moving it, leaving the palette entry at its original coordinates.'],
      ['registry','SymbolPalette','Registry','get("arrow")',1,1,
        'The palette stores fully configured prototypes by key. Registering a new symbol makes it available to the same stamping tool without adding a constructor branch.'],
      ['symbol','Symbol','Prototype','clone()',2,1,
        'Each symbol implements the same cloning contract. A copy has its own identity and preserves the visible properties of the prototype at the moment of cloning.','interface'],
      ['arrow','ArrowSymbol','Prototype object','clone()',3,1,
        'The concrete arrow assigns a fresh ID and copies the bend coordinates. Its clone operation decides which references can be shared and which need independent storage.'],
      ['bends','ControlPoints','Mutable state','copyPoints()',4,0,
        'Copy the point list and each editable coordinate pair. Copying just the outer list would leave the original arrow vulnerable to edits made by dragging a bend.'],
      ['stroke','StrokeStyle','Immutable value','stroke = ocean',4,2,
        'Both arrows can refer to the same frozen stroke value. Changing the color of the copy replaces its style reference while the palette keeps the previous value.'],
      ['copy','PlacedArrow','Clone','moveTo(x, y)',5,1,
        'The new arrow combines independent geometry with a shared stroke. Verify the copy by dragging a handle and checking that the prototype still draws its original curve.']
    ],[
      ['tool','registry','Choose preset'],['registry','symbol','Request clone'],['symbol','arrow','Dispatch'],
      ['arrow','bends','Deep copy'],['arrow','stroke','Share'],['bends','copy','New points'],['stroke','copy','Same style']
    ],[
      ['Clone the editable control points','tool registry symbol arrow bends copy'],
      ['Reuse the immutable stroke','tool registry symbol arrow stroke copy']
    ])

  pattern('Structural','Bridge',
    'Let route maps and drawing backends evolve independently. Either route policy can render to an interactive canvas or a printable SVG.',[
      ['walk','WalkingMap','Refined map','drawWalk(route)',0,0,
        'The walking view adds turn markers and distance labels to a route. It reuses the map abstraction for drawing, even when the output changes from screen to print.'],
      ['access','StepFreeMap','Refined map','drawAccess(route)',0,2,
        'This view highlights accessible entrances and elevator stops. A new route policy can supply different markers while retaining both existing rendering backends.'],
      ['map','RouteMap','Abstraction','draw(route)',1,1,
        'The map owns a reference to a painter selected by its caller. It converts route segments into lines and markers, then delegates the low-level drawing operations.'],
      ['paint','MapPainter','Implementor','line(a,b) · mark(p)',2,1,
        'Both implementations accept the same coordinates and marker types. Keep file formats and canvas state behind this interface so the map classes can evolve independently.','interface'],
      ['canvas','CanvasPainter','Screen backend','stroke(path)',3,0,
        'This implementation translates drawing calls into canvas operations. It can redraw the current view after a zoom and discard off-screen segments to save work.'],
      ['svg','SvgPainter','Print backend','writePath(points)',3,2,
        'The print renderer accumulates SVG geometry and writes a document at the end. Adding a third backend requires one painter implementation for all existing map types.']
    ],[
      ['walk','map','Extends'],['access','map','Extends'],['map','paint','Delegates'],
      ['paint','canvas','Screen'],['paint','svg','Print']
    ],[
      ['Render a walking map on screen','walk map paint canvas'],
      ['Print a step-free map','access map paint svg'],
      ['Switch output while keeping the route policy','walk map paint svg']
    ])
  pattern('Structural','Composite',
    'Calculate the size of an export folder using one operation on files and nested folders. The three leaves contribute 1,200 bytes in total.',[
      ['ui','ExportDialog','Client','showSize(entry)',0,1,
        'The dialog asks the selected entry for its byte count. Selecting a single file or the entire export folder invokes exactly the same operation.'],
      ['entry','Entry','Component','sizeBytes()',1,1,
        'Files and folders implement this interface. The operation returns the logical byte count of the entry so a folder can add the results from children of either kind.','interface'],
      ['root','ExportFolder','Composite','120 + 1,080 bytes',2,1,
        'The root folder calls sizeBytes on its manifest and its assets folder, then adds the two results. Enforcing a tree prevents recursive visits through parent links.'],
      ['manifest','ManifestFile','Leaf','120 bytes',3,0,
        'The manifest returns its recorded length of 120 bytes directly. It has no children, so this call terminates the first branch of the recursive traversal.'],
      ['assets','AssetsFolder','Nested composite','400 + 680 bytes',3,2,
        'The nested folder uses the same loop as the root. Its two file entries total 1,080 bytes, which it returns as a single number to the enclosing folder.'],
      ['logo','LogoFile','Leaf','400 bytes',4,1.4,
        'The logo contributes 400 logical bytes. A file implementation can read this value from metadata instead of loading the entire image into memory.'],
      ['cover','CoverFile','Leaf','680 bytes',4,2.6,
        'This file adds the remaining 680 bytes. If folders cache totals for speed, replacing the cover must invalidate both the assets total and the root total.']
    ],[
      ['ui','entry','Ask size'],['entry','root','Folder'],['root','manifest','First child'],['root','assets','Next child'],
      ['assets','logo','First file'],['assets','cover','Next file']
    ],[
      ['Read the top-level manifest','ui entry root manifest'],
      ['Descend into the assets folder','ui entry root assets logo'],
      ['Count the last leaf','ui entry root assets cover']
    ])
  pattern('Structural','Flyweight',
    'Draw 20,000 map pins with just three shared symbol styles. Each pin keeps its own location and passes it to a reusable style at draw time.',[
      ['layer','PinLayer','Client','addPin(kind, x, y)',0,1,
        'The layer receives a stream of locations and allocates one small placement per pin. In this example every pin belongs to one of three stable marker categories.'],
      ['factory','StylePool','Flyweight factory','get(kind)',1,0,
        'The pool keys shared styles by marker kind. If users can change colors or density, include those choices in the key to keep visually distinct styles separate.'],
      ['new','StyleBuilder','Cache miss','loadIcon(kind)',2,0,
        'The first request for a category decodes its icon and creates an immutable style. Insert it in the pool before handling another request for the same key.'],
      ['pin','PinPlacement','Extrinsic state','x, y, style',1,2,
        'A placement stores coordinates and a reference to a style. Moving one pin updates only its position. The other 19,999 placements keep their own coordinates.'],
      ['style','PinStyle','Shared flyweight','draw(x, y)',2,1,
        'The shared object holds intrinsic state such as icon pixels and tint. Its draw method accepts coordinates from the caller and never saves them between calls.'],
      ['screen','MapCanvas','Drawing target','paint(icon, x, y)',3,1,
        'The canvas paints the shared pixels at a particular location. Sharing reduces the memory used for icons, while the layer still needs to draw every visible pin.']
    ],[
      ['layer','factory','Look up style'],['factory','new','Miss'],['new','style','Create'],
      ['factory','style','Hit'],['layer','pin','Place'],['pin','style','Pass x, y'],['style','screen','Draw icon']
    ],[
      ['Create the first style for a category','layer factory new style'],
      ['Find a cached style','layer factory style'],
      ['Draw a pin at its own coordinates','layer pin style screen']
    ])

  pattern('Behavioral','Interpreter',
    'Represent a small inbox query as an expression tree. Evaluate “has label Work AND NOT read” against the fields of one message.',[
      ['inbox','SmartInbox','Client','matches(message)',0,1,
        'A saved filter stores a tree of expression objects. The inbox reuses that tree for each incoming message, supplying a fresh context for every evaluation.'],
      ['rule','Expression','Grammar contract','evaluate(context)',1,1,
        'Each expression evaluates to true or false. A small grammar works well with one class per rule. More complex languages may benefit from a dedicated parser.','interface'],
      ['and','AndExpression','Nonterminal','left AND right',2,1,
        'Evaluate the left child first. A message without the Work label fails immediately. Only matching messages need the second child to decide whether they are unread.'],
      ['label','HasLabel','Terminal','contains("Work")',3,0,
        'This leaf reads the labels from the message context. For a message tagged Work and Travel, it returns true and the parent continues with the other branch.'],
      ['negate','NotExpression','Nonterminal','NOT child',3,2,
        'This rule evaluates one child and reverses the boolean result. The child returns false for an unread message, so the unread condition succeeds.'],
      ['read','IsRead','Terminal','message.read',4,2,
        'The leaf looks up the read flag directly. The example message has read set to false, which lets the enclosing NOT expression return true.'],
      ['context','MessageContext','Context','Work · unread',4,0,
        'Both leaves inspect the same immutable fields. With Work among the labels and read set to false, both sides of the conjunction succeed and the message appears.']
    ],[
      ['inbox','rule','Evaluate'],['rule','and','Root'],['and','label','Check left'],['and','negate','If true'],
      ['label','context','Labels'],['negate','read','Invert result'],['read','context','Read flag']
    ],[
      ['Test the Work label','inbox rule and label context'],
      ['Evaluate the unread condition','inbox rule and negate read context']
    ])
  pattern('Behavioral','Iterator',
    'Browse a paginated photo album one photo at a time. Two cursors traverse the same album independently and fetch pages only when needed.',[
      ['grid','PhotoGrid','First client','showThumbnails()',0,0,
        'The grid requests an iterator for the current album order and advances it as the user scrolls. Its cursor can remain at photo 24 while a slideshow starts from the beginning.'],
      ['slides','SlideShow','Second client','advance()',0,2,
        'Opening the slideshow requests its own cursor. Advancing to the next slide leaves the grid position unchanged even though both views share the same photo source.'],
      ['album','PhotoAlbum','Aggregate','iterator()',1,1,
        'The album creates a new traversal object for each request. It captures the current sort order and a stable album revision so later edits cannot silently reorder this traversal.'],
      ['contract','PhotoIterator','Iterator','next()',2,1,
        'A caller requests one photo and checks whether the sequence has ended. The interface hides page boundaries, continuation tokens and the representation of the album.','interface'],
      ['cursor','PagedCursor','Concrete iterator','offset · token',3,1,
        'Each cursor owns a page buffer, offset and next-page token. Once all buffered entries are used, it fetches another page if a continuation token remains.'],
      ['buffer','PhotoBuffer','Buffered item','takeNext()',4,0,
        'For a page containing 24 photos, the first 24 calls can consume buffered items. After returning each photo the cursor advances its offset by one.'],
      ['page','AlbumPages','Page source','fetch(token)',4,2,
        'A request after photo 24 uses the token to fetch the next page. A failed fetch keeps the current token available for retry. An exhausted album signals completion.']
    ],[
      ['grid','album','Start grid'],['slides','album','Start show'],['album','contract','New cursor'],['contract','cursor','Next item'],
      ['cursor','buffer','In memory'],['cursor','page','Need page']
    ],[
      ['Read a buffered thumbnail','grid album contract cursor buffer'],
      ['Fetch the next page after photo 24','grid album contract cursor page'],
      ['Advance the independent slideshow','slides album contract cursor buffer']
    ])
  pattern('Behavioral','Mediator',
    'Coordinate a room booking form through a dialog mediator. A date or guest-count change updates availability, the quote and the reserve button.',[
      ['date','DatePicker','Colleague','setDates(start,end)',0,0,
        'Choosing a date range sends a datesChanged event to the dialog. The picker can be reused elsewhere because it knows nothing about room capacity or pricing.'],
      ['guests','GuestStepper','Colleague','setGuests(count)',0,2,
        'The stepper reports a change from two guests to three. It leaves availability checks and the decision to enable booking to its mediator.'],
      ['port','FormMediator','Mediator','notify(sender,event)',1,1,
        'Controls send events through this small interface. A test can substitute a recording mediator and verify exactly which event each interaction produces.','interface'],
      ['dialog','BookingDialog','Concrete mediator','refresh(selection)',2,1,
        'The dialog combines dates and guest count into a single selection. It coordinates the controls while leaving pricing and inventory rules in separate services.'],
      ['rooms','Availability','Inventory query','check(selection)',3,0,
        'Inventory returns the available rooms for the chosen nights and party size. The dialog discards an older response if the guest count has changed since that request.'],
      ['quote','QuoteLabel','Colleague','show(total)',3,1,
        'The label displays the quote supplied by the mediator. An incomplete date range clears the old total so the user cannot mistake it for a current offer.'],
      ['book','ReserveButton','Colleague','setEnabled(ready)',3,2,
        'The mediator disables this button while a check is pending and enables it after a valid quote and room match. The booking operation rechecks availability when submitted.']
    ],[
      ['date','port','Dates changed'],['guests','port','Party changed'],['port','dialog','Dispatch'],
      ['dialog','rooms','Check rooms'],['dialog','quote','Show price'],['dialog','book','Set enabled']
    ],[
      ['Recheck rooms for different dates','date port dialog rooms'],
      ['Refresh the guest quote','guests port dialog quote'],
      ['Control when booking is possible','guests port dialog book']
    ])

  pattern('Behavioral','Memento',
    'Undo a crop without exposing the image editor’s internal state. The history stack holds opaque snapshots and the editor owns restoration.',[
      ['crop','CropTool','Client','apply(rect)',0,0,
        'Before changing the crop, the tool asks the editor for a checkpoint. Only a successful crop adds the checkpoint to history, so a canceled drag leaves no empty undo step.'],
      ['save','Editor.save','Originator','save()',1,0,
        'The editor captures its current crop bounds and rotation. It can reuse a reference to the immutable source image to avoid copying millions of pixels on every edit.'],
      ['snapshot','EditSnapshot','Memento','bounds · rotation',2,0,
        'The snapshot stores an immutable copy of the old bounds and angle. Only the editor can read those fields, so the history stack stays independent of the snapshot format.'],
      ['stack','UndoHistory','Caretaker','push() · pop()',2,1.3,
        'The caretaker pushes opaque snapshots in edit order and pops the newest on undo. A size limit releases the oldest entries and any source images kept alive by them.'],
      ['undo','UndoAction','Client','undo()',1,1.3,
        'A keyboard shortcut asks the caretaker for the latest checkpoint. The action is disabled when the stack is empty and never tries to reconstruct the old crop itself.'],
      ['restore','Editor.restore','Originator','restore(snapshot)',3,1.3,
        'The same editor that captured the state reads the returned snapshot, restores its bounds and angle together, then repaints. It rejects a checkpoint from another document.']
    ],[
      ['crop','save','Checkpoint'],['save','snapshot','Capture'],['snapshot','stack','Push'],
      ['undo','stack','Undo'],['stack','restore','Pop snapshot']
    ],[
      ['Keep a checkpoint before cropping','crop save snapshot stack'],
      ['Restore the previous crop','undo stack restore']
    ])
  pattern('Behavioral','Template Method',
    'Fix the order of steps in a data import. CSV and JSON subclasses customize parsing while the base class keeps validation and commit rules consistent.',[
      ['job','ImportJob','Client','start(file)',0,1,
        'The job chooses a concrete importer for the file format and calls its inherited run method. It can use the same progress reporting for either importer.'],
      ['run','DataImport.run','Template method','run(file)',1,1,
        'The base class defines a fixed sequence of steps and prevents subclasses from replacing the overall algorithm. Only the documented parsing step and optional hook vary.'],
      ['input','DataImport.read','Common step','read(file)',2,1,
        'This shared step reads the file using one size policy and character encoding. Reading errors stop the operation before any rows reach storage.'],
      ['csv','CsvImport','Concrete subclass','parse(text)',3,0,
        'The CSV override handles quoted delimiters and maps header names to record fields. It returns rows in the common format expected by the base implementation.'],
      ['json','JsonImport','Concrete subclass','parse(text)',3,2,
        'The JSON override expects an array of objects. It translates each object into the same row structure as the CSV parser and reports the index of a malformed item.'],
      ['check','DataImport.check','Common step','validate(rows)',4,1,
        'Once parsing returns, the base class checks required columns and unique row keys. Failing either check aborts the import before committing any changes.'],
      ['write','DataImport.save','Common step','commit(rows)',5,1,
        'The common save step writes accepted rows in one transaction. A successful commit triggers the completion hook, while a failed transaction leaves the original data intact.'],
      ['hook','AfterImport','Optional hook','afterCommit(count)',5,2.2,
        'The base implementation does nothing here. A subclass can override this hook to report a row count. A reporting failure must leave the committed data in place.']
    ],[
      ['job','run','Run'],['run','input','Read'],['input','csv','CSV'],['input','json','JSON'],
      ['csv','check','CSV rows'],['json','check','JSON rows'],['check','write','Valid'],['write','hook','On success']
    ],[
      ['Import CSV rows and report completion','job run input csv check write hook'],
      ['Validate JSON through the same pipeline','job run input json check write']
    ])
  pattern('Behavioral','Visitor',
    'Use double dispatch to run two operations on a drawing. Each shape accepts a visitor and selects the method for its own concrete type.',[
      ['scene','Drawing','Object structure','walk(visitor)',0,1,
        'The drawing stores a circle and a text label in paint order. For each pass it supplies the same visitor to every element, allowing the operation to accumulate results.'],
      ['element','Shape','Element','accept(visitor)',1,1,
        'Calling accept on a shape reference selects the concrete element at runtime. This first dispatch lets the element provide its own precise type to the next call.','interface'],
      ['circle','Circle','Concrete element','accept(visitor)',2,0,
        'The circle calls visitCircle with itself. The visitor can read its center and radius directly without casting a generic element or inspecting a shape tag.'],
      ['text','TextLabel','Concrete element','accept(visitor)',2,2,
        'The label calls visitText with its content and font available through the element. A text operation can now use font metrics to measure each line.'],
      ['visit','ShapeVisitor','Visitor','visitCircle · visitText',3,1,
        'The selected method runs on the concrete visitor, completing double dispatch. Adding another operation is straightforward. Adding a shape requires updating every visitor.','interface'],
      ['svg','SvgWriter','Concrete visitor','appendElement()',4,0,
        'For a circle, the writer emits a circle element with its radius. For a label, it writes a text element with escaped content. A full pass produces a single SVG document.'],
      ['bounds','BoundsVisitor','Concrete visitor','expandBounds()',4,2,
        'The bounds visitor combines a circle’s extent with the measured text bounds. Start each traversal with an empty rectangle so a previous drawing cannot enlarge this result.']
    ],[
      ['scene','element','Visit each'],['element','circle','Circle'],['element','text','Label'],
      ['circle','visit','visitCircle'],['text','visit','visitText'],['visit','svg','Export pass'],['visit','bounds','Measure pass']
    ],[
      ['Write a circle to SVG','scene element circle visit svg'],
      ['Write a label with the same visitor','scene element text visit svg'],
      ['Measure the label with a different visitor','scene element text visit bounds'],
      ['Include the circle in drawing bounds','scene element circle visit bounds']
    ])
}
