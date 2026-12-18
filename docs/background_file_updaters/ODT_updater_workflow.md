# Native Maps — ODT updater workflow

**Handoff for future chats, 2026-12-16.** User maintains extensive multilingual Indigenous toponymy research in large ODT files, with images, original IPA and historical commentary. Preserve it. Do not convert the document to DOCX, rebuild from plaintext, or require Adobe. Use Python ZIP/XML surgery or a local updater for large/current files.

## Non-negotiable editorial rules
- **Indigenous name and its native-script form in bold. Conventional/colonial aliases in parentheses in regular weight.** Example: **Kereku Кереку** (Pavlodar, Павлодар) – coordinates; notes; source. Never accidentally bold the aliases. Preserve original Unicode and phonetic marks.
- Searchability of conventional names matters, but they are not primary map labels. Distinguish an ethnonym, country, lexical source, and historically attested name for the specific place. No invented reconstructions. Mark competing etymologies and uncertain language attribution. Retain source URLs and distinguish evidence from inference.
- Preserve original notes, IPA, allophonic rules, images, links, styles, heading hierarchy and existing text. Add corrections as attributed supplements unless explicitly requested to replace. Never regenerate author-supplied IPA or overwrite research with AI guesses.
- Check existing entries before adding. Match exact names and aliases with Unicode NFC/casefold plus geographical context; do not conflate homonyms. A question-mark placeholder can be updated carefully, but should not silently become a confirmed historical claim.
- One copy-paste terminal block or one downloadable updater and one command. No diff/pager. Original ODT untouched; new output name. Report modifications and any unresolved items.

## 1. Inspect actual document
ODT is a ZIP archive. Main research lives in `content.xml`. Other parts include `styles.xml`, `META-INF/manifest.xml`, pictures, etc. Inspect paragraph and span styles near the actual insertion location; style IDs vary by file. Use `lxml.etree` (or a namespace-aware standard library XML parser when appropriate), not regex replacing arbitrary raw XML text. Preserve namespace bindings and avoid pretty-printing or reformatting the whole document.

Find paragraphs by their logical text (including spans). ODF `text:s`, `text:tab`, `text:line-break` require special handling if matching whitespace precisely; `itertext()` is sufficient for many headings but not a complete ODF text renderer. Inspect surrounding sections and parent containers before inserting. Search headings and name aliases rather than assume page numbers.

**Verified in uploaded `Indigenous place names part 2.odt`:**
- Existing Windorah and Eromanga paragraphs have `text:style-name="P472"`.
- Their bold name spans use `T407`; regular parenthetical names and prose use `T396`.
- Jundah earlier paragraph uses P204 and plain text. Preserve that existing entry.
- Previous supplement was inserted after the existing Eromanga entry; output `Indigenous place names part 2 - Bandaiyan expanded.odt`. Ten research entries, nine map additions, one provisional Erounghoola withheld. Do not duplicate the supplement on a later run.
- Qazaqstan earlier workflow used heading `I.G. QAZAQSTAN` to `I.H. TÜRKMENISTAN`, and style IDs P102/T239/T240 reported in earlier chat. Verify those on the actual target document; never apply them globally. Earlier local updater named `sync_clean_qazaqstan_odt.py`; final alias-only updater not recovered verbatim.

## 2. Prepare shared research inventory
For map-driven expansion, query current `data/places.sqlite` and examine `data/gazetteers/*.json` and `data/sources/*.json`/`data/labels/*.json`. Current cached labels can have manual additions and removals not reflected in original PSD. Use the live curated inventory, NOT a stale national gazetteer that reintroduces withheld colonial names. Preserve exact map name and kind, location, sources, notes, alias, language and uncertainty. Native Maps should not include unverified Indigenous derivations by default.

Keep one JSON list of records for the map/ODT/PSD operations. Use JSON primitives, not Python repr of NumPy objects (`np.float64(...)` caused a real failure). Validate exact counts and expected rows. Keep links as real URL strings, not Markdown links inside a Python data literal.

## 3. Surgical ZIP/XML updater template
The following reusable Python template demonstrates the technique on the Bandaiyan document style. It is a new generic template, not the recovered original Qazaqstan script. Adapt record list, anchor, styles and paths to the actual document. It will not do any editing unless nonempty records are supplied. For current large files on the user's Mac, send a local updater; don't require repeated 100+ MB uploads. For a supplied accessible document, generate a new ODT directly when feasible. Signed documents require special care: editing invalidates signatures; stop rather than claim they remain valid.

