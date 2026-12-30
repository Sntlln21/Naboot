import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import './build.mjs';

const routes = new Map([
  ['/preview/', new URL('./dist/preview/index.html', import.meta.url)],
  ['/widget-preview/', new URL('./dist/widget-preview/index.html', import.meta.url)]
]);

createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }
  if (path === '/' || routes.has(path + '/')) {
    res.writeHead(302, {Location: path === '/' ? '/preview/' : path + '/'}).end();
    return;
  }
  if (!routes.has(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(routes.get(path));
    res.writeHead(200, {
      'Content-Type': 'text/html;charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500).end('Run node web-prototype/build.mjs to rebuild the preview.');
  }
}).listen(4361, '127.0.0.1', () => console.log('NABOOT: http://127.0.0.1:4361/preview/'));
