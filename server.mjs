import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function resolveFilePath(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  const normalized = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.join(ROOT_DIR, normalized);

  if (candidate !== ROOT_DIR && !candidate.startsWith(ROOT_DIR + path.sep)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const indexPath = path.join(candidate, 'index.html');
    return fs.existsSync(indexPath) ? indexPath : null;
  }

  return fs.existsSync(candidate) && fs.statSync(candidate).isFile() ? candidate : null;
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const filePath = resolveFilePath(reqUrl.pathname);

  if (filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const totalSize = fs.statSync(filePath).size;
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
      let start;
      let end;
      let satisfiable = false;

      if (match && totalSize > 0) {
        const [, startStr, endStr] = match;
        if (startStr === '' && endStr !== '') {
          const suffixLength = Number(endStr);
          if (Number.isSafeInteger(suffixLength) && suffixLength > 0) {
            start = Math.max(0, totalSize - suffixLength);
            end = totalSize - 1;
            satisfiable = true;
          }
        } else if (startStr !== '' && endStr === '') {
          const parsedStart = Number(startStr);
          if (Number.isSafeInteger(parsedStart) && parsedStart < totalSize) {
            start = parsedStart;
            end = totalSize - 1;
            satisfiable = true;
          }
        } else if (startStr !== '' && endStr !== '') {
          const parsedStart = Number(startStr);
          const parsedEnd = Number(endStr);
          if (
            Number.isSafeInteger(parsedStart) &&
            Number.isSafeInteger(parsedEnd) &&
            parsedStart <= parsedEnd &&
            parsedStart < totalSize
          ) {
            start = parsedStart;
            end = Math.min(parsedEnd, totalSize - 1);
            satisfiable = true;
          }
        }
      }

      if (!satisfiable) {
        res.writeHead(416, {
          'Content-Range': `bytes */${totalSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        res.end('Range Not Satisfiable');
        return;
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${end}/${totalSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Cache-Control': 'no-cache',
      });
      if (method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': totalSize,
      'Cache-Control': 'no-cache',
    });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  const notFoundPath = path.join(ROOT_DIR, '404.html');
  if (fs.existsSync(notFoundPath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(notFoundPath).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, HOST, () => {
  console.log(`Sadaqah Apps static server running at http://${HOST}:${PORT}`);
});
