// Writes each js, css and voice file's content stamp into index.html (js/run.js?v=1a2b3c4d).
// Run after changing any file in js/ or css/: npm run stamp. The tests fail if it was forgotten.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const hash = f => createHash('sha256').update(f.endsWith('.bin') ? readFileSync(new URL(f, root)) : readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
export const stamped = html => html.replace(/((?:src|href)=")((?:js|css|voice)\/[^"?]+)(?:\?v=[^"]*)?"/g, (_, a, f) => `${a}${f}?v=${hash(f)}"`);
export const readIndex = () => readFileSync(new URL('index.html', root), 'utf8');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const old = readIndex(), now = stamped(old);
  if (old !== now) writeFileSync(new URL('index.html', root), now);
  console.log(old === now ? 'Stamps already up to date' : 'Stamps updated in index.html');
}
