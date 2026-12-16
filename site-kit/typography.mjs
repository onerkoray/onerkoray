// Run from the profile checkout. Keep the app-specific rules outside the markers.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const block = /\/\* kd:type \*\/[\s\S]+?\/\* \/kd:type \*\//;
const scale = readFileSync(new URL('kit.css', import.meta.url),'utf8').replaceAll('\r\n','\n').match(block)?.[0];
if (!scale) throw Error('Missing type scale');
const args = process.argv.slice(2);
for (const root of args.filter(x => x !== '--write')) {
  const targets = ['public/header.css','tools/kit/kit.css','web/src/styles/taban.css','style.css','scripts/kit/kit.css','web/kit.css','site/kit.css','ui/kit.css'];
  let found = false;
  for (const file of targets) {
    const path = join(root,file);
    let text;
    try { text = readFileSync(path,'utf8'); }
    catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    if (!block.test(text)) continue;
    found = true;
    const next = text.replace(block,scale.replaceAll('\n',text.includes('\r\n') ? '\r\n' : '\n'));
    if (text === next) continue;
    if (args.includes('--write')) writeFileSync(path,next);
    else throw Error('Outdated type scale in '+path);
  }
  if (!found) throw Error('No type scale in '+root);
}
