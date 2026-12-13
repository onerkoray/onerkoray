// Only the two audited R7 layouts are accepted. No generic ZIP extraction.
const packages = new Map([
  ['ae462d848c45d955bb367e2e176782389547130cf687fbb5263551c9daa65eba',['core','primap','swiid','worldbank']],
  ['441b98684e85d28cf882e8ea214ea211345d30c6d54b0a6f0e5240e076f20b9f',['weo']]
]);
const decoder = new TextDecoder();
async function archive(file) {
  if(file.size > 14000000) throw Error('Choose an original GIRD R7 ZIP.');
  const bytes = await file.arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b=>b.toString(16).padStart(2,'0')).join('');
  const parts = packages.get(hash);
  if(!parts) throw Error('Unknown archive. Choose the unmodified R7 main or IMF WEO ZIP.');
  const view = new DataView(bytes);
  const u16 = i=>view.getUint16(i,true), u32 = i=>view.getUint32(i,true);
  const entries = new Map();
  for(let i=u32(bytes.byteLength-6);u32(i)===0x02014b50;){
    const name = decoder.decode(new Uint8Array(bytes,i+46,u16(i+28)));
    const local = u32(i+42);
    const start = local+30+u16(local+26)+u16(local+28);
    entries.set(name,new Blob([new Uint8Array(bytes,start,u32(i+20))]));
    i+=46+u16(i+28)+u16(i+30)+u16(i+32);
  }
  const read = name => new Response(entries.get(name).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  return {parts,read};
}

// Metadata may contain quoted commas. The nine observation fields in R7 are unquoted.
function records(text){
  return text.trimEnd().split(/\r?\n/).slice(1).map(line=>
    line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.replace(/^"|"$/g,'').replaceAll('""','"')));
}
let pack, catalog, sources, policies, review, contexts, areas, index;
async function openFile(file){
  pack = await archive(file);
  catalog = new Map();
  sources = new Map();
  for(const part of pack.parts){
    for(const [id,,producer,unit] of records(await pack.read(part+'/series.csv')))
      catalog.set(id,{part,producer,unit});
    for(const [vid,,edition,date,track,sequence] of records(await pack.read(part+'/sources.csv')))
      sources.set(vid,{edition,date,track,seq:Number(sequence)});
  }
  areas = new Map(records(await pack.read('areas.csv')).map(([id,,kind])=>[id,kind]));
  policies = new Map(records(await pack.read('comparison.csv')).map(([id,policy,note])=>[id,{policy,note}]));
  const keys = rows=>new Map(rows.map(row=>[row.slice(0,4).join(','),row[4]]));
  review = keys(records(await pack.read('review.csv')));
  contexts = keys(pack.parts.includes('worldbank')?records(await pack.read('worldbank/pip_context.csv')):[]);
  return [...catalog.keys()].sort();
}
let cachedPart, raw;
async function chooseSeries(id){
  const meta = catalog.get(id);
  if(cachedPart!==meta.part){
    raw = await pack.read(meta.part+'/observations.csv');
    cachedPart = meta.part;
  }
  index = new Map();
  const prefix = '\n'+id+',';
  for(let i=raw.indexOf(prefix);i!==-1;i=raw.indexOf(prefix,i+prefix.length)){
    const end = raw.indexOf('\n',i+1);
    const [,area,code,year,vid,value,,,quality] = raw.slice(i+1,end<0?undefined:end).trimEnd().split(',');
    const src = sources.get(vid);
    const key = [id,area,year,vid].join(',');
    const group = src.track+' · '+code+' · '+areas.get(area)+' #'+area;
    if(!index.has(group)) index.set(group,new Map());
    const years = index.get(group);
    if(!years.has(year)) years.set(year,[]);
    const vintage = src.edition.match(/^ILO-\w+-(\d{4})/)?.[1] || src.date.slice(0,4);
    years.get(year).push({...src,value,quality,flag:review.get(key),context:contexts.get(key),
      projection:policies.get(id).policy==='vintage_screen' && +year>=+vintage});
  }
  return {...meta,...policies.get(id),groups:[...index.keys()].sort()};
}
let queue = Promise.resolve();
self.onmessage = ({data:{file,id,group,year}})=>{
  queue = queue.then(async()=>{
    if(file) return postMessage({series:await openFile(file)});
    if(id) return postMessage({meta:await chooseSeries(id)});
    const years = index.get(group);
    if(!year) return postMessage({years:[...years.keys()].sort((a,b)=>b-a)});
    postMessage({rows:years.get(year).sort((a,b)=>a.seq-b.seq)});
  }).catch(error=>postMessage({error:error.message}));
};
