import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {jwProxy, pageRequest} from '../adapters/scripts/sdut-vpn-browser.mjs';

test('pageRequest validates origin in Node and passes a relative path string to fetch even when page URL is hooked', async () => {
  const calls = [];
  const fakeBrowser = {
    async evaluate(fn, arg) {
      const sandbox = {
        location: {origin: jwProxy},
        // Simulate Sangfor web_proxy.js overriding window.URL to virtualize origins.
        URL: class HookedURL {
          constructor() { throw new Error('page window.URL must not be called'); }
        },
        AbortSignal: {timeout: ms => ({timeoutMs: ms})},
        async fetch(resource, init) {
          calls.push({resource, type: typeof resource, init});
          return {status: 200, type: 'basic', text: async () => '{"ok":true}'};
        },
      };
      const value = await vm.runInNewContext(`(${fn.toString()})`, sandbox)(arg);
      return value === null ? null : JSON.parse(JSON.stringify(value));
    },
  };

  const res = await pageRequest(fakeBrowser, jwProxy, '/jwglxt/xtgl/login_getPublicKey.html?time=123', {
    headers: {'X-Requested-With': 'XMLHttpRequest'},
  });
  assert.deepEqual(res, {status: 200, type: 'basic', text: '{"ok":true}'});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].type, 'string');
  assert.equal(calls[0].resource, '/jwglxt/xtgl/login_getPublicKey.html?time=123');
  assert.equal(calls[0].init.credentials, 'same-origin');
  assert.equal(calls[0].init.redirect, 'manual');
});

test('pageRequest blocks cross-origin and credentialed URLs before evaluating in the page', async () => {
  let evaluated = 0;
  const fakeBrowser = {
    async evaluate() {
      evaluated++;
      return {status: 200, type: 'basic', text: ''};
    },
  };

  assert.equal(await pageRequest(fakeBrowser, jwProxy, 'https://jw.sdut.edu.cn/jwglxt/xtgl/login_slogin.html'), null);
  assert.equal(await pageRequest(fakeBrowser, jwProxy, '//evil.example/path'), null);
  assert.equal(await pageRequest(fakeBrowser, jwProxy, 'http://user:pass@jw-sdut-edu-cn-s.newvpn.sdut.edu.cn:8118/a'), null);
  assert.equal(evaluated, 0);
});
