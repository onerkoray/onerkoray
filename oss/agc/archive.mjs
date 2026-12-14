const files={
  annual_panel:"08d8938f162eb9d1df790bfc1384dcbb5c1ae90bc9f7f639ec1e165ea8e666bb",
  geo_edges:"818c9068d92054a1b63404d4e2fd7f5189483a0d38a94b4c817ea5ff274d79a2",
  world_lines:"5ad8023ddf46348e929b8664af5f535c29fbaf8073548155cdd4c35eea3c0c76",
  atlas_series:"093dfe7ce16be5d5c88ffe278f69538b3983e3d7606578aaa8d6405eec526e62"
};

// Only these four exact CSVs are accepted. None has multiline fields.
export function csv(text){
  function split(line){
    const fields=[];
    let word="",quoted=false;
    for(let i=0;i<line.length;i++){
      const c=line[i];
      if(c==='"'){
        if(quoted && line[i+1]==='"'){word+=c;i++;}
        else quoted=!quoted;
      }else if(c===","&&!quoted){fields.push(word);word="";}
      else word+=c;
    }
    return [...fields,word];
  }
  const [first,...lines]=text.trimEnd().split(/\r?\n/);
  const keys=split(first);
  return lines.map(line=>{
    const values=split(line);
    if(values.length!==keys.length)throw Error("Columns");
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
  });
}
export async function openArchive(file){
  if(file.size>40000000)throw Error("Size");
  const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);
  const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
  const end=bytes.length-22;
  if(u32(end)!==0x06054b50||u16(end+10)>1000)throw Error("Directory");
  const decoder=new TextDecoder(),result={};
  let pos=u32(end+16);
  for(let i=0;i<u16(end+10);i++){
    if(u32(pos)!==0x02014b50)throw Error("Entry");
    const len=u16(pos+28),offset=u32(pos+42),size=u32(pos+20);
    const path=decoder.decode(bytes.subarray(pos+46,pos+46+len));
    const key=path.match(/(?:^|\/)research\/([a-z_]+)\.csv$/)?.[1];
    const method=u16(pos+10);
    pos+=46+len+u16(pos+30)+u16(pos+32);
    if(!Object.hasOwn(files,key))continue;
    if(Object.hasOwn(result,key)||size>250000||method!==8||u32(offset)!==0x04034b50)throw Error("Unexpected file");
    const start=offset+30+u16(offset+26)+u16(offset+28);
    const reader=new Blob([bytes.subarray(start,start+size)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const chunks=[];
    let length=0;
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      length+=value.length;
      if(length>250000){await reader.cancel();throw Error("Length");}
      chunks.push(value);
    }
    const buf=await new Blob(chunks).arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buf)),x=>x.toString(16).padStart(2,"0")).join("");
    if(digest!==files[key])throw Error("Digest");
    result[key]=csv(decoder.decode(buf));
  }
  if(Object.keys(result).length!==4)throw Error("Incomplete archive");
  return result;
}

export function changes(edges,a,b){
  const pairs=year=>new Map(edges.filter(x=>+x.edition===year).map(x=>[[x.a,x.b].sort().join("|"),x]));
  const first=pairs(a),last=pairs(b);
  return [...new Set([...first.keys(),...last.keys()])].map(k=>({
    ...(last.get(k)||first.get(k)),state:!first.has(k)?"B only":!last.has(k)?"A only":"Both"
  }));
}
