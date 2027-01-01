// Small static server for the tests. `files` lets a test swap a file's content, `down` cuts the connection.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const types = {html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json'};

export async function serve() {
  const state = {files: {}, down: false, broken: null};
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html';
    if (state.down || (state.broken && path === state.broken)) return req.socket.destroy();
    try {
      const body = state.files[path] ?? await readFile(new URL(path, root));
      res.writeHead(200, {'content-type': types[path.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store'}).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return Object.assign(state, {url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); }});
}
