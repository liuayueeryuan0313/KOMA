import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

export const vpnOrigin = 'https://newvpn.sdut.edu.cn';
export const casOrigin = 'https://authserver.sdut.edu.cn';
export const casProxy = 'http://authserver-sdut-edu-cn-s.newvpn.sdut.edu.cn:8118';
export const jwProxy = 'http://jw-sdut-edu-cn-s.newvpn.sdut.edu.cn:8118';
export const labEntry = 'http://211-64-28-233.newvpn.sdut.edu.cn:8118';
export const labProxy = 'http://syjxgl-sdut-edu-cn-s.newvpn.sdut.edu.cn:8118';
const httpResources = new Set([jwProxy, labEntry, labProxy]);

export function fail(code) {
  throw Object.assign(new Error(code), {code});
}

export class SchoolBrowser {
  constructor(executable, directory) {
    this.directory = directory;
    this.pending = new Map();
    this.sequence = 0;
    this.buffer = '';
    this.handleEvent = () => {};
    this.child = spawn(executable, [
      '--remote-debugging-pipe', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-component-update', '--disable-dev-shm-usage',
      '--disable-gpu', '--renderer-process-limit=2', '--no-proxy-server',
      '--window-size=1024,768', '--user-data-dir=' + join(directory, 'profile'), 'about:blank',
    ], {
      stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
      env: {...process.env, XDG_CACHE_HOME: join(directory, 'cache')},
    });
    this.exited = new Promise(resolve => this.child.once('close', resolve));
    this.child.once('error', () => this.disconnect());
    this.child.once('exit', () => this.disconnect());
    this.child.stdio[3].on('error', () => this.disconnect());
    this.child.stdio[4].on('error', () => this.disconnect());
    this.child.stdio[4].setEncoding('utf8').on('data', chunk => this.receive(chunk));
  }

  disconnect() {
    this.disconnected = true;
    for (const complete of this.pending.values()) complete(null);
  }

  command(method, params = {}, sessionId) {
    if (this.disconnected) return Promise.reject(Object.assign(new Error('VPN_BROWSER_UNAVAILABLE'), {code:'VPN_BROWSER_UNAVAILABLE'}));
    return new Promise((resolve, reject) => {
      const id = ++this.sequence;
      const error = code => Object.assign(new Error(code), {code});
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(error('VPN_BROWSER_TIMEOUT'));
      }, 12000);
      this.pending.set(id, message => {
        clearTimeout(timer);
        this.pending.delete(id);
        if (!message || message.error) reject(error('VPN_BROWSER_REQUEST_FAILED'));
        else resolve(message.result);
      });
      this.child.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + '\0', writeError => {
        if (writeError) this.pending.get(id)?.(null);
      });
    });
  }

  receive(chunk) {
    this.buffer += chunk;
    for (let end; (end = this.buffer.indexOf('\0')) >= 0;) {
      const frame = this.buffer.slice(0, end);
      this.buffer = this.buffer.slice(end + 1);
      if (!frame) continue;
      const message = JSON.parse(frame);
      if (message.id) this.pending.get(message.id)?.(message);
      else this.event(message);
    }
  }

  event({method, params, sessionId}) {
    if (method === 'Fetch.requestPaused') {
      const url = new URL(params.request.url);
      const allowed = httpResources.has(url.origin) && !url.username && !url.password;
      const data = {requestId: params.requestId};
      if (!allowed) data.errorReason = 'BlockedByClient';
      void this.command(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest', data, sessionId).catch(() => {});
    }
    this.handleEvent(method, params);
  }

  async start() {
    const version = await this.command('Browser.getVersion');
    this.userAgent = version.userAgent;
    const {targetInfos} = await this.command('Target.getTargets');
    const target = targetInfos.find(item => item.type === 'page');
    if (!target) fail('VPN_BROWSER_UNAVAILABLE');
    ({sessionId: this.tab} = await this.command('Target.attachToTarget', {targetId:target.targetId, flatten:true}));
    await this.command('Network.enable', {}, this.tab);
    await this.command('Page.enable', {}, this.tab);
    await this.command('Fetch.enable', {patterns:[{urlPattern:'http://*', resourceType:'Document'}]}, this.tab);
  }

  navigate(url) {
    return this.command('Page.navigate', {url:String(url)}, this.tab);
  }

  async evaluate(operation, argument) {
    const expression = '(' + operation.toString() + ')(' + (JSON.stringify(argument) ?? '') + ')';
    const result = await this.command('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true}, this.tab);
    return result.exceptionDetails ? null : result.result.value;
  }

  async waitFor(check, timeout = 15000) {
    const end = Date.now() + timeout;
    do {
      if (this.disconnected) fail('VPN_BROWSER_UNAVAILABLE');
      let value;
      try { value = await check(); } catch (error) {
        if (!['VPN_BROWSER_REQUEST_FAILED', 'VPN_BROWSER_TIMEOUT'].includes(error.code)) throw error;
      }
      if (value) return value;
      await delay(250);
    } while (Date.now() < end);
    return null;
  }

  responseBody(requestId) {
    return this.command('Network.getResponseBody', {requestId}, this.tab).then(({body, base64Encoded}) =>
      JSON.parse(base64Encoded ? Buffer.from(body, 'base64').toString('utf8') : body));
  }

  async close() {
    if (!this.disconnected) {
      try { await Promise.race([this.command('Browser.close'), delay(700)]); } catch {}
    }
    if (this.child.exitCode === null) this.child.kill();
    await Promise.race([this.exited, delay(1200)]);
    await rm(this.directory, {recursive:true, force:true});
  }
}

export async function openBrowser(executable) {
  const directory = await mkdtemp(join(tmpdir(), 'koma-sdut-vpn-'));
  const browser = new SchoolBrowser(executable, directory);
  try {
    await browser.start();
    return browser;
  } catch (error) {
    await browser.close();
    throw error;
  }
}

export function pageRequest(browser, origin, path, options = {}) {
  const url = new URL(path, origin);
  if (url.origin !== origin || url.username || url.password) return Promise.resolve(null);
  const requestPath = url.pathname + url.search;
  return browser.evaluate(async ({origin, requestPath, options}) => {
    if (location.origin !== origin) return null;
    const result = await fetch(requestPath, {
      ...options, credentials:'same-origin', redirect:'manual', signal:AbortSignal.timeout(7500),
    });
    return {status:result.status, type:result.type, text:await result.text()};
  }, {origin, requestPath, options});
}
