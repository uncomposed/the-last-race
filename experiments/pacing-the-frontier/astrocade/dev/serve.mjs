// Serves astrocade/ with CORS open, so the sandboxed (opaque-origin) frame can load its modules, like Astrocade's own host.
import {createServer} from 'node:http'; import {readFile} from 'node:fs/promises'; import {join, extname, dirname, normalize} from 'node:path'; import {fileURLToPath} from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), T = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css'};
createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try { const b = await readFile(join(ROOT, p.endsWith('/') ? p + 'index.html' : p)); r.writeHead(200, {'Content-Type': T[extname(p)] || 'text/html', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store'}); r.end(b); }
  catch (e) { r.writeHead(404); r.end('no'); } }).listen(+process.env.PORT || 8766);
