import { installation } from "./packages.mjs";
// Run from the profile repository. Arguments are local project checkouts.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { FAMILY, HUB, render, esc, faviconSvg } from "./kit.mjs";
const read = path => readFileSync(path,"utf8").replaceAll("\r\n","\n");
const check = process.argv.includes("--check-profile");
function emit(path,content){
  content=content.replaceAll("\r\n","\n");
  if(existsSync(path) && read(path)===content) return;
  if(check) throw new Error(path+" differs from the site kit");
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,content);
}
const readme = read("README.md");
let next = readme.replace(/\[Open source directory\]\([^)]+\)/,"[Open source directory]("+HUB.url+")");
for(const p of FAMILY){
  const lines=next.split("\n");
  const repo="https://github.com/"+p.repo;
  const project=p.privateRepo ? HUB.url+"#"+p.id : repo;
  const i=lines.findIndex(s=>s.startsWith("| [") && [repo,project].some(url=>s.includes("]("+url+") |")));
  if(i<0) throw new Error("Missing profile row: "+p.repo);
  const cells=lines[i].split("|");
  cells[1]=" ["+(p.id==="asof"?p.repo.split("/")[1]:p.name)+"]("+project+") ";
  cells[2]=" "+p.detail+" ";
  cells[3]=cells[3].replace(/\]\(https:\/\/[^)]+\)/,"]("+p.url+")");
  lines[i]=cells.join("|");
  next=lines.join("\n");
}
if(!next.includes("[Open source directory]("+HUB.url+")")) throw new Error("Missing directory link");
const packages = FAMILY.map(installation).filter(Boolean);
const marker = /<!-- packages:start -->[\s\S]*?<!-- packages:end -->/;
if(!marker.test(next)) throw new Error("Missing profile installation table");
next = next.replace(marker, [
  "<!-- packages:start -->",
  "| Package | Registry | Install |",
  "| --- | --- | --- |",
  ...packages.map(p => "| "+p.name+" | "+p.badge+" | `"+p.command+"` |"),
  "<!-- packages:end -->"
].join("\n"));
emit("README.md",next);
for(const root of process.argv.slice(2).filter(x=>!x.startsWith("--"))){
  const folder=["web","site","ui"].find(d=>existsSync(join(root,d,"kit.json")));
  if(!folder){
    const path=join(root,"web/src/layouts/Taban.astro");
    const html=read(path);
    if(!html.includes("github.com/onerkoray/veri-korayoner")) throw Error("Unknown checkout");
    const links=FAMILY.filter(p=>p.id!=="veri").map(p=>'            <li><a href="'+p.url+'">'+esc(p.name)+'</a></li>').join("\n");
    const slot=/<!-- kd:directory -->[\s\S]*?<!-- \/kd:directory -->|<li><a href="https:\/\/asof.korayoner.dev\/">asof<\/a><\/li>\s*<li><a href="https:\/\/translationum.korayoner.dev\/">Translationum<\/a><\/li>/;
    if(!slot.test(html)) throw Error("Missing directory slot");
    emit(path,html.replace(slot,`<!-- kd:directory -->
        <li><a href="${HUB.url}" hreflang="en">{ing ? "Open source" : "Açık kaynak projeleri"}</a></li>
        <li><details><summary>{ing ? "More projects" : "Diğer projeler"}</summary>
          <ul>
${links}
          </ul>
        </details></li>
        <!-- /kd:directory -->`));
    emit(join(root,"brand/logo.svg"),faviconSvg(FAMILY.find(p=>p.id==="veri")));
    continue;
  }
  const site=join(root,folder),file=join(site,"kit.json"),c=JSON.parse(read(file));
  const p=FAMILY.find(x=>x.id===c.id);
  if(!p || c.repo!==p.repo) throw Error("Project mismatch: "+root);
  Object.assign(c,{tagline:p.line,licence:p.licence});
  if(c.name) c.name=p.name;
  if(c.url) c.url=p.url;
  emit(file,JSON.stringify(c,null,2)+"\n");
  for(const name of ["kit.mjs","kit.css"]) emit(join(root,"scripts/kit",name),read("site-kit/"+name));
  for(const [name,body] of Object.entries(render(site))) emit(join(site,name),body);
}
