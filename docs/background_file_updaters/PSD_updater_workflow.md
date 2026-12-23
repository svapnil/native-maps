# Native Maps — PSD updater workflow

**Verified 2026-12-16 on Abhishek's Mac. Read this before proposing any PSD editing or ingestion commands.**

## Operating rules
- User is a linguist, not a developer. Give one complete copy-paste Terminal block, not a sequence of partial edits or instructions to rerun a long old command. Use `cd ~/Documents/native-maps`.
- No Adobe/Photoshop subscription or JSX. Preserve existing PSD and create a new named output. No Git diff or pager. No forced global ingestion.
- Keep original spellings, diacritics and native scripts. Use attested names only. Do not silently promote towns to cities or confuse lexical etymons with attested settlement names.
- Distinguish a PSD artwork edit from a Native Maps database edit. Raster label additions are independently movable layers, not editable text or automatically extracted labels.

## 1. Research and geometry
1. Check existing research ODT and database for names/aliases. Verify sources, coordinates, kind and uncertainty. Use a shared record inventory for PSD and web map.
2. Use the source configuration `data/sources/<slug>.json` and cached label file `data/labels/<slug>.json`. Control points are objects `{name,note,lat,lon}`; the extractor resolves their pixel coordinates by label name. The source report provides examples `Name @px,py`.
3. Fit longitude against x and Mercator y against pixel y independently using ordinary least squares. `mercY = log(tan(pi/4 + lat*pi/360))`. For placement invert each regression: `px=(lon-b)/a`, `py=(mercY-d)/c`. Check residuals and map bounds; regional mosaics may need a local fit. Note whether anchor is text center or marker center. Prefer exact marker locations when available; continental fits can leave coastal labels offshore.
4. For Bandaiyan, 13 anchors passed `npm run ingest -- check bandaiyan-indonesia`, yielding 101 extracted labels. The cached file exists after check. Do not globally rebuild: missing CelticLand PSD previously blocked it.

## 2. Read PSD metadata and locate exact style templates
Use `npm run psd:inspect -- "sources/<file>.psd"` redirected to a report if needed. Do not assume marker names are meaningful. The working solution identifies the actual marker by proximity to a known label, small raster dimensions and visibility (including hidden parent groups).

```js
const psd = readPsd(fs.readFileSync(input), {
  skipLayerImageData:true, skipCompositeImageData:true, skipThumbnail:true
});
function flatten(layers, hidden=false) {
  return (layers || []).flatMap(l => {
    const h=hidden || !!l.hidden;
    return [{...l,effectiveHidden:h}, ...flatten(l.children,h)];
  });
}
const layers=flatten(psd.children);
const ref=layers.find(l => (l.text?.text || l.name || '').trim().toLowerCase()==='mparntwe');
if (!ref) throw Error('Reference label missing');
const x=(ref.left+ref.right)/2, y=(ref.top+ref.bottom)/2;
console.table(layers.filter(l=>!l.text&&!l.children&&!l.effectiveHidden)
 .map(l=>({name:l.name,left:l.left,top:l.top,width:l.right-l.left,height:l.bottom-l.top,
 distance:Math.hypot((l.left+l.right)/2-x,(l.top+l.bottom)/2-y)}))
 .filter(l=>l.width>0&&l.height>0&&l.width<=25&&l.height<=25&&l.distance<40)
 .sort((a,b)=>a.distance-b.distance));
```

**Verified Bandaiyan template:** Mparntwe text center (4754.5,4009.5). Its actual marker is `Layer 5 copy 243`, left 4750, top 4017, width 7, height 6. NOT `village dot copy 53` (7×8), and NOT `smalltown dot` (10×10). Copy exact pixels, no resizing. The closest layer with `dot` in its name was wrong. User visually approved the final 7×6 marker version.

