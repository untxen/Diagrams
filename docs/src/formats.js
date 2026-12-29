export function addFormats(register){
  const office='https://learn.microsoft.com/en-us/office/open-xml/'
  const word=office+'word/structure-of-a-wordprocessingml-document'
  const excel=office+'spreadsheet/structure-of-a-spreadsheetml-document'
  const ppt=office+'presentation/structure-of-a-presentationml-document'
  const series=[]
  function format(id,author,title,summary,link,path,build,other=[]){
    register(id,'File formats',author,title,summary,[[author+' · Format reference',link],...other],build,'architecture',{paths:[[title,path]]})
  }
  for(const [id,author,link,main,parts,detail] of [
    ['docx','Word · DOCX',word,'word/document.xml',[['Styles','styles.xml'],['Header','header1.xml'],['Image','media/image1.png']],'Find text and images'],
    ['xlsx','Excel · XLSX',excel,'xl/workbook.xml',[['Worksheets','worksheets/sheet1.xml'],['Shared strings','sharedStrings.xml'],['Cell styles','styles.xml']],'Resolve a cell'],
    ['pptx','PowerPoint · PPTX',ppt,'ppt/presentation.xml',[['Slide list','slides/slide1.xml'],['Slide master','slideMasters'],['Presentation data','presProps.xml']],'Render a slide']
  ]){
    const type=id.toUpperCase()
    format(id,author,'Inside '+(id==='xlsx'?'an ':'a ')+type+' file','Open a ZIP-based Office package and follow relationships to its main XML part. The names shown are conventional example paths. Consumers resolve the relationship targets.',link,'file rel main refs part0',({add,group,wire,lines})=>{
      group('package','Open XML package')
      group('resources','Related parts')
      add('file','store','Example.'+id,0,1,'','ZIP container')
      add('types','class','Content types',1,0,'package','[Content_Types].xml','Part MIME types')
      add('rel','class','Root relationships',1,1,'package','_rels/.rels','Find officeDocument')
      add('main','system','Main part',2,1,'package',main,'','Start here after resolving the officeDocument relationship. XML elements refer to other parts by relationship ID. Each source part has its own set of relationships.')
      add('refs','component','Part relationships',3,1,'package','_rels/*.rels','ID to target path')
      parts.forEach(([label,path],i)=>{
        add('part'+i,i===2&&id==='docx'?'bucket':'class',label,4.3,i,'resources',path)
        wire('refs','part'+i,'Target '+(i+1))
      })
      lines(['file','types','Inspect'],['file','rel','Open'],['rel','main','Target'],['main','refs','Resolve ID'])
    })
    series.push([[id,'Package'],[id+'-detail',detail]])
  }
  format('docx-detail','Word · DOCX','Paragraphs, runs and pictures','Find a paragraph and its formatted runs. A drawing references an image by relationship ID. Its bytes live in a separate package part.',word,'doc p run drawing rel image',({add,lines})=>{
    add('doc','class','Document body',0,1,'','word/document.xml','w:body')
    add('p','class','Paragraph',1,1,'','w:p','Block of content')
    add('style','class','Paragraph style',1,0,'','word/styles.xml','Heading1')
    add('run','class','Run',2,1,'','w:r','Shared formatting',
      'A visible sentence can span several runs. Each run can include text or drawings and may override text formatting. Text extraction needs to preserve paragraph breaks and whitespace.')
    add('text','class','Text',2,0,'','w:t','Quarterly report')
    add('drawing','class','Drawing',3,1,'','w:drawing','r:embed = rId7')
    add('rel','component','Relationship',4,1,'','document.xml.rels','rId7 → media/image1.png')
    add('image','store','Picture bytes',5,1,'','word/media','image1.png')
    lines(['doc','p','Contains'],['p','style','Style ID'],['p','run','Contains'],['run','text','Characters'],
      ['run','drawing','Inline object'],['drawing','rel','Reference'],['rel','image','Resolve'])
  })
  format('xlsx-detail','Excel · XLSX','Cell values, styles and formulas','A1 references shared string 2, B1 contains 12 and C1 doubles B1. Cell values, display formats and formula results are separate.',excel,'sheet row a sst string',({add,group,lines})=>{
    group('sheetdata','xl/worksheets/sheet1.xml')
    add('sheet','class','Worksheet',0,1,'sheetdata','sheetData')
    add('row','class','Row 1',1,1,'sheetdata','row r="1"')
    add('a','class','Cell A1',2,0,'sheetdata','Shared string','t="s" · v = 2',
      'The stored value 2 is a zero-based index into xl/sharedStrings.xml. It selects the third string. A workbook can also store inline strings directly in the worksheet.')
    add('b','class','Cell B1',2,1,'sheetdata','Number','v = 12')
    add('c','class','Cell C1',2,2,'sheetdata','Formula','f = B1*2 · v = 24',
      'The formula expression and its cached result are distinct. A file reader can encounter a stale or missing cached result. A spreadsheet engine can recalculate it from dependencies.')
    add('sst','store','Shared strings',3.3,0,'','xl/sharedStrings.xml')
    add('string','step','Third string',4.3,0,'','Example','Books')
    add('format','store','Cell formats',3.3,1,'','xl/styles.xml','Number format')
    add('eval','component','Calculation',3.3,2,'','Formula engine','12 × 2')
    add('value','client','Displayed result',4.3,2,'','C1','24')
    lines(['sheet','row','Contains'],['row','a','A1'],['row','b','B1'],['row','c','C1'],['a','sst','Index 2'],
      ['sst','string','Lookup'],['b','format','Style index'],['b','c','Input'],['c','eval','Evaluate'],['eval','value','Result'])
  },[['Microsoft · Shared strings',office+'spreadsheet/working-with-the-shared-string-table']])
  format('pptx-detail','PowerPoint · PPTX','Slide layout and theme','Resolve a slide ID, its layout and master. Shape properties can override inherited values. Images are referenced by slide relationships.',ppt,'deck slide layout master theme',({add,lines})=>{
    add('deck','class','Slide ID list',0,0,'','presentation.xml','Display order')
    add('slide','class','Slide',1,0,'','slide1.xml','Shape tree')
    add('layout','class','Slide layout',2,0,'','slideLayout1.xml','Placeholders')
    add('master','class','Slide master',3,0,'','slideMaster1.xml','Shared defaults')
    add('theme','class','Theme',4,0,'','theme1.xml','Colors and fonts')
    add('shape','component','Picture shape',1,1,'','p:pic','Position and crop')
    add('image','store','Media part',2,1,'','ppt/media','image1.png')
    add('render','client','Rendered slide',3,1,'','Presentation view')
    lines(['deck','slide','rId'],['slide','layout','Based on'],['layout','master','Inherits'],['master','theme','Uses'],
      ['slide','shape','Contains'],['shape','image','r:embed'],['image','render','Pixels'],['master','render','Defaults'])
  })
  // Reading order for a concrete file. Linked parts and optional fields branch off the main walk.
  function inspect(id,author,title,summary,reference,records,links,parts,notes){
    const path=records.map((_,i)=>'n'+i).join(' ')
    format(id,author,title,summary,reference,path,({add,wire})=>{
      records.forEach(([label,tech,type='class'],i)=>{
        add('n'+i,type,label,i,0,'',tech,'',notes[i]||'')
        if(i)wire('n'+(i-1),'n'+i,links[i-1])
      })
      for(const [i,y,label,tech,relation,type='class'] of parts)addPart(i,y,label,tech,relation,type)
      function addPart(i,y,label,tech,relation,type){
        const id='part'+i+(y>0?'b':'a')
        add(id,type,label,i,y,'',tech)
        wire('n'+i,id,relation)
      }
    })
  }
  inspect('pdf','PDF','Locate and render a PDF page','Walk backward from the end of a PDF to its cross-reference data. Resolve the catalog, page tree and the content stream for a selected page.','https://pdfa.org/resource/iso-32000-2/',
    [['File tail','%%EOF','store'],['startxref','Byte offset'],['Cross-reference','Table or stream'],['Document catalog','/Root'],['Page tree','/Pages'],['Page','/Page'],['Drawing commands','/Contents','component']],
    ['Locate','Seek','Resolve root','Follow','Select leaf','Decode'],
    [[2,-1,'Object offsets','Indirect references','Lookup','store'],[3,1,'Outlines','Bookmarks','Optional'],[5,1,'Resources','Fonts and images','Resolve'],[6,-1,'Rendered page','Text and pixels','Paint','client']],
    {2:'A classic PDF uses a cross-reference table with a trailer. A cross-reference stream can combine these roles. Incremental updates may link back to earlier sections.',5:'A page references content streams and resources. A content stream can place text by referring to a named font and positioning individual glyphs. Reading order can differ from drawing order.'})
  inspect('zip','ZIP','Find a file inside a ZIP archive','Locate one named entry without extracting the entire archive. This is the classic single-volume layout. ZIP64 adds larger size and offset fields.','https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT',
    [['Archive tail','ZIP','store'],['Directory end','EOCD'],['Central directory','Entry metadata','store'],['Local header','Entry offset'],['Compressed bytes','File payload','store'],['Extracted file','Original content','client']],
    ['Locate','Seek','Select entry','Read length','Decompress'],
    [[1,1,'Archive comment','Optional','Length'],[2,-1,'File names','Entry index','Lookup'],[4,1,'Data descriptor','Optional sizes','May follow']],
    {2:'The central directory lists names, compression methods, sizes and offsets to the local file headers. Use the selected record to find the stored payload.',4:'A ZIP entry can be stored uncompressed or use a supported method such as Deflate. The archive is a container, independent of the file formats inside it.'})
  inspect('png','PNG','Decode a PNG image','Follow an ordinary non-interlaced image from its signature through compressed scanlines to pixels.','https://www.w3.org/TR/png-3/',
    [['Signature','8 bytes','store'],['IHDR','Dimensions and type'],['IDAT chunks','Compressed data'],['Inflate','zlib stream','component'],['Undo filters','Per scanline','component'],['Pixels','Color samples','client']],
    ['Validate','Find data','Concatenate','Rows','Reconstruct'],
    [[1,-1,'PLTE','Palette','Indexed color'],[1,1,'tRNS','Transparency','Optional'],[2,1,'IEND','End of image','Last chunk']],
    {1:'The header defines width, height, bit depth, color type and interlacing. Color type determines the sample channels and whether a palette is required.',2:'IDAT chunk boundaries need not line up with rows. Concatenate their data fields before decompressing. Each reconstructed row uses the filter type stored with that row.'})
  inspect('svg','SVG','Render an SVG drawing','Parse an XML scene and resolve references to shared shapes and paint definitions. This is also the vector format used by the diagram exporter.','https://www.w3.org/TR/SVG2/struct.html',
    [['SVG document','XML','store'],['Root svg','viewBox'],['Group','g transform'],['Path','d commands'],['Paint','Fill and stroke','component'],['Viewport','Vector output','client']],
    ['Parse','Traverse','Transform','Geometry','Draw'],
    [[1,1,'Definitions','defs','Reusable'],[2,-1,'CSS rules','Inherited styles','Style'],[4,1,'Gradient','url(#paint)','Reference']],
    {1:'The viewBox maps a rectangle in user coordinates to the viewport. Nested transforms map local coordinates into that space.',3:'Path data can describe lines and curves. For example, M moves to a point and C draws a cubic Bézier segment. Repainting at a different scale uses the same geometry.'})
  inspect('epub','EPUB','Open an EPUB chapter','Find the publication package inside a ZIP container, look up the reading order and display one chapter.','https://www.w3.org/TR/epub-33/',
    [['Book file','EPUB · ZIP','store'],['container.xml','META-INF'],['Package document','OPF'],['Spine','Ordered itemrefs'],['Manifest item','Resource path'],['Chapter','XHTML','client']],
    ['Open','Rootfile','Read order','Resolve ID','Load'],
    [[0,1,'mimetype','application/epub+zip','Identify'],[2,-1,'Metadata','Title and language','Describe'],[5,1,'CSS and images','Linked assets','Load']],
    {2:'The package document includes metadata, a manifest of resources and the spine. File order inside the ZIP does not determine chapter order.',3:'Follow each itemref to its matching manifest entry. The entry supplies an href and media type for the resource.'})
  inspect('glb','glTF · GLB','Load a 3D mesh','Resolve vertex positions in a binary glTF file. The JSON chunk describes the scene and the optional BIN chunk stores binary payloads.','https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html',
    [['GLB header','Magic and version','store'],['JSON chunk','glTF scene'],['Node','Transform'],['Mesh primitive','POSITION attribute'],['Accessor','Count and type'],['Buffer view','Range and stride'],['Vertex bytes','BIN chunk','store']],
    ['Read','Traverse','Mesh','Index','Resolve','Slice'],
    [[1,1,'Scene roots','Node indices','References'],[3,-1,'Material','PBR parameters','Uses'],[4,1,'Component type','Example FLOAT','Decode']],
    {4:'A POSITION accessor can describe a sequence of VEC3 values. The component type describes each number and count gives the number of vertices.',5:'Combine the buffer view byte offset with the accessor offset. Use byteStride for interleaved data. A buffer view can cover more than one attribute.'})
  inspect('wav','WAV','Read PCM audio samples','Find the format and data chunks of a RIFF WAVE file. The example uses stereo, 16-bit integer PCM.','https://learn.microsoft.com/en-us/windows/win32/xaudio2/resource-interchange-file-format--riff-',
    [['RIFF header','WAVE form','store'],['Chunk reader','ID and size','component'],['Format chunk','fmt · PCM'],['Data chunk','Interleaved samples'],['Sample frame','Left and right'],['Audio buffer','PCM frames','queue']],
    ['Enumerate','Find fmt','Interpret','4 bytes','Append'],
    [[1,-1,'Extra chunks','Metadata','Skip by size'],[2,1,'Sample rate','48,000 Hz','Timing'],[4,-1,'Channel size','16 bits each','Unpack']],
    {1:'A RIFF reader scans chunks by ID and length and respects alignment padding. Audio data does not always start at a fixed offset.',4:'Two 16-bit channels occupy four bytes per frame. At 48,000 frames per second, one second contains 192,000 bytes of PCM payload before the container overhead.'})
  inspect('mp4','MP4','Play fragmented MP4','Read an initialization segment, then interpret a movie fragment and decode media samples. This example follows the fragmented streaming layout.','https://www.w3.org/TR/mse-byte-stream-format-isobmff/',
    [['File type','ftyp'],['Movie metadata','moov'],['Movie fragment','moof'],['Track fragment','traf'],['Track run','trun'],['Media bytes','mdat','store'],['Decoder','Video or audio','component']],
    ['Initialize','Next fragment','Select track','Read entries','Locate samples','Decode'],
    [[1,-1,'Track metadata','trak','Codec setup'],[3,1,'Decode time','tfdt','Start time'],[4,-1,'Sample sizes','Run entries','Lengths']],
    {1:'The initialization segment supplies track descriptions and decoder configuration. MP4 is a container that can hold different codecs.',4:'The sample runs describe where to find encoded samples and how to time them. Some fields can inherit defaults. A fragment can contain several tracks and data boxes.'})
  inspect('parquet','Parquet','Read selected columns','Open the footer, locate row groups and read only the required column chunks for an analytics query.','https://parquet.apache.org/docs/file-format/',
    [['File tail','Length and PAR1','store'],['File metadata','Schema and offsets'],['Row group','Horizontal slice'],['Column chunk','One column'],['Data pages','Encoded values'],['Column vector','Query engine','component']],
    ['Seek footer','Select','Project','Read','Decode'],
    [[1,-1,'Statistics','Optional min and max','Prune'],[2,1,'Other columns','Unneeded fields','Skip'],[3,-1,'Dictionary page','Optional encoding','Resolve IDs']],
    {2:'A row group contains a column chunk for each leaf column. Available statistics can help an engine skip groups that cannot satisfy a predicate.',4:'A page applies an encoding and may be compressed. For nested data, definition and repetition levels describe how decoded values map back into records.'})
  inspect('sqlite','SQLite','Look up a database row','Find an ordinary rowid table in the schema and descend its B-tree to retrieve one record. This example omits the write-ahead log.','https://www.sqlite.org/fileformat2.html',
    [['Database file','SQLite 3','store'],['Page 1','Header and schema'],['sqlite_schema','Table definition'],['Root page','Table B-tree'],['Leaf cell','Row ID and payload'],['Record','Header and values']],
    ['Open','Read','Root number','Descend','Decode'],
    [[1,-1,'Page size','Header field','Read'],[3,-1,'Interior page','Child links','If present'],[4,1,'Overflow pages','Long payload','Follow','store']],
    {1:'The first page begins with a 100-byte database header. Its B-tree stores the schema table. Other pages can hold table data, indexes, free space and overflow data.',5:'A record starts with a header containing serial type codes. Those codes determine each field’s storage class and byte length.'})
  inspect('csv','CSV','Parse a quoted CSV record','Read a header and fields that contain embedded commas or line breaks. The example follows the common RFC 4180 conventions.','https://www.rfc-editor.org/rfc/rfc4180',
    [['Text file','CSV','store'],['Record parser','Quote state','component'],['Field parser','Delimiters','component'],['Unescape','Doubled quotes','component'],['Row values','Strings'],['Table','Mapped columns','client']],
    ['Decode','Record','Fields','Values','Map'],
    [[1,1,'Header row','Optional names','Identify'],[2,-1,'Quoted field','"Red, blue"','Keep comma'],[4,1,'Schema','Optional types','Convert']],
    {1:'A newline inside a quoted field is part of that field. Splitting the file on every newline loses record boundaries.',4:'The format does not define spreadsheet date or numeric types. A reader can use an external schema to preserve leading zeroes in identifiers and handle dates explicitly.'})
  inspect('json','JSON','Parse a JSON document','Follow an example order document into a tree of objects, arrays and primitive values. The application adds its own validation rules.','https://www.rfc-editor.org/rfc/rfc8259',
    [['UTF-8 text','JSON','store'],['Token reader','Strings and numbers','component'],['Root object','Order'],['items array','Ordered values'],['Item object','Index 0'],['Quantity','Number 2']],
    ['Decode','Parse','Property','Select','Field'],
    [[2,-1,'Order ID','String "A42"','Property'],[3,1,'Second item','Index 1','Select'],[4,-1,'Product','String "Pen"','Field']],
    {2:'An object maps names to JSON values. Use unique member names for interoperability. Applications can require specific fields and value ranges with a separate schema.',3:'An array preserves order. JSON allows different value types in one array. A business schema can require a consistent object structure.'})
  return series
}
