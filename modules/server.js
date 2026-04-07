const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;

const MIME = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.json': 'application/json',
};

const server = http.createServer((req, res) => {
    // Simple CORS
    res.setHeader('Access-Control-Allow-Origin', '*');

    let url = req.url.split('?')[0];

    // Normalize path: ignore /modules/ prefix if it's there
    if (url.startsWith('/modules/')) {
        url = url.substring(8);
    }

    let filePath;
    if (url.startsWith('/sdk/')) {
        filePath = path.join(__dirname, '..', 'sdk', url.substring(5));
    } else {
        filePath = path.join(__dirname, url);
    }

    // Handle directory root
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
    }

    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end('404 Not Found');
            return;
        }
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
        res.end(data);
    });
});

server.listen(PORT, () => {
    console.log(`\n🚀 CMOS Frontend Portal (Port 3001)`);
    console.log(`📂 Serving: ${__dirname}`);
    console.log(`� Module: http://localhost:3001/passwords_mfa_biometrics_v1/module.html`);
});
