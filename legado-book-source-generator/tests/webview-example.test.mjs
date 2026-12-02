import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';

const [source] = JSON.parse(readFileSync(new URL('../examples/pattern-api-webview-auth/book-source.json', import.meta.url), 'utf8'));

test('WebView example returns null until the exact chapter is ready without a Java bridge', () => {
  let selector;
  const result = vm.runInNewContext(source.ruleContent.webJs, {
    location: { pathname: '/book/90/17863', search: '' },
    document: { querySelector: (value) => { selector = value; return null; } },
  });
  assert.equal(result, null);
  assert.ok(selector.includes('#chapter-17863'));
  assert.ok(!selector.includes('article.reader-content'));
});

test('login check synchronizes WebView storage and retries once on HTTP 401', () => {
  const responses = [{code: () => 401}, {code: () => 401}];
  let reads = 0;
  let retries = 0;
  let cleared = false;
  assert.throws(() => vm.runInNewContext(source.loginCheckJs, {
    result: responses[0],
    java: {
      webView: () => { reads++; return 'test-value'; },
      getHeaderMap: () => ({putAll: () => {}}),
      getStrResponse: () => { retries++; return responses[1]; },
    },
    source: {
      putLoginHeader: () => {}, getLoginHeaderMap: () => ({}),
      removeLoginHeader: () => { cleared = true; },
    },
  }), /登录态已失效/);
  assert.equal(reads, 1);
  assert.equal(retries, 1);
  assert.equal(cleared, true);
});

test('successful requests do not start a WebView or refresh login state', () => {
  const result = {code: () => 200};
  assert.equal(vm.runInNewContext(source.loginCheckJs, {result}), result);
});
