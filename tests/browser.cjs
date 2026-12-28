const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(process.env.SITE_ROOT || path.join(__dirname, '../site'));
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.mp3':'audio/mpeg', '.ico':'image/x-icon'};

function serve(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let file = path.resolve(root, '.' + url.pathname);
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  const stat = fs.statSync(file, {throwIfNoEntry:false});
  if (!file.startsWith(root + path.sep) || !stat?.isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  // Chromium seeks through the MP3 using single byte ranges.
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), stat.size-1) : stat.size-1;
  if (start > end) return res.writeHead(416).end();
  if (range) {
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
  }
  res.setHeader('Content-Length', end-start+1);
  const stream = fs.createReadStream(file, {start, end});
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

module.exports = async function run(test) {
  const server = http.createServer(serve);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
    const context = await browser.newContext({baseURL: base, viewport:{width:1280, height:800}});
    context.setDefaultTimeout(10000);
    const errors = [];
    context.on('page', page => {
      page.on('pageerror', e => errors.push(e.stack || e.message));
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.location().url + ' ' + msg.text());
      });
    });
    await context.route('**/*', route => new URL(route.request().url()).origin === base
      ? route.continue() : route.fulfill({status:204}));
    try {
      await test(await context.newPage(), base);
    } catch (error) {
      if (errors.length) console.error(errors);
      throw error;
    }
    await context.close();
    assert.deepEqual(errors, [], 'browser errors');
    console.log('PASS no page or console errors in', root);
  } finally {
    await browser?.close();
    server.close();
  }
};
