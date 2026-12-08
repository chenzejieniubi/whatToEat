const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function compile(source) {
  return ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
}
const engineContext = vm.createContext({ exports: {} });
vm.runInContext(compile(fs.readFileSync(path.join(__dirname, '../src/pages/snake/game.ts'), 'utf8')), engineContext);
const { createGame, advance, turn, placeFood, BOARD_SIZE, intervalFor } = engineContext.exports;
const running = overrides => ({ ...createGame(), status: 'running', ...overrides });

test('正常移动保持长度；吃果实加分、增长，食物不生成在蛇身上', () => {
  const game = running({ food: { x: 10, y: 10 } });
  const moved = advance(game, () => 0);
  assert.equal(moved.score, 10);
  assert.equal(moved.snake.length, 4);
  assert.ok(!moved.snake.some(p => p.x === moved.food.x && p.y === moved.food.y));
  assert.equal(advance(moved).snake.length, 4);
  assert.equal(game.snake.length, 3);
});

test('拒绝掉头；快速输入的两个转弯分两步执行', () => {
  const game = running();
  assert.equal(turn(game, 'left'), game);
  const queued = turn(turn(game, 'up'), 'left');
  assert.equal(queued.turns.length, 2);
  assert.equal(turn(queued, 'down'), queued);
  const moved = advance(queued);
  assert.equal(moved.direction, 'up');
  assert.equal(advance(moved).direction, 'left');
  assert.equal(advance(moved).status, 'running');
});

test('撞墙和撞身体结束；允许移动到本步腾空的尾巴格子', () => {
  assert.equal(advance(running({ snake: [{ x: 19, y: 0 }] })).status, 'lost');
  const snake = [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 1 }];
  assert.equal(advance(running({ snake, food: { x: 5, y: 5 } })).status, 'running');
  assert.equal(advance(running({ snake: [...snake, { x: 3, y: 1 }], food: { x: 5, y: 5 } })).status, 'lost');
});

test('填满棋盘获胜，不会无限尝试生成食物；等级提速有下限', () => {
  const all = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => ({ x: i % BOARD_SIZE, y: Math.floor(i / BOARD_SIZE) }));
  assert.equal(placeFood(all), null);
  const snake = [all[1], ...all.slice(2)];
  const game = advance(running({ snake, direction: 'left', food: all[0] }));
  assert.equal(game.status, 'won');
  assert.equal(game.snake.length, 400);
  assert.equal(game.food, null);
  assert.ok(intervalFor(50) < intervalFor(0));
  assert.equal(intervalFor(99999), 85);
});

function mount(storage = new Map()) {
  let hide, unload;
  const timers = new Map();
  let nextId = 0;
  const context = vm.createContext({
    ...engineContext.exports,
    ref: value => ({ value }), computed: fn => ({ get value() { return fn(); } }),
    onMounted: () => {}, onUnmounted: () => {},
    onHide: fn => { hide = fn; }, onUnload: fn => { unload = fn; },
    setTimeout: fn => { const id = ++nextId; timers.set(id, fn); return id; },
    clearTimeout: id => timers.delete(id),
    uni: { getStorageSync: key => storage.get(key), setStorageSync: (key, value) => storage.set(key, value) },
  });
  const source = fs.readFileSync(path.join(__dirname, '../src/pages/snake/index.vue'), 'utf8')
    .match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*;\r?$/gm, '');
  vm.runInContext(compile(source + '\nglobalThis.page = { game, best, primaryAction, restart, changeDirection, touchStart, touchMove, touchEnd, touchCancel };'), context);
  return { page: context.page, timers, hide: () => hide(), unload: () => unload(), tick: () => {
    const [id, fn] = timers.entries().next().value;
    timers.delete(id); fn();
  } };
}

test('开始、暂停、继续和重开保持单个计时器，后台暂停并清理待执行转弯', () => {
  const { page, timers, hide, unload } = mount();
  assert.equal(timers.size, 0);
  page.primaryAction(); assert.equal(timers.size, 1);
  page.changeDirection('up');
  hide();
  assert.equal(page.game.value.status, 'paused');
  assert.equal(page.game.value.turns.length, 0);
  assert.equal(timers.size, 0);
  page.primaryAction(); assert.equal(timers.size, 1);
  page.restart(); assert.equal(timers.size, 1);
  page.primaryAction(); assert.equal(timers.size, 0);
  page.primaryAction(); unload(); assert.equal(timers.size, 0);
});

test('吃果实后保存最高分，重开不清除，重新打开页面能恢复', () => {
  const storage = new Map();
  const { page, tick } = mount(storage);
  page.primaryAction();
  page.game.value.food = { x: 10, y: 10 };
  tick();
  assert.equal(page.best.value, 10);
  page.restart();
  assert.equal(page.game.value.score, 0);
  assert.equal(page.best.value, 10);
  assert.equal(mount(storage).page.best.value, 10);
});

test('短触摸不转向，滑动转向，取消触摸不影响下一次输入', () => {
  const { page } = mount();
  const event = (x, y) => ({ touches: [{ clientX: x, clientY: y }], changedTouches: [{ clientX: x, clientY: y }] });
  page.primaryAction();
  page.touchStart(event(100, 100)); page.touchEnd(event(101, 101));
  assert.equal(page.game.value.turns.length, 0);
  page.touchStart(event(100, 100)); page.touchMove(event(100, 50)); page.touchEnd(event(100, 50));
  assert.equal(page.game.value.turns[0], 'up');
  page.touchStart(event(100, 100)); page.touchCancel(); page.touchEnd(event(150, 100));
  assert.equal(page.game.value.turns.length, 1);
});