## 3. Render and export — working technique
- Node ESM, `ag-psd` and `@napi-rs/canvas`. Both were available in repo after `npm install --no-save --package-lock=false @napi-rs/canvas`. That install changed 21 installed packages; do not repeat unnecessarily. Prefer isolated tooling if dependency installation is needed again. Do not touch lockfile or package manifest without reason.
- **Mandatory:** initialize ag-psd canvas adapter BEFORE reading image data, even with `useImageData:true`. Otherwise `Canvas not initialized` error. Font paths below worked on user's machine; check existence, don't assume temporary files survive.
- Actual pixel rendering is essential: merely creating text layer metadata produced invisible text in past attempts. Output is raster, not editable text. Preserve the original and update the merged composite as well as the new layers. Append group to `psd.children` (top of stack in successful workflow).
- Use reference font size × transform scale; reference stroke size for white halo, black fill in this case. The canvas halo is an approximation of Photoshop effects. Inspect reference style if another map differs. Preserve approved label spacing; match measured glyph bounds if necessary.

### Reusable Terminal template
This combines the confirmed components into a single reusable script. The exact prior final operation replaced dots on the already successful Mparntwe-style text layers; the following rebuilds from the original to avoid duplicates. It has not been run as a consolidated block on the Mac. Adjust input, reference and rows per map, validate before writing. The coordinates below are the approved Bandaiyan batch's approximate map pixel anchors.

```bash
cd ~/Documents/native-maps
node --max-old-space-size=8192 --input-type=module <<'JS'
import fs from 'node:fs';
import {readPsd,writePsdBuffer,initializeCanvas} from 'ag-psd';
import {createCanvas,GlobalFonts} from '@napi-rs/canvas';
initializeCanvas(createCanvas,(w,h)=>createCanvas(w,h).getContext('2d').createImageData(w,h));
const input='sources/bandaiyan-indonesia (3) (10).psd';
const output='sources/bandaiyan-indonesia-expanded-mparntwe-v2.psd';
const preview='/tmp/bandaiyan-mparntwe-v2.png';
const rows=[['Windorah',5952.2,4267.4],['Jundah',6007.9,4179.0],['Boulia',5576.4,3892.2],['Quilpie',6172.8,4448.8],['Bedourie',5516.6,4107.9],['Thargomindah',6111.5,4659.9],['Cunnamulla',6366.3,4671.9],['Innamincka',5690,4621.9],['Tibooburra',5864.1,4883.4]];
const fontPath=['/tmp/bo-render/fonts/Roboto.ttf',process.env.HOME+'/Library/Fonts/Roboto-Regular.ttf','/Library/Fonts/Roboto-Regular.ttf'].find(p=>fs.existsSync(p));
if(!fontPath) throw Error('Locate Roboto font before continuing');
if(!GlobalFonts.registerFromPath(fontPath,'AtlasRoboto')) throw Error('Font registration failed');
if(fs.existsSync(output)) throw Error('Output already exists; choose a new filename');
console.log('Reading original PSD...');
const psd=readPsd(fs.readFileSync(input),{useImageData:true,skipThumbnail:true});
const flat=ls=>(ls||[]).flatMap(l=>[l,...flat(l.children)]);
const layers=flat(psd.children);
const ref=layers.find(l=>(l.text?.text||l.name||'').trim().toLowerCase()==='mparntwe');
const dot=layers.find(l=>l.name==='Layer 5 copy 243'&&l.left===4750&&l.top===4017&&l.imageData);
if(!ref||!dot||dot.imageData.width!==7||dot.imageData.height!==6) throw Error('Expected reference layers missing');
const style=ref.text?.styleRuns?.[0]?.style||ref.text?.style||{};
const tr=ref.text?.transform||[1,0,0,1,0,0];
const size=(style.fontSize||ref.text?.style?.fontSize||15)*(Math.hypot(tr[0],tr[1])||1);
const stroke=ref.effects?.stroke;
const outline=Array.isArray(stroke)?stroke.find(s=>s.enabled!==false):stroke;
const halo=Number(outline?.size?.value??outline?.size??1.5);
if(!Number.isFinite(size)||!Number.isFinite(halo)) throw Error('Invalid typography');
const dc=createCanvas(7,6), dx=dc.getContext('2d'), di=dx.createImageData(7,6);
di.data.set(dot.imageData.data);dx.putImageData(di,0,0);
const canvas=createCanvas(psd.width,psd.height),ctx=canvas.getContext('2d');
const base=ctx.createImageData(psd.width,psd.height);base.data.set(psd.imageData.data);ctx.putImageData(base,0,0);
const children=[];
for(const [name,x,y] of rows){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=psd.width||y<0||y>=psd.height)throw Error('Bad anchor '+name);
 const c=createCanvas(300,80),g=c.getContext('2d');
 g.font=`${size}px AtlasRoboto`;g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
 g.strokeStyle='#ffffff';g.lineWidth=2*halo;g.fillStyle='#000000';
 if(g.measureText(name).width>290)throw Error('Label too wide: '+name);
 g.strokeText(name,150,48);g.fillText(name,150,48);
 g.drawImage(dc,147,50); // exact original size; no scaling
 const left=Math.round(x-150),top=Math.round(y-53);
 ctx.drawImage(c,left,top);
 children.push({name,left,top,right:left+300,bottom:top+80,opacity:1,imageData:g.getImageData(0,0,300,80)});
 console.log('Added:',name);
}
psd.children.push({name:'Inland settlements - Mparntwe style',children});
psd.imageData=ctx.getImageData(0,0,psd.width,psd.height);
console.log('Writing PSD...');
fs.writeFileSync(output,writePsdBuffer(psd));
fs.writeFileSync(preview,canvas.toBuffer('image/png'));
console.log('SUCCESS:',output);
JS
if [ $? -eq 0 ]; then open /tmp/bandaiyan-mparntwe-v2.png; fi
```

