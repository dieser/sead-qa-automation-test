'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { handle } = require('./src/routes');

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

function createServer() {
  return http.createServer(async (req, res) => {
    try {
      if (req.url.startsWith('/api/')) return await handle(req, res);

      const rel = req.url === '/' ? '/index.html' : req.url.split('?')[0];
      const file = path.join(__dirname, 'public', rel);
      if (!file.startsWith(path.join(__dirname, 'public'))) {
        res.writeHead(403).end('forbidden');
        return;
      }
      const data = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain' });
      res.end(data);
    } catch (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
  });
}

if (require.main === module) {
  const port = process.env.PORT || 3002;
  createServer().listen(port, () => {
    console.log(`Meridian Pharmacy running at http://localhost:${port}`);
  });
}

module.exports = { createServer };
