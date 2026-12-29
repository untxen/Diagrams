// Reading guides for the parts in formats.js. IDs follow the worked examples.
const packageParts={
  types:'Use Default entries to map extensions to media types. An Override for a specific part wins. This lets several .xml parts serve different purposes.',
  rel:'Find the officeDocument relationship in the package-level relationship part. Resolve its target from the root of the archive to locate the main document.',
  refs:'Look up the relationship ID in the source part’s own relationship file. A relative target is resolved from the directory of the source part. External targets can point outside the archive.'
}
const guides={
  docx:{...packageParts,
    file:'A document is a ZIP package. Open its directory and locate the package metadata before looking for text. Embedded pictures occupy their own entries.',
    part0:'Paragraphs and runs may reference named style IDs. Follow the style’s basedOn chain to find inherited properties before applying local formatting.',
    part1:'A section can select a default header and separate first-page and even-page headers. Each reference points to a header part with its own paragraphs and relationships.',
    part2:'A drawing references the image through a relationship. Keep the image bytes separate from its size on the page. Several drawings can reuse a single image.'
  },
  xlsx:{...packageParts,
    file:'The workbook describes sheets and their order. A reader can inspect sheet names without opening the XML for every cell in the package.',
    part0:'Resolve a sheet entry’s relationship ID to the worksheet part. The display name, numeric sheet ID and file name are three independent identifiers.',
    part1:'Cells marked as shared strings store an integer referring to a workbook-wide list. Many cells containing the same label can point to one entry.',
    part2:'A cell style index selects a formatting record. Number formats determine how numeric values appear, including whether a number is displayed as a date.'
  },
  pptx:{...packageParts,
    file:'A presentation packages slide content, shared layouts, masters and media. Reordering the slides can change presentation.xml while leaving the slide parts untouched.',
    part0:'Resolve each relationship in the presentation’s slide ID list to a slide part. A file named slide1.xml can occur later in the deck after a reorder.',
    part1:'Masters supply shared style and layout information. A presentation can include more than one master, each with a separate set of layouts.',
    part2:'Presentation properties can specify how a slide show runs. The visible shapes and text of individual slides are stored in the separate slide parts.'
  },
  'docx-detail':{
    doc:'Traverse the blocks in w:body in document order. The body can contain both paragraphs and tables. A text extractor also needs to visit paragraphs inside table cells.',
    p:'A paragraph groups runs, bookmarks and other inline content. Store its paragraph properties separately from the visible text so a style change keeps the words intact.',
    style:'Resolve the w:pStyle value against a style ID in styles.xml. For example, a heading’s displayed font can come from its style while an individual word overrides bold.',
    text:'The text element holds a character sequence. Respect xml:space when joining text across runs, especially when two differently formatted words share a separating space.',
    drawing:'An inline drawing participates in line layout. The drawing extent controls the displayed size and the embedded relationship identifies the picture data.',
    rel:'Here rId7 belongs to document.xml. Follow its image target relative to the document part. A header may use the same local ID for a different picture.',
    image:'Decode the PNG at its own pixel resolution, then scale it to the drawing extent. Removing an unused image requires checking for other relationships to it first.'
  },
  'xlsx-detail':{
    sheet:'Find sheetData for the cell grid. Column widths, merged ranges and conditional formatting are separate worksheet structures that can affect the final display.',
    row:'Use the row number and each cell reference to locate values. Empty cells can be absent, so the second XML child is not necessarily column B.',
    b:'Read 12 as a number. B1 supplies that value to the formula in C1 even if the style displays 12.00 or uses a thousands separator.',
    sst:'Follow the shared string table relationship from the workbook. A single shared string item can contain rich text runs, so concatenate their text when a plain value is needed.',
    string:'Index 2 resolves to Books because the table starts at zero. Editing the shared item changes every cell that points to it. Create a new item for an independent change.',
    format:'Use the cell’s style index to find a cellXfs record. Its number format determines the display string while the underlying numeric cell remains available to calculations.',
    eval:'Resolve B1, multiply its numeric value by two and refresh the cached result. A recalculation engine also tracks which formulas depend on cells that changed.',
    value:'The computed value 24 is passed to the cell formatter. A workbook viewer that cannot recalculate formulas may display the last saved value instead.'
  },
  'pptx-detail':{
    deck:'Iterate p:sldIdLst in presentation order. Each entry has a numeric slide ID and a relationship ID that leads to the actual slide XML part.',
    slide:'The shape tree holds pictures, text shapes, graphic frames and groups. Their order affects stacking, so changing the order can hide one object behind another.',
    layout:'Match the placeholder on the slide to its layout placeholder. Missing position, size or text formatting can be inherited through this relationship.',
    master:'The slide master provides common elements and defaults for layouts. A logo placed on a master can be reused across multiple slides.',
    theme:'Resolve scheme colors through the color map and theme. Font references can select major and minor theme fonts instead of storing a typeface on each run.',
    shape:'The picture element supplies the rectangle, optional crop and a reference to the image. Cropping changes the visible region while keeping the underlying media file.',
    image:'Use the slide’s image relationship to find the stored media. The same bytes can appear in other slides through separate relationships.',
    render:'Combine inherited objects with local shapes in drawing order. Apply group transforms, image crops and text layout inside the presentation’s slide size.'
  },
  pdf:{
    n0:'Locate the last valid end marker. An incrementally saved PDF can contain earlier endings because an update appends objects and a new cross-reference section.',
    n1:'Read the following decimal byte offset from the beginning of the file. It identifies the current cross-reference table or cross-reference stream.',
    n3:'Follow the trailer’s Root reference to the catalog. Its Pages entry starts the printable page hierarchy. Outlines and other document features use separate entries.',
    n4:'Walk the Kids arrays in order. A Pages node’s Count describes descendant pages and can help skip a branch when locating a particular page number.',
    n6:'Interpret text, paths and image drawing operators with the current graphics state. A text-showing operator uses the selected font’s character mapping.',
    part2a:'Resolve an indirect object reference by object number and generation. A compressed object entry can select an object stream and an index inside that stream.',
    part3b:'A bookmark points to a destination or action. Its visible title and nesting can differ from headings stored in page text.',
    part5b:'Map short resource names in content streams to fonts, images and other objects. A page may inherit this dictionary from its page tree ancestors.',
    part6a:'Apply page rotation, crop box and the chosen scale. Vector paths stay geometric until they are rasterized onto the output surface.'
  },
  zip:{
    n0:'Search backward near the end for a valid end-of-central-directory record. The optional archive comment means the record need not start a fixed distance from the end.',
    n1:'Read the entry count, directory length and directory offset. ZIP64 stores large counts and offsets in additional records when the ordinary fields cannot hold them.',
    n3:'Skip the fixed local header, the variable-length file name and the extra field to reach the entry data. Use byte lengths for both variable fields.',
    n5:'Check the recovered byte count against the directory entry. Treat the result according to the original file’s format, whether that is XML, a picture or another payload.',
    part1b:'The end record stores the comment length. Read exactly that many bytes so a comment containing a familiar byte pattern is not mistaken for another record.',
    part2a:'Build a directory of entries by name and local header offset. Duplicate names are possible, so a tool needs an explicit policy when a caller requests one by name.',
    part4b:'A streaming writer may learn the final sizes only after writing the entry. A data descriptor follows the payload in this case, and the central directory records the final sizes.'
  },
  png:{
    n0:'Verify the eight-byte signature before reading chunks. Each following chunk provides a length and a four-letter type, then its data and a check value.',
    n3:'Feed the combined IDAT data to a zlib decoder. For this non-interlaced image the output contains one filter byte plus the packed sample bytes for each row.',
    n4:'Reconstruct each byte using the row’s filter. The Up filter adds the corresponding byte in the prior row modulo 256. At the top edge the missing prior row is zero.',
    n5:'Interpret reconstructed samples according to color type and bit depth. An indexed image needs a palette lookup before the renderer can produce RGB output.',
    part1a:'PLTE stores RGB triples. An indexed sample selects an entry by its zero-based index. Several pixels can reuse the same palette color.',
    part1b:'For indexed color, transparency data can provide alpha values for palette entries. Entries past the provided alpha list are fully opaque.',
    part2b:'The zero-length IEND chunk terminates the PNG datastream. No additional image rows should be read after it.'
  },
  svg:{
    n0:'Read the root element and SVG namespace. Shape coordinates are in user units, which the renderer maps to the requested image size.',
    n2:'A group can move, rotate or scale its entire subtree. Compose parent and child transforms in order to locate a point in the viewport.',
    n4:'Apply the resolved fill to the interior and stroke to the outline. Their opacity and the element’s overall opacity determine how the shape composites over earlier elements.',
    n5:'The outer viewport supplies the final drawing area. A preserveAspectRatio setting can center the viewBox and leave unused space along one axis.',
    part1b:'Definitions hold reusable content such as markers, gradients and symbols. A shape elsewhere in the drawing can reference an ID in this section.',
    part2a:'Resolve presentation attributes, matching CSS selectors and inheritance. A child can use the fill inherited from its group while overriding its own stroke.',
    part4b:'Resolve the paint server by ID and interpolate between its color stops. Gradient units determine whether coordinates refer to the object bounds or the surrounding user space.'
  },
  epub:{
    n0:'An EPUB publication is a ZIP package containing the resources needed to open a book. Look up the container file to find its package document.',
    n1:'Read META-INF/container.xml and follow the rootfile full-path to the package document. Archives can organize publication resources under different directories.',
    n4:'Find the manifest item whose ID matches a spine itemref. Resolve its href relative to the package document and inspect its declared media type.',
    n5:'Parse the selected XHTML resource and follow its linked styles and images. A reflowable reader can repaginate the same text as font size or viewport changes.',
    part0b:'The first uncompressed entry identifies the file as application/epub+zip. Its exact contents let readers identify the archive before reading the rest of the publication.',
    part2a:'Read title, identifier and language from the package metadata. A bookshelf can display this information before opening a chapter.',
    part5b:'Resolve a linked stylesheet or image relative to the resource that references it. A stylesheet’s own relative URLs start from the stylesheet location.'
  },
  glb:{
    n0:'Read the magic value, version and total byte length. Each following chunk carries its own length and type. Chunk boundaries are aligned to four bytes.',
    n1:'The first chunk describes scene relationships and buffer ranges in JSON. Array indices tie nodes, meshes, accessors and buffer views together.',
    n2:'Compose the node’s transform with its ancestors. Separate nodes may point to a shared mesh, allowing the same geometry to appear in different positions.',
    n3:'A primitive groups attributes for a draw call. Its POSITION attribute identifies an accessor. Optional indices define the order in which the vertices are used.',
    n6:'Locate a vertex using the buffer view offset, accessor offset and vertex stride. A three-component floating-point position occupies 12 bytes before any interleaving.',
    part1b:'Start at the selected scene’s list of root node indices. Recursively traverse the children to collect visible mesh instances and their transforms.',
    part3a:'A material can select base color, texture, roughness and metallic factors. Coordinates used to look up a texture are supplied separately by vertex attributes.',
    part4b:'The component type describes the representation of one value. Combine it with a shape such as VEC3 and the accessor count to calculate how many values to read.'
  },
  wav:{
    n0:'The opening RIFF identifier, size and WAVE form type identify this container. Subsequent chunks have individual identifiers and payload sizes.',
    n2:'Read the encoding, channels, sample rate, byte rate, block alignment and bits per sample. The example uses uncompressed stereo PCM.',
    n3:'For interleaved stereo PCM the data contains one left sample followed by one right sample per frame. Use block alignment to move between adjacent frames.',
    n5:'Divide the payload size by the bytes per frame to count frames. At 48,000 frames per second, 96,000 complete frames occupy two seconds.',
    part1a:'Metadata may sit between recognized chunks. Skip unknown payloads using the declared size and the padding byte required for odd chunk sizes.',
    part2b:'Sample rate measures frames per second per channel. A stereo stream at 48 kHz carries 48,000 left samples and 48,000 right samples each second.',
    part4a:'At 16 bits per channel, two channels occupy four bytes per frame. Multiplying by 48,000 frames per second gives 192,000 bytes of sample data per second.'
  },
  mp4:{
    n0:'The file type box identifies a major brand and compatible brands. A player uses these declarations when deciding which file conventions it can interpret.',
    n2:'A moof box describes one fragment of a movie. It can contain track fragments for several tracks, with the encoded data usually carried in associated mdat boxes.',
    n3:'The track fragment header identifies the track and may define default sample properties. Track runs can override these defaults for individual samples.',
    n5:'Use the run’s resolved data offset and sample sizes to locate the encoded bytes. The media data box itself does not identify which track owns a byte range.',
    n6:'Provide the decoder with the codec configuration from initialization metadata and the samples in decode order. Presentation timestamps determine when to display the frames.',
    part1a:'The track supplies identity, time scale and sample description information through its child boxes. Each track fragment matches a track by ID.',
    part3b:'A base decode time sets the time of the first sample in the fragment using the track time scale. Sample durations advance the clock for later samples.',
    part4a:'A sample size can come from an individual run entry or a default. Summing preceding sizes locates a later sample in the same contiguous run.'
  },
  parquet:{
    n0:'For a conventional unencrypted Parquet file, read the closing PAR1 marker and the preceding four-byte metadata length. Seek backward by that length to read the footer.',
    n1:'The footer describes the schema and each row group’s column chunks. Use column paths and offsets to locate the data needed by a projection.',
    n3:'A chunk contains the pages for one leaf column in one row group. Its metadata records encodings, compression and byte ranges for the reader.',
    n5:'Decode the selected values into a column buffer. Definition levels describe missing values and repetition levels help reconstruct nested collections.',
    part1a:'A reliable maximum smaller than the query’s lower bound can eliminate a whole chunk. When statistics are missing or incompatible, read the candidate values.',
    part2b:'If a query uses only amount and date, a projection can skip unrelated customer names. Columns involved in filters may still need to be read.',
    part3a:'A dictionary page holds distinct values. Encoded data pages can store compact indices into this list. A reader also handles pages that switch to a different encoding.'
  },
  sqlite:{
    n0:'The file begins with the SQLite format header. Numbered pages organize schema records, table rows, indexes and other structures.',
    n2:'Read the schema row for the chosen table. Its rootpage field points to the table B-tree, and the SQL definition describes how to interpret the stored columns.',
    n3:'Seek to page number minus one multiplied by the page size. A small table can have a single leaf root. A larger table can begin with an interior page.',
    n4:'In a rowid table, the leaf cell encodes payload size and rowid as variable-length integers before its local record payload.',
    part1a:'The header encodes page size in two bytes. A stored value of one denotes 65,536 bytes. The size determines how page numbers map to file offsets.',
    part3a:'Compare the requested rowid with separator keys. Follow the selected child page number or the rightmost pointer to continue the search.',
    part4b:'A large record can store only part of its payload in the cell. Follow the linked overflow pages until the complete declared payload has been collected.'
  },
  csv:{
    n0:'Choose the text encoding and delimiter before parsing. A byte-order mark at the front of a UTF-8 file can otherwise become part of the first column name.',
    n2:'Track whether the parser is inside a quoted field. A comma outside quotes starts the next field, while a comma inside quotes contributes to the current value.',
    n3:'Inside a quoted field, two consecutive quotation marks represent one literal quotation mark. Remove the enclosing quotes while keeping the escaped character.',
    n5:'Associate values by column position and check field counts. Decide explicitly how the importer handles a missing column, an empty string and a null marker.',
    part1b:'When the first record supplies headings, preserve their order and detect duplicate names before converting rows to keyed objects.',
    part2a:'The value Red, blue is one field when enclosed in quotes. A quoted value can also include a line break without terminating the surrounding record.',
    part4b:'An external schema can declare date formats, required fields and numeric types. Treat an identifier such as 0012 as a string if leading zeros are meaningful.'
  },
  json:{
    n0:'Decode the incoming bytes as UTF-8. A parser consumes one serialized value plus optional surrounding whitespace and reports incomplete or trailing data.',
    n1:'Recognize strings, numbers, structural punctuation and the literal values true, false and null. Quotes and escape sequences determine where each string ends.',
    n4:'Read the first element in the items array as an object. Access the product and quantity by key, independent of the order in which those keys appear.',
    n5:'The example uses a JSON number for the quantity. A schema can additionally require a positive integer and reject fractional or negative amounts.',
    part2a:'The order identifier contains a letter and digits, so it remains a string. Treat it as an opaque key when joining the order to related records.',
    part3b:'Array position one is the second element. Preserve its order when displaying line items, and validate it independently from the first item.',
    part4a:'Decode the quoted text and any escapes to obtain Pen. A consumer can distinguish this product name from a missing property or an explicit null value.'
  }
}
export function addFormatNotes(d){
  if(!Object.hasOwn(guides,d.templateId))return
  const notes=guides[d.templateId]
  for(const n of d.model.nodes)if(n.notes===undefined&&Object.hasOwn(notes,n.id))n.notes=notes[n.id]
}