The approved existing outputs are `sources/bandaiyan-indonesia-expanded-mparntwe.psd` and `/tmp/bandaiyan-mparntwe.png`. **No reason to rerun the example if those are already satisfactory.** Verify the actual layered PSD in a compatible editor if possible; the user visually confirmed the PNG, not a full editor round-trip. Check file size, layer counts, original dimensions, absence of duplicates and correct composite. Rewriting via ag-psd can drop unsupported Photoshop metadata; original is essential.

## 4. Native Maps synchronization (separate from PSD rendering)
- Existing repo: `~/Documents/native-maps`. `npm run db:import` invokes `scripts/import-labels.mjs`, reads **data/labels/*.json** (top-level `labels`), not raw gazetteers. For additions persist to the correct gazetteer (`records`) or PSD config (`extraLabels`) AND cache. Back up all affected files and SQLite via backup API. Import then query exact names/kinds/coords.
- Bandaiyan additions were persisted in `data/sources/bandaiyan-indonesia.json` extraLabels and `data/labels/bandaiyan-indonesia.json`. Record shape: `{name,kind,lat,lon,px,py,notes,style:{font:'Roboto-Regular',size:15,color:[0,0,0]},anchor:'manual-geographic'}`. Native Maps already imported nine records successfully, total 12623. Erounghoola was withheld as provisional. Do not add again.
- For new PSD sources: `npm run ingest -- add "sources/file.psd" --slug slug`, classify TODO kinds and add distributed controlPoints, `npm run ingest -- check slug` (extracts cache and validates scratch DB), then `npm run db:import`. Never `build --force` by default. Raster additions won't auto-extract; don't re-register a revised PSD blindly or drop persistent extraLabels. Preserve manual corrections.
- Frontend `src/labels.js`: `PLACE_PRIORITY` exact full name keys; `{priority:0,early:true}` for town visibility without city promotion. `MAJOR_WATER_ZOOMS` accepts complete label or Latin first line, zoom groups 3,4,5. Ordinary water minzoom 7. Frontend only changes use `node --check src/labels.js` and targeted grep, not DB import. No Git diff/pager.
- For generated Python rows, convert NumPy scalars to built-in float or use JSON; `np.float64(...)` in emitted literals caused an actual NameError. Syntax compile alone cannot detect that. Run a dry test when possible.
