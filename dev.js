const http = require('http');
const fs = require('fs');
const path = require('path');
const webpack = require('webpack');
const config = require('./webpack.config.js');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
const distDir = path.resolve(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const compiler = webpack(config);
const watching = compiler.watch({ ignored: /node_modules/ }, (err, stats) => {
  if (err) {
    console.error('[dev] build error:', err);
    return;
  }
  if (stats && stats.hasErrors()) {
    console.error(stats.toString({ colors: true, all: false, errors: true }));
    return;
  }
  const ms = stats ? stats.endTime - stats.startTime : 0;
  console.log(`[dev] built dist/ in ${ms}ms`);
});

const server = http.createServer((req, res) => {
  const rawPath = (req.url || '/').split('?')[0];
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const relPath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const filePath = path.resolve(distDir, relPath);
  if (filePath !== distDir && !filePath.startsWith(distDir + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Building...');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    });
  });
});

server.listen(port, host, () => {
  console.log(`[dev] http://localhost:${port}`);
  console.log('[dev] Watching src/ for changes... (Ctrl+C to stop)');
});

function shutdown() {
  watching.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 1000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
