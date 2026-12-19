// Browser checks send real requests to the disposable Strapi instance. No API response is mocked.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function checkReadingPassportBrowser(fixtures) {
  const dist = path.resolve(__dirname, '../../frontend/dist');
  const profile = path.resolve(__dirname, '../.tmp', `passport-browser-${Date.now()}`);
  const executable = process.env.PASSPORT_BROWSER || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  await fs.access(executable);
  let browser, socket, server;
  const passed = [];
  try {
    server = http.createServer(async (req, res) => {
      try {
        const pathname = new URL(req.url, 'http://localhost').pathname;
        const filename = path.resolve(dist, '.' + (pathname === '/' ? '/index.html' : pathname));
        if (!filename.startsWith(dist + path.sep)) { res.writeHead(403); return res.end(); }
        const data = await fs.readFile(filename);
        const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(filename)] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime }); res.end(data);
      } catch { res.writeHead(404); res.end(); }
    });
    server.listen(0, '127.0.0.1'); await once(server, 'listening');
    const origin = `http://127.0.0.1:${server.address().port}`;
    browser = spawn(executable, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-sync', '--disable-extensions', '--remote-debugging-port=0',
      `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    const browserUrl = await new Promise((resolve, reject) => {
      let stderr = '';
      const timer = setTimeout(() => reject(new Error('Chrome startup timeout')), 15000);
      browser.stderr.on('data', chunk => {
        stderr += chunk;
        const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
      browser.once('error', reject);
    });
    socket = new WebSocket(browserUrl); await once(socket, 'open');
    let sequence = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      const callback = pending.get(message.id);
      if (!callback) return;
      pending.delete(message.id);
      if (message.error) callback.reject(new Error(JSON.stringify(message.error)));
      else callback.resolve(message.result);
    });
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++sequence; pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const tab = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => {
      const result = await tab('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    const wait = async expression => {
      for (let n = 0; n < 100; n++) {
        if (await evaluate(expression)) return;
        await pause(75);
      }
      throw new Error(`Browser condition timed out: ${expression}\n` + JSON.stringify(await evaluate('({errors:window.__passportErrors,body:document.body.innerText.slice(-1500)})')));
    };
    const card = id => `[data-reading-passport="${id}"]`;
    const click = (selector, text) => evaluate(`(() => { const root=document.querySelector(${JSON.stringify(selector)}); const button=root && [...root.querySelectorAll('button')].find(el=>el.textContent.includes(${JSON.stringify(text)})); if(!button) throw new Error('Passport button missing'); button.click(); })()`);
    const input = (selector, value) => evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) throw new Error('Passport input missing'); const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto,'value').set.call(el,${JSON.stringify(value)}); el.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    const close = async () => { await evaluate("document.querySelector('[aria-label=\"Đóng hộ chiếu\"]').click()"); await wait("!document.querySelector('[aria-label=\"Hộ chiếu đọc sách\"]')"); };
    const navigate = async hash => { await evaluate(`location.hash=${JSON.stringify(hash)}`); await pause(80); };
    await tab('Page.enable'); await tab('Network.enable');
    await tab('Network.setBlockedURLs', { urls: ['https://*'] });
    // Route requests to the test backend; responses, auth and PostgreSQL storage are all real.
    const seed = { base: fixtures.base, a: fixtures.a.token, b: fixtures.b.token };
    await tab('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
      const seed=${JSON.stringify(seed)};
      window.tailwind={}; window.__passportErrors=[];
      addEventListener('error',e=>{if(e.message)window.__passportErrors.push(e.message)});
      addEventListener('unhandledrejection',e=>window.__passportErrors.push(String(e.reason)));
      localStorage.setItem('jwt',seed[localStorage.getItem('passport-reader')||'a']);
      const originalFetch=window.fetch.bind(window);
      window.fetch=(input,options)=>{const url=new URL(String(input),location.href);if(url.pathname.startsWith('/api/'))return originalFetch(seed.base+url.pathname+url.search,options);return originalFetch(input,options)};
    })()` });
    await tab('Page.navigate', { url: origin + '/#/' + (fixtures.partial ? 'lich-su-muon' : 'sach-dang-muon') });

    if (fixtures.partial) {
      await wait(`document.querySelector(${JSON.stringify(card(fixtures.partial.returnedId))}) !== null`);
      assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(card(fixtures.partial.activeId))})`), false);
      await click(card(fixtures.partial.returnedId), 'Mở con dấu');
      await wait("document.querySelector('[aria-label=\"Con dấu hoàn thành\"]')?.textContent.includes('PRIVATE-PASSPORT-A-prior')");
      passed.push('Browser: a partially returned loan shows the stamp only for the returned copy');
    } else {
      await wait(`document.querySelector(${JSON.stringify(card(fixtures.newItem.documentId))})?.textContent.includes('Xem ghi chú lần trước')`);
      await click(card(fixtures.newItem.documentId), 'Ghi lại một điều');
      await wait("document.querySelector('textarea')?.value === 'PRIVATE-PASSPORT-A-new'");
      await input('textarea', 'PRIVATE-PASSPORT-A-browser');
      await input('[role=dialog] input[type=number]', '22');
      await click('[role=dialog]', 'Lưu ghi chú');
      await wait("document.body.innerText.includes('Đã lưu ghi chú cá nhân')");
      await close();
      await click(card(fixtures.newItem.documentId), 'Ghi lại một điều');
      await wait("document.querySelector('textarea')?.value === 'PRIVATE-PASSPORT-A-browser'");
      await close(); await tab('Page.reload');
      await wait(`document.querySelector(${JSON.stringify(card(fixtures.newItem.documentId))}) !== null`);
      await click(card(fixtures.newItem.documentId), 'Ghi lại một điều');
      await wait("document.querySelector('textarea')?.value === 'PRIVATE-PASSPORT-A-browser' && document.querySelector('[role=dialog] input[type=number]')?.value === '22'");
      await close();
      passed.push('Browser: edit/save/reopen and full page reload retain the note and optional page via real Strapi');

      await wait(`document.querySelector(${JSON.stringify(card(fixtures.newItem.documentId))})?.textContent.includes('Xem ghi chú lần trước')`);
      await click(card(fixtures.newItem.documentId), 'Xem ghi chú lần trước');
      await wait("document.querySelector('[role=dialog]')?.textContent.includes('PRIVATE-PASSPORT-A-prior-edited')");
      assert.equal(await evaluate("document.querySelector('[role=dialog]').textContent.includes('Ghi chú cập nhật:')"), true);
      await close();
      await navigate('/lich-su-muon');
      await wait(`document.querySelector(${JSON.stringify(card(fixtures.legacy.documentId))}) !== null`);
      assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(card(fixtures.newItem.documentId))})`), false);
      await click(card(fixtures.legacy.documentId), 'Mở con dấu');
      await wait("document.querySelector('[aria-label=\"Con dấu hoàn thành\"]')?.textContent.includes('05/03/2020')");
      await close();
      passed.push('Browser: prior notes have their date and legacy returns open stamps while an active copy has none');

      await evaluate("localStorage.setItem('passport-reader','b');location.hash='/sach-dang-muon'");
      await tab('Page.reload');
      await wait(`document.querySelector(${JSON.stringify(card(fixtures.activeB.documentId))}) !== null`);
      await click(card(fixtures.activeB.documentId), 'Ghi lại một điều');
      await wait("document.querySelector('textarea')?.value === 'PRIVATE-PASSPORT-B-own'");
      assert.equal(await evaluate("document.querySelector('[role=dialog]').textContent.includes('PRIVATE-PASSPORT-A')"), false);
      const status = await evaluate(`fetch('/api/loan-items/me/${fixtures.oldItem.documentId}/reading-passport',{headers:{Authorization:'Bearer '+localStorage.getItem('jwt')}}).then(r=>r.status)`);
      assert.equal(status, 404);
      passed.push('Browser: switching accounts shows only the second reader note and rejects the first reader item');
    }
    assert.deepEqual(await evaluate('window.__passportErrors'), []);
    await send('Browser.close');
    return passed;
  } finally {
    if (socket) socket.close();
    if (browser && browser.exitCode === null) browser.kill();
    if (server) await new Promise(resolve => server.close(resolve));
  }
}

module.exports = { checkReadingPassportBrowser };
