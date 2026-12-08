const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { get } = require('../cloudfunctions/api/daily-advice');

const items = Array.from({ length: 4 }, (_, i) => ({
  content: `建议 ${i}`, chapter: '第一章', number: String(i), sourceUrl: 'https://example.com',
}));
const key = item => JSON.stringify([item.chapter, item.number, item.content]);
const dbFor = list => ({ collection: () => ({ doc: () => ({ get: async () => ({ data: { items: list } }) }) }) });
const settle = () => new Promise(resolve => setImmediate(resolve));

function mount(storage, list = items) {
  const source = fs.readFileSync(path.join(__dirname, '../src/pages/daily/index.vue'), 'utf8')
    .match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*;\r?$/gm, '');
  let show;
  const calls = [];
  const notices = [];
  const context = vm.createContext({
    ref: value => ({ value }),
    onShow: callback => { show = callback; },
    callCloud: async (action, params) => {
      calls.push({ action, params });
      if (action === 'updateDailyAdvice') return { code: 0, data: { count: list.length } };
      return get(dbFor(list), params);
    },
    uni: {
      getStorageSync: name => storage.get(name),
      setStorageSync: (name, value) => storage.set(name, JSON.parse(JSON.stringify(value))),
      showToast: notice => notices.push(notice), showModal: notice => notices.push(notice),
    },
  });
  const code = ts.transpileModule(source + '\nglobalThis.page = { advice, history, cursor, exhausted, loading, next, previous, refresh };', {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInContext(code, context);
  return { page: context.page, show: () => show(), calls, notices };
}

test('服务端跳过已读，跨天与内容重排后仍去重，全部读完返回结束状态', async () => {
  const first = await get(dbFor(items));
  const excluded = [key(first.data)];
  const originalNow = Date.now;
  try {
    Date.now = () => originalNow() + 86400000;
    const next = await get(dbFor([...items].reverse()), { exclude: excluded });
    assert.equal(next.code, 0);
    assert.equal(next.data.supportsExclude, true);
    assert.ok(!excluded.includes(key(next.data)));
    const end = await get(dbFor(items), { exclude: items.map(key) });
    assert.equal(end.code, 204);
  } finally { Date.now = originalNow; }
  const added = { ...items[0], content: '新增建议' };
  assert.equal((await get(dbFor([...items, added]), { exclude: items.map(key) })).data.content, added.content);
});

test('重新打开自动跳过已读；上一条和前进复用本地历史；再次 onShow 保留当前条目', async () => {
  const storage = new Map();
  const first = mount(storage);
  first.show(); await settle();
  const a = key(first.page.advice.value);
  first.page.next(); await settle();
  const b = key(first.page.advice.value);
  assert.notEqual(a, b);
  first.page.previous();
  assert.equal(key(first.page.advice.value), a);
  first.show(); await settle();
  assert.equal(key(first.page.advice.value), a);
  first.page.next();
  assert.equal(key(first.page.advice.value), b);
  assert.equal(first.calls.length, 2);
  const reopened = mount(storage);
  reopened.show(); await settle();
  assert.ok(![a, b].includes(key(reopened.page.advice.value)));
  reopened.page.previous();
  assert.equal(key(reopened.page.advice.value), b);
});

test('迁移旧缓存；全部读完可回看；更新后保留已读且读取新增内容', async () => {
  const list = [...items];
  const storage = new Map([['dailyAdvice', items[0]]]);
  const { page, show, calls } = mount(storage, list);
  show(); await settle();
  assert.notEqual(key(page.advice.value), key(items[0]));
  while (!page.exhausted.value) { page.next(); await settle(); }
  assert.equal(page.history.value.length, items.length);
  page.previous();
  const previous = key(page.advice.value);
  page.next();
  assert.notEqual(key(page.advice.value), previous);
  const before = calls.length;
  page.next(); await settle();
  assert.equal(calls.length, before);
  list.push({ ...items[0], content: '新内容' });
  await page.refresh();
  assert.equal(page.advice.value.content, '新内容');
  assert.equal(page.history.value.length, 5);
});

test('加载失败保留本地历史且允许重试，首次加载期间不重复请求', async () => {
  const storage = new Map([['dailyAdviceHistory:v1', [items[0]]]]);
  const list = [];
  const { page, show, calls } = mount(storage, list);
  show(); page.next(); await settle();
  assert.equal(calls.length, 1);
  assert.equal(key(page.advice.value), key(items[0]));
  list.push(...items);
  page.next(); await settle();
  assert.notEqual(key(page.advice.value), key(items[0]));
});
