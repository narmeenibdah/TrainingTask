// Local preview only. Bind to loopback and serve files from this project.
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = __dirname;
http.createServer((req,res) => {
  const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const target = path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if (!target.startsWith(root+path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(target,(error,body) => {
    if (error) {res.writeHead(404); return res.end('Not found');}
    res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.png':'image/png'})[path.extname(target)]||'text/plain');
    res.end(body);
  });
}).listen(4173,'127.0.0.1',()=>console.log('Tech Point preview: http://127.0.0.1:4173'));