```python
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
from lxml import etree as E
import copy, hashlib, os, tempfile, unicodedata

src = Path('Indigenous place names part 2.odt')
dst = src.with_name(src.stem + ' - updated.odt')
records = [ # populate with researched records before running
    # {'name':'...', 'alias':'...', 'notes':'...', 'source':'https://...'}
]
if not records: raise SystemExit('No records supplied')
if dst.exists(): raise SystemExit('Output exists: choose a new name')
T='urn:oasis:names:tc:opendocument:xmlns:text:1.0'
q=lambda local:f'{{{T}}}{local}'
text=lambda p:''.join(p.itertext())
fold=lambda s:unicodedata.normalize('NFC',s).casefold().strip()
parser=E.XMLParser(resolve_entities=False,no_network=True,remove_blank_text=False)
with ZipFile(src) as z:
    if any('signatures' in n.lower() for n in z.namelist()):
        raise SystemExit('Signed ODT: editing would invalidate signatures')
    if len(z.namelist())!=len(set(z.namelist())): raise SystemExit('Duplicate ZIP members')
    root=E.fromstring(z.read('content.xml'),parser)
    paras=list(root.iter(q('p')))
    anchors=[p for p in paras if text(p).startswith('Eromanga (Eromanga, QLD)')]
    if len(anchors)!=1: raise SystemExit('Expected one exact insertion anchor')
    anchor=anchors[0]
    # Verify style IDs from actual reference paragraph, not old memory.
    spans=list(anchor.iter(q('span')))
    if len(spans)<2 or anchor.get(q('style-name'))!='P472' or spans[0].get(q('style-name'))!='T407' or spans[1].get(q('style-name'))!='T396':
        raise SystemExit('Unexpected paragraph styling; inspect before editing')
    parent=anchor.getparent(); pos=parent.index(anchor)+1
    # This simple example checks bold primary spans across this document;
    # production matching should scope to region and handle homonyms/aliases.
    existing={fold(text(s)) for p in paras for s in p.iter(q('span')) if s.get(q('style-name'))=='T407'}
    added=[]; skipped=[]
    for r in records:
        name=r['name'].strip()
        if not name: raise ValueError('Empty name')
        if fold(name) in existing:
            skipped.append(name); continue # explicitly handle supplements separately
        p=E.Element(q('p'),{q('style-name'):'P472'})
        E.SubElement(p,q('span'),{q('style-name'):'T407'}).text=name
        alias=r.get('alias','').strip()
        body=(' ('+alias+')' if alias and alias!=name else '')+' – '+r['notes']
        if r.get('source'): body+=' Source: '+r['source']
        E.SubElement(p,q('span'),{q('style-name'):'T396'}).text=body
        parent.insert(pos,p);pos+=1;existing.add(fold(name));added.append(name)
    if not added: raise SystemExit(f'No changes; skipped {skipped}')
    updated=E.tostring(root,encoding='UTF-8',xml_declaration=True)
    E.fromstring(updated,parser)
    # Write temp beside output; only publish after validating.
    fd,tmp=tempfile.mkstemp(suffix='.odt',dir=dst.parent);os.close(fd)
    try:
        with ZipFile(tmp,'w') as out:
            mime=copy.copy(z.getinfo('mimetype'));mime.compress_type=ZIP_STORED;mime.extra=b''
            out.writestr(mime,z.read('mimetype'))
            for member in z.infolist():
                if member.filename=='mimetype':continue
                out.writestr(copy.copy(member),updated if member.filename=='content.xml' else z.read(member))
        with ZipFile(tmp) as out:
            assert out.testzip() is None
            assert out.infolist()[0].filename=='mimetype'
            assert out.getinfo('mimetype').compress_type==ZIP_STORED
            assert set(out.namelist())==set(z.namelist())
            E.fromstring(out.read('content.xml'),parser)
            for n in z.namelist():
                if n!='content.xml':
                    assert hashlib.sha256(z.read(n)).digest()==hashlib.sha256(out.read(n)).digest(),n
        os.replace(tmp,dst)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
print('Added:',added,'Skipped:',skipped,'Output:',dst)
```

For updating existing entries, target individual spans or append a regular-weight supplementary paragraph with source. Do not clone an entire paragraph containing an image, bookmark, hyperlink or unique XML ID. Preserve existing author text, and ensure aliases aren't inside a bold parent span or inherited bold paragraph style. Check effective style definitions in both `content.xml` automatic styles and `styles.xml`; use a verified regular-weight span. If needed create an explicit nonbold style (Western, Asian and complex-script weight normal) without changing shared styles. A global text replacement is unsafe.

## 4. Verification and handoff
- Validate XML, ZIP CRC and mimetype first/uncompressed; compare uncompressed SHA256 of every unchanged archive member. Original file preserved. Check expected new paragraph text, location, number and style assignments. Check duplicates and withheld names, and verify notes/sources preserved. Open in LibreOffice if available to visually verify weight, Unicode rendering and layout. Do not claim visual verification if only XML checked.
- Report actual output path, count, skipped/ambiguous names, and any uncertainties. Source research claims require citations; a coordinate source alone is not linguistic evidence. No fabricated IPA or sources.
- Keep document edits and map publishing independently reversible. PSD raster labels do not auto-ingest; persistent map config/gazetteer and cache must both be updated before `npm run db:import` (not forced ingest).

## 5. Future project: Computer, enhance!
User selected **`npm run enhance`**, not enrich, for the planned incremental notes/pronunciation workflow. It is not implemented yet. Start with clickable sidebar, then extract ODT records and match against map features; use persistent stable identities (name+kind+source+geography, not volatile row IDs alone), preserve original notes and IPA, use language-level pronunciation profiles for missing data, generate an accessible guide and distinguish phonemic / / vs phonetic [ ]. Queue ambiguous cases; don't invent allophones in poorly documented languages. Only process new/changed records using hashes. Keep metadata separate from generated label DB and fetch details on click to avoid loading an entire encyclopedia on startup. Audio later; text first.
