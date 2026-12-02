const http = require('http');
const fs = require('fs');
const path = require('path');
const webpack = require('webpack');
const config = require('./webpack.config.js');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
const distFile = path.join(__dirname, 'dist', 'index.html');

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
  console.log(`[dev] built dist/index.html in ${ms}ms`);
});

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath !== '/' && urlPath !== '/index.html') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  fs.readFile(distFile, (err, data) => {
    if (err) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Building...');
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(data);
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
