'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const routes = new Map([
  ['/index.html', 'text/html'], ['/style.css', 'text/css'],
  ['/tide.js', 'text/javascript'], ['/player.js', 'text/javascript']
]);
const server = http.createServer((req, res) => {
  let file = req.url.split('?')[0];
  if (file === '/') file = '/index.html';
  if (!routes.has(file)) return res.writeHead(404).end();
  fs.readFile(path.join(__dirname, file), (error, bytes) => {
    if (error) return res.writeHead(500).end();
    res.writeHead(200, { 'Content-Type': routes.get(file) + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(bytes);
  });
});
server.listen(Number(process.argv[2] || 8080), '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${server.address().port}/`);
});
